"use client";

import { useCallback, useEffect, useState } from "react";
import type { SubmissionRecord } from "@/types/storage";
import type { Verdict } from "@/types/judge";
import { getSubmissionsByProblem } from "@/lib/storage/db";
import { STUDY_DATA_UPDATED_EVENT } from "./BackupModal";

export interface SubmissionsTabProps {
  problemId: string;
  refreshKey: number;
  onRestoreCode: (code: string) => void;
}

const VERDICT_BADGE_CLASS: Record<Verdict, string> = {
  AC: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  WA: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  RE: "border-orange-500/40 bg-orange-500/15 text-orange-300",
  TLE: "border-amber-500/40 bg-amber-500/15 text-amber-300",
};

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return date.toLocaleString("vi-VN", {
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function SubmissionsTab({
  problemId,
  refreshKey,
  onRestoreCode,
}: SubmissionsTabProps) {
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getSubmissionsByProblem(problemId);
      setSubmissions(list);
    } finally {
      setLoading(false);
    }
  }, [problemId]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  useEffect(() => {
    const onUpdated = () => {
      void load();
    };
    window.addEventListener(STUDY_DATA_UPDATED_EVENT, onUpdated);
    return () => {
      window.removeEventListener(STUDY_DATA_UPDATED_EVENT, onUpdated);
    };
  }, [load]);

  if (loading && submissions.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-sm text-slate-400">
        Đang tải lịch sử nộp bài...
      </div>
    );
  }

  if (submissions.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-sm text-slate-400">
        Chưa có lần nộp bài nào. Nhấn <strong className="text-slate-200">Submit</strong> để lưu
        kết quả vào lịch sử.
      </div>
    );
  }

  return (
    <div data-testid="submissions-list" className="space-y-2.5">
      {submissions.map((sub) => (
        <div
          key={sub.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-bold ${VERDICT_BADGE_CLASS[sub.verdict]}`}
              >
                {sub.verdict}
              </span>
              <span className="font-mono text-xs text-slate-300">{sub.runtimeMs} ms</span>
              {sub.failedTestIndex !== undefined && sub.verdict !== "AC" && (
                <span className="text-xs text-slate-400">Test #{sub.failedTestIndex}</span>
              )}
            </div>
            <div className="text-xs text-slate-400">{formatTimestamp(sub.createdAt)}</div>
          </div>

          <button
            type="button"
            onClick={() => onRestoreCode(sub.code)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-sky-500/60 hover:bg-slate-800 hover:text-white"
          >
            Nạp lại code
          </button>
        </div>
      ))}
    </div>
  );
}
