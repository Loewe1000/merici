// Probearbeit: Kinder stellen sich selbst eine Übungsarbeit zusammen (Plan: apps/merici-mathe/docs/PROBEARBEIT-PLAN.md).
// Gespeichert je Kind in own_tests (eine Zeile je Probearbeit, Durchgänge als JSON). Rückmeldung erst nach dem Abgeben.
// Beim Abgeben eines neuen Durchgangs schickt der Browser zusätzlich eine normale Runde an /api/results (probe: true):
// Sie zählt für den Lernstand und erscheint bei der Lehrkraft als „Probearbeit“ nur mit dem Ergebnis. Ein Durchgang
// „Gleiche Aufgaben nochmal“ (repeat) zählt nicht. Rein rechnerisch, läuft in Browser und Server.

/** Länge einer Probearbeit (Aufgaben) */
export const OWN_TEST_COUNTS = [6, 10, 15] as const;
export type OwnTestCount = (typeof OWN_TEST_COUNTS)[number];
export const OWN_TEST_DEFAULT_COUNT: OwnTestCount = 10;

/** „arbeit“ = wie in der Arbeit: beginnt leicht und wird schwerer (Stufe 1 bis 3); sonst eine feste Stufe */
export type OwnTestDifficulty = "arbeit" | 1 | 2 | 3;

export type OwnTestSource =
  /** Übungsplan der Lehrkraft (freigegeben für die Klasse des Kindes); Stufe kommt aus den Planzeilen */
  | { kind: "plan"; sheetId: string }
  /** selbst gewählte Unterkapitel (Abschnitte des Katalogs), nur freigegebene */
  | { kind: "sections"; sectionIds: string[] };

export interface OwnTestSpec {
  source: OwnTestSource;
  count: OwnTestCount;
  /** bei kind "plan" ohne Wirkung (Stufe der Planzeile) */
  difficulty: OwnTestDifficulty;
}

/** eine Aufgabe eines Durchgangs: Momentaufnahme der gezogenen Aufgabe (Task der App, als JSON) */
export interface OwnTestItem<TTask = unknown> {
  blockId: string;
  level: 1 | 2 | 3;
  task: TTask;
}

export type OwnTestPhase = "running" | "done";

export interface OwnTestRun<TTask = unknown, TLog = unknown> {
  id: string;
  items: OwnTestItem<TTask>[];
  /** je Aufgabe je Schritt der stille Prüfstand (CheckLog der App) oder null */
  answers: (TLog | null)[][];
  phase: OwnTestPhase;
  /** „Gleiche Aufgaben nochmal“: zählt nicht für den Lernstand */
  repeat: boolean;
  startedAt: string;
  submittedAt: string | null;
  /** nach dem Abgeben: Aufgaben ganz richtig / alle Aufgaben */
  correct: number | null;
  total: number | null;
}

export interface OwnTest<TTask = unknown, TLog = unknown> {
  id: string;
  title: string;
  spec: OwnTestSpec;
  /** älteste zuerst, höchstens OWN_TEST_MAX_RUNS; höchstens ein Durchgang mit phase "running" (der letzte) */
  runs: OwnTestRun<TTask, TLog>[];
  createdAt: string;
  updatedAt: string;
}

/** Listeneintrag ohne Aufgaben (GET /api/my-tests) */
export interface OwnTestSummary {
  id: string;
  title: string;
  spec: OwnTestSpec;
  /** laufender Durchgang, falls einer offen ist */
  running: { runId: string; answered: number; total: number; startedAt: string } | null;
  /** abgegebene Durchgänge, neueste zuerst */
  results: { runId: string; correct: number; total: number; at: string; repeat: boolean }[];
  updatedAt: string;
}

export const OWN_TEST_MAX = 12;
export const OWN_TEST_MAX_RUNS = 5;
export const OWN_TEST_TITLE_MAX = 60;
/** höchstens so viele Unterkapitel in einer Probearbeit */
export const OWN_TEST_MAX_SECTIONS = 60;
/** Titel der Runde in /api/results (vom Server gesetzt, nie vom Browser) */
export const OWN_TEST_ROUND_TITLE = "Probearbeit";

// Anfragen
export interface NewOwnTest<TTask = unknown> { title: string; spec: OwnTestSpec; items: OwnTestItem<TTask>[] }
export interface NewOwnTestRun<TTask = unknown> { items: OwnTestItem<TTask>[]; repeat: boolean }
export interface SaveOwnTestRun<TLog = unknown> { answers: (TLog | null)[][] }
export interface SubmitOwnTestRun<TLog = unknown> { answers: (TLog | null)[][]; correct: number; total: number }

/** Titel aus der Quelle, z. B. „Terme und Gleichungen“ oder „Klassenarbeit 2“; der Browser liefert die Namen */
export function ownTestTitle(names: readonly string[]): string {
  const clean = names.map((name) => name.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (clean.length === 0) return "Probearbeit";
  const text = clean.length <= 2 ? clean.join(" und ") : `${clean[0]} und ${clean.length - 1} weitere`;
  return text.slice(0, OWN_TEST_TITLE_MAX);
}

/** Stufe der Aufgabe an Position index von count bei „wie in der Arbeit“: erstes Drittel 1, zweites 2, letztes 3 */
export function arbeitLevel(index: number, count: number): 1 | 2 | 3 {
  const share = count <= 1 ? 0 : index / (count - 1);
  return share < 1 / 3 ? 1 : share < 2 / 3 ? 2 : 3;
}
