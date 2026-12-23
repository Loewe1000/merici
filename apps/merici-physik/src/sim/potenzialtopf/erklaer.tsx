// Bilder und kleine Widgets für die Erklär-Level des Potenzialtopf-Kurses (Register: src/sim/erklaer/register.ts). Jedes hat seine eigenen Regler,
// kennt kein three.js und rechnet mit physik.ts.
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { spektralRgb } from "../kern/welle";
import { ErklaerRegler } from "../erklaer/Regler";
import "../ui/sim.css";
import { CyaninKette } from "./panel";
import { energieEv, energieWasserstoff, kettenLambda, normalisiere, stoffFarbe } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");
const rgb = (c: readonly [number, number, number]) => `rgb(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)})`;
const farbe = (nm: number) => rgb(spektralRgb(nm * 1e-9));

function Wahl({ titel, namen, wert, onChange }: { titel: string; namen: readonly string[]; wert: number; onChange: (i: number) => void }) {
  return (
    <div className="sp-knoepfe" role="group" aria-label={titel}>
      {namen.map((n, i) => <button key={n} type="button" className={"sp-knopf" + (i === wert ? " gewaehlt" : "")} aria-pressed={i === wert} onClick={() => onChange(i)}>{n}</button>)}
    </div>
  );
}

/** Spektrum einer Glühlampe (lückenlos) und von Wasserstoff (vier sichtbare Linien) */
export function LinienBild() {
  const [q, setQ] = useState(0);
  const x = (nm: number) => 40 + ((nm - 390) / 310) * 420;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 500 120" role="img" aria-label={q === 0 ? "Lückenloses Spektrum einer Glühlampe von Violett bis Rot." : "Linienspektrum von Wasserstoff mit vier einzelnen Linien bei 410, 434, 486 und 656 Nanometern."}>
        <rect x={40} y={14} width={420} height={60} fill="#10151b" />
        {q === 0
          ? Array.from({ length: 105 }, (_, i) => <rect key={i} x={40 + i * 4} y={14} width={4.5} height={60} fill={farbe(390 + i * 2.97)} />)
          : [410, 434, 486, 656].map((nm) => <rect key={nm} x={x(nm) - 2} y={14} width={4} height={60} fill={farbe(nm)} />)}
        {[400, 500, 600, 700].map((nm) => <text key={nm} x={x(nm)} y={104} textAnchor="middle" className="t19">{nm} nm</text>)}
      </svg>
      <Wahl titel="Lichtquelle" namen={["Glühlampe", "Wasserstoff"]} wert={q} onChange={setQ} />
    </div>
  );
}

/** Welle mit fester linker Wand und beliebiger Wellenlänge: nur passende Wellenlängen sind auch rechts null */
export function SaiteWidget() {
  const [r, setR] = useState(130);
  const lam = r / 100; // Wellenlänge in Einheiten der Breite L
  const ende = Math.sin((2 * Math.PI) / lam);
  const n = 2 / lam;
  const passt = Math.abs(n - Math.round(n)) < 0.02;
  const x0 = 30, x1 = 430;
  let d = "";
  for (let i = 0; i <= 200; i++) d += (i ? "L" : "M") + (x0 + (i / 200) * (x1 - x0)).toFixed(1) + " " + (80 - Math.sin((2 * Math.PI * (i / 200)) / lam) * 50).toFixed(1);
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 460 160" role="img" aria-label={`Welle mit der Wellenlänge ${de(lam, 2)} mal L. Am rechten Ende ${passt ? "ist sie null" : "ist sie nicht null"}.`}>
        <line x1={x0} y1={20} x2={x0} y2={140} stroke="var(--ink)" strokeWidth={6} /><line x1={x1} y1={20} x2={x1} y2={140} stroke="var(--ink)" strokeWidth={6} />
        <line x1={x0} y1={80} x2={x1} y2={80} stroke="var(--muted)" strokeDasharray="5 5" />
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth={4} />
        <circle cx={x1} cy={80 - ende * 50} r={9} fill={passt ? "#1f9d55" : "#d64545"} />
      </svg>
      <ErklaerRegler label="Wellenlänge" wert={r} text={`${de(lam, 2)} L`} min={40} max={240} schritt={1} onChange={setR} />
      <p className="erkl-zeile">{passt ? `Die Welle passt: ${Math.round(n)} halbe Wellenlängen zwischen den Wänden.` : "Am rechten Ende ist die Welle nicht null. Diese Welle passt nicht."}</p>
    </div>
  );
}

/** Niveaus eines Topfes mit einstellbarer Breite, maßstäblich; Beschriftungen mit Mindestabstand */
export function EnergieWidget() {
  const [b, setB] = useState(70);
  const L = b * 1e-11;
  const eMax = energieEv(4, 6e-10);
  const y = (e: number) => 280 - Math.min(1, e / eMax) * 260;
  let letzte = 296;
  const zeilen = [1, 2, 3, 4].map((n) => { const yy = Math.min(y(energieEv(n, L)), letzte - 24); letzte = yy; return yy; });
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 460 300" role="img" aria-label={`Die ersten vier Energieniveaus im Topf mit der Breite ${de(L * 1e9, 2)} Nanometer.`}>
        {[1, 2, 3, 4].map((n) => (
          <g key={n}>
            <line x1={70} y1={y(energieEv(n, L))} x2={270} y2={y(energieEv(n, L))} stroke="var(--accent)" strokeWidth={3} />
            <polyline points={`270,${y(energieEv(n, L))} 280,${y(energieEv(n, L))} 296,${zeilen[n - 1]} 304,${zeilen[n - 1]}`} fill="none" stroke="var(--muted)" />
            <text x={310} y={zeilen[n - 1]! + 6} className="t19">n = {n}: {de(energieEv(n, L), 2)} eV</text>
          </g>
        ))}
        <line x1={70} y1={280} x2={270} y2={280} stroke="var(--ink)" strokeWidth={2} />
      </svg>
      <ErklaerRegler label="Breite $L$" wert={b} text={`${de(L * 1e9, 2)} nm`} min={60} max={160} schritt={1} onChange={setB} />
    </div>
  );
}

/** Cyanin-Kette mit Niveauschema: besetzte Niveaus, Sprung Z nach Z + 1, geschlucktes Licht und Farbe der Lösung im Modell */
export function FarbstoffWidget() {
  const [b, setB] = useState(6);
  const Z = b / 2;
  const z = normalisiere({ versuch: 1, Z });
  const lam = kettenLambda(z) * 1e9;
  const stoff = stoffFarbe(lam * 1e-9);
  const y = (n: number) => 230 - ((n * n) / ((Z + 1) * (Z + 1))) * 200;
  return (
    <div className="erkl-widget">
      <CyaninKette Z={Z} />
      <svg className="sp-svg" viewBox="0 0 460 250" role="img" aria-label={`Niveauschema: Die Niveaus 1 bis ${Z} sind mit je zwei Elektronen besetzt, ein Elektron springt von ${Z} auf ${Z + 1}. Geschluckt wird Licht von ${de(lam, 0)} Nanometern.`}>
        <text x={10} y={16} className="t17"><tspan className="kursiv">E</tspan></text>
        <line x1={22} y1={24} x2={22} y2={236} stroke="var(--ink)" strokeWidth={1.5} />
        <line x1={22} y1={230} x2={210} y2={230} stroke="var(--ink)" strokeWidth={2} />
        {Array.from({ length: Z + 1 }, (_, i) => i + 1).map((n) => (
          <g key={n}>
            <line x1={50} y1={y(n)} x2={200} y2={y(n)} stroke="var(--accent)" strokeWidth={2.5} />
            {n <= Z && [80, 100].map((x) => <circle key={x} cx={x} cy={y(n)} r={4.5} fill="var(--ink)" />)}
          </g>
        ))}
        <line x1={150} y1={y(Z)} x2={150} y2={y(Z + 1) + 8} stroke="var(--accent-2)" strokeWidth={4} />
        <polygon points={`143,${y(Z + 1) + 11} 157,${y(Z + 1) + 11} 150,${y(Z + 1)}`} fill="var(--accent-2)" />
        <text x={208} y={y(Z) + 6} className="t17"><tspan className="kursiv">n</tspan> = {Z}</text>
        <text x={208} y={y(Z + 1) + 6} className="t17"><tspan className="kursiv">n</tspan> = {Z + 1}</text>
        <rect x={300} y={70} width={100} height={70} rx={8} fill={stoff ? rgb(stoff) : "var(--surface)"} stroke="var(--ink)" strokeWidth={2} />
        <text x={350} y={164} textAnchor="middle" className="t17">{stoff ? "Farbe der Lösung" : "farblos"}</text>
      </svg>
      <ErklaerRegler label="Länge der Kette $b$ (Bindungen)" wert={b} text={`${b}`} min={6} max={12} schritt={2} onChange={setB} />
      <p className="erkl-zeile"><RichText text={`$b = ${b}$ Bindungen, ${b} $\\pi$-Elektronen. Im Modell: geschlucktes Licht mit $\\lambda = ${tex(lam, 0)}\\,\\mathsf{nm}$.`} /></p>
    </div>
  );
}

/** Niveaus von Topf und Wasserstoffatom nebeneinander (je auf eigener Skala) */
export function AtomWidget() {
  const [n, setN] = useState(3);
  const L = 0.6e-9;
  const max = energieEv(4, L);
  const yT = (i: number) => 250 - (energieEv(i, L) / max) * 210;
  const yH = (i: number) => 40 + (-energieWasserstoff(i) / 13.6) * 210;
  // Form der Wände: im Topf senkrecht, beim Kern ein Trichter (Breite wächst, je höher die Energie liegt)
  const ast = (seite: number) => Array.from({ length: 41 }, (_, i) => { const tiefe = 13 + i * 5; return `${i ? "L" : "M"}${(325 + (seite * 1113) / tiefe).toFixed(1)} ${40 + tiefe}`; }).join("");
  // beim Kern reicht jedes Niveau nur von Wand zu Wand; ganz unten ist der Trichter so eng, dass es eine Mindestlänge braucht
  const halb = (i: number) => Math.max(9, 1113 / (yH(i) - 40));
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 460 290" role="img" aria-label="Energieniveaus: Im Topf werden die Abstände nach oben größer, im Wasserstoffatom kleiner.">
        {[1, 2, 3, 4].map((i) => (
          <g key={i} opacity={i <= n ? 1 : 0.15}>
            <line x1={20} y1={yT(i)} x2={190} y2={yT(i)} stroke="var(--accent)" strokeWidth={3} />
            <text x={196} y={yT(i) + 6} className="t19">{i}</text>
            <line x1={325 - halb(i)} y1={yH(i)} x2={325 + halb(i)} y2={yH(i)} stroke="var(--accent-2)" strokeWidth={3} />
            <text x={416} y={yH(i) + (i === 4 ? 2 : i === 3 ? 12 : 6)} className="t19">{i}</text>
          </g>
        ))}
        <line x1={240} y1={40} x2={410} y2={40} stroke="var(--muted)" strokeDasharray="6 5" />
        <path d="M 20 30 L 20 250 L 190 250 L 190 30" fill="none" stroke="var(--ink)" strokeWidth={4} />
        <path d={ast(-1)} fill="none" stroke="var(--ink)" strokeWidth={2.5} />
        <path d={ast(1)} fill="none" stroke="var(--ink)" strokeWidth={2.5} />
        <text x={240} y={30} className="t19">0 eV (frei)</text>
        <text x={20} y={280} className="t19">Topf</text>
        <text x={240} y={280} className="t19">Wasserstoff</text>
      </svg>
      <ErklaerRegler label="Niveaus zeigen bis $n =$" wert={n} text={`${n}`} min={1} max={4} schritt={1} onChange={setN} />
    </div>
  );
}

const SCHRITTE = [
  { text: "Die Welle muss an beiden Wänden null sein. Darum passen nur ganze halbe Wellenlängen in den Topf.", formel: "L = n \\cdot \\frac{\\lambda_{n}}{2}" },
  { text: "Das lässt sich nach der Wellenlänge auflösen.", formel: "\\lambda_{n} = \\frac{2 \\cdot L}{n}" },
  { text: "Nach de Broglie gehört zu jeder Wellenlänge ein Impuls.", formel: "p_{n} = \\frac{h}{\\lambda_{n}} = \\frac{n \\cdot h}{2 \\cdot L}" },
  { text: "Im Topf wirkt keine Kraft, die Energie ist nur Bewegungsenergie.", formel: "E_{n} = \\frac{p_{n}^{2}}{2 \\cdot m}" },
  { text: "Einsetzen und zusammenfassen.", formel: "E_{n} = \\frac{h^{2}}{8 \\cdot m \\cdot L^{2}} \\cdot n^{2}" },
];

export function HerleitungWidget() {
  const [s, setS] = useState(0);
  return (
    <div className="erkl-widget">
      {SCHRITTE.slice(0, s + 1).map((x, i) => (
        <div key={i}>
          <p className="erkl-zeile"><strong>{i + 1}.</strong> {x.text}</p>
          <p className="erkl-zeile"><RichText text={`$${x.formel}$`} /></p>
        </div>
      ))}
      <div className="sp-knoepfe">
        <button type="button" className="sp-knopf" disabled={s >= SCHRITTE.length - 1} onClick={() => setS(s + 1)}>Nächster Schritt</button>
        <button type="button" className="sp-knopf" disabled={s === 0} onClick={() => setS(0)}>Von vorn</button>
      </div>
    </div>
  );
}

/** Elektronen füllen die zwei niedrigsten Energien des Würfels: (111), dann (211), (121), (112), je höchstens zwei mit verschiedenem Spin */
export function PauliWidget() {
  const [n, setN] = useState(3);
  const kaesten = ["111", "211", "121", "112"];
  // erst jeder Zustand der oberen Energie einmal, dann der zweite (Spin nach unten)
  const reihe: [number, boolean][] = [[0, true], [0, false], [1, true], [2, true], [3, true], [1, false], [2, false], [3, false]];
  const belegt = reihe.slice(0, n);
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 460 230" role="img" aria-label={`${n} Elektronen: ${Math.min(n, 2)} in der niedrigsten Energie, ${Math.max(0, n - 2)} in der zweiten.`}>
        {kaesten.map((k, i) => {
          const x = i === 0 ? 40 : 40 + (i - 1) * 140;
          const y = i === 0 ? 140 : 40;
          return (
            <g key={k}>
              <rect x={x} y={y} width={100} height={52} rx={8} fill="var(--accent-2-soft)" stroke="var(--ink)" strokeWidth={2} />
              <text x={x + 50} y={y + 74} textAnchor="middle" className="t19">({k})</text>
              {belegt.filter(([j]) => j === i).map(([, hoch], j) => <text key={j} x={x + (hoch ? 30 : 70)} y={y + 38} textAnchor="middle" style={{ fontSize: 34, fill: "var(--accent)" }}>{hoch ? "↑" : "↓"}</text>)}
            </g>
          );
        })}
        <text x={180} y={175} className="t19">niedrigste Energie</text>
        <text x={40} y={26} className="t19">zweite Energie</text>
      </svg>
      <ErklaerRegler label="Elektronen" wert={n} text={`${n}`} min={0} max={8} schritt={1} onChange={setN} />
    </div>
  );
}

