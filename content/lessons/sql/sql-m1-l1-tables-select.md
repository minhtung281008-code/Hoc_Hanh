# Khởi tạo bảng & Truy vấn `SELECT` nền tảng

Trong cơ sở dữ liệu quan hệ, dữ liệu được tổ chức thành các **bảng (table)** gồm nhiều **cột (column)** có kiểu dữ liệu rõ ràng và nhiều **dòng (row)** đại diện cho từng bản ghi. Toàn bộ hệ thống chấm SQL trên trang học này chạy **DuckDB-Wasm** trực tiếp ngay trên trình duyệt, tuân thủ sát chuẩn ANSI SQL.

## 1. Cấu trúc bảng với `CREATE TABLE` và `INSERT INTO`

Mỗi đề bài SQL sẽ tự động tạo sẵn dữ liệu mẫu cho từng test case bằng `CREATE TABLE` và `INSERT INTO`. Bạn cần đọc kỹ tên bảng, tên cột và kiểu dữ liệu (`INTEGER`, `DOUBLE`, `VARCHAR`, `BOOLEAN`, `DATE`) trong đề bài.

```sql
CREATE TABLE students (
    id INTEGER,
    full_name VARCHAR,
    gpa DOUBLE,
    is_active BOOLEAN
);

INSERT INTO students VALUES
    (1, 'An', 3.6, TRUE),
    (2, 'Binh', 2.9, FALSE);
```

## 2. Đọc dữ liệu với `SELECT` và đặt bí danh `AS`

Thay vì viết `SELECT *` dễ làm thừa hoặc lệch thứ tự cột khi chấm bài, bạn nên liệt kê tường minh đúng các cột đề bài yêu cầu và dùng `AS` khi cần đổi tên cột kết quả:

```sql
SELECT id, full_name AS student_name, gpa
FROM students;
```

## 3. Khác biệt cú pháp giữa các hệ quản trị (*Dialect Notes*)

Khi chuyển từ môi trường học bằng DuckDB sang dự án thực tế dùng MySQL hay SQL Server (T-SQL), hai điểm dễ vấp nhất là cách giới hạn dòng (`LIMIT 10` trong DuckDB/MySQL so với `SELECT TOP 10` trong T-SQL) và dấu trích dẫn tên định danh. Hệ thống luôn đi kèm bảng ghi chú *Dialect Notes* để bạn đối chiếu nhanh mà không bị nhầm lẫn khi phỏng vấn hay đi làm.
