// Vertrag für den Testmodus (intern „exam“, in der App „Test“; nicht „Prüfung“, das ist die Qualitätsprüfung der Aufgaben).
// Ablauf und Regeln: docs/TEST-MODUS.md. Änderungen hier immer auf Server- und Client-Seite nachziehen.
//
// Kurz: Die Lehrkraft macht aus einer Aufgabenserie einen Test für eine Klasse (Momentaufnahme der Aufgaben + Punkte).
// Sie startet ihn live (optional mit Startcode). Jedes Kind bekommt beim Start seinen Aufgabensatz (gleiche Form, eigene
// Werte, oder für alle gleich), bearbeitet ihn ohne Rückmeldung, die Antworten werden laufend gespeichert, am Ende
// „Abgeben“. Solange ein Kind einen offenen Versuch hat, zeigt Merici nur den Test (Server antwortet sonst 423 exam-active).
// Nach dem Beenden korrigiert die Lehrkraft nach (Vorschläge, Teilpunkte) und gibt die Ergebnisse frei; erst dann sieht
// das Kind seine Prozentzahl und welche Aufgaben stimmten. Download als CSV.

import type { CheckLog } from "./api-types";
import type { Level, Task } from "../content/types";

/** geplant = angelegt, Kinder sehen nichts; offen = läuft, Kinder können starten; beendet = keine Abgaben mehr (offene Versuche werden abgegeben); freigegeben = Kinder sehen ihr Ergebnis */
export type ExamState = "planned" | "open" | "closed" | "released";

export interface ExamSettings {
  /** true = jedes Kind eigene Werte bei gleicher Form (Standard); false = alle bekommen genau die Aufgaben der Lehrkraft */
  variants: boolean;
  /** true = Kind darf zwischen den Aufgaben vor- und zurückspringen und Antworten bis zur Abgabe ändern (Standard); false = nur vorwärts */
  navigation: boolean;
  /** true = Kinder müssen den Startcode eingeben (Code steht auf der Steuerseite der Lehrkraft, z. B. am Beamer) */
  startCode: boolean;
  /** Bearbeitungszeit in Minuten ab dem eigenen Start; null = ohne Zeitbegrenzung (Ende durch die Lehrkraft) */
  minutes: number | null;
}

// Startcode standardmäßig aus: die Lehrkraft ist dabei und startet den Test selbst; der Code ist eine Option für den Fall,
// dass Kinder außerhalb des Raums (zu Hause angemeldet) nicht mitschreiben sollen.
export const DEFAULT_EXAM_SETTINGS: ExamSettings = { variants: true, navigation: true, startCode: false, minutes: null };

/** Eine Aufgabe des Tests (Momentaufnahme beim Anlegen) */
export interface ExamItem {
  blockId: string;
  level: Level;
  /** Aufgabe der Lehrkraft: Vorlage für die Form (bei variants) bzw. genau diese Aufgabe (ohne variants) */
  task: Task;
  /** Punkte der Aufgabe; Standard = Anzahl der Schritte (task.steps.length) */
  points: number;
  /** Strukturschlüssel der Vorlage (formKey); fehlt = Aufgabe wird nicht variiert (für alle gleich) */
  form?: string;
}

/** Test, wie die Lehrkraft ihn sieht */
export interface Exam {
  id: string;
  classId: string;
  /** Aufgabenserie, aus der der Test angelegt wurde (zum Nachschlagen; der Test selbst nutzt items) */
  worksheetId: string | null;
  title: string;
  settings: ExamSettings;
  items: ExamItem[];
  state: ExamState;
  /** vierstelliger Startcode (nur Lehrkraft; nur wenn settings.startCode) */
  code?: string;
  createdAt: string;
  openedAt: string | null;
  closedAt: string | null;
  releasedAt: string | null;
}

/** POST /api/exams: Test aus einer Aufgabenserie anlegen (Zustand „planned“) */
export interface NewExam {
  classId: string;
  worksheetId: string;
  title?: string;
  settings: ExamSettings;
  /** Punkte je Aufgabe (Index wie die Serie); fehlt = Anzahl der Schritte */
  points?: number[];
}

/** Eingaben eines Kindes zu einer Aufgabe: je Schritt die (stille) Prüfung der letzten Eingabe; null = Schritt noch leer */
export interface ExamAnswer {
  steps: (CheckLog | null)[];
  /** zuletzt geändert (ISO) */
  at: string;
}

/** Automatische Wertung einer Aufgabe (Server, aus den CheckLogs) */
export interface ExamAutoScore {
  /** erreichte Punkte (Viertel), höchstens item.points */
  points: number;
  /** je Schritt erreichter Anteil 0…1 (Felder gleich gewichtet; derselbe Fehlercode in mehreren Feldern zählt einmal) */
  steps: number[];
  /** Hinweise für die Nachkorrektur, z. B. { kind: "same-mistake", code: "stw.shift-left", fields: 3 } */
  flags: ExamFlag[];
}

export type ExamFlag =
  | { kind: "same-mistake"; step: number; code: string; fields: number }
  | { kind: "empty"; step: number };

/** Entscheidung der Lehrkraft für eine Aufgabe eines Kindes */
export interface ExamOverride {
  points: number;
  note?: string;
}

/** Versuch eines Kindes (Lehrkraft-Sicht, Nachkorrektur) */
export interface ExamAttempt {
  studentId: string;
  startedAt: string;
  submittedAt: string | null;
  /** Aufgaben, die das Kind bekommen hat (Index wie exam.items) */
  tasks: Task[];
  answers: (ExamAnswer | null)[];
  auto: ExamAutoScore[];
  overrides: (ExamOverride | null)[];
  /** Summe (Override vor Auto) und Prozent (ganzzahlig gerundet) */
  points: number;
  maxPoints: number;
  percent: number;
  /** Lehrkraft hat diesen Versuch durchgesehen (für „23 von 30 geprüft“) */
  reviewed: boolean;
}

/** GET /api/exams/:id (Lehrkraft): Test, Klasse, Versuche */
export interface ExamOverview {
  exam: Exam;
  students: { id: string; name: string }[];
  attempts: ExamAttempt[];
}

// ---------------------------------------------------------------------------
// Kind

/** GET /api/my-exams: Tests der eigenen Klassen, die offen sind oder deren Ergebnis freigegeben ist (Startseite) */
export interface StudentExamCard {
  id: string;
  title: string;
  classId: string;
  state: ExamState;
  /** eigener Versuch: none = noch nicht gestartet */
  attempt: "none" | "running" | "submitted";
  needsCode: boolean;
  count: number;
  minutes: number | null;
  /** nur bei state "released" und abgegebenem Versuch */
  result?: { points: number; maxPoints: number; percent: number };
}

/** POST /api/exams/:id/start { code? } bzw. GET /api/exams/:id/run: laufender Versuch des Kindes */
export interface StudentExamRun {
  id: string;
  title: string;
  settings: Pick<ExamSettings, "navigation" | "minutes">;
  tasks: Task[];
  answers: (ExamAnswer | null)[];
  startedAt: string;
  /** Ende der Bearbeitungszeit (ISO, Server-Zeit) oder null */
  deadline: string | null;
  /** Server-Zeit jetzt (ISO), damit der Client die Restzeit ohne eigene Uhr berechnet */
  now: string;
}

/** PUT /api/exams/:id/answer: eine Aufgabe speichern (laufend, idempotent) */
export interface ExamAnswerSave {
  index: number;
  answer: ExamAnswer;
}

/** GET /api/exams/:id/result (Kind, nur nach Freigabe) */
export interface StudentExamResult {
  id: string;
  title: string;
  points: number;
  maxPoints: number;
  percent: number;
  items: { task: Task; answer: ExamAnswer | null; points: number; maxPoints: number; note?: string }[];
}

/** Antwort 423 auf alle anderen API-Aufrufe, solange das Kind einen offenen Versuch hat */
export interface ExamActiveError {
  error: string;
  code: "exam-active";
  examId: string;
}

/*
 * Endpunkte (server/exams.ts):
 *   Lehrkraft
 *   POST   /api/exams                    NewExam → Exam
 *   GET    /api/classes/:id/exams        → Exam[] (für „Ausgeteilt“)
 *   GET    /api/exams/:id                → ExamOverview
 *   POST   /api/exams/:id/open           → Exam   (planned → open; erzeugt den Code)
 *   POST   /api/exams/:id/close          → Exam   (open → closed; offene Versuche gelten als abgegeben)
 *   POST   /api/exams/:id/release        → Exam   (closed → released)
 *   PUT    /api/exams/:id/attempts/:studentId/override { index, override: ExamOverride | null } → ExamAttempt
 *   PUT    /api/exams/:id/attempts/:studentId/reviewed { reviewed } → ExamAttempt
 *   POST   /api/exams/:id/attempts/:studentId/reset   → { ok }  (Versuch löschen, z. B. Akku leer vor dem Start / Nachschreiben)
 *   DELETE /api/exams/:id                → { ok }
 *   GET    /api/exams/:id/export.csv     → CSV (Kind; Punkte je Aufgabe; Summe; Prozent)
 *   Kind
 *   GET    /api/my-exams                 → StudentExamCard[]
 *   POST   /api/exams/:id/start { code? } → StudentExamRun (legt Versuch an bzw. gibt den laufenden zurück)
 *   GET    /api/exams/:id/run            → StudentExamRun
 *   PUT    /api/exams/:id/answer         ExamAnswerSave → { ok, at }
 *   POST   /api/exams/:id/submit         → { ok }
 *   GET    /api/exams/:id/result         → StudentExamResult (nur released)
 */
