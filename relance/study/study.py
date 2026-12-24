"""Rebase a fictional inbox on a local date or score a list of follow-ups."""
import argparse
import csv
from datetime import date, datetime
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent
REFERENCE = date(2027, 3, 18)
DATE_FORMAT = "%d/%m/%Y"


def packet(group, day):
    def shift(match):
        source = datetime.strptime(match.group(), DATE_FORMAT).date()
        return (day + (source - REFERENCE)).strftime(DATE_FORMAT)

    content = (ROOT / (group + ".csv")).read_text(encoding="utf-8")
    return re.sub(r"\d{2}/\d{2}/\d{4}", shift, content)


def score(group, selected):
    with (ROOT / "answers.csv").open(encoding="utf-8", newline="") as key:
        rows = [r for r in csv.DictReader(key) if r["id"].startswith(group)]
    choices = {item.upper() for item in selected}
    invalid = choices - {r["id"] for r in rows}
    if invalid:
        raise ValueError("Unknown ID(s) in this set: " + ", ".join(sorted(invalid)))
    due = {r["id"] for r in rows if r["action"] == "follow_up"}
    early = {r["id"] for r in rows if r["action"] == "wait"}
    closed = {r["id"] for r in rows if r["action"] == "closed"}
    return {
        "correct_followups": len(choices & due),
        "missed": len(due - choices),
        "early": len(choices & early),
        "already_closed": len(choices & closed),
    }


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    modes = cli.add_subparsers(dest="mode", required=True)
    inbox = modes.add_parser("packet", help="Print a CSV for the participant")
    inbox.add_argument("group", choices=["A", "B"])
    inbox.add_argument("--day", type=date.fromisoformat, default=date.today())
    results = modes.add_parser("score", help="List selected IDs, separated by spaces")
    results.add_argument("group", choices=["A", "B"])
    results.add_argument("ids", nargs="*")
    args = cli.parse_args()
    if args.mode == "packet":
        sys.stdout.write(packet(args.group, args.day))
    else:
        try:
            print(score(args.group, args.ids))
        except ValueError as exc:
            cli.error(str(exc))
