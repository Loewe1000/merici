// Tipps in mehreren Stufen (step.hintMore): die aufgedeckten stehen untereinander, „Noch ein Tipp“ zeigt den nächsten.
import { Lightbulb } from "lucide-react";
import type { Step } from "../content/types";
import { hintLadder } from "../logic/hintChoice";
import { RichText } from "./content/richText";

export function HintLadder({ step, level, errors, onMore }: { step: Pick<Step, "hint" | "hintMore">; level: number; errors: number; /** fehlt = nur ansehen (Rückschau) */ onMore?: () => void }) {
  const { shown, next } = hintLadder(step, level, errors);
  return (
    <div className="hint-ladder">
      {shown.map((text, index) => (
        <p key={index} className="note-line hint">
          <Lightbulb size={20} aria-hidden="true" />
          <span className="hint-body"><span><strong>Tipp {index + 1}:</strong> <RichText text={text} formulas /></span></span>
        </p>
      ))}
      {onMore && next === "more" && <button type="button" className="link-button hint-more" onClick={onMore} data-keep-enter>Noch ein Tipp</button>}
      {onMore && next === "locked" && <p className="muted small-print">Den letzten Tipp gibt es nach dem ersten Versuch.</p>}
    </div>
  );
}
