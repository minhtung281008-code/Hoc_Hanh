WITH lagged AS (
    SELECT
        month,
        revenue,
        LAG(revenue) OVER (ORDER BY month ASC) AS prev_rev
    FROM monthly_sales
)
SELECT
    month,
    revenue,
    prev_rev,
    ROUND((revenue - prev_rev) * 100.0 / NULLIF(prev_rev, 0), 2) AS mom_pct
FROM lagged
ORDER BY month ASC;
