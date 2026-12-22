// Lauf eines Schritts (Eingaben, Marken, Rückmeldung) und seine reinen Fortschreibungen: neu, fortgesetzt, Ergebnis der Aufgabe.
import { type Adjustment, type Outcome } from "@app/src/content";
import { type GapInput, type GapVerdict, type Step, type Task } from "../content/types";
import { collectGaps, emptyInput } from "../content/check";
import type { StepLog } from "../shared/logs";
import { type GapMark, type StepMode } from "../ui/content/gaps";
import { type WorkedHit } from "../ui/worked";
import { type Tone } from "@schule/kern/src/ui/kit/DockStatus";
import { type PlayerSnapshotV1 } from "../ui/round";


/** eine kurze Zeile in der Aktionsleiste neben dem Hauptknopf */
export interface Feedback {
  tone: Tone;
  text: string;
  /** ausführliche Erklärung zum Fehler („Warum?“) */
  why?: string;
  /** leere Felder beim Prüfen: wie viele, und ob die Aufgabe Felder hat, die leer bleiben dürfen („Trotzdem prüfen“) */
  empty?: { count: number; blankish: boolean };
  /** Anmerkung gehört an dieses Feld (neue Zeile: das erste leere Feld; sonst das angemerkte Feld) */
  at?: number;
  /** richtig, mit Hinweis zur Schreibweise – steht am Feld at, das Lob unten */
  note?: string;
  /** zur Anmerkung: kurzer nächster Schritt (Tipp-Reiter statt des allgemeinen Schritt-Tipps) */
  next?: string;
}

export interface StepRun {
  inputs: GapInput[];
  marks: GapMark[];
  /** Fehlversuche (Anmerkungen zählen nicht) */
  errors: number;
  mode: StepMode;
  result: Outcome | null;
  feedback: Feedback | null;
  /** Rechenweg (step.explanation) unter der Aufgabe aufgeklappt */
  showWay: boolean;
  /** Erklärung zum Fehler („Warum?“) unter der Aufgabe aufgeklappt */
  showWhy?: boolean;
  /** 1. Fehlversuch: Eingaben und Verdikte dieser Prüfung (für die Fehlerkarte am Feld) */
  failed?: { inputs: GapInput[]; verdicts: GapVerdict[] };
  /** Lücke, zu der die Fehlerkarte gerade gehört */
  cardGap?: number | null;
  /** nach dem 2. Fehlversuch: getroffene Fehler für die Markierung im Lösungsweg */
  hits?: WorkedHit[];
  /** alle Fehlversuche dieses Schritts (für „1. Versuch / 2. Versuch“ über dem Lösungsweg und die Fehlerarten) */
  tries?: { inputs: GapInput[]; verdicts: GapVerdict[] }[];
  /**
   * nach dem 2. Fehlversuch: welche Ansicht steht – Index in tries (0 = 1. Versuch, 1 = 2. Versuch) bzw. tries.length = „So geht’s“.
   * Fehlt sie (Stand einer älteren Pause), gilt „So geht’s“ wie bisher.
   */
  view?: number;
  /** nach dem 2. Fehlversuch: vom Kind angetipptes falsches Feld, dessen Fehlerkarte in der Ansicht `view` steht */
  pick?: { view: number; gap: number };
  /** Handy: Ziffernfeld nach dem 1. Fehlversuch eingeklappt (Karte ganz sichtbar) */
  padFolded?: boolean;
  /** bedingter Schritt, dessen Bedingung nicht zutraf: übersprungen (zählt als erledigt, wird nicht angezeigt) */
  skipped?: boolean;
  /**
   * frühere Zeilen: „Stimmt, aber noch nicht fertig“ (z. B. noch nicht zusammengefasst) – die Zeile bleibt so stehen und
   * darunter geht es in einer neuen Zeile weiter. row = Inhalt (step.content), inputs = Eingaben jener Zeile.
   */
  lines?: { row: number; inputs: GapInput[]; /** Felder, die „Stimmt, aber …“ neu geöffnet hat */ open?: number[] }[];
}

export type Current = { task: Task; adjustment: Adjustment; index: number; twin?: boolean };

export const emptyStepLog = (): StepLog => ({ checks: [], hintOpened: false, solutionShown: false });

export function newRun(step: Step): StepRun {
  const gaps = collectGaps(step);
  return { inputs: gaps.map(emptyInput), marks: gaps.map(() => null), errors: 0, mode: "edit", result: null, feedback: null, showWay: false };
}

/** Schritte einer fortgesetzten Runde; Eingaben vom Verlassen der Seite nur, wenn sie zur laufenden Eingabe passen */
export function resumedRuns(snapshot: Pick<PlayerSnapshotV1, "runs" | "stepIdx">, draft: GapInput[] | null): StepRun[] {
  // Ziffernfeld beim Fortsetzen offen wie beim Start (eingeklappt war es nur wegen der Fehlerkarte vor der Pause)
  const runs = (snapshot.runs as StepRun[]).map((item) => ({ ...item, padFolded: false }));
  const last = runs[snapshot.stepIdx];
  if (last && last.mode === "edit" && draft && draft.length === last.inputs.length && draft.every((input, index) => input?.kind === last.inputs[index]?.kind)) {
    // nur geänderte Felder übernehmen (deren Markierung fällt weg – wie beim Tippen)
    const changed = draft.map((input, index) => JSON.stringify(input) !== JSON.stringify(last.inputs[index]));
    if (changed.some(Boolean)) runs[snapshot.stepIdx] = { ...last, inputs: draft, marks: last.marks.map((mark, index) => (changed[index] ? null : mark)) };
  }
  return runs;
}

/**
 * Fortgesetzte Runde: Felder des laufenden Schritts, die beim Pausieren als falsch markiert waren, starten leer (sonst hängt das
 * Kind seine neue Eingabe an die alte falsche an); die Fehlversuche bleiben gezählt
 */
export function withoutWrongInputs(runs: StepRun[], stepIdx: number, step: Step | undefined): StepRun[] {
  const run = runs[stepIdx];
  if (!run || !step || run.mode !== "edit" || !run.marks.some((mark) => mark === "error")) return runs;
  const gaps = collectGaps(step);
  const out = [...runs];
  out[stepIdx] = { ...run, inputs: run.inputs.map((input, index) => (run.marks[index] === "error" && gaps[index] ? emptyInput(gaps[index]) : input)), marks: run.marks.map((mark) => (mark === "error" ? null : mark)),
    // die alte Fehlerkarte gehörte zur gelöschten Eingabe: nicht unter dem leeren Feld stehen lassen (die Fehlversuche bleiben gezählt)
    feedback: null, failed: undefined, cardGap: null, showWhy: false };
  return out;
}

export function taskOutcome(runs: StepRun[]): Outcome {
  if (runs.some((run) => run.result === "failed")) return "failed";
  if (runs.some((run) => run.result === "second")) return "second";
  return "first";
}
