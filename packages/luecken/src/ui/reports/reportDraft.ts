// Momentaufnahme für „Ergibt keinen Sinn?“ und Auszug im Melde-Dialog, für Fächer im Kern-Modell (Musik, Informatik). Mathe und Physik
// speichern die Schritte flach und haben eigene Weichen (reportDraft.app.ts). Die Texte der Aufgabe kommen aus der gemeinsamen Form;
// gespeichert wird die Aufgabe, wie sie ist, dazu das Protokoll { steps }.
import { createElement, type ReactNode } from "react";
import type { Task } from "@schule/kern/src/content/exercise";
import { MAX_TASK_CHARS, sourceOf } from "@schule/kern/src/ui/reportBasis";
import { logSteps, openHints, stepHints, stepsOf } from "../../logic/textfassung";
import type { StepLog } from "../../shared/logs";
import { RichText } from "../content/richText";

/** Was die Lücken-Ansicht zum Melden mitgibt (hooks/useRound: context) */
export interface LueckenReportContext {
  stepIdx: number;
  mode: string;
  failed: boolean;
  remark: boolean;
  hintShown: boolean;
  steps: readonly (StepLog | undefined)[];
}

const LEER: StepLog = { checks: [], hintOpened: false, solutionShown: false };

export function lueckenReportDraft({ task, context, log, solved, hintShown, title, taskNumber, taskCount }: {
  task: Task;
  context: LueckenReportContext | null | undefined;
  /** Protokoll des Ergebnisses, wenn die Aufgabe schon fertig ist und die Ansicht nichts mitgibt */
  log?: unknown;
  solved?: "solution" | "done";
  hintShown?: boolean;
  title: string;
  taskNumber: number;
  taskCount: number;
}) {
  const steps = context ? context.steps.slice(0, context.stepIdx + 1).map((step) => step ?? LEER) : logSteps(log);
  const stepIndex = context?.stepIdx ?? Math.max(0, steps.length - 1);
  const state = context ? (context.mode === "solution" ? "solution" : context.mode === "done" ? "done" : context.failed ? "wrong" : context.remark ? "remark" : "edit") : solved ?? "edit";
  const offen = Math.max(openHints(steps[stepIndex]), hintShown || context?.hintShown ? 1 : 0);
  const protokoll = { steps };
  return {
    blockId: task.blockId ?? null,
    level: task.level ?? null,
    taskKey: task.key ?? null,
    stepIndex: (stepsOf(task)?.length ?? 0) > 1 ? stepIndex : null,
    context: {
      ...(JSON.stringify(task).length <= MAX_TASK_CHARS ? { task } : {}),
      ...(typeof task.seed === "number" ? { seed: task.seed } : {}),
      ...(steps.length && JSON.stringify(protokoll).length <= MAX_TASK_CHARS ? { log: protokoll } : {}),
      state: state as "edit" | "wrong" | "remark" | "solution" | "done",
      ...(offen ? { hintShown: true, hintLevel: Math.min(3, offen) as 1 | 2 | 3 } : {}),
      route: window.location.hash.slice(0, 200),
      source: sourceOf(window.location.hash),
      title: title.slice(0, 160),
      taskNumber,
      taskCount,
    },
  };
}

/** Auszug für den Melde-Dialog: bei „Tipp“ die Tipps des Schritts, die beim Melden offen waren */
export function lueckenReportExcerpt(draft: { stepIndex: number | null; context: { task?: Task; hintLevel?: number } }, category: string): ReactNode | null {
  if (category !== "hint" || !draft.context.hintLevel) return null;
  const step = stepsOf(draft.context.task)?.[draft.stepIndex ?? 0];
  if (!step) return null;
  const tipps = stepHints(step);
  return createElement("ol", { style: { margin: 0, paddingLeft: "1.2em", display: "flex", flexDirection: "column", gap: 6 } },
    ...tipps.slice(0, draft.context.hintLevel).map((text, index) => createElement("li", { key: index }, tipps.length > 1 ? createElement("strong", null, `Tipp ${index + 1}: `) : null, createElement(RichText, { text }))));
}
