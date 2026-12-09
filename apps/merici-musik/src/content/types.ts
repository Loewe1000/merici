// Katalog-Typen der App Merici Musik. Das neutrale Übungsmodell (Level, Rng, Task, TaskDraft, ExerciseDef/BlockDef,
// ExerciseOutcome) liegt im gemeinsamen Kern (packages/kern/src/content/exercise.ts).
import type { ContentLevel } from "@schule/kern/src/content/niveau";
export type { ContentLevel, Niveau } from "@schule/kern/src/content/niveau";
export { inNiveau, isEaOnly } from "@schule/kern/src/content/niveau";
import type { Level } from "@schule/kern/src/content/exercise";
export type { BlockDef, ExerciseDef, ExerciseOutcome, Level, Rng, Task, TaskDraft } from "@schule/kern/src/content/exercise";

export const LEVEL_LABELS: Record<Level, string> = { 1: "leicht", 2: "mittel", 3: "schwer" };

// ---------------------------------------------------------------------------
// Katalog: Buch → Kapitel → Abschnitt → Block (ein Block = genau eine Übung)

export interface Book {
  /** stabil (wird gespeichert) */
  id: string;
  title: string;
  /** Jahrgang des Buchs, falls der Katalog nach Jahrgängen gegliedert ist */
  grade?: number;
  chapters: Chapter[];
}

export interface Chapter {
  id: string;
  /** "1", "2", … */
  number: string;
  title: string;
  /** "eA" = nur erhöhtes Niveau (Abschnitte und Übungen erben) */
  level?: ContentLevel;
  /** Entwurf: Kapitel (mit allen Übungen) ist erst nach der Veröffentlichung für alle da (Verwaltung → Entwürfe, Tabelle content_published). Gesetzt in catalog.ts */
  entwurf?: true;
  sections: Section[];
}

export interface Section {
  id: string;
  /** "1.1" */
  number: string;
  title: string;
  /** Zusatz, nicht Pflicht (Kennzeichen „Extra“) */
  optional?: boolean;
  /** "eA" = nur erhöhtes Niveau (Übungen erben) */
  level?: ContentLevel;
  /** Abschnitt „Knobeln und Spielen“ (freiwillig, nur Spiele): zählt nicht für Kapitel-Kennzahlen – nur gesetzt, wenn true */
  knobeln?: boolean;
  blocks: BlockInfo[];
}

export interface BlockInfo {
  /** stabil, im ganzen Katalog eindeutig (wird gespeichert!) */
  id: string;
  /** als Handlung formuliert, z. B. „Notennamen im Violinschlüssel lesen“ */
  title: string;
  /** ein Satz, was geübt wird */
  description: string;
  /** Beschreibung je Stufe (leer = Stufe gibt es nicht) */
  levels: Partial<Record<Level, string>>;
  /** "eA" = nur erhöhtes Niveau (fehlt = gA und eA; Kapitel/Abschnitt vererben) */
  level?: ContentLevel;
  /** Entwurf: Übung ist erst nach der Veröffentlichung für alle da (siehe Chapter.entwurf) */
  entwurf?: true;
}
