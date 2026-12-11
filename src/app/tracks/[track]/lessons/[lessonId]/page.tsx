import { notFound } from "next/navigation";
import type { TrackId } from "@/types/curriculum";
import { loadLesson, loadProblem, loadTrack } from "@/lib/content/loader";
import {
  LessonWorkspaceClient,
  type RelatedProblemCard,
} from "@/components/LessonWorkspaceClient";

export const dynamicParams = false;

function isTrackId(value: string): value is TrackId {
  return value === "python" || value === "sql";
}

export async function generateStaticParams(): Promise<{ track: TrackId; lessonId: string }[]> {
  const tracks = await Promise.all([loadTrack("python"), loadTrack("sql")]);
  return tracks.flatMap((track) =>
    track.modules.flatMap((mod) =>
      mod.lessonIds.map((lessonId) => ({
        track: track.id,
        lessonId,
      })),
    ),
  );
}

export default async function LessonWorkspacePage({
  params,
}: {
  params: Promise<{ track: string; lessonId: string }>;
}) {
  const { track: trackParam, lessonId } = await params;
  if (!isTrackId(trackParam)) {
    notFound();
  }

  const track = await loadTrack(trackParam);
  const orderedLessonIds = track.modules.flatMap((m) => m.lessonIds);
  const currentIndex = orderedLessonIds.indexOf(lessonId);
  if (currentIndex === -1) {
    notFound();
  }

  const { lesson, markdown } = await loadLesson(trackParam, lessonId);
  const moduleObj = track.modules.find((m) => m.id === lesson.moduleId);

  const nextLessonId =
    currentIndex + 1 < orderedLessonIds.length ? orderedLessonIds[currentIndex + 1] : null;
  const nextLessonHref = nextLessonId ? `/tracks/${trackParam}/lessons/${nextLessonId}` : null;

  const [relatedProblems, nextLessonData] = await Promise.all([
    Promise.all(
      lesson.relatedProblemIds.map(async (problemId): Promise<RelatedProblemCard> => {
        const problem = await loadProblem(trackParam, problemId);
        return {
          id: problem.id,
          title: problem.title,
          difficulty: problem.difficulty,
          tags: problem.tags,
        };
      }),
    ),
    nextLessonId ? loadLesson(trackParam, nextLessonId) : Promise.resolve(null),
  ]);

  return (
    <LessonWorkspaceClient
      key={lesson.id}
      lesson={lesson}
      markdown={markdown}
      relatedProblems={relatedProblems}
      nextLessonHref={nextLessonHref}
      trackTitle={track.title}
      moduleTitle={moduleObj?.title ?? lesson.moduleId}
      nextLessonTitle={nextLessonData?.lesson.title ?? null}
    />
  );
}
