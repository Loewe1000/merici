// Feldlinienbild zweier geladener Kugeln (Schnitt durch beide Mitten) als SVG, für Panel und Erklär-Seite. Ohne three.js.
import { useMemo } from "react";
import { K, feldlinien } from "./physik";

export const PLUS = "#c62828", MINUS = "#1d4ed8";
/** Ladung, zu der zwölf Linien gehören (Ladespannung 10 kV) */
export const Q_VOLL = 4 * Math.PI * K.eps0 * K.R * 10000;

export function Feldbild({ a, b, r, label, einzeln }: { /** Ladungen in C */ a: number; b: number; /** Abstand der Mitten in m */ r: number; label: string; /** nur Ladung 1 zeigen, ohne Nummern */ einzeln?: boolean }) {
  const linien = useMemo(() => feldlinien({ a, b, r }, Q_VOLL), [a, b, r]);
  // fester Ausschnitt (38 cm × 22 cm) um die Mitte zwischen den Kugeln, damit sich Bilder vergleichen lassen
  const S = 1000, B = 380, H = 220;
  const x = (m: number) => B / 2 + (m - r / 2) * S;
  const y = (m: number) => H / 2 - m * S;
  return (
    <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={label} style={{ width: "100%", maxWidth: 520, maxHeight: "100%", margin: "0 auto" }}>
      {linien.map((p, i) => {
        const m = Math.min(p.length - 2, Math.max(1, Math.round(Math.min(p.length * 0.5, 16))));
        const [x1, y1] = p[m]!, [x2, y2] = p[m + 1]!;
        const w = (Math.atan2(y(y2) - y(y1), x(x2) - x(x1)) * 180) / Math.PI;
        return (
          <g key={i} fill="none" stroke="currentColor" strokeWidth={1.2}>
            <polyline points={p.map(([px, py]) => `${x(px).toFixed(1)},${y(py).toFixed(1)}`).join(" ")} />
            <path d="M5 0L-4 -4V4Z" fill="currentColor" stroke="none" transform={`translate(${x(x1)} ${y(y1)}) rotate(${w})`} />
          </g>
        );
      })}
      {[[a, 0, "1"], [b, r, "2"]].slice(0, einzeln ? 1 : 2).map(([q, m, n]) => (
        <g key={n as string}>
          <circle cx={x(m as number)} cy={y(0)} r={K.R * S} fill={(q as number) === 0 ? "#9ca3af" : (q as number) > 0 ? PLUS : MINUS} />
          <text x={x(m as number)} y={y(0) + 6} textAnchor="middle" style={{ fill: "#fff", fontSize: 18, fontWeight: 700 }}>{(q as number) === 0 ? "0" : (q as number) > 0 ? "+" : "−"}</text>
          <text x={x(m as number)} y={y(0) + K.R * S + 16} textAnchor="middle" style={{ paintOrder: "stroke", stroke: "var(--surface, #fff)", strokeWidth: 4 }}>{einzeln ? "" : (n as string)}</text>
        </g>
      ))}
    </svg>
  );
}
