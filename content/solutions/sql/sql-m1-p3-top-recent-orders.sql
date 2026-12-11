SELECT order_id, customer_name, order_date, total_amount
FROM orders
WHERE status = 'paid'
  AND total_amount >= 100
ORDER BY order_date DESC, total_amount DESC, order_id ASC
LIMIT 3;
