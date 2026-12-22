// Fehler-Auswertung (anonym, über alle Runden; server/fehler.ts): Filter und Ergebnis.
import type { GapInput, GapVerdict, Level, Task } from "../content/types";

/** Filter der Fehler-Auswertung (alle optional) */
export interface InputErrorFilter {
  /** Jahrgang (13 = 12) */
  grade?: number;
  /** Kapitelnummer (nur zusammen mit grade) */
  chapter?: string;
  /** genau eine Übung */
  blockId?: string;
  /** Suche im Titel bzw. in der ID der Übung */
  q?: string;
  level?: Level;
  /** JJJJ-MM-TT, einschließlich */
  from?: string;
  to?: string;
  /** Fehlerart (mistakeCode) */
  code?: string;
  /** nur falsche Eingaben ohne gezielte Rückmeldung */
  uncaught?: boolean;
  /** Gruppen mit mindestens so vielen Fällen */
  minCount?: number;
  page?: number;
  pageSize?: number;
}

/** Eine Gruppe gleicher falscher Eingaben: Übung, Stufe, Schritt, Lücke, Eingabe (und Fehlerart) */
export interface InputErrorGroup {
  /** stabiler Schlüssel der Gruppe (für Listen) */
  id: string;
  blockId: string;
  blockTitle: string;
  /** Jahrgang des Buchs (0 = unbekannte Übung) */
  grade: number;
  chapter: string;
  level: Level;
  /** Schritt (0-basiert) und Zahl der Schritte der Beispielaufgabe */
  step: number;
  steps: number;
  /** Lücke (0-basiert, Reihenfolge wie collectGaps) */
  gap: number;
  count: number;
  firstAt: string;
  lastAt: string;
  /** gezielte Rückmeldung (true) oder nur „Deine … stimmt noch nicht.“ (false) */
  caught: boolean;
  code: string | null;
  /** angezeigte Fassung der Rechenverfahren (Task.verfahren, z. B. "sub=ae"); fehlt = ohne Fassung bzw. alte Runde */
  variant?: string;
  /** Stichwort der Fehlerart (falls vorhanden) */
  tag: string | null;
  /** Rückmeldung, die das Kind bekam (aus der Beispielaufgabe nachgeprüft) */
  message: string;
  /** Eingabe als kurzer Text; null = nicht darstellbar (z. B. Wörter in einem Termfeld) */
  inputText: string | null;
  /** eine Beispielaufgabe, so wie das Kind sie gesehen hat, mit der Prüfung (Eingaben aller Lücken des Schritts) */
  example: { task: Task; inputs: GapInput[]; status: GapVerdict["status"][] } | null;
}

export interface InputErrorList {
  groups: InputErrorGroup[];
  /** Gruppen insgesamt (für die Seitenzahl) */
  total: number;
  page: number;
  pageSize: number;
  /** falsche Eingaben (Fälle) insgesamt bzw. davon nicht abgefangen – mit den Filtern ohne „nur nicht abgefangene“ und Mindestzahl */
  events: number;
  uncaughtEvents: number;
  /** häufigste Fehlerarten (für den Filter) */
  codes: { code: string; count: number }[];
  /** ältere Runden werden noch ausgewertet (erneut laden) */
  pending?: boolean;
}
