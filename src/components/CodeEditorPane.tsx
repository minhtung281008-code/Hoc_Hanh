"use client";

import { useState } from "react";
import Editor from "@monaco-editor/react";
import type { Problem } from "@/types/curriculum";
import type { RuntimeStatus } from "@/types/judge";

export interface CodeEditorPaneProps {
  problem: Problem;
  code: string;
  onChangeCode: (nextCode: string) => void;
  onResetCode: () => void;
  onRunSample: () => void;
  onSubmit: () => void;
  runningMode: "sample" | "submit" | null;
  runtimeStatus: RuntimeStatus;
  draftSaved?: boolean;
}

const STATUS_STYLE: Record<
  RuntimeStatus["phase"],
  { dot: string; badge: string }
> = {
  idle: {
    dot: "bg-slate-400",
    badge: "border-slate-700 bg-slate-900 text-slate-300",
  },
  loading: {
    dot: "bg-amber-400 animate-pulse",
    badge: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  },
  ready: {
    dot: "bg-emerald-400",
    badge: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
  },
  error: {
    dot: "bg-rose-400",
    badge: "border-rose-500/40 bg-rose-500/10 text-rose-200",
  },
};

export function CodeEditorPane({
  problem,
  code,
  onChangeCode,
  onResetCode,
  onRunSample,
  onSubmit,
  runningMode,
  runtimeStatus,
  draftSaved = false,
}: CodeEditorPaneProps) {
  const [monacoMounted, setMonacoMounted] = useState(false);
  const statusStyle = STATUS_STYLE[runtimeStatus.phase];
  const isRunning = runningMode !== null;
  const language = problem.track === "sql" ? "sql" : "python";

  return (
    <section
      aria-label="Trình soạn thảo mã nguồn"
      className="flex min-h-[540px] flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/70 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-xs font-semibold text-slate-200">
            {problem.track === "sql" ? "DuckDB SQL" : "Python 3"}
          </span>

          <span
            data-testid="runtime-status"
            data-phase={runtimeStatus.phase}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusStyle.badge}`}
          >
            <span className={`h-2 w-2 rounded-full ${statusStyle.dot}`} aria-hidden="true" />
            <span>{runtimeStatus.message}</span>
          </span>

          {draftSaved && (
            <span className="text-[11px] text-slate-400" aria-live="polite">
              Đã lưu nháp
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onResetCode}
          disabled={isRunning}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Reset về code mẫu
        </button>
      </div>

      <div className="relative min-h-[460px] flex-1 bg-[#1e1e1e]">
        <Editor
          height="460px"
          language={language}
          theme="vs-dark"
          value={code}
          onChange={(value) => onChangeCode(value ?? "")}
          onMount={() => setMonacoMounted(true)}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            tabSize: problem.track === "sql" ? 2 : 4,
            insertSpaces: true,
            automaticLayout: true,
            scrollBeyondLastLine: false,
            wordWrap: "on",
            padding: { top: 12, bottom: 12 },
          }}
          loading={
            <textarea
              aria-label="Code editor"
              data-testid="code-editor-fallback"
              value={code}
              onChange={(e) => onChangeCode(e.target.value)}
              spellCheck={false}
              className="h-full min-h-[420px] w-full resize-none bg-slate-950 p-4 font-mono text-sm leading-6 text-slate-100 outline-none"
            />
          }
        />

        {!monacoMounted && (
          <span className="sr-only">Đang tải Monaco Editor</span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/80 px-4 py-3">
        <span className="text-xs text-slate-400">
          Giới hạn thời gian: <strong className="font-mono text-slate-200">{problem.timeLimitMs} ms</strong>
        </span>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRunSample}
            disabled={isRunning}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:border-sky-500/50 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {runningMode === "sample" ? "Đang chạy Sample..." : "Run Sample"}
          </button>

          <button
            type="button"
            onClick={onSubmit}
            disabled={isRunning}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {runningMode === "submit" ? "Đang chấm Submit..." : "Submit"}
          </button>
        </div>
      </div>
    </section>
  );
}
