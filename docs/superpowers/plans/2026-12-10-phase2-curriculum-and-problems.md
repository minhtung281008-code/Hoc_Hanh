# Phase 2: Full Curriculum & Codeforces Problem Bank Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hoàn thiện toàn bộ giáo trình tiếng Việt cho 13 modules (`py-m1`..`py-m7`, `sql-m1`..`sql-m6`), chỉ mục timestamp video Bro Code đã xác minh, và ngân hàng 53 bài tập Codeforces kèm lời giải chuẩn offline đạt `AC` 100% trên Pyodide và DuckDB-Wasm.

**Architecture:** Mở rộng trên nền tảng Next.js 15 static export và Judge Engine của Pha 1 theo quy trình **Content-as-Code TDD**: xây dựng runner kiểm chứng lời giải chuẩn (`solution-verifier.ts`) dùng chung bộ `comparators.ts` của Pha 1, khóa biên giới timestamp Bro Code trong `content/video-index.json`, rồi biên soạn từng cụm module bài học (`.json` + `.md`), đề bài (`.json`) và lời giải tham chiếu (`content/solutions/`, tuyệt đối không xuất ra `out/`).

**Tech Stack:** TypeScript 5, Vitest, Pyodide v0.27+ (Node API cho kiểm thử offline), `@duckdb/duckdb-wasm` (Node/WASM runner), Next.js 15 (`output: "export"`), GFM Markdown.

**Spec:** `docs/superpowers/specs/2026-12-10-python-sql-study-site-design.md` (khớp hợp đồng với `docs/superpowers/plans/2026-12-10-phase1-platform-and-judge.md`)

## Global Constraints

- **Hai Track tách biệt hoàn toàn:** `python` (`py-m1`..`py-m7`) và `sql` (`sql-m1`..`sql-m6`) giữ lộ trình, bài học và ngân hàng bài tập độc lập; bảo toàn toàn bộ ID bài học/bài tập vertical-slice đã tạo ở Pha 1.
- **Ngôn ngữ & Thuật ngữ:** Bài học `.md`, `dialectNotes` và `statementMd` tự biên soạn mới 100% bằng **tiếng Việt**; giữ nguyên thuật ngữ tiếng Anh (`DataFrame`, `ndarray`, `Pyodide`, `DuckDB-Wasm`, `CTE`, `Window Functions`, `AC`/`WA`/`RE`/`TLE`, `stdin`/`stdout`, `NULL`, `JOIN`).
- **Biên giới loại trừ (Non-Goals):** Cấm đưa vào nội dung hoặc `videoRefs[]` phần **PyQt5 GUI (`09:22:00+`, `> 33720s`)** của Bro Code Python (`ix9cRaBkVe0`), **Stored Procedures & Triggers (`02:34:00+`, `> 9240s`)** của Bro Code SQL (`5OdVJbNCSso`), Flask/MongoDB/Web APIs, và Matplotlib/Seaborn/Scikit-learn.
- **Bản quyền & Ghi nguồn (Spec 4.1):** Gắn `attributions` (`license: "MIT"`) khi chuyển thể từ `Python-World/python-mini-projects` hoặc `microsoft/sql-server-samples` (`Northwind`/`AdventureWorks`); **cấm sao chép nguyên văn** văn bản/code/đề bài từ `Asabeneh/30-Days-Of-Python` và `LinkedInLearning/sql-for-data-analysis-3271025`.
- **Chuẩn SQL Dialect & Phạm vi `sql-m2`:** Mọi bài học SQL bắt buộc có `dialectNotes` (`DuckDB` vs `MySQL` vs `T-SQL`); toàn bộ bài tập `sql-m2` chỉ dùng `gradingMode: "query_result"` trên bảng dữ liệu bẩn/quan hệ đã seed sẵn, không chấm DDL `CREATE TABLE`.
- **Tính tất định & Cô lập lời giải:** Mọi bài tập phải có lời giải chuẩn tại `content/solutions/<track>/<problemId>.(py|sql)` đạt `AC` dưới `timeLimitMs`, `starterCode` không được đạt `AC`, và `content/solutions/` tuyệt đối không xuất hiện trong `out/`.

## Review Focus

1. **Rò rỉ `content/solutions/` ra bundle tĩnh `out/`:** Import nhầm thư mục lời giải khiến đáp án lộ trong DevTools $\rightarrow$ quét toàn bộ `out/**/*.{html,js,json,txt}` xác nhận không chứa đường dẫn hay nội dung lời giải từ `content/solutions/` (ghim vào `tests/build/bundle-audit.test.ts` ở **Task 7**).
2. **`videoRefs[]` tràn sang vùng Non-Goal (`> 33720s` Python, `> 9240s` SQL) hoặc lệch module:** Gán nhầm mốc giây dẫn người học vào bài PyQt5 GUI hoặc Triggers $\rightarrow$ `validateVideoIndex()` từ chối mọi mốc vượt trần, `startSec >= endSec`, hoặc nằm ngoài dải phân đoạn của `moduleId` (ghim vào `tests/content/validate-content.test.ts` ở **Task 2**).
3. **Bẫy `NULL` trong `NOT IN` và tập kết quả rỗng (`empty set`) ở SQL (`sql-m2`..`sql-m4`):** `WHERE id NOT IN (SELECT fk ...)` trả về 0 dòng khi `fk` có `NULL`, và tập kết quả rỗng dễ làm rớt tên cột $\rightarrow$ hidden test chứa `NULL` phải đánh `WA` truy vấn `NOT IN`, đồng thời test kết quả 0 dòng vẫn giữ đúng `columns` (ghim vào `tests/content/sql-core-modules.test.ts` ở **Task 5**).
4. **Xử lý `NaN`/`NaT`, mảng hằng số (`std == 0`) và thứ tự dòng bất định trong NumPy/Pandas (`py-m5`..`py-m7`):** Z-score/IQR không dùng `np.nan*` hoặc chia cho `std == 0` và `groupby` không sort gây `RE`/`WA` giả $\rightarrow$ hidden test bắt buộc kiểm tra `NaN` khớp vị trí, mảng hằng số an toàn, `floatTolerance: 1e-6`, và đảo dòng khi `orderSensitive: false` (ghim vào `tests/content/python-ds-modules.test.ts` ở **Task 4**).
5. **Đồng hạng (`ties`) và mẫu số `0`/`NULL` của `LAG()` trong `sql-m6`:** Thiếu dữ liệu đồng hạng khiến `ROW_NUMBER` đậu nhầm bài `DENSE_RANK`, và chia trực tiếp cho `prev_rev = 0` gây lỗi $\rightarrow$ hidden test bắt buộc có cụm đồng hạng đánh `WA` `ROW_NUMBER()` và tháng doanh thu `0` buộc dùng `NULLIF` (ghim vào `tests/content/sql-analytics-modules.test.ts` ở **Task 6**).

---

## File Structure

- `src/lib/content/solution-verifier.ts` — Runner kiểm chứng offline bằng Pyodide Node API & DuckDB-Wasm (tái sử dụng `comparators.ts` và `validateSqlModeGuard` từ Pha 1), chống `starterCode` đạt `AC` và kiểm tra bản quyền MIT / non-copy.
- `content/video-index.json`, `src/types/curriculum.ts`, `src/lib/content/validator.ts` — Danh mục các phân đoạn timestamp Bro Code hợp lệ theo từng module và hàm `validateVideoIndex()`.
- `content/tracks/{python,sql}.json` — Cập nhật đầy đủ `lessonIds` (40 bài học) và `problemIds` (53 bài tập) cho 13 modules, bảo toàn 10 bài học và 8 bài tập vertical-slice của Pha 1.
- `content/lessons/python/<lessonId>.{json,md}` & `content/lessons/sql/<lessonId>.{json,md}` — 30 bài học tiếng Việt mới (`py-m2`..`py-m7`, `sql-m2`..`sql-m6`).
- `content/problems/<track>/<problemId>.json` & `content/solutions/<track>/<problemId>.{py,sql}` — 45 bài tập Codeforces mới (25 Python + 20 SQL) kèm 45 lời giải chuẩn offline.
- `tests/content/{verify-solutions,python-core-modules,python-ds-modules,sql-core-modules,sql-analytics-modules,curriculum-coverage}.test.ts` & `tests/build/bundle-audit.test.ts` — Bộ kiểm thử tự động cho toàn bộ giáo trình và static export.

---

### Task 1: Harness Kiểm chứng Lời giải Chuẩn, Chống `starterCode` AC & Bản quyền (`verify-solutions`)

**Files:**
- Create: `src/lib/content/solution-verifier.ts`, `tests/content/verify-solutions.test.ts`
- Modify: `package.json`

**Interfaces:**
- Consumes: `loadTrack`, `loadLesson`, `loadProblem` (`src/lib/content/loader.ts`); `compareStdout`, `compareStructuredResult`, `compareTableResult` (`src/lib/judge/comparators.ts`); `validateSqlModeGuard` (`src/lib/judge/sql-worker.ts`).
- Produces: `runPythonJudgeOffline(problem: Problem, code: string)`, `runSqlJudgeOffline(problem: Problem, sql: string)`, `verifyProblemSolution(track: "python" | "sql", problemId: string, rootDir?: string): Promise<{ refVerdict: Verdict; starterVerdict: Verdict; maxCaseMs: number }>`, `verifyAttributionCompliance(rootDir?: string): Promise<{ valid: boolean; errors: string[] }>`.

- [ ] **Step 1: Viết failing test kiểm chứng lời giải chuẩn Pha 1 đạt `AC`, `starterCode` không `AC` và tuân thủ bản quyền**

```ts
// tests/content/verify-solutions.test.ts
it("verifies Phase 1 reference solutions score AC within timeLimitMs, starterCode never scores AC, and MIT rules hold", async () => {
  for (const trackId of ["python", "sql"] as const) {
    const track = await loadTrack(trackId);
    for (const pid of track.modules.flatMap((m) => m.problemIds)) {
      const [res, prob] = await Promise.all([verifyProblemSolution(trackId, pid), loadProblem(trackId, pid)]);
      expect(res.refVerdict, `${pid} reference`).toBe("AC");
      expect(res.starterVerdict, `${pid} starter`).not.toBe("AC");
      expect(res.maxCaseMs).toBeLessThanOrEqual(prob.timeLimitMs);
    }
  }
  expect(await verifyAttributionCompliance()).toEqual({ valid: true, errors: [] });
}, 120_000);
```

- [ ] **Step 2: Chạy test để xác nhận thất bại**

Run: `npx vitest run tests/content/verify-solutions.test.ts`
Expected: FAIL với lỗi không tìm thấy `@/lib/content/solution-verifier`.

- [ ] **Step 3: Cài đặt `src/lib/content/solution-verifier.ts` và thêm script `"verify:solutions"` vào `package.json`**

Khởi tạo singleton `loadPyodide()` trong Node (nạp `numpy`/`pandas` theo `requiredPackages`, ghi/xóa `testCase.inputFiles` trên MEMFS mỗi case, truyền `df.copy(deep=True)`, chuẩn hóa `DataFrame` $\rightarrow$ `{ __type__: "dataframe", columns, rows }` với `"__NaN__"`) và singleton DuckDB-Wasm Node instance (reset `SCHEMA judge_case` trước mỗi `seedSql`, kiểm tra `validateSqlModeGuard` và `verifyQuery` cho `mutation_check`). `verifyAttributionCompliance()` kiểm tra mọi bài có tag `mini-project-adapted` hoặc `northwind-adapted` bắt buộc có `attributions` chứa `license: "MIT"` và URL `Python-World/python-mini-projects` hoặc `microsoft/sql-server-samples`; báo lỗi nếu `attributions` chứa `30-Days-Of-Python` hoặc `sql-for-data-analysis-3271025`. Thêm `"verify:solutions": "vitest run tests/content/verify-solutions.test.ts"` vào `package.json`.

- [ ] **Step 4: Chạy test xác nhận toàn bộ bài tập Pha 1 pass**

Run: `npm run verify:solutions`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json src/lib/content/solution-verifier.ts tests/content/verify-solutions.test.ts
git commit -m "test(content): add offline Pyodide and DuckDB reference solution verifier"
```

---

### Task 2: Chỉ mục Timestamp Video Bro Code & Ràng buộc Biên giới Non-Goal (`content/video-index.json`)

**Files:**
- Create: `content/video-index.json`
- Modify: `src/types/curriculum.ts`, `src/lib/content/validator.ts`, `tests/content/validate-content.test.ts`

**Interfaces:**
- Consumes: `Lesson`, `VideoRef` (`src/types/curriculum.ts`).
- Produces: `VideoIndexCatalog` (`src/types/curriculum.ts`), `validateVideoIndex(lessons?: Lesson[], rootDir?: string): Promise<{ valid: boolean; errors: string[] }>` được gọi bên trong `validateAllContent()`.

- [ ] **Step 1: Viết failing test khóa ranh giới timestamp Bro Code (ghim Review Focus #2)**

```ts
// tests/content/validate-content.test.ts
it("rejects videoRefs exceeding Python 33720s (09:22), SQL 9240s (02:34), reversed ranges, or refs on gap-fill modules", async () => {
  const res = await validateVideoIndex([
    { id: "py-gui", track: "python", moduleId: "py-m4", title: "x", contentMdxPath: "x.md", relatedProblemIds: [],
      videoRefs: [{ youtubeId: "ix9cRaBkVe0", startSec: 33700, endSec: 33750, label: "PyQt5" }] },
    { id: "sql-sp", track: "sql", moduleId: "sql-m4", title: "y", contentMdxPath: "y.md", relatedProblemIds: [],
      videoRefs: [{ youtubeId: "5OdVJbNCSso", startSec: 9240, endSec: 9400, label: "Triggers" }] },
    { id: "gap-ref", track: "python", moduleId: "py-m5", title: "z", contentMdxPath: "z.md", relatedProblemIds: [],
      videoRefs: [{ youtubeId: "ix9cRaBkVe0", startSec: 100, endSec: 200, label: "Unexpected" }] },
  ]);
  expect(res.valid).toBe(false);
  expect(res.errors).toHaveLength(3);
});
```

- [ ] **Step 2: Chạy validator để xác nhận thất bại**

Run: `npm run validate:content`
Expected: FAIL vì `validateVideoIndex` chưa được export.

- [ ] **Step 3: Tạo `content/video-index.json` và cài đặt `validateVideoIndex()` trong `src/lib/content/validator.ts`**

Khai báo dải giây hợp lệ theo module trong `content/video-index.json`:
- `ix9cRaBkVe0` (`maxAllowedSec: 33720`, cấm PyQt5 GUI `>= 33720`): `py-m1` (`0–8580`, `18120–19080` `match-case`), `py-m2` (`8580–13920` collections, `15000–18120` functions & comprehensions, `19080–20100` modules/scope), `py-m3` (`29640–33180` exceptions, file I/O, `datetime` `31680`), `py-m4` (`25200–29640` OOP, `33180–33720` khái niệm API).
- `5OdVJbNCSso` (`maxAllowedSec: 9240`, cấm Stored Procedures/Triggers `>= 9240`): `sql-m1` (`600–2340` tables & CRUD, `5280–6240` `AND/OR/NOT`, `ORDER BY`, `LIMIT`; bỏ `0–600` cài MySQL GUI), `sql-m2` (`2520–4740` constraints/keys, `7440–7860` indexes, `8760–9240` `ON DELETE`), `sql-m3` (`4740–5040` `JOINS`, `6240–7440` `UNIONS`/`SELF JOINS`/`VIEWS`, `7860–8220` subqueries), `sql-m4` (`2340–2520` `CURRENT_DATE`, `5040–5280` functions, `8220–8760` `GROUP BY`/`ROLLUP`).
- `validateVideoIndex()` kiểm tra `0 <= startSec < endSec <= maxAllowedSec`, khớp phân đoạn của đúng `moduleId`, và bắt buộc `videoRefs` rỗng ở `py-m5`..`py-m7`, `sql-m5`..`sql-m6`.

- [ ] **Step 4: Chạy validator xác nhận pass**

Run: `npm run validate:content`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add content/video-index.json src/types/curriculum.ts src/lib/content/validator.ts tests/content/validate-content.test.ts content/lessons/
git commit -m "feat(content): lock Bro Code video timestamp index and non-goal cutoffs"
```

---

### Task 3: Mở rộng Python Cốt lõi (`py-m1` bổ sung + `py-m2`, `py-m3`, `py-m4`)

**Files:**
- Modify: `content/tracks/python.json`
- Create: 10 bài học `content/lessons/python/{py-m2-l1-collections,py-m2-l2-dicts,py-m2-l3-functions,py-m2-l4-comprehensions-modules,py-m3-l1-exceptions-datetime,py-m3-l2-regex-text,py-m3-l3-files-csv-json,py-m4-l1-oop-basics,py-m4-l2-inheritance-composition,py-m4-l3-html-parsing}.{json,md}`
- Create: 15 đề bài `content/problems/python/*.json` + 15 lời giải `content/solutions/python/*.py`
- Create: `tests/content/python-core-modules.test.ts`

**Interfaces:**
- Consumes: `validateAllContent()`, `verifyProblemSolution()`, `verifyAttributionCompliance()`, `content/video-index.json`.
- Produces: Đầy đủ bài học và 4–5 bài tập mỗi module cho `py-m1`..`py-m4` (bảo toàn `py-m1-l1..l3` và `py-m1-p1..p2` của Pha 1).

- [ ] **Step 1: Viết failing test kiểm tra danh mục ID, MEMFS `inputFiles`, MIT attribution và lời giải `AC` cho `py-m1`..`py-m4`**

```ts
// tests/content/python-core-modules.test.ts
const CORE_NEW_PROBLEMS = [
  "py-m1-p3-string-slug-normalizer", "py-m1-p4-match-grade-classifier",
  "py-m2-p1-dedup-preserve-order", "py-m2-p2-matrix-window-sum", "py-m2-p3-word-freq-top-k",
  "py-m2-p4-comprehension-filter-records", "py-m2-p5-kwargs-metric-aggregator",
  "py-m3-p1-safe-date-diff", "py-m3-p2-regex-log-extractor", "py-m3-p3-json-to-csv-memfs", "py-m3-p4-text-stats-memfs",
  "py-m4-p1-dataset-record-class", "py-m4-p2-rolling-stats-tracker", "py-m4-p3-html-table-to-dicts", "py-m4-p4-html-link-catalog",
];

it("validates schema, MEMFS fixtures, MIT attributions, and AC solutions for py-m1..py-m4", async () => {
  expect((await validateAllContent()).valid).toBe(true);
  expect((await verifyAttributionCompliance()).valid).toBe(true);
  const track = await loadTrack("python");
  for (const id of ["py-m1", "py-m2", "py-m3", "py-m4"]) {
    const mod = track.modules.find((m) => m.id === id)!;
    expect(mod.lessonIds.length).toBeGreaterThanOrEqual(3);
    expect(mod.problemIds.length).toBeGreaterThanOrEqual(4);
  }
  expect((await loadProblem("python", "py-m3-p3-json-to-csv-memfs")).sampleCases[0].inputFiles).toBeDefined();
  for (const pid of CORE_NEW_PROBLEMS) {
    const res = await verifyProblemSolution("python", pid);
    expect(res.refVerdict, pid).toBe("AC");
    expect(res.starterVerdict, pid).not.toBe("AC");
  }
}, 150_000);
```

- [ ] **Step 2: Chạy test để xác nhận thất bại**

Run: `npx vitest run tests/content/python-core-modules.test.ts`
Expected: FAIL vì các bài học và bài tập mới chưa tồn tại.

- [ ] **Step 3: Biên soạn 10 bài học tiếng Việt, 15 đề bài Codeforces và 15 lời giải chuẩn `.py`**

- **`py-m1` (thêm 2 bài sau `py-m1-p1`, `py-m1-p2`):** `py-m1-p3-string-slug-normalizer` (`stdin_stdout`), `py-m1-p4-match-grade-classifier` (`stdin_stdout`, `match-case` + biên ngoài thang điểm).
- **`py-m2` (4 bài học dải `8580–20100s` + 5 bài tập):** `py-m2-p1` & `py-m2-p2` (`stdin_stdout`: mảng rỗng, số âm, ma trận $1 \times 1$); `py-m2-p3` (`top_k_words` tie-break từ điển), `py-m2-p4` (`filter_valid_records`), `py-m2-p5` (`aggregate_metrics` với `*args`/`**kwargs`, `floatTolerance: 1e-6`).
- **`py-m3` (3 bài học dải `29640–33180s` + 4 bài tập):** `py-m3-p1` (`try/except` + năm nhuận `2024-02-29` + chuỗi ngày lỗi trả `None`); `py-m3-p2` (`re` parse log); `py-m3-p3` (`convert_json_to_csv(json_path: str) -> str`) và `py-m3-p4` (`analyze_text_file(txt_path: str) -> dict`) đọc file từ `inputFiles` MEMFS, gắn tag `mini-project-adapted` và `attributions` MIT (`Python-World/python-mini-projects`).
- **`py-m4` (3 bài học dải `25200–29640s`, `33180–33720s` + 4 bài tập):** `py-m4-p1` & `py-m4-p2` thiết kế class dữ liệu; `py-m4-p3` (`parse_html_table(html: str) -> list[dict]`) và `py-m4-p4` (`extract_valid_links(html: str, base_url: str) -> list[str]`) parse HTML tĩnh offline bằng `html.parser` chuẩn, gắn `attributions` MIT (`python-mini-projects`). Cập nhật `content/tracks/python.json`.

- [ ] **Step 4: Chạy test kiểm chứng `py-m1`..`py-m4`**

Run: `npx vitest run tests/content/python-core-modules.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add content/tracks/python.json content/lessons/python/ content/problems/python/ content/solutions/python/ tests/content/python-core-modules.test.ts
git commit -m "feat(curriculum): author Python core modules py-m2..py-m4 and expand py-m1"
```

---

### Task 4: Các Module Python Data Science (`py-m5` NumPy, `py-m6` Pandas EDA, `py-m7` Mini-Capstone)

**Files:**
- Modify: `content/tracks/python.json`
- Create: 7 bài học `content/lessons/python/{py-m5-l2-broadcasting-masking,py-m5-l3-descriptive-stats-corr,py-m6-l2-indexing-filtering,py-m6-l3-missing-types-sorting,py-m7-l1-groupby-agg-pivot,py-m7-l2-merge-join-concat,py-m7-l3-eda-capstone-workflow}.{json,md}`
- Create: 10 đề bài `content/problems/python/*.json` + 10 lời giải `content/solutions/python/*.py`
- Create: `tests/content/python-ds-modules.test.ts`

**Interfaces:**
- Consumes: `runPythonJudgeOffline()`, `verifyProblemSolution()`, bài mẫu Pha 1 (`py-m5-l1-numpy-arrays-stats`, `py-m5-p1-zscore-filter`, `py-m6-l1-pandas-cleaning`, `py-m6-p1-clean-orders`).
- Produces: Trọn bộ 3 bài học + 4 bài tập mỗi module cho `py-m5`, `py-m6`, `py-m7` (`videoRefs: []`).

- [ ] **Step 1: Viết failing test cho `py-m5`..`py-m7` cùng bẫy `NaN`, `std == 0` và hoán vị dòng `orderSensitive: false` (ghim Review Focus #4)**

```ts
// tests/content/python-ds-modules.test.ts
const DS_ALL = [
  "py-m5-p1-zscore-filter", "py-m5-p2-iqr-outlier-mask", "py-m5-p3-broadcast-distance-matrix", "py-m5-p4-feature-corr-summary",
  "py-m6-p1-clean-orders", "py-m6-p2-impute-category-median", "py-m6-p3-dedup-latest-event", "py-m6-p4-filter-anomaly-txns",
  "py-m7-p1-segment-revenue-agg", "py-m7-p2-monthly-pivot-fill", "py-m7-p3-left-merge-unmatched-audit", "py-m7-p4-cohort-retention-capstone",
];

it("validates 3 lessons & 4 problems per DS module, NaN/zero-std safety, and orderSensitive=false permutation", async () => {
  expect((await validateAllContent()).valid).toBe(true);
  const track = await loadTrack("python");
  for (const id of ["py-m5", "py-m6", "py-m7"]) {
    const mod = track.modules.find((m) => m.id === id)!;
    expect(mod.lessonIds).toHaveLength(3);
    expect(mod.problemIds).toHaveLength(4);
  }
  for (const pid of DS_ALL) expect((await verifyProblemSolution("python", pid)).refVerdict, pid).toBe("AC");

  const iqrProb = await loadProblem("python", "py-m5-p2-iqr-outlier-mask");
  const nanUnsafe = "import numpy as np\ndef filter_iqr_inliers(arr):\n    q1, q3 = np.percentile(arr, [25, 75])\n    return arr[(arr >= q1 - 1.5*(q3-q1)) & (arr <= q3 + 1.5*(q3-q1))]\n";
  expect((await runPythonJudgeOffline(iqrProb, nanUnsafe)).verdict).not.toBe("AC");

  const aggProb = await loadProblem("python", "py-m7-p1-segment-revenue-agg");
  const ref = fs.readFileSync("content/solutions/python/py-m7-p1-segment-revenue-agg.py", "utf8");
  const reversed = `${ref}\n_f = summarize_segments\ndef summarize_segments(df):\n    return _f(df).iloc[::-1].reset_index(drop=True)\n`;
  expect((await runPythonJudgeOffline(aggProb, reversed)).verdict).toBe("AC");
}, 180_000);
```

- [ ] **Step 2: Chạy test để xác nhận thất bại**

Run: `npx vitest run tests/content/python-ds-modules.test.ts`
Expected: FAIL vì thiếu các bài học và bài tập `py-m5`..`py-m7` mới.

- [ ] **Step 3: Biên soạn 7 bài học Data Science gốc tiếng Việt, 10 đề bài NumPy/Pandas và 10 lời giải chuẩn**

- **Bài học (`videoRefs: []`, tự biên soạn 100%):** Bổ sung 2 bài `py-m5` (broadcasting/masking, thống kê mô tả & tương quan `np.nan*`), 2 bài `py-m6` (`loc`/`iloc` lọc đa điều kiện, xử lý `NaN`/`NaT` & ép kiểu cột bẩn), và 3 bài `py-m7` (`groupby`/`agg`/`pivot_table`, `merge`/`concat`, quy trình EDA tổng hợp).
- **Bài tập `py-m5` (`requiredPackages: ["numpy"]`, `floatTolerance: 1e-6`, `timeLimitMs: 4000`):** `py-m5-p2-iqr-outlier-mask` (`entryFunction: "filter_iqr_inliers"`, dùng `np.nanpercentile`, hidden case có `np.nan` và mảng hằng số `IQR == 0`); `py-m5-p3-broadcast-distance-matrix`; `py-m5-p4-feature-corr-summary`.
- **Bài tập `py-m6` & `py-m7` (`requiredPackages: ["numpy", "pandas"]`, `floatTolerance: 1e-6`, `timeLimitMs: 5000`):** `py-m6-p2-impute-category-median` (điền trung vị theo nhóm, giữ `NaN` nếu cả nhóm rỗng); `py-m6-p3-dedup-latest-event` (`orderSensitive: true`); `py-m6-p4-filter-anomaly-txns` (`orderSensitive: false`); `py-m7-p1-segment-revenue-agg` (`entryFunction: "summarize_segments"`, `orderSensitive: false`); `py-m7-p2-monthly-pivot-fill` (`fill_value=0`); `py-m7-p3-left-merge-unmatched-audit`; `py-m7-p4-cohort-retention-capstone` (đọc `users.csv` & `orders.csv` từ `inputFiles` MEMFS). Cập nhật `content/tracks/python.json`.

- [ ] **Step 4: Chạy test kiểm chứng `py-m5`..`py-m7`**

Run: `npx vitest run tests/content/python-ds-modules.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add content/tracks/python.json content/lessons/python/ content/problems/python/ content/solutions/python/ tests/content/python-ds-modules.test.ts
git commit -m "feat(curriculum): author Python Data Science modules py-m5..py-m7"
```

---

### Task 5: Các Module SQL Quan hệ, JOINS & Làm sạch Dữ liệu (`sql-m1` bổ sung + `sql-m2`, `sql-m3`, `sql-m4`)

**Files:**
- Modify: `content/tracks/sql.json`
- Create: 9 bài học `content/lessons/sql/{sql-m2-l1-constraints-integrity,sql-m2-l2-keys-relationships,sql-m2-l3-on-delete-indexes,sql-m3-l1-inner-left-right-joins,sql-m3-l2-self-join-unions,sql-m3-l3-subqueries-views,sql-m4-l1-aggregations-groupby-rollup,sql-m4-l2-nulls-duplicates-cleaning,sql-m4-l3-string-date-normalization}.{json,md}`
- Create: 14 đề bài `content/problems/sql/*.json` + 14 lời giải `content/solutions/sql/*.sql`
- Create: `tests/content/sql-core-modules.test.ts`

**Interfaces:**
- Consumes: `runSqlJudgeOffline()`, `verifyProblemSolution()`, `verifyAttributionCompliance()`, bài `sql-m1` của Pha 1.
- Produces: Đầy đủ 3 bài học có `dialectNotes` và 4 bài tập mỗi module cho `sql-m1`..`sql-m4` (`sql-m2` 100% `query_result`).

- [ ] **Step 1: Viết failing test kiểm tra `sql-m1`..`sql-m4`, `dialectNotes`, bẫy `NULL` trong `NOT IN` và tập kết quả rỗng (ghim Review Focus #3)**

```ts
// tests/content/sql-core-modules.test.ts
const SQL_CORE_NEW = [
  "sql-m1-p3-top-recent-orders", "sql-m1-p4-purge-cancelled-drafts",
  "sql-m2-p1-orphan-foreign-keys", "sql-m2-p2-duplicate-natural-keys", "sql-m2-p3-check-violation-audit", "sql-m2-p4-valid-relational-records",
  "sql-m3-p1-customers-never-ordered", "sql-m3-p2-category-revenue-join", "sql-m3-p3-manager-salary-comparison", "sql-m3-p4-active-inactive-union-audit",
  "sql-m4-p1-null-trap-count-avg", "sql-m4-p2-clean-email-phone-records", "sql-m4-p3-dedup-customer-profiles", "sql-m4-p4-monthly-category-rollup",
];

it("enforces query_result-only on sql-m2, dialectNotes, NULL NOT IN trap WA, and empty-set columns", async () => {
  expect((await validateAllContent()).valid).toBe(true);
  expect((await verifyAttributionCompliance()).valid).toBe(true);
  const track = await loadTrack("sql");
  for (const modId of ["sql-m1", "sql-m2", "sql-m3", "sql-m4"]) {
    const mod = track.modules.find((m) => m.id === modId)!;
    expect(mod.lessonIds).toHaveLength(3);
    expect(mod.problemIds).toHaveLength(4);
    for (const lid of mod.lessonIds) expect((await loadLesson("sql", lid)).lesson.dialectNotes?.length ?? 0).toBeGreaterThanOrEqual(1);
    if (modId === "sql-m2") for (const pid of mod.problemIds) expect((await loadProblem("sql", pid)).sqlConfig?.gradingMode).toBe("query_result");
  }
  for (const pid of SQL_CORE_NEW) expect((await verifyProblemSolution("sql", pid)).refVerdict, pid).toBe("AC");

  const prob = await loadProblem("sql", "sql-m3-p1-customers-never-ordered");
  const naive = "SELECT customer_id, company_name FROM customers WHERE customer_id NOT IN (SELECT customer_id FROM orders) ORDER BY customer_id;";
  expect((await runSqlJudgeOffline(prob, naive)).verdict).toBe("WA");
  const rollup = await loadProblem("sql", "sql-m4-p4-monthly-category-rollup");
  expect(rollup.hiddenCases.some((c) => c.expectedTable?.rows.length === 0 && c.expectedTable.columns.length >= 3)).toBe(true);
}, 150_000);
```

- [ ] **Step 2: Chạy test để xác nhận thất bại**

Run: `npx vitest run tests/content/sql-core-modules.test.ts`
Expected: FAIL vì thiếu các bài học và bài tập `sql-m2`..`sql-m4`.

- [ ] **Step 3: Biên soạn 9 bài học SQL (kèm `dialectNotes`), 14 đề bài và 14 lời giải chuẩn `.sql`**

- **`sql-m1` (thêm 2 bài sau `sql-m1-p1`, `sql-m1-p2`):** `sql-m1-p3-top-recent-orders` (`query_result`, `ORDER BY` + `LIMIT`), `sql-m1-p4-purge-cancelled-drafts` (`mutation_check` + `verifyQuery`).
- **`sql-m2` (`videoRefs` `2520–4740s`, `7440–7860s`, `8760–9240s`):** 3 bài học kèm `dialectNotes` (`SEQUENCE` vs `AUTO_INCREMENT` vs `IDENTITY`, hạn chế `ON DELETE CASCADE` trên DuckDB) và 4 bài `query_result` trên bảng bẩn seed sẵn (FK mồ côi có cả `NULL`, khóa tự nhiên trùng, vi phạm `ship_date < order_date` / giá trị âm, lọc bản ghi hợp lệ).
- **`sql-m3` (`videoRefs` `4740–5040s`, `6240–7440s`, `7860–8220s`):** 3 bài học và 4 bài tập đa bảng trích gọn lược đồ `Northwind`, gắn tag `northwind-adapted` và `attributions` MIT (`microsoft/sql-server-samples`). Bài `sql-m3-p1-customers-never-ordered` có hidden case chứa đơn hàng `customer_id = NULL` để đánh `WA` truy vấn `NOT IN`, cộng hidden case tập kết quả rỗng.
- **`sql-m4` (`videoRefs` `2340–2520s`, `5040–5280s`, `8220–8760s`):** 3 bài học và 4 bài tập biên soạn mới 100% (không sao chép `LinkedInLearning`), đối chiếu `DATE_TRUNC`/`STRFTIME`/`STRING_AGG`/`ILIKE` vs `DATE_FORMAT`/`GROUP_CONCAT` vs `FORMAT`/`DATEADD`, bao phủ `COUNT(*)` vs `COUNT(col)`, `COALESCE`/`NULLIF`, chuẩn hóa chuỗi, khử trùng lặp và `ROLLUP` với hidden case 0 dòng. Cập nhật `content/tracks/sql.json`.

- [ ] **Step 4: Chạy test kiểm chứng `sql-m1`..`sql-m4`**

Run: `npx vitest run tests/content/sql-core-modules.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add content/tracks/sql.json content/lessons/sql/ content/problems/sql/ content/solutions/sql/ tests/content/sql-core-modules.test.ts
git commit -m "feat(curriculum): author SQL modules sql-m2..sql-m4 and expand sql-m1"
```

---

### Task 6: Các Module SQL Phân tích Lấp Khoảng trống (`sql-m5` CTEs `WITH`, `sql-m6` Window Functions)

**Files:**
- Modify: `content/tracks/sql.json`
- Create: 4 bài học `content/lessons/sql/{sql-m5-l2-chained-ctes,sql-m5-l3-cte-cleaning-funnel,sql-m6-l2-window-partitions-frames,sql-m6-l3-lag-lead-running-totals}.{json,md}`
- Create: 6 đề bài `content/problems/sql/*.json` + 6 lời giải `content/solutions/sql/*.sql`
- Create: `tests/content/sql-analytics-modules.test.ts`

**Interfaces:**
- Consumes: `runSqlJudgeOffline()`, `verifyProblemSolution()`, bài mẫu Pha 1 (`sql-m5-l1-cte-basics`, `sql-m5-p1-customer-revenue-share`, `sql-m6-l1-window-ranking`, `sql-m6-p1-top-department-salaries`).
- Produces: Trọn bộ 3 bài học + 4 bài tập mỗi module cho `sql-m5`, `sql-m6` (`videoRefs: []`, đầy đủ `dialectNotes`).

- [ ] **Step 1: Viết failing test cho `sql-m5`..`sql-m6` cùng bẫy đồng hạng `ties` và mẫu số `0`/`NULL` của `LAG()` (ghim Review Focus #5)**

```ts
// tests/content/sql-analytics-modules.test.ts
const ANALYTICS_ALL = [
  "sql-m5-p1-customer-revenue-share", "sql-m5-p2-clean-then-aggregate-cte", "sql-m5-p3-above-category-avg", "sql-m5-p4-funnel-conversion-stages",
  "sql-m6-p1-top-department-salaries", "sql-m6-p2-dedup-latest-row-number", "sql-m6-p3-mom-revenue-growth-lag", "sql-m6-p4-running-total-pareto",
];

it("validates sql-m5..sql-m6 AC solutions, rejects ROW_NUMBER on DENSE_RANK ties, and rejects unsafe zero-division LAG", async () => {
  expect((await validateAllContent()).valid).toBe(true);
  const track = await loadTrack("sql");
  for (const modId of ["sql-m5", "sql-m6"]) {
    const mod = track.modules.find((m) => m.id === modId)!;
    expect(mod.lessonIds).toHaveLength(3);
    expect(mod.problemIds).toHaveLength(4);
  }
  for (const pid of ANALYTICS_ALL) expect((await verifyProblemSolution("sql", pid)).refVerdict, pid).toBe("AC");

  const tieProb = await loadProblem("sql", "sql-m6-p1-top-department-salaries");
  const wrongRank = "WITH r AS (SELECT dept, emp_name, salary, ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC, emp_name) AS rnk FROM employees) SELECT dept, emp_name, salary, rnk FROM r WHERE rnk <= 2 ORDER BY dept, rnk, emp_name;";
  expect((await runSqlJudgeOffline(tieProb, wrongRank)).verdict).toBe("WA");

  const lagProb = await loadProblem("sql", "sql-m6-p3-mom-revenue-growth-lag");
  const unsafeLag = "WITH m AS (SELECT month, revenue, LAG(revenue) OVER (ORDER BY month) AS prev_rev FROM monthly_sales) SELECT month, revenue, prev_rev, ROUND((revenue - prev_rev) * 100.0 / prev_rev, 2) AS mom_pct FROM m ORDER BY month;";
  expect(["WA", "RE"]).toContain((await runSqlJudgeOffline(lagProb, unsafeLag)).verdict);
}, 120_000);
```

- [ ] **Step 2: Chạy test để xác nhận thất bại**

Run: `npx vitest run tests/content/sql-analytics-modules.test.ts`
Expected: FAIL vì thiếu các bài học và bài tập `sql-m5`..`sql-m6` mới.

- [ ] **Step 3: Biên soạn 4 bài học Analytical SQL, 6 đề bài mới và 6 lời giải chuẩn `.sql`**

- **`sql-m5` (`videoRefs: []`):** Bổ sung 2 bài học về chuỗi CTE đa bước và phễu làm sạch $\rightarrow$ tổng hợp (`dialectNotes` về MySQL 8.0+ CTE và chia số nguyên `/` giữa DuckDB vs T-SQL); tạo 3 bài tập mới: `sql-m5-p2-clean-then-aggregate-cte`, `sql-m5-p3-above-category-avg`, `sql-m5-p4-funnel-conversion-stages` (dùng `NULLIF` cho tầng phễu `0` user, `floatTolerance: 1e-4`).
- **`sql-m6` (`videoRefs: []`):** Bổ sung 2 bài học về khung cửa sổ (`ROWS BETWEEN`) và `LAG`/`LEAD` + running totals (`dialectNotes` đối chiếu `QUALIFY` của DuckDB với bọc CTE ở MySQL/T-SQL). Đảm bảo `sql-m6-p1-top-department-salaries` có hidden case đồng hạng lương trên `employees(dept, emp_name, salary)` làm `ROW_NUMBER()` bị `WA`; tạo 3 bài tập mới: `sql-m6-p2-dedup-latest-row-number` (tie-breaker `event_id DESC`), `sql-m6-p3-mom-revenue-growth-lag` (bảng `monthly_sales(month, revenue)` có tháng `revenue = 0` buộc dùng `NULLIF(prev_rev, 0)`), `sql-m6-p4-running-total-pareto` (`SUM() OVER` lũy kế). Cập nhật `content/tracks/sql.json`.

- [ ] **Step 4: Chạy test kiểm chứng `sql-m5`..`sql-m6`**

Run: `npx vitest run tests/content/sql-analytics-modules.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add content/tracks/sql.json content/lessons/sql/ content/problems/sql/ content/solutions/sql/ tests/content/sql-analytics-modules.test.ts
git commit -m "feat(curriculum): author SQL analytics CTE and Window Functions modules sql-m5..sql-m6"
```

---

### Task 7: Kiểm toán Độ phủ 13 Modules, Chống Rò rỉ `content/solutions/` & Static Build (`out/`)

**Files:**
- Create: `tests/content/curriculum-coverage.test.ts`, `tests/build/bundle-audit.test.ts`
- Modify: `package.json`

**Interfaces:**
- Consumes: `loadTrack`, `loadLesson`, `loadProblem`, `validateAllContent()`, và thư mục `out/` từ `npm run build`.
- Produces: Scripts `"validate:all"` và `"test:bundle"` khóa trọn vẹn 13 modules (40 bài học, 53 bài tập) và đảm bảo `out/` sạch 100% lời giải.

- [ ] **Step 1: Viết test kiểm toán độ phủ 13 modules và quét `out/` chống rò rỉ `content/solutions/` (ghim Review Focus #1)**

```ts
// tests/content/curriculum-coverage.test.ts
it("covers all 13 modules (40 lessons, 53 problems) with >=600-char Vietnamese lessons, >=2 samples, and >=3 hidden cases", async () => {
  const res = await validateAllContent();
  expect(res.valid).toBe(true);
  expect(res.stats).toEqual({ modules: 13, lessons: 40, problems: 53 });
  for (const trackId of ["python", "sql"] as const) {
    const track = await loadTrack(trackId);
    for (const mod of track.modules) {
      expect(mod.lessonIds.length).toBeGreaterThanOrEqual(3);
      expect(mod.problemIds.length).toBeGreaterThanOrEqual(4);
      for (const lid of mod.lessonIds) expect((await loadLesson(trackId, lid)).markdown.length, lid).toBeGreaterThanOrEqual(600);
      for (const pid of mod.problemIds) {
        const p = await loadProblem(trackId, pid);
        expect(p.sampleCases.length, pid).toBeGreaterThanOrEqual(2);
        expect(p.hiddenCases.length, pid).toBeGreaterThanOrEqual(3);
      }
    }
  }
});

// tests/build/bundle-audit.test.ts
it("exports static HTML for all 40 lessons & 53 problems and leaks zero content/solutions data in out/", async () => {
  const outFiles = walk("out").filter((f) => /\.(html|js|json|txt)$/.test(f));
  const snippets = [...walk("content/solutions/python"), ...walk("content/solutions/sql")]
    .map((f) => fs.readFileSync(f, "utf8").trim()).filter((s) => s.length >= 40);
  for (const file of outFiles) {
    const text = fs.readFileSync(file, "utf8");
    expect(text).not.toContain("content/solutions");
    for (const s of snippets) expect(text, `Leaked in ${file}`).not.toContain(s);
  }
  for (const trackId of ["python", "sql"] as const) {
    const track = await loadTrack(trackId);
    for (const lid of track.modules.flatMap((m) => m.lessonIds))
      expect(fs.existsSync(path.join("out", "tracks", trackId, "lessons", lid, "index.html")), lid).toBe(true);
    for (const pid of track.modules.flatMap((m) => m.problemIds))
      expect(fs.existsSync(path.join("out", "tracks", trackId, "problems", pid, "index.html")), pid).toBe(true);
  }
});
```

- [ ] **Step 2: Chạy `bundle-audit.test.ts` trước khi build mới để xác nhận test bắt thiếu route tĩnh trong `out/`**

Run: `npx vitest run tests/build/bundle-audit.test.ts`
Expected: FAIL vì `out/` chưa được build lại với 30 bài học và 45 bài tập mới của Pha 2.

- [ ] **Step 3: Chuẩn hóa số lượng test cases các bài Pha 1 (nếu chưa đủ `>= 2` sample & `>= 3` hidden) và cập nhật `package.json`**

Thêm `"validate:all": "npm run validate:content && npm run verify:solutions && vitest run tests/content/curriculum-coverage.test.ts"` và `"test:bundle": "vitest run tests/build/bundle-audit.test.ts"` vào `package.json`; rà soát không có file nào trong `src/` import `content/solutions/`.

- [ ] **Step 4: Chạy toàn bộ cổng kiểm định giáo trình, lời giải chuẩn, build tĩnh và kiểm toán bundle**

Run: `npm run validate:all && npm run build && npm run test:bundle`
Expected: PASS (13 modules, 40 lessons, 53 problems đều đạt `AC` trên lời giải chuẩn, `next build` xuất thành công `out/` và `test:bundle` xác nhận không rò rỉ `content/solutions/`).

- [ ] **Step 5: Commit**

```bash
git add package.json content/ tests/content/curriculum-coverage.test.ts tests/build/bundle-audit.test.ts
git commit -m "test(curriculum): enforce 13-module coverage and static bundle solution-leak guard"
```
