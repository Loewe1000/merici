// Ablesen am Strommesser des RC-Kreises, reine Rechnung ohne Grafik (läuft in Node): Das Zeigerinstrument zeigt in µA und wählt seinen Messbereich selbst
// (1, 2 oder 5 mal Zehnerpotenz), damit der Zeiger im oberen Teil der Skala steht. Die Zahlen an der Skala sind so ganze Zahlen und bleiben lesbar.
// Die Tabellenspalte I steht beim Ablesen ebenfalls in µA (wie die Achse ln(I) der Auswertung). Die Darstellung steht in panel.tsx (SkalaView).
import { striche } from "../../content/physik/skalaGeo";

/** Messbereich des Strommessers in µA: Ende der Skala, Zahl der kleinen Teilstriche, kleine Striche je beschrifteter Strich */
export interface Messbereich { max: number; teile: number; zahlenJe: number }

const clean = (v: number) => Number(v.toPrecision(10));

/** Teilstriche je Bereich: 1 und 5 mit 50 Teilen (Zahlen alle 10 Teile), 2 mit 40 Teilen (Zahlen alle 10 Teile = 0,5) */
const TEILE: Record<1 | 2 | 5, number> = { 1: 50, 2: 40, 5: 50 };

/** Der kleinste Messbereich ist 20 µA: In den Leveln liest das Kind Ströme ab 10 µA (bis etwa 6 s im Entladelevel), kleinere Ströme ließen sich nicht mehr genau ablesen. */
export const KLEINSTER_BEREICH = 20;

/** Kleinster Messbereich (20, 50, 100, 200 … µA: 1, 2, 5 mal Zehnerpotenz), dessen Ende mindestens 2 % über dem Strom liegt */
export function messbereich(iMy: number): Messbereich {
  const ziel = Math.max(0, iMy) * 1.02;
  for (let k = 0; k <= 5; k++) for (const m of [1, 2, 5] as const) {
    const max = clean(m * 10 ** k);
    if (max >= KLEINSTER_BEREICH && max >= ziel) return { max, teile: TEILE[m], zahlenJe: 10 };
  }
  return { max: 5e5, teile: 50, zahlenJe: 10 };
}

/** Wert eines kleinen Teilstrichs in µA */
export const teilstrich = (b: Messbereich): number => clean(b.max / b.teile);

/** Toleranz der Ablesung in A: Stufe 1 (Einstieg) zwei Teilstriche, Stufe 2 ein halber Teilstrich */
export const ableseToleranzA = (iA: number, stufe: number): number => (teilstrich(messbereich(iA * 1e6)) * (stufe === 1 ? 2 : 0.5)) / 1e6;

/** Striche der Skala (für Tests: Zahlen und Teilung) */
export const skalaStriche = (b: Messbereich) => striche(0, b.max, b.max / b.teile, b.zahlenJe);
