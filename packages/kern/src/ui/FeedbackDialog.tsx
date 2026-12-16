// „Feedback zur App“ (Kontomenü, Lehrkräfte und Schüler:innen): Art wählen, kurz beschreiben, senden.
// Seite, Seitentitel, Fenstergröße und Browser werden automatisch mitgeschickt (der Dialog sagt das). Lesen können es nur Admins.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CircleCheck, X } from "lucide-react";
import { FEEDBACK_CATEGORIES, type FeedbackCategory, type NewFeedback, type Role } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { useUngespeichert } from "./ungespeichert";

export const FEEDBACK_MIN = 3;
export const FEEDBACK_MAX = 1000;

export const FEEDBACK_LABEL: Record<FeedbackCategory, string> = {
  bug: "Etwas funktioniert nicht",
  idea: "Idee oder Wunsch",
  other: "Sonstiges",
};

/** Kontext beim Öffnen des Dialogs (der Dialog selbst verdeckt die Seite, deshalb vorher festhalten) */
function captureContext(): NewFeedback["context"] {
  return {
    route: window.location.hash.slice(0, 200),
    pageTitle: document.title.slice(0, 160),
    viewport: { w: window.innerWidth, h: window.innerHeight },
    userAgent: navigator.userAgent.slice(0, 300),
  };
}

export function FeedbackDialog({ role, onClose }: { role: Role; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [context] = useState(captureContext);
  const [category, setCategory] = useState<FeedbackCategory | null>(null);
  const [comment, setComment] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  useUngespeichert(!sent && comment.trim() !== "");
  const student = role === "student";

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);

  // sichtbaren Bereich verfolgen (Bildschirmtastatur), wie beim Melden von Aufgaben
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
    if (!category) { setProblem("Tippe oben an, worum es geht."); return; }
    if (length < FEEDBACK_MIN) { setProblem("Schreib bitte kurz dazu, worum es geht."); textRef.current?.focus(); return; }
    setProblem(null);
    setError(null);
    setBusy(true);
    try {
      await api.sendFeedback({ category, comment: comment.trim(), context });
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
      aria-labelledby="feedback-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="dialog-inner">
        <header className="dialog-head">
          <h2 id="feedback-title">{sent ? "Gesendet" : "Feedback zur App"}</h2>
          <button type="button" className="icon-button" aria-label="Schließen" onClick={onClose}><X size={24} /></button>
        </header>
        {sent ? (
          <div className="dialog-body report-thanks" role="status">
            <CircleCheck size={28} aria-hidden="true" />
            <p>Danke! Deine Rückmeldung ist angekommen.</p>
          </div>
        ) : (
          <form className="report-form" onSubmit={submit} noValidate>
            <div className="dialog-body">
              <fieldset className="report-field">
                <legend>Worum geht es?</legend>
                <div className="report-chips">
                  {FEEDBACK_CATEGORIES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={"report-chip" + (category === item ? " selected" : "")}
                      aria-pressed={category === item}
                      onClick={() => { setCategory(item); setProblem(null); }}
                    >
                      {FEEDBACK_LABEL[item]}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="report-field">
                <span className="visually-hidden">Deine Nachricht</span>
                <textarea
                  ref={textRef}
                  value={comment}
                  onChange={(event) => { setComment(event.target.value); if (problem) setProblem(null); }}
                  onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void submit(); } }}
                  placeholder={category === "bug" ? "Was ist passiert? Was hast du vorher gemacht?" : "Was möchtest du uns sagen? Kurz reicht."}
                  maxLength={FEEDBACK_MAX}
                  rows={4}
                  aria-describedby="feedback-hint"
                  aria-invalid={problem !== null && length < FEEDBACK_MIN}
                />
                <span className="report-count muted small-print" aria-live="off">{length} / {FEEDBACK_MAX}</span>
              </label>
              <p id="feedback-hint" className="muted small-print feedback-hint">
                {student ? "Schreib bitte keine Namen oder Passwörter hinein." : "Bitte keine personenbezogenen Daten von Schüler:innen."}
                {" "}Mitgeschickt werden automatisch: die Seite, auf der du gerade bist, die Fenstergröße und dein Browser.
              </p>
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
