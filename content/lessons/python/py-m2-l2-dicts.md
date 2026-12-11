# Dictionary (Từ điển) và Đếm tần suất dữ liệu

`dict` là cấu trúc ánh xạ khóa – giá trị (*key-value mapping*) cốt lõi của Python, được cài đặt bằng bảng băm (*hash table*) với độ phức tạp trung bình $O(1)$ cho cả đọc, ghi và kiểm tra tồn tại khóa. Từ Python 3.7 trở đi, `dict` luôn bảo toàn thứ tự chèn khóa.

## 1. Truy cập an toàn với `.get()` và `.setdefault()`

Truy cập trực tiếp `counts[word]` sẽ ném lỗi `KeyError` nếu `word` chưa tồn tại. Khi đếm tần suất hoặc gom nhóm bản ghi, hãy ưu tiên `.get(key, default)` hoặc `collections.Counter`:

```python
counts: dict[str, int] = {}
for token in ["data", "python", "data", "sql"]:
    counts[token] = counts.get(token, 0) + 1
```

## 2. Duyệt `dict` và sắp xếp theo nhiều tiêu chí

Để duyệt đồng thời khóa và giá trị, hãy dùng `.items()`. Trong các bài toán thống kê Top-$K$ từ xuất hiện nhiều nhất, ta thường sắp xếp giảm dần theo tần suất và **phá hòa (*tie-break*) tăng dần theo thứ tự từ điển** của từ:

```python
ranked = sorted(counts.items(), key=lambda pair: (-pair[1], pair[0]))
top_k = [[word, freq] for word, freq in ranked[:k]]
```

Lưu ý dấu trừ `-pair[1]` giúp đảo chiều sắp xếp cho số nguyên mà vẫn giữ chiều tăng dần cho chuỗi `pair[0]` trong cùng một lời gọi `sorted()`.

## 3. Lưu ý về kiểu khóa (*Hashable Keys*)

Khóa của `dict` phải là đối tượng bất biến (*hashable*) như `str`, `int`, `float`, hoặc `tuple` chứa phần tử bất biến. Bạn không thể dùng `list` hay `dict` làm khóa. Ngoài ra, tránh thay đổi kích thước `dict` (thêm/xóa khóa) ngay trong vòng lặp đang duyệt trực tiếp trên nó; hãy tạo bản sao khóa `list(d.keys())` hoặc xây một `dict` mới.
