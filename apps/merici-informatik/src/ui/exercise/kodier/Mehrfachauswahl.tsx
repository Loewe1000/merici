import { Check } from "lucide-react";
import type { AufgabeS } from "../../../content/kodier/aufgaben";
import AnzeigeBild from "./Anzeige";
import "./kodier.css";
import "./aufgabe.css";
import "./bausteine.css";

/**
 * Mehrfachauswahl (Format S mit mehreren richtigen Antworten): Kästchen statt Auswahlknöpfen. Vor dem Ende zeigt die
 * Ansicht nicht, welche gewählte Antwort falsch ist (das sagt nur der Hinweis „fehlt“ oder „zu viel“); nach dem Ende
 * sind alle richtigen grün und falsch gewählte mit „✗“ markiert.
 */
export default function Mehrfachauswahl({
  optionen,
  richtig,
  gewaehlt,
  onChange,
  gesperrt,
}: {
  optionen: AufgabeS["optionen"];
  richtig: readonly string[];
  gewaehlt: readonly string[];
  onChange: (ids: string[]) => void;
  gesperrt?: boolean;
}) {
  const umschalten = (id: string) => {
    if (gesperrt) return;
    onChange(gewaehlt.includes(id) ? gewaehlt.filter((x) => x !== id) : [...gewaehlt, id]);
  };
  return (
    <ul className="kd-mehr" role="group" aria-label="Wähle alle richtigen Antworten. Es können mehrere richtig sein.">
      {optionen.map((o) => {
        const an = gewaehlt.includes(o.id);
        return (
          <li key={o.id} role="none">
            <button
              type="button"
              role="checkbox"
              aria-checked={an}
              aria-label={`${o.text}${gesperrt && richtig.includes(o.id) ? ", richtig" : gesperrt && an ? ", gehört nicht dazu" : ""}`}
              className="kd-option"
              data-stand={gesperrt && richtig.includes(o.id) ? "richtig" : gesperrt && an ? "falsch" : undefined}
              disabled={gesperrt}
              onClick={() => umschalten(o.id)}
            >
              <span className="kd-mehr__kasten" aria-hidden="true">
                {(an || (gesperrt && richtig.includes(o.id))) && <Check size={18} strokeWidth={3} />}
              </span>
              <AnzeigeBild anzeige={o.anzeige} ohneNummern />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
