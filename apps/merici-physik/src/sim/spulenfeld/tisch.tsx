// Draufsicht auf den Tisch als Zeichnung (Maße in mm, oben ist Norden): Magnet, Draht oder Spule, Kompassnadel, Feilspäne, auf Wunsch Feldlinien.
// Genutzt vom Panel (Kompass antippen) und vom Erklär-Bild.
import { useMemo } from "react";
import { K, feldlinien, spaene, type SpulenfeldZustand } from "./physik";

type Quelle = Pick<SpulenfeldZustand, "quelle" | "strom" | "umgepolt">;
export const BILD = { x: K.tisch.x * 1000 + 14, z: K.tisch.z * 1000 + 12 };
const mm = (v: number) => Math.round(v * 10000) / 10;
const pfad = (p: readonly [number, number][]) => p.map(([x, z], i) => `${i ? "L" : "M"}${mm(x)} ${mm(z)}`).join(" ");

export function Kompass({ x, z, richtung, r = 17 }: { x: number; z: number; richtung: [number, number]; r?: number }) {
  const [a, b] = richtung;
  const spitze = (s: number) => `${s * a * r * 0.9},${s * b * r * 0.9} ${-b * r * 0.22},${a * r * 0.22} ${b * r * 0.22},${-a * r * 0.22}`;
  return (
    <g transform={`translate(${mm(x)} ${mm(z)})`}>
      <circle r={r} fill="#fff" stroke="#3a4250" strokeWidth={1.4} />
      <polygon points={spitze(1)} fill="#d22f27" />
      <polygon points={spitze(-1)} fill="#8b93a1" />
      <circle r={1.8} fill="#222" />
    </g>
  );
}

export function TischBild({ quelle, strom, umgepolt, mitSpaenen = false, mitLinien = false, eigeneLinien, rand, kinder, label, onOrt }: Quelle & {
  mitSpaenen?: boolean; mitLinien?: boolean; eigeneLinien?: [number, number][][]; rand?: { x: number; z: number }; kinder?: React.ReactNode; label: string; onOrt?: (x: number, z: number) => void;
}) {
  const streu = useMemo(() => (mitSpaenen ? spaene({ quelle, strom, umgepolt }) : []), [mitSpaenen, quelle, strom, umgepolt]);
  const tischLinien = useMemo(() => (mitLinien ? feldlinien({ quelle, strom, umgepolt }) : []), [mitLinien, quelle, strom, umgepolt]);
  const linien = eigeneLinien ?? tischLinien;
  const bild = rand ? { x: mm(rand.x), z: mm(rand.z) } : BILD;
  const s = K.tischspule;
  return (
    <svg
      viewBox={`${-bild.x} ${-bild.z} ${2 * bild.x} ${2 * bild.z}`} role="img" aria-label={label}
      style={{ display: "block", width: "100%", height: "auto", maxHeight: "100%", background: "#f3efe4", borderRadius: 10, touchAction: onOrt ? "none" : undefined, cursor: onOrt ? "crosshair" : undefined }}
      onPointerDown={onOrt ? (e) => {
        const svg = e.currentTarget, m = svg.getScreenCTM();
        if (!m) return;
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
        onOrt(p.x / 1000, p.y / 1000);
      } : undefined}
    >
      {streu.map((p, i) => <line key={i} x1={mm(p.x - p.rx * 0.0034)} y1={mm(p.z - p.rz * 0.0034)} x2={mm(p.x + p.rx * 0.0034)} y2={mm(p.z + p.rz * 0.0034)} stroke="#454b55" strokeWidth={1.1} />)}
      {linien.map((p, i) => {
        const erste = p[0]!, letzte = p[p.length - 1]!;
        // geschlossene Linie: zweiter Pfeil auf dem äußersten Stück (Rückweg)
        const zu = quelle === 2 && p.length > 40 && Math.hypot(erste[0] - letzte[0], erste[1] - letzte[1]) < 0.004;
        const aussen = zu ? p.reduce((k, q, j) => (Math.abs(q[1]) > Math.abs(p[k]![1]) ? j : k), 0) : -1;
        const m = zu ? 0 : Math.floor(p.length / (quelle === 1 ? 8 : 2));
        const pfeile = (zu ? [m, aussen] : [m]).flatMap((j) => (p[j] && p[j + 1] ? [[p[j]!, p[j + 1]!] as const] : []));
        return (
          <g key={i} stroke="#1765c4" fill="none" strokeWidth={1.3}>
            <path d={pfad(p)} />
            {pfeile.map(([a, b], j) => <path key={j} d="M-4,-3.5 L3,0 L-4,3.5" transform={`translate(${mm(a[0])} ${mm(a[1])}) rotate(${(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI})`} />)}
          </g>
        );
      })}
      {quelle === 0 && (
        <g fontSize={15} fontWeight={700} textAnchor="middle">
          <rect x={-50} y={-10} width={50} height={20} fill="#2f7d4f" />
          <rect x={0} y={-10} width={50} height={20} fill="#c0362c" />
          <text x={-35} y={5} fill="#fff">S</text>
          <text x={35} y={5} fill="#fff">N</text>
        </g>
      )}
      {quelle === 1 && (
        <g>
          <circle r={8} fill="#c8763a" stroke="#5b3012" strokeWidth={1.5} />
          {strom && (umgepolt ? <path d="M-4,-4 L4,4 M4,-4 L-4,4" stroke="#fff" strokeWidth={2} /> : <circle r={2.6} fill="#fff" />)}
          {strom && <text x={BILD.x - 10} y={BILD.z - 10} fontSize={12} textAnchor="end" fill="#5b3012">{umgepolt ? "Strom nach unten" : "Strom nach oben"}</text>}
        </g>
      )}
      {quelle === 2 && Array.from({ length: s.windungen }, (_, i) => {
        const x = mm(-s.laenge / 2 + (s.laenge * (i + 0.5)) / s.windungen), r = mm(s.radius);
        return (
          <g key={i} fill="#c8763a" stroke="#5b3012" strokeWidth={0.8}>
            <circle cx={x} cy={-r} r={2.6} />
            <circle cx={x} cy={r} r={2.6} />
          </g>
        );
      })}
      {kinder}
      <g transform={`translate(${-bild.x + 30} ${-bild.z + 28})`} fontSize={14} textAnchor="middle" fill="#3a4250">
        <rect x={-27} y={-21} width={54} height={29} fill="#f3efe4" />
        <path d="M0,-4 L4,6 L0,3 L-4,6 Z" />
        <text y={-8}>Norden</text>
      </g>
    </svg>
  );
}

