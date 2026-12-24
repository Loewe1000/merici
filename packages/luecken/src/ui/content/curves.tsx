// Graph zeichnen durch Anfasser (coord.draw): Gerade durch P und Q, Parabel über Scheitel S und Formpunkt P,
// Exponentialkurve über A (auf der y-Achse), B (bei x = 1) und die verschiebbare Asymptote, Sinuskurve über Hochpunkt H
// und Mittellinienpunkt N. Tippen setzt den nächsten Anfasser, Ziehen verschiebt; alles rastet auf das Raster.
// Es werden NIE Koordinaten, Parameter oder Gleichungen angezeigt (Regel der Lehrkraft).
import { SvgFlag, flagOf } from "./svgFlag";
import { svgName } from "./mathName";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { CurveGap, GapInput, Pt } from "../../content/types";
import { CURVE_HANDLES, curveFn, curveParams, curveSolution, isOriginLine } from "../../content/formats";
import { interpolate, isPolyGap, polyHandleCount, polyNames } from "../../content/curvepoly";
import { sampleFn } from "../../content/fn";
import { useGap, type GapView } from "./gaps";

type XY = [number, number];
type CurveInput = Extract<GapInput, { kind: "curve" }>;

export interface CurveGeometry {
  toPx: (p: Pt) => XY;
  /** Pixel → Achsenwerte (ungerastet) */
  fromPx: (xy: XY) => Pt;
  xMin: number; xMax: number; yMin: number; yMax: number;
  xStep: number; yStep: number;
  VW: number; VH: number;
}

const HIT_PX = 30;
/** Exponentialkurve mit verschiebbarer Asymptote (beim Abklingen liegt sie fest auf der x-Achse) */
const mitAsymptote = (gap: CurveGap) => gap.kind === "exp" && !gap.achsenAsymptote;
/** wie viele Anfasser eine Kurve hat (ohne die Asymptote) */
const capacityOf = (g: CurveGap) => (isPolyGap(g) ? polyHandleCount(g) : isOriginLine(g) ? 1 : 2);
const namesOf = (g: CurveGap): string[] => (isPolyGap(g) ? polyNames(g) : isOriginLine(g) ? [CURVE_HANDLES.line[0]] : CURVE_HANDLES[g.kind]);
const clean = (v: number) => Number(v.toPrecision(12));

export function useCurves(draw: readonly CurveGap[], geo: CurveGeometry) {
  // feste Anzahl je Knoten → Reihenfolge der Hooks bleibt stabil
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const views = draw.map((gap) => useGap(gap, { kind: "curve", points: [], level: null } as CurveInput));
  const [selected, setSelected] = useState(0);
  /** Anfasser der gewählten Kurve: 0, 1 bzw. 2 = Asymptote (nur exp) */
  const [handle, setHandle] = useState(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null);
  /**
   * Während des Ziehens bleibt die Eingabe lokal (Vorschau) und wird erst beim Loslassen übernommen: So verschwindet eine
   * Fehlerkarte nicht mitten im Ziehen, das Layout springt nicht und der Punkt landet unter dem Finger.
   */
  const [preview, setPreview] = useState<{ index: number; input: CurveInput } | null>(null);
  const previewRef = useRef(preview);
  previewRef.current = preview;
  const editable = views.some((view) => view.editable);
  const current = views[selected];
  const gap = draw[selected];
  const inputOf = (index: number): CurveInput => (preview?.index === index ? preview.input : views[index]?.input ?? { kind: "curve", points: [], level: null });

  const snapOf = (g: CurveGap) => g.snap ?? 1;
  const stepY = (g: CurveGap) => g.snapY ?? geo.yStep * snapOf(g);
  const snapPoint = (g: CurveGap, h: number, [x, y]: Pt): Pt => {
    const sx = geo.xStep * snapOf(g), sy = stepY(g);
    let px = clean(geo.xMin + Math.round((x - geo.xMin) / sx) * sx);
    const py = clean(geo.yMin + Math.round((y - geo.yMin) / sy) * sy);
    if (g.kind === "exp") px = h === 0 ? 0 : g.bAt ?? 1; // A auf der y-Achse, B bei x = bAt
    if (isPolyGap(g)) { const fixed = g.xs?.[h]; if (fixed !== null && fixed !== undefined) px = fixed; } // feste Stelle: nur senkrecht ziehen
    return [Math.min(geo.xMax, Math.max(geo.xMin, px)), Math.min(geo.yMax, Math.max(geo.yMin, py))];
  };
  const snapLevel = (g: CurveGap, y: number) => {
    const sy = stepY(g);
    return Math.min(geo.yMax, Math.max(geo.yMin, clean(geo.yMin + Math.round((y - geo.yMin) / sy) * sy)));
  };

  const pointAt = (clientX: number, clientY: number): XY | null => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return null;
    return [((clientX - rect.left) / rect.width) * geo.VW, ((clientY - rect.top) / rect.height) * geo.VH];
  };

  /** neue Eingabe nach dem Setzen/Ziehen von Anfasser h (null = unverändert) */
  const next = (input: CurveInput, g: CurveGap, h: number, raw: Pt): CurveInput | null => {
    if (h === 2 && g.kind === "exp") {
      const level = snapLevel(g, raw[1]);
      return level !== input.level ? { kind: "curve", points: input.points, level } : null;
    }
    const at = snapPoint(g, h, raw);
    const before = input.points[h];
    if (before && before[0] === at[0] && before[1] === at[1]) return null;
    const points = [...input.points];
    if (h >= points.length) points.push(at);
    else points[h] = at;
    return { kind: "curve", points, level: input.level };
  };
  /** sofort übernehmen (Tastatur) */
  const apply = (view: GapView<CurveInput>, g: CurveGap, h: number, raw: Pt) => {
    const changed = next(view.input, g, h, raw);
    if (changed) view.set(changed);
  };
  /** nur Vorschau (Ziehen) */
  const move = (index: number, g: CurveGap, h: number, raw: Pt) => {
    const base = previewRef.current?.index === index ? previewRef.current.input : views[index].input;
    const changed = next(base, g, h, raw);
    if (changed) { const value = { index, input: changed }; previewRef.current = value; setPreview(value); }
  };
  const commit = () => {
    const value = previewRef.current;
    previewRef.current = null;
    setPreview(null);
    if (value) views[value.index]?.set(value.input);
    return value;
  };

  const handlers = {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      if (!editable || !current?.editable || !gap) return;
      const xy = pointAt(event.clientX, event.clientY);
      if (!xy) return;
      event.preventDefault();
      const input = current.input;
      const dist = (p: Pt) => { const q = geo.toPx(p); return Math.hypot(q[0] - xy[0], q[1] - xy[1]); };
      const near = input.points.map((p, i) => ({ i, d: dist(p) })).filter((item) => item.d < HIT_PX).sort((a, b) => a.d - b.d)[0];
      const asymptoteNear = mitAsymptote(gap) && input.points.length === 2 && Math.abs(geo.toPx([0, input.level ?? 0])[1] - xy[1]) < 22;
      // Anfasser getroffen → ziehen; sonst der gewählte (bzw. der nächste noch offene) Anfasser springt dorthin
      const h = near ? near.i : asymptoteNear || (mitAsymptote(gap) && handle === 2) ? 2 : Math.min(handle, input.points.length, capacityOf(gap) - 1);
      setHandle(h);
      drag.current = h;
      try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* ohne Capture weiter */ }
      move(selected, gap, h, geo.fromPx(xy));
    },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      if (drag.current === null || !current || !gap) return;
      const xy = pointAt(event.clientX, event.clientY);
      if (xy) move(selected, gap, drag.current, geo.fromPx(xy));
    },
    onPointerUp: () => {
      if (drag.current === null || !current) return;
      drag.current = null;
      const value = commit();
      // nach dem Setzen zum nächsten noch offenen Anfasser
      const placed = (value?.input ?? current.input).points.length;
      if (gap && placed < capacityOf(gap)) setHandle(placed);
    },
    onPointerCancel: () => { drag.current = null; commit(); },
    onKeyDown: (event: KeyboardEvent<SVGSVGElement>) => {
      if (!editable || !current?.editable || !gap) return;
      const moves: Record<string, XY> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      const move = moves[event.key];
      if (!move) return;
      event.preventDefault();
      const input = current.input;
      const sx = geo.xStep * snapOf(gap), sy = stepY(gap);
      if (handle === 2 && gap.kind === "exp") { apply(current, gap, 2, [0, (input.level ?? 0) + move[1] * sy]); return; }
      const center: Pt = [(geo.xMin + geo.xMax) / 2, (geo.yMin + geo.yMax) / 2];
      const from = input.points[handle] ?? center;
      apply(current, gap, Math.min(handle, input.points.length, capacityOf(gap) - 1), [from[0] + move[0] * sx, from[1] + move[1] * sy]);
    },
  };

  useEffect(() => { if (selected >= views.length) setSelected(0); }, [selected, views.length]);
  const marksKey = views.map((view) => view.mark ?? "").join(",");
  useEffect(() => {
    const wrong = views.findIndex((view) => view.mark === "error");
    if (wrong >= 0) setSelected(wrong);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marksKey]);

  return { views, inputOf, selected, setSelected, handle, setHandle, editable, current, svgRef, handlers };
}

export type CurvesState = ReturnType<typeof useCurves>;

const stateOf = (view: GapView<CurveInput>) => {
  if (view.mode === "done" || (view.mode === "solution" && view.ownCorrect)) return " is-ok";
  if (view.mode === "solution") return " is-own-wrong";
  return view.mark === "error" ? " is-error" : view.mark === "remark" ? " is-remark" : "";
};

function curvePaths(g: CurveGap, points: readonly Pt[], level: number | null, geo: CurveGeometry): { d: string; tip: Pt | null } | null {
  // senkrechte Gerade (x = k): über das ganze Fenster
  if (g.kind === "line" && points.length === 2 && points[0][0] === points[1][0] && points[0][1] !== points[1][1]) {
    const [a, b] = [geo.toPx([points[0][0], geo.yMin]), geo.toPx([points[0][0], geo.yMax])];
    return { d: `M ${a[0].toFixed(1)} ${a[1].toFixed(1)} L ${b[0].toFixed(1)} ${b[1].toFixed(1)}`, tip: [points[0][0], geo.yMax - (geo.yMax - geo.yMin) * 0.08] };
  }
  // Streckenzug (Physik): die Strecken zwischen den Anfassern, bei „abschnitte“ je zwei Anfasser ein eigenes Stück
  if (isPolyGap(g) && g.linear) {
    const n = Math.min(points.length, polyHandleCount(g));
    const px = (p: Pt) => geo.toPx(p).map((v) => v.toFixed(1)).join(" ");
    let d = "";
    if (g.linear === "abschnitte") for (let i = 0; i + 1 < n; i += 2) d += `${d ? " " : ""}M ${px(points[i])} L ${px(points[i + 1])}`;
    else if (n >= 2) d = "M " + points.slice(0, n).map(px).join(" L ");
    return d ? { d, tip: points[n - 1] ?? null } : null;
  }
  let f: ((x: number) => number) | null = null;
  if (isPolyGap(g)) f = points.length >= polyHandleCount(g) ? interpolate(points.slice(0, polyHandleCount(g))) : null;
  else { const params = curveParams(g, points, level); f = params ? curveFn(g.kind, params) : null; }
  if (!f) return null;
  const runs = sampleFn(f, geo.xMin, geo.xMax, geo.yMin, geo.yMax, 360);
  const d = runs.map((run) => "M " + run.map((p) => geo.toPx(p).map((v) => v.toFixed(1)).join(" ")).join(" L ")).join(" ");
  // Name am rechten Ende des sichtbaren Teils
  const visible = runs.flat().filter((p) => p[1] >= geo.yMin && p[1] <= geo.yMax);
  return d ? { d, tip: visible[Math.floor(visible.length * 0.9)] ?? visible[visible.length - 1] ?? null } : null;
}

/** Kurven, Anfasser und Asymptote – im SVG des Koordinatensystems (unter einem clipPath für die Kurven) */
export function CurvesLayer({ draw, state, geo, clipId }: { draw: readonly CurveGap[]; state: CurvesState; geo: CurveGeometry; clipId: string }) {
  const { views, selected, handle, inputOf } = state;
  const left = geo.toPx([geo.xMin, 0])[0], right = geo.toPx([geo.xMax, 0])[0];
  return (
    <g className="cv-layer">
      {draw.map((g, index) => {
        const view = views[index];
        const input = inputOf(index);
        const showSolution = view.mode === "solution" && !view.ownCorrect;
        const own = curvePaths(g, input.points, input.level, geo);
        const solution = showSolution ? (() => { const s = curveSolution(g); return curvePaths(g, s.points, s.level, geo)?.d ?? null; })() : null;
        const active = view.editable && index === selected;
        const names = namesOf(g);
        const level = input.level ?? 0;
        const ly = geo.toPx([0, level])[1];
        return (
          <g key={index} className={"cv-curve-group" + stateOf(view) + (active ? " active" : "")}>
            {mitAsymptote(g) && (view.editable || (own && !showSolution)) && (
              <g className={"cv-asymptote" + (active && handle === 2 ? " selected" : "")}>
                <line x1={left} x2={right} y1={ly} y2={ly} />
                {view.editable && (
                  <>
                    {/* Griff links (weg von Pfeilspitze und Achsenname), sichtbar 36×24, Trefferfläche 48×48 */}
                    <rect className="cv-grip-hit" x={left + 2} y={ly - 24} width={48} height={48} />
                    <rect className="cv-grip" x={left + 8} y={ly - 12} width={36} height={24} rx={8} />
                    <path className="cv-grip-lines" d={`M ${left + 26} ${ly - 8} l -4 4 h 8 z M ${left + 26} ${ly + 8} l -4 -4 h 8 z`} />
                  </>
                )}
              </g>
            )}
            {g.kind === "sin" && view.mode === "edit" && input.points[1] && (
              <line className="cv-midline" x1={left} x2={right} y1={geo.toPx(input.points[1])[1]} y2={geo.toPx(input.points[1])[1]} />
            )}
            {isPolyGap(g) && view.mode === "edit" && g.xs?.map((x, h) => {
              if (x === null || x === undefined) return null;
              const [gx, top] = geo.toPx([x, geo.yMax]);
              const bottom = geo.toPx([x, geo.yMin])[1];
              return (
                <g key={"guide" + h} className="cv-guide">
                  <line x1={gx} x2={gx} y1={top} y2={bottom} />
                  {!g.linear && <text className="coord-label cv-name" x={gx} y={top + 14} textAnchor="middle">{svgName(names[h])}</text>}
                </g>
              );
            })}
            {solution && <path className="cv-curve solution" d={solution} clipPath={`url(#${clipId})`} />}
            {own && <path className="cv-curve own" d={own.d} clipPath={`url(#${clipId})`} />}
            {g.label && own?.tip && (() => { const [x, y] = geo.toPx(own.tip); return <text className="coord-line-label cv-label" x={x - 6} y={y - 12} textAnchor="end">{svgName(g.label)}</text>; })()}
            {own?.tip && view.index >= 0 && (() => { const [x, y] = geo.toPx(own.tip); return <SvgFlag x={x + 12} y={y - 12} kind={flagOf(stateOf(view))} />; })()}
            {view.mode === "edit" && input.points.map((p, h) => {
              const [x, y] = geo.toPx(p);
              const on = active && handle === h;
              return (
                <g key={h} className={"cv-handle" + (on ? " selected" : "")}>
                  {on && <circle className="coord-halo" cx={x} cy={y} r={17} />}
                  <circle className="cv-dot" cx={x} cy={y} r={8} />
                  <text className="coord-label cv-name" x={x + 11} y={y + 22}>{svgName(names[h])}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

/** Auswahl: welche Kurve (bei mehreren) und welcher Anfasser */
export function CurveChips({ draw, state }: { draw: readonly CurveGap[]; state: CurvesState }) {
  const { views, selected, setSelected, handle, setHandle, editable, inputOf } = state;
  if (!editable) return null;
  const g = draw[selected];
  const view = views[selected];
  if (!g || !view) return null;
  const input = inputOf(selected);
  const capacity = capacityOf(g);
  const names = [...namesOf(g), ...(mitAsymptote(g) ? ["Asymptote"] : [])];
  return (
    <div className="coord-chips cv-chips">
      {draw.length > 1 && (
        <div className="cv-chip-row" role="radiogroup" aria-label="Welchen Graphen zeichnest du?">
          <span className="coord-chips-label">Graph:</span>
          {draw.map((item, index) => (
            <button key={index} type="button" role="radio" aria-checked={selected === index}
              className={"coord-chip" + (selected === index ? " selected" : "") + (views[index].input.points.length >= capacityOf(item) ? " placed" : "") + (views[index].mark === "error" ? " is-error" : "")}
              onClick={() => { setSelected(index); setHandle(Math.min(views[index].input.points.length, capacityOf(item) - 1)); }} data-keep-enter>
              {item.label ?? index + 1}
            </button>
          ))}
        </div>
      )}
      <div className="cv-chip-row" role="radiogroup" aria-label="Welchen Punkt setzt oder verschiebst du?">
        <span className="coord-chips-label">Setzen:</span>
        {names.map((name, h) => (
          <button key={name} type="button" role="radio" aria-checked={handle === h}
            className={"coord-chip" + (name.length > 2 ? " wide" : "") + (handle === h ? " selected" : "") + (h < capacity && input.points[h] ? " placed" : "")}
            disabled={h < capacity && h > input.points.length}
            onClick={() => setHandle(h)} data-keep-enter>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

const HOW: Record<CurveGap["kind"], string> = {
  line: "Setz zwei Punkte P und Q. Die Gerade geht durch beide.",
  parabola: "Setz zuerst den Scheitel S, dann einen weiteren Punkt P der Parabel.",
  exp: "Setz A auf der y-Achse und B. Die gestrichelte Asymptote (Griff links) ziehst du nach oben oder unten.",
  sin: "Setz einen Hochpunkt H und daneben den Punkt N auf der Mittellinie.",
  poly: "Setz die Punkte nacheinander. Sobald alle da sind, erscheint die Kurve durch alle Punkte. Verschieb die Punkte, bis die Kurve passt.",
};

export function CurveNote({ draw, state }: { draw: readonly CurveGap[]; state: CurvesState }) {
  const { current, selected, editable, inputOf } = state;
  const g = draw[selected];
  if (!editable || !current || !g) return null;
  const input = inputOf(selected);
  if (input.points.length < capacityOf(g)) return <p className="ct-note coord-note">{isPolyGap(g) && g.linear ? "Setz die Punkte nacheinander. Jeder Punkt hat seine feste Stelle auf der waagerechten Achse, du bestimmst nur die Höhe. Die Strecken zeichnen sich selbst." : isOriginLine(g) ? "Setz den Punkt P. Die Gerade geht durch P und durch den Ursprung (0\u00A0|\u00A00)." : g.kind === "exp" && !mitAsymptote(g) ? "Setz zuerst A auf der y-Achse, dann B." : HOW[g.kind]}</p>;
  if (isPolyGap(g) && g.linear) return null;
  if (isPolyGap(g)) return interpolate(input.points.slice(0, polyHandleCount(g))) ? null : <p className="ct-note coord-note cv-invalid">Zwei Punkte liegen senkrecht übereinander. Verschieb einen Punkt.</p>;
  const vertical = g.kind === "line" && !isOriginLine(g) && input.points[0][0] === input.points[1][0] && input.points[0][1] !== input.points[1][1];
  if (!vertical && !curveParams(g, input.points, input.level)) return <p className="ct-note coord-note cv-invalid">Mit diesen Punkten gibt es keine passende Kurve. Verschieb einen Punkt.</p>;
  return null;
}
