// Startbild: zwei Drohnen mit Leuchtspuren, die auf einen Punkt zuhalten.
function Drohne({ x, y, farbe }: { x: number; y: number; farbe: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-20 -7 L20 7 M-20 7 L20 -7" stroke="#394656" strokeWidth="4" strokeLinecap="round" />
      {[[-20, -7], [20, 7], [-20, 7], [20, -7]].map(([a, b]) => <ellipse key={`${a}${b}`} cx={a} cy={b - 3} rx="11" ry="3.5" fill="#dfe7ef" opacity="0.85" />)}
      <ellipse rx="13" ry="9" fill={farbe} />
      <ellipse cy="-3" rx="7" ry="4" fill="#1c2836" />
    </g>
  );
}

export function KollisionVorschau() {
  return (
    <svg className="spiel-vorschau" viewBox="0 0 330 120" role="img" aria-label="Vorschau: zwei Drohnen fliegen mit Leuchtspuren aufeinander zu">
      <rect width="330" height="120" rx="12" fill="#141d38" />
      {[[30, 20], [80, 48], [120, 14], [220, 24], [300, 16], [276, 56], [18, 70]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.4" fill="#fff" opacity="0.7" />)}
      <path d="M0 98 L330 98 L330 108 Q330 120 318 120 L12 120 Q0 120 0 108Z" fill="#26334a" />
      <path d="M50 98 L20 120 M130 98 L115 120 M210 98 L218 120 M285 98 L312 120 M0 108 H330" stroke="#5a6d92" />
      <path d="M22 92 L112 66" stroke="#ff8a1f" strokeWidth="12" opacity="0.25" strokeLinecap="round" />
      <path d="M22 92 L112 66" stroke="#ff8a1f" strokeWidth="4" strokeLinecap="round" />
      <path d="M308 30 L222 46" stroke="#12b5d8" strokeWidth="12" opacity="0.25" strokeLinecap="round" />
      <path d="M308 30 L222 46" stroke="#12b5d8" strokeWidth="4" strokeLinecap="round" />
      <path d="M112 66 L166 51 M222 46 L166 51" stroke="#fff" strokeWidth="1.5" strokeDasharray="4 5" opacity="0.6" />
      <path d="M166 34 l5 11 12 1 -9 8 3 12 -11 -7 -11 7 3 -12 -9 -8 12 -1z" fill="#ffd23f" />
      <Drohne x={118} y={65} farbe="#ff8a1f" />
      <Drohne x={218} y={47} farbe="#12b5d8" />
    </svg>
  );
}
