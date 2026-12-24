// Anzeigen zum Wellen-Versuch: Seil von der Seite mit Maßstab, Oszilloskop, Maßstab am Mikrofon, Empfänger der Mikrowellen.
import { lupenFenster } from "../kern/ablese";
import { anzeigeText, oszillogramm } from "../kern/geraete";
import { AbleseLupe } from "../ui/AbleseLupe";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import { Kurvenbild } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { useUhr } from "../ui/useUhr";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import { K, anzeigeMW, feldZeiger, normalisiere, seilAmplitude, seilY, zweiZeiger, type WellenZustand } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");

/** Seil von der Seite: links der Erreger, unten ein Maßstab in cm. Senkrecht vergrößert. */
function SeilBild({ z, t }: { z: WellenZustand; t: number }) {
  const B = 480, H = 208, x0 = 20, breite = 440, mitte = 82, hoch = z.ende === 1 ? 4000 : 1700; // Einheiten je Meter Auslenkung: die kleine laufende Welle stärker vergrößert
  const px = (x: number) => x0 + (x / K.L) * breite;
  const n = 240;
  const punkte = (f: (x: number) => number) => Array.from({ length: n + 1 }, (_, i) => { const x = (i / n) * K.L; return `${px(x).toFixed(1)},${(mitte - Math.max(-0.045, Math.min(0.045, f(x))) * hoch).toFixed(1)}`; }).join(" ");
  const echt = z.zeitlupe === 0;
  const flaeche = `${punkte((x) => seilAmplitude(z, x))} ${punkte((x) => -seilAmplitude(z, x)).split(" ").reverse().join(" ")}`;
  return (
    <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={echt ? "Das Seil von der Seite, wie das Auge es sieht: Die schnelle Bewegung verschwimmt zu einer Fläche." : "Das Seil von der Seite in Zeitlupe, darunter ein Maßstab in Zentimetern."}>
      <line x1={x0} x2={x0 + breite} y1={mitte} y2={mitte} stroke="#c4ccd8" strokeDasharray="4 5" strokeWidth={1.5} />
      <rect x={x0 - 16} y={mitte - 14} width={16} height={28} rx={3} fill="#4b5563" />
      {z.ende === 1
        ? <g><rect x={x0 + breite} y={mitte - 34} width={16} height={68} rx={4} fill="#94a3b8" />{[-22, -6, 10, 26].map((d) => <line key={d} x1={x0 + breite + 2} x2={x0 + breite + 14} y1={mitte + d} y2={mitte + d - 10} stroke="var(--ink)" strokeWidth={1.5} />)}</g>
        : <g><circle cx={x0 + breite + 6} cy={mitte} r={7} fill="#475569" /><rect x={x0 + breite + 12} y={mitte - 30} width={6} height={60} fill="#475569" /></g>}
      {echt
        ? <polygon points={flaeche} fill="#d9480f" opacity={0.28} stroke="#d9480f" strokeWidth={1.5} />
        : <polyline points={punkte((x) => seilY(z, x, t))} fill="none" stroke="#d9480f" strokeWidth={3.5} strokeLinejoin="round" />}
      <g>
        <line x1={x0} x2={x0 + breite} y1={166} y2={166} stroke="var(--ink)" strokeWidth={2} />
        {Array.from({ length: 121 }, (_, cm) => {
          const gross = cm % 10 === 0;
          return <line key={cm} x1={px(cm / 100)} x2={px(cm / 100)} y1={166} y2={166 - (gross ? 14 : cm % 5 === 0 ? 10 : 5)} stroke="var(--ink)" strokeWidth={gross ? 1.6 : 0.8} />;
        })}
        {[0, 20, 40, 60, 80, 100, 120].map((cm) => <text key={cm} x={px(cm / 100)} y={188} textAnchor="middle">{cm}</text>)}
        <text x={B - 6} y={204} textAnchor="end">cm</text>
      </g>
    </svg>
  );
}

/** Oszilloskop: 10 × 8 Kästchen, 5 µs und 0,5 V je Kästchen */
function Oszi({ z }: { z: WellenZustand }) {
  const periode = 1 / K.fUS;
  const [re, im] = z.versuch === 2 ? zweiZeiger(z) : feldZeiger(z);
  const sig = (t: number) => { const w = 2 * Math.PI * K.fUS * t; return re * Math.sin(w) + im * Math.cos(w); };
  const opt = { zeit: 5e-6, spannung: 0.5, rauschen: 0.012, lauf: 3 };
  const reihen = [{ name: "Mikrofon", farbe: "#ffd84a", punkte: oszillogramm(sig, opt) }];
  if (z.versuch === 1 && z.ref) reihen.unshift({ name: "Sender", farbe: "#57a6ff", punkte: oszillogramm((t) => K.USender * Math.sin(2 * Math.PI * (t / periode)), { ...opt, rauschen: 0 }) });
  return <Kurvenbild oszi titel={`Oszilloskop mit dem Signal des Mikrofons${z.ref && z.versuch === 1 ? " (gelb) und dem Signal des Senders (blau)" : ""}. Ausschlag ${de(Math.hypot(re, im) / 0.5, 1)} Kästchen.`} reihen={reihen} x={{ min: 0, max: 10 }} y={{ min: -4, max: 4 }} />;
}

function Massstab({ name, ort, von, bis }: { name: string; ort: number; von: number; bis: number }) {
  const mm = ort * 1000;
  return <AbleseLupe fenster={lupenFenster(mm, 30, von, bis, 5)} teil={1} zahlenJe={10} skalaVon={von} marke={mm} einheit="mm" markenName={name} />;
}

export default function WellenPanel({ zustand, uhr }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  if (z.versuch === 0) {
    return (
      <div className="sim-panel" aria-label="Seil von der Seite">
        <section className="sp-karte" data-flach="" aria-labelledby="sw-seil">
          <h3 id="sw-seil">Seil von der Seite</h3>
          <SeilBild z={z} t={uhr.t} />
          <p className="sp-hinweis">Senkrecht vergrößert. {z.zeitlupe === 1 ? "Zeitlupe 1:50." : "So sieht es das Auge: Die Bewegung ist zu schnell."} Erreger {de(z.f, 1)} Hz, Gewicht {de(z.m * 1000, 0)} g.</p>
        </section>
        {z.zeitlupe === 1 && <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={1 / (16 * z.f)} /></BuehnenPlatz>}
      </div>
    );
  }
  if (z.versuch === 3) {
    return (
      <div className="sim-panel zweispaltig" aria-label="Empfänger und Maßstab">
        <section className="sp-karte" aria-labelledby="sw-mv">
          <h3 id="sw-mv">Empfänger</h3>
          <DigitalAnzeige name="Spannung am Empfänger" wert={anzeigeText(anzeigeMW(z), 0.001, 1000)} einheit="mV" zusatz="Sender: 9,40 GHz" />
        </section>
        <section className="sp-karte" aria-labelledby="sw-skala">
          <h3 id="sw-skala">Maßstab am Empfänger</h3>
          <Massstab name="Empfänger" ort={z.sm} von={0} bis={600} />
        </section>
      </div>
    );
  }
  return (
    <div className="sim-panel zweispaltig" aria-label="Oszilloskop und Maßstab">
      <section className="sp-karte" aria-labelledby="sw-oszi">
        <h3 id="sw-oszi">Oszilloskop</h3>
        <Oszi z={z} />
        <p className="sp-hinweis">0,5 V und 5 µs je Kästchen. Gelb: Mikrofon{z.versuch === 1 && z.ref ? ", blau: Sender" : ""}.</p>
      </section>
      <section className="sp-karte" aria-labelledby="sw-skala">
        <h3 id="sw-skala">Maßstab am Mikrofon</h3>
        {z.versuch === 1
          ? <Massstab name="Mikrofon" ort={z.s} von={0} bis={300} />
          : <Massstab name="Mikrofon" ort={z.y} von={-220} bis={220} />}
      </section>
    </div>
  );
}
