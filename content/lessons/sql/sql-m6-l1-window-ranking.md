# Window Functions: Xếp hạng với `ROW_NUMBER`, `RANK` & `DENSE_RANK`

Khác với `GROUP BY` gộp nhiều dòng thành một dòng tổng hợp duy nhất, **Window Functions** tính toán trên một "cửa sổ" các dòng liên quan thông qua mệnh đề `OVER (PARTITION BY ... ORDER BY ...)` mà **vẫn giữ nguyên từng dòng chi tiết**. Đây là kỹ năng xuất hiện thường xuyên nhất trong các bài kiểm tra SQL phân tích dữ liệu.

## 1. Phân biệt `ROW_NUMBER()`, `RANK()` và `DENSE_RANK()`

Giả sử trong một phòng ban có 4 nhân viên với mức lương giảm dần là `100, 100, 90, 80`:

| Mức lương | `ROW_NUMBER()` | `RANK()` | `DENSE_RANK()` |
| :--- | :---: | :---: | :---: |
| `100` | 1 | 1 | 1 |
| `100` | 2 | 1 | 1 |
| `90` | 3 | 3 | 2 |
| `80` | 4 | 4 | 3 |

- `ROW_NUMBER()`: đánh số liên tiếp `1, 2, 3, 4` và phá vỡ thế đồng hạng một cách tùy ý (dễ gây `WA` nếu đề bài yêu cầu giữ đủ mọi nhân viên có mức lương đồng hạng!).
- `RANK()`: cùng mức lương nhận cùng hạng, nhưng nhảy cóc qua hạng tiếp theo (`1, 1, 3`).
- `DENSE_RANK()`: cùng mức lương nhận cùng hạng và **không nhảy cóc** (`1, 1, 2`). Khi đề bài hỏi **"Top-K mức lương cao nhất mỗi phòng ban"**, `DENSE_RANK()` là lựa chọn duy nhất chính xác.

## 2. Mẫu kết hợp CTE + Window Function (Top-N per Group)

Vì SQL không cho phép đặt trực tiếp Window Function trong mệnh đề `WHERE`, mẫu chuẩn tương thích trên cả DuckDB, MySQL và T-SQL là bọc trong một `CTE`:

```sql
WITH ranked AS (
    SELECT
        subject,
        student_name,
        score,
        DENSE_RANK() OVER (PARTITION BY subject ORDER BY score DESC) AS rnk
    FROM exam_scores
)
SELECT subject, student_name, score, rnk
FROM ranked
WHERE rnk <= 2
ORDER BY subject ASC, rnk ASC, student_name ASC;
```

Hãy thử vận dụng mẫu này vào bài tập **Top 2 bậc lương cao nhất theo phòng ban** ngay dưới đây!
