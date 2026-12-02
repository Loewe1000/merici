// Helfer für Klasse 10, Kapitel 3 (3.4–3.6, Streifzug Regression): Exponentialfunktionen f(x) = a · bˣ + c als TeX,
// Text und Vorschrift, Basen als Zahl oder Bruch, Regression wie in GeoGebra (Typ exponentiell = Ausgleich über ln y,
// Typ linear = kleinste Quadrate), Tabellen und Zahlfelder mit Rundungsvorgabe.

import { formatNumber } from "../check";
import { texNum } from "@schule/luecken/src/content/math";
import type { Content, Inline, NumberGap, Pt, Rng } from "../types";
import { num, pick, retry } from "./util-k8-k4";

export {
  card, choice, coin, coord, fmt, fmtP, mk, NAMES, num, pick, r6, randInt, retry, sample, sel, shuffle, step, text, wl,
  type Coord, type Draft, type Win,
} from "./util-k8-k4";

// ---------------------------------------------------------------------------
// Zahlen

/** auf d Nachkommastellen runden (ohne −0) */
export const rd = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d + 0;
/** Anzahl Nachkommastellen (höchstens 8), null = mehr */
export function decimals(v: number): number | null {
  for (let d = 0; d <= 8; d++) if (Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) < 1e-7) return d;
  return null;
}
/** Zahl deutsch mit genau d Nachkommastellen (Endnullen) */
export function fixed(v: number, d: number): string {
  const r = rd(v, d);
  const [i, f] = Math.abs(r).toFixed(d).split(".");
  return (r < 0 ? "−" : "") + formatNumber(Number(i)) + (f ? "," + f : "");
}
/** Logarithmus zur Basis b */
export const logb = (x: number, b: number) => Math.log(x) / Math.log(b);

/** Zahlfeld mit Rundungsvorgabe (answer ungerundet); slack = Toleranz in Einheiten der letzten Stelle (nur Werkzeug-Ergebnisse) */
export function numR(answer: number, round: number, extra: Partial<NumberGap> = {}): NumberGap {
  // Fehlerwerte nur, wenn sie sich auch gröber gerundet von der Lösung unterscheiden (sonst trifft ein zu grob gerundetes
  // richtiges Ergebnis den Fehlerhinweis)
  const mistakes = extra.mistakes?.filter((m) => { for (let d = Math.min(round, 0); d <= round; d++) if (rd(m.value, d) === rd(answer, d)) return false; return true; });
  const gap = num(answer, { round, ...extra, ...(mistakes ? { mistakes } : {}) });
  if (gap.mistakes && !gap.mistakes.length) delete gap.mistakes;
  return gap;
}

// ---------------------------------------------------------------------------
// Basen: ganze Zahl, abbrechende Dezimalzahl oder Bruch 1/3, 2/3 …

export interface Base { v: number; n: number; d: number; tex: string; txt: string; fn: string }
function gcd(a: number, b: number): number { return b ? gcd(b, a % b) : Math.abs(a); }
/** Basis n/d (gekürzt); Dezimalzahl, wenn abbrechend, sonst Bruch */
export function base(n: number, d = 1): Base {
  const g = gcd(n, d); n /= g; d /= g;
  const v = n / d;
  if (decimals(v) !== null && (decimals(v) ?? 9) <= 4) return { v, n, d, tex: texNum(v), txt: formatNumber(v), fn: String(v) };
  return { v, n, d, tex: `\\left(\\frac{${n}}{${d}}\\right)`, txt: `(${n}/${d})`, fn: `(${n}/${d})` };
}
/** Basis aus einer Dezimalzahl */
export const bd = (v: number) => (Number.isInteger(v) ? base(v) : base(Math.round(v * 10000), 10000));

/** Potenz b^x als TeX (x als TeX), mit Klammer bei Dezimal-Basis nicht nötig */
export const powTex = (b: Base, x = "x") => `${b.tex}^{${x}}`;
/** Potenz als Text mit hochgestelltem x: 2ˣ, 0,5ˣ, (1/3)ˣ */
export const powTxt = (b: Base) => `${b.txt}ˣ`;

/** a · bˣ + c als TeX (rechte Seite) */
export function expRhsTex(a: number, b: Base, c = 0, x = "x"): string {
  const p = powTex(b, x);
  const head = a === 1 ? p : a === -1 ? `-${p}` : `${texNum(a)} \\cdot ${p}`;
  return c === 0 ? head : `${head} ${c < 0 ? "-" : "+"} ${texNum(Math.abs(c))}`;
}
export const expTex = (name: string, a: number, b: Base, c = 0, x = "x") => `${name}(${x}) = ${expRhsTex(a, b, c, x)}`;
/** a · bˣ + c als Text: „f(x) = −2 · 3ˣ + 1“ */
export function expTxt(name: string, a: number, b: Base, c = 0): string {
  const p = powTxt(b);
  const head = a === 1 ? p : a === -1 ? `−${p}` : `${formatNumber(a).replace(/^-/, "−")} · ${p}`;
  return `${name}(x) = ${c === 0 ? head : `${head} ${c < 0 ? "−" : "+"} ${formatNumber(Math.abs(c))}`}`;
}
/** Vorschrift für coord.graphs */
export const expFn = (a: number, b: Base, c = 0) => `${a}*${b.fn}^x+(${c})`;
export const expVal = (a: number, b: Base, c: number, x: number) => a * b.v ** x + c;

// ---------------------------------------------------------------------------
// Regression (wie GeoGebra)

/** Exponentialregression f(x) = a · bˣ (GeoGebra-Regression Typ exponentiell: Ausgleichsgerade durch (x, ln y)) */
export function expFit(xs: readonly number[], ys: readonly number[]): { a: number; b: number } {
  const n = xs.length;
  const ly = ys.map(Math.log);
  const mx = xs.reduce((s, x) => s + x, 0) / n, my = ly.reduce((s, y) => s + y, 0) / n;
  const sxy = xs.reduce((s, x, i) => s + (x - mx) * (ly[i] - my), 0), sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  const k = sxy / sxx;
  return { a: Math.exp(my - k * mx), b: Math.exp(k) };
}
/** lineare Regression f(x) = mx + b (kleinste Quadrate) */
export function linFit(xs: readonly number[], ys: readonly number[]): { m: number; b: number } {
  const n = xs.length;
  const mx = xs.reduce((s, x) => s + x, 0) / n, my = ys.reduce((s, y) => s + y, 0) / n;
  const sxy = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0), sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  const m = sxy / sxx;
  return { m, b: my - m * mx };
}
/** Streuung: v · (1 ± rel), gerundet auf d Stellen */
export const noisy = (rng: Rng, v: number, rel: number, d = 0) => rd(v * (1 + rel * (2 * rng() - 1)), d);
/** a, b auf zwei Stellen gerundet: liegt der Wert zu nah an einer Rundungsgrenze? (GeoGebra zeigt gerundet an) */
export const nearHalf = (v: number, d = 2) => { const s = v * 10 ** d; return Math.abs(s - Math.floor(s) - 0.5) < 0.08; };

// ---------------------------------------------------------------------------
// Darstellung

/** waagerechte Wertetabelle: Kopfzeile x-Werte, darunter Zeilen mit Kopf in der ersten Spalte */
export function hTable(head: [string, ...(string | number)[]], rows: [string, ...(Inline[] | string | number)[]][], copy = false): Content {
  const cell = (v: Inline[] | string | number): Inline[] => (Array.isArray(v) ? v : [typeof v === "number" ? formatNumber(v).replace(/^-/, "−") : v]);
  return { t: "table", head: head.map((h) => cell(h)), rows: rows.map((row) => row.map((v) => cell(v))), rowHeads: true, ...(copy ? { copy: true } : {}) };
}
/** Punkt als TeX „P(2 \mid 9)“ mit TeX-Werten */
export const ptTexS = (name: string, x: string | number, y: string | number) => `${name}\\left(${typeof x === "number" ? texNum(x) : x} \\mid ${typeof y === "number" ? texNum(y) : y}\\right)`;
/** Zahl als Bruch n/d (d ≤ 1000), null = keiner */
export function asFrac(v: number): [number, number] | null {
  for (let d = 1; d <= 1000; d++) { const n = v * d; if (Math.abs(n - Math.round(n)) < 2e-5 * Math.max(1, Math.abs(n))) return [Math.round(n), d]; }
  return null;
}
const termDigits = (d: number) => { let k = d, digits = 0; while (k % 10 === 0) { k /= 10; digits++; } while (k % 2 === 0) { k /= 2; digits++; } while (k % 5 === 0) { k /= 5; digits++; } return k === 1 ? digits : null; };
/** Zahl als TeX: Bruch 1/9 statt 0,111…, abbrechende Dezimalzahl mit höchstens 4 Stellen als Dezimalzahl */
export function valTex(v: number): string {
  const dd = decimals(v);
  if (dd !== null && dd <= 4) return texNum(rd(v, 6));
  const f = asFrac(v);
  if (!f) return texNum(rd(v, 4));
  const [n, d] = f;
  const td = termDigits(d);
  if (td !== null && td <= 4) return texNum(rd(n / d, 6));
  return `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`;
}
/** Zahl als Text: Bruch 1/9 statt 0,111… */
export function valTxt(v: number): string {
  const dd = decimals(v);
  if (dd !== null && dd <= 4) return formatNumber(rd(v, 6)).replace(/^-/, "−");
  const f = asFrac(v);
  if (!f) return formatNumber(rd(v, 4)).replace(/^-/, "−");
  const [n, d] = f;
  const td = termDigits(d);
  if (td !== null && td <= 4) return formatNumber(rd(n / d, 6)).replace(/^-/, "−");
  return `${n < 0 ? "−" : ""}${Math.abs(n)}/${d}`;
}
export const $ = (tex: string) => `$${tex}$`;
export const mathC = (tex: string): Content => ({ t: "math", tex });

/** Fenster für ein Koordinatensystem, das die Werte ys enthält (Schritt step, Rand 1 Schritt) */
export function yWindow(ys: readonly number[], step = 1, minSpan = 4): [number, number] {
  let lo = Math.floor(Math.min(0, ...ys) / step) * step - step;
  let hi = Math.ceil(Math.max(0, ...ys) / step) * step + step;
  while (hi - lo < minSpan * step) { hi += step; }
  if (Math.min(...ys) >= 0 && lo < -step) lo = -step;
  return [rd(lo, 6), rd(hi, 6)];
}

/** eindeutige Zufallsauswahl mit Bedingung */
export function pickWhere<T>(rng: Rng, items: readonly T[], ok: (item: T) => boolean): T {
  return retry(() => { const it = pick(rng, items); return ok(it) ? it : null; });
}

/** Punktwolke für coord.dots */
export const dotsOf = (xs: readonly number[], ys: readonly number[]): Pt[] => xs.map((x, i) => [x, ys[i]]);
