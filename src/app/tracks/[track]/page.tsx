import { notFound } from "next/navigation";
import type { TrackId } from "@/types/curriculum";
import { loadLesson, loadProblem, loadTrack } from "@/lib/content/loader";
import {
  TrackRoadmapClient,
  type LessonSummary,
  type ProblemSummary,
} from "@/components/TrackRoadmapClient";

export const dynamicParams = false;

export function generateStaticParams(): { track: TrackId }[] {
  return [{ track: "python" }, { track: "sql" }];
}

function isTrackId(value: string): value is TrackId {
  return value === "python" || value === "sql";
}

export default async function TrackRoadmapPage({
  params,
}: {
  params: Promise<{ track: string }>;
}) {
  const { track: trackParam } = await params;
  if (!isTrackId(trackParam)) {
    notFound();
  }

  const track = await loadTrack(trackParam);
  const allLessonIds = track.modules.flatMap((m) => m.lessonIds);
  const allProblemIds = track.modules.flatMap((m) => m.problemIds);

  const [lessonEntries, problemEntries] = await Promise.all([
    Promise.all(
      allLessonIds.map(async (id): Promise<[string, LessonSummary]> => {
        const { lesson } = await loadLesson(trackParam, id);
        const videoDurationSec = (lesson.videoRefs ?? []).reduce(
          (sum, ref) => sum + Math.max(0, ref.endSec - ref.startSec),
          0,
        );
        return [
          id,
          {
            id: lesson.id,
            title: lesson.title,
            videoDurationSec,
            videoSegmentCount: lesson.videoRefs?.length ?? 0,
          },
        ];
      }),
    ),
    Promise.all(
      allProblemIds.map(async (id): Promise<[string, ProblemSummary]> => {
        const problem = await loadProblem(trackParam, id);
        return [
          id,
          {
            id: problem.id,
            title: problem.title,
            difficulty: problem.difficulty,
            tags: problem.tags,
          },
        ];
      }),
    ),
  ]);

  return (
    <TrackRoadmapClient
      track={track}
      lessonsById={Object.fromEntries(lessonEntries)}
      problemsById={Object.fromEntries(problemEntries)}
    />
  );
}
