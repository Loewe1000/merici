// Widgets für die Erklär-Level des Kurses „Freier Fall und Wurf“: zwei Körper mit und ohne Luft, Fall in gleichen Zeitschritten,
// Wurf mit seinen beiden Teilbewegungen. Jedes hat seinen eigenen Zustand und rechnet mit physik.ts; kein three.js.
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { KOERPER, wegNach } from "./physik";

const de = (v: number, s: number) => v.toFixed(s).replace(".", ",");
const text = { fill: "currentColor", fontSize: 15 } as const;

export function ZweiWidget() {
  const [k, setK] = useState(11);
  const [luft, setLuft] = useState(1);
  const t = k * 0.05, g = 9.81;
  const Y = (s: number) => 34 + Math.min(1.5, s) * 130;
  const koerper = [{ x: 110, name: "Stahlkugel", k: KOERPER[0]!.k }, { x: 270, name: "Styroporkugel", k: KOERPER[2]!.k }];
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 380 250" role="img" style={{ width: "100%", maxWidth: 460 }} aria-label={`Stahlkugel und Styroporkugel nach ${de(t, 2)} Sekunden ${luft ? "in Luft" : "ohne Luft"}.`}>
        <line x1={50} x2={340} y1={Y(1.5) + 12} y2={Y(1.5) + 12} stroke="currentColor" strokeWidth={2} />
        <line x1={50} x2={340} y1={Y(0)} y2={Y(0)} stroke="currentColor" strokeWidth={1} strokeDasharray="4 4" opacity={0.5} />
        {koerper.map((c) => (
          <g key={c.name}>
            <text x={c.x} y={18} textAnchor="middle" style={text}>{c.name}</text>
            <circle cx={c.x} cy={Y(wegNach(t, g, luft ? c.k : 0))} r={11} fill={c.x < 200 ? "#64748b" : "#e2e8f0"} stroke="#475569" />
          </g>
        ))}
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Zeit $t$ =" wert={k} text={`${de(t, 2)} s`} min={0} max={11} schritt={1} onChange={setK} />
        <ErklaerRegler label="Luft in der Röhre:" wert={luft} text={luft ? "ja" : "nein"} min={0} max={1} schritt={1} onChange={setLuft} />
      </div>
    </div>
  );
}

/** Stroboskopaufnahme (g auf 10 m/s² gerundet, damit die Werte glatt sind) und die Geschwindigkeit je Abschnitt im v(t)-Diagramm */
export function StroboWidget() {
  const [n, setN] = useState(3);
  const g = 10, dt = 0.1;
  const Y = (s: number) => 40 + s * 340;
  const X = (t: number) => 208 + t * 500, V = (v: number) => 300 - v * 60;
  const t = n * dt;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 440 340" role="img" style={{ width: "100%", maxWidth: 520 }} aria-label={`Fallende Kugel alle 0,1 Sekunden bis ${de(t, 1)} Sekunden, die Abstände wachsen. Daneben die Geschwindigkeit je Abschnitt über der Zeit: Die Punkte liegen auf einer Ursprungsgeraden.`}>
        <text x={70} y={18} textAnchor="middle" style={text}>Abstand je 0,1 s</text>
        {Array.from({ length: n + 1 }, (_, i) => {
          const s = 0.5 * g * (i * dt) ** 2, davor = 0.5 * g * ((i - 1) * dt) ** 2;
          return (
            <g key={i}>
              <circle cx={40} cy={Y(s)} r={7} fill="#64748b" />
              {i > 0 && <text x={56} y={(Y(s) + Y(davor)) / 2 + 5} style={text}>{`${de((s - davor) * 100, 0)} cm`}</text>}
            </g>
          );
        })}
        <text x={X(0.2)} y={18} textAnchor="middle" style={text}>v in m/s über t in s</text>
        {[1, 2, 3, 4].map((v) => (
          <g key={v}>
            <line x1={X(0)} x2={X(0.4)} y1={V(v)} y2={V(v)} stroke="currentColor" opacity={0.15} />
            <text x={X(0) - 8} y={V(v) + 5} textAnchor="end" style={text}>{v}</text>
          </g>
        ))}
        <polygon points={`${X(0)},${V(0)} ${X(t)},${V(0)} ${X(t)},${V(g * t)}`} fill="#2563eb" opacity={0.18} />
        <line x1={X(0)} x2={X(0.42)} y1={V(0)} y2={V(0)} stroke="currentColor" />
        <line x1={X(0)} x2={X(0)} y1={V(0)} y2={V(4.2)} stroke="currentColor" />
        <line x1={X(0)} y1={V(0)} x2={X(t)} y2={V(g * t)} stroke="#2563eb" strokeWidth={3} />
        {[0.1, 0.2, 0.3, 0.4].map((w) => <text key={w} x={X(w)} y={V(0) + 20} textAnchor="middle" style={text}>{de(w, 1)}</text>)}
        {Array.from({ length: n }, (_, i) => {
          const m = (i + 0.5) * dt;
          return <circle key={i} cx={X(m)} cy={V(g * m)} r={6} fill="#d97706" />;
        })}
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Zeit $t$ =" wert={n} text={`${de(t, 1)} s`} min={1} max={4} schritt={1} onChange={setN} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text={`Fläche unter der Geraden: $\\frac{1}{2} \\cdot ${de(t, 1).replace(",", "{,}")}\\,\\mathsf{s} \\cdot ${de(g * t, 0)}\\,\\mathsf{\\frac{m}{s}} = ${de(0.5 * g * t * t, 2).replace(",", "{,}")}\\,\\mathsf{m}$`} />
        </p>
      </div>
    </div>
  );
}

export function WurfWidget() {
  const [k, setK] = useState(5);
  const g = 9.81, v0 = 2, dt = 0.05;
  const X = (x: number) => 60 + x * 340, Y = (y: number) => 40 + y * 230;
  const t = k * dt;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 440 300" role="img" style={{ width: "100%", maxWidth: 500 }} aria-label={`Waagerechter Wurf nach ${de(t, 2)} Sekunden. Die Punkte oben haben gleiche Abstände, die Punkte links werden nach unten immer weiter auseinander.`}>
        <text x={X(0.45)} y={16} textAnchor="middle" style={text}>Anteil nach rechts</text>
        <text x={16} y={Y(0.5)} textAnchor="middle" style={text} transform={`rotate(-90 16 ${Y(0.5)})`}>Anteil nach unten</text>
        {Array.from({ length: k + 1 }, (_, i) => {
          const x = v0 * i * dt, y = 0.5 * g * (i * dt) ** 2;
          return (
            <g key={i}>
              <circle cx={X(x)} cy={28} r={4} fill="#138a5c" />
              <circle cx={38} cy={Y(y)} r={4} fill="#d97706" />
              <circle cx={X(x)} cy={Y(y)} r={i === k ? 8 : 5} fill="#2563eb" />
              {i === k && <path d={`M ${X(x)} 28 V ${Y(y)} H 38`} fill="none" stroke="currentColor" strokeDasharray="4 4" opacity={0.6} />}
            </g>
          );
        })}
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Zeit $t$ =" wert={k} text={`${de(t, 2)} s`} min={0} max={9} schritt={1} onChange={setK} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text={`Nach rechts $x = ${de(v0 * t, 2).replace(",", "{,}")}\\,\\mathsf{m}$, nach unten $y = ${de(0.5 * g * t * t, 2).replace(",", "{,}")}\\,\\mathsf{m}$.`} />
        </p>
      </div>
    </div>
  );
}

/** Waagerechter Wurf: v_x bleibt v0, v_y wächst wie beim freien Fall */
export function WurfTempoWidget() {
  const [k, setK] = useState(4);
  const v0 = k / 2, g = 9.81;
  const X = (t: number) => 34 + t * 360, Y = (v: number) => 190 - v * 30;
  const bild = (wohin: string, index: string, von: number, bis: number, farbe: string) => (
    <svg className="sp-svg" viewBox="0 0 220 220" role="img" style={{ width: "100%", maxWidth: 260 }} aria-label={`Geschwindigkeit ${wohin} über der Zeit`}>
      <text x={110} y={18} textAnchor="middle" style={text}>{wohin}: <tspan fontStyle="italic">v</tspan><tspan dy={3} fontSize={11} fontStyle="italic">{index}</tspan><tspan dy={-3}> in m/s</tspan></text>
      <path d={`M ${X(0)} ${Y(5)} V ${Y(0)} H ${X(0.48)}`} fill="none" stroke="currentColor" />
      {[1, 2, 3, 4, 5].map((v) => <text key={v} x={X(0) - 6} y={Y(v) + 5} textAnchor="end" style={text}>{v}</text>)}
      {[0.2, 0.4].map((t) => <text key={t} x={X(t)} y={Y(0) + 20} textAnchor="middle" style={text}>{`${de(t, 1)} s`}</text>)}
      <line x1={X(0)} y1={Y(von)} x2={X(0.45)} y2={Y(bis)} stroke={farbe} strokeWidth={3} />
    </svg>
  );
  return (
    <div className="erkl-widget">
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
        {bild("nach rechts", "x", v0, v0, "#138a5c")}
        {bild("nach unten", "y", 0, g * 0.45, "#d97706")}
      </div>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Abwurfgeschwindigkeit $v_{0}$ =" wert={k} text={`${de(v0, 1)} m/s`} min={2} max={8} schritt={1} onChange={setK} />
      </div>
    </div>
  );
}
