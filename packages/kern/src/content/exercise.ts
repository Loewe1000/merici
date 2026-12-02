// Neutrales Übungsmodell der Plattform (keine Fachinhalte). Gemeinsam für Merici Mathe, Merici Physik und Merici Informatik.
//
// Eine Übung (ExerciseDef, historisch „Block“ = BlockDef) erzeugt aus Stufe und Zufallsstart eine Aufgabe (Task).
// Die Aufgabe trägt ihre Nutzlast `data` (JSON-tauglich, Art bestimmt `kind`); wie sie angezeigt und geprüft wird,
// entscheidet die registrierte Ansicht der Oberfläche. Die Ansicht meldet am Ende „first“ (1. Versuch), „second“
// (2. Versuch) oder „failed“ (nicht gelöst) – wie viele Versuche es gibt, bestimmt sie selbst.
// Erzeugung und Fingerabdruck: exerciseRegistry.ts.

export type Level = 1 | 2 | 3;
export type Rng = () => number;

/** Ergebnis einer Aufgabe: im 1. Versuch · im 2. Versuch · nicht gelöst */
export type ExerciseOutcome = "first" | "second" | "failed";

/** Was ein Generator liefert (vor dem Fingerabdruck) */
export interface TaskDraft<D = unknown> {
  /** Nutzlast, JSON-tauglich (wird in Protokollen, pausierten Runden und Aufgabenblättern gespeichert) */
  data: D;
  /** kurzer Titel der Aufgabe (optional, z. B. für Listen) */
  title?: string;
  /** Sachkontext (optional): wird in einer Runde nicht kurz hintereinander wiederholt */
  context?: string;
  /**
   * Schon berechneter Fingerabdruck. Fehlt er, rechnet taskFromSeed/generateTask ihn aus der Nutzlast (taskKey).
   * Wird gebraucht, wenn der Schlüssel aus einer Fassung VOR der Anzeige-Nachbearbeitung stammt (Lücken-Aufgaben).
   */
  key?: string;
}

/** Eine erzeugte Aufgabe, so wie das Kind sie sieht. */
export interface Task<D = unknown> {
  blockId: string;
  /** Art der Ansicht (ExerciseDef.kind) – damit ein Protokoll auch ohne die Übung lesbar bleibt */
  kind: string;
  level: Level;
  /** Zufallsstart: gleicher Start, gleiche Aufgabe (0 = Aufgabe ohne eigenen Zufallsstart) */
  seed: number;
  /** stabiler Fingerabdruck der Nutzlast (Statistik, Wiederholungssperre) */
  key: string;
  data: D;
  title?: string;
  context?: string;
}

/**
 * Eine Übung. Mit `seeded` (Standard) liefert `generate` bei gleichem Zufallsstart (seed) dieselbe Nutzlast; die
 * Zufallsquelle `rng` ist aus `seed` abgeleitet.
 */
export interface ExerciseDef<D = unknown> {
  id: string;
  /** Art der Ansicht (registerExerciseView) */
  kind: string;
  /** verfügbare Stufen, aufsteigend (mind. [1]) */
  levels: Level[];
  /** `seed` ist 0 bei Übungen mit `seeded: false` (kein eigener Zufallsstart) */
  generate(level: Level, rng: Rng, seed: number): TaskDraft<D>;
  /**
   * false: kein eigener Zufallsstart je Aufgabe. generateTask ruft `generate(level, rng)` mit der Zufallsquelle der
   * Runde direkt auf (bis zu 30 Versuche gegen `avoid`), die Aufgabe bekommt seed 0. Standard (true/fehlt): erst ein
   * Zufallsstart aus `rng`, dann `generate(level, createRng(seed), seed)`.
   */
  seeded?: boolean;
  /** Fingerabdruck-Nutzlast, falls nicht die ganze Nutzlast zählen soll (Darstellung ausnehmen) */
  keyOf?(data: D): unknown;
  /** Fingerabdruck aus der ganzen Aufgabe berechnen (nur Neuberechnung auf Daten VOR der Anzeige, z. B. Selbsttests) */
  keyFn?(task: Pick<Task<D>, "kind" | "data">): string;
  /** Inhaltsschlüssel nur für die Wiederholungssperre in einer Sitzung (ignoriert Namen, Reihenfolge u. Ä.) */
  contentKey?(task: Pick<Task<D>, "kind" | "data">): string;
  /** Anzeige-Schritt NACH dem Fingerabdruck (z. B. Namenssperre, Wahl des Rechenverfahrens); von generateTask angewendet */
  present?(task: Task<D>): Task<D>;
  /** Fehler des Generators, nach denen mit den weiterlaufenden Zufallszahlen neu versucht wird (innerhalb der 30 Versuche) */
  retryable?(error: unknown): boolean;
  /** Kurzfassung in Text (Lehrkraft-Ansicht, MCP): Aufgabe und – falls bekannt – was das Kind getan hat */
  summarize?(task: Task<D>, log?: unknown): string;
}
export type BlockDef<D = unknown> = ExerciseDef<D>;
