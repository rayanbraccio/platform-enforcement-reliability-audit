# Phase 4 - Recommendations and Monitoring Framework

## Recommendation matrix

| ID | Recommendation | Evidence | Operational design | Success KPI | Priority |
|---|---|---|---|---|---|
| R1 | Appeal-linked quality loop | 10.80M reversals; 43.66% of resolved complaints in sample | Join appeal outcomes to policy, model, action type and reviewer cohort; publish weekly root-cause themes | Reversal rate; repeat defect rate; corrective-action closure | High |
| R2 | Risk-tiered human review | 85.24% automated exposure; severe restrictions vary materially | Require higher human-review thresholds for account, service and monetary restrictions | Severe-action QA precision; pre-action review coverage | High |
| R3 | Category-specific automation thresholds | Automation varies sharply by category | Tune thresholds and sampling rates by policy category and harm severity rather than platform-wide averages | Category precision/recall; appeal reversal by category | High |
| R4 | Reporting reconciliation controls | Provider totals and action/category subtotals do not always reconcile | Add schema tests, hierarchy controls, period checks and source-specific exceptions before dashboard refresh | Reconciliation pass rate; unresolved data-quality issues | High |
| R5 | Governance dashboard and review cadence | Cross-platform metrics exist but lack a common operational layer | Establish weekly operational reviews and monthly governance reviews with thresholds and owners | SLA, drift alerts, reversal trend, control completion | Medium |

## Monitoring framework

### Input layer

- Harmonised transparency reports
- Appeal outcomes
- Automated-detection and decision metadata
- AMAR normalization data
- Policy/category taxonomy
- Data-quality exception log

### Control layer

- schema and reporting-period validation;
- duplicate and hierarchy checks;
- total-to-subtotal reconciliation;
- category and decision-type mapping;
- provider-specific comparability flags;
- metric-definition version control.

### Review layer

- weekly operations review: volumes, appeal queues, SLA and quality exceptions;
- monthly risk review: automation drift, reversal trends, severe-action controls and corrective actions;
- quarterly governance review: taxonomy changes, model thresholds, audit findings and methodology updates.

## 90-day roadmap

**Days 0-30 - Instrument**

Publish metric definitions, map appeal outcomes to policy/action taxonomies, establish severity weights, implement data-quality tests and baseline platform/category metrics.

**Days 31-60 - Pilot**

Launch risk-based sampling for the highest-priority platform/category intersections. Separate automated detection quality from final decision quality. Run root-cause analysis on reversed severe actions.

**Days 61-90 - Evaluate and scale**

Measure reversal reduction, review precision, queue cost and SLA impact. Scale only controls that improve decision reliability without creating disproportionate latency or operational cost.

## Guardrails

- Do not treat reversal as proof of an original error.
- Do not add signed-in and signed-out YouTube recipient metrics.
- Do not compare platform moderator productivity using non-comparable staffing scopes.
- Do not sum top-level and subcategory measures.
- Do not interpret own-initiative measure counts as unique affected users.
- Preserve provider-specific caveats in every external visualization.
