// Gemeinsame SVG-Bausteine für Anzeige und Erklär-Bilder: Drehring eines Filters (von der Quelle aus gesehen) und Zeiger der Feldstärke.
// Winkel gegen die Senkrechte, im Uhrzeigersinn.
const RAD = Math.PI / 180;
export const punkt = (cx: number, cy: number, r: number, grad: number): [number, number] => [cx + r * Math.sin(grad * RAD), cy - r * Math.cos(grad * RAD)];

/** Doppelpfeil (Schwingung) durch den Mittelpunkt mit halber Länge `r` */
export function Doppelpfeil({ cx, cy, r, grad, farbe = "#c77800", dicke = 4 }: { cx: number; cy: number; r: number; grad: number; farbe?: string; dicke?: number }) {
  if (r < 1.5) return <circle cx={cx} cy={cy} r={2.5} fill={farbe} />;
  const [x1, y1] = punkt(cx, cy, r, grad), [x2, y2] = punkt(cx, cy, r, grad + 180);
  const s = Math.min(9, r * 0.5);
  const spitze = (x: number, y: number, g: number) => { const a = punkt(x, y, s, g + 150), b = punkt(x, y, s, g - 150); return `M${a[0]},${a[1]} L${x},${y} L${b[0]},${b[1]}`; };
  return <path d={`M${x1},${y1} L${x2},${y2} ${spitze(x1, y1, grad)} ${spitze(x2, y2, grad + 180)}`} stroke={farbe} strokeWidth={dicke} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
}

/** Filter im Drehring: Skala 0 bis 180 (oben 0), Zeiger; auf Wunsch die Durchlassrichtung gestrichelt */
export function Ring({ cx, cy, r, grad, achse, drin = true }: { cx: number; cy: number; r: number; grad: number; achse?: number; drin?: boolean }) {
  const [zx, zy] = punkt(cx, cy, r - 2, grad), [ax, ay] = punkt(cx, cy, r + 9, grad);
  return (
    <g opacity={drin ? 1 : 0.3}>
      <circle cx={cx} cy={cy} r={r} fill="#8a93a3" fillOpacity={0.28} stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: 24 }, (_, i) => i * 15).map((g) => {
        const [x1, y1] = punkt(cx, cy, r, g), [x2, y2] = punkt(cx, cy, r + (g % 45 === 0 ? 8 : 5), g);
        return <line key={g} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={1} />;
      })}
      {[0, 90, 180].map((g) => { const [x, y] = punkt(cx, cy, r + 20, g); return <text key={g} x={x} y={y + 5} textAnchor="middle" fontSize={14} fill="currentColor">{g}°</text>; })}
      {achse !== undefined && <line x1={punkt(cx, cy, r, achse)[0]} y1={punkt(cx, cy, r, achse)[1]} x2={punkt(cx, cy, r, achse + 180)[0]} y2={punkt(cx, cy, r, achse + 180)[1]} stroke="currentColor" strokeDasharray="5 4" />}
      <line x1={zx} y1={zy} x2={ax} y2={ay} stroke="#d22f27" strokeWidth={6} strokeLinecap="round" />
    </g>
  );
}
