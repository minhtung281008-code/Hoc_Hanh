import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { loadProblem, loadTrack } from "@/lib/content/loader";
import { validateAllContent } from "@/lib/content/validator";
import {
  runPythonJudgeOffline,
  verifyProblemSolution,
} from "@/lib/content/solution-verifier";

const DS_ALL = [
  "py-m5-p1-zscore-filter",
  "py-m5-p2-iqr-outlier-mask",
  "py-m5-p3-broadcast-distance-matrix",
  "py-m5-p4-feature-corr-summary",
  "py-m6-p1-clean-orders",
  "py-m6-p2-impute-category-median",
  "py-m6-p3-dedup-latest-event",
  "py-m6-p4-filter-anomaly-txns",
  "py-m7-p1-segment-revenue-agg",
  "py-m7-p2-monthly-pivot-fill",
  "py-m7-p3-left-merge-unmatched-audit",
  "py-m7-p4-cohort-retention-capstone",
];

describe("Python Data Science modules py-m5..py-m7", () => {
  it("validates 3 lessons & 4 problems per DS module, NaN/zero-std safety, and orderSensitive=false permutation", async () => {
    const valRes = await validateAllContent();
    expect(valRes.errors).toEqual([]);
    expect(valRes.valid).toBe(true);

    const track = await loadTrack("python");
    for (const id of ["py-m5", "py-m6", "py-m7"]) {
      const mod = track.modules.find((m) => m.id === id);
      expect(mod, id).toBeDefined();
      expect(mod!.lessonIds).toHaveLength(3);
      expect(mod!.problemIds).toHaveLength(4);
    }

    for (const pid of DS_ALL) {
      const res = await verifyProblemSolution("python", pid);
      expect(res.refVerdict, `${pid} ref`).toBe("AC");
      expect(res.starterVerdict, `${pid} starter`).not.toBe("AC");
    }

    const iqrProb = await loadProblem("python", "py-m5-p2-iqr-outlier-mask");
    const nanUnsafe =
      "import numpy as np\ndef filter_iqr_inliers(arr):\n    q1, q3 = np.percentile(arr, [25, 75])\n    return arr[(arr >= q1 - 1.5*(q3-q1)) & (arr <= q3 + 1.5*(q3-q1))]\n";
    expect((await runPythonJudgeOffline(iqrProb, nanUnsafe)).verdict).not.toBe(
      "AC",
    );

    const aggProb = await loadProblem("python", "py-m7-p1-segment-revenue-agg");
    const ref = fs.readFileSync(
      "content/solutions/python/py-m7-p1-segment-revenue-agg.py",
      "utf8",
    );
    const reversed = `${ref}\n_f = summarize_segments\ndef summarize_segments(df):\n    return _f(df).iloc[::-1].reset_index(drop=True)\n`;
    expect((await runPythonJudgeOffline(aggProb, reversed)).verdict).toBe("AC");
  }, 180_000);
});
