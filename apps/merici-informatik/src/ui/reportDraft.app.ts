// Weiche für Meldungen aus der Aufgabe: Beschriftungen und Momentaufnahme (Merici Informatik: Protokoll der Ansicht statt Schritte/Eingaben).
import { createElement, type ReactNode } from "react";
import type { Task } from "../content";
import type { ReportCategory, ReportContext, ReportState } from "../shared/api-types";
import { KODIER_KIND } from "../content/kodier/defs";
import { MAX_TASK_CHARS, sourceOf, type ReportDraft } from "@schule/kern/src/ui/reportBasis";

export const CATEGORY_LABEL: Record<ReportCategory, string> = {
  task: "Aufgabe",
  input: "Eingabe",
  hint: "Tipp",
  feedback: "Rückmeldung",
  solution: "Lösung",
  other: "Etwas anderes",
};

/** Hinweis unter dem Textfeld (Merici Informatik: keiner) */
export const REPORT_PRIVACY_NOTE: string | null = null;

/** Die drei Tipps einer Kodier-Aufgabe (sonst null: Kurs-Aufgaben haben keine festen Tipptexte) */
export function kodierTipps(task: Task | undefined | null): readonly [string, string, string] | null {
  const tipps = task?.kind === KODIER_KIND ? (task.data as { tipps?: unknown } | undefined)?.tipps : undefined;
  return Array.isArray(tipps) && tipps.length === 3 && tipps.every((t) => typeof t === "string") ? (tipps as unknown as readonly [string, string, string]) : null;
}

/**
 * Wie viele Tipps einer Kodier-Aufgabe beim Melden offen waren (1 bis 3). Quelle: das Protokoll der Ansicht (Entwurf oder Ergebnis,
 * Feld `tipps`); „Mit Tipp“ öffnet Tipp 1 von Anfang an, auch ohne Entwurf (hintShown). Kein Tipp offen oder keine Kodier-Aufgabe: undefined.
 */
function openHintLevel(task: Task, log: unknown, hintShown?: boolean): 1 | 2 | 3 | undefined {
  if (!kodierTipps(task)) return undefined;
  const logged = log && typeof log === "object" ? (log as { tipps?: unknown }).tipps : undefined;
  const count = Math.max(typeof logged === "number" && Number.isFinite(logged) ? Math.floor(logged) : 0, hintShown ? 1 : 0);
  return count >= 1 ? (Math.min(3, count) as 1 | 2 | 3) : undefined;
}

/** Momentaufnahme der laufenden Aufgabe für die Meldung */
export function reportDraft({ task, log, state, hintShown, title, taskNumber, taskCount }: {
  task: Task;
  /** Protokoll der Ansicht bis jetzt (Form je Übungsart, JSON-tauglich) */
  log?: unknown;
  state: ReportState;
  hintShown?: boolean;
  title: string;
  taskNumber: number;
  taskCount: number;
}): ReportDraft {
  const taskFits = JSON.stringify(task).length <= MAX_TASK_CHARS;
  const logFits = log === undefined || JSON.stringify(log).length <= MAX_TASK_CHARS;
  const hintLevel = openHintLevel(task, log, hintShown);
  const context: ReportContext = {
    ...(taskFits ? { task } : {}),
    ...(typeof task.seed === "number" ? { seed: task.seed } : {}),
    ...(log !== undefined && logFits ? { log } : {}),
    state,
    ...(hintShown || hintLevel ? { hintShown: true } : {}),
    ...(hintLevel ? { hintLevel } : {}),
    route: window.location.hash.slice(0, 200),
    source: sourceOf(window.location.hash),
    title: title.slice(0, 160),
    taskNumber,
    taskCount,
  };
  return { blockId: task.blockId ?? null, level: task.level ?? null, taskKey: task.key ?? null, stepIndex: null, context };
}

/** Auszug für den Melde-Dialog: bei „Tipp“ die Tipps einer Kodier-Aufgabe, die beim Melden offen waren (1 bis Stufe) */
export function reportExcerpt(draft: ReportDraft, category: ReportCategory): ReactNode | null {
  if (category !== "hint") return null;
  const level = draft.context.hintLevel;
  const tipps = kodierTipps(draft.context.task);
  if (!level || !tipps) return null;
  return createElement("ol", { style: { margin: 0, paddingLeft: "1.2em", display: "flex", flexDirection: "column", gap: 6 } },
    ...tipps.slice(0, level).map((text, index) => createElement("li", { key: index }, createElement("strong", null, `Tipp ${index + 1}: `), text)));
}
