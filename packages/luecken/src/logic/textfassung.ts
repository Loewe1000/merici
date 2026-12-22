// Die Texte einer Lückenaufgabe, die Kinder lesen (Anweisung, Regel, Tipps, Erklärung je Schritt), für Meldungen und Prüfansicht der
// Fächer, deren Aufgaben im Kern-Modell gespeichert sind (Musik, Informatik). Reine Datenlogik ohne Oberfläche.
import type { Task as CoreTask } from "@schule/kern/src/content/exercise";
import { isCoreLuecken, type LueckenData } from "../adapter";
import type { Content, Step } from "../content/types";
import type { StepLog } from "../shared/logs";

export interface SchrittFassung { auftrag: string; tipps: readonly string[]; erklaerung: string }
export interface Fassung {
  titel: string;
  regel: { titel: string; schritte: readonly string[] } | null;
  schritte: readonly SchrittFassung[];
}

/** Alle Tipps eines Schritts in der Reihenfolge, in der sie aufgehen */
export const stepHints = (step: Pick<Step, "hint" | "hintMore">): string[] => [step.hint, ...(step.hintMore ?? [])].filter((text): text is string => typeof text === "string" && !!text.trim());

/** Schritte einer Kern-Aufgabe der Art „luecken“; alles andere (kaputt, andere Art): null */
export function stepsOf(task: unknown): Step[] | null {
  return isCoreLuecken(task) && task.data.steps.length > 0 && task.data.steps.every((step) => !!step && typeof step === "object") ? (task.data as LueckenData<Content, Step>).steps : null;
}

export function fassungOf(task: CoreTask | null | undefined): Fassung | null {
  const steps = stepsOf(task);
  if (!steps || steps.some((step) => typeof step.instruction !== "string")) return null;
  const rule = [...((task!.data as LueckenData<Content, Step>).intro ?? []), ...steps.flatMap((step) => step.content ?? [])].find((node) => node?.t === "rule");
  return {
    titel: task!.title ?? "",
    regel: rule?.t === "rule" ? { titel: rule.title, schritte: rule.steps } : null,
    schritte: steps.map((step) => ({ auftrag: step.instruction, tipps: stepHints(step), erklaerung: typeof step.explanation === "string" ? step.explanation : "" })),
  };
}

/** Schritte aus dem Protokoll der Ansicht ({ steps }); fehlt oder kaputt: leer */
export function logSteps(log: unknown): StepLog[] {
  const steps = log && typeof log === "object" ? (log as { steps?: unknown }).steps : undefined;
  return Array.isArray(steps) ? steps.filter((step): step is StepLog => !!step && typeof step === "object") : [];
}

/** Wie viele Tipps des Schritts offen waren (0 = keiner) */
export const openHints = (log: StepLog | undefined): number => (log ? Math.max(log.hintLevel ?? 0, log.hintOpened ? 1 : 0) : 0);

/**
 * Textfassung aus der Aufgabe selbst (für Meldungen und Auswertung, wenn das Fach seine eigene Form nicht mehr erzeugen kann):
 * Titel, Anweisungen und, mit Protokoll, je Schritt die letzte Auswahl oder Zuordnung und das Ergebnis.
 */
export function lueckenKurztext(task: CoreTask, log?: unknown): string {
  const steps = stepsOf(task);
  if (!steps) return task.title ?? "";
  const ohneFett = (text: unknown) => String(text ?? "").replace(/\*\*/g, "");
  const protokoll = logSteps(log);
  const text = [task.title, ...steps.map((step) => ohneFett(step.instruction))].filter(Boolean).join(": ");
  if (!protokoll.length) return text;
  const antworten = steps.flatMap((step, i) => {
    const check = protokoll[i]?.checks?.at(-1);
    const input = check?.inputs?.[0];
    if (!check || !input) return [];
    const node = step.content.find((item) => (item.t === "choice" && input.kind === "choice") || (item.t === "match" && input.kind === "match"));
    const gegeben = node?.t === "choice" && input.kind === "choice" ? input.indices.map((k) => node.options[k]).join(", ")
      : node?.t === "match" && input.kind === "match" ? input.pairs.map((k, j) => `${node.left[j]} → ${k === null ? "?" : node.right[k]}`).join(", ") : "";
    const richtig = (check.status ?? []).every((s) => s === "ok" || s === "remark");
    return [`${steps.length > 1 ? `Schritt ${i + 1}: ` : ""}${gegeben ? `Antwort: ${gegeben}, ` : ""}${richtig ? "richtig" : "nicht gelöst"}`];
  });
  return [text, ...antworten].join(" | ");
}
