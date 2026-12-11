# Kết nối đa bảng với INNER JOIN, LEFT JOIN & Anti-Join

Trong mô hình chuẩn hóa (như lược đồ thương mại **Northwind** gồm `customers`, `orders`, `order_details`, `products`, `categories`), dữ liệu kinh doanh nằm rải rác ở nhiều bảng. Mệnh đề `JOIN` cho phép ghép các bảng lại theo khóa chung để trả lời câu hỏi phân tích.

## 1. Phân biệt INNER JOIN, LEFT JOIN và RIGHT JOIN

- **`INNER JOIN`**: Chỉ giữ các cặp dòng khớp điều kiện `ON` ở **cả hai bảng**. Nếu một sản phẩm chưa từng được bán hoặc một danh mục chưa có sản phẩm, nó sẽ bị loại khỏi kết quả.
- **`LEFT JOIN` (LEFT OUTER JOIN)**: Giữ **toàn bộ dòng bảng bên trái**, ghép thêm dữ liệu khớp từ bảng bên phải. Nếu không có dòng khớp, các cột của bảng phải nhận giá trị `NULL`.
- **`RIGHT JOIN`**: Đối xứng với `LEFT JOIN` (giữ toàn bộ bảng bên phải). Trong thực tế chuẩn mã sạch, lập trình viên thường đảo thứ tự bảng và dùng `LEFT JOIN` để dễ đọc từ trên xuống dưới.

## 2. Quy tắc đặt điều kiện lọc `ON` vs `WHERE` trong `LEFT JOIN`

Một lỗi kinh điển khi viết `LEFT JOIN` là đặt điều kiện lọc cột của bảng phải vào mệnh đề `WHERE`:

```sql
-- SAI: biến LEFT JOIN thành INNER JOIN ngầm!
SELECT c.customer_id, o.order_id
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id
WHERE o.status = 'completed';

-- ĐÚNG: đặt bộ lọc bảng phải ngay trong ON để giữ khách chưa có đơn hoàn tất
SELECT c.customer_id, o.order_id
FROM customers c
LEFT JOIN orders o
    ON c.customer_id = o.customer_id
   AND o.status = 'completed';
```

## 3. Mẫu Anti-Join: Tìm bản ghi "chưa từng phát sinh"

Để tìm nhà cung cấp chưa từng phát sinh lô hàng nào, ta kết hợp `LEFT JOIN` với `WHERE s.shipment_id IS NULL` (hoặc dùng `NOT EXISTS`):

```sql
SELECT p.supplier_id, p.supplier_name
FROM suppliers AS p
LEFT JOIN shipments AS s
    ON p.supplier_id = s.supplier_id
WHERE s.shipment_id IS NULL
ORDER BY p.supplier_id ASC;
```

**Tại sao KHÔNG nên dùng `NOT IN (SELECT customer_id FROM orders)`?** Vì nếu bảng `orders` có dù chỉ một dòng mang `customer_id IS NULL`, biểu thức `c.customer_id NOT IN (1, 2, NULL)` đánh giá thành `UNKNOWN` cho **mọi khách hàng**, khiến truy vấn trả về 0 dòng sai hoàn toàn!
