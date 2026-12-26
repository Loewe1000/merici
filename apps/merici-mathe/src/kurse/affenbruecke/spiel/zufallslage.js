// Immer neue Schluchten für das letzte Level
import { wuerfel } from "../../spielwerk/zufall.js";
import { erzeuge } from "./regeln.js";

const GEMEINSAM = { breite: [6, 8], basis: [6, 8], laengen: [2, 8], bananen: 4, loesungen: 4, fehl: 0.3, rezepte: 1, blind: 6 };
/** ziel: [von, bis] */
export const MISCHUNG = [
  { staebe: 7, ziel: [2, 2], rezepte: 0, loesungen: 3 },
  { staebe: 5, winkel: 2, ziel: [2, 3] },
  { staebe: 3, tele: 4, ziel: [2, 2] },
  { staebe: 5, winkel: 1, tele: 2, ziel: [2, 3] },
];
export function zufallslage(saat) {
  const w = wuerfel(saat),
    m = w.wahl(MISCHUNG);
  return erzeuge({ ...GEMEINSAM, nester: w.ganz(0, 1), ...m, ziel: w.ganz(...m.ziel) }, saat);
}
