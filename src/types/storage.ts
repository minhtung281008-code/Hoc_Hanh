import type { TrackId } from "./curriculum";
import type { Verdict } from "./judge";

export type StudyPrefs = {
  theme: "light" | "dark";
  splitRatio: number;
  lastVisitedPath: string;
  activeTrack: TrackId;
};

export type LessonProgress = {
  lessonId: string;
  track: TrackId;
  completed: boolean;
  completedAt?: string;
  lastOpenedAt: string;
};

export type CodeDraft = {
  problemId: string;
  code: string;
  updatedAt: string;
};

export type SubmissionRecord = {
  id: string;
  problemId: string;
  track: TrackId;
  code: string;
  verdict: Verdict;
  failedTestIndex?: number;
  errorMessage?: string;
  runtimeMs: number;
  createdAt: string;
};

export type BackupPayload = {
  schemaVersion: 1;
  exportedAt: string;
  lessonProgress: LessonProgress[];
  codeDrafts: CodeDraft[];
  submissions: SubmissionRecord[];
};

export type ImportMode = "overwrite" | "smartMerge";
