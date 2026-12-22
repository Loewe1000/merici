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
import { JG5_3_EINTRAEGE } from "./kapitel/jg5-3-ausdruck";
import { JG6_3_EINTRAEGE } from "./kapitel/jg6-3-intervalle";
import { JG6_4_EINTRAEGE } from "./kapitel/jg6-4-moll";
import { JG6_5_EINTRAEGE } from "./kapitel/jg6-5-rhythmus-vertiefen";
import { JG7_1_EINTRAEGE } from "./kapitel/jg7-1-intervalle";
import { JG7_2_EINTRAEGE } from "./kapitel/jg7-2-quintenzirkel";
import { JG7_3_EINTRAEGE } from "./kapitel/jg7-3-dreiklaenge";
import { JG7_3_SCHRITTE_EINTRAEGE } from "./kapitel/jg7-3-schritte";
import { JG7_4_EINTRAEGE } from "./kapitel/jg7-4-kadenz";
import { JG7_5_EINTRAEGE } from "./kapitel/jg7-5-synkope";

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

export const KATALOG: readonly Katalogeintrag[] = [
  ...JG5_1_EINTRAEGE,
  ...JG5_2_EINTRAEGE,
  ...JG5_3_EINTRAEGE,
  ...JG6_1_EINTRAEGE,
  ...JG6_2_EINTRAEGE,
  ...JG6_3_EINTRAEGE,
  ...JG6_4_EINTRAEGE,
  ...JG6_5_EINTRAEGE,
  ...JG7_1_EINTRAEGE,
  ...JG7_2_EINTRAEGE,
  ...JG7_3_EINTRAEGE,
  ...JG7_3_SCHRITTE_EINTRAEGE,
  ...JG7_4_EINTRAEGE,
  ...JG7_5_EINTRAEGE,
];
