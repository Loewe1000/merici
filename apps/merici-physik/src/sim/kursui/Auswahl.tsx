// Frage mit Antworten zur Auswahl (Vorhersage, Begründung, Ursache, Verständnisfrage): große Tasten, eine Antwort, Tastatur und Bildschirmleser.
import { useId, useMemo } from "react";
import { Check, X } from "lucide-react";
import { RichText } from "../../ui/content/richText";
import type { Auswahl as AuswahlDef } from "../kern/kurs";
import { mischung } from "./rotfaden";

export function Auswahl({ def, saat, wahl, onWahl, fest = false, aufloesen = false, urteil = null }: {
  def: AuswahlDef;
  /** Saat der Mischung (z. B. Level-id plus Rolle der Frage); ohne Angabe der Fragetext. Nach außen zählen immer die ursprünglichen Indizes */
  saat?: string;
  wahl: number | null;
  onWahl: (i: number) => void;
  /** nicht mehr änderbar */
  fest?: boolean;
  /** richtige und falsche Antwort markieren */
  aufloesen?: boolean;
  /** nur die gewählte Antwort markieren (nach dem Prüfen): richtig grün, falsch rot, ohne die richtige zu verraten */
  urteil?: "richtig" | "falsch" | null;
}) {
  const id = useId();
  const reihe = useMemo(() => mischung(def.optionen.length, saat ?? def.frage), [def.optionen.length, def.frage, saat]);
  return (
    <div className="kurs-auswahl" role="radiogroup" aria-labelledby={`${id}-f`}>
      <p className="kurs-auswahl-frage" id={`${id}-f`}><RichText text={def.frage} /></p>
      {reihe.map((i) => {
        const o = def.optionen[i]!;
        const gewaehlt = wahl === i;
        const markiert = (aufloesen && (i === def.richtig || gewaehlt)) || (urteil !== null && gewaehlt);
        const richtig = aufloesen ? i === def.richtig : urteil === "richtig";
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={gewaehlt}
            disabled={fest}
            className={"kurs-option" + (gewaehlt ? " gewaehlt" : "") + (markiert ? (richtig ? " richtig" : " falsch") : "")}
            onClick={() => onWahl(i)}
          >
            <span className="kurs-option-text"><RichText text={o} /></span>
            {markiert && (richtig ? <Check size={20} aria-label="richtig" /> : <X size={20} aria-label="falsch" />)}
          </button>
        );
      })}
    </div>
  );
}
