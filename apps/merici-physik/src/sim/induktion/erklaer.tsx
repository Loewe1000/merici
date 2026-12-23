// Bilder und kleine Widgets für die Erklär-Level des Induktionskurses (Register: src/sim/erklaer/register.ts). Jedes hat seinen eigenen Zustand und eigene Regler,
// kennt kein three.js und rechnet mit den Stufen-Dateien in typst/. Die Zeichnungen sind Typst-Abbildungen (typst/, svg/).
import { useState } from "react";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { RichText } from "../../ui/content/richText";
import { TypstBild, useTypstStufe, type TypstStufen } from "@schule/kern/src/ui/TypstBild";
import { ErklaerRegler } from "../erklaer/Regler";
import ring from "./svg/ring.svg?raw";
import { FLUSS_MAX_MWB, flussMWb } from "./typst/fluss.stufen";
import { LENZ_K_MAX, LENZ_K_MIN, lenzRegel, lenzSchluessel, type LenzFeld } from "./typst/lenz.stufen";
import { einschaltenSchluessel, einschaltenZustand, EINSCHALTEN_R_MAX, EINSCHALTEN_R_MIN, EINSCHALTEN_R_SCHRITT, zeitText } from "./typst/einschalten.stufen";
import { SCHLEIFE_T_MAX, SCHLEIFE_T_MIN, schleifePhase, schleifePhi, schleifeRate } from "./typst/schleife.stufen";
import { spuleL, stromEndwert, tauSpule } from "./physik";
import { de, tex } from "./zahlen";

const FLUSS = import.meta.glob("./svg/fluss/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const SCHLEIFE = import.meta.glob("./svg/schleife/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const LENZ = import.meta.glob("./svg/lenz/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const EINSCHALTEN = import.meta.glob("./svg/einschalten/*.svg", { query: "?raw", import: "default" }) as TypstStufen;


/** Fluss durch eine Schleife: Winkel zwischen Feld und Flächennormale einstellen, wirksame Fläche und Φ(α) ablesen */
export function FlussWidget() {
  const [alpha, setAlpha] = useState(40);
  const bild = useTypstStufe(FLUSS, String(alpha));
  const phi = flussMWb(alpha);
  const c = Math.cos((alpha * Math.PI) / 180);
  const satz = alpha === 0
    ? "Die Fläche steht senkrecht zu den Feldlinien, die Normale zeigt entlang des Feldes. Der Fluss ist am größten."
    : alpha < 90
      ? "Die Schleife steht schräg. Nur der Teil der Fläche zählt, der senkrecht zum Feld steht, das ist der Schatten im Bild."
      : alpha === 90
        ? "Die Feldlinien laufen an der Fläche entlang, keine Feldlinie tritt hindurch. Der Fluss ist null."
        : alpha < 180
          ? "Das Feld tritt jetzt von der anderen Seite durch die Fläche. Der Fluss ist negativ."
          : "Die Fläche steht wieder senkrecht zum Feld, aber das Feld tritt von der anderen Seite durch. Der Fluss hat den größten Betrag, aber ein negatives Vorzeichen.";
  return (
    <div className="erkl-widget">
      <TypstBild svg={bild.svg} glyphen={bild.glyphen} label={`Leiterschleife von der Seite in einem Magnetfeld, dessen Feldlinien nach rechts zeigen. Die Flächennormale bildet mit dem Feld den Winkel ${alpha} Grad. Der Schatten der Fläche auf einem Schirm senkrecht zum Feld, die wirksame Fläche, ist ${de(Math.abs(c), 2)} mal so groß wie die Fläche. Rechts das Diagramm des Flusses gegen den Winkel: Der Fluss beträgt ${de(phi, 2)} Milliweber.`} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Winkel $\alpha$ zwischen $B$ und Flächennormale $n$ =" wert={alpha} text={`${alpha}°`} min={0} max={180} schritt={10} onChange={setAlpha} />
        <div className="erkl-rechnung">
          <MathView tex={`\\Phi = B \\cdot A \\cdot \\cos(\\alpha) = ${tex(0.5, 1)}\\,\\mathsf{T} \\cdot 24 \\cdot 10^{-4}\\,\\mathsf{m^{2}} \\cdot \\cos(${alpha}^{\\circ}) = ${tex(phi, 2)}\\,\\mathsf{mWb}`} align="left" />
        </div>
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">{satz} Größter Fluss hier: {de(FLUSS_MAX_MWB, 1)} mWb.</p>
      </div>
    </div>
  );
}

/** Leiterschleife fährt durch ein Feld: Zeit einstellen, Fluss und Spannung ablesen, Windungszahl wählen */
export function SchleifeWidget() {
  const [t, setT] = useState(1.1);
  const [n, setN] = useState(4);
  const bild = useTypstStufe(SCHLEIFE, t.toFixed(1));
  const phase = schleifePhase(t);
  const phi = schleifePhi(t);
  const rate = schleifeRate(t);
  const u = -n * rate;
  const satz = phase === "vor" || phase === "nach"
    ? "Die Schleife ist außerhalb des Feldes. Der Fluss ist null und ändert sich nicht."
    : phase === "ein"
      ? "Die Schleife taucht ein. Die Fläche im Feld wächst gleichmäßig, also steigt der Fluss gleichmäßig."
      : phase === "drin"
        ? "Die Schleife liegt ganz im Feld. Der Fluss ist groß, aber er ändert sich nicht."
        : "Die Schleife verlässt das Feld. Die Fläche im Feld schrumpft gleichmäßig, also sinkt der Fluss gleichmäßig.";
  const rateTex = `${tex(rate, 1)}\\,\\mathsf{\\frac{mWb}{s}}`;
  return (
    <div className="erkl-widget">
      <TypstBild svg={bild.svg} glyphen={bild.glyphen} label={`Aufsicht: Eine rechteckige Leiterschleife fährt nach rechts in ein Magnetfeld, das in die Zeichenebene hineinzeigt. Zur Zeit ${de(t, 1)} Sekunden beträgt der Fluss durch eine Windung ${de(phi, 2)} Milliweber und die Induktionsspannung für eine Windung ${de(-rate, 1)} Millivolt. Darunter die Diagramme von Fluss und Spannung gegen die Zeit: Der Fluss steigt, bleibt konstant und sinkt, die Spannung ist erst negativ, dann null, dann positiv.`} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Zeit $t$ =" wert={t} text={`${de(t, 1)} s`} min={SCHLEIFE_T_MIN} max={SCHLEIFE_T_MAX} schritt={0.2} onChange={(v) => setT(Math.round(v * 10) / 10)} />
        <p className="erkl-zeile">Die Diagramme gelten für eine Windung. Die Windungszahl wirkt auf die Rechnung darunter:</p>
        <div className="sp-knoepfe" role="group" aria-label="Windungszahl der Schleife">
          {[1, 2, 4, 8].map((k) => (
            <button key={k} type="button" className={"sp-knopf" + (n === k ? " gewaehlt" : "")} aria-pressed={n === k} onClick={() => setN(k)}>{k} {k === 1 ? "Windung" : "Windungen"}</button>
          ))}
        </div>
        <div className="erkl-rechnung">
          <MathView tex={`U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t} = -${n} \\cdot (${rateTex}) = ${tex(u, 1)}\\,\\mathsf{mV}`} align="left" />
        </div>
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">{satz} Fluss durch eine Windung: {de(phi, 2)} mWb. Das Diagramm zeigt die Spannung für eine Windung, bei {n} Windungen ist sie {n}-mal so groß.</p>
      </div>
    </div>
  );
}

const K_TEXT: Record<number, string> = { [-3]: "schnell schwächer", [-2]: "schwächer", [-1]: "langsam schwächer", 0: "konstant", 1: "langsam stärker", 2: "stärker", 3: "schnell stärker" };

/** Lenzsche Regel an einer Schleife: Richtung und Änderung des Feldes wählen, Gegenfeld und Stromrichtung sehen */
export function LenzWidget() {
  const [feld, setFeld] = useState<LenzFeld>("ein");
  const [k, setK] = useState(2);
  const bild = useTypstStufe(LENZ, lenzSchluessel(feld, k));
  const r = lenzRegel(feld, k);
  const feldText = feld === "ein" ? "hinein" : "heraus";
  const strom = r.strom === "gegenUhr" ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn";
  const satz = k === 0
    ? "Der Fluss ist konstant. Es wird keine Spannung induziert und es fließt kein Strom, auch wenn das Feld stark ist."
    : k > 0
      ? `Das Feld wird stärker, der Fluss wächst. Der Induktionsstrom wirkt dem entgegen: Sein Gegenfeld zeigt ${r.gegenfeld}, also entgegengesetzt zu $B$. Nach der Rechte-Hand-Regel fließt der Strom ${strom}.`
      : `Das Feld wird schwächer, der Fluss sinkt. Der Induktionsstrom wirkt dem entgegen: Sein Gegenfeld zeigt ${r.gegenfeld}, also in dieselbe Richtung wie $B$ und stützt den Fluss. Nach der Rechte-Hand-Regel fließt der Strom ${strom}.`;
  return (
    <div className="erkl-widget">
      <TypstBild svg={bild.svg} glyphen={bild.glyphen} label={`Aufsicht auf eine quadratische Leiterschleife in einem Magnetfeld, das ${feldText} zeigt. ${K_TEXT[k]}. ${k === 0 ? "Es fließt kein Induktionsstrom." : `Der Induktionsstrom fließt ${strom}, sein Gegenfeld in der Mitte der Schleife zeigt ${r.gegenfeld}.`} Links ein kleines Diagramm, in dem der Betrag des Flusses ${k > 0 ? "wächst" : k < 0 ? "sinkt" : "konstant bleibt"}.`} />
      <div className="erkl-bedienung">
        <div className="sp-knoepfe" role="group" aria-label="Richtung des Magnetfeldes">
          <button type="button" className={"sp-knopf" + (feld === "ein" ? " gewaehlt" : "")} aria-pressed={feld === "ein"} onClick={() => setFeld("ein")}>Feld zeigt hinein</button>
          <button type="button" className={"sp-knopf" + (feld === "aus" ? " gewaehlt" : "")} aria-pressed={feld === "aus"} onClick={() => setFeld("aus")}>Feld zeigt heraus</button>
        </div>
        <ErklaerRegler label="Das Feld $B$ wird:" wert={k} text={K_TEXT[k]!} min={LENZ_K_MIN} max={LENZ_K_MAX} schritt={1} onChange={setK} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite"><RichText text={satz} /></p>
      </div>
    </div>
  );
}

/** Thomson-Ring beim Einschalten (statisch, aus Typst): Spulenstrom, Ringstrom, Gegenfeld und Kraft */
export function RingBild() {
  return (
    <TypstBild svg={ring} label="Schnitt durch den Thomson-Ring, nicht maßstäblich: Eine Spule mit Eisenkern, darüber ein geschlossener Ring. Im Querschnitt kommt der Spulenstrom links aus der Zeichenebene heraus und geht rechts hinein, das Feld im Kern zeigt nach oben und wächst. Im Ring fließt der Induktionsstrom gegensinnig, links hinein und rechts heraus, sein Gegenfeld zeigt nach unten. Gegensinnige Ströme stoßen sich ab, deshalb wirkt auf den Ring eine Kraft nach oben." />
  );
}

/** Einschalten einer Spule: Widerstand und Eisenkern wählen, Strom und Gegenspannung ansehen, τ = L / R rechnen */
export function EinschaltenWidget() {
  const [R, setR] = useState(10);
  const [kern, setKern] = useState(true);
  const bild = useTypstStufe(EINSCHALTEN, einschaltenSchluessel(R, kern));
  const z = einschaltenZustand(R, kern);
  const L = spuleL(z);
  const tauMs = tauSpule(z) * 1000;
  const iMA = stromEndwert(z) * 1000;
  const rechnung = [
    `L = ${tex(L, L >= 0.1 ? 2 : 3)}\\,\\mathsf{H}`,
    `\\tau = \\frac{L}{R} = \\frac{${tex(L, L >= 0.1 ? 2 : 3)}\\,\\mathsf{H}}{${R}\\,\\mathsf{\\Omega}} = ${zeitText(tauMs).replace(",", "{,}")}\\,\\mathsf{ms}`,
    `I_{\\infty} = \\frac{U_{0}}{R} = \\frac{6\\,\\mathsf{V}}{${R}\\,\\mathsf{\\Omega}} = ${Math.round(iMA)}\\,\\mathsf{mA}`,
  ];
  return (
    <div className="erkl-widget">
      <TypstBild svg={bild.svg} glyphen={bild.glyphen} label={`Einschalten einer Spule mit 2000 Windungen an 6 Volt, ${kern ? "mit" : "ohne"} Eisenkern, Gesamtwiderstand ${R} Ohm. Oben der Strom gegen die Zeit: Er steigt nach einer e-Funktion auf den Endwert von ${Math.round(iMA)} Milliampere, die Zeitkonstante beträgt ${de(tauMs, tauMs >= 10 ? 0 : 2)} Millisekunden. Unten die Induktionsspannung der Spule: Sie beginnt bei minus 6 Volt und geht gegen null.`} />
      <div className="erkl-bedienung">
        <div className="sp-knoepfe" role="group" aria-label="Eisenkern">
          <button type="button" className={"sp-knopf" + (!kern ? " gewaehlt" : "")} aria-pressed={!kern} onClick={() => setKern(false)}>ohne Eisenkern</button>
          <button type="button" className={"sp-knopf" + (kern ? " gewaehlt" : "")} aria-pressed={kern} onClick={() => setKern(true)}>mit Eisenkern</button>
        </div>
        <ErklaerRegler label="Gesamtwiderstand $R$ =" wert={R} text={`${R} Ω`} min={EINSCHALTEN_R_MIN} max={EINSCHALTEN_R_MAX} schritt={EINSCHALTEN_R_SCHRITT} onChange={setR} />
        <p className="erkl-zeile">Rechnung für diese Einstellung:</p>
        <div className="erkl-rechnung">
          {rechnung.map((t) => <MathView key={t} tex={t} align="left" />)}
        </div>
        <p className="erkl-status" role="status" aria-live="polite">Nach der Zeit <RichText text="$\tau$" /> hat der Strom 63 % seines Endwerts erreicht (Punkt im Bild). Der Endwert hängt nur von <RichText text="$R$" /> ab, die Zeitkonstante von <RichText text="$L$" /> und <RichText text="$R$" />.{!kern && " Ohne Eisenkern geht alles so schnell, dass die Zeitachse nur bis 10 ms reicht."}</p>
      </div>
    </div>
  );
}
