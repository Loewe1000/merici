// Einfaches räumliches Koordinatensystem als SVG (Parallelprojektion, mit dem Finger drehbar) für die Spiele im Raum.
// Die Spiele zeichnen ihre Dinge selbst und bekommen dafür die Projektion.
import { useRef, useState, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import type { V3 } from "../raum";

export interface Bild3 {
  /** Punkt im Raum → [x, y, Tiefe] im SVG */
  p: (v: V3) => [number, number, number];
  /** Pfad durch Punkte (geschlossen mit zu = true) */
  d: (pts: V3[], zu?: boolean) => string;
  einheit: number;
}

export const B3 = 560, H3 = 440;
const START = { gier: -0.62, nick: 0.42 };

export function Raum3({ radius, mitte = [0, 0, 0], label, children }: { radius: number; mitte?: V3; label: string; children: (b: Bild3) => ReactNode }) {
  const [w, setW] = useState(START);
  const zug = useRef<{ x: number; y: number; gier: number; nick: number } | null>(null);
  const einheit = (H3 / 2 - 30) / radius;
  const cg = Math.cos(w.gier), sg = Math.sin(w.gier), cn = Math.cos(w.nick), sn = Math.sin(w.nick);
  const p = (v: V3): [number, number, number] => {
    const x = v[0] - mitte[0], y = v[1] - mitte[1], z = v[2] - mitte[2];
    // x₁ nach vorn, x₂ nach rechts, x₃ nach oben
    const tief = x * cg - y * sg, rechts = x * sg + y * cg;
    return [B3 / 2 + rechts * einheit, H3 / 2 - (z * cn - tief * sn) * einheit, tief * cn + z * sn];
  };
  const d = (pts: V3[], zu = false) => pts.map((q, i) => { const [x, y] = p(q); return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`; }).join("") + (zu ? "Z" : "");
  const l = Math.ceil(radius * 0.75);
  const achsen: [V3, string][] = [[[1, 0, 0], "x₁"], [[0, 1, 0], "x₂"], [[0, 0, 1], "x₃"]];
  return (
    <div className="qz-raum">
      <svg viewBox={`0 0 ${B3} ${H3}`} className="qz-buehne qz-nacht" role="img" aria-label={label} style={{ touchAction: "none", cursor: "grab" }}
        onPointerDown={(e) => { zug.current = { x: e.clientX, y: e.clientY, ...w }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const z = zug.current; if (z) setW({ gier: z.gier - (e.clientX - z.x) / 130, nick: Math.max(0.05, Math.min(1.3, z.nick + (e.clientY - z.y) / 160)) }); }}
        onPointerUp={() => { zug.current = null; }} onPointerCancel={() => { zug.current = null; }}>
        {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 137) % B3} cy={(i * 89 + (i % 7) * 31) % H3} r={i % 5 === 0 ? 1.8 : 1} fill="#8fa3d8" opacity={0.55} />)}
        {/* Boden (x₁x₂-Ebene) mit Gitter */}
        {Array.from({ length: 2 * l + 1 }, (_, i) => i - l).map((k) => (
          <g key={k} stroke="#31406b" strokeWidth={1}>
            <path d={d([[k, -l, 0], [k, l, 0]])} />
            <path d={d([[-l, k, 0], [l, k, 0]])} />
          </g>
        ))}
        {achsen.map(([a, name]) => {
          const ende: V3 = [a[0] * (l + 0.6), a[1] * (l + 0.6), a[2] * (l + 0.6)];
          const [x, y] = p([a[0] * (l + 1.1), a[1] * (l + 1.1), a[2] * (l + 1.1)]);
          return (
            <g key={name}>
              <path d={d([[-a[0] * l, -a[1] * l, -a[2] * l], ende])} stroke="#c9d4f5" strokeWidth={2} />
              <text x={x} y={y + 6} textAnchor="middle" fill="#e8eeff" fontSize={19} fontStyle="italic" fontWeight={700}>{name}</text>
              {Array.from({ length: l }, (_, i) => i + 1).filter((k) => l <= 5 || k % 2 === 0).map((k) => {
                const [u, v] = p([a[0] * k, a[1] * k, a[2] * k]);
                return <g key={k}><circle cx={u} cy={v} r={2.5} fill="#c9d4f5" /><text x={u + 8} y={v - 4} fill="#9fb0e0" fontSize={14}>{k}</text></g>;
              })}
            </g>
          );
        })}
        {children({ p, d, einheit })}
      </svg>
      <button type="button" className="qz-zurueck" aria-label="Ansicht zurücksetzen" onClick={() => setW(START)}><RotateCcw size={18} aria-hidden="true" /></button>
      <span className="qz-dreh">Ziehen zum Drehen</span>
    </div>
  );
}
