// Bilder und kleine Widgets für die Erklär-Level des Kurses „Michelson-Interferometer“ (Register: src/sim/erklaer/register.ts). Ohne three.js.
import { useState, type ReactNode } from "react";
import { ErklaerRegler } from "../erklaer/Regler";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");
const LICHT = "#dc2626", ZWEI = "#2563eb", SUMME = "#7c3aed";

function Bild({ b, h, label, children }: { b: number; h: number; label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${b} ${h}`} role="img" aria-label={label} style={{ width: "100%", maxWidth: b * 1.3, height: "auto", display: "block", margin: "0 auto", fill: "currentColor", fontSize: 17 }}>
      {children}
    </svg>
  );
}

function Pfeil({ x1, y1, x2, y2, farbe, breit = 3 }: { x1: number; y1: number; x2: number; y2: number; farbe: string; breit?: number }) {
  if (Math.hypot(x2 - x1, y2 - y1) < 6) return <circle cx={x1} cy={y1} r={breit} fill={farbe} />;
  const a = Math.atan2(y2 - y1, x2 - x1), k = 6 + breit * 1.6;
  const p = (w: number) => `${x2 - k * Math.cos(a + w)},${y2 - k * Math.sin(a + w)}`;
  return (
    <g stroke={farbe} fill={farbe} strokeWidth={breit}>
      <line x1={x1} y1={y1} x2={x2 - (k - 3) * Math.cos(a)} y2={y2 - (k - 3) * Math.sin(a)} />
      <path d={`M${x2},${y2}L${p(0.45)}L${p(-0.45)}Z`} stroke="none" />
    </g>
  );
}

/** Aufbau von oben mit verschiebbarem Spiegel 2: Beide Teilwege als Länge hin und zurück */
export function StrahlengangWidget() {
  const [d, setD] = useState(0);
  const x2 = 330 + d * 8;
  return (
    <div className="erkl-widget">
      <Bild b={440} h={300} label={`Aufbau von oben: Laser links, Strahlteiler in der Mitte, Spiegel 1 oben, Spiegel 2 rechts, um ${d} Kästchen verschoben, Schirm unten.`}>
        <rect x={10} y={138} width={70} height={30} rx={4} fill="#64748b" />
        <text x={45} y={192} textAnchor="middle">Laser</text>
        <line x1={80} y1={153} x2={200} y2={153} stroke={LICHT} strokeWidth={4} />
        <line x1={200} y1={153} x2={200} y2={46} stroke={LICHT} strokeWidth={4} />
        <line x1={200} y1={153} x2={x2} y2={153} stroke={ZWEI} strokeWidth={4} />
        <line x1={200} y1={153} x2={200} y2={250} stroke={SUMME} strokeWidth={6} />
        <line x1={182} y1={171} x2={218} y2={135} stroke="currentColor" strokeWidth={6} />
        <text x={188} y={126} textAnchor="end">Strahlteiler</text>
        <rect x={170} y={34} width={60} height={12} fill="#8b929c" />
        <text x={242} y={45}>Spiegel 1 (fest)</text>
        <rect x={x2} y={122} width={12} height={62} fill="#8b929c" />
        <line x1={330} y1={118} x2={330} y2={188} stroke="currentColor" strokeDasharray="4 4" />
        {d > 0 && <Pfeil x1={330} y1={202} x2={x2} y2={202} farbe="currentColor" breit={2} />}
        <text x={336} y={224} textAnchor="middle" className="kursiv">x</text>
        <text x={430} y={108} textAnchor="end">Spiegel 2</text>
        <rect x={160} y={252} width={80} height={10} fill="currentColor" />
        <text x={250} y={264}>Schirm</text>
        <text x={190} y={90} textAnchor="end" style={{ fill: LICHT }}>Arm 1</text>
        <text x={265} y={146} textAnchor="middle" style={{ fill: ZWEI }}>Arm 2</text>
        <text x={212} y={238} style={{ fill: SUMME }}>beide</text>
      </Bild>
      <ErklaerRegler label="Spiegel 2 verschieben um $x$" wert={d} text={`${d} Kästchen`} min={0} max={6} schritt={1} onChange={setD} />
      <p className="sp-hinweis" role="status">Arm 1 hin und zurück: 20 Kästchen. Arm 2 hin und zurück: {20 + 2 * d} Kästchen.</p>
    </div>
  );
}

/** Zwei Zeiger gleicher Länge: Der zweite ist um den Wegunterschied gedreht; die Summe zeigt die Amplitude */
export function ZeigerWidget() {
  const [g, setG] = useState(0.25);
  const L = 70, ox = 110, oy = 120;
  const w = 2 * Math.PI * g;
  const x1 = ox + L, x2 = x1 + L * Math.cos(w), y2 = oy - L * Math.sin(w);
  const I = Math.cos(Math.PI * g) ** 2;
  return (
    <div className="erkl-widget">
      <Bild b={440} h={230} label={`Zeigerbild: Wegunterschied ${de(g, 3)} Wellenlängen. Der zweite Zeiger ist gegen den ersten um ${Math.round(360 * g)} Grad gedreht. Der Summenzeiger hat ${Math.round(Math.sqrt(I) * 100)} Prozent der größten Länge, die Helligkeit ist ${Math.round(I * 100)} Prozent.`}>
        <Pfeil x1={ox} y1={oy} x2={x1} y2={oy} farbe={LICHT} breit={4} />
        <Pfeil x1={x1} y1={oy} x2={x2} y2={y2} farbe={ZWEI} breit={4} />
        <Pfeil x1={ox} y1={oy} x2={x2} y2={y2} farbe={SUMME} breit={6} />
        <text x={20} y={214} style={{ fill: LICHT }}>Arm 1</text>
        <text x={100} y={214} style={{ fill: ZWEI }}>Arm 2</text>
        <text x={180} y={214} style={{ fill: SUMME }}>Summe</text>
        <circle cx={370} cy={100} r={46} fill={`rgb(${Math.round(255 * I)},0,0)`} stroke="currentColor" />
        <text x={370} y={172} textAnchor="middle">Helligkeit {Math.round(I * 100)} %</text>
        {(I > 0.99 || I < 0.01) && <text x={370} y={192} textAnchor="middle" style={{ fontWeight: 700 }}>{I > 0.5 ? "hell" : "dunkel"}</text>}
        <text x={370} y={36} textAnchor="middle">Summe: {Math.round(Math.sqrt(I) * 100)} % lang</text>
      </Bild>
      <ErklaerRegler label="Wegunterschied $\Delta s$" wert={g} text={`${de(g, 3)} λ`} min={0} max={2} schritt={0.125} onChange={setG} />
    </div>
  );
}

/** Gerader Mittelstrahl und schräger Strahl nach der Linse: andere Neigung, anderer Wegunterschied, deshalb Ringe */
export function RingeBild() {
  return (
    <Bild b={440} h={230} label="Licht läuft von der Linse zum Schirm: gerade in die Mitte und schräg unter gleichem Winkel nach oben und unten. Gleiche Neigung ergibt gleiche Helligkeit, auf dem Schirm entsteht ein Ring.">
      <ellipse cx={40} cy={115} rx={9} ry={34} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <text x={40} y={174} textAnchor="middle">Linse</text>
      <line x1={50} y1={115} x2={300} y2={115} stroke={LICHT} strokeWidth={3} />
      <line x1={50} y1={115} x2={300} y2={55} stroke={ZWEI} strokeWidth={3} />
      <line x1={50} y1={115} x2={300} y2={175} stroke={ZWEI} strokeWidth={3} />
      <rect x={300} y={25} width={8} height={180} fill="currentColor" />
      <text x={190} y={136} textAnchor="middle" style={{ fill: LICHT }}>gerade</text>
      <text x={190} y={60} textAnchor="middle" style={{ fill: ZWEI }}>schräg</text>
      <circle cx={376} cy={115} r={58} fill="none" stroke={ZWEI} strokeWidth={9} />
      <circle cx={376} cy={115} r={15} fill={LICHT} />
      <text x={376} y={200} textAnchor="middle">Schirm von vorn</text>
    </Bild>
  );
}

/** Schraube, Hebel 1 : 10 und Spiegel */
export function SchraubeBild() {
  return (
    <Bild b={460} h={230} label="Die Mikrometerschraube drückt ganz außen auf einen Hebel. Der Spiegel sitzt zehnmal näher am Drehpunkt und bewegt sich deshalb nur ein Zehntel so weit.">
      <line x1={40} y1={190} x2={420} y2={150} stroke="#8b929c" strokeWidth={10} strokeLinecap="round" />
      <path d="M40 190L26 216H54Z" />
      <text x={62} y={222}>Drehpunkt</text>
      <rect x={70} y={96} width={14} height={62} fill="#94a3b8" />
      <line x1={77} y1={158} x2={77} y2={184} stroke="currentColor" strokeWidth={4} />
      <text x={94} y={112}>Spiegel</text>
      <rect x={398} y={40} width={44} height={70} rx={4} fill="#64748b" />
      <line x1={420} y1={110} x2={420} y2={146} stroke="currentColor" strokeWidth={6} />
      <text x={388} y={60} textAnchor="end">Mikrometerschraube</text>
      <Pfeil x1={452} y1={104} x2={452} y2={160} farbe={LICHT} />
      <Pfeil x1={58} y1={120} x2={58} y2={142} farbe={ZWEI} />
      <text x={440} y={196} textAnchor="end" style={{ fill: LICHT }}>Trommel: 10 µm</text>
      <text x={94} y={140} style={{ fill: ZWEI }}>Spiegel: 1 µm</text>
    </Bild>
  );
}

/** Größenvergleich auf einer Skala mit Zehnerschritten */
export function GroessenBild() {
  const x = (m: number) => 30 + (Math.log10(m) + 9) * 80; // 1 nm bis 100 µm
  const marke = (m: number, oben: boolean, name: string, wert: string) => (
    <g>
      <line x1={x(m)} y1={oben ? 66 : 100} x2={x(m)} y2={oben ? 100 : 134} stroke="currentColor" strokeWidth={2} />
      <text x={x(m)} y={oben ? 36 : 154} textAnchor="middle">{name}</text>
      <text x={x(m)} y={oben ? 58 : 176} textAnchor="middle" style={{ fontSize: 15 }}>{wert}</text>
    </g>
  );
  return (
    <Bild b={480} h={190} label="Größenvergleich: Haar etwa 70 Mikrometer, ein Teilstrich der Mikrometerschraube 10 Mikrometer, halbe Wellenlänge von rotem Licht 0,3 Mikrometer, Nachweis mit Lichtsensor einige Nanometer.">
      <line x1={20} y1={100} x2={450} y2={100} stroke="currentColor" strokeWidth={3} />
      {[1e-9, 1e-8, 1e-7, 1e-6, 1e-5, 1e-4].map((m) => <line key={m} x1={x(m)} y1={94} x2={x(m)} y2={106} stroke="currentColor" />)}
      {marke(3e-9, true, "Lichtsensor", "3 nm")}
      {marke(3.16e-7, true, "½ λ (rot)", "0,3 µm")}
      {marke(1e-6, false, "1 µm", "1/1000 mm")}
      {marke(1e-5, true, "Teilstrich", "10 µm")}
      {marke(7e-5, false, "Haar", "70 µm")}
    </Bild>
  );
}

/** Küvette in Arm 1: in der Luft passen die Wellen etwas enger als im luftleeren Raum */
export function KuevetteBild() {
  const welle = (y: number, per: number) => Array.from({ length: 241 }, (_, i) => `${i ? "L" : "M"}${100 + i},${y - 14 * Math.sin((2 * Math.PI * i) / per)}`).join("");
  return (
    <Bild b={440} h={200} label="Zwei gleich lange Küvetten: In der luftgefüllten passen etwas mehr Wellen als in der luftleeren. Der Unterschied ist stark übertrieben.">
      {[{ y: 50, per: 34, name: "mit Luft" }, { y: 140, per: 40, name: "leer gepumpt" }].map((k) => (
        <g key={k.name}>
          <rect x={100} y={k.y - 26} width={240} height={52} rx={6} fill="none" stroke="currentColor" strokeWidth={2.5} />
          <path d={welle(k.y, k.per)} fill="none" stroke={LICHT} strokeWidth={2.5} />
          <text x={90} y={k.y + 6} textAnchor="end" style={{ fontSize: 15 }}>{k.name}</text>
        </g>
      ))}
      <Pfeil x1={220} y1={188} x2={340} y2={188} farbe="currentColor" breit={2} />
      <Pfeil x1={220} y1={188} x2={100} y2={188} farbe="currentColor" breit={2} />
      <text x={352} y={193}>Länge L</text>
    </Bild>
  );
}

/** Gravitationswellen-Detektor: ein Michelson-Interferometer mit zwei 4 km langen Armen */
export function WellenDetektorBild() {
  return (
    <Bild b={440} h={260} label="Ein Gravitationswellendetektor ist ein riesiges Michelson-Interferometer: Laser, Strahlteiler, zwei 4 Kilometer lange Arme mit Spiegeln, ein Lichtsensor.">
      <rect x={14} y={188} width={60} height={28} rx={4} fill="#64748b" />
      <text x={44} y={240} textAnchor="middle">Laser</text>
      <line x1={74} y1={202} x2={410} y2={202} stroke={LICHT} strokeWidth={3} />
      <line x1={120} y1={240} x2={120} y2={20} stroke={LICHT} strokeWidth={3} />
      <line x1={106} y1={216} x2={134} y2={188} stroke="currentColor" strokeWidth={5} />
      <rect x={410} y={180} width={10} height={44} fill="#8b929c" />
      <rect x={98} y={10} width={44} height={10} fill="#8b929c" />
      <circle cx={120} cy={242} r={9} fill="#0f766e" />
      <text x={134} y={248}>Lichtsensor</text>
      <text x={270} y={190} textAnchor="middle">Arm 2: 4 km</text>
      <text x={132} y={110}>Arm 1: 4 km</text>
    </Bild>
  );
}
