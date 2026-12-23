// Bilder und kleine Widgets für die Erklär-Level des Fotoeffekt-Kurses (Register: src/sim/erklaer/register.ts). Jedes hat seine eigenen Regler,
// kennt kein three.js und rechnet mit physik.ts.
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { spektralRgb } from "../kern/welle";
import { ErklaerRegler } from "../erklaer/Regler";
import "../ui/sim.css";
import { K, frequenz, photonEv } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");
const css = (nm: number): string => { const c = spektralRgb(nm * 1e-9); return nm < 390 ? "#8b5cf6" : `rgb(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)})`; };

function Wahl({ titel, namen, wert, onChange }: { titel: string; namen: readonly string[]; wert: number; onChange: (i: number) => void }) {
  return (
    <div className="sp-knoepfe" role="group" aria-label={titel}>
      {namen.map((n, i) => <button key={n} type="button" className={"sp-knopf" + (i === wert ? " gewaehlt" : "")} aria-pressed={i === wert} onClick={() => onChange(i)}>{n}</button>)}
    </div>
  );
}

const Pfeil = ({ x1, y1, x2, y2, farbe }: { x1: number; y1: number; x2: number; y2: number; farbe: string }) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (d: number, w: number) => `${x2 - d * Math.cos(a + w)},${y2 - d * Math.sin(a + w)}`;
  return <g><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={farbe} strokeWidth={4} /><polygon points={`${x2},${y2} ${p(14, 0.45)} ${p(14, -0.45)}`} fill={farbe} /></g>;
};

/** Ein Elektron gibt an der Grenzschicht der LED Energie ab, ein Photon verlässt die LED */
export function LedBild() {
  const [led, setLed] = useState(0);
  const l = K.leds[led]!;
  const f = css(l.nm);
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 460 210" role="img" aria-label={`Ein Elektron fällt in der ${l.name}en LED von einer höheren auf eine tiefere Energiestufe und gibt dabei ein Photon ab.`}>
        <line x1={40} y1={50} x2={200} y2={50} stroke="var(--ink)" strokeWidth={4} />
        <line x1={200} y1={160} x2={360} y2={160} stroke="var(--ink)" strokeWidth={4} />
        <circle cx={185} cy={38} r={11} fill="#2563eb" />
        <text x={185} y={43} textAnchor="middle" style={{ fill: "#fff" }} className="t19">−</text>
        <Pfeil x1={200} y1={60} x2={200} y2={150} farbe="#2563eb" />
        <path d="M 215 105 q 12 -18 24 0 t 24 0 t 24 0 t 24 0 t 24 0" fill="none" stroke={f} strokeWidth={4} />
        <Pfeil x1={335} y1={105} x2={400} y2={105} farbe={f} />
        <text x={40} y={22} className="t19">Elektron mit Energie</text>
        <text x={380} y={185} textAnchor="end" className="t19">ohne diese Energie</text>
        <text x={420} y={80} textAnchor="end" className="t19">Photon</text>
      </svg>
      <Wahl titel="Farbe der LED" namen={K.leds.map((x) => x.name)} wert={led} onChange={setLed} />
      <p className="erkl-zeile"><RichText text={`$\\lambda = ${l.nm}\\,\\mathsf{nm}$, $f = \\frac{c}{\\lambda} = ${tex(frequenz(l.nm) / 1e12, 0)}\\,\\mathsf{THz}$`} /></p>
    </div>
  );
}

/** Farbe bestimmt die Größe der Portion, Helligkeit die Zahl der Portionen */
export function PhotonWidget() {
  const [led, setLed] = useState(2);
  const [hell, setHell] = useState(4);
  const l = K.leds[led]!;
  const e = photonEv(l.nm);
  const f = css(l.nm);
  const hoehe = e * 40;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 460 190" role="img" aria-label={`${hell} Photonen je Zeiteinheit, jedes mit ${de(e, 2)} Elektronenvolt.`}>
        {Array.from({ length: hell }, (_, i) => <rect key={i} x={30 + i * 42} y={150 - hoehe} width={30} height={hoehe} rx={6} fill={f} stroke="#10151b" strokeWidth={1.5} />)}
        <line x1={20} y1={150} x2={450} y2={150} stroke="var(--ink)" strokeWidth={2} />
        <text x={20} y={178} className="t19">Höhe: Energie je Photon, Anzahl: Helligkeit</text>
      </svg>
      <Wahl titel="Farbe des Lichts" namen={K.leds.map((x) => x.name)} wert={led} onChange={setLed} />
      <ErklaerRegler label="Helligkeit" wert={hell} text={`${hell} Photonen`} min={1} max={10} schritt={1} onChange={setHell} />
      <p className="erkl-zeile"><RichText text={`$E = h \\cdot f = ${tex(e, 2)}\\,\\mathsf{eV}$ je Photon, zusammen $${tex(e * hell, 1)}\\,\\mathsf{eV}$`} /></p>
    </div>
  );
}

const METALLE = [{ name: "Cäsium", W: 1.94 }, { name: "Kalium", W: 2.3 }, { name: "Zink", W: 4.3 }] as const;
const LICHT = [{ name: "rot", nm: 630 }, { name: "grün", nm: 546 }, { name: "violett", nm: 405 }, { name: "UV", nm: 254 }] as const;

/** Reicht die Energie eines Photons für den Austritt? */
export function AustrittWidget() {
  const [m, setM] = useState(2);
  const [l, setL] = useState(1);
  const W = METALLE[m]!.W;
  const E = photonEv(LICHT[l]!.nm);
  const px = (ev: number) => 20 + ev * 80;
  const reicht = E > W;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 460 150" role="img" aria-label={`Photonenenergie ${de(E, 2)} Elektronenvolt, Austrittsarbeit ${de(W, 2)}. ${reicht ? "Ein Elektron tritt aus." : "Kein Elektron tritt aus."}`}>
        <rect x={px(0)} y={16} width={px(E) - px(0)} height={30} fill={css(LICHT[l]!.nm)} stroke="#10151b" strokeWidth={1.5} />
        <text x={px(0)} y={66} className="t19">Photon</text>
        <rect x={px(0)} y={84} width={px(W) - px(0)} height={30} fill="#8a8f98" stroke="#10151b" strokeWidth={1.5} />
        {reicht && <rect x={px(W)} y={84} width={px(E) - px(W)} height={30} fill="#2563eb" stroke="#10151b" strokeWidth={1.5} />}
        <text x={px(0)} y={136} className="t19">Austrittsarbeit{reicht ? " und Rest als Bewegungsenergie" : ""}</text>
      </svg>
      <Wahl titel="Metall" namen={METALLE.map((x) => x.name)} wert={m} onChange={setM} />
      <Wahl titel="Licht" namen={LICHT.map((x) => x.name)} wert={l} onChange={setL} />
      <p className="erkl-zeile"><RichText text={`$h \\cdot f = ${tex(E, 2)}\\,\\mathsf{eV}$, $W_{\\mathrm{A}} = ${tex(W, 2)}\\,\\mathsf{eV}$: ${reicht ? "Ein Elektron tritt aus." : "Kein Elektron tritt aus."}`} /></p>
    </div>
  );
}

/** Einstein-Gerade: gleiche Steigung für jedes Metall, andere Verschiebung */
export function GeradeWidget() {
  const [m, setM] = useState(0);
  const x = (f: number) => 60 + (f / 1280) * 380;
  const y = (u: number) => 130 - u * 36;
  const gerade = (W: number) => ({ f0: (W * K.e) / K.h / 1e12, u1: (K.h * 1280e12) / K.e - W });
  const g = gerade(METALLE[m]!.W);
  const zeigeU = (W: number) => -W;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 460 320" role="img" aria-label={`Grenzspannung gegen Frequenz. Für ${METALLE[m]!.name} eine Gerade mit der Grenzfrequenz ${de(g.f0, 0)} Terahertz und dem Achsenabschnitt ${de(zeigeU(METALLE[m]!.W), 2)} Volt. Die anderen Metalle sind als parallele blasse Geraden gezeichnet.`}>
        <line x1={60} y1={y(0)} x2={450} y2={y(0)} stroke="var(--ink)" strokeWidth={2} />
        <line x1={60} y1={15} x2={60} y2={310} stroke="var(--ink)" strokeWidth={2} />
        <text x={450} y={y(0) + 24} textAnchor="end" className="t19">Frequenz f</text>
        <text x={68} y={26} className="t19">Grenzspannung</text>
        {METALLE.map((me, i) => {
          const h = gerade(me.W);
          return (
            <g key={me.name} opacity={i === m ? 1 : 0.4}>
              <line x1={x(h.f0)} y1={y(0)} x2={x(1280)} y2={y(h.u1)} stroke={i === m ? "#2563eb" : "var(--ink)"} strokeWidth={4} />
              <line x1={x(0)} y1={y(-me.W)} x2={x(h.f0)} y2={y(0)} stroke={i === m ? "#2563eb" : "var(--ink)"} strokeWidth={3} strokeDasharray="7 6" />
            </g>
          );
        })}
        {/* Namen an den Geraden, versetzt, damit sich Cäsium und Kalium nicht überdecken */}
        {METALLE.map((me, i) => { const f = [880, 1100, 1270][i]!; const u = (K.h * f * 1e12) / K.e - me.W; return <text key={me.name} x={x(f)} y={y(u) + (i === 1 ? 22 : -10)} textAnchor={i === 1 ? "middle" : "end"} className="t19">{me.name}</text>; })}
        <circle cx={x(g.f0)} cy={y(0)} r={6} fill="#c0271d" />
        <circle cx={x(0)} cy={y(-METALLE[m]!.W)} r={6} fill="#c0271d" />
        <text x={x(g.f0)} y={y(0) + 24} textAnchor="middle" className="t19">f₀</text>
        <text x={72} y={y(-METALLE[m]!.W) + 6} className="t19">−W<tspan baselineShift="sub" fontSize="0.75em">A</tspan>/e</text>
      </svg>
      <Wahl titel="Metall" namen={METALLE.map((x) => x.name)} wert={m} onChange={setM} />
      <p className="erkl-zeile"><RichText text={`$W_{\\mathrm{A}} = ${tex(METALLE[m]!.W, 2)}\\,\\mathsf{eV}$, Grenzfrequenz $f_{0} = ${tex(g.f0, 0)}\\,\\mathsf{THz}$. Gestrichelt: verlängert, dort gibt es keine Elektronen.`} /></p>
    </div>
  );
}
