# Comprehension, Phạm vi biến (LEGB) và Tổ chức Module

Để viết Python ngắn gọn theo phong cách *Pythonic* mà vẫn minh bạch, bạn cần làm chủ **comprehension**, hiểu rõ quy tắc tìm biến **LEGB** và biết tận dụng thư viện chuẩn (*standard library*) thông qua `import`.

## 1. List, Dict và Set Comprehension

Comprehension cho phép kết hợp biến đổi (*map*) và lọc (*filter*) trong một biểu thức duy nhất, thường chạy nhanh hơn vòng lặp `append` tương đương:

```python
valid_names = [
    rec["name"].strip().upper()
    for rec in records
    if rec.get("active") and rec.get("score") is not None and rec["score"] >= min_score
]
```

Một quy tắc thực hành tốt: nếu comprehension lồng quá 2 tầng hoặc điều kiện quá dài khó đọc trên một màn hình, hãy tách thành hàm phụ hoặc vòng lặp `for` rõ ràng.

## 2. Quy tắc phạm vi biến LEGB

Khi Python gặp một tên biến, nó tra cứu theo thứ tự **L → E → G → B**:
1. **Local (L):** biến khai báo bên trong hàm hiện tại.
2. **Enclosing (E):** biến ở hàm bao ngoài (khi có hàm lồng nhau).
3. **Global (G):** biến ở cấp module hiện tại.
4. **Built-in (B):** các hàm/kiểu có sẵn như `len`, `sum`, `min`, `list`.

Tránh đặt tên biến trùng với hàm built-in (như `list = [1, 2]` hay `sum = 0`) vì bạn sẽ vô tình che khuất hàm chuẩn ngay trong phạm vi đó.

## 3. Sử dụng Module thư viện chuẩn

Python đi kèm triết lý *"batteries included"* với hàng loạt module mạnh mẽ như `math`, `collections`, `itertools`, `statistics`, `json`, `csv`, `re`, `datetime`. Luôn dùng `import math` hoặc `from collections import Counter` thay vì `from module import *` để tránh xung đột tên biến.
