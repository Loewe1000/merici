// Würfelgebäude von innen und von der Seite: versteckte Würfel, freie Seiten, Ansichten.
import type { Zelle } from "./typen";

const NACHBARN: readonly Zelle[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** [Spalte, Zeile, Höhe ab 0] */
export type Wuerfel = [number, number, number];

const hoehenFrage = (hoehen: readonly number[], spalten: number) => { const zeilen = hoehen.length / spalten; return (x: number, y: number) => (x < 0 || y < 0 || x >= spalten || y >= zeilen ? 0 : hoehen[y * spalten + x] ?? 0); };

/** Würfel mit der Zahl ihrer freien Seiten (unten zählt mit: auch dort kommt Farbe hin) */
export function freieSeiten(hoehen: readonly number[], spalten: number): { wuerfel: Wuerfel; frei: number }[] {
  const h = hoehenFrage(hoehen, spalten);
  return hoehen.flatMap((hoch, i) => {
    const x = i % spalten, y = Math.floor(i / spalten);
    return Array.from({ length: hoch }, (_, z) => ({ wuerfel: [x, y, z] as Wuerfel, frei: (z === 0 ? 1 : 0) + (z === hoch - 1 ? 1 : 0) + NACHBARN.filter(([dx, dy]) => h(x + dx, y + dy) <= z).length }));
  });
}
/** Würfel, die rundum von anderen verdeckt sind */
export const versteckte = (hoehen: readonly number[], spalten: number): Wuerfel[] => freieSeiten(hoehen, spalten).filter((w) => w.frei === 0).map((w) => w.wuerfel);

/** höchster Turm je Spalte */
export const vonVorn = (hoehen: readonly number[], spalten: number): number[] => Array.from({ length: spalten }, (_, x) => Math.max(0, ...hoehen.filter((_, i) => i % spalten === x)));
/** höchster Turm je Zeile, hinten zuerst */
export const vonRechts = (hoehen: readonly number[], spalten: number): number[] => Array.from({ length: hoehen.length / spalten }, (_, y) => Math.max(0, ...hoehen.slice(y * spalten, (y + 1) * spalten)));
