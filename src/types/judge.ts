import type { Problem } from "./curriculum";

export type Verdict = "AC" | "WA" | "RE" | "TLE";

export type RuntimeStatus = {
  track: "python" | "sql";
  phase: "idle" | "loading" | "ready" | "error";
  message: string;
};

export type CaseRunDetail = {
  caseId: string;
  index: number;
  isHidden: boolean;
  passed: boolean;
  runtimeMs: number;
  stdin?: string;
  expectedStdout?: string;
  actualStdout?: string;
  expectedJson?: unknown;
  actualJson?: unknown;
  seedSql?: string;
  expectedTable?: { columns: string[]; rows: unknown[][] };
  actualTable?: { columns: string[]; rows: unknown[][] };
  errorMessage?: string;
};

export type JudgeRequest = {
  problem: Problem;
  code: string;
  mode: "sample" | "submit";
};

export type JudgeResult = {
  verdict: Verdict;
  runtimeMs: number;
  passedCount: number;
  totalCount: number;
  failedTestIndex?: number;
  errorMessage?: string;
  structuralHint?: string;
  caseDetails: CaseRunDetail[];
};
