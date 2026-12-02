// Panels und Szenen lesen die Uhr; React zeichnet neu, wenn sich die Uhr gemeldet hat (jedes Bild, solange sie läuft).
import { useSyncExternalStore } from "react";
import type { Uhr } from "../kern/uhr";

export function useUhr(uhr: Uhr): number {
  return useSyncExternalStore(uhr.abonnieren, uhr.stand, uhr.stand);
}
