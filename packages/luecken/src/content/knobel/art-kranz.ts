// Fliesenkranz: rund um ein regelmäßiges Vieleck liegen an jeder Seite und in jeder Ecke weitere, alle mit gleicher Seitenlänge.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface KranzBrett {
  art: "kranz";
  /** Eckenzahl der Fliese in der Mitte */
  mitte: number;
  /** Eckenzahlen der Fliesen im Vorrat, aufsteigend */
  vorrat: number[];
}
/** seiten[i] liegt an Seite i, ecken[i] zwischen Seite i und i + 1; Eckenzahl der Fliese, 0 = leer */
export interface KranzStand { art: "kranz"; seiten: number[]; ecken: number[] }
declare module "./typen" { interface BrettArten { kranz: KranzBrett } interface StandArten { kranz: KranzStand } }

export const FLIESEN: Readonly<Record<number, string>> = { 3: "Dreieck", 4: "Quadrat", 5: "Fünfeck", 6: "Sechseck", 8: "Achteck", 12: "Zwölfeck" };
/** Innenwinkel in Grad; keine Fliese = 0 */
export const innenwinkel = (n: number): number => (n ? 180 - 360 / n : 0);
/** Winkelsumme rund um die Ecke i der Mitte */
export const eckSumme = (mitte: number, s: Pick<KranzStand, "seiten" | "ecken">, i: number): number => innenwinkel(mitte) + innenwinkel(s.seiten[i]) + innenwinkel(s.ecken[i]) + innenwinkel(s.seiten[(i + 1) % mitte]);
export const uebrigeFliesen = (b: KranzBrett, s: Pick<KranzStand, "seiten" | "ecken">): number[] => { const da = [...b.vorrat]; for (const n of [...s.seiten, ...s.ecken]) { const i = n ? da.indexOf(n) : -1; if (i >= 0) da.splice(i, 1); } return da; };
/** alle Plätze hintereinander: erst Seiten, dann Ecken */
export const kranzPlaetze = (s: KranzStand): number[] => [...s.seiten, ...s.ecken];
export const ausPlaetzen = (p: readonly number[]): KranzStand => ({ art: "kranz", seiten: p.slice(0, p.length / 2), ecken: p.slice(p.length / 2) });

const lies = (v: Versuch) => { const brett = v.brett as Brett as KranzBrett, stand = v.stand as KranzStand; return { brett, stand, summen: stand.seiten.map((_, i) => eckSumme(brett.mitte, stand, i)) }; };
const reihe = (w: unknown) => Array.isArray(w) && w.length <= 12 && w.every((n) => Number.isInteger(n) && n >= 0 && n <= 12);
const zaehle = (liste: readonly number[]) => [...new Set(liste)].map((n) => `${liste.filter((q) => q === n).length} × ${FLIESEN[n]}`).join(", ");

knobelArt("kranz", {
  leer: (b) => ausPlaetzen(Array.from({ length: 2 * b.mitte }, () => 0)),
  istStand: (w) => reihe(w.seiten) && reihe(w.ecken) && (w.seiten as number[]).length === (w.ecken as number[]).length,
  passt: (b, s) => s.seiten.length === b.mitte && s.ecken.length === b.mitte && uebrigeFliesen(b, s).length === b.vorrat.length - kranzPlaetze(s).filter(Boolean).length,
  fehlt: (_, s) => (s.seiten.some((n) => n) || s.ecken.some((n) => n) ? null : "Lege zuerst eine Fliese an."),
  brettText: (b) => `In der Mitte ein ${FLIESEN[b.mitte]}, an jeder Seite und in jeder Ecke ein Platz. Fliesen: ${zaehle(b.vorrat)}.`,
  standText: (_, s) => `an den Seiten ${s.seiten.map((n) => FLIESEN[n] ?? "leer").join(", ")}; in den Ecken dahinter ${s.ecken.map((n) => FLIESEN[n] ?? "leer").join(", ")}`,
  nachbarn: (_, l) => { const p = kranzPlaetze(l); return p.flatMap((a, i) => [...(a ? [ausPlaetzen(p.map((q, j) => (j === i ? 0 : q)))] : []), ...p.slice(i + 1).flatMap((b, k) => (a === b ? [] : [ausPlaetzen(p.map((q, j) => (j === i ? b : j === i + 1 + k ? a : q)))]))]); },
  teile: (s) => kranzPlaetze(s).map((n, i) => `${i}:${n}`),
});

/** stellen = [[Ecke]] */
knobelRegel("kranz.ueberlappt", (v) => { const i = lies(v).summen.findIndex((w) => w > 360); return i < 0 ? null : { text: "An dieser Ecke überlappen sich Fliesen.", stellen: [[i]] }; });
knobelRegel("kranz.luecke", (v) => { const i = lies(v).summen.findIndex((w) => w < 360); return i < 0 ? null : { text: "An dieser Ecke ist noch eine Lücke.", stellen: [[i]] }; });
/** genau so viele Fliesen bleiben liegen. Daten: ziel */
knobelRegel("kranz.rest", (v, d) => {
  const { brett, stand } = lies(v), n = uebrigeFliesen(brett, stand).length;
  return n === d.ziel ? null : `Der Kranz ist zu, aber ${n === 1 ? "eine Fliese liegt" : `${n} Fliesen liegen`} noch da. ${d.ziel === 0 ? "Alle sollen hinein." : `Übrig bleiben sollen ${d.ziel}.`}`;
});
