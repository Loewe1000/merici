// Klasse 11 · Kapitel 5.5–5.7 und Streifzug (k11-k5b-anwendungen.ts): gemeinsame Helfer der Teil-Dateien
// util-k11-k5b-kurvendisk.ts, -sach.ts, -extremwert.ts, -stetig.ts. Baut auf util-k11-k5.ts (Funktionsfamilien, Vorzeichentabelle) auf.
// Regeln (Design A1): ein Schritt = eine Prüfung; Folgeschritte zeigen das RICHTIGE Vorergebnis als Anzeige; Optionslisten je Stufe gleich.

import { formatTerm } from "@schule/luecken/src/content/term";
import type { Content, Inline, Mistake, NumberGap, Pt, SelectGap, Step, TermGap } from "../types";
import { at, fmt, graphCoord, nn, polyInput, polyTex, shuffle, tf, trim, wl, type Poly } from "./util-k11-k5";
import { polyWin, type PolyWin } from "./util-k11-k3b";

export type { PolyWin };

/** Polynom mit beliebiger Variablen als Text („−3t² + 12t“) */
export const polyTextV = (p: Poly, v = "x"): string => formatTerm(polyInput(p, { v, frac: false }));
/** Polynom mit beliebiger Variablen als Term-Feld-Antwort */
export const pinV = (p: Poly, v = "x"): string => polyInput(p, { v, frac: false });
/** TeX einer Funktionszeile mit beliebiger Variablen: g(t)=−t³+… */
export const fxV = (name: string, p: Poly, v = "x", frac = true): string => `${name}(${v})=${polyTex(p, { v, frac })}`;
/** Term-Feld mit Variable v */
export const tv = (answer: string, v = "x", extra: Partial<TermGap> = {}): TermGap => tf(answer, { vars: [v], fraction: true, ...extra });

/** Name mit Strichen: h, h′, h″ (Text) */
export const nameP = (name: string, n: number) => name + (n === 0 ? "" : n === 1 ? "′" : n === 2 ? "″" : "‴");
/** TeX-Name mit Strichen */
export const nameTex = (name: string, n: number) => name + "'".repeat(n);

/** Text mit Zahl und Einheit: „20 °C“ */
export const withUnit = (v: number, unit: string) => (unit ? `${fmt(v)} ${unit}` : fmt(v));

/** Punktfelder „H(☐ | ☐)“ als Inline-Liste */
export function ptGaps(name: string, x: NumberGap, y: NumberGap): Inline[] {
  return [`${name}(`, x, " | ", y, ")"];
}

/** Fehler-Hinweis-Kurzform für Zahlfelder */
export function misN(value: number, message: string, why: string, next: string, code: string, row = 0): Mistake {
  return { value, message, why, next, row, code };
}

/** Auswahl-Lücke mit festen Optionen und Meldung je falscher Option (msg als Text oder Funktion der Option) */
export function selFixed(options: string[], answer: number, msg: string | ((i: number) => string), o: { tag?: string; code?: string; why?: string; next?: string } = {}): SelectGap {
  return { gap: "select", options, answer, mistakes: options.map((_, i) => i).filter((i) => i !== answer).map((i) => ({ option: i, message: typeof msg === "string" ? msg : msg(i), ...o })) };
}

/** Koordinatensystem-Kärtchen (kleines Fenster, alle Kärtchen einer Aufgabe gleich) */
export function polyCards(ps: Poly[], win: PolyWin): Content[] {
  return ps.map((p) => graphCoord([{ p }], win));
}

/** Fenster für Kärtchen: x von xLo bis xHi, y aus den Kurven (cap), Beschriftung sparsam */
export function cardsWin(ps: Poly[], xLo: number, xHi: number, cap = 12): PolyWin {
  const w = polyWin(ps, xLo, xHi, cap);
  return { ...w, xStep: 1, yLabelEvery: w.yStep * 2 };
}

/** Kärtchen-Fenster aus den Extremwerten der Kurven (symmetrisch um 0): Extrem- und Nullstellen-Strukturen bleiben gut erkennbar */
export function extWin(ps: Poly[], xLo: number, xHi: number, minY = 4, withY0 = true): PolyWin {
  let m = minY;
  for (const p of ps) { for (const e of numExtrema(p, xLo, xHi)) m = Math.max(m, Math.abs(e.y) * 1.6); if (withY0) m = Math.max(m, Math.abs(at(p, 0)) * 1.3); }
  const yStep = m <= 6 ? 1 : m <= 12 ? 2 : m <= 30 ? 5 : 10;
  const top = Math.ceil(m / yStep) * yStep;
  return { xMin: xLo, xMax: xHi, yMin: -top, yMax: top, xStep: 1, yStep, yLabelEvery: top / yStep > 6 ? yStep * 2 : yStep };
}

/** Sind alle Kurven paarweise deutlich verschieden? (größter Abstand im Fenster ≥ frac · Fensterhöhe) */
export function farApart(ps: Poly[], win: PolyWin, frac = 0.22): boolean {
  const h = win.yMax - win.yMin;
  const clip = (v: number) => Math.max(win.yMin, Math.min(win.yMax, v));
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    let d = 0;
    for (let x = win.xMin; x <= win.xMax + 1e-9; x += 0.25) d = Math.max(d, Math.abs(clip(at(ps[i], x)) - clip(at(ps[j], x))));
    if (d < frac * h) return false;
  }
  return true;
}

/** Exponenten mit Faktor ≠ 0 als Text: „0, 2 und 3“ */
export function exponentText(p: Poly): string {
  const ex = trim(p).map((c, i) => (c !== 0 ? i : -1)).filter((i) => i >= 0);
  return ex.length <= 1 ? String(ex[0] ?? 0) : ex.slice(0, -1).join(", ") + " und " + ex[ex.length - 1];
}

/** Erster Ableitungsschritt des höchsten Summanden: „Aus 3x³ wird 9x².“ (leer, wenn kein x-Summand da ist) */
export function firstDerivStep(p: Poly, v = "x"): string {
  const t = trim(p);
  let i = t.length - 1;
  while (i > 0 && t[i] === 0) i--;
  if (i === 0) return "";
  const from = polyTextV([...Array(i).fill(0), t[i]], v);
  const to = polyTextV([...Array(i - 1).fill(0), t[i] * i], v);
  return `Aus ${from} wird ${to}.`;
}

/** Linearfaktor als Text: „x“ bzw. „(x + 2)“ */
export function factorText(r: number): string {
  return r === 0 ? "x" : `(x ${r < 0 ? "+" : "−"} ${fmt(Math.abs(r))})`;
}

/** Stellen-Anzeige als Text: „x₁ = −1, x₂ = 3“ */
const SUB = "₁₂₃₄₅₆";
export const stellenTxt = (xs: number[], v = "x") => xs.map((x, i) => `${v}${SUB[i]} = ${fmt(x)}`).join(", ");

/** eine Tabelle Zeile für Wertetabellen: Kopf und Zellen mit Lücken */
export function simpleTable(head: string[], rows: Inline[][][]): Content {
  return { t: "table", head: head.map((h) => [h]), rows, rowHeads: true };
}

export type { Pt, Step, Content };
export { wl, nn, at };

/** Extrempunkte über die Nullstellen von f′ (Vorzeichen von f′ links/rechts jeder Nullstelle), auch bei irrationalen und bei Rasterstellen */
export function numExtrema(p: Poly, lo = -8, hi = 8): { x: number; y: number; kind: "H" | "T" }[] {
  const d = p.length <= 1 ? [0] : p.slice(1).map((c, i) => c * (i + 1));
  const roots: number[] = [];
  const step = 0.005;
  let px = lo, pv = at(d, lo);
  if (Math.abs(pv) < 1e-9) roots.push(lo);
  for (let x = lo + step; x <= hi + 1e-9; x += step) {
    const v = at(d, x);
    if (Math.abs(v) < 1e-9) { if (!roots.some((r) => Math.abs(r - x) < 0.05)) roots.push(Math.round(x * 1000) / 1000); }
    else if (Math.abs(pv) >= 1e-9 && Math.sign(v) !== Math.sign(pv)) {
      let a = px, b = x;
      for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (Math.sign(at(d, m)) === Math.sign(at(d, a))) a = m; else b = m; }
      const r = (a + b) / 2;
      if (!roots.some((q) => Math.abs(q - r) < 0.05)) roots.push(r);
    }
    px = x; pv = v;
  }
  const out: { x: number; y: number; kind: "H" | "T" }[] = [];
  for (const r of roots.sort((x, y) => x - y)) {
    const l = at(d, r - 0.02), rr = at(d, r + 0.02);
    if (l > 1e-9 && rr < -1e-9) out.push({ x: r, y: at(p, r), kind: "H" });
    else if (l < -1e-9 && rr > 1e-9) out.push({ x: r, y: at(p, r), kind: "T" });
  }
  return out;
}

/** Auswahl-Lücke mit gemischter Optionsreihenfolge (richtige Option wechselt die Position) */
export function selShuf(rng: () => number, options: string[], answer: number, msg: string | ((opt: string) => string), o: { tag?: string; code?: string; why?: string; next?: string } = {}): SelectGap {
  const order = shuffle(rng, options.map((_, i) => i));
  const opts = order.map((i) => options[i]);
  return selFixed(opts, order.indexOf(answer), typeof msg === "string" ? msg : (i) => msg(opts[i]), o);
}

/** Fehlerliste für Zahlfelder ohne Dopplungen und ohne den richtigen Wert */
export function numMist(answer: number, list: ([number | null | undefined, string, string, string, string] | null)[]): Mistake[] {
  const seen = new Set<number>([Math.round(answer * 1e6)]);
  const out: Mistake[] = [];
  for (const e of list) {
    if (!e || e[0] === null || e[0] === undefined || !Number.isFinite(e[0])) continue;
    const key = Math.round(e[0] * 1e6);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ value: e[0], message: e[1], why: e[2], next: e[3], row: 0, code: e[4] });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Zuordnen (match) mit Fehlermeldung je falscher Paarung

export interface MPair { key: string; left: string; right: string }
/** Zuordnen-Inhalt: pairs (linke Seite → rechte), extras = überzählige rechte Kärtchen; msg(linkeKey, rechteKey) = Rückmeldung */
export function matchBuild(rng: () => number, pairs: MPair[], extras: { key: string; right: string }[], msg: (l: string, r: string) => string, code: string): { node: Extract<Content, { t: "match" }>; right: string[]; answer: number[]; worked: ReturnType<typeof wl>[] } {
  const all = shuffle(rng, [...pairs.map((p, i) => ({ t: p.right, k: p.key, i })), ...extras.map((e) => ({ t: e.right, k: e.key, i: -1 }))]);
  const right = all.map((r) => r.t);
  const answer = pairs.map((_, i) => all.findIndex((r) => r.i === i));
  const mistakes: NonNullable<Extract<Content, { t: "match" }>["mistakes"]> = [];
  pairs.forEach((p, li) => all.forEach((r, ri) => { if (ri !== answer[li]) mistakes.push({ left: li, right: ri, message: msg(p.key, r.k), code, tag: "falsch zugeordnet" }); }));
  return { node: { t: "match", left: pairs.map((p) => p.left), right, answer, mistakes }, right, answer, worked: pairs.map((p, i) => wl(p.left, `→ ${right[answer[i]]}`)) };
}
