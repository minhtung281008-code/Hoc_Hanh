# Biến, Kiểu dữ liệu & Toán tử cơ bản trong Python

Khi bắt đầu lập trình dữ liệu với Python, nền tảng đầu tiên bạn cần nắm chắc là cách lưu trữ giá trị trong **biến (variable)**, nhận diện đúng **kiểu dữ liệu (data type)** và thực hiện các phép toán mà không bị sai lệch kiểu.

## 1. Khai báo biến và kiểu dữ liệu nguyên thủy

Python là ngôn ngữ kiểu động (*dynamically typed*): bạn không cần khai báo trước kiểu của biến, trình thông dịch sẽ suy ra kiểu từ giá trị được gán.

- `int`: số nguyên có độ chính xác tùy ý (ví dụ: `42`, `-7`, `0`).
- `float`: số thực dấu phẩy động chuẩn IEEE 754 (ví dụ: `36.6`, `-0.25`, `1e-2`).
- `str`: chuỗi ký tự Unicode đặt trong dấu nháy đơn hoặc nháy kép (ví dụ: `"Ha Noi"`).
- `bool`: giá trị logic `True` hoặc `False`.
- `None`: đại diện cho giá trị rỗng hoặc chưa có dữ liệu.

```python
student_name = "Minh"
age = 20
gpa = 3.75
is_active = True

print(type(age), type(gpa))  # <class 'int'> <class 'float'>
```

## 2. Đọc dữ liệu từ `stdin` và ép kiểu (*Type Casting*)

Trong các bài luyện tập kiểu chấm tự động (nhận kết quả `AC/WA/RE/TLE`), dữ liệu đầu vào thường đi qua `input()`. Điểm quan trọng nhất cần nhớ là **`input()` luôn trả về `str`**. Nếu bạn cộng hai kết quả của `input()` mà chưa ép kiểu, Python sẽ nối chuỗi thay vì cộng số.

```python
raw_celsius = input().strip()
celsius = float(raw_celsius)
fahrenheit = celsius * 9.0 / 5.0 + 32.0
print(f"{fahrenheit:.2f}")
```

Khi ép kiểu cần lưu ý:
- `int("12")` hợp lệ, nhưng `int("12.5")` sẽ gây `ValueError` (trả về `RE`). Nếu đầu vào có thể là số thực, hãy dùng `float(...)`.
- Phép chia `/` luôn trả về `float`, còn `//` là chia lấy phần nguyên và `%` là chia lấy dư.

## 3. Sai số dấu phẩy động và định dạng đầu ra

Vì số thực `float` lưu ở dạng nhị phân, đôi khi `0.1 + 0.2` cho kết quả `0.30000000000000004`. Khi in kết quả bài toán số học, bạn nên dùng f-string định dạng cố định như `f"{value:.2f}"` để đầu ra gọn gàng và khớp trong ngưỡng sai số `floatTolerance`.

Hãy áp dụng ngay những kiến thức này ở bài tập **Chuyển đổi nhiệt độ Celsius sang Fahrenheit** bên dưới!
