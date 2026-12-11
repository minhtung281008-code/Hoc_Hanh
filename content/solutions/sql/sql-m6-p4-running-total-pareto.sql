WITH calc AS (
    SELECT
        product_id,
        revenue,
        SUM(revenue) OVER (
            ORDER BY revenue DESC, product_id ASC
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS running_total,
        SUM(revenue) OVER () AS grand_total
    FROM product_sales
)
SELECT
    product_id,
    revenue,
    ROUND(running_total, 2) AS running_total,
    ROUND(running_total * 100.0 / NULLIF(grand_total, 0), 2) AS cum_pct
FROM calc
ORDER BY revenue DESC, product_id ASC;
