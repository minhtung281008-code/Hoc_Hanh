# Đóng gói, Kế thừa và Kết hợp (Composition) trong Thiết kế Class

Bên cạnh việc tạo class cơ bản, thiết kế OOP tốt đòi hỏi bạn biết **che giấu chi tiết nội bộ** (*encapsulation*) và chọn đúng giữa **kế thừa (*inheritance*)** với **kết hợp (*composition*)**.

## 1. Đóng gói trạng thái với thuộc tính nội bộ

Trong Python, quy ước đặt dấu gạch dưới `_buffer` báo hiệu thuộc tính nội bộ không nên bị sửa trực tiếp từ bên ngoài. Thay vào đó, người dùng tương tác qua các phương thức công khai có kiểm soát.

Ví dụ một bộ theo dõi thống kê trượt (*rolling window tracker*) sử dụng `collections.deque(maxlen=window_size)` theo nguyên lý **Composition** (*has-a*):

```python
from collections import deque

class RollingStatsTracker:
    def __init__(self, window_size: int):
        if window_size <= 0:
            raise ValueError("window_size must be positive")
        self._window = deque(maxlen=window_size)

    def add(self, value: float) -> None:
        self._window.append(float(value))

    def count(self) -> int:
        return len(self._window)

    def mean(self):
        if not self._window:
            return None
        return sum(self._window) / len(self._window)
```

## 2. Khi nào dùng Kế thừa vs Kết hợp?

- **Kế thừa (`class Child(Parent)`):** chỉ dùng khi có quan hệ *"is-a"* rõ ràng (ví dụ `CsvLoader` là một `DataLoader`) và gọi `super().__init__(...)` để tái sử dụng logic lớp cha.
- **Kết hợp (*Composition*):** ưu tiên khi đối tượng *"có chứa"* một thành phần hỗ trợ (như `RollingStatsTracker` chứa một `deque`). Composition giúp giảm ràng buộc chéo và dễ thay đổi cấu trúc dữ liệu bên trong mà không làm vỡ giao diện công khai.
