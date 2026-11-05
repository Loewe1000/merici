// Eine Zeile neben dem Hauptknopf: kurze Rückmeldung (Lob, Hinweis, Frage bei leeren Feldern) mit „Warum?“.
import { Check, CircleAlert, CircleCheck, Eye, Info } from "lucide-react";
import { kitSlots } from "./slots";

export type Tone = "info" | "remark" | "error" | "good" | "solution";

export const TONE_ICON: Record<Tone, typeof Check> = { good: CircleCheck, error: CircleAlert, remark: CircleAlert, info: Info, solution: Eye };

/** eine kurze Zeile in der Aktionsleiste neben dem Hauptknopf */
export interface DockFeedback {
  tone: Tone;
  text: string;
  /** ausführliche Erklärung zum Fehler („Warum?“) */
  why?: string;
  /** leere Felder beim Prüfen: wie viele, und ob die Aufgabe Felder hat, die leer bleiben dürfen („Trotzdem prüfen“) */
  empty?: { count: number; blankish: boolean };
}

export function DockStatus({ feedback, onForce, onFill, whyOpen, onWhy }: {
  feedback: DockFeedback | null;
  /** „Trotzdem prüfen“ */
  onForce: () => void;
  /** „Weiter eintragen“ */
  onFill: () => void;
  /** Erklärung („Warum?“) steht offen */
  whyOpen: boolean;
  onWhy: () => void;
}) {
  const { Text } = kitSlots();
  const Icon = feedback ? TONE_ICON[feedback.tone] : null;
  return (
    <div className={"dock-status" + (feedback ? " tone-" + feedback.tone + (feedback.empty ? " empty-ask" : "") : "")} role="status" aria-live="polite">
      {feedback && Icon && (
        <>
          {!feedback.empty && <Icon className="dock-icon" size={22} aria-hidden="true" />}
          <span className="dock-text"><Text text={feedback.text} formulas /></span>
          {feedback.empty && (
            <span className="empty-actions">
              {feedback.empty.blankish && <button type="button" className="button secondary small" onClick={onForce} data-keep-enter>Trotzdem prüfen</button>}
              <button type="button" className="button secondary small" onClick={onFill} data-keep-enter>Weiter eintragen</button>
            </span>
          )}
          {feedback.why && (
            <button
              type="button"
              className="link-button way-toggle why-toggle"
              aria-expanded={whyOpen}
              onClick={onWhy}
              data-keep-enter
            >
              Warum?
            </button>
          )}
        </>
      )}
    </div>
  );
}
