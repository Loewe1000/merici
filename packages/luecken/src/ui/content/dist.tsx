// Säulendiagramm einer diskreten Verteilung (Binomialverteilung, Wahrscheinlichkeitsverteilung einer Zufallsgröße):
// Säulen der Breite 1 um k, mehrere Reihen übereinander an einer gemeinsamen x-Achse, hervorgehobene Bereiche und
// Ränder k ± 0,5 (Stetigkeitskorrektur). Nur Anzeige.
import type { DistContent, DistSeries } from "../../content/types";
import { distPmf } from "../../content/dist";
import { clamp, fmt, textWidth, useWidth } from "./geometry";
import { svgName } from "./mathName";
import { SvgUnitText } from "./svgUnit";
import { hasUnitFraction } from "../../content/unitLabel";

/** Standardbereich: wo die Wahrscheinlichkeit nennenswert ist (bei Verteilungen mit Werten alle) */
function defaultRange(series: DistSeries): [number, number] {
  const { start, p } = distPmf(series);
  if (!p.length) return [0, 1];
  if (!series.binom) return [start, start + p.length - 1];
  const top = Math.max(...p);
  let lo = 0, hi = p.length - 1;
  while (lo < hi && p[lo] < top * 0.004) lo++;
  while (hi > lo && p[hi] < top * 0.004) hi--;
  return [Math.max(0, lo - 1), Math.min(p.length - 1, hi + 1)];
}

/** runde Obergrenze und Schritt der Höhenachse */
function niceMax(max: number): { top: number; step: number } {
  const steps = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1];
  const step = steps.find((s) => max / s <= 6) ?? 1;
  return { top: Math.min(1, Math.max(step, Math.ceil(max / step - 1e-9) * step)), step };
}

const SERIES_CLASS = ["s0", "s1", "s2"];

/**
 * Wert über der Säule: exakt, sonst als Bruch (kleiner Nenner), sonst gerundet mit ≈. Gerundete Werte würden beim Addieren
 * falsche Summen ergeben (0,438 + 0,313 = 0,751 statt 0,75).
 */
export function valueText(p: number): string {
  if (Math.abs(p * 1000 - Math.round(p * 1000)) < 1e-9) return fmt(Number(p.toFixed(3)));
  for (let den = 2; den <= 100; den++) {
    const z = Math.round(p * den);
    if (z > 0 && Math.abs(z / den - p) < 1e-12) return `${z}/${den}`;
  }
  return "≈ " + fmt(Number(p.toFixed(3)));
}

export function DistView({ node }: { node: DistContent }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const series = node.series.slice(0, 3);
  const ranges = series.map(defaultRange);
  const from = node.from ?? Math.min(...ranges.map((r) => r[0]));
  const to = node.to ?? Math.max(...ranges.map((r) => r[1]));
  const count = Math.max(1, to - from + 1);
  const pmfs = series.map((s) => distPmf(s));
  const prob = (si: number, k: number) => pmfs[si].p[k - pmfs[si].start] ?? 0;
  const W = Math.max(280, Math.min(measured, 560));
  const yNums = node.yNumbers !== false;
  const L = yNums ? 52 : 20, R = 22;
  const u = (W - L - R) / count;
  const X = (k: number) => L + (k - from + 0.5) * u; // Mitte der Säule k
  const edgeX = (v: number) => L + (v - from + 0.5) * u; // Stelle v auf der x-Achse
  const panelH = series.length > 1 ? 130 : 190;
  const gapH = 38;
  const T = 26 + (hasUnitFraction(node.yLabel) ? 14 : 0);
  const labelOf = (s: DistSeries) => s.label ?? (s.binom ? `n = ${fmt(s.binom.n)}, p = ${fmt(s.binom.p)}` : "");
  const hasLabel = series.some((s) => labelOf(s));
  const panelTop = (si: number) => T + si * (panelH + gapH) + (hasLabel ? 14 : 0);
  const fracX = hasUnitFraction(node.xLabel);
  const B = 34 + (node.xLabel ? 22 : 0) + (fracX ? 10 : 0);
  const H = panelTop(series.length - 1) + panelH + B;
  const hi = (k: number) => (node.highlight ?? []).some(([a, b]) => k >= a && k <= b);
  const edgeSet = new Set(node.edges ?? []);

  // x-Beschriftung: jede k, die Platz hat
  const labelW = Math.max(...[from, to].map((k) => textWidth(fmt(k), 15))) + 8;
  const every = [1, 2, 5, 10, 20, 25, 50, 100].find((k) => k * u >= labelW) ?? 100;

  const description = `Säulendiagramm ${series.length > 1 ? "der Verteilungen" : "der Verteilung"} ${series.map(labelOf).filter(Boolean).join(" und ")}, k von ${from} bis ${to}`;

  return (
    <div className="ct-dist" ref={ref}>
      <svg className="ct-svg dist" viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ maxWidth: `min(${W}px, 100%)` }} role="img" aria-label={description}>
        {series.map((s, si) => {
          const peak = Math.max(0, ...Array.from({ length: count }, (_, i) => prob(si, from + i)));
          const { top: auto, step } = niceMax(peak * 1.05);
          const yMax = node.yMax ?? auto;
          const yStep = node.yMax ? niceMax(node.yMax).step : step;
          const y0 = panelTop(si) + panelH;
          const Y = (p: number) => y0 - (clamp(p, 0, yMax) / yMax) * panelH;
          const ticks = Array.from({ length: Math.floor(yMax / yStep + 1e-9) + 1 }, (_, j) => Number((j * yStep).toPrecision(12)));
          return (
            <g key={si} className={"dist-panel " + SERIES_CLASS[si]}>
              {labelOf(s) && <text className="dist-title" x={L} y={panelTop(si) - 8}>{svgName(labelOf(s))}</text>}
              <g className="coord-grid">{ticks.map((v) => <line key={v} x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} />)}</g>
              {Array.from({ length: count }, (_, i) => {
                const k = from + i;
                const p = prob(si, k);
                if (p <= 0) return null;
                const edged = edgeSet.has(k);
                const cls = "dist-bar" + (hi(k) ? " hi" : "") + (edged ? " edged" : "");
                // sehr schmale Säulen ohne Lücke: Haarlinien-Lücken flimmern (z. B. zwei Verteilungen mit n = 100 und 500)
                const w = Math.max(1, u - (u > 12 ? 2 : u > 4 ? 0.6 : 0));
                return (
                  <g key={k}>
                    <rect className={cls} x={X(k) - w / 2} y={Y(p)} width={w} height={Math.max(0, y0 - Y(p))} />
                    {node.showValues && u >= 26 && <text className="dist-value" x={X(k)} y={Y(p) - 6} textAnchor="middle">{valueText(p)}</text>}
                  </g>
                );
              })}
              {/* Ränder k ± 0,5: gestrichelte Linien durch die Säule, beschriftet über den Linien (links k − 0,5, rechts k + 0,5) */}
              {[...edgeSet].filter((k) => k >= from && k <= to).map((k) => {
                const yTop = Y(Math.max(prob(si, k), 0)) - 12;
                return (
                  <g key={"e" + k} className="dist-edge">
                    <line x1={edgeX(k - 0.5)} x2={edgeX(k - 0.5)} y1={yTop} y2={y0 + 9} />
                    <line x1={edgeX(k + 0.5)} x2={edgeX(k + 0.5)} y1={yTop} y2={y0 + 9} />
                    <line className="mid" x1={X(k)} x2={X(k)} y1={Y(prob(si, k))} y2={y0} />
                    <text className="dist-edge-label" x={edgeX(k - 0.5) - 3} y={yTop - 4} textAnchor="end">{fmt(k - 0.5)}</text>
                    <text className="dist-edge-label" x={edgeX(k + 0.5) + 3} y={yTop - 4} textAnchor="start">{fmt(k + 0.5)}</text>
                  </g>
                );
              })}
              {/* hervorgehobener Bereich zusätzlich als Band auf der Achse – auch Säulen fast ohne Höhe gehören sichtbar dazu */}
              {(node.highlight ?? []).map(([a, b], hi) => {
                const lo = Math.max(a, from), up = Math.min(b, to);
                if (lo > up) return null;
                return <rect key={"h" + hi} className="dist-hi-band" x={edgeX(lo - 0.5)} y={y0 + 1} width={edgeX(up + 0.5) - edgeX(lo - 0.5)} height={6} />;
              })}
              <line className="coord-axis" x1={L} x2={W - R + 6} y1={y0} y2={y0} />
              <line className="coord-axis" x1={L} x2={L} y1={panelTop(si) - 4} y2={y0} />
              {yNums && ticks.map((v) => (
                <g key={"t" + v}>
                  <line className="coord-tick" x1={L - 4} x2={L + 4} y1={Y(v)} y2={Y(v)} />
                  <text className="coord-num" x={L - 8} y={Y(v)} textAnchor="end" dominantBaseline="central">{fmt(v)}</text>
                </g>
              ))}
              {si === series.length - 1 && Array.from({ length: count }, (_, i) => {
                const k = from + i;
                const labeled = k % every === 0;
                // Striche nur, wo sie nicht zu einem Balken zusammenlaufen (schmale Säulen: nur bei 5er-Schritten)
                if (u < 6 && !labeled && k % 5 !== 0) return null;
                return (
                  <g key={"x" + k}>
                    <line className="coord-tick" x1={X(k)} x2={X(k)} y1={y0 - 3} y2={y0 + 4} />
                    {labeled && <text className="coord-num" x={X(k)} y={y0 + 22} textAnchor="middle">{fmt(k)}</text>}
                  </g>
                );
              })}
            </g>
          );
        })}
        {node.yLabel && <SvgUnitText className="coord-axis-name long" size={15} x={4} y={hasUnitFraction(node.yLabel) ? 22 : 14} textAnchor="start" text={node.yLabel} />}
        {node.xLabel && <SvgUnitText className="coord-axis-name long" size={15} x={W - R} y={H - (fracX ? 12 : 6)} textAnchor="end" text={node.xLabel} />}
      </svg>
    </div>
  );
}
