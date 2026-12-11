# Truy vấn con (Subqueries), EXISTS & Khung nhìn (VIEWS)

Khi logic lọc dữ liệu phụ thuộc vào một phép tính trung gian (như mức giá trung bình toàn bảng hoặc sự tồn tại của bản ghi ở bảng liên kết), **Subquery** giúp biểu đạt trực tiếp điều kiện đó. Trong khi đó, **VIEW** giúp đóng gói các câu truy vấn phức tạp để tái sử dụng an toàn.

## 1. Ba dạng Subquery thường gặp

1. **Scalar Subquery (trả về 1 giá trị duy nhất):** Dùng trong `WHERE` hoặc `SELECT`, ví dụ lọc sản phẩm đắt hơn giá trung bình:
   ```sql
   SELECT product_id, product_name, unit_price
   FROM products
   WHERE unit_price > (SELECT AVG(unit_price) FROM products);
   ```
2. **Derived Table (Subquery trong mệnh đề `FROM`):** Tạo bảng tạm thời ngay trong câu truy vấn (bắt buộc phải có bí danh `AS t`). Đây là tiền thân của `CTE (WITH)` mà bạn sẽ học ở Module 5.
3. **Correlated Subquery với `EXISTS` / `NOT EXISTS`:** Truy vấn con tham chiếu trực tiếp cột từ truy vấn ngoài và chỉ kiểm tra xem có tồn tại ít nhất một dòng thỏa điều kiện hay không:
   ```sql
   SELECT c.customer_id, c.company_name
   FROM customers AS c
   WHERE NOT EXISTS (
       SELECT 1
       FROM orders AS o
       WHERE o.customer_id = c.customer_id
   )
   ORDER BY c.customer_id ASC;
   ```

> **Tại sao `NOT EXISTS` an toàn tuyệt đối với `NULL`?** Bởi `EXISTS` chỉ kiểm tra có/không dòng thỏa `o.customer_id = c.customer_id`. Dòng có `o.customer_id IS NULL` không khớp điều kiện bằng và bị bỏ qua lặng lẽ, không làm hỏng cả phép kiểm tra như `NOT IN`.

## 2. Khung nhìn ảo (`CREATE VIEW`)

Một `VIEW` không lưu bản sao vật lý của dữ liệu mà lưu **định nghĩa câu lệnh `SELECT`**. Mỗi lần bạn truy vấn vào view, hệ thống tự động thực thi câu lệnh nền trên dữ liệu mới nhất:

```sql
CREATE VIEW v_category_revenue AS
SELECT c.category_name, SUM(od.unit_price * od.quantity) AS total_revenue
FROM categories c
JOIN products p ON p.category_id = c.category_id
JOIN order_details od ON od.product_id = p.product_id
GROUP BY c.category_name;
```

Views đặc biệt hữu ích để chuẩn hóa định nghĩa KPI dùng chung (doanh thu ròng, khách hàng hoạt động) và phân quyền ẩn các cột nhạy cảm khỏi nhóm phân tích.
