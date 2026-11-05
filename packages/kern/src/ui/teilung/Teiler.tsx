// Trennlinie zum Ziehen zwischen zwei Bereichen (Splitscreen). Fachneutral: Der Teiler kennt nur einen Anteil (0 bis 1) des ersten Bereichs
// an seinem Elternelement. Ziehen mit Finger oder Maus, Pfeiltasten (mit Umschalt größere Schritte), Pos1/Ende für Minimum und Maximum, Eingabe und Doppeltipp setzen auf den Standard zurück.
// useTeilung merkt sich den Anteil je Schlüssel auf diesem Gerät (localStorage).
import { useCallback, useRef, useState } from "react";
import "./teilung.css";

const lies = (schluessel: string): number | null => {
  try { const v = Number(localStorage.getItem(schluessel)); return Number.isFinite(v) && v > 0 && v < 1 ? v : null; } catch { return null; }
};

/** Anteil mit Speicher: [wert, setzen, gesetzt]. Ohne gespeicherten Wert gilt der Standard (gesetzt = false: noch nie gezogen). */
export function useTeilung(schluessel: string, standard: number): [number, (v: number) => void, boolean] {
  const [gespeichert, setGespeichert] = useState(() => lies(schluessel));
  const setzen = useCallback((v: number) => {
    setGespeichert(v);
    try { localStorage.setItem(schluessel, String(Math.round(v * 1000) / 1000)); } catch { /* privates Fenster */ }
  }, [schluessel]);
  return [gespeichert ?? standard, setzen, gespeichert !== null];
}

export interface TeilerProps {
  /** "senkrecht": Linie steht senkrecht, teilt links und rechts; "waagrecht": teilt oben und unten */
  richtung: "senkrecht" | "waagrecht";
  /** Anteil des ersten Bereichs (links oder oben) am Elternelement */
  wert: number;
  min?: number;
  max?: number;
  /** Doppeltipp und Pos1-Taste setzen darauf zurück */
  standard: number;
  onWert: (v: number) => void;
  /** Name für Bildschirmleser, z. B. „Breite der Bühne“ */
  name: string;
  /** Bezugselement für den Anteil (CSS-Selektor, nächster Vorfahre); ohne Angabe das Elternelement */
  bezug?: string;
  /** Der Anteil zählt vom Ende her (der zweite Bereich wächst beim Ziehen nach links oder oben) */
  vomEnde?: boolean;
  className?: string;
}

export function Teiler({ richtung, wert, min = 0.15, max = 0.85, standard, onWert, name, vomEnde = false, bezug, className }: TeilerProps) {
  const el = useRef<HTMLDivElement>(null);
  const zieht = useRef(false);
  const begrenze = (v: number) => Math.min(max, Math.max(min, v));
  const ausZeiger = (x: number, y: number) => {
    const eltern = bezug ? el.current?.parentElement?.closest<HTMLElement>(bezug) : el.current?.parentElement;
    if (!eltern) return;
    const r = eltern.getBoundingClientRect();
    let v = richtung === "senkrecht" ? (x - r.left) / r.width : (y - r.top) / r.height;
    if (vomEnde) v = 1 - v;
    onWert(begrenze(v));
  };
  const schritt = 0.02;
  // beim Ziehen nach rechts oder unten wächst der erste Bereich, vom Ende her gezählt der zweite
  const vor = vomEnde ? -1 : 1;
  return (
    <div
      ref={el}
      className={"teiler teiler-" + richtung + (className ? " " + className : "")}
      role="separator"
      aria-orientation={richtung === "senkrecht" ? "vertical" : "horizontal"}
      aria-label={name}
      aria-valuemin={Math.round(min * 100)}
      aria-valuemax={Math.round(max * 100)}
      aria-valuenow={Math.round(wert * 100)}
      aria-valuetext={`${Math.round(wert * 100)} Prozent`}
      tabIndex={0}
      onPointerDown={(e) => {
        e.preventDefault();
        zieht.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        document.documentElement.classList.add("teiler-zieht");
      }}
      onPointerMove={(e) => { if (zieht.current) ausZeiger(e.clientX, e.clientY); }}
      onPointerUp={(e) => { zieht.current = false; document.documentElement.classList.remove("teiler-zieht"); try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* schon frei */ } }}
      onPointerCancel={() => { zieht.current = false; document.documentElement.classList.remove("teiler-zieht"); }}
      onDoubleClick={() => onWert(standard)}
      onKeyDown={(e) => {
        const plus = richtung === "senkrecht" ? "ArrowRight" : "ArrowDown";
        const minus = richtung === "senkrecht" ? "ArrowLeft" : "ArrowUp";
        const s = e.shiftKey ? 0.1 : schritt;
        if (e.key === plus) onWert(begrenze(wert + vor * s));
        else if (e.key === minus) onWert(begrenze(wert - vor * s));
        else if (e.key === "Home") onWert(min);
        else if (e.key === "End") onWert(max);
        else if (e.key === "Enter") onWert(standard);
        else return;
        e.preventDefault();
      }}
    >
      <span className="teiler-griff" aria-hidden="true" />
    </div>
  );
}
