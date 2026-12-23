// Kleine feste Vorschau der Faltwerkstatt: Kreuznetz und ein gefalteter Würfel auf der Werkbank.
export function FaltVorschau() {
  const a = 34;
  const feld = (x: number, y: number, farbe: string) => <rect x={24 + x * a} y={70 + y * a} width={a} height={a} fill={farbe} stroke="#33261a" strokeWidth="2.5" strokeLinejoin="round" />;
  return (
    <svg className="spiel-vorschau" viewBox="0 0 280 240" role="img" aria-label="Vorschau: ein Würfelnetz und ein gefalteter Würfel">
      <rect width="280" height="240" rx="16" fill="#d5a76f" />
      {[60, 120, 180].map((y) => <line key={y} x1="0" x2="280" y1={y} y2={y} stroke="#b98a54" strokeWidth="2" />)}
      {feld(1, 0, "#f4a259")}{feld(0, 1, "#63b39b")}{feld(1, 1, "#7ba7e0")}{feld(2, 1, "#ea7d8c")}{feld(1, 2, "#bb98e0")}{feld(1, 3, "#f2cc5b")}
      <path d="M150 84 Q180 36 205 58" fill="none" stroke="#33261a" strokeWidth="4" strokeLinecap="round" />
      <path d="M206 44 L207 60 L192 62" fill="none" stroke="#33261a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <g stroke="#33261a" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M168 112 L212 90 L256 110 L212 134 Z" fill="#f4a259" />
        <path d="M168 112 L212 134 V190 L168 166 Z" fill="#7ba7e0" />
        <path d="M212 134 L256 110 V164 L212 190 Z" fill="#ea7d8c" />
      </g>
    </svg>
  );
}
