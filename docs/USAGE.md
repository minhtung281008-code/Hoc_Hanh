# Hướng dẫn Sử dụng — Hoc_Hanh (Python & SQL Study Site)

Tài liệu này hướng dẫn chi tiết cách cài đặt, học tập, làm bài tập chấm tự động kiểu Codeforces, sao lưu tiến độ và mở rộng nội dung trên **Hoc_Hanh**.

---

## 1. Yêu cầu hệ thống & Cài đặt

- **Node.js** `>= 20` (khuyến nghị Node 22 LTS) và **npm** `>= 10`.
- **Trình duyệt hiện đại** (Chrome, Edge, Firefox, Safari) có hỗ trợ WebAssembly & Web Workers.
- **Kết nối Internet** (để xem video YouTube nhúng và tải lần đầu runtime Pyodide / DuckDB-Wasm / Monaco Editor từ CDN; các lần sau trình duyệt tự cache lại).

```bash
git clone https://github.com/minhtung281008-code/Hoc_Hanh.git
cd Hoc_Hanh
npm install
```

### Chạy trang web cục bộ

| Mục đích | Lệnh chạy | Địa chỉ mở |
| :--- | :--- | :--- |
| Chế độ phát triển (hot-reload) | `npm run dev` | `http://localhost:3000` |
| Build bản tĩnh & xem thử giống production | `npm run build` rồi `node scripts/serve-out.mjs` | `http://127.0.0.1:4173` |

---

## 2. Lộ trình tự học cho sinh viên IT năm nhất ngành Data Science

Trang web tách hoàn toàn **2 Track độc lập** để bạn không bị rối cú pháp:

1. **Vào Dashboard (`/`)**: Chọn **Python Track** (`P1–P7`) hoặc **SQL Track** (`S1–S6`). Bạn có thể học song song 2 track hoặc hoàn thành từng track một.
2. **Mở Track Roadmap (`/tracks/python` hoặc `/tracks/sql`)**:
   - Mỗi Module hiển thị danh sách **Bài học** (kèm tổng thời lượng video Bro Code) và **Bài tập Codeforces** (kèm độ khó `Easy` / `Medium` / `Challenge` và trạng thái `AC` / `Đã thử` / `Chưa làm`).
3. **Học trong Lesson Workspace (`/tracks/[track]/lessons/[lessonId]`)**:
   - Bấm vào các **chip mốc thời gian** ở khung video để nhảy thẳng tới đúng đoạn bài giảng của Bro Code (`ix9cRaBkVe0` hoặc `5OdVJbNCSso`).
   - Đọc phần **tóm tắt lý thuyết tiếng Việt** phía dưới.
   - Với **SQL Track**, luôn đọc hộp **"Đối chiếu Dialect (DuckDB vs MySQL vs T-SQL)"** để nắm nhanh điểm khác biệt giữa cú pháp trong video MySQL / SQL Server và engine DuckDB-Wasm chấm bài.
   - Học xong bấm **"Hoàn thành bài học"** và bấm vào các thẻ **Bài tập liên kết** để luyện tay ngay.

---

## 3. Làm & Nộp bài kiểu Codeforces (`/tracks/[track]/problems/[problemId]`)

Giao diện làm bài được chia làm 2 cột:

- **Cột trái (3 tab):**
  - **`Đề bài`**: Mô tả bài toán, định dạng input/output hoặc schema bảng SQL, giới hạn thời gian (`timeLimitMs`) và các **Sample Tests** công khai.
  - **`Kết quả chạy (Verdict)`**: Hiển thị kết quả sau mỗi lần chạy thử hoặc nộp bài.
  - **`Lịch sử nộp (Submissions)`**: Lưu toàn bộ các lần bấm `Submit` trong trình duyệt; bấm **"Nạp lại code"** để khôi phục mã nguồn cũ vào editor.
- **Cột phải (Monaco Editor):**
  - Theo dõi badge trạng thái Runtime ở góc trên (`Sẵn sàng` / `Đang nạp Python runtime...` / `Đang nạp DuckDB...`).
  - Code của bạn được **tự động lưu nháp** vào `IndexedDB` sau 400ms ngừng gõ. Bấm **"Reset về code mẫu"** để quay lại `starterCode`.
  - **`Run Sample`**: Chạy trên các sample công khai, hiển thị chi tiết Input / Expected / Actual để bạn debug (không ghi vào lịch sử nộp).
  - **`Submit`**: Chạy trên toàn bộ `sampleCases` + `hiddenCases` và lưu kết quả vào lịch sử.

### Ý nghĩa các Verdict
| Verdict | Ý nghĩa | Cách xử lý gợi ý |
| :--- | :--- | :--- |
| **`AC` (Accepted)** | Đạt tất cả sample test và hidden test trong giới hạn thời gian | Hoàn thành bài tập, chuyển sang bài tiếp theo |
| **`WA` (Wrong Answer)** | Code chạy không lỗi nhưng sai kết quả ở ít nhất 1 test | Nếu sai ở hidden test, hệ thống chỉ báo `Wrong Answer on test #N` (kèm gợi ý cấu trúc cột nếu lệch tên/số cột). Hãy kiểm tra lại edge cases: `NULL`, rỗng, đồng hạng, chia 0, sai số float, `ORDER BY` |
| **`RE` (Runtime Error)** | Lỗi cú pháp Python/SQL, exception khi chạy hoặc dùng lệnh DDL/DML bị cấm ở chế độ `query_result` | Đọc thông báo lỗi rút gọn ở tab Verdict để sửa |
| **`TLE` (Time Limit Exceeded)** | Một test case chạy vượt quá `timeLimitMs` (ví dụ vòng lặp vô hạn) | Web Worker tự động bị ngắt và khởi tạo lại sạch; sửa thuật toán rồi nộp lại ngay mà không cần tải lại trang |

---

## 4. Sao lưu & Khôi phục tiến độ (Local-First JSON Backup)

Toàn bộ tiến độ bài học, code nháp và lịch sử nộp bài được lưu cục bộ trong **IndexedDB** của trình duyệt (không cần đăng nhập).

- **Sao lưu:** Bấm **"Sao lưu / Khôi phục dữ liệu (JSON)"** trên thanh điều hướng $\rightarrow$ bấm **Xuất file JSON** để tải file backup về máy.
- **Khôi phục trên máy/trình duyệt khác:** Chọn file `.json` đã xuất và chọn 1 trong 2 chế độ:
  - **`Gộp thông minh (smartMerge)` (Khuyên dùng):** Giữ mọi bài đã hoàn thành / đã `AC` ở cả 2 bên, giữ code nháp mới nhất theo thời gian, gộp lịch sử nộp bài không trùng lặp.
  - **`Ghi đè toàn bộ (overwrite)`:** Thay thế hoàn toàn dữ liệu hiện tại bằng nội dung file backup.

---

## 5. Kiểm thử & Mở rộng nội dung (Dành cho người phát triển)

### Bộ lệnh kiểm định chất lượng
```bash
npx tsc --noEmit           # Kiểm tra kiểu TypeScript toàn dự án
npm run validate:content   # Kiểm tra schema 13 modules, 40 bài học, 53 bài tập & biên giới timestamp video
npm run verify:solutions   # Chạy offline Pyodide + DuckDB-Wasm xác minh 53/53 lời giải chuẩn AC
npm run validate:all       # Chạy toàn bộ cổng kiểm định nội dung & độ phủ 13 modules
npm run build              # Xuất 99 trang tĩnh ra thư mục out/
npm run test:bundle        # Xác nhận out/ đủ toàn bộ trang và 0 rò rỉ content/solutions/
npm test                   # Chạy toàn bộ 15 test files (78 tests)
npm run test:e2e           # Chạy kiểm thử Playwright WASM thật trên trình duyệt
```

### Quy trình thêm bài học hoặc bài tập mới
1. **Thêm bài học:** Tạo `content/lessons/<track>/<lessonId>.json` và `.md` (tiếng Việt $\ge 600$ ký tự; với SQL bắt buộc có `dialectNotes`; `videoRefs` phải nằm trong dải hợp lệ của `content/video-index.json`), rồi đăng ký `lessonId` vào `content/tracks/<track>.json`.
2. **Thêm bài tập:** Tạo `content/problems/<track>/<problemId>.json` ($\ge 2$ `sampleCases`, $\ge 3$ `hiddenCases`, `starterCode` không đạt `AC`) và lời giải chuẩn offline tại `content/solutions/<track>/<problemId>.(py|sql)`, rồi đăng ký `problemId` vào `content/tracks/<track>.json`.
3. **Kiểm chứng:** Chạy `npm run validate:all && npm run build && npm run test:bundle` — tuyệt đối không import thư mục `content/solutions/` trong `src/`.

### Deploy tĩnh miễn phí
- **Vercel:** Import repo `Hoc_Hanh`, giữ mặc định Next.js (Next 15 với `output: "export"` tự xuất `out/`).
- **GitHub Pages / Cloudflare Pages:** Chạy `npm run build` và publish thư mục `out/`.
