# Xử lý Dữ liệu khuyết (`NaN`/`NaT`), Ép kiểu cột bẩn và Sắp xếp

Dữ liệu xuất từ hệ thống thực tế thường trộn lẫn chuỗi rác (`"N/A"`, `"abc"`) trong cột số và ngày giờ sai định dạng trong cột thời gian. Nếu không ép kiểu an toàn trước khi tính toán, toàn bộ cột sẽ bị giữ ở kiểu `object` (chuỗi).

## 1. Ép kiểu an toàn với `errors="coerce"`

- Cột số: `df["price"] = pd.to_numeric(df["price"], errors="coerce")` — mọi giá trị không chuyển được thành số sẽ trở thành `NaN`.
- Cột thời gian: `df["event_time"] = pd.to_datetime(df["event_time"], errors="coerce")` — chuỗi ngày lỗi sẽ trở thành `NaT` (*Not a Time*).

## 2. Điền giá trị khuyết theo nhóm bằng `groupby().transform()`

Thay vì điền trung vị toàn bảng (dễ làm lệch phân phối giữa các nhóm hàng khác nhau), ta điền trung vị riêng của từng nhóm `category`:

```python
group_medians = df.groupby("category")["price"].transform("median")
df["price"] = df["price"].fillna(group_medians)
```

Điểm hay của `transform("median")`: kết quả trả về là một `Series` có **cùng chỉ mục** với `df`. Nếu cả một nhóm không có giá trị hợp lệ nào, trung vị nhóm đó là `NaN` và các ô trong nhóm giữ nguyên `NaN` thay vì bị điền sai.

## 3. Sắp xếp ổn định (*Stable Sort*) và Khử trùng lặp giữ bản ghi mới nhất

Để giữ sự kiện mới nhất của mỗi `user_id` (nếu trùng mốc thời gian thì giữ dòng xuất hiện sau cùng trong bảng gốc), hãy dùng `kind="mergesort"` (thuật toán sắp xếp ổn định) kết hợp `drop_duplicates(subset=["user_id"], keep="last")`.
