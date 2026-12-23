// Kleine feste Vorschau der Dreiecks-Landnahme (Karte in „Aufgaben verteilen“).

export function LandVorschau() {
  const n = 6, a = 34, r = 38;
  const px = (x: number) => r + x * a, py = (y: number) => 17 + (n - y) * a;
  const tri = (p: [number, number][]) => p.map(([x, y]) => `${px(x)},${py(y)}`).join(" ");
  const fahne = (x: number, y: number, farbe: string) => <g transform={`translate(${px(x)} ${py(y)})`}><line x1="0" y1="6" x2="0" y2="-20" stroke="#2a1c08" strokeWidth="3" /><path d="M0 -20 L17 -14 L0 -8Z" fill={farbe} stroke="#fff" /></g>;
  return (
    <svg className="spiel-vorschau" viewBox="0 0 280 240" role="img" aria-label="Vorschau: Insel mit Gitter, Dreiecke mit Flaggen">
      <rect width="280" height="240" rx="16" fill="#4aa9d6" /><ellipse cx="140" cy="120" rx="136" ry="119" fill="#f1d68f" />
      <rect x={px(0)} y={py(6)} width={n * a} height={n * a} fill="#a9d87c" />
      {Array.from({ length: n + 1 }, (_, i) => <g key={i} stroke="#5f9a52"><line x1={px(0)} x2={px(n)} y1={py(i)} y2={py(i)} /><line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(n)} /></g>)}
      <polygon points={tri([[0, 0], [4, 0], [2, 3]])} fill="#35b889" stroke="#0a5a3c" strokeWidth="2.5" />
      <polygon points={tri([[4, 0], [6, 0], [6, 4]])} fill="#f28b6c" stroke="#8c2f18" strokeWidth="2.5" />
      <polygon points={tri([[0, 3], [2, 3], [0, 6]])} fill="#f28b6c" stroke="#8c2f18" strokeWidth="2.5" />
      {fahne(2, 1, "#0d7a51")}{fahne(5.4, 1.2, "#c8452a")}{fahne(0.6, 4, "#c8452a")}
      <text x={px(2) + 12} y={py(0.4)} fontSize="15" fontWeight="800" fill="#1c1408">6</text>
    </svg>
  );
}
