# Xây dựng Pipeline Làm sạch & Phễu Chuyển đổi (Conversion Funnel) bằng CTE

Trong phân tích sản phẩm (Product Analytics) và thương mại điện tử, hai bài toán phổ biến nhất dùng CTE là: **làm sạch dữ liệu thô trước khi tổng hợp** và **đo lường phễu chuyển đổi (Conversion Funnel)** qua nhiều bước hành trình người dùng.

## 1. Tại sao phải "Làm sạch trước, Tổng hợp sau"?

Nếu bạn tổng hợp trực tiếp trên bảng sự kiện thô (`raw_events`), các dòng bị trùng lặp, user thử nghiệm (`is_test = TRUE`), hoặc chuỗi sự kiện chưa chuẩn hóa hoa/thường sẽ làm sai lệch hoàn toàn số đếm `COUNT(DISTINCT user_id)`.

Mẫu CTE chuẩn:
```sql
WITH clean_events AS (
    SELECT DISTINCT
        user_id,
        LOWER(TRIM(event_type)) AS stage
    FROM raw_events
    WHERE user_id IS NOT NULL
      AND event_type IS NOT NULL
)
```

## 2. Tính tỷ lệ chuyển đổi Phễu (Funnel Conversion) an toàn

Giả sử hành trình mua hàng gồm 3 bước: `view` $\rightarrow$ `cart` $\rightarrow$ `purchase`. Trong thực tế, một chiến dịch mới có thể chưa có người dùng nào ở bước `view` (`view_users = 0`) hoặc chưa ai thêm vào giỏ (`cart_users = 0`).

Nếu viết thẳng `cart_users * 100.0 / view_users`, câu truy vấn sẽ gặp lỗi chia cho 0 (trên T-SQL) hoặc trả ra `Infinity`/`NaN` (trên DuckDB với số thực). Giải pháp chuẩn công nghiệp là bọc mẫu số bằng **`NULLIF(denom, 0)`** (và dùng `COALESCE(..., 0.0)` nếu yêu cầu trả về `0.0` thay vì `NULL`):

```sql
SELECT
    campaign,
    view_users,
    cart_users,
    purchase_users,
    ROUND(cart_users * 100.0 / NULLIF(view_users, 0), 2)     AS view_to_cart_pct,
    ROUND(purchase_users * 100.0 / NULLIF(cart_users, 0), 2) AS cart_to_purchase_pct
FROM stage_counts
ORDER BY campaign ASC;
```

Kết hợp CTE tách bước và `NULLIF` giúp pipeline phân tích vừa trong sáng, vừa chống chịu tốt mọi trường hợp biên như chiến dịch rỗng hoặc bước phễu bằng `0`.
