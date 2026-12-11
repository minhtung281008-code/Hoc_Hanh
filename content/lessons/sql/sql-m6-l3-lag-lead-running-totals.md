# Phân tích Chuỗi thời gian với LAG / LEAD & Tổng lũy kế Pareto

Hai mẫu câu hỏi kinh điển nhất trong phỏng vấn và thực chiến Data Analytics là: **tăng trưởng theo chu kỳ (MoM / YoY Growth)** và **tổng lũy kế / phân tích Pareto (80/20)**. Cả hai đều được giải quyết gọn gàng bằng Window Functions mà không cần `SELF JOIN` phức tạp.

## 1. Tính tăng trưởng tháng-qua-tháng (MoM Growth) với `LAG()`

`LAG(revenue) OVER (ORDER BY month)` lấy giá trị `revenue` của dòng ngay trước đó (dòng đầu tiên không có dòng trước sẽ nhận `NULL`). Ngược lại, `LEAD()` nhìn sang dòng kế tiếp.

```sql
WITH lagged AS (
    SELECT
        quarter,
        bookings,
        LAG(bookings) OVER (ORDER BY quarter ASC) AS prev_bookings
    FROM quarterly_metrics
)
SELECT
    quarter,
    bookings,
    prev_bookings,
    ROUND((bookings - prev_bookings) * 100.0 / NULLIF(prev_bookings, 0), 2) AS qoq_pct
FROM lagged
ORDER BY quarter ASC;
```

> **Cạm bẫy thực tế:** Nếu tháng trước có `revenue = 0` (ví dụ hệ thống tạm ngừng bán hàng), phép chia `(revenue - prev_rev) * 100.0 / prev_rev` sẽ gây lỗi chia cho 0 hoặc sinh `Infinity`. Bọc **`NULLIF(prev_rev, 0)`** đảm bảo tỷ lệ tăng trưởng trả về `NULL` một cách chuẩn xác và an toàn.

## 2. Tổng lũy kế & Tỷ trọng Pareto (`SUM() OVER`)

Phân tích Pareto sắp xếp các sản phẩm theo doanh thu giảm dần (`ORDER BY revenue DESC, product_id ASC`) rồi tính tổng lũy kế và tỷ lệ phần trăm tích lũy trên tổng doanh thu toàn bảng:

```sql
SELECT
    product_id,
    revenue,
    SUM(revenue) OVER (
        ORDER BY revenue DESC, product_id ASC
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS running_total,
    ROUND(
        SUM(revenue) OVER (
            ORDER BY revenue DESC, product_id ASC
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) * 100.0 / NULLIF(SUM(revenue) OVER (), 0),
        2
    ) AS cum_pct
FROM product_sales
ORDER BY revenue DESC, product_id ASC;
```

Chú ý `SUM(revenue) OVER ()` (không có `PARTITION BY` hay `ORDER BY`) cho phép lấy **tổng toàn bảng** trên mọi dòng chỉ trong một câu truy vấn duy nhất.
