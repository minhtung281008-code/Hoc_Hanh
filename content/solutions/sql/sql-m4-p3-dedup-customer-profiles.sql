SELECT
    LOWER(TRIM(email)) AS clean_email,
    MIN(created_date) AS first_seen_date,
    COUNT(*) AS record_count,
    MIN(NULLIF(TRIM(full_name), '')) AS canonical_name
FROM raw_profiles
WHERE NULLIF(TRIM(email), '') IS NOT NULL
GROUP BY LOWER(TRIM(email))
ORDER BY clean_email ASC;
