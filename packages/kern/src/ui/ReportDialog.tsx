// „Ergibt keinen Sinn?“: kleiner Dialog zum Melden (Kategorie + kurzer Kommentar), für alle Apps gleich.
// Dieselbe Oberfläche meldet Fehler in Kursen und Spielen (draft.context.kurs, KursMelden.tsx): eigene Überschrift, eigene Bereiche und Urteile, dieselben gespeicherten Werte.
// Die Meldung trägt die Aufgabe und den Stand beim Melden (Momentaufnahme: reportDraft in der Weiche @app/src/ui/reportDraft.app).
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { CircleCheck, X } from "lucide-react";
import { verdictsFor, type ReportCategory, type ReportVerdict } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { CATEGORY_LABEL, REPORT_PRIVACY_NOTE, reportExcerpt } from "@app/src/ui/reportDraft.app";
import { KURS_BEREICHE } from "../shared/reports";
import { COMMENT_MAX, COMMENT_MIN, type ReportDraft } from "./reportBasis";
import { useUngespeichert } from "./ungespeichert";
import "./report-dialog.css";

export { COMMENT_MAX, COMMENT_MIN, MAX_TASK_CHARS, sourceOf, type ReportDraft } from "./reportBasis";
export { CATEGORY_LABEL };

const CATEGORIES = Object.keys(CATEGORY_LABEL) as ReportCategory[];

/**
 * Dialog oben am Bildschirm (nicht mittig), damit die iPad-Tastatur ihn nicht verdeckt; folgt dem sichtbaren
 * Bereich (visualViewport), falls Safari beim Tippen verschiebt.
 */
export function ReportDialog({ draft, onClose, hinweis = REPORT_PRIVACY_NOTE }: { draft: ReportDraft; onClose: () => void; /** wer was sieht (Zeile unter dem Textfeld) */ hinweis?: string | null }) {
  const bereiche = draft.context.kurs ? KURS_BEREICHE[draft.context.kurs.art] : null;
  const categories = bereiche ? (Object.keys(bereiche) as ReportCategory[]) : CATEGORIES;
  const titel = bereiche ? "Fehler melden" : "Aufgabe melden";
  const ref = useRef<HTMLDialogElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const verdictsRef = useRef<HTMLDivElement>(null);
  const problemRef = useRef<HTMLParagraphElement>(null);
  const [category, setCategory] = useState<ReportCategory | null>(null);
  const [verdict, setVerdict] = useState<ReportVerdict | null>(null);
  const [comment, setComment] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  useUngespeichert(!sent && comment.trim() !== "");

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
    const update = (event?: Event) => {
      dialog.style.setProperty("--vv-top", `${Math.max(0, viewport.offsetTop)}px`);
      dialog.style.setProperty("--vv-height", `${viewport.height}px`);
      // Geht die Bildschirmtastatur auf, wird der Dialog kürzer: Das Textfeld darin bleibt zu sehen
      const feld = document.activeElement;
      if (event?.type === "resize" && feld instanceof HTMLTextAreaElement && dialog.contains(feld)) feld.scrollIntoView({ block: "nearest" });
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

  // Fehlermeldung sichtbar machen (iPad-Tastatur); geht es um das Urteil, den Fokus auf die Urteils-Gruppe setzen
  const problemFocus = useRef<"verdict" | "text" | null>(null);
  useEffect(() => {
    if (!problem && !error) return;
    if (problem && problemFocus.current === "verdict") verdictsRef.current?.focus({ preventScroll: true });
    problemRef.current?.scrollIntoView({ block: "nearest" });
    problemFocus.current = null;
  }, [problem, error]);

  const length = [...comment.trim()].length;
  // Urteile des gewählten Bereichs (bei „Etwas anderes“ keine: dort ist der Text Pflicht)
  const verdicts = !category ? [] : bereiche ? bereiche[category]?.urteile ?? [] : verdictsFor(category);
  // betroffener Inhalt (z. B. der geöffnete Tipp), falls die App einen liefert
  const excerpt = useMemo(() => (category ? reportExcerpt(draft, category) : null), [draft, category]);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    if (!category) { setProblem(bereiche ? "Tippe oben an, was nicht stimmt." : "Tippe oben an, was keinen Sinn ergibt."); return; }
    if (!verdict && length < COMMENT_MIN) {
      setProblem(verdicts.length > 0 ? "Tippe an, was nicht passt, oder schreib kurz dazu." : "Schreib kurz dazu, was nicht stimmt.");
      problemFocus.current = verdicts.length > 0 ? "verdict" : "text";
      if (verdicts.length === 0) textRef.current?.focus();
      return;
    }
    setProblem(null);
    setError(null);
    setBusy(true);
    try {
      await api.sendReport({ ...draft, category, comment: comment.trim(), verdict });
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
      aria-label={titel}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="dialog-inner">
        <header className="dialog-head">
          <h2>{sent ? "Gesendet" : titel}</h2>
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
                <legend>{bereiche ? "Worum geht es?" : "Was ergibt keinen Sinn?"}</legend>
                <div className="report-chips" role="group" aria-label="Art der Meldung">
                  {categories.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={"report-chip" + (category === item ? " selected" : "")}
                      aria-pressed={category === item}
                      onClick={() => { if (item !== category) setVerdict(null); setCategory(item); setProblem(null); }}
                    >
                      {bereiche?.[item]?.label ?? CATEGORY_LABEL[item]}
                    </button>
                  ))}
                </div>
              </fieldset>
              {verdicts.length > 0 && (
                <fieldset className="report-field">
                  <legend>Was stimmt nicht?</legend>
                  <div className="report-verdicts" role="group" aria-label="Was stimmt nicht?" tabIndex={-1} ref={verdictsRef}>
                    {verdicts.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={"report-verdict" + (verdict === item.id ? " selected" : "")}
                        aria-pressed={verdict === item.id}
                        onClick={() => { setVerdict(verdict === item.id ? null : item.id); setProblem(null); }}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              {excerpt && (
                <div className="report-excerpt">
                  <p className="report-excerpt-label">Um diesen Tipp geht es:</p>
                  {excerpt}
                </div>
              )}
              <label className="report-field">
                <span className="visually-hidden">Kommentar</span>
                <textarea
                  ref={textRef}
                  value={comment}
                  onChange={(event) => { setComment(event.target.value); if (problem) setProblem(null); }}
                  onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void submit(); } }}
                  placeholder={verdict ? "Möchtest du noch etwas dazuschreiben? (freiwillig)" : "Was genau stimmt nicht? Kurz reicht."}
                  maxLength={COMMENT_MAX}
                  rows={3}
                  enterKeyHint="send"
                  aria-label={bereiche ? "Kommentar" : "Kommentar zur Aufgabe"}
                  aria-invalid={problem !== null && !verdict && length < COMMENT_MIN}
                />
                {length > COMMENT_MAX - 100 && <span className="report-count muted small-print">{length} / {COMMENT_MAX}</span>}
              </label>
              {hinweis && <p className="muted small-print">{hinweis}</p>}
              {problem && <p className="report-problem" role="alert" ref={problemRef}>{problem}</p>}
              {error && <p className="report-problem" role="alert" ref={problemRef}>{error}</p>}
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
