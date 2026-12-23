// Gemeinsame Teile der Szenen (Spiele der Qualifikationsphase): Ablauf mit Fortschritt 0 bis 1, Funkenwolke im SVG,
// Sterne, Zahlensteller. Bei „weniger Bewegung“ läuft nichts, die Szene steht sofort am Ende.
import { useCallback, useEffect, useRef, useState } from "react";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import "./q-szene.css";

export interface Lauf {
  /** Fortschritt des laufenden (oder letzten) Ablaufs, 0 bis 1 */
  t: number;
  laeuft: boolean;
  /** Ablauf starten; `danach` wird einmal am Ende gerufen */
  start: (ms: number, danach?: () => void) => void;
  stopp: () => void;
}

export function useLauf(): Lauf {
  const [t, setT] = useState(0);
  const [laeuft, setLaeuft] = useState(false);
  const bild = useRef(0);
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopp = useCallback(() => {
    cancelAnimationFrame(bild.current);
    if (uhr.current) clearTimeout(uhr.current);
    setLaeuft(false);
    setT(0);
  }, []);
  useEffect(() => () => { cancelAnimationFrame(bild.current); if (uhr.current) clearTimeout(uhr.current); }, []);
  const start = useCallback((ms: number, danach?: () => void) => {
    cancelAnimationFrame(bild.current);
    if (uhr.current) clearTimeout(uhr.current);
    const fertig = () => { cancelAnimationFrame(bild.current); setT(1); setLaeuft(false); danach?.(); };
    setLaeuft(true);
    if (wenigBewegung()) { uhr.current = setTimeout(fertig, 250); return; }
    setT(0);
    let beginn: number | null = null;
    const tick = (jetzt: number) => {
      beginn ??= jetzt;
      const x = Math.min(1, (jetzt - beginn) / ms);
      setT(x);
      if (x < 1) bild.current = requestAnimationFrame(tick);
    };
    bild.current = requestAnimationFrame(tick);
    // Ende über die Uhr: läuft auch, wenn der Tab im Hintergrund keine Bilder zeichnet
    uhr.current = setTimeout(fertig, ms + 40);
  }, []);
  return { t, laeuft, start, stopp };
}

export const sanft = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
export const klemme = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** Funken, die von (x, y) auseinanderfliegen (im SVG, Koordinaten der viewBox) */
export function Wolke({ x, y, farbe = "#ffd35c", r = 34, n = 14 }: { x: number; y: number; farbe?: string; r?: number; n?: number }) {
  return (
    <g className="qz-wolke" style={{ transformOrigin: `${x}px ${y}px` }} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const w = (i / n) * Math.PI * 2 + (i % 2) * 0.2;
        const l = r * (i % 3 === 0 ? 1 : 0.7);
        return <path key={i} d={`M${x + Math.cos(w) * l * 0.45},${y + Math.sin(w) * l * 0.45}L${x + Math.cos(w) * l},${y + Math.sin(w) * l}`} stroke={farbe} strokeWidth={3} strokeLinecap="round" />;
      })}
    </g>
  );
}

export function Sterne({ n, von = 3, text }: { n: number; von?: number; text?: string }) {
  return (
    <span className="qz-sterne" role="img" aria-label={`${n} von ${von} Sternen`}>
      {Array.from({ length: von }, (_, i) => <span key={i} className={i < n ? "an" : ""}>★</span>)}
      {text && <em>{text}</em>}
    </span>
  );
}

/** Ganze Zahl einstellen: −, Zahl (auch eintippen), +; Ziele mindestens 44 px */
export function Steller({ wert, onWert, name, aus, min = -99, max = 99, onEnter }: { wert: string; onWert: (t: string) => void; name: string; aus?: boolean; min?: number; max?: number; onEnter?: () => void }) {
  const zahl = Number(wert.replace("−", "-").replace(",", "."));
  const setze = (d: number) => onWert(String(klemme((Number.isFinite(zahl) ? zahl : 0) + d, min, max)).replace("-", "−"));
  return (
    <span className="qz-steller">
      <button type="button" disabled={aus} aria-label={`${name} verringern`} onClick={() => setze(-1)}>−</button>
      <input value={wert} disabled={aus} aria-label={name} autoComplete="off" inputMode="text" placeholder="?" onChange={(e) => onWert(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") onEnter?.(); }} />
      <button type="button" disabled={aus} aria-label={`${name} erhöhen`} onClick={() => setze(1)}>+</button>
    </span>
  );
}
