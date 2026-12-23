// Startbild der Würfelstadt: drei kleine Häuser aus Würfeln im Schrägbild.
import { HAUSFARBEN } from "./farben";

const W = 14, H = 8, Z = 13;

function Turm({ x, y, h, f }: { x: number; y: number; h: number; f: number }) {
  const { wand, dach } = HAUSFARBEN[f];
  return (
    <g stroke="#3a2a20" strokeOpacity={0.6} strokeWidth={0.8} strokeLinejoin="round">
      {Array.from({ length: h }, (_, z) => {
        const by = y - (z + 1) * Z;
        return (
          <g key={z}>
            <path d={`M${x - W},${by + H}l${W},${H}v${Z}l${-W},${-H}Z`} fill={wand} />
            <path d={`M${x},${by + 2 * H}l${W},${-H}v${Z}l${-W},${H}Z`} fill={wand} style={{ filter: "brightness(.82)" }} />
            <path d={`M${x},${by}l${W},${H}l${-W},${H}l${-W},${-H}Z`} fill={dach} />
          </g>
        );
      })}
    </g>
  );
}

export function WuerfelstadtVorschau() {
  return (
    <svg viewBox="0 0 200 120" role="img" aria-label="Kleine Stadt aus Würfeln">
      <ellipse cx="100" cy="96" rx="92" ry="22" fill="#8fcb7a" />
      <Turm x={48} y={76} h={2} f={2} />
      <Turm x={34} y={84} h={1} f={2} />
      <Turm x={100} y={72} h={4} f={0} />
      <Turm x={86} y={80} h={2} f={0} />
      <Turm x={114} y={80} h={1} f={0} />
      <Turm x={152} y={76} h={3} f={1} />
      <Turm x={166} y={84} h={1} f={1} />
    </svg>
  );
}
