// Uhr der Spiele mit weicher Frist: requestAnimationFrame, hält an bei Tab-Wechsel (visibilitychange) und wenn das Fenster den
// Fokus verliert (nur, solange die Uhr läuft). Anhalten von Hand: P und Esc (nie die Leertaste). Logik rechnet mit dt.
import { useCallback, useEffect, useRef, useState } from "react";

const reduziertJetzt = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface SpielUhr {
  pausiert: boolean;
  anhalten: () => void;
  weiter: () => void;
  /** prefers-reduced-motion: Bewegung ohne Übergänge */
  reduziert: boolean;
}

export function useSpielUhr({ laeuft, onSchritt }: { laeuft: boolean; onSchritt: (dtMs: number) => void }): SpielUhr {
  const [pausiert, setPausiert] = useState(false);
  const schritt = useRef(onSchritt);
  schritt.current = onSchritt;
  const laeuftRef = useRef(laeuft);
  laeuftRef.current = laeuft;
  const anhalten = useCallback(() => setPausiert(true), []);
  const weiter = useCallback(() => setPausiert(false), []);

  useEffect(() => {
    if (!laeuft || pausiert) return;
    let id = 0;
    let zuletzt = performance.now();
    const lauf = (jetzt: number) => {
      // lange Pausen (z. B. gedrosselter Tab) zählen nicht als Zeit des Kindes
      const dt = Math.min(250, jetzt - zuletzt);
      zuletzt = jetzt;
      if (dt > 0) schritt.current(dt);
      id = requestAnimationFrame(lauf);
    };
    id = requestAnimationFrame(lauf);
    return () => cancelAnimationFrame(id);
  }, [laeuft, pausiert]);

  useEffect(() => {
    const halt = () => { if (laeuftRef.current) setPausiert(true); };
    const sichtbar = () => { if (document.visibilityState === "hidden") halt(); };
    document.addEventListener("visibilitychange", sichtbar);
    window.addEventListener("blur", halt);
    return () => {
      document.removeEventListener("visibilitychange", sichtbar);
      window.removeEventListener("blur", halt);
    };
  }, []);

  return { pausiert, anhalten, weiter, reduziert: reduziertJetzt() };
}
