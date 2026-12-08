/**
 * Alle Musik-Übungen. Jeder Eintrag ist ein Generator (Seed und Stufe → Aufgabe); die Listen stehen je Kapitel in kapitel/.
 * Die Reihenfolge einer Liste ist die Reihenfolge im Unterkapitel: Erarbeitung zuerst, geführt vor frei.
 */
import type { Level } from "../types";
import type { Aufgabe, Format } from "./aufgaben";
import { JG5_1_EINTRAEGE } from "./kapitel/jg5-1-rhythmus";
import { JG5_2_EINTRAEGE } from "./kapitel/jg5-2-tonhoehe";
import { JG6_1_EINTRAEGE } from "./kapitel/jg6-1-notation";
import { JG6_2_EINTRAEGE } from "./kapitel/jg6-2-tonleiter";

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
  /** Stufen mit Beschreibung; eine Stufe = jedes Mal eine neue Aufgabe ohne Stufenwahl */
  stufen: Partial<Record<Level, string>>;
  generator: (seed: number, stufe: Level) => Aufgabe;
}

export const KATALOG: readonly Katalogeintrag[] = [...JG5_1_EINTRAEGE, ...JG5_2_EINTRAEGE, ...JG6_1_EINTRAEGE, ...JG6_2_EINTRAEGE];
