SELECT shipment_id, order_date, ship_date, unit_price, quantity
FROM raw_shipments
WHERE unit_price IS NULL
   OR unit_price <= 0
   OR quantity IS NULL
   OR quantity <= 0
   OR order_date IS NULL
   OR (ship_date IS NOT NULL AND ship_date < order_date)
ORDER BY shipment_id ASC;
