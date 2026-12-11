WITH stage_counts AS (
    SELECT
        c.campaign,
        COUNT(DISTINCT CASE WHEN e.stage = 'view' THEN e.user_id END) AS view_users,
        COUNT(DISTINCT CASE WHEN e.stage = 'cart' THEN e.user_id END) AS cart_users,
        COUNT(DISTINCT CASE WHEN e.stage = 'purchase' THEN e.user_id END) AS purchase_users
    FROM campaigns AS c
    LEFT JOIN funnel_events AS e
        ON c.campaign = e.campaign
    GROUP BY c.campaign
)
SELECT
    campaign,
    view_users,
    cart_users,
    purchase_users,
    ROUND(cart_users * 100.0 / NULLIF(view_users, 0), 2) AS view_to_cart_pct,
    ROUND(purchase_users * 100.0 / NULLIF(cart_users, 0), 2) AS cart_to_purchase_pct
FROM stage_counts
ORDER BY campaign ASC;
