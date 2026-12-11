WITH base AS (
    SELECT
        STRFTIME(sale_date, '%Y-%m') AS month,
        category,
        revenue
    FROM sales
    WHERE revenue > 0
)
SELECT
    COALESCE(month, 'ALL') AS month,
    COALESCE(category, 'ALL') AS category,
    ROUND(SUM(revenue), 2) AS total_revenue
FROM base
GROUP BY ROLLUP (month, category)
HAVING COUNT(*) > 0
ORDER BY month ASC, category ASC;
