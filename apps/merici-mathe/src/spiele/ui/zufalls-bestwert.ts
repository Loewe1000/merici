// Eigener Bestwert der Zufalls-Spiele (nur auf diesem Gerät) und das Hochzählen im Finale.
import { useEffect, useState } from "react";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";

const KEY = "merici.spiel.bestwert.";

export function leseBest(spiel: string): number | null {
  try {
    const s = window.localStorage.getItem(KEY + spiel);
    const n = s === null ? NaN : Number(s);
    return Number.isFinite(n) ? n : null;
  } catch { return null; }
}

/** speichert nur, wenn der Wert besser ist */
export function merkeBest(spiel: string, wert: number) {
  const alt = leseBest(spiel);
  if (alt !== null && alt >= wert) return;
  try { window.localStorage.setItem(KEY + spiel, String(wert)); } catch { /* egal */ }
}

/** zählt in etwa einer Sekunde von 0 bis `ziel` (ohne Bewegung sofort) */
export function useHochzaehlen(ziel: number): number {
  const [stand, setStand] = useState(() => (wenigBewegung() ? ziel : 0));
  useEffect(() => {
    if (wenigBewegung()) { setStand(ziel); return; }
    const start = performance.now();
    let uhr = requestAnimationFrame(function male(jetzt: number) {
      const t = Math.max(0, Math.min(1, (jetzt - start) / 1100));
      setStand(Math.round(ziel * t));
      if (t < 1) uhr = requestAnimationFrame(male);
    });
    return () => cancelAnimationFrame(uhr);
  }, [ziel]);
  return stand;
}
