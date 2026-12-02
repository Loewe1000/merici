// Bilder und kleine Widgets für die Erklär-Level des Interferenzkurses (Register: src/sim/erklaer/register.ts). Jedes hat seinen eigenen Zustand und
// eigene Regler, kennt kein three.js und rechnet mit physik.ts bzw. den Stufen-Dateien in typst/. Die Zeichnungen sind Typst-Abbildungen (typst/, svg/).
import { useState } from "react";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { RichText } from "../../ui/content/richText";
import huygens from "./svg/huygens.svg?raw";
import { TypstBild, useTypstStufe, type TypstStufen } from "@schule/kern/src/ui/TypstBild";
import { ErklaerRegler } from "../erklaer/Regler";
import { K, BLENDEN } from "./physik";
import { GANG_G_IN_LAMBDA, GANG_MAX, GANG_MIN, gangInLambda, maximumOrdnung, minimumOrdnung } from "./typst/gang.stufen";
import { GITTER_N, type GitterN } from "./typst/gitter.stufen";
import { SCHIRM_MAX, SCHIRM_MIN, kleinwinkelAbweichung } from "./typst/schirm.stufen";
import { phasenwinkelGrad, ZEIGER_MAX_ZEHNTEL, zeigerIntensitaet, zeigerSumme } from "./typst/zeiger.stufen";

const RAD = Math.PI / 180;
/** Zahl mit deutschem Komma und echtem Minuszeichen */
const de = (v: number, stellen: number): string => v.toFixed(stellen).replace(".", ",").replace("-", "−");
/** wie `de`, aber für TeX (Komma in geschweifter Klammer) */
const tex = (v: number, stellen: number): string => de(v, stellen).replace(",", "{,}");

const GANG = import.meta.glob("./svg/gang/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const GITTER = import.meta.glob("./svg/gitter/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const SCHIRM = import.meta.glob("./svg/schirm/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const ZEIGER = import.meta.glob("./svg/zeiger/*.svg", { query: "?raw", import: "default" }) as TypstStufen;

/** Elementarwellen am Doppelspalt (statisch, aus Typst): Kreiswellen von beiden Spalten, Richtungen der Maxima */
export function HuygensBild() {
  return (
    <TypstBild svg={huygens} label="Zwei Spalte in einer Blende. Von jedem Spalt laufen Kreiswellen nach rechts, blau vom oberen, grün vom unteren Spalt. Die Bögen sind Wellenberge im Abstand einer Wellenlänge. Dort, wo sich Berge beider Wellen treffen, liegen die Maxima. Fünf gestrichelte Linien zeigen ihre Richtungen: waagerecht das Maximum 0. Ordnung, darüber und darunter die Maxima 1. und 2. Ordnung. Der Spaltabstand g ist links eingezeichnet." />
  );
}

/** Gangunterschied am Doppelspalt: Regler für α, Dreieck mit Δs = g · sin(α) und die beiden Wellen mit ihrer Summe */
export function GangWidget() {
  const [alpha, setAlpha] = useState(10);
  const dsl = gangInLambda(alpha);
  const kMax = maximumOrdnung(dsl);
  const kMin = minimumOrdnung(dsl);
  const bild = useTypstStufe(GANG, String(alpha));
  const rechnung = `\\Delta s = g \\cdot \\sin(\\alpha) = ${GANG_G_IN_LAMBDA}\\,\\lambda \\cdot \\sin(${alpha}^{\\circ}) = ${tex(dsl, 2)}\\,\\lambda`;
  const status = kMax >= 0
    ? (kMax === 0
      ? "Gangunterschied null: Die Wellen schwingen im Gleichtakt, Berg trifft auf Berg. Das ist das Maximum 0. Ordnung in der Mitte."
      : `Gangunterschied etwa ${kMax} λ: Berg trifft auf Berg, die Wellen verstärken sich. Das ist das Maximum ${kMax}. Ordnung.`)
    : kMin >= 0
      ? `Gangunterschied etwa ${de(kMin + 0.5, 1)} λ: Berg trifft auf Tal, die Wellen löschen sich fast aus. Das ist ein Minimum, ${kMin === 0 ? "das erste neben der Mitte" : `das ${kMin + 1}. neben der Mitte`}.`
      : `Gangunterschied ${de(dsl, 2)} λ: Das ist weder ein ganzes noch ein halbes Vielfaches von λ. Die Wellen verstärken sich nur teilweise, die Helligkeit liegt zwischen Minimum und Maximum.`;
  return (
    <div className="erkl-widget">
      <TypstBild
        svg={bild.svg}
        glyphen={bild.glyphen}
        label={`Doppelspalt mit zwei parallelen Strahlen unter dem Winkel ${alpha} Grad. Der Strahl vom unteren Spalt läuft das Stück Delta s länger, das ist ${de(dsl, 2)} Wellenlängen. Rechts die Wellen von Spalt 1 und Spalt 2 und ihre Summe: ${kMax >= 0 ? "die Summe ist am größten, die Wellen verstärken sich" : kMin >= 0 ? "die Summe ist fast null, die Wellen löschen sich aus" : "die Summe ist mittelgroß"}.`}
      />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Winkel $\alpha$ zur Mittellinie =" wert={alpha} text={`${alpha}°`} min={GANG_MIN} max={GANG_MAX} schritt={1} onChange={setAlpha} />
        <div className="erkl-rechnung"><MathView tex={rechnung} align="left" /></div>
        <p className={"erkl-status erkl-status-fest" + (kMax >= 0 ? " ja" : "")} role="status" aria-live="polite">{status}</p>
      </div>
    </div>
  );
}

/** Intensität bei N Spalten: Spaltzahl wählen, Kurve über dem Gangunterschied, Helligkeit des Hauptmaximums */
export function GitterWidget() {
  const [n, setN] = useState<GitterN>(2);
  const bild = useTypstStufe(GITTER, String(n));
  return (
    <div className="erkl-widget">
      <TypstBild
        svg={bild.svg}
        glyphen={bild.glyphen}
        label={`Helligkeit hinter ${n} sehr schmalen Spalten, aufgetragen über dem Gangunterschied benachbarter Spalte. Die Hauptmaxima liegen bei null und plus minus einer Wellenlänge, ihre Höhe ist auf 1 gesetzt. ${n === 2 ? "Beim Doppelspalt sind die Maxima breit." : `Die Maxima sind viel schmaler als beim Doppelspalt (gestrichelt), etwa um den Faktor ${de(n / 2, 1)}.`} Ein Hauptmaximum ist ${n * n} mal so hell wie das Licht eines einzelnen Spaltes.`}
      />
      <div className="erkl-bedienung">
        <div className="sp-knoepfe" role="group" aria-label="Zahl der Spalte wählen">
          {GITTER_N.map((x) => (
            <button key={x} type="button" className={"sp-knopf" + (n === x ? " gewaehlt" : "")} aria-pressed={n === x} onClick={() => setN(x)}>{x} Spalte</button>
          ))}
        </div>
        <ul className="sp-werte erkl-werte">
          <li><span className="sp-bez">Breite eines Maximums</span><RichText text={`erstes Minimum bei $\\Delta s = \\frac{\\lambda}{${n}}$ neben dem Maximum`} /></li>
          <li><span className="sp-bez">Zwischen zwei Hauptmaxima</span><RichText text={`${n - 1} ${n - 1 === 1 ? "Minimum" : "Minima"} und ${n - 2} ${n - 2 === 1 ? "Nebenmaximum" : "Nebenmaxima"}`} /></li>
          <li><span className="sp-bez">Höhe eines Hauptmaximums</span><RichText text={`$N^{2} \\cdot I_{1} = ${n * n} \\cdot I_{1}$`} /></li>
        </ul>
      </div>
    </div>
  );
}

/** Winkel und Schirm: Regler für α, Dreieck aus a, d_k und r, Vergleich von α (Bogenmaß), sin(α) und tan(α) */
export function SchirmWidget() {
  const [alpha, setAlpha] = useState(10);
  const bild = useTypstStufe(SCHIRM, String(alpha));
  const w = alpha * RAD;
  const abw = kleinwinkelAbweichung(alpha);
  const gut = abw < 1;
  return (
    <div className="erkl-widget">
      <TypstBild
        svg={bild.svg}
        glyphen={bild.glyphen}
        label={`Seitenansicht: Doppelspalt links, Schirm rechts im Abstand a. Das Maximum liegt im Abstand d k über der Mitte des Schirms, der Strahl dorthin hat die Länge r und schließt mit der Mittellinie den Winkel ${alpha} Grad ein. Der Winkel ist stark vergrößert. ${alpha <= 5 ? "Strahl und Schirmabstand sind fast gleich lang." : "Strahl und Schirmabstand unterscheiden sich sichtbar."}`}
      />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Winkel $\alpha_{k}$ =" wert={alpha} text={`${alpha}°`} min={SCHIRM_MIN} max={SCHIRM_MAX} schritt={1} onChange={setAlpha} />
        <ul className="sp-werte erkl-werte">
          <li><span className="sp-bez">Winkel im Bogenmaß</span><RichText text={`$\\alpha_{k} = ${tex(w, 4)}$`} /></li>
          <li><span className="sp-bez">Sinus</span><RichText text={`$\\sin(\\alpha_{k}) = ${tex(Math.sin(w), 4)}$`} /></li>
          <li><span className="sp-bez">Tangens</span><RichText text={`$\\tan(\\alpha_{k}) = ${tex(Math.tan(w), 4)}$`} /></li>
        </ul>
        <p className={"erkl-status erkl-status-fest" + (gut ? " ja" : "")} role="status" aria-live="polite">
          {gut
            ? `Der Unterschied zwischen sin(α) und tan(α) beträgt nur ${de(abw, 2)} %. Hier darfst du nähern. Beim echten Doppelspalt ist der Winkel noch viel kleiner.`
            : `Der Unterschied zwischen sin(α) und tan(α) beträgt schon ${de(abw, 1)} %. Bei so großem Winkel solltest du nicht mehr nähern.`}
        </p>
      </div>
    </div>
  );
}

/** Zahlen zum Schirm: Schirmabstand und Ordnung wählen, α_k, d_k genau und in der Näherung (rotes Licht, Doppelspalt 0,25 mm) */
export function SchirmZahlenWidget() {
  const [a, setA] = useState(2);
  const [k, setK] = useState<1 | 2 | 3>(1);
  const lam = K.lam.rot;
  const g = BLENDEN[0]!.g;
  const sinA = (k * lam) / g;
  const alpha = Math.asin(sinA);
  const dGenau = a * Math.tan(alpha);
  const dKlein = (k * lam * a) / g;
  const abw = Math.abs(dKlein / dGenau - 1) * 100;
  return (
    <div className="erkl-widget">
      <ErklaerRegler label="Schirmabstand $a$ =" wert={a} text={`${de(a, 1)} m`} min={0.5} max={5} schritt={0.5} onChange={setA} />
      <div className="sp-knoepfe" role="group" aria-label="Ordnung wählen">
        {([1, 2, 3] as const).map((x) => (
          <button key={x} type="button" className={"sp-knopf" + (k === x ? " gewaehlt" : "")} aria-pressed={k === x} onClick={() => setK(x)}>Maximum {x}. Ordnung</button>
        ))}
      </div>
      <ul className="sp-werte erkl-werte">
        <li><span className="sp-bez"><RichText text="Winkel aus $g \cdot \sin(\alpha_{k}) = k \cdot \lambda$" /></span><RichText text={`$\\alpha_{k} = ${tex(alpha / RAD, 3)}^{\\circ}$`} /></li>
        <li><span className="sp-bez">Abstand genau</span><RichText text={`$d_{k} = a \\cdot \\tan(\\alpha_{k}) = ${tex(dGenau * 1000, 2)}\\,\\mathsf{mm}$`} /></li>
        <li><span className="sp-bez">Kleinwinkelnäherung</span><RichText text={`$d_{k} \\approx \\frac{k \\cdot \\lambda \\cdot a}{g} = ${tex(dKlein * 1000, 2)}\\,\\mathsf{mm}$`} /></li>
      </ul>
      <p className="erkl-zeile"><RichText text={`Die Näherung weicht hier um ${abw < 0.001 ? "weniger als 0,001" : de(abw, 3)} % ab. Rotes Licht ($\\lambda = 650\\,\\mathsf{nm}$), Doppelspalt mit $g = 0{,}25\\,\\mathsf{mm}$.`} /></p>
    </div>
  );
}

/** Zeiger am Doppelspalt: Regler für Δs/λ, Zeigerkette mit Summe und Helligkeit I/I_max = cos²(π · Δs/λ) */
export function ZeigerWidget() {
  const [i, setI] = useState(3);
  const dsl = i / 10;
  const bild = useTypstStufe(ZEIGER, String(i));
  const summe = zeigerSumme(dsl) * 2;
  const hell = zeigerIntensitaet(dsl);
  const max = i % 10 === 0;
  const min = i % 10 === 5;
  const status = max
    ? `Gangunterschied ${i === 0 ? "null" : `${i / 10} λ`}: Beide Zeiger zeigen in dieselbe Richtung. Die Summe ist am längsten (2 Zeigerlängen), das Maximum.`
    : min
      ? `Gangunterschied ${de(dsl, 1)} λ: Die Zeiger zeigen entgegengesetzt. Die Summe ist null, das ist ein Minimum.`
      : `Gangunterschied ${de(dsl, 1)} λ: Die Summe ist ${de(summe, 2)} Zeigerlängen lang, die Helligkeit ${de(hell * 100, 0)} % des Maximums.`;
  return (
    <div className="erkl-widget">
      <TypstBild
        svg={bild.svg}
        glyphen={bild.glyphen}
        label={`Zwei gleich lange Zeiger, der zweite um ${phasenwinkelGrad(dsl)} Grad gegen den ersten gedreht (Gangunterschied ${de(dsl, 1)} Wellenlängen), und ihre Summe. Rechts die Helligkeit über dem Gangunterschied mit einer Markierung bei ${de(dsl, 1)} Wellenlängen: ${de(hell * 100, 0)} Prozent des Maximums.`}
      />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Gangunterschied $\Delta s$ =" wert={i} text={`${de(dsl, 1)} λ`} min={0} max={ZEIGER_MAX_ZEHNTEL} schritt={1} onChange={setI} />
        <p className={"erkl-status erkl-status-fest" + (max ? " ja" : "")} role="status" aria-live="polite">{status}</p>
      </div>
    </div>
  );
}
