import type { JudgeRequest, JudgeResult, CaseRunDetail, RuntimeStatus } from "@/types/judge";
import { compareStdout, compareStructuredResult } from "./comparators";

export const PYODIDE_CDN_URL = "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.mjs";
export const PYODIDE_INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/";

export interface PyodideFS {
  writeFile(path: string, data: string | Uint8Array): void;
  unlink(path: string): void;
  mkdirTree?(path: string): void;
}

export interface PyodideLike {
  FS: PyodideFS;
  loadPackage(packages: string | string[]): Promise<void>;
  runPythonAsync(code: string, options?: { globals?: unknown }): Promise<unknown>;
}

export type PythonJudgeEvent =
  | { type: "STATUS"; status: RuntimeStatus }
  | { type: "CASE_EXEC_START"; caseIndex: number };

export type WorkerInMessage =
  | { type: "PRELOAD"; requestId: string; packages?: ("numpy" | "pandas")[] }
  | { type: "RUN"; requestId: string; payload: JudgeRequest };

export type WorkerOutMessage =
  | { type: "STATUS"; status: RuntimeStatus }
  | { type: "PRELOAD_DONE"; requestId: string; error?: string }
  | { type: "CASE_EXEC_START"; requestId: string; caseIndex: number }
  | { type: "RESULT"; requestId: string; result: JudgeResult }
  | { type: "ERROR"; requestId: string; error: string };

export interface FunctionHarnessOptions {
  entryFunction?: string;
  harnessCode?: string;
  stdin?: string;
  inputFilePaths?: string[];
}

export function buildStdinStdoutScript(userCode: string, stdinText: string): string {
  const codeLit = JSON.stringify(userCode);
  const stdinLit = JSON.stringify(stdinText);
  return `
import io as _io
import sys as _sys

_prev_stdin = _sys.stdin
_prev_stdout = _sys.stdout
_out_buf = _io.StringIO()
_sys.stdin = _io.StringIO(${stdinLit})
_sys.stdout = _out_buf
_ns = {"__name__": "__main__"}
try:
    exec(compile(${codeLit}, "<solution>", "exec"), _ns)
finally:
    _sys.stdin = _prev_stdin
    _sys.stdout = _prev_stdout
_out_buf.getvalue()
`.trim();
}

export function buildFunctionHarnessScript(
  userCode: string,
  opts: FunctionHarnessOptions = {},
): string {
  const codeLit = JSON.stringify(userCode);
  const entryLit = JSON.stringify(opts.entryFunction ?? "");
  const harnessLit = JSON.stringify(opts.harnessCode ?? "");
  const stdinLit = JSON.stringify(opts.stdin ?? "");
  const filesLit = JSON.stringify(opts.inputFilePaths ?? []);

  return `
import json as _json
import math as _math

try:
    import numpy as _np
except Exception:
    _np = None

try:
    import pandas as _pd
except Exception:
    _pd = None

def _is_missing_val(v):
    if v is None:
        return False
    if isinstance(v, float) and _math.isnan(v):
        return True
    if _np is not None and isinstance(v, _np.floating) and _np.isnan(v):
        return True
    if _pd is not None:
        try:
            if v is _pd.NaT or v is _pd.NA:
                return True
            if not isinstance(v, (list, tuple, dict, set)) and bool(_pd.isna(v)):
                return True
        except Exception:
            pass
    return False

def _clean_val(v):
    if v is None:
        return None
    if _is_missing_val(v):
        return "__NaN__"
    if _np is not None:
        if isinstance(v, _np.bool_):
            return bool(v)
        if isinstance(v, _np.integer):
            return int(v)
        if isinstance(v, _np.floating):
            return float(v)
    if isinstance(v, (list, tuple)):
        return [_clean_val(x) for x in v]
    if isinstance(v, dict):
        return {str(k): _clean_val(val) for k, val in v.items()}
    return v

def _serialize_result(val):
    if _pd is not None and isinstance(val, _pd.DataFrame):
        return {
            "__type__": "dataframe",
            "columns": [str(c) for c in val.columns.tolist()],
            "rows": [[_clean_val(cell) for cell in row] for row in val.values.tolist()],
        }
    if _np is not None and isinstance(val, _np.ndarray):
        return {
            "__type__": "ndarray",
            "shape": [int(d) for d in val.shape],
            "data": [_clean_val(x) for x in val.flatten().tolist()],
        }
    return _clean_val(val)

def _clone_arg(arg):
    if _pd is not None and isinstance(arg, _pd.DataFrame):
        return arg.copy(deep=True)
    if _np is not None and isinstance(arg, _np.ndarray):
        return arg.copy()
    return arg

def _wrap_entry(fn):
    def _wrapped(*args, **kwargs):
        safe_args = tuple(_clone_arg(a) for a in args)
        safe_kwargs = {k: _clone_arg(v) for k, v in kwargs.items()}
        return fn(*safe_args, **safe_kwargs)
    return _wrapped

_ns = {"__name__": "__main__"}
if _np is not None:
    _ns["np"] = _np
if _pd is not None:
    _ns["pd"] = _pd

_input_files = ${filesLit}
_csv_files = [p for p in _input_files if p.endswith(".csv")]
if _pd is not None and _csv_files:
    _ns["df"] = _pd.read_csv(_csv_files[0]).copy(deep=True)

exec(compile(${codeLit}, "<solution>", "exec"), _ns)

_entry_name = ${entryLit}
if _entry_name and _entry_name in _ns and callable(_ns[_entry_name]):
    _ns[_entry_name] = _wrap_entry(_ns[_entry_name])

_harness_code = ${harnessLit}
_stdin_text = ${stdinLit}

if _harness_code:
    exec(compile(_harness_code, "<harness>", "exec"), _ns)
    _raw_result = _ns.get("__result__", _ns.get("result"))
elif _entry_name and _entry_name in _ns and callable(_ns[_entry_name]):
    _fn = _ns[_entry_name]
    if _stdin_text.strip():
        _parsed = _json.loads(_stdin_text)
        if isinstance(_parsed, list):
            _raw_result = _fn(*_parsed)
        elif isinstance(_parsed, dict):
            _raw_result = _fn(**_parsed)
        else:
            _raw_result = _fn(_parsed)
    elif "df" in _ns:
        _raw_result = _fn(_ns["df"].copy(deep=True))
    else:
        _raw_result = _fn()
else:
    _raw_result = _ns.get("__result__", _ns.get("result"))

_json.dumps(_serialize_result(_raw_result))
`.trim();
}

const SAFE_STRUCTURAL_HINT_PATTERNS: RegExp[] = [
  /expected DataFrame columns/i,
  /expected shape \(/i,
  /expected \d+ rows, got \d+/i,
  /expected \d+ elements, got \d+/i,
  /expected length \d+, got \d+/i,
  /expected keys \[/i,
  /expected a (DataFrame|non-DataFrame|ndarray|non-ndarray)/i,
  /has \d+ cells, expected \d+/i,
];

function sanitizeHiddenStructuralHint(hint?: string): string | undefined {
  if (!hint) return undefined;
  return SAFE_STRUCTURAL_HINT_PATTERNS.some((re) => re.test(hint)) ? hint : undefined;
}

function cloneJson<T>(value: T): T {
  if (value === undefined) return value;
  try {
    return structuredClone(value);
  } catch {
    return JSON.parse(JSON.stringify(value)) as T;
  }
}

function writeInputFiles(fs: PyodideFS, inputFiles?: Record<string, string>): string[] {
  const written: string[] = [];
  if (!inputFiles) return written;
  for (const [filePath, content] of Object.entries(inputFiles)) {
    const slashIdx = filePath.lastIndexOf("/");
    if (slashIdx > 0 && typeof fs.mkdirTree === "function") {
      fs.mkdirTree(filePath.slice(0, slashIdx));
    }
    fs.writeFile(filePath, content);
    written.push(filePath);
  }
  return written;
}

function cleanupInputFiles(fs: PyodideFS, paths: string[]): void {
  for (const filePath of paths) {
    try {
      fs.unlink(filePath);
    } catch {
      // Ignore cleanup errors if user code already removed the file
    }
  }
}

export async function runPythonJudgeRequest(
  engine: PyodideLike,
  req: JudgeRequest,
  onEvent?: (event: PythonJudgeEvent) => void,
  loadedPackages?: Set<string>,
): Promise<JudgeResult> {
  const cfg = req.problem.pythonConfig;
  const requiredPackages = cfg?.requiredPackages ?? [];
  const missingPackages = loadedPackages
    ? requiredPackages.filter((pkg) => !loadedPackages.has(pkg))
    : requiredPackages;

  if (missingPackages.length > 0) {
    onEvent?.({
      type: "STATUS",
      status: {
        track: "python",
        phase: "loading",
        message: `Đang nạp ${missingPackages.join(", ")}...`,
      },
    });
    await engine.loadPackage(missingPackages);
    if (loadedPackages) {
      for (const pkg of missingPackages) loadedPackages.add(pkg);
    }
    onEvent?.({
      type: "STATUS",
      status: {
        track: "python",
        phase: "ready",
        message: "Sẵn sàng",
      },
    });
  }

  const sampleCount = req.problem.sampleCases.length;
  const cases =
    req.mode === "sample"
      ? req.problem.sampleCases
      : [...req.problem.sampleCases, ...req.problem.hiddenCases];
  const totalCount = cases.length;
  const gradingMode = cfg?.gradingMode ?? "stdin_stdout";

  const caseDetails: CaseRunDetail[] = [];
  let passedCount = 0;
  let totalRuntimeMs = 0;

  for (let i = 0; i < cases.length; i++) {
    const tc = cases[i];
    const isHidden = req.mode === "submit" && i >= sampleCount;
    const writtenPaths = writeInputFiles(engine.FS, tc.inputFiles);
    const start = performance.now();

    try {
      onEvent?.({ type: "CASE_EXEC_START", caseIndex: i });

      const script =
        gradingMode === "function_harness"
          ? buildFunctionHarnessScript(req.code, {
              entryFunction: cfg?.entryFunction,
              harnessCode: cfg?.harnessCode,
              stdin: tc.stdin,
              inputFilePaths: writtenPaths,
            })
          : buildStdinStdoutScript(req.code, tc.stdin ?? "");

      const rawOutput = await engine.runPythonAsync(script);
      const caseRuntimeMs = Math.max(0, Math.round(performance.now() - start));
      totalRuntimeMs += caseRuntimeMs;

      if (gradingMode === "stdin_stdout") {
        const actualStdout = String(rawOutput ?? "");
        const expectedStdout = tc.expectedStdout ?? "";
        const cmp = compareStdout(actualStdout, expectedStdout, {
          floatTolerance: cfg?.floatTolerance,
        });

        if (cmp.matched) {
          passedCount++;
          caseDetails.push(
            isHidden
              ? {
                  caseId: tc.id,
                  index: i,
                  isHidden: true,
                  passed: true,
                  runtimeMs: caseRuntimeMs,
                }
              : {
                  caseId: tc.id,
                  index: i,
                  isHidden: false,
                  passed: true,
                  runtimeMs: caseRuntimeMs,
                  stdin: tc.stdin,
                  expectedStdout,
                  actualStdout,
                },
          );
        } else {
          caseDetails.push(
            isHidden
              ? {
                  caseId: tc.id,
                  index: i,
                  isHidden: true,
                  passed: false,
                  runtimeMs: caseRuntimeMs,
                }
              : {
                  caseId: tc.id,
                  index: i,
                  isHidden: false,
                  passed: false,
                  runtimeMs: caseRuntimeMs,
                  stdin: tc.stdin,
                  expectedStdout,
                  actualStdout,
                },
          );
          return {
            verdict: "WA",
            runtimeMs: totalRuntimeMs,
            passedCount,
            totalCount,
            failedTestIndex: i + 1,
            structuralHint: isHidden ? undefined : cmp.diffHint,
            caseDetails,
          };
        }
      } else {
        const actualJson =
          typeof rawOutput === "string" ? (JSON.parse(rawOutput) as unknown) : rawOutput;
        const expectedJson = cloneJson(tc.expectedJson);
        const cmp = compareStructuredResult(actualJson, expectedJson, {
          floatTolerance: cfg?.floatTolerance,
          orderSensitive: cfg?.orderSensitive,
        });

        if (cmp.matched) {
          passedCount++;
          caseDetails.push(
            isHidden
              ? {
                  caseId: tc.id,
                  index: i,
                  isHidden: true,
                  passed: true,
                  runtimeMs: caseRuntimeMs,
                }
              : {
                  caseId: tc.id,
                  index: i,
                  isHidden: false,
                  passed: true,
                  runtimeMs: caseRuntimeMs,
                  stdin: tc.stdin,
                  expectedJson,
                  actualJson,
                },
          );
        } else {
          caseDetails.push(
            isHidden
              ? {
                  caseId: tc.id,
                  index: i,
                  isHidden: true,
                  passed: false,
                  runtimeMs: caseRuntimeMs,
                }
              : {
                  caseId: tc.id,
                  index: i,
                  isHidden: false,
                  passed: false,
                  runtimeMs: caseRuntimeMs,
                  stdin: tc.stdin,
                  expectedJson,
                  actualJson,
                },
          );
          return {
            verdict: "WA",
            runtimeMs: totalRuntimeMs,
            passedCount,
            totalCount,
            failedTestIndex: i + 1,
            structuralHint: isHidden
              ? sanitizeHiddenStructuralHint(cmp.structuralHint)
              : cmp.structuralHint,
            caseDetails,
          };
        }
      }
    } catch (err) {
      const caseRuntimeMs = Math.max(0, Math.round(performance.now() - start));
      totalRuntimeMs += caseRuntimeMs;
      const errorMessage = err instanceof Error ? err.message : String(err);

      caseDetails.push(
        isHidden
          ? {
              caseId: tc.id,
              index: i,
              isHidden: true,
              passed: false,
              runtimeMs: caseRuntimeMs,
              errorMessage,
            }
          : {
              caseId: tc.id,
              index: i,
              isHidden: false,
              passed: false,
              runtimeMs: caseRuntimeMs,
              stdin: tc.stdin,
              expectedStdout: tc.expectedStdout,
              expectedJson: cloneJson(tc.expectedJson),
              errorMessage,
            },
      );

      return {
        verdict: "RE",
        runtimeMs: totalRuntimeMs,
        passedCount,
        totalCount,
        failedTestIndex: i + 1,
        errorMessage,
        caseDetails,
      };
    } finally {
      cleanupInputFiles(engine.FS, writtenPaths);
    }
  }

  return {
    verdict: "AC",
    runtimeMs: totalRuntimeMs,
    passedCount,
    totalCount,
    caseDetails,
  };
}

// ------------------------------------------------ Browser Web Worker Entrypoint

interface WorkerGlobalLike {
  postMessage(message: WorkerOutMessage): void;
  addEventListener(type: "message", listener: (ev: { data: WorkerInMessage }) => void): void;
}

function isDedicatedWorkerEnv(): boolean {
  const g = typeof self !== "undefined" ? (self as unknown as Record<string, unknown>) : undefined;
  if (!g) return false;
  const wgs = g.WorkerGlobalScope;
  return (
    typeof wgs === "function" &&
    self instanceof (wgs as new () => unknown) &&
    typeof g.postMessage === "function"
  );
}

if (isDedicatedWorkerEnv()) {
  const workerSelf = self as unknown as WorkerGlobalLike;
  let pyodidePromise: Promise<PyodideLike> | null = null;
  const loadedPackages = new Set<string>();

  const post = (msg: WorkerOutMessage): void => {
    workerSelf.postMessage(msg);
  };

  const ensurePyodide = async (): Promise<PyodideLike> => {
    if (!pyodidePromise) {
      pyodidePromise = (async () => {
        post({
          type: "STATUS",
          status: {
            track: "python",
            phase: "loading",
            message: "Đang nạp Python runtime...",
          },
        });
        const mod = (await import(/* webpackIgnore: true */ PYODIDE_CDN_URL)) as {
          loadPyodide: (opts: { indexURL: string }) => Promise<PyodideLike>;
        };
        const instance = await mod.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
        post({
          type: "STATUS",
          status: {
            track: "python",
            phase: "ready",
            message: "Sẵn sàng",
          },
        });
        return instance;
      })().catch((err) => {
        pyodidePromise = null;
        post({
          type: "STATUS",
          status: {
            track: "python",
            phase: "error",
            message: err instanceof Error ? err.message : String(err),
          },
        });
        throw err;
      });
    }
    return pyodidePromise;
  };

  workerSelf.addEventListener("message", async (ev) => {
    const msg = ev.data;
    if (!msg || typeof msg !== "object") return;

    if (msg.type === "PRELOAD") {
      try {
        const pyodide = await ensurePyodide();
        const pkgs = (msg.packages ?? []).filter((p) => !loadedPackages.has(p));
        if (pkgs.length > 0) {
          post({
            type: "STATUS",
            status: {
              track: "python",
              phase: "loading",
              message: `Đang nạp ${pkgs.join(", ")}...`,
            },
          });
          await pyodide.loadPackage(pkgs);
          for (const p of pkgs) loadedPackages.add(p);
          post({
            type: "STATUS",
            status: {
              track: "python",
              phase: "ready",
              message: "Sẵn sàng",
            },
          });
        }
        post({ type: "PRELOAD_DONE", requestId: msg.requestId });
      } catch (err) {
        post({
          type: "PRELOAD_DONE",
          requestId: msg.requestId,
          error: err instanceof Error ? err.message : String(err),
        });
      }
      return;
    }

    if (msg.type === "RUN") {
      try {
        const pyodide = await ensurePyodide();
        const result = await runPythonJudgeRequest(
          pyodide,
          msg.payload,
          (event) => {
            if (event.type === "STATUS") {
              post({ type: "STATUS", status: event.status });
            } else if (event.type === "CASE_EXEC_START") {
              post({
                type: "CASE_EXEC_START",
                requestId: msg.requestId,
                caseIndex: event.caseIndex,
              });
            }
          },
          loadedPackages,
        );
        post({ type: "RESULT", requestId: msg.requestId, result });
      } catch (err) {
        post({
          type: "ERROR",
          requestId: msg.requestId,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  });
}
