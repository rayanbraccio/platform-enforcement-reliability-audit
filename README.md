# Platform Enforcement Reliability Audit

## Risk Analytics case study based on EU Digital Services Act transparency reports

This project transforms harmonised DSA transparency data from **TikTok, Instagram, YouTube, Snapchat and LinkedIn** into a risk-based framework for human review, quality assurance and operational governance.

> **359.85M reported enforcement measures → a category-sensitive human-review and quality-governance framework.**

## Executive metrics

| Metric | Result |
|---|---:|
| Platforms benchmarked | 5 |
| Reported enforcement measures | 359.85M |
| Weighted automation exposure | 85.24% |
| Internal complaints | 24.77M |
| Reversed decisions | 10.80M |
| Reversal share among resolved complaints | 43.66% |

A reversal is treated as an **investigation signal**, not proof that the original decision was erroneous.

## Key finding

YouTube reported **99.69% end-to-end automation** for 11.16M measures related to the protection of minors. The analysis treats this as a high-impact control surface requiring category-sensitive oversight—not as a platform quality verdict.

## Project files

- [Read the complete case study](./Platform_Enforcement_Reliability_Audit.pdf)
- [View the executive one-pager](./Executive_One_Pager.pdf)
- [Download the analytical workbook](./Platform_Enforcement_Audit_Data.xlsx)
- [Download the reproducibility pack](./Source_Code_and_Processed_Data.zip)

The reproducibility pack contains processed datasets, SQL validation queries, Python scripts, charts, source lineage and methodological documentation.

## Core question

> Where should platforms prioritize human review, quality assurance and governance controls when enforcement scale, automation, appeal outcomes and decision impact intersect?

## Analytical approach

1. Audited 55 harmonised reporting tables across five platforms.
2. Standardised platform, category and restriction-level datasets.
3. Reconciled Python, SQL and primary-source totals.
4. Measured enforcement intensity, automation exposure and appeal outcomes.
5. Built an **Enforcement Review Priority Score** to allocate QA attention.
6. Translated the results into a monitoring framework and 90-day roadmap.

## Methodological safeguards

- Top-level DSA categories are separated from keyword subcategories to prevent double counting.
- Complaint populations are self-selected and are not treated as representative error samples.
- Measures are actions, not unique affected users.
- YouTube signed-in accounts are retained as a labelled non-additive normalization proxy.
- Provider-specific caveats are preserved in the data-quality log.
- The same formulas and weights were applied to all five platforms; no internal or non-public employer data was used.

## Tools

`Python` · `SQL` · `Excel` · `Data Quality` · `Risk Analytics` · `Operational Governance`

## Author

**Rayan Braccio**  
Business Operations · Data Analytics · Risk
