// Helfer für Klasse 10, Kapitel 7 (Zahlbereiche und Grenzprozesse): Zahlen als TeX/Text (Wurzeln, periodische
// Dezimalzahlen, Brüche), Auswahl mit gezielten Rückmeldungen, Bruchlücken, Tabellen, Punktdiagramme von Folgen.

import type { Content, FracInline, Inline, Mistake, MistakeDetail, NumberGap, Pt, Rng, SelectGap } from "../types";
import { fmt, num, r6, shuffle } from "./util-k8-k4";
import { type Per, perText } from "./util-k7b";

export {
  coin, fmt, LETTERS, mk, NAMES, num, pick, r6, randInt, retry, sample, sel, shuffle, step, text, wl, type Draft,
} from "./util-k8-k4";
export { dotsText, frToPer, perText, perToFr, type Fr, type Per } from "./util-k7b";

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const isSquare = (n: number) => n >= 0 && Number.isInteger(Math.sqrt(n)) && Math.round(Math.sqrt(n)) ** 2 === n;
export const isCube = (n: number) => Math.round(Math.cbrt(n)) ** 3 === n;
export const $ = (tex: string) => `$${tex}$`;
export const NON_SQUARES = [2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 50];

/** gekürzter Bruch als TeX (Vorzeichen vorn) bzw. ganze Zahl */
export function frTex(n: number, d: number): string {
  const g = gcd(n, d) || 1;
  let a = n / g, b = d / g;
  if (b < 0) { a = -a; b = -b; }
  if (b === 1) return String(a);
  return `${a < 0 ? "-" : ""}\\frac{${Math.abs(a)}}{${b}}`;
}
/** gekürzter Bruch als Text „−3/4“ */
export function frStr(n: number, d: number): string {
  const g = gcd(n, d) || 1;
  let a = n / g, b = d / g;
  if (b < 0) { a = -a; b = -b; }
  return b === 1 ? fmt(a) : `${a < 0 ? "−" : ""}${Math.abs(a)}/${b}`;
}
/** Zahl als TeX mit Komma */
export const decTex = (v: number) => {
  const s = fmt(r6(v)).replace("−", "-").replace(/ /g, "\\,");
  return s.replace(",", "{,}");
};
/** periodische Dezimalzahl als TeX: 0{,}1\overline{23} */
export const perTex = (p: Per) => `${p.int},${p.pre}\\overline{${p.period}}`.replace(",", "{,}");
export { perText as perTxt };

// ---------------------------------------------------------------------------
// Auswahl

export type ChoiceNode = Extract<Content, { t: "choice" }>;
export interface Opt { text: string; msg?: string; detail?: MistakeDetail }

/** Einfachauswahl: correct + falsche Optionen (mit Rückmeldung), gemischt */
export function choiceOf(rng: Rng, correct: string, wrong: Opt[], keepOrder = false): ChoiceNode {
  const all: Opt[] = [{ text: correct }, ...wrong.filter((w, i) => w.text !== correct && wrong.findIndex((x) => x.text === w.text) === i)];
  const order = keepOrder ? all : shuffle(rng, all);
  const options = order.map((o) => o.text);
  const mistakes = order.map((o, i) => (o.msg ? { option: i, message: o.msg, ...(o.detail ?? {}) } : null)).filter((x): x is NonNullable<typeof x> => !!x);
  return { t: "choice", options, answer: [options.indexOf(correct)], ...(mistakes.length ? { mistakes } : {}) };
}

/** Mehrfachauswahl in fester Reihenfolge; msgs[i] = Rückmeldung, wenn Option i falsch gewählt bzw. (richtig) vergessen wurde */
export function multiOf(options: string[], correct: number[], msgs: (string | undefined)[] = []): ChoiceNode {
  const mistakes = msgs.map((m, i) => (m ? { option: i, message: m } : null)).filter((x): x is { option: number; message: string } => !!x);
  return { t: "choice", options, answer: correct, multiple: true, ...(mistakes.length ? { mistakes } : {}) };
}

// ---------------------------------------------------------------------------
// Lücken

/** Bruchlücke im Text/in Tabellen: Zähler/Nenner (mit Minus-Taste), optional Ganzes; nach dem Wert geprüft */
export function fracGap(n: number, d: number, opts: { whole?: boolean; reduce?: "remark" | "error"; numMistakes?: Mistake[] } = {}): FracInline {
  const g = gcd(n, d) || 1;
  let a = n / g, b = d / g;
  if (b < 0) { a = -a; b = -b; }
  const numGap: NumberGap = { gap: "number", answer: a, signed: true, width: 3, ...(opts.numMistakes?.length ? { mistakes: opts.numMistakes } : {}) };
  const denGap: NumberGap = { gap: "number", answer: b, signed: true, width: 3 };
  const frac: FracInline["frac"] = { num: numGap, den: denGap, reduce: opts.reduce ?? "remark" };
  if (opts.whole) frac.whole = { gap: "number", answer: 0, signed: true, width: 2, optional: true };
  return { frac };
}

/** Zahlenlücke mit einheitlichem Tastensatz (Minus + Komma) */
export const nGap = (answer: number, extra: Partial<NumberGap> = {}) => num(answer, { width: 5, ...extra });

// ---------------------------------------------------------------------------
// Darstellungen

export const table = (head: Inline[][] | null, rows: Inline[][][], rowHeads = false): Content =>
  ({ t: "table", ...(head ? { head } : {}), rows, ...(rowHeads ? { rowHeads } : {}) });

/** Punktdiagramm einer Folge: Punkte (n | aₙ) für n = 1 … nMax; Fenster passend (yStep 0,5 oder 1) */
export function seqPlot(fns: ((n: number) => number)[], nMax: number, extra: { yMin?: number; yMax?: number; name?: string } = {}): Extract<Content, { t: "coord" }>[] {
  const vals = fns.flatMap((f) => Array.from({ length: nMax }, (_, i) => f(i + 1)));
  let lo = Math.floor(Math.min(0, ...vals));
  let hi = Math.ceil(Math.max(...vals));
  if (Math.min(...vals) - lo < 0.3) lo -= 1;
  if (hi - Math.max(...vals) < 0.3) hi += 1;
  if (extra.yMin !== undefined) lo = extra.yMin;
  if (extra.yMax !== undefined) hi = extra.yMax;
  if (hi - lo < 2) hi = lo + 2;
  const yStep = hi - lo <= 4 ? 0.5 : hi - lo <= 12 ? 1 : 2;
  lo = Math.floor(lo / yStep) * yStep; hi = Math.ceil(hi / yStep) * yStep;
  return fns.map((f) => ({
    t: "coord", xMin: 0, xMax: nMax, yMin: lo, yMax: hi, yStep, yLabelEvery: yStep < 1 ? 1 : yStep * (hi - lo > 12 ? 2 : 1), xLabel: "n", yLabel: extra.name === undefined ? "aₙ" : extra.name.length === 1 ? `${extra.name}ₙ` : extra.name,
    dots: Array.from({ length: nMax }, (_, i) => [i + 1, r6(f(i + 1))] as Pt),
  }));
}



/** Auswahl-Lücke mit gemischter Optionsreihenfolge; answer und mistakes beziehen sich auf die übergebene Reihenfolge */
export function selMix(rng: Rng, options: string[], answer: number, mistakes: ({ option: number; message: string } & MistakeDetail)[] = []): SelectGap {
  const order = shuffle(rng, options.map((_, i) => i));
  const pos = (i: number) => order.indexOf(i);
  const ms = mistakes.map((mm) => ({ ...mm, option: pos(mm.option) }));
  return { gap: "select", options: order.map((i) => options[i]), answer: pos(answer), ...(ms.length ? { mistakes: ms } : {}) };
}

const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** Hochzahl als Unicode: 14 → ¹⁴, "n" → ⁿ */
export const sup = (e: number | string) => String(e).split("").map((d) => (d === "n" ? "ⁿ" : /\d/.test(d) ? SUPS[Number(d)] : d)).join("");
/** Zahl mit echtem Minus in Klammern, wenn negativ: (−3) */
export const fmtP = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));

/**
 * Längenrang ausgleichen: Aus Varianten (je Option 1–2 Formulierungen) eine Kombination wählen, bei der die richtige
 * Option einen zufälligen Längenrang hat (kürzeste, mittlere, längste) – so verrät die Länge nichts.
 */
export function lenPick(rng: Rng, correct: string[], wrongs: string[][]): { correct: string; wrongs: string[] } {
  const lists = [correct, ...wrongs];
  const combos: string[][] = [[]];
  for (const l of lists) { const next: string[][] = []; for (const c of combos) for (const v of l) next.push([...c, v]); combos.splice(0, combos.length, ...next); }
  const rankOf = (c: string[]) => c.slice(1).filter((w) => w.length < c[0].length).length;
  const target = Math.floor(rng() * lists.length);
  const fit = combos.filter((c) => rankOf(c) === target);
  const pickFrom = fit.length ? fit : combos;
  const chosen = pickFrom[Math.floor(rng() * pickFrom.length)];
  return { correct: chosen[0], wrongs: chosen.slice(1) };
}
