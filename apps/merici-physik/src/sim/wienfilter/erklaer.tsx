// Kleine Widgets für die Erklär-Level zu Wien-Filter und Massenspektrometer (Register: src/sim/erklaer/register.ts).
// Eigener Zustand, eigene Regler, ohne three.js; die Zeichnungen sind SVG.
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";

const de = (v: number, n = 1) => v.toFixed(n).replace(".", ",").replace("-", "−");
const BLAU = "#2563eb", ROT = "#d23b2f", GRUEN = "#138a5c", GELB = "#b26a00";

function Pfeil({ x, y, dx, dy, farbe, name, index, nx = 10, ny = 4 }: { x: number; y: number; dx: number; dy: number; farbe: string; name?: string; index?: string; nx?: number; ny?: number }) {
  const l = Math.hypot(dx, dy);
  if (l < 2) return null;
  const ux = dx / l, uy = dy / l, k = Math.min(12, l * 0.6);
  const ex = x + dx, ey = y + dy;
  return (
    <g>
      <line x1={x} y1={y} x2={ex - ux * k * 0.7} y2={ey - uy * k * 0.7} stroke={farbe} strokeWidth={4} />
      <path d={`M${ex},${ey}L${ex - ux * k - uy * k * 0.55},${ey - uy * k + ux * k * 0.55}L${ex - ux * k + uy * k * 0.55},${ey - uy * k - ux * k * 0.55}Z`} fill={farbe} />
      {name && <text x={ex + nx} y={ey + ny} style={{ fill: farbe, stroke: "var(--surface)", strokeWidth: 5, paintOrder: "stroke" }}><tspan className="kursiv">{name}</tspan>{index && <tspan dy={5} style={{ fontSize: "0.75em" }}>{index}</tspan>}</text>}
    </g>
  );
}

/** Feld aus der Zeichenebene heraus: Kreise mit Punkt */
function Punkte({ x, y, b, h }: { x: number; y: number; b: number; h: number }) {
  return (
    <g stroke={GRUEN} fill={GRUEN} opacity={0.65}>
      {Array.from({ length: 3 }, (_, i) => Array.from({ length: 4 }, (_, j) => (
        <g key={`${i}-${j}`}><circle cx={x + (b * (j + 0.5)) / 4} cy={y + (h * (i + 0.5)) / 3} r={7} fill="none" /><circle cx={x + (b * (j + 0.5)) / 4} cy={y + (h * (i + 0.5)) / 3} r={2} /></g>
      )))}
    </g>
  );
}

/** Elektron, das nach rechts fliegt: nur elektrisches Feld oder nur Magnetfeld, Kraft bei wählbarem Tempo */
export function EinzelnWidget() {
  const [v, setV] = useState(2);
  return (
    <div className="erkl-widget">
      <svg className="sp-svg erkl-svg" viewBox="0 0 480 240" role="img" aria-label={`Links ein Elektron im elektrischen Feld, die Kraft nach unten bleibt gleich. Rechts ein Elektron im Magnetfeld, die Kraft nach oben wächst mit dem Tempo. Gewähltes Tempo: ${v} mal 10 hoch 7 Meter je Sekunde.`}>
        <text x={120} y={20} textAnchor="middle">nur E-Feld</text>
        <text x={360} y={20} textAnchor="middle">nur Magnetfeld</text>
        <rect x={20} y={32} width={200} height={10} fill={BLAU} /><text x={225} y={42}>−</text>
        <rect x={20} y={190} width={200} height={10} fill={ROT} /><text x={225} y={200}>+</text>
        <Punkte x={260} y={40} b={200} h={150} />
        {[120, 360].map((cx) => <g key={cx}><circle cx={cx} cy={115} r={10} fill={GELB} /><Pfeil x={cx + 12} y={115} dx={v * 24} dy={0} farbe={BLAU} name="v" /></g>)}
        <Pfeil x={120} y={127} dx={0} dy={46} farbe={ROT} name="F" index="el" />
        <Pfeil x={360} y={103} dx={0} dy={-v * 23} farbe={ROT} name="F" index="L" />
        <text x={360} y={222} textAnchor="middle">⊙ Feld zeigt zu dir</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Geschwindigkeit $v$ =" wert={v} text={`${de(v)} · 10⁷ m/s`} min={1} max={3} schritt={0.5} onChange={setV} />
      </div>
    </div>
  );
}

/** Beide Felder zugleich: Kräftebilanz bei wählbarem Tempo (Felder fest, Gleichgewicht bei 2 · 10^7 m/s) */
export function GleichgewichtWidget() {
  const [v, setV] = useState(2.5);
  const fel = 60, fl = (60 * v) / 2;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg erkl-svg" viewBox="0 0 480 240" role="img" aria-label={`Elektron zwischen Kondensatorplatten im Magnetfeld bei ${de(v)} mal 10 hoch 7 Meter je Sekunde. ${fl > fel ? "Die Lorentzkraft überwiegt, die Bahn biegt nach oben." : fl < fel ? "Die elektrische Kraft überwiegt, die Bahn biegt nach unten." : "Beide Kräfte sind gleich groß, die Bahn ist gerade."}`}>
        <rect x={40} y={20} width={400} height={10} fill={BLAU} /><text x={448} y={31}>−</text>
        <rect x={40} y={210} width={400} height={10} fill={ROT} /><text x={448} y={221}>+</text>
        <Punkte x={260} y={40} b={180} h={160} />
        <path d={`M40,120 L150,120 Q 260,120 370,${120 - (v - 2) * 70}`} fill="none" stroke={GELB} strokeWidth={3} strokeDasharray="7 5" />
        <circle cx={150} cy={120} r={11} fill={GELB} />
        <Pfeil x={150} y={108} dx={0} dy={-fl} farbe={ROT} name="F" index="L" />
        <Pfeil x={150} y={132} dx={0} dy={fel} farbe={ROT} name="F" index="el" />
        <Pfeil x={163} y={120} dx={v * 24} dy={0} farbe={BLAU} name="v" ny={20} />
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Geschwindigkeit $v$ (Felder bleiben gleich) =" wert={v} text={`${de(v)} · 10⁷ m/s`} min={1} max={3} schritt={0.5} onChange={setV} />
        <p className="erkl-zeile"><RichText text={fl > fel ? "Die Lorentzkraft ist größer: Das Elektron biegt nach oben ab." : fl < fel ? "Die elektrische Kraft ist größer: Das Elektron biegt nach unten ab." : "Beide Kräfte sind gleich groß: Das Elektron fliegt geradeaus."} /></p>
      </div>
    </div>
  );
}

/** Gleich schnelle Ionen im Magnetfeld: Halbkreise je nach Masse, ohne Zahlen */
export function SortierenWidget() {
  const [m, setM] = useState(20);
  const r = (mm: number) => mm * 6.2;
  const bahn = (mm: number) => `M60,190 A${r(mm)},${r(mm)} 0 0 1 ${60 + 2 * r(mm)},190`;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg erkl-svg" viewBox="0 0 480 230" role="img" aria-label="Gleich schnelle Ionen fliegen im Magnetfeld auf Halbkreisen zurück zum Detektor. Schwerere Ionen beschreiben den größeren Halbkreis.">
        <Punkte x={20} y={10} b={440} h={170} />
        <line x1={20} y1={192} x2={460} y2={192} stroke="var(--ink)" strokeWidth={5} />
        <path d={bahn(20)} fill="none" stroke={BLAU} strokeWidth={3} strokeDasharray="6 5" />
        <path d={bahn(m)} fill="none" stroke={ROT} strokeWidth={4} />
        <circle cx={60 + 2 * r(m)} cy={192} r={8} fill={ROT} />
        <text x={60} y={216} textAnchor="middle">Spalt</text>
        <text x={440} y={216} textAnchor="end">Detektor</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Masse des Ions (gestrichelt: zum Vergleich) =" wert={m} text={m < 20 ? "leichter" : m > 20 ? "schwerer" : "gleich"} min={14} max={28} schritt={2} onChange={setM} />
      </div>
    </div>
  );
}

/** Halbkreis mit Zahlen: Masse und Magnetfeld wählbar, Filterspannung fest 400 V, Plattenabstand 1 cm */
export function HalbkreisWidget() {
  const [m, setM] = useState(20);
  const [b, setB] = useState(300);
  const v = 400 / 0.01 / (b / 1000);
  const x = ((2 * m * 1.6605e-27 * v) / (1.602e-19 * (b / 1000))) * 100;
  const px = x * 9;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg erkl-svg" viewBox="0 0 480 260" role="img" aria-label={`Halbkreis eines Ions mit ${m} u bei ${b} Millitesla. Es trifft den Detektor ${de(x)} Zentimeter neben dem Spalt.`}>
        <line x1={20} y1={220} x2={460} y2={220} stroke="var(--ink)" strokeWidth={5} />
        <path d={`M40,220 A${px / 2},${px / 2} 0 0 1 ${40 + px},220`} fill="none" stroke={ROT} strokeWidth={4} />
        <circle cx={40 + px} cy={220} r={8} fill={ROT} />
        <line x1={40} y1={240} x2={40 + px} y2={240} stroke="var(--ink)" />
        <text x={40 + px / 2} y={256} textAnchor="middle">x = 2r = {de(x)} cm</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Masse des Ions $m$ =" wert={m} text={`${m} u`} min={6} max={26} schritt={1} onChange={setM} />
        <ErklaerRegler label="Magnetfeld $B$ =" wert={b} text={`${b} mT`} min={250} max={450} schritt={50} onChange={setB} />
      </div>
    </div>
  );
}

/** Massenspektrum von Chlor: zwei Peaks im Verhältnis drei zu eins */
export function SpektrumBild() {
  const X = (u: number) => 60 + (u - 33) * 70;
  const peak = (u: number, h: number) => <path d={`M${X(u) - 9},170 Q${X(u) - 4},170 ${X(u)},${170 - h} Q${X(u) + 4},170 ${X(u) + 9},170`} fill="none" stroke={BLAU} strokeWidth={3} />;
  return (
    <svg className="sp-svg erkl-svg" viewBox="0 0 480 220" role="img" aria-label="Massenspektrum von Chlor mit einem hohen Peak bei 35 u und einem etwa ein Drittel so hohen Peak bei 37 u.">
      <line x1={40} y1={170} x2={450} y2={170} stroke="var(--ink)" strokeWidth={2} />
      <line x1={40} y1={170} x2={40} y2={20} stroke="var(--ink)" strokeWidth={2} />
      <text x={48} y={30}>Anteil</text>
      {peak(35, 130)}{peak(37, 43)}
      {[34, 35, 36, 37, 38].map((u) => <g key={u}><line x1={X(u)} x2={X(u)} y1={170} y2={178} stroke="var(--ink)" /><text x={X(u)} y={198} textAnchor="middle">{u}</text></g>)}
      <text x={450} y={214} textAnchor="end">Masse in u</text>
    </svg>
  );
}
