# Ràng buộc toàn vẹn dữ liệu: NOT NULL, UNIQUE, CHECK và DEFAULT

Trong hệ quản trị cơ sở dữ liệu quan hệ, dữ liệu bẩn (giá âm, ngày giao hàng trước ngày đặt hàng, mã sản phẩm trùng lặp, cột bắt buộc bị bỏ trống) là nguồn gốc phổ biến nhất của sai lệch báo cáo. Thay vì chỉ kiểm tra ở tầng ứng dụng, SQL cung cấp hệ thống **ràng buộc toàn vẹn (Constraints)** ngay ở mức lược đồ bảng.

## 1. Bốn ràng buộc cột nền tảng

- **`NOT NULL`**: Cấm giá trị `NULL` xuất hiện trong cột. Dùng cho các thuộc tính định danh hoặc bắt buộc như `email`, `order_date`, `unit_price`.
- **`UNIQUE`**: Đảm bảo không có hai dòng nào trùng giá trị ở cột (hoặc tổ hợp cột) được chỉ định. Rất quan trọng cho **khóa tự nhiên (Natural Keys)** như mã SKU, số CCCD, hoặc email người dùng.
- **`CHECK (biểu_thức)`**: Ép mọi bản ghi phải thỏa mãn điều kiện logic miền giá trị, ví dụ `unit_price > 0`, `quantity >= 1`, hoặc ràng buộc liên cột `ship_date >= order_date`.
- **`DEFAULT giá_trị`**: Tự động điền giá trị mặc định nếu câu lệnh `INSERT` không cung cấp cột đó (ví dụ `status VARCHAR DEFAULT 'pending'`).

```sql
CREATE TABLE orders (
    order_id   INTEGER PRIMARY KEY,
    order_code VARCHAR NOT NULL UNIQUE,
    order_date DATE NOT NULL,
    ship_date  DATE,
    unit_price DOUBLE NOT NULL CHECK (unit_price > 0),
    quantity   INTEGER NOT NULL CHECK (quantity > 0),
    status     VARCHAR NOT NULL DEFAULT 'pending',
    CHECK (ship_date IS NULL OR ship_date >= order_date)
);
```

## 2. Kiểm toán dữ liệu bẩn từ hệ thống nguồn (Data Quality Audit)

Trong thực tế Data Engineering, dữ liệu đổ về vùng staging (CSV, API, kho dữ liệu phân tích như DuckDB) thường **chưa gắn ràng buộc** để tránh làm gãy pipeline nạp dữ liệu. Khi đó, kỹ sư dữ liệu phải tự viết truy vấn `SELECT` để phát hiện vi phạm trước khi chuyển sang bảng sạch:

1. **Phát hiện trùng khóa tự nhiên (`UNIQUE` violation):**
   ```sql
   SELECT sku, COUNT(*) AS dup_count
   FROM raw_products
   WHERE sku IS NOT NULL
   GROUP BY sku
   HAVING COUNT(*) > 1;
   ```
2. **Phát hiện vi phạm miền giá trị (`CHECK` violation):**
   ```sql
   SELECT order_id, order_date, ship_date, unit_price
   FROM raw_orders
   WHERE unit_price <= 0
      OR (ship_date IS NOT NULL AND ship_date < order_date);
   ```

> **Lưu ý về logic ba giá trị (`NULL`):** Biểu thức `ship_date < order_date` trả về `UNKNOWN` nếu một trong hai cột là `NULL`, nên không tự động lọt vào `WHERE`. Nếu quy tắc nghiệp vụ cấm `NULL`, bạn luôn phải kiểm tra tường minh `col IS NULL`.
