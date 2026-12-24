-- Automation in top-level categories with at least 10,000 measures.
-- Preserve inconsistent counts for reconciliation and exclude their ratios.
-- Casting also supports CSVs imported into SQLite as plain text.
WITH categories AS (
    SELECT platform, category_description,
           CAST(measures AS REAL) AS total_count,
           CAST(automated_detected AS REAL) AS automated_count
    FROM category_master
    WHERE category_code GLOB 'STATEMENT_CATEGORY_*'
)
SELECT platform, category_description, total_count AS measures,
       CASE WHEN automated_count BETWEEN 0 AND total_count
            THEN ROUND(100.0 * automated_count / total_count, 2)
       END AS automated_detection_pct,
       automated_count,
       CASE WHEN automated_count BETWEEN 0 AND total_count
            THEN 'OK' ELSE 'CHECK' END AS status
FROM categories
WHERE total_count >= 10000
ORDER BY status DESC, automated_detection_pct, platform, category_description;
