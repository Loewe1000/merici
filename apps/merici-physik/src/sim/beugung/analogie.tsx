// Zwei Modell-Widgets zur Deutung der Ringe: Licht an gedrehten Kreuzgittern (optische Analogie) und Elektronen, die einzeln am Schirm ankommen.
import { useState } from "react";
import { ErklaerRegler } from "../erklaer/Regler";
import { K, ebenen, normalisiere, ringDurchmesser } from "./physik";

const FARBEN = [
  { name: "rot", nm: 650, farbe: "#ff5a4f" },
  { name: "grün", nm: 532, farbe: "#46e07a" },
  { name: "violett", nm: 405, farbe: "#b08cff" },
] as const;
const ANZAHL = [1, 2, 6, 60];

/** Punkte des Beugungsbilds eines Kreuzgitters (bis zur zweiten Ordnung), Abstand proportional zur Wellenlänge */
function gitterPunkte(nm: number, gitter: number): { x: number; y: number; r: number }[] {
  const s = (55 * nm) / 650;
  const punkte: { x: number; y: number; r: number }[] = [];
  for (let g = 0; g < gitter; g++) {
    // Drehlagen gleichmäßig über eine Vierteldrehung (ein Kreuzgitter wiederholt sich nach 90°)
    const w = ((g / gitter) * Math.PI) / 2;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const n = Math.abs(i) + Math.abs(j);
      if (n === 0 || n > 2) continue;
      const x = s * i, y = s * j;
      punkte.push({ x: x * Math.cos(w) - y * Math.sin(w), y: x * Math.sin(w) + y * Math.cos(w), r: n === 1 ? 4 : 2.6 });
    }
  }
  return punkte;
}

export function KreuzgitterWidget() {
  const [farbe, setFarbe] = useState(0);
  const [stufe, setStufe] = useState(0);
  const f = FARBEN[farbe]!;
  const n = ANZAHL[stufe]!;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg erkl-svg" viewBox="-130 -130 260 260" style={{ width: "100%", maxWidth: "20rem", alignSelf: "center" }} role="img"
        aria-label={`Beugungsbild von ${f.name}em Licht an ${n === 1 ? "einem Kreuzgitter: einzelne Punkte" : `${n} gegeneinander verdrehten Kreuzgittern: ${n > 20 ? "Ringe" : "mehr Punkte auf Kreisen"}`}`}>
        <rect x={-130} y={-130} width={260} height={260} rx={10} fill="#0b0e14" />
        {gitterPunkte(f.nm, n).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={f.farbe} opacity={n > 20 ? 0.55 : 0.95} />)}
        <circle cx={0} cy={0} r={6} fill={f.farbe} />
      </svg>
      <div className="sp-knoepfe erkl-knoepfe" role="group" aria-label="Lichtfarbe wählen">
        {FARBEN.map((x, i) => (
          <button key={x.name} type="button" className={"sp-knopf" + (i === farbe ? " gewaehlt" : "")} aria-pressed={i === farbe} onClick={() => setFarbe(i)}>{x.name} ({x.nm} nm)</button>
        ))}
      </div>
      <ErklaerRegler label="Zahl der gedrehten Gitter:" wert={stufe} text={String(n)} ariaText={`${n} Gitter`} min={0} max={ANZAHL.length - 1} schritt={1} onChange={setStufe} />
    </div>
  );
}

/** Zufall mit fester Saat: derselbe n-te Treffer landet immer am selben Ort */
const zufall = (i: number): number => { const t = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return t - Math.floor(t); };

const MAX = 6000;
/** Trefferorte in mm auf dem Schirm: heller Mittelfleck, innerer und äußerer Ring (Radien bei 5 kV), unscharf wie in der Röhre */
const TREFFER: [number, number][] = (() => {
  const z = normalisiere({ U: 5000 });
  const [d1, d2] = ebenen(z);
  const radien = [0, (ringDurchmesser(z, d1) / 2) * 1000, (ringDurchmesser(z, d2) / 2) * 1000];
  return Array.from({ length: MAX }, (_, i) => {
    const wahl = zufall(4 * i + 1);
    const art = wahl < 0.15 ? 0 : wahl < 0.68 ? 1 : 2;
    const gauss = Math.sqrt(-2 * Math.log(Math.max(1e-9, zufall(4 * i + 2)))) * Math.cos(2 * Math.PI * zufall(4 * i + 3));
    const r = radien[art]! + gauss * (art === 0 ? 1.6 : K.sigma * 1000);
    const w = 2 * Math.PI * zufall(4 * i + 4);
    return [r * Math.cos(w), r * Math.sin(w)];
  });
})();

export function EinzelElektronenWidget() {
  const [n, setN] = useState(0);
  const dazu = (k: number) => setN((v) => Math.min(MAX, v + k));
  const pfad = TREFFER.slice(0, n).map(([x, y]) => `M${x.toFixed(2)} ${y.toFixed(2)}h0.01`).join("");
  return (
    <div className="erkl-widget">
      <svg className="sp-svg erkl-svg" viewBox="-27 -27 54 54" style={{ width: "100%", maxWidth: "20rem", alignSelf: "center" }} role="img" aria-label={`Leuchtschirm mit ${n} Treffern`}>
        <rect x={-27} y={-27} width={54} height={54} rx={2} fill="#0b0e14" />
        <path d={pfad} fill="none" stroke="#7dffa0" strokeWidth={n < 100 ? 1.1 : n < 1000 ? 0.7 : 0.45} strokeLinecap="round" />
      </svg>
      <p className="erkl-status" role="status" aria-live="polite">{n === 0 ? "Noch kein Elektron angekommen." : `${n} ${n === 1 ? "Elektron ist" : "Elektronen sind"} angekommen.`}</p>
      <div className="sp-knoepfe erkl-knoepfe">
        <button type="button" className="sp-knopf" onClick={() => dazu(1)} disabled={n >= MAX}>+1</button>
        <button type="button" className="sp-knopf" onClick={() => dazu(20)} disabled={n >= MAX}>+20</button>
        <button type="button" className="sp-knopf" onClick={() => dazu(500)} disabled={n >= MAX}>+500</button>
        <button type="button" className="sp-knopf" onClick={() => dazu(5000)} disabled={n >= MAX}>+5000</button>
        <button type="button" className="sp-knopf" onClick={() => setN(0)} disabled={n === 0}>Von vorn</button>
      </div>
    </div>
  );
}
