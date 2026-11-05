// Stand eines Kindes in einem Kurs-Level – die Regeln für Lehrkraft-Ansichten (Lernstand „Kurse“, Übersicht, Dashboard,
// MCP, Hausaufgaben). Reine Rechnung ohne Datenbank; Server und Oberfläche benutzen dieselbe Datei.
//
// Zustände eines Levels (nur für die aktuelle Fassung des Levels; Stand einer älteren Fassung zählt nicht):
//   geloest   Level gelöst (course_progress.completed_at gesetzt, Fassung passt)
//   haengt    nicht gelöst UND eine der beiden Hängt-Regeln trifft zu (unten)
//   begonnen  nicht gelöst, aber es gibt mindestens eine Abgabe oder einen gespeicherten Entwurf
//   none      nichts davon
// „Hängt“-Regeln (Absicht: ein Kind, das jetzt Hilfe braucht – nicht jedes, das einmal danebenlag):
//   1. viele Fehlversuche: mindestens STUCK_ATTEMPTS (5) Abgaben, noch nicht gelöst
//   2. hohe Tippstufe: mindestens STUCK_HINT_MIN_ATTEMPTS (2) Abgaben UND der höchste benutzte Tipp ist die Stufe
//      STUCK_HINT_LEVEL (3) – bei Leveln mit weniger Tipps ihr letzter Tipp –, noch nicht gelöst
// Für Hinweise auf Startseiten („Jetzt wichtig“) zählt „hängt“ nur, wenn die letzte Abgabe nicht länger als
// STUCK_RECENT_DAYS (14) Tage zurückliegt – wer seit Wochen nichts mehr tut, hängt nicht, sondern ruht.

export const STUCK_ATTEMPTS = 5;
export const STUCK_HINT_LEVEL = 3;
export const STUCK_HINT_MIN_ATTEMPTS = 2;
export const STUCK_RECENT_DAYS = 14;

export type LevelState = "none" | "begonnen" | "haengt" | "geloest";

export interface LevelStandInput {
  /** gelöst in der aktuellen Fassung */
  completed: boolean;
  /** Abgaben in der aktuellen Fassung */
  attempts: number;
  /** höchste benutzte Tippstufe */
  hintLevelMax: number;
  /** es gibt einen Entwurf der aktuellen Fassung */
  hasDraft: boolean;
  /** Anzahl Tipps des Levels (fehlt = 3) */
  tipCount?: number;
}

/** Hängt das Kind (ohne Blick auf die Zeit)? */
export function isStuck(input: LevelStandInput): boolean {
  if (input.completed) return false;
  if (input.attempts >= STUCK_ATTEMPTS) return true;
  const tips = input.tipCount ?? 3;
  const needed = Math.min(STUCK_HINT_LEVEL, tips);
  return tips > 0 && input.attempts >= STUCK_HINT_MIN_ATTEMPTS && input.hintLevelMax >= needed;
}

export function levelState(input: LevelStandInput): LevelState {
  if (input.completed) return "geloest";
  if (isStuck(input)) return "haengt";
  if (input.attempts > 0 || input.hasDraft) return "begonnen";
  return "none";
}

/** Liegt die letzte Abgabe so kurz zurück, dass „hängt“ noch aktuell ist? */
export function isRecent(lastAt: string | null | undefined, now: Date = new Date()): boolean {
  if (!lastAt) return false;
  return now.getTime() - new Date(lastAt).getTime() <= STUCK_RECENT_DAYS * 24 * 60 * 60 * 1000;
}

// ---------------------------------------------------------------------------
// Hausaufgabe aus Kurs-Leveln: Stand je Kind

/**
 * Stand eines Kindes bei einer Level-Hausaufgabe:
 *   ontime    alle Level gelöst, das letzte bis zum Termin (oder ohne Termin)
 *   late      alle Level gelöst, aber nach dem Termin
 *   missed    Termin vorbei, noch nicht alles gelöst („versäumt“)
 *   started   etwas gelöst, angefangen oder ein Entwurf da, Termin noch nicht vorbei
 *   open      noch nichts, Termin noch nicht vorbei (oder ohne Termin)
 */
export type HomeworkState = "ontime" | "late" | "missed" | "started" | "open";

export function homeworkState(input: { total: number; solved: number; started: boolean; doneDay: string | null; dueDate: string | null; today: string }): HomeworkState {
  const { total, solved, dueDate, today } = input;
  if (total > 0 && solved >= total) {
    // doneDay = Kalendertag (Ortszeit) des zuletzt gelösten Levels, verglichen mit dem Termin
    const day = input.doneDay ?? today;
    return dueDate && day > dueDate ? "late" : "ontime";
  }
  if (dueDate && dueDate < today) return "missed";
  return solved > 0 || input.started ? "started" : "open";
}

export const HOMEWORK_STATE_LABEL: Record<HomeworkState, string> = {
  ontime: "pünktlich erledigt",
  late: "verspätet erledigt",
  missed: "versäumt",
  started: "angefangen",
  open: "offen",
};
