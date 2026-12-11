export type TrackId = "python" | "sql";

export interface VideoRef {
  youtubeId: string;
  startSec: number;
  endSec: number;
  label: string;
}

export interface VideoSegmentRange {
  startSec: number;
  endSec: number;
  label?: string;
}

export interface VideoIndexEntry {
  youtubeId: string;
  track: TrackId;
  title: string;
  maxAllowedSec: number;
  excludedNote: string;
  modules: Record<string, VideoSegmentRange[]>;
}

export interface VideoIndexCatalog {
  videos: Record<string, VideoIndexEntry>;
  gapFillModules: string[];
}

export interface DialectNote {
  topic: string;
  duckdb: string;
  mysql: string;
  tsql?: string;
}

export interface Attribution {
  label: string;
  url: string;
  license: string;
}

export interface Module {
  id: string;
  order: number;
  title: string;
  summary: string;
  lessonIds: string[];
  problemIds: string[];
}

export interface Track {
  id: TrackId;
  title: string;
  description: string;
  modules: Module[];
}

export interface Lesson {
  id: string;
  track: TrackId;
  moduleId: string;
  title: string;
  videoRefs?: VideoRef[];
  dialectNotes?: DialectNote[];
  contentMdxPath: string;
  attributions?: Attribution[];
  relatedProblemIds: string[];
}

export interface TestCase {
  id: string;
  stdin?: string;
  expectedStdout?: string;
  inputFiles?: Record<string, string>;
  expectedJson?: unknown;
  seedSql?: string;
  expectedTable?: {
    columns: string[];
    rows: (string | number | boolean | null)[][];
  };
}

export interface PythonConfig {
  gradingMode: "stdin_stdout" | "function_harness";
  requiredPackages: ("numpy" | "pandas")[];
  entryFunction?: string;
  floatTolerance?: number;
  orderSensitive?: boolean;
  harnessCode?: string;
}

export interface SqlConfig {
  gradingMode: "query_result" | "mutation_check";
  orderSensitive: boolean;
  floatTolerance?: number;
  verifyQuery?: string;
}

export interface Problem {
  id: string;
  track: TrackId;
  moduleId: string;
  title: string;
  difficulty: "easy" | "medium" | "challenge";
  tags: string[];
  timeLimitMs: number;
  statementMd: string;
  starterCode: string;
  pythonConfig?: PythonConfig;
  sqlConfig?: SqlConfig;
  sampleCases: TestCase[];
  hiddenCases: TestCase[];
}
