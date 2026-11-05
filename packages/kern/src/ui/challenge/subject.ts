// Challenges und Klasse gegen Klasse, Oberfläche: Schnittstelle zum Fach der App (Weiche `@app/src/ui/challenge.app`).
// Themen für „Wer ist zuerst sicher“ kommen aus dem Katalog der App; ohne `duelTopics` blendet die Oberfläche diese Art aus
// (der Server lehnt sie dann ebenfalls ab, siehe server/challenge/subject.ts).
import type { DuelTopic } from "../../shared/duel-types";

export interface DuelTopicOption {
  /** eindeutig innerhalb eines Buchs */
  value: string;
  label: string;
  topic: DuelTopic;
}

export interface DuelTopics {
  /** Auswahl „Buch“ (Mathe/Physik: Jahrgang, Informatik: Bereich) */
  books: { value: string; label: string }[];
  /** welches Buch zu einer Klasse passt (Jahrgang der Klasse); undefined = erstes */
  defaultBook(classGrade: number | null): string | undefined;
  /** Jahrgang eines Buchs (Apps mit Jahrgängen; sonst weglassen): damit bietet der Duell-Dialog nur Themen an, die zu allen Klassen passen */
  gradeOfBook?(book: string): number | null;
  /** ganze Kapitel und einzelne Abschnitte eines Buchs (ohne „Knobeln“) */
  topicsOf(book: string): DuelTopicOption[];
}

export interface ChallengeUi {
  /** null = die Art „Wer ist zuerst sicher“ gibt es in dieser App nicht */
  duelTopics: DuelTopics | null;
  /** Regel in zwei Sätzen auf der Team-Seite der Kinder */
  rule: string;
  /** Satz auf der Duell-Karte „Wer übt mehr“ */
  duelPracticeNote: string;
  /** Satz in der Lehrkraft-Ansicht beim Anlegen: was zählt */
  duelPracticeHint: string;
}
