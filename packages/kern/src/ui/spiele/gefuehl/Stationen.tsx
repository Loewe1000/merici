// Die drei Stufen als Stationen eines Wegs: alle wählbar, geschaffte zeigen ihre Sterne.
import type { GegnerStufe } from "../../../spiele/types";

const STUFEN: GegnerStufe[] = [1, 2, 3];

export function Stationen({ stufe, sterne, texte, onStufe }: { stufe: GegnerStufe; sterne: number; texte: Record<GegnerStufe, string>; onStufe: (s: GegnerStufe) => void }) {
  return (
    <fieldset className="sg-stationen">
      <legend>Welche Stufe?</legend>
      {STUFEN.map((s) => (
        <label key={s} className={"spiel-karte sg-station" + (stufe === s ? " gewaehlt" : "") + (sterne >= s ? " geschafft" : "")}>
          <input type="radio" name="stufe" checked={stufe === s} onChange={() => onStufe(s)} />
          <span className="sg-marke" aria-hidden="true">{s}</span>
          <strong>Stufe {s}</strong>
          <span className="sg-station-sterne" role="img" aria-label={sterne >= s ? "geschafft" : "noch offen"}>{(sterne >= s ? "★" : "☆").repeat(s)}</span>
          <span className="sg-station-text">{texte[s]}</span>
        </label>
      ))}
    </fieldset>
  );
}
