DELETE FROM draft_orders
WHERE status = 'cancelled'
   OR (status = 'draft' AND created_year < 2024);
