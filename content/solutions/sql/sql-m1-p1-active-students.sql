SELECT id, full_name, gpa
FROM students
WHERE is_active = TRUE
  AND gpa IS NOT NULL
  AND gpa >= 3.0
ORDER BY gpa DESC, id ASC;
