# Tổng hợp dữ liệu: GROUP BY, HAVING & ROLLUP đa cấp

Phân tích dữ liệu hiếm khi dừng ở việc đọc từng giao dịch riêng lẻ. Ta cần gom nhóm hàng nghìn bản ghi thành các chỉ số điều hành theo tháng, khu vực hoặc danh mục thông qua `GROUP BY`, `HAVING` và `ROLLUP`.

## 1. Thứ tự thực thi logic: `WHERE` vs `HAVING`

- **`WHERE`** lọc từng dòng **trước khi** gom nhóm (`GROUP BY`). Không được gọi hàm tổng hợp như `SUM()` hay `COUNT()` trong `WHERE`.
- **`HAVING`** lọc các nhóm **sau khi** đã tính xong hàm tổng hợp.

```sql
SELECT category, COUNT(*) AS order_cnt, SUM(amount) AS total_amount
FROM sales
WHERE status = 'paid'
GROUP BY category
HAVING SUM(amount) >= 1000
ORDER BY total_amount DESC;
```

Quy tắc vàng: Mọi cột xuất hiện trong `SELECT` không nằm trong hàm tổng hợp (`SUM`, `COUNT`, `AVG`, `MIN`, `MAX`) đều phải xuất hiện trong `GROUP BY`.

## 2. Tổng phụ đa cấp với `GROUP BY ROLLUP(...)`

Khi lập báo cáo doanh thu theo `(month, category)`, ban lãnh đạo thường muốn thấy thêm dòng **tổng phụ theo từng tháng** và **tổng cộng toàn kỳ**. Thay vì viết 3 câu `SELECT` nối bằng `UNION ALL`, `ROLLUP(month, category)` sinh ra cả 3 cấp độ chỉ trong một lượt quét:

1. Cấp chi tiết: `(month, category)`
2. Cấp tổng phụ theo tháng: `(month, NULL)`
3. Cấp tổng cộng toàn bảng: `(NULL, NULL)`

```sql
SELECT
    COALESCE(month, 'ALL')    AS month,
    COALESCE(category, 'ALL') AS category,
    SUM(revenue)              AS total_revenue
FROM monthly_sales
GROUP BY ROLLUP (month, category)
ORDER BY month ASC, category ASC;
```

> **Lưu ý về bảng rỗng:** Khi bảng đầu vào có **0 dòng**, `GROUP BY ROLLUP(...)` chuẩn SQL vẫn có thể sinh 1 dòng tổng cộng toàn bảng với giá trị `NULL` trừ khi bạn thêm `HAVING COUNT(*) > 0` để loại bỏ dòng tổng rỗng và trả về đúng **0 dòng** (vẫn giữ nguyên tên các cột).
