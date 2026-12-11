import { describe, it, expect, afterEach } from "vitest";
import type { Problem } from "@/types/curriculum";
import type { JudgeRequest, JudgeResult, RuntimeStatus } from "@/types/judge";
import {
  validateSqlModeGuard,
  runSqlJudgeRequest,
  extractArrowTable,
  normalizeSqlValue,
  SCHEMA_RESET_SQL,
  type ArrowTableLike,
  type SqlEngineLike,
  type SqlWorkerOutbound,
} from "@/lib/judge/sql-worker";
import {
  JudgeWorkerManager,
  type WorkerFactory,
  type WorkerLike,
} from "@/lib/judge/worker-manager";

function makeArrowTable(
  columns: { name: string; type?: string }[],
  rows: unknown[][],
): ArrowTableLike {
  return {
    schema: {
      fields: columns.map((c) => ({
        name: c.name,
        type: c.type ? { toString: () => c.type! } : undefined,
      })),
    },
    numRows: rows.length,
    getChildAt(colIdx: number) {
      return {
        length: rows.length,
        get(rowIdx: number) {
          return rows[rowIdx]?.[colIdx];
        },
      };
    },
  };
}

class FakeWorker implements WorkerLike {
  terminated = false;
  private messageListeners = new Set<(ev: { data: unknown }) => void>();
  private errorListeners = new Set<(ev: { message?: string; error?: unknown }) => void>();
  private onPostMessage: (msg: unknown, worker: FakeWorker) => void;

  constructor(onPostMessage: (msg: unknown, worker: FakeWorker) => void) {
    this.onPostMessage = onPostMessage;
  }

  postMessage(message: unknown): void {
    if (this.terminated) return;
    this.onPostMessage(message, this);
  }

  terminate(): void {
    this.terminated = true;
  }

  emitMessage(data: unknown): void {
    if (this.terminated) return;
    for (const fn of this.messageListeners) {
      fn({ data });
    }
  }

  emitError(message: string): void {
    if (this.terminated) return;
    for (const fn of this.errorListeners) {
      fn({ message });
    }
  }

  addEventListener(type: "message" | "error", listener: (ev: never) => void): void {
    if (type === "message") {
      this.messageListeners.add(listener as (ev: { data: unknown }) => void);
    }
    if (type === "error") {
      this.errorListeners.add(listener as (ev: { message?: string; error?: unknown }) => void);
    }
  }

  removeEventListener(type: "message" | "error", listener: (ev: never) => void): void {
    if (type === "message") {
      this.messageListeners.delete(listener as (ev: { data: unknown }) => void);
    }
    if (type === "error") {
      this.errorListeners.delete(listener as (ev: { message?: string; error?: unknown }) => void);
    }
  }
}

const selectProblem: Problem = {
  id: "sql-select-users",
  track: "sql",
  moduleId: "sql-m1",
  title: "Select Active Users",
  difficulty: "easy",
  tags: ["select", "where"],
  timeLimitMs: 1000,
  statementMd: "Return id and name of all active users ordered by id.",
  starterCode: "SELECT id, name FROM users;",
  sqlConfig: {
    gradingMode: "query_result",
    orderSensitive: true,
  },
  sampleCases: [
    {
      id: "s1",
      seedSql:
        "CREATE TABLE users (id INT, name VARCHAR); INSERT INTO users VALUES (1, 'Alice');",
      expectedTable: {
        columns: ["id", "name"],
        rows: [[1, "Alice"]],
      },
    },
  ],
  hiddenCases: [
    {
      id: "h1",
      seedSql:
        "CREATE TABLE users (id INT, name VARCHAR); INSERT INTO users VALUES (1, 'Alice'), (2, 'SecretBob');",
      expectedTable: {
        columns: ["id", "name"],
        rows: [
          [1, "Alice"],
          [2, "SecretBob"],
        ],
      },
    },
    {
      id: "h2",
      seedSql:
        "CREATE TABLE users (id INT, name VARCHAR); INSERT INTO users VALUES (3, 'Charlie');",
      expectedTable: {
        columns: ["id", "name"],
        rows: [[3, "Charlie"]],
      },
    },
  ],
};

const updatePricesProblem: Problem = {
  id: "sql-update-prices",
  track: "sql",
  moduleId: "sql-m4",
  title: "Clamp Negative Prices",
  difficulty: "medium",
  tags: ["update", "dml"],
  timeLimitMs: 1000,
  statementMd: "Set all negative product prices to 0.",
  starterCode: "UPDATE products SET price = 0 WHERE price < 0;",
  sqlConfig: {
    gradingMode: "mutation_check",
    orderSensitive: true,
    verifyQuery: "SELECT id, price FROM products ORDER BY id;",
  },
  sampleCases: [
    {
      id: "mut-s1",
      seedSql:
        "CREATE TABLE products (id INT, price INT); INSERT INTO products VALUES (1, -5), (2, 10);",
      expectedTable: {
        columns: ["id", "price"],
        rows: [
          [1, 0],
          [2, 10],
        ],
      },
    },
  ],
  hiddenCases: [
    {
      id: "mut-h1",
      seedSql:
        "CREATE TABLE products (id INT, price INT); INSERT INTO products VALUES (10, -100), (20, 0);",
      expectedTable: {
        columns: ["id", "price"],
        rows: [
          [10, 0],
          [20, 0],
        ],
      },
    },
  ],
};

describe("validateSqlModeGuard (Review Focus #3)", () => {
  it("blocks destructive SQL or multi-statement injection in query_result mode", () => {
    expect(validateSqlModeGuard("DROP TABLE users;", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("SELECT 1; DELETE FROM users", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("SELECT 1; SELECT 2;", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("INSERT INTO users VALUES (1, 'a');", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("UPDATE users SET name = 'x';", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("DELETE FROM users;", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("ALTER TABLE users ADD COLUMN x INT;", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("CREATE TABLE evil (id INT);", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("TRUNCATE TABLE users;", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("ATTACH 'foo.db';", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("COPY users TO 'out.csv';", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("PRAGMA version;", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("/* stealth */ DROP TABLE users;", "query_result").ok).toBe(false);
    expect(validateSqlModeGuard("-- only comment\n   ", "query_result").ok).toBe(false);
  });

  it("allows valid SELECT, WITH...SELECT, VALUES, comments, and string literals containing DELETE or semicolons", () => {
    expect(validateSqlModeGuard("WITH t AS (SELECT 1) SELECT * FROM t;", "query_result").ok).toBe(true);
    expect(validateSqlModeGuard("SELECT id, name FROM users;", "query_result").ok).toBe(true);
    expect(validateSqlModeGuard("VALUES (1, 'ok'), (2, 'yes');", "query_result").ok).toBe(true);
    expect(
      validateSqlModeGuard(
        "-- fetch label\nSELECT 'DELETE FROM users; DROP TABLE x' AS action /* inline */;",
        "query_result",
      ).ok,
    ).toBe(true);
    expect(
      validateSqlModeGuard(
        "SELECT 'it''s a DELETE; test' AS msg;",
        "query_result",
      ).ok,
    ).toBe(true);
  });

  it("allows DML (UPDATE/DELETE/INSERT) in mutation_check mode while blocking DDL/system commands", () => {
    expect(validateSqlModeGuard("UPDATE products SET price = 0 WHERE price < 0;", "mutation_check").ok).toBe(true);
    expect(validateSqlModeGuard("DELETE FROM logs WHERE age > 30;", "mutation_check").ok).toBe(true);
    expect(validateSqlModeGuard("INSERT INTO audit VALUES (1, 'ok');", "mutation_check").ok).toBe(true);
    expect(validateSqlModeGuard("DROP TABLE products;", "mutation_check").ok).toBe(false);
    expect(validateSqlModeGuard("ALTER TABLE products ADD COLUMN x INT;", "mutation_check").ok).toBe(false);
    expect(validateSqlModeGuard("CREATE TABLE temp (id INT);", "mutation_check").ok).toBe(false);
    expect(validateSqlModeGuard("ATTACH 'evil.db';", "mutation_check").ok).toBe(false);
    expect(validateSqlModeGuard("COPY products TO 'x.csv';", "mutation_check").ok).toBe(false);
    expect(validateSqlModeGuard("PRAGMA database_list;", "mutation_check").ok).toBe(false);
  });
});

describe("extractArrowTable & normalizeSqlValue", () => {
  it("preserves column names even on 0-row empty result sets", () => {
    const emptyArrow = makeArrowTable(
      [{ name: "id" }, { name: "email" }],
      [],
    );
    const table = extractArrowTable(emptyArrow);
    expect(table).toEqual({
      columns: ["id", "email"],
      rows: [],
    });
  });

  it("normalizes DuckDB BigInt, Date, and Timestamp values cleanly", () => {
    expect(normalizeSqlValue(42n)).toBe(42);
    expect(normalizeSqlValue(0n)).toBe(0);
    expect(normalizeSqlValue(null)).toBeNull();
    expect(normalizeSqlValue(undefined)).toBeNull();
    expect(normalizeSqlValue(new Date("2024-05-10T00:00:00.000Z"), { name: "d", type: { toString: () => "Date32<DAY>" } })).toBe("2024-05-10");
    expect(normalizeSqlValue(Date.UTC(2024, 4, 10), { name: "d", type: { toString: () => "Date32<DAY>" } })).toBe("2024-05-10");
    expect(
      normalizeSqlValue(
        new Date("2024-05-10T14:30:00.000Z"),
        { name: "ts", type: { toString: () => "Timestamp<MICROSECOND>" } },
      ),
    ).toBe("2024-05-10T14:30:00.000Z");
    // apache-arrow vector.get() returns epoch ms as a JS number for all Timestamp units;
    // must NOT double-scale to 1970!
    const epochMs2026 = Date.UTC(2026, 4, 10, 14, 30, 0);
    expect(
      normalizeSqlValue(epochMs2026, { name: "ts", type: { toString: () => "Timestamp<MICROSECOND>" } }),
    ).toBe("2026-05-10T14:30:00.000Z");
    expect(
      normalizeSqlValue(epochMs2026, { name: "ts", type: { toString: () => "Timestamp<NANOSECOND>" } }),
    ).toBe("2026-05-10T14:30:00.000Z");
    expect(
      normalizeSqlValue(epochMs2026, { name: "ts", type: { toString: () => "Timestamp<SECOND>" } }),
    ).toBe("2026-05-10T14:30:00.000Z");
    // Raw bigint microseconds still scales properly
    expect(
      normalizeSqlValue(BigInt(epochMs2026) * 1_000n, { name: "ts", type: { toString: () => "Timestamp<MICROSECOND>" } }),
    ).toBe("2026-05-10T14:30:00.000Z");
  });
});

describe("runSqlJudgeRequest (isolation, mutation_check, empty set, hidden redaction)", () => {
  it("resets judge_case schema and runs seedSql BEFORE emitting CASE_EXEC_START for every case", async () => {
    const trace: string[] = [];
    let currentCaseData: [number, string][] = [];

    const engine: SqlEngineLike = {
      async query(sql: string) {
        if (sql === SCHEMA_RESET_SQL) {
          trace.push("SCHEMA_RESET");
          currentCaseData = [];
          return makeArrowTable([], []);
        }
        if (sql.startsWith("CREATE TABLE users")) {
          trace.push(`SEED:${sql.includes("SecretBob") ? "h1" : sql.includes("Charlie") ? "h2" : "s1"}`);
          if (sql.includes("SecretBob")) {
            currentCaseData = [
              [1, "Alice"],
              [2, "SecretBob"],
            ];
          } else if (sql.includes("Charlie")) {
            currentCaseData = [[3, "Charlie"]];
          } else {
            currentCaseData = [[1, "Alice"]];
          }
          return makeArrowTable([], []);
        }
        trace.push("USER_SQL");
        return makeArrowTable(
          [{ name: "id" }, { name: "name" }],
          currentCaseData.map(([id, name]) => [BigInt(id), name]),
        );
      },
    };

    const result = await runSqlJudgeRequest(
      engine,
      {
        problem: selectProblem,
        code: "SELECT id, name FROM users ORDER BY id;",
        mode: "submit",
      },
      (ev: SqlWorkerOutbound) => {
        if (ev.type === "CASE_EXEC_START") {
          trace.push(`CASE_EXEC_START:${ev.caseIndex}`);
        }
      },
    );

    expect(result.verdict).toBe("AC");
    expect(result.passedCount).toBe(3);
    expect(result.totalCount).toBe(3);
    expect(trace).toEqual([
      "SCHEMA_RESET",
      "SEED:s1",
      "CASE_EXEC_START:0",
      "USER_SQL",
      "SCHEMA_RESET",
      "SEED:h1",
      "CASE_EXEC_START:1",
      "USER_SQL",
      "SCHEMA_RESET",
      "SEED:h2",
      "CASE_EXEC_START:2",
      "USER_SQL",
    ]);
    // Hidden case details are redacted even on AC
    expect(result.caseDetails[0].isHidden).toBe(false);
    expect(result.caseDetails[0].expectedTable).toBeDefined();
    expect(result.caseDetails[1].isHidden).toBe(true);
    expect(result.caseDetails[1].seedSql).toBeUndefined();
    expect(result.caseDetails[1].expectedTable).toBeUndefined();
    expect(result.caseDetails[1].actualTable).toBeUndefined();
  });

  it("grades mutation_check via verifyQuery and isolates per-case schema state", async () => {
    const executedSql: string[] = [];
    let products: { id: number; price: number }[] = [];

    const engine: SqlEngineLike = {
      async query(sql: string) {
        executedSql.push(sql);
        if (sql === SCHEMA_RESET_SQL) {
          products = [];
          return makeArrowTable([], []);
        }
        if (sql.includes("INSERT INTO products VALUES (1, -5)")) {
          products = [
            { id: 1, price: -5 },
            { id: 2, price: 10 },
          ];
          return makeArrowTable([], []);
        }
        if (sql.includes("INSERT INTO products VALUES (10, -100)")) {
          products = [
            { id: 10, price: -100 },
            { id: 20, price: 0 },
          ];
          return makeArrowTable([], []);
        }
        if (sql.trim().toUpperCase().startsWith("UPDATE PRODUCTS")) {
          products = products.map((p) => (p.price < 0 ? { ...p, price: 0 } : p));
          return makeArrowTable([], []);
        }
        if (sql === updatePricesProblem.sqlConfig!.verifyQuery) {
          return makeArrowTable(
            [{ name: "id" }, { name: "price" }],
            products.map((p) => [p.id, p.price]),
          );
        }
        throw new Error(`Unexpected SQL: ${sql}`);
      },
    };

    const res = await runSqlJudgeRequest(
      engine,
      {
        problem: updatePricesProblem,
        code: "UPDATE products SET price = 0 WHERE price < 0;",
        mode: "submit",
      },
      () => {},
    );

    expect(res.verdict).toBe("AC");
    expect(res.passedCount).toBe(2);
    expect(res.totalCount).toBe(2);
    expect(executedSql.filter((s) => s === SCHEMA_RESET_SQL)).toHaveLength(2);
    expect(executedSql.filter((s) => s === updatePricesProblem.sqlConfig!.verifyQuery)).toHaveLength(2);
  });

  it("redacts hidden-case seedSql, expectedTable, actualTable, and value hints on WA (Review Focus #1)", async () => {
    let caseIdx = 0;
    const engine: SqlEngineLike = {
      async query(sql: string) {
        if (sql === SCHEMA_RESET_SQL || sql.startsWith("CREATE TABLE")) {
          return makeArrowTable([], []);
        }
        caseIdx++;
        // Case 1 (sample): matches [[1, "Alice"]]
        // Case 2 (hidden): returns only [[1, "Alice"]] instead of 2 rows -> WA on hidden
        return makeArrowTable(
          [{ name: "id" }, { name: "name" }],
          [[1, "Alice"]],
        );
      },
    };

    const waHidden = await runSqlJudgeRequest(
      engine,
      {
        problem: selectProblem,
        code: "SELECT id, name FROM users WHERE id = 1;",
        mode: "submit",
      },
      () => {},
    );

    expect(waHidden.verdict).toBe("WA");
    expect(waHidden.failedTestIndex).toBe(2);
    expect(waHidden.passedCount).toBe(1);
    expect(waHidden.totalCount).toBe(3);
    // Fail-fast: case 3 never ran
    expect(caseIdx).toBe(2);
    expect(waHidden.caseDetails).toHaveLength(2);
    const hiddenDetail = waHidden.caseDetails.at(-1)!;
    expect(hiddenDetail.isHidden).toBe(true);
    expect(hiddenDetail.seedSql).toBeUndefined();
    expect(hiddenDetail.expectedTable).toBeUndefined();
    expect(hiddenDetail.actualTable).toBeUndefined();
    // Row count mismatch is a safe structural hint (no leaked values)
    expect(waHidden.structuralHint).toMatch(/Expected 2 rows, got 1/);
    expect(waHidden.structuralHint).not.toContain("SecretBob");
  });

  it("strips cell-value structuralHint on hidden-case value mismatch but keeps column mismatch hint", async () => {
    let call = 0;
    const valueMismatchEngine: SqlEngineLike = {
      async query(sql: string) {
        if (sql === SCHEMA_RESET_SQL || sql.startsWith("CREATE TABLE")) {
          return makeArrowTable([], []);
        }
        call++;
        if (call === 1) {
          return makeArrowTable([{ name: "id" }, { name: "name" }], [[1, "Alice"]]);
        }
        return makeArrowTable(
          [{ name: "id" }, { name: "name" }],
          [
            [1, "Alice"],
            [2, "WrongName"],
          ],
        );
      },
    };

    const valWa = await runSqlJudgeRequest(
      valueMismatchEngine,
      { problem: selectProblem, code: "SELECT id, name FROM users;", mode: "submit" },
      () => {},
    );
    expect(valWa.verdict).toBe("WA");
    expect(valWa.failedTestIndex).toBe(2);
    // Must NOT leak "SecretBob" in structuralHint
    expect(valWa.structuralHint).toBeUndefined();

    let call2 = 0;
    const colMismatchEngine: SqlEngineLike = {
      async query(sql: string) {
        if (sql === SCHEMA_RESET_SQL || sql.startsWith("CREATE TABLE")) {
          return makeArrowTable([], []);
        }
        call2++;
        if (call2 === 1) {
          return makeArrowTable([{ name: "id" }, { name: "name" }], [[1, "Alice"]]);
        }
        return makeArrowTable([{ name: "id" }, { name: "wrong_col" }], []);
      },
    };

    const colWa = await runSqlJudgeRequest(
      colMismatchEngine,
      { problem: selectProblem, code: "SELECT id, name AS wrong_col FROM users;", mode: "submit" },
      () => {},
    );
    expect(colWa.verdict).toBe("WA");
    expect(colWa.failedTestIndex).toBe(2);
    expect(colWa.caseDetails.at(-1)?.expectedTable).toBeUndefined();
    expect(colWa.structuralHint).toContain("columns");
  });

  it("handles 0-row empty set preserving column names for AC and column-mismatch WA", async () => {
    const emptyExpectedProblem: Problem = {
      ...selectProblem,
      sampleCases: [
        {
          id: "empty-s1",
          seedSql: "CREATE TABLE users (id INT, name VARCHAR);",
          expectedTable: {
            columns: ["id", "name"],
            rows: [],
          },
        },
      ],
      hiddenCases: [],
    };

    const acEngine: SqlEngineLike = {
      async query(sql: string) {
        if (sql === SCHEMA_RESET_SQL || sql.startsWith("CREATE TABLE")) {
          return makeArrowTable([], []);
        }
        return makeArrowTable([{ name: "id" }, { name: "name" }], []);
      },
    };
    const ac = await runSqlJudgeRequest(
      acEngine,
      { problem: emptyExpectedProblem, code: "SELECT id, name FROM users;", mode: "sample" },
      () => {},
    );
    expect(ac.verdict).toBe("AC");
    expect(ac.caseDetails[0].actualTable).toEqual({ columns: ["id", "name"], rows: [] });

    const wrongColsEngine: SqlEngineLike = {
      async query(sql: string) {
        if (sql === SCHEMA_RESET_SQL || sql.startsWith("CREATE TABLE")) {
          return makeArrowTable([], []);
        }
        return makeArrowTable([{ name: "id" }], []);
      },
    };
    const wa = await runSqlJudgeRequest(
      wrongColsEngine,
      { problem: emptyExpectedProblem, code: "SELECT id FROM users;", mode: "sample" },
      () => {},
    );
    expect(wa.verdict).toBe("WA");
    expect(wa.structuralHint).toContain("columns");
  });

  it("returns RE immediately when validateSqlModeGuard rejects query without touching engine", async () => {
    let engineCalled = false;
    const engine: SqlEngineLike = {
      async query() {
        engineCalled = true;
        return makeArrowTable([], []);
      },
    };

    const res = await runSqlJudgeRequest(
      engine,
      {
        problem: selectProblem,
        code: "SELECT 1; DROP TABLE users;",
        mode: "submit",
      },
      () => {},
    );

    expect(res.verdict).toBe("RE");
    expect(res.failedTestIndex).toBe(1);
    expect(res.errorMessage).toBeTruthy();
    expect(engineCalled).toBe(false);
  });
});

describe("JudgeWorkerManager SQL track integration (TLE terminate & respawn + end-to-end)", () => {
  let manager: JudgeWorkerManager | null = null;

  afterEach(() => {
    manager?.dispose();
    manager = null;
  });

  it("isolates schema per test case, grades mutation_check via verifyQuery, and hides hidden-case tables on WA through JudgeWorkerManager", async () => {
    let products: { id: number; price: number }[] = [];
    const engine: SqlEngineLike = {
      async query(sql: string) {
        if (sql === SCHEMA_RESET_SQL) {
          products = [];
          return makeArrowTable([], []);
        }
        if (sql.includes("INSERT INTO products VALUES (1, -5)")) {
          products = [
            { id: 1, price: -5 },
            { id: 2, price: 10 },
          ];
          return makeArrowTable([], []);
        }
        if (sql.includes("INSERT INTO products VALUES (10, -100)")) {
          products = [
            { id: 10, price: -100 },
            { id: 20, price: 0 },
          ];
          return makeArrowTable([], []);
        }
        if (sql.trim().toUpperCase().startsWith("UPDATE PRODUCTS")) {
          products = products.map((p) => (p.price < 0 ? { ...p, price: 0 } : p));
          return makeArrowTable([], []);
        }
        if (sql === updatePricesProblem.sqlConfig!.verifyQuery) {
          return makeArrowTable(
            [{ name: "id" }, { name: "price" }],
            products.map((p) => [p.id, p.price]),
          );
        }
        if (sql.startsWith("CREATE TABLE users")) {
          return makeArrowTable([], []);
        }
        return makeArrowTable([{ name: "id" }, { name: "name" }], [[1, "Alice"]]);
      },
    };

    const factory: WorkerFactory = (track) => {
      expect(track).toBe("sql");
      return new FakeWorker((rawMsg, worker) => {
        const msg = rawMsg as { type: string; requestId: string; payload?: JudgeRequest };
        if (msg.type === "RUN" && msg.payload) {
          void runSqlJudgeRequest(engine, msg.payload, (ev) => {
            if (ev.type === "CASE_EXEC_START") {
              worker.emitMessage({
                type: "CASE_EXEC_START",
                requestId: msg.requestId,
                caseIndex: ev.caseIndex,
              });
            } else if (ev.type === "STATUS") {
              worker.emitMessage({ type: "STATUS", status: ev.status });
            }
          }).then((result) => {
            worker.emitMessage({ type: "RESULT", requestId: msg.requestId, result });
          });
        }
      });
    };

    manager = new JudgeWorkerManager(factory);

    const acMut = await manager.run({
      problem: updatePricesProblem,
      code: "UPDATE products SET price = 0 WHERE price < 0;",
      mode: "submit",
    });
    expect(acMut.verdict).toBe("AC");

    const waHidden = await manager.run({
      problem: selectProblem,
      code: "SELECT id, name FROM users WHERE id = 1;",
      mode: "submit",
    });
    expect(waHidden.verdict).toBe("WA");
    expect(waHidden.caseDetails.at(-1)?.expectedTable).toBeUndefined();
    expect(waHidden.caseDetails.at(-1)?.actualTable).toBeUndefined();
    expect(waHidden.caseDetails.at(-1)?.seedSql).toBeUndefined();
  });

  it("terminates hung SQL worker on TLE after CASE_EXEC_START and respawns for next AC run", async () => {
    const spawnedWorkers: FakeWorker[] = [];
    const statuses: RuntimeStatus[] = [];

    const factory: WorkerFactory = (track) => {
      expect(track).toBe("sql");
      const w = new FakeWorker((rawMsg, worker) => {
        const msg = rawMsg as { type: string; requestId: string; payload?: JudgeRequest };
        if (msg.type === "PRELOAD") {
          worker.emitMessage({
            type: "STATUS",
            status: { track: "sql", phase: "ready", message: "Sẵn sàng" },
          });
          worker.emitMessage({ type: "PRELOAD_DONE", requestId: msg.requestId });
          return;
        }
        if (msg.type === "RUN" && msg.payload) {
          const sql = msg.payload.code;
          // Simulate slow DuckDB cold boot + seeding (100ms > timeLimitMs 50ms) BEFORE CASE_EXEC_START
          setTimeout(() => {
            worker.emitMessage({
              type: "CASE_EXEC_START",
              requestId: msg.requestId,
              caseIndex: 0,
            });
            if (sql.includes("RECURSIVE")) {
              // Infinite recursive CTE -> never responds
              return;
            }
            setTimeout(() => {
              const result: JudgeResult = {
                verdict: "AC",
                runtimeMs: 8,
                passedCount: 1,
                totalCount: 1,
                caseDetails: [
                  {
                    caseId: "s1",
                    index: 0,
                    isHidden: false,
                    passed: true,
                    runtimeMs: 8,
                    actualTable: { columns: ["id", "name"], rows: [[1, "Alice"]] },
                    expectedTable: { columns: ["id", "name"], rows: [[1, "Alice"]] },
                  },
                ],
              };
              worker.emitMessage({ type: "RESULT", requestId: msg.requestId, result });
            }, 10);
          }, 100);
        }
      });
      spawnedWorkers.push(w);
      return w;
    };

    const fastLimitProblem: Problem = {
      ...selectProblem,
      timeLimitMs: 50,
      hiddenCases: [],
    };

    manager = new JudgeWorkerManager(factory);
    const unsub = manager.subscribeStatus((s) => statuses.push(s));

    await manager.preload("sql");
    expect(statuses.some((s) => s.track === "sql" && s.phase === "ready")).toBe(true);

    // 1. Slow boot/seeding (100ms) + fast query (10ms) with 50ms limit -> AC
    const ac1 = await manager.run({
      problem: fastLimitProblem,
      code: "SELECT id, name FROM users;",
      mode: "sample",
    });
    expect(ac1.verdict).toBe("AC");
    expect(spawnedWorkers).toHaveLength(1);
    expect(spawnedWorkers[0].terminated).toBe(false);

    // 2. Infinite recursive CTE after CASE_EXEC_START -> TLE + terminate + auto-respawn
    const tle = await manager.run({
      problem: fastLimitProblem,
      code: "WITH RECURSIVE t(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM t) SELECT * FROM t;",
      mode: "sample",
    });
    expect(tle.verdict).toBe("TLE");
    expect(tle.failedTestIndex).toBe(1);
    expect(spawnedWorkers[0].terminated).toBe(true);
    expect(spawnedWorkers.length).toBeGreaterThanOrEqual(2);
    expect(spawnedWorkers[1].terminated).toBe(false);

    // 3. Subsequent SQL run uses respawned worker -> AC
    const ac2 = await manager.run({
      problem: fastLimitProblem,
      code: "SELECT id, name FROM users;",
      mode: "sample",
    });
    expect(ac2.verdict).toBe("AC");

    unsub();
  });
});
