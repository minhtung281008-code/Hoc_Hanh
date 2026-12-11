# Cấu trúc rẽ nhánh `if/elif/else`, `match-case` & Xử lý chuỗi

Phân tích dữ liệu thực tế hiếm khi đi theo một đường thẳng: bạn liên tục phải phân loại bản ghi, chuẩn hóa chuỗi ký tự bẩn và xử lý các trường hợp biên (*edge cases*) trước khi tính toán.

## 1. Rẽ nhánh với `if / elif / else` và toán tử logic

Python dùng thụt lề (*indentation*, chuẩn 4 dấu cách) để xác định khối lệnh. Các toán tử so sánh (`==`, `!=`, `<`, `<=`, `>`, `>=`) có thể ghép chuỗi tự nhiên như `0 <= score <= 10`, kết hợp cùng `and`, `or`, `not`.

```python
score = 7.5
if score >= 8.0:
    grade = "Gioi"
elif score >= 5.0:
    grade = "Dat"
else:
    grade = "Chua dat"
```

Một bẫy hay gặp gây `RE` (*Runtime Error*) là quên kiểm tra điều kiện chia cho 0 hoặc đầu vào rỗng trước khi tính tỷ lệ. Luôn đặt nhánh bảo vệ (`if total == 0: ...`) ở đầu khối xử lý.

## 2. Cấu trúc `match-case` (Python 3.10+)

Khi cần rẽ nhánh theo nhiều giá trị rời rạc hoặc mẫu cấu trúc, `match-case` giúp mã nguồn sáng sủa hơn hẳn chuỗi `elif` dài. Nhánh mặc định sử dụng ký tự đại diện `_`.

```python
def classify_verdict(code: str) -> str:
    match code.upper():
        case "AC":
            return "Accepted"
        case "WA":
            return "Wrong Answer"
        case "RE" | "TLE":
            return "Execution Error"
        case _:
            return "Unknown"
```

## 3. Các thao tác chuỗi thiết yếu cho làm sạch dữ liệu

Chuỗi `str` trong Python là kiểu bất biến (*immutable*): mọi phương thức như `.strip()`, `.lower()`, `.replace()` đều trả về chuỗi mới chứ không sửa trực tiếp chuỗi cũ.

- `.strip()`: loại bỏ khoảng trắng và ký tự xuống dòng thừa ở hai đầu.
- `.lower()` / `.upper()`: đồng nhất chữ hoa – chữ thường trước khi so sánh hoặc nhóm dữ liệu.
- `.split()`: tách chuỗi theo khoảng trắng hoặc dấu phân cách thành danh sách các token.
- Slicing `text[start:stop:step]`: trích xuất chuỗi con nhanh gọn (ví dụ `code[:2]` lấy 2 ký tự đầu).

Kết hợp rẽ nhánh chặt chẽ với chuẩn hóa chuỗi sẽ giúp lời giải của bạn tránh được phần lớn lỗi `WA` do khoảng trắng thừa hoặc sai chữ hoa/thường.
