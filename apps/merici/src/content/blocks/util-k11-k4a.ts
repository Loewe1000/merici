// Klasse 11 · Kapitel 4.1–4.3: Helfer für Änderungsrate, Differenzenquotient, Tangente und Ableitungsfunktion.
// Funktionen als Fn (Term in TeX, Vorschrift für coord.graphs, Wert und Ableitung symbolisch berechnet – nie numerisch genähert),
// Fenster für Koordinatensysteme, Sekanten/Tangenten als Graphen, gemeinsame Fehler- und Lösungsweg-Bausteine.

import { fmt, mk, num, nz, pick, randInt, sample, coin, retry } from "./util-k8-k4";
import type { Content, Mistake, MistakeDetail, NumberGap, Pt, Rng } from "../types";
import { add, at, derive, mul, polyFn, polyTex, scale, shiftX, type Poly } from "./util-k11-poly";

export { fmt, mk, num, nz, pick, randInt, sample, coin, retry };
export { step, text, wl, sel, shuffle, mathOf, coord, card, type Coord, type Draft, type Win, LETTERS, gridPoints } from "./util-k8-k4";

export const r6 = (v: number) => Math.round(v * 1e6) / 1e6 + 0;
/** Wert gleich (Rundungsfehler) */
export const same = (a: number, b: number) => Math.abs(a - b) < 1e-7;
export const isWhole = (v: number) => same(v, Math.round(v));
/** terminierende Dezimalzahl mit höchstens `max` Nachkommastellen? */
export const decimals = (v: number, max = 3): boolean => same(v * 10 ** max, Math.round(v * 10 ** max));
/** Kommazahl als Text („−2,5“) */
export const t = (v: number) => fmt(r6(v));
/** TeX-Zahl mit Dezimalkomma */
export function tx(v: number): string {
  const r = r6(v);
  const [int, frac] = String(Math.abs(r)).split(".");
  return (r < 0 ? "-" : "") + int + (frac ? "{,}" + frac : "");
}
/** in Klammern, wenn negativ (Text) */
export const tp = (v: number) => (v < 0 ? `(${t(v)})` : t(v));
/** in Klammern, wenn negativ (TeX) */
export const txp = (v: number) => (v < 0 ? `\\left(${tx(v)}\\right)` : tx(v));
/** Formelstück als Text mit Formel: $…$ */
export const M = (tex: string) => `$${tex}$`;

// ---------------------------------------------------------------------------
// Funktionen

export interface Fn {
  /** rechte Seite als TeX, z. B. "\\frac{1}{2}x^{2}-2" */
  tex: string;
  /** Vorschrift für coord.graphs */
  fn: string;
  f: (x: number) => number;
  /** Ableitung (symbolisch berechnet) */
  d: (x: number) => number;
  /** Polynom, falls es eins ist */
  poly?: Poly;
  /** Ableitungsterm als Fn (für Graph von f′) */
  deriv?: Fn;
}

/** Koeffizienten mit Nenner ≤ 12 exakt machen (Rundungsreste aus shiftX/Bruchrechnung wegnehmen) */
export function norm(p: Poly): Poly {
  return p.map((c) => { for (let q = 1; q <= 12; q++) { const n = Math.round(c * q); if (Math.abs(c * q - n) < 1e-6) return n / q + 0; } return c; });
}

export function fromPoly(p0: Poly, frac = true): Fn {
  const p = norm(p0);
  const dp = norm(derive(p));
  const out: Fn = { tex: polyTex(p, { frac }), fn: polyFn(p), f: (x) => at(p, x), d: (x) => at(dp, x), poly: p };
  if (dp.length >= 1) out.deriv = { tex: polyTex(dp, { frac }), fn: polyFn(dp), f: (x) => at(dp, x), d: (x) => at(derive(dp), x), poly: dp };
  return out;
}

/** a(x − d)² + e */
export const parabolaPoly = (a: number, d: number, e: number): Poly => norm(add(scale(mul([-d, 1], [-d, 1]), a), [e]));
/** k(x − d)³ + e */
export const cubicPoly = (k: number, d: number, e: number): Poly => norm(add(scale(shiftX([0, 0, 0, 1], d), k), [e]));
/** k(⅓u³ − u) + e mit u = x − d: zwei waagerechte Tangenten bei d ± 1 */
export const waveCubicPoly = (k: number, d: number, e: number): Poly => norm(add(scale(shiftX([0, -1, 0, 1 / 3], d), k), [e]));

/** c/x */
export const hyperbola = (c: number): Fn => ({
  tex: `\\frac{${tx(c)}}{x}`, fn: `${c}/x`, f: (x) => c / x, d: (x) => -c / (x * x),
});
/** c·√x */
export const sqrtFn = (c: number): Fn => ({
  tex: `${c === 1 ? "" : c === -1 ? "-" : tx(c)}\\sqrt{x}`, fn: `${c}*sqrt(x)`, f: (x) => c * Math.sqrt(x), d: (x) => c / (2 * Math.sqrt(x)),
});

/** Gerade durch (x0 | y0) mit Steigung m als Vorschrift */
export const lineFn = (m: number, x0: number, y0: number): string => `(${r6(m)})*(x-(${r6(x0)}))+(${r6(y0)})`;

// ---------------------------------------------------------------------------
// Koordinatensystem

export interface Window { xMin: number; xMax: number; yMin: number; yMax: number }

/** Fenster, das alle Punkte (plus Rand) und den Ursprung enthält; null, wenn es größer als maxSpan wird */
export function windowOf(pts: Pt[], opts: { pad?: number; padX?: number; padY?: number; minSpan?: number; maxSpan?: number; keepOrigin?: boolean } = {}): Window | null {
  const padX = opts.padX ?? opts.pad ?? 1, padY = opts.padY ?? opts.pad ?? 1;
  const minSpan = opts.minSpan ?? 6, maxSpan = opts.maxSpan ?? 16;
  const all = opts.keepOrigin === false ? pts : [...pts, [0, 0] as Pt];
  let xMin = Math.floor(Math.min(...all.map((p) => p[0]))) - padX, xMax = Math.ceil(Math.max(...all.map((p) => p[0]))) + padX;
  let yMin = Math.floor(Math.min(...all.map((p) => p[1]))) - padY, yMax = Math.ceil(Math.max(...all.map((p) => p[1]))) + padY;
  while (xMax - xMin < minSpan) { if ((xMax - xMin) % 2) xMax++; else xMin--; }
  while (yMax - yMin < minSpan) { if ((yMax - yMin) % 2) yMax++; else yMin--; }
  if (xMax - xMin > maxSpan || yMax - yMin > maxSpan) return null;
  return { xMin, xMax, yMin, yMax };
}

/** Gitterpunkt-Filter: Funktionswert ganz? */
export const onGrid = (f: Fn, x: number, step = 1) => isFinite(f.f(x)) && same(f.f(x) / step, Math.round(f.f(x) / step));

// ---------------------------------------------------------------------------
// Bausteine für Fehler und Schritte

/** Fehlerhinweis mit Stichwort, Kurzform und Zeile im Lösungsweg */
export function mis(value: number, message: string, why: string, code: string, extra: MistakeDetail = {}): Mistake {
  return mk(value, message, why, code, extra);
}

/** Zahlenlücke mit Einheit-Text hinter dem Feld */
export const gap = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => num(answer, extra);

/** Sekante/Tangente als Graph (beschränkt auf domain) */
export function segmentGraph(m: number, x0: number, y0: number, dom: [number, number], extra: Record<string, unknown> = {}) {
  return { fn: lineFn(m, x0, y0), domain: dom, ...extra } as { fn: string; domain: [number, number]; label?: string; color?: "accent" | "coral" | "muted"; dashed?: boolean };
}

export const signWord = (v: number) => (v > 0 ? "positiv" : v < 0 ? "negativ" : "null");

/** Fehlerhinweise, die auf eine nicht vorhandene Zeile des Lösungswegs zeigen, zeigen auf die letzte Zeile */
export function clampRows<D extends { steps: { content: unknown; worked?: unknown[] }[] }>(draft: D): D {
  const walk = (n: unknown, max: number) => {
    if (Array.isArray(n)) n.forEach((x) => walk(x, max));
    else if (n && typeof n === "object") {
      const o = n as Record<string, unknown>;
      if (typeof o.row === "number" && typeof o.message === "string" && max > 0 && o.row >= max) o.row = max - 1;
      Object.values(o).forEach((x) => walk(x, max));
    }
  };
  draft.steps.forEach((st) => walk(st.content, st.worked?.length ?? 0));
  return draft;
}

export type { Content, Pt, Rng };
