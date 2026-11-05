// Helfer für Klasse 6, Kapitel 4.5–4.9 (Dezimalzahlen multiplizieren/dividieren, Terme mit Brüchen und Dezimalzahlen).
// Alles wird intern ganzzahlig gerechnet: Dezimalzahlen als Dec (ganze Zahl + Nachkommastellen, util-k7b),
// Brüche und Termwerte als gekürzte Zähler/Nenner-Paare (Q). Keine Gleitkomma-Rundungsfehler.

import type { Content, Inline, Mistake, NumberGap, Rng } from "../types";
import { D, P10, fd, fmt, fr, gcd, m, norm, toDec, val, type Dec, type Fr } from "./util-k7b";
import { MINUS, column, dgap, digitNote, divBuildGrid, divInfoDigits, dropLeadCol, kurzRestMistakes, type Cell, type ColRow } from "./util-k2b";
import { useMethod } from "@schule/luecken/src/content/methods";
import { fracGap, notFullyReduced } from "./util-k7a";

export const randInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
export const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];
export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ---------------------------------------------------------------------------
// Dezimalzahlen

/** „1,73“ → Dec */
export function dec(text: string): Dec {
  const [int, frac = ""] = text.split(",");
  return norm(D(Number(int + frac), frac.length));
}

/** x · 10^k (k darf negativ sein) – exakt */
export function shift(x: Dec, k: number): Dec {
  if (k >= 0) return x.d >= k ? norm(D(x.n, x.d - k)) : norm(D(x.n * P10(k - x.d), 0));
  return norm(D(x.n, x.d - k));
}

export const mulD = (a: Dec, b: Dec): Dec => norm(D(a.n * b.n, a.d + b.d));
export const addD = (a: Dec, b: Dec): Dec => { const d = Math.max(a.d, b.d); return norm(D(a.n * P10(d - a.d) + b.n * P10(d - b.d), d)); };
export const subD = (a: Dec, b: Dec): Dec => { const d = Math.max(a.d, b.d); return norm(D(a.n * P10(d - a.d) - b.n * P10(d - b.d), d)); };
export const eqD = (a: Dec, b: Dec) => { const x = norm(a), y = norm(b); return x.n === y.n && x.d === y.d; };

/** a : b als abbrechende Dezimalzahl (null, wenn nicht abbrechend innerhalb von 8 Stellen) */
export function divD(a: Dec, b: Dec): Dec | null {
  const den = b.n * P10(a.d);
  for (let k = 0; k <= 8; k++) {
    const num = a.n * P10(b.d + k);
    if (num % den === 0) return norm(D(num / den, k));
  }
  return null;
}

/** Zufällige Dezimalzahl: ganzer Teil int, genau d Nachkommastellen, letzte ≠ 0 */
export function rDec(rng: Rng, int: number, d: number): Dec {
  if (d === 0) return D(int, 0);
  let frac = 0;
  for (let i = 0; i < d; i++) frac = frac * 10 + (i === d - 1 ? randInt(rng, 1, 9) : randInt(rng, 0, 9));
  return D(int * P10(d) + frac, d);
}

/** Anzahl der Nachkommastellen (ohne Endnullen) */
export const places = (x: Dec) => norm(x).d;

/** Geld: 2 Nachkommastellen */
export const euro = (x: Dec) => fd(D(x.d <= 2 ? x.n * P10(2 - x.d) : x.n, Math.max(2, x.d)), true) + " €";

// ---------------------------------------------------------------------------
// Lücken

/** Zahlenlücke (ganzzahlig oder Dezimal) mit gefilterten Fehlerhinweisen. Breite verrät die Stellenzahl nicht. */
export function ngap(x: Dec | number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap {
  const answer = typeof x === "number" ? x : val(norm(x));
  const seen = new Set<number>();
  const list = mistakes.filter((item) => {
    if (!Number.isFinite(item.value) || item.value < 0 || Math.abs(item.value - answer) < 1e-9) return false;
    const key = Math.round(item.value * 1e9);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const len = typeof x === "number" ? fmt(x).replace(/\s/g, "").length : fd(x).replace(/\s/g, "").length;
  const g: NumberGap = { gap: "number", answer, width: Math.max(4, len), ...extra };
  g.decimal = true; // Komma-Taste immer an – sonst verrät die Tastatur, dass das Ergebnis ganz ist
  if (list.length) g.mistakes = list;
  return g;
}

/** Fehlerhinweis mit Dezimalwert */
export const mk = (x: Dec | number, message: string): Mistake => m(typeof x === "number" ? x : val(norm(x)), message);

/** Typische Kommafehler zu einem Ergebnis: um eine/zwei Stellen verrutscht */
export function commaMistakes(result: Dec, message: string): Mistake[] {
  return [-3, -2, -1, 1, 2, 3].map((k) => mk(shift(result, k), message));
}

// ---------------------------------------------------------------------------
// Rationale Zahlen (Termwerte)

export type Q = Fr;

export function q(num: number, den = 1): Q {
  if (den < 0) { num = -num; den = -den; }
  const g = gcd(num, den) || 1;
  return { num: num / g, den: den / g };
}
export const qD = (x: Dec): Q => q(x.n, P10(x.d));
export const qAdd = (a: Q, b: Q) => q(a.num * b.den + b.num * a.den, a.den * b.den);
export const qSub = (a: Q, b: Q) => q(a.num * b.den - b.num * a.den, a.den * b.den);
export const qMul = (a: Q, b: Q) => q(a.num * b.num, a.den * b.den);
export const qDiv = (a: Q, b: Q) => q(a.num * b.den, a.den * b.num);
export const qEq = (a: Q, b: Q) => a.num * b.den === b.num * a.den;
export const qCmp = (a: Q, b: Q) => Math.sign(a.num * b.den - b.num * a.den);
export const qIsInt = (a: Q) => a.den === 1;
/** als Dezimalzahl (nur abbrechend) */
export const qDec = (a: Q): Dec | null => (a.num < 0 ? null : toDec(a));
export const qVal = (a: Q) => a.num / a.den;
export const qText = (a: Q) => (a.den === 1 ? fmt(a.num) : `${a.num}/${a.den}`);

/** Lücke für einen Termwert: ganze Zahl, Dezimalzahl oder (vollständig gekürzter) Bruch */
export function qGap(v: Q, form: "dec" | "frac", mistakes: Mistake[] = []): Inline {
  if (v.den === 1) return ngap(v.num, mistakes);
  if (form === "dec") {
    const d = qDec(v);
    if (d) return ngap(d, mistakes);
  }
  const nr = notFullyReduced(v.num, v.den);
  return fracGap(v.num, v.den, nr);
}

// ---------------------------------------------------------------------------
// Terme: gleichzeitig Anzeige (Inline mit Brüchen), Text (für Auswahlknöpfe) und exakter Wert

/** neg: irgendwo im Term entsteht eine negative Zahl (in Klasse 6 unzulässig) */
export interface Tm { parts: Inline[]; s: string; v: Q; neg?: boolean }

/** Zahl als Term: Dezimalzahl, natürliche Zahl oder Bruch */
export function tD(x: Dec, money = false): Tm {
  const s = money && places(x) > 0 ? fd(D(x.d <= 2 ? x.n * P10(2 - x.d) : x.n, Math.max(2, x.d)), true) : fd(x);
  return { parts: [s], s, v: qD(x) };
}
export const tN = (n: number): Tm => ({ parts: [fmt(n)], s: fmt(n), v: q(n) });
export const tF = (num: number, den: number): Tm => ({ parts: [fr(num, den)], s: `${num}/${den}`, v: q(num, den) });
export const tQ = (v: Q): Tm => (v.den === 1 ? tN(v.num) : tF(v.num, v.den));

export type Op = "+" | "−" | "·" | ":";
export function tOp(a: Tm, op: Op, b: Tm): Tm {
  const v = op === "+" ? qAdd(a.v, b.v) : op === "−" ? qSub(a.v, b.v) : op === "·" ? qMul(a.v, b.v) : qDiv(a.v, b.v);
  const neg = !!a.neg || !!b.neg || v.num < 0;
  return { parts: [...a.parts, ` ${op} `, ...b.parts], s: `${a.s} ${op} ${b.s}`, v, ...(neg ? { neg } : {}) };
}
export const tPar = (a: Tm): Tm => ({ ...a, parts: ["(", ...a.parts, ")"], s: `(${a.s})` });

/** Inline-Liste zusammenführen (benachbarte Texte verbinden) */
export function joinParts(...list: (Inline | Inline[])[]): Inline[] {
  const out: Inline[] = [];
  for (const item of list.flat()) {
    const last = out[out.length - 1];
    if (typeof item === "string" && typeof last === "string") out[out.length - 1] = last + item;
    else out.push(item);
  }
  return out;
}

export const text = (...parts: (Inline | Inline[])[]): Content => ({ t: "text", parts: joinParts(...parts) });

// ---------------------------------------------------------------------------
// Schriftliche Division einer Dezimalzahl durch eine natürliche Zahl (Schreibweise wie im Buch)
//   3,480 : 8 = 0,435
//   −32
//     28 …
// Das Komma steht im Dividenden an der Einerziffer, im Quotienten als eigenes Kästchen.

export interface DecDivInfo {
  /** Ziffern des Dividenden (mit angehängten Nullen) */
  digits: number[];
  /** Anzahl Stellen vor dem Komma */
  intLen: number;
  /** Quotient mit Stellen */
  quotient: Dec;
  /** Ziffern des Quotienten (ab der ersten geschriebenen Stelle) */
  qDigits: number[];
  /** Index der Quotientenziffer, nach der das Komma steht (−1: kein Komma) */
  qCommaAfter: number;
  lines: ({ kind: "prod"; value: number; end: number } | {
    kind: "rest"; rest: string; restEnd: number;
    /** heruntergeholte Ziffern; step = Schritt (Quotientenziffer), nach dem sie heruntergeholt wird */
    down: { digit: number; col: number; step: number }[];
    /** Schritt dieser Restzeile, geteilte Zahl und Quotientenziffer (für die Kurzform) */
    step: number; cur: number; q: number;
  })[];
}

/** Division x : v, Dividend mit so vielen Nachkommastellen, dass sie aufgeht (x.d ≤ totalD). */
export function decDivInfo(x: Dec, v: number, totalD: number): DecDivInfo {
  const n = x.n * P10(totalD - x.d);
  const intLen = Math.max(1, String(Math.floor(n / P10(totalD))).length);
  const s = String(n).padStart(intLen + totalD, "0");
  const digits = [...s].map(Number);
  // Start: erste Stelle, an der das Teilen etwas ergibt – spätestens bei der Einerstelle
  let pos = 0;
  let cur = digits[0];
  while (cur < v && pos < intLen - 1) { pos++; cur = cur * 10 + digits[pos]; }
  const qDigits: number[] = [];
  const lines: DecDivInfo["lines"] = [];
  const startPos = pos;
  for (;;) {
    const digit = Math.floor(cur / v);
    qDigits.push(digit);
    const prod = digit * v;
    const rest = cur - prod;
    let restLine: DecDivInfo["lines"][number] | null = null;
    if (digit > 0) {
      lines.push({ kind: "prod", value: prod, end: pos });
      restLine = { kind: "rest", rest: String(rest), restEnd: pos, down: [], step: qDigits.length - 1, cur, q: digit };
      lines.push(restLine);
    } else {
      const last = lines[lines.length - 1];
      restLine = last && last.kind === "rest" ? last : null;
    }
    if (pos === digits.length - 1) {
      if (rest !== 0) throw new Error("Division geht nicht auf");
      break;
    }
    pos++;
    cur = rest * 10 + digits[pos];
    if (restLine && restLine.kind === "rest") restLine.down.push({ digit: digits[pos], col: pos, step: qDigits.length - 1 });
  }
  const quotient = norm(D(Number(qDigits.join("")), totalD));
  const qCommaAfter = totalD > 0 ? intLen - 1 - startPos : -1;
  return { digits, intLen, quotient, qDigits, qCommaAfter, lines };
}

/**
 * Rechenschema der Division; quotient/lines als Lücken oder gezeigt.
 * quotient "none": Das Ergebnis steht nicht im Schema (das Kind schreibt es mit Komma in eine eigene Lücke).
 * freeZeros: So viele freie Notizfelder hinter dem Dividenden, in die das Kind selbst Endnullen schreibt
 * (nie geprüft – ob die Nullen gebraucht werden, zeigen die heruntergezogenen Ziffern in den Zwischenzeilen).
 */
export function decDivSchema(x: Dec, v: number, totalD: number, opts: {
  quotient: "gap" | "show" | "none"; lines: "gap" | "show" | "none"; freeZeros?: number;
  /**
   * Restzeilen der Kurzform (Verfahrenswahl div=kurz, wie divSchema in util-k2b-div.ts): geprüfte Lücken, freiwillige
   * Notizfelder oder gezeigt. Standard: "gap" bei Lücken-Zeilen (Niveau 1), "free" mit freeZeros (ab Niveau 2 – geprüft
   * wird dann nur das Ergebnis), sonst "show". Ohne Zwischenzeilen (lines "none") wird das Verfahren nicht abgefragt.
   */
  kurz?: "gap" | "free" | "show";
}): Content {
  const info = decDivInfo(x, v, totalD);
  const n = info.digits.length;
  const own = info.intLen + x.d;
  const dividendCols = opts.freeZeros ? Math.max(n, own + opts.freeZeros) : n;
  const qLen = opts.quotient === "none" ? 0 : info.qDigits.length + (info.qCommaAfter >= 0 ? 1 : 0);
  const w = 1 + dividendCols + 1 + String(v).length + 1 + qLen;
  const col = (p: number) => 1 + p;
  const head: Cell[] = [null];
  for (let i = 0; i < dividendCols; i++) {
    if (opts.freeZeros && i >= own) { head.push({ gap: "number", answer: 0, width: 1, free: true }); continue; }
    const d = info.digits[i];
    const commaHere = i === info.intLen - 1 && (opts.freeZeros ? x.d > 0 : totalD > 0);
    head.push(commaHere ? `${d},` : String(d));
  }
  head.push(":", ...String(v).split(""), "=");
  if (opts.quotient !== "none") {
    info.qDigits.forEach((d, i) => {
      head.push(opts.quotient === "gap" ? { gap: "number", answer: d, width: 1 } : String(d));
      if (i === info.qCommaAfter) head.push(",");
    });
  }
  const rows: ColRow[] = [{ cells: head }];
  const rules: number[] = [];
  if (opts.lines !== "none" && useMethod("div") === "kurz") {
    const mode = opts.kurz ?? (opts.lines === "gap" ? (opts.freeZeros ? "free" : "gap") : "show");
    return decDivKurz(info, v, rows, w, mode, opts.quotient === "gap" ? (k) => {
      const commaBefore = info.qCommaAfter >= 0 && k > info.qCommaAfter ? 1 : 0;
      return 1 + dividendCols + 1 + String(v).length + 1 + k + commaBefore;
    } : null);
  }
  if (opts.lines !== "none") {
    const mode = opts.lines;
    const cellOf = (d: number): Cell => (mode === "gap" ? { gap: "number", answer: d, width: 1 } : String(d));
    for (const line of info.lines) {
      if (line.kind === "prod") {
        const ds = String(line.value).split("").map(Number);
        const cells: Cell[] = Array.from({ length: w }, () => null);
        const start = col(line.end) - ds.length + 1;
        cells[start - 1] = MINUS;
        ds.forEach((d, k) => { cells[start + k] = cellOf(d); });
        rows.push({ cells });
        rules.push(rows.length - 1);
      } else {
        const start = col(line.restEnd) - line.rest.length + 1;
        const chars = [...line.rest.split(""), ...line.down.map((d) => String(d.digit))];
        let skip = 0;
        while (skip < chars.length - 1 && chars[skip] === "0") skip++;
        const cells: Cell[] = Array.from({ length: w }, () => null);
        chars.forEach((c, k) => { if (k >= skip) cells[start + k] = cellOf(Number(c)); });
        rows.push({ cells });
      }
    }
  }
  return column(rows, rules);
}

/**
 * Division x : v (Dezimalzahl durch natürliche Zahl) zum Selbermachen – Aufbau-Gitter wie bei natürlichen Zahlen (divBuild in
 * util-k2b-div.ts): Zeilen wachsen mit den Ergebnisziffern, Stufe 1 geführt (Produkt/Rest geprüft, Komma im Dividenden und im Ergebnis
 * stehen schon da), ab Stufe 2 nur Notizen: Das Kind hängt Endnullen selbst an (freie Felder hinter dem Dividenden, mit Musterwert dort,
 * wo die Rechnung sie braucht) und schreibt das Ergebnis mit Komma in ein eigenes Feld (quotient "none"). legacy = Optionen der
 * bisherigen Darstellung (decDivSchema, nur für den Fingerabdruck); null = reine Nebenrechnung zu einer anderen Aufgabe (zählt nicht zum Fingerabdruck).
 */
export function decDivBuild(x: Dec, v: number, totalD: number, opts: { guided: boolean; freeZeros?: number; showComma?: boolean }, legacy: Parameters<typeof decDivSchema>[3] | null): Content {
  const info = decDivInfo(x, v, totalD);
  const n = info.digits.length;
  const own = info.intLen + x.d;
  const cols = opts.freeZeros ? Math.max(n, own + opts.freeZeros) : n;
  // Das Komma des Dividenden hat eine eigene Spalte (wie das Komma im Ergebnis und bei Addition/Subtraktion mit Komma); die Zeilen darunter
  // lassen sie frei. Bei einer ganzen Zahl mit angehängten Nullen steht es nur, wenn showComma gesetzt ist (Nebenrechnung „Rest weiterrechnen“).
  const withComma = opts.freeZeros ? x.d > 0 || !!opts.showComma : totalD > 0;
  const dividendCells: Cell[] = [];
  for (let i = 0; i < cols; i++) {
    if (opts.freeZeros && i >= own) dividendCells.push(digitNote(i < n ? 0 : undefined));
    else dividendCells.push(String(info.digits[i]));
    if (withComma && i === info.intLen - 1) dividendCells.push(",");
  }
  return divBuildGrid({
    guided: opts.guided, info: divInfoDigits(info.digits, v, info.intLen - 1), ds: info.digits, divisor: v, dividendCells,
    ...(withComma ? { commaAfter: info.intLen - 1 } : {}),
    quotient: opts.freeZeros ? "none" : "gap", ...(info.qCommaAfter >= 0 ? { qCommaAfter: info.qCommaAfter } : {}),
    maxQ: cols - (String(v).length - 1),
  }, legacy === null ? null : decDivSchema(x, v, totalD, legacy));
}

/** freiwilliges Notizfeld (nie geprüft) */
const noteCell = (): NumberGap => ({ gap: "number", answer: 0, width: 1, free: true });

/**
 * Kurzform der Division (div=kurz): unter der Kopfzeile nur die Restzeilen (Rest und heruntergeholte Ziffer), ohne
 * Teilprodukte, „−“ und Striche. entry = Eingabereihenfolge Quotientenziffer → ihre Restzeile (qCol: Spalte der
 * Quotientenziffer k; null = Quotient ist keine Lücke, dann Standardreihenfolge).
 */
function decDivKurz(info: DecDivInfo, v: number, rows: ColRow[], w: number, mode: "gap" | "free" | "show", qCol: ((k: number) => number) | null): Content {
  const byStep = new Map<number, [number, number][]>();
  const add = (step: number, at: [number, number]) => byStep.set(step, [...(byStep.get(step) ?? []), at]);
  for (const line of info.lines) {
    if (line.kind !== "rest") continue;
    const start = 1 + line.restEnd - line.rest.length + 1;
    const chars = [
      ...line.rest.split("").map((ch, k) => ({ d: Number(ch), down: false, step: line.step, fromRight: line.rest.length - 1 - k })),
      ...line.down.map((d) => ({ d: d.digit, down: true, step: d.step, fromRight: 0 })),
    ];
    let skip = 0;
    while (skip < chars.length - 1 && chars[skip].d === 0) skip++;
    const cells: Cell[] = Array.from({ length: w }, () => null);
    const r = rows.length;
    chars.forEach((c, k) => {
      const col = start + k;
      if (k < skip) {
        // Notizfelder auch dort, wo eine führende Null stehen könnte („04“) – wer sie hinschreibt, macht nichts falsch
        if (mode === "free") { cells[col] = noteCell(); add(c.step, [r, col]); }
        return;
      }
      if (mode === "show") { cells[col] = String(c.d); return; }
      cells[col] = mode === "free" ? noteCell() : dgap(c.d, c.down ? [] : kurzRestMistakes(line.cur, v, line.q, c.fromRight, c.d));
      add(c.step, [r, col]);
    });
    rows.push({ cells });
  }
  // ohne Quotienten-Lücken (Ergebnis in eigener Lücke) bleibt die Standardreihenfolge: erst die Endnullen-Felder, dann die Zeilen
  if (!qCol) return dropLeadCol(column(rows, []));
  const entry: [number, number][] = [];
  info.qDigits.forEach((_, k) => {
    entry.push([0, qCol(k)]);
    entry.push(...(byStep.get(k) ?? []));
  });
  return dropLeadCol({ t: "column", rows, rules: [], entry });
}
