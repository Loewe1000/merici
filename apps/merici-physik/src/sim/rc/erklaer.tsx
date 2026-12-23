// Bilder und kleine Widgets für die Erklär-Level des Kurses „Laden und Entladen“ (Register: src/sim/erklaer/register.ts). Jedes hat seinen eigenen Zustand
// und eigene Regler, kennt kein three.js und rechnet mit physik.ts. Die Zeichnungen sind Typst-Abbildungen (typst/, svg/).
import { useState } from "react";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { RichText } from "../../ui/content/richText";
import { TypstBild, useTypstStufe, type TypstStufen } from "@schule/kern/src/ui/TypstBild";
import { ErklaerRegler } from "../erklaer/Regler";
import kurven from "./svg/kurven.svg?raw";
import { normalisiere, strom0, tau, uC } from "./physik";

/** Zahl mit deutschem Komma und echtem Minuszeichen */
const de = (v: number, stellen: number): string => v.toFixed(stellen).replace(".", ",").replace("-", "−");
/** wie `de`, aber für TeX (Komma in geschweifter Klammer) */
const tex = (v: number, stellen: number): string => de(v, stellen).replace(",", "{,}");

const LADEN = import.meta.glob("./svg/laden/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const TAU = import.meta.glob("./svg/tau/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const GERADE = import.meta.glob("./svg/gerade/*.svg", { query: "?raw", import: "default" }) as TypstStufen;

/** Beispiel des Lade-Widgets: 10 kΩ, 100 µF, 6 V, also τ = 1 s */
const BEISPIEL = normalisiere({ R: 1e4, C: 1e-4, U0: 6, entladen: false });

/** Laden Schritt für Schritt: Zeit wählen, Spannungen am Widerstand und am Kondensator, Strom und Ladung auf den Platten */
export function LadenWidget() {
  const [t, setT] = useState(1);
  const bild = useTypstStufe(LADEN, String(t));
  const z = BEISPIEL;
  // Spannungen auf 0,1 V gerundet, damit die gezeigte Rechnung aufgeht
  const uc = Number(uC(z, t).toFixed(1));
  const ur = Number((z.U0 - uc).toFixed(1));
  const iUA = (ur / z.R) * 1e6;
  const anteil = Math.round((uC(z, t) / z.U0) * 100);
  const rechnung = [
    `U_{R} = U_{0} - U_{C} = ${tex(z.U0, 1)}\\,\\mathsf{V} - ${tex(uc, 1)}\\,\\mathsf{V} = ${tex(ur, 1)}\\,\\mathsf{V}`,
    `I = \\frac{U_{R}}{R} = \\frac{${tex(ur, 1)}\\,\\mathsf{V}}{${z.R / 1000}\\,\\mathsf{k\\Omega}} = ${Math.round(iUA)}\\,\\mathsf{\\mu A}`,
  ];
  const status = t === 0
    ? "Der Kondensator ist noch leer. Die ganze Spannung der Quelle liegt am Widerstand, deshalb ist der Strom am größten."
    : anteil >= 99
      ? "Der Kondensator ist fast voll. Seine Spannung ist fast so groß wie die der Quelle, am Widerstand liegt kaum noch Spannung, der Strom ist fast null."
      : `Der Kondensator hat ${anteil} % der Spannung der Quelle. Am Widerstand liegen die übrigen ${100 - anteil} %, der Strom ist auf ${100 - anteil} % seines Anfangswerts gesunken.`;
  return (
    <div className="erkl-widget">
      <TypstBild svg={bild.svg} glyphen={bild.glyphen} label={`Links die Schaltung aus Spannungsquelle, Widerstand und Kondensator mit den Spannungen am Widerstand und am Kondensator und der Ladung auf den Platten, rechts die Kurven von Kondensatorspannung und Strom als Anteil ihres größten Werts gegen die Zeit. Zeitpunkt ${de(t, 2)} Sekunden: Der Kondensator hat ${anteil} Prozent der Quellenspannung, der Strom ${100 - anteil} Prozent seines Anfangswerts.`} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Zeit $t$ seit dem Einschalten =" wert={t} text={`${de(t, 2)} s`} min={0} max={5} schritt={0.25} onChange={setT} />
        <div className="erkl-rechnung">
          {rechnung.map((r) => <MathView key={r} tex={r} align="left" />)}
        </div>
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">{status}</p>
      </div>
    </div>
  );
}

const TAU_R = [10, 20, 30, 40];
const TAU_C = [50, 100, 150, 200];

/** Einfluss von R und C: Stromkurve beim Laden mit Tangente bei t = 0 und Marke bei τ */
export function TauWidget() {
  const [r, setR] = useState(20);
  const [c, setC] = useState(100);
  const bild = useTypstStufe(TAU, `${r}-${c}`);
  const z = normalisiere({ R: r * 1e3, C: c * 1e-6, U0: 6, entladen: false });
  const ta = tau(z);
  const i0 = strom0(z) * 1e6;
  const rechnung = [
    `\\tau = R \\cdot C = ${r}\\,\\mathsf{k\\Omega} \\cdot ${c}\\,\\mathsf{\\mu F} = ${tex(ta, 1)}\\,\\mathsf{s}`,
    `I_{0} = \\frac{U_{0}}{R} = \\frac{${tex(z.U0, 1)}\\,\\mathsf{V}}{${r}\\,\\mathsf{k\\Omega}} = ${Math.round(i0)}\\,\\mathsf{\\mu A}`,
  ];
  return (
    <div className="erkl-widget">
      <TypstBild svg={bild.svg} glyphen={bild.glyphen} label={`Stromstärke beim Laden gegen die Zeit bei Widerstand ${r} Kiloohm und Kapazität ${c} Mikrofarad. Anfangsstrom ${Math.round(i0)} Mikroampere, Zeitkonstante ${de(ta, 1)} Sekunden. Die gestrichelte Tangente bei null Sekunden trifft die Zeitachse bei der Zeitkonstante, dort ist der Strom auf 37 Prozent gesunken.`} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Widerstand $R$ =" wert={r} text={`${r} kΩ`} min={TAU_R[0]!} max={TAU_R.at(-1)!} schritt={10} onChange={setR} />
        <ErklaerRegler label="Kapazität $C$ =" wert={c} text={`${c} µF`} min={TAU_C[0]!} max={TAU_C.at(-1)!} schritt={50} onChange={setC} />
        <div className="erkl-rechnung">
          {rechnung.map((x) => <MathView key={x} tex={x} align="left" />)}
        </div>
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text={`Nach $\\tau = ${tex(ta, 1)}\\,\\mathsf{s}$ ist der Strom auf $${Math.round(i0 / Math.E)}\\,\\mathsf{\\mu A}$ gesunken, das sind 37 % von $I_{0}$. Der Kondensator ist dann zu 63 % geladen.`} />
        </p>
      </div>
    </div>
  );
}

/** Laden und Entladen im Vergleich (feste Abbildung) */
export function KurvenBild() {
  return (
    <TypstBild svg={kurven} label="Zwei Diagramme mit der Zeit in Vielfachen der Zeitkonstante. Links Laden: Die Kondensatorspannung steigt als Anteil der Quellenspannung und erreicht nach einer Zeitkonstante 63 Prozent, der Strom sinkt als Anteil des Anfangsstroms und hat nach einer Zeitkonstante 37 Prozent. Rechts Entladen: Kondensatorspannung und Strom liegen als Anteil ihrer Anfangswerte auf derselben Kurve und sind nach einer Zeitkonstante auf 37 Prozent gesunken." />
  );
}

const GERADE_R = [10, 15, 20, 25, 30, 35, 40];

/** Von der Kurve zur Geraden: Messpunkte beim Entladen als I gegen t und ln(I) gegen t, Steigungsdreieck, τ aus der Steigung */
export function GeradeWidget() {
  const [r, setR] = useState(20);
  const bild = useTypstStufe(GERADE, String(r));
  const z = normalisiere({ R: r * 1e3, C: 1e-4, U0: 6, entladen: true });
  const ta = tau(z);
  const dln = Number((-3 / ta).toFixed(2));
  const m = Number((dln / 3).toFixed(2));
  const ausM = 1 / Math.abs(m);
  const gleich = ausM.toFixed(1) === ta.toFixed(1);
  const rechnung = [
    `m = \\frac{\\Delta \\ln(I)}{\\Delta t} = \\frac{${tex(dln, 2)}}{3\\,\\mathsf{s}} = ${tex(m, 2)}\\,\\frac{1}{\\mathsf{s}}`,
    `\\tau = -\\frac{1}{m} ${gleich ? "=" : "\\approx"} ${tex(ta, 1)}\\,\\mathsf{s}`,
  ];
  return (
    <div className="erkl-widget">
      <TypstBild svg={bild.svg} glyphen={bild.glyphen} label={`Links die Stromstärke gegen die Zeit beim Entladen mit sieben Messpunkten von 0 bis 6 Sekunden, eine fallende Kurve. Rechts der natürliche Logarithmus der Stromstärke gegen die Zeit: Die Punkte liegen auf einer fallenden Geraden. Das Steigungsdreieck zwischen 1 und 4 Sekunden hat die Höhe ${de(dln, 2)}. Bei Widerstand ${r} Kiloohm und Kapazität 100 Mikrofarad ist die Zeitkonstante ${de(ta, 1)} Sekunden.`} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Widerstand $R$ =" wert={r} text={`${r} kΩ`} min={GERADE_R[0]!} max={GERADE_R.at(-1)!} schritt={5} onChange={setR} />
        <div className="erkl-rechnung">
          {rechnung.map((x) => <MathView key={x} tex={x} align="left" />)}
        </div>
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text={`Der Kondensator hat $C = 100\\,\\mathsf{\\mu F}$. Bei $R = ${r}\\,\\mathsf{k\\Omega}$ ist $\\tau = R \\cdot C = ${tex(ta, 1)}\\,\\mathsf{s}$. Je größer $\\tau$, desto flacher fällt die Gerade.`} />
        </p>
      </div>
    </div>
  );
}

const FLAECHE_DT = [2, 1, 0.5, 0.25, 0.1];

/** Entladekurve auf Kästchenraster zum Auszählen (10 kΩ, 200 µF, 6 V, also τ = 2 s); ein Kästchen: 1 s mal 100 µA */
export function KaestchenBild() {
  const x = (t: number) => 56 + t * 44;
  const y = (i: number) => 260 - i * 0.36;
  const kurve = Array.from({ length: 101 }, (_, n) => n / 10).map((t) => `${x(t).toFixed(1)},${y(600 * Math.exp(-t / 2)).toFixed(1)}`).join(" ");
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 510 302" role="img" style={{ width: "100%", maxWidth: 560, height: "auto" }} aria-label="Stromstärke gegen Zeit beim Entladen auf einem Raster. Ein Kästchen ist 1 Sekunde breit und 100 Mikroampere hoch. Die Kurve beginnt bei 600 Mikroampere, hat bei 2 Sekunden etwa 220, bei 4 Sekunden etwa 80 und bei 8 Sekunden fast null.">
        <polygon points={`${x(0)},${y(0)} ${kurve} ${x(10)},${y(0)}`} fill="#d97706" fillOpacity={0.22} />
        {Array.from({ length: 11 }, (_, t) => <line key={"x" + t} x1={x(t)} x2={x(t)} y1={y(600)} y2={y(0)} stroke="currentColor" strokeOpacity={t ? 0.3 : 1} />)}
        {Array.from({ length: 7 }, (_, k) => <line key={"y" + k} x1={x(0)} x2={x(10)} y1={y(k * 100)} y2={y(k * 100)} stroke="currentColor" strokeOpacity={k ? 0.3 : 1} />)}
        <polyline points={kurve} fill="none" stroke="#d97706" strokeWidth={2.5} />
        {Array.from({ length: 11 }, (_, t) => <text key={t} x={x(t)} y={277} fontSize={13} textAnchor="middle" fill="currentColor">{t}</text>)}
        {Array.from({ length: 7 }, (_, k) => <text key={k} x={49} y={y(k * 100) + 4} fontSize={13} textAnchor="end" fill="currentColor">{k * 100}</text>)}
        <text x={276} y={296} fontSize={13} textAnchor="middle" fill="currentColor">Zeit in s</text>
        <text x={12} y={24} fontSize={13} fill="currentColor">Strom in µA</text>
      </svg>
    </div>
  );
}

/** Ladung als Fläche: Rechtecke unter der Entladekurve (20 kΩ, 100 µF, 6 V, also τ = 2 s), Breite wählbar */
export function FlaecheWidget() {
  const [k, setK] = useState(0);
  const dt = FLAECHE_DT[k]!;
  const z = normalisiere({ R: 2e4, C: 1e-4, U0: 6, entladen: true });
  const i0 = strom0(z) * 1e6, ta = tau(z), tEnde = 12;
  const x = (t: number) => 56 + (t / tEnde) * 370;
  const y = (i: number) => 180 - (i / i0) * 150;
  const stuecke = Array.from({ length: Math.round(tEnde / dt) }, (_, n) => ({ t: n * dt, i: i0 * Math.exp((-n * dt) / ta) }));
  // µA · s = µC
  const summe = stuecke.reduce((s, r) => s + r.i * dt, 0) / 1000;
  const kurve = Array.from({ length: 61 }, (_, n) => (n * tEnde) / 60).map((t) => `${x(t).toFixed(1)},${y(i0 * Math.exp(-t / ta)).toFixed(1)}`).join(" ");
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 450 222" role="img" style={{ width: "100%", maxWidth: 520, height: "auto" }} aria-label={`Stromstärke gegen Zeit beim Entladen mit Rechtecken der Breite ${de(dt, 2)} Sekunden unter der Kurve. Die Summe der Rechtecke ist ${de(summe, 2)} Millicoulomb.`}>
        {stuecke.map((r) => <rect key={r.t} x={x(r.t)} y={y(r.i)} width={x(dt) - x(0)} height={y(0) - y(r.i)} fill="#d97706" fillOpacity={0.22} stroke="#d97706" strokeWidth={1} />)}
        <polyline points={kurve} fill="none" stroke="#d97706" strokeWidth={2.5} />
        <path d={`M56 20 V180 H436`} fill="none" stroke="currentColor" strokeWidth={1.5} />
        {[0, 2, 4, 6, 8, 10, 12].map((t) => <text key={t} x={x(t)} y={196} fontSize={13} textAnchor="middle" fill="currentColor">{t}</text>)}
        {[0, 100, 200, 300].map((i) => <text key={i} x={49} y={y(i) + 4} fontSize={13} textAnchor="end" fill="currentColor">{i}</text>)}
        <text x={246} y={216} fontSize={13} textAnchor="middle" fill="currentColor">Zeit in s</text>
        <text x={12} y={14} fontSize={13} fill="currentColor">Strom in µA</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Breite der Rechtecke =" wert={k} text={`${de(dt, 2)} s`} min={0} max={FLAECHE_DT.length - 1} schritt={1} onChange={setK} />
        <div className="erkl-rechnung">
          <MathView tex={`\\text{Summe} = ${tex(summe, 2)}\\,\\mathsf{mC}`} align="left" />
          <MathView tex={`Q = C \\cdot U_{0} = ${tex(z.C * z.U0 * 1000, 2)}\\,\\mathsf{mC}`} align="left" />
        </div>
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">Jedes Rechteck nimmt den Strom am Anfang seines Stücks, deshalb ist die Summe zu groß. {dt >= 0.5 ? "Hier noch deutlich: Mach die Rechtecke schmaler." : "Jetzt nur noch wenig."}</p>
      </div>
    </div>
  );
}
