SELECT
    c.category_name,
    ROUND(COALESCE(SUM(od.unit_price * od.quantity * (1.0 - od.discount)), 0.0), 2) AS total_revenue
FROM categories AS c
LEFT JOIN products AS p
    ON c.category_id = p.category_id
LEFT JOIN order_details AS od
    ON p.product_id = od.product_id
GROUP BY c.category_id, c.category_name
ORDER BY total_revenue DESC, c.category_name ASC;
