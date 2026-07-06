#!/usr/bin/env python3
"""Regenerate the principal audit charts from processed CSV files."""

from __future__ import annotations

import argparse
import csv
import math
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np


def load_csv(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def to_float(value: str | None) -> float:
    if value is None or value == "":
        return 0.0
    return float(value)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--processed-dir", type=Path, default=Path("data/processed"))
    parser.add_argument("--output-dir", type=Path, default=Path("charts"))
    args = parser.parse_args()

    args.output_dir.mkdir(parents=True, exist_ok=True)

    platform_rows = load_csv(args.processed_dir / "platform_summary.csv")
    category_rows = load_csv(args.processed_dir / "category_master.csv")

    order = ["TikTok", "Instagram", "YouTube", "Snapchat", "LinkedIn"]
    platform = {row["platform"]: row for row in platform_rows}

    blue = "#2F80ED"
    light = "#AFCBFA"
    dark = "#111318"
    gray = "#697386"
    grid = "#E8EBF0"

    plt.rcParams.update({
        "font.family": "DejaVu Sans",
        "font.size": 11,
        "axes.titlesize": 16,
        "axes.labelsize": 11,
    })

    def save(fig: plt.Figure, name: str) -> None:
        fig.savefig(
            args.output_dir / name,
            dpi=220,
            bbox_inches="tight",
            facecolor="white",
        )
        plt.close(fig)

    def horizontal_bar(metric: str, title: str, name: str, scale: float = 1.0) -> None:
        values = [to_float(platform[p][metric]) / scale for p in order]
        fig, ax = plt.subplots(figsize=(9, 5.2))
        y = np.arange(len(order))
        bars = ax.barh(y, values, color=[blue] + [light] * 4, height=0.55)
        ax.set_yticks(y, order)
        ax.invert_yaxis()
        ax.set_title(title, loc="left", fontweight="bold", pad=16)
        ax.spines[["top", "right", "left", "bottom"]].set_visible(False)
        ax.grid(axis="x", color=grid, linewidth=0.8)
        ax.set_axisbelow(True)
        ax.tick_params(axis="y", length=0)
        maximum = max(values)
        for bar, value in zip(bars, values):
            ax.text(
                bar.get_width() + maximum * 0.015,
                bar.get_y() + bar.get_height() / 2,
                f"{value:,.1f}",
                va="center",
                fontweight="bold",
                color=dark,
            )
        ax.set_xlim(0, maximum * 1.22)
        save(fig, name)

    horizontal_bar(
        "enforcement_volume",
        "Reported own-initiative enforcement measures (M)",
        "01_enforcement_volume.png",
        1_000_000,
    )
    horizontal_bar(
        "actions_per_million_users",
        "Measures per million active-recipient proxy",
        "02_normalized_intensity.png",
    )
    horizontal_bar(
        "automation_exposure_pct",
        "Share detected and actioned solely by automated means (%)",
        "03_automation_exposure.png",
    )
    horizontal_bar(
        "reversal_rate_resolved_pct",
        "Reversed decisions among resolved internal complaints (%)",
        "04_reversal_rate.png",
    )

    # Automation vs reversal priority map
    fig, ax = plt.subplots(figsize=(8.8, 5.8))
    max_volume = max(to_float(row["enforcement_volume"]) for row in platform_rows)
    for p in order:
        row = platform[p]
        volume = to_float(row["enforcement_volume"])
        size = 160 + 900 * math.sqrt(volume / max_volume)
        x = to_float(row["automation_exposure_pct"])
        y = to_float(row["reversal_rate_resolved_pct"])
        ax.scatter(x, y, s=size, alpha=0.85, color=blue, edgecolor="white")
        ax.annotate(p, (x, y), xytext=(6, 6), textcoords="offset points", fontweight="bold")
    ax.set_xlabel("Automation exposure (%)")
    ax.set_ylabel("Appeal reversal share (%)")
    ax.set_title("Operational review priority map", loc="left", fontweight="bold", pad=16)
    ax.spines[["top", "right"]].set_visible(False)
    ax.grid(color=grid, linewidth=0.7)
    ax.set_axisbelow(True)
    save(fig, "05_priority_map.png")

    # Top-level category heatmap
    common = [
        "Protection of minors",
        "Scams and/or fraud",
        "Cyber violence",
        "Illegal or harmful speech",
        "Other violation of provider’s terms and conditions",
    ]
    matrix = []
    for p in order:
        total = to_float(platform[p]["enforcement_volume"])
        row_values = []
        for category in common:
            measures = sum(
                to_float(row["measures"])
                for row in category_rows
                if row["platform"] == p
                and row["category_code"].startswith("STATEMENT_CATEGORY_")
                and row["category_description"] == category
            )
            row_values.append(100 * measures / total if total else 0)
        matrix.append(row_values)

    data = np.array(matrix)
    fig, ax = plt.subplots(figsize=(10, 4.8))
    ax.imshow(data, cmap="Blues", aspect="auto", vmin=0, vmax=max(40, data.max()))
    ax.set_xticks(range(len(common)), ["Minors", "Scams / fraud", "Cyber violence", "Harmful speech", "Other T&C"])
    ax.set_yticks(range(len(order)), order)
    ax.set_title("Top-level enforcement category mix", loc="left", fontweight="bold", pad=16)
    for i in range(data.shape[0]):
        for j in range(data.shape[1]):
            ax.text(
                j,
                i,
                f"{data[i, j]:.1f}%",
                ha="center",
                va="center",
                color="white" if data[i, j] > 25 else dark,
                fontweight="bold",
                fontsize=9,
            )
    ax.tick_params(length=0)
    ax.spines[:].set_visible(False)
    save(fig, "06_category_heatmap.png")

    print(f"Created charts in {args.output_dir.resolve()}")


if __name__ == "__main__":
    main()
