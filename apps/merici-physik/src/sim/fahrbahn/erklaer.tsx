// Widgets für die Erklär-Level des Fahrbahn-Kurses: Diagramme zu gleichförmiger und beschleunigter Bewegung, Kräfte am Aufbau, Energie.
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { Kurvenbild, type Punkte } from "../ui/Kurvenbild";
import { EnergieBalken } from "./balken";
import { G } from "./physik";

const de = (v: number, s: number) => v.toFixed(s).replace(".", ",").replace("-", "−");
const reihe = (von: number, bis: number, f: (x: number) => number): Punkte => Array.from({ length: 41 }, (_, i) => { const x = von + ((bis - von) * i) / 40; return [x, f(x)] as [number, number]; });
/** Diagramme nebeneinander, auf schmalen Bildschirmen untereinander */
const NEBEN = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 8 } as const;
const linie = (name: string, f: (x: number) => number, farbe = "#2563eb", bis = 2) => ({ name, farbe, punkte: reihe(0, bis, f) });

export function GleichWidget() {
  const [k, setK] = useState(4);
  const v = k / 10;
  return (
    <div className="erkl-widget">
      <div style={NEBEN}>
      <Kurvenbild titel="Weg gegen Zeit" reihen={[linie("s", (t) => v * t)]} x={{ min: 0, max: 2 }} y={{ min: 0, max: 1.6 }} xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "s", einheit: "m" }} />
      <Kurvenbild titel="Geschwindigkeit gegen Zeit" reihen={[linie("v", () => v, "#138a5c")]} x={{ min: 0, max: 2 }} y={{ min: 0, max: 1 }} xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "v", einheit: "m/s" }} />
      </div>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Geschwindigkeit $v$ in $\mathsf{\frac{m}{s}}$:" wert={k} text={de(v, 1)} min={2} max={8} schritt={1} onChange={setK} />
      </div>
    </div>
  );
}

export function SchnellerWidget() {
  const [k, setK] = useState(4);
  const [tk, setTk] = useState(10);
  const a = k / 10, t = tk / 10;
  return (
    <div className="erkl-widget">
      <div style={NEBEN}>
      <Kurvenbild titel="Geschwindigkeit gegen Zeit: Die Fläche unter der Geraden ist der Weg" reihen={[
        { name: "Fläche", farbe: "#138a5c", art: "flaeche", punkte: reihe(0, t, (x) => a * x) },
        linie("v", (x) => a * x, "#138a5c"),
      ]} x={{ min: 0, max: 2 }} y={{ min: 0, max: 1.6 }} xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "v", einheit: "m/s" }} />
      <Kurvenbild titel="Weg gegen Zeit: eine Parabel" reihen={[linie("s", (x) => 0.5 * a * x * x)]} marken={[{ x: t, y: 0.5 * a * t * t, farbe: "#d23b2f" }]} x={{ min: 0, max: 2 }} y={{ min: 0, max: 1.6 }} xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "s", einheit: "m" }} />
        <Kurvenbild titel="Beschleunigung gegen Zeit: eine waagerechte Linie" reihen={[linie("a", () => a, "#d97706")]} x={{ min: 0, max: 2 }} y={{ min: 0, max: 1 }} xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "a", einheit: "m/s^2" }} />
      </div>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Beschleunigung $a$ in $\mathsf{\frac{m}{s^2}}$:" wert={k} text={de(a, 1)} min={1} max={8} schritt={1} onChange={setK} />
        <ErklaerRegler label="Zeit $t$ =" wert={tk} text={`${de(t, 1)} s`} min={2} max={20} schritt={1} onChange={setTk} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text={`Dreieck unter der Geraden: $s = \\frac{1}{2} \\cdot ${de(t, 1).replace(",", "{,}")}\\,\\mathsf{s} \\cdot ${de(a * t, 2).replace(",", "{,}")}\\,\\mathsf{\\frac{m}{s}} = ${de(0.5 * a * t * t, 2).replace(",", "{,}")}\\,\\mathsf{m}$.`} />
        </p>
      </div>
    </div>
  );
}

export function KraefteWidget() {
  const [g, setG] = useState(20);
  const mz = g / 1000, M = 0.2;
  const a = (mz * G) / (M + mz), faden = M * a, gew = mz * G;
  // alle Pfeile im selben Maßstab
  const L = (f: number) => 220 * f;
  const spitze = { rechts: (x: number, y: number) => `M${x + 2} ${y}l-10 -6v12z`, unten: (x: number, y: number) => `M${x} ${y + 2}l-6 -10h12z`, oben: (x: number, y: number) => `M${x} ${y - 2}l-6 10h12z` };
  const pfeil = (x1: number, y1: number, x2: number, y2: number, farbe: string, art: keyof typeof spitze) => (
    <g stroke={farbe} fill={farbe}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="4" />
      <path d={spitze[art](x2, y2)} stroke="none" />
    </g>
  );
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 440 280" role="img" aria-label="Gleiter auf der Bahn, Faden über eine Rolle zum hängenden Zugstück. Am Gleiter zieht der Faden nach rechts, am Zugstück ziehen die Gewichtskraft nach unten und der Faden nach oben.">
        <rect x="10" y="100" width="282" height="10" fill="var(--line-strong)" />
        <rect x="40" y="66" width="90" height="34" rx="4" fill="#4b6a93" />
        <text x="85" y="88" textAnchor="middle" fill="#fff" fontSize="14">Gleiter</text>
        <circle cx="300" cy="86" r="12" fill="none" stroke="var(--line-strong)" strokeWidth="4" />
        <path d="M130 74 H300 M312 86 V150" stroke="currentColor" strokeWidth="1.5" fill="none" />
        <rect x="296" y="150" width="32" height="28" fill="#b08d3c" />
        {pfeil(130, 56, 130 + L(faden), 56, "#2563eb", "rechts")}
        <text x="40" y="34" fontSize="14" fill="currentColor">Faden am Gleiter: {de(faden, 3)} N</text>
        {pfeil(304, 150, 304, 150 - L(faden), "#2563eb", "oben")}
        {pfeil(320, 178, 320, 178 + L(gew), "#d23b2f", "unten")}
        <text x="338" y="134" fontSize="14" fill="currentColor">Faden:</text>
        <text x="338" y="152" fontSize="14" fill="currentColor">{de(faden, 3)} N</text>
        <text x="338" y="188" fontSize="14" fill="currentColor">Gewichts-</text>
        <text x="338" y="206" fontSize="14" fill="currentColor">kraft:</text>
        <text x="338" y="224" fontSize="14" fill="currentColor">{de(gew, 3)} N</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Zugstück $m_{Z}$ =" wert={g} text={`${g} g`} min={5} max={50} schritt={5} onChange={setG} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text={`Der Gleiter wiegt $200\\,\\mathsf{g}$. Beide werden mit $a = ${de(a, 2).replace(",", "{,}")}\\,\\mathsf{\\frac{m}{s^2}}$ schneller.`} />
        </p>
      </div>
    </div>
  );
}

export function EnergieWidget() {
  const [k, setK] = useState(6);
  const s = k / 10, mz = 0.05, M = 0.2;
  const lage = mz * G * s, v2 = (2 * lage) / (M + mz), max = mz * G * 1.2;
  return (
    <div className="erkl-widget">
      <EnergieBalken name="Lage: abgegeben" wert={lage} max={max} farbe="#2563eb" />
      <EnergieBalken name="Bewegung: Gleiter" wert={0.5 * M * v2} max={max} farbe="#138a5c" />
      <EnergieBalken name="Bewegung: Zugstück" wert={0.5 * mz * v2} max={max} farbe="#d97706" />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Fallhöhe $h$ =" wert={k} text={`${de(s, 1)} m`} min={1} max={12} schritt={1} onChange={setK} />
        <p className="erkl-status erkl-status-fest"><RichText text="Gleiter $200\,\mathsf{g}$, Zugstück $50\,\mathsf{g}$." /></p>
      </div>
    </div>
  );
}

/** Anhalteweg als Balken: Reaktionsweg (1 s ungebremst) und Bremsweg bei 7 m/s² */
export function AnhalteWidget() {
  const [kmh, setKmh] = useState(50);
  const v = kmh / 3.6, reaktion = v * 1, brems = (v * v) / 14;
  const L = (m: number) => m * 3.2;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 440 110" role="img" style={{ width: "100%", maxWidth: 520 }} aria-label={`Bei ${kmh} Kilometern je Stunde: Reaktionsweg ${de(reaktion, 0)} Meter, Bremsweg ${de(brems, 0)} Meter.`}>
        <rect x="24" y="36" width={L(reaktion)} height="30" fill="#d97706" />
        <rect x={24 + L(reaktion)} y="36" width={L(brems)} height="30" fill="#2563eb" />
        <line x1="24" x2="420" y1="68" y2="68" stroke="currentColor" />
        <text x="24" y="24" fontSize="15" fill="currentColor">Reaktionsweg {de(reaktion, 0)} m, Bremsweg {de(brems, 0)} m</text>
        {[0, 20, 40, 60, 80, 100, 120].map((m) => (
          <g key={m}>
            <line x1={24 + L(m)} x2={24 + L(m)} y1="68" y2="74" stroke="currentColor" />
            <text x={24 + L(m)} y="92" textAnchor="middle" fontSize="14" fill="currentColor">{m} m</text>
          </g>
        ))}
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Geschwindigkeit $v_{0}$ =" wert={kmh} text={`${kmh} km/h`} min={20} max={100} schritt={10} onChange={setKmh} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text={`Reaktionszeit $1\\,\\mathsf{s}$, Verzögerung $7\\,\\mathsf{\\frac{m}{s^2}}$. Anhalteweg: etwa $${de(reaktion + brems, 0)}\\,\\mathsf{m}$.`} />
        </p>
      </div>
    </div>
  );
}
