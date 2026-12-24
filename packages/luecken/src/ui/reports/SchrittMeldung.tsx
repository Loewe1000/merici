// Aufgabenansicht einer Meldung für Fächer mit Werkstatt und Rechenwegen (Mathe, Physik): je Schritt die Versuche des Kindes, die Lösung mit Lösungsweg und der betroffene Inhalt
// (Tipp, Rückmeldung, Lösungsweg, Schritt mit Eingaben). Informatik und Musik nutzen ReportTask.tsx.
import { useMemo, type ReactNode } from "react";
import { Flag } from "lucide-react";
import { checkStep, collectGaps, createRng, emptyInput, generateTask, getBlockDef, taskFromSeed, type GapInput, type Step, type Task } from "@app/src/content";
import { presentTask } from "@app/src/content/blocks/registry";
import { parseComboKey, resolveMethods } from "../../content/methods";
import { hintPicture } from "../../logic/cardDetail";
import type { CheckLog, Report, StepLog } from "@app/src/shared/api-types";
import { ErrorBoundary } from "@schule/kern/src/ui/ErrorBoundary";
import { TwoStepHint } from "@schule/kern/src/ui/kit/TwoStepHint";
import type { CompareResult } from "@schule/kern/src/ui/reports/compareTypes";
import { ChangedArea, diffWords, DiffText, sameText, type Run } from "@schule/kern/src/ui/reports/diff";
import { ContentView } from "../content/ContentView";
import { GapProvider } from "../content/gaps";
import { AufgabeBlockContext } from "../content/aufgabeKontext";
import { RichText } from "../content/richText";
import { CheckFeedback, hasCheckFeedback, StepHint, StepReview, StepSolution } from "../StepReview";

/** Beschriftung der Kennung in den Rohdaten */
export const RAW_ID_LABEL = "Block";

/** Zeigt der betroffene Inhalt schon die ganze Aufgabe (dann braucht die Karte „Ganze Aufgabe ansehen“ nicht)? Hier nie: nur der gemeldete Schritt. */
export const FOCUS_SHOWS_TASK = (_report: Report): boolean => false;

/** Teile eines Schritts, die sich beim Vergleich unterscheiden können */
type Part = "instruction" | "content" | "hint" | "picture" | "feedback" | "solution";

/** Markierungen für einen Schritt: Texte wortweise (Stücke), Bereiche als Menge der geänderten Teile */
interface StepMarks { instruction?: Run[]; hint?: Run[]; changed: Set<Part> }
/** Markierungen je Schrittnummer (nur beim Vergleich „Damals und heute“) */
type FocusMarks = Record<number, StepMarks>;

const safe = <T,>(call: () => T): T | null => { try { return call(); } catch { return null; } };

/** Der Tipptext, wie ihn das Kind sah (nach dem 1. Fehler der zweite Tipp, falls er gezeigt wurde) */
const hintTextOf = (step: Step, log: StepLog | undefined): string => (log?.hintRetryShown && step.hintRetry?.trim() ? step.hintRetry : step.hint);

/** Schritte, die der betroffene Inhalt zeigt: der gemeldete (ohne Schrittnummer alle); bei Tipp nur Schritte mit geöffnetem Tipp */
function focusIndices(report: Report): number[] {
  const context = report.context;
  const task = context?.task;
  if (!task) return [];
  const all = report.stepIndex !== null && task.steps[report.stepIndex] ? [report.stepIndex] : task.steps.map((_, index) => index);
  if (report.category !== "hint") return all;
  return all.filter((index) => (!!context?.steps?.[index]?.hintOpened || (index === report.stepIndex && !!context?.hintShown)) && !!task.steps[index].hint.trim());
}

/**
 * Der betroffene Inhalt in normaler Schrift, je Bereich: Tipp (die Stufe, die das Kind geöffnet hatte), Rückmeldung (Karte des
 * letzten geprüften Versuchs), Lösungsweg, sonst der gemeldete Schritt mit den Eingaben. Nur aufrufen, wenn report.context da ist.
 * Mit marks (Vergleich „Damals und heute“) sind Unterschiede markiert.
 */
export function ReportFocus({ report, marks }: { report: Report; marks?: FocusMarks }) {
  const context = report.context;
  const task = context?.task;
  if (!task) return <p className="calm-note">{report.role === null ? "Ohne Anmeldung gemeldet, die Aufgabe wird nicht gespeichert." : "Die Aufgabe wurde nicht mitgeschickt (zu groß oder fehlerhaft)."}</p>;
  const indices = focusIndices(report);
  if (report.category === "hint" && indices.length === 0) return <p className="report-focus-note muted">Der Tipp war beim Melden noch nicht geöffnet.</p>;
  return (
    <AufgabeBlockContext.Provider value={task.blockId}>
      {indices.map((index) => (
        <FocusStep key={index} report={report} task={task} index={index} log={context?.steps?.[index] ?? undefined} marks={marks?.[index]} />
      ))}
    </AufgabeBlockContext.Provider>
  );
}

/** Anweisung des Schritts, mit Markierungen wortweise */
function Instruction({ step, marks }: { step: Step; marks: StepMarks | undefined }) {
  return (
    <p className="review-instruction">
      {marks?.instruction ? <DiffText runs={marks.instruction} render={(text) => <RichText text={text} formulas />} /> : <RichText text={step.instruction} formulas />}
    </p>
  );
}

const area = (marks: StepMarks | undefined, part: Part, node: ReactNode) => (marks?.changed.has(part) ? <ChangedArea>{node}</ChangedArea> : node);

function FocusStep({ report, task, index, log, marks }: { report: Report; task: Task; index: number; log: StepLog | undefined; marks: StepMarks | undefined }) {
  const step = task.steps[index];
  const context = report.context;
  const number = task.steps.length > 1 ? <p className="step-number">Schritt {index + 1} von {task.steps.length}</p> : null;
  if (report.category === "hint") {
    // so viel, wie das Kind geöffnet hatte (Satz, mit „Noch ein Tipp“ auch das Bild); ohne Angabe der Satz
    const level = log?.hintLevel === 2 ? 2 : 1;
    if (!marks) return <>{number}<StepHint step={step} level={level} log={log} /></>;
    const text = hintTextOf(step, log);
    if (!text.trim()) return <>{number}</>;
    const picture = safe(() => hintPicture(step, collectGaps(step)));
    return (
      <>
        {number}
        <TwoStepHint
          level={level}
          text={marks.hint ? <DiffText runs={marks.hint} render={(part) => <RichText text={part} formulas />} /> : <RichText text={text} formulas />}
          picture={picture ? area(marks, "picture", <ContentView content={picture} />) : null}
        />
      </>
    );
  }
  if (report.category === "feedback") {
    // letzte Prüfung mit Rückmeldung in diesem Schritt
    const check: CheckLog | undefined = [...(log?.checks ?? [])].reverse().find((item) => hasCheckFeedback(step, item.inputs));
    return (
      <>
        {number}
        {check ? area(marks, "feedback", <CheckFeedback step={step} inputs={check.inputs} />) : <p className="report-focus-note muted">In diesem Schritt gab es noch keine Rückmeldung.</p>}
      </>
    );
  }
  if (report.category === "solution") {
    return (
      <>
        {number}
        <Instruction step={step} marks={marks} />
        {area(marks, "solution", <StepSolution step={step} log={log} />)}
      </>
    );
  }
  return <FocusInputs step={step} number={number} inputs={index === report.stepIndex ? context?.inputs : undefined} log={log} marks={marks} />;
}

/** Gemeldeter Schritt mit den Eingaben des Kindes: beim Melden (falls da), sonst die letzte Prüfung; mit Bewertung nur, wenn es die geprüfte Eingabe ist */
function FocusInputs({ step, number, inputs, log, marks }: { step: Step; number: ReactNode; inputs: GapInput[] | undefined; log: StepLog | undefined; marks: StepMarks | undefined }) {
  const gaps = useMemo(() => collectGaps(step), [step]);
  const indexOf = useMemo(() => { const map = new Map<object, number>(gaps.map((gap, index) => [gap, index])); return (gap: object) => map.get(gap) ?? -1; }, [gaps]);
  const last = log?.checks.at(-1);
  const atReport = inputs && inputs.length === gaps.length ? inputs : undefined;
  const checked = last && (!atReport || JSON.stringify(atReport) === JSON.stringify(last.inputs));
  const shown = (checked ? last.inputs : atReport) ?? gaps.map(emptyInput);
  return (
    <>
      {number}
      <Instruction step={step} marks={marks} />
      {area(marks, "content", (
        <GapProvider value={checked
          ? { indexOf, inputs: shown, set: () => {}, active: null, activate: () => {}, marks: [], mode: "done", review: last.status }
          : { indexOf, inputs: shown, set: () => {}, active: null, activate: () => {}, marks: [], mode: "edit" }}>
          <ContentView content={step.content} />
        </GapProvider>
      ))}
      {checked && <CheckFeedback step={step} inputs={last.inputs} />}
    </>
  );
}

/** Ist ein Vergleich „Vorher und jetzt“ möglich? (Der Knopf erscheint nur dann.) */
export const canCompare = (report: Report): boolean => !!report.context?.task;

/** Die gespeicherte Aufgabe (nur aufrufen, wenn report.context.task da ist) */
export function ReportTaskView({ report }: { report: Report }) {
  const context = report.context;
  const task = context?.task;
  if (!task) return null;
  return (
    <AufgabeBlockContext.Provider value={task.blockId}>
      <ErrorBoundary where="rueckmeldung" fallback={() => <p className="notice notice-error">Diese Aufgabe lässt sich nicht anzeigen (siehe Rohdaten unten).</p>}>
        {task.intro && task.intro.length > 0 && <div className="review-intro"><ContentView content={task.intro} /></div>}
        {task.steps.map((step, index) => (
          <div key={index} className={"report-step" + (index === report.stepIndex ? " reported" : "")}>
            {index === report.stepIndex && task.steps.length > 1 && <p className="report-step-flag"><Flag size={14} aria-hidden="true" /> Hier gemeldet</p>}
            <StepReview step={step} log={context?.steps?.[index] ?? undefined} number={task.steps.length > 1 ? index + 1 : null} total={task.steps.length} initialView={report.category === "solution" && (report.stepIndex === null || index === report.stepIndex) ? "solution" : undefined} />
            {index === report.stepIndex && context?.inputs && context.state !== "solution" && context.state !== "done"
              && JSON.stringify(context.inputs) !== JSON.stringify(context.steps?.[index]?.checks.at(-1)?.inputs)
              && <InputsAtReport step={step} inputs={context.inputs} />}
          </div>
        ))}
      </ErrorBoundary>
    </AufgabeBlockContext.Provider>
  );
}

/** Eingaben im gemeldeten Schritt beim Melden (evtl. noch nicht geprüft) – neutral, ohne Bewertung */
function InputsAtReport({ step, inputs }: { step: Step; inputs: GapInput[] }) {
  const gaps = useMemo(() => collectGaps(step), [step]);
  const indexOf = useMemo(() => { const map = new Map<object, number>(gaps.map((gap, index) => [gap, index])); return (gap: object) => map.get(gap) ?? -1; }, [gaps]);
  if (inputs.length !== gaps.length || !inputs.some((input, index) => JSON.stringify(input) !== JSON.stringify(emptyInput(gaps[index])))) return null;
  return (
    <div className="report-inputs">
      <p className="small-print muted">Eingaben beim Melden (ohne Bewertung):</p>
      <GapProvider value={{ indexOf, inputs, set: () => {}, active: null, activate: () => {}, marks: [], mode: "edit" }}>
        <ContentView content={step.content} />
      </GapProvider>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Vorher und jetzt: gespeicherte Momentaufnahme gegen die heutige Fassung derselben Stelle

type Now = { kind: "same" | "changed" | "similar"; task: Task } | { kind: "gone" } | { kind: "error" };

/**
 * Heutige Fassung (in der Verfahrens-Fassung der gespeicherten Aufgabe, nicht in der des Betrachters): Werkstatt mit Zufallsstart
 * bzw. eingebaute Übung mit gespeichertem Zufallszustand (Task.rngState) = dieselben Zufallszahlen wie damals. Gleicher
 * Fingerabdruck: dieselbe Aufgabe; anderer: dieselbe Aufgabe in geänderter Fassung. Ohne beides (ältere Meldungen): eine ähnliche.
 */
function currentTask(report: Report): Now {
  const stored = report.context?.task;
  const blockId = report.blockId ?? stored?.blockId;
  const def = blockId ? getBlockDef(blockId) : undefined;
  if (!def) return { kind: "gone" };
  const wanted = report.level ?? stored?.level;
  const level = wanted && def.levels.includes(wanted) ? wanted : def.levels[0];
  try {
    const seed = report.context?.seed;
    const state = stored?.rngState;
    if (typeof seed === "number" || typeof state === "number") {
      const raw = typeof seed === "number" ? taskFromSeed(def, level, seed) : generateTask(def, level, createRng(state));
      const built = resolveMethods(presentTask(def, raw), stored?.verfahren ? parseComboKey(stored.verfahren) : {});
      return { kind: !report.taskKey || raw.key === report.taskKey ? "same" : "changed", task: built };
    }
    return { kind: "similar", task: generateTask(def, level, createRng(1)) };
  } catch { return { kind: "error" }; }
}

/** Die Meldung mit der heutigen Aufgabe (gleiche Zahlen: Eingaben bleiben, die Rückmeldung wird neu geprüft; ähnliche Aufgabe: ohne Eingaben) */
function reportWith(report: Report, now: { kind: "same" | "changed" | "similar"; task: Task }): Report {
  const context = report.context;
  if (!context) return report;
  if (now.kind !== "similar") return { ...report, context: { ...context, task: now.task } };
  const steps = context.steps?.map((log) => log && { ...log, checks: [] });
  return { ...report, category: report.category === "feedback" ? "input" : report.category, context: { ...context, task: now.task, steps, inputs: undefined } };
}

const key = (value: unknown): string => JSON.stringify(value) ?? "";

/** Die vergleichbaren Teile eines Schritts (Texte als Text, alles andere als Schlüssel) */
function partValues(report: Report, task: Task, index: number): Record<Part, string> | null {
  const step = task.steps[index];
  if (!step) return null;
  const context = report.context;
  const log = context?.steps?.[index] ?? undefined;
  const inputs = log?.checks.at(-1)?.inputs ?? (index === report.stepIndex ? context?.inputs : undefined);
  return {
    instruction: step.instruction,
    content: key(step.content),
    hint: hintTextOf(step, log),
    picture: key(safe(() => hintPicture(step, collectGaps(step)))),
    feedback: key(inputs ? safe(() => checkStep(step, inputs)) : step.instruction),
    solution: key({ worked: step.worked, explanation: step.explanation, content: step.content }),
  };
}

/** Welche Teile der Bereich der Meldung zeigt */
function relevantParts(report: Report, index: number): Part[] {
  if (report.category === "hint") return report.context?.steps?.[index]?.hintLevel === 2 ? ["hint", "picture"] : ["hint"];
  if (report.category === "feedback") return ["feedback"];
  if (report.category === "solution") return ["instruction", "solution"];
  return ["instruction", "content"];
}

/** Unterschiede der Stelle in der gemeldeten und der heutigen Fassung (gleiche Zahlen, gleiche Eingaben) */
function marksOf(report: Report, after: Report): { changed: boolean; before: FocusMarks; after: FocusMarks } {
  const before: FocusMarks = {};
  const now: FocusMarks = {};
  let changed = false;
  const stored = report.context?.task;
  const today = after.context?.task;
  for (const index of focusIndices(report)) {
    const one = stored ? partValues(report, stored, index) : null;
    const two = today ? partValues(after, today, index) : null;
    const marksBefore: StepMarks = { changed: new Set<Part>() };
    const marksNow: StepMarks = { changed: new Set<Part>() };
    for (const part of relevantParts(report, index)) {
      const a = one?.[part] ?? "";
      const b = two?.[part] ?? "";
      if (part === "instruction" || part === "hint") {
        if (sameText(a, b)) continue;
        const diff = diffWords(a, b);
        marksBefore[part] = diff.before;
        marksNow[part] = diff.after;
      } else if (a === b) continue;
      else { marksBefore.changed.add(part); marksNow.changed.add(part); }
      changed = true;
    }
    before[index] = marksBefore;
    now[index] = marksNow;
  }
  // weniger oder mehr Schritte als damals: auch das ist eine Änderung
  if (stored && today && stored.steps.length !== today.steps.length) changed = true;
  return { changed, before, after: now };
}

/**
 * „Damals und heute“: die gespeicherte Meldung und dieselbe Stelle in der heutigen Fassung, Unterschiede markiert (Texte
 * wortweise, sonst der geänderte Bereich). Die Elemente rechnen erst, wenn sie angezeigt werden; hier wird nur die heutige
 * Aufgabe gebaut. Nur aufrufen, wenn report.context da ist.
 */
export function compareOf(report: Report): CompareResult {
  const plain = <ReportFocus report={report} />;
  if (!report.context?.task) return { kind: "none", before: plain, after: null };
  const now = currentTask(report);
  if (now.kind === "gone" || now.kind === "error") return { kind: now.kind, before: plain, after: null };
  const after = reportWith(report, now);
  if (now.kind === "similar") return { kind: "similar", before: plain, after: <ReportFocus report={after} /> };
  const marks = marksOf(report, after);
  if (!marks.changed) return { kind: "same", elsewhere: now.kind === "changed", before: plain, after: null };
  return { kind: "changed", before: <ReportFocus report={report} marks={marks.before} />, after: <ReportFocus report={after} marks={marks.after} /> };
}
