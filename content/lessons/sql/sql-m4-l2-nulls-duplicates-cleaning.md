# Xử lý NULL (COUNT, AVG, COALESCE, NULLIF) & Khử trùng lặp dữ liệu

Dữ liệu thu thập ngoài thực tế luôn tồn tại giá trị bị thiếu (`NULL`) và bản ghi trùng lặp do gửi biểu mẫu nhiều lần hoặc đồng bộ lại từ hệ thống nguồn. Nếu không hiểu bản chất xử lý `NULL` trong SQL, các chỉ số trung bình và đếm số lượng rất dễ sai lệch nghiêm trọng.

## 1. Bẫy `NULL` trong `COUNT` và `AVG`

Giả sử phòng ban có 4 nhân viên với cột `bonus`: `[100, 200, NULL, NULL]`.

- `COUNT(*)` đếm **tất cả các dòng** $\rightarrow$ `4`.
- `COUNT(bonus)` chỉ đếm các dòng **khác `NULL`** $\rightarrow$ `2`.
- `AVG(bonus)` chia tổng cho số dòng khác `NULL` (`(100 + 200) / 2`) $\rightarrow$ `150.0`.
- `AVG(COALESCE(bonus, 0))` coi `NULL` là `0` rồi mới lấy trung bình (`(100 + 200 + 0 + 0) / 4`) $\rightarrow$ `75.0`.

Cả hai con số `150.0` và `75.0` đều hợp lệ về mặt toán học nhưng mang **hai ý nghĩa nghiệp vụ hoàn toàn khác nhau**: thưởng trung bình *trên những người được thưởng* vs thưởng trung bình *trên toàn bộ nhân sự*.

## 2. Bộ đôi bảo vệ: `COALESCE` và `NULLIF`

- **`COALESCE(x, y, z)`**: Trả về giá trị đầu tiên khác `NULL`. Dùng để điền giá trị mặc định hoặc ưu tiên nguồn dữ liệu đáng tin cậy hơn.
- **`NULLIF(a, b)`**: Trả về `NULL` nếu `a = b`, ngược lại trả về `a`. Cực kỳ hữu ích trong hai tình huống:
  1. Chuyển chuỗi rỗng `''` thành `NULL`: `NULLIF(TRIM(phone), '')`.
  2. Chống lỗi chia cho 0: `revenue / NULLIF(orders_cnt, 0)`.

## 3. Khử trùng lặp hồ sơ khách hàng (Deduplication)

Khi một khách hàng xuất hiện nhiều lần với cùng `email` (có thể viết hoa/thường khác nhau hoặc thừa khoảng trắng), ta có thể hợp nhất hồ sơ bằng cách chuẩn hóa khóa định danh rồi gom nhóm (`GROUP BY`) kết hợp `MIN()`/`MAX()` hoặc `COALESCE` để giữ lại thông tin đầy đủ nhất (ví dụ ngày đăng ký sớm nhất `MIN(created_at)` và tên/số điện thoại không rỗng).
