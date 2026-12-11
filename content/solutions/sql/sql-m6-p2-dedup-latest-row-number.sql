WITH ranked AS (
    SELECT
        user_id,
        event_id,
        event_time,
        status,
        ROW_NUMBER() OVER (
            PARTITION BY user_id
            ORDER BY event_time DESC, event_id DESC
        ) AS rn
    FROM user_events
)
SELECT user_id, event_id, event_time, status
FROM ranked
WHERE rn = 1
ORDER BY user_id ASC;
