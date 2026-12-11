"use client";

import Link from "next/link";
import type { Track } from "@/types/curriculum";

export interface TrackCardProps {
  track: Track;
  completedLessons: number;
  totalLessons: number;
  acProblems: number;
  totalProblems: number;
  continueHref: string;
  isActiveTrack?: boolean;
}

export function TrackCard({
  track,
  completedLessons,
  totalLessons,
  acProblems,
  totalProblems,
  continueHref,
  isActiveTrack = false,
}: TrackCardProps) {
  const isSql = track.id === "sql";
  const lessonPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const activeModulesCount = track.modules.filter(
    (m) => m.lessonIds.length > 0 || m.problemIds.length > 0,
  ).length;

  const accentBorder = isSql
    ? "border-emerald-500/30 hover:border-emerald-400/60"
    : "border-sky-500/30 hover:border-sky-400/60";
  const accentBadge = isSql
    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
    : "bg-sky-500/15 text-sky-300 border-sky-500/30";
  const accentBar = isSql ? "bg-emerald-400" : "bg-sky-400";
  const primaryBtn = isSql
    ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
    : "bg-sky-500 text-slate-950 hover:bg-sky-400";

  return (
    <article
      data-testid={`track-card-${track.id}`}
      className={`flex flex-col justify-between rounded-2xl border bg-slate-900/80 p-6 shadow-lg transition ${accentBorder}`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${accentBadge}`}
          >
            {isSql ? "Lộ trình SQL độc lập" : "Lộ trình Python độc lập"}
          </span>
          {isActiveTrack && (
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
              Đang học gần đây
            </span>
          )}
        </div>

        <h2 className="mt-4 text-2xl font-bold text-white">{track.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">{track.description}</p>

        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs text-slate-300">
          {isSql ? (
            <>
              <span className="font-semibold text-emerald-300">Engine: DuckDB-Wasm</span> — thực
              thi truy vấn trực tiếp trên trình duyệt, kèm bảng đối chiếu cú pháp MySQL &amp; T-SQL.
            </>
          ) : (
            <>
              <span className="font-semibold text-sky-300">Engine: Pyodide (WebAssembly)</span> —
              chạy Python 3, NumPy và Pandas trực tiếp trên trình duyệt, không cần cài đặt.
            </>
          )}
        </div>

        <div className="mt-5 space-y-3">
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Tiến độ bài học</span>
              <span className="font-semibold text-white">
                {completedLessons} / {totalLessons} bài
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all ${accentBar}`}
                style={{ width: `${lessonPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              Bài tập thực hành:{" "}
              <strong className="text-slate-100">
                {acProblems} / {totalProblems} AC
              </strong>
            </span>
            <span>
              {activeModulesCount} / {track.modules.length} module đã mở
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-5">
        <Link
          href={continueHref}
          className={`inline-flex flex-1 items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition ${primaryBtn}`}
        >
          Tiếp tục học
        </Link>
        <Link
          href={`/tracks/${track.id}`}
          className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-500 hover:text-white"
        >
          Xem lộ trình
        </Link>
      </div>
    </article>
  );
}
