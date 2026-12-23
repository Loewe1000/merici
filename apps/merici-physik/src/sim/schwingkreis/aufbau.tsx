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

const schrift = { fontSize: 19, fill: "var(--ink)" } as const;

export function TischBild() {
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 680 300" role="img" aria-label="Aufbau auf dem Tisch: Netzgerät, Umschalter, Kondensator, Spule mit Eisenkern und Oszilloskop, mit Kabeln verbunden" style={{ width: "100%", height: "auto" }}>
        <rect x={4} y={236} width={672} height={14} rx={3} fill="#b98d5e" />
        {/* Kabel */}
        <g fill="none" strokeWidth={4} strokeLinecap="round">
          <path d="M 112 206 C 130 256, 185 256, 196 214" stroke="#c0392b" />
          <path d="M 232 214 C 240 252, 272 250, 280 206" stroke="#c0392b" />
          <path d="M 314 162 C 330 112, 378 112, 392 168" stroke="#2c3e50" />
          <path d="M 326 206 C 370 266, 460 262, 508 206" stroke="#2c3e50" />
        </g>
        {/* Netzgerät */}
        <rect x={20} y={140} width={112} height={96} rx={8} fill="#8d99a6" stroke="var(--ink)" strokeWidth={2} />
        <rect x={32} y={152} width={88} height={30} rx={3} fill="#10251a" />
        <text x={76} y={174} textAnchor="middle" fontSize={20} fill="#7dff9a">9,0 V</text>
        <circle cx={52} cy={208} r={9} fill="#2c3e50" /><circle cx={112} cy={206} r={7} fill="#c0392b" />
        {/* Umschalter auf Brett */}
        <rect x={178} y={214} width={76} height={22} rx={4} fill="#4b5563" />
        <line x1={214} y1={214} x2={238} y2={178} stroke="var(--ink)" strokeWidth={6} strokeLinecap="round" />
        <circle cx={240} cy={175} r={7} fill="#c0392b" />
        {/* Kondensator */}
        <g transform="translate(-16 0)">
        <rect x={278} y={160} width={80} height={76} rx={8} fill="#2f6f8f" stroke="var(--ink)" strokeWidth={2} />
        <circle cx={296} cy={204} r={6} fill="#c0392b" /><circle cx={342} cy={204} r={6} fill="#111" /><circle cx={330} cy={163} r={6} fill="#111" />
        </g>
        {/* Spule mit Eisenkern */}
        <g transform="translate(-14 0)">
        <rect x={380} y={188} width={104} height={14} fill="#6b7280" stroke="var(--ink)" />
        <rect x={398} y={162} width={68} height={66} rx={8} fill="#c87b3a" stroke="var(--ink)" strokeWidth={2} />
        {[408, 418, 428, 438, 448, 456].map((x) => <line key={x} x1={x} x2={x} y1={164} y2={226} stroke="#7a4417" strokeWidth={3} />)}
        <rect x={392} y={228} width={80} height={8} fill="#374151" />
        </g>
        {/* Oszilloskop */}
        <rect x={500} y={104} width={164} height={132} rx={10} fill="#d7dce2" stroke="var(--ink)" strokeWidth={2} />
        <rect x={512} y={116} width={140} height={84} rx={4} fill="#06140d" />
        <path d="M 516 158 q 11 -52 22 0 t 22 0 t 22 0 t 22 0 t 22 0 t 22 0" fill="none" stroke="#4ea1ff" strokeWidth={3} />
        <circle cx={508} cy={206} r={6} fill="#111" />
        {[552, 588, 624].map((x) => <circle key={x} cx={x} cy={218} r={8} fill="#4b5563" />)}
        {/* Beschriftung */}
        <text x={76} y={128} textAnchor="middle" style={schrift}>Netzgerät</text>
        <text x={216} y={154} textAnchor="middle" style={schrift}>Umschalter</text>
        <text x={302} y={280} textAnchor="middle" style={schrift}>Kondensator</text>
        <text x={418} y={146} textAnchor="middle" style={schrift}>Spule mit Kern</text>
        <text x={582} y={90} textAnchor="middle" style={schrift}>Oszilloskop</text>
      </svg>
    </div>
  );
}
