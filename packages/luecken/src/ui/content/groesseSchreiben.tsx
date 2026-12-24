// Größe schreiben: die ganze Größe steht wie auf Papier in EINEM Feld (GroesseField mit eigener Einheitentastatur), darunter in
// Worten, wie die App sie liest (einheitenLesart.ts). Keine Vervollständigung, keine Vorschläge.
import { useId, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { GroesseField } from "./groesseFeld";
import { GroesseAnzeige } from "./groesseAnzeige";
import { parseNumber } from "../../content/si";
import { useTastenfeldPlatz } from "./tastenfeldPlatz";
import { useTastenfeldZu } from "../../logic/tastenfeldWahl";
import { gespeicherteEinheit, lesart } from "./einheitenLesart";
import "./groesseSchreiben.css";

interface Props {
  value: string;
  unit: string;
  /** immer beide Teile zusammen */
  onChange: (next: { value: string; unit: string }) => void;
  /** Eingabetaste: wie „Prüfen“ */
  onEnter: () => void;
  /** false = nur anzeigen (geprüft, Lösung, Protokoll) */
  editable: boolean;
  /** sichtbare Beschriftung, schon gesetzt; null = keine */
  label: ReactNode;
  /** Name für Bildschirmleser */
  name: string;
  /** an die Einheit erinnern, wenn das Feld nur mit Zahl verlassen wird (nicht bei Lösungen ohne Einheit) */
  erinnern: boolean;
}

export function GroesseSchreiben({ value, unit, onChange, onEnter, editable, label, name, erinnern }: Props) {
  const wurzel = useRef<HTMLDivElement>(null);
  const unten = useRef<HTMLParagraphElement>(null);
  const [fokus, setFokus] = useState(false);
  const id = useId();
  const tastenZu = useTastenfeldZu();
  // Das Feld behält seine eigene Schreibweise, sonst würde es beim Tippen neu gesetzt und der Cursor spränge
  const [eigen, setEigen] = useState({ roh: "", gespeichert: "" });
  // das unten angedockte Tastenfeld darf Feld und Lesart nicht verdecken (auch im Player, der nicht als Seite rollt)
  // Anker ist die Lesart (unterstes Element); der Rahmen selbst hat keinen eigenen Kasten (display: contents)
  useTastenfeldPlatz(unten, ".ek-pad", fokus && editable && !tastenZu);

  if (!editable) return <GroesseAnzeige label={label} value={value} unit={unit} />;

  const verlassen = (event: FocusEvent) => {
    if (wurzel.current?.contains(event.relatedTarget as Node | null)) return;
    window.setTimeout(() => { if (!wurzel.current?.contains(document.activeElement)) setFokus(false); }, 150);
  };
  const fehlt = erinnern && !fokus && !unit && parseNumber(value) !== null;
  const text = fehlt ? "Die Einheit fehlt noch." : lesart(value, unit);
  return (
    <div ref={wurzel} className={"gs-wurzel" + (fehlt ? " gs-fehlt" : "")} onFocus={() => setFokus(true)} onBlur={verlassen}>
      <div className="gs-zeile">
        {label && <span className="gs-label">{label}</span>}
        <span className="gs-feld" aria-describedby={id}>
          <GroesseField
            value={value}
            unit={unit === eigen.gespeichert ? eigen.roh : unit}
            readOnly={false}
            label={`${name}: Größe mit Einheit`}
            onChange={(next) => {
              const gespeichert = gespeicherteEinheit(next.unit);
              setEigen({ roh: next.unit, gespeichert });
              onChange({ value: next.value, unit: gespeichert });
            }}
            // erst die Tastatur schließen: sie läge sonst über der Rückmeldung und der Erinnerung an die Einheit
            onEnter={() => { (document.activeElement as HTMLElement | null)?.blur(); onEnter(); }}
          />
        </span>
      </div>
      <p ref={unten} id={id} className={"gs-lesart" + (text.startsWith("Gelesen") ? "" : " gs-hinweis")} aria-live="polite">{text}</p>
    </div>
  );
}
