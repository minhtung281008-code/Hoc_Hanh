# Phân tích HTML tĩnh và Trích xuất Dữ liệu Web với `html.parser`

Thu thập dữ liệu từ trang web (*web scraping*) gồm hai tách biệt rõ ràng: **tải HTML** và **phân tích cấu trúc HTML**. Trong môi trường kiểm thử offline và trên trình duyệt, ta tập trung làm chủ bước cốt lõi là phân tích HTML tĩnh bằng module chuẩn `html.parser` và chuẩn hóa URL bằng `urllib.parse`.

## 1. Kế thừa `HTMLParser` theo mô hình hướng sự kiện

`HTMLParser` duyệt tài liệu HTML từ đầu đến cuối và gọi các hook khi gặp thẻ mở, thẻ đóng và nội dung văn bản:

- `handle_starttag(self, tag, attrs)`: nhận tên thẻ (chữ thường) và danh sách cặp `(attr_name, attr_value)`.
- `handle_data(self, data)`: nhận đoạn text bên trong thẻ (lưu ý một ô `<td>` có thể gọi `handle_data` nhiều lần nên cần cộng dồn vào bộ đệm).
- `handle_endtag(self, tag)`: chốt giá trị khi đóng thẻ (ví dụ đóng `<th>`, `<td>`, `<tr>`).

```python
from html.parser import HTMLParser
from urllib.parse import urljoin, urldefrag, urlparse

class LinkCollector(HTMLParser):
    def __init__(self, base_url: str):
        super().__init__()
        self.base_url = base_url
        self.links: list[str] = []
        self._seen: set[str] = set()

    def handle_starttag(self, tag, attrs):
        if tag.lower() != "a":
            return
        href = dict(attrs).get("href")
        if not href:
            return
        resolved, _ = urldefrag(urljoin(self.base_url, href.strip()))
        if urlparse(resolved).scheme in ("http", "https") and resolved not in self._seen:
            self._seen.add(resolved)
            self.links.append(resolved)
```

## 2. Xử lý dữ liệu HTML thực tế an toàn

- Luôn lọc bỏ các liên kết không phải HTTP/HTTPS như `mailto:`, `javascript:`, hoặc neo rỗng `#section`.
- Cắt khoảng trắng thừa (`.strip()`) trên từng ô bảng và bỏ qua hàng rỗng hoặc hàng không có ô `<td>`.
