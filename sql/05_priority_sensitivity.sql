-- Platform Enforcement Reliability Audit | H2 2025
-- Does the review shortlist change when the weights change?
-- SQLite 3.25+ | From the repository root, start sqlite3 :memory: and run
--   .mode csv
--   .import data/processed/platform_summary.csv platform_summary
--   .headers on
--   .mode column
--   .read sql/05_priority_sensitivity.sql
--
-- Use one row per platform and period. Calculate from counts at full
-- precision. Compare the baseline against the published score before
-- interpreting alternatives. Each scenario ranks platforms within a period.
-- The score is a sampling aid. Reversals alone do not identify errors.

WITH scenarios (id, scenario, w_intensity, w_automation, w_reversal, w_severity) AS (
    VALUES
        (1, 'Published weights', 30, 25, 30, 15),
        -- Shift five percentage points from scale to severe restrictions.
        (2, 'More weight on severity', 25, 25, 30, 20),
        -- Check whether the ranking depends on unequal weights.
        (3, 'Equal weights', 25, 25, 25, 25),
        -- Recipient counts differ in scope. Remove intensity for all five
        -- platforms and divide by 70 to preserve the other relative weights.
        (4, 'Exclude intensity', 0, 25, 30, 15)
),
rates AS (
    SELECT
        reporting_period,
        platform,
        1000000.0 * enforcement_volume / NULLIF(active_users, 0) AS intensity,
        100.0 * automated_detection_volume / NULLIF(enforcement_volume, 0) AS automation,
        100.0 * decisions_reversed / NULLIF(appeals_resolved, 0) AS reversal,
        100.0 * severe_restrictions_reported / NULLIF(enforcement_volume, 0) AS severity,
        CAST(review_priority_score AS REAL) AS published
    FROM platform_summary
),
bounds AS (
    SELECT
        *,
        MIN(intensity) OVER period AS min_i,
        MAX(intensity) OVER period AS max_i,
        MIN(severity) OVER period AS min_s,
        MAX(severity) OVER period AS max_s
    FROM rates
    WINDOW period AS (PARTITION BY reporting_period)
),
components AS (
    SELECT
        reporting_period,
        platform,
        published,
        -- As in build_master_dataset.py, scale only intensity and severity.
        -- A constant component contributes a neutral 50 to all platforms.
        CASE WHEN max_i = min_i THEN 50.0
             ELSE 100.0 * (intensity - min_i) / (max_i - min_i)
        END AS scaled_intensity,
        automation,
        reversal,
        CASE WHEN max_s = min_s THEN 50.0
             ELSE 100.0 * (severity - min_s) / (max_s - min_s)
        END AS scaled_severity
    FROM bounds
),
scores AS (
    SELECT
        reporting_period,
        platform,
        published,
        id,
        scenario,
        (w_intensity * scaled_intensity
          + w_automation * automation
          + w_reversal * reversal
          + w_severity * scaled_severity)
          / (w_intensity + w_automation + w_reversal + w_severity) AS score
    FROM components
    CROSS JOIN scenarios
),
ranked AS (
    SELECT
        *,
        RANK() OVER (
            PARTITION BY reporting_period, id
            ORDER BY score DESC
        ) AS priority_rank
    FROM scores
)
SELECT
    reporting_period,
    scenario,
    platform,
    priority_rank,
    ROUND(score, 1) AS priority_score,
    ROUND(score - published, 1) AS change_vs_published,
    CASE WHEN id = 1 THEN
        CASE WHEN ABS(score - published) < 0.000001 THEN 'OK' ELSE 'CHECK' END
    END AS baseline_check
FROM ranked
ORDER BY reporting_period, id, priority_rank, platform;
