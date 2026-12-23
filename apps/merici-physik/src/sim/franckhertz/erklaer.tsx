// Bilder und kleine Widgets für die Erklär-Level des Franck-Hertz-Kurses (Register: src/sim/erklaer/register.ts). Jedes hat seinen eigenen Zustand,
// kennt kein three.js und rechnet, wo es um Messkurven geht, mit physik.ts. Zeichnungen als SVG in den Farben der Oberfläche.
import { useState, type ReactNode } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { GASE, K, START, kennlinie, normalisiere, schichtOrt, schichtenZahl } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const ELEKTRON = "#2563eb", ATOM = "#d97706", LICHT = "#ff7a1f", UV = "#7c3aed";

function Bild({ b, h, label, children }: { b: number; h: number; label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${b} ${h}`} role="img" aria-label={label} style={{ width: "100%", maxWidth: b * 1.4, height: "auto", display: "block", margin: "0 auto", fill: "currentColor", fontSize: 16 }}>
      {children}
    </svg>
  );
}
const Pfeil = ({ x1, y, x2, farbe }: { x1: number; y: number; x2: number; farbe: string }) => (
  <g stroke={farbe} strokeWidth={2.5} fill={farbe}>
    <line x1={x1} y1={y} x2={x2 - (x2 > x1 ? 7 : -7)} y2={y} />
    <path d={x2 > x1 ? `M${x2} ${y}l-10 -6v12z` : `M${x2} ${y}l10 -6v12z`} stroke="none" />
  </g>
);

/** Energiestufen eines Atoms: Grundzustand, erste angeregte Stufe im Abstand E_a, Stoß hebt das Atom an */
export function NiveauBild() {
  return (
    <Bild b={440} h={150} label="Termschema eines Atoms: unten der Grundzustand, darüber eine angeregte Stufe im Abstand E a. Der Stoß eines Elektrons hebt das Atom vom Grundzustand auf die höhere Stufe.">
      <line x1={110} y1={30} x2={290} y2={30} stroke="currentColor" strokeWidth={2.5} />
      <line x1={110} y1={125} x2={290} y2={125} stroke="currentColor" strokeWidth={2.5} />
      <text x={298} y={35}>angeregt</text><text x={298} y={130}>Grundzustand</text>
      <path d="M170 125V32l-6 11M170 32l6 11" fill="none" stroke={ELEKTRON} strokeWidth={3} />
      <text x={158} y={82} textAnchor="end">Stoß</text>
      <text x={186} y={82}>Abstand E<tspan baselineShift="sub" fontSize={12}>a</tspan></text>
    </Bild>
  );
}

/** Die Röhre mit Kathode, Gitter, Auffänger und den beiden Spannungen */
export function AufbauBild() {
  // Spannungsquelle: langer Strich Pluspol, kurzer dicker Strich Minuspol; `plusLinks` legt den Pluspol fest
  const quelle = (x: number, y: number, plusLinks: boolean) => (
    <g stroke="currentColor">
      <line x1={x + (plusLinks ? -5 : 5)} y1={y - 13} x2={x + (plusLinks ? -5 : 5)} y2={y + 13} strokeWidth={2} />
      <line x1={x + (plusLinks ? 5 : -5)} y1={y - 7} x2={x + (plusLinks ? 5 : -5)} y2={y + 7} strokeWidth={5} />
      <text x={x + (plusLinks ? -14 : 14)} y={y - 12} textAnchor="middle" stroke="none">+</text>
      <text x={x + (plusLinks ? 14 : -14)} y={y - 12} textAnchor="middle" stroke="none">−</text>
    </g>
  );
  return (
    <Bild b={440} h={262} label="Schaltung der Franck-Hertz-Röhre: Die Heizspannung bringt die Glühkathode zum Glühen. Die Beschleunigungsspannung U1 liegt zwischen Kathode und Gitter, der Pluspol am Gitter. Die Gegenspannung U2 liegt zwischen Gitter und Auffänger, der Minuspol am Auffänger. In dieser Leitung sitzt der Messverstärker für den Strom.">
      <rect x={50} y={30} width={360} height={96} rx={40} fill="none" stroke="currentColor" strokeWidth={2} opacity={0.5} />
      <rect x={98} y={48} width={12} height={60} fill={ATOM} />
      <line x1={280} y1={43} x2={280} y2={113} stroke="currentColor" strokeWidth={3} strokeDasharray="5 4" />
      <rect x={366} y={43} width={8} height={70} />
      <circle cx={140} cy={66} r={6} fill={ELEKTRON} /><Pfeil x1={150} y={66} x2={205} farbe={ELEKTRON} />
      <circle cx={180} cy={94} r={6} fill={ELEKTRON} /><Pfeil x1={190} y={94} x2={266} farbe={ELEKTRON} />
      <text x={104} y={20} textAnchor="middle">Glühkathode</text>
      <text x={280} y={20} textAnchor="middle">Gitter</text>
      <text x={376} y={20} textAnchor="middle">Auffänger</text>
      <g fill="none" stroke="currentColor" strokeWidth={1.5}>
        {/* Heizkreis */}
        <path d="M98 56H22V150M98 100H74V150M22 150H43M53 150H74" />
        {/* U1: Kathode – Gitter, U2: Gitter – Auffänger */}
        <path d="M104 108V196H187M197 196H280V113M280 196H305M315 196H370V165M370 135V113" />
      </g>
      {quelle(48, 150, false)}
      {quelle(192, 196, false)}
      {quelle(310, 196, true)}
      <circle cx={370} cy={150} r={15} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <text x={370} y={156} textAnchor="middle">I</text>
      <text x={48} y={182} textAnchor="middle">Heizung</text>
      <text x={192} y={232} textAnchor="middle"><tspan fontStyle="italic">U</tspan><tspan baselineShift="sub" fontSize={12}>1</tspan> beschleunigt</text>
      <text x={315} y={232} textAnchor="middle"><tspan fontStyle="italic">U</tspan><tspan baselineShift="sub" fontSize={12}>2</tspan> bremst</text>
      <text x={430} y={258} textAnchor="end">I: Messverstärker</text>
    </Bild>
  );
}

/** Elektron trifft Atom: Energie vorher wählen, danach ablesen, was Atom und Elektron haben. Energien in Vielfachen von E_a */
export function StossWidget() {
  const [e, setE] = useState(0.6);
  const an = e >= 1;
  const rest = an ? e - 1 : e;
  const breite = (v: number) => (v / 2.5) * 170;
  return (
    <div className="erkl-widget">
      <Bild b={440} h={158} label={`Ein Elektron mit der Energie ${de(e, 1)} mal E a stößt ein Atom. ${an ? "Das Atom nimmt genau E a auf, das Elektron behält den Rest." : "Das Atom nimmt nichts auf, das Elektron behält seine Energie."}`}>
        <text x={90} y={20} textAnchor="middle">vorher</text><text x={350} y={20} textAnchor="middle">nachher</text>
        <circle cx={40} cy={55} r={8} fill={ELEKTRON} /><Pfeil x1={52} y={55} x2={120} farbe={ELEKTRON} />
        <circle cx={160} cy={55} r={20} fill="none" stroke="currentColor" strokeWidth={2} />
        <circle cx={300} cy={55} r={20} fill={an ? ATOM : "none"} stroke="currentColor" strokeWidth={2} />
        <circle cx={340} cy={55} r={8} fill={ELEKTRON} />
        {an ? <Pfeil x1={352} y={55} x2={352 + 20 + rest * 40} farbe={ELEKTRON} /> : <Pfeil x1={352} y={55} x2={420} farbe={ELEKTRON} />}
        <rect x={20} y={100} width={breite(e)} height={18} rx={3} fill={ELEKTRON} />
        <line x1={20 + breite(1)} y1={92} x2={20 + breite(1)} y2={128} stroke="#d23b2f" strokeDasharray="4 3" strokeWidth={2} />
        <text x={20 + breite(1)} y={144} textAnchor="middle" fill="#d23b2f">E<tspan baselineShift="sub" fontSize={12}>a</tspan></text>
        {an && <rect x={250} y={100} width={breite(1)} height={18} rx={3} fill={ATOM} />}
        <rect x={250 + (an ? breite(1) : 0)} y={100} width={breite(rest)} height={18} rx={3} fill={ELEKTRON} />
        <text x={250} y={144}>{an ? "Atom und Elektron" : "nur Elektron"}</text>
      </Bild>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Energie des Elektrons:" wert={e} text={`${de(e, 1)} · Eₐ`} min={0.2} max={2.4} schritt={0.1} onChange={setE} />
        <p className="erkl-zeile" role="status"><RichText text={an ? `Genug Energie: Das Atom nimmt genau $E_{\\mathrm{a}}$ auf. Dem Elektron bleiben $${de(rest, 1).replace(",", "{,}")} \\cdot E_{\\mathrm{a}}$.` : "Zu wenig Energie: Das Elektron prallt ab und behält seine Energie."} /></p>
      </div>
    </div>
  );
}

/** Wo im Rohr die Elektronen ihre Portion abgeben können: Ort n·E_a/U (Spannung in Vielfachen von E_a/e, ohne Kontaktspannung) */
export function SchichtenWidget() {
  const [u, setU] = useState(1.5);
  const orte = Array.from({ length: Math.floor(u + 1e-9) }, (_, i) => (i + 1) / u);
  return (
    <div className="erkl-widget">
      <Bild b={440} h={130} label={`Rohr von der Kathode zum Gitter bei U1 gleich ${de(u, 1)} mal E a durch e. ${orte.length} Leuchtschichten.`}>
        <rect x={40} y={20} width={360} height={60} rx={14} fill="none" stroke="currentColor" opacity={0.5} strokeWidth={2} />
        {orte.map((x, i) => <rect key={i} x={40 + 360 * x - 8} y={23} width={14} height={54} rx={6} fill={LICHT} opacity={0.85} />)}
        <line x1={40} y1={14} x2={40} y2={86} stroke={ATOM} strokeWidth={5} />
        <line x1={400} y1={14} x2={400} y2={86} stroke="currentColor" strokeWidth={3} strokeDasharray="5 4" />
        <text x={40} y={108} textAnchor="middle">Kathode</text><text x={400} y={108} textAnchor="middle">Gitter</text>
        <text x={220} y={128} textAnchor="middle">{orte.length === 0 ? "keine Leuchtschicht" : orte.length === 1 ? "1 Leuchtschicht" : `${orte.length} Leuchtschichten`}</text>
      </Bild>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Spannung $U_{1}$:" wert={u} text={`${de(u, 1)} · Eₐ/e`} min={0.5} max={4} schritt={0.1} onChange={setU} />
      </div>
    </div>
  );
}

/** Gemessene Form der Kennlinie (Neon) und darunter die Leuchtschichten bei derselben Spannung */
export function KennlinieWidget() {
  const [u, setU] = useState(30);
  const I = kennlinie(normalisiere({ ...START, gas: 0, U2: 6 }));
  const max = Math.max(...I);
  const x = (v: number) => 40 + (v / 80) * 380, y = (i: number) => 120 - (i / max) * 100;
  const d = Array.from({ length: I.length }, (_, k) => `${k ? "L" : "M"}${x(k * 0.1).toFixed(1)} ${y(I[k]!).toFixed(1)}`).join("");
  const z = normalisiere({ ...START, gas: 0, U1: u });
  const Ea = GASE[0]!.Ea;
  const orte = Array.from({ length: schichtenZahl(z) }, (_, i) => schichtOrt(z) + (i * Ea) / (u - K.kontakt));
  return (
    <div className="erkl-widget">
      <Bild b={440} h={230} label={`Kennlinie von Neon: Auffängerstrom gegen Beschleunigungsspannung mit Einbrüchen. Der Punkt steht bei ${u} Volt, im Rohr gibt es ${orte.length} Leuchtschichten.`}>
        <line x1={40} y1={120} x2={425} y2={120} stroke="currentColor" /><line x1={40} y1={12} x2={40} y2={120} stroke="currentColor" />
        <path d={d} fill="none" stroke={ATOM} strokeWidth={2.5} />
        <circle cx={x(u)} cy={y(I[Math.round(u * 10)]!)} r={6} fill="#d23b2f" />
        <text x={46} y={20}><tspan fontStyle="italic">I</tspan><tspan baselineShift="sub" fontSize={12}>A</tspan></text>
        <text x={425} y={140} textAnchor="end"><tspan fontStyle="italic">U</tspan><tspan baselineShift="sub" fontSize={12}>1</tspan></text>
        <rect x={40} y={160} width={380} height={46} rx={12} fill="none" stroke="currentColor" opacity={0.5} strokeWidth={2} />
        {orte.map((o, i) => <rect key={i} x={40 + 380 * Math.min(1, o) - 7} y={163} width={12} height={40} rx={5} fill={LICHT} />)}
        <text x={40} y={224}>Kathode</text><text x={420} y={224} textAnchor="end">Gitter</text>
      </Bild>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Spannung $U_{1}$:" wert={u} text={`${u} V`} min={0} max={80} schritt={1} onChange={setU} />
      </div>
    </div>
  );
}

/** Quecksilberatom: Ein Photon muss die Energie genau treffen, ein Elektron darf mehr haben */
export function PhotonWidget() {
  const [art, setArt] = useState<"photon" | "elektron">("photon");
  const [e, setE] = useState(6);
  const trifft = art === "photon" ? Math.abs(e - 4.9) < 0.05 : e >= 4.9;
  const rest = e - 4.9;
  return (
    <div className="erkl-widget">
      <div className="sp-knoepfe" role="group" aria-label="Womit wird das Atom getroffen?">
        <button type="button" className={"sp-knopf" + (art === "photon" ? " gewaehlt" : "")} aria-pressed={art === "photon"} onClick={() => setArt("photon")}>Photon</button>
        <button type="button" className={"sp-knopf" + (art === "elektron" ? " gewaehlt" : "")} aria-pressed={art === "elektron"} onClick={() => setArt("elektron")}>Elektron</button>
      </div>
      <Bild b={440} h={120} label={`${art === "photon" ? "Ein Photon" : "Ein Elektron"} mit ${de(e, 1)} Elektronenvolt trifft ein Quecksilberatom. ${trifft ? "Das Atom wird angeregt." : "Es passiert nichts."}`}>
        {art === "photon"
          ? <path d="M30 55q10 -18 20 0t20 0t20 0t20 0t20 0" fill="none" stroke={UV} strokeWidth={3} />
          : <><circle cx={40} cy={55} r={8} fill={ELEKTRON} /><Pfeil x1={52} y={55} x2={120} farbe={ELEKTRON} /></>}
        <circle cx={180} cy={55} r={24} fill={trifft ? ATOM : "none"} stroke="currentColor" strokeWidth={2} />
        <text x={180} y={110} textAnchor="middle">Hg-Atom</text>
        {trifft && art === "elektron" && <><circle cx={260} cy={55} r={8} fill={ELEKTRON} /><Pfeil x1={272} y={55} x2={285 + rest * 20} farbe={ELEKTRON} /></>}
        {!trifft && (art === "photon" ? <path d="M250 55q10 -18 20 0t20 0t20 0t20 0t20 0" fill="none" stroke={UV} strokeWidth={3} /> : <><circle cx={260} cy={55} r={8} fill={ELEKTRON} /><Pfeil x1={272} y={55} x2={340} farbe={ELEKTRON} /></>)}
        <text x={345} y={28} textAnchor="middle">nachher</text>
      </Bild>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Energie:" wert={e} text={`${de(e, 1)} eV`} min={3} max={7} schritt={0.1} onChange={setE} />
        <p className="erkl-zeile" role="status">{art === "photon"
          ? (trifft ? "Die Energie passt genau: Das Atom nimmt das ganze Photon auf. Es gibt danach kein Photon mehr." : "Die Energie passt nicht: Das Photon geht durch das Gas hindurch.")
          : (trifft ? `Das Atom nimmt 4,9 eV, das Elektron fliegt mit den restlichen ${de(rest, 1)} eV weiter.` : "Unter 4,9 eV: Das Elektron behält seine Energie.")}</p>
      </div>
    </div>
  );
}

/** Termschema von Neon (stark vereinfacht): woher das orange Licht kommt */
export function NeonlichtBild() {
  const y = (ev: number) => 200 - (ev / 20) * 180;
  return (
    <Bild b={440} h={225} label="Stark vereinfachtes Termschema von Neon. Ein Stoß hebt das Atom vom Grundzustand auf etwa 18,7 Elektronenvolt. Von dort fällt es zuerst auf etwa 16,7 Elektronenvolt und sendet dabei oranges Licht aus, danach in den Grundzustand mit ultraviolettem Licht.">
      {[[0, "Grundzustand"], [16.7, "16,7 eV"], [18.7, "18,7 eV"]].map(([ev, t]) => (
        <g key={String(ev)}>
          <line x1={120} y1={y(Number(ev))} x2={320} y2={y(Number(ev))} stroke="currentColor" strokeWidth={2.5} />
          <text x={326} y={y(Number(ev)) + (Number(ev) > 18 ? -2 : Number(ev) > 0 ? 10 : 5)}>{t}</text>
        </g>
      ))}
      <path d={`M150 ${y(0)}V${y(18.7)}l-5 10M150 ${y(18.7)}l5 10`} fill="none" stroke={ELEKTRON} strokeWidth={3} />
      <text x={112} y={120} textAnchor="end">Stoß</text>
      <path d={`M210 ${y(18.7)}V${y(16.7)}l-5 -8M210 ${y(16.7)}l5 -8`} fill="none" stroke={LICHT} strokeWidth={4} />
      <text x={212} y={y(18.7) - 10} textAnchor="middle" fill={LICHT} fontWeight={700}>orange, 2 eV</text>
      <path d={`M280 ${y(16.7)}V${y(0)}l-5 -10M280 ${y(0)}l5 -10`} fill="none" stroke={UV} strokeWidth={3} />
      <text x={290} y={120} fill={UV} fontWeight={700}>UV, 17 eV</text>
    </Bild>
  );
}
