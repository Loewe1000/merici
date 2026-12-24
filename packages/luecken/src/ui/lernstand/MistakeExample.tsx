// Eigenes Beispiel zu einem häufigen Fehler (Kinder, „Stärken und Fehler“): der Schritt mit den eigenen Eingaben, was dabei
// passiert ist, und auf Wunsch die richtige Lösung. Die Rückmeldung wird wie im Player neu berechnet, nicht gespeichert.
import { useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { checkStep, collectGaps } from "../../content/check";
import { fromCore, isCoreLuecken } from "../../adapter";
import type { Task } from "../../content/types";
import type { StepLog } from "../../shared/logs";
import { ContentView } from "../content/ContentView";
import { RichText } from "../content/richText";
import { StepSolution } from "../StepReview";
import type { MyMistakeExample } from "@schule/kern/src/shared/my-rounds";
import { GapProvider } from "../content/gaps";
import { AufgabeBlockContext } from "../content/aufgabeKontext";

export function MistakeExample({ example }: { example: MyMistakeExample }) {
  const { blockId, step, log } = useMemo(() => {
    const entry = example.entry as { task: unknown; steps?: StepLog[]; log?: { steps?: StepLog[] } };
    const task = (isCoreLuecken(entry.task) ? fromCore(entry.task) : entry.task) as Partial<Task> | undefined;
    return { blockId: task?.blockId ?? null, step: task?.steps?.[example.step], log: (entry.steps ?? entry.log?.steps)?.[example.step] };
  }, [example]);
  const check = log?.checks[example.check];
  const [solution, setSolution] = useState(false);
  const gaps = useMemo(() => (step ? collectGaps(step) : []), [step]);
  const indexOf = useMemo(() => { const map = new Map<object, number>(gaps.map((gap, index) => [gap, index])); return (gap: object) => map.get(gap) ?? -1; }, [gaps]);
  const verdict = useMemo(() => {
    if (!step || !check) return null;
    try { const found = checkStep(step, check.inputs)[example.gap]; return found?.status === "error" ? found : null; } catch { return null; }
  }, [step, check, example.gap]);
  if (!step || !check) return null;
  return (
    <AufgabeBlockContext.Provider value={blockId}>
      <div className="mr-example">
        <p className="mr-example-task"><RichText text={step.instruction} formulas /></p>
        <p className="muted">Das hast du geantwortet:</p>
        <div className="review-content">
          <GapProvider value={{ indexOf, inputs: check.inputs, set: () => {}, active: null, activate: () => {}, marks: [], mode: "done", review: check.status }}>
            <ContentView content={step.content} />
          </GapProvider>
        </div>
        {verdict && (verdict.why || verdict.message) && <p className="mr-example-why"><b>Woran lag es?</b> <RichText text={verdict.why || verdict.message || ""} /></p>}
        {solution
          ? <div className="mr-example-solution"><h4>So ist es richtig</h4><StepSolution step={step} log={log} /></div>
          : <button type="button" className="button secondary small" onClick={() => setSolution(true)}><Eye size={18} aria-hidden="true" /> Richtige Lösung zeigen</button>}
      </div>
    </AufgabeBlockContext.Provider>
  );
}
