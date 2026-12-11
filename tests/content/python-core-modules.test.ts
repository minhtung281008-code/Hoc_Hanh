import { describe, expect, it } from "vitest";
import { loadProblem, loadTrack } from "@/lib/content/loader";
import { validateAllContent } from "@/lib/content/validator";
import {
  verifyAttributionCompliance,
  verifyProblemSolution,
} from "@/lib/content/solution-verifier";

const CORE_NEW_PROBLEMS = [
  "py-m1-p3-string-slug-normalizer",
  "py-m1-p4-match-grade-classifier",
  "py-m2-p1-dedup-preserve-order",
  "py-m2-p2-matrix-window-sum",
  "py-m2-p3-word-freq-top-k",
  "py-m2-p4-comprehension-filter-records",
  "py-m2-p5-kwargs-metric-aggregator",
  "py-m3-p1-safe-date-diff",
  "py-m3-p2-regex-log-extractor",
  "py-m3-p3-json-to-csv-memfs",
  "py-m3-p4-text-stats-memfs",
  "py-m4-p1-dataset-record-class",
  "py-m4-p2-rolling-stats-tracker",
  "py-m4-p3-html-table-to-dicts",
  "py-m4-p4-html-link-catalog",
];

describe("Python core modules py-m1..py-m4", () => {
  it("validates schema, MEMFS fixtures, MIT attributions, and AC solutions for py-m1..py-m4", async () => {
    const valRes = await validateAllContent();
    expect(valRes.errors).toEqual([]);
    expect(valRes.valid).toBe(true);

    const attrRes = await verifyAttributionCompliance();
    expect(attrRes.errors).toEqual([]);
    expect(attrRes.valid).toBe(true);

    const track = await loadTrack("python");
    for (const id of ["py-m1", "py-m2", "py-m3", "py-m4"]) {
      const mod = track.modules.find((m) => m.id === id);
      expect(mod, id).toBeDefined();
      expect(mod!.lessonIds.length, `${id} lessons`).toBeGreaterThanOrEqual(3);
      expect(mod!.problemIds.length, `${id} problems`).toBeGreaterThanOrEqual(4);
    }

    const memfsProb = await loadProblem("python", "py-m3-p3-json-to-csv-memfs");
    expect(memfsProb.sampleCases[0].inputFiles).toBeDefined();

    for (const pid of CORE_NEW_PROBLEMS) {
      const res = await verifyProblemSolution("python", pid);
      expect(res.refVerdict, `${pid} ref`).toBe("AC");
      expect(res.starterVerdict, `${pid} starter`).not.toBe("AC");
    }
  }, 150_000);
});
