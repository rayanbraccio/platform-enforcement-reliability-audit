-- Top-level category concentration.
-- KEYWORD_* subcategories are excluded to prevent hierarchy double counting.

WITH top_level AS (
    SELECT *
    FROM category_master
    WHERE category_code LIKE 'STATEMENT_CATEGORY_%'
),
ranked AS (
    SELECT
        platform,
        category_description,
        measures,
        ROW_NUMBER() OVER (
            PARTITION BY platform
            ORDER BY measures DESC
        ) AS category_rank
    FROM top_level
)
SELECT
    platform,
    category_description,
    measures,
    category_rank
FROM ranked
WHERE category_rank <= 5
ORDER BY platform, category_rank;
