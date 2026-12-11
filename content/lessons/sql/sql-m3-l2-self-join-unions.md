# SELF JOIN phân cấp & Hợp nhất tập kết quả bằng UNION / UNION ALL

Nếu `INNER`/`LEFT JOIN` nối hai bảng khác nhau theo chiều ngang, thì **SELF JOIN** nối một bảng với chính nó để khai thác quan hệ phân cấp, còn **UNION / UNION ALL** xếp chồng các tập kết quả có cùng cấu trúc cột theo chiều dọc.

## 1. SELF JOIN: Khai thác quan hệ cha–con trong cùng một bảng

Trong bảng `employees(employee_id, emp_name, manager_id, salary)`, cột `manager_id` tham chiếu ngược về `employee_id` của chính bảng `employees`. Để so sánh thông tin nhân viên với quản lý trực tiếp, ta đặt hai **bí danh (alias)** khác nhau cho cùng một bảng:

```sql
SELECT
    e.employee_id,
    e.emp_name AS employee_name,
    m.emp_name AS manager_name,
    e.salary   AS employee_salary,
    m.salary   AS manager_salary
FROM employees AS e
INNER JOIN employees AS m
    ON e.manager_id = m.employee_id
WHERE e.salary > m.salary
ORDER BY e.employee_id ASC;
```

- Dùng `INNER JOIN` khi chỉ xét nhân viên **có quản lý** (loại bỏ CEO có `manager_id IS NULL`).
- Dùng `LEFT JOIN` nếu muốn hiển thị cả CEO với cột `manager_name` là `NULL`.

## 2. UNION vs UNION ALL: Xếp chồng dữ liệu theo chiều dọc

Khi cần gộp dữ liệu từ hai bảng có lược đồ tương thích (ví dụ `active_suppliers` và `archived_suppliers`), cả hai câu `SELECT` phải có **cùng số lượng cột** và **kiểu dữ liệu tương thích** theo từng vị trí:

```sql
SELECT supplier_id, company_name, 'active' AS source_status
FROM active_suppliers
UNION ALL
SELECT supplier_id, company_name, 'archived' AS source_status
FROM archived_suppliers
ORDER BY supplier_id ASC, source_status ASC;
```

### Khác biệt hiệu năng và ngữ nghĩa
- **`UNION`**: Tự động loại bỏ các dòng trùng lặp hoàn toàn giữa hai tập kết quả (phải tốn chi phí sort/hash deduplication).
- **`UNION ALL`**: Giữ nguyên mọi dòng kể cả trùng lặp, chạy nhanh hơn đáng kể. Hãy mặc định dùng `UNION ALL` khi các nguồn vốn đã tách biệt hoặc có cột nhãn `source_status` phân biệt, và chỉ dùng `UNION` khi thực sự cần khử trùng lặp.
- Lưu ý: Mệnh đề `ORDER BY` cuối cùng áp dụng cho **toàn bộ kết quả sau khi gộp**, sử dụng tên cột của câu `SELECT` đầu tiên.
