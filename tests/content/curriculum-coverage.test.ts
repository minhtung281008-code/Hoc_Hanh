import { describe, it, expect } from "vitest";
import { validateAllContent } from "@/lib/content/validator";
import { loadTrack, loadLesson, loadProblem } from "@/lib/content/loader";

describe("curriculum coverage audit (13 modules, 40 lessons, 53 problems)", () => {
  it("covers all 13 modules (40 lessons, 53 problems) with >=600-char Vietnamese lessons, >=2 samples, and >=3 hidden cases", async () => {
    const res = await validateAllContent();
    expect(res.errors).toEqual([]);
    expect(res.valid).toBe(true);
    expect(res.stats).toEqual({ modules: 13, lessons: 40, problems: 53 });

    for (const trackId of ["python", "sql"] as const) {
      const track = await loadTrack(trackId);
      for (const mod of track.modules) {
        expect(mod.lessonIds.length, `${mod.id} lesson count`).toBeGreaterThanOrEqual(3);
        expect(mod.problemIds.length, `${mod.id} problem count`).toBeGreaterThanOrEqual(4);

        for (const lid of mod.lessonIds) {
          const { markdown } = await loadLesson(trackId, lid);
          expect(markdown.trim().length, lid).toBeGreaterThanOrEqual(600);
        }

        for (const pid of mod.problemIds) {
          const p = await loadProblem(trackId, pid);
          expect(p.sampleCases.length, `${pid} sampleCases`).toBeGreaterThanOrEqual(2);
          expect(p.hiddenCases.length, `${pid} hiddenCases`).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });
});
