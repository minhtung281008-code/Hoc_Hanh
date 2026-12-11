SELECT supplier_id, company_name, country, 'active' AS status
FROM active_suppliers
WHERE company_name IS NOT NULL
UNION ALL
SELECT supplier_id, company_name, country, 'archived' AS status
FROM archived_suppliers
WHERE company_name IS NOT NULL
ORDER BY supplier_id ASC, status ASC;
