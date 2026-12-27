// Karten auf feste Plätze legen: Züge und Prüfungen für alle Bretter, deren Stand { plaetze } ist (Zettel in Reihen, Karten auf Türme, Dinge in Sätze).
// plaetze[p] = Nummer der Karte auf dem Platz, null = frei. Jede Karte liegt höchstens einmal. darf: Welche Karte passt auf welchen Platz?
export interface MitPlaetzen { plaetze: (number | null)[] }
export type Darf = (karte: number, platz: number) => boolean;
const immer: Darf = () => true;

export const leerePlaetze = (anzahl: number): null[] => Array.from({ length: anzahl }, () => null);
export const freiePlaetze = (s: MitPlaetzen): number => s.plaetze.filter((k) => k === null).length;
/** für istStand: Liste von Kartennummern oder null, begrenzt */
export const istPlaetze = (wert: unknown): boolean => Array.isArray(wert) && wert.length <= 16 && wert.every((k) => k === null || (Number.isInteger(k) && (k as number) >= 0 && (k as number) < 20));
/** für passt: so viele Plätze, Karten gibt es, keine doppelt, jede auf einem erlaubten Platz */
export function plaetzePassen(s: MitPlaetzen, plaetze: number, karten: number, darf: Darf = immer): boolean {
  const da = s.plaetze.filter((k) => k !== null);
  return s.plaetze.length === plaetze && da.every((k) => k < karten) && new Set(da).size === da.length && s.plaetze.every((k, p) => k === null || darf(k, p));
}
/** für fehlt: „Es sind noch 3 Plätze frei.“; null = alle belegt */
export const plaetzeFrei = (s: MitPlaetzen): string | null => { const n = freiePlaetze(s); return !n ? null : n === 1 ? "Es ist noch 1 Platz frei." : `Es sind noch ${n} Plätze frei.`; };
/** Stände einen Zug daneben: zwei Karten getauscht oder eine durch eine freie ersetzt */
export const plaetzeNachbarn = <S extends MitPlaetzen>(s: S, karten: number, darf: Darf = immer): S[] => s.plaetze.flatMap((k, i) => [
  ...s.plaetze.flatMap((q, j) => (j > i && k !== null && q !== null && darf(q, i) && darf(k, j) ? [{ ...s, plaetze: s.plaetze.map((x, m) => (m === i ? q : m === j ? k : x)) }] : [])),
  ...Array.from({ length: karten }, (_, neu) => neu).flatMap((neu) => (s.plaetze.includes(neu) || !darf(neu, i) ? [] : [{ ...s, plaetze: s.plaetze.map((x, m) => (m === i ? neu : x)) }])),
]);
/** für teile: „Karte k auf Platz p“ */
export const plaetzeTeile = (s: MitPlaetzen): string[] => s.plaetze.flatMap((k, p) => (k === null ? [] : [`${p}:${k}`]));
