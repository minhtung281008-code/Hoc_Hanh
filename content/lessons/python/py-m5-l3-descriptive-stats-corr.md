# Thống kê mô tả an toàn với `NaN` và Hệ số tương quan Pearson

Trong phân tích dữ liệu thực tế, bảng đặc trưng (*feature matrix*) gần như luôn có ô bị khuyết (`NaN`) hoặc cột hằng số có độ lệch chuẩn bằng `0`. Nếu gọi thẳng `np.mean`, `np.std` hay `np.corrcoef`, kết quả dễ dàng bị lan truyền `NaN` hoặc phát sinh cảnh báo chia cho 0.

## 1. Bộ hàm `np.nan*` theo trục `axis`

Với ma trận 2D `X` kích thước $N \times M$ ($N$ mẫu, $M$ đặc trưng):
- `axis=0`: tổng hợp theo từng **cột** (cho kết quả độ dài $M$).
- `axis=1`: tổng hợp theo từng **dòng** (cho kết quả độ dài $N$).

```python
import numpy as np

means = np.nanmean(X, axis=0)
stds = np.nanstd(X, axis=0, ddof=0)
```

Nếu một cột toàn `NaN`, `np.nanmean` trả về `np.nan`; ta nên kiểm tra trước `np.any(~np.isnan(col))` để xử lý chủ động.

## 2. Tính hệ số tương quan Pearson an toàn (*Pairwise Complete*)

Hệ số tương quan Pearson giữa cột đặc trưng $x$ và biến mục tiêu $y$ là:

$$r(x, y) = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sqrt{\sum (x_i - \bar{x})^2} \cdot \sqrt{\sum (y_i - \bar{y})^2}}$$

Để tránh lỗi trên dữ liệu bẩn:
1. Chỉ chọn các dòng mà **cả `x` lẫn `y` đều hữu hạn** (`mask = ~np.isnan(x) & ~np.isnan(y)`).
2. Nếu số cặp hợp lệ `< 2`, không đủ dữ liệu để tính tương quan → trả về `None`.
3. Nếu `std(x) == 0` hoặc `std(y) == 0` (mẫu số bằng 0) → trả về `None` thay vì chia cho 0.
