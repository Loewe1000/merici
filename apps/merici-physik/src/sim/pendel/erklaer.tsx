// Bilder und kleine Widgets für die Erklär-Level des Kurses „Schwingungen und Resonanz“: Zeiger mit Sinuskurve, T gegen m, Takt der Anregung,
// y, v und a, Resonanzkurve. Jedes hat seinen eigenen Zustand und rechnet mit physik.ts; kein three.js.
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { Kurvenbild, Legende, type Punkte } from "../ui/Kurvenbild";
import { DAEMPFER, FEDERN, auslenkung, delta, eigenfrequenz, geschwindigkeit, normalisiere, resonanzAmplitude } from "./physik";
import { Zeiger } from "./zeiger";

const de = (v: number, s: number) => v.toFixed(s).replace(".", ",").replace("-", "−");
const reihe = (n: number, von: number, bis: number, f: (x: number) => number): Punkte => Array.from({ length: n + 1 }, (_, i) => { const x = von + ((bis - von) * i) / n; return [x, f(x)] as [number, number]; });

export function ZeigerWidget() {
  const [k, setK] = useState(2);
  const t = k / 16; // Zeit in Vielfachen von T
  const w = 2 * Math.PI * t;
  return (
    <div className="erkl-widget">
      <Zeiger winkel={w} laenge={1} max={1.05} beschreibung={`Zeiger bei ${de(t, 2)} Periodendauern, Höhe ${de(Math.sin(w), 2)} Amplituden.`} />
      <Kurvenbild titel="Auslenkung gegen Zeit: eine Sinuskurve" reihen={[{ name: "y", farbe: "#2563eb", punkte: reihe(120, 0, 1.5, (x) => Math.sin(2 * Math.PI * x)) }]}
        x={{ min: 0, max: 1.5 }} y={{ min: -1.2, max: 1.2 }} marken={[{ x: t, y: Math.sin(w), farbe: "#d23b2f" }]} xAchse={{ tex: "\\frac{t}{T}" }} yAchse={{ tex: "\\frac{y}{\\hat{y}}" }} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Zeit $t$ =" wert={k} text={`${de(t, 2)} T`} min={0} max={24} schritt={1} onChange={setK} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text={`Winkel $\\varphi = ${Math.round(t * 360)}°$ (im Bogenmaß $${de(2 * t, 2).replace(",", "{,}")} \\pi$), Auslenkung $y = ${de(Math.sin(w), 2).replace(",", "{,}")} \\cdot \\hat{y}$.`} />
        </p>
      </div>
    </div>
  );
}

export function KurvenWidget() {
  const [f, setF] = useState(2);
  const D = FEDERN[f]!.D;
  const T = (m: number) => 2 * Math.PI * Math.sqrt(m / D);
  return (
    <div className="erkl-widget">
      <Kurvenbild titel="T gegen m: eine Wurzelkurve" reihen={[{ name: "T", farbe: "#2563eb", punkte: reihe(80, 0, 0.5, T) }]} x={{ min: 0, max: 0.5 }} y={{ min: 0, max: 1.6 }} xAchse={{ tex: "m", einheit: "kg" }} yAchse={{ tex: "T", einheit: "s" }} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Feder mit $D$ =" wert={f} text={`${D} N/m`} min={1} max={3} schritt={1} onChange={setF} />
      </div>
    </div>
  );
}

export function HuellWidget() {
  const z = normalisiere({ feder: 2, m: 0.2, daempfer: 1, A: 0.05 });
  const d = delta(z);
  const huelle = (t: number) => 5 * Math.exp(-d * t);
  return (
    <div className="erkl-widget">
      <Kurvenbild titel="Gedämpfte Schwingung: Auslenkung mit Einhüllender" reihen={[
        { name: "oben", farbe: "#d97706", art: "gestrichelt", punkte: reihe(60, 0, 5, huelle) },
        { name: "unten", farbe: "#d97706", art: "gestrichelt", punkte: reihe(60, 0, 5, (t) => -huelle(t)) },
        { name: "y", farbe: "#2563eb", punkte: reihe(400, 0, 5, (t) => auslenkung(z, t) * 100) },
      ]} x={{ min: 0, max: 5 }} y={{ min: -6, max: 6 }} xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "y", einheit: "cm" }} />
      <Kurvenbild titel="Geschwindigkeit gegen Zeit, ebenfalls abklingend" reihen={[{ name: "v", farbe: "#138a5c", punkte: reihe(400, 0, 5, (t) => geschwindigkeit(z, t)) }]}
        x={{ min: 0, max: 5 }} y={{ min: -0.55, max: 0.55 }} xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "v", einheit: "m/s" }} />
    </div>
  );
}

/** Ausschlag beim Anschubsen: Takt als Vielfaches der Eigenfrequenz (Näherung: erzwungene Schwingung mit Einschwingen) */
export function TaktWidget() {
  const [k, setK] = useState(6);
  const q = k / 10; // Takt / Eigenfrequenz
  const basis = normalisiere({ versuch: 2, feder: 2, m: 0.2, daempfer: 1 });
  const f = q * eigenfrequenz(basis);
  const z = normalisiere({ ...basis, fE: f });
  const y = (t: number) => auslenkung(z, t) * 100;
  return (
    <div className="erkl-widget">
      <Kurvenbild titel="Auslenkung gegen Zeit bei dem gewählten Takt" reihen={[{ name: "y", farbe: "#2563eb", punkte: reihe(600, 0, 12, y) }]} x={{ min: 0, max: 12 }} y={{ min: -8, max: 8 }} xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "y", einheit: "cm" }} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Takt der Schubser, im Vergleich zu $f_{0}$:" wert={k} text={`${de(q, 1)}-fach`} min={4} max={18} schritt={1} onChange={setK} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">{k === 10 ? "Der Takt passt: Die Ausschläge wachsen von Schubs zu Schubs." : "Der Takt passt nicht: Die Ausschläge bleiben klein."}</p>
      </div>
    </div>
  );
}

export function YvaWidget() {
  const [k, setK] = useState(2);
  const t = k / 16;
  const w = 2 * Math.PI;
  const y = (x: number) => Math.sin(w * x), v = (x: number) => Math.cos(w * x), a = (x: number) => -Math.sin(w * x);
  return (
    <div className="erkl-widget">
      <Kurvenbild titel="Auslenkung, Geschwindigkeit und Beschleunigung gegen die Zeit" reihen={[
        { name: "y", farbe: "#2563eb", punkte: reihe(120, 0, 1.5, y) },
        { name: "v", farbe: "#138a5c", punkte: reihe(120, 0, 1.5, v) },
        { name: "a", farbe: "#d97706", art: "gestrichelt", punkte: reihe(120, 0, 1.5, a) },
      ]} x={{ min: 0, max: 1.5 }} y={{ min: -1.3, max: 1.3 }} marken={[{ x: t, farbe: "#d23b2f" }]} xAchse={{ tex: "\\frac{t}{T}" }} yAchse={{ tex: "\\text{Anteil vom größten Wert}" }} />
      <Legende eintraege={[{ farbe: "#2563eb", tex: "y" }, { farbe: "#138a5c", tex: "v" }, { farbe: "#d97706", tex: "a", gestrichelt: true }]} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Zeit $t$ =" wert={k} text={`${de(t, 2)} T`} min={0} max={24} schritt={1} onChange={setK} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">{`y: ${de(y(t), 2)}, v: ${de(v(t), 2)}, a: ${de(a(t), 2)} (jeweils vom größten Wert)`}</p>
      </div>
    </div>
  );
}

export function ResonanzWidget() {
  const [d, setD] = useState(1);
  const z = normalisiere({ versuch: 2, feder: 2, m: 0.2, daempfer: d });
  const f0 = eigenfrequenz(z);
  const kurve = (dd: number) => reihe(160, 0.5, 3, (f) => resonanzAmplitude(normalisiere({ ...z, daempfer: dd }), f) * 100);
  return (
    <div className="erkl-widget">
      <Kurvenbild titel="Amplitude gegen Erregerfrequenz" reihen={[
        { name: "andere", farbe: "#9aa6b5", art: "gestrichelt", punkte: kurve(d === 1 ? 2 : 1) },
        { name: "gewählt", farbe: "#2563eb", punkte: kurve(d) },
      ]} x={{ min: 0.5, max: 3 }} y={{ min: 0, max: 7.5 }} marken={[{ x: f0, farbe: "#d23b2f", text: "f₀" }]} xAchse={{ tex: "f_{E}", einheit: "Hz" }} yAchse={{ tex: "\\hat{y}", einheit: "cm" }} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Dämpfung:" wert={d} text={DAEMPFER[d]!.name} min={1} max={2} schritt={1} onChange={setD} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">{`Größte Amplitude etwa ${de(resonanzAmplitude(z, f0) * 100, 1)} cm bei einem Hub des Motors von 0,4 cm.`}</p>
      </div>
    </div>
  );
}
