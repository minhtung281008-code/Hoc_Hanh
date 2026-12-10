import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { getPrefs, savePrefs } from "@/lib/storage/prefs";
import {
  addSubmission,
  getAllLessonProgress,
  getDraft,
  getProblemStatusMap,
  getSubmissionsByProblem,
  resetDbConnection,
  saveDraft,
  setLessonCompleted,
} from "@/lib/storage/db";
import { exportBackupJson, importBackupJson } from "@/lib/storage/backup";

function installLocalStorage() {
  const map = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => void map.set(k, String(v)),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  };
}

beforeEach(async () => {
  await resetDbConnection();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase("python_sql_study_db");
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
  installLocalStorage();
});

const staleBackup = () =>
  JSON.stringify({
    schemaVersion: 1,
    exportedAt: "2026-12-01T00:00:00Z",
    lessonProgress: [{ lessonId: "py-m1-l1", track: "python", completed: false, lastOpenedAt: "2026-12-01T00:00:00Z" }],
    codeDrafts: [{ problemId: "py-p1", code: "print('old')", updatedAt: "2020-01-01T00:00:00Z" }],
    submissions: [
      { id: "old-wa", problemId: "py-p1", track: "python", code: "bad", verdict: "WA", runtimeMs: 10, createdAt: "2020-01-01T00:00:00Z" },
    ],
  });

describe("storage and backup", () => {
  it("smartMerge keeps local completed=true, retains AC status, picks newest draft updatedAt, and rejects bad schemaVersion", async () => {
    await setLessonCompleted("py-m1-l1", "python", true);
    await saveDraft("py-p1", "print('new')");
    await addSubmission({ problemId: "py-p1", track: "python", code: "print(1)", verdict: "AC", runtimeMs: 12 });
    await importBackupJson(staleBackup(), "smartMerge");
    expect((await getAllLessonProgress())["py-m1-l1"].completed).toBe(true);
    expect((await getDraft("py-p1"))?.code).toBe("print('new')");
    expect((await getProblemStatusMap("python"))["py-p1"]).toBe("AC");
    await expect(importBackupJson(JSON.stringify({ schemaVersion: 99 }), "overwrite")).rejects.toThrow(/schemaVersion/);
  });

  it("smartMerge takes incoming draft when newer and merges submissions by id", async () => {
    await saveDraft("py-p1", "local");
    const incoming = JSON.parse(staleBackup());
    incoming.codeDrafts[0].updatedAt = "2999-01-01T00:00:00Z";
    incoming.codeDrafts[0].code = "incoming";
    incoming.lessonProgress[0].completed = true;
    await importBackupJson(JSON.stringify(incoming), "smartMerge");
    await importBackupJson(JSON.stringify(incoming), "smartMerge");
    expect((await getDraft("py-p1"))?.code).toBe("incoming");
    expect((await getAllLessonProgress())["py-m1-l1"].completed).toBe(true);
    expect(await getSubmissionsByProblem("py-p1")).toHaveLength(1);
  });

  it("overwrite clears all stores then loads payload", async () => {
    await setLessonCompleted("local-only", "sql", true);
    await saveDraft("local-draft", "x");
    await addSubmission({ problemId: "local-p", track: "sql", code: "s", verdict: "AC", runtimeMs: 1 });
    await importBackupJson(staleBackup(), "overwrite");
    const progress = await getAllLessonProgress();
    expect(Object.keys(progress)).toEqual(["py-m1-l1"]);
    expect(progress["py-m1-l1"].completed).toBe(false);
    expect(await getDraft("local-draft")).toBeUndefined();
    expect((await getDraft("py-p1"))?.code).toBe("print('old')");
    expect(await getSubmissionsByProblem("local-p")).toEqual([]);
    expect((await getSubmissionsByProblem("py-p1")).map((s) => s.id)).toEqual(["old-wa"]);
  });

  it("export round-trips through import", async () => {
    await setLessonCompleted("a", "python", true);
    await saveDraft("p", "c");
    const json = await exportBackupJson();
    const parsed = JSON.parse(json);
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.lessonProgress).toHaveLength(1);
    await importBackupJson(json, "overwrite");
    expect((await getDraft("p"))?.code).toBe("c");
  });

  it("malformed JSON or bad shape is rejected with Error and DB untouched", async () => {
    await setLessonCompleted("keep", "python", true);
    await expect(importBackupJson("{not json", "overwrite")).rejects.toBeInstanceOf(Error);
    const badShape = JSON.stringify({
      schemaVersion: 1,
      exportedAt: "x",
      lessonProgress: [{ lessonId: 5 }],
      codeDrafts: [],
      submissions: [],
    });
    await expect(importBackupJson(badShape, "overwrite")).rejects.toBeInstanceOf(Error);
    expect((await getAllLessonProgress())["keep"].completed).toBe(true);
  });

  it("getProblemStatusMap: AC beats attempted; attempted without AC", async () => {
    await addSubmission({ problemId: "a", track: "python", code: "", verdict: "WA", runtimeMs: 1 });
    await addSubmission({ problemId: "a", track: "python", code: "", verdict: "AC", runtimeMs: 1 });
    await addSubmission({ problemId: "a", track: "python", code: "", verdict: "RE", runtimeMs: 1 });
    await addSubmission({ problemId: "b", track: "python", code: "", verdict: "TLE", runtimeMs: 1 });
    await addSubmission({ problemId: "c", track: "sql", code: "", verdict: "AC", runtimeMs: 1 });
    expect(await getProblemStatusMap("python")).toEqual({ a: "AC", b: "attempted" });
    expect(await getProblemStatusMap()).toEqual({ a: "AC", b: "attempted", c: "AC" });
  });

  it("getSubmissionsByProblem returns newest first", async () => {
    const first = await addSubmission({ problemId: "p", track: "python", code: "1", verdict: "WA", runtimeMs: 1 });
    await new Promise((r) => setTimeout(r, 5));
    const second = await addSubmission({ problemId: "p", track: "python", code: "2", verdict: "AC", runtimeMs: 1 });
    const list = await getSubmissionsByProblem("p");
    expect(list.map((s) => s.id)).toEqual([second.id, first.id]);
  });

  it("getPrefs falls back to defaults and savePrefs merges patch", () => {
    expect(getPrefs()).toEqual({ theme: "dark", splitRatio: 0.48, lastVisitedPath: "/", activeTrack: "python" });
    expect(savePrefs({ theme: "light" })).toEqual({ theme: "light", splitRatio: 0.48, lastVisitedPath: "/", activeTrack: "python" });
    expect(getPrefs().theme).toBe("light");
    expect(savePrefs({ splitRatio: 0.6 }).theme).toBe("light");
  });

  it("getPrefs is SSR-safe without localStorage", () => {
    delete (globalThis as any).localStorage;
    expect(getPrefs().theme).toBe("dark");
    expect(savePrefs({ theme: "light" }).theme).toBe("light");
  });
});
