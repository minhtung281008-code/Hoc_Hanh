# Hoc_Hanh — Website Tự học Python & SQL Từ Zero Đến Data Science

Nền tảng web tự học **Python** và **SQL** dành cho sinh viên IT năm nhất ngành Khoa học Dữ liệu (Data Science), kết hợp bài học tiếng Việt cô đọng, video hướng dẫn theo mốc thời gian (Bro Code) và hệ thống chấm bài tự động kiểu **Codeforces** (`AC` / `WA` / `RE` / `TLE`) chạy 100% trên trình duyệt bằng **WebAssembly**.

## Tính năng chính
- **Hai Track tách biệt hoàn toàn:**
  - **Python Track (`P1–P7` — 22 bài học, 29 bài tập):** Từ biến/vòng lặp, cấu trúc dữ liệu, xử lý file CSV/JSON, OOP & HTML parsing đến **NumPy** và **Pandas EDA**.
  - **SQL Track (`S1–S6` — 18 bài học, 24 bài tập):** Từ `SELECT`/CRUD, ràng buộc quan hệ, `JOINS`/Subqueries, làm sạch dữ liệu (`NULL`, trùng lặp) đến **CTEs (`WITH`)** và **Window Functions (`OVER`, `PARTITION BY`, `DENSE_RANK`, `LAG`)**, kèm hộp đối chiếu cú pháp **DuckDB vs MySQL vs T-SQL**.
- **Codeforces-Style Online Judge trên Web Workers:**
  - **Pyodide (Python + NumPy + Pandas)** và **DuckDB-Wasm (SQL)** nạp lười từ CDN + cache trình duyệt.
  - Tự động ngắt `TLE` bằng `worker.terminate()` và respawn worker sạch; cô lập `SCHEMA judge_case` cho mỗi SQL test case; ẩn hoàn toàn input/output của `hiddenCases`.
- **Local-First Persistence:** Lưu tiến độ bài học, code nháp (auto-save 400ms) và lịch sử nộp bài trong `IndexedDB` + `localStorage`, hỗ trợ **Export / Import JSON** (`smartMerge` & `overwrite`).

## Công nghệ sử dụng
- **Frontend:** Next.js 15 App Router (`output: "export"`), React 19, TypeScript 5, Tailwind CSS v4, `@monaco-editor/react`.
- **WASM Judge:** Pyodide (`v0.27+`), `@duckdb/duckdb-wasm`.
- **Kiểm thử & Kiểm định:** Vitest, Testing Library, Playwright E2E, bộ kiểm chứng 53/53 lời giải chuẩn offline và kiểm toán chống rò rỉ `content/solutions/` trong `out/`.

## Chạy cục bộ
```bash
npm install
npm run dev          # http://localhost:3000
```

## Kiểm thử & Build tĩnh
```bash
npx tsc --noEmit
npm run validate:all # Kiểm tra schema, video timestamp index & 53/53 lời giải chuẩn AC
npm run build        # Xuất 99 trang tĩnh ra thư mục out/
npm run test:bundle  # Xác nhận out/ đủ 40 bài học + 53 bài tập và 0 rò rỉ content/solutions/
node scripts/serve-out.mjs  # Xem thử bản build tĩnh tại http://127.0.0.1:4173
```

## Tài liệu thiết kế & Kế hoạch
- Thiết kế hệ thống: [docs/superpowers/specs/2026-12-10-python-sql-study-site-design.md](docs/superpowers/specs/2026-12-10-python-sql-study-site-design.md)
- Kế hoạch Pha 1: [docs/superpowers/plans/2026-12-10-phase1-platform-and-judge.md](docs/superpowers/plans/2026-12-10-phase1-platform-and-judge.md)
- Kế hoạch Pha 2: [docs/superpowers/plans/2026-12-10-phase2-curriculum-and-problems.md](docs/superpowers/plans/2026-12-10-phase2-curriculum-and-problems.md)
