# Khóa chính (PRIMARY KEY), Khóa ngoại (FOREIGN KEY) & Quan hệ bảng

Mô hình dữ liệu quan hệ tách thông tin thành nhiều bảng gọn gàng nhằm loại bỏ dư thừa và tránh bất thường khi cập nhật. Hai trụ cột liên kết các bảng lại với nhau là **PRIMARY KEY** và **FOREIGN KEY**.

## 1. PRIMARY KEY: Định danh duy nhất mỗi bản ghi

Một `PRIMARY KEY` kết hợp đồng thời hai tính chất: `NOT NULL` và `UNIQUE`. Mỗi bảng chỉ có duy nhất một khóa chính, có thể là:
- **Khóa thay thế (Surrogate Key):** Số nguyên tự tăng (`customer_id`, `order_id`) không mang ý nghĩa nghiệp vụ, ổn định và gọn nhẹ khi nối bảng.
- **Khóa tổ hợp (Composite Primary Key):** Kết hợp nhiều cột, thường gặp ở bảng trung gian nhiều-nhiều, ví dụ `PRIMARY KEY (order_id, product_id)` trong bảng `order_items`.

## 2. FOREIGN KEY & Toàn vẹn tham chiếu (Referential Integrity)

`FOREIGN KEY` ở bảng con (child table) tham chiếu tới `PRIMARY KEY` (hoặc cột `UNIQUE`) ở bảng cha (parent table), đảm bảo mọi đơn hàng đều thuộc về một khách hàng có thật.

Ba kiểu quan hệ cốt lõi:
1. **Một - Nhiều (1:N):** Một `customer` có nhiều `orders`; cột `customer_id` đặt ở bảng nhiều (`orders`).
2. **Nhiều - Nhiều (N:M):** Một `order` gồm nhiều `products` và một `product` xuất hiện trong nhiều `orders`; tách thành bảng nối `order_items`.
3. **Một - Một (1:1):** Dùng khi tách cột nhạy cảm hoặc dữ liệu ít truy cập sang bảng phụ dùng chung khóa chính.

## 3. Phát hiện bản ghi mồ côi (Orphan Foreign Keys)

Khi nhận dữ liệu thô từ các bảng chưa bật `FOREIGN KEY`, bản ghi ở bảng con có thể trỏ tới `customer_id` không tồn tại ở bảng cha, hoặc mang giá trị `NULL`. Cách chuẩn nhất để tìm **orphan records** là dùng `LEFT JOIN ... WHERE parent.pk IS NULL` (an toàn hơn `NOT IN` khi có `NULL`):

```sql
SELECT o.order_id, o.customer_id
FROM orders AS o
LEFT JOIN customers AS c
    ON o.customer_id = c.customer_id
WHERE c.customer_id IS NULL
ORDER BY o.order_id ASC;
```

Truy vấn này bắt trọn cả hai trường hợp: `o.customer_id IS NULL` lẫn `o.customer_id` không khớp bất kỳ dòng nào trong `customers`. Ngược lại, để trích xuất tập bản ghi hợp lệ cho tầng phân tích sạch, ta kết hợp `INNER JOIN` (hoặc `EXISTS`) cùng các điều kiện kiểm tra miền giá trị.
