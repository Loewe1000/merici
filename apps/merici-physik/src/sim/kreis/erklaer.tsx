// Widgets für die Erklär-Level der Kreisbewegung: Größen auf dem Kreis, Richtung von Geschwindigkeit und Änderung, Kraftformel.
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { zentripetalkraft } from "./physik";

const de = (v: number, s: number) => v.toFixed(s).replace(".", ",");
const tx = (v: number, s: number) => de(v, s).replace(",", "{,}");

function Pfeil({ x1, y1, x2, y2, farbe }: { x1: number; y1: number; x2: number; y2: number; farbe: string }) {
  const w = Math.atan2(y2 - y1, x2 - x1);
  const spitze = (d: number) => `${x2 - 12 * Math.cos(w + d)},${y2 - 12 * Math.sin(w + d)}`;
  return (
    <g stroke={farbe} fill={farbe}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="3.5" />
      <path d={`M${x2},${y2} L${spitze(0.45)} L${spitze(-0.45)} z`} stroke="none" />
    </g>
  );
}

export function GroessenWidget() {
  const [rk, setR] = useState(25);
  const [tk, setT] = useState(10);
  const r = rk / 100, T = tk / 10, v = (2 * Math.PI * r) / T;
  const R = rk * 2.4;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 300 220" role="img" aria-label="Kreisbahn mit Radius r, der Umfang ist der Weg eines Umlaufs">
        <circle cx="150" cy="110" r={R} fill="none" stroke="#2563eb" strokeWidth="3" />
        <line x1="150" y1="110" x2={150 + R} y2="110" stroke="currentColor" strokeWidth="2" />
        <circle cx="150" cy="110" r="4" fill="currentColor" />
        <circle cx={150 + R} cy="110" r="10" fill="#2f6db5" />
        <text className="kursiv" x={150 + R / 2} y="102" fontSize="17" textAnchor="middle" fill="currentColor">r</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Radius $r$ =" wert={rk} text={`${rk} cm`} min={10} max={40} schritt={5} onChange={setR} />
        <ErklaerRegler label="Umlaufdauer $T$ =" wert={tk} text={`${de(T, 1)} s`} min={5} max={30} schritt={1} onChange={setT} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text={`Ein Umlauf ist $2 \\pi r = ${tx(2 * Math.PI * r, 2)}\\,\\mathsf{m}$ lang. Damit ist $v = ${tx(v, 2)}\\,\\mathsf{\\frac{m}{s}}$ und $f = ${tx(1 / T, 2)}\\,\\mathsf{Hz}$.`} />
        </p>
      </div>
    </div>
  );
}

export function RichtungWidget() {
  const [grad, setGrad] = useState(60);
  const R = 80, L = 62, cx = 130, cy = 130;
  const punkt = (w: number) => ({ x: cx + R * Math.cos(w), y: cy - R * Math.sin(w), vx: -L * Math.sin(w), vy: -L * Math.cos(w) });
  const mitte = Math.PI / 2, halb = (grad * Math.PI) / 360;
  const a = punkt(mitte - halb), b = punkt(mitte + halb);
  // Rechts daneben: beide Geschwindigkeiten vom selben Punkt aus, Änderung von der alten zur neuen Spitze
  const ox = 345, oy = 100, k = 1.3;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 440 230" role="img" aria-label="Links: Geschwindigkeit an zwei Stellen der Kreisbahn. Rechts: Die Änderung der Geschwindigkeit zeigt zur Kreismitte.">
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="var(--line-strong)" strokeDasharray="5 6" strokeWidth="1.5" />
        <circle cx={cx} cy={cy} r="4" fill="currentColor" />
        <text x={cx} y={cy + 20} textAnchor="middle" fontSize="14" fill="currentColor">Mitte</text>
        {[a, b].map((q, i) => <g key={i}><circle cx={q.x} cy={q.y} r="7" fill="#2f6db5" /><Pfeil x1={q.x} y1={q.y} x2={q.x + q.vx} y2={q.y + q.vy} farbe={i ? "#138a5c" : "#6b7280"} /></g>)}
        <Pfeil x1={ox} y1={oy} x2={ox + a.vx * k} y2={oy + a.vy * k} farbe="#6b7280" />
        <Pfeil x1={ox} y1={oy} x2={ox + b.vx * k} y2={oy + b.vy * k} farbe="#138a5c" />
        <Pfeil x1={ox + a.vx * k} y1={oy + a.vy * k} x2={ox + b.vx * k} y2={oy + b.vy * k} farbe="#d23b2f" />
        <text x="345" y="184" textAnchor="middle" fontSize="14" fill="currentColor">grau: vorher</text>
        <text x="345" y="203" textAnchor="middle" fontSize="14" fill="#138a5c">grün: nachher</text>
        <text x="345" y="222" textAnchor="middle" fontSize="14" fill="#d23b2f">rot: Änderung</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Winkel zwischen den beiden Stellen =" wert={grad} text={`${grad}°`} min={20} max={90} schritt={5} onChange={setGrad} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text="Die Pfeile sind gleich lang, zeigen aber in verschiedene Richtungen. Die rote Änderung zeigt nach unten, zur Mitte der Bahn zwischen den beiden Stellen." />
        </p>
      </div>
    </div>
  );
}

export function FormelWidget() {
  const [mk, setM] = useState(10);
  const [rk, setR] = useState(20);
  const [vk, setV] = useState(10);
  const m = mk / 100, r = rk / 100, v = vk / 10;
  const F = zentripetalkraft(m, r, v / (2 * Math.PI * r));
  return (
    <div className="erkl-widget">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 5rem", gap: 8, alignItems: "center" }}>
        <span style={{ height: 18, background: "var(--line)", borderRadius: 4 }}><span style={{ display: "block", height: "100%", width: `${Math.min(100, (100 * F) / 10)}%`, background: "#d23b2f", borderRadius: 4 }} /></span>
        <span style={{ textAlign: "right" }}>{de(F, 2)} N</span>
      </div>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Masse $m$ =" wert={mk} text={`${de(m, 2)} kg`} min={5} max={25} schritt={5} onChange={setM} />
        <ErklaerRegler label="Geschwindigkeit $v$ =" wert={vk} text={`${de(v, 1)} m/s`} min={5} max={30} schritt={5} onChange={setV} />
        <ErklaerRegler label="Radius $r$ =" wert={rk} text={`${de(r, 2)} m`} min={10} max={50} schritt={5} onChange={setR} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text={`$F = \\frac{m v^{2}}{r} = \\frac{${tx(m, 2)}\\,\\mathsf{kg} \\cdot (${tx(v, 1)}\\,\\mathsf{\\frac{m}{s}})^{2}}{${tx(r, 2)}\\,\\mathsf{m}} = ${tx(F, 2)}\\,\\mathsf{N}$`} />
        </p>
      </div>
    </div>
  );
}

export function KarussellWidget() {
  const [grad, setGrad] = useState(30);
  const a = (grad * Math.PI) / 180;
  const G = 90, quer = G * Math.tan(a), kette = G / Math.cos(a);
  const sx = 240, sy = 150; // Sitz
  const ax = sx - 120 * Math.sin(a), ay = sy - 120 * Math.cos(a); // Aufhängung
  const kx = sx - kette * Math.sin(a), ky = sy - G;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 360 270" style={{ maxWidth: 420 }} role="img" aria-label="Kettenkarussell: Gewichtskraft nach unten, Kettenkraft schräg nach oben innen, zusammen eine Kraft waagerecht zur Mitte">
        <line x1="40" y1="20" x2="40" y2="250" stroke="var(--line-strong)" strokeDasharray="6 6" strokeWidth="2" />
        <text x="48" y="260" fontSize="15" fill="currentColor">Drehachse</text>
        <line x1="40" y1={ay} x2={ax} y2={ay} stroke="currentColor" strokeWidth="3" />
        <line x1={ax} y1={ay} x2={sx} y2={sy} stroke="currentColor" strokeWidth="1.5" />
        <line x1={kx} y1={ky} x2={sx - quer} y2={sy} stroke="var(--line-strong)" strokeDasharray="4 4" />
        <line x1={sx} y1={sy + G} x2={sx - quer} y2={sy} stroke="var(--line-strong)" strokeDasharray="4 4" />
        <Pfeil x1={sx} y1={sy} x2={sx} y2={sy + G} farbe="#6b7280" />
        <Pfeil x1={sx} y1={sy} x2={kx} y2={ky} farbe="#2563eb" />
        <Pfeil x1={sx} y1={sy} x2={sx - quer} y2={sy} farbe="#d23b2f" />
        <circle cx={sx} cy={sy} r="9" fill="#2f6db5" />
        <text x={sx + 10} y={sy + G - 8} fontSize="15" fill="currentColor">Gewicht</text>
        <text x={kx + 12} y={ky + 6} fontSize="15" fill="#2563eb">Kette</text>
        <text x={sx + 14} y={sy + 5} fontSize="15" fill="#d23b2f">rot: zur Mitte</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Neigung der Kette =" wert={grad} text={`${grad}°`} min={10} max={50} schritt={5} onChange={setGrad} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text={`Die rote Kraft zur Mitte ist ${de(Math.tan(a), 2)}-mal so groß wie das Gewicht. Für mehr Tempo braucht es mehr davon.`} />
        </p>
      </div>
    </div>
  );
}
