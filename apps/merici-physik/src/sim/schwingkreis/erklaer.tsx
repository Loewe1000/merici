// Bilder und kleine Widgets für die Erklär-Level des Schwingkreis-Kurses (Register: src/sim/erklaer/register.ts). Jedes hat seinen eigenen Zustand und eigene Regler,
// kennt kein three.js und rechnet mit kern/schaltung.ts. Die Zeichnungen sind Typst-Abbildungen (typst/, svg/); die Stufen stehen in typst/*.stufen.ts.
import { useState } from "react";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { RichText } from "../../ui/content/richText";
import { TypstBild, useTypstStufe, type TypstStufen } from "@schule/kern/src/ui/TypstBild";
import { ErklaerRegler } from "../erklaer/Regler";
import { erzwungen, schwingung } from "../kern/schaltung";
import { Kurvenbild } from "../ui/Kurvenbild";
import { KAPAZITAETEN_UF, SPULEN_MH, VERGLEICH } from "./typst/thomson.stufen";
import { C_F, L_H, R_KRIT, WIDERSTAENDE, rText } from "./typst/daempfung.stufen";
import { de, tex } from "./zahlen";

const PHASEN = import.meta.glob("./svg/phasen/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const KURVEN = import.meta.glob("./svg/kurven/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const THOMSON = import.meta.glob("./svg/thomson/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const DAEMPFUNG = import.meta.glob("./svg/daempfung/*.svg", { query: "?raw", import: "default" }) as TypstStufen;

const ggt = (a: number, b: number): number => (b === 0 ? a : ggt(b, a % b));
/** Zeit t = k/8 · T als TeX (0, \frac{1}{8}, …, T) */
const zeitTex = (k: number): string => {
  if (k === 0) return "t = 0";
  if (k === 8) return "t = T";
  const g = ggt(k, 8);
  return `t = \\frac{${k / g}}{${8 / g}} \\cdot T`;
};
const prozent = (v: number): string => `${Math.round(v * 100)} %`;

/** Eine Periode in acht Schritten: Kondensator, Spule, Strom und Energiebalken. Spannung U = U0·cos(φ), Strom I ~ sin(φ), E_el ~ cos², E_mag ~ sin² */
export function PhasenWidget() {
  const [k, setK] = useState(0);
  const bild = useTypstStufe(PHASEN, String(k));
  const phi = (2 * Math.PI * k) / 8;
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  const eEl = c * c;
  const eMag = s * s;
  const status = [
    "Der Kondensator ist voll geladen, oben positiv. Es fließt noch kein Strom. Die ganze Energie steckt im elektrischen Feld.",
    "Der Kondensator entlädt sich. Der Strom wächst, das Magnetfeld der Spule baut sich auf.",
    "Der Kondensator ist leer, der Strom ist am größten. Die ganze Energie steckt im Magnetfeld der Spule.",
    "Der Strom fließt weiter in dieselbe Richtung und lädt den Kondensator mit umgekehrtem Vorzeichen auf. Das Magnetfeld wird schwächer.",
    "Der Kondensator ist wieder voll geladen, jetzt unten positiv. Der Strom ist null, die ganze Energie steckt wieder im elektrischen Feld.",
    "Der Kondensator entlädt sich wieder, jetzt fließt der Strom in die Gegenrichtung. Das Magnetfeld baut sich mit umgekehrter Richtung auf.",
    "Der Kondensator ist leer, der Strom ist in Gegenrichtung am größten. Die ganze Energie steckt wieder im Magnetfeld.",
    "Der Strom lädt den Kondensator wieder auf, oben positiv. Das Magnetfeld wird schwächer.",
    "Nach einer ganzen Periode ist alles wie am Anfang: Der Kondensator ist voll geladen, oben positiv, und es fließt kein Strom.",
  ][k]!;
  return (
    <div className="erkl-widget">
      <TypstBild
        svg={bild.svg}
        glyphen={bild.glyphen}
        label={`Schwingkreis zum Zeitpunkt ${k} Achtel der Periodendauer. Links der Kondensator mit ${eEl > 0.05 ? "Ladung und elektrischem Feld" : "fast ohne Ladung"}, rechts die Spule mit ${eMag > 0.05 ? "Magnetfeld und Strom" : "fast ohne Strom"}. Rechts drei Balken: Energie im elektrischen Feld ${prozent(eEl)}, im Magnetfeld ${prozent(eMag)}, die Summe bleibt gleich.`}
      />
      <div className="erkl-bedienung">
        <ErklaerRegler label={`Zeit $${zeitTex(k)}$ (von $0$ bis $T$)`} wert={k} text="" ariaText={`${k} Achtel der Periodendauer`} min={0} max={8} schritt={1} onChange={setK} />
        <ul className="sp-werte erkl-werte">
          <li><span className="sp-bez">Spannung am Kondensator</span><RichText text={`$U = ${tex(c, 2)} \\cdot U_{0}$`} /></li>
          <li><span className="sp-bez">Stromstärke (Betrag)</span><RichText text={`$|I| = ${tex(Math.abs(s), 2)} \\cdot I_{0}$`} /></li>
          <li><span className="sp-bez">Energie im elektrischen Feld</span><RichText text={`$E_{\\mathrm{el}} = ${prozent(eEl).replace(" %", "\\,\\%")}$ von $E_{\\mathrm{ges}}$`} /></li>
          <li><span className="sp-bez">Energie im Magnetfeld</span><RichText text={`$E_{\\mathrm{mag}} = ${prozent(eMag).replace(" %", "\\,\\%")}$ von $E_{\\mathrm{ges}}$`} /></li>
        </ul>
        <p className={"erkl-status erkl-status-fest" + (k % 2 === 0 ? " ja" : "")} role="status" aria-live="polite">{status}</p>
      </div>
    </div>
  );
}

/** U(t) und I(t) über zwei Perioden mit Zeitmarke */
export function KurvenWidget() {
  const [k, setK] = useState(2);
  const bild = useTypstStufe(KURVEN, String(k));
  const phi = (2 * Math.PI * k) / 8;
  const u = Math.cos(phi);
  const i = -Math.sin(phi);
  const nahe = (a: number, b: number) => Math.abs(a - b) < 0.02;
  const zahl = (v: number) => (Math.abs(v) < 0.005 ? "0" : tex(v, 2));
  let status: string;
  if (nahe(Math.abs(u), 1)) status = `Die Spannung ist ${u > 0 ? "am größten" : "am kleinsten"}, der Kondensator ist voll geladen. Der Strom ist null und wechselt gleich seine Richtung.`;
  else if (nahe(Math.abs(i), 1)) status = `Die Spannung ist null, der Kondensator ist leer. Der Strom hat ${i > 0 ? "sein Maximum" : "sein Minimum"}: Sein Betrag ist am größten.`;
  else status = "Dazwischen nimmt der Betrag der Spannung ab, wenn der Betrag des Stroms zunimmt, und umgekehrt.";
  const zeit = (k / 8).toFixed(3).replace(/0+$/, "").replace(/\.$/, "").replace(".", "{,}");
  return (
    <div className="erkl-widget">
      <TypstBild
        svg={bild.svg}
        glyphen={bild.glyphen}
        label={`Zwei Kurven über zwei Perioden: oben die Spannung am Kondensator, unten die Stromstärke. Die Stromstärke erreicht ihr Maximum eine Viertelperiode vor dem nächsten Maximum der Spannung. Eine senkrechte Zeitmarke bei t gleich ${de(k / 8, 3)} mal T zeigt die Werte beider Kurven.`}
      />
      <div className="erkl-bedienung">
        <ErklaerRegler label={`Zeitmarke $t = ${zeit} \\cdot T$`} wert={k} text="" ariaText={`${de(k / 8, 3)} Periodendauern`} min={0} max={16} schritt={1} onChange={setK} />
        <ul className="sp-werte erkl-werte">
          <li><span className="sp-bez">Spannung am Kondensator</span><RichText text={`$U = ${zahl(u)} \\cdot U_{0}$`} /></li>
          <li><span className="sp-bez">Stromstärke</span><RichText text={`$I = ${zahl(i)} \\cdot I_{0}$`} /></li>
        </ul>
        <p className={"erkl-status erkl-status-fest" + (nahe(Math.abs(u), 1) || nahe(Math.abs(i), 1) ? " ja" : "")} role="status" aria-live="polite">{status}</p>
      </div>
    </div>
  );
}

/** Periodendauer nach Thomson: Spule wählen, Kapazität einstellen, T an der Kurve sehen */
export function ThomsonWidget() {
  const [li, setLi] = useState<number>(VERGLEICH.l);
  const [ci, setCi] = useState<number>(VERGLEICH.c);
  const L = SPULEN_MH[li]!;
  const C = KAPAZITAETEN_UF[ci]!;
  const T = 2 * Math.PI * Math.sqrt(L * 1e-3 * C * 1e-6) * 1000;
  const bild = useTypstStufe(THOMSON, `${li}-${C}`);
  const T0 = 2 * Math.PI * Math.sqrt(SPULEN_MH[VERGLEICH.l]! * 1e-3 * KAPAZITAETEN_UF[VERGLEICH.c]! * 1e-6) * 1000;
  const faktor = T / T0;
  // Die Spule mit Eisenkern bleibt hier weg: Ihre Induktivität bestimmt das Kind später selbst
  const namen = ["1000 Windungen", "2000 Windungen"];
  const rechnung = [
    `T = 2\\pi \\cdot \\sqrt{${tex(L, L % 1 ? 1 : 0)}\\cdot 10^{-3}\\,\\mathsf{H} \\cdot ${C} \\cdot 10^{-6}\\,\\mathsf{F}}`,
    `T = ${tex(T, 2)}\\,\\mathsf{ms}`,
  ];
  return (
    <div className="erkl-widget">
      <TypstBild
        svg={bild.svg}
        glyphen={bild.glyphen}
        label={`Spannung am Kondensator über der Zeit von null bis fünf Millisekunden bei einer Induktivität von ${de(L, L % 1 ? 1 : 0)} Millihenry und einer Kapazität von ${C} Mikrofarad. Die Periodendauer beträgt ${de(T, 2)} Millisekunden. Gestrichelt zum Vergleich die Kurve mit 7,5 Millihenry und 2 Mikrofarad, Periodendauer 0,77 Millisekunden.`}
      />
      <div className="erkl-bedienung">
        <div className="sp-knoepfe" role="group" aria-label="Spule wählen">
          {SPULEN_MH.slice(0, namen.length).map((l, n) => (
            <button key={l} type="button" className={"sp-knopf" + (li === n ? " gewaehlt" : "")} aria-pressed={li === n} onClick={() => setLi(n)}>
              {de(l, l % 1 ? 1 : 0)} mH ({namen[n]})
            </button>
          ))}
        </div>
        <ErklaerRegler label="Kapazität $C$ =" wert={ci} text={`${C} µF`} ariaText={`${C} Mikrofarad`} min={0} max={KAPAZITAETEN_UF.length - 1} schritt={1} onChange={setCi} />
        <p className="erkl-zeile">Rechnung für diese Einstellung:</p>
        <div className="erkl-rechnung">
          {rechnung.map((t) => <MathView key={t} tex={t} align="left" />)}
        </div>
        <p className="erkl-zeile"><RichText text={`Gegenüber dem Vergleich ($7{,}5\\,\\mathsf{mH}$, $2\\,\\mathsf{\\mu F}$) ist $T$ ${Math.abs(faktor - 1) < 0.005 ? "gleich geblieben" : `das ${tex(faktor, 2)}-Fache`}.`} /></p>
      </div>
    </div>
  );
}

/** Dämpfung durch den Widerstand: R einstellen, Einhüllende, Periodendauer, Grenzfall */
export function DaempfungWidget() {
  const [ri, setRi] = useState(2);
  const R = WIDERSTAENDE[ri]!;
  const s = schwingung({ R, L: L_H, C: C_F });
  const bild = useTypstStufe(DAEMPFUNG, String(ri));
  const T0 = 2 * Math.PI * Math.sqrt(L_H * C_F) * 1000;
  const grenz = s.art === "grenzfall";
  let status: string;
  if (s.art === "ungedaempft") status = "Ohne Widerstand bleibt die Amplitude gleich, die Schwingung klingt nicht ab.";
  else if (s.art === "schwach") status = `Die Schwingung klingt ab. Die Kurve bleibt zwischen den gestrichelten Linien. Die Periodendauer ist mit ${de(s.T * 1000, 2)} ms ${s.T * 1000 / T0 < 1.01 ? "kaum" : "merklich"} länger als ohne Widerstand (${de(T0, 2)} ms).`;
  else if (grenz) status = "Aperiodischer Grenzfall: Die Spannung sinkt am schnellsten auf null, ohne zu schwingen.";
  else status = "Der Widerstand ist größer als der Grenzwiderstand: Die Spannung kriecht langsamer auf null, ohne zu schwingen.";
  const rechnung = s.art === "kriech" || grenz
    ? [`R_{\\mathrm{krit}} = 2 \\cdot \\sqrt{\\frac{L}{C}} = 2 \\cdot \\sqrt{\\frac{7{,}5 \\cdot 10^{-3}\\,\\mathsf{H}}{2 \\cdot 10^{-6}\\,\\mathsf{F}}} = ${tex(R_KRIT, 1)}\\,\\Omega`]
    : [
      `\\delta = \\frac{R}{2 \\cdot L} = \\frac{${rText(R).replace(",", "{,}")}\\,\\Omega}{2 \\cdot 7{,}5 \\cdot 10^{-3}\\,\\mathsf{H}} = ${Math.round(s.delta)}\\,\\frac{1}{\\mathsf{s}}`,
    ];
  return (
    <div className="erkl-widget">
      <TypstBild
        svg={bild.svg}
        glyphen={bild.glyphen}
        label={`Spannung am Kondensator über der Zeit von null bis vier Millisekunden bei einem Widerstand von ${rText(R)} Ohm, Spule 7,5 Millihenry, Kondensator 2 Mikrofarad. ${s.art === "ungedaempft" ? "Die Schwingung klingt nicht ab." : s.art === "schwach" ? "Die Schwingung klingt ab, gestrichelt die Einhüllende." : s.art === "grenzfall" ? "Aperiodischer Grenzfall: Die Spannung sinkt ohne Schwingung auf null." : "Kriechfall: Die Spannung sinkt langsam ohne Schwingung auf null."}`}
      />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Widerstand $R$ =" wert={ri} text={`${rText(R)} Ω${grenz ? " (Grenzwiderstand)" : ""}`} ariaText={`${rText(R)} Ohm`} min={0} max={WIDERSTAENDE.length - 1} schritt={1} onChange={setRi} />
        {R > 0 && (
          <div className="erkl-rechnung">
            {rechnung.map((t) => <MathView key={t} tex={t} align="left" />)}
          </div>
        )}
        <p className={"erkl-status erkl-status-fest" + (grenz ? " ja" : "")} role="status" aria-live="polite">{status}</p>
      </div>
    </div>
  );
}

/** Aufbau-Seite: eine Schwingung mit wählbarer Periodendauer und Amplitude über zehn Millisekunden */
export function FrequenzWidget() {
  const [zehntel, setZ] = useState(20);
  const [u, setU] = useState(6);
  const T = zehntel / 10;
  const punkte: [number, number][] = [];
  for (let k = 0; k <= 600; k++) { const t = (10 * k) / 600; punkte.push([t, u * Math.cos((2 * Math.PI * t) / T)]); }
  return (
    <div className="erkl-widget">
      <Kurvenbild titel={`Spannung am Kondensator über der Zeit: Amplitude ${u} Volt, Periodendauer ${de(T, 1)} Millisekunden`} reihen={[{ name: "U", farbe: "#2563eb", punkte }]} x={{ min: 0, max: 10 }} y={{ min: -12, max: 12 }} xAchse={{ tex: "t", einheit: "ms" }} yAchse={{ tex: "U", einheit: "V" }} marken={[{ x: 0, y: u, farbe: "#d23b2f" }, { x: T, y: u, farbe: "#d23b2f" }]} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Periodendauer $T$ =" wert={zehntel} text={`${de(T, 1)} ms`} min={5} max={50} schritt={5} onChange={setZ} />
        <ErklaerRegler label="Amplitude =" wert={u} text={`${u} V`} min={1} max={12} schritt={1} onChange={setU} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">{`Die beiden roten Punkte liegen eine Periodendauer auseinander. In einer Sekunde passen ${de(1000 / T, 0)} Schwingungen, die Frequenz ist ${de(1000 / T, 0)} Hz.`}</p>
      </div>
    </div>
  );
}

/** Resonanzkurve eines Kreises (7,5 mH, 2 µF) für wählbaren Widerstand */
export function ResonanzWidget() {
  const WERTE = [10, 20, 40, 80];
  const [ri, setRi] = useState(1);
  const R = WERTE[ri]!;
  const punkte: [number, number][] = [];
  for (let k = 0; k <= 300; k++) { const f = 100 + (2900 * k) / 300; punkte.push([f / 1000, erzwungen({ R, L: L_H, C: C_F }, 1, f).verhaeltnis]); }
  return (
    <div className="erkl-widget">
      <Kurvenbild titel={`Resonanzkurve bei einem Widerstand von ${R} Ohm: Die Amplitude ist nahe 1,3 Kilohertz am größten`} reihen={[{ name: "Kurve", farbe: "#2563eb", punkte }]} x={{ min: 0, max: 3 }} y={{ min: 0, max: 7 }} xAchse={{ tex: "f", einheit: "kHz" }} yAchse={{ tex: "\\frac{\\hat{U}_{C}}{\\hat{U}_{G}}" }} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Widerstand $R$ =" wert={ri} text={`${R} Ω`} ariaText={`${R} Ohm`} min={0} max={WERTE.length - 1} schritt={1} onChange={setRi} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">{R <= 20 ? "Hoher, schmaler Gipfel: Der Kreis wählt seine Frequenz scharf aus." : "Niedriger, breiter Gipfel: Auch benachbarte Frequenzen regen den Kreis deutlich an."}</p>
      </div>
    </div>
  );
}
