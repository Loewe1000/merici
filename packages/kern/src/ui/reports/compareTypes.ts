// Ergebnis des Vergleichs „Damals und heute“ (die Apps liefern es aus reportTask.app, der Kern zeigt es an).
import type { ReactNode } from "react";

/**
 * - same: an dieser Stelle seitdem nicht geändert (elsewhere: die Aufgabe wurde sonst irgendwo geändert)
 * - changed: geändert, mit Markierungen in before und after
 * - similar: heute nicht genau nachstellbar, after ist eine ähnliche Aufgabe derselben Übung (ohne Markierungen)
 * - gone: die Übung gibt es nicht mehr; error: die heutige Fassung lässt sich nicht aufbauen
 * - none: für diese Meldung ist kein Vergleich möglich (keine Aufgabe gespeichert oder Art ohne Vergleich)
 */
export type CompareKind = "same" | "changed" | "similar" | "gone" | "error" | "none";

export interface CompareResult {
  kind: CompareKind;
  elsewhere?: boolean;
  /** die gemeldete Fassung (bei same: gleich der heutigen) */
  before: ReactNode;
  /** die heutige Fassung (nur bei changed und similar) */
  after: ReactNode | null;
}
