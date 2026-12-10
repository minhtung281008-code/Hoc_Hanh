import type { BackupPayload, CodeDraft, ImportMode, LessonProgress, SubmissionRecord } from "@/types/storage";
import { getDb } from "./db";

const VERDICTS = ["AC", "WA", "RE", "TLE"];
const isStr = (v: unknown): v is string => typeof v === "string";
const isTrack = (v: unknown) => v === "python" || v === "sql";
const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);

function isLesson(v: unknown): v is LessonProgress {
  return (
    isObj(v) &&
    isStr(v.lessonId) &&
    isTrack(v.track) &&
    typeof v.completed === "boolean" &&
    isStr(v.lastOpenedAt) &&
    (v.completedAt === undefined || isStr(v.completedAt))
  );
}
function isDraft(v: unknown): v is CodeDraft {
  return isObj(v) && isStr(v.problemId) && isStr(v.code) && isStr(v.updatedAt);
}
function isSubmission(v: unknown): v is SubmissionRecord {
  return (
    isObj(v) &&
    isStr(v.id) &&
    isStr(v.problemId) &&
    isTrack(v.track) &&
    isStr(v.code) &&
    isStr(v.verdict) &&
    VERDICTS.includes(v.verdict) &&
    typeof v.runtimeMs === "number" &&
    isStr(v.createdAt) &&
    (v.failedTestIndex === undefined || typeof v.failedTestIndex === "number") &&
    (v.errorMessage === undefined || isStr(v.errorMessage))
  );
}

function parseAndValidate(rawJson: string): BackupPayload {
  let data: unknown;
  try {
    data = JSON.parse(rawJson);
  } catch {
    throw new Error("Invalid backup: file is not valid JSON");
  }
  if (!isObj(data)) throw new Error("Invalid backup: expected a JSON object");
  if (data.schemaVersion !== 1) {
    throw new Error(`Unsupported schemaVersion: ${String(data.schemaVersion)} (expected 1)`);
  }
  if (!isStr(data.exportedAt)) throw new Error("Invalid backup: exportedAt must be a string");
  const checks: [string, (v: unknown) => boolean][] = [
    ["lessonProgress", isLesson],
    ["codeDrafts", isDraft],
    ["submissions", isSubmission],
  ];
  for (const [key, check] of checks) {
    const arr = data[key];
    if (!Array.isArray(arr) || !arr.every(check)) {
      throw new Error(`Invalid backup: ${key} must be an array of valid records`);
    }
  }
  return data as unknown as BackupPayload;
}

export async function exportBackupJson(): Promise<string> {
  const db = await getDb();
  const payload: BackupPayload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    lessonProgress: await db.getAll("lessonProgress"),
    codeDrafts: await db.getAll("codeDrafts"),
    submissions: await db.getAll("submissions"),
  };
  return JSON.stringify(payload, null, 2);
}

export async function importBackupJson(rawJson: string, mode: ImportMode): Promise<void> {
  const payload = parseAndValidate(rawJson); // validated before the DB is touched
  const db = await getDb();
  const tx = db.transaction(["lessonProgress", "codeDrafts", "submissions"], "readwrite");
  const lessons = tx.objectStore("lessonProgress");
  const drafts = tx.objectStore("codeDrafts");
  const subs = tx.objectStore("submissions");

  if (mode === "overwrite") {
    await Promise.all([lessons.clear(), drafts.clear(), subs.clear()]);
    for (const l of payload.lessonProgress) await lessons.put(l);
    for (const d of payload.codeDrafts) await drafts.put(d);
    for (const s of payload.submissions) await subs.put(s);
  } else {
    for (const incoming of payload.lessonProgress) {
      const local = await lessons.get(incoming.lessonId);
      if (!local) {
        await lessons.put(incoming);
        continue;
      }
      const completed = local.completed || incoming.completed;
      const merged: LessonProgress = {
        ...local,
        completed,
        lastOpenedAt: Date.parse(incoming.lastOpenedAt) > Date.parse(local.lastOpenedAt) ? incoming.lastOpenedAt : local.lastOpenedAt,
      };
      const completedAt = local.completed ? local.completedAt : incoming.completed ? incoming.completedAt : undefined;
      if (completed && completedAt) merged.completedAt = completedAt;
      else delete merged.completedAt;
      await lessons.put(merged);
    }
    for (const incoming of payload.codeDrafts) {
      const local = await drafts.get(incoming.problemId);
      if (!local || Date.parse(incoming.updatedAt) > Date.parse(local.updatedAt)) await drafts.put(incoming);
    }
    for (const incoming of payload.submissions) {
      if (!(await subs.get(incoming.id))) await subs.put(incoming);
    }
  }
  await tx.done;
}
