// Kleine feste Vorschau der Dreiecks-Landnahme (Karte in „Aufgaben verteilen“).
import "./landnahme.css";

export function LandVorschau() {
  const n = 6, a = 40, r = 20;
  const px = (x: number) => r + x * a, py = (y: number) => r + (n - y) * a;
  const tri = (p: [number, number][]) => p.map(([x, y]) => `${px(x)},${py(y)}`).join(" ");
  return (
    <svg className="spiel-vorschau ln-vorschau" viewBox="0 0 280 280" role="img" aria-label="Vorschau: Gitter mit Dreiecken, jedes mit seiner Fläche in Kästchen">
      {Array.from({ length: n + 1 }, (_, i) => (
        <g key={i}><line x1={px(0)} x2={px(n)} y1={py(i)} y2={py(i)} className="linie" /><line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(n)} className="linie" /></g>
      ))}
      <polygon points={tri([[0, 0], [4, 0], [2, 3]])} className="land ich" /><text x={px(2)} y={py(1) + 5}>6</text>
      <polygon points={tri([[4, 0], [6, 0], [6, 4]])} className="land andere" /><text x={px(5.4)} y={py(1.2) + 5}>4</text>
      <polygon points={tri([[0, 3], [2, 3], [0, 6]])} className="land andere" /><text x={px(0.6)} y={py(4) + 5}>3</text>
    </svg>
  );
}
