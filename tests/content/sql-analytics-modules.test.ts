import { describe, expect, it } from "vitest";
import { loadLesson, loadProblem, loadTrack } from "@/lib/content/loader";
import { validateAllContent } from "@/lib/content/validator";
import {
  runSqlJudgeOffline,
  verifyProblemSolution,
} from "@/lib/content/solution-verifier";

const ANALYTICS_ALL = [
  "sql-m5-p1-customer-revenue-share",
  "sql-m5-p2-clean-then-aggregate-cte",
  "sql-m5-p3-above-category-avg",
  "sql-m5-p4-funnel-conversion-stages",
  "sql-m6-p1-top-department-salaries",
  "sql-m6-p2-dedup-latest-row-number",
  "sql-m6-p3-mom-revenue-growth-lag",
  "sql-m6-p4-running-total-pareto",
];

describe("sql-analytics-modules (sql-m5..sql-m6)", () => {
  it(
    "validates sql-m5..sql-m6 AC solutions, rejects ROW_NUMBER on DENSE_RANK ties, and rejects unsafe zero-division LAG",
    async () => {
      const validation = await validateAllContent();
      expect(validation.errors).toEqual([]);
      expect(validation.valid).toBe(true);

      const track = await loadTrack("sql");
      for (const modId of ["sql-m5", "sql-m6"]) {
        const mod = track.modules.find((m) => m.id === modId)!;
        expect(mod.lessonIds).toHaveLength(3);
        expect(mod.problemIds).toHaveLength(4);
        for (const lid of mod.lessonIds) {
          const { lesson, markdown } = await loadLesson("sql", lid);
          expect(lesson.videoRefs ?? [], lid).toEqual([]);
          expect(lesson.dialectNotes?.length ?? 0, lid).toBeGreaterThanOrEqual(1);
          expect(markdown.length, lid).toBeGreaterThanOrEqual(600);
        }
      }

      for (const pid of ANALYTICS_ALL) {
        const prob = await loadProblem("sql", pid);
        expect(prob.sampleCases.length, pid).toBeGreaterThanOrEqual(2);
        expect(prob.hiddenCases.length, pid).toBeGreaterThanOrEqual(3);
        const res = await verifyProblemSolution("sql", pid);
        expect(res.refVerdict, `${pid} ref`).toBe("AC");
        expect(res.starterVerdict, `${pid} starter`).not.toBe("AC");
      }

      const tieProb = await loadProblem("sql", "sql-m6-p1-top-department-salaries");
      const wrongRank =
        "WITH r AS (SELECT dept, emp_name, salary, ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC, emp_name) AS rnk FROM employees) SELECT dept, emp_name, salary, rnk FROM r WHERE rnk <= 2 ORDER BY dept, rnk, emp_name;";
      expect((await runSqlJudgeOffline(tieProb, wrongRank)).verdict).toBe("WA");

      const lagProb = await loadProblem("sql", "sql-m6-p3-mom-revenue-growth-lag");
      const unsafeLag =
        "WITH m AS (SELECT month, revenue, LAG(revenue) OVER (ORDER BY month) AS prev_rev FROM monthly_sales) SELECT month, revenue, prev_rev, ROUND((revenue - prev_rev) * 100.0 / prev_rev, 2) AS mom_pct FROM m ORDER BY month;";
      expect(["WA", "RE"]).toContain((await runSqlJudgeOffline(lagProb, unsafeLag)).verdict);
    },
    120_000,
  );
});
