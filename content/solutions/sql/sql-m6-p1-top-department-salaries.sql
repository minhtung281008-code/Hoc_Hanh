WITH ranked AS (
    SELECT
        dept,
        emp_name,
        salary,
        DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS rnk
    FROM employees
)
SELECT dept, emp_name, salary, rnk
FROM ranked
WHERE rnk <= 2
ORDER BY dept ASC, rnk ASC, emp_name ASC;
