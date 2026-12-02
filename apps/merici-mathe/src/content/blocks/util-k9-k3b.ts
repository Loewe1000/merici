// Helfer für Klasse 9 · Kapitel 3, Abschnitte 3.6–3.9 und Streifzug „Parabel als Ortslinie“ (k9-k3b-quadgl.ts):
// quadratische Terme als TeX, Lösungsmengen-Feld (im ganzen Teil gleich: zwei Felder, Minus- und Komma-Taste, „L = { }“),
// Zahlenlücken mit einheitlichem Tastensatz, kleine Koordinatensysteme mit Parabeln und Geraden.

import { formatNumber } from "../check";
import { texNum } from "@schule/luecken/src/content/math";
import type { Content, Inline, MistakeDetail, NumberGap, Pt, Rng, SelectGap, SolutionSet, Step, WorkedLine } from "../types";
import { pick, randInt, shuffle, step } from "./util-f7-k7";

export * from "./util-f7-k7";

// ---------------------------------------------------------------------------
// Zahlen

/** ohne Rundungsartefakte (bis 6 Nachkommastellen) */
export const cl = (v: number) => {
  const r = Math.round(v * 1e6) / 1e6;
  return r === 0 ? 0 : r;
};
/** deutsch als Text: −2,5 */
export function de(v: number): string {
  const r = cl(v);
  const s = formatNumber(Math.abs(r));
  return (r < 0 ? "−" : "") + s;
}
/** negative Zahl in Klammern (Text) */
export const dp = (v: number) => (cl(v) < 0 ? `(${de(v)})` : de(v));
/** TeX-Zahl */
export const tn = (v: number) => texNum(cl(v));
/** TeX-Zahl, negative in Klammern */
export const tp = (v: number) => (cl(v) < 0 ? `\\left(${tn(v)}\\right)` : tn(v));
/** $…$ */
export const $ = (tex: string) => `$${tex}$`;
/** ganze Zahl ≠ 0 */
export const nz = (rng: Rng, lo: number, hi: number) => {
  let v = 0;
  while (v === 0) v = randInt(rng, lo, hi);
  return v;
};
export const isSq = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));
/** gerundet auf k Stellen (für Anzeigen im Lösungsweg) */
export const rd = (v: number, k = 2) => cl(Math.round(v * 10 ** k) / 10 ** k);
/** gerundet mit fester Stellenzahl als Text: 7,20 */
export const approx = (v: number, k = 2) => { const t = Math.abs(rd(v, k)).toFixed(k).replace(".", ","); return (rd(v, k) < 0 ? "−" : "") + t; };

// ---------------------------------------------------------------------------
// Terme als TeX

/** Glied c·v mit Vorzeichen; first = erstes Glied (ohne „+“) */
function termTex(c: number, v: string, first: boolean): string {
  const a = Math.abs(cl(c));
  const body = v ? (a === 1 ? v : `${tn(a)}${v}`) : tn(a);
  if (first) return (c < 0 ? "-" : "") + body;
  return (c < 0 ? " - " : " + ") + body;
}

/** Summe von Gliedern [[c, v], …] als TeX (Nullglieder weg, 0 bei leer) */
export function sumTex(terms: [number, string][]): string {
  const list = terms.filter(([c]) => cl(c) !== 0);
  if (!list.length) return "0";
  return list.map(([c, v], i) => termTex(c, v, i === 0)).join("");
}

/** a x² + b x + c */
export const quadTex = (a: number, b: number, c: number, v = "x") => sumTex([[a, `${v}^2`], [b, v], [c, ""]]);
/** m x + b */
export const linTex = (mm: number, b: number, v = "x") => sumTex([[mm, v], [b, ""]]);

/** (x − d) bzw. (x + |d|) bzw. x */
export const shiftTex = (d: number, v = "x") => (cl(d) === 0 ? v : `\\left(${v} ${d > 0 ? "-" : "+"} ${tn(Math.abs(d))}\\right)`);

/** Faktor vor einer Klammer: 1 → "", −1 → "-", sonst Zahl */
export const facTex = (a: number) => (cl(a) === 1 ? "" : cl(a) === -1 ? "-" : tn(a));

/** Scheitelpunktform a(x − d)² + e */
export function vertexTex(a: number, d: number, e: number, v = "x"): string {
  const core = cl(d) === 0 ? `${facTex(a)}${v}^2` : `${facTex(a)}${shiftTex(d, v)}^2`;
  return cl(e) === 0 ? core : `${core} ${e > 0 ? "+" : "-"} ${tn(Math.abs(e))}`;
}

/** faktorisierte Form a(x − r1)(x − r2) */
export function factTex(a: number, r1: number, r2: number, v = "x"): string {
  if (cl(r1) === cl(r2)) return cl(r1) === 0 ? `${facTex(a)}${v}^2` : `${facTex(a)}${shiftTex(r1, v)}^2`;
  const f = (r: number) => (cl(r) === 0 ? v : shiftTex(r, v));
  const parts = [f(r1), f(r2)];
  // x zuerst, wenn eine Nullstelle 0 ist: 2x(x − 4)
  if (cl(r2) === 0) parts.reverse();
  return `${facTex(a)}${parts[0]}${parts[1]}`;
}

/** Vorschrift für coord.graphs */
export const fnQuad = (a: number, b: number, c: number) => `${cl(a)}*x^2+(${cl(b)})*x+(${cl(c)})`;
export const fnVertex = (a: number, d: number, e: number) => `${cl(a)}*(x-(${cl(d)}))^2+(${cl(e)})`;
export const fnLin = (mm: number, b: number) => `${cl(mm)}*x+(${cl(b)})`;

/** Koeffizienten der allgemeinen Form aus der Scheitelpunktform */
export const fromVertex = (a: number, d: number, e: number): [number, number, number] => [cl(a), cl(-2 * a * d), cl(a * d * d + e)];
/** Koeffizienten aus der faktorisierten Form */
export const fromFact = (a: number, r1: number, r2: number): [number, number, number] => [cl(a), cl(-a * (r1 + r2)), cl(a * r1 * r2)];

/** reelle Lösungen von a x² + b x + c = 0 (aufsteigend, doppelte einmal) */
export function roots(a: number, b: number, c: number): number[] {
  if (cl(a) === 0) return cl(b) === 0 ? [] : [cl(-c / b)];
  const D = b * b - 4 * a * c;
  if (D < -1e-9) return [];
  if (Math.abs(D) <= 1e-9) return [cl(-b / (2 * a))];
  const s = Math.sqrt(D);
  return [(-b - s) / (2 * a), (-b + s) / (2 * a)].map((v) => (Math.abs(v - Math.round(v * 1e6) / 1e6) < 1e-9 ? cl(v) : v)).sort((u, w) => u - w);
}

/** Wert eines quadratischen Terms */
export const qv = (a: number, b: number, c: number, x: number) => cl(a * x * x + b * x + c);

// ---------------------------------------------------------------------------
// Lücken

/** Zahlenlücke mit einheitlichem Tastensatz (Minus und Komma) und fester Breite – verrät weder Vorzeichen noch Stellen */
export function ng(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer: extra.round !== undefined ? answer : cl(answer), signed: true, decimal: true, width: 4, ...extra };
  if (extra.mistakes) {
    const seen = new Set<number>();
    gap.mistakes = extra.mistakes.filter((item) => {
      const v = cl(item.value);
      item.value = v;
      const hit = extra.round !== undefined ? Math.abs(rd(v, extra.round) - rd(answer, extra.round)) < 1e-9 : Math.abs(v - gap.answer) < 1e-9 || (gap.tolerance !== undefined && Math.abs(v - gap.answer) <= gap.tolerance);
      if (hit || seen.has(v) || !Number.isFinite(v)) return false;
      seen.add(v);
      return true;
    });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

export type LsMistake = { value: number | Pt; message: string } & MistakeDetail;

/**
 * Lösungsmenge – im ganzen Teil gleich: zwei Felder (bzw. zwei Paare), Minus- und Komma-Taste, Knopf „L = { }“, kein „L = ℝ“.
 * Fehlerhinweise für Werte, die selbst Lösungen sind, werden entfernt.
 */
export function lset(values: number[], mistakes: LsMistake[] = [], extra: Partial<SolutionSet> = {}): SolutionSet {
  const answer = [...new Set(values.map((v) => (extra.round !== undefined ? v : cl(v))))].sort((u, w) => u - w);
  const isAns = (v: number) => answer.some((a) => (extra.round !== undefined ? Math.abs(rd(a, extra.round) - rd(v, extra.round)) < 1e-9 : Math.abs(a - v) < 1e-9) || (extra.tolerance !== undefined && Math.abs(a - v) <= extra.tolerance));
  const seen = new Set<number>();
  const list = mistakes.filter((mm) => {
    if (typeof mm.value !== "number" || !Number.isFinite(mm.value)) return false;
    // Fehlerwerte bei Rundungsvorgabe gerundet (so tippt das Kind sie ein)
    mm.value = extra.round !== undefined ? rd(mm.value, extra.round) : cl(mm.value);
    if (isAns(mm.value) || seen.has(mm.value)) return false;
    seen.add(mm.value);
    return true;
  });
  return { t: "solset", answer, fields: 2, signed: true, decimal: true, allLabel: false, ...(list.length ? { mistakes: list } : {}), ...extra };
}

/** Lösungsmenge aus Zahlenpaaren (Schnittpunkte): zwei Paarfelder, „L = { }“ */
export function pset(points: Pt[], mistakes: LsMistake[] = [], extra: Partial<SolutionSet> = {}): SolutionSet {
  const answer = points.map(([x, y]) => [cl(x), cl(y)] as Pt).sort((p, q) => p[0] - q[0]);
  const list = mistakes.filter((mm) => Array.isArray(mm.value) && !answer.some((p) => Math.abs(p[0] - (mm.value as Pt)[0]) < 1e-9 && Math.abs(p[1] - (mm.value as Pt)[1]) < 1e-9));
  return { t: "solset", answer, pairs: true, fields: 2, signed: true, decimal: true, allLabel: false, ...(list.length ? { mistakes: list } : {}), ...extra };
}

/** Auswahl im Text mit gezielten Hinweisen */
export function selM(options: string[], answer: number, messages: Record<number, string> = {}): SelectGap {
  const mistakes = Object.entries(messages).map(([k, message]) => ({ option: Number(k), message })).filter((mm) => mm.option !== answer && mm.option < options.length);
  return { gap: "select", options, answer, ...(mistakes.length ? { mistakes } : {}) };
}

/** Einfachauswahl (gemischt) mit gezielten Hinweisen je falscher Option */
export function choiceM(rng: Rng, correct: string, wrong: { text: string; message: string }[], mix = true): Content {
  const seen = new Set<string>([correct]);
  const list = wrong.filter((w) => (seen.has(w.text) ? false : (seen.add(w.text), true)));
  const options = mix ? shuffle(rng, [correct, ...list.map((w) => w.text)]) : [correct, ...list.map((w) => w.text)];
  return { t: "choice", options, answer: [options.indexOf(correct)], mistakes: list.map((w) => ({ option: options.indexOf(w.text), message: w.message })) };
}

/** Auswahl in fester Reihenfolge */
export function choiceFixed(options: string[], answer: number, messages: Record<number, string> = {}): Content {
  const mistakes = Object.entries(messages).map(([k, message]) => ({ option: Number(k), message })).filter((mm) => mm.option !== answer);
  return { t: "choice", options, answer: [answer], ...(mistakes.length ? { mistakes } : {}) };
}

// ---------------------------------------------------------------------------
// Schritte und Texte

export const tx = (...parts: Inline[]): Content => ({ t: "text", parts });
export const st = (instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[], hintRetry?: string): Step => {
  const built = step(instruction, content, hint, explanation);
  const withWorked = worked ? { ...built, worked } : built;
  return hintRetry ? { ...withWorked, hintRetry } : withWorked;
};

/** Namen (aus src/content/names.ts, ohne Pronomen verwendet) */
export const NAMES9 = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Aylin", "Noah", "Greta", "Mats", "Yusuf", "Lina", "Ben", "Karla", "Levi", "Nele", "Deniz", "Janne"];
export const name9 = (rng: Rng) => pick(rng, NAMES9);

// ---------------------------------------------------------------------------
// Koordinatensystem

export type Coord = Extract<Content, { t: "coord" }>;

/** Fenster mit Einerschritten; Beschriftung alle 1 bzw. 2 */
export function win(xMin: number, xMax: number, yMin: number, yMax: number, extra: Partial<Coord> = {}): Coord {
  const every = (lo: number, hi: number) => (hi - lo > 14 ? 2 : 1);
  return { t: "coord", xMin, xMax, yMin, yMax, xLabelEvery: every(xMin, xMax), yLabelEvery: every(yMin, yMax), ...extra };
}
