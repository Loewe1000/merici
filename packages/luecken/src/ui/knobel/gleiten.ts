// Zahlen, die weich zu einem neuen Wert laufen (Ziffernwalzen, Maßstab einer Zeichnung). Bei „weniger Bewegung“ springen sie sofort.
import { useEffect, useRef, useState } from "react";
import { wenigerBewegung } from "./lage";

export function useGleiten(ziele: readonly number[], sekunden: number): number[] {
  const [jetzt, setJetzt] = useState(() => [...ziele]), hier = useRef(jetzt), schluessel = ziele.join(",");
  useEffect(() => {
    const von = hier.current, zu = [...ziele], gib = (w: number[]) => { hier.current = w; setJetzt(w); };
    if (von.join(",") === schluessel) return;
    if (wenigerBewegung() || von.length !== zu.length) { gib(zu); return; }
    const start = performance.now();
    let bild = requestAnimationFrame(function weiter(zeit) {
      const t = Math.max(0, Math.min(1, (zeit - start) / (sekunden * 1000)));
      gib(t < 1 ? zu.map((z, i) => von[i] + (z - von[i]) * (1 - (1 - t) ** 3)) : zu);
      if (t < 1) bild = requestAnimationFrame(weiter);
    });
    return () => cancelAnimationFrame(bild);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schluessel, sekunden]);
  return jetzt.length === ziele.length ? jetzt : [...ziele];
}
