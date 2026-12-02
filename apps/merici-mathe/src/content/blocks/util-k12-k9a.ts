// Jahrgang 12/13 · Kapitel 9 (Datei a: 9.1 bis 9.3): kleine gemeinsame Helfer der Blöcke
// bernoulli-*, binkoeff-*, binform-*. Bausteine des ganzen Kapitels: util-k12-k9.ts.

import type { Content, Inline, MathContent, Mistake } from "../types";
import { R1, choiceFixed, fml, nTex, nf, pm as pmK8, rSub, rTex, rat, step as stepK8, type Rat } from "./util-k12-k8";
import { cl } from "./util-k12-k2c";

/** alle 0-1-Folgen der Länge n (aufsteigend als Binärzahl) */
export const allSeqs = (n: number): string[] => Array.from({ length: 2 ** n }, (_, i) => i.toString(2).padStart(n, "0"));
/** Anzahl der Einsen */
export const ones = (s: string): number => [...s].filter((c) => c === "1").length;
/** Folge als TeX-Text: \text{0110} */
export const seqTex = (s: string): string => `\\text{${s}}`;
/** Ja/Nein-Auswahl in fester Reihenfolge; Meldungen je falscher Antwort */
export const yesNo = (yes: boolean, msgs: { ja?: string; nein?: string } = {}): Content => {
  const m: Record<number, string> = {};
  if (msgs.ja) m[0] = msgs.ja;
  if (msgs.nein) m[1] = msgs.nein;
  return choiceFixed(["Ja", "Nein"], [yes ? 0 : 1], m);
};
/** Bruch als TeX (immer Bruch, Ganze als Zahl) */
export const fr = (r: Rat): string => rTex(r, "frac");
/** Bruch mit Klammern für Potenzen */
export const frP = (r: Rat): string => (r.d === 1 ? String(r.n) : `\\left(${rTex(r, "frac")}\\right)`);
/** Bruch p/q als Text */
export const frText = (r: Rat): string => (r.d === 1 ? String(r.n) : `${r.n}/${r.d}`);
/** Potenz eines Bruchs als TeX; Exponent 1 entfällt */
export const frPow = (r: Rat, e: number): string => (e === 1 ? fr(r) : `${frP(r)}^{${e}}`);
/** Satz mit großem Anfangsbuchstaben */
export const up = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** Dezimalzahl als TeX mit Komma (ohne Endnullen) */
export const dTex = (v: number): string => nTex(cl(v, 9));
/** Dezimalzahl als Text mit Komma */
export const dText = (v: number): string => String(cl(v, 9)).replace(".", ",");
/** Einfache Fehlerzahl */
export const mis = (value: number, message: string, why?: string, next?: string, tag?: string): Mistake =>
  ({ value, message, ...(why ? { why } : {}), ...(next ? { next } : {}), ...(tag ? { tag } : {}) });
export type { Inline };
export { rat };
/** Anzahl mit Einheit als TeX: 1\,\text{Niete} / 3\,\text{Nieten} */
export const cntTex = (k: number, sg: string, pl: string): string => `${k}\\,\\text{${k === 1 ? sg : pl}}`;
/** Potenz eines Bruchs als Text: (1/2)^3 */
export const frPowText = (r: Rat, e: number): string => (r.d === 1 ? `${r.n}^${e}` : e === 1 ? `${r.n}/${r.d}` : `(${r.n}/${r.d})^${e}`);

// ---- Formel-Bausteine für 9.3 ----
/**
 * Formel mit Lücken: <prefix>(a/b)^k · (c/d)^(n − k) mit gemeinsam geprüften Brüchen p und 1 − p und Exponentenfeldern;
 * Vertauschen von Treffer- und Nietenwerten bekommt eine gezielte Rückmeldung.
 */
export function potFm(prefix: string, p: Rat, k: number, n: number): MathContent {
  const q = rSub(R1, p);
  const msg = "Welche Zahl gehört zu den Treffern, welche zu den Nieten?";
  const swap = (x: number, y: number): Mistake[] => (x === y ? [] : [pmK8(y, msg, "Jeder Treffer bringt den Faktor p, jede Niete den Faktor 1 − p.", "Zähle erst die Treffer und die Nieten.")]);
  return fml([`${prefix}\\text{Treffer: }\\left(`, { fg: p, wrong: [[q, msg]] }, "\\right)^{", nf(k, { mistakes: swap(k, n - k) }), "}\\cdot\\text{ Nieten: }\\left(", { fg: q, wrong: [[p, msg]] }, "\\right)^{", nf(n - k, { mistakes: swap(n - k, k) }), "}"]);
}

// ---- Schritte mit Hochzahlen als Unicode (kein ^ im Text) ----
const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
/** „(1/2)^3“ → „(1/2)³“ (nur ganze Hochzahlen) */
export const supText = (s: string): string => s.replace(/\^(\d+)/g, (_, d: string) => [...d].map((c) => SUP[c]).join(""));
/** wie step aus util-k12-k8, aber Tipp und Kurzlösung ohne ^ */
export const step: typeof stepK8 = (instruction, content, hint, explanation, worked, hintShow) => stepK8(instruction, content, supText(hint), supText(explanation), worked, hintShow);
