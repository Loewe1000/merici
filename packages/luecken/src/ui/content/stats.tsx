// Histogramm (t: "hist") und Boxplot (t: "boxplot") für die Einführungsphase. Anzeige mit Zahlenlücken; Säulen bzw. Marken
// ziehen ohne Zahlanzeige (rastend). Es erscheint nie ein Wert der Lösung – nur die Achsenbeschriftung.
import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import type { BoxplotStats, Content, GapInput, HistGap, BoxplotGap } from "../../content/types";
import { BOX_NAMES, boxSnap, boxStart, histFixed, histSnap, histWrong } from "../../content/stats11";
import { ErrorFlag, okFlag, markClass, useGap } from "./gaps";
import { NumberField } from "./gaps";
import { clamp, fmt, snapTo, textWidth, useWidth } from "./geometry";
import { SvgUnitText } from "./svgUnit";
import { hasUnitFraction } from "../../content/unitLabel";

type HistNode = Extract<Content, { t: "hist" }>;
type BoxNode = Extract<Content, { t: "boxplot" }>;
type HistInput = Extract<GapInput, { kind: "hist" }>;
type BoxInput = Extract<GapInput, { kind: "boxplot" }>;

const FIG_MAX_W = 560;
const NO_HIST: HistGap = { gap: "hist", answer: [] };
const NO_BOX: BoxplotGap = { gap: "boxplot", answer: { min: 0, q1: 0, median: 0, q3: 0, max: 0 } };

/** Beschriftungen ohne Überlappung auswählen (greedy von links; die letzte bleibt, wenn möglich) */
function thin(positions: number[], labels: string[], gap = 8): boolean[] {
  const show = positions.map(() => false);
  let lastEnd = -Infinity;
  positions.forEach((x, i) => {
    const w = textWidth(labels[i], 15);
    if (x - w / 2 >= lastEnd + gap) { show[i] = true; lastEnd = x + w / 2; }
  });
  const n = positions.length - 1;
  if (n > 0 && !show[n]) {
    const w = textWidth(labels[n], 15);
    // letzte Zahl erzwingen, vorherige angezeigte streichen, wenn sie stört
    for (let i = n - 1; i >= 0; i--) { if (show[i]) { if (positions[i] + textWidth(labels[i], 15) / 2 + gap > positions[n] - w / 2) show[i] = false; break; } }
    show[n] = true;
  }
  return show;
}

/** Klassengrenzen: jede k-te Grenze ab der ersten (gleichmäßige Abstände), kleinstes k ohne Überlappung */
function strideLabels(positions: number[], labels: string[], gap = 8): boolean[] {
  for (let k = 1; k < positions.length; k++) {
    const show = positions.map((_, i) => i % k === 0);
    let lastEnd = -Infinity, ok = true;
    positions.forEach((x, i) => {
      if (!show[i]) return;
      const w = textWidth(labels[i], 15);
      if (x - w / 2 < lastEnd + gap) ok = false;
      lastEnd = x + w / 2;
    });
    if (ok) return show;
  }
  return thin(positions, labels, gap);
}

/**
 * Beschriftungen nur bei „runden“ Werten (Vielfache von 1, 2, 5, 10 … auf 0 ausgerichtet, nicht ab dem Achsenanfang):
 * kleinste runde Schrittweite, bei der sich nichts überlappt. Ohne passende Werte (z. B. Schritt 3): thin().
 */
function roundLabels(values: number[], positions: number[], labels: string[], gap: number): boolean[] {
  const positive = values.filter((v, i) => i >= 0 && Number.isFinite(v));
  const step = positive.length > 1 ? Math.abs(values[1] - values[0]) : 1;
  for (let e = -3; e <= 5; e++) for (const f of [1, 2, 5]) {
    const m = f * 10 ** e;
    if (m < step - 1e-9) continue;
    const show = values.map((v) => Math.abs(v / m - Math.round(v / m)) < 1e-6);
    if (!show.some(Boolean)) continue;
    let lastEnd = -Infinity, ok = true;
    positions.forEach((x, i) => {
      if (!show[i]) return;
      const w = textWidth(labels[i], 15);
      if (x - w / 2 < lastEnd + gap) ok = false;
      lastEnd = x + w / 2;
    });
    if (ok) return show;
  }
  return thin(positions, labels, gap);
}

// ---------------------------------------------------------------------------
// Histogramm

export function HistView({ node }: { node: HistNode }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const gap = node.draw ?? NO_HIST;
  const view = useGap(gap, { kind: "hist", values: gap.answer.map(() => null) } as HistInput);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<number | null>(null);
  const selected = useRef(0);
  const n = node.edges.length - 1;
  const drawing = !!node.draw;
  const editable = drawing && view.editable;
  const snap = histSnap(gap, node.yStep);
  const own = view.input.values;
  const solution = drawing && view.mode === "solution" && !view.ownCorrect;
  const wrong = drawing && view.mark === "error" && view.mode === "edit" ? new Set(histWrong(gap, own)) : new Set<number>();

  const yName = node.yLabel ?? "Häufigkeitsdichte";
  const ny = Math.max(1, Math.round(node.yMax / node.yStep));
  const yTicks = Array.from({ length: ny + 1 }, (_, j) => Number((j * node.yStep).toPrecision(12)));
  const yTickW = Math.max(...yTicks.map((v) => textWidth(fmt(v), 15)));
  const W = Math.max(280, Math.min(measured, FIG_MAX_W));
  const L = Math.max(44, yTickW + 24), R = 22, T = hasUnitFraction(yName) ? 58 : 44;
  const B = 34 + (node.xLabel ? 24 : 0) + (hasUnitFraction(node.xLabel) ? 10 : 0);
  const pw = W - L - R;
  const ph = Math.round(clamp(pw * 0.6, 190, 320));
  const H = T + ph + B;
  const e0 = node.edges[0], e1 = node.edges[n];
  const X = (v: number) => L + ((v - e0) / (e1 - e0)) * pw;
  const Y = (h: number) => T + ph - (h / node.yMax) * ph;
  const yStride = [1, 2, 5, 10, 20].find((k) => (k * ph) / ny >= 24) ?? 20;

  const classAt = (x: number) => {
    for (let i = 0; i < n; i++) if (x < X(node.edges[i + 1]) || i === n - 1) return i;
    return n - 1;
  };
  const point = (clientX: number, clientY: number): [number, number] | null => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || !rect.width) return null;
    return [((clientX - rect.left) / rect.width) * W, ((clientY - rect.top) / rect.height) * H];
  };
  const setHeight = (index: number, value: number) => {
    if (histFixed(gap, index) !== null) return;
    const next = [...own];
    const h = clamp(snapTo(value, snap), 0, node.yMax);
    if (next[index] === h) return;
    next[index] = h;
    view.set({ kind: "hist", values: next });
  };
  const fromY = (py: number) => ((T + ph - py) / ph) * node.yMax;
  const handlers = editable ? {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      const p = point(event.clientX, event.clientY);
      if (!p) return;
      event.preventDefault();
      const index = classAt(p[0]);
      if (histFixed(gap, index) !== null) return;
      selected.current = index;
      dragging.current = index;
      try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* weiter */ }
      setHeight(index, fromY(p[1]));
    },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      if (dragging.current === null) return;
      const p = point(event.clientX, event.clientY);
      if (p) setHeight(dragging.current, fromY(p[1]));
    },
    onPointerUp: () => { dragging.current = null; },
    onPointerCancel: () => { dragging.current = null; },
    onKeyDown: (event: KeyboardEvent<SVGSVGElement>) => {
      const free = (from: number, dir: number) => { for (let k = 1; k <= n; k++) { const j = (from + dir * k + n * 2) % n; if (histFixed(gap, j) === null) return j; } return from; };
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); selected.current = free(selected.current, event.key === "ArrowRight" ? 1 : -1); view.activate(); return; }
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        const current = histFixed(gap, selected.current) === null ? selected.current : free(selected.current, 1);
        selected.current = current;
        setHeight(current, (own[current] ?? 0) + (event.key === "ArrowUp" ? snap : -snap));
      }
    },
  } : {};

  // anzuzeigende Säulen
  const shown = node.edges.slice(0, n).map((_, i) => {
    if (drawing) return histFixed(gap, i) ?? own[i] ?? null;
    return node.heights?.[i] ?? null;
  });
  const gapByClass = new Map((node.gaps ?? []).map((item) => [item.cls, item.gap]));
  const edgeXs = node.discrete ? node.edges.slice(0, n).map((v, i) => (X(v) + X(node.edges[i + 1])) / 2) : node.edges.map(X);
  const edgeLabels = (node.discrete ? node.edges.slice(0, n) : node.edges).map((v) => fmt(v));
  const showEdge = strideLabels(edgeXs, edgeLabels);
  const placeholderH = node.yMax * 0.42;

  return (
    <div className="ct-hist" ref={ref}>
      <div className="coord-stage" style={{ maxWidth: W }}>
        <svg
          ref={svgRef}
          className={"ct-svg hist" + (editable ? " is-editable" : "") + (drawing ? markClass(view) : "")}
          viewBox={`0 0 ${W} ${H}`}
          width={W}
          height={H}
          style={{ maxWidth: `min(${W}px, 100%)` }}
          role={editable ? "group" : "img"}
          aria-label={editable ? "Histogramm: Säule antippen und die Höhe ziehen. Pfeil links und rechts wählen die Klasse, Pfeil hoch und runter ändern die Höhe." : "Histogramm"}
          tabIndex={editable ? 0 : -1}
          data-gap={drawing ? view.index : undefined}
          {...handlers}
        >
          <rect className="coord-hit" x={0} y={0} width={W} height={H} />
          <g className="coord-grid">{yTicks.map((v) => <line key={"g" + v} x1={L} x2={L + pw} y1={Y(v)} y2={Y(v)} />)}</g>
          {/* Markierungen (z. B. die echte Stichprobe) – hinter den Säulen */}
          {(node.marks ?? []).filter((m) => m.x >= e0 && m.x <= e1).map((m, i) => (
            <g key={"m" + i} className="hist-mark">
              <line x1={X(m.x)} x2={X(m.x)} y1={T - 6} y2={T + ph} />
              {m.label && <text className="coord-line-label" x={Math.min(X(m.x), L + pw - textWidth(m.label, 15) / 2)} y={T - 12} textAnchor="middle">{m.label}</text>}
            </g>
          ))}
          {/* Säulen */}
          {shown.map((h, i) => {
            const x = X(node.edges[i]), w = X(node.edges[i + 1]) - x;
            const isGap = gapByClass.has(i);
            if (h === null) {
              if (isGap) return <rect key={"b" + i} className="hist-bar placeholder" x={x} y={Y(placeholderH)} width={w} height={Y(0) - Y(placeholderH)} />;
              return drawing && editable ? <rect key={"b" + i} className="hist-slot" x={x} y={T} width={w} height={ph} /> : null;
            }
            const fixed = drawing && histFixed(gap, i) !== null;
            return <rect key={"b" + i} className={"hist-bar" + (fixed ? " fixed" : "") + (solution ? " own-wrong" : "") + (wrong.has(i) ? " bad" : "")} x={x} y={Y(h)} width={w} height={Math.max(0, Y(0) - Y(h))} />;
          })}
          {solution && gap.answer.map((h, i) => <rect key={"s" + i} className="hist-bar solution" x={X(node.edges[i])} y={Y(h)} width={X(node.edges[i + 1]) - X(node.edges[i])} height={Math.max(0, Y(0) - Y(h))} />)}
          {/* Achsen */}
          <line className="coord-axis" x1={L} x2={L} y1={T - 14} y2={T + ph} />
          <path className="coord-arrow" d={`M ${L} ${T - 20} l -6 11 h 12 z`} />
          <line className="coord-axis" x1={L} x2={L + pw + 8} y1={T + ph} y2={T + ph} />
          <path className="coord-arrow" d={`M ${L + pw + 14} ${T + ph} l -11 -6 v 12 z`} />
          {yTicks.map((v, j) => (
            <g key={"y" + v}>
              <line className="coord-tick" x1={L - 4} x2={L + 4} y1={Y(v)} y2={Y(v)} />
              {j % yStride === 0 && <text className="coord-num" x={L - 10} y={Y(v)} textAnchor="end" dominantBaseline="central">{fmt(v)}</text>}
            </g>
          ))}
          {edgeXs.map((x, i) => (
            <g key={"x" + i}>
              <line className="coord-tick" x1={x} x2={x} y1={T + ph - 4} y2={T + ph + 5} />
              {showEdge[i] && <text className="coord-num" x={x} y={T + ph + 23} textAnchor="middle">{edgeLabels[i]}</text>}
            </g>
          ))}
          <SvgUnitText className="coord-axis-name long" size={15} x={Math.max(4, L - 8)} y={hasUnitFraction(yName) ? 22 : 16} textAnchor="start" text={yName} />
          {node.xLabel && <SvgUnitText className="coord-axis-name long" size={15} x={L + pw + 4} y={H - (hasUnitFraction(node.xLabel) ? 12 : 6)} textAnchor="end" text={node.xLabel} />}
        </svg>
        {(node.gaps ?? []).map((item) => {
          const h = shown[item.cls];
          const cx = (X(node.edges[item.cls]) + X(node.edges[item.cls + 1])) / 2;
          const top = h === null ? (Y(placeholderH) + Y(0)) / 2 : Y(h) - 4;
          return (
            <span key={"o" + item.cls} className={"coord-overlay " + (h === null ? "center" : "above")} style={{ left: `${(cx / W) * 100}%`, top: `${(top / H) * 100}%` }}>
              <NumberField gap={item.gap} />
            </span>
          );
        })}
        {drawing && <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />}
      </div>
      {editable && own.every((v) => v === null) && <p className="ct-note coord-note">Tippe in eine Klasse und zieh die Säule auf die richtige Höhe.</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Boxplot

interface Row { key: string; label?: string; stats: BoxplotStats; cls: string; }

export function BoxplotView({ node }: { node: BoxNode }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const gap = node.draw ?? NO_BOX;
  const view = useGap(gap, { kind: "boxplot", values: null } as BoxInput);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<number | null>(null);
  const selected = useRef(2);
  const drawing = !!node.draw;
  const editable = drawing && view.editable;
  const { axis } = node;
  const snap = boxSnap(gap, axis.step);
  const start = boxStart(axis, snap);
  const values = view.input.values ?? (editable ? start : null);
  const solution = drawing && view.mode === "solution" && !view.ownCorrect;
  const wrongMark = drawing && view.mark === "error" && view.mode === "edit";

  const W = Math.max(280, Math.min(measured, FIG_MAX_W));
  const L = 18, R = 24, T = 6;
  const pw = W - L - R;
  const X = (v: number) => L + ((v - axis.min) / (axis.max - axis.min)) * pw;
  const valueAt = (px: number) => clamp(snapTo(axis.min + ((px - L) / pw) * (axis.max - axis.min), snap), axis.min, axis.max);

  const rows: Row[] = (node.plots ?? []).map((stats, i) => ({ key: "p" + i, label: stats.label, stats, cls: stats.color ?? (i % 2 ? "g2" : "g1") }));
  const sorted = values ? [...values].sort((a, b) => a - b) : null;
  const ownStats = (sorted ? { min: sorted[0], q1: sorted[1], median: sorted[2], q3: sorted[3], max: sorted[4], outliers: gap.outliers } : null) as BoxplotStats | null;
  if (drawing) {
    if (solution) {
      rows.push({ key: "sol", label: "Lösung", stats: { ...gap.answer, outliers: gap.outliers }, cls: "solution" });
      if (ownStats) rows.push({ key: "own", label: "Dein Boxplot", stats: ownStats, cls: "own-wrong" });
    } else if (ownStats) rows.push({ key: "own", label: gap.label, stats: ownStats, cls: editable ? "own" : "own done" });
    else if (!editable) rows.push({ key: "own", label: gap.label, stats: { ...gap.answer, outliers: gap.outliers }, cls: "hidden" });
  }
  const ROW = 64;
  const handleRows = editable ? 70 : 0;
  const rowTop = (i: number) => T + i * ROW;
  const axisY = T + rows.length * ROW + handleRows + (editable && rows.length === 0 ? 0 : 0) + 6;
  const H = axisY + 34 + (axis.label ? 22 : 0) + (hasUnitFraction(axis.label) ? 10 : 0);
  const ticks: number[] = [];
  for (let v = axis.min; v <= axis.max + 1e-9; v = Number((v + axis.step).toPrecision(12))) ticks.push(v);
  const tickXs = ticks.map(X);
  const tickLabels = ticks.map((v) => fmt(v));
  const showTick = roundLabels(ticks, tickXs, tickLabels, 6);

  const ownRowIndex = rows.findIndex((row) => row.key === "own");
  const handleBase = rowTop(Math.max(0, ownRowIndex)) + 50;
  const handlePos = (i: number): [number, number] => [X(values?.[i] ?? start[i]), handleBase + 14 + (i % 2) * 30];

  const point = (clientX: number, clientY: number): [number, number] | null => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || !rect.width) return null;
    return [((clientX - rect.left) / rect.width) * W, ((clientY - rect.top) / rect.height) * H];
  };
  const setMark = (index: number, v: number) => {
    const next = [...(view.input.values ?? start)];
    if (next[index] === v) return;
    next[index] = v;
    view.set({ kind: "boxplot", values: next });
  };
  const handlers = editable ? {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      const p = point(event.clientX, event.clientY);
      if (!p) return;
      event.preventDefault();
      // nächste Marke (bei Gleichstand die nächste nach der zuletzt gewählten)
      let best = -1, bestD = Infinity;
      for (let k = 1; k <= 5; k++) {
        const i = (selected.current + k) % 5;
        const [hx, hy] = handlePos(i);
        const d = Math.abs(hx - p[0]) + 0.35 * Math.abs(hy - p[1]);
        if (d < bestD - 0.5) { bestD = d; best = i; }
      }
      selected.current = best;
      dragging.current = best;
      try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* weiter */ }
      setMark(best, valueAt(p[0]));
    },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      if (dragging.current === null) return;
      const p = point(event.clientX, event.clientY);
      if (p) setMark(dragging.current, valueAt(p[0]));
    },
    onPointerUp: () => { dragging.current = null; },
    onPointerCancel: () => { dragging.current = null; },
    onKeyDown: (event: KeyboardEvent<SVGSVGElement>) => {
      if (event.key === "ArrowUp" || event.key === "ArrowDown") { event.preventDefault(); selected.current = (selected.current + (event.key === "ArrowDown" ? 1 : 4)) % 5; view.activate(); return; }
      const dir = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!dir) return;
      event.preventDefault();
      const cur = (view.input.values ?? start)[selected.current];
      setMark(selected.current, clamp(snapTo(cur + dir * snap, snap), axis.min, axis.max));
    },
  } : {};

  return (
    <div className="ct-boxplot" ref={ref}>
      <div className="coord-stage" style={{ maxWidth: W }}>
        <svg
          ref={svgRef}
          className={"ct-svg boxplot" + (editable ? " is-editable" : "") + (drawing ? markClass(view) : "")}
          viewBox={`0 0 ${W} ${H}`}
          width={W}
          height={H}
          style={{ maxWidth: `min(${W}px, 100%)` }}
          role={editable ? "group" : "img"}
          aria-label={editable ? "Boxplot zeichnen: Die fünf Marken Min, Q1, Median, Q3, Max auf die Zahlengerade ziehen. Pfeil hoch und runter wählen die Marke, Pfeil links und rechts verschieben sie." : "Boxplot"}
          tabIndex={editable ? 0 : -1}
          data-gap={drawing ? view.index : undefined}
          {...handlers}
        >
          <rect className="coord-hit" x={0} y={0} width={W} height={H} />
          <g className="coord-grid">{tickXs.map((x, i) => <line key={"g" + i} x1={x} x2={x} y1={T} y2={axisY} />)}</g>
          {rows.map((row, i) => {
            const y = rowTop(i);
            const s = row.stats;
            const mid = y + 40, half = 14;
            const cls = "bp " + row.cls;
            return (
              <g key={row.key} className={cls}>
                {row.label && <text className="bp-label" x={L} y={y + 14}>{row.label}</text>}
                <line className="bp-whisker" x1={X(s.min)} x2={X(s.q1)} y1={mid} y2={mid} />
                <line className="bp-whisker" x1={X(s.q3)} x2={X(s.max)} y1={mid} y2={mid} />
                <line className="bp-whisker" x1={X(s.min)} x2={X(s.min)} y1={mid - 8} y2={mid + 8} />
                <line className="bp-whisker" x1={X(s.max)} x2={X(s.max)} y1={mid - 8} y2={mid + 8} />
                <rect className="bp-box" x={X(s.q1)} y={mid - half} width={Math.max(0, X(s.q3) - X(s.q1))} height={2 * half} />
                <line className="bp-median" x1={X(s.median)} x2={X(s.median)} y1={mid - half} y2={mid + half} />
                {(s.outliers ?? []).map((o, k) => <circle key={k} className="bp-out" cx={X(o)} cy={mid} r={4.5} />)}
              </g>
            );
          })}
          {editable && ownRowIndex >= 0 && values && (
            <g>
              {[0, 1, 2, 3, 4].map((i) => {
                const [hx, hy] = handlePos(i);
                return <line key={"st" + i} className="bp-stem" x1={hx} x2={hx} y1={rowTop(ownRowIndex) + 54} y2={hy} />;
              })}
              {[0, 1, 2, 3, 4].filter((i) => i !== selected.current).concat([selected.current]).map((i) => {
                const [hx, hy] = handlePos(i);
                return (
                  <g key={"h" + i} className={"bp-handle" + (i === selected.current ? " sel" : "") + (wrongMark ? " bad" : "")}>
                    <circle cx={hx} cy={hy} r={16} />
                    <text x={hx} y={hy} textAnchor="middle" dominantBaseline="central">{BOX_NAMES[i]}</text>
                  </g>
                );
              })}
            </g>
          )}
          <line className="coord-axis" x1={L - 6} x2={L + pw + 10} y1={axisY} y2={axisY} />
          <path className="coord-arrow" d={`M ${L + pw + 16} ${axisY} l -11 -6 v 12 z`} />
          {tickXs.map((x, i) => (
            <g key={"t" + i}>
              <line className="coord-tick" x1={x} x2={x} y1={axisY - 4} y2={axisY + 5} />
              {showTick[i] && <text className="coord-num" x={x} y={axisY + 23} textAnchor="middle">{tickLabels[i]}</text>}
            </g>
          ))}
          {axis.label && <SvgUnitText className="coord-axis-name long" size={15} x={L + pw + 4} y={H - (hasUnitFraction(axis.label) ? 12 : 6)} textAnchor="end" text={axis.label} />}
        </svg>
        {drawing && <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />}
      </div>
      {editable && view.input.values === null && <p className="ct-note coord-note">Zieh die fünf Marken an die richtigen Stellen der Zahlengerade.</p>}
    </div>
  );
}
