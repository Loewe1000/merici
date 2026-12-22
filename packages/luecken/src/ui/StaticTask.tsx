// Eine Aufgabe nur ansehen (Einleitung und alle Schritte), auf Wunsch mit Lösung und Lösungsweg. Gemeinsam für alle Fächer.
import { useMemo } from "react";
import { Route } from "lucide-react";
import { activeNameGuard, guardTask } from "@schule/kern/src/content/names";
import { BrokenNode, ErrorBoundary, objectKey } from "@schule/kern/src/ui/ErrorBoundary";
import { collectGaps, solutionInput } from "../content/check";
import { resolveMethods, type CalcMethodPrefs } from "../content/methods";
import { stepShown } from "../content/steps";
import type { Step, Task } from "../content/types";
import { introInCard } from "../logic/situation";
import { SituationBand } from "../parts/Situation";
import { ContentView } from "./content/ContentView";
import { GapProvider } from "./content/gaps";
import { RichText } from "./content/richText";
import { useMethodPrefs } from "./methodPrefs";
import { WorkedWay } from "./worked";

/** Eine konkrete Aufgabe nur ansehen (Intro + alle Schritte), optional mit Lösung und Rechenweg */
export function StaticTaskBody({ task: original, solution, methods, shownOnly }: { task: Task; solution: boolean; /** Verfahrenswahl für die Anzeige; fehlt = die Wahl auf diesem Gerät */ methods?: CalcMethodPrefs; /** nur Schritte, die bei richtigen Antworten erscheinen (showIf); Galerie */ shownOnly?: boolean }) {
  // Namenssperre auch für gespeicherte Aufgaben (Serien, Vorschau vom Server); generateTask hat sie ggf. schon angewandt
  const guard = activeNameGuard();
  const own = useMethodPrefs();
  const prefs = methods ?? own;
  const task = useMemo(() => { try { return resolveMethods(guardTask(original, guard), prefs); } catch { return original; } }, [original, guard, prefs]);
  // jeder Teil in eigener Fehlergrenze: eine kaputte Darstellung (Werkstatt-Entwurf) reißt nicht die ganze Seite mit
  const broken = () => <BrokenNode />;
  const all = Array.isArray(task.steps) ? task.steps : [];
  const steps = useMemo(() => {
    if (!shownOnly) return all;
    try { return all.filter((_, i) => stepShown(task, i, (j) => collectGaps(all[j]).map(solutionInput))); } catch { return all; }
  }, [all, shownOnly, task]);
  return (
    <>
      {Array.isArray(task.intro) && task.intro.length > 0 && <ErrorBoundary where="vorschau-situation" resetKey={objectKey(task.intro)} fallback={broken}>{introInCard(task.intro) ? <SituationBand intro={task.intro} /> : <div className="preview-intro"><ContentView content={task.intro} /></div>}</ErrorBoundary>}
      {steps.map((step, index) => (
        <ErrorBoundary key={index} where="vorschau-schritt" resetKey={objectKey(step) + solution} fallback={broken}>
          <PreviewStep step={step} number={steps.length > 1 ? index + 1 : null} total={steps.length} solution={solution} />
        </ErrorBoundary>
      ))}
    </>
  );
}

function PreviewStep({ step, number, total, solution }: { step: Step; number: number | null; total: number; solution: boolean }) {
  // kaputte Darstellung (Werkstatt-Entwurf): keine Felder statt Absturz der ganzen Seite – die Fehlergrenze der Darstellung zeigt den Hinweis
  const gaps = useMemo(() => { try { return collectGaps(step); } catch { return []; } }, [step]);
  const indexOf = useMemo(() => { const map = new Map<object, number>(gaps.map((gap, index) => [gap, index])); return (gap: object) => map.get(gap) ?? -1; }, [gaps]);
  const filled = useMemo(() => gaps.map(solutionInput), [gaps]);
  const empty = useMemo(() => gaps.map(() => "empty" as const), [gaps]);
  return (
    <section className="preview-step">
      {number !== null && <p className="step-number">Schritt {number} von {total}</p>}
      <p className="preview-instruction"><RichText text={step.instruction} formulas /></p>
      <GapProvider
        value={solution
          ? { indexOf, inputs: filled, set: () => {}, active: null, activate: () => {}, marks: [], mode: "done" }
          : { indexOf, inputs: [], set: () => {}, active: null, activate: () => {}, marks: [], mode: "edit", review: empty }}
      >
        <ContentView content={step.content} />
      </GapProvider>
      {/* Lösung: der ganze Lösungsweg (mit seinen Bildern), sonst die Kurzerklärung */}
      {solution && (step.worked?.length
        ? <WorkedWay step={step} />
        : step.explanation && <p className="note-line way"><Route size={20} aria-hidden="true" /> <span><RichText text={step.explanation} formulas /></span></p>)}
    </section>
  );
}
