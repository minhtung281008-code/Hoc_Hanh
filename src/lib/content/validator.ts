import { promises as fs } from "node:fs";
import path from "node:path";
import type { Problem, TrackId } from "@/types/curriculum";
import { loadLesson, loadProblem, loadTrack } from "./loader";

const EXPECTED_MODULES: Record<TrackId, string[]> = {
  python: ["py-m1", "py-m2", "py-m3", "py-m4", "py-m5", "py-m6", "py-m7"],
  sql: ["sql-m1", "sql-m2", "sql-m3", "sql-m4", "sql-m5", "sql-m6"],
};

// Bro Code videos: sections beyond these limits (PyQt5 / Stored Procedures) are excluded.
const VIDEO_MAX_END_SEC: Record<string, number> = {
  ix9cRaBkVe0: 33720,
  "5OdVJbNCSso": 9240,
};

const SOLUTION_EXT: Record<TrackId, string> = { python: "py", sql: "sql" };

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  stats: { modules: number; lessons: number; problems: number };
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

function checkCases(p: Problem, errors: string[], label: string) {
  if (!Array.isArray(p.sampleCases) || p.sampleCases.length < 1) {
    errors.push(`${label}: sampleCases must have at least 1 case`);
  }
  if (!Array.isArray(p.hiddenCases) || p.hiddenCases.length < 1) {
    errors.push(`${label}: hiddenCases must have at least 1 case`);
  }
}

export async function validateAllContent(rootDir?: string): Promise<ValidationResult> {
  const root = path.resolve(rootDir ?? process.cwd());
  const errors: string[] = [];
  const stats = { modules: 0, lessons: 0, problems: 0 };

  for (const trackId of ["python", "sql"] as TrackId[]) {
    let track;
    try {
      track = await loadTrack(trackId, root);
    } catch (e) {
      errors.push(`track ${trackId}: cannot load (${(e as Error).message})`);
      continue;
    }
    const ids = track.modules.map((m) => m.id);
    for (const expected of EXPECTED_MODULES[trackId]) {
      if (!ids.includes(expected)) errors.push(`track ${trackId}: missing module ${expected}`);
    }
    for (const id of ids) {
      if (!EXPECTED_MODULES[trackId].includes(id)) {
        errors.push(`track ${trackId}: unexpected module ${id}`);
      }
    }
    if (new Set(ids).size !== ids.length) errors.push(`track ${trackId}: duplicate module ids`);
    stats.modules += track.modules.length;

    const trackProblemIds = new Set(track.modules.flatMap((m) => m.problemIds));
    const trackLessonsDir = path.resolve(root, "content", "lessons", trackId);

    for (const mod of track.modules) {
      for (const lessonId of mod.lessonIds) {
        stats.lessons++;
        const label = `lesson ${trackId}/${lessonId}`;
        try {
          const { lesson } = await loadLesson(trackId, lessonId, root);
          if (lesson.id !== lessonId) errors.push(`${label}: id mismatch (${lesson.id})`);
          if (lesson.track !== trackId) errors.push(`${label}: track ${lesson.track} != ${trackId}`);
          if (lesson.moduleId !== mod.id) errors.push(`${label}: moduleId ${lesson.moduleId} != ${mod.id}`);
          const resolvedMdx = path.resolve(root, lesson.contentMdxPath);
          if (
            resolvedMdx === trackLessonsDir ||
            !resolvedMdx.startsWith(trackLessonsDir + path.sep)
          ) {
            errors.push(
              `${label}: contentMdxPath (${lesson.contentMdxPath}) must stay inside content/lessons/${trackId}/`,
            );
          }
          for (const relatedId of lesson.relatedProblemIds ?? []) {
            if (!trackProblemIds.has(relatedId)) {
              errors.push(`${label}: relatedProblemId ${relatedId} not found in track ${trackId}`);
            }
          }
          for (const v of lesson.videoRefs ?? []) {
            if (!(v.startSec >= 0 && v.startSec < v.endSec)) {
              errors.push(`${label}: invalid range 0 <= startSec(${v.startSec}) < endSec(${v.endSec})`);
            }
            const max = VIDEO_MAX_END_SEC[v.youtubeId];
            if (max !== undefined && v.endSec > max) {
              errors.push(`${label}: video ${v.youtubeId} endSec ${v.endSec} exceeds limit ${max}`);
            }
          }
        } catch (e) {
          errors.push(`${label}: cannot load json/markdown (${(e as Error).message})`);
        }
      }
      for (const problemId of mod.problemIds) {
        stats.problems++;
        const label = `problem ${trackId}/${problemId}`;
        try {
          const p = await loadProblem(trackId, problemId, root);
          if (p.id !== problemId) errors.push(`${label}: id mismatch (${p.id})`);
          if (p.track !== trackId) errors.push(`${label}: track ${p.track} != ${trackId}`);
          if (p.moduleId !== mod.id) errors.push(`${label}: moduleId ${p.moduleId} != ${mod.id}`);
          checkCases(p, errors, label);
        } catch (e) {
          errors.push(`${label}: cannot load json (${(e as Error).message})`);
          continue;
        }
        const sol = path.join(root, "content", "solutions", trackId, `${problemId}.${SOLUTION_EXT[trackId]}`);
        if (!(await exists(sol))) {
          errors.push(`${label}: missing reference solution content/solutions/${trackId}/${problemId}.${SOLUTION_EXT[trackId]}`);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors, stats };
}
