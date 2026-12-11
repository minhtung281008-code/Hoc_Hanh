import type { JudgeRequest, JudgeResult, CaseRunDetail, RuntimeStatus } from "@/types/judge";
import type { WorkerInMessage, WorkerOutMessage } from "./python-worker";
import { compareTableResult } from "./comparators";

export const SCHEMA_RESET_SQL =
  "DROP SCHEMA IF EXISTS judge_case CASCADE; CREATE SCHEMA judge_case; SET schema 'judge_case';";

export interface ArrowFieldLike {
  name: string;
  type?: { toString(): string } | unknown;
}

export interface ArrowColumnLike {
  get(index: number): unknown;
  length?: number;
}

export interface ArrowTableLike {
  schema: { fields: ReadonlyArray<ArrowFieldLike> };
  numRows?: number;
  getChildAt?(index: number): ArrowColumnLike | null | undefined;
  toArray?(): ArrayLike<Record<string, unknown> | unknown[]>;
}

export interface SqlEngineLike {
  query(sql: string): Promise<ArrowTableLike>;
}

export type SqlWorkerOutbound =
  | { type: "STATUS"; status: RuntimeStatus }
  | { type: "CASE_EXEC_START"; caseIndex: number };

const QUERY_RESULT_FORBIDDEN_RE =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|ATTACH|COPY|PRAGMA)\b/i;

const QUERY_RESULT_ALLOWED_START_RE = /^(?:(?:SELECT|WITH|VALUES|FROM)\b|\()/i;

const MUTATION_CHECK_FORBIDDEN_RE =
  /\b(DROP|ALTER|CREATE|ATTACH|COPY|PRAGMA|DETACH|LOAD|INSTALL|EXPORT|IMPORT)\b/i;

/**
 * Strips SQL comments (-- line comments and /* block comments *\/) and masks
 * single-quoted string literals ('...') and double-quoted identifiers ("...")
 * so downstream keyword and semicolon checks never produce false positives on
 * literals or miss keywords hidden next to comments.
 */
function stripCommentsAndMaskLiterals(sql: string): string {
  const out: string[] = [];
  let i = 0;
  const n = sql.length;

  while (i < n) {
    const ch = sql[i];
    const next = i + 1 < n ? sql[i + 1] : "";

    // Line comment: -- ... \n
    if (ch === "-" && next === "-") {
      i += 2;
      while (i < n && sql[i] !== "\n") {
        i++;
      }
      out.push(" ");
      continue;
    }

    // Block comment: /* ... */ (supports nesting)
    if (ch === "/" && next === "*") {
      i += 2;
      let depth = 1;
      while (i < n && depth > 0) {
        if (sql[i] === "/" && i + 1 < n && sql[i + 1] === "*") {
          depth++;
          i += 2;
        } else if (sql[i] === "*" && i + 1 < n && sql[i + 1] === "/") {
          depth--;
          i += 2;
        } else {
          i++;
        }
      }
      out.push(" ");
      continue;
    }

    // Single-quoted string literal: '...' with '' escape
    if (ch === "'") {
      i++;
      while (i < n) {
        if (sql[i] === "'") {
          if (i + 1 < n && sql[i + 1] === "'") {
            i += 2;
            continue;
          }
          i++;
          break;
        }
        i++;
      }
      out.push("''");
      continue;
    }

    // Double-quoted identifier: "..." with "" escape
    if (ch === '"') {
      i++;
      while (i < n) {
        if (sql[i] === '"') {
          if (i + 1 < n && sql[i + 1] === '"') {
            i += 2;
            continue;
          }
          i++;
          break;
        }
        i++;
      }
      out.push('""');
      continue;
    }

    out.push(ch);
    i++;
  }

  return out.join("");
}

export function validateSqlModeGuard(
  sql: string,
  mode: "query_result" | "mutation_check",
): { ok: boolean; reason?: string } {
  const masked = stripCommentsAndMaskLiterals(sql).trim();
  if (!masked) {
    return { ok: false, reason: "SQL query is empty." };
  }

  // Strip a single trailing semicolon (and trailing whitespace)
  const withoutTrailingSemi = masked.replace(/\s*;\s*$/, "").trim();
  if (!withoutTrailingSemi) {
    return { ok: false, reason: "SQL query is empty." };
  }

  if (mode === "query_result") {
    if (withoutTrailingSemi.includes(";")) {
      return {
        ok: false,
        reason: "Multiple SQL statements are not allowed in query_result mode.",
      };
    }

    const forbidden = QUERY_RESULT_FORBIDDEN_RE.exec(withoutTrailingSemi);
    if (forbidden) {
      return {
        ok: false,
        reason: `Keyword "${forbidden[1].toUpperCase()}" is not allowed in query_result mode.`,
      };
    }

    if (!QUERY_RESULT_ALLOWED_START_RE.test(withoutTrailingSemi)) {
      return {
        ok: false,
        reason: "Only read-only SELECT / WITH / VALUES queries are allowed in query_result mode.",
      };
    }

    return { ok: true };
  }

  const forbidden = MUTATION_CHECK_FORBIDDEN_RE.exec(withoutTrailingSemi);
  if (forbidden) {
    return {
      ok: false,
      reason: `Keyword "${forbidden[1].toUpperCase()}" is not allowed in mutation_check mode.`,
    };
  }

  return { ok: true };
}

function getFieldTypeName(field?: ArrowFieldLike): string {
  if (!field || field.type === undefined || field.type === null) return "";
  try {
    return String(field.type);
  } catch {
    return "";
  }
}

function bigintEpochToTimestampIso(raw: bigint, fieldType: string): string {
  const upper = fieldType.toUpperCase();
  let ms: number;
  if (upper.includes("NANOSECOND")) {
    ms = Number(raw / 1_000_000n);
  } else if (upper.includes("MICROSECOND")) {
    ms = Number(raw / 1_000n);
  } else if (upper.includes("SECOND") && !upper.includes("MILLISECOND")) {
    ms = Number(raw * 1_000n);
  } else {
    ms = Number(raw);
  }
  return new Date(ms).toISOString();
}

export function normalizeSqlValue(val: unknown, field?: ArrowFieldLike): unknown {
  if (val === null || val === undefined) {
    return null;
  }

  const fieldType = getFieldTypeName(field);
  const isDateField = /^Date/i.test(fieldType);
  const isTimestampField = /^Timestamp/i.test(fieldType);

  if (typeof val === "bigint") {
    if (isTimestampField) {
      return bigintEpochToTimestampIso(val, fieldType);
    }
    if (
      val >= BigInt(Number.MIN_SAFE_INTEGER) &&
      val <= BigInt(Number.MAX_SAFE_INTEGER)
    ) {
      return Number(val);
    }
    return val.toString();
  }

  if (val instanceof Date) {
    if (isDateField) {
      return val.toISOString().slice(0, 10);
    }
    if (isTimestampField) {
      return val.toISOString();
    }
    const iso = val.toISOString();
    return iso.endsWith("T00:00:00.000Z") ? iso.slice(0, 10) : iso;
  }

  if (typeof val === "number") {
    if (isDateField) {
      return new Date(val).toISOString().slice(0, 10);
    }
    if (isTimestampField) {
      // apache-arrow vector.get() already returns epoch milliseconds as a JS number
      // for all Timestamp units (SECOND / MILLISECOND / MICROSECOND / NANOSECOND).
      return new Date(val).toISOString();
    }
    return val;
  }

  if (typeof val === "boolean" || typeof val === "string") {
    return val;
  }

  if (ArrayBuffer.isView(val)) {
    return String(val);
  }

  if (typeof val === "object") {
    const asObj = val as { toJSON?: () => unknown; toString?: () => string };
    if (typeof asObj.toJSON === "function") {
      const jsonVal = asObj.toJSON();
      if (jsonVal !== val) {
        return normalizeSqlValue(jsonVal, field);
      }
    }
    if (typeof asObj.toString === "function") {
      const str = asObj.toString();
      if (str !== "[object Object]") {
        return str;
      }
    }
  }

  return val;
}

export function extractArrowTable(table: ArrowTableLike): {
  columns: string[];
  rows: unknown[][];
} {
  const fields = table.schema?.fields ?? [];
  const columns = fields.map((f) => String(f.name));

  if (typeof table.getChildAt === "function" && typeof table.numRows === "number") {
    const vectors = fields.map((_, c) => table.getChildAt!(c));
    const rows: unknown[][] = [];
    for (let r = 0; r < table.numRows; r++) {
      const row: unknown[] = new Array(columns.length);
      for (let c = 0; c < columns.length; c++) {
        const raw = vectors[c]?.get(r);
        row[c] = normalizeSqlValue(raw, fields[c]);
      }
      rows.push(row);
    }
    return { columns, rows };
  }

  if (typeof table.toArray === "function") {
    const rawRows = Array.from(table.toArray());
    const rows = rawRows.map((rawRow) =>
      fields.map((field, c) => {
        const raw = Array.isArray(rawRow)
          ? rawRow[c]
          : (rawRow as Record<string, unknown>)[field.name];
        return normalizeSqlValue(raw, field);
      }),
    );
    return { columns, rows };
  }

  return { columns, rows: [] };
}

const SAFE_HIDDEN_SQL_HINT_PATTERNS: RegExp[] = [
  /^Expected \d+ columns \[/i,
  /^Expected \d+ rows, got \d+$/i,
  /^Row \d+: expected \d+ cells, got /i,
];

function sanitizeHiddenSqlHint(hint?: string): string | undefined {
  if (!hint) return undefined;
  return SAFE_HIDDEN_SQL_HINT_PATTERNS.some((re) => re.test(hint)) ? hint : undefined;
}

function cloneTable(table?: {
  columns: string[];
  rows: (string | number | boolean | null)[][];
}): { columns: string[]; rows: (string | number | boolean | null)[][] } | undefined {
  if (!table) return undefined;
  return {
    columns: [...table.columns],
    rows: table.rows.map((r) => [...r]),
  };
}

export async function runSqlJudgeRequest(
  engine: SqlEngineLike,
  req: JudgeRequest,
  onEvent?: (ev: SqlWorkerOutbound) => void,
): Promise<JudgeResult> {
  const cfg = req.problem.sqlConfig;
  const gradingMode = cfg?.gradingMode ?? "query_result";
  const orderSensitive = cfg?.orderSensitive ?? true;

  const sampleCount = req.problem.sampleCases.length;
  const cases =
    req.mode === "sample"
      ? req.problem.sampleCases
      : [...req.problem.sampleCases, ...req.problem.hiddenCases];
  const totalCount = cases.length;

  const guard = validateSqlModeGuard(req.code, gradingMode);
  if (!guard.ok) {
    return {
      verdict: "RE",
      runtimeMs: 0,
      passedCount: 0,
      totalCount,
      failedTestIndex: 1,
      errorMessage: guard.reason ?? "SQL statement is not allowed in this grading mode.",
      caseDetails: [],
    };
  }

  const caseDetails: CaseRunDetail[] = [];
  let passedCount = 0;
  let totalRuntimeMs = 0;

  for (let i = 0; i < cases.length; i++) {
    const tc = cases[i];
    const isHidden = req.mode === "submit" && i >= sampleCount;
    let execStart = 0;

    try {
      // Per-case schema isolation + seeding BEFORE CASE_EXEC_START
      // so TLE timer never penalizes cold WASM boot or seeding.
      await engine.query(SCHEMA_RESET_SQL);
      if (tc.seedSql && tc.seedSql.trim().length > 0) {
        await engine.query(tc.seedSql);
      }

      onEvent?.({ type: "CASE_EXEC_START", caseIndex: i });
      execStart = performance.now();

      let arrowResult: ArrowTableLike;
      if (gradingMode === "mutation_check") {
        await engine.query(req.code);
        const verifyQuery = cfg?.verifyQuery;
        if (!verifyQuery || !verifyQuery.trim()) {
          throw new Error("Missing sqlConfig.verifyQuery for mutation_check mode.");
        }
        arrowResult = await engine.query(verifyQuery);
      } else {
        arrowResult = await engine.query(req.code);
      }

      const caseRuntimeMs = Math.max(0, Math.round(performance.now() - execStart));
      totalRuntimeMs += caseRuntimeMs;

      const actualTable = extractArrowTable(arrowResult);
      const expectedTable = tc.expectedTable ?? { columns: [], rows: [] };
      const cmp = compareTableResult(actualTable, expectedTable, {
        orderSensitive,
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
                seedSql: tc.seedSql,
                expectedTable: cloneTable(expectedTable),
                actualTable,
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
                seedSql: tc.seedSql,
                expectedTable: cloneTable(expectedTable),
                actualTable,
              },
        );
        return {
          verdict: "WA",
          runtimeMs: totalRuntimeMs,
          passedCount,
          totalCount,
          failedTestIndex: i + 1,
          structuralHint: isHidden
            ? sanitizeHiddenSqlHint(cmp.structuralHint)
            : cmp.structuralHint,
          caseDetails,
        };
      }
    } catch (err) {
      const caseRuntimeMs =
        execStart > 0 ? Math.max(0, Math.round(performance.now() - execStart)) : 0;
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
              seedSql: tc.seedSql,
              expectedTable: cloneTable(tc.expectedTable),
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
  let enginePromise: Promise<SqlEngineLike> | null = null;

  const post = (msg: WorkerOutMessage): void => {
    workerSelf.postMessage(msg);
  };

  const ensureDuckDb = async (): Promise<SqlEngineLike> => {
    if (!enginePromise) {
      enginePromise = (async () => {
        post({
          type: "STATUS",
          status: {
            track: "sql",
            phase: "loading",
            message: "Đang nạp DuckDB SQL runtime...",
          },
        });

        const duckdb = await import("@duckdb/duckdb-wasm");
        const bundles = duckdb.getJsDelivrBundles();
        const bundle = await duckdb.selectBundle(bundles);
        if (!bundle.mainWorker) {
          throw new Error("DuckDB-Wasm bundle did not provide a mainWorker URL.");
        }

        const workerUrl = URL.createObjectURL(
          new Blob([`importScripts(${JSON.stringify(bundle.mainWorker)});`], {
            type: "text/javascript",
          }),
        );
        const innerWorker = new Worker(workerUrl);
        let conn: Awaited<ReturnType<InstanceType<typeof duckdb.AsyncDuckDB>["connect"]>>;
        try {
          const logger = new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING);
          const db = new duckdb.AsyncDuckDB(logger, innerWorker);
          await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
          conn = await db.connect();
        } catch (err) {
          innerWorker.terminate();
          throw err;
        } finally {
          URL.revokeObjectURL(workerUrl);
        }

        post({
          type: "STATUS",
          status: {
            track: "sql",
            phase: "ready",
            message: "Sẵn sàng",
          },
        });

        return {
          query: async (sql: string): Promise<ArrowTableLike> => {
            return (await conn.query(sql)) as unknown as ArrowTableLike;
          },
        };
      })().catch((err) => {
        enginePromise = null;
        post({
          type: "STATUS",
          status: {
            track: "sql",
            phase: "error",
            message: err instanceof Error ? err.message : String(err),
          },
        });
        throw err;
      });
    }
    return enginePromise;
  };

  workerSelf.addEventListener("message", async (ev) => {
    const msg = ev.data;
    if (!msg || typeof msg !== "object") return;

    if (msg.type === "PRELOAD") {
      try {
        await ensureDuckDb();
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
        const engine = await ensureDuckDb();
        const result = await runSqlJudgeRequest(engine, msg.payload, (event) => {
          if (event.type === "STATUS") {
            post({ type: "STATUS", status: event.status });
          } else if (event.type === "CASE_EXEC_START") {
            post({
              type: "CASE_EXEC_START",
              requestId: msg.requestId,
              caseIndex: event.caseIndex,
            });
          }
        });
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
