// Spieluhr: ruft onSchritt(dtMs) bei jedem Bild auf und hält an, wenn das Fenster unsichtbar wird oder den Fokus verliert.
// Das Spiel rechnet nur mit dt (nie mit der Wanduhr), darum steht die Zeit beim Anhalten wirklich still. `reduziert` meldet
// prefers-reduced-motion: Spiele zeigen dann Sprungbewegungen statt weicher Bewegung und rechnen mit Tempo ×0,75 (REDUZIERT_TEMPO).
import { useCallback, useEffect, useRef, useState } from "react";

/** Tempo bei reduzierter Bewegung */
export const REDUZIERT_TEMPO = 0.75;
/** Längster Zeitschritt eines Bildes (ms): nach einem Ruckler springt die Zeit nicht */
export const MAX_SCHRITT_MS = 100;

export const bewegungReduziert = (): boolean => {
  try { return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
};

export function useSpielUhr({ laeuft, onSchritt }: { laeuft: boolean; onSchritt: (dtMs: number) => void }) {
  const [pausiert, setPausiert] = useState(false);
  const schritt = useRef(onSchritt);
  schritt.current = onSchritt;
  const reduziert = useRef(bewegungReduziert()).current;

  const anhalten = useCallback(() => setPausiert(true), []);
  const weiter = useCallback(() => setPausiert(false), []);

  useEffect(() => {
    const halt = () => setPausiert(true);
    const sichtbar = () => { if (document.hidden) halt(); };
    document.addEventListener("visibilitychange", sichtbar);
    window.addEventListener("blur", halt);
    return () => {
      document.removeEventListener("visibilitychange", sichtbar);
      window.removeEventListener("blur", halt);
    };
  }, []);

  useEffect(() => {
    if (!laeuft || pausiert) return;
    let bild = 0;
    let zuletzt: number | null = null;
    const tick = (jetzt: number) => {
      const dt = zuletzt === null ? 0 : Math.min(MAX_SCHRITT_MS, jetzt - zuletzt);
      zuletzt = jetzt;
      if (dt > 0) schritt.current(dt);
      bild = requestAnimationFrame(tick);
    };
    bild = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(bild);
  }, [laeuft, pausiert]);

  return { pausiert, anhalten, weiter, reduziert };
}
