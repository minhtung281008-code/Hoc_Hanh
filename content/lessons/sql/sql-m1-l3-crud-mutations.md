# Cập nhật & Xóa dữ liệu an toàn với `UPDATE` / `DELETE`

Bên cạnh việc đọc dữ liệu bằng `SELECT`, kỹ sư dữ liệu đôi khi cần sửa lỗi dữ liệu tại chỗ bằng `UPDATE` hoặc loại bỏ bản ghi sai bằng `DELETE`. Trong hệ thống chấm bài này, các bài tập thuộc nhóm này sử dụng chế độ **`mutation_check`**: hệ thống chạy câu lệnh biến đổi của bạn trên một schema cô lập hoàn toàn cho từng test case, sau đó chạy câu `verifyQuery` để đối chiếu trạng thái bảng sau khi sửa.

## 1. Cú pháp `UPDATE ... SET ... WHERE`

Câu lệnh `UPDATE` thay đổi giá trị của một hoặc nhiều cột trên các dòng thỏa mãn điều kiện `WHERE`:

```sql
UPDATE inventory
SET stock_qty = 0
WHERE stock_qty < 0;
```

**Nguyên tắc an toàn bắt buộc:**
- Không bao giờ quên mệnh đề `WHERE` nếu bạn chỉ muốn sửa một tập con bản ghi. Thiếu `WHERE` sẽ ghi đè toàn bộ bảng!
- Kiểm tra tác động với `NULL`: điều kiện `WHERE stock_qty < 0` sẽ **không** chạm vào các dòng có `stock_qty IS NULL`. Nếu đề bài yêu cầu giữ nguyên `NULL`, điều kiện so sánh `< 0` là hoàn toàn chính xác.

## 2. Cú pháp `DELETE FROM ... WHERE`

Tương tự, `DELETE FROM table_name WHERE condition;` xóa đúng các dòng thỏa điều kiện. Để tránh rủi ro, trước khi chạy `DELETE` hoặc `UPDATE` ngoài thực tế, hãy luôn chạy thử một câu `SELECT * FROM table_name WHERE condition;` để nhìn trước chính xác những dòng nào sẽ bị tác động.

## 3. Giới hạn bảo mật trong chế độ `mutation_check`

Trong chế độ `mutation_check`, bạn được phép dùng `INSERT`, `UPDATE`, `DELETE`, nhưng các lệnh phá vỡ cấu trúc như `DROP`, `ALTER`, `CREATE` bị chặn và trả về `RE`. Hãy thực hành ngay với bài tập **Sửa giá sản phẩm âm**!
