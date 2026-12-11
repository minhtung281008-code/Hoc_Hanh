import { describe, it, expect } from "vitest";
import { validateAllContent } from "@/lib/content/validator";
import { loadLesson, loadProblem } from "@/lib/content/loader";

const EXPECTED_PYTHON_LESSONS = [
  "py-m1-l1-variables-types",
  "py-m1-l2-conditionals-strings",
  "py-m1-l3-loops",
  "py-m5-l1-numpy-arrays-stats",
  "py-m6-l1-pandas-cleaning",
];

const EXPECTED_SQL_LESSONS = [
  "sql-m1-l1-tables-select",
  "sql-m1-l2-filtering-sorting",
  "sql-m1-l3-crud-mutations",
  "sql-m5-l1-cte-basics",
  "sql-m6-l1-window-ranking",
];

const EXPECTED_PYTHON_PROBLEMS = [
  "py-m1-p1-celsius-fahrenheit",
  "py-m1-p2-pass-rate",
  "py-m5-p1-zscore-filter",
  "py-m6-p1-clean-orders",
];

const EXPECTED_SQL_PROBLEMS = [
  "sql-m1-p1-active-students",
  "sql-m1-p2-fix-negative-prices",
  "sql-m5-p1-customer-revenue-share",
  "sql-m6-p1-top-department-salaries",
];

describe("validateAllContent", () => {
  it("accepts valid 13-module track stubs (py-m1..py-m7, sql-m1..sql-m6)", async () => {
    const res = await validateAllContent();
    expect(res.errors).toEqual([]);
    expect(res.valid).toBe(true);
    expect(res.stats.modules).toBe(13);
  });

  it("rejects Bro Code PyQt5 (>33720s), SQL Stored Procedures (>9240s), or missing reference solutions", async () => {
    const bad = await validateAllContent("tests/fixtures/invalid-content");
    expect(bad.valid).toBe(false);
    const msg = bad.errors.join("\n");
    expect(msg).toMatch(/33720/);
    expect(msg).toMatch(/9240/);
    expect(msg).toMatch(/solution/i);
  });

  it("contains full Phase 1 vertical slice covering all 4 grading modes and gap-fill modules", async () => {
    const res = await validateAllContent();
    expect(res.errors).toEqual([]);
    expect(res.valid).toBe(true);
    expect(res.stats.lessons).toBeGreaterThanOrEqual(10);
    expect(res.stats.problems).toBeGreaterThanOrEqual(8);

    for (const id of EXPECTED_PYTHON_LESSONS) {
      const { lesson, markdown } = await loadLesson("python", id);
      expect(markdown.trim().length).toBeGreaterThanOrEqual(600);
      if (id.startsWith("py-m5-") || id.startsWith("py-m6-")) {
        expect(lesson.videoRefs ?? []).toEqual([]);
      } else {
        expect((lesson.videoRefs ?? []).length).toBeGreaterThan(0);
      }
    }

    for (const id of EXPECTED_SQL_LESSONS) {
      const { lesson, markdown } = await loadLesson("sql", id);
      expect(markdown.trim().length).toBeGreaterThanOrEqual(600);
      expect((lesson.dialectNotes ?? []).length).toBeGreaterThan(0);
      for (const note of lesson.dialectNotes ?? []) {
        expect(note.duckdb.trim().length).toBeGreaterThan(0);
        expect(note.mysql.trim().length).toBeGreaterThan(0);
        expect((note.tsql ?? "").trim().length).toBeGreaterThan(0);
      }
      if (id.startsWith("sql-m5-") || id.startsWith("sql-m6-")) {
        expect(lesson.videoRefs ?? []).toEqual([]);
      } else {
        expect((lesson.videoRefs ?? []).length).toBeGreaterThan(0);
      }
    }

    const crudLesson = await loadLesson("sql", "sql-m1-l3-crud-mutations");
    expect(
      (crudLesson.lesson.videoRefs ?? []).some(
        (v) => v.youtubeId === "5OdVJbNCSso" && v.startSec === 5280 && v.label.includes("01:28"),
      ),
    ).toBe(true);

    const modes = new Set<string>();
    for (const id of EXPECTED_PYTHON_PROBLEMS) {
      const p = await loadProblem("python", id);
      expect(p.sampleCases.length).toBeGreaterThanOrEqual(2);
      expect(p.hiddenCases.length).toBeGreaterThanOrEqual(3);
      expect(p.starterCode.trim().length).toBeGreaterThan(0);
      if (p.pythonConfig) modes.add(p.pythonConfig.gradingMode);
    }
    for (const id of EXPECTED_SQL_PROBLEMS) {
      const p = await loadProblem("sql", id);
      expect(p.sampleCases.length).toBeGreaterThanOrEqual(2);
      expect(p.hiddenCases.length).toBeGreaterThanOrEqual(3);
      expect(p.starterCode.trim().length).toBeGreaterThan(0);
      if (p.sqlConfig) modes.add(p.sqlConfig.gradingMode);
    }

    expect(modes).toEqual(new Set(["stdin_stdout", "function_harness", "query_result", "mutation_check"]));
  });
});
