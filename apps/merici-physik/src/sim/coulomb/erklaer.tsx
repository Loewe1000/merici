// Bilder und kleine Widgets für die Erklär-Level des Kurses „Coulomb-Kraft“ (Register: src/sim/erklaer/register.ts). Ohne three.js.
import { useState, type ReactNode } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { Feldbild, MINUS, PLUS, Q_VOLL } from "./feldbild";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const KRAFT = "#dc2626", FELD = "#2563eb";

function Bild({ b, h, label, children }: { b: number; h: number; label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${b} ${h}`} role="img" aria-label={label} style={{ width: "100%", maxWidth: b * 1.3, height: "auto", display: "block", margin: "0 auto", fill: "currentColor", fontSize: 17 }}>
      {children}
    </svg>
  );
}

function Pfeil({ x1, y1, x2, y2, farbe, breit = 3 }: { x1: number; y1: number; x2: number; y2: number; farbe: string; breit?: number }) {
  const a = Math.atan2(y2 - y1, x2 - x1), k = Math.min(6 + breit * 1.6, Math.hypot(x2 - x1, y2 - y1));
  const p = (w: number) => `${x2 - k * Math.cos(a + w)},${y2 - k * Math.sin(a + w)}`;
  return (
    <g stroke={farbe} fill={farbe} strokeWidth={breit}>
      <line x1={x1} y1={y1} x2={x2 - (k - 3) * Math.cos(a)} y2={y2 - (k - 3) * Math.sin(a)} />
      <path d={`M${x2},${y2}L${p(0.45)}L${p(-0.45)}Z`} stroke="none" />
    </g>
  );
}

const Kugel = ({ x, y, r = 22, q }: { x: number; y: number; r?: number; q: number }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={q > 0 ? PLUS : MINUS} />
    <text x={x} y={y + 7} textAnchor="middle" style={{ fill: "#fff", fontSize: 20, fontWeight: 700 }}>{q > 0 ? "+" : "−"}</text>
  </g>
);

/** Zwei Ladungen und die Kräfte auf beide; Ladungen und Abstand in Vielfachen einer Ausgangslage */
export function GesetzWidget() {
  const [a, setA] = useState(1);
  const [b, setB] = useState(1);
  const [r, setR] = useState(2);
  const [minus, setMinus] = useState(false);
  const faktor = (a * b * 4) / (r * r);
  // Länge streng proportional: höchstens 2 · 2 · 4 = 16-fach
  const lang = 19 * faktor;
  const x1 = 360 - 30 * r, x2 = 360 + 30 * r;
  const s = minus ? -1 : 1;
  return (
    <div className="erkl-widget">
      <Bild b={720} h={140} label={`Zwei Ladungen im Abstand ${de(r, 1)} Einheiten. Die Kräfte auf beide sind gleich groß und zeigen ${minus ? "aufeinander zu" : "voneinander weg"}.`}>
        <Pfeil x1={x1} y1={14} x2={x1 - s * lang} y2={14} farbe={KRAFT} breit={5} />
        <Pfeil x1={x2} y1={32} x2={x2 + s * lang} y2={32} farbe={KRAFT} breit={5} />
        <Kugel x={x1} y={65} q={1} />
        <Kugel x={x2} y={65} q={s} />
        <path d={`M${x1} 102V114M${x2} 102V114M${x1} 108H${x2}`} stroke="currentColor" strokeWidth={1.5} fill="none" />
        <text x={360} y={132} textAnchor="middle" fontStyle="italic">r</text>
      </Bild>
      <ErklaerRegler label="Ladung $Q_{1}$" wert={a} text={`${a}-fach`} min={1} max={2} schritt={1} onChange={setA} />
      <ErklaerRegler label="Ladung $Q_{2}$" wert={b} text={`${b}-fach`} min={1} max={2} schritt={1} onChange={setB} />
      <ErklaerRegler label="Abstand $r$" wert={r} text={`${de(r / 2, 1)}-fach`} min={1} max={4} schritt={1} onChange={setR} />
      <div className="sp-knoepfe">
        <button type="button" className="sp-knopf" aria-pressed={minus} onClick={() => setMinus(!minus)}>{minus ? "Ungleichnamig" : "Gleichnamig"}</button>
      </div>
      <p role="status" style={{ textAlign: "center" }}><RichText text={`Kraft: das $${de(faktor, 2).replace(",", "{,}")}$-Fache der Ausgangslage.`} /></p>
    </div>
  );
}

/** Ladungsverteilung bei kleinem Abstand: gleichnamige Ladungen rücken auf die abgewandten Seiten */
export function InfluenzBild() {
  const punkte = (cx: number, cy: number, winkel: number[]) => winkel.map((w) => {
    const a = (w * Math.PI) / 180;
    return <text key={w} x={cx + 34 * Math.cos(a)} y={cy + 34 * Math.sin(a) + 6} textAnchor="middle" style={{ fill: PLUS, fontWeight: 700, fontSize: 20 }}>+</text>;
  });
  return (
    <Bild b={440} h={260} label="Oben: zwei Kugeln weit auseinander, die Ladungen sind gleichmäßig verteilt. Unten: nah beieinander, die Ladungen sitzen vor allem auf den abgewandten Seiten.">
      <text x={220} y={18} textAnchor="middle">weit auseinander</text>
      {[60, 380].map((cx) => <circle key={cx} cx={cx} cy={70} r={34} fill="currentColor" opacity={0.14} />)}
      {punkte(60, 70, [0, 60, 120, 180, 240, 300])}
      {punkte(380, 70, [0, 60, 120, 180, 240, 300])}
      <text x={220} y={150} textAnchor="middle">nah beieinander</text>
      {[150, 290].map((cx) => <circle key={cx} cx={cx} cy={205} r={34} fill="currentColor" opacity={0.14} />)}
      {punkte(150, 205, [110, 145, 170, 190, 215, 250])}
      {punkte(290, 205, [-70, -35, -10, 10, 35, 70])}
      <path d="M150 248H290M150 242V254M290 242V254" stroke="currentColor" strokeWidth={1.5} fill="none" />
      <text x={220} y={243} textAnchor="middle" fontStyle="italic">r</text>
    </Bild>
  );
}

/** Probeladung im Feld einer Punktladung: Die Kraft je Ladung hängt nur vom Ort ab. Ohne Abstandszahlen, das Gesetz wird erst gemessen */
export function ProbeWidget() {
  const [fern, setFern] = useState(false);
  const [q, setQ] = useState(1);
  const x = fern ? 225 : 165;
  const laenge = fern ? 36 : 80;
  return (
    <div className="erkl-widget">
      <Bild b={520} h={130} label={`Links eine große Ladung Q, ${fern ? "weiter weg" : "nah daneben"} die Probeladung q. Der Pfeil F zeigt die Kraft auf q, der gestrichelte Pfeil die Kraft je Ladung.`}>
        <Kugel x={90} y={55} q={1} r={28} />
        <text x={90} y={108} textAnchor="middle" fontStyle="italic">Q</text>
        <Pfeil x1={x + 13} y1={55} x2={x + 13 + laenge * q} y2={55} farbe={KRAFT} breit={4} />
        <text x={x + 13 + laenge * q + 8} y={61} fontStyle="italic" style={{ fill: KRAFT }}>F</text>
        <g strokeDasharray="6 4">
          <Pfeil x1={x + 13} y1={82} x2={x + 13 + laenge} y2={82} farbe={FELD} />
        </g>
        <text x={x + 13 + laenge + 8} y={90} style={{ fill: FELD }}><tspan fontStyle="italic">F</tspan> / <tspan fontStyle="italic">q</tspan></text>
        <Kugel x={x} y={55} q={1} r={13} />
        <text x={x} y={108} textAnchor="middle" fontStyle="italic">q</text>
      </Bild>
      <div className="sp-knoepfe" role="group" aria-label="Ort der Probeladung">
        {[false, true].map((f) => <button key={String(f)} type="button" className={"sp-knopf" + (f === fern ? " gewaehlt" : "")} aria-pressed={f === fern} onClick={() => setFern(f)}>{f ? "weiter weg" : "nah an Q"}</button>)}
      </div>
      <ErklaerRegler label="Probeladung $q$" wert={q} text={`${q}-fach`} min={1} max={3} schritt={1} onChange={setQ} />
      <p role="status" style={{ textAlign: "center" }}><RichText text={`An diesem Ort: Kraft $F$ ${q}-fach, Feldstärke $E = \\frac{F}{q}$ unverändert.`} /></p>
    </div>
  );
}

/** Metallring im homogenen Feld: verschobene Ladungen, innen kein Feld */
export function KaefigBild() {
  return (
    <Bild b={440} h={190} label="Ein Metallring im gleichmäßigen Feld. Links sammeln sich negative, rechts positive Ladungen. Im Inneren laufen keine Feldlinien.">
      {[35, 75, 115, 155].map((y) => {
        const innen = Math.sqrt(Math.max(0, 78 ** 2 - (y - 95) ** 2));
        return (
          <g key={y}>
            <Pfeil x1={20} y1={y} x2={220 - innen} y2={y} farbe={FELD} breit={2} />
            <Pfeil x1={220 + innen} y1={y} x2={420} y2={y} farbe={FELD} breit={2} />
          </g>
        );
      })}
      <circle cx={220} cy={95} r={72} fill="none" stroke="#9ca3af" strokeWidth={12} />
      {[-40, 0, 40].map((w) => {
        const dx = 57 * Math.cos((w * Math.PI) / 180), dy = 57 * Math.sin((w * Math.PI) / 180);
        return (
          <g key={w} style={{ fontSize: 22, fontWeight: 700 }} textAnchor="middle">
            <text x={220 - dx} y={95 + dy + 7} style={{ fill: MINUS }}>−</text>
            <text x={220 + dx} y={95 + dy + 7} style={{ fill: PLUS }}>+</text>
          </g>
        );
      })}
      <text x={220} y={101} textAnchor="middle"><tspan fontStyle="italic">E</tspan> = 0</text>
    </Bild>
  );
}

export function FeldlinienWidget() {
  const [fall, setFall] = useState(0);
  const faelle = [
    { name: "Punktladung", a: 2 * Q_VOLL, b: 0 },
    { name: "Plus und Minus", a: Q_VOLL, b: -Q_VOLL },
    { name: "Plus und Plus", a: Q_VOLL, b: Q_VOLL },
  ];
  const f = faelle[fall]!;
  return (
    <div className="erkl-widget">
      <div className="sp-knoepfe" role="group" aria-label="Anordnung wählen">
        {faelle.map((x, i) => <button key={x.name} type="button" className={"sp-knopf" + (i === fall ? " gewaehlt" : "")} aria-pressed={i === fall} onClick={() => setFall(i)}>{x.name}</button>)}
      </div>
      <Feldbild a={f.a} b={f.b} r={fall === 0 ? 0 : 0.14} label={`Feldlinienbild: ${f.name}`} einzeln={fall === 0} />
    </div>
  );
}

/** Elektron und Proton: elektrische Kraft und Gravitation im gleichen Abstand, beide mit 1/r² */
export function GravitationBild() {
  return (
    <Bild b={470} h={190} label="Proton und Elektron. Die elektrische Anziehung ist etwa zwei Komma drei mal zehn hoch neununddreißig mal so groß wie die Gravitation.">
      <text x={20} y={24}>elektrisch</text>
      <Kugel x={150} y={50} r={20} q={1} />
      <Kugel x={320} y={50} r={14} q={-1} />
      <Pfeil x1={174} y1={50} x2={225} y2={50} farbe={KRAFT} breit={5} />
      <Pfeil x1={302} y1={50} x2={251} y2={50} farbe={KRAFT} breit={5} />
      <text x={352} y={56}>8,2 · 10⁻⁸ N</text>
      <text x={20} y={112}>durch Masse</text>
      <circle cx={150} cy={138} r={20} fill="#6b7280" />
      <circle cx={320} cy={138} r={14} fill="#6b7280" />
      <circle cx={180} cy={138} r={2.5} fill={FELD} />
      <circle cx={298} cy={138} r={2.5} fill={FELD} />
      <text x={352} y={144}>3,6 · 10⁻⁴⁷ N</text>
      <text x={235} y={182} textAnchor="middle">Wasserstoffatom, Abstand 5,3 · 10⁻¹¹ m</text>
    </Bild>
  );
}
