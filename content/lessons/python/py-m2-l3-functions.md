# Hàm, Tham số mặc định, `*args`, `**kwargs` và `lambda`

Đóng gói logic vào các hàm nhỏ, thuần khiết (*pure functions*) giúp chương trình dễ đọc, dễ tái sử dụng và dễ kiểm thử tự động theo từng trường hợp biên.

## 1. Tham số vị trí, từ khóa và bẫy giá trị mặc định khả biến

Python cho phép khai báo giá trị mặc định cho tham số, nhưng **tuyệt đối không dùng `list` hoặc `dict` làm giá trị mặc định** vì đối tượng đó chỉ được khởi tạo một lần duy nhất khi định nghĩa hàm:

```python
# Sai: mọi lời gọi không truyền items đều dùng chung một list!
def add_bad(x, items=[]):
    items.append(x)
    return items

# Đúng: dùng None làm giá trị mặc định
def add_safe(x, items=None):
    if items is None:
        items = []
    items.append(x)
    return items
```

## 2. Tham số biến đổi `*args` và `**kwargs`

- `*args` gom toàn bộ đối số vị trí dư thành một `tuple`.
- `**kwargs` gom toàn bộ đối số từ khóa dư thành một `dict`.

Mẫu thiết kế này rất hữu ích khi viết các hàm tổng hợp chỉ số (*metric aggregator*) nhận số lượng mẫu bất kỳ cùng các tùy chọn cấu hình như `mode="mean"` hoặc `round_digits=2`:

```python
def aggregate_metrics(*values, **options):
    valid = [float(v) for v in values if v is not None]
    if not valid:
        return None
    mode = options.get("mode", "mean")
    if mode == "sum":
        ans = sum(valid)
    elif mode == "min":
        ans = min(valid)
    elif mode == "max":
        ans = max(valid)
    else:
        ans = sum(valid) / len(valid)
    digits = options.get("round_digits")
    return round(ans, digits) if digits is not None else ans
```

## 3. Hàm ẩn danh `lambda`

`lambda` tạo ra hàm một dòng không cần tên, phù hợp nhất làm tham số `key=` cho `sorted()`, `min()`, `max()`. Nếu logic cần nhiều hơn một biểu thức hoặc có rẽ nhánh phức tạp, hãy viết hàm `def` rõ ràng kèm docstring và type hints.
