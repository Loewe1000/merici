// „Ergibt keinen Sinn?“: dezenter Knopf im Aufgaben-Player und kleiner Dialog zum Melden (Kategorie + kurzer Kommentar).
// Die Meldung trägt die Aufgabe, die Versuche und den Stand beim Melden. Lesen können sie die Admins und die Lehrkräfte der Klasse des Kindes (server/reports.ts).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CircleCheck, X } from "lucide-react";
import type { GapInput, Task } from "../content";
import type { NewReport, ReportCategory, ReportContext, ReportSource, ReportState, StepLog } from "../shared/api-types";
import { api, errorMessage } from "../api";
import { workshopVersionOf } from "@schule/luecken/src/ui/workshopLoader";

export const COMMENT_MIN = 3;
export const COMMENT_MAX = 500;
const MAX_TASK_CHARS = 60_000;

export const CATEGORY_LABEL: Record<ReportCategory, string> = {
  task: "Aufgabe",
  input: "Eingabe",
  hint: "Tipp",
  feedback: "Rückmeldung / „Warum?“",
  solution: "Lösungsweg",
  other: "Etwas anderes",
};
const CATEGORIES = Object.keys(CATEGORY_LABEL) as ReportCategory[];

/** Stand beim Melden, ohne Kategorie und Kommentar */
export type ReportDraft = Omit<NewReport, "category" | "comment">;

function sourceOf(hash: string): ReportSource {
  switch (hash.replace(/^#\/?/, "").split("/")[0]) {
    case "ueben": return "block";
    case "zuweisung": return "assignment";
    case "klasse-seite": return "class-sheet";
    case "tp": case "uebungsseite": return "public-sheet";
    case "blatt": return "public-worksheet";
    case "dev": return "preview";
    default: return "other";
  }
}

/** Momentaufnahme der laufenden Aufgabe für die Meldung */
export function reportDraft({ task, stepIdx, inputs, mode, failed, remark, hintShown, whyShown, wayShown, steps, title, taskNumber, taskCount }: {
  task: Task;
  stepIdx: number;
  inputs: readonly GapInput[];
  mode: "edit" | "done" | "solution" | string;
  /** nach dem 1. Fehlversuch */
  failed: boolean;
  /** Hinweis (kein Fehler) steht da */
  remark: boolean;
  hintShown: boolean;
  whyShown: boolean;
  wayShown: boolean;
  steps: readonly (StepLog | undefined)[];
  title: string;
  taskNumber: number;
  taskCount: number;
}): ReportDraft {
  const state: ReportState = mode === "solution" ? "solution" : mode === "done" ? "done" : failed ? "wrong" : remark ? "remark" : "edit";
  const taskFits = JSON.stringify(task).length <= MAX_TASK_CHARS;
  const context: ReportContext = {
    ...(taskFits ? { task } : {}),
    // Werkstatt-Übungen: Zufallsstart, damit die Autor:in genau diese Aufgabe sieht (aus der Vorlage neu erzeugt)
    ...(typeof task.seed === "number" ? { seed: task.seed } : {}),
    // ... und aus welcher Fassung der Vorlage sie stammt (ein offener alter Tab zeigt vielleicht nicht die jetzt freigegebene)
    // (bei pausierten Runden die Version der Aufgabe selbst, nicht die inzwischen geladene)
    ...((task.templateVersion ?? workshopVersionOf(task.blockId)) !== undefined ? { workshopVersion: task.templateVersion ?? workshopVersionOf(task.blockId) } : {}),
    steps: steps.slice(0, stepIdx + 1).map((step) => step ?? { checks: [], hintOpened: false, solutionShown: false }),
    inputs: [...inputs],
    state,
    ...(hintShown ? { hintShown: true } : {}),
    ...(whyShown ? { whyShown: true } : {}),
    ...(wayShown ? { wayShown: true } : {}),
    route: window.location.hash.slice(0, 200),
    source: sourceOf(window.location.hash),
    title: title.slice(0, 160),
    taskNumber,
    taskCount,
  };
  return { blockId: task.blockId ?? null, level: task.level ?? null, taskKey: task.key ?? null, stepIndex: stepIdx, context };
}

/**
 * Dialog oben am Bildschirm (nicht mittig), damit die iPad-Tastatur ihn nicht verdeckt; folgt dem sichtbaren
 * Bereich (visualViewport), falls Safari beim Tippen verschiebt.
 */
export function ReportDialog({ draft, onClose }: { draft: ReportDraft; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [category, setCategory] = useState<ReportCategory | null>(null);
  const [comment, setComment] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);

  // sichtbaren Bereich verfolgen (Bildschirmtastatur): Dialog bleibt oben im Bild und passt in die Höhe
  useEffect(() => {
    const viewport = window.visualViewport;
    const dialog = ref.current;
    if (!viewport || !dialog) return;
    const update = () => {
      dialog.style.setProperty("--vv-top", `${Math.max(0, viewport.offsetTop)}px`);
      dialog.style.setProperty("--vv-height", `${viewport.height}px`);
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => { viewport.removeEventListener("resize", update); viewport.removeEventListener("scroll", update); };
  }, []);

  // nach dem Senden kurz „Danke“, dann von selbst zu
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!sent) return;
    const timer = window.setTimeout(() => closeRef.current(), 2600);
    return () => window.clearTimeout(timer);
  }, [sent]);

  const length = [...comment.trim()].length;

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    if (!category) { setProblem("Tippe oben an, was keinen Sinn ergibt."); return; }
    if (length < COMMENT_MIN) { setProblem("Schreib kurz dazu, was nicht stimmt."); textRef.current?.focus(); return; }
    setProblem(null);
    setError(null);
    setBusy(true);
    try {
      await api.sendReport({ ...draft, category, comment: comment.trim() });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={ref}
      className="dialog dialog-report"
      aria-label="Aufgabe melden"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="dialog-inner">
        <header className="dialog-head">
          <h2>{sent ? "Gesendet" : "Aufgabe melden"}</h2>
          <button type="button" className="icon-button" aria-label="Schließen" onClick={onClose}><X size={24} /></button>
        </header>
        {sent ? (
          <div className="dialog-body report-thanks" role="status">
            <CircleCheck size={28} aria-hidden="true" />
            <p>Danke! Das schauen wir uns an.</p>
          </div>
        ) : (
          <form className="report-form" onSubmit={submit} noValidate>
            <div className="dialog-body">
              <fieldset className="report-field">
                <legend>Was ergibt keinen Sinn?</legend>
                <div className="report-chips" role="group" aria-label="Art der Meldung">
                  {CATEGORIES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={"report-chip" + (category === item ? " selected" : "")}
                      aria-pressed={category === item}
                      onClick={() => { setCategory(item); setProblem(null); }}
                    >
                      {CATEGORY_LABEL[item]}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="report-field">
                <span className="visually-hidden">Kommentar</span>
                <textarea
                  ref={textRef}
                  value={comment}
                  onChange={(event) => { setComment(event.target.value); if (problem) setProblem(null); }}
                  onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void submit(); } }}
                  placeholder="Was genau stimmt nicht? Kurz reicht."
                  maxLength={COMMENT_MAX}
                  rows={3}
                  enterKeyHint="send"
                  aria-label="Kommentar zur Aufgabe"
                  aria-invalid={problem !== null && length < COMMENT_MIN}
                />
                {length > COMMENT_MAX - 100 && <span className="report-count muted small-print">{length} / {COMMENT_MAX}</span>}
              </label>
              <p className="muted small-print">Deine Lehrkraft und das Team sehen die Aufgabe, deine Eingaben und deinen Text.</p>
              {problem && <p className="report-problem" role="alert">{problem}</p>}
              {error && <p className="report-problem" role="alert">{error}</p>}
            </div>
            <footer className="dialog-actions">
              <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
              <button type="submit" className="button primary" disabled={busy}>{busy ? "Wird gesendet …" : "Senden"}</button>
            </footer>
          </form>
        )}
      </div>
    </dialog>
  );
}
