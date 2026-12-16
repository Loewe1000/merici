// „Fehler und Runden“ der Kinder (Mein Fortschritt): Antworten von GET /api/me/rounds, /api/me/rounds/:id und
// /api/me/mistakes/:blockId/:code. Server: kern/server/my-rounds.ts, Ansicht: kern/src/ui/lernstand/MyRounds.tsx.
import type { Level } from "../content/exercise.ts";

export type MyOutcome = "first" | "second" | "failed";

/** Regeln der Ansicht: nur Aussagen, die die Runden hergeben */
export const MY_RULES = {
  /** ein Fehler zählt als „öfter“, wenn er in so vielen Runden derselben Übung vorkam (wie bei der Lehrkraft) */
  minRounds: 2,
  /** „nicht mehr dabei“: so viele Runden danach ohne den Fehler, auf mindestens derselben Stufe … */
  cleanRounds: 2,
  /** … mit zusammen so vielen Aufgaben */
  cleanTasks: 8,
  /** Runden in der Punktreihe */
  dots: 6,
  /** „Das klappt schon“: so viele der letzten Aufgaben zählen … */
  strengthWindow: 10,
  /** … mindestens so viele müssen es sein … */
  strengthMin: 5,
  /** … und dieser Anteil sofort richtig */
  strengthShare: 0.8,
  /** gespeicherte Fehlerarten je Runde (MAX_ROUND_MISTAKES): ist die Liste voll, gilt die Runde nicht als fehlerfrei */
  roundCap: 5,
} as const;

/** eigenes Beispiel zu einem Fehler: die Aufgabe, der Schritt und die Prüfung mit den eigenen Eingaben */
export interface MyMistakeExample {
  runId: string;
  at: string;
  /** TaskLog der App (Aufgabe samt Versuchen) */
  entry: unknown;
  step: number;
  check: number;
  gap: number;
}

export interface MyMistake {
  blockId: string;
  code: string;
  /** Stichwort, wie es das Kind in der Rückmeldung gelesen hat */
  tag: string;
  rule: string | null;
  title: string;
  /** Stufe, auf der der Fehler zuletzt vorkam (für „Üben“) */
  level: Level;
  /** dran = kommt noch vor · weg = in den letzten Runden nicht mehr dabei */
  state: "dran" | "weg";
  /** letzte Runden dieser Übung auf mindestens dieser Stufe, älteste zuerst; hit = der Fehler kam vor */
  recent: { at: string; hit: boolean }[];
  /** Runden ohne den Fehler seit dem letzten Mal */
  clean: number;
  last: string;
  /** darf das Kind die Übung jetzt üben? */
  practice: boolean;
}

export interface MyStrength { blockId: string; title: string; level: Level; first: number; of: number; items: MyOutcome[] }

export interface MyRound {
  id: string;
  at: string;
  title: string;
  /** null: gemischte Runde oder Aufgabenserie */
  blockId: string | null;
  mixed: boolean;
  homework: boolean;
  items: { outcome: MyOutcome; level: Level }[];
  /** Probearbeit: nur das Ergebnis */
  probe?: { correct: number; total: number };
  /** Stichwörter der Fehler dieser Runde */
  tags: string[];
}

export interface MyRounds {
  strengths: MyStrength[];
  /** Aufgaben der letzten 4 Wochen, die sofort richtig waren */
  firstRight: number;
  /** Aufgaben der letzten 4 Wochen, die im 2. Versuch gelangen */
  selfFixed: number;
  mistakes: MyMistake[];
  /** Beispiel zum ersten Fehler mit state „dran“ (kommt gleich mit, die Karte springt nicht) */
  example: MyMistakeExample | null;
  rounds: MyRound[];
  /** alle Runden im gespeicherten Zeitraum (rounds ist begrenzt) */
  total: number;
}
