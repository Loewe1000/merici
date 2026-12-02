// Gemeinsame Helfer der Strombilder (strombild.tsx, strombild-neu.tsx): Glühbirne im Bild, reduzierte Bewegung, weiches Gleiten eines Werts.
import { useEffect, useRef, useState } from "react";

/** Bewegung des Systems reduziert? */
export function useReduziert(): boolean {
  const [r, setR] = useState(() => (typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false));
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setR(m.matches);
    m.addEventListener?.("change", f);
    return () => m.removeEventListener?.("change", f);
  }, []);
  return r;
}

// ---------------------------------------------------------------------------
// Glühbirne im Bild (Schaltzeichen mit Schein)

export function Birne({ x, y, an, schwach = false, r = 20 }: { x: number; y: number; an: boolean; schwach?: boolean; r?: number }) {
  const o = an ? (schwach ? 0.3 : 0.75) : 0;
  return (
    <g aria-hidden="true">
      {an && <circle cx={x} cy={y} r={r * 1.9} className="sb-schein" opacity={o} />}
      <circle cx={x} cy={y} r={r} className={"sb-glas" + (an ? (schwach ? " schwach" : " an") : "")} />
      <path className="sb-faden" d={`M ${x - r * 0.62} ${y - r * 0.62} L ${x + r * 0.62} ${y + r * 0.62} M ${x - r * 0.62} ${y + r * 0.62} L ${x + r * 0.62} ${y - r * 0.62}`} />
    </g>
  );
}

/** Wert, der weich zum Ziel gleitet (ms); bei reduzierter Bewegung springt er sofort */
export function useGleiten(ziel: number, reduziert: boolean, ms = 380): number {
  const [w, setW] = useState(ziel);
  const ref = useRef(ziel);
  useEffect(() => {
    if (reduziert) { ref.current = ziel; setW(ziel); return; }
    const von = ref.current;
    if (von === ziel) return;
    let id = 0, t0 = 0;
    const tick = (t: number) => {
      if (!t0) t0 = t;
      const p = Math.min(1, (t - t0) / ms);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      ref.current = von + (ziel - von) * e;
      setW(ref.current);
      if (p < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [ziel, reduziert, ms]);
  return w;
}
