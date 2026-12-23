// Bilder und kleine Widgets für die Erklär-Level des Kurses „einzelne Quantenobjekte“ (Register: src/sim/erklaer/register.ts). Jedes hat seinen eigenen
// Zustand und eigene Regler, kennt kein three.js und rechnet mit physik.ts.
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { H_PLANCK, M_ELEKTRON, E_LADUNG, C_LICHT } from "../kern/welle";
import { K, aufbau, dichteInterferenz, dichteOhne, normalisiere, zentralBreite } from "./physik";

const de = (v: number, stellen: number): string => v.toFixed(stellen).replace(".", ",").replace("-", "−");
/** Zehnerpotenz in TeX */
const potenz = (v: number): string => {
  if (v === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(v)));
  return `${de(v / 10 ** e, 1).replace(",", "{,}")} \\cdot 10^{${e}}`;
};

/** Photonen je Sekunde: vom eigenen Versuch bis zum Laser ohne Filter */
const RATEN = [
  { rate: 100, text: "100 (dein Versuch)" },
  { rate: 1e4, text: "10 000" },
  { rate: 1e6, text: "1 Million" },
  { rate: 1e8, text: "100 Millionen" },
  { rate: 1e10, text: "10 Milliarden" },
  { rate: 1e12, text: "1 Billion" },
  { rate: 2.7e15, text: "ohne Filter" },
] as const;
const gerundet = (v: number): string => Number(v.toPrecision(2)).toLocaleString("de-DE");

/** Wie voll ist der Aufbau? Photonen je Sekunde wählen, mittlere Zahl im Aufbau in Worten */
export function AbstandWidget() {
  const [i, setI] = useState(RATEN.length - 1);
  const { rate, text } = RATEN[i]!;
  const t = 1.5 / C_LICHT;
  const mittel = rate * t;
  const unterwegs = mittel >= 1 ? `etwa ${gerundet(mittel)} Photonen` : `nur in 1 von ${gerundet(1 / mittel)} Augenblicken 1 Photon`;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 440 90" role="img" aria-label={`Ein Aufbau von 1,5 Metern Länge. ${mittel < 1 ? "Meistens ist gar kein Photon unterwegs, selten eines." : "Es sind viele Photonen gleichzeitig unterwegs."}`}>
        <rect x={10} y={40} width={50} height={24} rx={4} fill="#374151" />
        <line x1={60} y1={52} x2={400} y2={52} stroke="var(--line-strong)" strokeDasharray="3 6" />
        <rect x={400} y={20} width={24} height={64} rx={4} fill="#1f2937" />
        {Array.from({ length: Math.min(24, Math.max(0, Math.round(mittel > 1 ? Math.log10(mittel) * 3.4 : 0))) }, (_, k) => <circle key={k} cx={90 + (k * 131) % 300} cy={52 + ((k * 7) % 5) - 2} r={5} fill="#22c55e" />)}
        <text x={35} y={28} textAnchor="middle" className="t19">Laser</text>
        <text x={230} y={28} textAnchor="middle" className="t19">Weg 1,5 m</text>
      </svg>
      <ErklaerRegler label="Photonen je Sekunde:" wert={i} text={text} min={0} max={RATEN.length - 1} schritt={1} onChange={setI} />
      <ul className="sp-werte erkl-werte">
        <li><span className="sp-bez">Flugzeit eines Photons</span><RichText text={`$${potenz(t)}\\,\\mathsf{s}$`} /></li>
        <li><span className="sp-bez">Im Mittel unterwegs</span>{unterwegs}</li>
      </ul>
    </div>
  );
}

/** Zwei Zeiger gleicher Länge: Phasenunterschied wählen, resultierende Länge, Quadrat und erwartete Treffer */
export function ZeigerWidget() {
  const [phi, setPhi] = useState(60);
  const w = (phi * Math.PI) / 180;
  const l = 55, cx = 150, cy = 105;
  const x1 = cx + l, y1 = cy, x2 = x1 + l * Math.cos(w), y2 = y1 - l * Math.sin(w);
  const quadrat = Math.cos(w / 2) ** 2;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 440 200" role="img" aria-label={`Zwei gleich lange Zeiger, der zweite um ${phi} Grad gedreht. Der resultierende Zeiger hat die relative Länge zum Quadrat ${de(quadrat, 2)}.`}>
        <line x1={cx} y1={cy} x2={x1} y2={y1} stroke="#2563eb" strokeWidth={5} />
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#138a5c" strokeWidth={5} />
        <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#d23b2f" strokeWidth={3.5} strokeDasharray="8 5" />
        <circle cx={cx} cy={cy} r={4} fill="var(--ink)" />
        <text x={320} y={40} className="t19">Spalt 1: blau</text>
        <text x={320} y={66} className="t19">Spalt 2: grün</text>
        <text x={320} y={92} className="t19">Summe: rot</text>
      </svg>
      <ErklaerRegler label="Drehung zwischen den Zeigern =" wert={phi} text={`${phi}°`} min={0} max={360} schritt={15} onChange={setPhi} />
      <ul className="sp-werte erkl-werte">
        <li><span className="sp-bez">Länge² im Vergleich zum Maximum</span><RichText text={`$${de(quadrat, 2).replace(",", "{,}")}$`} /></li>
        <li><span className="sp-bez">Bei 1000 Treffern im Maximumstreifen</span><RichText text={`hier etwa ${Math.round(1000 * quadrat)} Treffer`} /></li>
      </ul>
    </div>
  );
}

/** Verteilung mit und ohne Weginformation */
export function WegeWidget() {
  const [bekannt, setBekannt] = useState(false);
  const z = normalisiere({ quelle: 0, farbe: 1 });
  const A = aufbau(z);
  const N = 240, W = 440, H = 150;
  const werte = Array.from({ length: N }, (_, i) => {
    const s = -A.halb + ((i + 0.5) / N) * 2 * A.halb;
    // ohne Interferenz: beide Spalte einzeln, zusammen halb so hoch wie das Interferenz-Maximum
    return bekannt ? dichteOhne(A, s) / 2 : dichteInterferenz(A, s);
  });
  const punkte = werte.map((v, i) => `${(10 + (i / (N - 1)) * (W - 20)).toFixed(1)},${(H - 26 - v * (H - 40)).toFixed(1)}`).join(" ");
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={bekannt ? "Verteilung mit bekanntem Weg: ein breiter Hügel ohne Streifen" : "Verteilung mit unbekanntem Weg: viele Streifen"}>
        <polyline fill="none" stroke="#d97706" strokeWidth={3} points={punkte} />
        <line x1={10} y1={H - 26} x2={W - 10} y2={H - 26} stroke="var(--ink)" />
        <text x={W / 2} y={H - 6} textAnchor="middle" className="t19">Ort auf dem Schirm</text>
      </svg>
      <div className="sp-knoepfe" role="group" aria-label="Weginformation">
        <button type="button" className={"sp-knopf" + (!bekannt ? " gewaehlt" : "")} aria-pressed={!bekannt} onClick={() => setBekannt(false)}>Weg unbekannt</button>
        <button type="button" className={"sp-knopf" + (bekannt ? " gewaehlt" : "")} aria-pressed={bekannt} onClick={() => setBekannt(true)}>Weg bekannt</button>
      </div>
      <p className="erkl-status erkl-status-fest" role="status">{bekannt ? "Für jeden Spalt einzeln quadrieren und dann addieren: keine Streifen." : "Erst die Zeiger beider Spalte addieren, dann quadrieren: Streifen."}</p>
    </div>
  );
}

const TEILCHEN = [
  { name: "Elektron", m: M_ELEKTRON, v: Math.sqrt((2 * E_LADUNG * 50) / M_ELEKTRON), text: "mit 50 V beschleunigt" },
  { name: "Neutron", m: K.neutron.masse, v: 200, text: "kalt, mit 200 m/s" },
  { name: "Fulleren C60", m: K.molekuel.masseC60, v: 200, text: "60 Kohlenstoffatome, 200 m/s" },
  { name: "Tennisball", m: 0.058, v: 30, text: "58 g, mit 30 m/s" },
] as const;

/** Wellenlänge verschiedener Objekte nach de Broglie */
export function BroglieWidget() {
  const [i, setI] = useState(0);
  const t = TEILCHEN[i]!;
  const p = t.m * t.v, lam = H_PLANCK / p;
  return (
    <div className="erkl-widget">
      <div className="sp-knoepfe" role="group" aria-label="Objekt wählen">
        {TEILCHEN.map((x, k) => <button key={x.name} type="button" className={"sp-knopf" + (k === i ? " gewaehlt" : "")} aria-pressed={k === i} onClick={() => setI(k)}>{x.name}</button>)}
      </div>
      <ul className="sp-werte erkl-werte">
        <li><span className="sp-bez">{t.text}</span><RichText text={`$m = ${potenz(t.m)}\\,\\mathsf{kg}$`} /></li>
        <li><span className="sp-bez">Impuls</span><RichText text={`$p = m \\cdot v = ${potenz(p)}\\,\\mathsf{\\frac{kg \\cdot m}{s}}$`} /></li>
        <li><span className="sp-bez">Wellenlänge</span><RichText text={`$\\lambda = \\frac{h}{p} = ${potenz(lam)}\\,\\mathsf{m}$`} /></li>
      </ul>
      <p className="erkl-status erkl-status-fest" role="status">{i === 3 ? "Unvorstellbar klein: Kein Gitter könnte dafür passende Spalte haben. Deshalb merkst du im Alltag nichts von Materiewellen." : i === 2 ? "Kleiner als das Molekül selbst, trotzdem hat das Experiment Streifen gezeigt." : "Etwa so groß wie Abstände in Kristallen oder kleiner. Mit passenden Spalten sieht man Interferenz."}</p>
    </div>
  );
}

/** Ein Photon am Strahlteiler: Als Welle gedacht gingen beide Hälften weiter, nachgewiesen wird es nur an einem Detektor */
export function KoinzidenzWidget() {
  const [wo, setWo] = useState<"a" | "b">("a");
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 440 190" role="img" aria-label={`Ein Photon trifft auf einen Strahlteiler. Nachgewiesen wird es nur an Detektor ${wo.toUpperCase()}.`}>
        <line x1={20} y1={90} x2={200} y2={90} stroke="#22c55e" strokeWidth={4} />
        <line x1={222} y1={68} x2={178} y2={112} stroke="var(--ink)" strokeWidth={4} />
        <line x1={200} y1={90} x2={360} y2={90} stroke="#22c55e" strokeWidth={4} opacity={0.45} />
        <line x1={200} y1={90} x2={200} y2={160} stroke="#22c55e" strokeWidth={4} opacity={0.45} />
        <rect x={360} y={68} width={46} height={44} rx={6} fill={wo === "a" ? "#f4c542" : "#475569"} />
        <rect x={178} y={160} width={44} height={28} rx={6} fill={wo === "b" ? "#f4c542" : "#475569"} />
        <text x={383} y={97} textAnchor="middle" className="t19">A</text>
        <text x={200} y={180} textAnchor="middle" className="t19">B</text>
        <text x={222} y={44} textAnchor="middle" className="t19">Strahlteiler</text>
        <text x={50} y={74} className="t19">1 Photon</text>
      </svg>
      <div className="sp-knoepfe" role="group" aria-label="Nächstes Photon">
        <button type="button" className="sp-knopf" onClick={() => setWo(wo === "a" ? "b" : "a")}>Nächstes Photon schicken</button>
      </div>
    </div>
  );
}

/** Schmaler Spalt, breites Bild */
export function UnschaerfeWidget() {
  const [bUm, setB] = useState(100);
  const z = normalisiere({ quelle: 0, farbe: 1, spalt: 1, bE: bUm * 1e-6 });
  const A = aufbau(z);
  const N = 220, W = 440, H = 150;
  const werte = Array.from({ length: N }, (_, i) => dichteOhne(A, -A.halb + ((i + 0.5) / N) * 2 * A.halb));
  const punkte = werte.map((v, i) => `${(10 + (i / (N - 1)) * (W - 20)).toFixed(1)},${(H - 26 - v * (H - 40)).toFixed(1)}`).join(" ");
  const breite = zentralBreite(A, z.bE);
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Beugungsbild eines Spalts der Breite ${bUm} Mikrometer: mittleres Maximum ${de(breite * 1e3, 1)} Millimeter breit`}>
        <polyline fill="none" stroke="#d97706" strokeWidth={3} points={punkte} />
        <line x1={10} y1={H - 26} x2={W - 10} y2={H - 26} stroke="var(--ink)" />
        <text x={W / 2} y={H - 6} textAnchor="middle" className="t19">Ort auf dem Schirm (±12 mm)</text>
      </svg>
      <ErklaerRegler label="Spaltbreite $b$ =" wert={bUm} text={`${bUm} µm`} min={60} max={200} schritt={20} onChange={setB} />
      <ul className="sp-werte erkl-werte">
        <li><span className="sp-bez">Ort quer festgelegt auf</span><RichText text={`$\\Delta x = ${bUm}\\,\\mathsf{\\mu m}$`} /></li>
        <li><span className="sp-bez">Mittleres Maximum</span><RichText text={`$B = ${de(breite * 1e3, 1).replace(",", "{,}")}\\,\\mathsf{mm}$`} /></li>
      </ul>
    </div>
  );
}
