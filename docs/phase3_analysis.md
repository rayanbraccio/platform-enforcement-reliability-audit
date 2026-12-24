# Phase 3 - Analysis Findings

## Executive snapshot

The selected reports contain **359.85 million** own-initiative enforcement measures. **306.75 million**, or **85.24%**, were reported as detected and enforced solely through automated means under the Tab 6 definition.

The platforms received **24.77 million** internal complaints. Of 24.74 million resolved complaint outcomes, **10.80 million were reversed**, producing a selected-sample reversal rate of **43.66%**. This is not an error rate: appeals are self-selected, may relate to decisions from prior periods, and reversals can reflect new context or evidence.

TikTok accounts for **71.89%** of all reported own-initiative measures in the five-platform sample. Normalized by the provider's AMAR figure, TikTok reports approximately **1.45 million measures per million active recipients**, materially above the other platforms. The measure can exceed one million because a recipient may be subject to multiple actions.

## Automation exposure

| Platform | Automation exposure |
|---|---:|
| YouTube | 97.95% |
| LinkedIn | 87.34% |
| TikTok | 85.08% |
| Instagram | 80.46% |
| Snapchat | 78.21% |

High aggregate automation does not imply uniform automation by risk category. Examples of lower category-level automated detection include Instagram civic-discourse/election measures at approximately 2.45%, Instagram privacy measures at 3.32%, LinkedIn cyber-violence measures at 0.98%, and Snapchat cyber-violence measures at 0.15%. These patterns support category-specific governance rather than a single platform-wide threshold.

## Appeal outcomes

| Platform | Complaints | Reversed | Reversal rate among resolved |
|---|---:|---:|---:|
| LinkedIn | 151,062 | 104,174 | 70.65% |
| TikTok | 15,411,338 | 7,114,588 | 46.16% |
| Instagram | 8,668,843 | 3,454,739 | 39.85% |
| YouTube | 408,939 | 110,187 | 29.15% |
| Snapchat | 130,767 | 15,404 | 11.78% |

The wide dispersion is analytically important but not sufficient to rank decision quality. Appeal eligibility, product design, user behaviour, reporting perimeter and the mix of action types differ by platform.

## Decision mix

LinkedIn reports account terminations for 3.68 million of 4.01 million own-initiative measures, largely aligned with its concentration in scams, fraud and inauthentic accounts. Instagram also reports a high account/service/monetary restriction mix, although some fields combine Facebook and Instagram and should be treated directionally. TikTok's much larger measure volume is primarily visibility-related.

## Category concentration

- TikTok: protection of minors, other terms-and-conditions violations and cyber violence dominate.
- Instagram: other terms-and-conditions violations and scams/fraud lead, followed by civic-discourse/election measures.
- YouTube: protection of minors, cyber violence and public-security risk dominate.
- LinkedIn: scams/fraud represents more than 92% of reported own-initiative measures.
- Snapchat: the broad `Other violation of provider's terms and conditions` category represents the large majority of reported measures.

High concentration improves operational targetability but also creates taxonomy risk: broad catch-all categories can hide material sub-patterns.

## Enforcement review priorities

I calculated the number of actions per million recipients and the number of high-impact restrictions per 100 measures. I scaled each of these two variables from 0 to 100 relative to the five-platform sample. Automation and reversal percentages retain their original values. The choice of comparison group affects the scores.

| Weights for intensity / automation / reversals / severity | First | Second |
|---|---|---|
| 30 / 25 / 30 / 15 | TikTok 65.1 | LinkedIn 58.2 |
| 25 / 25 / 30 / 20 | LinkedIn 63.2 | TikTok 60.1 |
| 25 / 25 / 25 / 25 | LinkedIn 64.7 | TikTok 57.8 |
| 0 / 25 / 30 / 15, divided by 70 | LinkedIn 82.9 | Instagram 58.1 |

[Query 05](../sql/05_priority_sensitivity.sql) uses the source counts and compares every baseline score to the packaged results. All five agree within 0.000001. The scores prioritise sampling. They cannot establish compliance, decision accuracy or fairness.

## Review recommendation

Test high-volume categories on TikTok and high-impact restrictions on LinkedIn. Keep independent random reference samples, including unappealed decisions. Measure confirmed issues per review hour and check waiting times. If enforcement intensity is removed, Instagram moves into second place. Reconcile its logging and shared-service caveats before changing staffing.

## Category reconciliation

The top-level rows for TikTok fall 28,117,025 short of the reported total. I used the reported denominator without assigning the residual to any category. Four top-level categories also report automated counts above the total. [Query 04](../sql/04_automation_exposure.sql) retains their raw counts and returns a missing rate for each.
