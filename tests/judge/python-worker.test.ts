import { describe, it, expect, vi, afterEach } from "vitest";
import type { Problem } from "@/types/curriculum";
import type { JudgeRequest, JudgeResult, RuntimeStatus } from "@/types/judge";
import {
  buildFunctionHarnessScript,
  buildStdinStdoutScript,
  runPythonJudgeRequest,
  type PyodideLike,
  type PythonJudgeEvent,
} from "@/lib/judge/python-worker";
import {
  JudgeWorkerManager,
  getJudgeManager,
  type WorkerFactory,
  type WorkerLike,
} from "@/lib/judge/worker-manager";

function makeMockPyodide(
  runImpl: (code: string, fs: Map<string, string>) => Promise<unknown> | unknown,
) {
  const fs = new Map<string, string>();
  const writtenHistory: string[] = [];
  const unlinkedHistory: string[] = [];
  const loadedPackages: string[] = [];
  const executedScripts: string[] = [];

  const engine: PyodideLike = {
    FS: {
      writeFile(path: string, data: string | Uint8Array) {
        const text = typeof data === "string" ? data : new TextDecoder().decode(data);
        fs.set(path, text);
        writtenHistory.push(path);
      },
      unlink(path: string) {
        fs.delete(path);
        unlinkedHistory.push(path);
      },
    },
    async loadPackage(pkgs: string | string[]) {
      const list = Array.isArray(pkgs) ? pkgs : [pkgs];
      loadedPackages.push(...list);
    },
    async runPythonAsync(code: string) {
      executedScripts.push(code);
      return await runImpl(code, fs);
    },
  };

  return { engine, fs, writtenHistory, unlinkedHistory, loadedPackages, executedScripts };
}

class FakeWorker implements WorkerLike {
  terminated = false;
  private messageListeners = new Set<(ev: { data: unknown }) => void>();
  private errorListeners = new Set<(ev: { message?: string; error?: unknown }) => void>();
  private onPostMessage: (msg: unknown, worker: FakeWorker) => void;

  constructor(onPostMessage: (msg: unknown, worker: FakeWorker) => void) {
    this.onPostMessage = onPostMessage;
  }

  postMessage(message: unknown): void {
    if (this.terminated) return;
    this.onPostMessage(message, this);
  }

  terminate(): void {
    this.terminated = true;
  }

  emitMessage(data: unknown): void {
    if (this.terminated) return;
    for (const fn of this.messageListeners) {
      fn({ data });
    }
  }

  emitError(message: string): void {
    if (this.terminated) return;
    for (const fn of this.errorListeners) {
      fn({ message });
    }
  }

  addEventListener(type: "message" | "error", listener: (ev: never) => void): void {
    if (type === "message") this.messageListeners.add(listener as (ev: { data: unknown }) => void);
    if (type === "error") this.errorListeners.add(listener as (ev: { message?: string; error?: unknown }) => void);
  }

  removeEventListener(type: "message" | "error", listener: (ev: never) => void): void {
    if (type === "message") this.messageListeners.delete(listener as (ev: { data: unknown }) => void);
    if (type === "error") this.errorListeners.delete(listener as (ev: { message?: string; error?: unknown }) => void);
  }
}

const samplePlusHiddenProblem: Problem = {
  id: "py-sum-1",
  track: "python",
  moduleId: "py-m1",
  title: "Sum Two Numbers",
  difficulty: "easy",
  tags: ["basics"],
  timeLimitMs: 1000,
  statementMd: "Read two integers and print their sum.",
  starterCode: "",
  pythonConfig: {
    gradingMode: "stdin_stdout",
    requiredPackages: [],
  },
  sampleCases: [
    { id: "s1", stdin: "2 3\n", expectedStdout: "5\n" },
  ],
  hiddenCases: [
    { id: "h1", stdin: "100 250\n", expectedStdout: "350\n" },
    { id: "h2", stdin: "7 8\n", expectedStdout: "15\n" },
  ],
};

const dfProblem: Problem = {
  id: "py-df-clean",
  track: "python",
  moduleId: "py-m3",
  title: "Clean DataFrame",
  difficulty: "medium",
  tags: ["pandas"],
  timeLimitMs: 2000,
  statementMd: "Clean missing values without mutating caller input.",
  starterCode: "def clean(df):\n    return df\n",
  pythonConfig: {
    gradingMode: "function_harness",
    requiredPackages: ["numpy", "pandas"],
    entryFunction: "clean",
    floatTolerance: 1e-6,
    orderSensitive: true,
    harnessCode: "__result__ = clean(df)",
  },
  sampleCases: [
    {
      id: "df-s1",
      inputFiles: { "input.csv": "x,y\n1,NaN\n2,4.0\n" },
      expectedJson: {
        __type__: "dataframe",
        columns: ["x", "y"],
        rows: [
          [1, "__NaN__"],
          [2, 4.0],
        ],
      },
    },
  ],
  hiddenCases: [
    {
      id: "df-h1",
      inputFiles: { "input.csv": "x,y\n10,20\n" },
      expectedJson: {
        __type__: "dataframe",
        columns: ["x", "y"],
        rows: [[10, 20]],
      },
    },
  ],
};

describe("python-worker core (runPythonJudgeRequest & script builders)", () => {
  it("builds stdin_stdout script with isolated globals and StringIO redirection", () => {
    const script = buildStdinStdoutScript("print(input())", "hello\n");
    expect(script).toContain("io.StringIO");
    expect(script).toContain("sys.stdin");
    expect(script).toContain("sys.stdout");
    expect(script).toContain("exec(");
  });

  it("builds function_harness script using df.copy(deep=True) and __NaN__ serialization", () => {
    const script = buildFunctionHarnessScript("def clean(df):\n  df['x'] = 999\n  return df", {
      entryFunction: "clean",
      harnessCode: "__result__ = clean(df)",
      inputFilePaths: ["input.csv"],
    });
    expect(script).toContain(".copy(deep=True)");
    expect(script).toContain("__NaN__");
    expect(script).toContain('"dataframe"');
    expect(script).toContain('"ndarray"');
  });

  it("protects input DataFrame via df.copy(deep=True), handles __NaN__ serialization, and redacts hidden WA details", async () => {
    const events: PythonJudgeEvent[] = [];
    let callCount = 0;

    // 1. Test DataFrame mutation protection + __NaN__ matching
    const mock1 = makeMockPyodide(async (script) => {
      callCount++;
      expect(script).toContain(".copy(deep=True)");
      return JSON.stringify({
        __type__: "dataframe",
        columns: ["x", "y"],
        rows: [
          [1, "__NaN__"],
          [2, 4.0],
        ],
      });
    });

    const mutRes = await runPythonJudgeRequest(
      mock1.engine,
      {
        problem: dfProblem,
        code: "def clean(df):\n  df['x'] = 999\n  return expected_stub(df)",
        mode: "sample",
      },
      (e) => events.push(e),
    );

    expect(mutRes.verdict).toBe("AC");
    expect(mutRes.passedCount).toBe(1);
    expect(JSON.stringify(mutRes.caseDetails[0].expectedJson)).not.toContain("999");
    expect(mock1.loadedPackages).toEqual(["numpy", "pandas"]);
    expect(events.some((e) => e.type === "STATUS" && e.status.message.includes("numpy, pandas"))).toBe(true);
    expect(events.some((e) => e.type === "STATUS" && e.status.phase === "ready")).toBe(true);
    expect(events.some((e) => e.type === "CASE_EXEC_START" && e.caseIndex === 0)).toBe(true);
    expect(callCount).toBe(1);

    // 2. Test hidden-case redaction on WA during submit (stdin_stdout)
    let runIdx = 0;
    const mock2 = makeMockPyodide(async () => {
      runIdx++;
      return runIdx === 1 ? "5\n" : "999\n";
    });

    const waRes = await runPythonJudgeRequest(mock2.engine, {
      problem: samplePlusHiddenProblem,
      code: "print(5)",
      mode: "submit",
    });

    expect(waRes.verdict).toBe("WA");
    expect(waRes.failedTestIndex).toBe(2);
    expect(waRes.passedCount).toBe(1);
    expect(waRes.totalCount).toBe(3);
    // Fail-fast: case 3 (index 2) must never run
    expect(mock2.executedScripts).toHaveLength(2);
    expect(waRes.caseDetails).toHaveLength(2);
    // Sample case details are visible
    expect(waRes.caseDetails[0].isHidden).toBe(false);
    expect(waRes.caseDetails[0].actualStdout).toBe("5\n");
    // Hidden case details are completely redacted
    expect(waRes.caseDetails[1].isHidden).toBe(true);
    expect(waRes.caseDetails[1].stdin).toBeUndefined();
    expect(waRes.caseDetails[1].expectedStdout).toBeUndefined();
    expect(waRes.caseDetails[1].actualStdout).toBeUndefined();
    expect(waRes.caseDetails[1].expectedJson).toBeUndefined();
    expect(waRes.caseDetails[1].actualJson).toBeUndefined();
    expect(waRes.structuralHint).toBeUndefined();
  });

  it("keeps safe structuralHint on hidden DataFrame column mismatch while redacting expectedJson/actualJson", async () => {
    let idx = 0;
    const mock = makeMockPyodide(async () => {
      idx++;
      if (idx === 1) {
        return JSON.stringify({
          __type__: "dataframe",
          columns: ["x", "y"],
          rows: [
            [1, "__NaN__"],
            [2, 4.0],
          ],
        });
      }
      return JSON.stringify({
        __type__: "dataframe",
        columns: ["x", "wrong_col"],
        rows: [[10, 20]],
      });
    });

    const res = await runPythonJudgeRequest(mock.engine, {
      problem: dfProblem,
      code: "def clean(df): return df",
      mode: "submit",
    });

    expect(res.verdict).toBe("WA");
    expect(res.failedTestIndex).toBe(2);
    expect(res.caseDetails[1].isHidden).toBe(true);
    expect(res.caseDetails[1].expectedJson).toBeUndefined();
    expect(res.caseDetails[1].actualJson).toBeUndefined();
    expect(res.structuralHint).toContain("columns");
  });

  it("writes inputFiles to MEMFS before each test case and unlinks them in finally even on RE", async () => {
    const seenInFs: boolean[] = [];
    const mock = makeMockPyodide(async (_code, fs) => {
      seenInFs.push(fs.has("input.csv"));
      throw new Error("ZeroDivisionError: division by zero");
    });

    const res = await runPythonJudgeRequest(mock.engine, {
      problem: dfProblem,
      code: "1/0",
      mode: "submit",
    });

    expect(res.verdict).toBe("RE");
    expect(res.failedTestIndex).toBe(1);
    expect(res.errorMessage).toContain("ZeroDivisionError");
    expect(seenInFs).toEqual([true]);
    expect(mock.writtenHistory).toEqual(["input.csv"]);
    expect(mock.unlinkedHistory).toEqual(["input.csv"]);
    expect(mock.fs.size).toBe(0);
    // Fail-fast: hidden case never ran
    expect(mock.executedScripts).toHaveLength(1);
  });
});

describe("JudgeWorkerManager (TLE timer, terminate & auto-respawn)", () => {
  let manager: JudgeWorkerManager | null = null;

  afterEach(() => {
    manager?.dispose();
    manager = null;
  });

  it("does not trigger TLE during slow WASM boot, terminates hung worker after CASE_EXEC_START, and respawns for next AC run", async () => {
    const spawnedWorkers: FakeWorker[] = [];
    const factory: WorkerFactory = () => {
      const w = new FakeWorker((rawMsg, worker) => {
        const msg = rawMsg as { type: string; requestId: string; payload?: JudgeRequest };
        if (msg.type === "RUN" && msg.payload) {
          const code = msg.payload.code;
          // Simulate slow WASM cold boot (120ms > timeLimitMs 60ms) BEFORE CASE_EXEC_START
          setTimeout(() => {
            worker.emitMessage({
              type: "STATUS",
              status: { track: "python", phase: "loading", message: "Đang nạp Python runtime..." },
            });
          }, 10);
          setTimeout(() => {
            worker.emitMessage({
              type: "STATUS",
              status: { track: "python", phase: "ready", message: "Sẵn sàng" },
            });
            worker.emitMessage({
              type: "CASE_EXEC_START",
              requestId: msg.requestId,
              caseIndex: 0,
            });
            if (code.includes("while True")) {
              // Hang forever — never emit RESULT
              return;
            }
            // Fast execution (10ms < timeLimitMs 60ms)
            setTimeout(() => {
              const result: JudgeResult = {
                verdict: "AC",
                runtimeMs: 10,
                passedCount: 1,
                totalCount: 1,
                caseDetails: [
                  {
                    caseId: "s1",
                    index: 0,
                    isHidden: false,
                    passed: true,
                    runtimeMs: 10,
                    actualStdout: "42\n",
                    expectedStdout: "42\n",
                  },
                ],
              };
              worker.emitMessage({
                type: "RESULT",
                requestId: msg.requestId,
                result,
              });
            }, 10);
          }, 120);
        }
      });
      spawnedWorkers.push(w);
      return w;
    };

    const slowBootProblem: Problem = {
      ...samplePlusHiddenProblem,
      timeLimitMs: 60,
      sampleCases: [{ id: "s1", stdin: "", expectedStdout: "42\n" }],
      hiddenCases: [],
    };

    manager = new JudgeWorkerManager(factory);
    const statuses: RuntimeStatus[] = [];
    const unsub = manager.subscribeStatus((s) => statuses.push(s));

    // 1. Slow boot (120ms) + fast run (10ms) with 60ms limit -> AC (no false TLE)
    const fastRes = await manager.run({
      problem: slowBootProblem,
      code: "print(42)",
      mode: "sample",
    });
    expect(fastRes.verdict).toBe("AC");
    expect(spawnedWorkers).toHaveLength(1);
    expect(spawnedWorkers[0].terminated).toBe(false);

    // 2. Hung code after CASE_EXEC_START -> TLE + worker.terminate() + auto-respawn
    const tleRes = await manager.run({
      problem: slowBootProblem,
      code: "while True: pass",
      mode: "sample",
    });
    expect(tleRes.verdict).toBe("TLE");
    expect(tleRes.failedTestIndex).toBe(1);
    expect(spawnedWorkers[0].terminated).toBe(true);
    expect(spawnedWorkers.length).toBeGreaterThanOrEqual(2);
    expect(spawnedWorkers[1].terminated).toBe(false);

    // 3. Next run uses respawned worker and succeeds with AC
    const nextRes = await manager.run({
      problem: slowBootProblem,
      code: "print(42)",
      mode: "sample",
    });
    expect(nextRes.verdict).toBe("AC");
    expect(statuses.some((s) => s.phase === "loading")).toBe(true);
    expect(statuses.some((s) => s.phase === "ready")).toBe(true);

    unsub();
  });

  it("supports preload() and getJudgeManager() singleton", async () => {
    const preloadCalls: string[][] = [];
    const factory: WorkerFactory = () =>
      new FakeWorker((rawMsg, worker) => {
        const msg = rawMsg as { type: string; requestId: string; packages?: string[] };
        if (msg.type === "PRELOAD") {
          preloadCalls.push(msg.packages ?? []);
          worker.emitMessage({
            type: "STATUS",
            status: { track: "python", phase: "ready", message: "Sẵn sàng" },
          });
          worker.emitMessage({ type: "PRELOAD_DONE", requestId: msg.requestId });
        }
      });

    manager = new JudgeWorkerManager(factory);
    await manager.preload("python", ["numpy", "pandas"]);
    expect(preloadCalls).toEqual([["numpy", "pandas"]]);

    const s1 = getJudgeManager();
    const s2 = getJudgeManager();
    expect(s1).toBe(s2);
  });
});
