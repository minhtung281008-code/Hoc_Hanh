SELECT
    dept,
    COUNT(*) AS total_staff,
    COUNT(bonus) AS bonused_staff,
    ROUND(AVG(bonus), 2) AS avg_bonused,
    ROUND(AVG(COALESCE(bonus, 0.0)), 2) AS avg_all_zero_filled
FROM staff_bonuses
GROUP BY dept
ORDER BY dept ASC;
