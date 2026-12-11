import type { JudgeRequest, JudgeResult, RuntimeStatus } from "@/types/judge";
import type { WorkerInMessage, WorkerOutMessage } from "./python-worker";

export type JudgeTrack = "python" | "sql";

export interface WorkerLike {
  postMessage(message: unknown): void;
  terminate(): void;
  addEventListener(type: "message", listener: (ev: { data: unknown }) => void): void;
  removeEventListener(type: "message", listener: (ev: { data: unknown }) => void): void;
  addEventListener(type: "error", listener: (ev: { message?: string; error?: unknown }) => void): void;
  removeEventListener(type: "error", listener: (ev: { message?: string; error?: unknown }) => void): void;
}

export type WorkerFactory = (track: JudgeTrack) => WorkerLike;

const defaultWorkerFactory: WorkerFactory = (track) => {
  if (track === "python") {
    return new Worker(new URL("./python-worker.ts", import.meta.url), {
      type: "module",
    }) as unknown as WorkerLike;
  }
  if (track === "sql") {
    return new Worker(new URL("./sql-worker.ts", import.meta.url), {
      type: "module",
    }) as unknown as WorkerLike;
  }
  throw new Error(`Worker for track "${track}" is not implemented yet`);
};

interface ActiveRun {
  requestId: string;
  req: JudgeRequest;
  currentCaseIndex: number;
  timer: ReturnType<typeof setTimeout> | null;
  resolve: (result: JudgeResult) => void;
  reject: (err: Error) => void;
}

interface PendingPreload {
  requestId: string;
  track: JudgeTrack;
  resolve: () => void;
  reject: (err: Error) => void;
}

interface ManagedWorker {
  worker: WorkerLike;
  onMessage: (ev: { data: unknown }) => void;
  onError: (ev: { message?: string; error?: unknown }) => void;
}

export class JudgeWorkerManager {
  private readonly factory: WorkerFactory;
  private readonly workers = new Map<JudgeTrack, ManagedWorker>();
  private readonly statusListeners = new Set<(s: RuntimeStatus) => void>();
  private readonly lastStatus = new Map<JudgeTrack, RuntimeStatus>();
  private readonly activeRuns = new Map<JudgeTrack, ActiveRun>();
  private readonly pendingPreloads = new Map<string, PendingPreload>();
  private readonly trackQueues = new Map<JudgeTrack, Promise<unknown>>();
  private requestCounter = 0;
  private disposed = false;

  constructor(factory?: WorkerFactory) {
    this.factory = factory ?? defaultWorkerFactory;
  }

  subscribeStatus(cb: (s: RuntimeStatus) => void): () => void {
    this.statusListeners.add(cb);
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  getStatus(track: JudgeTrack): RuntimeStatus | undefined {
    return this.lastStatus.get(track);
  }

  preload(track: JudgeTrack, packages?: ("numpy" | "pandas")[]): Promise<void> {
    if (this.disposed) {
      return Promise.reject(new Error("JudgeWorkerManager has been disposed"));
    }
    const managed = this.ensureWorker(track);
    const requestId = this.nextRequestId("preload");

    return new Promise<void>((resolve, reject) => {
      this.pendingPreloads.set(requestId, { requestId, track, resolve, reject });
      const msg: WorkerInMessage = {
        type: "PRELOAD",
        requestId,
        packages,
      };
      managed.worker.postMessage(msg);
    });
  }

  run(req: JudgeRequest): Promise<JudgeResult> {
    if (this.disposed) {
      return Promise.reject(new Error("JudgeWorkerManager has been disposed"));
    }
    const track = req.problem.track;
    const prev = this.trackQueues.get(track) ?? Promise.resolve();
    const next = prev.catch(() => undefined).then(() => this.executeRun(req));
    this.trackQueues.set(track, next);
    return next;
  }

  dispose(): void {
    this.disposed = true;

    for (const active of this.activeRuns.values()) {
      if (active.timer !== null) {
        clearTimeout(active.timer);
      }
      active.reject(new Error("JudgeWorkerManager disposed"));
    }
    this.activeRuns.clear();

    for (const pending of this.pendingPreloads.values()) {
      pending.reject(new Error("JudgeWorkerManager disposed"));
    }
    this.pendingPreloads.clear();

    for (const [track, managed] of this.workers.entries()) {
      this.teardownWorker(track, managed);
    }
    this.workers.clear();
    this.lastStatus.clear();
    this.statusListeners.clear();
  }

  private executeRun(req: JudgeRequest): Promise<JudgeResult> {
    if (this.disposed) {
      return Promise.reject(new Error("JudgeWorkerManager has been disposed"));
    }

    const track = req.problem.track;
    const managed = this.ensureWorker(track);
    const requestId = this.nextRequestId("run");

    return new Promise<JudgeResult>((resolve, reject) => {
      const active: ActiveRun = {
        requestId,
        req,
        currentCaseIndex: 0,
        timer: null,
        resolve,
        reject,
      };
      this.activeRuns.set(track, active);

      const msg: WorkerInMessage = {
        type: "RUN",
        requestId,
        payload: req,
      };
      managed.worker.postMessage(msg);
    });
  }

  private ensureWorker(track: JudgeTrack): ManagedWorker {
    const existing = this.workers.get(track);
    if (existing) return existing;
    return this.spawnWorker(track);
  }

  private spawnWorker(track: JudgeTrack): ManagedWorker {
    this.lastStatus.delete(track);
    const worker = this.factory(track);

    const onMessage = (ev: { data: unknown }) => {
      const msg = ev.data as WorkerOutMessage | undefined;
      if (!msg || typeof msg !== "object") return;

      if (msg.type === "STATUS") {
        this.emitStatus(msg.status);
        return;
      }

      if (msg.type === "PRELOAD_DONE") {
        const pending = this.pendingPreloads.get(msg.requestId);
        if (!pending) return;
        this.pendingPreloads.delete(msg.requestId);
        if (msg.error) {
          pending.reject(new Error(msg.error));
        } else {
          pending.resolve();
        }
        return;
      }

      const active = this.activeRuns.get(track);
      if (!active || !("requestId" in msg) || msg.requestId !== active.requestId) {
        return;
      }

      if (msg.type === "CASE_EXEC_START") {
        // Start TLE timer ONLY after CASE_EXEC_START so cold WASM boot is never penalized.
        if (active.timer !== null) {
          clearTimeout(active.timer);
        }
        active.currentCaseIndex = msg.caseIndex;
        const limitMs = active.req.problem.timeLimitMs;
        active.timer = setTimeout(() => {
          this.handleTimeout(track, active);
        }, limitMs);
        return;
      }

      if (msg.type === "RESULT") {
        if (active.timer !== null) {
          clearTimeout(active.timer);
          active.timer = null;
        }
        this.activeRuns.delete(track);
        active.resolve(msg.result);
        return;
      }

      if (msg.type === "ERROR") {
        if (active.timer !== null) {
          clearTimeout(active.timer);
          active.timer = null;
        }
        this.activeRuns.delete(track);
        active.resolve({
          verdict: "RE",
          runtimeMs: 0,
          passedCount: active.currentCaseIndex,
          totalCount: this.getTotalCount(active.req),
          failedTestIndex: active.currentCaseIndex + 1,
          errorMessage: msg.error,
          caseDetails: [],
        });
      }
    };

    const onError = (ev: { message?: string; error?: unknown }) => {
      const errText =
        ev.message ||
        (ev.error instanceof Error ? ev.error.message : String(ev.error ?? "Worker error"));

      this.emitStatus({
        track,
        phase: "error",
        message: errText,
      });

      this.rejectTrackPreloads(track, new Error(errText));

      const active = this.activeRuns.get(track);
      if (active) {
        if (active.timer !== null) {
          clearTimeout(active.timer);
          active.timer = null;
        }
        this.activeRuns.delete(track);
        active.resolve({
          verdict: "RE",
          runtimeMs: 0,
          passedCount: active.currentCaseIndex,
          totalCount: this.getTotalCount(active.req),
          failedTestIndex: active.currentCaseIndex + 1,
          errorMessage: errText,
          caseDetails: [],
        });
      }

      const currentWorker = this.workers.get(track);
      if (currentWorker && currentWorker.worker === worker) {
        this.teardownWorker(track, currentWorker);
        if (!this.disposed) {
          this.spawnWorker(track);
        }
      }
    };

    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onError);

    const managed: ManagedWorker = { worker, onMessage, onError };
    this.workers.set(track, managed);
    return managed;
  }

  private handleTimeout(track: JudgeTrack, active: ActiveRun): void {
    const current = this.activeRuns.get(track);
    if (!current || current.requestId !== active.requestId) return;

    if (active.timer !== null) {
      clearTimeout(active.timer);
      active.timer = null;
    }
    this.activeRuns.delete(track);

    const timeoutMessage = `Time Limit Exceeded (${active.req.problem.timeLimitMs}ms)`;
    this.rejectTrackPreloads(track, new Error(timeoutMessage));

    const managed = this.workers.get(track);
    if (managed) {
      this.teardownWorker(track, managed);
    }

    // Respawn a clean worker in the background so the next run() succeeds immediately.
    if (!this.disposed) {
      this.spawnWorker(track);
    }

    active.resolve({
      verdict: "TLE",
      runtimeMs: active.req.problem.timeLimitMs,
      passedCount: active.currentCaseIndex,
      totalCount: this.getTotalCount(active.req),
      failedTestIndex: active.currentCaseIndex + 1,
      errorMessage: timeoutMessage,
      caseDetails: [],
    });
  }

  private rejectTrackPreloads(track: JudgeTrack, err: Error): void {
    for (const [id, pending] of this.pendingPreloads.entries()) {
      if (pending.track === track) {
        this.pendingPreloads.delete(id);
        pending.reject(err);
      }
    }
  }

  private teardownWorker(track: JudgeTrack, managed: ManagedWorker): void {
    managed.worker.removeEventListener("message", managed.onMessage);
    managed.worker.removeEventListener("error", managed.onError);
    managed.worker.terminate();
    if (this.workers.get(track) === managed) {
      this.workers.delete(track);
    }
  }

  private emitStatus(status: RuntimeStatus): void {
    this.lastStatus.set(status.track, status);
    for (const cb of this.statusListeners) {
      cb(status);
    }
  }

  private getTotalCount(req: JudgeRequest): number {
    return req.mode === "sample"
      ? req.problem.sampleCases.length
      : req.problem.sampleCases.length + req.problem.hiddenCases.length;
  }

  private nextRequestId(prefix: string): string {
    this.requestCounter += 1;
    return `${prefix}-${this.requestCounter}`;
  }
}

let singletonManager: JudgeWorkerManager | null = null;

export function getJudgeManager(): JudgeWorkerManager {
  if (!singletonManager) {
    singletonManager = new JudgeWorkerManager();
  }
  return singletonManager;
}
