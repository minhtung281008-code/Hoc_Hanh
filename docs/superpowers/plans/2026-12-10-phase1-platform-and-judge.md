# Phase 1: Platform & Codeforces Judge Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng hoàn chỉnh nền tảng web tự học Python & SQL chạy tĩnh trên trình duyệt (4 trang chính, lưu trữ cục bộ + sao lưu JSON, hệ thống chấm bài tự động kiểu Codeforces bằng Pyodide & DuckDB-Wasm Web Workers) kèm bộ dữ liệu mẫu dọc (Vertical Slice) chạy thông suốt end-to-end.

**Architecture:** Ứng dụng Next.js 15 App Router xuất tĩnh (`output: "export"`), đọc nội dung bài học/bài tập tĩnh lúc build qua Server Components và chạy tương tác client-side với Monaco Editor (CDN), `localStorage` + `IndexedDB` (`idb`). Mọi phiên chấm code Python (`stdin_stdout`, `function_harness`/`DataFrame`) và SQL (`query_result`, `mutation_check`) thực thi trong Web Workers cô lập nạp WASM từ public CDN, quản lý timeout `TLE` từ main thread bằng `worker.terminate()` và tự động respawn worker sạch.

**Tech Stack:** Next.js 15 App Router (`output: "export"`), TypeScript 5, Tailwind CSS v4, `@monaco-editor/react` (CDN), `idb`, Pyodide v0.27+ (CDN in Web Worker), `@duckdb/duckdb-wasm` (CDN in Web Worker), `react-markdown` + `remark-gfm` + `rehype-highlight`, Vitest + `@testing-library/react` + `fake-indexeddb`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-python-sql-study-site-design.md`

## Global Constraints

- **Triển khai tĩnh 100% client-side:** Next.js `output: "export"`, không có backend server, không Auth/Login, không tự host bundle WASM ~60–100MB và không dùng Service Worker precaching; nạp Pyodide, DuckDB-Wasm, Monaco từ public CDN (jsDelivr) kết hợp browser HTTP cache.
- **Tách biệt tuyệt đối 2 Track:** `Python Track` (`py-m1`..`py-m7`) và `SQL Track` (`sql-m1`..`sql-m6`) có lộ trình, giao diện tiến độ và Web Worker chấm bài riêng biệt.
- **Ngôn ngữ & Thuật ngữ:** Toàn bộ UI, bài học, hộp đối chiếu SQL Dialect và đề bài viết bằng **tiếng Việt**; giữ nguyên thuật ngữ kỹ thuật tiếng Anh (`DataFrame`, `Pyodide`, `DuckDB-Wasm`, `CTE`, `Window Functions`, `AC`/`WA`/`RE`/`TLE`, `stdin`/`stdout`, `NULL`, `JOIN`).
- **Bản quyền & Phạm vi nguồn học:** Tự biên soạn mới 100% nội dung tiếng Việt và test cases; tuyệt đối không sao chép từ `Asabeneh/30-Days-Of-Python` hoặc `LinkedInLearning/sql-for-data-analysis-3271025`; ghi nguồn MIT khi lấy cảm hứng từ `python-mini-projects` hoặc `microsoft/sql-server-samples`; loại bỏ video Bro Code Python `09:22+` (`> 33720s`, PyQt5) và Bro Code SQL `02:34+` (`> 9240s`, Stored Procedures/Triggers).
- **Bảo mật lời giải mẫu & Hidden Tests:** Thư mục `content/solutions/` chỉ dùng cho kiểm thử offline, tuyệt đối không import vào client bundle hoặc xuất ra `out/`; khi `Submit` bị lỗi ở `hiddenCases`, không bao giờ trả về/hiển thị input hay output của test ẩn.

## Review Focus

1. **Rò rỉ dữ liệu `hiddenCases` khi `Submit` bị `WA`/`RE`:** Nếu một test ẩn thất bại, worker và UI phải xóa toàn bộ `stdin`, `seedSql`, `expected*`, `actual*` khỏi kết quả trả về, chỉ giữ `failedTestIndex` (1-based) và `structuralHint` (nếu lệch tên/số lượng cột) — ghim kiểm thử tại Task 4, Task 5 và Task 9.
2. **Phạt nhầm `TLE` lúc khởi động WASM lạnh hoặc treo UI sau vòng lặp vô hạn:** Bộ đếm `timeLimitMs` chỉ được bắt đầu sau khi Worker báo `CASE_EXEC_START` (đã nạp xong Pyodide/Pandas hoặc DuckDB + `seedSql`); khi quá hạn phải gọi `worker.terminate()` và respawn worker mới để lần chạy kế tiếp vẫn đạt `AC` — ghim kiểm thử tại Task 4 và Task 9.
3. **Phá hủy schema trong SQL `query_result` và nhiễm bẩn trạng thái giữa các test case:** Người học chạy `DROP`/`UPDATE`/`DELETE` hoặc nối `;` nhiều câu lệnh ở bài `query_result` phải bị chặn với `RE`, và mỗi test case phải reset schema độc lập trước khi chạy `seedSql` — ghim kiểm thử tại Task 5 và Task 9.
4. **Đột biến (in-place mutation) `DataFrame` đầu vào và bẫy `NaN !== NaN` / thứ tự dòng:** Hàm Python của người học sửa trực tiếp `df` truyền vào không được làm hỏng dữ liệu đối chiếu (`df.copy(deep=True)`), các ô `NaN`/`NaT` cùng vị trí phải khớp nhau, và `orderSensitive: false` phải sort chuẩn hóa trước khi so sánh — ghim kiểm thử tại Task 3 và Task 4.
5. **Mất trạng thái `AC` / hoàn thành bài học khi `Import JSON` chế độ `smartMerge`:** Bản sao lưu cũ có `completed: false` hoặc `WA` không được ghi đè bài đã `completed: true` hoặc đã `AC` trên máy hiện tại, `codeDrafts` phải giữ bản có `updatedAt` mới hơn, và file sai `schemaVersion` phải bị từ chối trước khi ghi DB — ghim kiểm thử tại Task 2.

---

## File Structure

- `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`: Cấu hình static export, unit test và E2E test.
- `src/types/{curriculum,judge,storage}.ts`: Toàn bộ interfaces dữ liệu tĩnh, kết quả chấm bài và lưu trữ cục bộ khớp Spec 5.4.
- `src/lib/content/{loader,validator}.ts`: Hàm nạp `Track`/`Lesson`/`Problem` lúc build (không bao giờ chạm `content/solutions/`) và kiểm tra schema.
- `src/lib/storage/{prefs,db,backup}.ts`: Quản lý `localStorage` (`study_prefs_v1`), `IndexedDB` (`lessonProgress`, `codeDrafts`, `submissions`) và JSON Export/Import.
- `src/lib/judge/{comparators,python-worker,sql-worker,worker-manager}.ts`: Bộ so sánh tất định, Pyodide Worker, DuckDB-Wasm Worker và trình điều phối `TLE` + respawn.
- `content/tracks/{python,sql}.json`, `content/lessons/<track>/<lessonId>.{json,md}`, `content/problems/<track>/<problemId>.json`, `content/solutions/<track>/<problemId>.{py,sql}`: Dữ liệu học tập và lời giải tham chiếu offline.
- `src/components/{Navbar,BackupModal,TrackCard,DashboardClient,TrackRoadmapClient,YoutubeSegmentPlayer,DialectComparisonBox,MarkdownArticle,LessonWorkspaceClient,ProblemSplitView,VerdictPanel,SubmissionsTab,CodeEditorPane}.tsx`: Các client/UI components tách nhỏ theo trách nhiệm.
- `src/app/{layout.tsx,globals.css,page.tsx}`, `src/app/tracks/[track]/page.tsx`, `src/app/tracks/[track]/lessons/[lessonId]/page.tsx`, `src/app/tracks/[track]/problems/[problemId]/page.tsx`: 4 route tĩnh chính với `generateStaticParams`.
- `tests/{content,storage,judge,ui}/*.test.{ts,tsx}`, `e2e/problem-judge.spec.ts`: Bộ kiểm thử Vitest & Playwright.

---

### Task 1: Project Bootstrap, Core Types & Content Schema Validator

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `src/app/layout.tsx`, `src/app/globals.css`
- Create: `src/types/curriculum.ts`, `src/types/judge.ts`, `src/types/storage.ts`, `src/lib/content/loader.ts`, `src/lib/content/validator.ts`
- Create: `content/tracks/python.json`, `content/tracks/sql.json`
- Test: `tests/content/validate-content.test.ts`

**Interfaces:**
- Consumes: Spec Section 5.4 data schemas.
- Produces:
  - `src/types/curriculum.ts`: `VideoRef`, `DialectNote`, `Attribution`, `Track`, `Module`, `Lesson` (với `videoRefs?: VideoRef[]`), `Problem` (với `pythonConfig`/`sqlConfig`), `TestCase`.
  - `src/types/judge.ts`: `Verdict = "AC" | "WA" | "RE" | "TLE"`, `RuntimeStatus`, `CaseRunDetail`, `JudgeRequest`, `JudgeResult`.
  - `src/types/storage.ts`: `StudyPrefs`, `LessonProgress`, `CodeDraft`, `SubmissionRecord`, `BackupPayload` (`schemaVersion: 1`), `ImportMode = "overwrite" | "smartMerge"`.
  - `loadTrack(trackId: "python" | "sql", rootDir?: string): Promise<Track>`
  - `loadLesson(trackId: "python" | "sql", lessonId: string, rootDir?: string): Promise<{ lesson: Lesson; markdown: string }>`
  - `loadProblem(trackId: "python" | "sql", problemId: string, rootDir?: string): Promise<Problem>`
  - `validateAllContent(rootDir?: string): Promise<{ valid: boolean; errors: string[]; stats: { modules: number; lessons: number; problems: number } }>`

- [ ] **Step 1: Khởi tạo Git, cấu hình Next.js 15 static export, Vitest, Playwright và viết failing test cho validator**
Khởi tạo `git init`, tạo `package.json` với đầy đủ dependencies trong Tech Stack cùng script `"validate:content": "vitest run tests/content/validate-content.test.ts"`, cấu hình `next.config.ts` (`output: "export"`, `images: { unoptimized: true }`).
```ts
// tests/content/validate-content.test.ts
describe("validateAllContent", () => {
  it("accepts valid 13-module track stubs (py-m1..py-m7, sql-m1..sql-m6)", async () => {
    const res = await validateAllContent();
    expect(res.valid).toBe(true);
    expect(res.stats.modules).toBe(13);
  });
  it("rejects Bro Code PyQt5 (>33720s), SQL Stored Procedures (>9240s), or missing reference solutions", async () => {
    const bad = await validateAllContent("tests/fixtures/invalid-content");
    expect(bad.valid).toBe(false);
    expect(bad.errors.join("\n")).toMatch(/33720|9240|solution/i);
  });
});
```
- [ ] **Step 2: Chạy test để xác nhận fail** — Run: `npm run validate:content` (Expected: FAIL vì chưa có `@/lib/content/validator`).
- [ ] **Step 3: Cài đặt Types, `loader.ts`, `validator.ts` và 2 file stub `content/tracks/{python,sql}.json`**
Khai báo đúng Spec 5.4 trong `src/types/*`. Định nghĩa `JudgeResult = { verdict: Verdict; runtimeMs: number; passedCount: number; totalCount: number; failedTestIndex?: number; errorMessage?: string; structuralHint?: string; caseDetails: CaseRunDetail[] }`. Tạo `python.json` (`py-m1`..`py-m7`) và `sql.json` (`sql-m1`..`sql-m6`) với mảng `lessonIds`/`problemIds` rỗng ban đầu. `validator.ts` kiểm tra đủ 13 module IDs, xác thực mọi `lessonId` (cả `.json` và file `.md` tại `contentMdxPath`, `0 <= startSec < endSec`, chặn `ix9cRaBkVe0` `endSec > 33720` và `5OdVJbNCSso` `endSec > 9240`) và mọi `problemId` (`sampleCases.length >= 1`, `hiddenCases.length >= 1`, tồn tại `content/solutions/<track>/<id>.(py|sql)`).
- [ ] **Step 4: Chạy test để xác nhận pass** — Run: `npm run validate:content` (Expected: PASS).
- [ ] **Step 5: Commit** — Run: `git add . && git commit -m "chore: bootstrap Next.js static export, core types, and content validator"`

---

### Task 2: Local Persistence Layer (`localStorage`, `IndexedDB` & JSON Backup/Restore)

**Files:**
- Create: `src/lib/storage/prefs.ts`, `src/lib/storage/db.ts`, `src/lib/storage/backup.ts`
- Test: `tests/storage/storage-and-backup.test.ts`

**Interfaces:**
- Consumes: `StudyPrefs`, `LessonProgress`, `CodeDraft`, `SubmissionRecord`, `BackupPayload`, `ImportMode` from `src/types/storage.ts`.
- Produces:
  - `getPrefs(): StudyPrefs`, `savePrefs(patch: Partial<StudyPrefs>): StudyPrefs`
  - `markLessonOpened(lessonId: string, track: "python" | "sql"): Promise<LessonProgress>`
  - `setLessonCompleted(lessonId: string, track: "python" | "sql", completed: boolean): Promise<LessonProgress>`
  - `getAllLessonProgress(): Promise<Record<string, LessonProgress>>`
  - `getDraft(problemId: string): Promise<CodeDraft | undefined>`, `saveDraft(problemId: string, code: string): Promise<CodeDraft>`, `deleteDraft(problemId: string): Promise<void>`
  - `addSubmission(entry: Omit<SubmissionRecord, "id" | "createdAt">): Promise<SubmissionRecord>`, `getSubmissionsByProblem(problemId: string): Promise<SubmissionRecord[]>`, `getProblemStatusMap(track?: "python" | "sql"): Promise<Record<string, "AC" | "attempted">>`
  - `exportBackupJson(): Promise<string>`, `importBackupJson(rawJson: string, mode: ImportMode): Promise<void>`

- [ ] **Step 1: Viết failing tests cho `prefs`, `IndexedDB` stores và `overwrite` vs `smartMerge` (ghim Review Focus #5)**
```ts
// tests/storage/storage-and-backup.test.ts (sử dụng fake-indexeddb/auto)
it("smartMerge keeps local completed=true, retains AC status, picks newest draft updatedAt, and rejects bad schemaVersion", async () => {
  await setLessonCompleted("py-m1-l1", "python", true);
  await saveDraft("py-p1", "print('new')");
  await addSubmission({ problemId: "py-p1", track: "python", code: "print(1)", verdict: "AC", runtimeMs: 12 });
  const stale = JSON.stringify({
    schemaVersion: 1, exportedAt: "2026-12-01T00:00:00Z",
    lessonProgress: [{ lessonId: "py-m1-l1", track: "python", completed: false, lastOpenedAt: "2026-12-01T00:00:00Z" }],
    codeDrafts: [{ problemId: "py-p1", code: "print('old')", updatedAt: "2020-01-01T00:00:00Z" }],
    submissions: [{ id: "old-wa", problemId: "py-p1", track: "python", code: "bad", verdict: "WA", runtimeMs: 10, createdAt: "2020-01-01T00:00:00Z" }],
  });
  await importBackupJson(stale, "smartMerge");
  expect((await getAllLessonProgress())["py-m1-l1"].completed).toBe(true);
  expect((await getDraft("py-p1"))?.code).toBe("print('new')");
  expect((await getProblemStatusMap("python"))["py-p1"]).toBe("AC");
  await expect(importBackupJson(JSON.stringify({ schemaVersion: 99 }), "overwrite")).rejects.toThrow(/schemaVersion/);
});
```
- [ ] **Step 2: Chạy test để xác nhận fail** — Run: `npx vitest run tests/storage/storage-and-backup.test.ts` (Expected: FAIL).
- [ ] **Step 3: Cài đặt `prefs.ts`, `db.ts` và `backup.ts`**
`prefs.ts` đọc/ghi key `"study_prefs_v1"` (fallback SSR-safe `{ theme: "dark", splitRatio: 0.48, lastVisitedPath: "/", activeTrack: "python" }`). `db.ts` mở IndexedDB `"python_sql_study_db"` v1 qua `idb` với 3 stores: `lessonProgress` (key `"lessonId"`), `codeDrafts` (key `"problemId"`), `submissions` (key `"id"`, indexes `"by-problem"` & `"by-created"`). `backup.ts` xác thực schema trước khi mở transaction: `overwrite` xóa sạch 3 stores rồi nạp lại; `smartMerge` giữ `completed = local.completed || incoming.completed`, chọn bản nháp có `Date.parse(updatedAt)` mới hơn và gộp `submissions` không trùng `id`.
- [ ] **Step 4: Chạy test để xác nhận pass** — Run: `npx vitest run tests/storage/storage-and-backup.test.ts` (Expected: PASS).
- [ ] **Step 5: Commit** — Run: `git add src/lib/storage tests/storage && git commit -m "feat: implement localStorage prefs, IndexedDB stores, and JSON backup smartMerge"`

---

### Task 3: Comparison & Normalization Utilities for Python & SQL Judge

**Files:**
- Create: `src/lib/judge/comparators.ts`
- Test: `tests/judge/comparators.test.ts`

**Interfaces:**
- Consumes: Primitives & serialized worker table/DataFrame shapes.
- Produces:
  - `SerializedDataFrame = { __type__: "dataframe"; columns: string[]; rows: unknown[][] }`
  - `SerializedNdArray = { __type__: "ndarray"; shape: number[]; data: unknown[] }`
  - `compareStdout(actual: string, expected: string, opts?: { floatTolerance?: number }): { matched: boolean; diffHint?: string }`
  - `compareStructuredResult(actual: unknown, expected: unknown, opts?: { floatTolerance?: number; orderSensitive?: boolean }): { matched: boolean; structuralHint?: string }`
  - `compareTableResult(actual: { columns: string[]; rows: unknown[][] }, expected: { columns: string[]; rows: (string | number | boolean | null)[][] }, opts: { orderSensitive: boolean; floatTolerance?: number }): { matched: boolean; structuralHint?: string }`

- [ ] **Step 1: Viết failing tests cho 3 bộ so sánh (ghim Review Focus #4)**
```ts
// tests/judge/comparators.test.ts
it("trims trailing spaces/blank lines and compares float tokens within tolerance", () => {
  expect(compareStdout("3.1415929  \n\n", "3.1415926\n", { floatTolerance: 1e-6 }).matched).toBe(true);
  expect(compareStdout("3.15", "3.14", { floatTolerance: 1e-6 }).matched).toBe(false);
});
it("matches DataFrame NaN positions, floatTolerance, and orderSensitive=false canonical sorting", () => {
  const expected = { __type__: "dataframe", columns: ["id", "score"], rows: [[1, "__NaN__"], [2, 9.5000001]] };
  const actual = { __type__: "dataframe", columns: ["id", "score"], rows: [[2, 9.5], [1, null]] };
  expect(compareStructuredResult(actual, expected, { orderSensitive: false, floatTolerance: 1e-5 }).matched).toBe(true);
});
it("checks SQL column names strictly, distinguishes NULL from 0/empty string, and reports structuralHint", () => {
  const exp = { columns: ["customer_id", "total"], rows: [[1, null], [2, 10.5]] };
  expect(compareTableResult({ columns: ["id", "total"], rows: [[1, null], [2, 10.5]] }, exp, { orderSensitive: true }).structuralHint)
    .toContain("Expected 2 columns [customer_id, total]");
  expect(compareTableResult({ columns: ["customer_id", "total"], rows: [[1, 0], [2, 10.5]] }, exp, { orderSensitive: true }).matched).toBe(false);
});
```
- [ ] **Step 2: Chạy test để xác nhận fail** — Run: `npx vitest run tests/judge/comparators.test.ts` (Expected: FAIL).
- [ ] **Step 3: Cài đặt `src/lib/judge/comparators.ts`**
Chuẩn hóa `\r\n` $\rightarrow$ `\n`, `trimEnd()` từng dòng và cắt dòng rỗng cuối cho `compareStdout`; khi có `floatTolerance`, tách token theo whitespace và so khớp số thực bằng `Math.abs(a - b) <= tol`. Với `DataFrame`/`ndarray`, coi nhóm missing (`null`, `undefined`, `NaN`, `"__NaN__"`) tương đương nhau tại cùng tọa độ; với bảng SQL, `null` chỉ khớp `null` và kiểm tra danh sách `columns` trước tiên để sinh `structuralHint`. Khi `orderSensitive === false`, tạo khóa sort canonical cho từng dòng (lượng tử hóa số thực theo bậc `floatTolerance` trước khi sort để tránh lệch thứ tự do sai số dấu phẩy động).
- [ ] **Step 4: Chạy test để xác nhận pass** — Run: `npx vitest run tests/judge/comparators.test.ts` (Expected: PASS).
- [ ] **Step 5: Commit** — Run: `git add src/lib/judge/comparators.ts tests/judge/comparators.test.ts && git commit -m "feat: add deterministic stdout, DataFrame/ndarray, and SQL table comparators"`

---

### Task 4: Python Judge Web Worker & Worker Manager (Pyodide CDN + TLE Respawn)

**Files:**
- Create: `src/lib/judge/python-worker.ts`, `src/lib/judge/worker-manager.ts`
- Test: `tests/judge/python-worker.test.ts`

**Interfaces:**
- Consumes: `Problem`, `JudgeRequest`, `JudgeResult`, `RuntimeStatus`, `compareStdout`, `compareStructuredResult`.
- Produces:
  - `WorkerFactory = (track: "python" | "sql") => Worker`
  - `JudgeWorkerManager` (`constructor(factory?: WorkerFactory)`, `preload(track: "python" | "sql", packages?: ("numpy" | "pandas")[]): Promise<void>`, `run(req: JudgeRequest): Promise<JudgeResult>`, `subscribeStatus(cb: (s: RuntimeStatus) => void): () => void`, `dispose(): void`)
  - `getJudgeManager(): JudgeWorkerManager`

- [ ] **Step 1: Viết failing tests cho Python grading modes, `df.copy()`, hidden-case redaction và TLE respawn (ghim Review Focus #1, #2, #4)**
```ts
// tests/judge/python-worker.test.ts
it("protects input DataFrame via df.copy() and redacts hidden test details on WA during submit", async () => {
  const mutRes = await manager.run({ problem: dfProblem, code: "def clean(df):\n  df['x'] = 999\n  return expected_stub(df)", mode: "submit" });
  expect(mutRes.caseDetails[0].expectedJson).not.toContain(999);
  const waRes = await manager.run({ problem: samplePlusHiddenProblem, code: wrongOnHiddenCode, mode: "submit" });
  expect(waRes.verdict).toBe("WA");
  expect(waRes.failedTestIndex).toBe(2);
  expect(waRes.caseDetails[1].actualStdout).toBeUndefined();
  expect(waRes.caseDetails[1].expectedStdout).toBeUndefined();
});
it("starts TLE timer only after CASE_EXEC_START, terminates hung worker, and respawns for next AC run", async () => {
  expect((await manager.run({ problem: slowBootProblem, code: "while True: pass", mode: "sample" })).verdict).toBe("TLE");
  expect((await manager.run({ problem: slowBootProblem, code: "print(42)", mode: "sample" })).verdict).toBe("AC");
});
```
- [ ] **Step 2: Chạy test để xác nhận fail** — Run: `npx vitest run tests/judge/python-worker.test.ts` (Expected: FAIL).
- [ ] **Step 3: Cài đặt `python-worker.ts` và `worker-manager.ts`**
Lazy-load `https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.mjs` và gọi `pyodide.loadPackage(requiredPackages)` theo nhu cầu, phát `RuntimeStatus` (`Đang nạp Python runtime...` $\rightarrow$ `Đang nạp numpy, pandas...` $\rightarrow$ `Sẵn sàng`). Trước mỗi test case: nạp `inputFiles` vào `MEMFS` (dọn sau khi xong), tạo namespace `globals` sạch, rồi gửi `{ type: "CASE_EXEC_START", caseIndex }`. Ở `stdin_stdout`, gắn `io.StringIO`; ở `function_harness`, truyền bản sao `df.copy(deep=True)` vào `entryFunction`/`harnessCode` và serialize `DataFrame`/`ndarray` (thay `NaN`/`NaT` bằng `"__NaN__"`). Fail-fast ngay test `WA`/`RE` đầu tiên và xóa toàn bộ input/expected/actual khi `caseIndex >= sampleCases.length`. `JudgeWorkerManager` chỉ bật `setTimeout(timeLimitMs)` sau `CASE_EXEC_START`; nếu quá hạn thì gọi `worker.terminate()`, trả về `TLE` và khởi tạo worker mới ở nền.
- [ ] **Step 4: Chạy test để xác nhận pass** — Run: `npx vitest run tests/judge/python-worker.test.ts` (Expected: PASS).
- [ ] **Step 5: Commit** — Run: `git add src/lib/judge/python-worker.ts src/lib/judge/worker-manager.ts tests/judge/python-worker.test.ts && git commit -m "feat: add Pyodide Web Worker judge and TLE auto-respawn manager"`

---

### Task 5: SQL Judge Web Worker & Manager Integration (DuckDB-Wasm CDN)

**Files:**
- Create: `src/lib/judge/sql-worker.ts`
- Modify: `src/lib/judge/worker-manager.ts`
- Test: `tests/judge/sql-worker.test.ts`

**Interfaces:**
- Consumes: `Problem`, `TestCase`, `compareTableResult`, `@duckdb/duckdb-wasm`.
- Produces:
  - `validateSqlModeGuard(sql: string, mode: "query_result" | "mutation_check"): { ok: boolean; reason?: string }`
  - Hỗ trợ nhánh `track === "sql"` trong `JudgeWorkerManager`.

- [ ] **Step 1: Viết failing tests cho SQL isolation, `query_result` DDL/DML guard, `mutation_check` và hidden-case redaction (ghim Review Focus #1, #3)**
```ts
// tests/judge/sql-worker.test.ts
it("blocks destructive SQL or multi-statement injection in query_result mode", () => {
  expect(validateSqlModeGuard("DROP TABLE users;", "query_result").ok).toBe(false);
  expect(validateSqlModeGuard("SELECT 1; DELETE FROM users", "query_result").ok).toBe(false);
  expect(validateSqlModeGuard("WITH t AS (SELECT 1) SELECT * FROM t;", "query_result").ok).toBe(true);
});
it("isolates schema per test case, grades mutation_check via verifyQuery, and hides hidden-case tables on WA", async () => {
  const acMut = await manager.run({ problem: updatePricesProblem, code: "UPDATE products SET price = 0 WHERE price < 0;", mode: "submit" });
  expect(acMut.verdict).toBe("AC");
  const waHidden = await manager.run({ problem: selectProblem, code: "SELECT id, name FROM users WHERE id = 1;", mode: "submit" });
  expect(waHidden.verdict).toBe("WA");
  expect(waHidden.caseDetails.at(-1)?.expectedTable).toBeUndefined();
});
```
- [ ] **Step 2: Chạy test để xác nhận fail** — Run: `npx vitest run tests/judge/sql-worker.test.ts` (Expected: FAIL).
- [ ] **Step 3: Cài đặt `sql-worker.ts` và nối vào `worker-manager.ts`**
Lazy-load DuckDB-Wasm từ `duckdb.getJsDelivrBundles()`. `validateSqlModeGuard` bỏ comment SQL và dấu `;` cuối câu, chặn chuỗi nhiều câu lệnh cũng như mọi từ khóa `INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|ATTACH|COPY|PRAGMA` khi ở chế độ `query_result` (trả về `RE`). Trước mỗi test case, chạy `DROP SCHEMA IF EXISTS judge_case CASCADE; CREATE SCHEMA judge_case; SET schema 'judge_case';`, thực thi `seedSql`, rồi mới gửi `CASE_EXEC_START`. Với `mutation_check`, chạy câu lệnh người học rồi chạy `sqlConfig.verifyQuery`; trích tên cột từ Arrow `result.schema.fields` (bảo toàn tên cột cả khi 0 dòng), chuẩn hóa `BigInt`/ngày tháng và so khớp qua `compareTableResult`.
- [ ] **Step 4: Chạy test để xác nhận pass** — Run: `npx vitest run tests/judge/sql-worker.test.ts` (Expected: PASS).
- [ ] **Step 5: Commit** — Run: `git add src/lib/judge/sql-worker.ts src/lib/judge/worker-manager.ts tests/judge/sql-worker.test.ts && git commit -m "feat: add DuckDB-Wasm SQL judge worker with per-case schema isolation"`

---

### Task 6: Phase 1 Vertical-Slice Content & Reference Solutions

**Files:**
- Modify: `content/tracks/python.json`, `content/tracks/sql.json`, `tests/content/validate-content.test.ts`
- Create: `content/lessons/python/{py-m1-l1-variables-types,py-m1-l2-conditionals-strings,py-m1-l3-loops,py-m5-l1-numpy-arrays-stats,py-m6-l1-pandas-cleaning}.{json,md}`
- Create: `content/lessons/sql/{sql-m1-l1-tables-select,sql-m1-l2-filtering-sorting,sql-m1-l3-crud-mutations,sql-m5-l1-cte-basics,sql-m6-l1-window-ranking}.{json,md}`
- Create: `content/problems/python/{py-m1-p1-celsius-fahrenheit,py-m1-p2-pass-rate,py-m5-p1-zscore-filter,py-m6-p1-clean-orders}.json` & `content/solutions/python/*.py`
- Create: `content/problems/sql/{sql-m1-p1-active-students,sql-m1-p2-fix-negative-prices,sql-m5-p1-customer-revenue-share,sql-m6-p1-top-department-salaries}.json` & `content/solutions/sql/*.sql`

**Interfaces:**
- Consumes: `Track`, `Lesson`, `Problem` schemas & `validateAllContent()`.
- Produces: Bộ nội dung mẫu dọc Pha 1 phủ đủ 4 chế độ chấm (`stdin_stdout`, `function_harness`/DataFrame, `query_result`, `mutation_check`) và cả 4 nhóm kiến thức lấp khoảng trống (`NumPy`, `Pandas`, `CTE`, `Window Functions`).

- [ ] **Step 1: Mở rộng `tests/content/validate-content.test.ts` yêu cầu tối thiểu 10 bài học và 8 bài tập hợp lệ**
```ts
it("contains full Phase 1 vertical slice covering all 4 grading modes and gap-fill modules", async () => {
  const res = await validateAllContent();
  expect(res.valid).toBe(true);
  expect(res.stats.lessons).toBeGreaterThanOrEqual(10);
  expect(res.stats.problems).toBeGreaterThanOrEqual(8);
});
```
- [ ] **Step 2: Chạy test để xác nhận fail** — Run: `npm run validate:content` (Expected: FAIL vì hiện có 0 bài học/bài tập).
- [ ] **Step 3: Biên soạn mới 10 bài học tiếng Việt, 8 bài tập Codeforces và 8 lời giải tham chiếu**
Tự biên soạn mới 100% bằng tiếng Việt:
  - **Python:** 3 bài học `py-m1` gắn `videoRefs` Bro Code `ix9cRaBkVe0` (`00:00–02:23` & `05:02` `match-case`) + 2 bài học bổ sung `py-m5` (NumPy), `py-m6` (Pandas); 4 bài tập kèm hidden edge cases (`floatTolerance: 1e-2`, chia 0, `np.nan`/std=0, làm sạch bảng bẩn `orderSensitive: false`) và lời giải `.py`.
  - **SQL:** 3 bài học `sql-m1` gắn `videoRefs` Bro Code `5OdVJbNCSso` (`00:10–00:39`, `01:28–01:44`) + 2 bài học bổ sung `sql-m5` (CTE), `sql-m6` (Window Functions), tất cả đều có `dialectNotes` (`LIMIT` vs `TOP`, `ILIKE`, `STRING_AGG`); 4 bài tập kiểm tra `NULL`, tập rỗng, `mutation_check` (`UPDATE`/`DELETE`), `WITH` đa tầng và đồng hạng `DENSE_RANK()` kèm lời giải `.sql`.
- [ ] **Step 4: Chạy validator để xác nhận hợp lệ** — Run: `npm run validate:content` (Expected: PASS).
- [ ] **Step 5: Commit** — Run: `git add content tests/content/validate-content.test.ts && git commit -m "feat: author Phase 1 vertical-slice Vietnamese lessons, problems, and reference solutions"`

---

### Task 7: Dashboard (`/`), Backup Modal & Track Roadmap (`/tracks/[track]`)

**Files:**
- Create: `src/components/Navbar.tsx`, `src/components/BackupModal.tsx`, `src/components/TrackCard.tsx`, `src/components/DashboardClient.tsx`, `src/components/TrackRoadmapClient.tsx`
- Create: `src/app/page.tsx`, `src/app/tracks/[track]/page.tsx`
- Test: `tests/ui/dashboard-and-roadmap.test.tsx`

**Interfaces:**
- Consumes: `loadTrack`, `loadLesson`, `loadProblem` (`loader.ts`), `getAllLessonProgress`, `getProblemStatusMap`, `exportBackupJson`, `importBackupJson`, `getPrefs` (`storage/*`).
- Produces: Trang chủ `/` và trang lộ trình tĩnh `/tracks/python`, `/tracks/sql` (`generateStaticParams` cho `["python", "sql"]`, `dynamicParams = false`).

- [ ] **Step 1: Viết failing component tests cho Dashboard 2 Track tách biệt, BackupModal và Roadmap badges**
```tsx
// tests/ui/dashboard-and-roadmap.test.tsx
it("renders separate Python and SQL track cards with live IndexedDB completion/AC counts and DuckDB notice", async () => {
  await setLessonCompleted("py-m1-l1-variables-types", "python", true);
  await addSubmission({ problemId: "sql-m1-p1-active-students", track: "sql", code: "SELECT 1", verdict: "AC", runtimeMs: 8 });
  render(<DashboardClient pythonTrack={pyTrack} sqlTrack={sqlTrack} />);
  expect(await screen.findByText(/1 \/ \d+ bài/)).toBeInTheDocument();
  expect(screen.getByText(/DuckDB-Wasm/i)).toBeInTheDocument();
});
```
- [ ] **Step 2: Chạy test để xác nhận fail** — Run: `npx vitest run tests/ui/dashboard-and-roadmap.test.tsx` (Expected: FAIL).
- [ ] **Step 3: Cài đặt `Navbar`, `BackupModal`, `TrackCard`, `DashboardClient`, `TrackRoadmapClient` và 2 pages**
`src/app/page.tsx` nạp 2 tracks lúc build và truyền xuống `DashboardClient`: hiển thị 2 `TrackCard` độc lập (`X / Y bài`, số bài `AC`, ghi chú `DuckDB-Wasm` trên thẻ SQL, nút `"Tiếp tục học"` và `"Xem lộ trình"`), khối thống kê cá nhân và `BackupModal` hỗ trợ tải `.json` / khôi phục với 2 chế độ `smartMerge` và `overwrite`. `src/app/tracks/[track]/page.tsx` hiển thị accordion toàn bộ modules (`P1–P7` hoặc `S1–S6`) kèm trạng thái bài học, tổng thời lượng video, badge bài tập (`AC` / `Đã thử` / `Chưa làm`, độ khó) và nhãn chờ Pha 2 cho các module stub rỗng.
- [ ] **Step 4: Chạy test để xác nhận pass** — Run: `npx vitest run tests/ui/dashboard-and-roadmap.test.tsx` (Expected: PASS).
- [ ] **Step 5: Commit** — Run: `git add src/components src/app/page.tsx src/app/tracks/\[track\]/page.tsx tests/ui/dashboard-and-roadmap.test.tsx && git commit -m "feat: build separated Python/SQL dashboard, JSON backup modal, and track roadmaps"`

---

### Task 8: Lesson + Segmented Video Workspace (`/tracks/[track]/lessons/[lessonId]`)

**Files:**
- Create: `src/components/YoutubeSegmentPlayer.tsx`, `src/components/DialectComparisonBox.tsx`, `src/components/MarkdownArticle.tsx`, `src/components/LessonWorkspaceClient.tsx`
- Create: `src/app/tracks/[track]/lessons/[lessonId]/page.tsx`
- Test: `tests/ui/lesson-workspace.test.tsx`

**Interfaces:**
- Consumes: `Lesson`, `Problem` (`loader.ts`), `markLessonOpened`, `setLessonCompleted`, `savePrefs` (`storage/*`).
- Produces: Route tĩnh `/tracks/[track]/lessons/[lessonId]` với trình phát YouTube theo phân đoạn, bài học tiếng Việt, hộp đối chiếu SQL Dialect và thanh chuyển tiếp bài tập.

- [ ] **Step 1: Viết failing tests cho nhảy mốc YouTube `videoRefs`, hộp `DialectComparisonBox` và nút hoàn thành bài học**
```tsx
// tests/ui/lesson-workspace.test.tsx
it("updates YouTube embed start/end query params when clicking segment chips and renders SQL dialect box", async () => {
  render(<LessonWorkspaceClient lesson={sqlLessonWithSegments} markdown="# SELECT cơ bản" relatedProblems={[]} nextLessonHref={null} />);
  await userEvent.click(screen.getByRole("button", { name: /01:28/i }));
  expect(screen.getByTitle(/Video tham khảo gốc/i).getAttribute("src")).toContain("start=5280");
  expect(screen.getByText(/Đối chiếu Dialect/i)).toBeInTheDocument();
});
```
- [ ] **Step 2: Chạy test để xác nhận fail** — Run: `npx vitest run tests/ui/lesson-workspace.test.tsx` (Expected: FAIL).
- [ ] **Step 3: Cài đặt `YoutubeSegmentPlayer`, `DialectComparisonBox`, `MarkdownArticle`, `LessonWorkspaceClient` và static page**
`YoutubeSegmentPlayer` nhúng `https://www.youtube-nocookie.com/embed/${ref.youtubeId}?start=${ref.startSec}&end=${ref.endSec}&rel=0` kèm nhãn `"Video tham khảo gốc (EN)"` và các nút phân đoạn; ẩn khung video ở các bài bổ sung không có `videoRefs` và hiển thị nguồn tham khảo/MIT attribution. `MarkdownArticle` dùng `react-markdown` + `remark-gfm` + `rehype-highlight`. `DialectComparisonBox` hiển thị bảng `DuckDB-Wasm` | `MySQL` | `T-SQL` cho bài SQL. Cuối trang đặt toggle `"Hoàn thành bài học"` (`setLessonCompleted`), nút bài tiếp theo và danh sách bài tập liên kết.
- [ ] **Step 4: Chạy test để xác nhận pass** — Run: `npx vitest run tests/ui/lesson-workspace.test.tsx` (Expected: PASS).
- [ ] **Step 5: Commit** — Run: `git add src/components src/app/tracks/\[track\]/lessons tests/ui/lesson-workspace.test.tsx && git commit -m "feat: build lesson workspace with segmented YouTube player and SQL dialect notes"`

---

### Task 9: Codeforces Problem Split-View (`/tracks/[track]/problems/[problemId]`) & Playwright WASM E2E

**Files:**
- Create: `src/components/VerdictPanel.tsx`, `src/components/SubmissionsTab.tsx`, `src/components/CodeEditorPane.tsx`, `src/components/ProblemSplitView.tsx`
- Create: `src/app/tracks/[track]/problems/[problemId]/page.tsx`
- Test: `tests/ui/verdict-panel.test.tsx`, `e2e/problem-judge.spec.ts`

**Interfaces:**
- Consumes: `Problem` (`loader.ts`), `getJudgeManager` (`worker-manager.ts`), `getDraft`, `saveDraft`, `deleteDraft`, `addSubmission`, `getSubmissionsByProblem` (`storage/*`).
- Produces: Route tĩnh `/tracks/[track]/problems/[problemId]` hoàn chỉnh và bài kiểm thử E2E xác minh thực thi WASM thật trên trình duyệt + kiểm tra không rò rỉ `content/solutions/` vào `out/`.

- [ ] **Step 1: Viết failing unit test cho `VerdictPanel` (chống lộ hidden test) và Playwright E2E spec (ghim Review Focus #1, #2, #3)**
```tsx
// tests/ui/verdict-panel.test.tsx
it("renders 'Wrong Answer on test #3' and structuralHint without rendering any hidden input/output", () => {
  render(<VerdictPanel result={{ verdict: "WA", runtimeMs: 15, passedCount: 2, totalCount: 4, failedTestIndex: 3, structuralHint: "Expected 2 columns [id, rank], got 1", caseDetails: [{ caseId: "h1", index: 2, isHidden: true, passed: false, runtimeMs: 5 }] }} />);
  expect(screen.getByText(/Wrong Answer on test #3/i)).toBeInTheDocument();
  expect(screen.getByText(/Expected 2 columns/i)).toBeInTheDocument();
  expect(screen.queryByText(/Expected Output/i)).not.toBeInTheDocument();
});
```
Trong `e2e/problem-judge.spec.ts`, kiểm thử trên bản build tĩnh `out/`: (1) Quét `out/` xác nhận không chứa file hay chuỗi lời giải từ `content/solutions/`; (2) Trên bài Python `py-m1-p1-celsius-fahrenheit`, chạy `while True: pass` nhận `TLE` rồi nộp ngay code chuẩn nhận `AC` không cần reload (chứng minh respawn worker), và nộp code sai ở hidden test chỉ thấy `Wrong Answer on test #...` không lộ input/output ẩn; (3) Trên bài SQL `sql-m1-p1-active-students` & `sql-m1-p2-fix-negative-prices`, thử `DROP TABLE` nhận `RE`, nộp SQL chuẩn nhận `AC` và bấm khôi phục code từ tab `Lịch sử nộp`.
- [ ] **Step 2: Chạy Vitest để xác nhận unit test fail** — Run: `npx vitest run tests/ui/verdict-panel.test.tsx` (Expected: FAIL).
- [ ] **Step 3: Cài đặt Split-View Problem Workspace (`ProblemSplitView`, `VerdictPanel`, `SubmissionsTab`, `CodeEditorPane`) và route tĩnh**
Cột trái gồm 3 tabs: `Đề bài` (tiếng Việt `statementMd`, độ khó, `timeLimitMs`, quy ước `DuckDB SQL` nếu là SQL, bảng/khối `sampleCases`), `Kết quả chạy (Verdict)`, `Lịch sử nộp (Submissions)` (kèm nút `"Nạp lại code"`). Cột phải gồm badge `RuntimeStatus` (`subscribeStatus` + `preload` đúng `requiredPackages`), `@monaco-editor/react` (CDN) tự lưu `saveDraft` sau 400ms debounce, nút `"Reset về code mẫu"`, `"Run Sample"` (`mode: "sample"`, không ghi lịch sử) và `"Submit"` (`mode: "submit"`, ghi `addSubmission` và mở tab `Verdict`).
- [ ] **Step 4: Chạy toàn bộ unit tests, build static export và chạy Playwright E2E**
Run: `npm test && npm run validate:content && npm run build && npm run test:e2e`
Expected: Toàn bộ Vitest tests PASS, `next build` xuất thành công `out/`, và Playwright E2E PASS cả Pyodide lẫn DuckDB-Wasm.
- [ ] **Step 5: Commit** — Run: `git add src/components src/app/tracks/\[track\]/problems tests/ui/verdict-panel.test.tsx e2e/problem-judge.spec.ts && git commit -m "feat: add Codeforces split-view problem workspace and WASM E2E test suite"`
