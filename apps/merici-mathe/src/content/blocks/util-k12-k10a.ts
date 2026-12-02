// Jahrgang 12/13 · Kapitel 10 (Datei a): kleine gemeinsame Helfer der Blöcke normv-*, normmod-glockenform-erkennen, normmod-histogramm-dichte.
// Bausteine des ganzen Kapitels: util-k12-k10.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { choiceOpts, type MOpt } from "./util-k12-k8";
import { roundDec } from "./util-k12-k9";
import { mis } from "./util-k12-k9a";

export type Draft = ReturnType<BlockDef["generate"]>;
/** ausgerichtete Zeilen (TeX) */
export const aligned = (rows: string[]): string => `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;
/** Zahl mit d Nachkommastellen als Text (Komma, Minus „−“) */
export const fmtD = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", ",").replace("-", "−");
/** Zahl mit d Nachkommastellen als TeX */
export const texD = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", "{,}");
/** Wahrscheinlichkeit vierstellig als TeX */
export const t4 = (v: number): string => texD(v, 4);
/** Wahrscheinlichkeit vierstellig als Text */
export const f4 = (v: number): string => fmtD(v, 4);
/** Prozent mit d Stellen als Text */
export const pctT = (v: number, d = 1): string => `${fmtD(v, d)} %`;
/** Prozent als TeX */
export const pctX = (v: number, d = 1): string => `${texD(v, d)}\\,\\%`;
/**
 * Rundungsrand für Werte aus dem Gerät: Abstand von der Hälfte der letzten Stelle mindestens m (in Einheiten der Stelle).
 * Das Gerät liefert den Wert auf 8 Stellen genau; der Rand schützt vor Zwischenrundung des Kindes.
 */
export const edgeOk = (v: number, d: number, m = 0.05): boolean => { const s = v * 10 ** d; return Math.abs(s - Math.floor(s) - 0.5) >= m; };
/** Fehlerwerte mit Meldung; Werte, die der Lösung (auf round Stellen) zu nahe kommen, entfallen */
export function misFar(answer: number, round: number, items: [number, string, string?, string?][]): Mistake[] {
  const out: Mistake[] = [];
  for (const [v, msg, why, next] of items) {
    if (!Number.isFinite(v) || Math.abs(v - answer) < 5 * 10 ** -round - 1e-12) continue;
    if (out.some((m) => Math.abs(m.value - v) < 1e-12)) continue;
    out.push(mis(v, msg, why, next));
  }
  return out;
}
/**
 * Auswahl mit ausgewogener Optionslänge: richtige Option nie die einzige längste oder kürzeste.
 * `oks` darf mehrere gleichwertige richtige Formulierungen enthalten (eine wird passend zur Auswahl der falschen gewählt).
 */
export function choiceBalPick(rng: Rng, oks: MOpt | MOpt[], bads: MOpt[], k = 3, multi = false): { content: Content; ok: MOpt } {
  const list = Array.isArray(oks) ? oks : [oks];
  let best: { ok: MOpt; opts: MOpt[] } | null = null;
  for (let t = 0; t < 600; t++) {
    const ok = list[Math.floor(rng() * list.length)];
    const chosen = [...bads].sort(() => rng() - 0.5).slice(0, k);
    const opts = [ok, ...chosen];
    const l = opts.map((o) => o.text.length), r = l[0];
    const mx = Math.max(...l), mn = Math.min(...l);
    const uniqMax = r === mx && l.filter((x) => x === mx).length === 1, uniqMin = r === mn && l.filter((x) => x === mn).length === 1;
    best = { ok, opts };
    if (!uniqMax && !uniqMin) break;
  }
  return { content: choiceOpts(rng, best!.opts, multi), ok: best!.ok };
}
export function choiceBal(rng: Rng, ok: MOpt | MOpt[], bads: MOpt[], k = 3, multi = false): Content {
  return choiceBalPick(rng, ok, bads, k, multi).content;
}
/** Brüche 1/2 usw. nicht nötig: ganze Zahl oder Dezimalzahl als TeX */
export const dec = (v: number): string => String(roundDec(v, 6)).replace(".", "{,}");
/** ggT */
export const gcd = (a: number, b: number): number => { while (b) [a, b] = [b, a % b]; return a; };
/** auf Vielfaches von step runden */
export const snap = (v: number, step: number): number => roundDec(Math.round(v / step) * step, 6);
export { mis };
/** Artikel der Größe eines Kontexts: „Die“ / „Der“ bzw. kleingeschrieben */
export const artD = (c: { art?: string }): string => c.art ?? "Die";
export const artL = (c: { art?: string }): string => (c.art ?? "Die").toLowerCase();
