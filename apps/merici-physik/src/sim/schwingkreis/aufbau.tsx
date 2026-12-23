// Bilder zum Aufbau des Schwingkreises für die Erklär-Level: Schaltbild mit Umschalter, Zeichnung des Tischaufbaus und Schaltung mit Sinusgenerator.
import { useState } from "react";
import { normalisiere } from "./physik";
import { Schaltbild } from "./panel";
import "../ui/sim.css";

export function AufbauWidget() {
  const [schwingen, setSchwingen] = useState(false);
  const z = normalisiere({ schwingen, R: 0 });
  return (
    <div className="erkl-widget">
      <Schaltbild z={z} uC={z.U0} i={0} iRef={1} uRef={z.U0} />
      <div className="sp-knoepfe" role="group" aria-label="Umschalter">
        {[false, true].map((s) => <button key={String(s)} type="button" className={"sp-knopf" + (s === schwingen ? " gewaehlt" : "")} aria-pressed={s === schwingen} onClick={() => setSchwingen(s)}>{s ? "Schwingen" : "Laden"}</button>)}
      </div>
    </div>
  );
}

export function GeneratorBild() {
  const z = normalisiere({ betrieb: 1 });
  return (
    <div className="erkl-widget">
      <Schaltbild z={z} uC={z.UG} i={0} iRef={1} uRef={z.UG} />
    </div>
  );
}

const schrift = { fontSize: 20, fill: "var(--ink)" } as const;
const klein = { fontSize: 16, fill: "var(--ink)" } as const;

/** Tischaufbau, verdrahtet wie das Schaltbild darüber: Jedes Gerät hängt an zwei Leitungen.
 *  Knoten A (rot): Umschalter Mitte, Kondensator oben, Oszilloskop. Knoten B (schwarz): Kondensator unten, Netzgerät, Spule, Oszilloskop. */
export function TischBild() {
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 720 430" role="img" aria-label="Aufbau auf dem Tisch: Vom Netzgerät führt eine Leitung zum Kontakt Laden des Umschalters und eine zum Kondensator. Von der Mitte des Umschalters führt eine Leitung zum Kondensator. Die Spule liegt mit je einer Leitung am Kontakt Schwingen und am Kondensator. Das Oszilloskop liegt mit zwei Leitungen am Kondensator." style={{ width: "100%", height: "auto" }}>
        {/* Geräte */}
        <rect x={20} y={130} width={120} height={120} rx={8} fill="#8d99a6" stroke="var(--ink)" strokeWidth={2} />
        <rect x={32} y={144} width={96} height={32} rx={3} fill="#10251a" />
        <text x={80} y={167} textAnchor="middle" fontSize={20} fill="#7dff9a">9,0 V</text>
        <rect x={268} y={30} width={184} height={52} rx={8} fill="#4b5563" />
        <rect x={310} y={150} width={100} height={110} rx={10} fill="#2f6f8f" stroke="var(--ink)" strokeWidth={2} />
        <rect x={580} y={140} width={90} height={110} rx={10} fill="#c87b3a" stroke="var(--ink)" strokeWidth={2} />
        {[592, 604, 616, 628, 640, 652].map((x) => <line key={x} x1={x} x2={x} y1={166} y2={224} stroke="#7a4417" strokeWidth={3} />)}
        <rect x={266} y={330} width={188} height={96} rx={10} fill="#d7dce2" stroke="var(--ink)" strokeWidth={2} />
        <rect x={278} y={358} width={120} height={58} rx={4} fill="#06140d" />
        <path d="M 282 387 q 9 -40 19 0 t 19 0 t 19 0 t 19 0 t 19 0 t 19 0" fill="none" stroke="#4ea1ff" strokeWidth={3} />
        {[374, 398].map((y) => <circle key={y} cx={426} cy={y} r={9} fill="#4b5563" />)}
        {/* Leitungen */}
        <g fill="none" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round">
          <path d="M 112 214 H 180 V 56 H 290" stroke="#d97706" />
          <path d="M 112 236 H 200 V 290 H 360 V 246" stroke="#111827" />
          <path d="M 360 56 V 164" stroke="#c0392b" />
          <path d="M 430 56 H 625 V 154" stroke="#2563eb" />
          <path d="M 625 236 V 290 H 360" stroke="#111827" />
          <path d="M 360 122 H 500 V 344 H 430" stroke="#c0392b" />
          <path d="M 360 290 H 240 V 344 H 300" stroke="#111827" />
        </g>
        {/* Umschalterhebel (steht auf Laden) und Buchsen */}
        <line x1={360} y1={56} x2={294} y2={56} stroke="#e5e7eb" strokeWidth={8} strokeLinecap="round" />
        {([[290, 56, "#d97706"], [360, 56, "#c0392b"], [430, 56, "#2563eb"], [112, 214, "#d97706"], [112, 236, "#111827"], [360, 164, "#c0392b"], [360, 246, "#111827"], [625, 154, "#2563eb"], [625, 236, "#111827"], [430, 344, "#c0392b"], [300, 344, "#111827"]] as const).map(([x, y, f]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={8} fill={f} stroke="#fff" strokeWidth={2} />)}
        {[[360, 122], [360, 290]].map(([x, y]) => <circle key={y} cx={x} cy={y} r={6.5} fill={y === 122 ? "#c0392b" : "#111827"} />)}
        {/* Beschriftung */}
        <text x={80} y={118} textAnchor="middle" style={schrift}>Netzgerät</text>
        <text x={360} y={20} textAnchor="middle" style={schrift}>Umschalter</text>
        <text x={270} y={103} textAnchor="middle" style={klein}>Laden</text>
        <text x={452} y={103} textAnchor="middle" style={klein}>Schwingen</text>
        <text x={300} y={212} textAnchor="end" style={schrift}>Kondensator</text>
        <text x={625} y={128} textAnchor="middle" style={schrift}>Spule</text>
        <text x={256} y={400} textAnchor="end" style={schrift}>Oszilloskop</text>
      </svg>
    </div>
  );
}
