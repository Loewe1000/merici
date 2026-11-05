import { LAMPEN_KANAELE, lampenName, lampenText } from "../../../content/kodier/lampenHilfe";
import "./kodier.css";
import "./lampen.css";

const KLASSEN = ["rot", "gruen", "blau"] as const;

/**
 * Das Lampen-Labor (Farbkodierung): drei Scheinwerfer, jeder an oder aus, und darüber die drei überlappenden Lichtkreise
 * auf schwarzem Grund. Die Mischung entsteht von allein (Bildschirmmischung), der Name der Mischung steht als Text da.
 * Fehlt `onChange`, ist das Gerät nur zum Ansehen (Lösungsweg).
 */
export default function Lampen({ lampen, onChange }: { lampen: readonly number[]; onChange?: (neu: number[]) => void }) {
  const stand = [0, 1, 2].map((i) => (lampen[i] ? 1 : 0));
  const name = lampenName(stand);
  const schalte = (i: number) => onChange?.(stand.map((x, k) => (k === i ? 1 - x : x)));
  return (
    <div className="kd-comp kd-lampen">
      <div
        className="kd-lampen__buehne"
        role="img"
        aria-label={`Lichtkreise der Bühne. ${lampenText(stand)}. Die Mischung ist ${name}.`}
      >
        {KLASSEN.map((k, i) => (
          <span key={k} className="kd-lampen__kreis" data-kanal={k} data-an={stand[i] ? "ja" : "nein"} aria-hidden="true" />
        ))}
      </div>
      <p className="kd-lampen__name" aria-live="polite">
        Deine Mischung: <strong>{name}</strong>
      </p>
      <div className="kd-lampen__schalter" role="group" aria-label="Die drei Scheinwerfer">
        {LAMPEN_KANAELE.map((kanal, i) => (
          <button
            key={kanal}
            type="button"
            className="kd-lampen__knopf"
            data-kanal={KLASSEN[i]}
            data-an={stand[i] ? "ja" : "nein"}
            aria-pressed={!!stand[i]}
            aria-label={`${kanal}: ${stand[i] ? "an" : "aus"}`}
            disabled={!onChange}
            onClick={() => schalte(i)}
          >
            <span className="kd-lampen__punkt" aria-hidden="true" />
            <span className="kd-lampen__kanal">{kanal}</span>
            <span className="kd-lampen__zustand">{stand[i] ? "an" : "aus"}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
