# Phân vùng (PARTITION BY), Khung cửa sổ (ROWS BETWEEN) & Khử trùng lặp bằng ROW_NUMBER

Điểm mạnh nhất của **Window Functions** so với `GROUP BY` là khả năng tính toán trên một tập dòng liên quan mà **không làm sụp đổ (collapse)** số lượng dòng gốc. Ba thành phần cấu tạo mệnh đề `OVER (...)` gồm: `PARTITION BY`, `ORDER BY` và **Window Frame** (`ROWS BETWEEN ...`).

## 1. Khử trùng lặp giữ bản ghi mới nhất bằng `ROW_NUMBER()`

Trong bảng nhật ký cảm biến (`device_readings`), một thiết bị có thể gửi trạng thái nhiều lần, thậm chí có hai bản ghi cùng mốc thời gian `recorded_at`. Để lấy đúng **1 bản ghi mới nhất cho mỗi `device_id`** một cách tất định (deterministic), ta luôn thêm cột phá vỡ đồng hạng (**tie-breaker**) như `reading_id DESC`:

```sql
WITH ranked AS (
    SELECT
        device_id,
        reading_id,
        recorded_at,
        state,
        ROW_NUMBER() OVER (
            PARTITION BY device_id
            ORDER BY recorded_at DESC, reading_id DESC
        ) AS rn
    FROM device_readings
)
SELECT device_id, reading_id, recorded_at, state
FROM ranked
WHERE rn = 1
ORDER BY device_id ASC;
```

## 2. Phân biệt `ROWS BETWEEN` và `RANGE BETWEEN`

Khi viết `SUM(revenue) OVER (ORDER BY sale_date)`, khung mặc định của SQL là **`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`**. Nếu có hai dòng cùng giá trị `sale_date`, `RANGE` sẽ cộng gộp **cả hai dòng** ngay tại dòng đầu tiên!

Để tính tổng lũy kế hoặc trung bình trượt (Moving Average 7 ngày) chính xác theo vị trí từng dòng, hãy luôn khai báo tường minh **`ROWS BETWEEN`**:

- Tổng lũy kế từ đầu đến dòng hiện tại: `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`
- Trung bình trượt 3 dòng gần nhất: `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW`
- Tổng toàn phân vùng: `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`
