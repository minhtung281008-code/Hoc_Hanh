import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { loadTrack } from "@/lib/content/loader";

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("static bundle audit (out/)", () => {
  it("exports static HTML for all 40 lessons & 53 problems and leaks zero content/solutions data in out/", async () => {
    expect(fs.existsSync("out"), "out/ directory must exist (run npm run build)").toBe(true);

    const outFiles = walk("out").filter((f) => /\.(html|js|json|txt)$/.test(f));
    expect(outFiles.length, "out/ must contain built static files").toBeGreaterThan(0);

    const solutionFiles = [
      ...walk(path.join("content", "solutions", "python")),
      ...walk(path.join("content", "solutions", "sql")),
    ];
    expect(solutionFiles.length).toBeGreaterThan(0);

    const snippetSet = new Set<string>();
    for (const f of solutionFiles) {
      const raw = fs.readFileSync(f, "utf8").trim();
      if (raw.length >= 40) snippetSet.add(raw);
      const lf = raw.replace(/\r\n/g, "\n");
      if (lf.length >= 40) snippetSet.add(lf);
    }
    const snippets = [...snippetSet];
    expect(snippets.length).toBeGreaterThan(0);

    for (const file of outFiles) {
      const text = fs.readFileSync(file, "utf8");
      expect(text, `Found "content/solutions" reference in ${file}`).not.toContain("content/solutions");
      for (const s of snippets) {
        expect(text, `Leaked reference solution snippet in ${file}`).not.toContain(s);
      }
    }

    let totalLessons = 0;
    let totalProblems = 0;

    for (const trackId of ["python", "sql"] as const) {
      const track = await loadTrack(trackId);
      for (const lid of track.modules.flatMap((m) => m.lessonIds)) {
        totalLessons += 1;
        const flatHtml = path.join("out", "tracks", trackId, "lessons", `${lid}.html`);
        const dirHtml = path.join("out", "tracks", trackId, "lessons", lid, "index.html");
        expect(
          fs.existsSync(flatHtml) || fs.existsSync(dirHtml),
          `Missing static lesson page: ${flatHtml} (or ${dirHtml})`,
        ).toBe(true);
      }
      for (const pid of track.modules.flatMap((m) => m.problemIds)) {
        totalProblems += 1;
        const flatHtml = path.join("out", "tracks", trackId, "problems", `${pid}.html`);
        const dirHtml = path.join("out", "tracks", trackId, "problems", pid, "index.html");
        expect(
          fs.existsSync(flatHtml) || fs.existsSync(dirHtml),
          `Missing static problem page: ${flatHtml} (or ${dirHtml})`,
        ).toBe(true);
      }
    }

    expect(totalLessons).toBe(40);
    expect(totalProblems).toBe(53);
  });
});
