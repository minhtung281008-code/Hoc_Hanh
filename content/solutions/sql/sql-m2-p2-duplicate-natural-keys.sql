SELECT sku, COUNT(*) AS dup_count
FROM raw_products
WHERE sku IS NOT NULL
GROUP BY sku
HAVING COUNT(*) > 1
ORDER BY dup_count DESC, sku ASC;
