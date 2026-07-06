# Phase 2 - Master Dataset Design

## Platform summary

One row per platform and reporting period.

| Field | Definition |
|---|---|
| platform | Platform service included in the benchmark |
| reporting_period | Harmonised six-month reporting period |
| active_users | AMAR or explicitly labelled normalization proxy |
| enforcement_volume | Own-initiative terms-and-conditions measures |
| automated_detection_volume | Measures after detection and enforcement solely by automated means |
| automation_exposure_pct | Automated detection volume divided by enforcement volume |
| complaints_received | Complaints submitted to the internal complaints mechanism |
| appeals_resolved | Upheld + partially reversed + reversed decisions |
| decisions_upheld | Resolved complaints where the original decision was maintained |
| decisions_reversed | Resolved complaints where the original decision was reversed |
| reversal_rate_resolved_pct | Reversed decisions divided by resolved complaints |
| actions_per_million_users | Enforcement volume normalized by AMAR proxy |
| complaints_per_million_users | Complaints normalized by AMAR proxy |
| severe_restrictions_reported | Monetary, service and account restrictions reported in action columns |
| severe_restrictions_per_100_measures | Reported severe restrictions divided by total own-initiative measures |
| review_priority_score | Transparent triage heuristic; not a quality score |

## Category master

One row per platform and source category row. `STATEMENT_CATEGORY_*` identifies a top-level group; `KEYWORD_*` identifies a subcategory. The two hierarchy levels must not be summed together.

## Decision-type master

A long-format table containing the reported values for removal, disablement, demotion, age restriction, labelling, monetary restrictions, service restrictions and account restrictions.

## Source traceability

Every analytical output retains platform, reporting period and source-table lineage. Source URLs and provider-specific treatments are documented in `source_registry.csv` and `data_quality_log.csv`.
