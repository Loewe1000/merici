/**
 * Vorzeichnung am Zeilenanfang und Vorzeichenspalten von Akkorden (reine Daten, ohne Oberfläche).
 */
import { positionVon, type Schluessel, type Ton } from "./tonhoehe.ts";

/** Vorzeichnung am Zeilenanfang: Kreuze oder b, Anzahl 0 bis 7 */
export interface Vorzeichnung {
  art: "kreuz" | "b";
  anzahl: number;
}

/** Positionen der Vorzeichen in der Reihenfolge der Vorzeichnung (fis cis gis dis ais eis his bzw. b es as des ges ces fes) */
export const VORZEICHNUNG_POS: Record<Schluessel, Record<Vorzeichnung["art"], readonly number[]>> = {
  violin: { kreuz: [8, 5, 9, 6, 3, 7, 4], b: [4, 7, 3, 6, 2, 5, 1] },
  bass: { kreuz: [6, 3, 7, 4, 1, 5, 2], b: [2, 5, 1, 4, 0, 3, -1] },
};
/**
 * Spalte der Vorzeichen eines Akkords (0 = nächste an den Köpfen, 1 = eine weiter links ...). Vorzeichen, deren Positionen
 * weniger als 6 Stufen (eine Septime) auseinanderliegen, brauchen eigene Spalten; von unten nach oben vergeben.
 */
export function vzSpalten(toene: readonly Ton[], schluessel: Schluessel): number[] {
  const pos = toene.map((t) => positionVon(t, schluessel));
  const spalten: number[] = toene.map(() => 0);
  const vergeben: { pos: number; spalte: number }[] = [];
  [...toene.keys()]
    .filter((i) => toene[i].vz !== 0)
    .sort((a, b) => pos[a] - pos[b])
    .forEach((i) => {
      let sp = 0;
      while (vergeben.some((v) => v.spalte === sp && Math.abs(v.pos - pos[i]) < 6)) sp++;
      spalten[i] = sp;
      vergeben.push({ pos: pos[i], spalte: sp });
    });
  return spalten;
}

