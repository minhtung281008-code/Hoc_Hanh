"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Lesson } from "@/types/curriculum";
import {
  getAllLessonProgress,
  getProblemStatusMap,
  markLessonOpened,
  setLessonCompleted,
} from "@/lib/storage/db";
import { savePrefs } from "@/lib/storage/prefs";
import { STUDY_DATA_UPDATED_EVENT } from "./BackupModal";
import { YoutubeSegmentPlayer } from "./YoutubeSegmentPlayer";
import { MarkdownArticle } from "./MarkdownArticle";
import { DialectComparisonBox } from "./DialectComparisonBox";

export interface RelatedProblemCard {
  id: string;
  title: string;
  difficulty: "easy" | "medium" | "challenge";
  tags: string[];
}

export interface LessonWorkspaceClientProps {
  lesson: Lesson;
  markdown: string;
  relatedProblems: RelatedProblemCard[];
  nextLessonHref: string | null;
  trackTitle?: string;
  moduleTitle?: string;
  nextLessonTitle?: string | null;
}

const DIFFICULTY_META: Record<
  RelatedProblemCard["difficulty"],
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

export function LessonWorkspaceClient({
  lesson,
  markdown,
  relatedProblems,
  nextLessonHref,
  trackTitle,
  moduleTitle,
  nextLessonTitle,
}: LessonWorkspaceClientProps) {
  const [completed, setCompleted] = useState(false);
  const [savingCompletion, setSavingCompletion] = useState(false);
  const [problemStatus, setProblemStatus] = useState<Record<string, "AC" | "attempted">>({});

  const resolvedTrackTitle = trackTitle ?? (lesson.track === "sql" ? "SQL Track" : "Python Track");
  const resolvedModuleTitle = moduleTitle ?? lesson.moduleId;
  const isSql = lesson.track === "sql";

  const refreshProgress = useCallback(async () => {
    const [progressMap, statusMap] = await Promise.all([
      getAllLessonProgress(),
      getProblemStatusMap(lesson.track),
    ]);
    setCompleted(Boolean(progressMap[lesson.id]?.completed));
    setProblemStatus(statusMap);
  }, [lesson.id, lesson.track]);

  useEffect(() => {
    let active = true;

    savePrefs({
      lastVisitedPath: `/tracks/${lesson.track}/lessons/${lesson.id}`,
      activeTrack: lesson.track,
    });

    void (async () => {
      const [opened, statusMap] = await Promise.all([
        markLessonOpened(lesson.id, lesson.track),
        getProblemStatusMap(lesson.track),
      ]);
      if (!active) return;
      setCompleted(Boolean(opened.completed));
      setProblemStatus(statusMap);
    })();

    const onUpdated = () => {
      void refreshProgress();
    };
    window.addEventListener(STUDY_DATA_UPDATED_EVENT, onUpdated);
    return () => {
      active = false;
      window.removeEventListener(STUDY_DATA_UPDATED_EVENT, onUpdated);
    };
  }, [lesson.id, lesson.track, refreshProgress]);

  async function handleToggleCompleted() {
    if (savingCompletion) return;
    const nextValue = !completed;
    setSavingCompletion(true);
    try {
      const updated = await setLessonCompleted(lesson.id, lesson.track, nextValue);
      setCompleted(updated.completed);
    } finally {
      setSavingCompletion(false);
    }
  }

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="transition hover:text-white">
          Trang chủ
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/tracks/${lesson.track}`} className="transition hover:text-white">
          {resolvedTrackTitle}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-slate-200">{resolvedModuleTitle}</span>
      </nav>

      <header className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                  isSql
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-sky-500/15 text-sky-300"
                }`}
              >
                {resolvedTrackTitle}
              </span>
              <span className="text-xs text-slate-400">{resolvedModuleTitle}</span>
            </div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">{lesson.title}</h1>
          </div>

          <span
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
              completed
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-slate-700 bg-slate-800 text-slate-300"
            }`}
          >
            {completed ? "Đã hoàn thành" : "Đang học"}
          </span>
        </div>
      </header>

      <YoutubeSegmentPlayer key={lesson.id} videoRefs={lesson.videoRefs} lessonTitle={lesson.title} />

      <MarkdownArticle markdown={markdown} />

      <DialectComparisonBox dialectNotes={lesson.dialectNotes} />

      {lesson.attributions && lesson.attributions.length > 0 && (
        <section
          aria-label="Nguồn tham khảo và bản quyền"
          className="rounded-2xl border border-slate-800 bg-slate-900/60 px-5 py-4"
        >
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Nguồn tham khảo &amp; Giấy phép
          </h2>
          <ul className="mt-2.5 space-y-2 text-sm">
            {lesson.attributions.map((attr, idx) => (
              <li
                key={`${attr.url}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/60 px-3.5 py-2"
              >
                <a
                  href={attr.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-sky-400 transition hover:text-sky-300 hover:underline"
                >
                  {attr.label} ↗
                </a>
                <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                  {attr.license}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {relatedProblems.length > 0 && (
        <section
          aria-label="Bài tập thực hành liên kết"
          className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-white">
              Bài tập thực hành ({relatedProblems.length})
            </h2>
            <span className="text-xs text-slate-400">
              Chấm tự động trực tiếp trên trình duyệt
            </span>
          </div>

          <ul className="mt-3 space-y-2.5">
            {relatedProblems.map((problem) => {
              const status = problemStatus[problem.id];
              const diffMeta = DIFFICULTY_META[problem.difficulty];
              const statusBadge =
                status === "AC"
                  ? {
                      label: "AC",
                      className: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
                    }
                  : status === "attempted"
                    ? {
                        label: "Đã thử",
                        className: "border-amber-500/40 bg-amber-500/15 text-amber-300",
                      }
                    : {
                        label: "Chưa làm",
                        className: "border-slate-700 bg-slate-800 text-slate-400",
                      };

              return (
                <li key={problem.id}>
                  <Link
                    href={`/tracks/${lesson.track}/problems/${problem.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 px-4 py-3 transition hover:border-slate-600 hover:bg-slate-800/70"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-slate-100">
                          {problem.title}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${diffMeta.className}`}
                        >
                          {diffMeta.label}
                        </span>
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
        </section>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-5 py-4">
        <button
          type="button"
          onClick={() => void handleToggleCompleted()}
          disabled={savingCompletion}
          aria-pressed={completed}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
            completed
              ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
              : "border-slate-700 bg-slate-800 text-slate-100 hover:border-emerald-500/50 hover:bg-slate-700"
          }`}
        >
          <span aria-hidden="true">{completed ? "✓" : "○"}</span>
          <span>{completed ? "Đã hoàn thành bài học" : "Hoàn thành bài học"}</span>
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/tracks/${lesson.track}`}
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Quay lại lộ trình
          </Link>

          {nextLessonHref && (
            <Link
              href={nextLessonHref}
              title={nextLessonTitle ?? undefined}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
            >
              <span>Bài học tiếp theo</span>
              <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </footer>
    </div>
  );
}
