# Chính sách ON DELETE & Nguyên lý Chỉ mục (Indexes)

Khi thiết kế cơ sở dữ liệu quan hệ, hai câu hỏi kiến trúc quan trọng nhất ở giai đoạn vận hành là: **Điều gì xảy ra khi xóa bản ghi cha?** và **Làm sao truy vấn vẫn nhanh khi bảng phình to lên hàng triệu dòng?**

## 1. Chính sách xóa tham chiếu (`ON DELETE`)

Khi một khách hàng trong bảng `customers` bị xóa nhưng vẫn còn đơn hàng trong `orders`, hệ quản trị SQL xử lý theo một trong ba chiến lược chính:

- **`ON DELETE RESTRICT` / `NO ACTION` (mặc định an toàn):** Ngăn chặn lệnh `DELETE` nếu vẫn còn dòng con tham chiếu. Phù hợp với dữ liệu tài chính, hóa đơn kế toán không được phép mất dấu vết.
- **`ON DELETE SET NULL`:** Giữ lại dòng con ở `orders` nhưng chuyển `customer_id` thành `NULL` (cột FK phải cho phép `NULL`). Hữu ích khi muốn bảo toàn doanh thu lịch sử dù tài khoản khách hàng đã bị xóa.
- **`ON DELETE CASCADE`:** Tự động xóa toàn bộ dòng con thuộc về bản ghi cha đó. Chỉ nên dùng cho thực thể phụ thuộc chặt (như `order_items` thuộc `orders`), tránh lạm dụng vì dễ gây xóa dây chuyền ngoài ý muốn.

> **Lưu ý trên DuckDB:** Vì DuckDB là engine phân tích (OLAP) lưu trữ dạng cột, nó không hỗ trợ `ON DELETE CASCADE` hay `ON DELETE SET NULL`. Trong thực hành làm sạch dữ liệu, người ta thường đánh dấu `is_deleted` (soft delete) hoặc lọc tập bản ghi hợp lệ bằng truy vấn `SELECT`.

## 2. Nguyên lý Chỉ mục (Indexes)

Không có index, database phải quét toàn bộ bảng (**Full Table Scan**, độ phức tạp $O(N)$). Khi tạo **Index** (thường là B-Tree trong MySQL/T-SQL), hệ thống duy trì cấu trúc cây đã sắp xếp giúp tìm kiếm theo điều kiện `WHERE`, `JOIN`, `ORDER BY` với độ phức tạp $O(\log N)$.

```sql
CREATE INDEX idx_orders_customer_date
ON orders (customer_id, order_date);
```

### Đánh đổi khi đánh Index
- **Lợi ích:** Tăng tốc vượt bậc các truy vấn đọc có tính chọn lọc cao (`=`, `BETWEEN`, `JOIN` trên khóa ngoại).
- **Chi phí:** Tốn thêm dung lượng đĩa và làm chậm `INSERT`/`UPDATE`/`DELETE` vì mỗi lần ghi phải cập nhật cả cây index.
- **Quy tắc tiền tố trái (Leftmost Prefix):** Composite index `(customer_id, order_date)` hỗ trợ tốt lọc theo `customer_id` hoặc `(customer_id, order_date)`, nhưng không tối ưu nếu chỉ lọc riêng theo `order_date`.
