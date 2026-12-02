// Weiche für Meldungen aus der Aufgabe: Beschriftungen und Momentaufnahme (Schritte, Eingaben, Werkstatt-Version).
import { createElement, type ReactNode } from "react";
import { collectGaps, type GapInput, type Task } from "../content";
import type { ReportCategory, ReportContext, ReportState, StepLog } from "../shared/api-types";
import { hintPicture } from "@schule/luecken/src/logic/cardDetail";
import { workshopVersionOf } from "@schule/luecken/src/ui/workshopLoader";
import { MAX_TASK_CHARS, sourceOf, type ReportDraft } from "@schule/kern/src/ui/reportBasis";
import { ContentView } from "./content/ContentView";
import { RichText } from "./content/richText";

export const CATEGORY_LABEL: Record<ReportCategory, string> = {
  task: "Aufgabe",
  input: "Eingabe",
  hint: "Tipp",
  feedback: "Rückmeldung / „Warum?“",
  solution: "Lösungsweg",
  other: "Etwas anderes",
};

/** Hinweis unter dem Textfeld */
export const REPORT_PRIVACY_NOTE: string | null = "Deine Lehrkraft und das Team sehen die Aufgabe, deine Eingaben und deinen Text.";

/** Momentaufnahme der laufenden Aufgabe für die Meldung */
export function reportDraft({ task, stepIdx, inputs, mode, failed, remark, hintShown, whyShown, wayShown, steps, title, taskNumber, taskCount }: {
  task: Task;
  stepIdx: number;
  inputs: readonly GapInput[];
  mode: "edit" | "done" | "solution" | string;
  /** nach dem 1. Fehlversuch */
  failed: boolean;
  /** Hinweis (kein Fehler) steht da */
  remark: boolean;
  hintShown: boolean;
  whyShown: boolean;
  wayShown: boolean;
  steps: readonly (StepLog | undefined)[];
  title: string;
  taskNumber: number;
  taskCount: number;
}): ReportDraft {
  const state: ReportState = mode === "solution" ? "solution" : mode === "done" ? "done" : failed ? "wrong" : remark ? "remark" : "edit";
  const taskFits = JSON.stringify(task).length <= MAX_TASK_CHARS;
  const context: ReportContext = {
    ...(taskFits ? { task } : {}),
    // Werkstatt-Übungen: Zufallsstart, damit die Autor:in genau diese Aufgabe sieht (aus der Vorlage neu erzeugt)
    ...(typeof task.seed === "number" ? { seed: task.seed } : {}),
    // ... und aus welcher Fassung der Vorlage sie stammt (ein offener alter Tab zeigt vielleicht nicht die jetzt freigegebene)
    // (bei pausierten Runden die Version der Aufgabe selbst, nicht die inzwischen geladene)
    ...((task.templateVersion ?? workshopVersionOf(task.blockId)) !== undefined ? { workshopVersion: task.templateVersion ?? workshopVersionOf(task.blockId) } : {}),
    steps: steps.slice(0, stepIdx + 1).map((step) => step ?? { checks: [], hintOpened: false, solutionShown: false }),
    inputs: [...inputs],
    state,
    ...(hintShown ? { hintShown: true } : {}),
    ...(whyShown ? { whyShown: true } : {}),
    ...(wayShown ? { wayShown: true } : {}),
    route: window.location.hash.slice(0, 200),
    source: sourceOf(window.location.hash),
    title: title.slice(0, 160),
    taskNumber,
    taskCount,
  };
  return { blockId: task.blockId ?? null, level: task.level ?? null, taskKey: task.key ?? null, stepIndex: stepIdx, context };
}

/**
 * Auszug für den Melde-Dialog: bei „Tipp“ der Tipp-Text des gemeldeten Schritts (Stufe 2 zusätzlich das Bild),
 * wenn das Kind einen Tipp geöffnet hatte. Sonst nichts.
 */
export function reportExcerpt(draft: ReportDraft, category: ReportCategory): ReactNode | null {
  if (category !== "hint") return null;
  const context = draft.context;
  const index = draft.stepIndex ?? 0;
  const step = context.task?.steps[index];
  if (!step) return null;
  const log = context.steps?.[index];
  if (!context.hintShown && !log?.hintOpened) return null;
  // Nach dem 1. Fehler zeigte der Player hintRetry; der Melde-Dialog übernimmt dieselbe Fassung.
  const retry = log?.hintRetryShown && typeof step.hintRetry === "string" ? step.hintRetry.trim() : "";
  const text = retry || (typeof step.hint === "string" ? step.hint.trim() : "");
  // dasselbe Bild wie in der Aufgabe: hintShow, sonst das Bild zu einem erwarteten Fehler
  const show = log?.hintLevel === 2 ? hintPicture(step, collectGaps(step)) : null;
  if (!text && !show) return null;
  return createElement("div", null,
    text ? createElement("p", null, createElement(RichText, { text, formulas: true })) : null,
    show ? createElement(ContentView, { content: show }) : null,
  );
}
