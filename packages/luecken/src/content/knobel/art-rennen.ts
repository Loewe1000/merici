// Brettart „rennen“: Kanäle aus einer Startkarte und einer Wachstumskarte bauen und zehn Wochen wachsen lassen. Eine Zahl wächst um ein festes Plus
// („+50“) oder in Prozent („+60 %“). Wer hat in welcher Woche allein die meisten Abos?
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { istPlaetze, leerePlaetze, plaetzeNachbarn, plaetzePassen, plaetzeTeile } from "./plaetze";
import { knobelRegel, type Versuch } from "./regeln";

/** plus = Abos je Woche dazu, prozent = Zuwachs in Prozent je Woche */
export type Wuchs = { plus: number } | { prozent: number };
export interface RennenBrett {
  art: "rennen";
  kanaele: 3 | 4;
  starts: number[];
  wuchs: Wuchs[];
  /** verlangter Führender je Woche, „CCAABBBBBBB“; fehlt = jeder soll einmal allein vorn liegen */
  streifen?: string;
}
/** Plätze: Start A, Wachstum A, Start B …; Kartennummern: erst die Starts, dann die Wachstumskarten */
export interface RennenStand { art: "rennen"; plaetze: (number | null)[] }
declare module "./typen" {
  interface BrettArten { rennen: RennenBrett }
  interface StandArten { rennen: RennenStand }
}

export const WOCHEN = 10, NAMEN = "ABCD";
export const wuchsText = (w: Wuchs): string => ("plus" in w ? `+${w.plus}` : `+${w.prozent} %`);
/** Abos nach n Wochen; n darf für die Bewegung krumm sein */
export const abos = (start: number, w: Wuchs, n: number): number => ("plus" in w ? start + w.plus * n : start * (1 + w.prozent / 100) ** n);
/** passt die Karte auf den Platz? Starts auf gerade Nummern, Wachstum auf ungerade */
export const rennenDarf = (b: RennenBrett) => (karte: number, platz: number): boolean => (karte < b.starts.length) === (platz % 2 === 0);
export interface Kanal { start: number; wuchs: Wuchs }
export const kanaele = (b: RennenBrett, s: RennenStand): (Kanal | null)[] => Array.from({ length: b.kanaele }, (_, i) => { const [k, w] = [s.plaetze[2 * i], s.plaetze[2 * i + 1]]; return k === null || w === null ? null : { start: b.starts[k], wuchs: b.wuchs[w - b.starts.length] }; });
/** wer liegt in Woche n allein vorn? −1 = Gleichstand */
export function vorn(liste: readonly Kanal[], n: number): number {
  const werte = liste.map((k) => abos(k.start, k.wuchs, n)), hoch = Math.max(...werte), da = werte.flatMap((w, i) => (w > hoch * (1 - 1e-9) ? [i] : []));
  return da.length === 1 ? da[0] : -1;
}
export const verlauf = (liste: readonly Kanal[]): number[] => Array.from({ length: WOCHEN + 1 }, (_, n) => vorn(liste, n));
const und = (l: string[]): string => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} und ${l.at(-1)}`);

knobelArt("rennen", {
  leer: (b) => ({ art: "rennen", plaetze: leerePlaetze(2 * b.kanaele) }),
  istStand: (w) => istPlaetze(w.plaetze),
  passt: (b, s) => plaetzePassen(s, 2 * b.kanaele, b.starts.length + b.wuchs.length, rennenDarf(b)),
  fehlt: (b, s) => { const offen = kanaele(b, s).flatMap((k, i) => (k ? [] : [NAMEN[i]])); return !offen.length ? null : offen.length === 1 ? `Kanal ${offen[0]} ist noch nicht fertig.` : `Die Kanäle ${und(offen)} sind noch nicht fertig.`; },
  brettText: (b) => `${b.kanaele === 3 ? "Drei" : "Vier"} Kanäle. Starts: ${b.starts.join(", ")} Abos. Wachstum je Woche: ${b.wuchs.map(wuchsText).join(", ")}.${b.streifen ? ` Vorn liegen sollen in den Wochen 0 bis 10: ${[...b.streifen].join(" ")}.` : ""}`,
  standText: (b, s) => Array.from({ length: b.kanaele }, (_, i) => { const [k, w] = [s.plaetze[2 * i], s.plaetze[2 * i + 1]]; return `${NAMEN[i]}: ${k === null ? "_" : b.starts[k]} und ${w === null ? "_" : wuchsText(b.wuchs[w - b.starts.length])}`; }).join("; "),
  nachbarn: (b, l) => plaetzeNachbarn(l, b.starts.length + b.wuchs.length, rennenDarf(b)),
  // Ohne Streifen ist egal, welche Bahn welcher Kanal ist: gezählt werden Paare
  teile: (s) => [...plaetzeTeile(s), ...s.plaetze.flatMap((k, i) => (i % 2 || k === null || s.plaetze[i + 1] === null ? [] : [`${k}+${s.plaetze[i + 1]}`]))],
  maengel: (b) => (b.streifen !== undefined && !new RegExp(`^[${NAMEN.slice(0, b.kanaele)}]{${WOCHEN + 1}}$`).test(b.streifen) ? ["Rennen: Der Streifen passt nicht zu den Kanälen."] : []),
});

const lies = (v: Versuch): [RennenBrett, Kanal[]] => [v.brett as RennenBrett, kanaele(v.brett as RennenBrett, v.stand as RennenStand) as Kanal[]];
/** Jeder Kanal liegt in mindestens einer Woche allein vorn; stellen = [Kanal] */
knobelRegel("rennen.jeder", (v) => {
  const [b, liste] = lies(v), da = verlauf(liste), nie = Array.from({ length: b.kanaele }, (_, i) => i).filter((i) => !da.includes(i));
  return !nie.length ? null : { text: nie.length === 1 ? `Kanal ${NAMEN[nie[0]]} liegt nie allein vorn.` : `Die Kanäle ${und(nie.map((i) => NAMEN[i]))} liegen nie allein vorn.`, stellen: nie.map((i) => [i]) };
});
/** erste Woche, in der ein anderer vorn liegt als auf dem Streifen; −1 = keine */
export const falscheWoche = (b: RennenBrett, liste: readonly Kanal[]): number => (b.streifen === undefined ? -1 : verlauf(liste).findIndex((i, n) => i !== NAMEN.indexOf(b.streifen![n])));
knobelRegel("rennen.streifen", (v) => {
  const [b, liste] = lies(v), n = falscheWoche(b, liste);
  if (n < 0) return null;
  const i = vorn(liste, n);
  return `In Woche ${n} liegt ${i < 0 ? "niemand allein" : `Kanal ${NAMEN[i]}`} vorn. Es soll Kanal ${b.streifen![n]} sein.`;
});
export const aboText = (n: number): string => formatNumber(Math.round(n));
