// Bilder und kleine Widgets für die Erklär-Level des Kurses „Laden und Entladen“ (Register: src/sim/erklaer/register.ts). Jedes hat seinen eigenen Zustand
// und eigene Regler, kennt kein three.js und rechnet mit physik.ts. Die Zeichnungen sind Typst-Abbildungen (typst/, svg/).
import { useState } from "react";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { RichText } from "../../ui/content/richText";
import { TypstBild, useTypstStufe, type TypstStufen } from "@schule/kern/src/ui/TypstBild";
import { ErklaerRegler } from "../erklaer/Regler";
import kurven from "./svg/kurven.svg?raw";
import { halbwert, normalisiere, strom0, tau, uC } from "./physik";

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
    `T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2) = ${tex(halbwert(z), 2)}\\,\\mathsf{s}`,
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
