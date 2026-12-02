// Bilder und kleine Widgets für die Erklär-Level des Fadenstrahl-Kurses (Register: src/sim/erklaer/register.ts). Jedes hat seinen eigenen Zustand und eigene Regler,
// kennt kein three.js und rechnet mit physik.ts. Die Zeichnungen sind Typst-Abbildungen (typst/, svg/).
import { useState } from "react";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { RichText } from "../../ui/content/richText";
import { TypstBild, useTypstStufe, type TypstStufen } from "@schule/kern/src/ui/TypstBild";
import { ErklaerRegler } from "../erklaer/Regler";
import kraftrichtung from "./svg/kraftrichtung.svg?raw";
import helmholtz from "./svg/helmholtz.svg?raw";
import radius from "./svg/radius.svg?raw";
import { K, geschwindigkeit, helmholtzB, radiusTheorie } from "./physik";
import { kreisbahnSchluessel } from "./typst/kreisbahn.stufen";

const BAHNPUNKT = import.meta.glob("./svg/bahnpunkt/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const KREISBAHN = import.meta.glob("./svg/kreisbahn/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const SPANNUNG = import.meta.glob("./svg/spannung/*.svg", { query: "?raw", import: "default" }) as TypstStufen;

/** Zahl mit deutschem Komma und echtem Minuszeichen */
const de = (v: number, stellen: number): string => v.toFixed(stellen).replace(".", ",").replace("-", "−");
/** wie `de`, aber für TeX (Komma in geschweifter Klammer) */
const tex = (v: number, stellen: number): string => de(v, stellen).replace(",", "{,}");
/** Zahl als TeX mit Zehnerpotenz: 5,9 · 10^6 */
const zehn = (v: number, stellen: number): string => {
  const e = Math.floor(Math.log10(Math.abs(v)));
  return `${tex(v / 10 ** e, stellen)} \\cdot 10^{${e}}`;
};
/** Einheit m/s als Bruch */
const MS = "\\frac{\\mathsf{m}}{\\mathsf{s}}";
const EM_LITERATUR = K.e / K.m;

/** Richtung der Lorentzkraft: positive Ladung (rechte Hand) und Elektron (linke Hand) bei gleichem v und B */
export function KraftrichtungBild() {
  return (
    <TypstBild svg={kraftrichtung} label="Zwei Quadrate, in beiden zeigt das Magnetfeld aus der Zeichenebene heraus, dargestellt durch Kreise mit Punkt. Links eine positive Ladung, die nach oben fliegt: Die Kraft zeigt nach rechts, es gilt die rechte Hand. Rechts ein Elektron, das nach oben fliegt: Die Kraft zeigt nach links, es gilt die linke Hand. Unten die Legende: blauer Pfeil Geschwindigkeit, Kreis mit Punkt Magnetfeld, oranger Pfeil Lorentzkraft." />
  );
}

/** Elektron auf der Kreisbahn: Ort wählen, Kraft und Geschwindigkeit ansehen */
export function BahnpunktWidget() {
  const [phi, setPhi] = useState(60);
  const bild = useTypstStufe(BAHNPUNKT, String(phi));
  return (
    <div className="erkl-widget">
      <TypstBild svg={bild.svg} glyphen={bild.glyphen} label={`Kreisbahn eines Elektrons im Magnetfeld, das aus der Zeichenebene herauszeigt. Das Elektron hat ${phi} Grad seit dem Start zurückgelegt. Der blaue Pfeil v zeigt an der Bahn entlang, der orange Pfeil F steht senkrecht dazu und zeigt zum Mittelpunkt.`} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Winkel seit dem Start =" wert={phi} text={`${phi}°`} min={0} max={330} schritt={30} onChange={setPhi} />
        <p className="erkl-zeile"><RichText text={`Die Richtung von $\\vec{v}$ hat sich seit dem Start um $${phi}^{\\circ}$ gedreht. Der Betrag von $v$ ist gleich geblieben, und $\\vec{F}$ steht senkrecht auf $\\vec{v}$ und zeigt zum Mittelpunkt.`} /></p>
      </div>
    </div>
  );
}

/** Kreisbahn: Spannung und Spulenstrom wählen, Geschwindigkeit, Feld und Radius ablesen */
export function KreisbahnWidget() {
  const [uV, setU] = useState(100);
  const [strom, setStrom] = useState(1.5);
  const bild = useTypstStufe(KREISBAHN, kreisbahnSchluessel(uV, strom));
  const v = geschwindigkeit(uV);
  const B = helmholtzB(strom);
  const r = radiusTheorie(uV, B) * 100;
  return (
    <div className="erkl-widget">
      <TypstBild svg={bild.svg} glyphen={bild.glyphen} label={`Kreisbahn der Elektronen im Glaskolben bei ${uV} Volt Beschleunigungsspannung und ${de(strom, 1)} Ampere Spulenstrom mit einem Radius von ${de(r, 1)} Zentimetern. Gestrichelt zum Vergleich die Bahn bei 100 Volt und 1,5 Ampere.`} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Beschleunigungsspannung $U_{B}$ =" wert={uV} text={`${uV} V`} min={50} max={250} schritt={50} onChange={setU} />
        <ErklaerRegler label="Spulenstrom $I$ =" wert={strom} text={`${de(strom, 1)} A`} min={1.5} max={3} schritt={0.5} onChange={setStrom} />
      </div>
      <ul className="sp-werte erkl-werte">
        <li><span className="sp-bez"><RichText text="Geschwindigkeit aus $e \cdot U_{B} = \frac{1}{2} \cdot m \cdot v^{2}$" /></span><RichText text={`$v = ${zehn(v, 2)}\\,${MS}$`} /></li>
        <li><span className="sp-bez">Feld der Spulen, proportional zu <RichText text="$I$" /></span><RichText text={`$B = ${tex(B * 1000, 2)}\\,\\mathsf{mT}$`} /></li>
        <li><span className="sp-bez"><RichText text="Radius aus $r = \frac{m \cdot v}{e \cdot B}$" /></span><RichText text={`$r = ${tex(r, 2)}\\,\\mathsf{cm}$`} /></li>
      </ul>
    </div>
  );
}

/** r und r² gegen U_B bei festem Spulenstrom (1,5 A): Wurzelkurve und Ursprungsgerade */
export function SpannungWidget() {
  const [uV, setU] = useState(100);
  const bild = useTypstStufe(SPANNUNG, String(uV));
  const B = helmholtzB(1.5);
  const v = geschwindigkeit(uV);
  const r = radiusTheorie(uV, B) * 100;
  return (
    <div className="erkl-widget">
      <TypstBild svg={bild.svg} glyphen={bild.glyphen} label={`Zwei Diagramme bei 1,5 Ampere Spulenstrom. Links der Radius gegen die Beschleunigungsspannung: eine Wurzelkurve. Rechts das Quadrat des Radius gegen die Beschleunigungsspannung: eine Ursprungsgerade. Markiert ist der Punkt bei ${uV} Volt, dort ist der Radius ${de(r, 1)} Zentimeter und sein Quadrat ${de(r * r, 1)} Quadratzentimeter.`} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Beschleunigungsspannung $U_{B}$ =" wert={uV} text={`${uV} V`} min={25} max={300} schritt={25} onChange={setU} />
      </div>
      <ul className="sp-werte erkl-werte">
        <li><span className="sp-bez">Geschwindigkeit</span><RichText text={`$v = ${zehn(v, 2)}\\,${MS}$`} /></li>
        <li><span className="sp-bez">Radius</span><RichText text={`$r = ${tex(r, 2)}\\,\\mathsf{cm}$`} /></li>
        <li><span className="sp-bez">Verhältnis, bei jeder Spannung gleich</span><RichText text={`$\\frac{r^{2}}{U_{B}} = ${tex((r * r) / uV, 4)}\\,\\frac{\\mathsf{cm^{2}}}{\\mathsf{V}}$`} /></li>
      </ul>
    </div>
  );
}

/** Helmholtzspulen und Kolben im homogenen Feld (Seitenansicht) */
export function SpulenBild() {
  return (
    <TypstBild svg={helmholtz} label="Zwei gleiche Spulen als schräg gesehene Ringe mit dem Radius R, im Abstand R voneinander. Zwischen ihnen liegt der Glaskolben. Fünf gleich dichte, parallele Feldlinien laufen von einer Spule zur anderen durch den Kolben, das Feld ist dort fast homogen." />
  );
}

/** Radius an der Skala ablesen: Überblick und Lupe mit Millimeterteilung */
export function RadiusBild() {
  return (
    <TypstBild svg={radius} label="Links der Kreis des Strahls mit der senkrechten Skala von 0 bis 9 Zentimetern hinter dem Strahl, die Null liegt an der Kanone. Der Strahl berührt die Skala oben bei 6,8 Zentimetern, das ist der Durchmesser d. Der Radius r geht vom Mittelpunkt zur Seite. Rechts die Lupe mit der Millimeterteilung zwischen 5,5 und 7,5 Zentimetern, der Strahl liegt bei 6,8 Zentimetern. Daraus folgt r gleich 3,4 Zentimeter." />
  );
}

/** e/m aus einem Messpunkt: Spannung und Strom wählen, r auf 1 mm gerundet ablesen und e/m berechnen */
export function EmWidget() {
  const [uV, setU] = useState(180);
  const [strom, setStrom] = useState(1.6);
  const B = helmholtzB(strom);
  const rExakt = radiusTheorie(uV, B) * 100;
  const rLies = Math.round(rExakt * 10) / 10;
  const em = (2 * uV) / ((rLies / 100) ** 2 * B * B);
  const abw = (em / EM_LITERATUR - 1) * 100;
  const klein = rLies < 3;
  return (
    <div className="erkl-widget">
      <div className="erkl-bedienung">
        <ErklaerRegler label="Beschleunigungsspannung $U_{B}$ =" wert={uV} text={`${uV} V`} min={100} max={300} schritt={20} onChange={setU} />
        <ErklaerRegler label="Spulenstrom $I$ =" wert={strom} text={`${de(strom, 1)} A`} min={1.2} max={2.4} schritt={0.2} onChange={setStrom} />
      </div>
      <p className="erkl-zeile"><RichText text={`Das Feld ist $B = ${tex(B * 1000, 2)}\\,\\mathsf{mT}$. Du liest den Radius an der Skala auf $1\\,\\mathsf{mm}$ genau ab: $r = ${tex(rLies, 1)}\\,\\mathsf{cm}$.`} /></p>
      <div className="erkl-rechnung">
        <MathView tex={`\\frac{e}{m} = \\frac{2 \\cdot U_{B}}{r^{2} \\cdot B^{2}} = \\frac{2 \\cdot ${uV}\\,\\mathsf{V}}{(${tex(rLies / 100, 3)}\\,\\mathsf{m})^{2} \\cdot (${tex(B * 1000, 2)}\\,\\mathsf{mT})^{2}}`} align="left" />
        <MathView tex={`\\frac{e}{m} = ${zehn(em, 2)}\\,\\frac{\\mathsf{C}}{\\mathsf{kg}}`} align="left" />
      </div>
      <p className="erkl-zeile"><RichText text={`Der Literaturwert ist $1{,}76 \\cdot 10^{11}\\,\\frac{\\mathsf{C}}{\\mathsf{kg}}$. Dein Wert liegt um ${de(Math.abs(abw), 1)} % ${abw >= 0 ? "darüber" : "darunter"}.${klein ? " Bei einem so kleinen Kreis macht die Rundung auf 1 mm relativ viel aus." : ""}`} /></p>
    </div>
  );
}
