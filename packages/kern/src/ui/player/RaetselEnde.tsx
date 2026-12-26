// Nach einem Rätsel: Angebote in der Leiste unten, das gelöste Brett bleibt darüber stehen. Alles freiwillig.
import { ChevronRight } from "lucide-react";
import type { Level } from "@app/src/content";
import type { HomeworkNext } from "../starts";
import "./raetselende.css";

export function RaetselEnde({ geloest, level, levels, homework, onAgain, onLevel, onDone, doneLabel = "Fertig", noRepeat = false, note, onRetry }: {
  /** selbst gelöst (sonst wurde die Lösung angesehen) */
  geloest: boolean;
  level: Level;
  /** Stufen der Übung */
  levels: readonly Level[];
  homework?: HomeworkNext | null;
  onAgain: () => void;
  /** fehlt = Stufe fest */
  onLevel?: (level: Level) => void;
  onDone: () => void;
  doneLabel?: string;
  noRepeat?: boolean;
  /** kurzer Satz zum Speichern */
  note?: string | null;
  /** Speichern hat nicht geklappt: nochmal versuchen */
  onRetry?: () => void;
}) {
  const andere = onLevel && !noRepeat ? (geloest ? levels.find((l) => l > level) : [...levels].reverse().find((l) => l < level)) : undefined;
  const teil = homework?.done ? homework.next : null;
  return (
    <div className="raetsel-ende">
      <div className="raetsel-notiz" role="status">
        {note && <span>{note}</span>}
        {onRetry && <button type="button" className="link-button" onClick={onRetry}>Nochmal speichern</button>}
      </div>
      <div className="raetsel-wahl" role="group" aria-label="Wie geht es weiter?">
        <button type="button" className="button ghost" onClick={onDone} data-keep-enter>{doneLabel}</button>
        {andere !== undefined && <button type="button" className="button secondary" onClick={() => onLevel!(andere)} data-keep-enter>{geloest ? "Schwerer" : "Leichter"}</button>}
        {teil
          ? <a className="button primary" href={teil.href}>{teil.label} <ChevronRight size={20} aria-hidden="true" /></a>
          : !noRepeat && <button type="button" className="button primary" onClick={onAgain} autoFocus>Noch ein Rätsel</button>}
      </div>
    </div>
  );
}
