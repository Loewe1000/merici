// Gemeinsame Bedienelemente der Spiele der Qualifikationsphase (Kapitel 6 bis 10): Regler mit Plus- und Minus-Knöpfen
// (kein Ziehen nötig, alle Knöpfe mindestens 48 px).
import { Minus, Plus } from "lucide-react";
import "./q-spiele.css";

export interface ReglerProps {
  name: string;
  /** angezeigter Wert (fertig formatiert) */
  anzeige: string;
  /** Schritte als Zahlen, negative links vom Wert, positive rechts; Knopfbeschriftung aus `text` */
  schritte: number[];
  /** Beschriftung eines Knopfs bei Beträgen ungleich 1 (Standard: „+10“ / „−10“) */
  text?: (schritt: number) => string;
  gesperrt?: boolean;
  onAendern: (schritt: number) => void;
}

export function Regler({ name, anzeige, schritte, text, gesperrt = false, onAendern }: ReglerProps) {
  const klein = schritte.filter((s) => s < 0).sort((a, b) => a - b);
  const gross = schritte.filter((s) => s > 0).sort((a, b) => a - b);
  const knopf = (s: number) => {
    const einfach = Math.abs(s) === Math.min(...schritte.map(Math.abs));
    const t = text ? text(s) : (s < 0 ? "−" : "+") + Math.abs(s);
    return (
      <button key={s} type="button" className="button qs-knopf" disabled={gesperrt} aria-label={`${name} ${s > 0 ? "erhöhen" : "verringern"}${einfach ? "" : " um " + t.replace(/^[+−]/, "")}`} onClick={() => onAendern(s)}>
        {einfach ? (s < 0 ? <Minus size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />) : t}
      </button>
    );
  };
  return (
    <div className="qs-regler-zeile">
      <span className="qs-regler-name">{name}</span>
      <span className="qs-stepper">{klein.map(knopf)}<output className="qs-wert" aria-live="polite">{anzeige}</output>{gross.map(knopf)}</span>
    </div>
  );
}
