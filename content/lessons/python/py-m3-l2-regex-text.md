# Biểu thức chính quy (Regex) và Trích xuất Văn bản Log

Khi cần trích xuất thông tin có cấu trúc từ văn bản bán cấu trúc như nhật ký hệ thống (*server logs*), địa chỉ email, mã đơn hàng hay số điện thoại, module chuẩn `re` của Python là công cụ cực kỳ hiệu quả.

## 1. Raw string `r"..."` và các ký hiệu cốt lõi

Luôn viết pattern bằng **raw string** (`r"..."`) để Python không hiểu nhầm dấu gạch chéo ngược `\` là ký tự thoát:

- `\d`: chữ số `[0-9]`; `\w`: chữ cái, chữ số hoặc `_`; `\s`: khoảng trắng.
- `+`: lặp 1 hoặc nhiều lần; `*`: lặp 0 hoặc nhiều lần; `?`: 0 hoặc 1 lần; `{n}`: đúng `n` lần.
- `^` và `$`: neo đầu và cuối chuỗi (hoặc từng dòng khi bật cờ `re.MULTILINE`).
- `(?P<name>...)`: nhóm có tên (*named capture group*) giúp đọc kết quả cực kỳ rõ ràng.

## 2. Phân tích dòng log với Named Groups

Giả sử mỗi dòng log có dạng `[2026-05-01 14:22:09] ERROR (code=503): Service unavailable`. Ta biên dịch sẵn pattern bằng `re.compile()` để tăng tốc khi duyệt hàng nghìn dòng:

```python
import re

LOG_RE = re.compile(
    r"^\[(?P<timestamp>\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]\s+"
    r"(?P<level>INFO|WARNING|ERROR|CRITICAL)\s+"
    r"\(code=(?P<code>\d+)\):\s+(?P<message>.+)$"
)

match = LOG_RE.match(line.strip())
if match:
    item = match.groupdict()
    item["code"] = int(item["code"])
```

## 3. Phân biệt `re.match`, `re.search` và `re.findall`

- `re.match`: chỉ khớp từ **đầu** chuỗi.
- `re.search`: tìm khớp đầu tiên ở **bất kỳ vị trí nào** trong chuỗi.
- `re.findall` / `re.finditer`: tìm toàn bộ các đoạn khớp; ưu tiên `finditer` khi cần đối tượng `Match` và vị trí khớp mà không tốn bộ nhớ trung gian.
