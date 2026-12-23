// Bilder und kleine Widgets für die Erklär-Level des Kurses „Kraft auf Ströme“ (Register: src/sim/erklaer/register.ts). Ohne three.js.
import { useState, type ReactNode } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { normalisiere, sensorKraft } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const STROM = "#d97706", FELD = "#2563eb", KRAFT = "#dc2626", NORD = "#c62828", SUED = "#2e7d32";

function Bild({ b, h, label, children }: { b: number; h: number; label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${b} ${h}`} role="img" aria-label={label} style={{ width: "100%", maxWidth: b * 1.3, height: "auto", display: "block", margin: "0 auto", fill: "currentColor", fontSize: 17 }}>
      {children}
    </svg>
  );
}

/** Pfeil von (x1, y1) nach (x2, y2) */
function Pfeil({ x1, y1, x2, y2, farbe, breit = 3 }: { x1: number; y1: number; x2: number; y2: number; farbe: string; breit?: number }) {
  const a = Math.atan2(y2 - y1, x2 - x1), k = 6 + breit * 1.6;
  const p = (w: number) => `${x2 - k * Math.cos(a + w)},${y2 - k * Math.sin(a + w)}`;
  return (
    <g stroke={farbe} fill={farbe} strokeWidth={breit}>
      <line x1={x1} y1={y1} x2={x2 - (k - 3) * Math.cos(a)} y2={y2 - (k - 3) * Math.sin(a)} />
      <path d={`M${x2},${y2}L${p(0.45)}L${p(-0.45)}Z`} stroke="none" />
    </g>
  );
}

/** Hufeisenmagnet von der Seite: Feldlinien vom Nordpol oben zum Südpol unten */
export function FeldBild() {
  return (
    <Bild b={420} h={210} label="Hufeisenmagnet von der Seite. Oben der rote Nordpol, unten der grüne Südpol. Zwischen den Polen laufen parallele Feldlinien von oben nach unten.">
      <rect x={60} y={20} width={200} height={40} fill={NORD} />
      <rect x={60} y={150} width={200} height={40} fill={SUED} />
      <rect x={60} y={20} width={38} height={170} fill="#8b929c" />
      <text x={180} y={46} textAnchor="middle" fill="#fff" style={{ fill: "#fff" }}>Nordpol</text>
      <text x={180} y={176} textAnchor="middle" style={{ fill: "#fff" }}>Südpol</text>
      {[125, 165, 205, 245].map((x) => <Pfeil key={x} x1={x} y1={62} x2={x} y2={146} farbe={FELD} breit={2.5} />)}
      <text x={272} y={110} fill={FELD} style={{ fill: FELD }} fontStyle="italic">B</text>
      <text x={290} y={110}>Feldrichtung</text>
    </Bild>
  );
}

/** Die drei Richtungen der Drei-Finger-Regel: Strom (Daumen), Feld (Zeigefinger), Kraft (Mittelfinger) stehen paarweise senkrecht */
export function FingerBild() {
  return (
    <Bild b={440} h={250} label="Drei-Finger-Regel der rechten Hand: Der Daumen zeigt in Stromrichtung, der Zeigefinger in Feldrichtung, der Mittelfinger in Kraftrichtung. Die drei Finger stehen paarweise senkrecht.">
      {/* rechte Hand: Handfläche, Daumen, Zeige- und Mittelfinger, zwei eingeklappte Finger */}
      <g stroke="#d9a47f" fill="none" strokeLinecap="round">
        <path d="M182 152L250 152" strokeWidth={28} />
        <path d="M178 148L180 82" strokeWidth={24} />
        <path d="M176 154L130 188" strokeWidth={24} />
        <path d="M196 176L188 194M214 172L208 190" strokeWidth={17} />
        <path d="M205 176L232 232" strokeWidth={48} />
      </g>
      <ellipse cx={194} cy={162} rx={34} ry={28} fill="#d9a47f" />
      <Pfeil x1={180} y1={150} x2={320} y2={150} farbe={STROM} breit={9} />
      <Pfeil x1={180} y1={150} x2={180} y2={32} farbe={FELD} breit={9} />
      <Pfeil x1={180} y1={150} x2={80} y2={222} farbe={KRAFT} breit={9} />
      <text x={332} y={146}>Daumen</text><text x={332} y={168} style={{ fill: STROM }}>Strom I</text>
      <text x={196} y={30}>Zeigefinger</text><text x={196} y={52} style={{ fill: FELD }}>Feld B</text>
      <text x={24} y={158}>Mittelfinger</text><text x={24} y={180}>(zu dir hin)</text><text x={24} y={244} style={{ fill: KRAFT }}>Kraft F</text>
      <text x={412} y={236} textAnchor="end">rechte Hand</text>
    </Bild>
  );
}

/** Messwerte: Magnet A wie am Kraftsensor der Versuche, dazu ein schwächerer Magnet C. Den Quotienten rechnet das Kind zuerst selbst */
const MAGNET_A = ([[1, 4], [3, 4], [3, 2], [4, 8]] as const).map(([I, l]) => [I, l, sensorKraft(normalisiere({ versuch: 1, magnet: 1, I, l: l / 100 })) * 1000] as const);
const MAGNET_C = [[2, 4, 2.4], [4, 4, 4.8], [3, 2, 1.8], [4, 8, 9.7]] as const;

export function ZweiMagnetWidget() {
  const [schwach, setSchwach] = useState(false);
  const [zeigen, setZeigen] = useState(false);
  const zeilen = schwach ? MAGNET_C : MAGNET_A;
  const zelle = { padding: "4px 8px", textAlign: "center" as const, borderBottom: "1px solid rgb(127 127 127 / 0.35)" };
  return (
    <div className="erkl-widget">
      <div className="sp-knoepfe" role="group" aria-label="Magnet wählen">
        <button type="button" className={"sp-knopf" + (!schwach ? " gewaehlt" : "")} aria-pressed={!schwach} onClick={() => setSchwach(false)}>Magnet A</button>
        <button type="button" className={"sp-knopf" + (schwach ? " gewaehlt" : "")} aria-pressed={schwach} onClick={() => setSchwach(true)}>Magnet C</button>
      </div>
      <p style={{ textAlign: "center" }}>Rechne die Länge vorher in Meter um: 4 cm sind 0,04 m.</p>
      <table style={{ borderCollapse: "collapse", margin: "0 auto" }}>
        <thead>
          <tr>{["$I$ in A", "$l$ in cm", "$F$ in mN", "$\\frac{F}{I \\cdot l}$ in $\\frac{\\mathsf{mN}}{\\mathsf{A} \\cdot \\mathsf{m}}$"].map((t) => <th key={t} style={zelle}><RichText text={t} /></th>)}</tr>
        </thead>
        <tbody>
          {zeilen.map(([I, l, F]) => (
            <tr key={`${I}-${l}`}>
              <td style={zelle}>{de(I, 1)}</td>
              <td style={zelle}>{l}</td>
              <td style={zelle}>{de(F, 1)}</td>
              <td style={zelle}>{zeigen ? de(F / (I * l / 100), 0) : "?"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="sp-knoepfe">
        <button type="button" className="sp-knopf" aria-pressed={zeigen} onClick={() => setZeigen(!zeigen)}>{zeigen ? "Quotienten verdecken" : "Quotienten zeigen"}</button>
      </div>
    </div>
  );
}

/** Schräger Leiter im Feld: Nur der Anteil des Feldes quer zum Leiter wirkt */
export function ZerlegungWidget() {
  const [w, setW] = useState(40);
  const a = (w * Math.PI) / 180;
  const x0 = 70, y0 = 180, L = 150;
  const bx = x0 + L * Math.cos(a), by = y0 - L * Math.sin(a);
  return (
    <div className="erkl-widget">
      <Bild b={420} h={215} label={`Der Leiter liegt waagerecht, das Feld steht unter ${w} Grad zu ihm. Das Feld ist in einen Anteil längs zum Leiter und einen Anteil quer zum Leiter zerlegt.`}>
        <line x1={30} y1={y0} x2={380} y2={y0} stroke={STROM} strokeWidth={7} strokeLinecap="round" />
        <text x={380} y={y0 + 26} textAnchor="end" style={{ fill: STROM }}>Leiter mit Strom I</text>
        {w > 0 && <Pfeil x1={x0} y1={y0} x2={bx} y2={y0} farbe="#6b7280" breit={3} />}
        {w > 0 && <Pfeil x1={bx} y1={y0} x2={bx} y2={by} farbe={KRAFT} breit={3} />}
        <Pfeil x1={x0} y1={y0} x2={bx} y2={by} farbe={FELD} breit={4} />
        <text x={bx - 8} y={by - 8} textAnchor="end" style={{ fill: FELD }} fontStyle="italic">B</text>
        {w > 15 && <text x={bx + 10} y={(y0 + by) / 2 + 6} style={{ fill: KRAFT }}>quer: B · sin(θ)</text>}
        <text x={x0 + 36} y={y0 - 8}>θ</text>
      </Bild>
      <ErklaerRegler label="Winkel θ" wert={w} text={`${w}°`} min={0} max={90} schritt={5} onChange={setW} />
      <p role="status" style={{ textAlign: "center" }}><RichText text={`Quer zum Leiter wirken $${de(Math.sin(a) * 100, 0)}$ Prozent von $B$.`} /></p>
    </div>
  );
}

/** Hall-Sonde im Spalt: das Plättchen steht quer zu den Feldlinien */
export function HallBild() {
  return (
    <Bild b={420} h={200} label="Zwischen den Polen eines Magneten steckt eine flache Hall-Sonde quer zu den Feldlinien. Sie ist mit einem Teslameter verbunden, es zeigt 53 Millitesla.">
      <rect x={40} y={20} width={150} height={36} fill={NORD} /><rect x={40} y={140} width={150} height={36} fill={SUED} />
      {[70, 110, 150].map((x) => <Pfeil key={x} x1={x} y1={58} x2={x} y2={137} farbe={FELD} breit={2.5} />)}
      <rect x={80} y={94} width={80} height={9} fill="#b8860b" />
      <path d="M160 98H290V84" fill="none" stroke="currentColor" strokeWidth={4} />
      <rect x={240} y={36} width={150} height={48} rx={8} fill="#1f2937" />
      <text x={315} y={68} textAnchor="middle" style={{ fill: "#7dffb0", fontSize: 24 }}>53 mT</text>
      <text x={315} y={24} textAnchor="middle">Teslameter</text>
      <text x={220} y={122}>Hall-Sonde</text>
    </Bild>
  );
}

/** Leiterstück mit N Elektronen: Alle N laufen in der Zeit t = l/v durch den Querschnitt am Ende */
export function ElektronenBild() {
  return (
    <Bild b={470} h={190} label="Ein Leiterstück der Länge l mit vielen Elektronen, die alle mit der Geschwindigkeit v nach links wandern. Das Magnetfeld zeigt nach unten. Die Kraft zeigt von dir weg.">
      <rect x={60} y={60} width={320} height={70} rx={14} fill="currentColor" opacity={0.1} />
      {Array.from({ length: 21 }, (_, i) => {
        const x = 85 + (i % 7) * 46 + (Math.floor(i / 7) % 2) * 12, y = 75 + Math.floor(i / 7) * 20;
        return <g key={i}><circle cx={x} cy={y} r={7} fill={FELD} /><line x1={x - 3} y1={y} x2={x + 3} y2={y} stroke="#fff" strokeWidth={2} /></g>;
      })}
      <Pfeil x1={250} y1={44} x2={160} y2={44} farbe={FELD} />
      <text x={262} y={50} style={{ fill: FELD }}>Elektronen: v</text>
      <Pfeil x1={180} y1={148} x2={270} y2={148} farbe={STROM} />
      <text x={282} y={154} style={{ fill: STROM }}>Strom I</text>
      <path d="M60 170V180M380 170V180M60 175H380" stroke="currentColor" strokeWidth={1.5} fill="none" />
      <text x={220} y={170} textAnchor="middle" fontStyle="italic">l</text>
      <text x={60} y={30}>N Elektronen im Stück</text>
      <Pfeil x1={28} y1={56} x2={28} y2={138} farbe={FELD} />
      <text x={28} y={44} textAnchor="middle" fontStyle="italic" style={{ fill: FELD }}>B</text>
      <circle cx={424} cy={95} r={13} fill="none" stroke={KRAFT} strokeWidth={3} />
      <path d="M415 86L433 104M433 86L415 104" stroke={KRAFT} strokeWidth={3} />
      <text x={424} y={72} textAnchor="middle" fontStyle="italic" style={{ fill: KRAFT }}>F</text>
      <text x={424} y={128} textAnchor="middle" style={{ fill: KRAFT, fontSize: 14 }}>von dir weg</text>
    </Bild>
  );
}
