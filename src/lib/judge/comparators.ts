// Pure comparison utilities for the Python & SQL judge (no DOM / Node APIs).

export type SerializedDataFrame = { __type__: "dataframe"; columns: string[]; rows: unknown[][] };
export type SerializedNdArray = { __type__: "ndarray"; shape: number[]; data: unknown[] };

const DEFAULT_TOL = 1e-9;
const NAN_SENTINEL = "__NaN__";

function isMissing(v: unknown): boolean {
  return v === null || v === undefined || v === NAN_SENTINEL || (typeof v === "number" && Number.isNaN(v));
}

function close(a: number, b: number, tol: number): boolean {
  if (a === b) return true;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  const d = Math.abs(a - b);
  return d <= tol || d <= tol * Math.max(Math.abs(a), Math.abs(b));
}

function toNum(v: unknown): number | undefined {
  if (typeof v === "number") return v;
  if (typeof v === "bigint") return Number(v);
  return undefined;
}

function short(v: unknown): string {
  let s: string;
  try {
    s = typeof v === "bigint" ? `${v}n` : typeof v === "string" ? JSON.stringify(v) : JSON.stringify(v) ?? String(v);
  } catch {
    s = String(v);
  }
  return s.length > 60 ? s.slice(0, 57) + "..." : s;
}

// ---------------------------------------------------------------- stdout

const NUM_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

export function compareStdout(
  actual: string,
  expected: string,
  opts?: { floatTolerance?: number },
): { matched: boolean; diffHint?: string } {
  const norm = (s: string): string[] => {
    const lines = s.replace(/\r\n?/g, "\n").split("\n").map((l) => l.trimEnd());
    while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
    return lines;
  };
  const a = norm(actual);
  const e = norm(expected);
  const tol = opts?.floatTolerance;
  const n = Math.max(a.length, e.length);
  for (let i = 0; i < n; i++) {
    const la = a[i];
    const le = e[i];
    if (la === le) continue;
    let same = false;
    if (tol !== undefined && la !== undefined && le !== undefined) {
      const ta = la.trim().split(/\s+/);
      const te = le.trim().split(/\s+/);
      same =
        ta.length === te.length &&
        ta.every((t, k) => {
          if (t === te[k]) return true;
          if (NUM_RE.test(t) && NUM_RE.test(te[k])) return close(Number(t), Number(te[k]), tol);
          return false;
        });
    }
    if (!same) {
      const clip = (s: string | undefined) =>
        s === undefined ? "<no line>" : s.length > 60 ? JSON.stringify(s.slice(0, 57) + "...") : JSON.stringify(s);
      return { matched: false, diffHint: `First difference at line ${i + 1}: expected ${clip(le)}, got ${clip(la)}` };
    }
  }
  return { matched: true };
}

// ------------------------------------------------------- structured results

function isDF(v: unknown): v is SerializedDataFrame {
  return typeof v === "object" && v !== null && (v as { __type__?: unknown }).__type__ === "dataframe";
}
function isND(v: unknown): v is SerializedNdArray {
  return typeof v === "object" && v !== null && (v as { __type__?: unknown }).__type__ === "ndarray";
}

function typeTag(v: unknown, strictNull: boolean): number {
  if (strictNull ? v === null : isMissing(v)) return 0;
  switch (typeof v) {
    case "boolean":
      return 1;
    case "number":
    case "bigint":
      return 2;
    case "string":
      return 3;
    default:
      return 4;
  }
}

function sortKeyCell(v: unknown, tol: number, strictNull: boolean): [number, number | string] {
  const t = typeTag(v, strictNull);
  if (t === 0) return [0, 0];
  if (t === 2) {
    const n = Number(v);
    if (Number.isNaN(n)) return [2, Number.NEGATIVE_INFINITY];
    if (tol > 0 && Number.isFinite(n / tol)) return [2, Math.round(n / tol)];
    return [2, n];
  }
  if (t === 1) return [1, v ? 1 : 0];
  if (t === 3) return [3, v as string];
  return [4, short(v)];
}

function cmpRows(a: unknown[], b: unknown[], tol: number, strictNull: boolean): number {
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const [ta, va] = sortKeyCell(a[i], tol, strictNull);
    const [tb, vb] = sortKeyCell(b[i], tol, strictNull);
    if (ta !== tb) return ta - tb;
    if (va < vb) return -1;
    if (va > vb) return 1;
  }
  return 0;
}

function sortedRows(rows: unknown[][], tol: number, strictNull: boolean): unknown[][] {
  return [...rows].sort((x, y) => cmpRows(x, y, tol, strictNull));
}

/** Returns a hint string when different, or null when equal. */
function diff(a: unknown, b: unknown, tol: number, orderSensitive: boolean, path: string): string | null {
  const here = path || "value";
  if (isMissing(a) || isMissing(b)) {
    return isMissing(a) && isMissing(b) ? null : `${here}: expected ${short(b)}, got ${short(a)}`;
  }
  if (isDF(b) || isDF(a)) {
    if (!isDF(a) || !isDF(b)) return `${here}: expected ${isDF(b) ? "a DataFrame" : "a non-DataFrame"}, got ${isDF(a) ? "a DataFrame" : "a non-DataFrame"}`;
    const ec = b.columns;
    const ac = a.columns;
    if (ec.length !== ac.length || ec.some((c, i) => c !== ac[i])) {
      return `${here}: expected DataFrame columns [${ec.join(", ")}], got [${ac.join(", ")}]`;
    }
    if (a.rows.length !== b.rows.length) {
      return `${here}: expected ${b.rows.length} rows, got ${a.rows.length}`;
    }
    const ar = orderSensitive ? a.rows : sortedRows(a.rows, tol, false);
    const br = orderSensitive ? b.rows : sortedRows(b.rows, tol, false);
    for (let i = 0; i < br.length; i++) {
      if (ar[i].length !== br[i].length) return `${here}: row ${i} has ${ar[i].length} cells, expected ${br[i].length}`;
      for (let j = 0; j < br[i].length; j++) {
        const d = diff(ar[i][j], br[i][j], tol, true, "");
        if (d !== null) return `${here}: row ${i}, column "${ec[j]}": ${d.replace(/^value: /, "")}`;
      }
    }
    return null;
  }
  if (isND(b) || isND(a)) {
    if (!isND(a) || !isND(b)) return `${here}: expected ${isND(b) ? "an ndarray" : "a non-ndarray"}, got ${isND(a) ? "an ndarray" : "a non-ndarray"}`;
    if (a.shape.length !== b.shape.length || a.shape.some((d, i) => d !== b.shape[i])) {
      return `${here}: expected shape (${b.shape.join(", ")}), got shape (${a.shape.join(", ")})`;
    }
    if (a.data.length !== b.data.length) return `${here}: expected ${b.data.length} elements, got ${a.data.length}`;
    for (let i = 0; i < b.data.length; i++) {
      const d = diff(a.data[i], b.data[i], tol, true, "");
      if (d !== null) return `${here}: element ${i}: ${d.replace(/^value: /, "")}`;
    }
    return null;
  }
  const na = toNum(a);
  const nb = toNum(b);
  if (na !== undefined && nb !== undefined) {
    return close(na, nb, tol) ? null : `${here}: expected ${short(b)}, got ${short(a)}`;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) return `${here}: expected ${short(b)}, got ${short(a)}`;
    if (a.length !== b.length) return `${here}: expected length ${b.length}, got ${a.length}`;
    for (let i = 0; i < b.length; i++) {
      const d = diff(a[i], b[i], tol, orderSensitive, `${path}[${i}]`);
      if (d !== null) return d;
    }
    return null;
  }
  if (typeof a === "object" && typeof b === "object" && a !== null && b !== null) {
    const ka = Object.keys(a as object).sort();
    const kb = Object.keys(b as object).sort();
    if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) {
      return `${here}: expected keys [${kb.join(", ")}], got [${ka.join(", ")}]`;
    }
    for (const k of kb) {
      const d = diff((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], tol, orderSensitive, path ? `${path}.${k}` : k);
      if (d !== null) return d;
    }
    return null;
  }
  return a === b ? null : `${here}: expected ${short(b)}, got ${short(a)}`;
}

export function compareStructuredResult(
  actual: unknown,
  expected: unknown,
  opts?: { floatTolerance?: number; orderSensitive?: boolean },
): { matched: boolean; structuralHint?: string } {
  const hint = diff(actual, expected, opts?.floatTolerance ?? DEFAULT_TOL, opts?.orderSensitive ?? true, "");
  return hint === null ? { matched: true } : { matched: false, structuralHint: hint };
}

// ------------------------------------------------------------- SQL tables

/** Strict cell equality: null matches only null; bigint == number of same value. */
function sqlCellEqual(a: unknown, b: unknown, tol: number): boolean {
  if (a === null || b === null) {
    return a === null && b === null;
  }
  const na = toNum(a);
  const nb = toNum(b);
  if (na !== undefined && nb !== undefined) {
    if (Number.isNaN(na) || Number.isNaN(nb)) return Number.isNaN(na) && Number.isNaN(nb);
    if (typeof a === "bigint" && typeof b === "bigint") return a === b;
    return close(na, nb, tol);
  }
  return typeof a === typeof b && a === b;
}

export function compareTableResult(
  actual: { columns: string[]; rows: unknown[][] },
  expected: { columns: string[]; rows: (string | number | boolean | null)[][] },
  opts: { orderSensitive: boolean; floatTolerance?: number },
): { matched: boolean; structuralHint?: string } {
  const tol = opts.floatTolerance ?? DEFAULT_TOL;
  const ec = expected.columns;
  const ac = actual.columns;
  if (ec.length !== ac.length || ec.some((c, i) => c !== ac[i])) {
    return {
      matched: false,
      structuralHint: `Expected ${ec.length} columns [${ec.join(", ")}], got ${ac.length} [${ac.join(", ")}]`,
    };
  }
  if (actual.rows.length !== expected.rows.length) {
    return {
      matched: false,
      structuralHint: `Expected ${expected.rows.length} rows, got ${actual.rows.length}`,
    };
  }
  for (let i = 0; i < actual.rows.length; i++) {
    if (!Array.isArray(actual.rows[i]) || actual.rows[i].length !== ec.length) {
      return {
        matched: false,
        structuralHint: `Row ${i + 1}: expected ${ec.length} cells, got ${Array.isArray(actual.rows[i]) ? actual.rows[i].length : "non-array"}`,
      };
    }
  }
  for (let i = 0; i < expected.rows.length; i++) {
    if (!Array.isArray(expected.rows[i]) || expected.rows[i].length !== ec.length) {
      return {
        matched: false,
        structuralHint: `Expected row ${i + 1}: expected ${ec.length} cells, got ${Array.isArray(expected.rows[i]) ? expected.rows[i].length : "non-array"}`,
      };
    }
  }
  const ar = opts.orderSensitive ? actual.rows : sortedRows(actual.rows, tol, true);
  const er = opts.orderSensitive ? expected.rows : sortedRows(expected.rows, tol, true);
  for (let i = 0; i < er.length; i++) {
    for (let j = 0; j < ec.length; j++) {
      if (!sqlCellEqual(ar[i][j], er[i][j], tol)) {
        return {
          matched: false,
          structuralHint: `Row ${i + 1}, column "${ec[j]}": expected ${short(er[i][j])}, got ${short(ar[i][j])}`,
        };
      }
    }
  }
  return { matched: true };
}
