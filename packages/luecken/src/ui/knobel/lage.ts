// Was gerade mit dem Versuch ist: läuft der Ablauf nach „Prüfen“, was wurde zuletzt geprüft, ist das Rätsel gelöst? Jede Ansicht, jedes Bild und jeder
// Aufdruck holt sich das mit useLage() bzw. useAblauf(), ohne dass es durch alle Ebenen gereicht werden muss.
import { createContext, useContext, useEffect, useState } from "react";
import type { Stand } from "../../content/knobel";

/** Bewegung im Bild nach „Prüfen“ (raetsel.ablauf). laeuft = false: Endbild. Die Uhr und das Überspringen gehören dem Rahmen (KnobelSpiel). */
export interface Ablauf { n: number; status: string; /** Sekunden */ dauer: number; laeuft: boolean }

export interface Lage {
  /** letztes Prüfen (n zählt hoch) */
  pruefung: { n: number; status: string } | null;
  /** null = dieser Stand ist noch nicht geprüft: Bild zeigt nur, was gelegt ist */
  ablauf: Ablauf | null;
  /** zuletzt geprüfter Versuch; Werte mit erst: "geprueft" rechnen damit. null = noch keiner */
  geprueft: Stand | null;
  /** das Brett ist seit dem letzten Prüfen verändert: alte Ergebnisse grau zeigen */
  alt: boolean;
  geloest: boolean;
  /** so viele Tipps sind geholt (0 bis 3): ein Tipp darf etwas ins Bild zeichnen, z. B. eine gestrichelte Linie. Fehlt außerhalb des Spiels. */
  tipps?: number;
}
export const LageKontext = createContext<Lage>({ pruefung: null, ablauf: null, geprueft: null, alt: false, geloest: false });
export const useLage = (): Lage => useContext(LageKontext);

/** Wie weit ist der Ablauf? null = noch nicht geprüft, 0 bis 1 = läuft, 1 = Endbild (auch übersprungen und bei weniger Bewegung) */
export function useAblauf(): number | null {
  const { ablauf } = useLage(), n = ablauf?.laeuft ? ablauf.n : null, dauer = ablauf?.dauer ?? 1;
  const [weit, setWeit] = useState({ n: -1, t: 0 });
  useEffect(() => {
    if (n === null) return;
    const start = performance.now();
    let bild = requestAnimationFrame(function weiter(jetzt) {
      const t = Math.max(0, Math.min(1, (jetzt - start) / (dauer * 1000)));
      setWeit({ n, t });
      if (t < 1) bild = requestAnimationFrame(weiter);
    });
    return () => cancelAnimationFrame(bild);
  }, [n, dauer]);
  return !ablauf ? null : !ablauf.laeuft ? 1 : weit.n === ablauf.n ? weit.t : 0;
}
/** Abschnitt eines Ablaufs: teil(t, 0.25, 0.5) läuft von 0 bis 1, während t von 0,25 bis 0,5 geht; weich an beiden Enden */
export const teil = (t: number, von: number, bis: number): number => { const x = Math.max(0, Math.min(1, (t - von) / (bis - von))); return x * x * (3 - 2 * x); };

export const wenigerBewegung = (): boolean => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
