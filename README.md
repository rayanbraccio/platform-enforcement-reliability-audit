# Platform enforcement reliability audit

**Where should a review team spend its next hour?** I compared five platforms using their public EU Digital Services Act transparency reports for July–December 2025. TikTok ranked first with the original weights. Moving five percentage points from enforcement intensity to the severity of restrictions put LinkedIn first.

[Read the 18-page report](Case_Study_02_Platform_Enforcement_Reliability_Audit.pdf) · [Download the Excel workbook](workbook/Platform_Enforcement_Audit_Data.xlsx) · [Inspect the sensitivity test](sql/05_priority_sensitivity.sql)

## What the public figures show

| Measure | Numerator | Denominator | Result |
|---|---:|---:|---:|
| Fully automated detection and action | 306,747,829 | 359,845,873 reported measures | **85.24%** |
| Decisions reversed after a complaint | 10,799,092 | 24,736,361 resolved outcomes | **43.66%** |

The reports record 24,770,949 complaints received. Filings and resolutions can concern different periods, so the difference of 34,588 does not establish a backlog. Appeals are self-selected, and a reversal can follow new evidence. Estimating the error rate requires an independent sample that includes unappealed decisions.

## Does the priority order hold?

I used four signals to choose where to sample decisions. Enforcement intensity measures actions per million active recipients. Severity counts account, service and monetary restrictions per 100 measures. I scaled each of these two signals from 0 to 100 across the five platforms and kept automation and reversal rates as percentages.

| Platform | Baseline | More weight on severity | Equal weights | Excluding intensity |
|---|---:|---:|---:|---:|
| TikTok | **65.1** | 60.1 | 57.8 | 50.2 |
| LinkedIn | 58.2 | **63.2** | **64.7** | **82.9** |
| Instagram | 43.5 | 45.9 | 46.8 | 58.1 |
| YouTube | 34.5 | 35.0 | 33.9 | 49.3 |
| Snapchat | 24.6 | 24.5 | 24.0 | 33.4 |

The baseline weights are 30% intensity, 25% automation, 30% reversals and 15% severity. The next scenario lowers intensity to 25% and raises severity to 20%. The final scenario drops intensity because audience definitions differ, then rescales the remaining weights to sum to one. The scores guide sampling. They cannot establish platform quality or compliance.

**My recommendation is to test two review queues.** On TikTok, sample high-volume categories to look for recurring issues. On LinkedIn, focus on account and service restrictions because of the consequences for users. Instagram moves into second place when intensity is removed. Its incomplete demotion figures and shared reporting fields deserve a closer look before staff are reassigned.

## How I would validate the recommendation

| Period | Action | Decision evidence |
|---|---|---|
| Days 1–30 | Define what counts as an error. On each platform, draw a targeted sample and a random reference sample of eligible actions. Include decisions with no complaint. | Record selection probabilities, the policy in force and evidence available at decision time. |
| Days 31–60 | Two reviewers assess each decision independently, blind to the complaint outcome. A third reviewer resolves disagreements. | Separate original mistakes from new evidence, policy changes and unresolved cases. |
| Days 61–90 | Compare confirmed issues per review hour with the reference sample. Check uncertainty, waiting times and repeat defects. | Shift resources only if the targeted queue improves detection without breaching service limits. Retain the reference sample. |

This pilot requires case-level records. The project uses only public data and contains no internal platform records.

## Data checks that changed the analysis

- **Category totals.** TikTok’s top-level categories sum to 230,574,497 measures, 28,117,025 below the reported total. I used the provider total and left the gap unallocated. Keyword rows can repeat parent categories.
- **Automation.** Four TikTok top-level categories have automated counts above their reported totals. [Query 04](sql/04_automation_exposure.sql) flags these rows and withholds the percentage. I used Tab 6 for the platform comparison because Snapchat’s Tab 8 also includes approvals.
- **Audience.** YouTube’s 479.4 million signed-in accounts serve as a proxy. Signed-out sessions cannot be added to that count.
- **Coverage.** The [source checks](data/processed/primary_source_verification.csv) record 31 matches. This includes six core inputs per platform and one category check. The separate [completeness check](data/processed/data_quality_checks.csv) also tests two staffing fields missing for Instagram.

## Reproduce the figures

Run this command from the repository root using Python 3 and SQLite 3.25 or newer. The [verification script](scripts/verify_analysis.py) uses the standard library, reads the packaged CSVs and runs all five SQL files in memory.

```bash
python3 scripts/verify_analysis.py
```

The script checks totals, complaint outcomes, category gaps and all five original scores. The [scenario query](sql/05_priority_sensitivity.sql) returns 20 scores across four weighting schemes.

| Evidence | Files |
|---|---|
| Provenance | [Source register](data/processed/source_registry.csv) · [Attribution](docs/DATA_SOURCES.md) · [Data audit](docs/phase1_data_audit.md) · [Issue log](data/processed/data_quality_log.csv) |
| Data | [Platforms](data/processed/platform_summary.csv) · [Categories](data/processed/category_master.csv) · [Action types](data/processed/decision_type_master.csv) · [Definitions](docs/phase2_master_dataset.md) |
| Analysis | [SQL guide](sql/README.md) · [Findings](docs/phase3_analysis.md) · [Operational recommendations](docs/phase4_recommendations.md) |
| Reporting | [Dashboard preview](dashboard/dashboard_preview.png) · [Dashboard notes](dashboard/README.md) · [Manifest](MANIFEST.json) |

<details>
<summary>Rebuild charts or process the original provider reports</summary>

The [chart script](scripts/create_charts.py) uses Matplotlib and NumPy. The [extraction script](scripts/build_master_dataset.py) requires the separately downloaded provider reports in the expected platform directories. Check the source register for the original files and reporting notes.

```bash
python3 scripts/create_charts.py --processed-dir data/processed --output-dir charts
python3 scripts/build_master_dataset.py --input-root path/to/extracted_provider_reports --output-dir rebuilt
```

</details>

---

[Rayan Braccio](https://rayanbraccio.com/en) · [LinkedIn](https://www.linkedin.com/in/rayan-braccio-94a70a166/) · [Other case study — Customer churn](https://github.com/rayanbraccio/customer-retention-revenue-assurance-audit)
