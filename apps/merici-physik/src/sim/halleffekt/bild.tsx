// Zeichnung des Plättchens von vorn (SVG, ohne three.js): Strom nach rechts, Feld in die Zeichenebene, Ladungsträger, angesammelte Ladungen und Kräfte.
// Von der Anzeige (panel.tsx) und den Erklär-Widgets benutzt.
import "../ui/sim.css";

export interface PlattenBildProps {
  /** +1 Löcher, −1 Elektronen */
  vz: 1 | -1;
  /** Richtung des Feldes: +1 hinein, −1 heraus, 0 kein Feld */
  feld: -1 | 0 | 1;
  strom: boolean;
  /** Anteil der angesammelten Ladung 0…1 */
  ladung: number;
  /** Kräfte am markierten Ladungsträger zeigen */
  kraefte?: boolean;
  beschreibung: string;
  /** Länge von F_el im Verhältnis zu F_L; ohne Angabe 1, also das stationäre Gleichgewicht */
  kraftEl?: number;
  /** in der Anzeige: Das Bild füllt die Höhe der Karte */
  hoch?: boolean;
}

const BLAU = "#2563eb", ROT = "#d23b2f", KRAFT_B = "#c2740a", KRAFT_E = "#138a5c";

function Pfeil({ x1, y1, x2, y2, farbe, dick = 4 }: { x1: number; y1: number; x2: number; y2: number; farbe: string; dick?: number }) {
  const w = Math.atan2(y2 - y1, x2 - x1), L = 11;
  const p = (a: number) => `${x2 - L * Math.cos(w + a)},${y2 - L * Math.sin(w + a)}`;
  return <g><line x1={x1} y1={y1} x2={x2 - 6 * Math.cos(w)} y2={y2 - 6 * Math.sin(w)} stroke={farbe} strokeWidth={dick} /><polygon points={`${x2},${y2} ${p(0.45)} ${p(-0.45)}`} fill={farbe} /></g>;
}

export function PlattenBild({ vz, feld, strom, ladung, kraefte = false, kraftEl = 1, beschreibung, hoch }: PlattenBildProps) {
  // Ablenkung nach oben bei Feld hinein (für beide Ladungsarten), nach unten bei Feld heraus
  const oben = feld >= 0;
  const zahl = feld === 0 || !strom ? 0 : Math.round(7 * Math.max(0, Math.min(1, ladung)));
  const zeichen = (v: number) => (v > 0 ? "+" : "−");
  const fb = (v: number) => (v > 0 ? ROT : BLAU);
  const xs = [135, 345, 170, 310, 100, 380, 275].slice(0, zahl);
  const q = vz > 0 ? "+" : "−";
  const vx = vz > 0 ? 1 : -1;
  return (
    <svg className="sp-svg" viewBox={hoch ? "0 64 480 172" : "0 14 480 272"} role="img" aria-label={beschreibung} style={hoch ? { flex: "1 1 0", minHeight: 0, width: "100%" } : undefined}>
      {/* In der Anzeige stehen die Feldzeichen links und rechts, damit das Plättchen die ganze Höhe nutzt */}
      {feld !== 0 && (hoch ? [34, 446] : [60, 120, 180, 240, 300, 360, 420]).flatMap((x) => (hoch ? [92, 208] : [34, 266]).map((y) => (
        <g key={`${x}-${y}`} stroke="#8a93a0" strokeWidth={2} fill="none">
          <circle cx={x} cy={y} r={9} />
          {feld > 0 ? <path d={`M ${x - 5} ${y - 5} l 10 10 m 0 -10 l -10 10`} /> : <circle cx={x} cy={y} r={2.5} fill="#8a93a0" />}
        </g>
      )))}
      <rect x={80} y={70} width={320} height={160} rx={6} fill={vz > 0 ? "#f7e3df" : "#dde8f7"} stroke="var(--line-strong)" strokeWidth={2} />
      {strom && <><Pfeil x1={12} y1={150} x2={76} y2={150} farbe="var(--ink)" /><text x={20} y={136} className="kursiv" style={{ fontSize: 26 }}>I</text><Pfeil x1={404} y1={150} x2={468} y2={150} farbe="var(--ink)" /></>}
      {xs.map((x, i) => (
        <g key={i}>
          <text x={x} y={oben ? 92 : 224} textAnchor="middle" style={{ fontSize: 28, fill: fb(vz), fontWeight: 700 }}>{zeichen(vz)}</text>
          <text x={x} y={oben ? 224 : 92} textAnchor="middle" style={{ fontSize: 28, fill: fb(-vz), fontWeight: 700 }}>{zeichen(-vz)}</text>
        </g>
      ))}
      {strom && (
        <g>
          <circle cx={240} cy={150} r={15} fill={fb(vz)} />
          <text x={240} y={157} textAnchor="middle" style={{ fontSize: 28, fill: "#fff", fontWeight: 700 }}>{q}</text>
          <Pfeil x1={240 + 18 * vx} y1={150} x2={240 + 80 * vx} y2={150} farbe={fb(vz)} />
          <text x={240 + 62 * vx} y={172} textAnchor="middle" className="kursiv" style={{ fontSize: 26 }}>v</text>
        </g>
      )}
      {kraefte && strom && feld !== 0 && (
        <g>
          <Pfeil x1={232} y1={150 + (oben ? -18 : 18)} x2={232} y2={150 + (oben ? -66 : 66)} farbe={KRAFT_B} />
          <text x={194} y={150 + (oben ? -46 : 56)} style={{ fontSize: 26, fill: KRAFT_B }}><tspan className="kursiv">F</tspan><tspan dy={4} fontSize="70%">L</tspan></text>
          {kraftEl > 0 && <>
            <Pfeil x1={250} y1={150 + (oben ? 18 : -18)} x2={250} y2={150 + (oben ? 18 + 48 * kraftEl : -18 - 48 * kraftEl)} farbe={KRAFT_E} />
            <text x={260} y={150 + (oben ? 56 : -46)} style={{ fontSize: 26, fill: KRAFT_E }}><tspan className="kursiv">F</tspan><tspan dy={4} fontSize="70%">el</tspan></text>
          </>}
        </g>
      )}
    </svg>
  );
}
