// Bilder und kleine Widgets für die Erklär-Level des Beugungskurses (Register: src/sim/erklaer/register.ts). Jedes hat seinen eigenen Zustand und eigene Regler,
// kennt kein three.js und rechnet mit physik.ts. Die Zeichnungen sind Typst-Abbildungen (typst/, svg/), der Messschieber in NoniusLupe.tsx.
import { useState } from "react";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { RichText } from "../../ui/content/richText";
import roehre from "./svg/roehre.svg?raw";
import winkel from "./svg/winkel.svg?raw";
import { TypstBild, useTypstStufe, type TypstStufen } from "@schule/kern/src/ui/TypstBild";
import { ErklaerRegler } from "../erklaer/Regler";
import { E_LADUNG, H_PLANCK, M_ELEKTRON } from "../kern/welle";
import { NoniusLupe } from "./NoniusLupe";
import { noniusAnsicht } from "./ablese";
import { ebenen, glanzwinkel, normalisiere, ringDurchmesser, ringKlein, wellenlaenge } from "./physik";
import { de, tex } from "./zahlen";

const RAD = Math.PI / 180;
/** Zahl als TeX mit Zehnerpotenz: 6,626 · 10^-34 */
const zehn = (v: number, stellen: number): string => {
  const e = Math.floor(Math.log10(Math.abs(v)));
  return `${tex(v / 10 ** e, stellen)} \\cdot 10^{${e}}`;
};

const WELLE = import.meta.glob("./svg/wellenlaenge/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const KEGEL = import.meta.glob("./svg/kegel/*.svg", { query: "?raw", import: "default" }) as TypstStufen;

/** Röhre als Schemazeichnung (statisch, aus Typst): Glühkathode mit Heizkreis, Anode mit Spannung, Folie, Kegel und Schirm mit zwei Ringen */
export function RoehreBild() {
  return (
    <TypstBild svg={roehre} label="Schema der Elektronenbeugungsröhre: links die Glühkathode mit ihrem Heizkreis und der Heizspannung, dann die Anode mit der Anodenspannung, der Elektronenstrahl trifft die Graphitfolie, dahinter entsteht ein Kegel und auf dem Leuchtschirm zwei Ringe, der innere durchgezogen, der äußere gestrichelt, in der Mitte der ungebeugte Strahl. Im Kolben ist Vakuum. Unten der Abstand L zwischen Folie und Schirm." />
  );
}

/** Winkel und Längen für die Auswertung eines Rings (statisch, aus Typst) */
export function WinkelBild() {
  return (
    <TypstBild svg={winkel} label="Seitenansicht: Die Elektronen treffen die Folie und werden um den Winkel α abgelenkt. Im Abstand L hinter der Folie steht der Schirm, dort hat der Ring den Durchmesser D. Ein Ausschnitt der Folie zeigt parallele Atomreihen im Abstand d." />
  );
}

/** Wellenlänge der Elektronen aus der Spannung: Regler, Rechnung mit Zahlen und eine Welle, deren Länge mit λ wächst; darunter der Netzebenenabstand im gleichen Maßstab */
export function WellenlaengeWidget() {
  const [uV, setUV] = useState(5000);
  const welle = useTypstStufe(WELLE, String(uV));
  const lam = wellenlaenge({ U: uV, rel: false });
  const pm = lam * 1e12;
  const rechnung = [
    `\\lambda = \\frac{${zehn(H_PLANCK, 3)}\\,\\mathsf{J \\cdot s}}{\\sqrt{2 \\cdot ${zehn(M_ELEKTRON, 3)}\\,\\mathsf{kg} \\cdot ${zehn(E_LADUNG, 3)}\\,\\mathsf{C} \\cdot ${uV}\\,\\mathsf{V}}}`,
    `\\lambda = ${tex(pm, 1)}\\,\\mathsf{pm}`,
  ];
  return (
    <div className="erkl-widget">
      <div className="sp-knoepfe erkl-knoepfe" role="group" aria-label="Beschleunigungsspannung wählen">
        {[2000, 5000, 10000].map((u) => <button key={u} type="button" className={"sp-knopf" + (uV === u ? " gewaehlt" : "")} aria-pressed={uV === u} onClick={() => setUV(u)}>{de(u / 1000, 0)} kV</button>)}
      </div>
      <p className="erkl-zeile">Rechnung für diese Spannung:</p>
      <div className="erkl-rechnung">
        {rechnung.map((t) => <MathView key={t} tex={t} align="left" />)}
      </div>
      <TypstBild svg={welle.svg} glyphen={welle.glyphen} label={`Welle der Elektronen mit der Wellenlänge ${de(pm, 1)} Pikometer; der Abstand zweier Wellenberge ist die Wellenlänge. Darunter zwei senkrechte Atomreihen im Abstand des Netzebenenabstands von Graphit, 213 Pikometer, im gleichen Maßstab.`} />
    </div>
  );
}

/** Vom Winkel zum Ring: Kegel mit Regler für θ */
export function KegelWidget() {
  const [theta, setTheta] = useState(3);
  const kegel = useTypstStufe(KEGEL, theta.toFixed(1));
  return (
    <div className="erkl-widget">
      <TypstBild svg={kegel.svg} glyphen={kegel.glyphen} label="Seitenansicht: Elektronenstrahl, Folie, Kegel und Schirm; Abstand L zwischen Folie und Schirm, Durchmesser D des Rings, Ablenkwinkel 2θ" />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Winkel $\theta$ zwischen Strahl und Netzebenen =" wert={theta} text={`${de(theta, 1)}°`} min={1} max={7} schritt={0.2} onChange={setTheta} />
        <p className="erkl-zeile"><RichText text={`Ablenkung $2\\theta = ${tex(2 * theta, 1)}^{\\circ}$, Öffnungswinkel des Kegels $4\\theta = ${tex(4 * theta, 1)}^{\\circ}$.`} /></p>
      </div>
    </div>
  );
}

/** Zahlen zur Beugung: Spannung und Ring wählen, λ, θ, D genau und in Kleinwinkelnäherung */
export function ZahlenWidget() {
  const [uV, setUV] = useState(5000);
  const [ring, setRing] = useState<1 | 2>(1);
  const z = normalisiere({ U: uV });
  const d = ebenen(z)[ring - 1]!;
  const lam = wellenlaenge(z);
  const theta = glanzwinkel(z, d) / RAD;
  const D = ringDurchmesser(z, d);
  const Dk = ringKlein(z, d);
  const abw = Math.abs(Dk / D - 1) * 100;
  return (
    <div className="erkl-widget">
      <ErklaerRegler label="Beschleunigungsspannung $U_{A}$ =" wert={uV} text={`${de(uV / 1000, 1)} kV`} min={2000} max={10000} schritt={1000} onChange={setUV} />
      <div className="sp-knoepfe" role="group" aria-label="Ring wählen">
        <button type="button" className={"sp-knopf" + (ring === 1 ? " gewaehlt" : "")} aria-pressed={ring === 1} onClick={() => setRing(1)}>innerer Ring (213 pm)</button>
        <button type="button" className={"sp-knopf" + (ring === 2 ? " gewaehlt" : "")} aria-pressed={ring === 2} onClick={() => setRing(2)}>äußerer Ring (123 pm)</button>
      </div>
      <ul className="sp-werte erkl-werte">
        <li><span className="sp-bez">Wellenlänge</span><RichText text={`$\\lambda = ${tex(lam * 1e12, 2)}\\,\\mathsf{pm}$`} /></li>
        <li><span className="sp-bez"><RichText text="Bragg-Winkel aus $2 \cdot d \cdot \sin(\theta) = \lambda$" /></span><RichText text={`$\\theta = ${tex(theta, 2)}^{\\circ}$`} /></li>
        <li><span className="sp-bez">Ringdurchmesser genau</span><RichText text={`$D = 2 \\cdot L \\cdot \\tan(2\\theta) \\approx ${Math.round(D * 1000)}\\,\\mathsf{mm}$`} /></li>
        <li><span className="sp-bez">Kleinwinkelnäherung</span><RichText text={`$D \\approx \\frac{2 \\cdot L \\cdot \\lambda}{d} \\approx ${Math.round(Dk * 1000)}\\,\\mathsf{mm}$`} /></li>
      </ul>
      <p className="erkl-zeile"><RichText text={`Die Näherung weicht hier um ${de(abw, 2)} % ab. Mit $L = 13{,}5\\,\\mathsf{cm}$ aus der Röhre.`} /></p>
    </div>
  );
}

/** Nonius-Übung ohne Röhre: Öffnung stellen, ablesen, mit Hilfslinie und zum Prüfen den Wert zeigen */
export function NoniusWidget() {
  const [mm, setMm] = useState(23.6);
  const [hilfe, setHilfe] = useState(true);
  const [zeigen, setZeigen] = useState(false);
  const a = noniusAnsicht(mm / 1000);
  const setze = (v: number) => { setMm(Math.min(60, Math.max(0, Math.round(v * 10) / 10))); setZeigen(false); };
  return (
    <div className="erkl-widget">
      <NoniusLupe offen={mm / 1000} hilfslinie={hilfe} name="Messschieber" />
      <ErklaerRegler label="Öffnung des Messschiebers verstellen:" wert={mm} text="" ariaText="Öffnung: lies sie an der Skala ab" min={0} max={60} schritt={0.1} onChange={setze} />
      <div className="sp-knoepfe erkl-knoepfe">
        <button type="button" className="sp-knopf" onClick={() => setze(mm - 1)}>−1 mm</button>
        <button type="button" className="sp-knopf" onClick={() => setze(mm - 0.1)}>−0,1 mm</button>
        <button type="button" className="sp-knopf" onClick={() => setze(mm + 0.1)}>+0,1 mm</button>
        <button type="button" className="sp-knopf" onClick={() => setze(mm + 1)}>+1 mm</button>
        <button type="button" className={"sp-knopf" + (hilfe ? " gewaehlt" : "")} aria-pressed={hilfe} onClick={() => setHilfe(!hilfe)}>Hilfslinie</button>
        <button type="button" className={"sp-knopf" + (zeigen ? " gewaehlt" : "")} aria-pressed={zeigen} onClick={() => setZeigen(!zeigen)}>Wert zeigen</button>
      </div>
      <div className="erkl-status erkl-status-nonius" role="status" aria-live="polite">
        {zeigen
          ? (
            <>
              <p>Ganze Millimeter: {a.ganz}. Nonius-Strich {a.strich}, das sind {a.strich} Zehntel. So setzt sich die Öffnung zusammen.</p>
              <MathView tex={`${a.ganz}\\,\\mathsf{mm} + ${tex(a.strich / 10, 1)}\\,\\mathsf{mm} = ${tex(a.mm, 1)}\\,\\mathsf{mm}`} align="left" />
            </>
          )
          : <p>Lies die Öffnung ab, bevor du „Wert zeigen“ antippst.</p>}
      </div>
    </div>
  );
}
