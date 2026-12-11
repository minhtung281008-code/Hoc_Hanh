WITH cat_avg AS (
    SELECT
        category,
        AVG(price) AS avg_price
    FROM products
    WHERE price IS NOT NULL
    GROUP BY category
)
SELECT
    p.product_id,
    p.product_name,
    p.category,
    p.price,
    ROUND(c.avg_price, 2) AS category_avg
FROM products AS p
INNER JOIN cat_avg AS c
    ON p.category = c.category
WHERE p.price > c.avg_price
ORDER BY p.category ASC, p.price DESC, p.product_id ASC;
