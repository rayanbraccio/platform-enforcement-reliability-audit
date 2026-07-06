# Data Sources and Attribution

The project uses public transparency reports published under the European Union Digital Services Act.

The original provider archives are not redistributed in this repository. The processed analytical tables retain the reporting period, official source URL and treatment note for each source.

| Platform / Source | Reporting Period | Source Type | Official Source | Usage Note |
|---|---|---|---|---|
| TikTok | 2025-07-01/2025-12-31 | Harmonised DSA transparency report | [Official source](https://www.tiktok.com/transparency/en/dsa-transparency/) | Primary structured source |
| Instagram | 2025-07-01/2025-12-31 | Harmonised DSA transparency report | [Official source](https://transparency.meta.com/reports/regulatory-transparency-reports/) | Primary structured source |
| YouTube | 2025-07-01/2025-12-31 | Harmonised DSA transparency report | [Official source](https://transparencyreport.google.com/) | Primary structured source; advertising addenda excluded from core benchmark |
| YouTube | 2025-07-01/2025-12-31 | Monthly active recipient methodology | [Official source](https://storage.googleapis.com/transparencyreport/report-downloads/pdf-report-24_2025-7-1_2025-12-31_en_v1.pdf) | Uses 479.4M signed-in account count as a normalization proxy; signed-out sessions are not additive |
| LinkedIn | 2025-07-01/2025-12-31 | Harmonised DSA transparency report | [Official source](https://www.linkedin.com/help/linkedin/answer/a1678508) | Primary structured source |
| Snapchat | 2025-07-01/2025-12-31 | Harmonised DSA transparency report | [Official source](https://values.snap.com/privacy/transparency/european-union-h2-2025) | Corrected version 2.0 |
| European Commission | 2025-07-01 onward | Regulatory template and instructions | [Official source](https://digital-strategy.ec.europa.eu/en/library/implementing-regulation-laying-down-templates-concerning-transparency-reporting-obligations) | Schema and metric definitions |

## Reproduction Boundary

- Download the official reports from the links above.
- Extract each provider report into a separate platform folder.
- Preserve original filenames and machine-readable tables.
- Use the build script with the extracted-report root as input.
- Do not add top-level category totals to keyword subcategories, because the hierarchy overlaps.

## Attribution

The analysis, code, processed data model, visualisations and narrative were prepared by Rayan Braccio. Source disclosures remain attributable to their respective providers and the European Commission.