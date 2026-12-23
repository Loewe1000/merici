// Vorschau einer Übung für Lehrkräfte: echte Beispielaufgabe je Stufe in der Ansicht der Übungsart (Modus „preview“,
// Probieren möglich, nichts wird gespeichert), „Neues Beispiel“ (neuer Zufallsstart) und „Lösung zeigen“ (Modus „review“).
import { useMemo, useState } from "react";
import { Eye, EyeOff, RefreshCw } from "lucide-react";
import { activeNameGuard, createRng, generateTask, getBlockDef, guardTask, LEVEL_LABELS, locateBlock, type Level, type Task } from "../content";
import { RichText } from "./content/richText";
import { ExerciseBody } from "./exercise/registry";
import { BrokenNode, ErrorBoundary, objectKey } from "@schule/kern/src/ui/ErrorBoundary";

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export function TaskPreview({ blockId, initialLevel, showHeader = true }: {
  blockId: string;
  initialLevel?: Level;
  showHeader?: boolean;
}) {
  const def = getBlockDef(blockId);
  const info = locateBlock(blockId)?.block;
  const levels = def?.levels ?? [];
  const [level, setLevel] = useState<Level>(() => (initialLevel && levels.includes(initialLevel) ? initialLevel : levels[0] ?? 1));
  const [seed, setSeed] = useState(newSeed);
  const [solution, setSolution] = useState(false);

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
      {!def ? <p className="calm-note">Für diese Übung gibt es noch keine Aufgaben.</p> : (
        <>
          <div className="preview-controls">
            {levels.length > 1 && <div className="segmented preview-levels" role="tablist" aria-label="Stufe">
              {levels.map((item) => (
                <button key={item} type="button" role="tab" aria-selected={level === item} className={"lv" + item + (level === item ? " selected" : "")} onClick={() => { setLevel(item); setSolution(false); }}>
                  {LEVEL_LABELS[item]}
                </button>
              ))}
            </div>}
            <div className="preview-actions">
              <button type="button" className="button secondary small" onClick={() => { setSeed(newSeed()); setSolution(false); }}>
                <RefreshCw size={18} aria-hidden="true" /> Neues Beispiel
              </button>
              <button type="button" className="button secondary small" aria-pressed={solution} onClick={() => setSolution(!solution)}>
                {solution ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />} {solution ? "Lösung ausblenden" : "Lösung zeigen"}
              </button>
            </div>
          </div>
          {levels.length > 1 && info?.levels[level] && <p className="preview-level-text muted small-print">{LEVEL_LABELS[level]}: <RichText text={info.levels[level]} /></p>}
          {result && "error" in result && <p className="notice notice-error">Beispiel konnte nicht erzeugt werden: {result.error}</p>}
          {result && "task" in result && (
            <div className="preview-task" key={seed + ":" + level}>
              <StaticTaskBody task={result.task} solution={solution} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Eine konkrete Aufgabe ansehen: Modus „preview“ (probieren), mit `solution` die Musterlösung (Modus „review“) */
export function StaticTaskBody({ task: original, solution }: { task: Task; solution: boolean; /** nur noch aus Alt-Aufrufen; ohne Wirkung */ shownOnly?: boolean }) {
  // Namenssperre auch für gespeicherte Aufgaben (Serien, Vorschau vom Server); generateTask hat sie ggf. schon angewandt
  const guard = activeNameGuard();
  const task = useMemo(() => { try { return guardTask(original, guard); } catch { return original; } }, [original, guard]);
  // eine kaputte Darstellung reißt nicht die ganze Seite mit
  return (
    <ErrorBoundary where="vorschau-aufgabe" resetKey={objectKey(task.data) + solution} fallback={() => <BrokenNode />}>
      <ExerciseBody task={task} mode={solution ? "review" : "preview"} onResult={() => {}} />
    </ErrorBoundary>
  );
}
