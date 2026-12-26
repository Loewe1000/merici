// Kleine Suchhelfer der Rätsel (Gruppe A): merken, Reihenfolgen, Auswahlen, Aufzählungen.
import type { Rng } from "../../types";
import { pick } from "../util-knobel5";

/** Ergebnis einer Suche je Eingabe merken */
export function merke<A extends (string | number | boolean | null)[], R>(suche: (...eingabe: A) => R): (...eingabe: A) => R {
  const da = new Map<string, R>();
  return (...eingabe) => {
    const k = eingabe.join("|");
    if (!da.has(k)) da.set(k, suche(...eingabe));
    return da.get(k)!;
  };
}

/** alle Reihenfolgen von n der Werte */
export function reihenfolgen<T>(werte: readonly T[], n = werte.length): T[][] {
  if (n === 0) return [[]];
  return werte.flatMap((w, i) => reihenfolgen([...werte.slice(0, i), ...werte.slice(i + 1)], n - 1).map((rest) => [w, ...rest]));
}

/** alle Belegungen von so vielen Stellen, Werte dürfen sich wiederholen */
export const auswahlen = <T>(werte: readonly T[], stellen: number): T[][] => (stellen === 0 ? [[]] : auswahlen(werte, stellen - 1).flatMap((a) => werte.map((w) => [...a, w])));

/** Meist eine der ersten Aufgaben, und zwar der Reihe nach. Schon gesehene überspringt die Übung, danach kommen also die anderen. */
export function zuerst<T>(rng: Rng, liste: readonly T[], vorn = 1): T {
  for (let i = 0; i < vorn; i++) if (rng() < 0.5) return liste[i];
  return pick(rng, liste.slice(vorn));
}

/** „2, 4 und 6“ */
export const reihe = (teile: readonly (string | number)[], wort = "und"): string => (teile.length < 2 ? teile.join("") : `${teile.slice(0, -1).join(", ")} ${wort} ${teile.at(-1)}`);

export const zahlwort = (n: number): string => ["null", "eine", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun"][n] ?? String(n);
