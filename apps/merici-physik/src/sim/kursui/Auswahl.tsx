// Frage mit Antworten zur Auswahl (Vorhersage, Begründung, Ursache, Verständnisfrage): große Tasten, eine Antwort, Tastatur und Bildschirmleser.
import { useId, useMemo } from "react";
import { Check, X } from "lucide-react";
import { RichText } from "../../ui/content/richText";
import type { Auswahl as AuswahlDef } from "../kern/kurs";

/** Reihenfolge der Antworten: feste Mischung aus einer Saat (id oder Fragetext), damit die richtige Antwort nicht immer vorn steht und bei jedem Öffnen gleich bleibt. Eintrag = Index in def.optionen */
export function mischung(anzahl: number, saat: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < saat.length; i++) { h ^= saat.charCodeAt(i); h = Math.imul(h, 16777619); }
  const zufall = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const reihe = Array.from({ length: anzahl }, (_, i) => i);
  for (let i = anzahl - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [reihe[i], reihe[j]] = [reihe[j]!, reihe[i]!]; }
  return reihe;
}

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
