/**
 * Kette (Format C): Hilfen für Schritte. Ein Schritt ist eine Teilaufgabe ohne Kennung, Seed und Kapitel; für Prüfung, Musterantworten,
 * Texte und Anzeige wird er mit den Angaben der Kette zu einer vollständigen Aufgabe ergänzt (`schrittAlsAufgabe`). So gelten für
 * jeden Schritt dieselben Regeln wie für die Einzelaufgabe gleicher Art.
 */
import type { Aufgabe, AufgabeC, Einzelaufgabe } from "./aufgaben";

/** Ein Schritt (0 = erster) als vollständige Aufgabe der Antwortart S, W oder R */
export function schrittAlsAufgabe(a: Pick<AufgabeC, "id" | "seed" | "station" | "kompetenz" | "schritte">, i: number): Einzelaufgabe {
  return { ...a.schritte[i], id: a.id, seed: a.seed, station: a.station, kompetenz: a.kompetenz } as Einzelaufgabe;
}

export const istKette = (a: Aufgabe): a is AufgabeC => a.format === "C";
