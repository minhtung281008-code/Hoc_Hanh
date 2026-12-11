# Quy trình EDA Tổng hợp và Phân tích Giữ chân Cohort

Bài học cuối cùng của lộ trình Python kết nối toàn bộ kỹ năng từ đọc nhiều file CSV, làm sạch ngày tháng, ghép bảng, nhóm theo tổ hợp hai chiều cho đến tính tỷ lệ giữ chân khách hàng (**Cohort Retention Analysis**) — một bài toán kinh điển của Data Analyst.

## 1. Pipeline 5 bước cho bài toán EDA nhiều bảng

1. **Nạp & Kiểm tra lược đồ**: đọc `users.csv` và `orders.csv`, kiểm tra cột khuyết và kiểu ngày.
2. **Làm sạch & Chuẩn hóa thời gian**: chuyển `signup_date` và `order_date` bằng `pd.to_datetime`, trích xuất tháng dưới dạng `YYYY-MM`, lọc chỉ giữ đơn hàng `status == "completed"`.
3. **Ghép bảng & Tính `month_offset`**: ghép đơn hàng với `cohort_month` của từng người dùng, rồi tính độ lệch tháng:
   $$\text{month\_offset} = (Y_{\text{order}} - Y_{\text{cohort}}) \times 12 + (M_{\text{order}} - M_{\text{cohort}})$$
   Loại bỏ các đơn bất thường có `month_offset < 0`.
4. **Tổng hợp theo `(cohort_month, month_offset)`**: đếm số người dùng hoạt động duy nhất (`nunique`), ghép thêm quy mô cohort ban đầu (`cohort_size`), rồi tính `retention_rate = round(active_users / cohort_size, 4)`.
5. **Sắp xếp & Kiểm chứng đầu ra**: sắp xếp tăng dần theo `["cohort_month", "month_offset"]`, kiểm tra tỷ lệ luôn nằm trong đoạn `[0.0, 1.0]`.

## 2. Tư duy kiểm thử trên trường hợp biên

Trước khi hoàn tất một pipeline phân tích, hãy luôn tự hỏi: nếu một cohort có người đăng ký nhưng chưa ai mua hàng thì sao? Nếu một người mua 3 đơn trong cùng tháng 0 thì `active_users` phải đếm là `1` chứ không phải `3` (dùng `nunique`, không dùng `count`)!
