// Zufall der Übungen zum Kapitel „Energie“: Die ersten Zufallszahlen aufeinanderfolgender Startwerte hängen zusammen (gleiche Szene bei
// Startwert s und s+3). Jede Übung verwirft darum einige Zufallszahlen vor der ersten Wahl. Die Anzahl je Übung (Marke) ist so gewählt, dass
// die Startwerte 1…8 je Stufe möglichst verschiedene Szenen ergeben (geprüft in energie-uebungen.selftest.ts); ändert sich der Zufallsverbrauch
// eines Generators, müssen die Anzahlen neu gesucht werden.
import type { Rng } from "../types";

export const BURN: Record<string, number> = {
  wos: 0, oneGap: 3, chainGaps: 5, speicher: 24, pfeile1: 7, pfeile2: 22, pfeile3: 12, ordnen: 23, fehler: 28, erkennen: 21, fachsprache: 28, jedesto: 12,
  abknickend: 28, erwuenscht: 0, woist: 5, zeichnen: 17, lesen: 18, erhaltung: 29, kasten: 22,
};
export const burn = (rng: Rng, tag = ""): void => { const n = BURN[tag] ?? 7; for (let i = 0; i < n; i++) rng(); };
