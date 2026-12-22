// Kreisdiagramm und Streifendiagramm (Anzeige; PieGap/StripGap = Grenzen ziehen, Rastung, je nach Lücke Skala und Live-Werte),
// Uhr, Glücksrad und Waage (nur Anzeige). Reines SVG, Pointer Events.
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { svgName } from "./mathName";
import { formatNumber, partsSnap, startParts } from "../../content/check";
import { type BalancePan, type Content, type GapInput, type PartColor, type PieGap, type StripGap } from "../../content/types";
import { clamp, snapTo, textWidth, useWidth } from "./geometry";
import { ErrorFlag, okFlag, useGap } from "./gaps";

type PieNode = Extract<Content, { t: "pie" }>;
type StripNode = Extract<Content, { t: "strip" }>;
type XY = [number, number];

/** Farbnamen für Vorlesen/aria-label */
export const COLOR_DE: Record<PartColor, string> = { cat1: "orange", cat2: "hellblau", cat3: "blau", cat4: "gelb", cat5: "rosa", cat6: "grau", green: "grün", coral: "rot", blue: "blau", yellow: "gelb", purple: "lila", gray: "grau", white: "weiß", black: "schwarz" };
/** Reihenfolge ohne Angabe: Kategorienfarben (keine Grün/Rot-Töne – die heißen „richtig“/„falsch“) */
export const PART_ORDER: PartColor[] = ["cat1", "cat2", "cat3", "cat4", "cat5", "cat6"];
const ORDER = PART_ORDER;
const colorOf = (colors: readonly PartColor[] | undefined, index: number): PartColor => colors?.[index] ?? ORDER[index % ORDER.length];

/** Punkt auf dem Kreis: Winkel im Uhrzeigersinn ab 12 Uhr (Grad) */
export const clockPoint =(c: XY, r: number, deg: number): XY => [c[0] + r * Math.sin((deg * Math.PI) / 180), c[1] - r * Math.cos((deg * Math.PI) / 180)];

export function sectorPath(c: XY, r: number, from: number, to: number): string {
  const sweep = to - from;
  if (sweep >= 359.999) return `M ${c[0] - r} ${c[1]} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  if (sweep <= 0) return "";
  const a = clockPoint(c, r, from);
  const b = clockPoint(c, r, to);
  return `M ${c[0]} ${c[1]} L ${a[0].toFixed(2)} ${a[1].toFixed(2)} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${b[0].toFixed(2)} ${b[1].toFixed(2)} Z`;
}

function Legend({ labels, colors, values, unit }: { labels: readonly string[]; colors?: readonly PartColor[]; values?: readonly number[]; unit?: string }) {
  return (
    <ul className="dg-legend">
      {labels.map((label, i) => (
        <li key={i}>
          <span className={"dg-swatch pc-" + colorOf(colors, i)} aria-hidden="true" />
          <span>{label}{values ? `: ${formatNumber(values[i])}${unit ?? ""}` : ""}</span>
        </li>
      ))}
    </ul>
  );
}

/** Grenzen ziehen: gemeinsame Logik für Kreis (Grad) und Streifen (Prozent) */
function useParts(gap: PieGap | StripGap | undefined, n: number, total: number) {
  const dummy = { gap: "pie", answer: [total] } as PieGap;
  const view = useGap(gap ?? dummy, { kind: gap?.gap ?? "pie", values: null } as Extract<GapInput, { kind: "pie" | "strip" }>);
  const snap = gap ? partsSnap(gap) : 5;
  const values = view.input.values ?? startParts(n, total, snap, gap?.answer);
  const bounds = [0];
  for (const value of values) bounds.push(bounds[bounds.length - 1] + value);
  const [selected, setSelected] = useState(1);
  const drag = useRef<number | null>(null);
  /** Grenze i (1 … n−1) auf die Stelle `at` (Grad bzw. Prozent) ziehen – zwischen den Nachbarn */
  const move = (i: number, at: number) => {
    const next = clamp(snapTo(at, snap), bounds[i - 1], bounds[i + 1]);
    if (Math.abs(next - bounds[i]) < 1e-9) return;
    const b = [...bounds];
    b[i] = next;
    view.set({ kind: gap!.gap, values: b.slice(1).map((bound, k) => Number((bound - b[k]).toPrecision(12))) });
  };
  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!view.editable || n < 2) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      setSelected((current) => clamp(current + (event.key === "ArrowDown" ? 1 : -1), 1, n - 1));
    } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      move(selected, bounds[selected] + (event.key === "ArrowRight" ? snap : -snap));
    }
  };
  return { view, values, bounds, selected, setSelected, drag, move, onKeyDown, snap };
}

/** Vorlesetext zur gewählten Grenze: mit live die Werte der beiden Nachbarteile, sonst die Lage der Grenze (wie an der Skala abgelesen) */
function partsSpoken(labels: readonly string[], values: readonly number[], bounds: readonly number[], selected: number, live: boolean, fmt: (v: number) => string): string {
  if (labels.length < 2 || selected < 1 || selected >= labels.length) return "";
  if (live) return `${labels[selected - 1]}: ${fmt(values[selected - 1])}, ${labels[selected]}: ${fmt(values[selected])}`;
  return `Grenze zwischen ${labels[selected - 1]} und ${labels[selected]} bei ${fmt(bounds[selected])}`;
}

const partsState = (view: { mode: string; ownCorrect: boolean; mark: string | null }) => {
  if (view.mode === "done" || (view.mode === "solution" && view.ownCorrect)) return " is-ok";
  if (view.mode === "solution") return " is-solution";
  return view.mark === "error" ? " is-error" : "";
};

// ---------------------------------------------------------------------------
// Kreisdiagramm

export function PieView({ node }: { node: PieNode }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const n = node.labels.length;
  const parts = useParts(node.draw, n, 360);
  const { view, bounds } = parts;
  const svgRef = useRef<SVGSVGElement>(null);
  const draw = node.draw;
  const editable = !!draw && view.editable;
  const showSolution = !!draw && view.mode === "solution" && !view.ownCorrect;
  const scaleKind = draw?.scale;
  const live = !!draw?.live;
  // Rand für Skalenzahlen bzw. außen stehende Live-Werte kleiner Teile
  const margin = scaleKind || live ? 54 : 20;
  const R = clamp(Math.min(W * 0.3, W / 2 - margin), 84, 140);
  const size = 2 * R + 2 * margin;
  const c: XY = [size / 2, size / 2];
  /** Wert eines Teils (Grad) bzw. einer Grenzlage, wie die Skala ihn zeigt */
  const asPercent = scaleKind === "percent";
  const valueText = (deg: number) => (asPercent ? `${formatNumber(Math.round((deg / 3.6) * 10) / 10)} %` : `${formatNumber(Math.round(deg * 10) / 10)}°`);

  const shown = draw ? parts.values : (() => {
    const sum = (node.values ?? []).reduce((a, b) => a + b, 0) || 1;
    return (node.values ?? node.labels.map(() => 1)).map((v) => (v / sum) * 360);
  })();
  const cum = [0];
  for (const v of shown) cum.push(cum[cum.length - 1] + v);

  const angleAt = (event: PointerEvent<SVGSVGElement>): { deg: number; dist: number } | null => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    const x = ((event.clientX - rect.left) / rect.width) * size - c[0];
    const y = ((event.clientY - rect.top) / rect.height) * size - c[1];
    return { deg: ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360, dist: Math.hypot(x, y) };
  };
  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (!editable || n < 2) return;
    const at = angleAt(event);
    if (!at) return;
    event.preventDefault();
    // nächstgelegene ziehbare Grenze (1 … n−1)
    let best = 1, bestD = Infinity;
    for (let i = 1; i < n; i++) {
      const d = Math.abs(((at.deg - bounds[i] + 540) % 360) - 180);
      if (d < bestD) { bestD = d; best = i; }
    }
    parts.drag.current = best;
    parts.setSelected(best);
    svgRef.current?.focus({ preventScroll: true }); // danach gehen die Pfeiltasten an dieser Grenze weiter
    try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* ohne Capture weiter */ }
  };
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const i = parts.drag.current;
    if (i === null) return;
    const at = angleAt(event);
    if (!at) return;
    // über 12 Uhr hinaus nicht springen: die Lage wählen, die der bisherigen Grenze am nächsten ist
    const deg = [at.deg - 360, at.deg, at.deg + 360].reduce((best, d) => (Math.abs(d - bounds[i]) < Math.abs(best - bounds[i]) ? d : best));
    parts.move(i, deg);
  };
  const endDrag = () => { parts.drag.current = null; };

  const sectors: ReactNode[] = shown.map((_, i) => (
    <path key={i} className={"dg-sector pc-" + colorOf(node.colors, i)} d={sectorPath(c, R, cum[i], cum[i + 1])} />
  ));
  const labels: ReactNode[] = [];
  if (!draw && node.showValues !== false) {
    shown.forEach((sweep, i) => {
      if (sweep < 22) return;
      const at = clockPoint(c, R * 0.62, cum[i] + sweep / 2);
      const text = node.showValues && node.values ? formatNumber(node.values[i]) : "";
      if (text) labels.push(<text key={"v" + i} className={"dg-sector-label on-" + colorOf(node.colors, i)} x={at[0]} y={at[1]} textAnchor="middle" dominantBaseline="central">{text}</text>);
    });
  }
  // Live-Werte: im Teil, wenn der Text auf den Bogen passt; sonst außen mit Linie (Skalenzahlen in der Nähe weichen)
  const outside: number[] = [];
  if (draw && live) {
    shown.forEach((sweep, i) => {
      if (sweep <= 1e-9) return;
      const text = valueText(sweep);
      const mid = cum[i] + sweep / 2;
      if (R * 0.62 * ((sweep * Math.PI) / 180) >= textWidth(text, 15) + 8 && sweep < 359.999) {
        const at = clockPoint(c, R * 0.62, mid);
        labels.push(<text key={"l" + i} className={"dg-sector-label on-" + colorOf(node.colors, i)} x={at[0]} y={at[1]} textAnchor="middle" dominantBaseline="central">{text}</text>);
      } else if (sweep >= 359.999) {
        labels.push(<text key={"l" + i} className={"dg-sector-label on-" + colorOf(node.colors, i)} x={c[0]} y={c[1] + R * 0.45} textAnchor="middle" dominantBaseline="central">{text}</text>);
      } else {
        outside.push(mid);
        const a = clockPoint(c, R - 8, mid), b = clockPoint(c, R + 16, mid), t = clockPoint(c, R + 20, mid);
        const sin = Math.sin((mid * Math.PI) / 180), cos = Math.cos((mid * Math.PI) / 180);
        labels.push(
          <g key={"l" + i} className="dg-live-out">
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
            <text x={t[0]} y={t[1]} textAnchor={sin > 0.3 ? "start" : sin < -0.3 ? "end" : "middle"} dominantBaseline={cos > 0.3 ? "auto" : cos < -0.3 ? "hanging" : "central"}>{text}</text>
          </g>,
        );
      }
    });
  }
  // Skala am Rand: Prozent (Striche alle 5 %, länger alle 25 %) oder Grad (alle 10°, länger alle 30° und 90°)
  const scaleMarks: ReactNode[] = [];
  if (draw && scaleKind) {
    const step = asPercent ? 18 : 10;
    const count = 360 / step;
    const labelEvery = asPercent ? 90 : live ? 90 : 30;
    for (let k = 0; k < count; k++) {
      const deg = k * step;
      const len = asPercent ? (deg % 90 === 0 ? 11 : 5) : deg % 90 === 0 ? 12 : deg % 30 === 0 ? 8 : 4;
      const a = clockPoint(c, R, deg), b = clockPoint(c, R + len, deg);
      scaleMarks.push(<line key={"t" + k} className={"dg-scale" + (len > 6 ? " long" : "")} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />);
      const near = outside.some((m) => Math.abs(((m - deg + 540) % 360) - 180) < 24);
      if (deg % labelEvery === 0 && !near) {
        const t = clockPoint(c, R + 15, deg);
        const sin = Math.sin((deg * Math.PI) / 180), cos = Math.cos((deg * Math.PI) / 180);
        scaleMarks.push(
          <text key={"n" + k} className="dg-scale-num" x={t[0]} y={t[1]} textAnchor={sin > 0.3 ? "start" : sin < -0.3 ? "end" : "middle"} dominantBaseline={cos > 0.3 ? "auto" : cos < -0.3 ? "hanging" : "central"}>
            {asPercent ? `${deg / 3.6} %` : `${deg}°`}
          </text>,
        );
      }
    }
  }
  const lines: ReactNode[] = [];
  if (n > 1) for (let i = 0; i < n; i++) {
    const p = clockPoint(c, R, cum[i]);
    if (shown[i] > 0 || i === 0) lines.push(<line key={"b" + i} className="dg-bound" x1={c[0]} y1={c[1]} x2={p[0]} y2={p[1]} />);
  }
  const handles: ReactNode[] = [];
  if (editable) for (let i = 1; i < n; i++) {
    const p = clockPoint(c, R, bounds[i]);
    handles.push(<circle key={"h" + i} className={"dg-handle" + (parts.selected === i ? " selected" : "")} cx={p[0]} cy={p[1]} r={11} />);
  }
  const solution: ReactNode[] = [];
  if (showSolution && draw) {
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const p = clockPoint(c, R + 12, acc);
      solution.push(<line key={"s" + i} className="dg-solution" x1={c[0]} y1={c[1]} x2={p[0]} y2={p[1]} />);
      acc += draw.answer[i];
    }
  }

  const state = draw ? partsState(view) : "";
  return (
    <figure className={"ct-diagram" + state + (editable ? " is-editable" : "")} ref={ref}>
      {node.title && <figcaption className="dg-title">{node.title}</figcaption>}
      <div className="dg-row">
        <div className="dg-chart">
          <ErrorFlag show={!!draw && view.mark === "error" && view.mode === "edit"} ok={!!draw && okFlag(view)} className="corner" />
          <svg
            ref={svgRef}
            className="ct-svg dg-pie"
            viewBox={`0 0 ${size} ${size}`}
            width={size}
            height={size}
            style={{ maxWidth: size }}
            role={draw ? "group" : "img"}
            aria-label={draw ? `Kreisdiagramm${scaleKind ? (asPercent ? " mit Prozentskala" : " mit Gradskala") : ""}: Ziehe die Grenzen zwischen den Teilen. Pfeiltasten verschieben um ${valueText(parts.snap)}, auf und ab wählt die Grenze.` : "Kreisdiagramm"}
            tabIndex={editable ? 0 : -1}
            data-gap={draw ? view.index : undefined}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={parts.onKeyDown}
          >
            {sectors}
            {node.guides && node.guides > 1 && Array.from({ length: node.guides }, (_, k) => {
              const p = clockPoint(c, R, (360 / node.guides!) * k);
              return <line key={"g" + k} className="dg-guide" x1={c[0]} y1={c[1]} x2={p[0]} y2={p[1]} />;
            })}
            <circle className="dg-rim" cx={c[0]} cy={c[1]} r={R} />
            {scaleMarks}
            {lines}
            {labels}
            {solution}
            {handles}
          </svg>
          {editable && <span className="visually-hidden" aria-live="polite">{partsSpoken(node.labels, parts.values, bounds, parts.selected, live, valueText)}</span>}
        </div>
        <Legend labels={node.labels} colors={node.colors} values={!draw && node.showValues ? node.values : undefined} />
      </div>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Streifendiagramm / Prozentstreifen

export function StripView({ node }: { node: StripNode }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const n = node.labels.length;
  const parts = useParts(node.draw, n, 100);
  const { view, bounds } = parts;
  const svgRef = useRef<SVGSVGElement>(null);
  const draw = node.draw;
  const editable = !!draw && view.editable;
  const showSolution = !!draw && view.mode === "solution" && !view.ownCorrect;
  const L = 14, Rm = 14;
  const barW = W - L - Rm;
  const top = 12, barH = 56;
  const scale = node.scale || !!draw;
  let H = top + barH + (scale ? 44 : 12);
  // Skalenende in Prozent: 100, bei einer Erhöhung z. B. 110 (alter Wert 0–100 %, Zuschlag 100–110 %)
  const total = draw ? 100 : node.scaleMax && node.scaleMax > 0 ? node.scaleMax : 100;
  const X = (p: number) => L + (p / total) * barW;

  const shown = draw ? parts.values : (() => {
    const sum = (node.values ?? []).reduce((a, b) => a + b, 0) || 1;
    return (node.values ?? node.labels.map(() => 1)).map((v) => (v / sum) * total);
  })();
  const cum = [0];
  for (const v of shown) cum.push(cum[cum.length - 1] + v);

  const percentAt = (event: PointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return ((((event.clientX - rect.left) / rect.width) * W - L) / barW) * 100;
  };
  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (!editable || n < 2) return;
    const at = percentAt(event);
    if (at === null) return;
    event.preventDefault();
    let best = 1, bestD = Infinity;
    for (let i = 1; i < n; i++) {
      const d = Math.abs(at - bounds[i]);
      if (d < bestD - 1e-9 || (Math.abs(d - bestD) < 1e-9 && at > bounds[i])) { bestD = d; best = i; }
    }
    parts.drag.current = best;
    parts.setSelected(best);
    svgRef.current?.focus({ preventScroll: true }); // danach gehen die Pfeiltasten an dieser Grenze weiter
    try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* ohne Capture weiter */ }
    parts.move(best, at);
  };
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const i = parts.drag.current;
    if (i === null) return;
    const at = percentAt(event);
    if (at !== null) parts.move(i, at);
  };
  const endDrag = () => { parts.drag.current = null; };

  // Striche alle 10 % (bei sehr schmalem Streifen 25 %); beschriftet nur so dicht, wie „100%“ ohne Gedränge Platz hat
  const every = barW / (total / 10) < 12 ? 25 : 10;
  const labelEvery = [10, 20, 50, 25, 100].find((step) => step % every === 0 && barW / (total / step) >= textWidth("100%", 14) + 14) ?? 100;
  const labelled = (p: number) => p === 0 || p === total || p === 100 || p % labelEvery === 0;
  const scaleTicks = Array.from({ length: Math.floor(total / every + 1e-9) + 1 }, (_, k) => k * every);
  if (Math.abs(scaleTicks[scaleTicks.length - 1] - total) > 1e-9) {
    // Skalenende beschriften; eine zu nahe Marke davor (nie 100 %) weicht
    if (total - scaleTicks[scaleTicks.length - 1] < every * 0.6 && scaleTicks[scaleTicks.length - 1] !== 100) scaleTicks.pop();
    scaleTicks.push(total);
  }
  // Skalenende zu nah an der Marke davor (z. B. 100 % | 110 %): Beschriftung eine Zeile tiefer
  const lowEnd = scale && scaleTicks.length > 1 && X(total) - X(scaleTicks[scaleTicks.length - 2]) < textWidth(`${total}%`, 14) + 8;
  if (lowEnd) H += 18;
  const state = draw ? partsState(view) : "";
  return (
    <figure className={"ct-diagram strip" + state + (editable ? " is-editable" : "")} ref={ref}>
      {node.title && <figcaption className="dg-title">{node.title}</figcaption>}
      <div className="dg-chart">
        <ErrorFlag show={!!draw && view.mark === "error" && view.mode === "edit"} ok={!!draw && okFlag(view)} className="corner" />
        <svg
          ref={svgRef}
          className="ct-svg dg-strip"
          viewBox={`0 0 ${W} ${H}`}
          width={W}
          height={H}
          role={draw ? "group" : "img"}
          aria-label={draw ? "Streifendiagramm: Ziehe die Grenzen zwischen den Teilen. Pfeiltasten verschieben, auf und ab wählt die Grenze." : "Streifendiagramm"}
          tabIndex={editable ? 0 : -1}
          data-gap={draw ? view.index : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={parts.onKeyDown}
        >
          {shown.map((_, i) => (
            <rect key={i} className={"dg-sector pc-" + colorOf(node.colors, i)} x={X(cum[i])} y={top} width={Math.max(0, X(cum[i + 1]) - X(cum[i]))} height={barH} />
          ))}
          {shown.map((v, i) => {
            const w = X(cum[i + 1]) - X(cum[i]);
            // live: Prozentwert dazu; passt beides nicht, steht nur der Wert im Teil
            const value = `${formatNumber(Math.round(v * 10) / 10)} %`;
            const full = node.labels[i] + (!draw && node.showValues && node.values ? ` ${formatNumber(node.values[i])}` : draw?.live ? ` ${value}` : "");
            const text = draw?.live && w <= textWidth(full, 15) + 10 ? value : full;
            return w > textWidth(text, 15) + 10 && v > 0
              ? <text key={"t" + i} className={"dg-strip-label on-" + colorOf(node.colors, i)} x={(X(cum[i]) + X(cum[i + 1])) / 2} y={top + barH / 2} textAnchor="middle" dominantBaseline="central">{text}</text>
              : null;
          })}
          <rect className="dg-rim" x={L} y={top} width={barW} height={barH} />
          {cum.slice(1, -1).map((p, i) => <line key={"b" + i} className="dg-bound" x1={X(p)} x2={X(p)} y1={top} y2={top + barH} />)}
          {scale && scaleTicks.map((p) => (
            <g key={"s" + p}>
              <line className="dg-scale" x1={X(p)} x2={X(p)} y1={top + barH} y2={top + barH + 7} />
              {labelled(p) && <text className="dg-scale-num" x={X(p)} y={top + barH + (lowEnd && p === total ? 42 : 24)} textAnchor="middle">{p}%</text>}
            </g>
          ))}
          {scale && every === 10 && Array.from({ length: Math.floor(total / 5) }, (_, k) => k * 5 + 5).filter((p) => p % 10).map((p) => (
            <line key={"m" + p} className="dg-scale" x1={X(p)} x2={X(p)} y1={top + barH} y2={top + barH + 4} />
          ))}
          {showSolution && draw && draw.answer.slice(0, -1).reduce<number[]>((acc, v) => [...acc, (acc[acc.length - 1] ?? 0) + v], []).map((p, i) => (
            <line key={"sol" + i} className="dg-solution" x1={X(p)} x2={X(p)} y1={top - 8} y2={top + barH + 8} />
          ))}
          {editable && bounds.slice(1, -1).map((p, k) => (
            <g key={"h" + k} className={"dg-strip-handle" + (parts.selected === k + 1 ? " selected" : "")}>
              <rect x={X(p) - 7} y={top - 8} width={14} height={barH + 16} rx={7} />
              <line x1={X(p) - 2} x2={X(p) - 2} y1={top + barH / 2 - 9} y2={top + barH / 2 + 9} />
              <line x1={X(p) + 2} x2={X(p) + 2} y1={top + barH / 2 - 9} y2={top + barH / 2 + 9} />
            </g>
          ))}
        </svg>
        {editable && <span className="visually-hidden" aria-live="polite">{partsSpoken(node.labels, parts.values, bounds, parts.selected, !!draw?.live, (v) => `${formatNumber(Math.round(v * 10) / 10)} %`)}</span>}
      </div>
      <Legend labels={node.labels} colors={node.colors} values={!draw && node.showValues ? node.values : undefined} />
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Uhr

export function ClockView({ node }: { node: Extract<Content, { t: "clock" }> }) {
  const size = 220, c: XY = [110, 110], R = 96;
  const hour = ((node.h % 12) + node.m / 60) * 30;
  const minute = node.m * 6;
  const hand = (deg: number, len: number, cls: string) => {
    const p = clockPoint(c, len, deg);
    return <line className={cls} x1={c[0]} y1={c[1]} x2={p[0]} y2={p[1]} />;
  };
  return (
    <figure className="ct-diagram clock">
      <svg className="ct-svg dg-clock" viewBox={`0 0 ${size} ${size}`} width={size} height={size} style={{ maxWidth: size }} role="img" aria-label={node.label ?? "Uhr"}>
        <circle className="clock-face" cx={c[0]} cy={c[1]} r={R} />
        {Array.from({ length: 60 }, (_, i) => {
          const a = clockPoint(c, R - (i % 5 ? 5 : 10), i * 6);
          const b = clockPoint(c, R - 1, i * 6);
          return <line key={i} className={"clock-tick" + (i % 5 ? "" : " hour")} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
        })}
        {Array.from({ length: 12 }, (_, i) => {
          const p = clockPoint(c, R - 24, (i + 1) * 30);
          return <text key={i} className="clock-num" x={p[0]} y={p[1]} textAnchor="middle" dominantBaseline="central">{i + 1}</text>;
        })}
        {hand(hour, R * 0.5, "clock-hand hour")}
        {hand(minute, R * 0.78, "clock-hand minute")}
        <circle className="clock-pin" cx={c[0]} cy={c[1]} r={5} />
      </svg>
      {node.label && <figcaption className="ct-caption">{node.label}</figcaption>}
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Glücksrad

export function WheelView({ node }: { node: Extract<Content, { t: "wheel" }> }) {
  const size = 240, c: XY = [120, 128], R = 100;
  const weights = node.sectors.map((sector) => sector.weight ?? 1);
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  // Mit Zeiger: Rad etwas gedreht, damit der Zeiger in ein Feld zeigt und nicht genau auf eine Grenze
  let acc = node.pointer ? -(weights[0] / sum) * 360 * 0.35 : 0;
  return (
    <figure className="ct-diagram wheel">
      <svg className="ct-svg dg-wheel" viewBox={`0 0 ${size} ${size - 6}`} width={size} height={size - 6} style={{ maxWidth: size }} role="img" aria-label={`Glücksrad mit ${node.sectors.length} Feldern: ${node.sectors.map((sector) => [COLOR_DE[sector.color], sector.label?.replace("\n", " ")].filter(Boolean).join(" ")).join(", ")}`}>
        {node.sectors.map((sector, i) => {
          const from = acc;
          acc += (weights[i] / sum) * 360;
          const both = node.showAngles && sector.label;
          const mid = clockPoint(c, R * (both ? 0.5 : 0.64), (from + acc) / 2);
          const angleAt = clockPoint(c, R * (both ? 0.8 : 0.64), (from + acc) / 2);
          return (
            <g key={i}>
              <path className={"dg-sector wheel-field pc-" + sector.color} d={sectorPath(c, R, from, acc)} />
              {sector.label && !sector.label.includes("\n") && <text className={"wheel-label on-" + sector.color} x={mid[0]} y={mid[1]} textAnchor="middle" dominantBaseline="central">{sector.label}</text>}
              {/* zweizeilig („3\nGe“): Feldnummer groß, darunter das Farbkürzel kleiner */}
              {sector.label?.includes("\n") && (
                <text className={"wheel-label on-" + sector.color} x={mid[0]} y={mid[1]} textAnchor="middle">
                  <tspan x={mid[0]} dy="-0.12em">{sector.label.split("\n")[0]}</tspan>
                  <tspan className="wheel-tag" x={mid[0]} dy="1.0em">{sector.label.split("\n")[1]}</tspan>
                </text>
              )}
              {node.showAngles && acc - from > 12 && <text className={"wheel-label wheel-angle on-" + sector.color} x={angleAt[0]} y={angleAt[1]} textAnchor="middle" dominantBaseline="central">{formatNumber(Math.round((acc - from) * 10) / 10)}°</text>}
            </g>
          );
        })}
        <circle className="dg-rim" cx={c[0]} cy={c[1]} r={R} />
        <circle className="wheel-hub" cx={c[0]} cy={c[1]} r={7} />
        {node.pointer && <path className="wheel-pointer" d={`M ${c[0]} ${c[1] - R + 14} l -11 -24 h 22 z`} />}
      </svg>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Waage

export function BalanceView({ node }: { node: Extract<Content, { t: "balance" }> }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const W = Math.min(measured, 560);
  const tilt = node.tilt === "left" ? -7 : node.tilt === "right" ? 7 : 0;
  const cx = W / 2, pivotY = 70;
  // Schalen ganz im Bild: Schalenbreite aus der Breite, Arm so kurz, dass die äußere Schalenkante noch hineinpasst
  const panW = Math.min(150, W * 0.42);
  const arm = Math.max(40, Math.min(W * 0.36, 190, (W - panW) / 2 - 6));
  const rad = (tilt * Math.PI) / 180;
  const end = (side: -1 | 1): XY => [cx + side * arm * Math.cos(rad), pivotY + side * arm * Math.sin(rad)];
  const label = node.boxLabel ?? "x";
  const items = (pan: BalancePan) => [
    ...Array.from({ length: pan.boxes ?? 0 }, () => ({ box: true as const, text: label })),
    ...(pan.weights ?? []).map((w) => ({ box: false as const, text: typeof w === "number" ? formatNumber(w) : w })),
  ];
  // Stapel je Schale: Größe so wählen, dass möglichst wenige Reihen nötig sind; die Schnüre werden so lang, dass alle
  // Reihen unter dem Balken in der Schale liegen (beide Seiten gleich lang)
  const layout = (pan: BalancePan) => {
    const count = items(pan).length;
    let size = count > 8 ? 24 : 30;
    const fit = (s: number) => Math.max(1, Math.floor((panW - 8) / (s + 4)));
    while (size > 22 && Math.ceil(count / fit(size)) > 1 && Math.ceil(count / fit(size - 2)) < Math.ceil(count / fit(size))) size -= 2;
    const perRow = fit(size);
    return { size, perRow, rows: Math.max(1, Math.ceil(count / perRow)) };
  };
  const lay = { [-1]: layout(node.left), [1]: layout(node.right) } as Record<-1 | 1, ReturnType<typeof layout>>;
  const hang = Math.max(64, ...([-1, 1] as const).map((side) => lay[side].rows * (lay[side].size + 3) + 22));
  const drawPan = (side: -1 | 1) => {
    const [ex, ey] = end(side);
    const panY = ey + hang;
    const list = items(side === -1 ? node.left : node.right);
    const { size, perRow, rows } = lay[side];
    return (
      <g key={side}>
        <line className="bal-string" x1={ex} y1={ey} x2={ex - panW / 2 + 6} y2={panY} />
        <line className="bal-string" x1={ex} y1={ey} x2={ex + panW / 2 - 6} y2={panY} />
        <path className="bal-pan" d={`M ${ex - panW / 2} ${panY} h ${panW} l -12 10 h ${-(panW - 24)} z`} />
        {list.map((item, i) => {
          const row = Math.floor(i / perRow);
          const inRow = Math.min(perRow, list.length - row * perRow);
          const col = i % perRow;
          const x = ex - (inRow * (size + 4) - 4) / 2 + col * (size + 4);
          const y = panY - (rows - row) * (size + 3);
          return item.box ? (
            <g key={i}>
              <rect className="bal-box" x={x} y={y} width={size} height={size} rx={4} />
              <text className="bal-box-label" x={x + size / 2} y={y + size / 2 + 1} textAnchor="middle" dominantBaseline="central">{svgName(item.text)}</text>
            </g>
          ) : (
            <g key={i}>
              <path className="bal-weight" d={`M ${x + 3} ${y + size} L ${x + 7} ${y + 4} h ${size - 14} L ${x + size - 3} ${y + size} z`} />
              <text className="bal-weight-label" x={x + size / 2} y={y + size / 2 + 3} textAnchor="middle" dominantBaseline="central" style={{ fontSize: item.text.length > 2 ? 11 : 14 }}>{item.text}</text>
            </g>
          );
        })}
      </g>
    );
  };
  const H = pivotY + Math.abs(Math.sin(rad) * arm) + hang + 60;
  const [lx, ly] = end(-1);
  const [rx, ry] = end(1);
  return (
    <div className="ct-diagram balance" ref={ref}>
      <svg className="ct-svg dg-balance" viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ maxWidth: W }} role="img" aria-label="Waage">
        <path className="bal-stand" d={`M ${cx - 50} ${H - 8} h 100 l -8 -12 h -84 z M ${cx - 5} ${H - 20} V ${pivotY} h 10 V ${H - 20} z`} />
        <line className="bal-beam" x1={lx} y1={ly} x2={rx} y2={ry} />
        <circle className="bal-pivot" cx={cx} cy={pivotY} r={7} />
        <path className="bal-needle" d={`M ${cx} ${pivotY - 8} l ${-5} -26 h 10 z`} transform={`rotate(${tilt} ${cx} ${pivotY})`} />
        {drawPan(-1)}
        {drawPan(1)}
      </svg>
    </div>
  );
}
