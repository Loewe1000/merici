// „√159“ oder „√159 m“ in einer Zeichnung: Haken und Dach als Linie, damit das Dach über die ganze Zahl reicht.

/** Mitte bei x | y, g = Schriftgröße; Farbe über currentColor */
export function WurzelText({ zahl, einheit, x = 0, y = 0, g, deckkraft }: { zahl: number; einheit?: string; x?: number; y?: number; g: number; deckkraft?: number }) {
  const breit = String(zahl).length * 0.6 * g, haken = 0.72 * g, ganz = haken + breit + (einheit ? g * 1.15 : 0), schrift = { fontSize: g, fontFamily: "var(--mm-font)", fontWeight: 400, fill: "currentColor", textAnchor: "middle", dominantBaseline: "central" } as const;
  return (
    <g role="img" aria-label={`Wurzel aus ${zahl}${einheit === "m" ? " Meter" : ""}`} transform={`translate(${x - ganz / 2} ${y})`} opacity={deckkraft}>
      <path d={`M0 ${0.08 * g}l${0.14 * g} ${-0.08 * g}l${0.2 * g} ${0.48 * g}l${0.3 * g} ${-1.04 * g}H${haken + breit}`} style={{ fill: "none", stroke: "currentColor", strokeWidth: 0.085 * g, strokeLinejoin: "round", strokeLinecap: "round" }} />
      <text x={haken + breit / 2} y={0.04 * g} style={schrift}>{zahl}</text>
      {einheit && <text x={haken + breit + 0.7 * g} y={0.04 * g} style={schrift}>{einheit}</text>}
    </g>
  );
}
