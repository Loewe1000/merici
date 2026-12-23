// Bilder und kleine Widgets für die Erklär-Level des Interferenzkurses (Register: src/sim/erklaer/register.ts). Jedes hat seinen eigenen Zustand und
// eigene Regler, kennt kein three.js und rechnet mit physik.ts bzw. den Stufen-Dateien in typst/. Die Zeichnungen sind Typst-Abbildungen (typst/, svg/).
import { useState } from "react";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { RichText } from "../../ui/content/richText";
import huygens from "./svg/huygens.svg?raw";
import { TypstBild, useTypstStufe, type TypstStufen } from "@schule/kern/src/ui/TypstBild";
import { ErklaerRegler } from "../erklaer/Regler";
import { K, BLENDEN, SCHEIBE } from "./physik";
import { spektralRgb } from "../kern/welle";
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

/** CSS-Farbe zu einer Wellenlänge in nm */
const css = (nm: number): string => `rgb(${spektralRgb(nm * 1e-9).map((v) => Math.round(v * 255)).join(",")})`;
const C0 = 299_792_458;

/** Elektromagnetisches Spektrum (logarithmisch nach der Wellenlänge) mit dem sichtbaren Ausschnitt */
export function SpektrumWidget() {
  const [nm, setNm] = useState(550);
  // Grenzen als Zehnerexponent der Wellenlänge in m (gerundete Richtwerte)
  const bereiche: [string, number, number][] = [["Gamma", -13, -11], ["Röntgen", -11, -8], ["UV", -8, -6.4], ["", -6.4, -6.15], ["Infrarot", -6.15, -3], ["Mikrowellen", -3, -0.5], ["Funk", -0.5, 3]];
  const x = (e: number) => 10 + ((e + 13) / 16) * 580;
  const xs = (w: number) => 10 + ((w - 400) / 300) * 580;
  const f = C0 / (nm * 1e-9) / 1e12;
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 600 190" width="100%" role="img" aria-label={`Elektromagnetisches Spektrum von Gammastrahlung bis Funk, darin ein schmaler sichtbarer Bereich. Gewählt: ${nm} Nanometer.`} fill="currentColor" fontSize="14">
        {bereiche.map(([name, a, b], i) => (
          <g key={i}>
            <rect x={x(a)} y={24} width={x(b) - x(a)} height={28} fill={name ? "currentColor" : css(550)} opacity={name ? (i % 2 ? 0.08 : 0.18) : 1} />
            {name && <text x={(x(a) + x(b)) / 2} y={43} textAnchor="middle">{name}</text>}
          </g>
        ))}
        <text x={10} y={16}>kurze Wellen</text>
        <text x={590} y={16} textAnchor="end">lange Wellen</text>
        <path d={`M ${x(-6.4)} 52 L 10 100 M ${x(-6.15)} 52 L 590 100`} stroke="currentColor" opacity={0.4} fill="none" />
        {Array.from({ length: 60 }, (_, i) => <rect key={i} x={10 + i * (580 / 60)} y={100} width={580 / 60 + 0.5} height={40} fill={css(402 + i * 5)} />)}
        <path d={`M ${xs(nm)} 94 V 148`} stroke="currentColor" strokeWidth={3} />
        {[400, 500, 600, 700].map((w) => <text key={w} x={xs(w)} y={166} textAnchor={w === 400 ? "start" : w === 700 ? "end" : "middle"}>{w} nm</text>)}
        <text x={300} y={186} textAnchor="middle">sichtbares Licht</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Wellenlänge $\lambda$ =" wert={nm} text={`${nm} nm`} min={400} max={700} schritt={10} onChange={setNm} />
        <p className="erkl-zeile"><RichText text={`Frequenz: $f = \\frac{c}{\\lambda} \\approx ${de(f, 0)}\\,\\mathsf{THz}$ (ein Terahertz sind $10^{12}\\,\\mathsf{Hz}$).`} /></p>
      </div>
    </div>
  );
}

/** Einzelspalt: acht Elementarwellen im Spalt, gleich gefärbte Strahlen bilden Paare aus oberer und unterer Hälfte */
export function EinzelspaltWidget() {
  const [z, setZ] = useState(5);
  const dsl = z / 10;
  // gezeichneter Winkel stark vergrößert: b entspricht 4 Wellenlängen
  const w = Math.asin(dsl / 4);
  const b = 160, x0 = 90, y0 = 50, L = 220;
  const farben = ["#d1495b", "#2e7dd1", "#2a9d5c", "#b7791f"];
  const yi = (i: number) => y0 + (i + 0.5) * (b / 8);
  // Lot vom Anfang des oberen Randstrahls auf den unteren: Das Stück davor läuft der untere Strahl mehr
  const t = (yi(7) - yi(0)) * Math.sin(w);
  const qx = x0 + t * Math.cos(w), qy = yi(7) - t * Math.sin(w);
  const status = z === 0 ? "Gangunterschied null: Alle Wellen kommen im Gleichtakt an. Hauptmaximum."
    : z === 10 ? "Randstrahlen um λ versetzt: Jedes Paar ist um λ/2 versetzt und löscht sich aus. Erstes Minimum."
      : z === 20 ? "Randstrahlen um 2 λ versetzt: Teile den Spalt in vier Viertel, benachbarte löschen sich aus. Zweites Minimum."
        : `Randstrahlen um ${de(dsl, 1)} λ versetzt: Die Wellen löschen sich nur teilweise aus.`;
  return (
    <div className="erkl-widget">
      <svg viewBox="0 -50 460 310" width="100%" role="img" aria-label={`Einzelspalt mit acht parallelen Strahlen. Gangunterschied der Randstrahlen ${de(dsl, 1)} Wellenlängen.`} fill="currentColor" fontSize="15">
        <rect x={x0 - 8} y={10} width={8} height={y0 - 10} />
        <rect x={x0 - 8} y={y0 + b} width={8} height={40} />
        <path d={`M ${x0 - 30} ${y0} V ${y0 + b}`} stroke="currentColor" />
        <text x={x0 - 46} y={y0 + b / 2 + 5} fontStyle="italic">b</text>
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M ${x0} ${yi(i)} l ${L * Math.cos(w)} ${-L * Math.sin(w)}`} stroke={farben[i % 4]} strokeWidth={2.5} fill="none" />)}
        {z > 0 && <>
          <path d={`M ${x0} ${yi(0)} L ${qx} ${qy}`} stroke="currentColor" strokeDasharray="4 4" fill="none" />
          <path d={`M ${x0} ${yi(7)} L ${qx} ${qy}`} stroke="currentColor" strokeWidth={7} opacity={0.75} />
          <text x={qx + 4} y={qy + 24}>Δs = {de(dsl, 1)} λ</text>
        </>}
        <text x={320} y={250}>zum fernen Schirm</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="$b \cdot \sin(\alpha)$ =" wert={z} text={`${de(dsl, 1)} λ`} min={0} max={20} schritt={1} onChange={setZ} />
        <p className={"erkl-status erkl-status-fest" + (z === 10 || z === 20 ? " ja" : "")} role="status" aria-live="polite">{status}</p>
      </div>
    </div>
  );
}

/** Reflexionsgitter: Richtungen der zurücklaufenden Maxima für CD oder DVD */
export function ScheibeWidget() {
  const [dvd, setDvd] = useState(false);
  const [nm, setNm] = useState(532);
  const g = dvd ? 0.74e-6 : SCHEIBE.g;
  const ordnungen: number[] = [];
  for (let k = 0; (k * nm * 1e-9) / g < 1; k++) ordnungen.push(k);
  const cx = 300, cy = 180, L = 150;
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 600 215" width="100%" role="img" aria-label={`Laser trifft senkrecht auf eine ${dvd ? "DVD" : "CD"}. Je Seite ${ordnungen.length - 1} Maxima.`} fill="currentColor" fontSize="14">
        <path d={`M ${cx} 8 V ${cy}`} stroke={css(nm)} strokeWidth={5} />
        <text x={cx + 10} y={18}>Laser</text>
        {ordnungen.flatMap((k) => (k === 0 ? [0] : [-1, 1]).map((s) => {
          const w = Math.asin((k * nm * 1e-9) / g) * (s || 1);
          const x = cx + L * Math.sin(w), y = cy - L * Math.cos(w);
          return (
            <g key={`${k}${s}`}>
              {k > 0 && <path d={`M ${cx} ${cy} L ${x} ${y}`} stroke={css(nm)} strokeWidth={2.5} />}
              {k > 0 && <text x={x + (s > 0 ? 6 : -6)} y={y} textAnchor={s > 0 ? "start" : "end"}>{`k = ${k}: ${de((Math.abs(w) * 180) / Math.PI, 0)}°`}</text>}
            </g>
          );
        }))}
        <rect x={120} y={cy} width={360} height={10} opacity={0.35} />
        {Array.from({ length: dvd ? 36 : 17 }, (_, i) => <rect key={i} x={122 + i * (dvd ? 10 : 21.6)} y={cy} width={3} height={10} />)}
        <text x={300} y={208} textAnchor="middle">{dvd ? "DVD: enge Spuren" : "CD: weite Spuren"}</text>
      </svg>
      <div className="sp-knoepfe" role="group" aria-label="Scheibe wählen">
        {[false, true].map((x) => <button key={String(x)} type="button" className={"sp-knopf" + (dvd === x ? " gewaehlt" : "")} aria-pressed={dvd === x} onClick={() => setDvd(x)}>{x ? "DVD" : "CD"}</button>)}
      </div>
      <ErklaerRegler label="Wellenlänge $\lambda$ =" wert={nm} text={`${nm} nm`} min={405} max={685} schritt={1} onChange={setNm} />
    </div>
  );
}

/** Subjektive Methode: Maßstab an der Lampe, farbige Bilder, wie man sie durch das Gitter sieht */
export function SubjektivWidget() {
  const [az, setAz] = useState(10);
  const [linien, setLinien] = useState(300);
  const a = az / 10;
  const g = 1e-3 / linien;
  const x = (cm: number) => 300 + cm * 4;
  const lage = (nm: number) => { const s = (nm * 1e-9) / g; return a * Math.tan(Math.asin(s)) * 100; };
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 600 110" width="100%" role="img" aria-label={`Blick durch ein Gitter mit ${linien} Linien je Millimeter auf eine Lampe im Abstand ${de(a, 1)} Meter. Links und rechts der Lampe farbige Bilder am Maßstab.`} fill="currentColor" fontSize="12">
        <rect x={0} y={0} width={600} height={70} fill="#0b0f18" />
        <rect x={x(0) - 3} y={10} width={6} height={50} fill="#fff" />
        {[-1, 1].flatMap((s) => [436, 546, 615].map((nm) => (Math.abs(lage(nm)) <= 72 ? <rect key={`${s}-${nm}`} x={x(s * lage(nm)) - 2} y={14} width={4} height={42} fill={css(nm)} /> : null)))}
        <path d="M 12 72 H 588" stroke="currentColor" />
        {Array.from({ length: 145 }, (_, i) => i - 72).map((cm) => <path key={cm} d={`M ${x(cm)} 72 v ${cm % 10 === 0 ? 12 : cm % 5 === 0 ? 8 : 4}`} stroke="currentColor" />)}
        {[-70, -60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60, 70].map((cm) => <text key={cm} x={x(cm)} y={97} textAnchor="middle">{Math.abs(cm)}</text>)}
        <text x={588} y={109} textAnchor="end">cm</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Abstand $a$ =" wert={az} text={`${de(a, 1)} m`} min={5} max={20} schritt={5} onChange={setAz} />
        <div className="sp-knoepfe" role="group" aria-label="Gitter wählen">
          {[300, 600].map((l) => <button key={l} type="button" className={"sp-knopf" + (linien === l ? " gewaehlt" : "")} aria-pressed={linien === l} onClick={() => setLinien(l)}>{l} Linien je mm</button>)}
        </div>
        <p className="erkl-zeile">Die Lampe enthält drei Farben: Violettblau, Grün und Orange.</p>
      </div>
    </div>
  );
}

/** Skizze zum Weißlichtversuch: Lampe, Spalt, Linse, Gitter, Schirm mit je einer Aufgabe */
export function WeisslichtAufbauBild() {
  return (
    <svg viewBox="0 0 600 190" width="100%" role="img" aria-label="Skizze von links nach rechts: Lampe mit Kondensor, schmaler Spalt, Linse, Gitter, Schirm. Auf dem Schirm in der Mitte ein weißer Streifen, daneben farbige Bänder, innen blau und außen rot." fill="currentColor" fontSize="14">
      <circle cx={46} cy={90} r={18} fill="none" stroke="currentColor" strokeWidth={2} />
      <ellipse cx={86} cy={90} rx={7} ry={28} fill="none" stroke="currentColor" strokeWidth={2} />
      <path d="M 92 68 L 170 90 L 92 112" fill="none" stroke="currentColor" opacity={0.4} />
      <path d="M 170 46 V 86 M 170 94 V 134" stroke="currentColor" strokeWidth={6} />
      <path d="M 170 90 L 300 62 L 530 90 L 300 118 Z" fill="none" stroke="currentColor" opacity={0.4} />
      <ellipse cx={300} cy={90} rx={9} ry={40} fill="none" stroke="currentColor" strokeWidth={2} />
      <path d="M 334 52 V 128" stroke="currentColor" strokeWidth={4} strokeDasharray="4 4" />
      <path d="M 334 90 L 530 42 M 334 90 L 530 138" stroke="currentColor" opacity={0.4} />
      <path d="M 534 20 V 160" stroke="currentColor" strokeWidth={3} />
      <rect x={538} y={84} width={12} height={12} fill="#fff" stroke="currentColor" />
      {[-1, 1].flatMap((v) => [445, 532, 650].map((nm, i) => <rect key={`${v}-${nm}`} x={538} y={90 + v * (34 + i * 9) - 4} width={12} height={9} fill={css(nm)} />))}
      <text x={46} y={160} textAnchor="middle">Lampe</text>
      <text x={46} y={178} textAnchor="middle">mit Kondensor</text>
      <text x={170} y={160} textAnchor="middle">Spalt</text>
      <text x={300} y={160} textAnchor="middle">Linse</text>
      <text x={346} y={40} textAnchor="middle">Gitter</text>
      <text x={534} y={178} textAnchor="middle">Schirm</text>
    </svg>
  );
}
