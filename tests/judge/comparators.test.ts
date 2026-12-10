import { describe, it, expect } from "vitest";
import { compareStdout, compareStructuredResult, compareTableResult } from "@/lib/judge/comparators";

describe("compareStdout", () => {
  it("trims trailing spaces/blank lines and compares float tokens within tolerance", () => {
    expect(compareStdout("3.1415929  \n\n", "3.1415926\n", { floatTolerance: 1e-6 }).matched).toBe(true);
    expect(compareStdout("3.15", "3.14", { floatTolerance: 1e-6 }).matched).toBe(false);
  });
  it("matches when expected has no trailing newline and CRLF is used", () => {
    expect(compareStdout("a\r\nb\r\n", "a\nb").matched).toBe(true);
  });
  it("reports short diffHint with first differing line", () => {
    const r = compareStdout("a\nb\nc", "a\nx\nc");
    expect(r.matched).toBe(false);
    expect(r.diffHint).toContain("line 2");
    expect(r.diffHint!.length).toBeLessThan(300);
  });
  it("is exact without tolerance and keeps non-numeric tokens exact", () => {
    expect(compareStdout("1.0000001", "1.0").matched).toBe(false);
    expect(compareStdout("x 1.0", "y 1.0", { floatTolerance: 1e-3 }).matched).toBe(false);
  });
  it("float tolerance boundary", () => {
    expect(compareStdout("1.0005", "1.0", { floatTolerance: 1e-3 }).matched).toBe(true);
    expect(compareStdout("1.002", "1.0", { floatTolerance: 1e-3 }).matched).toBe(false);
  });
});

describe("compareStructuredResult", () => {
  it("matches DataFrame NaN positions, floatTolerance, and orderSensitive=false canonical sorting", () => {
    const expected = { __type__: "dataframe", columns: ["id", "score"], rows: [[1, "__NaN__"], [2, 9.5000001]] };
    const actual = { __type__: "dataframe", columns: ["id", "score"], rows: [[2, 9.5], [1, null]] };
    expect(compareStructuredResult(actual, expected, { orderSensitive: false, floatTolerance: 1e-5 }).matched).toBe(true);
    expect(compareStructuredResult(actual, expected, { orderSensitive: true, floatTolerance: 1e-5 }).matched).toBe(false);
  });
  it("fails DataFrame NaN position mismatch", () => {
    const a = { __type__: "dataframe", columns: ["x"], rows: [[NaN], [1]] };
    const b = { __type__: "dataframe", columns: ["x"], rows: [[1], [NaN]] };
    expect(compareStructuredResult(a, b, { orderSensitive: true }).matched).toBe(false);
  });
  it("fails DataFrame column order mismatch", () => {
    const a = { __type__: "dataframe", columns: ["a", "b"], rows: [[1, 2]] };
    const b = { __type__: "dataframe", columns: ["b", "a"], rows: [[2, 1]] };
    const r = compareStructuredResult(a, b);
    expect(r.matched).toBe(false);
    expect(r.structuralHint).toBeTruthy();
  });
  it("fails ndarray shape mismatch, passes allclose with NaN", () => {
    const a = { __type__: "ndarray", shape: [2, 2], data: [1, 2, 3, 4] };
    const b = { __type__: "ndarray", shape: [4], data: [1, 2, 3, 4] };
    expect(compareStructuredResult(a, b).matched).toBe(false);
    expect(compareStructuredResult(a, b).structuralHint).toContain("shape");
    const c = { __type__: "ndarray", shape: [2], data: [1.0000000001, null] };
    const d = { __type__: "ndarray", shape: [2], data: [1, "__NaN__"] };
    expect(compareStructuredResult(c, d).matched).toBe(true);
  });
  it("dict key order is insensitive; nested and scalars work", () => {
    expect(compareStructuredResult({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 }).matched).toBe(true);
    expect(compareStructuredResult({ a: 1 }, { a: 1, b: 2 }).matched).toBe(false);
    expect(compareStructuredResult(1, 1.0000000001).matched).toBe(true);
    expect(compareStructuredResult("a", "b").matched).toBe(false);
    expect(compareStructuredResult([1, 2], [2, 1]).matched).toBe(false);
  });
  it("handles Infinity and -Infinity without false matches", () => {
    expect(compareStructuredResult(Infinity, 0).matched).toBe(false);
    expect(compareStructuredResult(-Infinity, 0).matched).toBe(false);
    expect(compareStructuredResult(Infinity, -Infinity).matched).toBe(false);
    expect(compareStructuredResult(Infinity, Infinity).matched).toBe(true);
    expect(compareStructuredResult(-Infinity, -Infinity).matched).toBe(true);
  });
  it("handles floatTolerance: 0 and large floats with orderSensitive: false", () => {
    const expected = { __type__: "dataframe", columns: ["v"], rows: [[0], [1.5], [2.5], [1e305]] };
    const actual = { __type__: "dataframe", columns: ["v"], rows: [[1e305], [2.5], [0], [1.5]] };
    expect(compareStructuredResult(actual, expected, { orderSensitive: false, floatTolerance: 0 }).matched).toBe(true);
    expect(compareStructuredResult(actual, expected, { orderSensitive: false, floatTolerance: 1e-9 }).matched).toBe(true);
  });
});

describe("compareTableResult", () => {
  const exp = { columns: ["customer_id", "total"], rows: [[1, null], [2, 10.5]] };
  it("checks SQL column names strictly, distinguishes NULL from 0/empty string, and reports structuralHint", () => {
    expect(compareTableResult({ columns: ["id", "total"], rows: [[1, null], [2, 10.5]] }, exp, { orderSensitive: true }).structuralHint)
      .toContain("Expected 2 columns [customer_id, total]");
    expect(compareTableResult({ columns: ["customer_id", "total"], rows: [[1, 0], [2, 10.5]] }, exp, { orderSensitive: true }).matched).toBe(false);
    expect(compareTableResult({ columns: ["customer_id", "total"], rows: [[1, ""], [2, 10.5]] }, exp, { orderSensitive: true }).matched).toBe(false);
    expect(compareTableResult({ columns: ["customer_id", "total"], rows: [[1, NaN], [2, 10.5]] }, exp, { orderSensitive: true }).matched).toBe(false);
    expect(compareTableResult({ columns: ["customer_id", "total"], rows: [[1, null], [2, 10.5]] }, exp, { orderSensitive: true }).matched).toBe(true);
  });
  it("column names are case-sensitive", () => {
    const r = compareTableResult({ columns: ["Customer_id", "total"], rows: [] }, { columns: ["customer_id", "total"], rows: [] }, { orderSensitive: true });
    expect(r.matched).toBe(false);
    expect(r.structuralHint).toContain("Expected 2 columns [customer_id, total]");
  });
  it("empty result sets", () => {
    expect(compareTableResult({ columns: ["a"], rows: [] }, { columns: ["a"], rows: [] }, { orderSensitive: true }).matched).toBe(true);
    expect(compareTableResult({ columns: ["b"], rows: [] }, { columns: ["a"], rows: [] }, { orderSensitive: true }).structuralHint)
      .toContain("Expected 1 columns [a], got 1 [b]");
  });
  it("bigint equals number", () => {
    expect(compareTableResult({ columns: ["n"], rows: [[5n]] }, { columns: ["n"], rows: [[5]] }, { orderSensitive: true }).matched).toBe(true);
    expect(compareTableResult({ columns: ["n"], rows: [[6n]] }, { columns: ["n"], rows: [[5]] }, { orderSensitive: true }).matched).toBe(false);
  });
  it("orderSensitive true fails on row order, false passes", () => {
    const e = { columns: ["a", "b"], rows: [[1, "x"], [2, "y"], [3, null]] };
    const a = { columns: ["a", "b"], rows: [[3, null], [1, "x"], [2, "y"]] };
    expect(compareTableResult(a, e, { orderSensitive: true }).matched).toBe(false);
    expect(compareTableResult(a, e, { orderSensitive: false }).matched).toBe(true);
  });
  it("float tolerance default and boundary; row count mismatch", () => {
    const e = { columns: ["v"], rows: [[1.5]] };
    expect(compareTableResult({ columns: ["v"], rows: [[1.5 + 1e-12]] }, e, { orderSensitive: true }).matched).toBe(true);
    expect(compareTableResult({ columns: ["v"], rows: [[1.5 + 1e-3]] }, e, { orderSensitive: true }).matched).toBe(false);
    expect(compareTableResult({ columns: ["v"], rows: [[1.5 + 1e-3]] }, e, { orderSensitive: true, floatTolerance: 1e-2 }).matched).toBe(true);
    expect(compareTableResult({ columns: ["v"], rows: [] }, e, { orderSensitive: true }).matched).toBe(false);
  });
  it("rejects undefined vs null and ragged rows with structuralHint", () => {
    const e = { columns: ["id", "val"], rows: [[1, null]] };
    expect(compareTableResult({ columns: ["id", "val"], rows: [[1, undefined]] }, e, { orderSensitive: true }).matched).toBe(false);
    const shortRow = compareTableResult({ columns: ["id", "val"], rows: [[1]] }, e, { orderSensitive: true });
    expect(shortRow.matched).toBe(false);
    expect(shortRow.structuralHint).toContain("expected 2 cells, got 1");
    const longRow = compareTableResult({ columns: ["id", "val"], rows: [[1, null, 999]] }, e, { orderSensitive: true });
    expect(longRow.matched).toBe(false);
    expect(longRow.structuralHint).toContain("expected 2 cells, got 3");
  });
  it("handles floatTolerance: 0, Infinity, and SQL NaN/__NaN__ in unordered table comparison", () => {
    const e = { columns: ["k", "v"], rows: [[0, "a"], [1.25, "b"], [2.5, "c"]] };
    const a = { columns: ["k", "v"], rows: [[2.5, "c"], [0, "a"], [1.25, "b"]] };
    expect(compareTableResult(a, e, { orderSensitive: false, floatTolerance: 0 }).matched).toBe(true);
    expect(compareTableResult({ columns: ["v"], rows: [[Infinity]] }, { columns: ["v"], rows: [[0]] }, { orderSensitive: true }).matched).toBe(false);
    expect(compareTableResult({ columns: ["v"], rows: [[Infinity]] }, { columns: ["v"], rows: [[-Infinity]] }, { orderSensitive: true }).matched).toBe(false);
    expect(
      compareTableResult(
        { columns: ["v"], rows: [["__NaN__"], [null]] },
        { columns: ["v"], rows: [[null], ["__NaN__"]] },
        { orderSensitive: false },
      ).matched,
    ).toBe(true);
    expect(
      compareTableResult(
        { columns: ["v"], rows: [[NaN], [null]] },
        { columns: ["v"], rows: [[null], [1]] },
        { orderSensitive: false },
      ).matched,
    ).toBe(false);
  });
});
