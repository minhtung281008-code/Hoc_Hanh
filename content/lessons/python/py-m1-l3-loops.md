# Vòng lặp `while`, `for` & Điều khiển luồng

Vòng lặp giúp chương trình tự động duyệt qua hàng nghìn bản ghi để đếm, cộng dồn, lọc dữ liệu hoặc tìm giá trị lớn nhất mà không phải lặp lại câu lệnh thủ công.

## 1. Vòng lặp `for` và hàm `range()`

Trong Python, `for` duyệt trực tiếp qua từng phần tử của một đối tượng khả duyệt (*iterable*) như `list`, `str`, hoặc dãy số sinh bởi `range(start, stop, step)`.

```python
scores = [4.5, 6.0, 8.2, 5.0, 3.8]
passed = 0
for s in scores:
    if s >= 5.0:
        passed += 1
print(f"So luong dat: {passed}/{len(scores)}")
```

Khi cần cả chỉ số lẫn giá trị, hãy ưu tiên `enumerate(scores)` thay vì tự quản lý biến đếm `i = 0`.

## 2. Vòng lặp `while` và nguy cơ `TLE`

Vòng lặp `while` tiếp tục chạy chừng nào biểu thức điều kiện còn đúng (`True`). Vì vậy, bên trong thân vòng lặp **bắt buộc** phải có câu lệnh làm thay đổi trạng thái tiến tới điều kiện dừng. Nếu quên cập nhật biến điều khiển, chương trình sẽ rơi vào vòng lặp vô hạn và bị hệ thống chấm ngắt với kết quả `TLE` (*Time Limit Exceeded*).

```python
attempts = 0
while attempts < 3:
    attempts += 1
```

## 3. Điều khiển luồng với `break` và `continue`

- `continue`: bỏ qua phần còn lại của lượt lặp hiện tại và chuyển ngay sang phần tử tiếp theo (rất hữu ích để bỏ qua dòng trống hoặc bản ghi lỗi).
- `break`: thoát hoàn toàn khỏi vòng lặp gần nhất ngay khi đã tìm thấy kết quả cần thiết.

## 4. Tư duy biến tích lũy (*Accumulator Pattern*)

Phần lớn bài toán thống kê cơ bản đều xoay quanh mẫu tích lũy: khởi tạo biến đếm `count = 0` và tổng `total = 0.0`, duyệt từng phần tử để cập nhật, cuối cùng kiểm tra `if count == 0` trước khi chia để tránh `ZeroDivisionError`. Đây cũng chính là kỹ thuật cốt lõi cho bài tập **Tính tỷ lệ đạt chuẩn** ngay sau bài học này.
