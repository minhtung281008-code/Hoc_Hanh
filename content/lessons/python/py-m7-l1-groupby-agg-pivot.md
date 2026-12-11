# Tổng hợp dữ liệu với `groupby`, Named Aggregations và `pivot_table`

Bước chuyển từ bảng giao dịch chi tiết sang bảng báo cáo phân tích theo phân khúc, theo tháng hay theo danh mục đều xoay quanh mô hình **Split – Apply – Combine** của Pandas.

## 1. `groupby().agg()` với Named Aggregations

Cú pháp *Named Aggregation* cho phép tính nhiều chỉ số cùng lúc và đặt tên cột đầu ra rõ ràng mà không tạo MultiIndex phức tạp ở tên cột:

```python
summary = (
    completed
    .groupby("segment", as_index=False)
    .agg(
        order_count=("order_id", "count"),
        total_revenue=("revenue", "sum"),
        avg_revenue=("revenue", "mean"),
    )
)
```

Tham số `as_index=False` (hoặc gọi `.reset_index()` sau đó) đưa cột khóa nhóm `segment` trở lại thành cột dữ liệu bình thường để dễ xuất báo cáo và so sánh.

## 2. Xây bảng chéo với `pivot_table`

Khi cần xoay một cột danh mục thành nhiều cột (ví dụ hàng là `month`, cột là `category`, giá trị là tổng `amount`), hãy dùng `pd.pivot_table`:

```python
piv = pd.pivot_table(
    df,
    index="month",
    columns="category",
    values="amount",
    aggfunc="sum",
    fill_value=0.0,
)
piv = piv.sort_index(axis=0).sort_index(axis=1).reset_index()
piv.columns.name = None
```

Đừng quên `fill_value=0.0` để những ô không phát sinh giao dịch nhận giá trị `0.0` thay vì `NaN`, và xóa `columns.name` để bảng kết quả phẳng, sạch đẹp.
