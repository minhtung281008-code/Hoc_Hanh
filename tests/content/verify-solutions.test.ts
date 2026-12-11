import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadProblem, loadTrack } from "@/lib/content/loader";
import {
  verifyAttributionCompliance,
  verifyProblemSolution,
} from "@/lib/content/solution-verifier";

describe("solution-verifier", () => {
  it(
    "verifies Phase 1 reference solutions score AC within timeLimitMs, starterCode never scores AC, and MIT rules hold",
    async () => {
      for (const trackId of ["python", "sql"] as const) {
        const track = await loadTrack(trackId);
        for (const pid of track.modules.flatMap((m) => m.problemIds)) {
          const [res, prob] = await Promise.all([
            verifyProblemSolution(trackId, pid),
            loadProblem(trackId, pid),
          ]);
          expect(res.refVerdict, `${pid} reference`).toBe("AC");
          expect(res.starterVerdict, `${pid} starter`).not.toBe("AC");
          expect(res.maxCaseMs, `${pid} maxCaseMs`).toBeLessThanOrEqual(prob.timeLimitMs);
        }
      }
      expect(await verifyAttributionCompliance()).toEqual({ valid: true, errors: [] });
    },
    120_000,
  );

  it("enforces MIT attribution for adapted problems and rejects forbidden sources", async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), "study-attr-test-"));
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

      // Valid case: mini-project-adapted + northwind-adapted with proper MIT attributions
      await writeJson("content/tracks/python.json", {
        id: "python",
        title: "Python",
        description: "Test",
        modules: [
          {
            id: "py-m1",
            order: 1,
            title: "M1",
            summary: "M1",
            lessonIds: ["py-l1"],
            problemIds: ["py-p1"],
          },
        ],
      });
      await writeJson("content/tracks/sql.json", {
        id: "sql",
        title: "SQL",
        description: "Test",
        modules: [
          {
            id: "sql-m1",
            order: 1,
            title: "M1",
            summary: "M1",
            lessonIds: ["sql-l1"],
            problemIds: ["sql-p1"],
          },
        ],
      });

      await writeText("content/lessons/python/py-l1.md", "# Lesson");
      await writeJson("content/lessons/python/py-l1.json", {
        id: "py-l1",
        track: "python",
        moduleId: "py-m1",
        title: "L1",
        contentMdxPath: "content/lessons/python/py-l1.md",
        relatedProblemIds: ["py-p1"],
        attributions: [
          {
            label: "Python Mini Projects",
            url: "https://github.com/Python-World/python-mini-projects",
            license: "MIT",
          },
        ],
      });
      await writeJson("content/problems/python/py-p1.json", {
        id: "py-p1",
        track: "python",
        moduleId: "py-m1",
        title: "P1",
        difficulty: "easy",
        tags: ["mini-project-adapted"],
        timeLimitMs: 2000,
        statementMd: "Test",
        starterCode: "pass\n",
        sampleCases: [{ id: "s1", stdin: "", expectedStdout: "1\n" }],
        hiddenCases: [{ id: "h1", stdin: "", expectedStdout: "1\n" }],
      });

      await writeText("content/lessons/sql/sql-l1.md", "# SQL Lesson");
      await writeJson("content/lessons/sql/sql-l1.json", {
        id: "sql-l1",
        track: "sql",
        moduleId: "sql-m1",
        title: "SQL L1",
        contentMdxPath: "content/lessons/sql/sql-l1.md",
        relatedProblemIds: ["sql-p1"],
        attributions: [
          {
            label: "Northwind SQL Server Samples",
            url: "https://github.com/microsoft/sql-server-samples",
            license: "MIT",
          },
        ],
      });
      await writeJson("content/problems/sql/sql-p1.json", {
        id: "sql-p1",
        track: "sql",
        moduleId: "sql-m1",
        title: "SQL P1",
        difficulty: "easy",
        tags: ["northwind-adapted"],
        timeLimitMs: 2000,
        statementMd: "Test",
        starterCode: "SELECT 1;\n",
        sampleCases: [{ id: "s1", seedSql: "", expectedTable: { columns: ["x"], rows: [[1]] } }],
        hiddenCases: [{ id: "h1", seedSql: "", expectedTable: { columns: ["x"], rows: [[1]] } }],
      });

      expect(await verifyAttributionCompliance(tmpRoot)).toEqual({ valid: true, errors: [] });

      // Invalid case: missing MIT attribution & forbidden sources
      await writeJson("content/lessons/python/py-l1.json", {
        id: "py-l1",
        track: "python",
        moduleId: "py-m1",
        title: "L1",
        contentMdxPath: "content/lessons/python/py-l1.md",
        relatedProblemIds: ["py-p1"],
        attributions: [
          {
            label: "30 Days Of Python",
            url: "https://github.com/Asabeneh/30-Days-Of-Python",
            license: "MIT",
          },
        ],
      });
      await writeJson("content/lessons/sql/sql-l1.json", {
        id: "sql-l1",
        track: "sql",
        moduleId: "sql-m1",
        title: "SQL L1",
        contentMdxPath: "content/lessons/sql/sql-l1.md",
        relatedProblemIds: ["sql-p1"],
        attributions: [
          {
            label: "SQL for Data Analysis",
            url: "https://github.com/LinkedInLearning/sql-for-data-analysis-3271025",
            license: "MIT",
          },
        ],
      });

      const bad = await verifyAttributionCompliance(tmpRoot);
      expect(bad.valid).toBe(false);
      const joined = bad.errors.join("\n");
      expect(joined).toMatch(/mini-project-adapted/);
      expect(joined).toMatch(/northwind-adapted/);
      expect(joined).toMatch(/30-Days-Of-Python/);
      expect(joined).toMatch(/sql-for-data-analysis-3271025/);
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });
});
