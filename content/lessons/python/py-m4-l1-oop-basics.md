# Lập trình Hướng đối tượng (OOP) Nền tảng: Class & Object

Khi xây dựng các pipeline dữ liệu hoặc thư viện phân tích, việc gom **trạng thái (dữ liệu)** và **hành vi (hàm xử lý)** vào cùng một kiểu đối tượng giúp mã nguồn có cấu trúc rõ ràng và dễ bảo trì hơn nhiều so với truyền đi hàng loạt dictionary rời rạc.

## 1. Định nghĩa `class`, `__init__` và `self`

- `class` là bản thiết kế (*blueprint*); mỗi đối tượng tạo từ class là một thực thể (*instance*).
- Phương thức `__init__(self, ...)` khởi tạo các thuộc tính của từng thực thể.
- `self` đại diện cho chính đối tượng đang gọi phương thức.

```python
class DatasetRecord:
    def __init__(self, record_id: str, value: float, label: str = "unlabeled"):
        self.record_id = str(record_id).strip()
        self.value = float(value)
        self.label = str(label).strip() or "unlabeled"

    def is_valid(self) -> bool:
        return bool(self.record_id) and self.value >= 0.0

    def to_dict(self) -> dict:
        return {
            "record_id": self.record_id,
            "value": self.value,
            "label": self.label,
        }
```

## 2. Thuộc tính thực thể vs Thuộc tính lớp

- **Thuộc tính thực thể** gán qua `self.x = ...` thuộc riêng từng đối tượng.
- **Thuộc tính lớp** khai báo trực tiếp trong thân `class` được chia sẻ chung cho mọi thực thể (thích hợp cho hằng số cấu hình như `DEFAULT_LABEL = "unlabeled"`, nhưng không nên dùng cho `list`/`dict` thay đổi theo từng đối tượng).

## 3. Kiểm tra dữ liệu đầu vào ngay trong phương thức

Khi phương thức thực hiện phép chia hoặc chuẩn hóa như `normalized(self, scale)`, hãy chủ động kiểm tra `if scale <= 0: raise ValueError("scale must be positive")` để báo lỗi rõ ràng thay vì để xảy ra kết quả sai âm thầm.
