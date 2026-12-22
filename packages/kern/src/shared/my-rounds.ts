// „Stärken und Fehler“ der Kinder (Mein Fortschritt): Antworten von GET /api/me/rounds, /api/me/rounds/:id,
// /api/me/mistakes/:blockId/:code und /api/me/topics (Reiter „Für die Arbeit“). Server: kern/server/my-rounds.ts, Ansicht: kern/src/ui/lernstand/MyRounds.tsx.
import type { Level } from "../content/exercise.ts";

export type MyOutcome = "first" | "second" | "failed";

/** Regeln der Ansicht: nur Aussagen, die die Runden hergeben */
export const MY_RULES = {
  /** ein Fehler zählt als „öfter“, wenn er in so vielen Runden derselben Übung vorkam (wie bei der Lehrkraft) */
  minRounds: 2,
  /** „geschafft“: so viele Runden danach ohne den Fehler, auf mindestens derselben Stufe … */
  cleanRounds: 2,
  /** … mit je mindestens so vielen Aufgaben dieser Übung (kürzere Runden zählen nicht mit) */
  cleanTasks: 3,
  /** Runden in der Punktreihe */
  dots: 6,
  /** „Das klappt schon“: so viele der letzten Aufgaben zählen … */
  strengthWindow: 10,
  /** … mindestens so viele müssen es sein … */
  strengthMin: 5,
  /** … und dieser Anteil sofort richtig */
  strengthShare: 0.8,
  /** gespeicherte Fehlerarten je Runde (MAX_ROUND_MISTAKES): ist die Liste voll, sagt die Runde nichts über fehlende Fehler */
  roundCap: 5,
  /** „Runde für heute“: Auffrischen ab so vielen Tagen ohne Übung */
  refreshDays: 14,
} as const;

/** Titel der gespeicherten „Runde für heute“ (der Server nimmt ihn als festen Titel einer gemischten Runde an) */
export const TODAY_ROUND_TITLE = "Runde für heute";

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
  /** eigene falsche Antwort vom letzten Mal, wenn sie sich als kurzer Text zeigen lässt (nur bei den ersten Fehlern) */
  answer?: { text: string; at: string };
}

/** Teil der „Runde für heute“: fehler = daran arbeitest du · auffrischen = saß schon, länger nicht geübt · weiter = angefangen */
export interface TodayPart { blockId: string; title: string; level: Level; count: number; why: "fehler" | "auffrischen" | "weiter" }
/** Vorschlag aus den eigenen Runden; done = heute schon eine solche Runde geübt */
export interface TodayRound { parts: TodayPart[]; done: boolean }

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
  /** null: gerade nichts vorzuschlagen */
  today: TodayRound | null;
  rounds: MyRound[];
  /** alle Runden im gespeicherten Zeitraum (rounds ist begrenzt) */
  total: number;
}

/** Reiter „Für die Arbeit“: eigener Stand je geübter Übung und die eigenen Fehler (auch solche aus nur einer Runde) */
export interface MyTopics {
  blocks: Record<string, { status: "sicher" | "weg" | "hilfe" | "offen"; last: string; level: Level }>;
  mistakes: MyMistake[];
}
