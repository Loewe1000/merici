// Bilder und kleine Widgets für die Erklär-Level des Hall-Kurses (Register: src/sim/erklaer/register.ts). Eigene Regler, ohne three.js.
import { useState } from "react";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { PlattenBild } from "./bild";
import { K, MATERIALIEN } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");

function Wahl({ titel, namen, wert, onChange }: { titel: string; namen: readonly string[]; wert: number; onChange: (i: number) => void }) {
  return (
    <div className="sp-knoepfe" role="group" aria-label={titel}>
      {namen.map((n, i) => <button key={n} type="button" className={"sp-knopf" + (i === wert ? " gewaehlt" : "")} aria-pressed={i === wert} onClick={() => onChange(i)}>{n}</button>)}
    </div>
  );
}

const SCHRITTE = [
  "Der Strom fließt von Plus nach Minus, hier nach rechts. Elektronen sind negativ und driften deshalb nach links. Linke Hand: Daumen in Richtung der Elektronen, Zeigefinger ins Feld, der Mittelfinger zeigt nach oben. Dorthin drängt die Lorentzkraft $F_L$.",
  "Oben sammeln sich Elektronen, unten fehlen sie. Im Plättchen entsteht ein elektrisches Feld, es drückt mit $F_{el}$ dagegen.",
  "Jetzt sind beide Kräfte gleich groß. Neue Elektronen laufen geradeaus durch, die Ladung wächst nicht mehr.",
] as const;

/** Aufbau der Querspannung in drei Schritten */
export function KraefteWidget() {
  const [s, setS] = useState(0);
  return (
    <div className="erkl-widget">
      <PlattenBild vz={-1} feld={1} strom ladung={[0, 0.4, 1][s]!} kraefte kraftEl={[0, 0.4, 1][s]!} beschreibung={`Plättchen von vorn, Schritt ${s + 1}: ${SCHRITTE[s]!.replace(/\$/g, "")}`} />
      <Wahl titel="Schritt" namen={["Anfang", "Kurz danach", "Gleichgewicht"]} wert={s} onChange={setS} />
      <p className="erkl-zeile"><RichText text={SCHRITTE[s]!} /></p>
    </div>
  );
}

/** Driftgeschwindigkeit und Hallspannung zweier Halbleiter mit verschiedener Trägerdichte bei gleichem Strom und Feld */
export function TraegerWidget() {
  const [w, setW] = useState(0);
  const [i, setI] = useState(20);
  const m = MATERIALIEN[0]!;
  const n = w === 0 ? m.n : 4 * m.n;
  const v = (i / 1000) / (n * K.e * m.b * m.d);
  const u = 0.2 * v * m.b;
  return (
    <div className="erkl-widget">
      <Wahl titel="Halbleiter" namen={["Halbleiter A", "Halbleiter B"]} wert={w} onChange={setW} />
      <ErklaerRegler label="Strom $I$ =" wert={i} text={`${i} mA`} min={5} max={50} schritt={5} onChange={setI} />
      <div className="erkl-rechnung">
        <MathView align="left" tex={w === 0 ? `n = 1{,}25 \\cdot 10^{21}\\,\\mathsf{\\frac{1}{m^{3}}}` : `n = 5{,}0 \\cdot 10^{21}\\,\\mathsf{\\frac{1}{m^{3}}}`} />
        <MathView align="left" tex={`v = ${tex(v, 1)}\\,\\mathsf{\\frac{m}{s}}`} />
        <MathView align="left" tex={`|U_H| = ${tex(u * 1000, 1)}\\,\\mathsf{mV}`} />
      </div>
      <p className="erkl-zeile"><RichText text={"Feld $B = 0{,}20\\,\\mathsf{T}$, beide Plättchen mit $b = 10\\,\\mathsf{mm}$ und $d = 1\\,\\mathsf{mm}$."} /></p>
    </div>
  );
}

/** Schrägbild des Plättchens: Kanten, Richtungen und der Quader, dessen Träger in der Zeit Δt durch einen Querschnitt gehen */
export function QuaderBild() {
  const kursiv = { className: "kursiv", style: { fontSize: 22 } } as const;
  const linie = { stroke: "var(--ink)", strokeWidth: 2.5, fill: "none" } as const;
  return (
    <svg className="sp-svg" viewBox="0 0 480 300" role="img" aria-label="Plättchen schräg von vorn. Der Strom I fließt nach rechts, das Feld B zeigt nach hinten entlang der Dicke d, die Breite b liegt zwischen oberem und unterem Querkontakt. Die Elektronen driften mit v nach links, das elektrische Feld E zeigt nach oben. Markiert ist ein Quader der Länge v mal Delta t. Ein Spannungsmesser misst U H zwischen den Querkontakten.">
      <g stroke="var(--line-strong)" strokeWidth={2} strokeLinejoin="round">
        <polygon points="120,100 166,66 406,66 360,100" fill="#eaf1fb" />
        <polygon points="360,100 406,66 406,176 360,210" fill="#c7d8f0" />
        <rect x={120} y={100} width={240} height={110} fill="#dde8f7" />
        <rect x={190} y={100} width={80} height={110} fill="#ffd98a" />
        <polygon points="190,100 236,66 316,66 270,100" fill="#ffe6b0" />
      </g>
      <path d="M 156 82 L 156 36 L 18 36 L 18 262 L 24 262 M 64 262 L 156 262 L 156 210" {...linie} />
      <circle cx={156} cy={82} r={6} fill="#b8860b" /><circle cx={156} cy={210} r={6} fill="#b8860b" />
      <circle cx={44} cy={262} r={20} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} />
      <text x={44} y={269} textAnchor="middle" {...kursiv}>U<tspan dy={4} fontSize="70%">H</tspan></text>
      <path d="M 30 155 L 108 155 M 408 138 L 458 138" {...linie} />
      <path d="M 118 155 l -14 -7 v 14 z M 470 138 l -14 -7 v 14 z" fill="var(--ink)" />
      <text x={52} y={142} {...kursiv}>I</text>
      <path d="M 346 103 V 207 M 339 103 h 14 M 339 207 h 14" {...linie} />
      <text x={326} y={162} {...kursiv}>b</text>
      <path d="M 372 104 L 414 73 M 367 97 l 10 13 M 409 66 l 10 13" {...linie} />
      <text x={410} y={108} {...kursiv}>d</text>
      <path d="M 190 228 H 270 M 190 221 v 14 M 270 221 v 14" {...linie} />
      <text x={230} y={254} textAnchor="middle" {...kursiv}>v · Δt</text>
      <circle cx={258} cy={170} r={11} fill="#2563eb" /><text x={258} y={176} textAnchor="middle" style={{ fontSize: 20, fill: "#fff", fontWeight: 700 }}>−</text>
      <path d="M 246 170 H 208" stroke="#2563eb" strokeWidth={4} fill="none" /><path d="M 196 170 l 14 -7 v 14 z" fill="#2563eb" />
      <text x={212} y={197} {...kursiv} fill="#2563eb">v</text>
      <path d="M 176 196 V 124" stroke="#138a5c" strokeWidth={4} fill="none" /><path d="M 176 112 l -7 14 h 14 z" fill="#138a5c" />
      <text x={130} y={142} className="kursiv" style={{ fontSize: 22, fill: "#138a5c" }}>E</text>
      <path d="M 284 140 L 312 119" stroke="#0e7490" strokeWidth={4} fill="none" /><path d="M 323 111 l -16 3 l 8 11 z" fill="#0e7490" />
      <text x={300} y={152} className="kursiv" style={{ fontSize: 22, fill: "#0e7490" }}>B</text>
    </svg>
  );
}

/** Feld schräg zum Plättchen, zerlegt in den Anteil senkrecht und längs */
export function WinkelBild() {
  const spitze = (x: number, y: number, w: number, farbe: string) => <path d="M 0 0 L -15 -7 L -15 7 Z" transform={`translate(${x} ${y}) rotate(${w})`} fill={farbe} />;
  return (
    <svg className="sp-svg" viewBox="0 0 480 230" role="img" aria-label="Das Magnetfeld B steht schräg zum Plättchen, im Winkel alpha zur Senkrechten. Der Anteil B mal Kosinus alpha steht senkrecht auf dem Plättchen und zählt, der Anteil B mal Sinus alpha liegt längs des Plättchens und zählt nicht.">
      <rect x={60} y={176} width={360} height={18} rx={3} fill="#dde8f7" stroke="var(--line-strong)" strokeWidth={2} />
      <text x={240} y={220} textAnchor="middle" className="t17">Plättchen von der Seite</text>
      <path d="M 200 40 H 302 V 176" stroke="#8a93a0" strokeWidth={2} strokeDasharray="5 5" fill="none" />
      <path d="M 200 174 V 52" stroke="#138a5c" strokeWidth={5} />{spitze(200, 40, -90, "#138a5c")}
      <path d="M 202 174 H 290" stroke="#8a93a0" strokeWidth={5} />{spitze(302, 174, 0, "#8a93a0")}
      <path d="M 200 174 L 295 49" stroke="#0e7490" strokeWidth={5} />{spitze(302, 40, -52.8, "#0e7490")}
      <path d="M 200 128 A 46 46 0 0 1 228 137" stroke="var(--ink)" strokeWidth={2} fill="none" />
      <text x={207} y={118} className="kursiv" style={{ fontSize: 22 }}>α</text>
      <text x={312} y={50} className="kursiv" style={{ fontSize: 24, fill: "#0e7490" }}>B</text>
      <text x={188} y={100} textAnchor="end" style={{ fontSize: 20, fill: "#138a5c" }}><tspan className="kursiv">B</tspan> · cos(α) zählt</text>
      <text x={312} y={164} style={{ fontSize: 20, fill: "var(--ink)" }}><tspan className="kursiv">B</tspan> · sin(α)</text>
    </svg>
  );
}

/** Gleicher Strom, einmal mit Elektronen, einmal mit Löchern */
export function VorzeichenWidget() {
  const [w, setW] = useState(0);
  const vz = w === 0 ? -1 : 1;
  return (
    <div className="erkl-widget">
      <PlattenBild vz={vz} feld={1} strom ladung={1} beschreibung={`Plättchen mit ${w === 0 ? "Elektronen, die nach links driften; oben sammelt sich negative Ladung" : "Löchern, die nach rechts driften; oben sammelt sich positive Ladung"}.`} />
      <Wahl titel="Ladungsträger" namen={["Elektronen", "Löcher"]} wert={w} onChange={setW} />
      <p className="erkl-zeile">{w === 0 ? "Oben ist es negativ: Die Spannung oben gegen unten ist negativ." : "Oben ist es positiv: Die Spannung oben gegen unten ist positiv."}</p>
    </div>
  );
}

/** Querkontakte versetzt: Die Spannung entlang des Plättchens wird mitgemessen */
export function FehlerWidget() {
  const [x, setX] = useState(3);
  const u = 0.03 * K.rFehl * (x / 3) * 1000;
  const xo = 240 - x * 18;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 480 250" role="img" aria-label={`Plättchen ohne Magnetfeld, der Strom fließt nach rechts. Der obere Querkontakt ist um ${x} Stufen nach links versetzt. Der Spannungsmesser zeigt ${de(u, 1)} Millivolt.`}>
        <rect x={80} y={70} width={320} height={100} rx={6} fill="#dde8f7" stroke="var(--line-strong)" strokeWidth={2} />
        <line x1={20} y1={120} x2={80} y2={120} stroke="var(--ink)" strokeWidth={4} /><line x1={400} y1={120} x2={460} y2={120} stroke="var(--ink)" strokeWidth={4} />
        <text x={22} y={52} className="t17">höheres Potential</text>
        {[120, 180, 240, 300, 360].map((s) => <line key={s} x1={s} y1={72} x2={s} y2={168} stroke="#8a93a0" strokeDasharray="4 5" strokeWidth={2} />)}
        <circle cx={xo} cy={70} r={8} fill="#b8860b" /><circle cx={240} cy={170} r={8} fill="#b8860b" />
        <path d={`M ${xo} 62 L ${xo} 34 L 430 34 L 430 214 L 240 214 L 240 178`} fill="none" stroke="var(--ink)" strokeWidth={2.5} />
        <circle cx={430} cy={214} r={22} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} />
        <text x={430} y={221} textAnchor="middle" className="t19">V</text>
        <text x={240} y={242} textAnchor="middle" className="t17">gestrichelt: gleiches Potential</text>
      </svg>
      <ErklaerRegler label="Versatz des oberen Kontakts" wert={x} text={x === 0 ? "keiner" : `${x}`} min={0} max={6} schritt={1} onChange={setX} />
      <p className="erkl-zeile"><RichText text={x === 0 ? "Beide Kontakte liegen auf derselben gestrichelten Linie: Ohne Feld zeigt das Gerät $0\\,\\mathsf{mV}$." : `Die Kontakte liegen auf verschiedenen Linien. Ohne Feld zeigt das Gerät $${tex(u, 1)}\\,\\mathsf{mV}$.`} /></p>
    </div>
  );
}
