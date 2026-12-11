# Chuỗi nhiều CTE liên hoàn (Chained CTEs) & So sánh với Trung bình Nhóm

Khi bài toán phân tích đòi hỏi nhiều bước tuần tự — ví dụ: lọc bỏ đơn hủy $\rightarrow$ tính tổng theo danh mục $\rightarrow$ đối chiếu từng sản phẩm với mức trung bình của chính danh mục đó — việc lồng 3–4 lớp subquery sẽ khiến câu SQL cực kỳ khó đọc và khó bảo trì. **Chuỗi nhiều CTE (Chained CTEs)** giải quyết triệt để vấn đề này bằng cách tách truy vấn thành đường ống tuyến tính từ trên xuống dưới.

## 1. Cú pháp chuỗi CTE liên hoàn

Bạn chỉ viết từ khóa `WITH` **một lần duy nhất**, các CTE tiếp theo ngăn cách nhau bằng dấu phẩy `,` và có thể đọc trực tiếp kết quả của các CTE đứng trước nó:

```sql
WITH valid_sales AS (
    SELECT product_id, category, amount
    FROM sales
    WHERE status = 'completed' AND amount > 0
),
category_stats AS (
    SELECT
        category,
        AVG(amount) AS avg_amount
    FROM valid_sales
    GROUP BY category
)
SELECT
    v.product_id,
    v.category,
    v.amount,
    ROUND(c.avg_amount, 2) AS category_avg
FROM valid_sales AS v
INNER JOIN category_stats AS c
    ON v.category = c.category
WHERE v.amount > c.avg_amount
ORDER BY v.category ASC, v.product_id ASC;
```

## 2. Tư duy tách lớp: Staging $\rightarrow$ Aggregation $\rightarrow$ Presentation

Một cấu trúc CTE tốt trong phân tích dữ liệu thường tuân theo 3 tầng rõ rệt:
1. **Tầng làm sạch (Staging CTE):** Chuẩn hóa chuỗi/ngày, lọc bỏ bản ghi lỗi hoặc đơn bị hủy, khử trùng lặp.
2. **Tầng tổng hợp (Metrics CTE):** Tính các thước đo theo nhóm (`GROUP BY`), tính tổng toàn cục hoặc mức chuẩn (benchmark).
3. **Tầng trình bày (Final `SELECT`):** Nối kết quả chi tiết với bảng chuẩn để so sánh, tính tỷ trọng, làm tròn và sắp xếp đầu ra.

Nhờ kiến trúc tách lớp này, bạn có thể kiểm thử độc lập từng CTE bằng cách đổi nhanh câu `SELECT` cuối cùng thành `SELECT * FROM valid_sales;` mà không cần phá vỡ phần còn lại của truy vấn.
