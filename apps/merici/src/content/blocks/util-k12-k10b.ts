// Jahrgang 12/13 · Kapitel 10 (Datei b): gemeinsame Helfer der Blöcke normmod-parameter … prognrel-simulation.
// Bausteine des ganzen Kapitels: util-k12-k10.ts (Φ-Bibliothek), util-k12-k10a.ts (Auswahl, Rundung).

import type { BlockDef, Content, Rng } from "../types";
import { choiceOpts, type MOpt } from "./util-k12-k8";
import { roundDec } from "./util-k12-k9";
import { cl } from "./util-k12-k2c";
import { stdInv } from "./util-k12-k10";

export type Draft = ReturnType<BlockDef["generate"]>;

/** Bruch als TeX */
export const frac = (a: string | number, b: string | number): string => `\\frac{${a}}{${b}}`;
/** Zahl als TeX (Dezimalkomma), ohne Rundung */
export const tn = (v: number): string => String(cl(v, 6)).replace(".", "{,}");
/** Zahl als Text (Dezimalkomma, Minus „−“), ohne Rundung */
export const tt = (v: number): string => String(cl(v, 6)).replace(".", ",").replace("-", "−");
/** Zahl mit festen Nachkommastellen als Text / TeX */
export const fd = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", ",").replace("-", "−");
export const fx = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", "{,}").replace("-", "-");
export const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
/** Summe der quadrierten Abweichungen */
export const ssq = (xs: number[]): number => { const m = mean(xs); return xs.reduce((a, x) => a + (x - m) ** 2, 0); };
/** Standardabweichung mit Division durch n (A7) und durch n − 1 */
export const sdN = (xs: number[]): number => Math.sqrt(ssq(xs) / xs.length);
export const sdN1 = (xs: number[]): number => Math.sqrt(ssq(xs) / (xs.length - 1));
/** Liste als Text: „29,8 · 30,1 · …“ */
export const listText = (xs: number[], dec: number): string => xs.map((x) => fd(x, dec)).join(" · ");
/** Zahl hat höchstens d Nachkommastellen */
export const hasDec = (v: number, d: number): boolean => Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) < 1e-7;
/** TeX-Zahl mit Einheit */
export const withUnit = (tex: string, unit: string): string => `${tex}\\,\\text{${unit}}`;
/** Maßeinheit in \text: ° und Ω bleiben Text */
export const U = (unit: string): string => `\\,\\text{${unit}}`;

/** normalverteilte Stichprobe (Box-Muller) auf dec Stellen gerundet */
export function normSample(rng: Rng, n: number, mu: number, sigma: number, dec: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const u1 = Math.max(1e-9, rng()), u2 = rng();
    out.push(roundDec(mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2), dec));
  }
  return out;
}
/** geschichtete Normalstichprobe (gleichmäßige Quantile mit Rauschen): glatter als normSample */
export function normStrata(rng: Rng, n: number, mu: number, sigma: number, dec: number, jitter = 0.7): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5 + (rng() - 0.5) * jitter) / n;
    out.push(roundDec(mu + sigma * stdInv(Math.min(0.995, Math.max(0.005, u))), dec));
  }
  return out;
}
export const sortedAsc = (xs: number[]): number[] => [...xs].sort((a, b) => a - b);

/** Ordinalzahlen weiblich („jede vierte Messung“) und männlich („jeder Vierte“) */
export const ORD_F: Record<number, string> = { 2: "zweite", 3: "dritte", 4: "vierte", 5: "fünfte", 6: "sechste", 7: "siebte", 8: "achte", 9: "neunte", 10: "zehnte", 12: "zwölfte", 15: "fünfzehnte", 20: "zwanzigste", 25: "fünfundzwanzigste", 30: "dreißigste", 40: "vierzigste", 50: "fünfzigste", 100: "hundertste" };
export const ORD_M: Record<number, string> = { 2: "Zweite", 3: "Dritte", 4: "Vierte", 5: "Fünfte", 6: "Sechste", 7: "Siebte", 8: "Achte", 9: "Neunte", 10: "Zehnte", 12: "Zwölfte", 15: "Fünfzehnte", 20: "Zwanzigste", 25: "Fünfundzwanzigste", 30: "Dreißigste", 40: "Vierzigste", 50: "Fünfzigste", 100: "Hundertste" };
export const ORD_KEYS = Object.keys(ORD_F).map(Number);
/** nächstes k der Liste zu 1/p, wenn es höchstens rel (relativ) abweicht, sonst null */
export function nearestK(p: number, rel = 0.09): number | null {
  const t = 1 / p;
  let best = ORD_KEYS[0];
  for (const k of ORD_KEYS) if (Math.abs(k - t) < Math.abs(best - t)) best = k;
  return Math.abs(best - t) / t <= rel ? best : null;
}
/** k-Werte, die mindestens den Faktor f von k entfernt liegen */
export const farKs = (k: number, f = 1.45): number[] => ORD_KEYS.filter((x) => Math.max(x / k, k / x) >= f);

/**
 * Mehrfachauswahl mit nT richtigen und nF falschen Optionen aus den Pools; die Längen der richtigen liegen im Bereich der falschen
 * (keine Gruppe ist systematisch länger). msg/why der falschen Optionen bleiben erhalten.
 */
export function mixMulti(rng: Rng, trues: MOpt[], falses: MOpt[], nT: number, nF: number): { content: Content; rights: string[] } {
  let best: MOpt[] | null = null;
  for (let t = 0; t < 500; t++) {
    const ts = [...trues].sort(() => rng() - 0.5).slice(0, nT), fs = [...falses].sort(() => rng() - 0.5).slice(0, nF);
    const lt = ts.map((o) => o.text.length), lf = fs.map((o) => o.text.length);
    best = [...ts, ...fs];
    if (Math.max(...lt) <= Math.max(...lf) && Math.min(...lt) >= Math.min(...lf)) break;
  }
  return { content: choiceOpts(rng, best!, true), rights: best!.filter((o) => o.ok).map((o) => o.text) };
}

/** Verteilung der Summe von k gleichverteilten ganzen Zahlen lo … hi (exakt, Faltung): Map Summe → Wahrscheinlichkeit */
export function sumPmf(lo: number, hi: number, k: number): Map<number, number> {
  let cur = new Map<number, number>([[0, 1]]);
  const m = hi - lo + 1;
  for (let i = 0; i < k; i++) {
    const nx = new Map<number, number>();
    for (const [s, pr] of cur) for (let v = lo; v <= hi; v++) nx.set(s + v, (nx.get(s + v) ?? 0) + pr / m);
    cur = nx;
  }
  return cur;
}
/** P(a ≤ Summe ≤ b) */
export function sumRange(pmf: Map<number, number>, a: number, b: number): number {
  let s = 0;
  for (const [v, pr] of pmf) if (v >= a && v <= b) s += pr;
  return s;
}
/** accept-Bedingung mit Dezimalpunkt */
export const bandStr = (lo: number, hi: number): string => `x >= ${cl(lo, 6)} and x <= ${cl(hi, 6)}`;
/** Band nach außen auf d Stellen runden */
export const outward = (lo: number, hi: number, d: number): { lo: number; hi: number } => ({ lo: cl(Math.floor(lo * 10 ** d + 1e-9) / 10 ** d, 9), hi: cl(Math.ceil(hi * 10 ** d - 1e-9) / 10 ** d, 9) });
export const SIM_NOTE = "Das ergibt dein Gerät. Die Aufgabe prüft, ob dein Ergebnis in dem Bereich liegt, den man bei dieser Simulation erwarten kann.";

// ---------------------------------------------------------------------------
// Relative Häufigkeiten: Kontext (Situationen aus Kapitel 9, mit gesperrten Prozentwerten)
import { sitFor, type Sit } from "./util-k12-k9c";
export { sitFor };
export type { Sit };
/** Einleitung für Aufgaben zu relativen Häufigkeiten: Situation, X, h = X : n */
export const relIntro = (s: Sit): string => `${s.lead} ${s.xDef} Die relative Häufigkeit ist h = X : n.`;
/** 1 − p als TeX (Bruch bei Zufallsgeräten) */
export const qTexOf = (s: Sit): string => {
  if (s.kind === "dev") { const [a, b] = s.pText.split("/").map(Number); return frac(b - a, b); }
  return tn(roundDec(1 - s.p, 6));
};
/** p als TeX (Bruch bei Zufallsgeräten) */
export const pTexOf = (s: Sit): string => {
  if (s.kind === "dev") { const [a, b] = s.pText.split("/"); return frac(a, b); }
  return tn(s.p);
};
/** Sicherheit β (Prozent) zu z der Sigma-Tabelle */
export const BETA_OF_Z: Record<number, number> = { 1: 68.3, 1.64: 90, 1.96: 95, 2: 95.4, 2.58: 99, 3: 99.7 };
export const betaStr = (b: number): string => `${String(b).replace(".", ",")} %`;
export const zStr = (z: number): string => String(z).replace(".", ",");

// ---------------------------------------------------------------------------
// Kontext ohne Angabe von n (wenn n gesucht ist)
import { LIFE, BANNED_PCT } from "./util-k12-k9";
import { pick as pickR } from "./util-k12-k8";
export interface CtxNoN { id: string; lead: string; unit: string }
const HALF: CtxNoN[] = [
  { id: "muenze", lead: "Eine Münze wird mehrfach geworfen. X ist die Anzahl der Würfe mit Zahl; h = X : n ist die relative Häufigkeit.", unit: "Würfe" },
  { id: "rad", lead: "Ein Glücksrad ist zur Hälfte rot und zur Hälfte blau. Es wird mehrfach gedreht. X ist die Anzahl der Drehungen, bei denen Rot erscheint; h = X : n ist die relative Häufigkeit.", unit: "Drehungen" },
  { id: "los", lead: "In einer Lostrommel ist jedes zweite Los ein Gewinn. Es werden mehrfach Lose mit Zurücklegen gezogen. X ist die Anzahl der Gewinne; h = X : n ist die relative Häufigkeit.", unit: "Züge" },
];
/** Kontext zu p = pct/100 ohne n; null, wenn kein passender Kontext existiert */
export function ctxNoN(rng: Rng, pct: number): CtxNoN | null {
  if (pct === 50) return pickR(rng, HALF);
  if (BANNED_PCT.includes(pct)) return null;
  const cs = LIFE.filter((c) => c.ps.includes(pct));
  if (!cs.length) return null;
  const c = pickR(rng, cs);
  return { id: c.id, lead: `${c.rate(`${pct} %`)} X ist ${c.xCount}; h = X : n ist die relative Häufigkeit.`, unit: c.unit };
}

/** Rechenkette in ausgerichteten Zeilen: erste Zeile `lhs & rows[0]`, weitere `& rows[i]` (rows beginnen mit = oder \approx) */
export const chain = (lhs: string, rows: string[]): string => `\\begin{aligned}${[`${lhs}&${rows[0]}`, ...rows.slice(1).map((r) => `&${r}`)].join("\\\\")}\\end{aligned}`;

/** linksbündige Zeilen untereinander (ohne Spaltenversatz): erste Zeile ohne =, weitere beginnen mit = oder \approx */
export const rows = (lines: string[]): string => `\\begin{array}{l}${lines.join("\\\\")}\\end{array}`;
