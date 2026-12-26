// Lampenreihe: Kind k schaltet die Lampen k, 2k, 3k … um. Kind = Nummer des Kästchens (ab 1), gefärbt = drückt.
import type { FaerbenBrett } from "./typen";
import { istGefaerbt } from "./zellen";

/** Nummern der Kinder, die drücken */
export const kinderDruecken = (farben: readonly number[]): number[] => farben.flatMap((f, i) => (istGefaerbt(f) ? [i + 1] : []));

/** leuchtet Lampe i + 1? */
export function lampenBild(anzahl: number, kinder: readonly number[]): boolean[] {
  return Array.from({ length: anzahl }, (_, i) => kinder.filter((k) => (i + 1) % k === 0).length % 2 === 1);
}

export interface LampenStand {
  /** nur die Lampen, die man sieht (nicht die hinter dem Vorhang) */
  sichtbar: { nr: number; an: boolean; soll: boolean }[];
  leuchten: number;
  richtig: number;
}
export function lampenStand(brett: FaerbenBrett, farben: readonly number[]): LampenStand {
  const l = brett.lampen, ringe = new Set(l?.ringe ?? []);
  const sichtbar = lampenBild(l?.anzahl ?? 0, kinderDruecken(farben)).map((an, i) => ({ nr: i + 1, an, soll: ringe.has(i + 1) })).slice(l?.verdeckt ?? 0);
  return { sichtbar, leuchten: sichtbar.filter((q) => q.an).length, richtig: sichtbar.filter((q) => q.an === q.soll).length };
}
