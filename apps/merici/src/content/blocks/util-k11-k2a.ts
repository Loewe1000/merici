// Helfer für Klasse 11, Kapitel 2.1–2.3 (Funktionen, Potenzfunktionen, Hyperbeln): Potenzterme a·xⁿ als Text/TeX/Vorschrift,
// exakte Werte mit Brüchen (Q), Ungleichungslücken, Koordinatensysteme mit Graphen (Hyperbeln in zwei Teilen).

import { formatNumber } from "../check";
import { texNum } from "@schule/luecken/src/content/math";
import type { Content, Inline, Mistake, MathContent, MathSlot, NumberGap, Rng, SelectGap } from "../types";
import { dq, mul, div, Q, val } from "./util-f7-k3b";
import { card, choice, coin, coord, type Coord, type Draft, fmt, mk, num, pick, randInt, r6, retry, sample, sel, shuffle, step, text, type Win, wl, LETTERS, qText, qTex } from "./util-k8-k4";
import { $, decimals, hTable, mathC, valTex, valTxt } from "./util-k10-k3b";

export {
  card, choice, coin, coord, fmt, mk, num, pick, randInt, r6, retry, sample, sel, shuffle, step, text, wl, LETTERS, qText, qTex, $, mathC, valTex, valTxt, decimals, hTable,
  type Coord, type Draft, type Win,
};
export { Q, val, dq, add as qAdd, mul as qMul, div as qDiv } from "./util-f7-k3b";

export const FN = ["f", "g", "h", "k"];

// ---------------------------------------------------------------------------
// Zahlen und Potenzen

const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** Exponent als Hochzahl: 4 → ⁴, −2 → ⁻² */
export const supN = (n: number) => (n < 0 ? "⁻" : "") + String(Math.abs(n)).split("").map((d) => SUPS[Number(d)]).join("");

/** exakte Potenz eines Bruchs, auch mit negativem Exponenten */
export function qPow(x: Q, n: number): Q {
  let r = Q(1);
  for (let i = 0; i < Math.abs(n); i++) r = mul(r, x);
  return n < 0 ? div(Q(1), r) : r;
}
/** exakter Wert a · xⁿ (a, x als Zahl oder Bruch) */
export const powVal = (a: number | Q, n: number, x: number | Q): Q => mul(typeof a === "number" ? dq(a) : a, qPow(typeof x === "number" ? dq(x) : x, n));
/** Zahl als Text: kurze Dezimalzahl (≤ 3 Stellen) mit Komma, sonst als Bruch (1/3, −1/64); echtes Minus */
export const tn = (v: number): string => {
  const d = decimals(r6(v));
  if (d !== null && d <= 3) return fmt(r6(v));
  for (let q = 2; q <= 1000; q++) { const n = v * q; if (Math.abs(n - Math.round(n)) < 1e-6 * Math.max(1, Math.abs(n))) return `${Math.round(n) < 0 ? "−" : ""}${Math.abs(Math.round(n))}/${q}`; }
  return fmt(r6(v));
};
/** Zahl in Klammern, wenn negativ oder Bruch: (−2), (1/3) */
export const tp = (v: number) => { const t = tn(v); return v < 0 || t.includes("/") ? `(${t})` : t; };

/** a · xⁿ als Text: „−2x⁴“, „0,5x³“, „x²“, „3x⁻²“ */
export function powTxt(a: number, n: number, v = "x"): string {
  const body = n === 1 ? v : v + supN(n);
  return (a === 1 ? "" : a === -1 ? "−" : tn(a)) + body;
}
/** a · xⁿ als TeX (n auch negativ): „-2x^{4}“ */
export function powTex(a: number, n: number, v = "x"): string {
  const body = n === 1 ? v : `${v}^{${n}}`;
  return (a === 1 ? "" : a === -1 ? "-" : texNum(a)) + body;
}
/** Term-Feld-Text (Antwort): „-2x^4“, „0,5x^5“ */
export function powInput(a: number, n: number, v = "x"): string {
  const body = n === 1 ? v : `${v}^${n}`;
  return (a === 1 ? "" : a === -1 ? "-" : String(r6(a)).replace(".", ",")) + body;
}
/** Funktionsvorschrift für coord.graphs */
export const powFn = (a: number, n: number) => `(${r6(a)})*x^(${n})`;
/** Funktionsgleichung als TeX: „f(x) = 2x^{3}“ */
export const eqTex = (name: string, a: number, n: number) => `${name}(x) = ${powTex(a, n)}`;
/** Funktionsgleichung als Text */
export const eqTxt = (name: string, a: number, n: number) => `${name}(x) = ${powTxt(a, n)}`;

/** Wert als Text (Bruch statt 0,333…) */
export const vt = (q: Q): string => valTxt(val(q));
/** Wert als TeX */
export const vx = (q: Q): string => valTex(val(q));
/** abbrechender Dezimalbruch mit höchstens d Stellen? */
export const isTerm = (q: Q, d = 4): boolean => { const k = decimals(val(q)); return k !== null && k <= d; };

// ---------------------------------------------------------------------------
// Ungleichungen und Mengen

export const RELS = ["≥", ">", "≤", "<"];
export const RELS5 = ["≥", ">", "≤", "<", "≠"];
const RELTEX: Record<string, string> = { "≥": "\\ge", ">": ">", "≤": "\\le", "<": "<", "≠": "\\ne" };
export const relTex = (r: string) => RELTEX[r];

/** Auswahl des Relationszeichens mit gezielten Hinweisen je falscher Option; options = Zeichen in fester Reihenfolge */
export function relSel(options: readonly string[], answer: string, wrong: Record<string, string> = {}): SelectGap {
  const mistakes = options.map((o, i) => (o !== answer && wrong[o] ? { option: i, message: wrong[o] } : null)).filter((x): x is { option: number; message: string } => !!x);
  return sel([...options], options.indexOf(answer), mistakes);
}

// ---------------------------------------------------------------------------
// Koordinatensystem und Graphen

/** Graph a·xⁿ; bei negativem n in zwei Teilen (kein Strich über die Polstelle) */
export function powGraphs(a: number, n: number, win: Win, extra: { label?: string; color?: "accent" | "coral" | "muted"; dashed?: boolean } = {}) {
  if (n >= 0) return [{ fn: powFn(a, n), ...extra }];
  const eps = 0.06;
  return [
    { fn: powFn(a, n), domain: [win.xMin, -eps] as [number, number], ...extra },
    { fn: powFn(a, n), domain: [eps, win.xMax] as [number, number], ...(extra.label ? { ...extra, label: undefined } : extra) },
  ];
}
/** Graph einer beliebigen Vorschrift mit Polstelle bei x = 0 in zwei Teilen */
export function splitGraphs(fn: string, win: Win, extra: { label?: string; dashed?: boolean; color?: "accent" | "coral" | "muted" } = {}) {
  const eps = 0.06;
  return [
    { fn, domain: [win.xMin, -eps] as [number, number], ...extra },
    { fn, domain: [eps, win.xMax] as [number, number], ...(extra.label ? { ...extra, label: undefined } : extra) },
  ];
}

// ---------------------------------------------------------------------------
// Formeln mit Lücken

/** Formel aus TeX-Stücken und Lücken (wie m`…`, aber mit Feldliste) */
export function fm(parts: (string | MathSlot)[]): MathContent {
  const slots: MathSlot[] = [];
  const tex = parts.map((p) => (typeof p === "string" ? p : `\\slot{${slots.push(p) - 1}}`)).join("");
  return slots.length ? { t: "math", tex, slots } : { t: "math", tex };
}

/** Mistake-Liste ohne Doppelte und ohne Lösung */
export function mks(answer: number, list: (Mistake | null | false | undefined)[]): Mistake[] {
  const seen = new Set<number>();
  return list.filter((x): x is Mistake => !!x).filter((x) => {
    const d = decimals(x.value);
    if (!Number.isFinite(x.value) || d === null || d > 3 || Math.abs(x.value - answer) < 1e-9 || seen.has(r6(x.value))) return false;
    seen.add(r6(x.value));
    return true;
  });
}

/** Text-Zeile mit Lücken (Kurzform für step-Inhalt) */
export const line = (...parts: Inline[]): Content => text(...parts);

export { formatNumber, texNum };
export type { NumberGap, Rng };

// ---------------------------------------------------------------------------
// Zahlengerade mit hervorgehobenen Teilen (Figur): gefüllter Punkt = Rand gehört dazu, Ring = Rand gehört nicht dazu

export interface LinePiece {
  /** Grenzen des hervorgehobenen Teils; ±Infinity läuft bis zum Rand der Zeichnung (Pfeilspitze) */
  from: number;
  to: number;
  /** Rand gehört dazu? (bei ±Infinity ignoriert) */
  fromClosed?: boolean;
  toClosed?: boolean;
}
/** Zahlengerade von min bis max (ganze Zahlen beschriftet) mit hervorgehobenen Teilen; ein Kästchen je Einheit */
export function numberLineFigure(min: number, max: number, pieces: LinePiece[]): Content {
  const X = (v: number) => 1.2 + (v - min);
  const width = Math.round(max - min + 2.8);
  const y = 1.3;
  const R = 0.27; // Radius des Rings
  const items: Extract<Content, { t: "figure" }>["items"] = [];
  // offene Ränder (Ringe): Gerade und Balken enden am Ringrand, der Ring bleibt innen leer
  const gaps: number[] = [];
  for (const q of pieces) {
    if (Number.isFinite(q.from) && !q.fromClosed) gaps.push(X(q.from));
    if (Number.isFinite(q.to) && !q.toClosed) gaps.push(X(q.to));
  }
  const uniq = [...new Set(gaps)].sort((p1, p2) => p1 - p2);
  const cutSegments = (from: number, to: number, dy: number, color: "muted" | "accent") => {
    let start = from;
    for (const g of uniq) {
      if (g - R > start && g < to + 1e-9 && g > from - 1e-9) { items.push({ k: "segment", from: [start, y + dy], to: [g - R, y + dy], color }); start = g + R; }
    }
    if (to > start) items.push({ k: "segment", from: [start, y + dy], to: [to, y + dy], color });
  };
  cutSegments(0.3, width - 0.75, 0, "muted");
  items.push({ k: "polygon", points: [[width - 0.3, y], [width - 0.75, y - 0.18], [width - 0.75, y + 0.18]], color: "muted", fill: "muted" });
  const ends = new Set(pieces.flatMap((q) => [q.from, q.to]).filter(Number.isFinite));
  for (let v = Math.ceil(min); v <= max; v++) {
    if (!ends.has(v)) items.push({ k: "segment", from: [X(v), y - 0.22], to: [X(v), y + 0.22], color: "muted" });
    items.push({ k: "text", at: [X(v), y + 1.0], text: tn(v) });
  }
  for (const piece of pieces) {
    const a = Number.isFinite(piece.from) ? X(piece.from) : 0.5;
    const b = Number.isFinite(piece.to) ? X(piece.to) : width - 0.75;
    const cut = (from: number, to: number, dy: number) => {
      let start = from;
      for (const g of uniq) if (g - R > start && g > from && g < to) { items.push({ k: "segment", from: [start, y + dy], to: [g - R, y + dy], color: "accent" }); start = g + R; }
      if (to > start) items.push({ k: "segment", from: [start, y + dy], to: [to, y + dy], color: "accent" });
    };
    // an den eigenen offenen Enden endet der Balken am Ringrand
    const a2 = Number.isFinite(piece.from) && !piece.fromClosed ? a + R : a;
    const b2 = Number.isFinite(piece.to) && !piece.toClosed ? b - R : b;
    for (const dy of [-0.07, 0, 0.07]) if (b2 > a2) cut(a2, b2, dy);
  }
  for (const piece of pieces) {
    for (const [v, closed] of [[piece.from, piece.fromClosed], [piece.to, piece.toClosed]] as [number, boolean | undefined][]) {
      if (!Number.isFinite(v)) continue;
      if (closed) for (const r of [0.03, 0.07, 0.11, 0.15, 0.19]) items.push({ k: "circle", center: [X(v), y], r, color: "accent" });
      else items.push({ k: "circle", center: [X(v), y], r: R, color: "accent" });
    }
  }
  return { t: "figure", width, height: 2.6, items };
}

// ---------------------------------------------------------------------------
// Werte als Zahl- oder Bruchfeld: kurze Dezimalzahlen (höchstens 3 Stellen) als Zahlfeld, sonst Bruch (Zähler/Nenner)

/** Dezimalzahl mit höchstens 3 Nachkommastellen? */
export const shortDec = (q: Q): boolean => { const d = decimals(val(q)); return d !== null && d <= 3; };
/** Eingabefeld für den Wert q (Text-Teil): Zahlfeld bei kurzer Dezimalzahl, sonst Bruchfeld */
export function valueInline(q: Q, mistakes?: Mistake[], width = 5): Inline {
  if (shortDec(q)) return num(val(q), { width, ...(mistakes?.length ? { mistakes } : {}) });
  return { frac: { num: { gap: "number", answer: q.n, signed: true, width: 3 }, den: { gap: "number", answer: q.d, signed: true, width: 3 }, reduce: "remark" } };
}
