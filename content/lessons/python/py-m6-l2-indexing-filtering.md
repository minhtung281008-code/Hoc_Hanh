# Truy vấn DataFrame với `loc`, `iloc` và Lọc đa điều kiện

Sau khi nạp bảng dữ liệu vào Pandas `DataFrame`, thao tác diễn ra thường xuyên nhất trong EDA (*Exploratory Data Analysis*) là chọn đúng tập dòng và tập cột theo nhãn, theo vị trí hoặc theo quy tắc nghiệp vụ kết hợp nhiều điều kiện.

## 1. Phân biệt rõ `loc` và `iloc`

- **`df.loc[row_selector, col_selector]`**: truy cập theo **nhãn** (*label*) của chỉ mục và tên cột. Khi cắt lát bằng `loc["a":"c"]`, mốc cuối `"c"` **được bao gồm**.
- **`df.iloc[row_pos, col_pos]`**: truy cập theo **vị trí số nguyên** bắt đầu từ `0`, giống như slicing trong `list` (mốc cuối bị loại trừ).

```python
import pandas as pd

mask = (
    ((df["amount"] >= 1000) & df["channel"].isin(["web", "mobile"]))
    | (df["is_flagged"] & (df["amount"] > 0))
)
anomalies = df.loc[mask, ["txn_id", "channel", "amount"]].copy()
```

## 2. Tránh lỗi `SettingWithCopyWarning`

Khi bạn lọc một bảng con rồi gán giá trị trực tiếp lên nó (`sub["col"] = ...`), Pandas có thể cảnh báo hoặc không cập nhật vào bảng gốc. Quy tắc an toàn:
1. Luôn gọi `.copy()` ngay sau bước lọc nếu muốn biến đổi bảng con độc lập.
2. Khi cập nhật trực tiếp trên `df`, dùng một lệnh duy nhất `df.loc[mask, "col"] = new_val`.

## 3. Dùng `.isin()` và chuỗi điều kiện rõ ràng

Thay vì viết dài dòng `(df["ch"] == "web") | (df["ch"] == "mobile")`, hãy dùng `df["ch"].isin(["web", "mobile"])`. Ngoài ra, luôn chuẩn hóa chữ thường và cắt khoảng trắng (`.str.strip().str.lower()`) trước khi lọc chuỗi để tránh sót bản ghi bẩn.
