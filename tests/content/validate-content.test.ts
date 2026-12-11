import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { validateAllContent, validateVideoIndex } from "@/lib/content/validator";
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

  it("rejects track/module/relatedProblemIds mismatches and contentMdxPath traversal", async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), "study-validate-test-"));
    try {
      const writeJson = async (rel: string, data: unknown) => {
        const full = path.join(tmpRoot, rel);
        await fs.mkdir(path.dirname(full), { recursive: true });
        await fs.writeFile(full, JSON.stringify(data, null, 2), "utf8");
      };
      const writeText = async (rel: string, text: string) => {
        const full = path.join(tmpRoot, rel);
        await fs.mkdir(path.dirname(full), { recursive: true });
        await fs.writeFile(full, text, "utf8");
      };

      await writeJson("content/tracks/python.json", {
        id: "python",
        title: "Python",
        description: "Test",
        modules: [
          { id: "py-m1", title: "M1", order: 1, lessonIds: ["py-l1", "py-l-escape"], problemIds: ["py-p1"] },
          { id: "py-m2", title: "M2", order: 2, lessonIds: [], problemIds: [] },
          { id: "py-m3", title: "M3", order: 3, lessonIds: [], problemIds: [] },
          { id: "py-m4", title: "M4", order: 4, lessonIds: [], problemIds: [] },
          { id: "py-m5", title: "M5", order: 5, lessonIds: [], problemIds: [] },
          { id: "py-m6", title: "M6", order: 6, lessonIds: [], problemIds: [] },
          { id: "py-m7", title: "M7", order: 7, lessonIds: [], problemIds: [] },
        ],
      });
      await writeJson("content/tracks/sql.json", {
        id: "sql",
        title: "SQL",
        description: "Test",
        modules: [
          { id: "sql-m1", title: "M1", order: 1, lessonIds: [], problemIds: [] },
          { id: "sql-m2", title: "M2", order: 2, lessonIds: [], problemIds: [] },
          { id: "sql-m3", title: "M3", order: 3, lessonIds: [], problemIds: [] },
          { id: "sql-m4", title: "M4", order: 4, lessonIds: [], problemIds: [] },
          { id: "sql-m5", title: "M5", order: 5, lessonIds: [], problemIds: [] },
          { id: "sql-m6", title: "M6", order: 6, lessonIds: [], problemIds: [] },
        ],
      });

      // Lesson with wrong track, unknown relatedProblemId, and mdx path outside content/lessons/python/
      await writeText("content/other/outside.md", "# Outside");
      await writeJson("content/lessons/python/py-l1.json", {
        id: "py-l1",
        track: "sql",
        moduleId: "py-m1",
        title: "Bad lesson",
        contentMdxPath: "content/other/outside.md",
        relatedProblemIds: ["non-existent-problem"],
      });

      // Lesson attempting root-directory traversal
      await writeJson("content/lessons/python/py-l-escape.json", {
        id: "py-l-escape",
        track: "python",
        moduleId: "py-m1",
        title: "Escape lesson",
        contentMdxPath: "../escape.md",
        relatedProblemIds: [],
      });

      // Problem with wrong track & wrong moduleId
      await writeJson("content/problems/python/py-p1.json", {
        id: "py-p1",
        track: "sql",
        moduleId: "py-m2",
        title: "Bad problem",
        difficulty: "easy",
        tags: [],
        statementMd: "Test",
        starterCode: "print(1)\n",
        timeLimitMs: 1000,
        sampleCases: [{ id: "s1", stdin: "", expectedStdout: "1\n" }],
        hiddenCases: [{ id: "h1", stdin: "", expectedStdout: "1\n" }],
      });
      await writeText("content/solutions/python/py-p1.py", "print(1)\n");

      await expect(loadLesson("python", "py-l-escape", tmpRoot)).rejects.toThrow(/escapes allowed directory/i);

      const res = await validateAllContent(tmpRoot);
      expect(res.valid).toBe(false);
      const msg = res.errors.join("\n");
      expect(msg).toMatch(/lesson python\/py-l1: track sql != python/);
      expect(msg).toMatch(/lesson python\/py-l1: contentMdxPath.*must stay inside content\/lessons\/python\//);
      expect(msg).toMatch(/lesson python\/py-l1: relatedProblemId non-existent-problem not found/);
      expect(msg).toMatch(/lesson python\/py-l-escape:.*escapes allowed directory/i);
      expect(msg).toMatch(/problem python\/py-p1: track sql != python/);
      expect(msg).toMatch(/problem python\/py-p1: moduleId py-m2 != py-m1/);
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });

  it("rejects videoRefs exceeding Python 33720s (09:22), SQL 9240s (02:34), reversed ranges, or refs on gap-fill modules", async () => {
    const res = await validateVideoIndex([
      {
        id: "py-gui",
        track: "python",
        moduleId: "py-m4",
        title: "x",
        contentMdxPath: "x.md",
        relatedProblemIds: [],
        videoRefs: [{ youtubeId: "ix9cRaBkVe0", startSec: 33700, endSec: 33750, label: "PyQt5" }],
      },
      {
        id: "sql-sp",
        track: "sql",
        moduleId: "sql-m4",
        title: "y",
        contentMdxPath: "y.md",
        relatedProblemIds: [],
        videoRefs: [{ youtubeId: "5OdVJbNCSso", startSec: 9240, endSec: 9400, label: "Triggers" }],
      },
      {
        id: "gap-ref",
        track: "python",
        moduleId: "py-m5",
        title: "z",
        contentMdxPath: "z.md",
        relatedProblemIds: [],
        videoRefs: [{ youtubeId: "ix9cRaBkVe0", startSec: 100, endSec: 200, label: "Unexpected" }],
      },
    ]);
    expect(res.valid).toBe(false);
    expect(res.errors).toHaveLength(3);

    const edgeRes = await validateVideoIndex([
      {
        id: "rev-range",
        track: "python",
        moduleId: "py-m1",
        title: "reversed",
        contentMdxPath: "r.md",
        relatedProblemIds: [],
        videoRefs: [{ youtubeId: "ix9cRaBkVe0", startSec: 500, endSec: 500, label: "Equal" }],
      },
      {
        id: "wrong-mod",
        track: "python",
        moduleId: "py-m4",
        title: "wrong module range",
        contentMdxPath: "w.md",
        relatedProblemIds: [],
        videoRefs: [{ youtubeId: "ix9cRaBkVe0", startSec: 100, endSec: 500, label: "py-m1 ref in py-m4" }],
      },
      {
        id: "sql-install-gui",
        track: "sql",
        moduleId: "sql-m1",
        title: "mysql gui install",
        contentMdxPath: "g.md",
        relatedProblemIds: [],
        videoRefs: [{ youtubeId: "5OdVJbNCSso", startSec: 0, endSec: 600, label: "Excluded install" }],
      },
      {
        id: "sql-gap-ref",
        track: "sql",
        moduleId: "sql-m6",
        title: "sql gap",
        contentMdxPath: "sg.md",
        relatedProblemIds: [],
        videoRefs: [{ youtubeId: "5OdVJbNCSso", startSec: 600, endSec: 900, label: "Unexpected SQL" }],
      },
    ]);
    expect(edgeRes.valid).toBe(false);
    expect(edgeRes.errors).toHaveLength(4);
  });
});
