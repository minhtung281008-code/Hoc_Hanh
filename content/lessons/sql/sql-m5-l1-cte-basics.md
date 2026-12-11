# Common Table Expressions (`CTE` / `WITH`) & Truy vấn đa tầng

Bài học bổ sung này lấp khoảng trống quan trọng của các khóa SQL cơ bản: khi bài toán phân tích cần nhiều bước tổng hợp nối tiếp nhau (ví dụ: lọc đơn hàng hợp lệ -> cộng doanh thu từng khách -> tính tổng doanh thu toàn hệ thống -> chia lấy tỷ trọng), việc lồng 3–4 tầng *subquery* trong `FROM` khiến câu lệnh cực kỳ khó đọc và dễ sai. **CTE (*Common Table Expression*)** giải quyết triệt để vấn đề này.

## 1. Cấu trúc một chuỗi CTE đa tầng

Một mệnh đề `WITH` có thể khai báo nhiều bảng tạm logic nối tiếp nhau, ngăn cách bằng dấu phẩy. CTE đứng sau có thể truy vấn trực tiếp kết quả của CTE đứng trước như một bảng bình thường:

```sql
WITH valid_orders AS (
    SELECT customer_id, amount
    FROM orders
    WHERE status = 'completed'
),
customer_totals AS (
    SELECT customer_id, SUM(amount) AS total_revenue
    FROM valid_orders
    GROUP BY customer_id
),
grand_total AS (
    SELECT SUM(total_revenue) AS overall_revenue
    FROM customer_totals
)
SELECT
    c.customer_id,
    c.total_revenue,
    CAST(c.total_revenue AS DOUBLE) / g.overall_revenue AS revenue_share
FROM customer_totals c
CROSS JOIN grand_total g
ORDER BY revenue_share DESC, c.customer_id ASC;
```

## 2. Lợi ích khi viết CTE trong phân tích dữ liệu

1. **Đọc từ trên xuống dưới**: mỗi CTE đại diện cho một bước biến đổi dữ liệu rõ ràng, gần với tư duy pipeline của Pandas.
2. **Tái sử dụng trong cùng câu truy vấn**: có thể tham chiếu cùng một CTE nhiều lần (ví dụ tự `JOIN` hoặc kết hợp `CROSS JOIN`).
3. **Dễ kiểm thử từng bước**: khi debug, bạn chỉ cần tạm đổi phần `SELECT` cuối cùng thành `SELECT * FROM customer_totals` để kiểm tra dữ liệu trung gian.

Lưu ý luôn ép kiểu sang `DOUBLE` trước phép chia tỷ trọng để câu lệnh chạy nhất quán trên cả DuckDB, MySQL lẫn T-SQL!
