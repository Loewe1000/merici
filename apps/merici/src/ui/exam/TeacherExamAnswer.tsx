// Antwort eines Kindes im Test, nur lesend und in neutraler Testsprache (für die Nachkorrektur der Lehrkraft):
// Reiter „Antwort“ und „Richtige Lösung“, keine Versuchszählung, keine Uhrzeit, die Fehlerart kurz als Stichwort und die
// ausführliche Erklärung nur aufklappbar. Die Übungs-Ansicht (StepReview in RunLog.tsx) bleibt unverändert.
import { useMemo, useState } from "react";
import { checkStep, collectGaps, mistakeCode, solutionInput, type GapInput, type Step, type Task } from "../../content";
import type { CheckLog } from "../../shared/api-types";
import type { ExamAnswer } from "../../shared/exam-types";
import { ContentView } from "../content/ContentView";
import { RichText } from "../content/richText";
import { GapProvider } from "@schule/luecken/src/ui/content/gaps";
import { introInCard } from "@schule/luecken/src/logic/situation";
import { SituationBand } from "@schule/luecken/src/parts/Situation";

/** Fehler eines Schritts: Code (wie im CheckLog) und Stichwort, einmal je Code */
function stepMistakes(step: Step, check: CheckLog): { code: string; tag: string; message?: string; why?: string; rule?: string }[] {
  let verdicts: ReturnType<typeof checkStep> = [];
  try { verdicts = checkStep(step, check.inputs); } catch { return []; }
  const seen = new Set<string>();
  const out: { code: string; tag: string; message?: string; why?: string; rule?: string }[] = [];
  verdicts.forEach((verdict, index) => {
    if (verdict.status !== "error") return;
    const code = check.codes?.[index] ?? mistakeCode(verdict);
    const key = code ?? verdict.message ?? "";
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push({ code: code ?? key, tag: verdict.tag ?? "", message: verdict.message, why: verdict.why, rule: verdict.rule });
  });
  return out;
}

/** Lesbare Namen der Fehlerarten einer Antwort: Code → Stichwort (fehlt es, bleibt der Code) */
export function mistakeNames(task: Task, answer: ExamAnswer | null): Map<string, string> {
  const names = new Map<string, string>();
  answer?.steps.forEach((check, index) => {
    const step = task.steps[index];
    if (!check || !step) return;
    for (const item of stepMistakes(step, check)) if (!names.has(item.code)) names.set(item.code, item.tag || item.code);
  });
  return names;
}

function TestStep({ step, check, number, total }: { step: Step; check: CheckLog | null; number: number | null; total: number }) {
  const gaps = useMemo(() => collectGaps(step), [step]);
  const indexOf = useMemo(() => { const map = new Map<object, number>(gaps.map((gap, index) => [gap, index])); return (gap: object) => map.get(gap) ?? -1; }, [gaps]);
  const solution = useMemo<GapInput[]>(() => gaps.map(solutionInput), [gaps]);
  const mistakes = useMemo(() => (check ? stepMistakes(step, check) : []), [step, check]);
  const [view, setView] = useState<"answer" | "solution">(check ? "answer" : "solution");
  const wrong = !!check?.status.some((status) => status === "error" || status === "empty");
  const showAnswer = view === "answer" && !!check;
  const detailed = mistakes.filter((item) => item.message || item.why || item.rule);
  return (
    <div className="review-step">
      {number !== null && <p className="step-number">Schritt {number} von {total}</p>}
      <p className="review-instruction"><RichText text={step.instruction} formulas /></p>
      <div className="review-tabs" role="tablist" aria-label="Ansicht">
        {check && (
          <button type="button" role="tab" aria-selected={showAnswer} className={"review-tab t-" + (wrong ? "error" : "ok") + (showAnswer ? " selected" : "")} onClick={() => setView("answer")}>Antwort</button>
        )}
        <button type="button" role="tab" aria-selected={!showAnswer} className={"review-tab t-solution" + (!showAnswer ? " selected" : "")} onClick={() => setView("solution")}>Richtige Lösung</button>
        {!check && <span className="review-tag">nicht bearbeitet</span>}
      </div>
      <div className="review-content" role="tabpanel">
        <GapProvider
          value={showAnswer && check
            ? { indexOf, inputs: check.inputs, set: () => {}, active: null, activate: () => {}, marks: [], mode: "done", review: check.status }
            : { indexOf, inputs: solution, set: () => {}, active: null, activate: () => {}, marks: [], mode: "done" }}
        >
          <ContentView content={step.content} />
        </GapProvider>
      </div>
      {showAnswer && mistakes.length > 0 && (
        <p className="te-mistakes"><strong>Fehlerart:</strong> {[...new Set(mistakes.map((item) => (item.tag || item.code).replace(/[.!]+$/, "")))].join(" · ")}</p>
      )}
      {showAnswer && detailed.length > 0 && (
        <details className="te-why">
          <summary>Erklärung zum Fehler</summary>
          {detailed.map((item, index) => (
            <div key={index} className="te-why-item">
              {item.message && <p><RichText text={item.message} /></p>}
              {item.why && <p><RichText text={item.why} /></p>}
              {item.rule && <p><RichText text={item.rule} /></p>}
            </div>
          ))}
        </details>
      )}
    </div>
  );
}

/** Einleitung und alle Schritte einer Aufgabe mit der Antwort des Kindes */
export function TeacherExamAnswer({ task, answer }: { task: Task; answer: ExamAnswer | null }) {
  return (
    <>
      {task.intro && task.intro.length > 0 && (introInCard(task.intro) ? <SituationBand intro={task.intro} /> : <div className="review-intro"><ContentView content={task.intro} /></div>)}
      {task.steps.map((step, index) => (
        <TestStep key={index} step={step} check={answer?.steps[index] ?? null} number={task.steps.length > 1 ? index + 1 : null} total={task.steps.length} />
      ))}
    </>
  );
}
