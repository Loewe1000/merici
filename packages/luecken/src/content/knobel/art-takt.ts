// Brettart „takt“: Ein Punkt läuft im Kreis, eingeschaltete Lichtstrahlen lassen es piepen. Gerechnet wird in Schritten zu 15°, nie mit gerundeten Höhen.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface TaktBrett {
  art: "takt"; /** Felder im Band: 12 oder 24 je Runde */ schlaege: 12 | 24; /** gesuchter Rhythmus: Schläge mit Piepton, ab 0 */ rhythmus: number[]; /** 1 = nur waagerecht, 2 = auch senkrecht */ richtungen: 1 | 2;
  hoechstens: number; /** Strahl, der schon an ist (Nummer) */ fest?: number;
}
/** je Strahl 0 = aus, 1 = an: erst neun waagerechte von oben nach unten, dann neun senkrechte von rechts nach links */
export interface TaktStand { art: "takt"; an: number[] }
declare module "./typen" {
  interface BrettArten { takt: TaktBrett }
  interface StandArten { takt: TaktStand }
}
export const HOEHEN = ["1", "0,87", "0,71", "0,5", "0", "−0,5", "−0,71", "−0,87", "−1"] as const;
/** Lage der neun Strahlen in Radien, genau */
export const LAGEN = [1, Math.sqrt(3) / 2, Math.SQRT1_2, 0.5, 0, -0.5, -Math.SQRT1_2, -Math.sqrt(3) / 2, -1] as const;
/** Winkel in Schritten zu 15° gegen den Uhrzeigersinn ab rechts, je Strahl ein oder zwei */
const WAAGERECHT = [[6], [4, 8], [3, 9], [2, 10], [0, 12], [14, 22], [15, 21], [16, 20], [18]];
export const winkelVon = (strahl: number): number[] => (strahl < 9 ? WAAGERECHT[strahl] : WAAGERECHT[strahl - 9].map((w) => (w + 18) % 24));
/** alle Pieptöne einer Runde, der Reihe nach */
export const toene = (an: readonly number[]): number[] => [...new Set(an.flatMap((a, i) => (a ? winkelVon(i) : [])))].sort((x, y) => x - y);
/** Abstände von Ton zu Ton in Schlägen, einmal herum */
export const pausen = (stellen: readonly number[], runde: number): number[] => stellen.map((s, i) => (i < stellen.length - 1 ? stellen[i + 1] - s : stellen[0] + runde - s));
/** gleich bis auf den Anfang */
export const gleicherTakt = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.some((_, k) => a.every((__, i) => a[(i + k) % a.length] === b[i]));
export const strahlName = (i: number): string => `${i < 9 ? "waagerecht" : "senkrecht"} ${HOEHEN[i % 9]}`;

const b = (v: Versuch) => v.brett as Brett as TaktBrett, an = (v: Versuch) => (v.stand as TaktStand).an;
knobelArt("takt", {
  leer: (w) => ({ art: "takt", an: Array.from({ length: 9 * w.richtungen }, (_, i) => (i === w.fest ? 1 : 0)) }),
  istStand: (w) => Array.isArray(w.an) && w.an.length <= 18 && w.an.every((a) => a === 0 || a === 1),
  passt: (w, s) => s.an.length === 9 * w.richtungen && (w.fest === undefined || s.an[w.fest] === 1),
  fehlt: (w, s) => (s.an.some((a, i) => a && i !== w.fest) ? null : "Schalte zuerst einen Strahl ein."),
  brettText: (w) => `Schalter für ${w.richtungen === 2 ? "waagerechte und senkrechte" : "waagerechte"} Strahlen mit den Höhen ${HOEHEN.join("; ")}. Höchstens ${w.hoechstens} dürfen an sein.${w.fest === undefined ? "" : ` Schon an: ${strahlName(w.fest)}.`} Gesuchter Rhythmus in ${w.schlaege} Schlägen: ${Array.from({ length: w.schlaege }, (_, i) => (w.rhythmus.includes(i) ? "Piep" : "-")).join(" ")}.`,
  standText: (_, s) => s.an.flatMap((a, i) => (a ? [strahlName(i)] : [])).join(", ") || "aus",
  nachbarn: (w, l) => l.an.flatMap((_, i): TaktStand[] => (i === w.fest ? [] : [{ art: "takt", an: l.an.map((a, j) => (j === i ? 1 - a : a)) }])).filter((s) => s.an.some((a, i) => a && i !== w.fest)),
  teile: (s) => s.an.map((a, i) => `${i}.${a}`),
  maengel: (w) => (w.rhythmus.some((r) => r < 0 || r >= w.schlaege) ? ["Rhythmus passt nicht in das Band"] : []),
});
/** Zahl der Pieptöne je Runde */
knobelMessung("takt.toene", (v) => toene(an(v)).length);
knobelRegel("takt.hoechstens", (v) => { const n = an(v).filter(Boolean).length; return n <= b(v).hoechstens ? null : `Du hast ${n} Strahlen eingeschaltet. Erlaubt sind höchstens ${b(v).hoechstens}.`; });
knobelRegel("takt.rhythmus", (v) => {
  const { schlaege, rhythmus } = b(v), da = toene(an(v)), je = 24 / schlaege, soll = pausen(rhythmus, schlaege);
  if (da.length !== rhythmus.length) return `Dein Punkt piept ${da.length}-mal je Runde. Gesucht sind ${rhythmus.length} Pieptöne.`;
  if (da.some((t) => (t - da[0]) % je)) return "Ein Piepton liegt zwischen zwei Schlägen.";
  const ist = pausen(da.map((t) => (t - da[0]) / je), schlaege);
  if (gleicherTakt(ist, soll)) return null;
  // von derselben Stelle an lesen: beide beginnen mit der größten Pause
  const ab = (p: number[]) => { const k = p.indexOf(Math.max(...p)); return [...p.slice(k), ...p.slice(0, k)].join(", "); };
  return `Deine Pausen sind ${ab(ist)}. Gesucht sind ${ab(soll)}.`;
});
