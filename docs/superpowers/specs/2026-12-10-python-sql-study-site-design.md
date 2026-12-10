# Tài liệu Thiết kế Hệ thống: Website Tự học Python & SQL Từ Con Số 0 Đến Nền tảng Data Science

**Ngày:** 2026-12-10  
**Đối tượng mục tiêu:** Sinh viên năm 1 ngành CNTT chuyên ngành Khoa học Dữ liệu (Data Science)  
**Mô hình triển khai:** Cá nhân / Local-first Web Application (Client-side SPA)  

---

## 1. Mục tiêu & Lý do (Intent & Why)

Sinh viên năm 1 chuyên ngành Data Science thường gặp ba rào cản lớn khi tự học hai ngôn ngữ nền tảng là **Python** và **SQL**:
1. **Phân mảnh nguồn học:** Video bài giảng trên YouTube dài hàng giờ, tài liệu GitHub nằm rải rác, thiếu cầu nối trực tiếp từ phần lý thuyết vừa xem sang bài tập thực hành ngay lập tức.
2. **Rào cản cài đặt môi trường (Setup friction):** Việc phải cài đặt và cấu hình MySQL Server, SQL Server (`.bacpac`), Python `venv`, hoặc IDE cục bộ dễ khiến người mới mất động lực trước khi viết được câu truy vấn hay đoạn mã phân tích đầu tiên.
3. **Thiếu phản hồi đúng/sai chặt chẽ:** Đọc code mẫu hoặc làm bài tập không có bộ test tự động (kể cả các edge cases về `NULL`, dữ liệu trùng lặp, kiểu dữ liệu) khiến người học khó biết lời giải của mình đã thực sự đúng hay chưa.

**Mục tiêu thiết kế** là xây dựng một website tự học cá nhân chạy trực tiếp trên trình duyệt (local-first), kết hợp 3 trụ cột trong cùng một trải nghiệm liền mạch:
- **Kiến thức hệ thống cô đọng bằng tiếng Việt** đi từ con số 0 đến mức nền tảng Data Science năm nhất.
- **Video bài giảng gắn theo từng module/bài học** (nhúng video gốc của Bro Code kèm nhảy thẳng tới mốc thời gian tương ứng).
- **Hệ thống bài tập chấm tự động phong cách Codeforces** (`AC` / `WA` / `RE` / `TLE`) với bộ test công khai và bộ test ẩn kiểm tra edge cases ngay trên trình duyệt.

---

## 2. Phạm vi, Ngôn ngữ & Các điểm loại trừ (Scope, Language & Non-Goals / Anti-Goals)

### 2.1. Phạm vi chức năng & Lộ trình
- **Hai Track tách biệt hoàn toàn:** **Python Track** và **SQL Track** có lộ trình, trang tổng quan, hệ thống bài học và engine chấm bài riêng biệt, không trộn lẫn trong giai đoạn học nền tảng.
- **Điểm dừng ở nền tảng Data Science năm nhất:**
  - **Python Track:** Python cốt lõi (biến, kiểu dữ liệu, chuỗi, điều kiện, vòng lặp, cấu trúc dữ liệu, hàm, list comprehension, OOP cơ bản, xử lý ngoại lệ) $\rightarrow$ Xử lý file (`txt`, `CSV`, `JSON`) & web scraping cơ bản $\rightarrow$ `NumPy` & thống kê mô tả $\rightarrow$ `Pandas` EDA (`Series`, `DataFrame`, lọc, gom nhóm, làm sạch bảng).
  - **SQL Track:** SQL cơ bản & CRUD (`SELECT`, `INSERT`, `UPDATE`, `DELETE`), ràng buộc & khóa (`PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `NOT NULL`, `CHECK`, `DEFAULT`), `JOINS` (`INNER`, `LEFT`, `SELF`, `UNION`), Aggregations (`GROUP BY`, `ROLLUP`, hàm ngày/chuỗi), Subqueries & `VIEWS` $\rightarrow$ Data Cleaning SQL (kiểm tra `NULL`, bản ghi trùng, bất thường dữ liệu, chuẩn hóa ngày tháng & chuỗi) $\rightarrow$ `CTEs` (`WITH`) & `Window Functions` (`OVER`, `PARTITION BY`, `ORDER BY`, `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG`/`LEAD`, tổng lũy kế).

### 2.2. Ngôn ngữ nội dung & Giao diện
- **Toàn bộ giao diện, tóm tắt bài học, ghi chú đối chiếu SQL dialect và đề bài tập** được viết bằng **tiếng Việt**.
- **Giữ nguyên thuật ngữ chuyên môn tiếng Anh** (ví dụ: `DataFrame`, `Pyodide`, `DuckDB-Wasm`, `CTE`, `Window Functions`, `AC/WA/RE/TLE`, `stdin/stdout`, `NULL`, `JOIN`) để người học làm quen với tài liệu kỹ thuật quốc tế.
- **Video bài giảng:** Nhúng hoặc liên kết tới video tiếng Anh gốc của Bro Code theo từng phân đoạn timestamp tương ứng với bài học tiếng Việt.

### 2.3. Non-Goals (Nội dung & Tính năng chủ động loại trừ)
- **Nội dung ngoài phạm vi DS năm nhất:**
  - Phần **PyQt5 GUI & Weather API app** trong Bro Code Python (từ mốc `09:22` đến hết video).
  - Phần **Flask, MongoDB, xây dựng web APIs** trong `30-Days-Of-Python` (Days 26–29).
  - **Matplotlib / Seaborn** và **Scikit-learn** (vẽ biểu đồ và huấn luyện mô hình ML không phù hợp với cơ chế chấm tự động xác định `AC/WA` kiểu Codeforces).
- **Tính năng hệ thống ngoài phạm vi cá nhân:**
  - Không làm hệ thống đăng nhập/xác thực người dùng (Auth/Login).
  - Không hỗ trợ đa tài khoản, bảng xếp hạng (Leaderboards), hay tính năng mạng xã hội.
  - Không chạy backend server thực thi code hay lưu dữ liệu từ xa.

### 2.4. Anti-Goals (Những điều tránh tuyệt đối)
- **Không sao chép nguyên văn** tài liệu hoặc bài tập từ các repo có bản quyền hạn chế hoặc chưa rõ license.
- **Không đẩy người học vào thế bí khi cài đặt** database hoặc runtime cục bộ mới có thể bắt đầu làm bài.
- **Không phá vỡ tính tất định (determinism) của Codeforces judge:** mọi bài tập phải cho kết quả `AC`/`WA` nhất quán (có xử lý sai số số thực, thứ tự dòng khi không yêu cầu `ORDER BY`, và cô lập trạng thái database giữa các test case).

---

## 3. Các phương án kiến trúc đã cân nhắc (Approaches Considered)

| Tiêu chí | Phương án A (Được chọn): Client-side SPA + WASM Workers | Phương án B (Loại bỏ): Local Full-Stack | Phương án C (Loại bỏ): Cloud Multi-User Judge Cluster |
| :--- | :--- | :--- | :--- |
| **Kiến trúc** | React / Next.js (Static) + Monaco Editor + Web Workers (**Pyodide** & **DuckDB-Wasm**) + IndexedDB / localStorage | Next.js + FastAPI backend + subprocess Python / local MySQL hoặc SQLite | Web frontend + Judge0 / Docker / Kubernetes worker cluster |
| **Cài đặt phía người học** | **Zero-setup:** mở trình duyệt là học và nộp bài ngay | Phải cài Python, MySQL, thư viện và bật local server mỗi phiên học | Cần triển khai server, container orchestration, quản lý hạ tầng |
| **Khả năng chấm Codeforces** | Đầy đủ cho Python core, NumPy, Pandas (`Pyodide`) và Analytical SQL (`DuckDB-Wasm`) | Tốc độ thực thi native nhanh, dùng được MySQL thật giống video | Mạnh nhưng dư thừa hoàn toàn cho 1 người dùng |
| **Bảo mật & Cách ly** | Code chạy hoàn toàn trong WASM sandbox của trình duyệt | Cần tự kiểm soát rủi ro khi thực thi code người dùng qua `subprocess` | Tốn công cấu hình sandbox container (cgroups/seccomp) |
| **Chi phí & Lưu trữ** | Host tĩnh miễn phí (Vercel / GitHub Pages) hoặc chạy dev cục bộ; tài nguyên WASM/Editor tải từ public CDN + browser cache; lưu tiến độ bằng IndexedDB + JSON Export/Import | Chạy cục bộ nhưng nặng công bảo trì môi trường | Tốn chi phí cloud và vận hành liên tục |

### Kết luận lựa chọn: Phương án A
Phương án A đáp ứng chính xác mục tiêu **cá nhân, local-first, không rào cản cài đặt**, vẫn cung cấp được môi trường chạy thực thụ cho **NumPy/Pandas** (qua `Pyodide`) và **SQL phân tích hiện đại hỗ trợ CTE & Window Functions** (qua `DuckDB-Wasm`). Vì các bài học đã nhúng video YouTube trực tuyến (yêu cầu kết nối Internet), ứng dụng sử dụng **public CDN kết hợp HTTP Cache / Cache Storage của trình duyệt** cho Pyodide, DuckDB-Wasm và Monaco Editor thay vì đóng gói bundle WASM ngoại tuyến ~60–100MB, giúp triển khai tĩnh gọn nhẹ trên Vercel hoặc GitHub Pages. Phương án B bị loại vì bắt buộc phải khởi chạy backend server cục bộ mỗi lần học; phương án C bị loại vì quá cồng kềnh cho bài toán tự học một người.

---

## 4. Ràng buộc kỹ thuật, Bản quyền & Giải pháp giảm thiểu (Constraints & Mitigations)

### 4.1. Bản quyền & Ghi nguồn (Licensing & Attribution)
Qua khảo sát 6 nguồn tham khảo gốc:
- **`Python-World/python-mini-projects` (MIT License)** và **`microsoft/sql-server-samples` (MIT License):** Được phép tham khảo, chuyển thể ý tưởng hoặc cấu trúc bảng dữ liệu mẫu (như `northwind-pubs`, `AdventureWorks`) với điều kiện **ghi rõ nguồn và giữ nguyên thông tin bản quyền MIT** trong trang giới thiệu/tài liệu tham khảo của website.
- **`Asabeneh/30-Days-Of-Python` (Không có file `LICENSE` ở thư mục gốc — áp dụng bản quyền mặc định)** và **`LinkedInLearning/sql-for-data-analysis-3271025` (Custom LinkedIn Learning License — chỉ cho phép thực hành cá nhân, nghiêm cấm phân phối lại, thương mại hóa hoặc dùng để giảng dạy lại):**
  - **Biện pháp bắt buộc:** Tuyệt đối **không sao chép nguyên văn** văn bản bài giảng, code ví dụ hay đề bài từ hai nguồn này.
  - Toàn bộ tóm tắt kiến thức tiếng Việt và đề bài/test case trên website phải được **tự biên soạn mới hoàn toàn**, chỉ tham khảo trình tự chủ đề để thiết kế lộ trình và gắn liên kết ngoài tới repo gốc cho người học tự tra cứu thêm.
- **Hai video YouTube của Bro Code (`ix9cRaBkVe0` & `5OdVJbNCSso`):** Sử dụng hình thức nhúng trình phát YouTube chuẩn (YouTube Embed / link timestamp), không tải xuống hay tái phân phối file video.

### 4.2. Chênh lệch SQL Dialect (Bro Code MySQL vs Microsoft T-SQL vs DuckDB-Wasm)
- **Thực tế nguồn học:** Video Bro Code giảng dạy trên **MySQL**, repo `microsoft/sql-server-samples` viết bằng **T-SQL** (SQL Server), còn engine thực thi trên trình duyệt là **DuckDB-Wasm** (cú pháp SQL phân tích hiện đại gần chuẩn PostgreSQL).
- **Biện pháp giảm thiểu:**
  1. Chuẩn hóa engine chấm bài theo **DuckDB SQL** và thông báo rõ quy ước này ở đầu SQL Track cũng như trong giao diện đề bài.
  2. Mỗi bài học SQL có một khối ghi chú cố định **"Đối chiếu Dialect (DuckDB vs MySQL vs T-SQL)"** cho các điểm khác biệt phổ biến:
     - Giới hạn dòng: `LIMIT n` (DuckDB / MySQL) vs `SELECT TOP n` (T-SQL).
     - Ngày giờ hiện tại: `CURRENT_DATE` / `CURRENT_TIMESTAMP` vs `GETDATE()` (T-SQL).
     - Xử lý chuỗi & ngày: `STRFTIME` / `DATE_TRUNC` / `DATE_DIFF` (DuckDB) vs `DATE_FORMAT` / `DATEDIFF` (MySQL) vs `FORMAT` / `DATEADD` (T-SQL).
     - Chuỗi tổng hợp: `STRING_AGG(col, ',')` (DuckDB / T-SQL 2017+) vs `GROUP_CONCAT(col)` (MySQL).
     - Chuỗi không phân biệt hoa thường: `ILIKE` (DuckDB) vs `LIKE` mặc định (MySQL/T-SQL tùy collation).
     - Tự tăng khóa: `SEQUENCE` / `GENERATED` (DuckDB) vs `AUTO_INCREMENT` (MySQL) vs `IDENTITY` (T-SQL).

### 4.3. Độ ổn định, Phân phối Asset & Hiệu năng của WASM Judge (Pyodide & DuckDB-Wasm)
- **Phân phối asset qua Public CDN & Browser Cache (Online Static Hosting):**
  - Toàn bộ runtime nặng gồm **Pyodide** (~20–30MB + gói NumPy/Pandas), **DuckDB-Wasm** và **Monaco Editor** được nạp từ **public CDN** (ví dụ jsDelivr / unpkg) và lưu đệm tự động bằng **HTTP Cache / Cache Storage** của trình duyệt.
  - **Không tự host (self-host) gói WASM ngoại tuyến ~60–100MB và không cấu hình Service Worker precaching** để tránh vượt giới hạn dung lượng tệp trên các nền tảng static hosting miễn phí (như Vercel / GitHub Pages / Cloudflare Pages) và giữ quy trình build/deploy đơn giản — phù hợp với thực tế là video YouTube nhúng trong bài học vốn đã cần Internet.
- **Tải lần đầu của Pyodide (~20–30MB + gói NumPy/Pandas):**
  - **Lazy-loading:** Không tải Pyodide ngay khi vào trang chủ; chỉ khởi tạo Worker khi người học mở bài học/bài tập Python hoặc bấm `Run` / `Submit` lần đầu.
  - **Hiển thị trạng thái & Cache:** Hiển thị thanh trạng thái tải runtime rõ ràng (`Đang nạp Python runtime...` $\rightarrow$ `Đang nạp Pandas...` $\rightarrow$ `Sẵn sàng`) và tận dụng HTTP Cache / Cache Storage của trình duyệt để các lần mở sau gần như tức thì. Nạp `numpy` và `pandas` theo nhu cầu của từng bài tập (bài Python core không cần chờ nạp Pandas).
- **Xử lý `TLE` (vòng lặp vô hạn / query quá nặng) không làm treo UI:**
  - Mọi phiên thực thi đều chạy trong **Web Worker** riêng biệt (một Worker cho Python, một Worker cho DuckDB).
  - Main thread đặt bộ đếm thời gian (`setTimeout` theo `timeLimitMs` của từng bài, tính **sau khi** runtime và dữ liệu seed đã nạp xong để không phạt oan thời gian khởi động WASM).
  - Khi hết thời gian, main thread lập tức gọi `worker.terminate()` để ngắt cưỡng bức tiến trình WASM đang treo, trả về verdict `TLE`, và **khởi tạo lại Worker mới (re-spawn)** ở nền để người học có thể nộp bài lại ngay.

---

## 5. Thiết kế chi tiết (Detailed Design)

### 5.1. Curriculum Blueprint (Bản đồ Lộ trình Học tập)

#### A. Python Track (Từ Zero đến Pandas EDA)

| Module | Tên Module | Kiến thức cốt lõi | Nguồn đối chiếu & Ghi chú phạm vi | Dạng bài tập Codeforces |
| :--- | :--- | :--- | :--- | :--- |
| **P1** | **Python Cơ bản & Điều khiển luồng** | Biến, kiểu dữ liệu (`int`, `float`, `str`, `bool`), ép kiểu, toán tử, `if/elif/else`, `match-case`, vòng lặp `for`/`while`, `break`/`continue`, thao tác chuỗi & format | Bro Code Python (`00:00–02:23`, `05:02` nhánh `match-case`); `30-Days-Of-Python` Days 1–4, 9–10 | `stdin/stdout`: xử lý số học, chuẩn hóa chuỗi, đếm điều kiện, mô phỏng vòng lặp |
| **P2** | **Cấu trúc dữ liệu & Hàm** | `list`, `tuple`, `set`, `dict`, indexing/slicing, 2D lists, hàm (`*args`, `**kwargs`), scope, `list comprehension`, hàm bậc cao (`map`/`filter`/`lambda`), `modules` | Bro Code Python (`02:23–03:52`, `04:45–05:02`); `30-Days-Of-Python` Days 5–8, 11–14 | `stdin/stdout` & `Function Harness`: biến đổi tập hợp, đếm tần suất bằng `dict`, lọc dữ liệu bằng comprehension |
| **P3** | **Xử lý lỗi, Ngày giờ & File / Data Formats** | Exception handling (`try/except`), `datetime`, Regular Expressions cơ bản, đọc/ghi `txt`, `CSV`, `JSON` (qua buffer/file ảo trong trình duyệt) | Bro Code Python (`08:14–09:13`); `30-Days-Of-Python` Days 15–19; `python-mini-projects` (JSON-to-CSV, tìm kiếm/thống kê text file) | `Function Harness` (nhận chuỗi CSV/JSON hoặc đường dẫn file ảo trong Pyodide MEMFS): parse log, chuyển đổi JSON $\leftrightarrow$ CSV, thống kê văn bản |
| **P4** | **OOP Nền tảng & Thu thập dữ liệu (Web Scraping)** | Class/Object cơ bản (đủ để đọc hiểu thư viện DS), gửi request/parse HTML cơ bản với dữ liệu HTML tĩnh cho trước | Bro Code Python (`07:00–08:14`, `09:13` khái niệm API); `30-Days-Of-Python` Days 21–22; `python-mini-projects` (trích xuất link/bảng) | `Function Harness`: thiết kế class mô hình bản ghi dữ liệu; viết parser trích xuất bảng/thẻ từ chuỗi HTML mẫu (chạy offline hoàn toàn trong Pyodide) |
| **P5** | **NumPy & Thống kê mô tả (Lấp khoảng trống video)** | `ndarray`, vectorization, broadcasting, indexing/masking, `nan` handling, `mean`, `median`, `std`, `var`, `percentile`, tương quan cơ bản | `30-Days-Of-Python` Day 24 (Statistics & NumPy); **Bổ sung mới** hoàn toàn cho phần video Bro Code bị thiếu | `Function Harness` (trả về scalar hoặc `np.ndarray`): chuẩn hóa z-score, lọc ngoại lai bằng IQR/masking, tính toán ma trận đặc trưng |
| **P6** | **Pandas EDA Cốt lõi (Lấp khoảng trống video)** | `Series`, `DataFrame`, đọc CSV, `loc`/`iloc`, lọc đa điều kiện, xử lý `NaN` (`isna`, `fillna`, `dropna`), kiểu dữ liệu, `sort_values` | `30-Days-Of-Python` Day 25 (Pandas); **Bổ sung mới** bộ bài tập EDA xác định | `DataFrame Harness`: làm sạch bảng dữ liệu bẩn, chuẩn hóa cột ngày/số, lọc top bản ghi |
| **P7** | **Pandas Tổng hợp & Kết hợp bảng (Mini-Capstone DS)** | `groupby` + `agg`, `pivot_table`, `merge`/`join`, `concat`, biến đổi cột (`apply`/vectorized string & datetime) | Tổng hợp kiến thức P1–P6 hướng bài toán phân tích dữ liệu bán hàng/người dùng thực tế | `DataFrame Harness`: tổng hợp doanh thu theo phân khúc, tính tỷ lệ giữ chân / tăng trưởng giữa hai bảng CSV |

> **Ghi chú loại trừ trong Python Track:** Bỏ qua phần cài đặt PyCharm ban đầu nếu người học code ngay trên web (chỉ giữ tóm tắt khái niệm môi trường), bỏ qua **PyQt5 GUI (`09:22+`)**, **Flask/MongoDB/APIs (Days 26–29)**, và **Matplotlib/Seaborn/Scikit-learn**.

---

#### B. SQL Track (Từ Zero đến CTEs & Window Functions)

| Module | Tên Module | Kiến thức cốt lõi | Nguồn đối chiếu & Ghi chú phạm vi | Dạng bài tập Codeforces |
| :--- | :--- | :--- | :--- | :--- |
| **S1** | **SQL Cơ bản, Bảng & CRUD** | Khái niệm CSDL quan hệ, `CREATE TABLE`, `INSERT`, `SELECT`, `WHERE`, `AND/OR/NOT`, `ORDER BY`, `LIMIT`, `UPDATE`, `DELETE` | Bro Code SQL (`00:10–00:39`, `01:28–01:44`); `LinkedInLearning` Ch1; đối chiếu MySQL vs DuckDB (`LIMIT`) | Truy vấn lọc cơ bản trên 1 bảng; bài thực hành cleaning `UPDATE`/`DELETE` kiểm tra kết quả bảng sau khi sửa |
| **S2** | **Ràng buộc, Khóa & Mô hình Quan hệ** | `UNIQUE`, `NOT NULL`, `CHECK`, `DEFAULT`, `PRIMARY KEY`, `FOREIGN KEY`, `ON DELETE`, `INDEXES` (khái niệm) | Bro Code SQL (`00:42–01:19`, `02:04`, `02:26`); lược bỏ thao tác cài đặt MySQL GUI, giữ tư duy toàn vẹn dữ liệu; lý thuyết `CREATE TABLE`/`ON DELETE` kèm hộp đối chiếu Dialect | `query_result` trên bảng dữ liệu quan hệ/bẩn đã seed sẵn: phát hiện bản ghi mồ côi (orphan FKs), khóa trùng lặp, vi phạm ràng buộc & lọc dữ liệu hợp lệ |
| **S3** | **JOINS, UNIONS & Subqueries** | `INNER JOIN`, `LEFT JOIN`, `RIGHT JOIN`, `SELF JOIN`, `UNION` / `UNION ALL`, Subqueries (scalar, `IN`, `EXISTS`), `VIEWS` | Bro Code SQL (`01:19–01:24`, `01:44–02:04`, `02:11`); `microsoft/sql-server-samples` (dataset mẫu trích gọn từ `northwind-pubs` / `AdventureWorks`, ghi chú MIT & T-SQL) | Bài tập đa bảng (Khách hàng – Đơn hàng – Sản phẩm): tìm khách chưa từng mua (`LEFT JOIN` + `IS NULL`), so sánh cấp quản lý (`SELF JOIN`) |
| **S4** | **Aggregations & Data Cleaning SQL** | `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `GROUP BY`, `HAVING`, `ROLLUP`, xử lý `NULL` (`COALESCE`, `NULLIF`), phát hiện trùng lặp, hàm chuỗi & ngày giờ (`CASE WHEN`, `CAST`) | Bro Code SQL (`01:24`, `02:17–02:26`); `LinkedInLearning` Ch2–Ch4 (Data Quality, Date/Time, String/Aggregates — biên soạn mới bài học tiếng Việt) | Truy vấn làm sạch dữ liệu bẩn: chuẩn hóa tên/email, khử trùng lặp, gom nhóm đa chiều kèm điều kiện `HAVING` |
| **S5** | **CTEs (`WITH`) & Truy vấn đa tầng (Lấp khoảng trống)** | Non-recursive CTE (`WITH ... AS`), chuỗi nhiều CTE liên tiếp thay thế subquery lồng sâu | **Bổ sung mới** (lấp khoảng trống của cả Bro Code SQL và LinkedIn Learning repo) | Bài toán phân tích nhiều bước: tính tổng theo khách hàng $\rightarrow$ phân nhóm hạng $\rightarrow$ tính tỷ trọng đóng góp |
| **S6** | **Window Functions (`OVER` / `PARTITION BY`) (Lấp khoảng trống)** | `OVER()`, `PARTITION BY`, `ORDER BY` trong cửa sổ, `ROW_NUMBER()`, `RANK()`, `DENSE_RANK()`, `LAG()` / `LEAD()`, `SUM() OVER(...)` tính lũy kế (running total) | **Bổ sung mới** (trọng tâm phỏng vấn & phân tích dữ liệu năm 1–2) | Top-N mỗi nhóm (xử lý đồng hạng), tăng trưởng doanh thu theo tháng so với tháng trước (`LAG`), tích lũy theo thời gian |

> **Ghi chú loại trừ trong SQL Track:** Lược bỏ `Stored Procedures` và `Triggers` (`02:34+` của Bro Code SQL) khỏi lộ trình bắt buộc (chỉ có thể ghi chú đọc thêm ngắn gọn) vì trọng tâm là SQL phân tích dữ liệu (Analytical SQL) và chuẩn hóa chạy trên DuckDB-Wasm.
>
> **[Quyết định đề xuất từ thiết kế] Phạm vi chấm bài Module S2:** Toàn bộ bài tập của Module S2 chỉ sử dụng chế độ `query_result` trên các bảng quan hệ/dữ liệu bẩn đã được seed sẵn (ví dụ: tìm khóa ngoại mồ côi, phát hiện khóa chính trùng lặp, kiểm tra vi phạm `CHECK`/`NOT NULL`, lọc bản ghi hợp lệ) thay vì thêm chế độ thứ 3 (`ddl_check`) để chấm lệnh `CREATE TABLE`. Các cú pháp như `CREATE TABLE`, khai báo `PRIMARY/FOREIGN KEY` và `ON DELETE CASCADE / SET NULL` (vốn không được DuckDB hỗ trợ đầy đủ) được trình bày trong phần lý thuyết tiếng Việt và hộp đối chiếu SQL Dialect.
>
> **[Quyết định đề xuất từ thiết kế] Độ mịn của Bài học (Lesson Granularity):** Mỗi Module (`P1–P7` và `S1–S6`) được chia thành khoảng **2–4 bài học (Lessons) theo từng chủ đề nhỏ**, giúp gộp gọn các đoạn video không liên tục của Bro Code vào đúng chủ đề mà vẫn giữ trải nghiệm học tập vừa sức.

---

### 5.2. Kiến trúc Chấm bài Phong cách Codeforces (Codeforces-Style Judge Architecture)

#### A. Luồng xử lý Submission (Submission Flow)
```
[Người học bấm Run Sample / Submit]
        │
        ▼
[UI: Khóa nút Submit, hiển thị trạng thái Running...]
        │
        ▼
[Worker Manager (Main Thread)]
  ├─ Đảm bảo Worker (Pyodide hoặc DuckDB-Wasm) đã khởi tạo
  ├─ Chọn tập test: Sample Tests (Run Sample) hoặc Sample + Hidden Tests (Submit)
  └─ Gửi payload (code, mode, testCases, timeLimitMs) tới Web Worker
        │
        ▼
[Web Worker (Sandbox cô lập)]
  ├─ Vòng lặp tuần tự từng test case (từ #1 đến #N):
  │    1. Khởi tạo/Reset môi trường sạch cho test case i
  │    2. Đặt timer theo dõi TLE ở Main Thread
  │    3. Thực thi code trên test case i
  │    4. Nếu lỗi cú pháp/exception/SQL error -> trả về RE + thông báo lỗi rút gọn
  │    5. So sánh kết quả actual vs expected -> nếu sai trả về WA (dừng sớm - fail-fast kiểu Codeforces)
  └─ Nếu vượt quá timeLimitMs -> Main Thread gọi worker.terminate(), trả về TLE & respawn Worker
        │
        ▼
[Nhận Verdict (AC / WA / RE / TLE)]
  ├─ Cập nhật UI (bảng kết quả từng sample hoặc chỉ số test lỗi đầu tiên)
  └─ Nếu là Submit -> Lưu lịch sử vào IndexedDB (submissions + cập nhật trạng thái AC bài tập)
```

#### B. Bộ Verdict chuẩn (Verdicts)
- **`AC` (Accepted):** Vượt qua toàn bộ sample tests và hidden tests trong giới hạn thời gian.
- **`WA` (Wrong Answer):** Code chạy thành công nhưng kết quả khác đáp án chuẩn ở ít nhất một test case.
- **`RE` (Runtime Error):** Lỗi cú pháp (`SyntaxError`), ngoại lệ khi chạy (`ZeroDivisionError`, `KeyError`, lỗi kiểu dữ liệu), hoặc lỗi cú pháp/schema SQL (`Binder Error`, `Parser Error`). Hiển thị thông báo lỗi/traceback rút gọn giúp người học tự sửa.
- **`TLE` (Time Limit Exceeded):** Thời gian chạy một test case vượt quá `timeLimitMs`. Hệ thống ngắt cưỡng bức bằng `worker.terminate()` và tự khởi tạo lại Worker sạch.

#### C. Hai chế độ chấm Python (Python Grading Modes)
1. **Mode 1 — `stdin/stdout` (Standard I/O):**
   - Áp dụng cho các bài Python cốt lõi (P1, P2).
   - Worker gán `sys.stdin = io.StringIO(test.stdin)` và chuyển hướng `sys.stdout` vào buffer để thu output của `print()`.
   - **Quy tắc so sánh:** Tách theo dòng, bỏ khoảng trắng thừa cuối mỗi dòng và bỏ dòng trống thừa ở cuối output; với bài toán số thực có cấu hình `floatTolerance` (ví dụ `1e-6`), parse token số để so sánh sai số thay vì so chuỗi cứng.
2. **Mode 2 — `Function / DataFrame Harness`:**
   - Áp dụng cho bài tập cấu trúc hàm, File/CSV/JSON, NumPy (P5) và Pandas EDA (P6, P7).
   - Người học viết code theo signature định sẵn (ví dụ `def clean_sales(df: pd.DataFrame) -> pd.DataFrame:` hoặc `def summarize_logs(raw_csv: str) -> dict:`).
   - Harness chạy trong Worker: nạp dữ liệu đầu vào (tạo bản sao `df.copy()` để tránh mutation ngoài ý muốn hoặc nạp file vào MEMFS), gọi hàm của người học, và kiểm tra kết quả:
     - Với `dict`/`list`/scalar: so sánh giá trị + tolerance số thực.
     - Với `np.ndarray`: kiểm tra `shape`, `dtype` tương thích và `np.allclose(..., equal_nan=True)`.
     - Với `pd.DataFrame`: kiểm tra tập tên cột (có thể bắt buộc đúng thứ tự cột hoặc không tùy cấu hình), độ dài dòng, chuẩn hóa index nếu bài không yêu cầu custom index, so sánh giá trị từng cột với `rtol`/`atol` cho float và khớp `NaN`/`NaT` đúng vị trí; hỗ trợ cờ `orderSensitive: true | false` (nếu `false`, tự động sort cả `expected` và `actual` theo tất cả các cột trước khi đối chiếu).

#### D. Chế độ chấm SQL (DuckDB-Wasm Multi-Case Seeded DB)
- **Cô lập từng Test Case:** Mỗi test case trong một bài SQL chứa script `seedSql` riêng (tạo bảng + `INSERT` dữ liệu test). Trước mỗi test case, Worker chạy trên một schema/database in-memory hoàn toàn mới để đảm bảo kết quả test trước không ảnh hưởng test sau.
- **Bảo vệ Read-Only & Đa dạng kịch bản:**
  - Với các bài truy vấn phân tích (`SELECT`, `CTE`, `Window Functions`): hệ thống chỉ cho phép thực thi câu lệnh truy vấn (chặn hoặc không tính hợp lệ các lệnh phá hủy schema; đọc kết quả bảng trả về trực tiếp từ DuckDB).
  - Với các bài Data Cleaning sử dụng `UPDATE`/`DELETE` ở Module S1: cấu hình mode `mutationCheck` — chạy script `seedSql`, chạy câu lệnh của người học, sau đó harness tự chạy một câu `SELECT * FROM target_table ORDER BY ...` cố định để đối chiếu trạng thái bảng sau khi làm sạch.
- **Edge Cases bắt buộc trong Hidden Tests SQL:**
  - Giá trị `NULL` (trong `WHERE`, `JOIN`, `COUNT(*)` vs `COUNT(col)`, `NOT IN` bẫy `NULL`).
  - Các trường hợp đồng hạng (`ties`) để phân biệt `ROW_NUMBER()`, `RANK()`, `DENSE_RANK()`.
  - Tập kết quả rỗng (`empty set` — vẫn phải đúng cấu trúc cột, không crash).
  - Bản ghi trùng lặp và các mốc biên ngày/tháng (cuối năm, năm nhuận, chia cho 0).
- **So sánh bảng kết quả (Result-Table Comparison):**
  - Kiểm tra số lượng cột và **tên cột (column names / aliases)** theo đúng yêu cầu đề bài.
  - Chuẩn hóa giá trị số thực (cho phép sai số `1e-4` hoặc `1e-6` theo đề), chuẩn hóa `NULL` khớp `NULL`, kiểu ngày/chuỗi đồng nhất.
  - Hỗ trợ `orderSensitive: true | false`: nếu đề bài có yêu cầu sắp xếp (ví dụ Top-N hoặc `ORDER BY date`), kiểm tra đúng thứ tự dòng; nếu đề không yêu cầu thứ tự, sort chuẩn hóa cả bảng `expected` và `actual` để đảm bảo chấm `AC` tất định.

#### E. Public Sample Tests vs Hidden Judge Tests
- **`Run Sample`:** Chạy riêng các `sampleCases` công khai của đề bài. Hiển thị chi tiết từng sample: đầu vào, kết quả mong đợi (`Expected`), kết quả thực tế (`Actual`) hoặc thông báo lỗi để người học tự debug.
- **`Submit`:** Chạy lần lượt toàn bộ `sampleCases` + `hiddenCases`.
  - Nếu `WA` ở `sampleCases`: hiển thị bình thường.
  - Nếu `WA` ở `hiddenCases`: **không hiển thị dữ liệu đầu vào/đầu ra của test ẩn** (giữ đúng tinh thần Codeforces để người học tự suy luận edge case); chỉ thông báo số thứ tự test lỗi đầu tiên (ví dụ: `Wrong Answer on test #5`) kèm gợi ý cấu trúc nhẹ nếu lỗi đến từ sai tên cột hoặc sai số lượng cột (`Expected 3 columns [customer_id, total_spent, rank], got 2`).

---

### 5.3. Các trang, Điều hướng & Luồng người dùng (Pages, Navigation & User Flows)

#### A. Kiến trúc trang (4 trang/view chính)

1. **Trang chủ / Dashboard (`/`)**
   - Header tối giản: Tên ứng dụng, nút chuyển nhanh `Python Track`, `SQL Track`, và nút `Sao lưu / Khôi phục dữ liệu (JSON)`.
   - **Hai thẻ Track tách biệt rõ ràng:**
     - Thẻ **Python Track**: Mô tả ngắn, thanh tiến độ bài học (`X / Y bài`), số bài tập đã `AC`, nút **"Tiếp tục học"** (nhảy tới bài gần nhất) và **"Xem lộ trình"**.
     - Thẻ **SQL Track**: Mô tả ngắn, thanh tiến độ bài học, số bài tập đã `AC`, quy ước engine `DuckDB-Wasm`, nút **"Tiếp tục học"** và **"Xem lộ trình"**.
   - Khối thống kê tổng quan cá nhân (tổng số bài `AC`, chuỗi ngày học hoặc số submission gần đây).

2. **Trang Lộ trình Track (`/tracks/python` và `/tracks/sql`)**
   - Hiển thị danh sách tuần tự các **Module** (P1–P7 hoặc S1–S6).
   - Mỗi Module gồm:
     - Danh sách **Bài học** (trạng thái `Đã hoàn thành` / `Chưa học`, thời lượng video tương ứng).
     - Danh sách **Bài tập Codeforces** gắn liền với module (hiển thị badge trạng thái `AC` xanh / `Đã thử` / `Chưa làm`, độ khó `Easy / Medium / Challenge`, tag chủ đề).
   - Cho phép học tuần tự hoặc nhảy cóc tự do sang bất kỳ bài học/bài tập nào.

3. **Không gian Bài học + Video (`/tracks/[track]/lessons/[lessonId]`)**
   - **Khối Video phân đoạn:** Nhúng YouTube player của Bro Code hỗ trợ danh sách nhiều phân đoạn timestamp (`videoRefs[]`) kèm nút/link nhảy thẳng tới từng mốc (`startSec` – `endSec`) của bài học hiện tại (hiển thị nhãn "Video tham khảo gốc (EN)" cho những phần có video; với các module bổ sung như NumPy/Pandas/CTEs/Window Functions thì hiển thị tóm tắt lý thuyết trực quan + link tài liệu tham khảo).
   - **Khối Tóm tắt kiến thức tiếng Việt:** Trình bày ngắn gọn, có ví dụ code minh họa và bảng giải thích khái niệm.
   - **Hộp đối chiếu SQL Dialect** (chỉ xuất hiện ở SQL Track): Ghi chú nhanh điểm khác nhau giữa video MySQL / T-SQL và DuckDB-Wasm dùng để làm bài tập.
   - **Thanh điều hướng cuối bài:** Nút đánh dấu `Hoàn thành bài học`, nút chuyển sang bài học tiếp theo, và danh sách thẻ bài tập Codeforces liên kết để bấm làm ngay.

4. **Giao diện làm bài Codeforces Split-View (`/tracks/[track]/problems/[problemId]`)**
   - **Cột trái (Đề bài & Kết quả):**
     - Tab `Đề bài`: Tên bài, độ khó, `timeLimit`, đề bài tiếng Việt, mô tả Schema bảng (SQL) hoặc Function signature / Format Input-Output (Python), cùng các **Sample Tests** dạng bảng hoặc khối I/O.
     - Tab `Kết quả chạy (Verdict)`: Hiển thị trạng thái verdict (`AC`/`WA`/`RE`/`TLE`), thời gian chạy, diff bảng/text cho Sample Tests hoặc thông báo test lỗi khi `Submit`.
     - Tab `Lịch sử nộp (Submissions)`: Danh sách các lần bấm `Submit` lưu trong `IndexedDB` (thời gian, verdict, runtime), bấm vào để xem lại hoặc nạp lại code cũ vào editor.
   - **Cột phải (Monaco Editor & Thanh thực thi):**
     - Thanh trạng thái Runtime (`Python/Pandas Ready` hoặc `DuckDB Ready`, hiển thị tiến trình khi lazy-load).
     - **Monaco Editor** với syntax highlighting Python / SQL, tự động lưu code nháp (`codeDrafts`) sau mỗi lần gõ (debounce), nút `Reset về code mẫu`.
     - Hai nút hành động chính: **`Run Sample`** (chạy thử sample công khai) và **`Submit`** (chạy toàn bộ sample + hidden tests và lưu lịch sử).

#### B. Luồng người dùng chính (Core User Flows)
- **Luồng 1 (Học tuần tự):** Trang chủ $\rightarrow$ Chọn `Python Track` hoặc `SQL Track` $\rightarrow$ Mở Module $\rightarrow$ Xem đoạn video theo timestamp + đọc tóm tắt tiếng Việt $\rightarrow$ Đánh dấu hoàn thành bài học $\rightarrow$ Bấm vào bài tập liên kết $\rightarrow$ Viết code trong Monaco Editor $\rightarrow$ `Run Sample` sửa lỗi $\rightarrow$ `Submit` đạt `AC` $\rightarrow$ Chuyển bài tiếp theo.
- **Luồng 2 (Luyện tập & Sao lưu):** Vào thẳng Trang Lộ trình chọn các bài tập chưa `AC` $\rightarrow$ Xem lại lịch sử nộp ở tab `Submissions` $\rightarrow$ Quay lại Trang chủ bấm `Export JSON` để lưu toàn bộ tiến độ và code cá nhân ra máy.

---

### 5.4. Mô hình Dữ liệu Nội dung Tĩnh & Lưu trữ Cục bộ (Content & Local Data Schema)

#### A. Dữ liệu Nội dung Tĩnh (Static Curriculum & Problem Bank)
Nội dung khóa học được tổ chức dưới dạng file tĩnh (JSON kết hợp Markdown/MDX) đóng gói cùng ứng dụng, tách rõ theo track:

```ts
// Cấu trúc Track & Module
interface Track {
  id: "python" | "sql";
  title: string;
  description: string;
  modules: Module[];
}

interface Module {
  id: string;              // vd: "py-m1", "sql-m5"
  order: number;
  title: string;
  summary: string;
  lessonIds: string[];
  problemIds: string[];
}

// Cấu trúc Bài học
interface Lesson {
  id: string;
  track: "python" | "sql";
  moduleId: string;
  title: string;
  // [Quyết định đề xuất từ thiết kế] Dùng mảng videoRefs để hỗ trợ nhiều đoạn timestamp không liên tục của Bro Code
  videoRefs?: {
    youtubeId: string;     // "ix9cRaBkVe0" hoặc "5OdVJbNCSso"
    startSec: number;
    endSec: number;
    label: string;         // vd: "Bro Code - Joins (01:19:52 - 01:24:55)"
  }[];
  dialectNotes?: {         // Dành riêng cho SQL Track
    topic: string;
    duckdb: string;
    mysql: string;
    tsql?: string;
  }[];
  contentMdxPath: string;  // Nội dung tóm tắt tiếng Việt tự biên soạn
  attributions?: { label: string; url: string; license: string }[];
  relatedProblemIds: string[];
}
```

```ts
// Cấu trúc Bài tập & Test Cases (Codeforces Problem)
interface Problem {
  id: string;
  track: "python" | "sql";
  moduleId: string;
  title: string;
  difficulty: "easy" | "medium" | "challenge";
  tags: string[];
  timeLimitMs: number;               // Tính sau khi runtime sẵn sàng
  statementMd: string;               // Đề bài tiếng Việt
  starterCode: string;

  // Cấu hình riêng cho Python
  pythonConfig?: {
    gradingMode: "stdin_stdout" | "function_harness";
    requiredPackages: ("numpy" | "pandas")[];
    entryFunction?: string;          // Tên hàm bắt buộc nếu dùng function_harness
    floatTolerance?: number;         // vd: 1e-6
    orderSensitive?: boolean;        // Cho DataFrame comparison
    harnessCode?: string;            // Mã kiểm tra chạy trong Pyodide Worker
  };

  // Cấu hình riêng cho SQL
  sqlConfig?: {
    gradingMode: "query_result" | "mutation_check";
    orderSensitive: boolean;
    floatTolerance?: number;
    verifyQuery?: string;            // Dùng cho mutation_check (SELECT kiểm tra bảng sau UPDATE/DELETE)
  };

  sampleCases: TestCase[];
  hiddenCases: TestCase[];           // Nằm trong bundle test dữ liệu tĩnh; UI không hiển thị chi tiết khi WA
}

interface TestCase {
  id: string;
  // Dùng cho Python
  stdin?: string;
  expectedStdout?: string;
  inputFiles?: Record<string, string>; // File ảo CSV/JSON nạp vào MEMFS nếu cần
  expectedJson?: unknown;

  // Dùng cho SQL
  seedSql?: string;                  // DDL + INSERT độc lập cho từng test case
  expectedTable?: {
    columns: string[];
    rows: (string | number | boolean | null)[][];
  };
}
```

#### B. Dữ liệu Lưu trữ Cục bộ (`localStorage` & `IndexedDB`)
- **`localStorage` (Cấu hình nhẹ, đồng bộ nhanh):**
  - `study_prefs_v1`: `{ theme, splitRatio, lastVisitedPath, activeTrack }`.
- **`IndexedDB` (Dữ liệu học tập có cấu trúc, dung lượng lớn):**
  - Store `lessonProgress` (key: `lessonId`):
    `{ lessonId, track, completed: boolean, completedAt?: string, lastOpenedAt: string }`
  - Store `codeDrafts` (key: `problemId`):
    `{ problemId, code: string, updatedAt: string }`
  - Store `submissions` (key: auto/uuid `id`, index theo `problemId`, `createdAt`):
    `{ id, problemId, track, code, verdict: "AC" | "WA" | "RE" | "TLE", failedTestIndex?: number, errorMessage?: string, runtimeMs: number, createdAt: string }`

#### C. Định dạng Sao lưu & Khôi phục (JSON Export / Import)
Người học có thể xuất toàn bộ tiến độ thành một file `.json` duy nhất và nhập lại trên trình duyệt/máy khác:
```json
{
  "schemaVersion": 1,
  "exportedAt": "2026-12-10T23:00:00Z",
  "lessonProgress": [],
  "codeDrafts": [],
  "submissions": []
}
```
Khi Import, ứng dụng kiểm tra tính hợp lệ của `schemaVersion` và cấu trúc trường, sau đó cho người học chọn: **Ghi đè toàn bộ** hoặc **Gộp thông minh** (giữ trạng thái hoàn thành/`AC` và bản nháp mới nhất theo timestamp).

---

### 5.5. Lộ trình Bàn giao theo 2 Pha (Delivery Phases)

Để kiểm chứng sớm toàn bộ kiến trúc kỹ thuật trước khi đầu tư biên soạn khối lượng nội dung lớn, quá trình triển khai được chia thành 2 pha rõ rệt:

1. **Pha 1 — Nền tảng Ứng dụng & Vertical Slice (Platform + End-to-End Sample):**
   - Xây dựng hoàn chỉnh ứng dụng web (4 trang chính, điều hướng 2 track tách biệt, YouTube segmented embed, Monaco Editor split-view).
   - Hoàn thiện lưu trữ cục bộ (`localStorage` + `IndexedDB`) và tính năng sao lưu/khôi phục JSON Export/Import.
   - Hoàn thiện toàn bộ Codeforces Judge Engine trên Web Workers (nạp Pyodide & DuckDB-Wasm từ CDN + cache, đủ các chế độ chấm Python `stdin_stdout` + `function_harness`/`DataFrame`, SQL `query_result` + `mutation_check`, và cơ chế ngắt `TLE` bằng `worker.terminate()` + respawn).
   - Đi kèm **bộ dữ liệu mẫu hoàn chỉnh theo chiều dọc** chứng minh mọi chế độ chấm chạy thông suốt end-to-end: trọn vẹn Module **P1** & **S1**, cùng các bài học/bài tập đại diện cho **NumPy**, **Pandas EDA**, **CTE (`WITH`)** và **Window Functions**.

2. **Pha 2 — Hoàn thiện Toàn bộ Giáo trình & Ngân hàng Bài tập (Full Curriculum & Problem Bank):**
   - Rà soát và xác minh chính xác toàn bộ mốc timestamp từ ~15 giờ video Bro Code (`ix9cRaBkVe0` & `5OdVJbNCSso`) vào `videoRefs[]`.
   - Tự biên soạn đầy đủ nội dung bài học MDX tiếng Việt (kèm hộp đối chiếu SQL Dialect) cho toàn bộ 13 modules (`P1–P7`, `S1–S6`, ~2–4 bài học mỗi module).
   - Mở rộng đầy đủ ngân hàng bài tập Codeforces cho mọi module, bao gồm bộ `sampleCases` và `hiddenCases` kiểm tra edge cases (`NULL`, đồng hạng, empty set, sai số float, dữ liệu bẩn).

---

### 5.6. Phạm vi để lại cho Giai đoạn Xây dựng (What's Left to the Builder)

Các chi tiết triển khai sau đây được chủ động giữ mở để quyết định trong giai đoạn lập kế hoạch kỹ thuật (Implementation Plan) và xây dựng code:
1. **Hệ thống thiết kế trực quan (Visual Design Tokens):** Bảng màu cụ thể (light/dark theme), font chữ (UI & monospace cho editor/bảng SQL), spacing và responsive breakpoints.
2. **Chi tiết thư viện UI Components:** Lựa chọn cụ thể thư viện component (ví dụ Tailwind CSS, shadcn/ui, icon library, thư viện split-pane kéo giãn).
3. **Số lượng và nội dung chi tiết ngân hàng bài tập (Pha 1 sample & Pha 2 full bank):** Số bài tập chính xác cho mỗi module (ngoài khung phân loại trong Curriculum Blueprint), câu chữ đề bài tiếng Việt hoàn chỉnh và bộ test case cụ thể cho từng bài.
4. **Công cụ kiểm thử ứng dụng (Test Runner Tooling):** Lựa chọn framework và cấu trúc kiểm thử tự động (như Vitest / Playwright) để kiểm tra logic chấm bài của Pyodide Worker, DuckDB-Wasm Worker và luồng UI.
