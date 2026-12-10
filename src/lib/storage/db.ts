import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { TrackId } from "@/types/curriculum";
import type { CodeDraft, LessonProgress, SubmissionRecord } from "@/types/storage";

export const DB_NAME = "python_sql_study_db";
export const DB_VERSION = 1;

interface StudyDB extends DBSchema {
  lessonProgress: { key: string; value: LessonProgress };
  codeDrafts: { key: string; value: CodeDraft };
  submissions: {
    key: string;
    value: SubmissionRecord;
    indexes: { "by-problem": string; "by-created": string };
  };
}

export type StudyDatabase = IDBPDatabase<StudyDB>;

let dbPromise: Promise<StudyDatabase> | undefined;

export function getDb(): Promise<StudyDatabase> {
  if (!dbPromise) {
    dbPromise = openDB<StudyDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore("lessonProgress", { keyPath: "lessonId" });
        db.createObjectStore("codeDrafts", { keyPath: "problemId" });
        const subs = db.createObjectStore("submissions", { keyPath: "id" });
        subs.createIndex("by-problem", "problemId");
        subs.createIndex("by-created", "createdAt");
      },
      terminated() {
        dbPromise = undefined;
      },
    });
  }
  return dbPromise;
}

/** Close and forget the cached connection (used by tests and after external deletes). */
export async function resetDbConnection(): Promise<void> {
  if (!dbPromise) return;
  const p = dbPromise;
  dbPromise = undefined;
  try {
    (await p).close();
  } catch {
    // ignore
  }
}

const now = () => new Date().toISOString();

export async function markLessonOpened(lessonId: string, track: TrackId): Promise<LessonProgress> {
  const db = await getDb();
  const tx = db.transaction("lessonProgress", "readwrite");
  const existing = await tx.store.get(lessonId);
  const next: LessonProgress = existing
    ? { ...existing, lastOpenedAt: now() }
    : { lessonId, track, completed: false, lastOpenedAt: now() };
  await tx.store.put(next);
  await tx.done;
  return next;
}

export async function setLessonCompleted(lessonId: string, track: TrackId, completed: boolean): Promise<LessonProgress> {
  const db = await getDb();
  const tx = db.transaction("lessonProgress", "readwrite");
  const existing = await tx.store.get(lessonId);
  const ts = now();
  const next: LessonProgress = { lessonId, track, lastOpenedAt: existing?.lastOpenedAt ?? ts, completed };
  if (completed) next.completedAt = ts;
  await tx.store.put(next);
  await tx.done;
  return next;
}

export async function getAllLessonProgress(): Promise<Record<string, LessonProgress>> {
  const db = await getDb();
  const all = await db.getAll("lessonProgress");
  return Object.fromEntries(all.map((p) => [p.lessonId, p]));
}

export async function getDraft(problemId: string): Promise<CodeDraft | undefined> {
  return (await getDb()).get("codeDrafts", problemId);
}

export async function saveDraft(problemId: string, code: string): Promise<CodeDraft> {
  const draft: CodeDraft = { problemId, code, updatedAt: now() };
  await (await getDb()).put("codeDrafts", draft);
  return draft;
}

export async function deleteDraft(problemId: string): Promise<void> {
  await (await getDb()).delete("codeDrafts", problemId);
}

function newId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function addSubmission(entry: Omit<SubmissionRecord, "id" | "createdAt">): Promise<SubmissionRecord> {
  const record: SubmissionRecord = { ...entry, id: newId(), createdAt: now() };
  await (await getDb()).put("submissions", record);
  return record;
}

export async function getSubmissionsByProblem(problemId: string): Promise<SubmissionRecord[]> {
  const list = await (await getDb()).getAllFromIndex("submissions", "by-problem", problemId);
  return list.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function getProblemStatusMap(track?: TrackId): Promise<Record<string, "AC" | "attempted">> {
  const all = await (await getDb()).getAll("submissions");
  const map: Record<string, "AC" | "attempted"> = {};
  for (const s of all) {
    if (track && s.track !== track) continue;
    if (s.verdict === "AC") map[s.problemId] = "AC";
    else if (!map[s.problemId]) map[s.problemId] = "attempted";
  }
  return map;
}
