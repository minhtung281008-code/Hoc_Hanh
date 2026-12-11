# Lọc dữ liệu `WHERE`, Xử lý `NULL` & Sắp xếp `ORDER BY`

Lọc sai điều kiện `NULL` là một trong những nguyên nhân phổ biến nhất khiến câu truy vấn SQL nhìn có vẻ đúng nhưng vẫn nhận `WA` ở các hidden test. Bài học này giúp bạn kiểm soát chặt logic 3 giá trị trong SQL và sắp xếp kết quả có tính tất định.

## 1. Logic 3 giá trị và bẫy `NULL` trong `WHERE`

Trong SQL, `NULL` **không phải là số 0 và cũng không phải chuỗi rỗng** — nó biểu thị "không biết / chưa có giá trị". Vì vậy:
- Mọi phép so sánh thông thường `gpa = NULL`, `gpa != NULL`, `gpa > 3.0` khi gặp `NULL` đều cho kết quả `UNKNOWN` (bị loại khỏi `WHERE`).
- Muốn kiểm tra giá trị rỗng, bạn **bắt buộc** dùng `IS NULL` hoặc `IS NOT NULL`.
- Khi cần thay thế `NULL` bằng giá trị mặc định trong phép tính, hãy dùng `COALESCE(col, 0)`.

```sql
SELECT id, full_name, gpa
FROM students
WHERE is_active = TRUE
  AND gpa IS NOT NULL
  AND gpa >= 3.0;
```

## 2. Kết hợp điều kiện với `AND`, `OR`, `IN`, `BETWEEN`

Luôn dùng dấu ngoặc đơn `(...)` khi trộn lẫn `AND` và `OR`, vì `AND` có độ ưu tiên cao hơn `OR`. Ngoài ra, `col IN ('A', 'B')` ngắn gọn hơn chuỗi `OR`, còn `BETWEEN a AND b` lấy cả hai đầu mút `[a, b]`.

## 3. Sắp xếp tất định với `ORDER BY` và `LIMIT`

Khi hai dòng có cùng điểm `gpa`, nếu bạn chỉ viết `ORDER BY gpa DESC`, thứ tự giữa chúng có thể thay đổi tùy động cơ truy vấn. Hãy luôn thêm cột phụ làm khóa phá hòa (*tie-breaker*), ví dụ `ORDER BY gpa DESC, id ASC`, để kết quả luôn ổn định 100% ở chế độ chấm `orderSensitive: true`.
