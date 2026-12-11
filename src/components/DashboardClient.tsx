"use client";

import { useCallback, useEffect, useState } from "react";
import type { Track, TrackId } from "@/types/curriculum";
import type { LessonProgress } from "@/types/storage";
import { getAllLessonProgress, getProblemStatusMap } from "@/lib/storage/db";
import { getPrefs } from "@/lib/storage/prefs";
import { STUDY_DATA_UPDATED_EVENT } from "./BackupModal";
import { TrackCard } from "./TrackCard";

export interface DashboardClientProps {
  pythonTrack: Track;
  sqlTrack: Track;
}

function getTrackIds(track: Track) {
  const lessonIds = track.modules.flatMap((m) => m.lessonIds);
  const problemIds = track.modules.flatMap((m) => m.problemIds);
  return { lessonIds, problemIds };
}

function resolveContinueHref(
  track: Track,
  lessonIds: string[],
  progress: Record<string, LessonProgress>,
): string {
  if (lessonIds.length === 0) return `/tracks/${track.id}`;

  const openedIncomplete = lessonIds
    .map((id) => progress[id])
    .filter((p): p is LessonProgress => Boolean(p && !p.completed))
    .sort((a, b) => Date.parse(b.lastOpenedAt) - Date.parse(a.lastOpenedAt));

  if (openedIncomplete.length > 0) {
    return `/tracks/${track.id}/lessons/${openedIncomplete[0].lessonId}`;
  }

  const firstIncomplete = lessonIds.find((id) => !progress[id]?.completed);
  if (firstIncomplete) {
    return `/tracks/${track.id}/lessons/${firstIncomplete}`;
  }

  const mostRecent = lessonIds
    .map((id) => progress[id])
    .filter((p): p is LessonProgress => Boolean(p))
    .sort((a, b) => Date.parse(b.lastOpenedAt) - Date.parse(a.lastOpenedAt));

  const targetId = mostRecent[0]?.lessonId ?? lessonIds[0];
  return `/tracks/${track.id}/lessons/${targetId}`;
}

export function DashboardClient({ pythonTrack, sqlTrack }: DashboardClientProps) {
  const [lessonProgress, setLessonProgress] = useState<Record<string, LessonProgress>>({});
  const [problemStatus, setProblemStatus] = useState<Record<string, "AC" | "attempted">>({});
  const [activeTrack, setActiveTrack] = useState<TrackId>("python");

  const loadProgress = useCallback(async () => {
    const [lessons, problems] = await Promise.all([
      getAllLessonProgress(),
      getProblemStatusMap(),
    ]);
    setLessonProgress(lessons);
    setProblemStatus(problems);
    setActiveTrack(getPrefs().activeTrack);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [lessons, problems] = await Promise.all([
        getAllLessonProgress(),
        getProblemStatusMap(),
      ]);
      if (!active) return;
      setLessonProgress(lessons);
      setProblemStatus(problems);
      setActiveTrack(getPrefs().activeTrack);
    })();

    const onUpdated = () => {
      void loadProgress();
    };
    window.addEventListener(STUDY_DATA_UPDATED_EVENT, onUpdated);
    return () => {
      active = false;
      window.removeEventListener(STUDY_DATA_UPDATED_EVENT, onUpdated);
    };
  }, [loadProgress]);

  const pyIds = getTrackIds(pythonTrack);
  const sqlIds = getTrackIds(sqlTrack);

  const pyCompleted = pyIds.lessonIds.filter((id) => lessonProgress[id]?.completed).length;
  const sqlCompleted = sqlIds.lessonIds.filter((id) => lessonProgress[id]?.completed).length;

  const pyAc = pyIds.problemIds.filter((id) => problemStatus[id] === "AC").length;
  const sqlAc = sqlIds.problemIds.filter((id) => problemStatus[id] === "AC").length;

  const totalLessons = pyIds.lessonIds.length + sqlIds.lessonIds.length;
  const totalCompleted = pyCompleted + sqlCompleted;
  const totalProblems = pyIds.problemIds.length + sqlIds.problemIds.length;
  const totalAc = pyAc + sqlAc;
  const overallItems = totalLessons + totalProblems;
  const overallPct =
    overallItems > 0 ? Math.round(((totalCompleted + totalAc) / overallItems) * 100) : 0;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-6 sm:p-8">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Học Python &amp; SQL từ con số 0 ngay trên trình duyệt
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
            Hai lộ trình tách biệt rõ ràng giúp bạn học theo đúng nhịp độ: kết hợp bài giảng tiếng
            Việt, video tham khảo gốc theo phân đoạn và hệ thống chấm bài tự động kiểu Codeforces.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <p className="text-xs font-medium text-slate-400">Bài học đã hoàn thành</p>
            <p className="mt-1 text-2xl font-bold text-white">
              {totalCompleted} <span className="text-sm font-normal text-slate-400">/ {totalLessons}</span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <p className="text-xs font-medium text-slate-400">Bài tập đạt AC</p>
            <p className="mt-1 text-2xl font-bold text-emerald-400">
              {totalAc} <span className="text-sm font-normal text-slate-400">/ {totalProblems}</span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <p className="text-xs font-medium text-slate-400">Tổng tiến độ cá nhân</p>
            <p className="mt-1 text-2xl font-bold text-sky-400">{overallPct}%</p>
          </div>
        </div>
      </section>

      <section aria-label="Danh sách lộ trình học" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TrackCard
          track={pythonTrack}
          completedLessons={pyCompleted}
          totalLessons={pyIds.lessonIds.length}
          acProblems={pyAc}
          totalProblems={pyIds.problemIds.length}
          continueHref={resolveContinueHref(pythonTrack, pyIds.lessonIds, lessonProgress)}
          isActiveTrack={activeTrack === "python"}
        />
        <TrackCard
          track={sqlTrack}
          completedLessons={sqlCompleted}
          totalLessons={sqlIds.lessonIds.length}
          acProblems={sqlAc}
          totalProblems={sqlIds.problemIds.length}
          continueHref={resolveContinueHref(sqlTrack, sqlIds.lessonIds, lessonProgress)}
          isActiveTrack={activeTrack === "sql"}
        />
      </section>
    </div>
  );
}
