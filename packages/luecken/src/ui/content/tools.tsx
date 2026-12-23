// Werkzeuge in Zeichnungen: virtuelles Geodreieck (verschieben/drehen, Maus + Touch, auch mit zwei Fingern) und
// Winkel zeichnen (AngleGap: zweiten Schenkel um den Scheitel drehen, Rastung 1°).
// Grundsatz: Nichts zeigt einen Gradwert an – gemessen wird mit dem Geodreieck, wie im Heft.
import { useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { svgName } from "./mathName";
import type { AngleGap, GapInput, Pt } from "../../content/types";
import { clamp } from "./geometry";
import { useGap } from "./gaps";

type XY = [number, number];

function toSvg(svg: SVGSVGElement | null, clientX: number, clientY: number, VW: number, VH: number): XY | null {
  const rect = svg?.getBoundingClientRect();
  if (!rect || rect.width === 0 || rect.height === 0) return null;
  return [((clientX - rect.left) / rect.width) * VW, ((clientY - rect.top) / rect.height) * VH];
}

const deg = (rad: number) => (rad * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;
const mod360 = (d: number) => ((d % 360) + 360) % 360;
/** Richtung (Grad, gegen den Uhrzeigersinn, 0° = rechts) von a nach b in Bildschirm-Koordinaten (y nach unten) */
const direction = (a: XY, b: XY) => deg(Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
const polar = (c: XY, r: number, d: number): XY => [c[0] + r * Math.cos(rad(d)), c[1] - r * Math.sin(rad(d))];

/** Kreissektor (gegen den Uhrzeigersinn von `from` um `sweep` Grad) als Pfad */
export function wedgePath(c: XY, r: number, from: number, sweep: number, closed = true): string {
  const s = polar(c, r, from);
  const e = polar(c, r, from + sweep);
  const large = mod360(sweep) > 180 ? 1 : 0;
  const arc = `A ${r} ${r} 0 ${large} 0 ${e[0].toFixed(2)} ${e[1].toFixed(2)}`;
  return closed
    ? `M ${c[0].toFixed(2)} ${c[1].toFixed(2)} L ${s[0].toFixed(2)} ${s[1].toFixed(2)} ${arc} Z`
    : `M ${s[0].toFixed(2)} ${s[1].toFixed(2)} ${arc}`;
}

// ---------------------------------------------------------------------------
// Geodreieck

export interface Pose { x: number; y: number; rot: number }

/** Lage des Drehgriffs im eigenen Koordinatensystem (über der Gradskala; die Spitze zeigt nach oben, −y) */
const knobOf = (R: number): XY => [0, -(R + 34)];

/**
 * Geodreieck über einer Zeichnung. u = Pixel je Kästchen (5 mm) → die cm-Skala passt zur Zeichnung.
 * Spitze oben, Zahlen lesbar. Ziehen am Rand (rimOnly) bzw. am Körper verschiebt, der runde Griff und die Ecken
 * drehen (auch zwei Finger). Der Griff bleibt immer im sichtbaren Bereich. Keine automatische Anzeige.
 */
export function Geodreieck({ svgRef, VW, VH, u, start, rimOnly = false }: {
  svgRef: RefObject<SVGSVGElement | null>;
  VW: number;
  VH: number;
  u: number;
  /** Anfangslage (Nullpunkt, Drehung in Grad im Uhrzeigersinn) */
  start?: Pose;
  /** nur Rand, Griff und Ecken reagieren – Drücke auf die Fläche gehen an die Zeichnung (Schenkel drehen, Zirkel) */
  rimOnly?: boolean;
}) {
  // wie ein echtes Geodreieck: 16 cm lang, Skala 0–8 cm nach jeder Seite (1 Kästchen = 5 mm → 1 cm = 2u);
  // darf über die Zeichnung hinausragen. Die Gradskala hat eine handliche feste Größe.
  const H = Math.max(16 * u + 14, 120);
  const R = Math.min(clamp(Math.min(VW, VH) * 0.34, 90, 170), H * 0.64);
  /** Nullpunkt im Bild halten und den Drehgriff nie aus dem sichtbaren Bereich schieben */
  const keepVisible = (p: Pose): Pose => {
    let x = clamp(p.x, 0, VW), y = clamp(p.y, 0, VH);
    const [kx, ky] = knobOf(R);
    const c = Math.cos(rad(p.rot)), sn = Math.sin(rad(p.rot));
    const gx = x + kx * c - ky * sn, gy = y + kx * sn + ky * c;
    const m = 22;
    if (gx < m) x += m - gx; else if (gx > VW - m) x -= gx - (VW - m);
    if (gy < m) y += m - gy; else if (gy > VH - m) y -= gy - (VH - m);
    return { x, y, rot: p.rot };
  };
  const [pose, setPoseRaw] = useState<Pose>(() => keepVisible(start ?? { x: VW / 2, y: clamp((VH + H) / 2, 16, VH - 16), rot: 0 }));
  const setPose = (p: Pose) => setPoseRaw(keepVisible(p));
  const gesture = useRef<{ mode: "move" | "rotate"; pointers: Map<number, XY>; start: Pose; startPts: Map<number, XY> } | null>(null);

  const snapshot = (mode: "move" | "rotate") => {
    const g = gesture.current!;
    g.mode = mode;
    g.start = pose;
    g.startPts = new Map(g.pointers);
  };

  const onDown = (mode: "move" | "rotate") => (event: PointerEvent<SVGElement>) => {
    event.stopPropagation();
    event.preventDefault();
    const at = toSvg(svgRef.current, event.clientX, event.clientY, VW, VH);
    if (!at) return;
    try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* ohne Capture weiter */ }
    if (!gesture.current) gesture.current = { mode, pointers: new Map(), start: pose, startPts: new Map() };
    gesture.current.pointers.set(event.pointerId, at);
    snapshot(gesture.current.pointers.size > 1 ? "move" : mode);
  };
  const onMove = (event: PointerEvent<SVGElement>) => {
    const g = gesture.current;
    if (!g || !g.pointers.has(event.pointerId)) return;
    event.stopPropagation();
    const at = toSvg(svgRef.current, event.clientX, event.clientY, VW, VH);
    if (!at) return;
    g.pointers.set(event.pointerId, at);
    const ids = [...g.startPts.keys()].filter((id) => g.pointers.has(id));
    if (ids.length >= 2) {
      // zwei Finger: drehen um die Mitte und mitschieben
      const [a0, b0] = [g.startPts.get(ids[0])!, g.startPts.get(ids[1])!];
      const [a1, b1] = [g.pointers.get(ids[0])!, g.pointers.get(ids[1])!];
      const turn = direction(a0, b0) - direction(a1, b1);
      const m0: XY = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2];
      const m1: XY = [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2];
      const dx = g.start.x - m0[0], dy = g.start.y - m0[1];
      const c = Math.cos(rad(turn)), s = Math.sin(rad(turn));
      setPose({ x: m1[0] + dx * c - dy * s, y: m1[1] + dx * s + dy * c, rot: g.start.rot + turn });
      return;
    }
    const p0 = g.startPts.get(event.pointerId);
    if (!p0) return;
    if (g.mode === "move") {
      setPose({ ...g.start, x: g.start.x + at[0] - p0[0], y: g.start.y + at[1] - p0[1] });
    } else {
      const center: XY = [g.start.x, g.start.y];
      // Bildschirmwinkel (y nach unten): Drehung im Uhrzeigersinn positiv wie bei SVG-rotate
      const turn = direction(center, p0) - direction(center, at);
      setPose({ ...g.start, rot: g.start.rot + turn });
    }
  };
  const onUp = (event: PointerEvent<SVGElement>) => {
    const g = gesture.current;
    if (!g) return;
    g.pointers.delete(event.pointerId);
    if (g.pointers.size === 0) gesture.current = null;
    else snapshot(g.mode);
  };
  const onKeyDown = (event: KeyboardEvent<SVGGElement>) => {
    const big = event.shiftKey ? 5 : 1;
    const moves: Record<string, XY> = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] };
    if (moves[event.key]) {
      event.preventDefault();
      event.stopPropagation();
      setPose({ ...pose, x: pose.x + moves[event.key][0] * big, y: pose.y + moves[event.key][1] * big });
    } else if (event.key === "PageUp" || event.key === "PageDown" || event.key === "[" || event.key === "]") {
      event.preventDefault();
      event.stopPropagation();
      const sign = event.key === "PageUp" || event.key === "[" ? -1 : 1;
      setPose({ ...pose, rot: pose.rot + sign * (event.shiftKey ? 15 : 1) });
    }
  };

  // Skalen im eigenen Koordinatensystem: Nullpunkt = Mitte der langen Kante, die Spitze zeigt nach oben (−y)
  const mm = u / 5;
  const ticks: string[] = [];
  const numbers: { x: number; text: string }[] = [];
  const reach = H - 10;
  for (let k = -Math.floor(reach / mm); k * mm <= reach; k++) {
    const x = k * mm;
    const cm = k % 10 === 0;
    const half = k % 5 === 0;
    if (!cm && !half && mm < 3.5) continue;
    if (!cm && mm * 10 < 14) continue;
    const len = cm ? 13 : half ? 9 : 5;
    ticks.push(`M ${x.toFixed(2)} 0 V ${-len}`);
    if (cm && Math.abs(x) + 8 < reach && Math.abs(Math.abs(x) - R) > 14) numbers.push({ x, text: String(Math.abs(k / 10)) });
  }
  const arcTicks: string[] = [];
  const arcNumbers: { at: XY; outer: string; inner: string }[] = [];
  const fine = (R * Math.PI) / 180 >= 2.2;
  for (let d = 0; d <= 180; d++) {
    const ten = d % 10 === 0;
    const five = d % 5 === 0;
    if (!five && !fine) continue;
    const len = ten ? 14 : five ? 9 : 5;
    const c = Math.cos(rad(d)), s = Math.sin(rad(d));
    arcTicks.push(`M ${(R * c).toFixed(2)} ${(-R * s).toFixed(2)} L ${((R - len) * c).toFixed(2)} ${(-(R - len) * s).toFixed(2)}`);
    if (ten && d > 0 && d < 180) arcNumbers.push({ at: [c, -s], outer: String(d), inner: String(180 - d) });
  }
  const knob = knobOf(R);

  return (
    <g
      className="geo"
      transform={`translate(${pose.x.toFixed(2)} ${pose.y.toFixed(2)}) rotate(${pose.rot.toFixed(2)})`}
      tabIndex={0}
      role="group"
      aria-label="Geodreieck: ziehen verschiebt, der runde Griff dreht. Pfeiltasten verschieben, Bild auf und Bild ab drehen."
      onKeyDown={onKeyDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      data-keep-enter
    >
      <polygon className={"geo-body" + (rimOnly ? " rim-only" : "")} points={`${-H},0 ${H},0 0,${-H}`} onPointerDown={rimOnly ? undefined : onDown("move")} />
      {rimOnly && <polygon className="geo-rim" points={`${-H},0 ${H},0 0,${-H}`} onPointerDown={onDown("move")} />}
      <path className="geo-scale" d={ticks.join(" ")} />
      {numbers.map((item, i) => <text key={"n" + i} className="geo-num" x={item.x} y={-18} textAnchor="middle">{item.text}</text>)}
      <path className="geo-arc" d={`M ${R} 0 A ${R} ${R} 0 0 0 ${-R} 0`} />
      <path className="geo-scale thin" d={arcTicks.join(" ")} />
      {arcNumbers.map((item, i) => (
        <g key={"a" + i}>
          <text className="geo-deg" x={item.at[0] * (R - 23)} y={item.at[1] * (R - 23)} textAnchor="middle" dominantBaseline="central">{item.outer}</text>
          <text className="geo-deg inner" x={item.at[0] * (R - 39)} y={item.at[1] * (R - 39)} textAnchor="middle" dominantBaseline="central">{item.inner}</text>
        </g>
      ))}
      <path className="geo-zero" d={`M 0 2 V ${-(R - 44)} M -6 ${-R * 0.5} H 6`} />
      {/* Ecken drehen ebenfalls (falls der Griff schlecht erreichbar ist) */}
      <circle className="geo-corner" cx={-H + 20} cy={-7} r={22} onPointerDown={onDown("rotate")} />
      <circle className="geo-corner" cx={H - 20} cy={-7} r={22} onPointerDown={onDown("rotate")} />
      <g className="geo-knob" onPointerDown={onDown("rotate")}>
        <circle cx={knob[0]} cy={knob[1]} r={19} />
        {/* Bogen mit Spitzen an beiden Enden: in beide Richtungen drehen (der einfache Kreispfeil gehört zu „Zurücksetzen“) */}
        <path d={`M ${knob[0] - 8} ${knob[1] + 5} A 9 9 0 1 1 ${knob[0] + 8} ${knob[1] + 5}`} />
        <path className="geo-knob-head" d={`M ${knob[0] - 13} ${knob[1] + 3} L ${knob[0] - 7.5} ${knob[1] + 5.5} L ${knob[0] - 5} ${knob[1]} M ${knob[0] + 5} ${knob[1]} L ${knob[0] + 7.5} ${knob[1] + 5.5} L ${knob[0] + 13} ${knob[1] + 3}`} />
      </g>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Winkel zeichnen

type AngleInput = Extract<GapInput, { kind: "angle" }>;

export function AngleLayer({ gap, toPx, u, svgRef, VW, VH, bounds }: {
  gap: AngleGap;
  /** Zeichenfläche [x0, y0, x1, y1] in Pixeln: der gedrehte Schenkel wird dort gekürzt */
  bounds: [number, number, number, number];
  toPx: (p: Pt) => XY;
  u: number;
  svgRef: RefObject<SVGSVGElement | null>;
  VW: number;
  VH: number;
}) {
  const view = useGap(gap, { kind: "angle", value: null } as AngleInput);
  const dragging = useRef(false);
  const V = toPx(gap.at);
  const F = toPx(gap.from);
  const base = direction(V, F);
  /** +1 = gegen den Uhrzeigersinn (Standard), −1 = im Uhrzeigersinn */
  const sign = gap.clockwise ? -1 : 1;
  /** Richtung des gedrehten Schenkels bei Winkel d */
  const dirOf = (d: number) => base + sign * d;
  /** Winkelbogen von 0 bis d (immer gegen den Uhrzeigersinn gezeichnet) */
  const wedge = (radius: number, d: number, closed = true) => wedgePath(V, radius, sign > 0 ? base : base - d, d, closed);
  const length = (gap.length ?? Math.hypot(gap.from[0] - gap.at[0], gap.from[1] - gap.at[1])) * u;
  const value = view.input.value;
  const showSolution = view.mode === "solution" && !view.ownCorrect;
  const state = view.mode === "done" || (view.mode === "solution" && view.ownCorrect) ? " is-ok" : showSolution ? " is-own-wrong" : view.mark === "error" ? " is-error" : "";
  const r = clamp(u * 1.3, 24, 40);

  const update = (clientX: number, clientY: number) => {
    const at = toSvg(svgRef.current, clientX, clientY, VW, VH);
    if (!at || Math.hypot(at[0] - V[0], at[1] - V[1]) < 8) return;
    const next = Math.round(mod360(sign * (direction(V, at) - base))) % 360;
    if (next !== value) view.set({ kind: "angle", value: next });
  };
  const onKeyDown = (event: KeyboardEvent<SVGRectElement>) => {
    if (!view.editable) return;
    const step = event.shiftKey ? 10 : 1;
    let next: number | null = null;
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (value ?? 0) + step;
    else if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (value ?? 0) - step;
    if (next === null) return;
    event.preventDefault();
    event.stopPropagation();
    view.set({ kind: "angle", value: mod360(next) });
  };

  /** Schenkellänge in Richtung d: höchstens length, aber innerhalb der Zeichenfläche (mindestens 2 Kästchen) */
  const reach = (d: number) => {
    const dx = Math.cos(rad(dirOf(d))), dy = -Math.sin(rad(dirOf(d)));
    let t = length;
    if (dx > 1e-9) t = Math.min(t, (bounds[2] - V[0]) / dx);
    if (dx < -1e-9) t = Math.min(t, (bounds[0] - V[0]) / dx);
    if (dy > 1e-9) t = Math.min(t, (bounds[3] - V[1]) / dy);
    if (dy < -1e-9) t = Math.min(t, (bounds[1] - V[1]) / dy);
    return Math.max(t, 2 * u);
  };
  /** Anzeige: nicht überstumpfe Aufgaben zeigen immer den kleineren Winkel (auch wenn falsch herum gedreht) */
  const shownWedge = (radius: number, d: number, closed = true) => {
    if (gap.answer < 180 && d > 180) {
      const other = 360 - d;
      return wedgePath(V, radius, sign > 0 ? base - other : base, other, closed);
    }
    return wedge(radius, d, closed);
  };
  /** Startlage des zweiten Schenkels (vor dem ersten Antippen): bewusst weit weg von der Lösung, nur angedeutet */
  const startAngle = [180, 90, 270].reduce((best, d) => {
    const far = (x: number) => { const diff = Math.abs(mod360(x - gap.answer)); return Math.min(diff, 360 - diff); };
    return far(d) > far(best) ? d : best;
  });
  const leg = (d: number, className: string) => {
    const end = polar(V, reach(d), dirOf(d));
    return <line className={className} x1={V[0]} y1={V[1]} x2={end[0]} y2={end[1]} />;
  };
  const fixedEnd = polar(V, gap.fixedLength !== undefined ? gap.fixedLength * u : Math.hypot(F[0] - V[0], F[1] - V[1]), base);
  const own = value !== null && value > 0 ? value : null;

  return (
    <g className={"angle-draw" + state}>
      {view.editable && (
        <rect
          className="angle-hit"
          x={0}
          y={0}
          width={VW}
          height={VH}
          tabIndex={0}
          role="slider"
          aria-label={`Winkel${gap.label ? " " + gap.label : ""} zeichnen: ziehe den zweiten Schenkel um den Scheitel. Pfeiltasten drehen.`}
          aria-valuetext={value === null ? "noch nicht gezeichnet" : "gezeichnet"}
          data-gap={view.index}
          onPointerDown={(event) => {
            event.preventDefault();
            dragging.current = true;
            try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* ohne Capture weiter */ }
            update(event.clientX, event.clientY);
          }}
          onPointerMove={(event) => { if (dragging.current) update(event.clientX, event.clientY); }}
          onPointerUp={() => { dragging.current = false; }}
          onPointerCancel={() => { dragging.current = false; }}
          onKeyDown={onKeyDown}
        />
      )}
      {own !== null && <path className="angle-wedge" d={shownWedge(r, own)} />}
      {showSolution && <path className="angle-wedge solution" d={wedge(r + 6, gap.answer, false)} />}
      {value === null && view.editable && leg(startAngle, "angle-leg start")}
      {value === null && view.editable && (() => {
        const end = polar(V, reach(startAngle), dirOf(startAngle));
        return <circle className="angle-knob start" cx={end[0]} cy={end[1]} r={12} />;
      })()}
      <line className="angle-leg fixed" x1={V[0]} y1={V[1]} x2={fixedEnd[0]} y2={fixedEnd[1]} />
      {showSolution && leg(gap.answer, "angle-leg solution")}
      {value !== null && leg(value, "angle-leg free")}
      {own !== null && gap.label && (() => {
        const half = gap.answer < 180 && own > 180 ? dirOf(own) + sign * (360 - own) / 2 : dirOf(own / 2);
        const at = polar(V, r + 15, half);
        return <text className="fig-label angle-name" x={at[0]} y={at[1]} textAnchor="middle" dominantBaseline="central">{svgName(gap.label)}</text>;
      })()}
      {value !== null && view.editable && (() => {
        const end = polar(V, reach(value), dirOf(value));
        return <circle className="angle-knob" cx={end[0]} cy={end[1]} r={12} />;
      })()}
      <circle className="angle-vertex" cx={V[0]} cy={V[1]} r={4} />
    </g>
  );
}
