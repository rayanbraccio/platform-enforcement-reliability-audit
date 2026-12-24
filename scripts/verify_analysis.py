"""Verify the published platform benchmark with SQLite and the packaged CSV data."""

import csv
import sqlite3
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load(db, name):
    """Use numeric affinity for counts and rates, preserving missing fields as NULL."""
    path = ROOT / "data" / "processed" / (name + ".csv")
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.reader(stream)
        fields = next(reader, [])
        if not fields or not all(field.isidentifier() for field in fields):
            raise ValueError(f"{path.name} has an invalid or missing header")
        schema = ", ".join(f'"{field}" NUMERIC' for field in fields)
        db.execute(f'CREATE TABLE "{name}" ({schema})')
        marks = ", ".join("?" for _ in fields)
        rows = ([v.strip() or None for v in row] for row in reader)
        db.executemany(f'INSERT INTO "{name}" VALUES ({marks})', rows)


def run_queries(db):
    """Execute every statement, including multi-query files, without writing data."""
    db.execute("PRAGMA query_only = ON")
    files = sorted((ROOT / "sql").glob("*.sql"))
    for number in range(1, 6):
        if not any(path.name.startswith(f"{number:02}_") for path in files):
            raise ValueError(f"Missing SQL file {number:02}")
    queries = {}
    for path in files:
        results, sql = [], ""
        try:
            for line in path.read_text(encoding="utf-8-sig").splitlines(True):
                sql += line
                if sqlite3.complete_statement(sql):
                    results.append(db.execute(sql).fetchall())
                    sql = ""
            # A trailing comment is fine, an unfinished statement is not.
            if db.execute(sql).description:
                raise ValueError(f"{path.name} needs a final semicolon")
        except sqlite3.Error as exc:
            raise ValueError(f"{path.name} failed ({exc})") from exc
        if not results or not all(results):
            raise ValueError(f"{path.name} returned no rows")
        queries[path.name] = results
    count = sum(map(len, queries.values()))
    print(f"Ran {len(files)} SQL files and read {count} result sets.")
    return queries


def check(label, actual, expected):
    if actual != expected:
        raise ValueError(f"{label} expected {expected}, got {actual}")


def verify(db):
    load(db, "platform_summary")
    load(db, "category_master")
    q = run_queries(db)
    check("Benchmark platforms", {row[0] for row in q["01_platform_benchmark.sql"][0]},
          {"TikTok", "Instagram", "Snapchat", "YouTube", "LinkedIn"})
    check("Reporting period", db.execute("""
        SELECT DISTINCT reporting_period FROM platform_summary
    """).fetchall(), [("2025-07-01/2025-12-31",)])

    # Compare outcomes with resolved appeals, not with all complaints filed.
    invalid = db.execute("""
        SELECT platform FROM platform_summary
        WHERE active_users IS NULL OR active_users <= 0
           OR enforcement_volume IS NULL OR enforcement_volume <= 0
           OR appeals_resolved IS NULL OR appeals_resolved <= 0
           OR appeals_resolved IS NOT
              (decisions_upheld + decisions_partially_reversed + decisions_reversed)
           OR ROUND(automation_exposure_pct, 6) IS NOT
              ROUND(100.0 * automated_detection_volume / enforcement_volume, 6)
           OR ROUND(reversal_rate_resolved_pct, 6) IS NOT
              ROUND(100.0 * decisions_reversed / appeals_resolved, 6)
    """).fetchall()
    check("Platforms with inconsistent ratios or counts", invalid, [])

    # Use provider totals. Category rows can overlap or leave gaps.
    totals = db.execute("""
        SELECT COUNT(*), SUM(enforcement_volume), SUM(automated_detection_volume),
               SUM(complaints_received), SUM(appeals_resolved), SUM(decisions_reversed)
        FROM platform_summary
    """).fetchone()
    check("Reported totals", totals,
          (5, 359845873, 306747829, 24770949, 24736361, 10799092))
    _, volume, automated, received, resolved, reversed_count = totals
    exposure = 100 * automated / volume
    reversal = 100 * reversed_count / resolved
    check("Weighted automation share", round(exposure, 2), 85.24)
    check("Resolved reversal rate", round(reversal, 2), 43.66)
    outcomes = q["03_appeal_reconciliation.sql"][0]
    check("Timing gap", sum(row[-1] for row in outcomes), received - resolved)

    categories = q["04_automation_exposure.sql"][0]
    flagged = [r for r in categories if r[-1] == "CHECK"]
    check("Excluded category ratios", len(flagged), 4)
    check("Category exceptions", all(r[0] == "TikTok" and r[3] is None
                                      and r[4] > r[2] for r in flagged), True)
    scores = q["05_priority_sensitivity.sql"][0]
    check("Scenario rows", len(scores), 20)
    baseline = [(r[2], r[4], r[6]) for r in scores if r[1] == "Published weights"]
    check("Recalculated scores", baseline, [
        ("TikTok", 65.1, "OK"), ("LinkedIn", 58.2, "OK"), ("Instagram", 43.5, "OK"),
        ("YouTube", 34.5, "OK"), ("Snapchat", 24.6, "OK"),
    ])
    check("First-ranked platforms", [r[2] for r in scores if r[3] == 1],
          ["TikTok", "LinkedIn", "LinkedIn", "LinkedIn"])
    check("Scenario values, ranked within each scenario",
          [r[4] for r in scores[5:]],
          [63.2, 60.1, 45.9, 35.0, 24.5, 64.7, 57.8, 46.8, 33.9, 24.0,
           82.9, 58.1, 50.2, 49.3, 33.4])
    gaps = db.execute("""
        SELECT s.platform, s.enforcement_volume - SUM(c.measures) AS gap
        FROM platform_summary s JOIN category_master c USING (platform)
        WHERE c.category_code GLOB 'STATEMENT_CATEGORY_*'
        GROUP BY s.platform, s.enforcement_volume HAVING gap <> 0
    """).fetchall()
    check("Top-level category gaps", gaps, [("TikTok", 28117025)])

    print(f"Verified {automated:,} automated measures out of {volume:,} ({exposure:.2f}%).")
    print(f"Verified {reversed_count:,} reversals among {resolved:,} outcomes ({reversal:.2f}%).")
    print(f"Complaints received exceeded reported outcomes by {received - resolved:,}.")
    print(f"Known gap in {gaps[0][0]} top-level category totals is {gaps[0][1]:,} measures.")
    print("All five baseline scores match. Tested four weighting scenarios.")


if __name__ == "__main__":
    try:
        with closing(sqlite3.connect(":memory:")) as connection:
            verify(connection)
    except (OSError, sqlite3.Error, csv.Error, ValueError, KeyError, IndexError) as error:
        raise SystemExit(f"Verification failed — {error}") from None

