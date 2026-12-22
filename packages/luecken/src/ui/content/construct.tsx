// Konstruieren mit Zirkel: Kreise zeichnen (CircleGap) und Punkte setzen, die auf Schnittpunkte rasten (GridPointGap) –
// in Zeichnungen (figure) und im Koordinatensystem (coord). Mittelpunkt antippen (rastet auf gegebene Punkte bzw.
// Gitterpunkte), Radius aufziehen (Rastung 1 mm bzw. auf gegebene Punkte). Es wird kein Maß angezeigt.
import { SvgFlag, flagOf } from "./svgFlag";
import { svgName } from "./mathName";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { CircleGap, GapInput, GridPointGap, Pt } from "../../content/types";
import { useGap, type GapView } from "./gaps";

type XY = [number, number];
type CircleInput = Extract<GapInput, { kind: "circle" }>;
type PointInput = Extract<GapInput, { kind: "gridpoint" }>;
type CircleValue = { center: Pt; r: number };

export interface ConstructGeometry {
  toPx: (p: Pt) => XY;
  fromPx: (xy: XY) => Pt;
  /** Pixel je Einheit (gleich in x und y) */
  unitPx: number;
  /** nächster Gitterpunkt */
  gridSnap: (p: Pt) => Pt;
  /** Rastung des Radius (Einheiten) */
  rStep: number;
  /** gegebene Punkte (Mittelpunkte, Radius-Ziele, Schnittpunkt-Kandidaten) */
  points: Pt[];
  /** Strecken/Geraden für Schnittpunkte: [a, b, unendlich?] */
  lines: [Pt, Pt, boolean][];
  /** Bereich, in dem Punkte liegen dürfen */
  clamp: (p: Pt) => Pt;
  VW: number;
  VH: number;
}

const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const clean = (v: number) => Number(v.toPrecision(10));

/** Schnittpunkte zweier Kreise */
function circleCircle(a: CircleValue, b: CircleValue): Pt[] {
  const d = dist(a.center, b.center);
  if (d < 1e-9 || d > a.r + b.r + 1e-9 || d < Math.abs(a.r - b.r) - 1e-9) return [];
  const x = (d * d + a.r * a.r - b.r * b.r) / (2 * d);
  const h = Math.sqrt(Math.max(0, a.r * a.r - x * x));
  const ux = (b.center[0] - a.center[0]) / d, uy = (b.center[1] - a.center[1]) / d;
  const px = a.center[0] + ux * x, py = a.center[1] + uy * x;
  return h < 1e-9 ? [[px, py]] : [[px - uy * h, py + ux * h], [px + uy * h, py - ux * h]];
}

/** Schnittpunkte Kreis – Strecke/Gerade */
function circleLine(c: CircleValue, [a, b, infinite]: [Pt, Pt, boolean]): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const fx = a[0] - c.center[0], fy = a[1] - c.center[1];
  const A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - c.r * c.r;
  const disc = B * B - 4 * A * C;
  if (A < 1e-12 || disc < 0) return [];
  const out: Pt[] = [];
  for (const t of [(-B - Math.sqrt(disc)) / (2 * A), (-B + Math.sqrt(disc)) / (2 * A)]) {
    if (infinite || (t >= -1e-9 && t <= 1 + 1e-9)) out.push([a[0] + t * dx, a[1] + t * dy]);
  }
  return out;
}

/** Schnittpunkt zweier Strecken/Geraden */
function lineLine([a, b, ia]: [Pt, Pt, boolean], [c, d, ib]: [Pt, Pt, boolean]): Pt[] {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-12) return [];
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
  const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  if ((!ia && (t < -1e-9 || t > 1 + 1e-9)) || (!ib && (u < -1e-9 || u > 1 + 1e-9))) return [];
  return [[a[0] + t * r[0], a[1] + t * r[1]]];
}

/** Alle Schnittpunkte der gezeichneten Kreise untereinander und mit den Linien sowie der Linien untereinander */
export function intersections(circles: readonly CircleValue[], lines: readonly [Pt, Pt, boolean][]): Pt[] {
  const out: Pt[] = [];
  const real = circles.filter((c) => c.r > 0);
  real.forEach((c, i) => {
    real.slice(i + 1).forEach((d) => out.push(...circleCircle(c, d)));
    lines.forEach((line) => out.push(...circleLine(c, line)));
  });
  lines.forEach((l, i) => lines.slice(i + 1).forEach((m) => out.push(...lineLine(l, m))));
  return out;
}

type Item = { kind: "circle"; index: number } | { kind: "point"; index: number };

export function useConstruct(compass: readonly CircleGap[], place: readonly GridPointGap[], geo: ConstructGeometry) {
  // feste Anzahl je Knoten → Reihenfolge der Hooks bleibt stabil
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const circleViews = compass.map((gap) => useGap(gap, { kind: "circle", value: null } as CircleInput));
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const pointViews = place.map((gap) => useGap(gap, { kind: "gridpoint", value: null } as PointInput));
  const items: Item[] = [...compass.map((_, index) => ({ kind: "circle" as const, index })), ...place.map((_, index) => ({ kind: "point" as const, index }))];
  const [selected, setSelected] = useState(0);
  const drag = useRef<{ item: Item; mode: "new" | "center" | "radius" | "point" } | null>(null);
  const [knobAngle, setKnobAngle] = useState<Record<number, number>>({});
  const svgRef = useRef<SVGSVGElement>(null);
  const editable = [...circleViews, ...pointViews].some((view) => view.editable);
  const current = items[selected];

  const ownCircles = circleViews.map((view) => view.input.value).filter((value): value is CircleValue => !!value && value.r > 0);
  const candidates = [...geo.points, ...intersections(ownCircles, geo.lines)];

  const pointerAt = (event: PointerEvent<SVGSVGElement>): { raw: Pt; px: XY } | null => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    const px: XY = [((event.clientX - rect.left) / rect.width) * geo.VW, ((event.clientY - rect.top) / rect.height) * geo.VH];
    return { raw: geo.fromPx(px), px };
  };
  const nearest = (px: XY, list: readonly Pt[], within: number): Pt | null => {
    let best: Pt | null = null, bestD = within;
    for (const p of list) {
      const d = dist(geo.toPx(p), px);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  };
  const snapCenter = (raw: Pt, px: XY): Pt => nearest(px, geo.points, 22) ?? geo.clamp(geo.gridSnap(raw));
  const snapRadius = (center: Pt, raw: Pt, px: XY): number => {
    const target = nearest(px, geo.points.filter((p) => dist(p, center) > 1e-9), 16);
    if (target) return clean(dist(center, target));
    return clean(Math.max(0, Math.round(dist(center, raw) / geo.rStep) * geo.rStep));
  };
  const snapPoint = (raw: Pt, px: XY): Pt => {
    const hit = nearest(px, candidates, 22);
    return hit ? [clean(hit[0]), clean(hit[1])] : geo.clamp(geo.gridSnap(raw));
  };

  const setCircle = (index: number, value: CircleValue | null) => {
    const old = circleViews[index].input.value;
    if (value && old && dist(old.center, value.center) < 1e-9 && Math.abs(old.r - value.r) < 1e-9) return;
    circleViews[index].set({ kind: "circle", value });
  };
  const setPoint = (index: number, value: Pt) => {
    const old = pointViews[index].input.value;
    if (old && dist(old, value) < 1e-9) return;
    pointViews[index].set({ kind: "gridpoint", value });
  };
  const rememberKnob = (index: number, center: Pt, px: XY) => {
    const c = geo.toPx(center);
    setKnobAngle((state) => ({ ...state, [index]: Math.atan2(px[1] - c[1], px[0] - c[0]) }));
  };

  const handlers = {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      if (!editable || !current) return;
      const at = pointerAt(event);
      if (!at) return;
      event.preventDefault();
      try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* ohne Capture weiter */ }
      // Antippen eines schon gesetzten Punkts wählt ihn aus
      const currentOpen = current.kind === "circle" ? circleViews[current.index].input.value === null : pointViews[current.index].input.value === null;
      const hitPoint = currentOpen ? -1 : pointViews.findIndex((view, i) => !(current.kind === "point" && current.index === i) && view.editable && view.input.value && dist(geo.toPx(view.input.value), at.px) < 16);
      if (hitPoint >= 0) {
        const item = items.findIndex((it) => it.kind === "point" && it.index === hitPoint);
        setSelected(item);
        drag.current = { item: items[item], mode: "point" };
        return;
      }
      if (current.kind === "point") {
        drag.current = { item: current, mode: "point" };
        setPoint(current.index, snapPoint(at.raw, at.px));
        return;
      }
      const own = circleViews[current.index].input.value;
      if (!own) {
        drag.current = { item: current, mode: "new" };
        setCircle(current.index, { center: snapCenter(at.raw, at.px), r: 0 });
      } else if (dist(geo.toPx(own.center), at.px) < 18) {
        drag.current = { item: current, mode: "center" };
      } else {
        drag.current = { item: current, mode: "radius" };
        setCircle(current.index, { center: own.center, r: snapRadius(own.center, at.raw, at.px) });
        rememberKnob(current.index, own.center, at.px);
      }
    },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      const state = drag.current;
      if (!state) return;
      const at = pointerAt(event);
      if (!at) return;
      if (state.item.kind === "point") { setPoint(state.item.index, snapPoint(at.raw, at.px)); return; }
      const own = circleViews[state.item.index].input.value;
      if (!own) return;
      if (state.mode === "center") setCircle(state.item.index, { center: snapCenter(at.raw, at.px), r: own.r });
      else {
        setCircle(state.item.index, { center: own.center, r: snapRadius(own.center, at.raw, at.px) });
        rememberKnob(state.item.index, own.center, at.px);
      }
    },
    onPointerUp: () => {
      const state = drag.current;
      drag.current = null;
      if (!state) return;
      // fertiger Kreis bzw. Punkt → zum nächsten offenen Eintrag
      const done = state.item.kind === "point" || (circleViews[state.item.index].input.value?.r ?? 0) > 0;
      if (!done || state.mode === "center") return;
      const open = items.findIndex((it) => (it.kind === "circle" ? circleViews[it.index].input.value === null : pointViews[it.index].input.value === null));
      if (open >= 0) setSelected(open);
    },
    onPointerCancel: () => { drag.current = null; },
    onKeyDown: (event: KeyboardEvent<SVGSVGElement>) => {
      if (!editable || !current) return;
      const moves: Record<string, XY> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const move = moves[event.key];
      if (current.kind === "circle") {
        const own = circleViews[current.index].input.value ?? { center: geo.points[0] ?? geo.gridSnap(geo.fromPx([geo.VW / 2, geo.VH / 2])), r: 0 };
        if (move) {
          event.preventDefault();
          const c = geo.toPx(own.center);
          setCircle(current.index, { center: geo.clamp(geo.gridSnap(geo.fromPx([c[0] + move[0] * geo.unitPx, c[1] + move[1] * geo.unitPx]))), r: own.r });
        } else if (event.key === "+" || event.key === "-") {
          event.preventDefault();
          setCircle(current.index, { center: own.center, r: clean(Math.max(0, own.r + (event.key === "+" ? geo.rStep : -geo.rStep))) });
        }
      } else if (move) {
        event.preventDefault();
        const own = pointViews[current.index].input.value ?? geo.gridSnap(geo.fromPx([geo.VW / 2, geo.VH / 2]));
        const c = geo.toPx(own);
        setPoint(current.index, geo.clamp(geo.gridSnap(geo.fromPx([c[0] + move[0] * geo.unitPx, c[1] + move[1] * geo.unitPx]))));
      }
    },
  };

  useEffect(() => { if (selected >= items.length) setSelected(0); }, [selected, items.length]);
  const marksKey = [...circleViews, ...pointViews].map((view) => view.mark ?? "").join(",");
  useEffect(() => {
    const wrong = [...circleViews, ...pointViews].findIndex((view) => view.mark === "error");
    if (wrong >= 0) setSelected(wrong);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marksKey]);

  return { compass, place, circleViews, pointViews, items, selected, setSelected, editable, current, svgRef, handlers, knobAngle };
}

export type ConstructState = ReturnType<typeof useConstruct>;

const stateOf = (view: Pick<GapView, "mode" | "ownCorrect" | "mark">) => {
  if (view.mode === "done" || (view.mode === "solution" && view.ownCorrect)) return " is-ok";
  if (view.mode === "solution") return " is-own-wrong";
  return view.mark === "error" ? " is-error" : "";
};

/** Kreise, Mittelpunkte und gesetzte Punkte (SVG) */
export function ConstructLayer({ state, geo }: { state: ConstructState; geo: ConstructGeometry }) {
  const { compass, place, circleViews, pointViews, items, selected, knobAngle } = state;
  const out: ReactNode[] = [];
  compass.forEach((gap, i) => {
    const view = circleViews[i];
    const own = view.input.value;
    const isSelected = view.editable && items[selected]?.kind === "circle" && items[selected].index === i;
    if (view.mode === "solution" && !view.ownCorrect) {
      const [cx, cy] = geo.toPx(gap.center);
      out.push(<circle key={"s" + i} className="compass-circle solution" cx={cx} cy={cy} r={gap.r * geo.unitPx} />);
    }
    if (!own) return;
    const [cx, cy] = geo.toPx(own.center);
    const r = own.r * geo.unitPx;
    const angle = knobAngle[i] ?? 0;
    out.push(
      <g key={"c" + i} className={"compass" + stateOf(view) + (isSelected ? " selected" : "")}>
        {r > 0 && <circle className="compass-circle" cx={cx} cy={cy} r={r} />}
        {isSelected && r > 0 && <line className="compass-arm" x1={cx} y1={cy} x2={cx + r * Math.cos(angle)} y2={cy + r * Math.sin(angle)} />}
        <circle className="compass-center" cx={cx} cy={cy} r={isSelected ? 6 : 4} />
        {r > 0 && view.index >= 0 && <SvgFlag x={cx + r * 0.71 + 8} y={cy - r * 0.71 - 8} kind={flagOf(stateOf(view))} />}
        {isSelected && r > 0 && <circle className="compass-knob" cx={cx + r * Math.cos(angle)} cy={cy + r * Math.sin(angle)} r={9} />}
      </g>,
    );
  });
  place.forEach((gap, i) => {
    const view = pointViews[i];
    const own = view.input.value;
    const isSelected = view.editable && items[selected]?.kind === "point" && items[selected].index === i;
    const cross = (p: Pt, cls: string, key: string) => {
      const [x, y] = geo.toPx(p);
      return (
        <g key={key} className={"coord-placed" + cls}>
          {isSelected && key.startsWith("p") && <circle className="coord-halo" cx={x} cy={y} r={16} />}
          <path className="coord-cross placed" d={`M ${x - 8} ${y - 8} L ${x + 8} ${y + 8} M ${x + 8} ${y - 8} L ${x - 8} ${y + 8}`} />
          <text className="coord-label placed" x={x + 10} y={y - 14}>{svgName(gap.label)}</text>
          <SvgFlag x={x - 15} y={y - 15} kind={flagOf(cls)} />
        </g>
      );
    };
    if (view.mode === "solution" && !view.ownCorrect) out.push(cross(gap.answer, " is-ok", "s" + i));
    if (own) out.push(cross(own, stateOf(view), "p" + i));
  });
  return <g className="construct-layer">{out}</g>;
}

/** Auswahl: welcher Kreis bzw. Punkt (bei mehreren) */
export function ConstructChips({ state }: { state: ConstructState }) {
  const { compass, place, circleViews, pointViews, items, selected, setSelected, editable } = state;
  if (!editable || items.length < 2) return null;
  return (
    <div className="coord-chips" role="radiogroup" aria-label="Was zeichnest du?">
      {items.map((item, i) => {
        const view = item.kind === "circle" ? circleViews[item.index] : pointViews[item.index];
        const label = item.kind === "circle" ? compass[item.index].label ?? `Kreis ${item.index + 1}` : place[item.index].label;
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={selected === i}
            className={"coord-chip wide" + (selected === i ? " selected" : "") + (view.input.value ? " placed" : "") + (view.mark === "error" ? " is-error" : "")}
            onClick={() => setSelected(i)}
            data-keep-enter
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function ConstructNote({ state }: { state: ConstructState }) {
  const { current, circleViews, pointViews, editable, compass, place } = state;
  if (!editable || !current) return null;
  if (current.kind === "circle") {
    const own = circleViews[current.index].input.value;
    const name = compass[current.index].label ?? "den Kreis";
    if (!own) return <p className="ct-note coord-note">Tippe auf den Mittelpunkt für {name} und zieh den Radius auf.</p>;
    if (own.r === 0) return <p className="ct-note coord-note">Zieh den Radius auf.</p>;
    return null;
  }
  if (pointViews[current.index].input.value) return null;
  return <p className="ct-note coord-note">Tippe auf die Stelle für {place[current.index].label}.</p>;
}
