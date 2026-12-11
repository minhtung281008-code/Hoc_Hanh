import { promises as fs } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type { Attribution, Problem, TrackId } from "@/types/curriculum";
import type { JudgeResult, Verdict } from "@/types/judge";
import { loadLesson, loadProblem, loadTrack } from "./loader";
import { runPythonJudgeRequest, type PyodideLike } from "@/lib/judge/python-worker";
import {
  runSqlJudgeRequest,
  type ArrowTableLike,
  type SqlEngineLike,
} from "@/lib/judge/sql-worker";

const SOLUTION_EXT: Record<TrackId, string> = {
  python: "py",
  sql: "sql",
};

const FORBIDDEN_ATTRIBUTION_PATTERNS: ReadonlyArray<{ name: string; re: RegExp }> = [
  { name: "30-Days-Of-Python", re: /30-Days-Of-Python/i },
  { name: "sql-for-data-analysis-3271025", re: /sql-for-data-analysis-3271025/i },
];

const ADAPTED_TAG_RULES: ReadonlyArray<{
  tag: string;
  requiredUrlSubstring: string;
}> = [
  { tag: "mini-project-adapted", requiredUrlSubstring: "Python-World/python-mini-projects" },
  { tag: "northwind-adapted", requiredUrlSubstring: "microsoft/sql-server-samples" },
];

// ------------------------------------------------ Pyodide Offline Singleton

let pyodidePromise: Promise<PyodideLike> | null = null;
const pyodideLoadedPackages = new Set<string>();

async function getOfflinePyodide(): Promise<PyodideLike> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      const { loadPyodide } = await import("pyodide");
      const packageCacheDir = path.resolve(process.cwd(), "node_modules", ".cache", "pyodide");
      const instance = await loadPyodide({ packageCacheDir });
      return instance as unknown as PyodideLike;
    })().catch((err) => {
      pyodidePromise = null;
      throw err;
    });
  }
  return pyodidePromise;
}

export async function runPythonJudgeOffline(
  problem: Problem,
  code: string,
): Promise<JudgeResult> {
  const pyodide = await getOfflinePyodide();
  return runPythonJudgeRequest(
    pyodide,
    { problem, code, mode: "submit" },
    undefined,
    pyodideLoadedPackages,
  );
}

// ------------------------------------------------ DuckDB-Wasm Offline Singleton

let sqlEnginePromise: Promise<SqlEngineLike> | null = null;

async function getOfflineDuckDb(): Promise<SqlEngineLike> {
  if (!sqlEnginePromise) {
    sqlEnginePromise = (async () => {
      const require = createRequire(import.meta.url);
      const duckdbNodeBlockingPath = require.resolve(
        "@duckdb/duckdb-wasm/dist/duckdb-node-blocking.cjs",
      );
      const distDir = path.dirname(duckdbNodeBlockingPath);
      const duckdb = require(duckdbNodeBlockingPath) as {
        createDuckDB: (
          bundles: {
            mvp: { mainModule: string; mainWorker: string };
            eh: { mainModule: string; mainWorker: string };
          },
          logger: unknown,
          runtime: unknown,
        ) => Promise<{
          instantiate: () => Promise<void>;
          open: (config: Record<string, unknown>) => void;
          connect: () => { query: (sql: string) => ArrowTableLike };
        }>;
        VoidLogger: new () => unknown;
        NODE_RUNTIME: unknown;
      };

      const bundles = {
        mvp: {
          mainModule: path.join(distDir, "duckdb-mvp.wasm"),
          mainWorker: path.join(distDir, "duckdb-node-mvp.worker.cjs"),
        },
        eh: {
          mainModule: path.join(distDir, "duckdb-eh.wasm"),
          mainWorker: path.join(distDir, "duckdb-node-eh.worker.cjs"),
        },
      };

      const db = await duckdb.createDuckDB(
        bundles,
        new duckdb.VoidLogger(),
        duckdb.NODE_RUNTIME,
      );
      await db.instantiate();
      db.open({});
      const conn = db.connect();

      return {
        query: async (sql: string): Promise<ArrowTableLike> => conn.query(sql),
      };
    })().catch((err) => {
      sqlEnginePromise = null;
      throw err;
    });
  }
  return sqlEnginePromise;
}

export async function runSqlJudgeOffline(
  problem: Problem,
  sql: string,
): Promise<JudgeResult> {
  const engine = await getOfflineDuckDb();
  return runSqlJudgeRequest(engine, { problem, code: sql, mode: "submit" });
}

// ------------------------------------------------ Solution Verification

export async function verifyProblemSolution(
  track: TrackId,
  problemId: string,
  rootDir?: string,
): Promise<{ refVerdict: Verdict; starterVerdict: Verdict; maxCaseMs: number }> {
  const root = path.resolve(rootDir ?? process.cwd());
  const problem = await loadProblem(track, problemId, root);
  const solutionPath = path.join(
    root,
    "content",
    "solutions",
    track,
    `${problemId}.${SOLUTION_EXT[track]}`,
  );
  const refCode = await fs.readFile(solutionPath, "utf8");

  const runJudge = track === "python" ? runPythonJudgeOffline : runSqlJudgeOffline;
  const refResult = await runJudge(problem, refCode);
  const starterResult = await runJudge(problem, problem.starterCode);
  const maxCaseMs = refResult.caseDetails.reduce(
    (max, detail) => Math.max(max, detail.runtimeMs),
    0,
  );

  return {
    refVerdict: refResult.verdict,
    starterVerdict: starterResult.verdict,
    maxCaseMs,
  };
}

// ------------------------------------------------ Attribution Compliance

type ProblemWithOptionalAttributions = Problem & { attributions?: Attribution[] };

function checkForbiddenAttributions(
  attributions: Attribution[] | undefined,
  ownerLabel: string,
  errors: string[],
): void {
  for (const attr of attributions ?? []) {
    const haystack = `${attr.url ?? ""} ${attr.label ?? ""}`;
    for (const forbidden of FORBIDDEN_ATTRIBUTION_PATTERNS) {
      if (forbidden.re.test(haystack)) {
        errors.push(
          `${ownerLabel}: forbidden attribution source "${forbidden.name}" found in "${attr.url || attr.label}"`,
        );
      }
    }
  }
}

function hasValidMitAttribution(
  attributions: Attribution[],
  requiredUrlSubstring: string,
): boolean {
  return attributions.some(
    (attr) =>
      typeof attr.license === "string" &&
      attr.license.trim().toUpperCase() === "MIT" &&
      typeof attr.url === "string" &&
      attr.url.includes(requiredUrlSubstring),
  );
}

export async function verifyAttributionCompliance(
  rootDir?: string,
): Promise<{ valid: boolean; errors: string[] }> {
  const root = path.resolve(rootDir ?? process.cwd());
  const errors: string[] = [];

  for (const trackId of ["python", "sql"] as const) {
    const track = await loadTrack(trackId, root);
    const lessonAttrsByProblemId = new Map<string, Attribution[]>();

    for (const mod of track.modules) {
      for (const lessonId of mod.lessonIds) {
        const { lesson } = await loadLesson(trackId, lessonId, root);
        const lessonLabel = `lesson ${trackId}/${lessonId}`;
        checkForbiddenAttributions(lesson.attributions, lessonLabel, errors);

        if (lesson.attributions && lesson.attributions.length > 0) {
          for (const relatedId of lesson.relatedProblemIds ?? []) {
            const existing = lessonAttrsByProblemId.get(relatedId) ?? [];
            existing.push(...lesson.attributions);
            lessonAttrsByProblemId.set(relatedId, existing);
          }
        }
      }
    }

    for (const mod of track.modules) {
      for (const problemId of mod.problemIds) {
        const problem = (await loadProblem(
          trackId,
          problemId,
          root,
        )) as ProblemWithOptionalAttributions;
        const problemLabel = `problem ${trackId}/${problemId}`;
        checkForbiddenAttributions(problem.attributions, problemLabel, errors);

        const combinedAttributions: Attribution[] = [
          ...(problem.attributions ?? []),
          ...(lessonAttrsByProblemId.get(problemId) ?? []),
        ];

        for (const rule of ADAPTED_TAG_RULES) {
          if ((problem.tags ?? []).includes(rule.tag)) {
            if (!hasValidMitAttribution(combinedAttributions, rule.requiredUrlSubstring)) {
              errors.push(
                `${problemLabel}: tag "${rule.tag}" requires an attribution with license "MIT" and URL referencing "${rule.requiredUrlSubstring}"`,
              );
            }
          }
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
