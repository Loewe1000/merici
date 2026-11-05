// Vorschau eines Blocks für Lehrkräfte: echte Beispielaufgabe je Stufe, nur ansehen (keine Eingabe),
// „Neues Beispiel“ (neuer Zufallsstart) und „Lösung zeigen“ (Lücken ausgefüllt + Rechenweg).
import { useMemo, useState } from "react";
import { Eye, EyeOff, RefreshCw, Route } from "lucide-react";
import { activeNameGuard, CALC_METHODS, collectGaps, createRng, generateTask, getBlockDef, guardTask, LEVEL_LABELS, locateBlock, resolveMethods, solutionInput, type CalcMethodPrefs, type Level, type Step, type Task } from "../content";
import { getMethodPrefs, methodName, methodOpsOf, OP_WORD, shownMethod, useMethodPrefs } from "@schule/luecken/src/ui/methodPrefs";
import { ContentView } from "./content/ContentView";
import { TaskBodyView } from "@schule/luecken/src/ui/TaskBody";
import { WorkedWay } from "@schule/luecken/src/ui/worked";
import { GapProvider } from "@schule/luecken/src/ui/content/gaps";
import { ToolBadge } from "@schule/luecken/src/ui/ToolBadge";
import { toolFor } from "@schule/luecken/src/content/tools";
import { RichText } from "./content/richText";
import { stepShown } from "@schule/luecken/src/content/steps";
import { Loading } from "@schule/kern/src/ui/common";
import { BrokenNode, ErrorBoundary, objectKey } from "@schule/kern/src/ui/ErrorBoundary";
import { useWorkshopPending } from "@schule/luecken/src/ui/workshopLoader";
import { introInCard } from "@schule/luecken/src/logic/situation";
import { SituationBand } from "@schule/luecken/src/parts/Situation";
import "./methodchooser.css";

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export function TaskPreview({ blockId, initialLevel, showHeader = true }: {
  blockId: string;
  initialLevel?: Level;
  showHeader?: boolean;
}) {
  const pending = useWorkshopPending();
  const def = getBlockDef(blockId);
  const info = locateBlock(blockId)?.block;
  const levels = def?.levels ?? [];
  const [level, setLevel] = useState<Level>(() => (initialLevel && levels.includes(initialLevel) ? initialLevel : levels[0] ?? 1));
  const [seed, setSeed] = useState(newSeed);
  const [solution, setSolution] = useState(false);
  /** Verfahrenswahl: „Ansicht als …“ – nur diese Vorschau, ändert keine Einstellung (Start: eigene Wahl auf diesem Gerät) */
  const [view, setView] = useState<CalcMethodPrefs>(() => getMethodPrefs());

  const result = useMemo((): { task: Task } | { error: string } | null => {
    if (!def) return null;
    try {
      return { task: generateTask(def, level, createRng(seed)) };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }, [def, level, seed]);

  return (
    <div className="task-preview">
      {showHeader && info && (
        <header className="preview-head">
          <h3><RichText text={info.title} /></h3>
          <p className="muted"><RichText text={info.description} /></p>
        </header>
      )}
      {!def ? (pending ? <Loading /> : <p className="calm-note">Für diese Übung gibt es noch keine Aufgaben.</p>) : (
        <>
          <div className="preview-controls">
            <div className="segmented preview-levels" role="tablist" aria-label="Stufe">
              {levels.map((item) => (
                <button key={item} type="button" role="tab" aria-selected={level === item} className={"lv" + item + (level === item ? " selected" : "")} onClick={() => { setLevel(item); setSolution(false); }}>
                  {LEVEL_LABELS[item]}
                </button>
              ))}
            </div>
            <div className="preview-actions">
              <button type="button" className="button secondary small" onClick={() => { setSeed(newSeed()); setSolution(false); }}>
                <RefreshCw size={18} aria-hidden="true" /> Neues Beispiel
              </button>
              <button type="button" className="button secondary small" aria-pressed={solution} onClick={() => setSolution(!solution)}>
                {solution ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />} {solution ? "Lösung ausblenden" : "Lösung zeigen"}
              </button>
            </div>
          </div>
          {info?.levels[level] && <p className="preview-level-text muted small-print">{LEVEL_LABELS[level]}: <RichText text={info.levels[level]} /></p>}
          {toolFor(blockId, level) !== "none" && <p className="preview-tools small-print muted">Hilfsmittel: <ToolBadge blockId={blockId} level={level} full className="preview-tool" /></p>}
          {result && "error" in result && <p className="notice notice-error">Beispiel konnte nicht erzeugt werden: {result.error}</p>}
          {result && "task" in result && <MethodView task={result.task} view={view} onChange={setView} />}
          {result && "task" in result && (
            <div className="preview-task" key={seed + ":" + level}>
              <TaskBodyView task={result.task} solution={solution} methods={view} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Lehrkraft-Vorschau: „Ansicht als …“ je Rechenart mit wählbarem Verfahren (nur bei Aufgaben mit mehreren Fassungen) */
function MethodView({ task, view, onChange }: { task: Task; view: CalcMethodPrefs; onChange: (next: CalcMethodPrefs) => void }) {
  const ops = methodOpsOf(task);
  if (!ops.length) return null;
  return (
    <div className="preview-methods">
      {ops.map((op) => (
        <div key={op} className="preview-method">
          <span className="small-print muted">Ansicht als (schriftlich {OP_WORD[op]}):</span>
          <div className="segmented" role="radiogroup" aria-label={`Ansicht: schriftlich ${OP_WORD[op]}`}>
            {(CALC_METHODS[op] as readonly string[]).map((method) => {
              const selected = shownMethod(view, op) === method;
              return (
                <button key={method} type="button" role="radio" aria-checked={selected} className={selected ? "selected" : ""} onClick={() => onChange({ ...view, [op]: method })}>
                  {methodName(op, method)}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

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
