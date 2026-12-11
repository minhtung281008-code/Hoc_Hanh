"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Problem, TestCase } from "@/types/curriculum";
import type { JudgeResult, RuntimeStatus } from "@/types/judge";
import { getJudgeManager } from "@/lib/judge/worker-manager";
import {
  addSubmission,
  deleteDraft,
  getDraft,
  saveDraft,
} from "@/lib/storage/db";
import { savePrefs } from "@/lib/storage/prefs";
import { STUDY_DATA_UPDATED_EVENT } from "./BackupModal";
import { MarkdownArticle } from "./MarkdownArticle";
import { VerdictPanel } from "./VerdictPanel";
import { SubmissionsTab } from "./SubmissionsTab";
import { CodeEditorPane } from "./CodeEditorPane";

export interface ProblemSplitViewProps {
  problem: Problem;
  trackTitle?: string;
  moduleTitle?: string;
  prevProblemHref?: string | null;
  nextProblemHref?: string | null;
}

type LeftTab = "statement" | "verdict" | "submissions";

const DIFFICULTY_META: Record<
  Problem["difficulty"],
  { label: string; className: string }
> = {
  easy: {
    label: "Easy",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  medium: {
    label: "Medium",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  challenge: {
    label: "Challenge",
    className: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  },
};

function formatTableCell(val: string | number | boolean | null): string {
  if (val === null) return "NULL";
  return String(val);
}

function SampleCaseCard({ tc, idx }: { tc: TestCase; idx: number }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
        Sample #{idx + 1}
      </div>

      {tc.stdin !== undefined && (
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Input (stdin)
          </div>
          <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-xs text-slate-200">
            {tc.stdin.replace(/\n$/, "")}
          </pre>
        </div>
      )}

      {tc.inputFiles && Object.keys(tc.inputFiles).length > 0 && (
        <div className="space-y-2">
          {Object.entries(tc.inputFiles).map(([fileName, content]) => (
            <div key={fileName}>
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                File: <span className="font-mono normal-case text-slate-300">{fileName}</span>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-xs text-slate-300">
                {content}
              </pre>
            </div>
          ))}
        </div>
      )}

      {tc.seedSql && (
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Dữ liệu khởi tạo (Seed SQL)
          </div>
          <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-xs text-slate-300">
            {tc.seedSql}
          </pre>
        </div>
      )}

      {tc.expectedStdout !== undefined && (
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Expected Output
          </div>
          <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-xs text-emerald-200">
            {tc.expectedStdout.replace(/\n$/, "")}
          </pre>
        </div>
      )}

      {tc.expectedJson !== undefined && (
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Expected Result
          </div>
          <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-xs text-emerald-200">
            {JSON.stringify(tc.expectedJson, null, 2)}
          </pre>
        </div>
      )}

      {tc.expectedTable && (
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Expected Table
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950">
            <table className="w-full border-collapse text-left font-mono text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/90 text-slate-300">
                <tr>
                  {tc.expectedTable.columns.map((col, cIdx) => (
                    <th key={`${col}-${cIdx}`} className="px-3 py-1.5 font-semibold">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-emerald-200">
                {tc.expectedTable.rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={Math.max(1, tc.expectedTable.columns.length)}
                      className="px-3 py-2 italic text-slate-500"
                    >
                      (0 rows)
                    </td>
                  </tr>
                ) : (
                  tc.expectedTable.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-1.5 whitespace-pre">
                          {formatTableCell(cell)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProblemSplitView({
  problem,
  trackTitle,
  moduleTitle,
  prevProblemHref,
  nextProblemHref,
}: ProblemSplitViewProps) {
  const [activeTab, setActiveTab] = useState<LeftTab>("statement");
  const [code, setCode] = useState<string>(problem.starterCode);
  const [draftSaved, setDraftSaved] = useState(false);
  const [runningMode, setRunningMode] = useState<"sample" | "submit" | null>(null);
  const [lastRunMode, setLastRunMode] = useState<"sample" | "submit" | undefined>(undefined);
  const [result, setResult] = useState<JudgeResult | null>(null);
  const [submissionsRefreshKey, setSubmissionsRefreshKey] = useState(0);
  const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatus>({
    track: problem.track,
    phase: "idle",
    message:
      problem.track === "sql"
        ? "Đang chuẩn bị DuckDB SQL..."
        : "Đang chuẩn bị Python runtime...",
  });

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userEditedRef = useRef(false);

  const resolvedTrackTitle =
    trackTitle ?? (problem.track === "sql" ? "SQL Track" : "Python Track");
  const resolvedModuleTitle = moduleTitle ?? problem.moduleId;
  const diffMeta = DIFFICULTY_META[problem.difficulty];

  useEffect(() => {
    let active = true;
    userEditedRef.current = false;
    setActiveTab("statement");
    setResult(null);
    setLastRunMode(undefined);

    savePrefs({
      lastVisitedPath: `/tracks/${problem.track}/problems/${problem.id}`,
      activeTrack: problem.track,
    });

    void (async () => {
      try {
        const draft = await getDraft(problem.id);
        if (!active || userEditedRef.current) return;
        if (draft) {
          setCode(draft.code);
          setDraftSaved(true);
        } else {
          setCode(problem.starterCode);
          setDraftSaved(false);
        }
      } catch {
        // IndexedDB unavailable: keep starterCode
      }
    })();

    const manager = getJudgeManager();
    const existingStatus = manager.getStatus?.(problem.track);
    if (existingStatus) {
      setRuntimeStatus(existingStatus);
    } else {
      setRuntimeStatus({
        track: problem.track,
        phase: "idle",
        message:
          problem.track === "sql"
            ? "Đang chuẩn bị DuckDB SQL..."
            : "Đang chuẩn bị Python runtime...",
      });
    }

    const unsubscribe = manager.subscribeStatus((status) => {
      if (status.track === problem.track) {
        setRuntimeStatus(status);
      }
    });

    void manager
      .preload(problem.track, problem.pythonConfig?.requiredPackages)
      .then(() => {
        if (!active) return;
        setRuntimeStatus((prev) =>
          prev.phase === "ready"
            ? prev
            : {
                track: problem.track,
                phase: "ready",
                message: "Sẵn sàng",
              },
        );
      })
      .catch(() => {
        // Error status is already broadcast via subscribeStatus
      });

    return () => {
      active = false;
      unsubscribe();
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [problem.id, problem.track, problem.starterCode, problem.pythonConfig?.requiredPackages]);

  const scheduleDraftSave = useCallback(
    (nextCode: string) => {
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
      }
      setDraftSaved(false);
      saveTimerRef.current = setTimeout(() => {
        void saveDraft(problem.id, nextCode)
          .then(() => setDraftSaved(true))
          .catch(() => {});
      }, 400);
    },
    [problem.id],
  );

  const handleChangeCode = useCallback(
    (nextCode: string) => {
      userEditedRef.current = true;
      setCode(nextCode);
      scheduleDraftSave(nextCode);
    },
    [scheduleDraftSave],
  );

  const handleResetCode = useCallback(() => {
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    userEditedRef.current = true;
    setCode(problem.starterCode);
    setDraftSaved(false);
    void deleteDraft(problem.id).catch(() => {});
  }, [problem.id, problem.starterCode]);

  const handleRestoreCode = useCallback(
    (restoredCode: string) => {
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      userEditedRef.current = true;
      setCode(restoredCode);
      void saveDraft(problem.id, restoredCode)
        .then(() => setDraftSaved(true))
        .catch(() => {});
    },
    [problem.id],
  );

  const handleRun = useCallback(
    async (mode: "sample" | "submit") => {
      if (runningMode !== null) return;
      setRunningMode(mode);
      setActiveTab("verdict");
      setLastRunMode(mode);

      try {
        const res = await getJudgeManager().run({
          problem,
          code,
          mode,
        });
        setResult(res);

        if (mode === "submit") {
          await addSubmission({
            problemId: problem.id,
            track: problem.track,
            code,
            verdict: res.verdict,
            failedTestIndex: res.failedTestIndex,
            errorMessage: res.errorMessage,
            runtimeMs: res.runtimeMs,
          });
          setSubmissionsRefreshKey((k) => k + 1);
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event(STUDY_DATA_UPDATED_EVENT));
          }
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        setResult({
          verdict: "RE",
          runtimeMs: 0,
          passedCount: 0,
          totalCount:
            mode === "sample"
              ? problem.sampleCases.length
              : problem.sampleCases.length + problem.hiddenCases.length,
          failedTestIndex: 1,
          errorMessage,
          caseDetails: [],
        });
      } finally {
        setRunningMode(null);
      }
    },
    [code, problem, runningMode],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-slate-400"
        >
          <Link href="/" className="transition hover:text-white">
            Trang chủ
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/tracks/${problem.track}`} className="transition hover:text-white">
            {resolvedTrackTitle}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-slate-300">{resolvedModuleTitle}</span>
        </nav>

        <div className="flex items-center gap-2">
          {prevProblemHref && (
            <Link
              href={prevProblemHref}
              className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              ← Bài trước
            </Link>
          )}
          {nextProblemHref && (
            <Link
              href={nextProblemHref}
              className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              Bài tiếp theo →
            </Link>
          )}
        </div>
      </div>

      <header className="rounded-2xl border border-slate-800 bg-slate-900/80 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${diffMeta.className}`}
              >
                {diffMeta.label}
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 font-mono text-xs text-slate-300">
                Time limit: {problem.timeLimitMs} ms
              </span>
              {problem.track === "python" &&
                problem.pythonConfig?.requiredPackages &&
                problem.pythonConfig.requiredPackages.length > 0 && (
                  <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-xs text-sky-300">
                    {problem.pythonConfig.requiredPackages.join(", ")}
                  </span>
                )}
            </div>
            <h1 className="text-xl font-bold text-white sm:text-2xl">{problem.title}</h1>
          </div>

          {problem.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {problem.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-slate-800/90 px-2 py-0.5 text-[11px] text-slate-400"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        {/* Left Pane: Statement / Verdict / Submissions */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
          <div
            role="tablist"
            aria-label="Thông tin bài tập"
            className="flex border-b border-slate-800 bg-slate-950/70 px-2 pt-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "statement"}
              onClick={() => setActiveTab("statement")}
              className={`rounded-t-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === "statement"
                  ? "border-b-2 border-sky-400 bg-slate-900 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Đề bài
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "verdict"}
              onClick={() => setActiveTab("verdict")}
              className={`inline-flex items-center gap-2 rounded-t-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === "verdict"
                  ? "border-b-2 border-sky-400 bg-slate-900 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>Kết quả chạy (Verdict)</span>
              {result && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    result.verdict === "AC"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : result.verdict === "WA"
                        ? "bg-rose-500/20 text-rose-300"
                        : result.verdict === "TLE"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-orange-500/20 text-orange-300"
                  }`}
                >
                  {result.verdict}
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "submissions"}
              onClick={() => setActiveTab("submissions")}
              className={`rounded-t-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === "submissions"
                  ? "border-b-2 border-sky-400 bg-slate-900 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Lịch sử nộp (Submissions)
            </button>
          </div>

          <div className="max-h-[72vh] overflow-y-auto p-4 sm:p-5">
            {activeTab === "statement" && (
              <div className="space-y-5">
                {problem.track === "sql" && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs leading-5 text-emerald-200">
                    <strong className="font-semibold">Quy ước DuckDB SQL:</strong> Bài chấm trực
                    tiếp trên DuckDB-Wasm (mỗi test chạy trong schema cô lập). Chế độ chấm:{" "}
                    <code className="rounded bg-slate-950/70 px-1.5 py-0.5 font-mono text-emerald-100">
                      {problem.sqlConfig?.gradingMode ?? "query_result"}
                    </code>
                    {problem.sqlConfig?.orderSensitive
                      ? " — yêu cầu đúng thứ tự dòng (ORDER BY)."
                      : " — không bắt buộc thứ tự dòng."}
                  </div>
                )}

                <MarkdownArticle markdown={problem.statementMd} />

                {problem.sampleCases.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                      Test mẫu ({problem.sampleCases.length})
                    </h2>
                    {problem.sampleCases.map((tc, idx) => (
                      <SampleCaseCard key={tc.id} tc={tc} idx={idx} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "verdict" && (
              <VerdictPanel
                result={result}
                mode={lastRunMode}
                running={runningMode !== null}
              />
            )}

            {activeTab === "submissions" && (
              <SubmissionsTab
                problemId={problem.id}
                refreshKey={submissionsRefreshKey}
                onRestoreCode={handleRestoreCode}
              />
            )}
          </div>
        </section>

        {/* Right Pane: Code Editor */}
        <CodeEditorPane
          problem={problem}
          code={code}
          onChangeCode={handleChangeCode}
          onResetCode={handleResetCode}
          onRunSample={() => void handleRun("sample")}
          onSubmit={() => void handleRun("submit")}
          runningMode={runningMode}
          runtimeStatus={runtimeStatus}
          draftSaved={draftSaved}
        />
      </div>
    </div>
  );
}
