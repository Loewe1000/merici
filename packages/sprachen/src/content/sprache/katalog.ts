/**
 * Alle Sprach-Übungen. Jeder Eintrag ist ein Generator (Seed und Stufe → Aufgabe); die Listen stehen je App in src/kapitel/.
 * Die Reihenfolge einer Liste ist die Reihenfolge im Unterkapitel: Erkennen vor Bilden, geführt vor frei.
 */
import type { Level } from "../types";
import type { Aufgabe, Format } from "./aufgaben";
import { fach } from "@fach/src/kapitel/index";

export interface Katalogeintrag {
  id: string;
  format: Format;
  /** id des Unterkapitels (gliederung.ts) */
  ort: string;
  /** Kapiteltitel */
  station: string;
  /** gleich `ort` (für Aufgabe und Fehlercodes) */
  kompetenz: string;
  titel: string;
  /** Ein Satz für die Übersicht: was das Kind tut (ohne Format-Floskel) */
  beschreibung: string;
  /** Stufen mit Beschreibung */
  stufen: Partial<Record<Level, string>>;
  generator: (seed: number, stufe: Level) => Aufgabe;
}

export const KATALOG: readonly Katalogeintrag[] = fach.eintraege;
