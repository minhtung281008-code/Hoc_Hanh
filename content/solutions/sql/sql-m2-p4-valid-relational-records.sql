SELECT t.tx_id, t.account_id, a.owner_name, t.amount
FROM transactions AS t
INNER JOIN accounts AS a
    ON t.account_id = a.account_id
WHERE t.tx_id IS NOT NULL
  AND a.is_active = TRUE
  AND t.amount IS NOT NULL
  AND t.amount > 0
  AND t.tx_type IN ('credit', 'debit')
ORDER BY t.tx_id ASC;
