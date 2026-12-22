// Verträge des Aufgaben-Rahmens (Rundenkarten kern/ui/player): Quelle der Aufgaben, Rundenergebnis, Pausen-Stand (PlayerSnapshot v2),
// Ansicht einer Aufgabe (ExerciseViewProps) und was der Rahmen der Ansicht mitgibt (ExerciseHost, DockSpec).
// Alles fachunabhängig: die Aufgabe ist eine Kern-Aufgabe (Task), ihre Nutzlast kennt nur die registrierte Ansicht.
import type { ReactNode, Ref } from "react";
import type { ExerciseOutcome, Level, Task } from "../../content/exercise";

export type Outcome = ExerciseOutcome;
export type { Level, Task };
export type Adjustment = "easier" | "harder" | null;
/** text = eigene Frage und Knöpfe (z. B. „Weiter auf mittel?“ in der Runde „bis ich sicher bin“); die Quelle drosselt solche Fragen selbst */
export type LevelSuggestion = { direction: "harder" | "easier"; level: Level; text?: { question: string; yes: string; no: string } } | null;

/** Fehlerart einer Runde (Zusammenfassung ohne Eingaben): Code, Stichwort, Regel, wie oft, davon selbst verbessert */
export interface RoundMistake {
  code: string;
  tag: string;
  rule?: string;
  n: number;
  fixed: number;
}

/** Ein Fehler, den die Ansicht erkannt hat (für „Darauf achten“ und die Fehlerarten der Lehrkraft) */
export interface ExerciseMistake {
  /** stabiler Code der Fehlvorstellung, z. B. "morse.dot-dash" */
  code: string;
  /** Stichwort, 1–3 Wörter */
  tag: string;
  /** die Regel in einem Satz (optional) */
  rule?: string;
  /** selbst verbessert? Fehlt es, gilt: die Aufgabe gelang im 2. Versuch (Ansichten mit mehreren Schritten sagen es je Schritt) */
  fixed?: boolean;
}

// ---------------------------------------------------------------------------
// Runde

/** Quelle der Aufgaben einer Runde: Stufe wählt das Kind, Vorschläge „schwerer?“/„leichter?“, oder feste Liste (Vorschau). T = Form der Aufgabe (Mathe, Physik: gespeicherte Form aus packages/luecken) */
export interface RoundSource<T = Task> {
  readonly count: number;
  next(): { task: T; adjustment: Adjustment; index: number } | null;
  /** Ergebnis eintragen; liefert ggf. einen Vorschlag, die Stufe zu wechseln */
  record(outcome: Outcome): LevelSuggestion;
  /** Stufe ab der nächsten Aufgabe (nur nach Zustimmung des Kindes); fehlt bei Quellen ohne Stufen */
  setLevel?(level: Level): void;
  /** ähnliche Aufgabe nach einem nicht geschafften Lösungsweg (gleiche Übung und Stufe, zählt nicht); fehlt = keine */
  twin?(level: Level, blockId: string): T | null;
  /** Aufgaben dieser Runde bisher (Schlüssel) – das „So geht’s“-Beispiel nimmt keine davon; fehlt = kein Beispiel (feste Listen) */
  askedKeys?(): string[];
  /** Runde ohne feste Länge (Ende, wenn ein Ziel erreicht ist, höchstens `count`): kein „von N“, keine Punkte je Aufgabe */
  readonly openEnd?: boolean;
  /** nur bei openEnd: die Runde ist nach der letzten eingetragenen Aufgabe zu Ende (Ziel erreicht oder Obergrenze) */
  readonly finished?: boolean;
}

export class FixedTaskSource<T = Task> implements RoundSource<T> {
  private index = 0;
  readonly outcomes: Outcome[] = [];
  constructor(private readonly tasks: T[]) {}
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

/** Zwischenkarte vor einer Aufgabe (Aufgabenserie): Überschrift („Teil 2: Zahlenstrahl“) oder Hinweis */
export interface RoundCard {
  kind: "head" | "note";
  text: string;
}

/** Protokoll einer fertigen (gezählten) Aufgabe, so wie der Rahmen es meldet; die Anwendung macht daraus ihre Speicherform */
export interface FrameLog {
  task: Task;
  outcome: Outcome;
  /** was die Ansicht bei onResult mitgegeben hat */
  log?: unknown;
}

// ---------------------------------------------------------------------------
// Pausieren

/**
 * Stelle einer Runde für „nur vorwärts“ (Server): Aufgabe (0-basiert), Phase (0 Aufgabe offen, 1 fertig, 2 ähnliche Aufgabe,
 * 3 ähnliche fertig), Fingerabdruck der gezeigten Aufgabe; Schritt und Fehlversuche meldet die Ansicht (sonst 0).
 */
export interface PausePos { index: number; phase: number; key: string; step: number; tries: number }

/** Zustand des Rahmens zum Pausieren (JSON-tauglich) – alles, was die Stelle ausmacht. Version 2; Version 1 war der Lücken-Player. */
export interface PlayerSnapshot {
  v: 2;
  current: { task: Task; adjustment: Adjustment; index: number; twin?: boolean };
  cardsSeen: number;
  /** Ergebnis der laufenden Aufgabe (null = noch offen) */
  result: { outcome: Outcome; log?: unknown } | null;
  marks: { outcomes: Outcome[]; twins?: Record<number, Outcome> };
  record: { outcomes: Outcome[]; levels: Level[]; mistakes: RoundMistake[]; twins?: Outcome[]; fixedSteps?: number };
  suggested: { harder: boolean; easier: boolean };
  suggestion: LevelSuggestion;
  pendingEasier: LevelSuggestion;
  pendingLevel: Level | null;
  recorded: string | null;
  /** Schlüssel der zuletzt gemeldeten Aufgabe; das Protokoll steht in `result.log` */
  log: { key: string; log?: unknown };
  /** Zustand der Ansicht der laufenden Aufgabe (nur Ansichten, die ihn melden: Lücken) und ihre Stelle darin */
  view?: { state: unknown; pos: { step: number; tries: number } };
}

/** Pausieren einer Runde (nur angemeldete Kinder): sichern, fortsetzen, „Später weitermachen“ / „Runde verwerfen“ */
export interface RoundPause<S = PlayerSnapshot> {
  /** gesicherter Stand (Fortsetzen); null = neue Runde */
  resume?: S | null;
  /** Eingaben der laufenden Aufgabe beim Pausieren (Entwurf der Ansicht) */
  draft?: unknown;
  /** nach jeder Änderung an der Stelle (Ergebnis, Aufgabe, Vorschlag, Schritt) */
  save: (snapshot: S, pos: PausePos) => void;
  /** Entwurf der laufenden Aufgabe (beim Tippen verzögert; leaving = Seite wird verlassen) */
  draftInputs: (draft: unknown, pos: PausePos, leaving: boolean) => void;
  /** „Später weitermachen“ (der aktuelle Stand samt Entwurf) */
  onPause: (snapshot: S, pos: PausePos) => void;
  /** „Runde löschen“ (nach Rückfrage) */
  onDiscard: () => void;
  /** Runde beginnt (bzw. wird fortgesetzt): wieder sichern */
  begin: () => void;
  /** der Server ist weiter (anderes Fenster): Meldung abonnieren; liefert das Abbestellen */
  watchStale: (onStale: () => void) => () => void;
  /** wartet, bis Stand und Entwurf beim Server sind (kurz begrenzt): für das Abmelden */
  gesendet?: () => Promise<void>;
  /** Hausaufgabe („Die Hausaufgabe bleibt offen.“) */
  homework?: boolean;
  /** Server hat den Stand bestätigt? (Ohne Angabe: ja) */
  isSaved?: () => boolean;
  /** Änderungen von isSaved abonnieren; liefert das Abbestellen */
  watchSaved?: (listener: () => void) => () => void;
}

// ---------------------------------------------------------------------------
// Ansicht einer Aufgabe

/**
 * - "play": das Kind löst die Aufgabe.
 * - "preview": Vorschau für die Lehrkräfte (Probieren möglich, nichts wird gespeichert, kein Melden).
 * - "review": gespeicherter Lauf (`log`) wird nur gelesen, mit Musterlösung; onResult wird nicht aufgerufen.
 */
export type ExerciseMode = "play" | "preview" | "review";

/**
 * Was der Aufgaben-Bereich unten (`<aside class="player-dock">`) zeigt. Die Ansicht setzt ihn über `host.setDock`
 * (Store, kein State des Rahmens: Tippen löst keinen Neuaufbau des Rahmens aus). Nach dem Ergebnis übernimmt der
 * Rahmen den Hauptknopf (Weiter / Ähnliche probieren / Stufenfrage); `pad` und `status` bleiben stehen.
 */
export interface DockSpec {
  /** Eingabebereich über der Leiste (Tastenfelder); direkte Kinder des Bereichs */
  pad?: ReactNode;
  /** Rückmeldungszeile links in der Leiste (Standard: leere Statuszeile) */
  status?: ReactNode;
  /** Hauptknopf der Ansicht, solange noch kein Ergebnis da ist (z. B. „Prüfen“, „Nächster Schritt“); null = keiner (der Knopf sitzt im Tastenfeld) */
  primary?: { label: string; onClick: () => void; ariaDisabled?: boolean; ref?: Ref<HTMLButtonElement> } | null;
  /** Tastenfeld da: `.player` bekommt `with-pad` */
  withPad?: boolean;
  /** Tastenfeld schwebt: `.player` bekommt `pad-floating` */
  floating?: boolean;
  /** Beschriftung des Bereichs (Standard „Weiter“) */
  ariaLabel?: string;
  /** Aufgabe wartet auf Eingabe (Attribut data-wartet; Standard: kein Ergebnis und keine Ansicht mit eigenem Dock) */
  waiting?: boolean;
}

/** Was der Rahmen der Ansicht einer Aufgabe mitgibt (nur im Spielen; Rückschau und Vorschau haben keinen Rahmen) */
export interface ExerciseHost {
  /** Nummer der Aufgabe in der Runde (0-basiert), Anzahl der Aufgaben, ist es die letzte */
  index: number;
  count: number;
  isLast: boolean;
  /** Stufe der Aufgabe */
  level: Level;
  /** ähnliche Aufgabe (zählt nicht) */
  twin: boolean;
  /** Beispiele („So geht’s“) erlaubt */
  examples: boolean;
  /** Runde wurde fortgesetzt und diese Aufgabe war schon geschafft: ihr Ergebnis (sonst null) */
  resumedResult: { outcome: ExerciseOutcome; log?: unknown } | null;
  /** Aufgaben dieser Runde bisher (Schlüssel); fehlt bei festen Listen (kein Beispiel) */
  askedKeys?: () => string[];
  /** Bereich unten setzen (null = leeren); sicher bei jedem Rendern aufrufbar */
  setDock(spec: DockSpec | null): void;
  /** Platz im Kopfband (links der Stufenwahl) und in der Fußzeile unter der Aufgabe; null, solange noch nicht da */
  headerSlot: HTMLElement | null;
  footSlot: HTMLElement | null;
  /** Lob-Reihenfolge der Runde (nextPraise): bleibt über alle Aufgaben der Runde, damit nie zweimal dasselbe Lob hintereinander kommt */
  praise: { current: number };
  /** Rahmen zeigt gerade Karten, Fragen oder Hinweise: Tasten gehören nicht der Ansicht (immer aktuell lesbar) */
  overlay(): boolean;
  /** Hauptknopf des Rahmens (nach dem Ergebnis): weiter, bei nicht geschaffter Aufgabe ggf. „Ähnliche probieren“, bei offener Stufenfrage „so weiter“ */
  advance(): void;
  /** Beschriftung des Weiter-Knopfs des Rahmens („Nächste Aufgabe“, am Ende „Ergebnis ansehen“) */
  nextLabel: string;
  /** weiter ohne Wertung (kaputte Aufgabe): nächste Aufgabe, nichts wird gezählt */
  skip(): void;
  /** „Aufhören?“ (× bzw. Esc) */
  requestQuit(): void;
  /** Angaben für „Aufgabe melden“, wird beim Melden gelesen (null = nur Aufgabe und Ergebnis) */
  setReportContext(read: (() => unknown) | null): void;
  /** Ansicht hat schon etwas getan (Eingaben, Schritt weiter): „Aufhören?“ fragt dann nach; zählt nicht als Stelle zum Pausieren */
  setBegun(begun: boolean): void;
}

export interface ExerciseViewProps {
  task: Task;
  mode: ExerciseMode;
  /**
   * Ergebnis melden – genau einmal je Aufgabe, sobald sie fertig ist (mode "play"/"preview").
   * `extra.fixedSteps`: Schritte, die das Kind selbst verbessert hat, obwohl die Aufgabe nicht gelöst war (Rundenzähler).
   */
  onResult: (outcome: ExerciseOutcome, log?: unknown, mistakes?: ExerciseMistake[], extra?: { fixedSteps?: number }) => void;
  /** mode "review": das gespeicherte Protokoll (log aus onResult) */
  log?: unknown;
  /** nur lesende Modi: Einstellungen der Darstellung, die nur die Ansicht der Art kennt (Lücken: Verfahrenswahl, nur gezeigte Schritte) */
  options?: unknown;
  /** fortgesetzte Runde: Eingaben der Aufgabe beim Pausieren (draft aus onDraft) */
  draft?: unknown;
  /** Eingaben zwischendurch melden, damit eine pausierte Runde sie behält (JSON-tauglich) */
  onDraft?: (draft: unknown) => void;
  /** „Mit Tipp“: der Tipp steht von Anfang an offen */
  autoHint?: boolean;
  /** Ansicht meldet, dass sie jetzt Eingaben enthält (für „Aufhören?“ ohne Rückfrage, solange nichts getan ist) */
  onTouched?: () => void;
  /** Rahmen (nur mode "play" im Rahmen); fehlt in Rückschau, Vorschau und Rahmen ohne Host */
  host?: ExerciseHost;
  /** fortgesetzte Runde: Zustand der Ansicht beim Pausieren (nur für die Aufgabe, bei der es weitergeht) */
  viewState?: unknown;
  /**
   * Zustand der Ansicht melden (JSON-tauglich), wenn sich ihre Stelle ändert: Schritt und Fehlversuche für den Server;
   * `checked`: schon geprüft (erst dann wird gesichert).
   */
  onViewState?: (state: unknown, pos: { step: number; tries: number }, checked: boolean) => void;
}
