WITH cleaned AS (
    SELECT
        UPPER(TRIM(region)) AS region,
        LOWER(TRIM(status)) AS status,
        amount
    FROM raw_orders
    WHERE NULLIF(TRIM(region), '') IS NOT NULL
      AND status IS NOT NULL
      AND amount IS NOT NULL
      AND amount > 0
)
SELECT
    region,
    COUNT(*) AS order_count,
    ROUND(SUM(amount), 2) AS total_amount
FROM cleaned
WHERE status = 'completed'
GROUP BY region
ORDER BY total_amount DESC, region ASC;
