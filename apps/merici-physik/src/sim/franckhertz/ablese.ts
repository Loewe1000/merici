// Ablesen am Franck-Hertz-Versuch, reine Rechnung ohne Grafik (läuft in Node): Beschleunigungsspannung am Voltmeter, Auffängerstrom am Messverstärker.
// Beide Geräte wählen ihren Messbereich selbst (kleinster Bereich, in dem der Zeiger nicht am Anschlag steht). Die Darstellung steht in panel.tsx.
import type { SkalaGeraet } from "../../content";
import { auffaengerStrom, gasVon, u1, type FhZustand } from "./physik";

export interface Bereich { max: number; teile: number; zahlenJe: number }

/** Voltmeter: 0 bis 30 V in Schritten von 0,5 V, bis 60 V und bis 100 V in Schritten von 1 V */
export const BEREICHE_U: readonly Bereich[] = [{ max: 30, teile: 60, zahlenJe: 10 }, { max: 60, teile: 60, zahlenJe: 10 }, { max: 100, teile: 100, zahlenJe: 20 }];
/** Messverstärker für den Auffängerstrom in nA */
export const BEREICHE_I: readonly Bereich[] = [{ max: 5, teile: 50, zahlenJe: 10 }, { max: 20, teile: 40, zahlenJe: 10 }, { max: 50, teile: 50, zahlenJe: 10 }];



/** Der Messbereich des Voltmeters hängt am Stellbereich des Gases, nicht am Wert: Er springt beim Drehen nicht */
export const bereichU = (z: FhZustand): Bereich => BEREICHE_U.find((b) => gasVon(z).u1Max <= b.max)!;

export function voltmeter(z: FhZustand): Extract<SkalaGeraet, { art: "zeiger" }> {
  return { art: "zeiger", einheit: "V", bereiche: [bereichU(z)], bereich: 0, wert: u1(z) };
}

/** Größter Strom der Röhre bestimmt den Bereich, damit er beim Drehen an U₁ nicht wechselt */
export function strommesser(z: FhZustand): Extract<SkalaGeraet, { art: "zeiger" }> {
  const gas = gasVon(z);
  const b = gas.id === "hg" ? BEREICHE_I[2]! : BEREICHE_I[1]!;
  return { art: "zeiger", einheit: "nA", bereiche: [b], bereich: 0, wert: Math.min(b.max, auffaengerStrom(z)) };
}

/** Toleranz einer Spannungsablesung in V: ein halber Teilstrich */
export const toleranzU = (z: FhZustand): number => { const b = bereichU(z); return b.max / b.teile / 2; };

