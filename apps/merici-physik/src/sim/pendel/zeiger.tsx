// Zeigermodell: Ein Zeiger der Länge ŷ läuft gleichmäßig um, seine Höhe ist die Auslenkung. Für die Anzeige der Simulation und die Erklär-Seite.
export function Zeiger({ winkel, laenge, max, beschreibung }: { /** Winkel in rad (0 = nach rechts) */ winkel: number; laenge: number; max: number; beschreibung: string }) {
  const R = 74, cx = 90, cy = 90;
  const r = R * Math.min(1, laenge / max);
  const x = cx + r * Math.cos(winkel), y = cy - r * Math.sin(winkel);
  return (
    <svg className="sp-svg" viewBox="0 0 220 180" role="img" aria-label={beschreibung} style={{ maxWidth: 320, width: "100%" }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} />
      <line x1={8} x2={188} y1={cy} y2={cy} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={x} y1={y} x2={198} y2={y} stroke="#d23b2f" strokeWidth={1.5} strokeDasharray="5 4" />
      <line x1={198} x2={198} y1={cy} y2={y} stroke="#d23b2f" strokeWidth={5} />
      <line x1={cx} y1={cy} x2={x} y2={y} stroke="#2563eb" strokeWidth={4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={6} fill="#2563eb" />
      <circle cx={cx} cy={cy} r={3.5} fill="currentColor" />
      <text x={206} y={(cy + y) / 2 + 5} fontSize={16} fontStyle="italic" fill="currentColor">y</text>
    </svg>
  );
}
