# NumPy `ndarray`, Vectorization & Thống kê mô tả xử lý `NaN`

Bài học bổ sung này lấp khoảng trống quan trọng giữa Python thuần và Khoa học Dữ liệu: thay vì dùng vòng lặp `for` chậm chạp trên `list`, **NumPy** cung cấp mảng đồng nhất `ndarray` lưu liên tục trong bộ nhớ và thực thi phép toán ở tầng C.

## 1. Khởi tạo `ndarray` và Vectorization

Mọi phép toán số học trên `ndarray` đều được áp dụng đồng thời lên toàn bộ phần tử (*vectorization*) cùng cơ chế *broadcasting* khi kết hợp mảng với một hằng số vô hướng (*scalar*).

```python
import numpy as np

arr = np.asarray([10, 12, None, 14, 100], dtype=float)
# None tu dong duoc chuyen thanh np.nan khi ep kieu float
print(arr.dtype, arr.shape)  # float64 (5,)
```

## 2. Xử lý giá trị thiếu `np.nan` trong thống kê mô tả

Trong dữ liệu thực tế, giá trị khuyết thiếu thường xuất hiện dưới dạng `np.nan`. Nếu bạn gọi `np.mean(arr)` hoặc `np.std(arr)` trên mảng có chứa dù chỉ một phần tử `np.nan`, kết quả trả về sẽ bị "lan truyền" thành `nan`.

Để tính thống kê bỏ qua giá trị thiếu, NumPy cung cấp bộ hàm `nan*`:
- `np.nanmean(arr)`: trung bình cộng bỏ qua `NaN`.
- `np.nanstd(arr)`: độ lệch chuẩn tổng thể (*population standard deviation*, `ddof=0`) bỏ qua `NaN`.
- `np.isnan(arr)`: tạo mặt nạ boolean đánh dấu vị trí `NaN` (lưu ý không bao giờ viết `x == np.nan` vì kết quả luôn là `False`).

## 3. Chuẩn hóa Z-Score và lọc ngoại lai (*Boolean Masking*)

Z-Score đo khoảng cách từ mỗi điểm dữ liệu đến giá trị trung bình tính theo đơn vị độ lệch chuẩn:

$$z_i = \frac{x_i - \mu}{\sigma}$$

Hai trường hợp biên bắt buộc phải xử lý khi lọc ngoại lai bằng Z-Score:
1. **Mảng rỗng hoặc toàn bộ là `NaN`**: không có phần tử hợp lệ nào, trả về mảng rỗng `np.array([], dtype=float)`.
2. **Mảng hằng số (`std == 0`)**: mọi giá trị hợp lệ đều bằng nhau nên không có điểm nào là ngoại lai; nếu chia trực tiếp cho `std` sẽ phát sinh cảnh báo chia 0 và tạo ra `NaN`. Khi `std == 0`, chỉ cần giữ nguyên các giá trị không phải `NaN`.

Với *boolean masking* (`valid[np.abs(z) <= threshold]`), bạn có thể lọc toàn bộ mảng chỉ bằng một biểu thức ngắn gọn, sạch sẽ và cực kỳ nhanh.
