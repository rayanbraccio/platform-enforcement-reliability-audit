# SQL Analysis Package

The SQL package reproduces the principal benchmark and reconciliation views used in the case study.

## Files

- `01_platform_benchmark.sql` - platform-level automation, appeal and intensity KPIs
- `02_category_concentration.sql` - top-level category ranking without hierarchy double counting
- `03_appeal_reconciliation.sql` - resolved-outcome and timing-gap reconciliation
- `04_automation_exposure.sql` - category-level automated exposure

## Analytical Boundary

The queries are descriptive. They do not estimate causal error rates or link individual enforcement actions to later appeals.
