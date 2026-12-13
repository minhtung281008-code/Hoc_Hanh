# Hoc_Hanh — Website Tự học Python & SQL Từ Zero Đến Data Science

[![CI](https://github.com/minhtung281008-code/Hoc_Hanh/actions/workflows/ci.yml/badge.svg)](https://github.com/minhtung281008-code/Hoc_Hanh/actions/workflows/ci.yml)
[![Live Site](https://img.shields.io/badge/Live%20Website-GitHub%20Pages-22C55E?logo=githubpages&logoColor=white)](https://minhtung281008-code.github.io/Hoc_Hanh/)
![Next.js 15](https://img.shields.io/badge/Next.js-15%20Static%20Export-000000?logo=nextdotjs)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Pyodide](https://img.shields.io/badge/Python%20Judge-Pyodide%20WASM-3776AB?logo=python&logoColor=white)
![DuckDB-Wasm](https://img.shields.io/badge/SQL%20Judge-DuckDB--Wasm-FFF000?logo=duckdb&logoColor=black)
![Graphify](https://img.shields.io/badge/Knowledge%20Graph-826%20Nodes%20%C2%B7%201458%20Edges-38BDF8)
[![License: MIT](https://img.shields.io/badge/License-MIT-22C55E.svg)](LICENSE)

> Nền tảng web tự học **Python** và **SQL** dành cho sinh viên IT năm nhất ngành **Khoa học Dữ liệu (Data Science)**: kết hợp giáo trình tiếng Việt cô đọng, video hướng dẫn phân đoạn theo mốc thời gian (Bro Code) và **hệ thống chấm bài tự động kiểu Codeforces (`AC` / `WA` / `RE` / `TLE`) chạy 100% trên trình duyệt bằng WebAssembly**.

[**Hướng dẫn sử dụng**](docs/USAGE.md) · [**Skills & Quy trình SDLC**](SKILLS.md) · [**Knowledge Graph**](graphify-out/GRAPH_REPORT.md) · [**Tài liệu Thiết kế**](docs/superpowers/specs/2026-12-10-python-sql-study-site-design.md) · [**GitHub Project #3**](https://github.com/users/minhtung281008-code/projects/3)

---

## Tính năng nổi bật

- **Hai Track tách biệt hoàn toàn:** **Python Track (`P1–P7`)** và **SQL Track (`S1–S6`)** có lộ trình, bài học, bộ đếm tiến độ và Web Worker chấm bài độc lập.
- **Bài học tiếng Việt + Video phân đoạn:** 40 bài học tiếng Việt tự biên soạn kèm nút nhảy thẳng tới từng phân đoạn timestamp của Bro Code (`ix9cRaBkVe0`, `5OdVJbNCSso`) và hộp **Đối chiếu SQL Dialect (DuckDB vs MySQL vs T-SQL)** ở toàn bộ bài SQL.
- **Codeforces-Style Online Judge (Zero-Setup):**
  - **53 bài tập Codeforces** với `sampleCases` công khai và `hiddenCases` ẩn kiểm tra edge cases (`NULL`, đồng hạng `DENSE_RANK`, chia 0 trong `LAG`, `NaN`/`std=0` trong NumPy/Pandas).
  - Chạy code bằng **Pyodide** (`stdin_stdout`, `function_harness`/`DataFrame`, `MEMFS`) và **DuckDB-Wasm** (`query_result`, `mutation_check`, cô lập `SCHEMA judge_case` mỗi test case).
  - Ngắt `TLE` tức thì bằng `worker.terminate()` và tự động respawn worker sạch; ẩn tuyệt đối dữ liệu `hiddenCases` khi `WA`/`RE`.
- **Local-First & JSON Backup:** Lưu tiến độ bài học, code nháp (auto-save 400ms) và lịch sử nộp bài trong `IndexedDB` + `localStorage`, hỗ trợ **Export / Import JSON** (`smartMerge` và `overwrite`).

---

## Kiến trúc hệ thống

```mermaid
flowchart LR
  UI["Next.js 15 Static SPA (out/)<br/>Dashboard · Roadmap · Lesson · Split-View"]
  IDB[("IndexedDB & localStorage<br/>Progress · Drafts · Submissions")]
  M["JudgeWorkerManager<br/>Post-Ready TLE Timer & Auto-Respawn"]
  PY["Pyodide Web Worker (CDN)<br/>Python · NumPy · Pandas · MEMFS"]
  SQL["DuckDB-Wasm Web Worker (CDN)<br/>Isolated judge_case Schema"]

  UI <--> IDB
  UI --> M
  M <--> PY
  M <--> SQL
```

---

## Bản đồ Tri thức Codebase (Graphify Knowledge Graph)

![Hoc_Hanh Knowledge Graph](graphify-out/graph.svg)

| Chỉ số | Giá trị | Tài nguyên |
| :--- | :--- | :--- |
| **Tổng quy mô** | `826` nodes · `1,458` edges · `74` communities | [Báo cáo kiến trúc (`GRAPH_REPORT.md`)](graphify-out/GRAPH_REPORT.md) |
| **Độ tin cậy trích xuất** | `95% EXTRACTED` · `5% INFERRED` (avg `0.86`) · `0% AMBIGUOUS` | [Biểu đồ tương tác (`graph.html`)](graphify-out/graph.html) |
| **Phạm vi quét** | `294` files (`212` code AST + `82` docs Markdown) | [Dữ liệu GraphRAG (`graph.json`)](graphify-out/graph.json) |

> **Mẹo dùng nhanh trong IDE:** Dùng `/graphify query "<câu hỏi>"`, `/graphify path "<A>" "<B>"`, hoặc chạy `graphify update .` sau khi sửa code để cập nhật đồ thị tăng dần.

---

## Lộ trình Giáo trình (13 Modules · 40 Bài học · 53 Bài tập)

### Python Track (`P1–P7` — 22 bài học, 29 bài tập)
| Module | Chủ đề | Số bài học | Số bài tập |
| :--- | :--- | :---: | :---: |
| **P1** | Python Cơ bản & Điều khiển luồng (`match-case`, chuỗi, vòng lặp) | 3 | 4 |
| **P2** | Cấu trúc dữ liệu (`list`/`tuple`/`set`/`dict`), Hàm & Comprehensions | 4 | 5 |
| **P3** | Xử lý lỗi (`try/except`), `datetime`, Regex & File CSV/JSON (`MEMFS`) | 3 | 4 |
| **P4** | OOP Nền tảng & Parse HTML tĩnh Offline | 3 | 4 |
| **P5** | **NumPy & Thống kê mô tả** (Vectorization, Broadcasting, `NaN`, IQR/Z-score) | 3 | 4 |
| **P6** | **Pandas EDA Cốt lõi** (Lọc đa điều kiện, làm sạch `NaN`/`NaT`, khử trùng) | 3 | 4 |
| **P7** | **Pandas Tổng hợp & Mini-Capstone** (`groupby`, `pivot_table`, `merge`, Cohort) | 3 | 4 |

### SQL Track (`S1–S6` — 18 bài học, 24 bài tập)
| Module | Chủ đề | Số bài học | Số bài tập |
| :--- | :--- | :---: | :---: |
| **S1** | SQL Cơ bản, Bảng & CRUD (`SELECT`, `WHERE`, `ORDER BY`, `LIMIT`, `UPDATE`/`DELETE`) | 3 | 4 |
| **S2** | Ràng buộc, Khóa & Toàn vẹn Quan hệ (`query_result` trên dữ liệu bẩn) | 3 | 4 |
| **S3** | `JOINS` (`INNER`/`LEFT`/`SELF`), `UNIONS`, Subqueries & `VIEWS` (Northwind MIT) | 3 | 4 |
| **S4** | Aggregations (`GROUP BY`/`ROLLUP`) & Data Cleaning SQL (`NULL`, chuỗi, ngày) | 3 | 4 |
| **S5** | **CTEs (`WITH`) & Truy vấn đa tầng** (Phễu dữ liệu, phân tích nhiều bước) | 3 | 4 |
| **S6** | **Window Functions (`OVER`/`PARTITION BY`)** (`ROW_NUMBER`, `DENSE_RANK`, `LAG`, Running Total) | 3 | 4 |

---

## Bắt đầu nhanh (Quick Start)

```bash
git clone https://github.com/minhtung281008-code/Hoc_Hanh.git
cd Hoc_Hanh
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`. Xem hướng dẫn chi tiết cách học, chấm bài, sao lưu JSON và mở rộng bài tập tại [**docs/USAGE.md**](docs/USAGE.md).

### Các lệnh kiểm thử & build

| Lệnh | Chức năng |
| :--- | :--- |
| `npx tsc --noEmit` | Kiểm tra kiểu TypeScript |
| `npm run validate:all` | Kiểm tra schema 13 modules, video index và chạy **53/53 lời giải chuẩn AC** offline |
| `npm run build` | Build bản tĩnh (xuất **99 trang HTML** ra `out/`) |
| `npm test` | Chạy toàn bộ **15 test files / 78 tests** (Vitest + Testing Library + Pyodide/DuckDB) |
| `npm run test:bundle` | Kiểm toán `out/` đủ trang và **0 rò rỉ** `content/solutions/` |
| `npm run test:e2e` | Chạy Playwright E2E trên trình duyệt thật với Pyodide & DuckDB-Wasm |
| `node scripts/serve-out.mjs` | Xem thử bản build tĩnh tại `http://127.0.0.1:4173` |

---

## Cấu trúc thư mục

```text
Hoc_Hanh/
├── .agents/skills/open-sdlc-skills/  # Bộ AI SDLC skills (Apache 2.0, FootprintAI)
├── .github/                          # GitHub Actions CI, Issue & PR templates
├── content/
│   ├── tracks/                       # Danh mục python.json & sql.json (13 modules)
│   ├── lessons/                      # 40 bài học tiếng Việt (.json + .md)
│   ├── problems/                     # 53 đề bài Codeforces (.json)
│   ├── solutions/                    # 53 lời giải chuẩn offline (KHÔNG bundle vào out/)
│   └── video-index.json              # Chỉ mục timestamp Bro Code đã khóa biên giới
├── docs/
│   ├── USAGE.md                      # Hướng dẫn sử dụng & mở rộng nội dung
│   └── superpowers/{specs,plans}/    # Thiết kế hệ thống & Kế hoạch TDD Pha 1–2
├── e2e/                              # Kiểm thử Playwright WASM E2E
├── scripts/serve-out.mjs             # Static server nhẹ cho thư mục out/
├── src/
│   ├── app/                          # 4 route tĩnh Next.js 15 App Router
│   ├── components/                   # Dashboard, Roadmap, Lesson, Codeforces Split-View
│   ├── lib/{content,storage,judge}/  # Loader/Validator, IndexedDB/Backup, Pyodide & DuckDB Workers
│   └── types/                        # TypeScript contracts
├── tests/                            # 15 bộ kiểm thử Vitest (unit, UI, content, bundle-audit)
├── AGENTS.md                         # Quy tắc cho AI Agents làm việc trên repo
└── SKILLS.md                         # Hướng dẫn sử dụng open-sdlc-skills trong dự án
```

---

## Tài liệu tham khảo & Bản quyền

- Mã nguồn dự án phát hành theo giấy phép [**MIT License**](LICENSE).
- Bộ skill tại `.agents/skills/open-sdlc-skills/` thuộc [**FootprintAI / open-sdlc-skills**](.agents/skills/open-sdlc-skills/LICENSE) theo giấy phép **Apache 2.0** (giữ nguyên `LICENSE` và `NOTICE`).
- Các bài thực hành chuyển thể từ [`Python-World/python-mini-projects`](https://github.com/Python-World/python-mini-projects) và [`microsoft/sql-server-samples`](https://github.com/microsoft/sql-server-samples) tuân thủ ghi nguồn **MIT License**.
- Toàn bộ bài giảng tiếng Việt và đề bài được tự biên soạn mới 100%; video YouTube của **Bro Code** (`ix9cRaBkVe0`, `5OdVJbNCSso`) được nhúng chuẩn qua YouTube Embed.
