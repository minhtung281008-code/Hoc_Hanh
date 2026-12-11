# Chuẩn hóa Chuỗi, Ngày tháng & Biểu thức Điều kiện CASE WHEN

Trước khi nối bảng hoặc gom nhóm, dữ liệu dạng văn bản và thời gian hầu như luôn cần bước **chuẩn hóa (Normalization)**. Một địa chỉ email `'  An.Nguyen@Example.COM '` và `'an.nguyen@example.com'` là cùng một người, nhưng SQL sẽ coi là hai chuỗi khác nhau nếu không làm sạch trước.

## 1. Các hàm chuẩn hóa chuỗi cốt lõi

- **`TRIM(s)`**: Cắt bỏ khoảng trắng thừa ở đầu và cuối chuỗi.
- **`LOWER(s)` / `UPPER(s)`**: Đưa toàn bộ ký tự về chữ thường hoặc chữ hoa (chuẩn cho email, mã vùng, tag).
- **`REPLACE(s, old, new)`**: Thay thế chuỗi con cố định, ví dụ loại bỏ dấu gạch ngang `'-'` và khoảng trắng `' '` trong số điện thoại.
- **`REGEXP_REPLACE(s, '[^0-9]', '', 'g')`** (DuckDB): Giữ lại duy nhất các chữ số từ chuỗi số điện thoại lộn xộn như `'(090) 123-4567'`.
- **`NULLIF(TRIM(s), '')`**: Biến chuỗi chỉ toàn khoảng trắng thành `NULL` chuẩn chỉnh.

```sql
SELECT
    id,
    LOWER(TRIM(email)) AS clean_email,
    NULLIF(REGEXP_REPLACE(COALESCE(phone, ''), '[^0-9]', '', 'g'), '') AS clean_phone
FROM raw_contacts;
```

## 2. Trích xuất mốc thời gian & Ép kiểu `CAST`

Trong báo cáo theo chu kỳ tháng, ta chuyển cột `DATE` về nhãn `'YYYY-MM'` bằng `STRFTIME(order_date, '%Y-%m')` hoặc cắt về ngày đầu tháng bằng `DATE_TRUNC('month', order_date)`. Khi dữ liệu số hoặc ngày đang bị lưu ở kiểu `VARCHAR`, dùng `CAST(col AS DOUBLE)` hoặc `TRY_CAST(col AS DATE)` (trả về `NULL` thay vì báo lỗi nếu gặp chuỗi hỏng).

## 3. Phân loại dữ liệu bằng `CASE WHEN`

`CASE WHEN` đóng vai trò rẽ nhánh điều kiện ngay trong câu lệnh `SELECT` hoặc bên trong hàm tổng hợp (Conditional Aggregation):

```sql
SELECT
    category,
    SUM(CASE WHEN amount >= 0 THEN amount ELSE 0 END) AS gross_sales,
    COUNT(CASE WHEN status = 'refunded' THEN 1 END)   AS refund_count
FROM transactions
GROUP BY category;
```
