# List, Tuple, Set và Kỹ thuật Slicing trong Python

Khi bài toán vượt ra khỏi vài biến đơn lẻ và bắt đầu làm việc với hàng nghìn bản ghi, chuỗi số hoặc ma trận hai chiều, bạn cần chọn đúng **cấu trúc dữ liệu tập hợp** (*collections*) để code vừa ngắn gọn vừa đạt hiệu năng cao.

## 1. So sánh nhanh `list`, `tuple` và `set`

| Cấu trúc | Có thứ tự? | Có thể thay đổi (*mutable*)? | Cho phép trùng lặp? | Tra cứu `x in c` |
| :--- | :---: | :---: | :---: | :---: |
| `list` | Có | Có | Có | $O(n)$ |
| `tuple` | Có | Không (*immutable*) | Có | $O(n)$ |
| `set` | Không | Có | Không | $O(1)$ trung bình |

- Dùng **`list`** khi cần danh sách linh hoạt: thêm (`append`), mở rộng (`extend`), sắp xếp (`sort`), hoặc lưu ma trận 2D dạng `list[list[int]]`.
- Dùng **`tuple`** cho bộ giá trị cố định như tọa độ `(row, col)` hoặc làm khóa (*key*) trong `dict` / phần tử của `set`.
- Dùng **`set`** khi cần kiểm tra phần tử đã xuất hiện hay chưa trong thời gian $O(1)$, ví dụ khử trùng lặp mà vẫn giữ nguyên thứ tự bằng cách kết hợp `set` theo dõi `seen` và `list` lưu kết quả:

```python
def dedup_preserve_order(nums: list[int]) -> list[int]:
    seen: set[int] = set()
    result: list[int] = []
    for x in nums:
        if x not in seen:
            seen.add(x)
            result.append(x)
    return result
```

## 2. Slicing và sao chép nông (*Shallow Copy*)

Cú pháp `seq[start:stop:step]` trích xuất một lát cắt mới từ `start` đến trước `stop` với bước nhảy `step`. Một lỗi phổ biến với ma trận 2D là dùng `[[0] * cols] * rows`, khiến mọi hàng cùng trỏ về **một list duy nhất** trong bộ nhớ. Hãy luôn khởi tạo bằng vòng lặp hoặc comprehension:

```python
grid = [[0 for _ in range(cols)] for _ in range(rows)]
```

## 3. Duyệt cửa sổ con trên ma trận 2D

Với ma trận kích thước $R \times C$ và cửa sổ $K \times K$, bạn có thể cộng trực tiếp từng cửa sổ bằng hai vòng lặp lồng nhau (hoặc dùng mảng cộng dồn 2D — *2D prefix sum* khi $R, C$ lớn). Đừng quên kiểm tra các trường hợp biên như danh sách rỗng `N == 0`, giá trị âm toàn bộ (khởi tạo `best = -float("inf")` thay vì `0`), và ma trận $1 \times 1$.
