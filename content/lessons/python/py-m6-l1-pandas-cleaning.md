# Làm sạch dữ liệu bảng với Pandas `DataFrame`

Trong quy trình phân tích dữ liệu (EDA), hơn một nửa thời gian của nhà phân tích dành cho việc làm sạch dữ liệu bảng trước khi vẽ biểu đồ hay xây dựng báo cáo. **Pandas** cung cấp cấu trúc `DataFrame` (bảng 2 chiều có nhãn cột) và `Series` (một cột dữ liệu) giúp chuẩn hóa dữ liệu một cách hệ thống và tái lập được.

## 1. Luôn sao chép trước khi biến đổi

Khi viết hàm xử lý nhận đầu vào là một `DataFrame`, thói quen tốt nhất là gọi `out = df.copy()` ngay dòng đầu tiên. Cách này tránh làm biến đổi ngoài ý muốn dữ liệu gốc (*side effect*) và loại bỏ cảnh báo `SettingWithCopyWarning` rất hay gặp trong Pandas.

## 2. Quy trình 5 bước làm sạch một bảng đơn hàng bẩn

Một bảng đơn hàng thu thập từ nhiều kênh bán hàng thường gặp cùng lúc nhiều lỗi: khoảng trắng thừa, chữ hoa/thường lộn xộn, bản ghi trùng lặp, giá trị âm bất hợp lệ và ô trống (`NaN`).

```python
import pandas as pd

def clean_sample(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    # 1. Loai bo dong thieu ma don hang hoac gia tri quan trong
    out = out.dropna(subset=["order_id", "amount"])
    # 2. Chuan hoa chuoi: cat khoang trang va dong nhat chu thuong
    out["customer"] = out["customer"].astype(str).str.strip().str.title()
    out["status"] = out["status"].astype(str).str.strip().str.lower()
    # 3. Loc bo gia tri so bat hop le
    out = out[out["amount"] > 0]
    # 4. Khu trung lap theo khoa nghiep vu, giu ban ghi dau tien
    out = out.drop_duplicates(subset=["order_id"], keep="first")
    # 5. Dat lai chi muc (index) sach se
    return out.reset_index(drop=True)
```

## 3. So sánh `DataFrame` không phụ thuộc thứ tự dòng

Khi chấm bài Pandas trên trình duyệt, nhiều bài toán đặt `orderSensitive: false`: miễn là **tên cột**, **thứ tự cột**, **số dòng** và **tập các bản ghi** khớp với đáp án chuẩn (trong ngưỡng `floatTolerance`), bài nộp sẽ nhận `AC`. Tuy nhiên, việc giữ đúng danh sách cột đầu ra và kiểu dữ liệu số (`float`/`int`) vẫn là yêu cầu bắt buộc để không gặp `WA`.
