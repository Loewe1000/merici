// Was eine Runde des Lücken-Players von außen braucht: Quelle der Aufgaben, Rundenergebnis, Serienteile, Pausen-Stand.
import { type Adjustment, type LevelSuggestion, type Outcome, type RoundMistake } from "@app/src/content";
import { type GapInput, type Level, type Task } from "../content/types";
import type { ExampleLog, StepLog } from "../shared/logs";
import type { PlayerSnapshot as PlayerSnapshotV2 } from "@schule/kern/src/ui/player/types";

export interface RoundSource {
  readonly count: number;
  next(): { task: Task; adjustment: Adjustment; index: number } | null;
  /** Ergebnis eintragen; liefert ggf. einen Vorschlag, die Stufe zu wechseln */
  record(outcome: Outcome): LevelSuggestion;
  /** Stufe ab der nächsten Aufgabe (nur nach Zustimmung des Kindes); fehlt bei Quellen ohne Stufen */
  setLevel?(level: Level): void;
  /** ähnliche Aufgabe nach einem Lösungsweg (gleiche Übung und Stufe, zählt nicht); fehlt = keine */
  twin?(level: Level, blockId: string): Task | null;
  /** Aufgaben dieser Runde bisher (Schlüssel) – das „So geht’s“-Beispiel nimmt keine davon; fehlt = kein Beispiel (feste Listen) */
  askedKeys?(): string[];
  /** Runde ohne feste Länge (Ende, wenn ein Ziel erreicht ist, höchstens `count`); nur Merici */
  readonly openEnd?: boolean;
  /** nur bei openEnd: Runde nach der letzten eingetragenen Aufgabe zu Ende */
  readonly finished?: boolean;
}

export class FixedTaskSource implements RoundSource {
  private index = 0;
  readonly outcomes: Outcome[] = [];
  constructor(private readonly tasks: Task[]) {}
  get count() { return this.tasks.length; }
  next() {
    const task = this.tasks[this.index];
    return task ? { task, adjustment: null, index: this.index } : null;
  }
  record(outcome: Outcome) { this.outcomes.push(outcome); this.index++; return null; }
}

/** Was eine Runde ergeben hat (für das Rundenende und das Speichern) */
export interface RoundRecord {
  /** je gezählter Aufgabe, in Reihenfolge */
  outcomes: Outcome[];
  levels: Level[];
  /** ähnliche Aufgaben nach einem Lösungsweg (zählen nicht) */
  twins: Outcome[];
  /** Fehlerarten (1. und 2. Versuch), häufigste zuerst */
  mistakes: RoundMistake[];
  /** Schritte, die das Kind selbst verbessert hat, obwohl die Aufgabe insgesamt nicht gelöst war */
  fixedSteps: number;
}

/** Teil einer Aufgabenserie (Zwischenüberschrift): ab Aufgabe `at`, `count` Aufgaben */
export interface SeriesPart { at: number; count: number; title: string }

/** Teile einer Runde werden gezählt („Teil 1 von 2“) – keine Buchstaben, die sich mit „von 2“ beißen */
export const partLetter = (index: number) => String(index + 1);

/**
 * Stelle einer Runde für „nur vorwärts“ (Server): Aufgabe (0-basiert), Phase (0 Aufgabe, 1 fertig, 2 ähnliche Aufgabe,
 * 3 ähnliche fertig), Fingerabdruck der gezeigten Aufgabe, Schritt und Fehlversuche.
 */
export interface PausePos { index: number; phase: number; key: string; step: number; tries: number }

/** Zustand des Players zum Pausieren (JSON-tauglich) – alles, was die Stelle ausmacht */
export interface PlayerSnapshotV1 {
  v: 1;
  current: { task: Task; adjustment: Adjustment; index: number; twin?: boolean };
  cardsSeen: number;
  stepIdx: number;
  runs: unknown[];
  hintLevel: 0 | 1 | 2 | 3;
  marks: { outcomes: Outcome[]; twins: Record<number, Outcome> };
  record: { outcomes: Outcome[]; levels: Level[]; twins: Outcome[]; mistakes: RoundMistake[]; fixedSteps: number };
  suggested: { harder: boolean; easier: boolean };
  suggestion: LevelSuggestion;
  pendingEasier: LevelSuggestion;
  pendingLevel: Level | null;
  recorded: string | null;
  log: { key: string; steps: StepLog[]; example?: ExampleLog };
}

/**
 * Gesicherter Zustand einer Runde: Version 1 (Lücken-Player, flach) oder Version 2 (Rahmen des Kerns, Lückenzustand in `view.state`).
 * Der Server liest beide (server/paused.ts pausePosOf); ineinander umwandeln: ui/snapshotCompat.ts.
 */
export type PlayerSnapshot = PlayerSnapshotV1 | PlayerSnapshotV2;
export type { PlayerSnapshotV2 };

/** Pausieren einer Runde (nur angemeldete Kinder): sichern, fortsetzen, „Später weitermachen“ / „Runde verwerfen“ */
export interface RoundPause<S = PlayerSnapshot> {
  /** gesicherter Stand (Fortsetzen); null = neue Runde */
  resume?: S | null;
  /** Eingaben der laufenden Aufgabe beim Pausieren */
  draft?: GapInput[] | null;
  /** nach jeder Änderung an der Stelle (Prüfen, Schritt, Aufgabe, Tipp, Vorschlag) */
  save: (snapshot: S, pos: PausePos) => void;
  /** Eingaben der laufenden Aufgabe (beim Tippen verzögert; leaving = Seite wird verlassen) */
  draftInputs: (inputs: GapInput[], pos: PausePos, leaving: boolean) => void;
  /** „Später weitermachen“ (der aktuelle Stand samt Eingaben) */
  onPause: (snapshot: S, pos: PausePos) => void;
  /** „Runde löschen“ (nach Rückfrage) */
  onDiscard: () => void;
  /** Runde beginnt (bzw. wird fortgesetzt): wieder sichern */
  begin: () => void;
  /** der Server ist weiter (anderes Fenster): Meldung abonnieren; liefert das Abbestellen */
  watchStale: (onStale: () => void) => () => void;
  /** wartet, bis Stand und Eingaben beim Server sind (kurz begrenzt): für das Abmelden */
  gesendet?: () => Promise<void>;
  /** Hausaufgabe („Die Hausaufgabe bleibt offen.“) */
  homework?: boolean;
  /** Server hat den Stand bestätigt? (Ohne Angabe: ja) */
  isSaved?: () => boolean;
  /** Änderungen von isSaved abonnieren; liefert das Abbestellen */
  watchSaved?: (listener: () => void) => () => void;
}

/** Zwischenkarte vor einer Aufgabe (Aufgabenserie): Überschrift („Teil 2: Zahlenstrahl“) oder Hinweis */
export interface RoundCard {
  kind: "head" | "note";
  text: string;
}
