import type { SqlValue } from "./types.ts";

/**
 * Interner Wert. Ganzzahlige Zahlen sind JS-Zahlen, echte Dezimalzahlen auch.
 * Nur eine ganzzahlig aussehende Dezimalzahl (z. B. 4.0 als Ergebnis von AVG)
 * wird in `Real` verpackt, damit `/` wie in SQLite zwischen Ganzzahl- und
 * Dezimaldivision unterscheiden kann.
 */
export class Real {
  constructor(readonly n: number) {}
}
export type Val = number | Real | string | null;

export const mkReal = (n: number): Val =>
  !Number.isFinite(n) ? null : Number.isInteger(n) ? new Real(n) : n;
export const mkInt = (n: number): Val => (Number.isFinite(n) ? n : null);
export const mkNum = (n: number, real: boolean): Val => (real ? mkReal(n) : mkInt(n));
export const toSql = (v: Val): SqlValue => (v instanceof Real ? v.n : v);

const isNumber = (v: Val): v is number | Real => typeof v === "number" || v instanceof Real;
export const nv = (v: number | Real): number => (v instanceof Real ? v.n : v);

const NUM_PREFIX = /^\s*([+-]?(?:\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?))/;
/** Numeric view of a value like SQLite (text: leading number, else 0). */
export function numOf(v: Val): { n: number; real: boolean } | null {
  if (v === null) return null;
  if (v instanceof Real) return { n: v.n, real: true };
  if (typeof v === "number") return { n: v, real: !Number.isInteger(v) };
  const m = NUM_PREFIX.exec(v);
  if (!m) return { n: 0, real: false };
  return { n: Number(m[1]), real: /[.eE]/.test(m[1]) };
}

export function fmtReal(n: number): string {
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return `${n}.0`;
  return String(Number(n.toPrecision(15)));
}
export function textOf(v: Val): string {
  if (v === null) return "";
  if (typeof v === "string") return v;
  if (v instanceof Real) return fmtReal(v.n);
  return Number.isInteger(v) ? String(v) : fmtReal(v);
}

export const truth = (v: Val): boolean | null => {
  if (v === null) return null;
  return numOf(v)!.n !== 0;
};
export const fromBool = (b: boolean | null): Val => (b === null ? null : b ? 1 : 0);

const klass = (v: Val) => (v === null ? 0 : isNumber(v) ? 1 : 2);
/** SQLite order: NULL < numbers < text. */
export function cmp(a: Val, b: Val): number {
  const ca = klass(a);
  const cb = klass(b);
  if (ca !== cb) return ca - cb;
  if (ca === 0) return 0;
  if (ca === 1) {
    const x = nv(a as number | Real);
    const y = nv(b as number | Real);
    return x < y ? -1 : x > y ? 1 : 0;
  }
  return (a as string) < (b as string) ? -1 : (a as string) > (b as string) ? 1 : 0;
}
export const keyOf = (v: Val): string =>
  v === null ? "N" : isNumber(v) ? `n${nv(v)}` : `s${v}`;
export const rowKey = (row: Val[]): string => row.map(keyOf).join("\u0001");

export type Affinity = "num" | "text" | "none";
const WELL_FORMED = /^\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?\s*$/;
/** SQLite applies the affinity of a column to the other comparison operand. */
export function coerce(av: Val, aa: Affinity, bv: Val, ba: Affinity): [Val, Val] {
  const toNum = (v: Val): Val =>
    typeof v === "string" && WELL_FORMED.test(v) ? Number(v) : v;
  const toText = (v: Val): Val => (isNumber(v) ? textOf(v) : v);
  if (aa === "num" && ba !== "num") return [av, toNum(bv)];
  if (ba === "num" && aa !== "num") return [toNum(av), bv];
  if (aa === "text" && ba === "none") return [av, toText(bv)];
  if (ba === "text" && aa === "none") return [toText(av), bv];
  return [av, bv];
}

const fold = (s: string) => s.replace(/[A-Z]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 32));
export const lowerAscii = fold;
export const upperAscii = (s: string) =>
  s.replace(/[a-z]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 32));

const likeCache = new Map<string, RegExp>();
/** LIKE with % and _, case-insensitive for ASCII only (as in SQLite). */
export function like(text: string, pattern: string): boolean {
  let re = likeCache.get(pattern);
  if (!re) {
    const body = [...fold(pattern)]
      .map((c) => (c === "%" ? "[\\s\\S]*" : c === "_" ? "[\\s\\S]" : c.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&")))
      .join("");
    re = new RegExp(`^${body}$`, "u");
    if (likeCache.size > 200) likeCache.clear();
    likeCache.set(pattern, re);
  }
  return re.test(fold(text));
}

export function arithmetic(op: string, a: Val, b: Val): Val {
  const x = numOf(a);
  const y = numOf(b);
  if (!x || !y) return null;
  const real = x.real || y.real;
  switch (op) {
    case "+":
      return mkNum(x.n + y.n, real);
    case "-":
      return mkNum(x.n - y.n, real);
    case "*":
      return mkNum(x.n * y.n, real);
    case "/":
      if (y.n === 0) return null;
      return real ? mkReal(x.n / y.n) : mkInt(Math.trunc(x.n / y.n));
    case "%": {
      const p = Math.trunc(x.n);
      const q = Math.trunc(y.n);
      if (q === 0) return null;
      return mkNum(p % q, real);
    }
  }
  throw new Error(`unbekannter Operator ${op}`);
}

export function distance(a: string, b: string): number {
  const s = [...a.toLowerCase()];
  const t = [...b.toLowerCase()];
  const d: number[][] = Array.from({ length: s.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= t.length; j++) d[0][j] = j;
  for (let i = 1; i <= s.length; i++)
    for (let j = 1; j <= t.length; j++) {
      const c = s[i - 1] === t[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[s.length][t.length];
}
/** Closest candidate within a sensible edit distance, if any. */
export function closest(name: string, candidates: string[]): string | undefined {
  let best: string | undefined;
  let bestDistance = Infinity;
  for (const c of candidates) {
    const dist = distance(name, c);
    if (dist < bestDistance) {
      best = c;
      bestDistance = dist;
    }
  }
  const limit = Math.max(1, Math.floor(name.length / 3));
  return best !== undefined && bestDistance <= limit && bestDistance < name.length
    ? best
    : undefined;
}
