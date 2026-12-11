import { describe, expect, it } from "vitest";
import { loadLesson, loadProblem, loadTrack } from "@/lib/content/loader";
import { validateAllContent } from "@/lib/content/validator";
import {
  runSqlJudgeOffline,
  verifyAttributionCompliance,
  verifyProblemSolution,
} from "@/lib/content/solution-verifier";

const SQL_CORE_NEW = [
  "sql-m1-p3-top-recent-orders",
  "sql-m1-p4-purge-cancelled-drafts",
  "sql-m2-p1-orphan-foreign-keys",
  "sql-m2-p2-duplicate-natural-keys",
  "sql-m2-p3-check-violation-audit",
  "sql-m2-p4-valid-relational-records",
  "sql-m3-p1-customers-never-ordered",
  "sql-m3-p2-category-revenue-join",
  "sql-m3-p3-manager-salary-comparison",
  "sql-m3-p4-active-inactive-union-audit",
  "sql-m4-p1-null-trap-count-avg",
  "sql-m4-p2-clean-email-phone-records",
  "sql-m4-p3-dedup-customer-profiles",
  "sql-m4-p4-monthly-category-rollup",
];

describe("sql-core-modules (sql-m1..sql-m4)", () => {
  it(
    "enforces query_result-only on sql-m2, dialectNotes, NULL NOT IN trap WA, and empty-set columns",
    async () => {
      const validation = await validateAllContent();
      expect(validation.errors).toEqual([]);
      expect(validation.valid).toBe(true);

      const attribution = await verifyAttributionCompliance();
      expect(attribution.errors).toEqual([]);
      expect(attribution.valid).toBe(true);

      const track = await loadTrack("sql");
      for (const modId of ["sql-m1", "sql-m2", "sql-m3", "sql-m4"]) {
        const mod = track.modules.find((m) => m.id === modId)!;
        expect(mod.lessonIds).toHaveLength(3);
        expect(mod.problemIds).toHaveLength(4);
        for (const lid of mod.lessonIds) {
          const { lesson, markdown } = await loadLesson("sql", lid);
          expect(lesson.dialectNotes?.length ?? 0, lid).toBeGreaterThanOrEqual(1);
          expect(markdown.length, lid).toBeGreaterThanOrEqual(600);
        }
        if (modId === "sql-m2") {
          for (const pid of mod.problemIds) {
            expect((await loadProblem("sql", pid)).sqlConfig?.gradingMode, pid).toBe("query_result");
          }
        }
      }

      for (const pid of SQL_CORE_NEW) {
        const prob = await loadProblem("sql", pid);
        expect(prob.sampleCases.length, pid).toBeGreaterThanOrEqual(2);
        expect(prob.hiddenCases.length, pid).toBeGreaterThanOrEqual(3);
        const res = await verifyProblemSolution("sql", pid);
        expect(res.refVerdict, `${pid} ref`).toBe("AC");
        expect(res.starterVerdict, `${pid} starter`).not.toBe("AC");
      }

      const prob = await loadProblem("sql", "sql-m3-p1-customers-never-ordered");
      const naive =
        "SELECT customer_id, company_name FROM customers WHERE customer_id NOT IN (SELECT customer_id FROM orders) ORDER BY customer_id;";
      expect((await runSqlJudgeOffline(prob, naive)).verdict).toBe("WA");

      const rollup = await loadProblem("sql", "sql-m4-p4-monthly-category-rollup");
      expect(
        rollup.hiddenCases.some(
          (c) => c.expectedTable?.rows.length === 0 && c.expectedTable.columns.length >= 3,
        ),
      ).toBe(true);
    },
    150_000,
  );
});
