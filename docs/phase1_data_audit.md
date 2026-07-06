# Phase 1 - Data Audit

## Scope

Five harmonised Digital Services Act transparency reports covering 1 July to 31 December 2025 were audited: TikTok, Instagram, YouTube, LinkedIn and Snapchat. The reporting cycle is the first six-month period produced under the European Commission's machine-readable harmonised template.

## Files reviewed

- TikTok: 11 CSV tables, one XLSX workbook and supplementary PDF documentation.
- Instagram: 11 CSV tables and one ODS workbook.
- YouTube: 11 core CSV tables, three advertising addenda, one XLSX workbook and a separate monthly-active-recipient PDF.
- LinkedIn: 11 CSV tables.
- Snapchat: 11 workbook sheets extracted from the corrected Version 2.0 XLSX report.

## Common structure

The five reports provide the same principal analytical modules:

1. Report identification
2. Category taxonomy
3. Member-State orders
4. Article 16 notices
5. Own-initiative measures based on law
6. Own-initiative measures based on terms and conditions
7. Appeals and recidivism
8. Automated means
9. Human resources
10. Average monthly active recipients (AMAR)
11. Qualitative methodology

## Primary analytical grain

The case study uses three grains:

- **Platform grain:** one row per platform and reporting period for benchmark KPIs.
- **Category grain:** one row per platform and harmonised category for category concentration and automation analysis.
- **Decision-type grain:** one row per platform and restriction type for enforcement-mix analysis.

## Join strategy

The reports do not provide a case-level identifier linking a specific enforcement decision to a later appeal. Therefore:

- appeal outcomes are joined to platform-period totals, not individual decisions;
- category-level enforcement cannot be causally linked to category-level reversal outcomes;
- the analysis identifies review priorities rather than estimating a true error rate.

## Key comparability findings

- Core platform totals for own-initiative measures, automated detection, complaints, decisions upheld and decisions reversed are available for all five platforms.
- YouTube AMAR is not a single additive user total. The report provides 479.4 million signed-in account counts and more than 500 million signed-out sessions. The signed-in figure is used only as a labelled normalization proxy.
- Instagram discloses a demotion undercount and several measures combining Facebook and Instagram. Platform-specific moderator counts are not available.
- Snapchat applies different scopes to Tab 6 and Tab 8 automation measures; Tab 6 is therefore used for the primary cross-platform automation metric.
- Category rows contain top-level `STATEMENT_CATEGORY_*` groups and lower-level `KEYWORD_*` subcategories. Only top-level groups are summed for category shares to prevent double counting.
- Blank cells can represent zero, non-applicability, unavailable data or a platform-specific reporting choice. They are never automatically converted to zero unless supported by the provider's context or the reconciled total.

## Audit decision

The data is sufficiently complete for a defensible cross-platform operational benchmark, provided that the output is framed as a **risk-prioritisation audit** rather than a league table of platform quality.
