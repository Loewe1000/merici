// Bilder und kleine Widgets für die Erklär-Level des Kurses „Schall messen“: Größen am Schirm, Schallpegel, Ton und Klang,
// Teilchen in der Schallwelle, Schallgeschwindigkeit je Stoff. Kein three.js.
import { useState } from "react";
import { ErklaerRegler } from "../erklaer/Regler";
import { TonKnopf } from "../ui/Ton";
import { normalisiere, schallgeschwindigkeit, schirm, spektrum } from "./physik";
import { Schirm, SpektrumBild } from "./schirm";
import { SvgUnitText } from "@schule/luecken/src/ui/content/svgUnit";

const de = (v: number, s: number) => v.toFixed(s).replace(".", ",").replace("-", "−");
/** Schirm (420 × 270) höchstens 38 % der Fensterhöhe, damit Regler und Balken darunter sichtbar bleiben */
const KLEIN = { width: "100%", maxWidth: "calc(38vh * 420 / 270)", margin: "0 auto" } as const;

export function GroessenWidget() {
  const [f, setF] = useState(250);
  const [u, setU] = useState(60);
  const z = normalisiere({ quelle: 1, f, u, tb: 1, vd: 0.2 });
  const T = 1000 / f; // in ms, ein Kästchen ist 1 ms
  return (
    <div className="erkl-widget">
      <div style={KLEIN}>
        <Schirm titel={`Sinuskurve mit markierter Periodendauer von ${de(T, 2)} Millisekunden.`} reihen={[
          { name: "Signal", farbe: "#6dff9e", punkte: schirm(z) },
          ...(T <= 10 ? [{ name: "T", farbe: "#ffb347", dicke: 5, punkte: [[0, -3.3], [T, -3.3]] as [number, number][] }] : []),
        ]} />
      </div>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Frequenz $f$ =" wert={f} text={`${f} Hz`} min={150} max={1000} schritt={50} onChange={setF} />
        <ErklaerRegler label="Amplitude am Schirm:" wert={u} text={`${de(u / 20, 1)} Kästchen`} min={20} max={80} schritt={10} onChange={setU} />
        <p className="erkl-status" role="status" aria-live="polite">1 Kästchen sind 1 ms. Periodendauer T = {de(T, 2)} ms, Frequenz f = {f} Hz.</p>
        <TonKnopf frequenz={f} name="Ton" />
      </div>
    </div>
  );
}

const PEGEL: readonly [number, string][] = [[20, "Flüstern"], [60, "Gespräch"], [80, "Straßenverkehr"], [100, "Konzert vorn"], [120, "Düsenflugzeug nah"]];

export function PegelBild() {
  const x = (db: number) => 20 + (db / 130) * 440;
  return (
    <svg className="sp-svg" viewBox="0 0 480 190" role="img" aria-label="Skala des Schallpegels: Flüstern 20 dB, Gespräch 60 dB, Straßenverkehr 80 dB, Konzert vorn 100 dB, Düsenflugzeug nah 120 dB. Ab 85 dB Gefahr für das Gehör." style={{ width: "100%", maxWidth: 560, height: "auto", margin: "0 auto" }}>
      <rect x={x(85)} y={20} width={x(130) - x(85)} height={130} fill="#d9480f" opacity={0.16} />
      <text x={x(108)} y={14} textAnchor="middle" fontSize={15} fill="currentColor">Gefahr ab 85 dB</text>
      <line x1={x(0)} x2={x(130)} y1={150} y2={150} stroke="currentColor" strokeWidth={2} />
      {[0, 20, 40, 60, 80, 100, 120].map((d) => (
        <g key={d}><line x1={x(d)} x2={x(d)} y1={150} y2={158} stroke="currentColor" /><text x={x(d)} y={175} textAnchor="middle" fontSize={15} fill="currentColor">{d}</text></g>
      ))}
      <text x={470} y={188} textAnchor="end" fontSize={15} fill="currentColor">dB</text>
      {PEGEL.map(([d, name], i) => {
        const y = 132 - i * 24;
        return (
          <g key={d}>
            <line x1={x(d)} x2={x(d)} y1={y} y2={150} stroke="currentColor" strokeDasharray="3 4" opacity={0.5} />
            <circle cx={x(d)} cy={y} r={6} fill={d >= 85 ? "#d9480f" : "#2563eb"} />
            <text x={d > 70 ? x(d) - 12 : x(d) + 12} y={y + 5} textAnchor={d > 70 ? "end" : "start"} fontSize={15} fill="currentColor">{name}</text>
          </g>
        );
      })}
    </svg>
  );
}

const ARTEN = [
  { name: "Ton", z: { quelle: 1, f: 440, u: 50 }, satz: "Eine reine Sinuskurve: ein einziger Balken." },
  { name: "Klang", z: { quelle: 3 }, satz: "Ein Muster, das sich wiederholt: Grundton und Obertöne in gleichen Abständen." },
  { name: "Geräusch", z: { quelle: 4 }, satz: "Kein Muster: viele Frequenzen durcheinander." },
  { name: "Knall", z: { quelle: 5 }, satz: "Ein kurzer, starker Ausschlag, der schnell verklingt: sehr viele Frequenzen." },
] as const;

export function KlangWidget() {
  const [k, setK] = useState(0);
  const a = ARTEN[k]!;
  const z = normalisiere({ ...a.z, tb: 1, vd: 0.2 });
  const linien = spektrum(z);
  return (
    <div className="erkl-widget">
      <div className="sp-knoepfe" role="group" aria-label="Art des Schalls">
        {ARTEN.map((x, i) => <button key={x.name} type="button" className={"sp-knopf" + (i === k ? " gewaehlt" : "")} aria-pressed={i === k} onClick={() => setK(i)}>{x.name}</button>)}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end", width: "100%" }}>
        <div style={{ flex: "1 1 260px", minWidth: 0 }}><Schirm titel={`Schwingungsbild: ${a.name}`} reihen={[{ name: a.name, farbe: "#6dff9e", punkte: schirm(z) }]} /></div>
        <div style={{ flex: "1 1 260px", minWidth: 0 }}><SpektrumBild linien={linien} /></div>
      </div>
      <p className="erkl-status" role="status" aria-live="polite">{a.satz}{linien.length <= 8 && ` Balken bei ${linien.map(([f]) => f).join(", ")} Hz.`}</p>
    </div>
  );
}

/** Ausschlag des Teilchens mit Ruhelage x0 zur Zeit t (Längswelle) */
const ausschlag = (x0: number, t: number) => 10 * Math.sin(2 * Math.PI * (x0 / 150 - t / 12));

export function TeilchenWidget() {
  const [t, setT] = useState(0);
  const punkte = [];
  for (let i = 0; i < 34; i++) {
    const x0 = 20 + i * 13.5;
    // Jedes Teilchen pendelt um seinen Platz
    const x = x0 + ausschlag(x0, t);
    for (let j = 0; j < 5; j++) punkte.push(<circle key={`${i}-${j}`} cx={x} cy={20 + j * 18} r={i === 14 ? 6 : 4} fill={i === 14 ? "#ea7317" : "#2563eb"} />);
  }
  const tx = (s: number) => 30 + (s / 24) * 430;
  const ty = (s: number) => 60 - ausschlag(20 + 14 * 13.5, s) * 2.2;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 480 112" role="img" aria-label="Teilchen in einer Schallwelle: Dichte und dünne Stellen wandern nach rechts, jedes Teilchen pendelt nur um seinen Platz." style={{ width: "100%", maxWidth: 620, height: "auto", margin: "0 auto" }}>{punkte}</svg>
      <svg className="sp-svg" viewBox="0 0 480 118" role="img" aria-label="Ausschlag des orangen Teilchens über der Zeit: eine Sinuskurve um seinen Platz." style={{ width: "100%", maxWidth: 620, height: "auto", margin: "6px auto 0" }}>
        <text x={8} y={17} fontSize={15}>Orangefarbenes Teilchen: Ausschlag über der Zeit</text>
        <line x1={tx(0)} x2={tx(24)} y1={60} y2={60} stroke="currentColor" opacity={0.5} />
        <line x1={tx(0)} x2={tx(0)} y1={28} y2={92} stroke="currentColor" opacity={0.5} />
        <polyline fill="none" stroke="#ea7317" strokeWidth={2.5} points={Array.from({ length: 4 * t + 1 }, (_, k) => `${tx(k / 4)},${ty(k / 4)}`).join(" ")} />
        <circle cx={tx(t)} cy={ty(t)} r={6} fill="#ea7317" />
        <text x={tx(24)} y={110} textAnchor="end" fontSize={15}>Zeit</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Zeit:" wert={t} text={`${t} Schritte`} min={0} max={24} schritt={1} onChange={setT} />
      </div>
    </div>
  );
}

export function MedienWidget() {
  const [temp, setTemp] = useState(20);
  const stoffe: [string, number][] = [["Luft", schallgeschwindigkeit(0, temp)], ["Wasser", schallgeschwindigkeit(1, 20)], ["Aluminium", schallgeschwindigkeit(2, 20)]];
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 480 120" role="img" aria-label={`Schallgeschwindigkeit: ${stoffe.map(([n, c]) => `${n} ${Math.round(c)} Meter je Sekunde`).join(", ")}.`} style={{ width: "100%", height: "auto" }}>
        {stoffe.map(([name, c], i) => (
          <g key={name}>
            <text x={0} y={25 + i * 40} fontSize={16} fill="currentColor">{name}</text>
            <rect x={92} y={10 + i * 40} width={(c / 5100) * 280} height={20} rx={3} fill="#2563eb" />
            <SvgUnitText x={100 + (c / 5100) * 280} y={25 + i * 40} fontSize={16} fill="currentColor" text={`${Math.round(c)} m/s`} />
          </g>
        ))}
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Temperatur der Luft:" wert={temp} text={`${temp} °C`} min={-20} max={40} schritt={5} onChange={setTemp} />
      </div>
    </div>
  );
}
