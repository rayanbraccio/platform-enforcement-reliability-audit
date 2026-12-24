# Reproduce the platform benchmark

Run `python3 scripts/verify_analysis.py` from the repository root. It creates an in-memory SQLite database, loads the [summary](../data/processed/platform_summary.csv) and [category](../data/processed/category_master.csv) files as `platform_summary` and `category_master`, runs the SQL and checks key results. No credentials or external data downloads are needed.

| File | Question | Check |
|---|---|---|
| [01](01_platform_benchmark.sql) | How do volumes and rates differ? | Use the reported measure count for automation and resolved complaints for reversals. |
| [02](02_category_concentration.sql) | Which categories account for most actions? | Exclude keyword rows to avoid double counting. |
| [03](03_appeal_reconciliation.sql) | Do receipts equal outcomes in this period? | Receipts exceed outcomes by 34,588. Individual complaint dates are unavailable. |
| [04](04_automation_exposure.sql) | Where can we compare automation rates? | Four TikTok top-level categories exceed their totals. Their ratios are NULL and their counts remain visible. |
| [05](05_priority_sensitivity.sql) | Does the first review priority change with the weights? | Five baseline scores match the published values. Three alternative scenarios test the ordering. |

## Score construction

Intensity is the number of measures per million active recipients. Severity is the number of high-impact actions per 100 measures. For each of these two signals, use `100 × (value − minimum) / (maximum − minimum)` within the period. If all values are equal, give every platform 50 for that signal. Keep automation and reversal percentages on their original scale.

The baseline assigns weights of 30%, 25%, 30% and 15% to intensity, automation, reversals and severity respectively. Query 05 tests a five-point transfer from intensity to severity, equal weights and the removal of intensity. Use full precision for ranking and round scores for display.

Differences in audience definitions, policy scope and complaint eligibility limit comparability. The public data cannot link an individual action to a complaint.
