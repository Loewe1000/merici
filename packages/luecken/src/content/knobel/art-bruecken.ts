// Brettart „bruecken“: zwei Ufer, sechs Inseln und 13 Plätze für Brücken. Jede Holzbrücke bricht nachts mit der Wahrscheinlichkeit 1/2, Stein hält.
// Gezählt werden alle gleich wahrscheinlichen Nächte.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface BrueckenBrett { art: "bruecken"; /** Plätze der Steinbrücken */ stein: number[]; /** so viele Holzbrücken */ holz: number }
export interface BrueckenStand { art: "bruecken"; holz: number[] }
declare module "./typen" {
  interface BrettArten { bruecken: BrueckenBrett }
  interface StandArten { bruecken: BrueckenStand }
}

/** Orte: 0 linkes Ufer, 1 bis 6 Inseln A bis F, 7 rechtes Ufer; je Platz die zwei Enden */
export const PLAETZE: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 7], [0, 3], [3, 4], [4, 7], [0, 5], [5, 6], [6, 7], [1, 3], [2, 4], [3, 5], [4, 6]];
const ORT = ["dem linken Ufer", ..."ABCDEF".split("").map((b) => `Insel ${b}`), "dem rechten Ufer"];
/** „zwischen Insel A und Insel B“ */
export const zwischen = (platz: number): string => `zwischen ${ORT[PLAETZE[platz][0]]} und ${ORT[PLAETZE[platz][1]]}`;
/** Orte, die man vom linken Ufer aus über diese Plätze erreicht */
export function erreicht(plaetze: readonly number[]): Set<number> {
  const da = new Set([0]);
  for (let neu = true; neu;) { neu = false; for (const p of plaetze) { const [a, b] = PLAETZE[p]; if (da.has(a) !== da.has(b)) { da.add(a); da.add(b); neu = true; } } }
  return da;
}
/** Holzbrücken, die in Nacht n halten (Nacht 0: alle) */
export const haltenIn = (holz: readonly number[], n: number): number[] => holz.filter((_, k) => !((n >> k) & 1));
/** je Nacht: kommt man hinüber? */
export const naechte = (b: BrueckenBrett, holz: readonly number[]): boolean[] => Array.from({ length: 2 ** holz.length }, (_, n) => erreicht([...b.stein, ...haltenIn(holz, n)]).has(7));

const von = (v: Versuch): [BrueckenBrett, BrueckenStand] => [v.brett as Brett as BrueckenBrett, v.stand as BrueckenStand];
knobelArt("bruecken", {
  leer: () => ({ art: "bruecken", holz: [] }),
  istStand: (w) => Array.isArray(w.holz) && w.holz.length <= 13 && w.holz.every((p) => Number.isInteger(p) && p >= 0 && p < 13) && new Set(w.holz).size === w.holz.length,
  passt: (b, s) => !s.holz.some((p) => b.stein.includes(p)),
  fehlt: (b, s) => (s.holz.length === b.holz ? null : s.holz.length === 0 ? `Es steht noch keine Holzbrücke. Gesucht sind ${b.holz}.` : `Es ${s.holz.length === 1 ? "steht 1 Holzbrücke" : `stehen ${s.holz.length} Holzbrücken`}. Gesucht sind ${b.holz}.`),
  brettText: (b) => `Linkes Ufer, rechtes Ufer, dazwischen die Inseln A und B (oben), C und D (Mitte), E und F (unten). Steinbrücken ${b.stein.map(zwischen).join("; ")}. Gesucht sind ${b.holz} Holzbrücken.`,
  standText: (_, s) => (s.holz.length ? `Holz ${[...s.holz].sort((a, c) => a - c).map(zwischen).join("; ")}` : "leer"),
  // eine Brücke an einen freien Platz versetzen
  nachbarn: (b, l) => l.holz.flatMap((_, i) => PLAETZE.flatMap((__, p) => (b.stein.includes(p) || l.holz.includes(p) ? [] : [{ ...l, holz: l.holz.map((q, k) => (k === i ? p : q)) }]))),
  teile: (s) => s.holz,
});
knobelMessung("bruecken.holz", (v) => von(v)[1].holz.length);
/** in genau so vielen Nächten kommt man hinüber. Daten: ziel */
knobelRegel("bruecken.naechte", (v, d) => {
  const [b, s] = von(v), alle = naechte(b, s.holz), gut = alle.filter(Boolean).length;
  if (gut === d.ziel) return null;
  return gut ? `Du kommst in ${gut} von ${alle.length} Nächten hinüber, gesucht sind ${d.ziel}.` : "Es gibt keinen Weg vom linken zum rechten Ufer.";
});
