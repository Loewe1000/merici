// Türme auf dem Bauplan in Worten, für die Rätsel mit Würfelgebäuden (Kapitel 5).
import { fmt } from "../util-knobel5";
import { reihe } from "./suche";

/** Höhen aus einem Bild, zeilenweise; Bäume und leere Felder sind 0 */
export const hoehenAus = (z: readonly string[]): number[] => z.flatMap((q) => [...q].map((c) => Number(c) || 0));

/** Lage von Feldern, nach Reihen zusammengefasst: „in der hintersten Reihe auf Feld 2 und in der 3. Reihe von hinten auf den Feldern 1 und 2“ */
export const turmOrte = (felder: readonly number[], spalten: number): string => {
  const reihen = [...new Set(felder.map((f) => Math.floor(f / spalten)))];
  return reihe(reihen.map((y) => {
    const f = felder.filter((q) => Math.floor(q / spalten) === y).map((q) => (q % spalten) + 1);
    return `in der ${y === 0 ? "hintersten Reihe" : `${y + 1}. Reihe von hinten`} auf ${f.length > 1 ? "den Feldern" : "Feld"} ${reihe(f)}`;
  }));
};

/** „Diese Lösung hat einen Turm der Höhe 3 und 4 Türme der Höhe 2.“ */
export const tuermeSatz = (hoehen: readonly number[]): string => {
  const arten = [4, 3, 2, 1].flatMap((h) => { const n = hoehen.filter((q) => q === h).length; return n ? [`${n === 1 ? "einen Turm" : `${fmt(n)} Türme`} der Höhe ${fmt(h)}`] : []; });
  return `Diese Lösung hat ${reihe(arten)}.`;
};
