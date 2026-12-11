"use client";

import type { CaseRunDetail, JudgeResult, Verdict } from "@/types/judge";

export interface VerdictPanelProps {
  result: JudgeResult | null;
  mode?: "sample" | "submit";
  running?: boolean;
}

const VERDICT_META: Record<
  Verdict,
  { label: string; fullLabel: string; badgeClass: string; borderClass: string }
> = {
  AC: {
    label: "AC",
    fullLabel: "Accepted",
    badgeClass: "border-emerald-500/50 bg-emerald-500/20 text-emerald-300",
    borderClass: "border-emerald-500/30 bg-emerald-500/5",
  },
  WA: {
    label: "WA",
    fullLabel: "Wrong Answer",
    badgeClass: "border-rose-500/50 bg-rose-500/20 text-rose-300",
    borderClass: "border-rose-500/30 bg-rose-500/5",
  },
  RE: {
    label: "RE",
    fullLabel: "Runtime Error",
    badgeClass: "border-orange-500/50 bg-orange-500/20 text-orange-300",
    borderClass: "border-orange-500/30 bg-orange-500/5",
  },
  TLE: {
    label: "TLE",
    fullLabel: "Time Limit Exceeded",
    badgeClass: "border-amber-500/50 bg-amber-500/20 text-amber-300",
    borderClass: "border-amber-500/30 bg-amber-500/5",
  },
};

function formatCell(val: unknown): string {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

function ResultTable({
  table,
}: {
  table: { columns: string[]; rows: unknown[][] };
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950">
      <table className="w-full border-collapse text-left font-mono text-xs">
        <thead className="border-b border-slate-800 bg-slate-900/90 text-slate-300">
          <tr>
            {table.columns.map((col, idx) => (
              <th key={`${col}-${idx}`} className="px-3 py-1.5 font-semibold">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70 text-slate-200">
          {table.rows.length === 0 ? (
            <tr>
              <td
                colSpan={Math.max(1, table.columns.length)}
                className="px-3 py-2 italic text-slate-500"
              >
                (0 rows)
              </td>
            </tr>
          ) : (
            table.rows.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-3 py-1.5 whitespace-pre">
                    {formatCell(cell)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function PublicCaseDiff({ detail }: { detail: CaseRunDetail }) {
  // Defensive guard: NEVER render diff blocks for hidden cases.
  if (detail.isHidden) {
    return null;
  }

  const hasStdout =
    detail.expectedStdout !== undefined || detail.actualStdout !== undefined;
  const hasJson =
    detail.expectedJson !== undefined || detail.actualJson !== undefined;
  const hasTable =
    detail.expectedTable !== undefined || detail.actualTable !== undefined;

  return (
    <div className="mt-3 space-y-3">
      {detail.stdin !== undefined && detail.stdin.length > 0 && (
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Input
          </div>
          <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-xs text-slate-200">
            {detail.stdin.replace(/\n$/, "")}
          </pre>
        </div>
      )}

      {detail.seedSql !== undefined && detail.seedSql.length > 0 && (
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Input (Seed SQL)
          </div>
          <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-xs text-slate-300">
            {detail.seedSql}
          </pre>
        </div>
      )}

      {hasStdout && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Expected Output
            </div>
            <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-xs text-emerald-200">
              {(detail.expectedStdout ?? "").replace(/\n$/, "")}
            </pre>
          </div>
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Actual Output
            </div>
            <pre
              className={`overflow-x-auto rounded-lg border p-2.5 font-mono text-xs ${
                detail.passed
                  ? "border-emerald-500/30 bg-slate-950 text-emerald-200"
                  : "border-rose-500/40 bg-rose-950/20 text-rose-200"
              }`}
            >
              {(detail.actualStdout ?? "").replace(/\n$/, "")}
            </pre>
          </div>
        </div>
      )}

      {hasJson && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Expected Output
            </div>
            <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-xs text-emerald-200">
              {JSON.stringify(detail.expectedJson, null, 2)}
            </pre>
          </div>
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Actual Output
            </div>
            <pre
              className={`overflow-x-auto rounded-lg border p-2.5 font-mono text-xs ${
                detail.passed
                  ? "border-emerald-500/30 bg-slate-950 text-emerald-200"
                  : "border-rose-500/40 bg-rose-950/20 text-rose-200"
              }`}
            >
              {detail.actualJson !== undefined
                ? JSON.stringify(detail.actualJson, null, 2)
                : "(none)"}
            </pre>
          </div>
        </div>
      )}

      {hasTable && (
        <div className="space-y-2.5">
          {detail.expectedTable && (
            <div>
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Expected Output
              </div>
              <ResultTable table={detail.expectedTable} />
            </div>
          )}
          {detail.actualTable && (
            <div>
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Actual Output
              </div>
              <ResultTable table={detail.actualTable} />
            </div>
          )}
        </div>
      )}

      {detail.errorMessage && (
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-orange-400">
            Error
          </div>
          <pre className="overflow-x-auto rounded-lg border border-orange-500/30 bg-orange-950/20 p-2.5 font-mono text-xs text-orange-200">
            {detail.errorMessage}
          </pre>
        </div>
      )}
    </div>
  );
}

export function VerdictPanel({ result, mode, running = false }: VerdictPanelProps) {
  if (running) {
    return (
      <div
        data-testid="verdict-running"
        className="flex items-center gap-3 rounded-xl border border-sky-500/30 bg-sky-500/10 p-5 text-sm text-sky-200"
      >
        <span className="inline-block h-3 w-3 animate-pulse rounded-full bg-sky-400" />
        <span>Đang chấm bài trực tiếp trên trình duyệt...</span>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-sm text-slate-400">
        Chưa có kết quả chạy. Nhấn <strong className="text-slate-200">Run Sample</strong> để kiểm
        tra test mẫu hoặc <strong className="text-slate-200">Submit</strong> để chấm toàn bộ test.
      </div>
    );
  }

  const meta = VERDICT_META[result.verdict];

  return (
    <div data-testid="verdict-panel" className="space-y-4">
      <div className={`rounded-xl border p-4 ${meta.borderClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              data-testid="verdict-badge"
              className={`rounded-lg border px-3 py-1 text-sm font-bold tracking-wide ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
            <span className="text-sm font-semibold text-white">{meta.fullLabel}</span>
            {mode && (
              <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                {mode === "sample" ? "Run Sample" : "Submit"}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span className="rounded-md bg-slate-900/80 px-2.5 py-1 font-mono">
              {result.passedCount} / {result.totalCount} tests
            </span>
            <span className="rounded-md bg-slate-900/80 px-2.5 py-1 font-mono">
              {result.runtimeMs} ms
            </span>
          </div>
        </div>

        {result.verdict === "WA" && result.failedTestIndex !== undefined && (
          <p className="mt-3 text-sm font-medium text-rose-200">
            Wrong Answer on test #{result.failedTestIndex}
          </p>
        )}

        {result.structuralHint && (
          <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200">
            <span className="font-semibold">Gợi ý cấu trúc: </span>
            <span>{result.structuralHint}</span>
          </div>
        )}

        {result.errorMessage && (
          <pre className="mt-3 overflow-x-auto rounded-lg border border-orange-500/30 bg-slate-950 p-3 font-mono text-xs leading-5 text-orange-200 whitespace-pre-wrap">
            {result.errorMessage}
          </pre>
        )}
      </div>

      {result.caseDetails.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Chi tiết từng test ({result.caseDetails.length})
          </h3>

          {result.caseDetails.map((detail) => (
            <div
              key={`${detail.caseId}-${detail.index}`}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-200">
                    Test #{detail.index + 1}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      detail.isHidden
                        ? "border-slate-700 bg-slate-800 text-slate-300"
                        : "border-sky-500/30 bg-sky-500/10 text-sky-300"
                    }`}
                  >
                    {detail.isHidden ? "Hidden" : "Sample"}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono text-slate-400">{detail.runtimeMs} ms</span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                      detail.passed
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-rose-500/40 bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {detail.passed ? "Passed" : "Failed"}
                  </span>
                </div>
              </div>

              {detail.isHidden ? (
                <p className="mt-2 text-xs text-slate-400">
                  {detail.passed
                    ? "Đã vượt qua test ẩn."
                    : `Không đạt test ẩn #${detail.index + 1} (chi tiết dữ liệu đầu vào/đầu ra được ẩn).`}
                </p>
              ) : (
                <PublicCaseDiff detail={detail} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
