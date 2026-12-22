// Protokoll einer Lückenaufgabe: jede Prüfung eines Schritts, geöffnete Hilfen, angesehenes Beispiel. Gleich in allen Fächern.
import type { GapInput, GapVerdict, Task } from "../content/types";

/** Eine abgeschickte Prüfung eines Schritts: was das Kind eingegeben hatte und wie jede Lücke bewertet wurde. */
export interface CheckLog {
  /** Eingaben je Lücke (Reihenfolge wie collectGaps) */
  inputs: GapInput[];
  /** Bewertung je Lücke */
  status: GapVerdict["status"][];
  /** ISO-Zeitstempel */
  at: string;
  /** Fehlerart je Lücke (mistakeCode: code bzw. normalisiertes Stichwort; null = kein Fehler bzw. unbekannt) */
  codes?: (string | null)[];
  /** je Lücke: falsch mit gezielter Meldung (true) bzw. nur die allgemeine „Deine … stimmt noch nicht.“ (false); fehlt bei älteren Protokollen */
  targeted?: boolean[];
  /** Stimmt, aber noch nicht fertig (z. B. nicht zusammengefasst): diese Zeile blieb stehen, das Kind rechnete in einer neuen Zeile weiter */
  newLine?: boolean;
}

export interface StepLog {
  /** alle Prüfungen in Reihenfolge – auch unvollständige und Hinweise (remark) */
  checks: CheckLog[];
  /** Tipp von Hand geöffnet (vor dem ersten Fehler) */
  hintOpened: boolean;
  /** Lösung wurde gezeigt (nach dem 2. Fehlversuch) */
  solutionShown: boolean;
  /** Erklärung „Warum?“ zu einem Fehler geöffnet */
  whyOpened?: boolean;
  /** Tipp-Stufe: 1 = Satz, 2 = auch „Noch ein Tipp“ (Bild oder zweiter Satz), 3 = dritter Satz (step.hintMore); hintOpened = hintLevel ≥ 1 */
  hintLevel?: 0 | 1 | 2 | 3;
  /** nach dem 1. Fehlversuch wurde der zweite Tipp (hintRetry) gezeigt statt S1 */
  hintRetryShown?: boolean;
}

/**
 * „So geht’s“ – ein Beispiel: das Kind hat vor dieser Aufgabe eine ähnliche Aufgabe mit Musterlösung angesehen.
 * Nur eine Marke für die Lehrkraft – ohne Wirkung auf Ergebnis und Lernstand.
 */
export interface ExampleLog {
  /** Zeitpunkt (ISO) des Ansehens */
  at: string;
  /** aufgedeckte Schritte (bei „Noch ein Beispiel“ beider Beispiele zusammen) */
  steps: number;
  /** alle Schritte der angesehenen Beispiele */
  total: number;
  /** „Alles zeigen“ benutzt */
  all?: boolean;
  /** „Noch ein Beispiel“ angesehen */
  again?: boolean;
}

/** Protokoll einer Aufgabe, wie es die Leser des Servers bekommen (server/log-compat.ts) */
export interface LueckenLog { task: Task; outcome: string; steps: StepLog[]; example?: ExampleLog; twin?: boolean }
