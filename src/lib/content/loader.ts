import { promises as fs } from "node:fs";
import path from "node:path";
import type { Lesson, Problem, Track, TrackId } from "@/types/curriculum";

function resolveRoot(rootDir?: string): string {
  return path.resolve(rootDir ?? process.cwd());
}

async function readJson<T>(file: string): Promise<T> {
  const text = await fs.readFile(file, "utf8");
  return JSON.parse(text.replace(/^\uFEFF/, "")) as T;
}

export async function loadTrack(trackId: TrackId, rootDir?: string): Promise<Track> {
  return readJson<Track>(path.join(resolveRoot(rootDir), "content", "tracks", `${trackId}.json`));
}

function resolveContainedPath(baseDir: string, targetPath: string): string {
  const normalizedBase = path.resolve(baseDir);
  const resolved = path.resolve(normalizedBase, targetPath);
  if (resolved === normalizedBase || !resolved.startsWith(normalizedBase + path.sep)) {
    throw new Error(`Path "${targetPath}" escapes allowed directory`);
  }
  return resolved;
}

export async function loadLesson(
  trackId: TrackId,
  lessonId: string,
  rootDir?: string,
): Promise<{ lesson: Lesson; markdown: string }> {
  const root = resolveRoot(rootDir);
  const lesson = await readJson<Lesson>(
    path.join(root, "content", "lessons", trackId, `${lessonId}.json`),
  );
  const mdxFullPath = resolveContainedPath(root, lesson.contentMdxPath);
  const markdown = await fs.readFile(mdxFullPath, "utf8");
  return { lesson, markdown };
}

export async function loadProblem(
  trackId: TrackId,
  problemId: string,
  rootDir?: string,
): Promise<Problem> {
  return readJson<Problem>(
    path.join(resolveRoot(rootDir), "content", "problems", trackId, `${problemId}.json`),
  );
}
