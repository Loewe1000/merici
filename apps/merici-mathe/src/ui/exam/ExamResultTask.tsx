// Eine Aufgabe im Ergebnis des Kindes (nach der Freigabe): umschaltbar „Deine Antwort“ (eigene Eingaben aus den CheckLogs, mit
// Markierung) und „Richtige Lösung“ (Musterlösung der Aufgabe). Nur lesen, schlank gehalten: eigene Darstellung statt der
// Rückschau der Lehrkraft (ReviewBodyView mit Versuchen und „Lösung angezeigt“ passt nicht zu einem Test ohne Versuche).
import { useMemo, useState } from "react";
import { collectGaps, emptyInput, type Step, type Task } from "../../content";
import type { ExamAnswer } from "../../shared/exam-types";
import { ContentView } from "../content/ContentView";
import { RichText } from "../content/richText";
import { GapProvider } from "@schule/luecken/src/ui/content/gaps";
import { TaskBodyView } from "@schule/luecken/src/ui/TaskBody";
import { WorkedWay } from "@schule/luecken/src/ui/worked";

/** Probearbeit: Stimmt der Schritt nicht (oder blieb leer), steht der Lösungsweg direkt darunter (Rückmeldung 04.12.2026:
    „nur das Richtige steht da, man weiß nicht, was man ausgerechnet hat“) */
function OwnStep({ step, log, number, total, withWay }: { step: Step; log: ExamAnswer["steps"][number] | undefined; number: number | null; total: number; withWay?: boolean }) {
  const gaps = useMemo(() => collectGaps(step), [step]);
  const index = useMemo(() => new Map<object, number>(gaps.map((gap, at) => [gap, at])), [gaps]);
  const usable = !!log && log.inputs.length === gaps.length;
  return (
    <section className="step-box exam-result-step">
      {number !== null && <span className="step-number">Schritt {number} von {total}</span>}
      <h3 className="step-instruction"><RichText text={step.instruction} formulas /></h3>
      {!log && <p className="muted">Nicht bearbeitet.</p>}
      <GapProvider
        value={{
          indexOf: (gap) => index.get(gap) ?? -1,
          inputs: usable ? log!.inputs : gaps.map(emptyInput),
          set: () => {},
          active: null,
          activate: () => {},
          marks: gaps.map(() => null),
          mode: "edit",
          compact: true,
          review: usable ? log!.status : gaps.map(() => "empty" as const),
        }}
      >
        <ContentView content={step.content} />
      </GapProvider>
      {withWay && !(usable && log!.status.every((status) => status === "ok" || status === "remark")) && (step.worked?.length || step.explanation) && (
        <div className="exam-result-way">
          <p className="exam-result-way-head">So geht's</p>
          <WorkedWay step={step} />
        </div>
      )}
    </section>
  );
}

export function ExamResultTask({ task, answer, withWay = false }: { task: Task; answer: ExamAnswer | null; /** Probearbeit: eine Ansicht, eigene Antwort und darunter je falschem Schritt der Lösungsweg */ withWay?: boolean }) {
  const [view, setView] = useState<"own" | "solution">("own");
  if (withWay) return (
    <div className="exam-result-task">
      {task.intro && task.intro.length > 0 && <div className="task-intro"><ContentView content={task.intro} /></div>}
      {task.steps.map((step, at) => {
        const log = answer?.steps[at] ?? undefined;
        if (!log && step.showIf) return null;
        return <OwnStep key={at} step={step} log={log} number={task.steps.length > 1 ? at + 1 : null} total={task.steps.length} withWay />;
      })}
    </div>
  );
  return (
    <div className="exam-result-task">
      <div className="exam-seg" role="tablist" aria-label="Ansicht">
        <button type="button" role="tab" aria-selected={view === "own"} className={view === "own" ? "selected" : ""} onClick={() => setView("own")}>Deine Antwort</button>
        <button type="button" role="tab" aria-selected={view === "solution"} className={view === "solution" ? "selected" : ""} onClick={() => setView("solution")}>Richtige Lösung</button>
      </div>
      {view === "solution" ? <TaskBodyView task={task} solution /> : (
        <>
          {task.intro && task.intro.length > 0 && <div className="task-intro"><ContentView content={task.intro} /></div>}
          {task.steps.map((step, at) => {
            const log = answer?.steps[at] ?? undefined;
            if (!log && step.showIf) return null;
            return <OwnStep key={at} step={step} log={log} number={task.steps.length > 1 ? at + 1 : null} total={task.steps.length} />;
          })}
        </>
      )}
    </div>
  );
}
