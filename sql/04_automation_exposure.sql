-- Category-level automated exposure.
-- Only top-level categories with at least 10,000 measures are returned.

SELECT
    platform,
    category_description,
    measures,
    ROUND(
        100.0 * automated_detected / NULLIF(measures, 0),
        2
    ) AS automated_detection_pct
FROM category_master
WHERE category_code LIKE 'STATEMENT_CATEGORY_%'
  AND measures >= 10000
ORDER BY automated_detection_pct ASC;
