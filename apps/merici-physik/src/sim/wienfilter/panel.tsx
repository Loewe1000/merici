// Anzeigen zu Wien-Filter und Massenspektrometer: Schirmende der Ablenkröhre (mit Lupe um die Nulllinie) und Detektor des Spektrometers
// (ganzes Spektrum und Lupe um den höchsten Peak). Die Lage eines Peaks steht nirgends als Zahl.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { PanelProps } from "../ui/panelTyp";
import { K, hauptPeak, normalisiere, peaks, signal, spuren, type WienZustand } from "./physik";

export const FARBEN = ["#2563eb", "#138a5c", "#d23b2f"];
const de = (v: number, n = 0) => v.toFixed(n).replace(".", ",").replace("-", "−");

/** Schriftfaktor --sk auch nach der Höhe: In flachen Karten (Hochformat) verkleinert die Höhe das Bild, die Breite allein verrät das nicht. */
function useSchrift(b: number, h: number) {
  const ref = useRef<SVGSVGElement>(null);
  const [sk, setSk] = useState(1);
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const ro = new ResizeObserver(() => {
      const r = svg.getBoundingClientRect();
      if (r.width && r.height) setSk(Math.min(1.8, Math.max(1, b / r.width, h / r.height)));
    });
    ro.observe(svg);
    return () => ro.disconnect();
  }, [b, h]);
  return { ref, stil: { "--sk": sk.toFixed(2) } as CSSProperties };
}

/** Senkrechte Skala in mm: von/bis, Höhe H, Zahlen alle `zahlen` mm */
function Skala({ x, mm, H, oben, zahlen, striche }: { x: number; mm: number; H: number; oben: number; zahlen: number; striche: number }) {
  const y = (v: number) => oben + H / 2 - (v / mm) * (H / 2);
  const werte = Array.from({ length: Math.floor((2 * mm) / striche) + 1 }, (_, i) => -mm + i * striche).map((v) => Math.round(v * 10) / 10);
  return (
    <g>
      <line x1={x} x2={x} y1={oben} y2={oben + H} stroke="var(--ink)" strokeWidth={1.5} />
      {werte.map((v) => {
        const gross = Math.abs(v % zahlen) < 1e-6;
        return (
          <g key={v}>
            <line x1={x} x2={x + (gross ? 14 : 7)} y1={y(v)} y2={y(v)} stroke="var(--ink)" strokeWidth={v === 0 ? 3 : 1} />
            {gross && <text className="t17" x={x - 6} y={y(v) + 5} textAnchor="end">{de(v)}</text>}
          </g>
        );
      })}
    </g>
  );
}

function Schirm({ z }: { z: WienZustand }) {
  const { ref, stil } = useSchrift(360, 272);
  const s = spuren(z);
  const H = 220, oben = 34;
  const gross = 45, klein = 6;
  const farbe = (i: number) => (z.quelle === 1 ? FARBEN[i]! : "#2563eb");
  const punkte = s.flatMap((x, i) => (x.y === null ? [] : [{ mm: x.y * 1000, farbe: farbe(i) }]));
  const y = (v: number, mm: number) => oben + H / 2 - (v / mm) * (H / 2);
  const fleck = (cx: number, mm: number, p: { mm: number; farbe: string }, i: number) => Math.abs(p.mm) <= mm
    ? <ellipse key={i} cx={cx} cy={y(p.mm, mm)} rx={16} ry={mm === klein ? 9 : 4} fill={p.farbe} opacity={0.85} />
    : <text className="t17" key={i} x={cx} y={p.mm > 0 ? oben + 14 : oben + H - 4} textAnchor="middle" style={{ fill: p.farbe }}>{p.mm > 0 ? "▲" : "▼"}</text>;
  return (
    <section className="sp-karte" aria-labelledby="wf-schirm">
      <h3 id="wf-schirm">Ende des Leuchtschirms</h3>
      <svg ref={ref} className="sp-svg" viewBox="0 0 360 272" role="img" aria-label="Ende des Leuchtschirms von vorn: links der ganze Schirm in Millimetern, rechts die Lupe um die Nulllinie.">
        <g style={stil}>
        <text className="t17" x={90} y={18} textAnchor="middle">Schirm (mm)</text>
        <text className="t17" x={270} y={18} textAnchor="middle">Lupe um 0 (mm)</text>
        <Skala x={62} mm={gross} H={H} oben={oben} zahlen={20} striche={5} />
        <Skala x={242} mm={klein} H={H} oben={oben} zahlen={2} striche={0.5} />
        <line x1={256} x2={336} y1={oben + H / 2} y2={oben + H / 2} stroke="var(--muted)" strokeDasharray="4 4" />
        {punkte.map((p, i) => fleck(112, gross, p, i))}
        {punkte.map((p, i) => fleck(296, klein, p, i))}
        </g>
      </svg>
      {z.quelle === 1 && (
        <p className="sp-hinweis">
          {["blau", "grün", "rot"].map((name, i) => <span key={name} style={{ color: FARBEN[i], fontWeight: 600 }}>{`${name}: ${de(K.gemischt[i]! / 1e7, 1)}`}{" · "}</span>)}
          in 10⁷ m/s
        </p>
      )}
      <p className="sp-hinweis" role="status">
        {punkte.length === 0 ? "Kein Fleck: Am Schirmende kommt kein Strahl an." : "Der Strahl geht geradeaus, wenn der Fleck genau auf der Null liegt."}
      </p>
    </section>
  );
}

/** Detektorsignal zwischen a und b (m) als Pfad */
function pfad(z: WienZustand, a: number, b: number, x0: number, w: number, y0: number, h: number, n: number) {
  const ps = peaks(z).filter((p) => p.sichtbar);
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = a + ((b - a) * i) / n;
    return `${i ? "L" : "M"}${(x0 + (w * i) / n).toFixed(1)},${(y0 - h * Math.min(1, signal(x, ps))).toFixed(1)}`;
  }).join("");
}

function Detektor({ z }: { z: WienZustand }) {
  const { ref, stil } = useSchrift(480, 300);
  const haupt = hauptPeak(z);
  const L = 20, B = 440;
  // Bei Neon reicht die Lupe über beide Isotope, bei der unbekannten Probe bleibt sie eng für das genaue Ablesen
  const breite = z.probe === 0 ? 8 : 4;
  const von = haupt ? Math.max(0, Math.round(haupt.x * 100) - 2) : 0;
  const bis = von + breite;
  const X = (cm: number) => L + (cm / 40) * B;
  const XL = (cm: number) => L + ((cm - von) / breite) * B;
  return (
    <section className="sp-karte" aria-labelledby="wf-detektor">
      <h3 id="wf-detektor">Detektor</h3>
      <svg ref={ref} className="sp-svg" viewBox="0 0 480 300" role="img" aria-label="Signal des Detektors über dem Abstand x vom Spalt. Oben der ganze Detektor von 0 bis 40 cm, unten eine Lupe um den höchsten Peak.">
        <g style={stil}>
        <text className="t17" x={L} y={18}>Signal über dem Abstand x vom Spalt (cm)</text>
        <path d={pfad(z, 0, 0.4, L, B, 108, 80, 1600)} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
        <line x1={L} x2={L + B} y1={110} y2={110} stroke="var(--ink)" />
        {Array.from({ length: 9 }, (_, i) => i * 5).map((c) => (
          <g key={c}><line x1={X(c)} x2={X(c)} y1={110} y2={117} stroke="var(--ink)" /><text className="t17" x={X(c)} y={135} textAnchor="middle">{c}</text></g>
        ))}
        {haupt ? (
          <g>
            <rect x={X(von)} y={24} width={X(bis) - X(von)} height={86} fill="none" stroke="var(--muted)" strokeDasharray="4 3" />
            <text className="t17" x={L} y={160}>Lupe {z.probe === 0 ? "um die Peaks" : "um den höchsten Peak"} (cm)</text>
            <path d={pfad(z, von / 100, bis / 100, L, B, 260, 88, 700)} fill="none" stroke="var(--ink)" strokeWidth={2} />
            <line x1={L} x2={L + B} y1={262} y2={262} stroke="var(--ink)" />
            {Array.from({ length: breite * 10 + 1 }, (_, i) => i).map((i) => {
              const c = von + i / 10;
              return (
                <g key={i}>
                  <line x1={XL(c)} x2={XL(c)} y1={262} y2={262 + (i % 10 === 0 ? 14 : i % 5 === 0 ? 10 : 6)} stroke="var(--ink)" />
                  {i % 10 === 0 && <text className="t17" x={XL(c)} y={292} textAnchor="middle">{de(c)}</text>}
                </g>
              );
            })}
          </g>
        ) : <text className="t17" x={L} y={180}>Der höchste Peak trifft den Detektor nicht.</text>}
        </g>
      </svg>
      <p className="sp-hinweis">Der Detektor reicht von 2 cm bis 40 cm. Die Höhe eines Peaks zeigt, wie viele Ionen dort ankommen.</p>
    </section>
  );
}

export default function WienPanel({ zustand }: PanelProps) {
  const z = normalisiere(zustand);
  return (
    <div className="sim-panel" aria-label={z.versuch === 1 ? "Detektor des Massenspektrometers" : "Leuchtschirm der Ablenkröhre"}>
      {z.versuch === 1 ? <Detektor z={z} /> : <Schirm z={z} />}
    </div>
  );
}

