// Vertrag der Kindersicht einer Klasse („So sieht es ein Kind“): Was ein neutrales Beispielkind EINER Klasse auf der
// Startseite sieht, im Zustand „noch nichts gemacht“. Plan: packages/kern/docs/PLAN-KINDERSICHT.md.
// Grundsätze: Es werden keine Daten eines echten Kindes gelesen und nichts geschrieben; der Endpunkt ist ein reines GET.
import type { ClassSeries, ClassSheet, ProgressSummary, StudentAssignment, StudentGroup } from "@app/src/shared/api-types";
import type { FreiRegel } from "./frei-ueben";
import type { HomeCards } from "./home-cards";

/** Kursniveau der Oberstufe (12/13); null = nicht festgelegt, dann ist alles sichtbar */
export type PreviewNiveau = "gA" | "eA";

/** Hausaufgabe in der Vorschau: wie beim Kind, aber ohne Fortschritt, dafür mit dem Vermerk für Teil-Hausaufgaben */
export interface PreviewAssignment extends StudentAssignment {
  /** gilt nur für einige Kinder der Klasse (audience = "students") */
  partial?: true;
}

/** Hausaufgabe aus mehreren Teilen in der Vorschau, ebenfalls ohne Fortschritt */
export interface PreviewGroup extends StudentGroup {
  partial?: true;
}

/**
 * GET /api/classes/:id/preview/home: die Startseite eines neutralen Beispielkindes der Klasse.
 * Alles ist „offen“: keine Runden, keine Versuche, kein Wochenziel, keine pausierten Runden, kein Lob.
 */
export interface ClassPreviewHome {
  classId: string;
  className: string;
  /** Jahrgänge der Klasse für das Beispielkind (z. B. [5]); leer = Jahrgang unbekannt */
  grades: number[];
  /** festes Kursniveau der Klasse (nur 12/13); null = nicht festgelegt */
  niveau: PreviewNiveau | null;
  /** Regel „Frei üben“ der Klasse; null = alles frei */
  freiUeben: FreiRegel | null;
  /** Knobeln und Spielen: freigeschaltete Kapitel der Klasse (Mathe) */
  knobelFrei?: string[];
  /** alle Hausaufgaben der Klasse (einzeln und aus mehreren Teilen), ohne Stand eines Kindes */
  assignments: PreviewAssignment[];
  groups: PreviewGroup[];
  /** freigegebene Übungspläne und Kapitel „Zum Üben“, ohne „geschafft“ */
  sheets: ClassSheet[];
  /** freigegebene Aufgabenserien der Klasse */
  series: ClassSeries[];
  /** Karten der Startseite (Tests; Challenges und Klasse gegen Klasse folgen in Stufe 2) */
  cards: HomeCards;
  /** Demo-Modus: erfundene Wochenzeile und Wochenziel, damit die Vorschau nicht leer wirkt */
  summary?: ProgressSummary;
  /** was die Vorschau noch nicht zeigt (kurze Namen, z. B. „Challenges“) */
  notShown: string[];
  /** Demo-Modus: „Mein Fortschritt“ zeigt erfundene Demo-Runden (nur dort) */
  demo?: true;
}
