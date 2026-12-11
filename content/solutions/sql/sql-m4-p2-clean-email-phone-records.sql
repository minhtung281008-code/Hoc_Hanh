WITH normalized AS (
    SELECT
        contact_id,
        NULLIF(LOWER(TRIM(email)), '') AS clean_email,
        NULLIF(REGEXP_REPLACE(COALESCE(phone, ''), '[^0-9]', '', 'g'), '') AS clean_phone
    FROM raw_contacts
)
SELECT contact_id, clean_email, clean_phone
FROM normalized
WHERE clean_email IS NOT NULL
   OR clean_phone IS NOT NULL
ORDER BY contact_id ASC;
