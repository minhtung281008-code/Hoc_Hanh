import { notFound } from "next/navigation";
import type { TrackId } from "@/types/curriculum";
import { loadProblem, loadTrack } from "@/lib/content/loader";
import { ProblemSplitView } from "@/components/ProblemSplitView";

export const dynamicParams = false;

function isTrackId(value: string): value is TrackId {
  return value === "python" || value === "sql";
}

export async function generateStaticParams(): Promise<{ track: TrackId; problemId: string }[]> {
  const tracks = await Promise.all([loadTrack("python"), loadTrack("sql")]);
  return tracks.flatMap((track) =>
    track.modules.flatMap((mod) =>
      mod.problemIds.map((problemId) => ({
        track: track.id,
        problemId,
      })),
    ),
  );
}

export default async function ProblemWorkspacePage({
  params,
}: {
  params: Promise<{ track: string; problemId: string }>;
}) {
  const { track: trackParam, problemId } = await params;
  if (!isTrackId(trackParam)) {
    notFound();
  }

  const track = await loadTrack(trackParam);
  const orderedProblemIds = track.modules.flatMap((m) => m.problemIds);
  const currentIndex = orderedProblemIds.indexOf(problemId);
  if (currentIndex === -1) {
    notFound();
  }

  const problem = await loadProblem(trackParam, problemId);
  const moduleObj = track.modules.find((m) => m.id === problem.moduleId);

  const prevProblemId = currentIndex > 0 ? orderedProblemIds[currentIndex - 1] : null;
  const nextProblemId =
    currentIndex + 1 < orderedProblemIds.length ? orderedProblemIds[currentIndex + 1] : null;

  return (
    <ProblemSplitView
      key={problem.id}
      problem={problem}
      trackTitle={track.title}
      moduleTitle={moduleObj?.title ?? problem.moduleId}
      prevProblemHref={prevProblemId ? `/tracks/${trackParam}/problems/${prevProblemId}` : null}
      nextProblemHref={nextProblemId ? `/tracks/${trackParam}/problems/${nextProblemId}` : null}
    />
  );
}
