-- Appeal resolution reconciliation.
-- A timing gap can exist because complaints and outcomes may cross reporting periods.

SELECT
    platform,
    complaints_received,
    decisions_upheld
        + decisions_partially_reversed
        + decisions_reversed AS resolved_decisions,
    complaints_received
        - (
            decisions_upheld
            + decisions_partially_reversed
            + decisions_reversed
        ) AS unresolved_or_timing_gap
FROM platform_summary;
