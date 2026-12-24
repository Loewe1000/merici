// Grafische Darstellungen mit Eingaben: Strichliste, Säulen/Balken (ziehbar), Zahlenstrahl (Punkt setzen,
// Zahl unter der Marke), Karte. Reines SVG/HTML, Pointer Events, Rastung.
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Minus, Plus } from "lucide-react";
import type { BarGap, Content, GapInput, NumberGap, PointGap } from "../../content/types";
import { clamp, fmt, isMultiple, lineGeometry, snapTo, textWidth, useWidth, FONT, type LineGeometry } from "./geometry";
import { ScrollX } from "./ScrollX";
import { MapSceneLayer, hashText } from "./mapScene";
import { ErrorFlag, okFlag, NumberField, numberOf, useGap } from "./gaps";
import { SvgFlag, flagOf } from "./svgFlag";
import { SvgUnitText } from "./svgUnit";
import { hasUnitFraction } from "../../content/unitLabel";

// ---------------------------------------------------------------------------
// Strichliste – echte Fünferbündel. Ist die Anzahl eine Lücke, legt das Kind die Striche selbst (+/−).

/** Beschreibung ohne fertige Anzahl (die soll das Kind selbst zählen) */
const tallyWords = (bundles: number, singles: number) =>
  [bundles ? `${bundles} Fünferbündel` : "", singles ? `${singles} ${singles === 1 ? "einzelner Strich" : "einzelne Striche"}` : ""].filter(Boolean).join(" und ") || "keine Striche";

/**
 * Striche als Fünferbündel; jedes Bündel ist ein eigenes kleines SVG, damit lange Strichlisten am Handy
 * in die nächste Zeile umbrechen statt über den Rand zu laufen.
 */
function TallyMarks({ count, className = "" }: { count: number; className?: string }) {
  const stroke = 10;
  const h = 34;
  const bundles = Math.floor(count / 5);
  const singles = count % 5;
  const bundleW = 4 * stroke + 8;
  return (
    <span className={"tally-marks " + className} role="img" aria-label={tallyWords(bundles, singles)}>
      {Array.from({ length: bundles }, (_, b) => (
        <svg key={"b" + b} width={bundleW} height={h} viewBox={`0 0 ${bundleW} ${h}`} aria-hidden="true">
          {[0, 1, 2, 3].map((i) => <line key={i} x1={8 + i * stroke} x2={8 + i * stroke} y1={4} y2={h - 4} />)}
          <line x1={3} x2={8 + 3 * stroke + 5} y1={h - 7} y2={7} />
        </svg>
      ))}
      {singles > 0 && (
        <svg width={8 + (singles - 1) * stroke + 6} height={h} viewBox={`0 0 ${8 + (singles - 1) * stroke + 6} ${h}`} aria-hidden="true">
          {Array.from({ length: singles }, (_, i) => <line key={i} x1={8 + i * stroke} x2={8 + i * stroke} y1={4} y2={h - 4} />)}
        </svg>
      )}
      {count === 0 && <svg width={1} height={h} aria-hidden="true" />}
    </span>
  );
}

const TALLY_MAX = 60;

/**
 * Zeile mit Lücke: Das Kind legt die Striche selbst – Antippen der Fläche oder „+“ setzt einen Strich,
 * „−“ nimmt einen weg; jeder fünfte Strich wird als Querstrich gezeichnet. Die Eingabe ist die Anzahl.
 */
function TallyGapRow({ label, gap, first = true }: { label: string; gap: NumberGap; /** nur das erste Feld trägt den Hinweis „Tippe hier …“ */ first?: boolean }) {
  const view = useGap(gap, { kind: "number", text: "" } as Extract<GapInput, { kind: "number" }>);
  const own = numberOf(view.input) ?? 0;
  const showSolution = view.mode === "solution" && !view.ownCorrect;
  const setCount = (count: number) => {
    const next = clamp(count, 0, TALLY_MAX);
    view.set({ kind: "number", text: next === 0 ? "" : String(next) });
  };
  const state = view.mode === "done" || (view.mode === "solution" && view.ownCorrect) ? " is-ok" : showSolution ? " is-solution" : view.mark === "error" ? " is-error" : "";
  return (
    <tr className={"tally-row gap" + state}>
      <th scope="row">{label}</th>
      <td>
        <div className="tally-edit">
          <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />
          {view.editable ? (
            <button
              type="button"
              className="tally-marks-wrap"
              onClick={() => setCount(own + 1)}
              aria-label={`Strichliste ${label}, antippen für einen Strich mehr`}
              data-gap={view.index}
            >
              {own > 0 ? <TallyMarks count={own} /> : first ? <span className="tally-empty">Tippe hier für einen Strich</span> : <span className="tally-empty" aria-hidden="true">&nbsp;</span>}
            </button>
          ) : (
            <div className="tally-marks-wrap" data-gap={view.index}>
              {showSolution && own > 0 && <TallyMarks count={own} className="own" />}
              <TallyMarks count={showSolution ? gap.answer : own} className={showSolution ? "solution" : ""} />
            </div>
          )}
          {view.editable && (
            <span className="stepper">
              <button type="button" className="stepper-btn" aria-label={`${label}: einen Strich weniger`} disabled={own === 0} onClick={() => setCount(own - 1)}><Minus size={22} /></button>
              <button type="button" className="stepper-btn" aria-label={`${label}: einen Strich mehr`} disabled={own >= TALLY_MAX} onClick={() => setCount(own + 1)}><Plus size={22} /></button>
            </span>
          )}
        </div>
      </td>
    </tr>
  );
}

export function TallyView({ node }: { node: Extract<Content, { t: "tally" }> }) {
  return (
    <ScrollX>
      <table className="ct-tally">
        {node.title && <caption>{node.title}</caption>}
        <thead><tr><th scope="col" /><th scope="col">Strichliste</th></tr></thead>
        <tbody>
          {node.rows.map((row, index) => (typeof row.count === "number"
            ? (
              <tr key={index} className="tally-row">
                <th scope="row">{row.label}</th>
                <td><TallyMarks count={row.count} /></td>
              </tr>
            )
            : <TallyGapRow key={index} label={row.label} gap={row.count} first={index === node.rows.findIndex((item) => typeof item.count !== "number")} />))}
        </tbody>
      </table>
    </ScrollX>
  );
}

// ---------------------------------------------------------------------------
// Säulen- und Balkendiagramm; BarGap = Säule, die das Kind auf die richtige Höhe zieht.
// Bewusst OHNE Zahlenanzeige und ohne ±-Knöpfe: Die Kompetenz ist, die Höhe an der Achse abzulesen.
// Rastung am Raster (snap bzw. axisStep); Tippen irgendwo in die Spalte setzt die Höhe; Pfeiltasten gehen auch.

type BarsNode = Extract<Content, { t: "bars" }>;
type BarInput = Extract<GapInput, { kind: "bar" }>;

function useBar(gap: BarGap | null) {
  // Hooks immer aufrufen; für feste Säulen mit einem Platzhalter
  return useGap(gap ?? ({ gap: "bar", answer: 0 } as BarGap), { kind: "bar", value: null } as BarInput);
}

interface BarSlot {
  label: string;
  fixed: number | null;
  gap: BarGap | null;
  view: ReturnType<typeof useBar>;
  step: number;
}

export function BarsView({ node }: { node: BarsNode }) {
  // neu aufbauen, sobald sich die Zahl der Säulen ändert (z. B. nächste Aufgabe im selben Platz) – je Säule ein Hook
  return <BarsInner key={node.values.length} node={node} />;
}

function BarsInner({ node }: { node: BarsNode }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  // pro Säule ein Hook – BarsView baut neu auf, wenn sich die Anzahl ändert
  const slots: BarSlot[] = node.values.map((value, index) => {
    const gap = typeof value === "object" ? value : null;
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const view = useBar(gap);
    return { label: node.labels[index], fixed: gap ? null : (value as number), gap, view, step: gap?.snap ?? node.axisStep };
  });
  const [dragging, setDragging] = useState<number | null>(null);

  const setValue = (slot: BarSlot, value: number) => {
    const next = clamp(snapTo(value, slot.step), 0, node.max);
    if (next !== slot.view.input.value) slot.view.set({ kind: "bar", value: next });
  };

  const props: BarsProps = { node, W, slots, dragging, setDragging, setValue };
  return (
    <div className="ct-bars" ref={ref}>
      {node.orientation === "horizontal" ? <HorizontalBars {...props} /> : <VerticalBars {...props} />}
    </div>
  );
}

interface BarsProps {
  node: BarsNode;
  W: number;
  slots: BarSlot[];
  dragging: number | null;
  setDragging: (index: number | null) => void;
  setValue: (slot: BarSlot, value: number) => void;
}

function barClass(slot: BarSlot) {
  if (!slot.gap) return "bar";
  const v = slot.view;
  if (v.mode === "done" || (v.mode === "solution" && v.ownCorrect)) return "bar gap is-ok";
  if (v.mode === "solution") return "bar gap is-own-wrong";
  if (v.mark === "error") return "bar gap is-error";
  return "bar gap";
}

const anyEditable = (slots: BarSlot[]) => slots.some((slot) => slot.gap && slot.view.editable);

/** Ziehen (Pointer-Capture) und Pfeiltasten auf der Trefferfläche einer Säule */
function barHandlers(props: BarsProps, index: number, toValue: (event: PointerEvent<SVGElement>) => number, horizontal: boolean) {
  const slot = props.slots[index];
  if (!slot.gap || !slot.view.editable) return {};
  const kind = horizontal ? "Balken" : "Säule";
  return {
    tabIndex: 0,
    focusable: "true" as const,
    "aria-label": `${kind} ${slot.label}: ziehen oder mit den Pfeiltasten einstellen`,
    "data-gap": slot.view.index,
    onPointerDown: (event: PointerEvent<SVGElement>) => {
      event.preventDefault();
      try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* ohne Capture weiterziehen */ }
      props.setDragging(index);
      props.setValue(slot, toValue(event));
    },
    onPointerMove: (event: PointerEvent<SVGElement>) => {
      if (props.dragging !== index) return;
      props.setValue(slot, toValue(event));
    },
    onPointerUp: () => props.setDragging(null),
    onPointerCancel: () => props.setDragging(null),
    onKeyDown: (event: KeyboardEvent<SVGElement>) => {
      const current = slot.view.input.value ?? 0;
      let next: number | null = null;
      if (event.key === "ArrowUp" || event.key === "ArrowRight") next = current + slot.step;
      else if (event.key === "ArrowDown" || event.key === "ArrowLeft") next = current - slot.step;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = props.node.max;
      if (next === null) return;
      event.preventDefault();
      event.stopPropagation();
      props.setValue(slot, next);
    },
  };
}

/** Diagrammtitel; lange Titel werden auf schmalen Bildschirmen kleiner statt abgeschnitten */
function ChartTitle({ title, W }: { title: string; W: number }) {
  const size = Math.max(12, Math.min(FONT, (W - 16) / (title.length * 0.6)));
  return <text className="svg-title" x={W / 2} y={20} textAnchor="middle" style={{ fontSize: size }}>{title}</text>;
}

function svgPoint(event: PointerEvent<SVGElement>, W: number, H: number) {
  const svg = (event.currentTarget as SVGElement).ownerSVGElement ?? (event.currentTarget as SVGSVGElement);
  const rect = svg.getBoundingClientRect();
  return { x: ((event.clientX - rect.left) / rect.width) * W, y: ((event.clientY - rect.top) / rect.height) * H };
}

function VerticalBars(props: BarsProps) {
  const { node, W, slots, dragging } = props;
  const axisMax = node.max;
  const lines = Math.round(axisMax / node.axisStep);
  const labelEvery = lines > 14 ? 2 : 1;
  const left = Math.max(44, textWidth(fmt(axisMax)) + 18);
  const right = 12;
  const titleH = node.title ? 30 : 0;
  const unitH = node.unit ? (hasUnitFraction(node.unit) ? 44 : 26) : 8;
  const top = titleH + unitH + 24;
  const plotH = W < 480 ? 240 : 280;
  const n = slots.length;
  const slotW = (W - left - right) / n;
  const longest = Math.max(...slots.map((slot) => textWidth(slot.label, FONT - 1)));
  const rotate = longest > slotW - 6;
  const bottom = rotate ? 24 + longest * 0.72 : 42;
  const H = top + plotH + bottom;
  const y = (v: number) => top + plotH - (v / axisMax) * plotH;
  const barW = Math.min(58, slotW * 0.62);
  const toValue = (event: PointerEvent<SVGElement>) => ((top + plotH - svgPoint(event, W, H).y) / plotH) * axisMax;
  const editable = anyEditable(slots);

  return (
    <svg className={"ct-svg" + (editable ? " is-editable vertical" : "")} viewBox={`0 0 ${W} ${H}`} width={W} height={H} role={editable ? "group" : "img"} aria-label={node.title ?? "Säulendiagramm"}>
      {node.title && <ChartTitle title={node.title} W={W} />}
      {node.unit && <SvgUnitText className="svg-muted" size={15} x={left - 8} y={titleH + (hasUnitFraction(node.unit) ? 26 : 18)} text={node.unit} />}
      {Array.from({ length: lines + 1 }, (_, i) => {
        const v = Number((i * node.axisStep).toPrecision(12));
        return (
          <g key={i}>
            <line className={i === 0 ? "svg-axis" : "svg-grid"} x1={left} x2={W - right} y1={y(v)} y2={y(v)} />
            {i % labelEvery === 0 && <text className="svg-tick" x={left - 8} y={y(v)} textAnchor="end" dominantBaseline="central">{fmt(v)}</text>}
          </g>
        );
      })}
      <line className="svg-axis" x1={left} x2={left} y1={top - 6} y2={top + plotH} />
      {slots.map((slot, i) => {
        const cx = left + slotW * (i + 0.5);
        const own = slot.gap ? slot.view.input.value : slot.fixed;
        const showSolution = !!slot.gap && slot.view.mode === "solution" && !slot.view.ownCorrect;
        const slotEditable = !!slot.gap && slot.view.editable;
        const handleY = y(own ?? 0);
        return (
          <g key={i}>
            {props.node.mark?.includes(i) && <rect className="bar-mark" x={cx - barW / 2 - 7} y={top - 6} width={barW + 14} height={plotH + 6} rx={7} />}
            {slotEditable && <rect className={"bar-slot" + (dragging === i ? " is-dragging" : "")} x={cx - barW / 2 - 4} y={top - 4} width={barW + 8} height={plotH + 4} rx={6} />}
            {own !== null && own > 0 && <rect className={barClass(slot)} x={cx - barW / 2} y={y(own)} width={barW} height={top + plotH - y(own)} rx={3} />}
            {showSolution && slot.gap!.answer > 0 && (
              <rect className="bar-solution" x={cx - barW / 2 - 3} y={y(slot.gap!.answer)} width={barW + 6} height={top + plotH - y(slot.gap!.answer)} rx={4} />
            )}
            {slotEditable && (
              <g className={"bar-handle" + (dragging === i ? " is-dragging" : "")} pointerEvents="none">
                <rect x={cx - barW / 2 - 4} y={handleY - 8} width={barW + 8} height={16} rx={8} />
                <line x1={cx - 10} x2={cx + 10} y1={handleY - 2} y2={handleY - 2} />
                <line x1={cx - 10} x2={cx + 10} y1={handleY + 2} y2={handleY + 2} />
              </g>
            )}
            {slotEditable && <rect className="bar-hit" x={left + slotW * i} y={top - 24} width={slotW} height={plotH + 30} {...barHandlers(props, i, toValue, false)} />}
            {rotate ? (
              <text className="svg-label small" x={cx} y={top + plotH + 20} textAnchor="end" dominantBaseline="central" transform={`rotate(-40 ${cx} ${top + plotH + 20})`}>{slot.label}</text>
            ) : (
              <text className="svg-label" x={cx} y={top + plotH + 30} textAnchor="middle">{slot.label}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function HorizontalBars(props: BarsProps) {
  const { node, W, slots, dragging } = props;
  const axisMax = node.max;
  const lines = Math.round(axisMax / node.axisStep);
  const left = Math.max(...slots.map((slot) => textWidth(slot.label))) + 26;
  const right = Math.max(18, textWidth(fmt(axisMax)) / 2 + 6);
  const plotW = W - left - right;
  const tickW = textWidth(fmt(axisMax), 16) + 8;
  const labelEvery = Math.max(1, Math.ceil(tickW / (plotW / lines)));
  const titleH = node.title ? 34 : 6;
  const rowH = 54;
  const plotH = rowH * slots.length;
  const top = titleH + 6;
  const H = top + plotH + (node.unit ? (hasUnitFraction(node.unit) ? 70 : 56) : 36);
  const x = (v: number) => left + (v / axisMax) * plotW;
  const toValue = (event: PointerEvent<SVGElement>) => ((svgPoint(event, W, H).x - left) / plotW) * axisMax;
  const editable = anyEditable(slots);

  return (
    <svg className={"ct-svg" + (editable ? " is-editable horizontal" : "")} viewBox={`0 0 ${W} ${H}`} width={W} height={H} role={editable ? "group" : "img"} aria-label={node.title ?? "Balkendiagramm"}>
      {node.title && <ChartTitle title={node.title} W={W} />}
      {Array.from({ length: lines + 1 }, (_, i) => {
        const v = Number((i * node.axisStep).toPrecision(12));
        return (
          <g key={i}>
            <line className={i === 0 ? "svg-axis" : "svg-grid"} x1={x(v)} x2={x(v)} y1={top} y2={top + plotH} />
            {i % labelEvery === 0 && <text className="svg-tick" x={x(v)} y={top + plotH + 22} textAnchor="middle">{fmt(v)}</text>}
          </g>
        );
      })}
      <line className="svg-axis" x1={left} x2={W - right + 6} y1={top + plotH} y2={top + plotH} />
      {node.unit && <SvgUnitText className="svg-muted" size={15} x={W - right} y={top + plotH + (hasUnitFraction(node.unit) ? 52 : 46)} textAnchor="end" text={node.unit} />}
      {slots.map((slot, i) => {
        const cy = top + rowH * (i + 0.5);
        const own = slot.gap ? slot.view.input.value : slot.fixed;
        const showSolution = !!slot.gap && slot.view.mode === "solution" && !slot.view.ownCorrect;
        const slotEditable = !!slot.gap && slot.view.editable;
        const handleX = x(own ?? 0);
        return (
          <g key={i}>
            <text className="svg-label" x={left - 14} y={cy} textAnchor="end" dominantBaseline="central">{slot.label}</text>
            {props.node.mark?.includes(i) && <rect className="bar-mark" x={left - 4} y={cy - 21} width={plotW + 8} height={42} rx={7} />}
            {slotEditable && <rect className={"bar-slot" + (dragging === i ? " is-dragging" : "")} x={left} y={cy - 19} width={plotW + 4} height={38} rx={6} />}
            {own !== null && own > 0 && <rect className={barClass(slot)} x={left} y={cy - 13} width={x(own) - left} height={26} rx={3} />}
            {showSolution && slot.gap!.answer > 0 && (
              <rect className="bar-solution" x={left} y={cy - 16} width={x(slot.gap!.answer) - left} height={32} rx={4} />
            )}
            {slotEditable && (
              <g className={"bar-handle" + (dragging === i ? " is-dragging" : "")} pointerEvents="none">
                <rect x={handleX - 8} y={cy - 17} width={16} height={34} rx={8} />
                <line x1={handleX - 2} x2={handleX - 2} y1={cy - 8} y2={cy + 8} />
                <line x1={handleX + 2} x2={handleX + 2} y1={cy - 8} y2={cy + 8} />
              </g>
            )}
            {slotEditable && <rect className="bar-hit" x={left - 12} y={cy - rowH / 2} width={plotW + 24} height={rowH} {...barHandlers(props, i, toValue, true)} />}
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Zahlenstrahl: Marken, gestrichelte Hilfslinien, Zahlfelder unter Marken, Punkt setzen

type LineNode = Extract<Content, { t: "numberline" }>;
type PointInput = Extract<GapInput, { kind: "point" }>;

function Axis({ geometry, y, W }: { geometry: LineGeometry; y: number; W: number }) {
  const size = { small: 8, medium: 12, label: 16 };
  return (
    <g>
      <line className="nl-line" x1={Math.max(4, geometry.x0 - 14)} x2={W - 10} y1={y} y2={y} />
      <path className="nl-arrow" d={`M ${W - 20} ${y - 8} L ${W - 6} ${y} L ${W - 20} ${y + 8} Z`} />
      {geometry.ticks.map((tick) => (
        <g key={tick.value}>
          <line className={"nl-tick " + tick.kind} x1={geometry.x(tick.value)} x2={geometry.x(tick.value)} y1={y - size[tick.kind]} y2={y + size[tick.kind]} />
          {tick.showLabel && <text className="svg-tick nl-label" x={geometry.x(tick.value)} y={y + 38} textAnchor="middle">{fmt(tick.value)}</text>}
        </g>
      ))}
    </g>
  );
}

const pin = (cx: number, tipY: number, className: string) => (
  <g className={className}>
    <path d={`M ${cx} ${tipY} L ${cx - 11} ${tipY - 20} A 13 13 0 1 1 ${cx + 11} ${tipY - 20} Z`} />
    <circle className="nl-pin-hole" cx={cx} cy={tipY - 28} r={4.5} />
    <SvgFlag x={cx + 15} y={tipY - 42} kind={flagOf(className)} />
  </g>
);

/**
 * Beschriftete Marken über dem Strahl: Pille so breit wie die Beschriftung (lange Zahlen wie „41 250“ passen hinein),
 * innerhalb der Zeichenfläche gehalten; liegen zwei zu nah beieinander, rückt eine in eine zweite, höhere Reihe.
 */
interface MarkPlace { cx: number; px: number; w: number; row: 0 | 1; label: string }
const MARK_ROW = 34;
function markLayout(node: LineNode, geometry: LineGeometry, W: number): { marks: MarkPlace[]; extra: number } {
  const labeled = [...(node.marks ?? []), ...(node.labelGaps ?? []).filter((item) => item.label).map((item) => ({ value: item.value, label: item.label! }))];
  const marks = labeled
    .map((mark) => {
      const cx = geometry.x(mark.value);
      const w = Math.max(28, textWidth(mark.label, 15) + 18);
      return { cx, px: clamp(cx, w / 2 + 1, Math.max(w / 2 + 1, W - w / 2 - 1)), w, row: 0 as 0 | 1, label: mark.label };
    })
    .sort((a, b) => a.px - b.px);
  const lastRight = [-Infinity, -Infinity];
  for (const mark of marks) {
    const left = mark.px - mark.w / 2;
    if (left >= lastRight[0] + 6) mark.row = 0;
    else if (left >= lastRight[1] + 6) mark.row = 1;
    else mark.row = lastRight[0] <= lastRight[1] ? 0 : 1;
    lastRight[mark.row] = mark.px + mark.w / 2;
  }
  return { marks, extra: marks.some((mark) => mark.row === 1) ? MARK_ROW : 0 };
}

/** Lücken unter dem Strahl: überlappen zwei Felder, rückt eines in eine zweite Reihe; am Rand nach innen geschoben */
interface GapPlace { row: number; dx: number }
const GAP_ROW = 58;

export function NumberLineView({ node }: { node: LineNode }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const stageRef = useRef<HTMLDivElement>(null);
  const [gapPlaces, setGapPlaces] = useState<GapPlace[]>([]);
  /** Maßstab der Zeichnung (gezeichnete Breite / viewBox-Breite): Auf schmalen Bildschirmen wird das SVG verkleinert, die Felder nicht */
  const [scale, setScale] = useState(1);
  /** Platz unter der Zeichnung für Felder, die tiefer liegen als das SVG (zweite Reihe), gemessen in Pixeln */
  const [padBottom, setPadBottom] = useState(0);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const svg = stage.querySelector<SVGSVGElement>(":scope > svg");
    const nextScale = svg && W > 0 ? Math.round((svg.getBoundingClientRect().width / W) * 1000) / 1000 || 1 : 1;
    if (nextScale !== scale) setScale(nextScale);
    const spans = [...stage.querySelectorAll<HTMLElement>(":scope > .nl-gap")];
    const width = stage.clientWidth;
    // Lage ohne die eigene Verschiebung messen (sonst schaukelt sich die Korrektur auf)
    const items = spans.map((el, index) => ({ index, left: el.offsetLeft - (parseFloat(el.style.marginLeft) || 0) - el.offsetWidth / 2, w: el.offsetWidth }));
    const places: GapPlace[] = spans.map(() => ({ row: 0, dx: 0 }));
    // bis zu drei Reihen: liegen drei Marken dicht beieinander (z. B. B, C, D im Abstand eines Schrittes), reichen zwei nicht
    const lastRight: number[] = [-Infinity, -Infinity, -Infinity];
    for (const item of [...items].sort((a, b) => a.left - b.left)) {
      const dx = Math.max(0, -item.left) - Math.max(0, item.left + item.w - width);
      const left = item.left + dx;
      const free = lastRight.findIndex((edge) => left >= edge + 8);
      const row = free >= 0 ? free : lastRight.indexOf(Math.min(...lastRight));
      lastRight[row] = left + item.w;
      places[item.index] = { row, dx: Math.round(dx) };
    }
    if (JSON.stringify(places) !== JSON.stringify(gapPlaces)) setGapPlaces(places);
    const svgH = svg?.getBoundingClientRect().height ?? 0;
    const lowest = Math.max(0, ...spans.map((el) => el.offsetTop + el.offsetHeight));
    const pad = Math.max(0, Math.ceil(lowest - svgH + 8));
    if (Math.abs(pad - padBottom) > 1) setPadBottom(pad);
  });
  // Einheiten stehen rechts neben dem Strahl: dafür wird die Linie etwas kürzer
  const unitSpace = node.unit || node.scale2?.unit ? Math.max(textWidth(node.unit ?? "", 16), textWidth(node.scale2?.unit ?? "", 16)) + 14 : 0;
  const lineW = W - unitSpace;
  const geometry = lineGeometry(node.line, lineW);
  const hasMarks = (node.marks?.length ?? 0) > 0 || (node.labelGaps ?? []).some((item) => item.label);
  // Platz für Bogenpfeile über dem Strahl
  const arrowSpace = node.arrows?.length ? arrowHeight(node, geometry) + 30 : 0;
  const { extra } = markLayout(node, geometry, lineW);
  const rangeLift = Math.max(0, ...(node.ranges ?? []).map((r) => (r.level ?? 0) * RANGE_STEP));
  const y = (node.point ? 92 : hasMarks ? 78 : 40) + arrowSpace + extra + rangeLift;
  const gapsBelow = (node.labelGaps?.length ?? 0) > 0;
  const scale2Space = node.scale2 ? 58 : 0;
  const rowsSpace = node.rows?.length ? ROW_H * node.rows.length + 14 : 0;
  const H = y + (gapsBelow ? 110 : 52) + scale2Space + rowsSpace;

  return (
    <div className="ct-numberline" ref={ref}>
      <div className="nl-stage" ref={stageRef} style={padBottom ? { paddingBottom: padBottom } : undefined}>
        {node.point
          ? <PointLayer node={node} point={node.point} geometry={geometry} W={W} lineW={lineW} H={H} y={y} />
          : (
            <svg className="ct-svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Zahlenstrahl">
              <LineDecor node={node} geometry={geometry} y={y} W={lineW} />
            </svg>
          )}
        {gapsBelow && node.labelGaps!.map((item, index) => (
          <span key={index} className="nl-gap" style={{ left: `${(geometry.x(item.value) / W) * 100}%`, top: Math.round((y + 50 + scale2Space) * scale + (gapPlaces[index]?.row ?? 0) * GAP_ROW), marginLeft: gapPlaces[index]?.dx || undefined }}>
            <NumberField gap={item.gap} />
          </span>
        ))}
      </div>
    </div>
  );
}

/** Zweite Skala unter dem Strahl (Doppelskala): Werte linear zur Hauptskala */
function SecondScale({ node, geometry, y, W }: { node: LineNode; geometry: LineGeometry; y: number; W: number }) {
  const s2 = node.scale2!;
  const { start, end } = node.line;
  const at = (v: number) => geometry.x(start + ((v - s2.start) / (s2.end - s2.start)) * (end - start));
  const count = Math.round((s2.end - s2.start) / s2.step);
  const values = Array.from({ length: count + 1 }, (_, i) => Number((s2.start + i * s2.step).toPrecision(12)));
  const labelW = Math.max(textWidth(fmt(s2.start), 16), textWidth(fmt(s2.end), 16)) + 12;
  const every = Math.max(1, Math.ceil(labelW / ((at(s2.start + s2.labelEvery) - at(s2.start)) || 1)));
  return (
    <g className="nl-scale2">
      <line className="nl-line thin" x1={at(s2.start)} x2={at(s2.end)} y1={y} y2={y} />
      {values.map((v) => {
        const labeled = isMultiple(v, s2.labelEvery) && Math.round(v / s2.labelEvery) % every === 0;
        return (
          <g key={v}>
            <line className="nl-tick small" x1={at(v)} x2={at(v)} y1={y - (labeled ? 10 : 6)} y2={y} />
            {labeled && <text className="svg-tick nl-label" x={at(v)} y={y + 22} textAnchor="middle">{fmt(v)}</text>}
          </g>
        );
      })}
      {s2.unit && <SvgUnitText className="svg-muted nl-unit" size={15} x={W + 4} y={y} dominantBaseline="central" text={s2.unit} />}
    </g>
  );
}

/** Reihen unter dem Strahl: Höhe je Reihe; Bereiche: Abstand übereinander */
const ROW_H = 40;
const RANGE_STEP = 14;

/** Bereiche (Intervalle), Punkte und Reihen auf bzw. unter dem Strahl */
function LineExtras({ node, geometry, y }: { node: LineNode; geometry: LineGeometry; y: number }) {
  const rowTop = y + 64 + (node.scale2 ? 58 : 0) + ((node.labelGaps?.length ?? 0) > 0 ? 58 : 0);
  return (
    <>
      {/* Punkte zuerst: ein geschlossener Bereichsrand liegt darüber (kein heller Ring, der wie „offen“ aussieht) */}
      {(node.dots ?? []).map((dot, index) => (
        <g key={"d" + index} className={"nl-dot " + (dot.color ?? "ink")}>
          <circle cx={geometry.x(dot.value)} cy={y} r={6.5} />
          {dot.label && <text className="nl-range-label" x={geometry.x(dot.value)} y={y - 22} textAnchor="middle">{dot.label}</text>}
        </g>
      ))}
      {(node.ranges ?? []).map((range, index) => {
        const x1 = geometry.x(Math.min(range.from, range.to)), x2 = geometry.x(Math.max(range.from, range.to));
        const yy = y - (range.level ?? 0) * RANGE_STEP;
        const open = (isFrom: boolean) => (isFrom ? range.openFrom : range.openTo);
        const lowIsFrom = range.from <= range.to;
        const cls = "nl-range " + (range.color ?? "accent");
        return (
          <g key={"r" + index} className={cls}>
            <line className="nl-range-bar" x1={x1} x2={x2} y1={yy} y2={yy} />
            <circle className={"nl-range-end" + (open(lowIsFrom) ? " open" : "")} cx={x1} cy={yy} r={7} />
            <circle className={"nl-range-end" + (open(!lowIsFrom) ? " open" : "")} cx={x2} cy={yy} r={7} />
            {range.label && <text className="nl-range-label" x={(x1 + x2) / 2} y={yy - 22} textAnchor="middle">{range.label}</text>}
          </g>
        );
      })}
      {(node.rows ?? []).map((row, index) => {
        const ly = rowTop + index * ROW_H + 18;
        return (
          <g key={"w" + index} className={"nl-row " + (row.color ?? "accent")}>
            {row.label && <text className="nl-row-label" x={geometry.x0 - 10} y={ly - 15} textAnchor="start">{row.label}</text>}
            <line className="nl-row-line" x1={geometry.x(node.line.start)} x2={geometry.x(node.line.end)} y1={ly} y2={ly} />
            {row.values.filter((v) => v >= node.line.start && v <= node.line.end).map((v, k) => <circle key={k} cx={geometry.x(v)} cy={ly} r={5.5} />)}
          </g>
        );
      })}
    </>
  );
}

/** Höhe des höchsten Bogenpfeils (px) */
function arrowHeight(node: LineNode, geometry: LineGeometry) {
  return Math.max(0, ...(node.arrows ?? []).map((arrow) => clamp(Math.abs(geometry.x(arrow.to) - geometry.x(arrow.from)) * 0.35, 18, 56)));
}

/** Bogenpfeile über dem Strahl (z. B. Addition): von from nach to, Beschriftung über der Mitte */
function LineArrows({ node, geometry, y }: { node: LineNode; geometry: LineGeometry; y: number }) {
  return (
    <g className="nl-arrows">
      {(node.arrows ?? []).map((arrow, index) => {
        const x1 = geometry.x(arrow.from);
        const x2 = geometry.x(arrow.to);
        const h = clamp(Math.abs(x2 - x1) * 0.35, 18, 56);
        const base = y - 14;
        const cx = (x1 + x2) / 2;
        const cy = base - 2 * h;
        // Pfeilspitze in Richtung der Tangente am Ende (vom Kontrollpunkt zum Endpunkt)
        const dx = x2 - cx, dy = base - cy;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;
        const tip = `M ${x2} ${base} L ${x2 - ux * 11 - uy * 6} ${base - uy * 11 + ux * 6} L ${x2 - ux * 11 + uy * 6} ${base - uy * 11 - ux * 6} Z`;
        return (
          <g key={index} className={"nl-arrowg " + (arrow.color ?? (index % 2 ? "g2" : "g1"))}>
            <path className="nl-arrow-arc" d={`M ${x1} ${base} Q ${cx} ${cy} ${x2 - ux * 6} ${base - uy * 6}`} />
            <path className="nl-arrow-tip" d={tip} />
            {arrow.label && <text className="nl-arrow-label" x={cx} y={base - h - 12} textAnchor="middle">{arrow.label}</text>}
          </g>
        );
      })}
    </g>
  );
}

function LineDecor({ node, geometry, y, W }: { node: LineNode; geometry: LineGeometry; y: number; W: number }) {
  const { marks, extra } = markLayout(node, geometry, W);
  return (
    <>
      {node.arrows?.length ? <LineArrows node={node} geometry={geometry} y={y} /> : null}
      {node.unit && <SvgUnitText className="svg-muted nl-unit" size={15} x={W + 4} y={y} dominantBaseline="central" text={node.unit} />}
      {node.scale2 && <SecondScale node={node} geometry={geometry} y={y + 64} W={W} />}
      {(node.dashed ?? []).map((value) => {
        // mit Reihen: Hilfslinie bis durch die letzte Reihe (gemeinsame Stelle, z. B. kgV); die Achsenzahl bleibt frei
        const x = geometry.x(value);
        const end = node.rows?.length ? y + 64 + (node.scale2 ? 58 : 0) + ((node.labelGaps?.length ?? 0) > 0 ? 58 : 0) + (node.rows.length - 1) * ROW_H + 30 : y + 22;
        return (
          <g key={"d" + value} className="nl-dashed-group">
            <line className="nl-dashed" x1={x} x2={x} y1={y - 48} y2={Math.min(end, y + 18)} />
            {end > y + 46 && <line className="nl-dashed" x1={x} x2={x} y1={y + 46} y2={end} />}
          </g>
        );
      })}
      <Axis geometry={geometry} y={y} W={W} />
      {(node.ranges?.length || node.dots?.length || node.rows?.length) ? <LineExtras node={node} geometry={geometry} y={y} /> : null}
      {marks.map((mark, index) => {
        const cy = mark.row === 1 ? 20 : 20 + extra;
        return (
          <g key={index} className="nl-mark">
            <line className="nl-mark-stem" x1={mark.cx} x2={mark.cx} y1={cy + 14} y2={y - 12} />
            <path className="nl-mark-head" d={`M ${mark.cx - 6} ${y - 16} L ${mark.cx} ${y - 5} L ${mark.cx + 6} ${y - 16} Z`} />
            <rect className="nl-mark-dot" x={mark.px - mark.w / 2} y={cy - 14} width={mark.w} height={28} rx={14} />
            <text className="nl-mark-text" x={mark.px} y={cy + 1} textAnchor="middle" dominantBaseline="central">{mark.label}</text>
          </g>
        );
      })}
      {(node.labelGaps ?? []).filter((item) => !item.label).map((item, index) => {
        const cx = geometry.x(item.value);
        return <path key={"g" + index} className="nl-mark-head" d={`M ${cx - 7} ${y + 26} L ${cx} ${y + 14} L ${cx + 7} ${y + 26} Z`} />;
      })}
    </>
  );
}

function PointLayer({ node, point, geometry, W, lineW, H, y }: { node: LineNode; point: PointGap; geometry: LineGeometry; W: number; lineW: number; H: number; y: number }) {
  const view = useGap(point, { kind: "point", value: null } as PointInput);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const value = view.input.value;
  const snap = point.snap ?? node.line.step;
  const count = Math.round((node.line.end - node.line.start) / snap);
  const showSolution = view.mode === "solution" && !view.ownCorrect;

  const valueAt = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return geometry.valueAt(((clientX - rect.left) / rect.width) * W, snap);
  };
  const update = (clientX: number) => {
    const next = valueAt(clientX);
    if (next !== null && next !== value) view.set({ kind: "point", value: next });
  };
  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!view.editable) return;
    const k = value === null ? Math.round(count / 2) - 1 : Math.round((value - node.line.start) / snap);
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = k + 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = k - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count;
    if (next === null) return;
    event.preventDefault();
    event.stopPropagation();
    view.set({ kind: "point", value: Number((node.line.start + clamp(next, 0, count) * snap).toPrecision(12)) });
  };
  const ownClass = "nl-pin" + (view.mode === "done" || (view.mode === "solution" && view.ownCorrect) ? " is-ok" : showSolution ? " is-own-wrong" : view.mark === "error" ? " is-error" : "");

  return (
    <svg
      ref={svgRef}
      className={"ct-svg nl-touch" + (view.editable ? " is-editable" : "")}
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="group"
      tabIndex={view.editable ? 0 : -1}
      aria-label="Zahlenstrahl: tippe auf die richtige Stelle oder nimm die Pfeiltasten"
      data-gap={view.index}
      onPointerDown={(event) => {
        if (!view.editable) return;
        event.preventDefault();
        dragging.current = true;
        try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* ohne Capture weiterziehen */ }
        update(event.clientX);
      }}
      onPointerMove={(event) => { if (dragging.current && view.editable) update(event.clientX); }}
      onPointerUp={() => { dragging.current = false; }}
      onPointerCancel={() => { dragging.current = false; }}
      onKeyDown={onKeyDown}
    >
      <rect className="nl-hit" x={0} y={0} width={W} height={H} />
      <LineDecor node={node} geometry={geometry} y={y} W={lineW} />
      {showSolution && pin(geometry.x(point.answer), y - 3, "nl-pin is-ok")}
      {value !== null && pin(geometry.x(value), y - 3, ownClass)}
      {view.editable && value === null && <text className="svg-muted" x={W / 2} y={y - 58} textAnchor="middle">Tippe auf den Zahlenstrahl</text>}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Karte (nur Anzeige)

export function MapView({ node }: { node: Extract<Content, { t: "map" }> }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const H = Math.round(clamp(W * 0.52, 220, 300));
  const maxLen = W - 150;
  const len = clamp((node.lengthCm / 13) * maxLen, 90, maxLen);
  const angle = ((((node.lengthCm * 37) % 24) - 12) * Math.PI) / 180;
  const cx = W / 2;
  const cy = H / 2 - 6;
  const ax = cx - (Math.cos(angle) * len) / 2;
  const ay = cy + (Math.sin(angle) * len) / 2;
  const bx = cx + (Math.cos(angle) * len) / 2;
  const by = cy - (Math.sin(angle) * len) / 2;
  const lengthText = fmt(node.lengthCm) + " cm";
  const pillW = textWidth(lengthText) + 20;
  // Ortsnamen über den Punkten, Längenschild unter der Strecke – so verdeckt das Schild nie einen Namen
  const anchorFor = (px: number, name: string) => {
    const w = textWidth(name);
    if (px - w / 2 < 8) return { x: 8, anchor: "start" as const, left: 8, right: 8 + w };
    if (px + w / 2 > W - 8) return { x: W - 8, anchor: "end" as const, left: W - 8 - w, right: W - 8 };
    return { x: px, anchor: "middle" as const, left: px - w / 2, right: px + w / 2 };
  };
  let a: { x: number; y: number; anchor: "start" | "middle" | "end" } = { ...anchorFor(ax, node.from), y: ay - 16 };
  let b: { x: number; y: number; anchor: "start" | "middle" | "end" } = { ...anchorFor(bx, node.to), y: by - 16 };
  const boxA = anchorFor(ax, node.from), boxB = anchorFor(bx, node.to);
  if (boxA.right + 10 > boxB.left) {
    // kurze Strecke: Namen außen neben die Punkte, sofern sie in die Karte passen
    if (ax - 14 - textWidth(node.from) >= 6) a = { x: ax - 14, y: ay + 6, anchor: "end" };
    if (bx + 14 + textWidth(node.to) <= W - 6) b = { x: bx + 14, y: by + 6, anchor: "start" };
    // passt keiner nach außen (lange Namen am Handy): einen Namen unter seinen Punkt, neben das Längenschild
    if (a.y < ay && b.y < by) {
      if (ax + 6 - textWidth(node.from) >= 6) a = { x: ax + 6, y: ay + 28, anchor: "end" };
      else if (bx - 6 + textWidth(node.to) <= W - 6) b = { x: bx - 6, y: by + 28, anchor: "start" };
    }
  }
  const scaleText = "Maßstab " + node.scaleLabel;
  const scaleW = textWidth(scaleText, 15) + 20;
  const labelBox = (l: { x: number; y: number; anchor: "start" | "middle" | "end" }, name: string) => {
    const w = textWidth(name);
    const x0 = l.anchor === "start" ? l.x : l.anchor === "end" ? l.x - w : l.x - w / 2;
    return { x0, y0: l.y - 15, x1: x0 + w, y1: l.y + 5 };
  };
  // Flächen, auf die die Landschaft keine Bäume/Wellen setzt
  const boxOfA = labelBox(a, node.from), boxOfB = labelBox(b, node.to);
  const keep = [boxOfA, boxOfB, { x0: cx - pillW / 2 - 6, y0: cy + 4, x1: cx + pillW / 2 + 6, y1: cy + 46 },
    { x0: W - scaleW - 12, y0: H - 42, x1: W - 12, y1: H - 12 }, { x0: W - 36, y0: 14, x1: W - 8, y1: 54 }];
  return (
    <div className="ct-map" ref={ref}>
      <svg className="ct-svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Karte von ${node.from} nach ${node.to}, ${lengthText}, ${scaleText}`}>
        <rect className="map-bg" x={1} y={1} width={W - 2} height={H - 2} rx={12} />
        <MapSceneLayer W={W} H={H} a={{ x: ax, y: ay }} b={{ x: bx, y: by }} scene={node.scene ?? "land"} spots={[node.fromAt, node.toAt]} keep={keep} labels={[{ x: (boxOfA.x0 + boxOfA.x1) / 2, y: (boxOfA.y0 + boxOfA.y1) / 2 }, { x: (boxOfB.x0 + boxOfB.x1) / 2, y: (boxOfB.y0 + boxOfB.y1) / 2 }]} seed={hashText(`${node.from}|${node.to}|${node.lengthCm}`)} />
        <text className="map-north" x={W - 22} y={30} textAnchor="middle">N</text>
        <path className="map-north-arrow" d={`M ${W - 22} 36 l -6 14 l 6 -4 l 6 4 z`} />
        <line className="map-route" x1={ax} y1={ay} x2={bx} y2={by} />
        <circle className="map-place" cx={ax} cy={ay} r={8} />
        <circle className="map-place" cx={bx} cy={by} r={8} />
        <text className="svg-label map-name" x={a.x} y={a.y} textAnchor={a.anchor}>{node.from}</text>
        <text className="svg-label map-name" x={b.x} y={b.y} textAnchor={b.anchor}>{node.to}</text>
        <g transform={`translate(${cx} ${cy}) rotate(${(-angle * 180) / Math.PI})`}>
          <rect className="map-pill" x={-pillW / 2} y={12} width={pillW} height={28} rx={14} />
          <text className="map-length" x={0} y={26} textAnchor="middle" dominantBaseline="central">{lengthText}</text>
        </g>
        <rect className="map-scale" x={W - scaleW - 12} y={H - 42} width={scaleW} height={30} rx={6} />
        <text className="map-scale-text" x={W - scaleW / 2 - 12} y={H - 26} textAnchor="middle" dominantBaseline="central">{scaleText}</text>
      </svg>
    </div>
  );
}
