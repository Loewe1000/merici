/**
 * Kette (Format C): Hilfen für Schritte. Ein Schritt ist eine Teilaufgabe ohne Kennung, Seed und Kapitel; für Prüfung, Musterantworten,
 * Texte und Anzeige wird er mit den Angaben der Kette zu einer vollständigen Aufgabe ergänzt (`schrittAlsAufgabe`). So gelten für
 * jeden Schritt dieselben Regeln wie für die Einzelaufgabe gleicher Art.
 */
import type { Aufgabe, AufgabeAlle, AufgabeC } from "./aufgaben";

/** Ein Schritt (0 = erster) als vollständige Aufgabe der Antwortart S, N, K, H oder V */
export function schrittAlsAufgabe(a: Pick<AufgabeC, "id" | "seed" | "station" | "kompetenz" | "schritte">, i: number): Exclude<AufgabeAlle, { format: "Z" | "C" }> {
  return { ...a.schritte[i], id: a.id, seed: a.seed, station: a.station, kompetenz: a.kompetenz } as Exclude<AufgabeAlle, { format: "Z" | "C" }>;
}

export const istKette = (a: Aufgabe): a is AufgabeC => a.format === "C";
