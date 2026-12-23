// Bilder und kleine Widgets für die Erklär-Level des Kurses „Mach-Zehnder-Interferometer“ (Register: src/sim/erklaer/register.ts). Ohne three.js.
import { useState, type ReactNode } from "react";
import { ErklaerRegler } from "../erklaer/Regler";

const ARM1 = "#2563eb", ARM2 = "#138a5c", SUMME = "#d23b2f";
const de = (v: number, stellen = 0) => v.toFixed(stellen).replace(".", ",");

function Bild({ b, h, label, children }: { b: number; h: number; label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${b} ${h}`} role="img" aria-label={label} style={{ width: "100%", maxWidth: b * 1.3, height: "auto", display: "block", margin: "0 auto", fill: "currentColor", fontSize: 17 }}>
      {children}
    </svg>
  );
}

function Pfeil({ x1, y1, x2, y2, farbe, breit = 3.5, strich }: { x1: number; y1: number; x2: number; y2: number; farbe: string; breit?: number; strich?: string }) {
  if (Math.hypot(x2 - x1, y2 - y1) < 8) return <circle cx={x2} cy={y2} r={breit} fill={farbe} />;
  const a = Math.atan2(y2 - y1, x2 - x1), k = 6 + breit * 1.6;
  const p = (w: number) => `${x2 - k * Math.cos(a + w)},${y2 - k * Math.sin(a + w)}`;
  return (
    <g stroke={farbe} fill={farbe} strokeWidth={breit}>
      <line x1={x1} y1={y1} x2={x2 - (k - 3) * Math.cos(a)} y2={y2 - (k - 3) * Math.sin(a)} strokeDasharray={strich} />
      <path d={`M${x2},${y2}L${p(0.45)}L${p(-0.45)}Z`} stroke="none" />
    </g>
  );
}

/** Zeiger beider Arme an D1 und D2, mit Regler für die Verlängerung */
export function ZeigerWidget() {
  const [d, setD] = useState(100);
  const fi = (2 * Math.PI * d) / 633;
  const feld = (cx: number, name: string, vz: number) => {
    const L = 52, ax = L * Math.cos(fi), ay = -L * Math.sin(fi), cy = 110;
    const x2 = cx + ax, y2 = cy + ay;
    const ex = x2 + vz * L, ey = y2;
    const P = (1 + vz * Math.cos(fi)) / 2;
    return (
      <g>
        <text x={cx} y={24} textAnchor="middle">{name}</text>
        <Pfeil x1={cx} y1={cy} x2={x2} y2={y2} farbe={ARM1} />
        <Pfeil x1={x2} y1={y2} x2={ex} y2={ey} farbe={ARM2} />
        <Pfeil x1={cx} y1={cy} x2={ex} y2={ey} farbe={SUMME} breit={3} strich="7 4" />
        <circle cx={cx} cy={cy} r={3} />
        <rect x={cx - 60} y={180} width={120} height={14} rx={4} fill="none" stroke="currentColor" />
        <rect x={cx - 60} y={180} width={120 * P} height={14} rx={4} fill={SUMME} />
        <text x={cx} y={216} textAnchor="middle">{de(100 * P)} %</text>
      </g>
    );
  };
  return (
    <div className="erkl-widget">
      <Bild b={480} h={226} label={`Zeiger bei ${d} Nanometern Verlängerung: An D1 kommen ${de(50 * (1 + Math.cos(fi)))} Prozent an, an D2 ${de(50 * (1 - Math.cos(fi)))} Prozent.`}>
        {feld(120, "an D1: addieren", 1)}
        {feld(360, "an D2: Arm 2 umgedreht", -1)}
      </Bild>
      <ErklaerRegler label="Verlängerung von Arm 1, $\Delta$" wert={d} text={`${d} nm ≈ ${de(d / 633, 2)} λ`} min={0} max={1270} schritt={10} onChange={setD} />
    </div>
  );
}

/** Zufällige Klicks: die Anteile nähern sich der Wahrscheinlichkeit */
export function KlicksWidget() {
  const [n, setN] = useState(20);
  const punkte: ReactNode[] = [];
  let a = 0;
  for (let i = 0; i < n; i++) {
    // fester Pseudozufall, damit das Bild beim Lesen gleich bleibt
    const u = (Math.sin((i + 1) * 12.9898) * 43758.5453) % 1;
    const eins = Math.abs(u) < 0.25;
    if (eins) a++;
    if (i < 400) punkte.push(<circle key={i} cx={14 + (i % 40) * 11} cy={14 + Math.floor(i / 40) * 11} r={4.3} fill={eins ? ARM1 : "#d97706"} />);
  }
  return (
    <div className="erkl-widget">
      <Bild b={450} h={160} label={`${n} Photonen, ${a} davon klicken an D1, ${n - a} an D2.`}>
        {punkte}
        <text x={14} y={150}><tspan fill={ARM1}>D1: {de((100 * a) / n)} %</tspan><tspan dx={30} fill="#d97706">D2: {de((100 * (n - a)) / n)} %</tspan></text>
      </Bild>
      <ErklaerRegler label="Zahl der Photonen" wert={n} text={String(n)} min={4} max={400} schritt={4} onChange={setN} />
    </div>
  );
}

/** Zeiger mit verschiedener Polarisation lassen sich nicht aneinanderhängen */
export function WegBild() {
  return (
    <Bild b={460} h={210} label="Links: gleiche Polarisation, die Zeiger werden addiert. Rechts: verschiedene Polarisation, jeder Zeiger wird einzeln quadriert.">
      <text x={115} y={24} textAnchor="middle">Weg nicht erkennbar</text>
      <Pfeil x1={50} y1={120} x2={115} y2={75} farbe={ARM1} />
      <Pfeil x1={115} y1={75} x2={190} y2={90} farbe={ARM2} />
      <Pfeil x1={50} y1={120} x2={190} y2={90} farbe={SUMME} strich="7 4" />
      <text x={115} y={170} textAnchor="middle">erst addieren,</text>
      <text x={115} y={192} textAnchor="middle">dann quadrieren</text>
      <line x1={230} y1={12} x2={230} y2={200} stroke="currentColor" opacity={0.3} />
      <text x={345} y={24} textAnchor="middle">Weg erkennbar</text>
      <Pfeil x1={270} y1={75} x2={350} y2={75} farbe={ARM1} />
      <text x={362} y={81} fill={ARM1}>waagerecht</text>
      <Pfeil x1={270} y1={125} x2={325} y2={66 + 59} farbe={ARM2} />
      <text x={362} y={131} fill={ARM2}>senkrecht</text>
      <text x={345} y={170} textAnchor="middle">erst quadrieren,</text>
      <text x={345} y={192} textAnchor="middle">dann addieren</text>
    </Bild>
  );
}

/** Raten an D1 hinter dem Radierer-Filter bei +45° und −45°: beide zusammen ergeben eine gerade Linie */
export function RadiererWidget() {
  const [beide, setBeide] = useState(false);
  const x = (d: number) => 50 + (d / 1270) * 380;
  const y = (p: number) => 170 - p * 520;
  const kurve = (f: (fi: number) => number) => Array.from({ length: 128 }, (_, i) => { const d = i * 10; return `${x(d).toFixed(1)},${y(f((2 * Math.PI * d) / 633)).toFixed(1)}`; }).join(" ");
  return (
    <div className="erkl-widget">
      <Bild b={450} h={220} label={beide ? "Beide Muster und ihre Summe: Die Summe ist eine waagerechte Linie." : "Zwei gegeneinander verschobene Wellenmuster: Filter bei 45 Grad und bei minus 45 Grad."}>
        <path d="M50 20V170H430" fill="none" stroke="currentColor" />
        <polyline points={kurve((f) => (1 + Math.cos(f)) / 8)} fill="none" stroke={ARM1} strokeWidth={3.5} />
        <polyline points={kurve((f) => (1 - Math.cos(f)) / 8)} fill="none" stroke="#d97706" strokeWidth={3.5} strokeDasharray="9 5" />
        {beide && <line x1={x(0)} y1={y(0.25)} x2={x(1270)} y2={y(0.25)} stroke={SUMME} strokeWidth={4} />}
        <text x={58} y={18}>Klicks an D1</text>
        <text x={430} y={192} textAnchor="end">Verlängerung von Arm 1</text>
        <text x={50} y={214} fill={ARM1}>Filter bei 45°</text>
        <text x={230} y={214} fill="#d97706">Filter bei −45°</text>
      </Bild>
      <div className="sp-knoepfe" style={{ justifyContent: "center" }}>
        <button type="button" className={"sp-knopf" + (beide ? " gewaehlt" : "")} aria-pressed={beide} onClick={() => setBeide(!beide)}>Summe beider Muster</button>
      </div>
    </div>
  );
}

/** Zeitstrahl: Die Entscheidung fällt, wenn das Photon schon hinter Strahlteiler 1 ist */
export function SpaetBild() {
  const marke = (px: number, oben: string, unten: string) => (
    <g>
      <circle cx={px} cy={70} r={8} />
      <text x={px} y={42} textAnchor="middle">{oben}</text>
      <text x={px} y={106} textAnchor="middle">{unten}</text>
    </g>
  );
  return (
    <Bild b={470} h={130} label="Zeitstrahl: erst passiert das Photon Strahlteiler 1, dann würfelt der Zufallsgenerator, dann erreicht das Photon die Stelle von Strahlteiler 2.">
      <Pfeil x1={20} y1={70} x2={456} y2={70} farbe="currentColor" breit={3} />
      {marke(75, "Teiler 1", "0 ns")}
      {marke(235, "Zufall", "1 ns")}
      {marke(395, "Teiler 2", "2 ns")}
      <text x={456} y={128} textAnchor="end">Zeit</text>
    </Bild>
  );
}

/** Sichtbarkeit V = cos(θ): Muster und Wert */
export function SichtWidget() {
  const [t, setT] = useState(60);
  const V = Math.cos((t * Math.PI) / 180);
  const x = (d: number) => 50 + (d / 1270) * 380;
  const y = (p: number) => 160 - p * 65;
  const pts = Array.from({ length: 128 }, (_, i) => { const d = i * 10; return `${x(d).toFixed(1)},${y(1 + V * Math.cos((2 * Math.PI * d) / 633)).toFixed(1)}`; }).join(" ");
  return (
    <div className="erkl-widget">
      <Bild b={450} h={200} label={`Winkel ${t} Grad zwischen den Filtern: Sichtbarkeit ${de(V, 2)}.`}>
        <path d="M50 20V160H430" fill="none" stroke="currentColor" />
        <line x1={50} x2={430} y1={y(1 + V)} y2={y(1 + V)} stroke="currentColor" strokeDasharray="4 5" opacity={0.6} />
        <line x1={50} x2={430} y1={y(1 - V)} y2={y(1 - V)} stroke="currentColor" strokeDasharray="4 5" opacity={0.6} />
        <polyline points={pts} fill="none" stroke={ARM1} strokeWidth={3.5} />
        <text x={42} y={y(1 + V) + 5} textAnchor="end" fontSize={15}>max</text>
        <text x={42} y={y(1 - V) + 5} textAnchor="end" fontSize={15}>min</text>
        <text x={430} y={188} textAnchor="end">Sichtbarkeit V = {de(V, 2)}</text>
      </Bild>
      <ErklaerRegler label="Winkel $\theta$ zwischen den Filtern" wert={t} text={`${t}°`} min={0} max={90} schritt={5} onChange={setT} />
    </div>
  );
}
