// Schaltzeichen für die Schaltungs-Simulationen (Kondensator, Spule, Widerstand, Quelle, Umschalter) im Stil der DIN-Zeichen aus ui/content/schaltzeichen.tsx
// (gleiche Linienklassen sp-linie, sp-rund). Alle Zeichen stehen um ihren Mittelpunkt (x, y); senkrecht (Kondensator, Quelle, Widerstand senkrecht) oder waagerecht.
// Beschriftungen: Formelzeichen kursiv, Marke tiefgestellt und aufrecht (Zeichen).
import type { ReactNode } from "react";
import "../../ui/content/schaltung.css";

/** Formelzeichen kursiv mit tiefgestellter Marke (U_C) als SVG-Text */
export function Zeichen({ x, y, s, idx, anker = "start", klasse }: { x: number; y: number; s: string; idx?: string; anker?: "start" | "middle" | "end"; klasse?: string }) {
  return (
    <text x={x} y={y} textAnchor={anker} className={klasse}>
      <tspan className="kursiv">{s}</tspan>{idx && <tspan dy={5} fontSize="0.72em">{idx}</tspan>}
    </text>
  );
}

const L = (x1: number, y1: number, x2: number, y2: number, k = "sp-linie") => <line className={k} x1={x1} y1={y1} x2={x2} y2={y2} />;

/** Kondensator senkrecht: Anschlüsse bei y−22 (oben) und y+22 (unten); `q` von −1 bis 1 färbt die Platten (oben positiv) */
export function KondensatorSenkrecht({ x, y, q = 0 }: { x: number; y: number; q?: number }) {
  const a = Math.min(1, Math.abs(q));
  return (
    <g>
      {L(x, y - 22, x, y - 6)}{L(x, y + 6, x, y + 22)}
      <line className="sp-linie" x1={x - 20} y1={y - 6} x2={x + 20} y2={y - 6} style={{ strokeWidth: 5, stroke: q > 0.02 ? `color-mix(in srgb, #d23b2f ${Math.round(a * 100)}%, var(--ink))` : q < -0.02 ? `color-mix(in srgb, #2563eb ${Math.round(a * 100)}%, var(--ink))` : undefined }} />
      <line className="sp-linie" x1={x - 20} y1={y + 6} x2={x + 20} y2={y + 6} style={{ strokeWidth: 5, stroke: q > 0.02 ? `color-mix(in srgb, #2563eb ${Math.round(a * 100)}%, var(--ink))` : q < -0.02 ? `color-mix(in srgb, #d23b2f ${Math.round(a * 100)}%, var(--ink))` : undefined }} />
    </g>
  );
}

/** Spule waagerecht: Anschlüsse bei x−32 und x+32, vier Windungen; Eisenkern als Balken darunter */
export function SpuleWaagerecht({ x, y, kern = false }: { x: number; y: number; kern?: boolean }) {
  const r = 8;
  let d = `M ${x - 32} ${y}`;
  for (let k = 0; k < 4; k++) d += ` a ${r} ${r} 0 0 1 ${2 * r} 0`;
  return (
    <g>
      <path className="sp-linie" d={d} />
      {kern && <><line className="sp-linie" x1={x - 30} y1={y + 12} x2={x + 30} y2={y + 12} style={{ strokeWidth: 2.5 }} /><line className="sp-linie" x1={x - 30} y1={y + 16} x2={x + 30} y2={y + 16} style={{ strokeWidth: 2.5 }} /></>}
    </g>
  );
}

/** Widerstand senkrecht (Rechteck): Anschlüsse bei y−28 und y+28 */
export function WiderstandSenkrecht({ x, y }: { x: number; y: number }) {
  return <g>{L(x, y - 28, x, y - 11)}{L(x, y + 11, x, y + 28)}<rect className="sp-rund" x={x - 8} y={y - 11} width={16} height={22} rx={2} /></g>;
}

/** Widerstand waagerecht: Anschlüsse bei x−28 und x+28 */
export function WiderstandWaagerecht({ x, y }: { x: number; y: number }) {
  return <g>{L(x - 28, y, x - 13, y)}{L(x + 13, y, x + 28, y)}<rect className="sp-rund" x={x - 13} y={y - 8} width={26} height={16} rx={2} /></g>;
}

/** Spannungsquelle senkrecht: Anschlüsse bei y−20 (Plus) und y+20 */
export function QuelleSenkrecht({ x, y }: { x: number; y: number }) {
  return (
    <g>
      {L(x, y - 20, x, y - 5)}{L(x, y + 5, x, y + 20)}
      <line className="sp-linie sp-plus" x1={x - 15} y1={y - 5} x2={x + 15} y2={y - 5} />
      <line className="sp-linie sp-minus" x1={x - 8} y1={y + 5} x2={x + 8} y2={y + 5} />
      <text className="sp-zeichen" x={x + 22} y={y - 8}>+</text>
    </g>
  );
}

/** Leitungsstück; aktiv: dicker und farbig */
export function Draht({ punkte, aktiv = false }: { punkte: readonly (readonly [number, number])[]; aktiv?: boolean }) {
  const d = punkte.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ");
  return <path d={d} className="sp-linie" style={aktiv ? { stroke: "var(--accent)", strokeWidth: 4.5 } : { strokeWidth: 2.6 }} fill="none" strokeLinejoin="round" />;
}

export function Knoten({ x, y }: { x: number; y: number }): ReactNode {
  return <circle className="sp-knoten" cx={x} cy={y} r={4.5} />;
}
