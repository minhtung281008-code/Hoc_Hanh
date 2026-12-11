"use client";

import { useState } from "react";
import type { VideoRef } from "@/types/curriculum";

export interface YoutubeSegmentPlayerProps {
  videoRefs?: VideoRef[];
  lessonTitle?: string;
}

function formatTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function YoutubeSegmentPlayer({ videoRefs, lessonTitle }: YoutubeSegmentPlayerProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!videoRefs || videoRefs.length === 0) {
    return (
      <section
        aria-label="Ghi chú bài học bổ sung"
        className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 px-5 py-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold text-indigo-200">
            Bài học bổ sung Data Science
          </span>
          <span className="text-xs text-slate-400">Biên soạn trực tiếp bằng tiếng Việt</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          Đây là bài học bổ sung chuyên sâu cho lộ trình Data Science (NumPy, Pandas, CTEs, Window
          Functions) nên không gắn video cắt đoạn. Bạn hãy đọc trực tiếp bài giảng và thực hành ngay
          ở phần bài tập bên dưới.
        </p>
      </section>
    );
  }

  const safeIndex = activeIndex < videoRefs.length ? activeIndex : 0;
  const activeRef = videoRefs[safeIndex];
  const embedSrc = `https://www.youtube-nocookie.com/embed/${activeRef.youtubeId}?start=${activeRef.startSec}&end=${activeRef.endSec}&rel=0`;
  const externalHref = `https://www.youtube.com/watch?v=${activeRef.youtubeId}&t=${activeRef.startSec}s`;
  const iframeTitle = `Video tham khảo gốc (EN) - ${activeRef.label || lessonTitle || activeRef.youtubeId}`;

  return (
    <section
      aria-label="Video tham khảo gốc theo phân đoạn"
      className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
            Video tham khảo gốc (EN)
          </span>
          <span className="text-xs text-slate-400">
            Phân đoạn {safeIndex + 1}/{videoRefs.length}: {formatTimestamp(activeRef.startSec)} –{" "}
            {formatTimestamp(activeRef.endSec)}
          </span>
        </div>

        <a
          href={externalHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
        >
          Mở trên YouTube ({formatTimestamp(activeRef.startSec)}) ↗
        </a>
      </div>

      <div className="aspect-video w-full bg-black">
        <iframe
          key={`${activeRef.youtubeId}-${activeRef.startSec}-${activeRef.endSec}`}
          src={embedSrc}
          title={iframeTitle}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>

      <div className="border-t border-slate-800 bg-slate-950/60 px-5 py-3.5">
        <div className="text-xs font-medium text-slate-400">Chọn phân đoạn video:</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {videoRefs.map((ref, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={`${ref.youtubeId}-${ref.startSec}-${ref.endSec}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-pressed={isActive}
                className={`rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition ${
                  isActive
                    ? "border-sky-400/60 bg-sky-500/20 text-sky-200"
                    : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white"
                }`}
              >
                {ref.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
