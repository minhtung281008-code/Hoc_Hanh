# Xử lý ngoại lệ (`try/except`) và Ngày giờ (`datetime`)

Dữ liệu thực tế hiếm khi sạch hoàn hảo: chuỗi ngày có thể sai định dạng, gặp ngày không tồn tại như `2023-02-29`, hoặc chứa `None`. Thay vì để chương trình dừng đột ngột với `Runtime Error`, ta cần bắt đúng loại ngoại lệ và xử lý có kiểm soát.

## 1. Cấu trúc `try / except / else / finally`

```python
from datetime import datetime

def parse_iso_date(text: str):
    if not isinstance(text, str):
        return None
    try:
        return datetime.strptime(text.strip(), "%Y-%m-%d").date()
    except ValueError:
        return None
```

Nguyên tắc quan trọng:
- Luôn bắt ngoại lệ **cụ thể** như `ValueError`, `TypeError`, `FileNotFoundError`, `ZeroDivisionError`.
- Tránh dùng `except:` trần (*bare except*) vì nó nuốt cả lỗi cú pháp logic không mong muốn và làm khó gỡ lỗi.
- Khối `finally` luôn chạy dù có lỗi hay không, phù hợp để đóng tài nguyên khi chưa dùng `with`.

## 2. Tính toán khoảng thời gian với `datetime` và `timedelta`

Module chuẩn `datetime` tự động xử lý chính xác số ngày từng tháng và **năm nhuận** (ví dụ `2024-02-29` hợp lệ còn `2023-02-29` ném `ValueError`):

```python
d1 = datetime.strptime("2024-02-28", "%Y-%m-%d").date()
d2 = datetime.strptime("2024-03-01", "%Y-%m-%d").date()
delta = d2 - d1
print(delta.days)  # 2 (vì 2024 là năm nhuận)
```

Lưu ý kiểm tra độ dài hoặc định dạng chuẩn hóa nếu bài toán yêu cầu đúng mẫu `YYYY-MM-DD` (vì `strptime("%Y-%m-%d")` cũng chấp nhận `"2024-2-5"` nếu bạn không kiểm tra bổ sung).
