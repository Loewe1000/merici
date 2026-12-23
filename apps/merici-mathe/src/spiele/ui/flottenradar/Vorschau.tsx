// Startbild von Flottenradar: Meer schräg von oben mit Gitter, zwei Schiffen, Treffer und Fontäne (SVG).
import "./flottenradar.css";

/** Schul-Koordinaten (−3 bis 3) auf das schräge Bild */
const P = (x: number, y: number): [number, number] => {
  const t = 1 - y * 0.035;
  return [160 + x * 36 * t, 84 - y * 21 * (1 - y * 0.012)];
};
const zug = (pts: [number, number][]) => pts.map((p) => P(...p).join(",")).join(" ");
const WERTE = [-3, -2, -1, 0, 1, 2, 3];

function Schiff({ x, y, l, farbe, dach }: { x: number; y: number; l: number; farbe: string; dach: string }) {
  const [a, b] = P(x, y);
  const [c] = P(x + l - 1, y);
  const links = a - 14, rechts = c + 16;
  return (
    <g>
      <path d={`M ${links} ${b - 7} H ${rechts - 16} L ${rechts} ${b - 2} L ${rechts - 12} ${b + 6} H ${links + 6} Z`} fill={farbe} />
      <path d={`M ${links} ${b - 7} H ${rechts - 16} L ${rechts} ${b - 2} H ${links + 2} Z`} fill="#dbe5ee" />
      <rect x={links + (rechts - links) * 0.3} y={b - 16} width={(rechts - links) * 0.28} height={11} rx={2} fill="#f4f7fa" />
      <rect x={links + (rechts - links) * 0.36} y={b - 23} width={8} height={9} rx={1} fill={dach} />
      <line x1={links + (rechts - links) * 0.54} x2={links + (rechts - links) * 0.54} y1={b - 16} y2={b - 30} stroke="#2b3440" strokeWidth={1.5} />
    </g>
  );
}

export function FlottenradarVorschau() {
  const [tx, ty] = P(2, -1), [wx, wy] = P(-2, -1);
  return (
    <svg className="fr-vorschau" viewBox="0 0 320 170" role="img" aria-label="Vorschau: Schiffe auf dem Meer im Koordinatensystem">
      <polygon points={zug([[-3.6, -3.4], [3.6, -3.4], [3.6, -3.85], [-3.6, -3.85]])} fill="#10517c" />
      <polygon points={zug([[-3.6, 3.4], [3.6, 3.4], [3.6, -3.4], [-3.6, -3.4]])} fill="#2493cf" stroke="#c9a06a" strokeWidth={5} strokeLinejoin="round" />
      {WERTE.map((v) => <g key={v} stroke="#fff" strokeOpacity={0.45}><line x1={P(v, -3)[0]} y1={P(v, -3)[1]} x2={P(v, 3)[0]} y2={P(v, 3)[1]} /><line x1={P(-3, v)[0]} y1={P(-3, v)[1]} x2={P(3, v)[0]} y2={P(3, v)[1]} /></g>)}
      <g stroke="#ffd23f" strokeWidth={2.5}>
        <line x1={P(-3.3, 0)[0]} y1={P(-3.3, 0)[1]} x2={P(3.3, 0)[0]} y2={P(3.3, 0)[1]} />
        <line x1={P(0, -3.2)[0]} y1={P(0, -3.2)[1]} x2={P(0, 3.2)[0]} y2={P(0, 3.2)[1]} />
      </g>
      <Schiff x={-2.6} y={2} l={3} farbe="#4a6785" dach="#2f80ed" />
      <Schiff x={1} y={-1} l={2} farbe="#7d3a34" dach="#c9342b" />
      <circle cx={tx - 2} cy={ty - 24} r={8} fill="#6b6b72" opacity={0.6} />
      <circle cx={tx + 7} cy={ty - 36} r={11} fill="#6b6b72" opacity={0.35} />
      <path d={`M ${tx - 11} ${ty} Q ${tx - 9} ${ty - 14} ${tx - 3} ${ty - 9} Q ${tx - 1} ${ty - 24} ${tx + 3} ${ty - 26} Q ${tx + 3} ${ty - 12} ${tx + 8} ${ty - 16} Q ${tx + 14} ${ty - 6} ${tx + 10} ${ty} Z`} fill="#ff7a1a" />
      <path d={`M ${tx - 5} ${ty} Q ${tx - 2} ${ty - 12} ${tx + 1} ${ty - 14} Q ${tx + 2} ${ty - 7} ${tx + 6} ${ty} Z`} fill="#ffd23f" />
      <ellipse cx={wx} cy={wy} rx={14} ry={6} fill="none" stroke="#fff" strokeWidth={2.5} />
      <path d={`M ${wx - 4} ${wy} Q ${wx - 3} ${wy - 20} ${wx - 9} ${wy - 25} M ${wx} ${wy} V ${wy - 34} M ${wx + 4} ${wy} Q ${wx + 3} ${wy - 20} ${wx + 9} ${wy - 25}`} stroke="#e8f7ff" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <path d={`M 40 168 Q 90 30 ${wx - 9} ${wy - 40}`} fill="none" stroke="#20252b" strokeWidth={1.5} strokeDasharray="3 5" opacity={0.7} />
      <circle cx={wx - 9} cy={wy - 40} r={5} fill="#20252b" />
    </svg>
  );
}
