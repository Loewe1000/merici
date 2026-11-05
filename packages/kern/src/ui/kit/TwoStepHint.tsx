// Tipp in zwei Stufen: zuerst der Satz, auf Wunsch („Noch ein Tipp“) auch das Bild. Nur die Darstellung;
// welche Stufe offen ist und wie sie gezählt wird, entscheidet der Player.
import type { ReactNode } from "react";
import { Lightbulb } from "lucide-react";

export function TwoStepHint({ text, picture, level, onMore }: {
  text: ReactNode;
  /** Bild der zweiten Stufe; fehlt es, gibt es nur eine Stufe */
  picture?: ReactNode;
  /** 1 = Satz, 2 = Satz und Bild */
  level: 0 | 1 | 2;
  /** „Noch ein Tipp“ */
  onMore?: () => void;
}) {
  return (
    <div className="note-line hint">
      <Lightbulb size={20} aria-hidden="true" />
      <span className="hint-body">
        <span>{text}</span>
        {level >= 2 && picture && <span className="hint-picture">{picture}</span>}
      </span>
      {level === 1 && picture && onMore && (
        <button type="button" className="link-button hint-more" onClick={onMore} data-keep-enter>Noch ein Tipp</button>
      )}
    </div>
  );
}
