"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Track } from "@/types/curriculum";
import type { LessonProgress } from "@/types/storage";
import { getAllLessonProgress, getProblemStatusMap } from "@/lib/storage/db";
import { STUDY_DATA_UPDATED_EVENT } from "./BackupModal";

export interface LessonSummary {
  id: string;
  title: string;
  videoDurationSec: number;
  videoSegmentCount: number;
}

export interface ProblemSummary {
  id: string;
  title: string;
  difficulty: "easy" | "medium" | "challenge";
  tags: string[];
}

export interface TrackRoadmapClientProps {
  track: Track;
  lessonsById: Record<string, LessonSummary>;
  problemsById: Record<string, ProblemSummary>;
}

function formatDuration(seconds: number): string {
  if (seconds <= 0) return "";
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 60) return `${totalMinutes} phút`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours}g ${mins}p` : `${hours} giờ`;
}

const DIFFICULTY_META: Record<
  ProblemSummary["difficulty"],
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

export function TrackRoadmapClient({
  track,
  lessonsById,
  problemsById,
}: TrackRoadmapClientProps) {
  const [lessonProgress, setLessonProgress] = useState<Record<string, LessonProgress>>({});
  const [problemStatus, setProblemStatus] = useState<Record<string, "AC" | "attempted">>({});
  const [openModules, setOpenModules] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      track.modules.map((m) => [m.id, m.lessonIds.length > 0 || m.problemIds.length > 0]),
    ),
  );

  const loadData = useCallback(async () => {
    const [lessons, problems] = await Promise.all([
      getAllLessonProgress(),
      getProblemStatusMap(track.id),
    ]);
    setLessonProgress(lessons);
    setProblemStatus(problems);
  }, [track.id]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [lessons, problems] = await Promise.all([
        getAllLessonProgress(),
        getProblemStatusMap(track.id),
      ]);
      if (!active) return;
      setLessonProgress(lessons);
      setProblemStatus(problems);
    })();

    const onUpdated = () => {
      void loadData();
    };
    window.addEventListener(STUDY_DATA_UPDATED_EVENT, onUpdated);
    return () => {
      active = false;
      window.removeEventListener(STUDY_DATA_UPDATED_EVENT, onUpdated);
    };
  }, [loadData, track.id]);

  const prefix = track.id === "python" ? "P" : "S";
  const isSql = track.id === "sql";

  const allLessonIds = track.modules.flatMap((m) => m.lessonIds);
  const allProblemIds = track.modules.flatMap((m) => m.problemIds);
  const completedCount = allLessonIds.filter((id) => lessonProgress[id]?.completed).length;
  const acCount = allProblemIds.filter((id) => problemStatus[id] === "AC").length;

  function toggleModule(moduleId: string) {
    setOpenModules((prev) => ({ ...prev, [moduleId]: !prev[moduleId] }));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="transition hover:text-white">
          Trang chủ
        </Link>
        <span>/</span>
        <span className="text-slate-200">{track.title}</span>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold text-white sm:text-3xl">{track.title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{track.description}</p>
            {isSql && (
              <p className="mt-2 text-xs text-emerald-300">
                Chạy trực tiếp trên DuckDB-Wasm (kèm ghi chú đối chiếu cú pháp MySQL &amp; T-SQL).
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2.5 text-center">
              <div className="text-xs text-slate-400">Bài học</div>
              <div className="mt-0.5 text-base font-bold text-white">
                {completedCount} / {allLessonIds.length}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2.5 text-center">
              <div className="text-xs text-slate-400">Bài tập AC</div>
              <div className="mt-0.5 text-base font-bold text-emerald-400">
                {acCount} / {allProblemIds.length}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Danh sách các module" className="space-y-4">
        {track.modules.map((mod) => {
          const isStub = mod.lessonIds.length === 0 && mod.problemIds.length === 0;
          const isOpen = Boolean(openModules[mod.id]);
          const moduleCode = `${prefix}${mod.order}`;
          const modCompleted = mod.lessonIds.filter((id) => lessonProgress[id]?.completed).length;
          const modVideoSec = mod.lessonIds.reduce(
            (sum, id) => sum + (lessonsById[id]?.videoDurationSec ?? 0),
            0,
          );
          const videoDurationLabel = formatDuration(modVideoSec);

          return (
            <div
              key={mod.id}
              className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70"
            >
              <button
                type="button"
                onClick={() => toggleModule(mod.id)}
                aria-expanded={isOpen}
                className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-800/50"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ${
                        isSql
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-sky-500/15 text-sky-300"
                      }`}
                    >
                      {moduleCode}
                    </span>
                    <h2 className="text-base font-semibold text-white">{mod.title}</h2>
                    {isStub && (
                      <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                        Chờ mở rộng Pha 2
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">{mod.summary}</p>
                </div>

                <div className="flex shrink-0 items-center gap-3 text-xs text-slate-400">
                  {!isStub && (
                    <>
                      <span>
                        {modCompleted}/{mod.lessonIds.length} bài
                      </span>
                      {videoDurationLabel && (
                        <span className="hidden sm:inline">• Video {videoDurationLabel}</span>
                      )}
                    </>
                  )}
                  <span className="text-slate-500" aria-hidden="true">
                    {isOpen ? "▾" : "▸"}
                  </span>
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-slate-800/80 bg-slate-950/50 px-5 py-4">
                  {isStub ? (
                    <p className="text-sm text-slate-400">
                      Module này đã được định khung trong lộ trình và đang chờ bổ sung nội dung ở
                      Pha 2.
                    </p>
                  ) : (
                    <div className="space-y-5">
                      {mod.lessonIds.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Bài học ({mod.lessonIds.length})
                          </h3>
                          <ul className="mt-2 space-y-2">
                            {mod.lessonIds.map((lessonId) => {
                              const lesson = lessonsById[lessonId];
                              const done = Boolean(lessonProgress[lessonId]?.completed);
                              const dur = formatDuration(lesson?.videoDurationSec ?? 0);

                              return (
                                <li key={lessonId}>
                                  <Link
                                    href={`/tracks/${track.id}/lessons/${lessonId}`}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-900/70 px-4 py-3 transition hover:border-slate-600 hover:bg-slate-800/70"
                                  >
                                    <div className="min-w-0">
                                      <div className="text-sm font-medium text-slate-100">
                                        {lesson?.title ?? lessonId}
                                      </div>
                                      {dur && (
                                        <div className="mt-0.5 text-xs text-slate-400">
                                          Video tham khảo: {dur}
                                        </div>
                                      )}
                                    </div>
                                    <span
                                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                        done
                                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                          : "border-slate-700 bg-slate-800 text-slate-400"
                                      }`}
                                    >
                                      {done ? "Đã hoàn thành" : "Chưa học"}
                                    </span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}

                      {mod.problemIds.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Bài tập Codeforces ({mod.problemIds.length})
                          </h3>
                          <ul className="mt-2 space-y-2">
                            {mod.problemIds.map((problemId) => {
                              const problem = problemsById[problemId];
                              const status = problemStatus[problemId];
                              const diffMeta = problem
                                ? DIFFICULTY_META[problem.difficulty]
                                : DIFFICULTY_META.easy;

                              const statusBadge =
                                status === "AC"
                                  ? {
                                      label: "AC",
                                      className:
                                        "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
                                    }
                                  : status === "attempted"
                                    ? {
                                        label: "Đã thử",
                                        className:
                                          "border-amber-500/40 bg-amber-500/15 text-amber-300",
                                      }
                                    : {
                                        label: "Chưa làm",
                                        className:
                                          "border-slate-700 bg-slate-800 text-slate-400",
                                      };

                              return (
                                <li key={problemId}>
                                  <Link
                                    href={`/tracks/${track.id}/problems/${problemId}`}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-900/70 px-4 py-3 transition hover:border-slate-600 hover:bg-slate-800/70"
                                  >
                                    <div className="min-w-0 space-y-1.5">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-medium text-slate-100">
                                          {problem?.title ?? problemId}
                                        </span>
                                        <span
                                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${diffMeta.className}`}
                                        >
                                          {diffMeta.label}
                                        </span>
                                      </div>
                                      {problem?.tags && problem.tags.length > 0 && (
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

                                    <span
                                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadge.className}`}
                                    >
                                      {statusBadge.label}
                                    </span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
