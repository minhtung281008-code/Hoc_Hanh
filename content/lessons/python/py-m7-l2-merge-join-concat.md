# Kết hợp bảng với `merge`, `join` và Kiểm toán Dữ liệu không khớp

Dữ liệu phân tích hiếm khi nằm gọn trong một file CSV duy nhất: đơn hàng nằm ở `orders.csv`, khách hàng ở `customers.csv`, sản phẩm ở `products.csv`. Hàm `pd.merge()` đóng vai trò tương đương `JOIN` trong SQL.

## 1. Chọn đúng kiểu `how` trong `pd.merge`

- `how="inner"`: chỉ giữ các khóa xuất hiện ở cả hai bảng (dễ vô tình làm mất đơn hàng mồ côi nếu chưa kiểm tra).
- `how="left"`: giữ **toàn bộ dòng bảng trái** (`orders`), các cột từ bảng phải sẽ mang giá trị `NaN` nếu không khớp khóa — đây là lựa chọn tiêu chuẩn khi **kiểm toán dữ liệu** (*unmatched audit*).
- `how="outer"`: giữ hợp của cả hai bảng.

```python
merged = pd.merge(
    orders_df,
    customers_df,
    on="customer_id",
    how="left",
    validate="many_to_one",
)
merged["is_matched"] = merged["customer_name"].notna()
merged["customer_name"] = merged["customer_name"].fillna("UNKNOWN")
```

## 2. Phòng chống nhân bản dòng (*Fan-out Explosion*)

Một lỗi kinh điển khi ghép bảng là bảng phải (`customers`) vô tình có khóa `customer_id` bị trùng, khiến một đơn hàng bị nhân đôi doanh thu! Dùng tham số `validate="many_to_one"` hoặc khử trùng lặp bảng danh mục trước khi `merge` sẽ ngăn chặn triệt để sai số này.

## 3. Khi nào dùng `pd.concat`?

Dùng `pd.concat([df_jan, df_feb], ignore_index=True)` khi bạn muốn **xếp chồng** các bảng có cùng lược đồ cột theo chiều dọc (`axis=0`), thay vì ghép theo khóa quan hệ.
