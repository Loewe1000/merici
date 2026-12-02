// Jahrgang 12/13 · Kapitel 10 (Normalverteilung, Konfidenzintervalle; eA): gemeinsame Bausteine für k12-k10a, -k10b, -k10c.
// Siehe scratchpad q/DESIGN-KAP10.md, Abschnitt 0.3 und Infrastruktur. Erweiterungen NUR additiv am Dateiende (neue Exporte), nie Signaturen ändern.
//
// §1 Normalverteilung: erf, erfc, stdCdf, normCdf, normSf, normPdf, normRange, stdInv, normInv, zOfBeta
// §2 Ereignisse der Zufallsgröße X: NEv, nevWords, nevTex, nevProb, nevAreas, nevPhiTex
// §3 Rundung und Toleranz: tolOf, mistakeFar, ceilExact, safeP, safeSigma2, safeZ2
// §4 Prognose-/Konfidenzintervall relativer Häufigkeiten: progRel, confWilson, confApprox, Z_TABLE, zOfTable, betaOfTable, laplaceOk
// §5 Zufall im Generator (nur Anzeige): binomSample, coverageRun, histData
// §6 Grafik: bellCoord, histBars, trichterCoord, ellipseCoord, coverCoord, niceAxis
// §7 Kontexte: NCTX (normalverteilte Größen mit μ, σ), nctxLead, gridRound, pickEvent
// §8 Formel-Bausteine (TeX): phiTex, varphiTex, nTexFix, num4

import type { Content, Rng } from "../types";
import { cl } from "./util-k12-k2c";
import { pick, shuffle } from "./util-k12-k8";
import { roundDec, safeRound } from "./util-k12-k9";

type Coord = Extract<Content, { t: "coord" }>;

// ===========================================================================
// §1 Normalverteilung (Prototyp q/k10/norm.ts: max. Fehler gegen math.erf 5,6e-16)

const SQRT2 = Math.SQRT2, SQRT2PI = Math.sqrt(2 * Math.PI);

/** erfc(x) für x ≥ 0: Reihe für x < 2,5 (alle Terme positiv, stabil), Kettenbruch sonst */
function erfcPos(x: number): number {
  if (x === 0) return 1;
  if (x < 2.5) {
    let term = x, sum = x;
    for (let n = 1; n < 200; n++) { term *= (2 * x * x) / (2 * n + 1); sum += term; if (term < 1e-17 * sum) break; }
    return 1 - (2 / Math.sqrt(Math.PI)) * Math.exp(-x * x) * sum;
  }
  let f = 0;
  for (let k = 60; k >= 1; k--) f = k / 2 / (x + f);
  return Math.exp(-x * x) / (Math.sqrt(Math.PI) * (x + f));
}
export const erf = (x: number): number => (x >= 0 ? 1 - erfcPos(x) : erfcPos(-x) - 1);
export const erfc = (x: number): number => (x >= 0 ? erfcPos(x) : 2 - erfcPos(-x));
/** Verteilungsfunktion Φ der Standardnormalverteilung */
export function stdCdf(z: number): number { return z >= 0 ? 1 - 0.5 * erfcPos(z / SQRT2) : 0.5 * erfcPos(-z / SQRT2); }
/** Φ_{μ;σ}(x) = P(X ≤ x) */
export const normCdf = (x: number, mu = 0, sigma = 1): number => stdCdf((x - mu) / sigma);
/** rechter Rand P(X ≥ x) ohne Auslöschung */
export const normSf = (x: number, mu = 0, sigma = 1): number => stdCdf(-(x - mu) / sigma);
/** Dichte φ_{μ;σ}(x) */
export const normPdf = (x: number, mu = 0, sigma = 1): number => Math.exp(-0.5 * ((x - mu) / sigma) ** 2) / (sigma * SQRT2PI);
/** P(a ≤ X ≤ b) aus den ungerundeten Werten */
export const normRange = (a: number, b: number, mu: number, sigma: number): number => (b <= a ? 0 : normCdf(b, mu, sigma) - normCdf(a, mu, sigma));
/** Φ⁻¹(q) der Standardnormalverteilung, q ∈ (0; 1) (Acklam, drei Halley-Schritte) */
export function stdInv(q: number): number {
  if (!(q > 0 && q < 1)) throw new Error("stdInv: q außerhalb (0;1)");
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  let x: number;
  if (q < 0.02425) { const t = Math.sqrt(-2 * Math.log(q)); x = (((((c[0] * t + c[1]) * t + c[2]) * t + c[3]) * t + c[4]) * t + c[5]) / ((((d[0] * t + d[1]) * t + d[2]) * t + d[3]) * t + 1); }
  else if (q > 1 - 0.02425) { const t = Math.sqrt(-2 * Math.log(1 - q)); x = -(((((c[0] * t + c[1]) * t + c[2]) * t + c[3]) * t + c[4]) * t + c[5]) / ((((d[0] * t + d[1]) * t + d[2]) * t + d[3]) * t + 1); }
  else { const t = q - 0.5, r = t * t; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * t / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  for (let i = 0; i < 3; i++) { const e = stdCdf(x) - q, u = e * SQRT2PI * Math.exp(x * x / 2); x -= u / (1 + x * u / 2); }
  return x;
}
/** Φ⁻¹_{μ;σ}(q): Grenze k mit P(X ≤ k) = q */
export const normInv = (q: number, mu = 0, sigma = 1): number => mu + sigma * stdInv(q);
/** z mit P(−z ≤ Z ≤ z) = β (β als Anteil, z. B. 0,95) */
export const zOfBeta = (beta: number): number => stdInv((1 + beta) / 2);

// ===========================================================================
// §2 Ereignisse

/**
 * Ereignis einer stetigen Zufallsgröße: le = X ≤ a · lt = X < a · ge = X ≥ a · gt = X > a · btw = a ≤ X ≤ b · btwx = a < X ≤ b.
 * Bei stetigen Größen sind ≤ und < gleichwertig (gleiche Wahrscheinlichkeit), die Schreibweise bleibt erhalten.
 */
export interface NEv { kind: "le" | "lt" | "ge" | "gt" | "btw" | "btwx"; a: number; b?: number }
const fmtN = (v: number): string => String(cl(v, 6)).replace(".", ",").replace(/^-/, "−");
const texN = (v: number): string => String(cl(v, 6)).replace(".", "{,}");
const withU = (s: string, u: string): string => (u ? `${s} ${u}` : s);
/** Ereignis in Worten: „höchstens 246 g“, „mehr als 252 g, aber höchstens 258 g“ */
export function nevWords(ev: NEv, unit = ""): string {
  const a = withU(fmtN(ev.a), unit), b = ev.b === undefined ? "" : withU(fmtN(ev.b), unit);
  switch (ev.kind) {
    case "le": return `höchstens ${a}`;
    case "lt": return `weniger als ${a}`;
    case "ge": return `mindestens ${a}`;
    case "gt": return `mehr als ${a}`;
    case "btw": return `mindestens ${a} und höchstens ${b}`;
    default: return `mehr als ${a}, aber höchstens ${b}`;
  }
}
/** Ereignis als TeX: P(X\le 246), P(247\le X\le 253), P(252<X\le 258) */
export function nevTex(ev: NEv, name = "X"): string {
  const a = texN(ev.a), b = ev.b === undefined ? "" : texN(ev.b);
  switch (ev.kind) {
    case "le": return `P(${name}\\le ${a})`;
    case "lt": return `P(${name}<${a})`;
    case "ge": return `P(${name}\\ge ${a})`;
    case "gt": return `P(${name}>${a})`;
    case "btw": return `P(${a}\\le ${name}\\le ${b})`;
    default: return `P(${a}<${name}\\le ${b})`;
  }
}
/** Ereignis als Text: P(X ≤ 246) */
export function nevText(ev: NEv, name = "X"): string {
  const a = fmtN(ev.a), b = ev.b === undefined ? "" : fmtN(ev.b);
  switch (ev.kind) {
    case "le": return `P(${name} ≤ ${a})`;
    case "lt": return `P(${name} < ${a})`;
    case "ge": return `P(${name} ≥ ${a})`;
    case "gt": return `P(${name} > ${a})`;
    case "btw": return `P(${a} ≤ ${name} ≤ ${b})`;
    default: return `P(${a} < ${name} ≤ ${b})`;
  }
}
/** Wahrscheinlichkeit des Ereignisses (ungerundet, rechter Rand ohne Auslöschung) */
export function nevProb(ev: NEv, mu: number, sigma: number): number {
  if (ev.kind === "le" || ev.kind === "lt") return normCdf(ev.a, mu, sigma);
  if (ev.kind === "ge" || ev.kind === "gt") return normSf(ev.a, mu, sigma);
  return normRange(ev.a, ev.b!, mu, sigma);
}
/** Φ-Ausdruck des Ereignisses: \Phi_{250;\,3}(246) bzw. 1-\Phi_{…}(254) bzw. \Phi_{…}(253)-\Phi_{…}(247); mu/sigma als TeX-Text */
export function nevPhiTex(ev: NEv, muTex: string, sigmaTex: string): string {
  const P = (x: number | string) => `\\Phi_{${muTex}{;}\\,${sigmaTex}}(${typeof x === "number" ? texN(x) : x})`;
  if (ev.kind === "le" || ev.kind === "lt") return P(ev.a);
  if (ev.kind === "ge" || ev.kind === "gt") return `1-${P(ev.a)}`;
  return `${P(ev.b!)}-${P(ev.a)}`;
}
/** Flächen für coord.areas (Fenster-Rand bei einseitigen Ereignissen) */
export function nevAreas(ev: NEv, fn: string, win: { xMin: number; xMax: number }): NonNullable<Coord["areas"]> {
  if (ev.kind === "le" || ev.kind === "lt") return [{ fn, from: win.xMin, to: ev.a, sign: "pos" }];
  if (ev.kind === "ge" || ev.kind === "gt") return [{ fn, from: ev.a, to: win.xMax, sign: "pos" }];
  return [{ fn, from: ev.a, to: ev.b!, sign: "pos" }];
}

// ===========================================================================
// §3 Rundung und Toleranz

/**
 * Toleranz bei Rundungsstelle `round` (Anzahl Nachkommastellen): "single" = ein Gerätewert (0,6 Einheiten der Stelle,
 * nimmt beide benachbarten Rundungen an), "diff" = Summe oder Differenz zweier Gerätewerte (2 Einheiten).
 * Hinweis: NumberGap mit `round` prüft streng gerundet (Toleranz wird dann nicht benutzt); `tolerance` wirkt nur ohne `round`.
 */
export const tolOf = (round: number, kind: "single" | "diff" = "single"): number => cl((kind === "single" ? 0.6 : 2) * 10 ** -round, 9);
/** Fehlerwert muss mindestens 5 Einheiten der letzten Stelle von der Lösung abstehen, sonst verwerfen (false) */
export const mistakeFar = (value: number, answer: number, round: number): boolean => Math.abs(value - answer) >= 5 * 10 ** -round - 1e-12;
/** kleinstes n mit n ≥ z² · p · (1 − p) : r², exakt (BigInt), z, p, r mit höchstens 6 Nachkommastellen */
export function ceilExact(z: number, p: number, r: number): number {
  const S = 1000000n;
  const I = (x: number): bigint => BigInt(Math.round(x * 1e6));
  const zI = I(z), pI = I(p), rI = I(r);
  const num = zI * zI * pI * (S - pI);
  const den = S * S * rI * rI;
  return Number((num + den - 1n) / den);
}
/** Wert d stellig runden und zusätzlich auf Rundungsgrenze (…5) und Abweichung der abgeleiteten Werte prüfen */
export const safeP = (exact: number, d: number, derived: number[] = []): boolean => safeRound(exact, d, derived);
/** f(σ) mit exaktem σ und mit σ auf zwei Stellen gerundet rundet auf d Stellen gleich (sonst Seed verwerfen) */
export function safeSigma2(sigma: number, f: (s: number) => number, d = 4): boolean {
  const a = f(sigma), b = f(roundDec(sigma, 2));
  return safeRound(a, d, [b]);
}
/** f(z) mit exaktem z und mit z auf zwei Stellen gerundet rundet auf d Stellen gleich */
export function safeZ2(z: number, f: (z: number) => number, d: number): boolean {
  const a = f(z), b = f(roundDec(z, 2));
  return safeRound(a, d, [b]);
}

// ===========================================================================
// §4 Prognose- und Konfidenzintervall relativer Häufigkeiten

export const Z_TABLE: { z: number; beta: number }[] = [{ z: 1, beta: 68.3 }, { z: 1.64, beta: 90 }, { z: 1.96, beta: 95 }, { z: 2, beta: 95.4 }, { z: 2.58, beta: 99 }, { z: 3, beta: 99.7 }];
export const zOfTable = (beta: number): number => Z_TABLE.find((r) => r.beta === beta)!.z;
export const betaOfTable = (z: number): number => Z_TABLE.find((r) => r.z === z)!.beta;
/** Laplace-Bedingung σ > 3 */
export const laplaceOk = (n: number, p: number): boolean => Math.sqrt(n * p * (1 - p)) > 3;
/** Prognoseintervall für die relative Häufigkeit: p ± z · √(p(1 − p) : n) */
export function progRel(p: number, n: number, z: number): { lo: number; hi: number; r: number; sigmaRel: number } {
  const sigmaRel = Math.sqrt((p * (1 - p)) / n);
  const r = z * sigmaRel;
  return { lo: p - r, hi: p + r, r, sigmaRel };
}
/** Konfidenzintervall = Lösungen der Gleichungen |h − p| = z · √(p(1 − p) : n) (Wilson-Formel) */
export function confWilson(h: number, n: number, z: number): { lo: number; hi: number } {
  const z2 = z * z, c = 1 + z2 / n;
  const mid = (h + z2 / (2 * n)) / c;
  const half = (z * Math.sqrt((h * (1 - h)) / n + z2 / (4 * n * n))) / c;
  return { lo: mid - half, hi: mid + half };
}
/** Näherung h ± z · √(h(1 − h) : n) */
export function confApprox(h: number, n: number, z: number): { lo: number; hi: number; r: number } {
  const r = z * Math.sqrt((h * (1 - h)) / n);
  return { lo: h - r, hi: h + r, r };
}

// ===========================================================================
// §5 Zufall im Generator (nur zur Anzeige, abhängig vom Seed)

/** eine binomialverteilte Zufallszahl (Inversionsverfahren) */
export function binomSample(n: number, p: number, rng: Rng): number {
  const u = rng();
  let k = 0, pk = Math.exp(n * Math.log1p(-p)), s = pk;
  while (s < u && k < n) { pk *= ((n - k) / (k + 1)) * (p / (1 - p)); k++; s += pk; }
  return k;
}
/** `runs` Stichproben: relative Häufigkeit h, Näherungs- und Gleichungs-Konfidenzintervall, überdeckt p? */
export function coverageRun(p: number, n: number, z: number, runs: number, rng: Rng): { h: number; lo: number; hi: number; covers: boolean }[] {
  return Array.from({ length: runs }, () => {
    const h = binomSample(n, p, rng) / n;
    const c = confWilson(h, n, z);
    return { h, lo: c.lo, hi: c.hi, covers: c.lo <= p && p <= c.hi };
  });
}
export type HistKind = "normal" | "skewed" | "bimodal" | "uniform";
/**
 * Klassenhäufigkeiten (ganze Zahlen) aus einer Form: Klassen [a0 + i·w; a0 + (i + 1)·w), n Werte, deterministisches Rauschen ±8 % der Höhe.
 * mu/sigma beschreiben die Normalform; "skewed" = abfallend ab a0 (Gipfel links), "bimodal" = zwei Gipfel bei mu ∓ 1,6σ.
 */
export function histData(kind: HistKind, o: { mu: number; sigma: number; a0: number; w: number; k: number; n: number }, rng: Rng): number[] {
  const dens = (x: number): number => {
    if (kind === "normal") return normPdf(x, o.mu, o.sigma);
    if (kind === "skewed") return Math.exp(-(x - o.a0) / (1.3 * o.sigma)) / (1.3 * o.sigma);
    if (kind === "bimodal") return 0.5 * normPdf(x, o.mu - 1.6 * o.sigma, 0.75 * o.sigma) + 0.5 * normPdf(x, o.mu + 1.6 * o.sigma, 0.75 * o.sigma);
    return 1 / (o.k * o.w);
  };
  const raw = Array.from({ length: o.k }, (_, i) => dens(o.a0 + (i + 0.5) * o.w) * o.w);
  const tot = raw.reduce((s, v) => s + v, 0);
  return raw.map((v) => Math.max(0, Math.round(((v / tot) * o.n) * (1 + (rng() * 2 - 1) * 0.08))));
}

// ===========================================================================
// §6 Grafik

/** Schritt aus der Liste so wählen, dass das Fenster [lo; hi] höchstens maxCells Zellen hat (kleinster passender Schritt) */
export function niceAxis(lo: number, hi: number, maxCells: number, steps: readonly number[] = [0.01, 0.02, 0.025, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 4, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000], avoid?: number): { step: number; min: number; max: number; cells: number } {
  for (const s of steps) {
    if (avoid !== undefined && Math.abs(s - avoid) < 1e-9) continue;
    const mn = cl(Math.floor(lo / s + 1e-9) * s, 9), mx = cl(Math.ceil(hi / s - 1e-9) * s, 9);
    const cells = Math.round((mx - mn) / s);
    if (cells <= maxCells) return { step: s, min: mn, max: mx, cells };
  }
  const s = steps[steps.length - 1];
  return { step: s, min: Math.floor(lo / s) * s, max: Math.ceil(hi / s) * s, cells: Math.ceil((hi - lo) / s) };
}
const numStr = (v: number): string => String(cl(v, 9));
/** coord-Vorschrift der Dichte φ_{μ;σ} */
export function bellFn(mu: number, sigma: number, scale = 1): string {
  const d = mu === 0 ? "x" : mu > 0 ? `x-${numStr(mu)}` : `x+${numStr(-mu)}`;
  const k = scale === 1 ? "" : `${numStr(scale)}*`;
  return `${k}exp(-(${d})^2/${numStr(2 * sigma * sigma)})/(${numStr(sigma)}*sqrt(2*pi))`;
}
export interface BellOpt {
  /** Wendepunkte als Punkte markieren */
  inflection?: boolean;
  /** Fläche */
  areas?: NonNullable<Coord["areas"]>;
  /** Bereich in Vielfachen von σ (Standard 4) */
  span?: number;
  /** Gitterschritt der x-Achse nicht gleich diesem Wert (z. B. σ) */
  avoidStep?: number;
  xLabel?: string;
  yLabel?: string;
  /** zusätzliche Kurven (Vorschrift, Farbe) */
  extra?: { fn: string; color?: "accent" | "coral" | "muted"; label?: string }[];
  /** eigenes Fenster (überschreibt span) */
  win?: { xMin: number; xMax: number; xStep: number };
  hideY?: boolean;
  /** Hochpunkt der höchsten Kurve (für yMax, falls extra höher ist) */
  peak?: number;
  /** nur Anzeige: Kurvenfarbe */
  color?: "accent" | "coral" | "muted";
  /** y-Achse fest (sonst 1,25 · Hochpunkt) */
  yStep?: number;
  yMax?: number;
  /** höchstens so viele x-Beschriftungen (Standard 6) */
  maxLabels?: number;
  /** senkrechte, beschriftete Hilfslinien an diesen Stellen (z. B. Ereignisgrenzen) */
  vl?: number[];
  /** feste Punkte (Kreuz mit Name) */
  points?: { at: [number, number]; label: string }[];
}
/** Fenster der Glockenkurve μ ± span·σ (≤ 12 Zellen); avoid = Gitterschritt, der nicht vorkommen soll (z. B. σ) */
export function bellWin(mu: number, sigma: number, o: { span?: number; avoid?: number; maxCells?: number } = {}): { xMin: number; xMax: number; xStep: number } {
  const span = o.span ?? 4;
  const ax = niceAxis(mu - span * sigma, mu + span * sigma, o.maxCells ?? 12, undefined, o.avoid);
  return { xMin: ax.min, xMax: ax.max, xStep: ax.step };
}
/** Glockenkurve mit optionaler Fläche; Fenster μ ± 4σ, ≤ 12 Zellen waagerecht, 6–10 senkrecht, yMax = 1,25 · Hochpunkt */
export function bellCoord(mu: number, sigma: number, o: BellOpt = {}): Coord {
  const span = o.span ?? 4;
  const ax = o.win ? { step: o.win.xStep, min: o.win.xMin, max: o.win.xMax } : niceAxis(mu - span * sigma, mu + span * sigma, 12, undefined, o.avoidStep);
  const peak = o.peak ?? 1 / (sigma * SQRT2PI);
  const need = 1.25 * peak;
  let yStep = o.yStep ?? 0.1, yMax = o.yMax ?? 0.5;
  if (o.yStep === undefined || o.yMax === undefined) {
    let found = false;
    for (const s of [0.0005, 0.001, 0.002, 0.0025, 0.005, 0.01, 0.02, 0.025, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2]) {
      const m = cl(Math.ceil(need / s - 1e-9) * s, 9);
      const cells = Math.round(m / s);
      if (cells <= 10 && cells >= 5) { yStep = o.yStep ?? s; yMax = o.yMax ?? m; found = true; break; }
    }
    if (!found) for (const s of [0.0005, 0.001, 0.002, 0.0025, 0.005, 0.01, 0.02, 0.025, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2]) {
      const m = cl(Math.ceil(need / s - 1e-9) * s, 9);
      if (Math.round(m / s) <= 10) { yStep = o.yStep ?? s; yMax = o.yMax ?? m; break; }
    }
  }
  const fn = bellFn(mu, sigma);
  const graphs: NonNullable<Coord["graphs"]> = [{ fn, ...(o.color ? { color: o.color } : {}) }];
  for (const e of o.extra ?? []) graphs.push({ fn: e.fn, ...(e.color ? { color: e.color } : {}), ...(e.label ? { label: e.label } : {}) });
  const c: Coord = {
    t: "coord", xMin: ax.min, xMax: ax.max, yMin: 0, yMax, xStep: ax.step, yStep,
    xLabelEvery: ax.step * (([1, 2, 3, 4, 5, 10].find((k) => Math.round((ax.max - ax.min) / ax.step) / k <= (o.maxLabels ?? 6))) ?? 10), yLabelEvery: o.hideY ? 1e6 : yStep, xLabel: o.xLabel ?? "x", yLabel: o.hideY ? "" : o.yLabel ?? "y",
    graphs,
  };
  if (o.areas?.length) c.areas = o.areas;
  if (o.points?.length) c.points = o.points;
  if (o.vl?.length) c.vlines = o.vl.map((x) => ({ x, label: String(cl(x, 6)).replace(".", ","), color: "muted" as const }));
  if (o.inflection) c.dots = [[mu - sigma, normPdf(mu - sigma, mu, sigma)], [mu + sigma, normPdf(mu + sigma, mu, sigma)]];
  return c;
}
export interface HistClass { a: number; b: number; h: number; fill?: "accent" | "coral" | "muted" }
export interface HistOpt {
  /** Glockenkurve zusätzlich */
  overlay?: { mu: number; sigma: number };
  hideY?: boolean;
  xLabel?: string;
  yLabel?: string;
  /** y-Achsenschritt (sonst automatisch) */
  yStep?: number;
  /** y-Maximum (sonst 1,2 · höchste Säule bzw. Kurve) */
  yMax?: number;
  /** Rand in Klassenbreiten links und rechts (Standard 1) */
  pad?: number;
}
/** Histogramm als coord mit Rechtecken (Höhe = Dichte); Gitter nach der kleinsten Klassenbreite, höchstens 14 Zellen */
export function histBars(classes: HistClass[], o: HistOpt = {}): Coord {
  const wMin = Math.min(...classes.map((c) => c.b - c.a));
  const pad = (o.pad ?? 1) * wMin;
  const xMin = cl(Math.min(...classes.map((c) => c.a)) - pad, 9), xMax = cl(Math.max(...classes.map((c) => c.b)) + pad, 9);
  const hMax = Math.max(...classes.map((c) => c.h), o.overlay ? 1 / (o.overlay.sigma * SQRT2PI) : 0);
  let yStep = o.yStep ?? 0.1, yMax = o.yMax ?? 0.5;
  if (o.yStep === undefined || o.yMax === undefined) {
    for (const s of [0.002, 0.005, 0.01, 0.02, 0.025, 0.05, 0.1, 0.2, 0.25, 0.5, 1]) {
      const m = cl(Math.ceil((1.2 * hMax) / s - 1e-9) * s, 9);
      if (Math.round(m / s) <= 8) { yStep = o.yStep ?? s; yMax = o.yMax ?? m; break; }
    }
  }
  const c: Coord = {
    t: "coord", xMin, xMax, yMin: 0, yMax, xStep: wMin, yStep, xLabelEvery: wMin * Math.max(1, Math.ceil((xMax - xMin) / wMin / 12)), yLabelEvery: o.hideY ? 1e6 : yStep,
    xLabel: o.xLabel ?? "x", yLabel: o.hideY ? "" : o.yLabel ?? "Dichte",
    polygons: classes.filter((k) => k.h > 1e-12).map((k) => ({ points: [[k.a, 0], [k.b, 0], [k.b, k.h], [k.a, k.h]] as [number, number][], fill: k.fill ?? "muted" })),
  };
  if (o.overlay) c.graphs = [{ fn: bellFn(o.overlay.mu, o.overlay.sigma), color: "coral" }];
  return c;
}
/** Wurzeltrichter: relative Häufigkeit gegen n; Randkurven p ± z · √(p(1 − p) : n), Fenster n ∈ [0; nMax], Kurven ab n = 10 */
export function trichterCoord(p: number, z: number, o: { nMax?: number; hlineP?: boolean } = {}): Coord {
  const nMax = o.nMax ?? 500;
  const r10 = z * Math.sqrt((p * (1 - p)) / 10);
  const lo = Math.max(0, p - 1.2 * r10), hi = Math.min(1, p + 1.2 * r10);
  const yStep = 0.05;
  const yMin = cl(Math.floor(lo / yStep + 1e-9) * yStep, 9), yMax = cl(Math.ceil(hi / yStep - 1e-9) * yStep, 9);
  const s = `sqrt(${numStr(p * (1 - p))}/x)`;
  const xStep = nMax <= 500 ? 50 : 100;
  return {
    t: "coord", xMin: 0, xMax: nMax, yMin, yMax, xStep, yStep, xLabelEvery: xStep * 2, yLabelEvery: yStep, xLabel: "n", yLabel: "h",
    graphs: [{ fn: `${numStr(p)}+${numStr(z)}*${s}`, domain: [10, nMax] }, { fn: `${numStr(p)}-${numStr(z)}*${s}`, domain: [10, nMax] }],
    ...(o.hlineP ? { hlines: [{ y: p, solid: true, color: "coral" as const }] } : {}),
  };
}
/** Konfidenz-„Ellipse“: x = p, y = h; Randkurven h = p ± z · √(p(1 − p) : n) und Diagonale */
export function ellipseCoord(n: number, z: number, o: { h?: number; p?: number } = {}): Coord {
  const s = `sqrt(x*(1-x)/${n})`;
  return {
    t: "coord", xMin: 0, xMax: 1, yMin: 0, yMax: 1, xStep: 0.1, yStep: 0.1, xLabelEvery: 0.1, yLabelEvery: 0.1, xLabel: "p", yLabel: "h",
    graphs: [{ fn: `x+${numStr(z)}*${s}`, domain: [0, 1] }, { fn: `x-${numStr(z)}*${s}`, domain: [0, 1] }, { fn: "x", dashed: true, color: "muted" }],
    ...(o.h !== undefined ? { hlines: [{ y: o.h, solid: true, color: "coral" as const }] } : {}),
    ...(o.p !== undefined ? { vlines: [{ x: o.p, solid: true, color: "coral" as const }] } : {}),
  };
}
/** Überdeckungsgrafik: eine Zeile je Konfidenzintervall (gleiche Farbe), senkrechte Gerade bei p; Fenster p ± 0,2 */
export function coverCoord(intervals: { lo: number; hi: number }[], p: number): Coord {
  const x0 = cl(Math.floor((p - 0.2) / 0.025) * 0.025, 6);
  return {
    t: "coord", xMin: x0, xMax: cl(x0 + 0.4, 6), yMin: 0, yMax: intervals.length + 1, xStep: 0.025, yStep: 1, xLabelEvery: 0.1, yLabelEvery: 1e6, xLabel: "Anteil h", yLabel: "",
    lines: intervals.map((iv, i) => ({ points: [[iv.lo, i + 1], [iv.hi, i + 1]] as [number, number][], dots: true })),
    vlines: [{ x: p, solid: true, color: "coral", label: "p" }],
  };
}

// ===========================================================================
// §7 Kontexte (normalverteilte Größen) und Ereignisse

/** Raster der Grenzen: 10^(−dec) */
export const gridRound = (v: number, dec: number): number => cl(Math.round(v * 10 ** dec + (v >= 0 ? 1e-9 : -1e-9)) / 10 ** dec, 9);
export interface NCtx {
  id: string;
  /** Genitiv und Dativ Plural der gezählten Objekte */
  gen: string;
  dat: string;
  /** Satz, der den Rahmen beschreibt */
  setup: string;
  /** Größe: „Füllmenge“ */
  qName: string;
  /** Artikel der Größe (Standard „Die“) */
  art?: "Die" | "Der" | "Das";
  letter: string;
  unit: string;
  /** Plural der gezählten Objekte: „Gläser“ */
  items: string;
  /** Nachkommastellen der Grenzen */
  dec: number;
  /** übliche (μ; σ)-Paare */
  pairs: [number, number][];
}
export const NCTX: NCtx[] = [
  { id: "honig", gen: "Gläser", dat: "Gläsern", setup: "Ein Abfüllautomat füllt Honiggläser.", qName: "Füllmenge", letter: "X", unit: "g", items: "Gläser", dec: 0, pairs: [[250, 3], [250, 4], [500, 5], [500, 6], [340, 4], [380, 5], [125, 2], [450, 4]] },
  { id: "saft", gen: "Kartons", dat: "Kartons", setup: "Eine Anlage füllt Saftkartons.", qName: "Füllmenge", letter: "X", unit: "ml", items: "Kartons", dec: 0, pairs: [[1000, 4], [1000, 5], [1008, 4], [1000, 6], [500, 3], [750, 5], [330, 3]] },
  { id: "zucker", gen: "Tüten", dat: "Tüten", setup: "Eine Maschine füllt Zuckertüten.", qName: "Füllmenge", letter: "X", unit: "g", items: "Tüten", dec: 0, pairs: [[1000, 8], [500, 5], [1000, 10], [250, 4]] },
  { id: "groesse", gen: "Jungen", dat: "Jungen", setup: "Bei den Jungen eines Jahrgangs wird die Körpergröße gemessen.", qName: "Körpergröße", letter: "H", unit: "cm", items: "Jungen", dec: 0, pairs: [[176, 7], [174, 6], [178, 7], [180, 8], [172, 6], [168, 6]] },
  { id: "akku", gen: "Tablets", dat: "Tablets", setup: "Die Laufzeit des Akkus eines Tablets wird getestet.", qName: "Laufzeit", letter: "T", unit: "h", items: "Tablets", dec: 1, pairs: [[11.5, 1.2], [10, 1], [12, 1.5], [9.5, 0.8], [14, 1.2]] },
  { id: "reaktion", gen: "Versuche", dat: "Versuchen", setup: "In einem Test wird die Reaktionszeit gemessen.", qName: "Reaktionszeit", letter: "T", unit: "ms", items: "Versuche", dec: 0, pairs: [[250, 30], [240, 25], [280, 35], [220, 20]] },
  { id: "schlaf", gen: "Jugendlichen", dat: "Jugendlichen", setup: "Die Schlafdauer von Jugendlichen wird untersucht.", qName: "Schlafdauer", letter: "S", unit: "h", items: "Jugendliche", dec: 1, pairs: [[7.5, 1], [8, 0.8], [7, 0.9], [7.4, 0.6]] },
  { id: "schraube", gen: "Schrauben", dat: "Schrauben", setup: "Ein Automat fertigt Schrauben.", qName: "Länge", letter: "L", unit: "mm", items: "Schrauben", dec: 1, pairs: [[40, 0.4], [30, 0.3], [50, 0.5], [25, 0.2]] },
  { id: "widerstand", gen: "Widerstände", dat: "Widerständen", setup: "Ein Hersteller fertigt Widerstände.", qName: "Widerstand", art: "Der", letter: "R", unit: "Ω", items: "Widerstände", dec: 0, pairs: [[220, 6], [100, 3], [470, 10], [330, 8]] },
  { id: "lampe", gen: "Lampen", dat: "Lampen", setup: "Die Brenndauer von LED-Lampen wird getestet.", qName: "Brenndauer", letter: "B", unit: "h", items: "Lampen", dec: 0, pairs: [[1200, 80], [1500, 100], [1000, 60], [2000, 120]] },
  { id: "temperatur", gen: "Tage", dat: "Tagen", setup: "Die Tageshöchsttemperatur im Juli wird ausgewertet.", qName: "Tageshöchsttemperatur", letter: "T", unit: "°C", items: "Tage", dec: 0, pairs: [[24, 3], [26, 4], [22, 3], [28, 3]] },
  { id: "klausur", gen: "Teilnehmenden", dat: "Teilnehmenden", setup: "Für eine Prüfung wird die Bearbeitungszeit erfasst.", qName: "Bearbeitungszeit", letter: "T", unit: "min", items: "Teilnehmende", dec: 0, pairs: [[75, 8], [90, 10], [60, 6], [120, 12]] },
];
/** Satz mit μ und σ: „Die Füllmenge X (in g) ist normalverteilt mit μ = 250 und σ = 3.“ */
export const nctxLead = (c: NCtx, mu: number, sigma: number): string => `${c.setup} ${c.art ?? "Die"} ${c.qName} ${c.letter} (in ${c.unit}) ist normalverteilt mit μ = ${fmtN(mu)} und σ = ${fmtN(sigma)}.`;
/** Ereignis mit Grenzen μ ± z · σ auf das Raster des Kontexts gerundet */
export function pickEvent(rng: Rng, c: NCtx, mu: number, sigma: number, kinds: NEv["kind"][], zs: number[] = [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2], opts: { minP?: number; maxP?: number } = {}): NEv {
  const minP = opts.minP ?? 0.01, maxP = opts.maxP ?? 0.99;
  for (let t = 0; t < 400; t++) {
    const kind = pick(rng, kinds);
    const za = pick(rng, zs);
    const a = gridRound(mu + za * sigma, c.dec);
    let ev: NEv;
    if (kind === "btw" || kind === "btwx") {
      const zb = pick(rng, zs);
      const b = gridRound(mu + zb * sigma, c.dec);
      if (b <= a) continue;
      ev = { kind, a, b };
    } else ev = { kind, a };
    const pv = nevProb(ev, mu, sigma);
    if (pv >= minP && pv <= maxP) return ev;
  }
  throw new Error("pickEvent: kein passendes Ereignis");
}

// ===========================================================================
// §8 Formel-Bausteine (TeX)

/** Zahl mit fester Nachkommastellenzahl als TeX: 0{,}0912 */
export const nTexFix = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", "{,}").replace(/^-/, "-");
/** Wahrscheinlichkeit vierstellig als TeX */
export const num4 = (v: number): string => nTexFix(v, 4);
/** Zahl als TeX mit Dezimalkomma (ohne Endnullen) */
export const texNum = (v: number): string => texN(v);
/** Zahl als Text mit Dezimalkomma und Minus „−“ */
export const txtNum = (v: number): string => fmtN(v);
/** Φ_{μ;σ}(x) als TeX; x als Zahl oder TeX-Text, mu/sigma als Zahl oder TeX-Text */
export function phiTex(x: number | string, mu: number | string = "\\mu", sigma: number | string = "\\sigma"): string {
  const t = (v: number | string) => (typeof v === "number" ? texN(v) : v);
  return `\\Phi_{${t(mu)}{;}\\,${t(sigma)}}(${t(x)})`;
}
/** φ_{μ;σ}(x) als TeX */
export function varphiTex(x: number | string, mu: number | string = "\\mu", sigma: number | string = "\\sigma"): string {
  const t = (v: number | string) => (typeof v === "number" ? texN(v) : v);
  return `\\varphi_{${t(mu)}{;}\\,${t(sigma)}}(${t(x)})`;
}
export { pick, shuffle };
