SELECT
    e.employee_id,
    e.emp_name AS employee_name,
    m.emp_name AS manager_name,
    e.salary   AS employee_salary,
    m.salary   AS manager_salary
FROM employees AS e
INNER JOIN employees AS m
    ON e.reports_to = m.employee_id
WHERE e.salary > m.salary
ORDER BY e.employee_id ASC;
