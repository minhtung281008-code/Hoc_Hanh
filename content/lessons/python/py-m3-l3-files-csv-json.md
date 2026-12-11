# Đọc ghi File văn bản, CSV và JSON với Context Manager

Trong quy trình xử lý dữ liệu, hầu hết dữ liệu đầu vào nằm dưới dạng file `.txt`, `.csv` hoặc `.json`. Ngay cả trong môi trường chạy trên trình duyệt (Pyodide MEMFS), mọi thao tác chuẩn qua `open()`, `json`, và `csv` đều hoạt động giống hệt máy cục bộ.

## 1. Luôn mở file bằng `with open(...)`

Context manager `with` bảo đảm file được đóng tự động ngay khi thoát khối lệnh, kể cả khi phát sinh ngoại lệ:

```python
with open(txt_path, "r", encoding="utf-8") as f:
    content = f.read()
```

Đừng quên chỉ định `encoding="utf-8"` để tránh lỗi ký tự tiếng Việt trên các hệ điều hành khác nhau.

## 2. Chuyển đổi JSON sang CSV bằng thư viện chuẩn

Khi nhận danh sách đối tượng JSON và cần xuất thành chuỗi CSV chuẩn (có xử lý đúng dấu phẩy hoặc dấu ngoặc kép bên trong giá trị chuỗi), hãy dùng `csv.DictWriter` kết hợp `io.StringIO` thay vì tự ghép chuỗi bằng `",".join(...)`:

```python
import csv
import io
import json

with open(json_path, "r", encoding="utf-8") as f:
    rows = json.load(f)

buf = io.StringIO()
fieldnames = sorted({k for row in rows for k in row.keys()})
writer = csv.DictWriter(buf, fieldnames=fieldnames, restval="", lineterminator="\n")
writer.writeheader()
writer.writerows(rows)
csv_text = buf.getvalue()
```

## 3. Xử lý trường hợp biên của File dữ liệu

Khi thiết kế hàm đọc file, luôn kiểm tra:
- File rỗng hoặc danh sách JSON rỗng `[]`.
- Bản ghi thiếu một số khóa so với các bản ghi khác (`restval=""` giúp điền ô trống sạch sẽ).
- Chuẩn hóa ký tự xuống dòng `\r\n` về `\n` khi đếm số dòng và ký tự để kết quả nhất quán giữa Windows và Linux.
