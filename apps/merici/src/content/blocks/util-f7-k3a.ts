// Helfer für Klasse 7, Kapitel 3.1–3.4 (ganze und rationale Zahlen, Koordinatensystem, Zustandsänderungen).
// Brüche werden als ganzzahlige Paare n/d gerechnet (d > 0, gekürzt), Dezimalzahlen über ganzzahlige Zehntel/Hundertstel.

import { formatNumber } from "../check";
import type { Content, FracInline, Inline, Mistake, NumberGap, Rng, Task } from "../types";
import { pick, randInt, shuffle } from "./util-k1a";

export { choice, mistake, multiChoice, pick, randInt, sample, sel, shuffle, sortContent, step } from "./util-k1a";

export type Draft = Omit<Task, "blockId" | "level" | "key">;

export const fmt = formatNumber;
/** Zahl mit ausdrücklichem Vorzeichen: „+5“, „−3“, „0“ */
export const fmtS = (v: number) => (v > 0 ? "+" + fmt(v) : fmt(v));
/** negative Zahl in Klammern: „(−3)“ */
export const par = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));
/** Geldbetrag aus Cent: „−12,50 €“ (sign = mit „+“ bei positiven) */
export function euro(cents: number, sign = false): string {
  const abs = Math.abs(cents);
  const s = `${fmt(Math.floor(abs / 100))},${String(abs % 100).padStart(2, "0")} €`;
  return cents < 0 ? "−" + s : sign && cents > 0 ? "+" + s : s;
}
/** Cent → Zahlwert ohne Rundungsartefakt */
export const cv = (cents: number) => Number((cents / 100).toFixed(2));
/** Wert mit bis zu 3 Nachkommastellen ohne Rundungsartefakt */
export const r3 = (v: number) => Number(v.toFixed(3)) + 0;

export const coin = (rng: Rng, p = 0.5) => rng() < p;
export const signed = (rng: Rng, v: number, pNeg = 0.5) => (rng() < pNeg ? -v : v);

/** bis zu 500 Versuche, bis fn etwas liefert */
export function retry<T>(fn: () => T | null | undefined): T {
  for (let i = 0; i < 500; i++) {
    const out = fn();
    if (out !== null && out !== undefined) return out;
  }
  throw new Error("kein passender Zufallswert gefunden");
}

/** count verschiedene Werte (nach key) */
export function distinct<T>(count: number, make: () => T | null, key: (t: T) => string | number): T[] {
  const out: T[] = [];
  const seen = new Set<string | number>();
  for (let i = 0; out.length < count && i < 600; i++) {
    const item = make();
    if (item === null) continue;
    const k = key(item);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(item);
  }
  if (out.length < count) throw new Error("zu wenige verschiedene Werte");
  return out;
}

/** mischen, aber nicht in der Ausgangsreihenfolge */
export function shuffledNot<T>(rng: Rng, items: readonly T[]): T[] {
  let out = shuffle(rng, items);
  for (let i = 0; i < 20 && out.every((x, k) => x === items[k]); i++) out = shuffle(rng, items);
  return out;
}

// ---------------------------------------------------------------------------
// Lücken

/**
 * Zahlenlücke mit Minus-Taste (immer, damit die Taste das Vorzeichen nicht verrät) und fester Breite.
 * Fehlerhinweise für die richtige Antwort, doppelte oder nicht endliche Werte werden entfernt.
 */
export function sgap(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer: answer + 0, signed: true, width: 4, ...extra };
  if (!Number.isInteger(answer)) gap.decimal = true;
  if (extra.mistakes) {
    const seen = new Set<number>();
    gap.mistakes = extra.mistakes.filter((item) => {
      if (!Number.isFinite(item.value) || Math.abs(item.value - answer) < 1e-9 || seen.has(item.value)) return false;
      if (!gap.decimal && !Number.isInteger(item.value)) return false;
      if (gap.tolerance !== undefined && Math.abs(item.value - answer) <= gap.tolerance) return false;
      seen.add(item.value);
      return true;
    });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

/** Lücke ohne Minus-Taste (z. B. Nenner) */
export function ugap(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap = sgap(answer, { width: 2, ...extra });
  delete gap.signed;
  if (gap.mistakes) gap.mistakes = gap.mistakes.filter((m) => m.value >= 0);
  if (gap.mistakes && !gap.mistakes.length) delete gap.mistakes;
  return gap;
}

export const mk = (value: number, message: string): Mistake => ({ value: value + 0, message });

export const text = (...parts: (Inline | Inline[])[]): Content => ({ t: "text", parts: join(parts) });

/** Inline-Stücke zusammenfügen (benachbarte Texte werden verbunden) */
export function join(pieces: (Inline | Inline[])[]): Inline[] {
  const out: Inline[] = [];
  for (const piece of pieces.flat()) {
    const last = out[out.length - 1];
    if (typeof piece === "string" && typeof last === "string") out[out.length - 1] = last + piece;
    else out.push(piece);
  }
  return out;
}

export const table = (head: (string | Inline[])[] | null, rows: (string | Inline | Inline[])[][]): Content => {
  const cell = (c: string | Inline | Inline[]): Inline[] => (Array.isArray(c) ? c : [c]);
  const body = rows.map((r) => r.map(cell));
  return head ? { t: "table", head: head.map((h) => (typeof h === "string" ? [h] : h)), rows: body } : { t: "table", rows: body };
};

// ---------------------------------------------------------------------------
// Brüche

export interface Fr { n: number; d: number }
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export function fr(n: number, d = 1): Fr {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d) || 1;
  return { n: n / g + 0, d: d / g };
}
export const frVal = (f: Fr) => f.n / f.d;
export const frCmp = (a: Fr, b: Fr) => Math.sign(a.n * b.d - b.n * a.d);

/** Bruch als Text (für Kärtchen/Auswahl, dort gestapelt): „−3/4“, „−1 3/4“, „2“ */
export function frText(f: Fr): string {
  const a = Math.abs(f.n);
  const s = f.n < 0 ? "−" : "";
  if (f.d === 1) return s + a;
  const w = Math.floor(a / f.d);
  return s + (w ? `${w} ${a % f.d}/${f.d}` : `${a}/${f.d}`);
}

/** Bruch im Fließtext (FracInline, gemischt bei |f| > 1) */
export function frInline(f: Fr): Inline[] {
  const a = Math.abs(f.n);
  const s = f.n < 0 ? "−" : "";
  if (f.d === 1) return [s + a];
  const w = Math.floor(a / f.d);
  const frac: FracInline = { frac: w ? { whole: w, num: a % f.d, den: f.d } : { num: a, den: f.d } };
  return s ? [s, frac] : [frac];
}

/**
 * Betrag eines Bruchs als Lücke: Ganzes-Feld immer da, aber optional (verrät nicht, ob |f| ≥ 1), Prüfung nach dem Wert.
 * Unechter Bruch bzw. nicht gekürzt → Anmerkung (kostet keinen Versuch).
 * negMsg: Felder mit Minus-Taste, eine negative Eingabe bekommt diese Meldung (z. B. beim Betrag).
 */
export function frMag(f: Fr, negMsg?: string): FracInline {
  const a = Math.abs(f.n);
  const w = Math.floor(a / f.d);
  const r = a % f.d;
  const swap = r && r !== f.d ? [mk(r, "Zähler und Nenner vertauscht? Der Nenner steht unten.")] : [];
  const whole = negMsg ? sgap(w, { width: 2, optional: true, mistakes: w ? [mk(-w, negMsg)] : [] }) : ugap(w, { optional: true });
  const num = negMsg ? sgap(r, { width: 2, mistakes: [mk(-r, negMsg)] }) : ugap(r);
  return { frac: { whole, num, den: ugap(f.d, { mistakes: swap }), mixed: "remark", reduce: "remark" } };
}

/** Bruch mit Vorzeichen als Lücke: Vorzeichen-Auswahl (+/−) und Betrag wie frMag – die Form verrät weder Vorzeichen noch Größe. */
export function frGap(f: Fr, signMistakes?: { option: number; message: string }[]): Inline[] {
  const answer = f.n < 0 ? 1 : 0;
  const mistakes = signMistakes ?? [answer === 1
    ? { option: 0, message: "Die Zahl liegt links von der Null – sie bekommt ein Minus." }
    : { option: 1, message: "Die Zahl liegt rechts von der Null – sie ist positiv, ohne Minus." }];
  return [{ gap: "select", options: ["+", "−"], answer, mistakes }, " ", frMag(f)];
}

// ---------------------------------------------------------------------------
// Zufall

/** ganze Zahl zwischen min und max ohne die Werte in `not` */
export function intNot(rng: Rng, min: number, max: number, not: readonly number[] = [0]): number {
  return retry(() => {
    const v = randInt(rng, min, max);
    return not.includes(v) ? null : v;
  });
}

export const pickOther = <T,>(rng: Rng, items: readonly T[], not: T): T => pick(rng, items.filter((x) => x !== not));

export const NAMES7 = ["Lina", "Ben", "Aylin", "Jonas", "Sophie", "Emil", "Mira", "Luca", "Nele", "Tom", "Zoe", "Milan", "Ida", "Mats", "Leni", "Deniz"];
