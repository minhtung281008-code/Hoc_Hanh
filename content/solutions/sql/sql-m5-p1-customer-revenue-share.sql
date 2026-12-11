WITH valid_orders AS (
    SELECT customer_id, amount
    FROM orders
    WHERE status = 'completed'
),
customer_totals AS (
    SELECT customer_id, SUM(amount) AS total_revenue
    FROM valid_orders
    GROUP BY customer_id
),
grand_total AS (
    SELECT SUM(total_revenue) AS overall_revenue
    FROM customer_totals
)
SELECT
    c.customer_id,
    c.total_revenue,
    CAST(c.total_revenue AS DOUBLE) / g.overall_revenue AS revenue_share
FROM customer_totals c
CROSS JOIN grand_total g
WHERE g.overall_revenue > 0
ORDER BY revenue_share DESC, c.customer_id ASC;
