# NumPy Broadcasting, Boolean Masking và Lọc Ngoại lai IQR

Hai cơ chế giúp NumPy vượt xa vòng lặp Python thuần về tốc độ lẫn độ gọn là **Boolean Masking** (lọc dữ liệu theo mảng điều kiện) và **Broadcasting** (tự động mở rộng chiều mảng khi thực hiện phép toán phần tử).

## 1. Boolean Masking và kết hợp nhiều điều kiện

Khi so sánh một mảng `arr` với ngưỡng số, NumPy trả về mảng `bool` cùng hình dạng. Trong NumPy, **luôn dùng `&`, `|`, `~` kèm dấu ngoặc đơn** thay cho `and`, `or`, `not`:

```python
import numpy as np

arr = np.array([10.0, 12.0, np.nan, 15.0, 100.0])
valid = arr[~np.isnan(arr)]
q1, q3 = np.nanpercentile(valid, [25, 75])
iqr = q3 - q1
inliers = valid[(valid >= q1 - 1.5 * iqr) & (valid <= q3 + 1.5 * iqr)]
```

Lưu ý đặc biệt về `NaN`:
- `np.percentile` sẽ trả về `NaN` ngay khi mảng có dù chỉ một giá trị `NaN`.
- Hãy lọc bỏ `NaN` trước bằng `~np.isnan(arr)` hoặc dùng `np.nanpercentile`.
- Khi mảng là hằng số (`IQR == 0`), công thức `[q1 - 1.5 * 0, q3 + 1.5 * 0]` giữ nguyên toàn bộ giá trị bằng `q1` mà không gây chia cho 0.

## 2. Quy tắc Broadcasting cho ma trận khoảng cách

Broadcasting so khớp hình dạng hai mảng **từ chiều ngoài cùng bên phải sang trái**: hai chiều tương thích khi bằng nhau hoặc một trong hai bằng `1`.

Để tính ma trận khoảng cách Euclid $N \times N$ giữa $N$ điểm trong không gian $D$ chiều mà không cần vòng lặp lồng nhau, ta chèn trục mới bằng `None` (tương đương `np.newaxis`):

```python
# pts có shape (N, D)
diff = pts[:, None, :] - pts[None, :, :]   # shape (N, N, D)
dist_matrix = np.sqrt(np.sum(diff ** 2, axis=-1))  # shape (N, N)
```

Kỹ thuật này biến đoạn mã hai vòng lặp $O(N^2)$ thành phép toán vector hóa chạy trực tiếp ở tầng C.
