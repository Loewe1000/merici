// Schriftgröße in Diagrammen: Ein SVG mit viewBox wird auf dem Handy verkleinert, die Zahlen an den Achsen wären dann kaum zu lesen.
// useSkala misst die Breite und liefert die Schrift in Einheiten des Bildes so, dass sie auf dem Bildschirm etwa 14 px hoch ist.
import { useEffect, useRef, useState, type RefObject } from "react";

export interface Skala {
  /** Schriftgröße der Achsenzahlen in Bildeinheiten */
  fs: number;
  /** Breite des Elements in Pixeln (0, solange nicht gemessen) */
  breite: number;
}

export function useSkala<T extends HTMLElement>(viewBreite: number, ziel = 14): [RefObject<T | null>, Skala] {
  const ref = useRef<T | null>(null);
  const [breite, setBreite] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const messen = () => { const w = el.clientWidth; if (w > 0) setBreite((alt) => (Math.abs(alt - w) >= 1 ? w : alt)); };
    messen();
    const ro = new ResizeObserver(messen);
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewBreite]);
  const fs = breite > 0 ? Math.min(22, Math.max(12, Math.round(((ziel * viewBreite) / breite) * 10) / 10)) : 13;
  return [ref, { fs, breite }];
}

/** Anzahl der Teilstriche, die bei dieser Schriftgröße nebeneinander Platz haben (jeweils etwa fünf Zeichen breit) */
export const maxTicks = (platz: number, fs: number): number => Math.max(2, Math.min(6, Math.floor(platz / (fs * 2.75 * 1.5))));
