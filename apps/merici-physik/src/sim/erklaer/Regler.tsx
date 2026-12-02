// Kleiner Regler für Erklär-Widgets (fachneutral): Beschriftung mit Wert, Schieber mit großer Fläche zum Greifen (iPad).
import { useId } from "react";
import { RichText } from "../../ui/content/richText";

export function ErklaerRegler({ label, wert, text, ariaText, min, max, schritt, onChange }: {
  /** Beschriftung (RichText, $…$ erlaubt) ohne den Wert */
  label: string;
  wert: number;
  /** Wert als Text hinter der Beschriftung, z. B. „5,0 kV“ */
  text: string;
  /** Sprechtext des Schiebers, wenn der Wert nicht im Text stehen soll (Ablese-Übung) */
  ariaText?: string;
  min: number;
  max: number;
  schritt: number;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="erkl-regler">
      <label htmlFor={id} className="erkl-regler-label"><RichText text={label} /> <strong className="erkl-regler-wert">{text}</strong></label>
      <input id={id} className="sp-schieber" type="range" min={min} max={max} step={schritt} value={wert} aria-valuetext={ariaText ?? text} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}
