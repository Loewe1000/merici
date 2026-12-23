// Koordinatensystem: 1. Quadrant oder vier Quadranten (xMin/yMin < 0), Achsenschritt und Beschriftung je Achse,
// Punkte, Vielecke, Linienzüge/Graphen; GridPointGap = Punkte setzen (rasten auf das Achsenraster).
// Am gesetzten Punkt steht nur der Name, keine Koordinaten.
import { SvgLabel } from "./vecLabel";
import { svgName } from "./mathName";
import { SvgUnitText } from "./svgUnit";
import { hasUnitFraction, unitLabelWidth } from "../../content/unitLabel";
import { useId } from "react";
import type { Content, NumberGap, Pt } from "../../content/types";
import { areaPieces, compileFn, sampleFn } from "../../content/fn";
import { NumberField } from "./gaps";
import { CurveChips, CurveNote, CurvesLayer, useCurves, type CurveGeometry } from "./curves";
import { SliderControls, SliderGraphs, useSliders } from "./params";
import "./formats.css";
import { arrowHeadPath } from "./arrow";
import { seriesRoles } from "./drawRole";
import { clamp, fmt, isMultiple, textWidth, useWidth } from "./geometry";
import { PlaceChips, PlaceLayer, PlaceNote, usePlace } from "./place";
import { ConstructChips, ConstructLayer, ConstructNote, useConstruct, type ConstructGeometry } from "./construct";
import { wedgePath } from "./tools";

type CoordNode = Extract<Content, { t: "coord" }>;
type XY = [number, number];

const FIG_MAX_W = 560;
const FIG_MAX_H = 460;

const centroid = (points: readonly Pt[]): Pt => [
  points.reduce((sum, p) => sum + p[0], 0) / points.length,
  points.reduce((sum, p) => sum + p[1], 0) / points.length,
];

// fast 0 → 0 (sonst „2.22e-16“ als Achsenzahl bei Schritten wie 0,2)
const clean = (value: number) => (Math.abs(value) < 1e-9 ? 0 : Number(value.toPrecision(12)));

/** Vielfaches von π/den als Text: „π/2“, „−3π/2“, „2π“ */
function piLabel(value: number, den: number): string {
  const k = Math.round((value / Math.PI) * den);
  if (k === 0) return "0";
  const g = (a: number, b: number): number => (b === 0 ? a : g(b, a % b));
  const d = g(Math.abs(k), den);
  const num = k / d, q = den / d;
  const sign = num < 0 ? "−" : "";
  const n = Math.abs(num);
  return `${sign}${n === 1 ? "" : n}π${q === 1 ? "" : "/" + q}`;
}

/** Beschriftung alle … (Vielfaches des Schritts), sodass die Zahlen nicht zusammenstoßen */
function labelStride(step: number, unitPx: number, needPx: number): number {
  for (const k of [1, 2, 4, 5, 10, 20, 25, 50, 100]) if (k * unitPx >= needPx) return k * step;
  return 100 * step;
}

export function CoordView({ node }: { node: CoordNode }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const xMin = node.xMin ?? 0;
  const yMin = node.yMin ?? 0;
  const xStep = node.xStep ?? 1;
  const yStep = node.yStep ?? 1;
  const nx = Math.max(1, Math.round((node.xMax - xMin) / xStep));
  const ny = Math.max(1, Math.round((node.yMax - yMin) / yStep));
  const xName = node.xLabel ?? "x";
  const yName = node.yLabel ?? "y";
  const longX = xName.length > 2;
  const longY = yName.length > 2;
  // Einheit als Bruch im Achsennamen: braucht oben bzw. unten mehr Platz
  const fracX = hasUnitFraction(xName);
  const fracY = hasUnitFraction(yName);
  // Achsen liegen bei 0, sonst am Rand
  const xAxisAt = yMin <= 0 && node.yMax >= 0 ? 0 : yMin;
  const yAxisAt = xMin <= 0 && node.xMax >= 0 ? 0 : xMin;
  const yTickW = Math.max(...[yMin, node.yMax, clean(yMin + yStep)].map((v) => textWidth(fmt(v), 15)));
  const showYAxis = node.yAxis !== false;
  const showYNums = showYAxis && node.yNumbers !== false;
  const customX = node.xTicks;
  const L = !showYAxis ? 18 : yAxisAt === xMin ? (showYNums ? Math.max(44, yTickW + 22) : 28) : 26;
  const R = 30;
  const T = longY ? 54 + (fracY ? 14 : 0) : 30;
  /** so weit beginnt die y-Achse unter dem oberen Rand (Platz für den Namen) */
  const yHead = longY ? 22 + (fracY ? 14 : 0) : 0;
  // langer x-Achsenname unter die Zahlen, wenn die x-Achse unten liegt oder nur knapp über dem unteren Rand (dort liegen
  // keine Daten); sonst darüber am rechten Ende – dort lagen bei Messreihen die letzten Punkte unter dem Namen
  const nameBelow = xAxisAt === yMin || (xAxisAt - yMin) / yStep <= 2;
  const B = (xAxisAt === yMin ? 40 : 18) + (longX ? 26 : 0) + (longX && nameBelow && xAxisAt !== yMin ? 10 : 0) + (fracX && nameBelow ? 6 : 0);
  const avail = Math.min(measured, FIG_MAX_W);
  const u = Math.floor(clamp(Math.min((avail - L - R) / nx, (FIG_MAX_H - T - B) / ny), nx > 14 || ny > 14 ? 16 : 26, 60));
  // Kästchen bleiben quadratisch, wenn Geometrie im Spiel ist (Kreise, Vielecke, Zirkel). Sonst wird ein sehr schmales,
  // hohes Diagramm (z. B. x 0–6, y 0–22) in x-Richtung gestreckt, bis die Breite etwa ¾ der Höhe erreicht.
  const square = !!node.compass?.length || !!node.circles?.length || !!node.polygons?.length;
  const ux = square || nx * u >= 0.75 * ny * u ? u : Math.max(u, Math.floor(Math.min((avail - L - R) / nx, (0.75 * ny * u) / nx, 90)));
  const uy = u;
  const VW = L + nx * ux + R;
  const X = (x: number) => L + ((x - xMin) / xStep) * ux;
  const Y = (y: number) => T + ((node.yMax - y) / yStep) * uy;
  // Lücke an der waagerechten Kathete eines steigenden Steigungsdreiecks auf oder dicht über der x-Achse: unter der Kathete
  // stünde das Feld in den Achsenzahlen. Dann ins Dreieck an die hohe Ecke, wo die schräge Seite frei bleibt; ist das Dreieck
  // dafür zu flach, unter die Achsenzahlen (die Zeichnung wird unten so viel höher, wie das Feld braucht).
  // Felder sind HTML und schrumpfen nicht mit: Maße in Zeichnungseinheiten.
  const shrink = Math.min(1, avail / VW);
  const fieldH = 50 / shrink, fieldW = 84 / shrink;
  const nearAxis = (y0: number) => y0 > Y(xAxisAt) - fieldH && y0 < Y(xAxisAt) + 20;
  const slopeFields = (node.slopes ?? []).map((item): { at: XY; anchor: "below" | "inside-right" | "inside-left" } | null => {
    const [x0, y0, x1, y1] = [X(item.at[0]), Y(item.at[1]), X(item.at[0] + item.dx), Y(item.at[1] + item.dy)];
    if (typeof item.dxLabel !== "object" || item.dy <= 0 || !nearAxis(y0)) return null;
    const width = Math.abs(x1 - x0);
    if ((y0 - y1) * (1 - (fieldW + 6) / width) >= fieldH) return { at: [x1 - Math.sign(item.dx) * 6, y0 - 4], anchor: item.dx > 0 ? "inside-left" : "inside-right" };
    return { at: [(x0 + x1) / 2, Math.max(y0 + 6, Y(xAxisAt) + 28)], anchor: "below" };
  });
  const under = Math.max(0, ...slopeFields.map((field) => (field?.anchor === "below" ? field.at[1] + fieldH - (T + ny * uy + B) : 0)));
  // ein langer x-Achsenname unter den Zahlen rückt dann noch eine Zeile tiefer als das Feld
  const nameShift = under > 0 && longX && nameBelow ? under + 16 : 0;
  const VH = T + ny * uy + B + Math.max(under, nameShift);
  const toPx = (p: Pt): XY => [X(p[0]), Y(p[1])];

  const xText = (v: number) => (node.xPi ? piLabel(v, node.xPi) : fmt(v));
  const xTickW = Math.max(...[xMin, node.xMax, clean(node.xMax - xStep)].map((v) => textWidth(xText(v), 15)));
  const xEvery = node.xLabelEvery ?? labelStride(xStep, ux, xTickW + 10);
  const yEvery = node.yLabelEvery ?? labelStride(yStep, uy, 22);
  const origin = xAxisAt === 0 && yAxisAt === 0;

  // mit Zirkel: Kreise und Punkte über useConstruct (Punkte rasten dann auch auf Schnittpunkte)
  const compass = node.compass ?? [];
  const constructing = compass.length > 0;
  const place = constructing || node.draw?.length ? [] : node.place ?? [];
  const givenLines: [Pt, Pt, boolean][] = [
    ...(node.polygons ?? []).flatMap((poly) => poly.points.map((p, i) => [p, poly.points[(i + 1) % poly.points.length], false] as [Pt, Pt, boolean])),
    ...(node.lines ?? []).flatMap((line) => line.points.slice(1).map((p, i) => [line.points[i], p, false] as [Pt, Pt, boolean])),
  ];
  const constructGeo: ConstructGeometry = {
    toPx,
    fromPx: ([px, py]) => [xMin + ((px - L) / ux) * xStep, node.yMax - ((py - T) / uy) * yStep],
    unitPx: ux / xStep,
    gridSnap: ([x, y]) => [clean(xMin + Math.round((x - xMin) / xStep) * xStep), clean(yMin + Math.round((y - yMin) / yStep) * yStep)],
    rStep: xStep / 5,
    points: [...(node.points ?? []).map((p) => p.at), ...(node.polygons ?? []).flatMap((poly) => poly.points), ...(node.circles ?? []).map((c) => c.center)],
    lines: givenLines,
    clamp: ([x, y]) => [clamp(x, xMin, node.xMax), clamp(y, yMin, node.yMax)],
    VW,
    VH,
  };
  const construct = useConstruct(compass, constructing ? node.place ?? [] : [], constructGeo);
  // Graph zeichnen (Anfasser): Vorrang vor Punkt setzen
  const draw = constructing ? [] : node.draw ?? [];
  const drawing = draw.length > 0;
  const curveGeo: CurveGeometry = {
    toPx,
    fromPx: ([px, py]) => [xMin + ((px - L) / ux) * xStep, node.yMax - ((py - T) / uy) * yStep],
    xMin, xMax: node.xMax, yMin, yMax: node.yMax, xStep, yStep, VW, VH,
  };
  const curves = useCurves(draw, curveGeo);
  const sliders = node.sliders ?? [];
  const sliderViews = useSliders(sliders);
  const clipId = "cc" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const state = usePlace(place, {
    toPx,
    fromPx: ([px, py]) => {
      const i = clamp(Math.round((px - L) / ux), 0, nx);
      const j = clamp(Math.round((py - T) / uy), 0, ny);
      return [clean(xMin + i * xStep), clean(node.yMax - j * yStep)];
    },
    step: ([x, y], key) => {
      const moves: Record<string, XY> = { ArrowLeft: [-xStep, 0], ArrowRight: [xStep, 0], ArrowUp: [0, yStep], ArrowDown: [0, -yStep] };
      const move = moves[key];
      return move ? [clean(clamp(x + move[0], xMin, node.xMax)), clean(clamp(y + move[1], yMin, node.yMax))] : null;
    },
    start: [clean(xMin + Math.floor(nx / 2) * xStep), clean(yMin + Math.floor(ny / 2) * yStep)],
    VW,
    VH,
  });
  const { current, selected } = state;
  const editable = state.editable || construct.editable || curves.editable;
  const svgRef = constructing ? construct.svgRef : drawing ? curves.svgRef : state.svgRef;
  const handlers = constructing ? construct.handlers : drawing ? curves.handlers : state.handlers;
  // Beschriftungen/Lücken als HTML über dem SVG (Prozent der Zeichenfläche → skaliert mit)
  const overlays: { key: string; at: XY; gap?: NumberGap; text?: string; anchor: "below" | "right" | "left" | "center" | "inside-left" | "inside-right"; before?: string }[] = [];
  const slopeParts = (node.slopes ?? []).map((item, index) => {
    const [x0, y0] = toPx(item.at);
    const [x1] = toPx([item.at[0] + item.dx, item.at[1]]);
    const [, y1] = toPx([item.at[0] + item.dx, item.at[1] + item.dy]);
    const hLabel: XY = [(x0 + x1) / 2, y0 + (item.dy > 0 ? 6 : -6)];
    let hAbove = item.dy <= 0;
    const vLabel: XY = [x1 + (item.dx > 0 ? 8 : -8), (y0 + y1) / 2];
    // flaches Dreieck auf der Achse: das Feld der senkrechten Kathete rückt so weit hoch, dass es die Achsenzahlen frei lässt
    if (typeof item.dyLabel === "object" && item.dy > 0 && nearAxis(y0)) vLabel[1] = Math.min(vLabel[1], Y(xAxisAt) - fieldH / 2 + 4);
    // liegt die waagerechte Kathete auf oder dicht über der x-Achse, stünde ihre Beschriftung auf den Achsenzahlen: dann über
    // die Kathete, sofern das Dreieck hoch genug dafür ist
    if (item.dy > 0 && Math.abs(y0 - Y(xAxisAt)) < 20 && y0 - y1 >= 48) { hLabel[1] = y0 - 6; hAbove = true; }
    for (const [label, at, anchor, key] of [[item.dxLabel, hLabel, hAbove ? "above" : "below", "h"], [item.dyLabel, vLabel, item.dx > 0 ? "right" : "left", "v"]] as const) {
      if (label === undefined) continue;
      const moved = key === "h" ? slopeFields[index] : null;
      if (typeof label === "object") overlays.push({ key: `s${index}${key}`, gap: label, ...(moved ?? { at, anchor: anchor === "above" ? "center" : anchor }) });
    }
    return { index, item, x0, y0, x1, y1, hLabel, vLabel, hAbove };
  });
  (node.labelGaps ?? []).forEach((item, index) => overlays.push({ key: "g" + index, at: toPx(item.at), gap: item.gap, anchor: "center", before: item.before }));
  const graphRuns = (node.graphs ?? []).map((graph) => {
    const f = compileFn(graph.fn);
    const [a, b] = graph.domain ?? [xMin, node.xMax];
    return { graph, runs: f ? sampleFn(f, Math.max(a, xMin), Math.min(b, node.xMax), yMin, node.yMax) : [] };
  });
  const graphRoles = seriesRoles(node.graphs ?? []);

  // Flächen (Integral): Stücke je Vorzeichen; Schraffur-Muster mit eindeutiger Kennung
  const areaViews = (node.areas ?? []).map((area) => ({ area, pieces: areaPieces(area.color ? { ...area, sign: "pos" } : area, [xMin, node.xMax, yMin, node.yMax]) }));
  const patId = clipId + "p";
  const hatchOf = (value: boolean | string | undefined) => (value === true ? "ink" : value || null);
  const hatchColors = new Set<string>();
  for (const poly of node.polygons ?? []) { const h = hatchOf(poly.hatch); if (h) hatchColors.add(h); }
  if (areaViews.length) { hatchColors.add("accent"); hatchColors.add("coral"); }
  for (const { area } of areaViews) if (area.color && !area.plain) hatchColors.add(area.color);

  const gridLines = [];
  if (node.grid !== false) for (let i = 0; i <= nx; i++) gridLines.push(<line key={"x" + i} x1={L + i * ux} x2={L + i * ux} y1={Y(yMin)} y2={Y(node.yMax)} />);
  if (node.grid !== false) for (let j = 0; j <= ny; j++) gridLines.push(<line key={"y" + j} x1={X(xMin)} x2={X(node.xMax)} y1={T + j * uy} y2={T + j * uy} />);

  const ax = X(yAxisAt);
  const ay = Y(xAxisAt);
  const xTicks = Array.from({ length: nx + 1 }, (_, i) => clean(xMin + i * xStep));
  const yTicks = Array.from({ length: ny + 1 }, (_, j) => clean(yMin + j * yStep));
  // Achsenzahlen; bei Graphen/Linien darüber gezeichnet und mit Hof, damit eine Kurve sie nicht durchstreicht
  const labelsOnTop = !!(node.graphs?.length || node.hlines?.length || node.draw?.length || node.slopes?.length || node.dots?.length || node.holes?.length || node.sliders?.length);
  const numClass = "coord-num" + (labelsOnTop ? " over" : "");
  const numLabels = (
    <g className="coord-nums">
      {customX && customX.map((tick, i) => <text key={"cx" + i} className={numClass} x={X(tick.at)} y={ay + 22} textAnchor="middle">{svgName(tick.label)}</text>)}
      {!customX && xTicks.map((x) => {
        const labeled = isMultiple(x, xEvery) && !(origin && x === 0) && !(x === 0 && yMin > 0); // abgeschnittene y-Achse: keine „0“ unter dem ersten y-Wert
        if (!labeled) return null;
        // letzte Zahl am rechten Rand: mittig unter der Marke; nur wenn sie breiter ist (mehrstellig), gerade so weit nach
        // links, dass sie den Achsennamen hinter dem Pfeil (beginnt ca. 13 px rechts der Marke) nicht berührt
        const atEnd = Math.abs(x - node.xMax) < 1e-9 && !longX;
        const shift = atEnd ? Math.max(0, textWidth(xText(x), 15) / 2 - 8) : 0;
        return <text key={"nx" + x} className={numClass} x={X(x) - shift} y={ay + 22} textAnchor="middle">{xText(x)}</text>;
      })}
      {showYNums && yTicks.map((y) => (isMultiple(y, yEvery) && !(origin && y === 0) && !(y === 0 && xMin > 0)
        ? <text key={"ny" + y} className={numClass} x={ax - 10} y={Y(y)} textAnchor="end" dominantBaseline="central">{fmt(y)}</text>
        : null))}
      {/* Ursprungs-„0“: bei engen Abständen weglassen, sonst verschmilzt sie mit „−1“ zu „−10“ */}
      {origin && !customX && showYNums && !(xMin < 0 && Math.abs(X(xEvery) - X(0)) < 30) && <text className={numClass} x={ax - 8} y={ay + 22} textAnchor={xMin < 0 ? "end" : "middle"}>0</text>}
    </g>
  );
  const yNameW = fracY ? unitLabelWidth(yName, 15) : textWidth(yName, 17);
  const yNameX = longY ? clamp(ax - 12, 4, VW - yNameW - 4) : ax - 24;

  // Beschriftungen am Linienende: enden zwei Linien am selben Punkt (z. B. Wege zurück nach Hause), rückt die spätere nach oben,
  // statt die erste zu überdecken (Rückmeldung 26.10.: „B und C liegen aufeinander“)
  const placedLabels: XY[] = [];
  const lineLabels = (node.lines ?? []).map((item): XY | null => {
    const end = item.points[item.points.length - 1];
    if (!item.label || !end) return null;
    const [ex, ey] = toPx(end);
    let at: XY = [ex + 6, ey - 10];
    while (placedLabels.some(([x, y]) => Math.abs(x - at[0]) < 14 && Math.abs(y - at[1]) < 14)) at = [at[0], at[1] - 15];
    placedLabels.push(at);
    return at;
  });
  return (
    <div className="ct-coord" ref={ref}>
      <PlaceChips place={place} state={state} />
      {constructing && <ConstructChips state={construct} />}
      {drawing && <CurveChips draw={draw} state={curves} />}
      <div className="coord-stage" style={{ maxWidth: `min(${VW}px, 100%)` }}>
      <svg
        ref={svgRef}
        className={"ct-svg coord" + (editable ? " is-editable" : "")}
        viewBox={`0 0 ${VW} ${VH}`}
        width={VW}
        height={VH}
        style={{ maxWidth: `min(${VW}px, 100%)` }}
        role={place.length ? "group" : "img"}
        aria-label={constructing && editable ? "Koordinatensystem: Mittelpunkt antippen und Radius aufziehen bzw. Punkt setzen. Pfeiltasten verschieben, Plus und Minus ändern den Radius." : editable && current ? `Koordinatensystem: Tippe auf einen Gitterpunkt, um Punkt ${place[selected].label} zu setzen. Pfeiltasten verschieben.` : "Koordinatensystem"}
        tabIndex={editable ? 0 : -1}
        data-gap={constructing ? (construct.current?.kind === "circle" ? construct.circleViews[construct.current.index] : construct.pointViews[construct.current?.index ?? 0])?.index : drawing ? curves.views[curves.selected]?.index : state.views[selected]?.index}
        {...handlers}
      >
        <rect className="coord-hit" x={0} y={0} width={VW} height={VH} />
        <defs>
          <clipPath id={clipId}><rect x={X(xMin)} y={Y(node.yMax)} width={X(node.xMax) - X(xMin)} height={Y(yMin) - Y(node.yMax)} /></clipPath>
          {[...hatchColors].flatMap((color) => [45, -45].map((angle) => (
            <pattern key={color + angle} id={`${patId}-${color}${angle < 0 ? "n" : "p"}`} className={"hatch-" + color} patternUnits="userSpaceOnUse" width={9} height={9} patternTransform={`rotate(${angle})`}>
              <line x1={0} y1={0} x2={0} y2={9} />
            </pattern>
          )))}
        </defs>
        <g className="coord-grid">{gridLines}</g>
        {/* Achsen mit Pfeil */}
        <line className="coord-axis" x1={X(xMin) - (xMin < 0 ? 8 : 0)} y1={ay} x2={X(node.xMax) + R - 8} y2={ay} />
        <path className="coord-arrow" d={`M ${X(node.xMax) + R - 4} ${ay} l -11 -6 v 12 z`} />
        {showYAxis && <line className="coord-axis" x1={ax} y1={Y(yMin) + (yMin < 0 ? 8 : 0)} x2={ax} y2={Y(node.yMax) - T + 8 + yHead} />}
        {showYAxis && <path className="coord-arrow" d={`M ${ax} ${Y(node.yMax) - T + 4 + yHead} l -6 11 h 12 z`} />}
        {longX
          ? <SvgUnitText className="coord-axis-name long" size={15} x={X(node.xMax) + R - 4} y={nameBelow ? ay + (fracX ? 49 : 46) + nameShift : ay - (fracX ? 17 : 10)} textAnchor="end" text={xName} />
          : <SvgUnitText className="coord-axis-name" size={17} x={X(node.xMax) + R - 12} y={ay + 26} textAnchor="middle" text={xName} />}
        {!showYAxis ? null : longY
          ? <SvgUnitText className="coord-axis-name long" size={15} x={yNameX} y={fracY ? 23 : 18} textAnchor="start" text={yName} />
          : <SvgUnitText className="coord-axis-name" size={17} x={ax - 24} y={Y(node.yMax) - T + 16} textAnchor="middle" text={yName} />}
        {customX
          ? customX.map((tick, i) => <line key={"tx" + i} className="coord-tick" x1={X(tick.at)} x2={X(tick.at)} y1={ay - 4} y2={ay + 4} />)
          : xTicks.map((x) => <line key={"tx" + x} className="coord-tick" x1={X(x)} x2={X(x)} y1={ay - 4} y2={ay + 4} />)}
        {/* ohne Zahlen keine Striche: leere Striche täuschten einen Maßstab vor */}
        {showYNums && yTicks.map((y) => <line key={"ty" + y} className="coord-tick" x1={ax - 4} x2={ax + 4} y1={Y(y)} y2={Y(y)} />)}
        {!labelsOnTop && numLabels}
        {areaViews.map(({ area, pieces }, index) => (
          <g key={"a" + index} className="coord-area-group" clipPath={`url(#${clipId})`}>
            {pieces.map((piece, k) => {
              const pts = piece.points.map((p) => toPx(p).map((v) => v.toFixed(1)).join(",")).join(" ");
              return (
                <g key={k} className={"coord-area " + (area.color ?? (piece.neg ? "neg" : "pos"))}>
                  <polygon className="coord-area-fill" points={pts} />
                  {!(area.color && area.plain) && <polygon className="coord-area-hatch" points={pts} fill={`url(#${patId}-${area.color ?? (piece.neg ? "coral" : "accent")}${!area.color && piece.neg ? "n" : "p"})`} />}
                </g>
              );
            })}
            {area.label && pieces.length > 0 && (() => {
              const big = pieces.reduce((m, p) => (p.area > m.area ? p : m));
              const [lx, ly] = toPx(big.center);
              return <text className="coord-area-label" x={lx} y={ly} textAnchor="middle" dominantBaseline="central">{svgName(area.label)}</text>;
            })()}
          </g>
        ))}
        {(node.polygons ?? []).map((poly, index) => {
          const c = centroid(poly.points);
          const hatch = hatchOf(poly.hatch);
          const fillClass = poly.fill === false ? " nofill" : typeof poly.fill === "string" ? " fill-" + poly.fill : "";
          const pts = poly.points.map((p) => toPx(p).join(",")).join(" ");
          return (
            <g key={"p" + index}>
              <polygon className={"coord-poly" + fillClass + (poly.color ? " " + poly.color : "")} points={pts} />
              {hatch && <polygon className={"coord-poly-hatch hatch-" + hatch} points={pts} fill={`url(#${patId}-${hatch}p)`} />}
              {poly.label && <text className="coord-poly-label" x={X(c[0])} y={Y(c[1])} textAnchor="middle" dominantBaseline="central">{svgName(poly.label)}</text>}
            </g>
          );
        })}
        {(node.lines ?? []).map((item, index) => {
          const pts = item.points.map(toPx);
          const last = pts[pts.length - 1];
          const labelAt = lineLabels[index];
          const cls = "coord-line" + (item.color ? " " + item.color : "") + (item.dashed ? " dashed" : "");
          return (
            <g key={"l" + index} className={cls}>
              <polyline points={pts.map((p) => p.join(",")).join(" ")} />
              {item.arrow && pts.length > 1 && <path className="coord-arrowhead" d={arrowHeadPath(pts[pts.length - 2], last)} />}
              {item.dots && pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={4.5} />)}
              {item.label && labelAt && <SvgLabel className="coord-line-label" x={labelAt[0]} y={labelAt[1]} textAnchor="start" text={item.label} />}
            </g>
          );
        })}
        {(node.points ?? []).map((point, index) => {
          const [x, y] = toPx(point.at);
          // Lage des Namens: Standard oben rechts; place wählt eine der acht Richtungen (Grundlinie/Ausrichtung passend)
          const pl = point.place ?? "ne";
          const dx = pl.includes("e") ? 1 : pl.includes("w") ? -1 : 0, dy = pl.includes("n") ? -1 : pl.includes("s") ? 1 : 0;
          const lx = x + dx * 9, ly = dy < 0 ? y - 13 : dy > 0 ? y + 24 : y + 5;
          return (
            <g key={"g" + index}>
              <path className="coord-cross" d={`M ${x - 7} ${y - 7} L ${x + 7} ${y + 7} M ${x + 7} ${y - 7} L ${x - 7} ${y + 7}`} />
              <text className="coord-label" x={dx === 0 ? x : dy === 0 ? lx + dx * 4 : lx} y={ly} textAnchor={dx > 0 ? "start" : dx < 0 ? "end" : "middle"}>{svgName(point.label)}</text>
            </g>
          );
        })}
        {(node.circles ?? []).map((item, index) => {
          const [cx, cy] = toPx(item.center);
          const rx = (item.r / xStep) * ux, ry = (item.r / yStep) * uy;
          return (
            <g key={"k" + index}>
              <ellipse className={"coord-circle" + (item.color ? " " + item.color : "") + (item.dashed ? " dashed" : "")} cx={cx} cy={cy} rx={rx} ry={ry} />
              {item.label && <text className="coord-line-label" x={cx + rx * 0.72 + 6} y={cy - ry * 0.72 - 6}>{svgName(item.label)}</text>}
            </g>
          );
        })}
        {(node.hlines ?? []).map((item, index) => (
          <g key={"hl" + index} className={"coord-line" + (item.color ? " " + item.color : " aux") + (item.solid ? " solid" : " dashed")}>
            <polyline points={`${X(xMin)},${Y(item.y)} ${X(node.xMax)},${Y(item.y)}`} />
            {item.label && <SvgUnitText className="coord-line-label" x={X(node.xMax) - 4} y={Y(item.y) - 8} textAnchor="end" text={item.label} />}
          </g>
        ))}
        {(node.vlines ?? []).map((item, index) => (
          <g key={"vl" + index} className={"coord-line" + (item.color ? " " + item.color : " aux") + (item.solid ? " solid" : " dashed")}>
            <polyline points={`${X(item.x)},${Y(yMin)} ${X(item.x)},${Y(item.top ?? node.yMax)}`} />
            {item.label && <SvgUnitText className="coord-line-label" x={X(item.x) + 6} y={Y(item.top ?? node.yMax) + 16} text={item.label} />}
          </g>
        ))}
        {graphRuns.map(({ graph, runs }, index) => {
          // Rolle: eigene Farbe, sonst der Reihe nach Graph 1, 2, 3 (gleicher Name = gleiche Rolle)
          const last = runs[runs.length - 1]?.[runs[runs.length - 1].length - 1];
          const visible = runs.flat().filter((p) => p[1] >= yMin && p[1] <= node.yMax);
          const tipIndex = Math.floor(visible.length * 0.9);
          const tip = visible[tipIndex] ?? last;
          // fallender Graph: Name oben rechts vom Punkt (oben links läge er auf der eigenen Linie)
          const before = visible[Math.max(0, tipIndex - 3)];
          const falling = !!(tip && before && before !== tip && toPx(tip)[1] - toPx(before)[1] > 0.5 * Math.abs(toPx(tip)[0] - toPx(before)[0]));
          return (
            <g key={"f" + index} className={"coord-line fx " + graphRoles[index] + (graph.dashed ? " dashed" : "")}>
              {runs.map((run, k) => <polyline key={k} clipPath={`url(#${clipId})`} points={run.map((p) => toPx(p).map((v) => v.toFixed(1)).join(",")).join(" ")} />)}
              {graph.label && tip && <text className="coord-line-label" x={toPx(tip)[0] + (falling ? 8 : -6)} y={toPx(tip)[1] - 12} textAnchor={falling ? "start" : "end"}>{svgName(graph.label)}</text>}
            </g>
          );
        })}
        {(node.dots ?? []).map((p, index) => { const [x, y] = toPx(p); return <circle key={"d" + index} className="coord-dot" cx={x} cy={y} r={4.5} />; })}
        {(node.holes ?? []).map((p, index) => { const [x, y] = toPx(p); return <circle key={"o" + index} className="coord-hole" cx={x} cy={y} r={4.5} />; })}
        {slopeParts.map(({ index, item, x0, y0, x1, y1, hLabel, vLabel, hAbove }) => (
          <g key={"st" + index} className={"coord-slope" + (item.color ? " " + item.color : "")}>
            <path d={`M ${x0} ${y0} L ${x1} ${y0} L ${x1} ${y1}`} />
            {typeof item.dxLabel === "string" && <SvgUnitText className="coord-slope-label" x={hLabel[0]} y={hLabel[1] + (hAbove ? (hasUnitFraction(item.dxLabel) ? -12 : -4) : hasUnitFraction(item.dxLabel) ? 24 : 16)} textAnchor="middle" text={item.dxLabel} />}
            {typeof item.dyLabel === "string" && <SvgUnitText className="coord-slope-label" x={vLabel[0]} y={vLabel[1]} textAnchor={item.dx > 0 ? "start" : "end"} dominantBaseline="central" text={item.dyLabel} />}
          </g>
        ))}
        {(node.angles ?? []).map((item, index) => {
          // Winkelbogen in Bildschirm-Richtungen (wie figure „angle“): Standard ≤ 180°, reflex = der andere
          const V = toPx(item.at);
          const dir = (p: Pt) => (Math.atan2(-(toPx(p)[1] - V[1]), toPx(p)[0] - V[0]) * 180) / Math.PI;
          const da = dir(item.a), db = dir(item.b);
          const ccw = (((db - da) % 360) + 360) % 360;
          const [start, sweep] = (ccw <= 180) !== !!item.reflex ? [da, ccw] : [db, 360 - ccw];
          const r = clamp((item.r ?? 1.2) * Math.min(ux, uy), 20, 60);
          const mid = ((start + sweep / 2) * Math.PI) / 180;
          const lr = r + 10 + (item.label ? textWidth(item.label, 17) * 0.45 : 0);
          return (
            <g key={"wa" + index} className={"coord-angle" + (item.color ? " " + item.color : "")}>
              <path className="coord-angle-fill" d={wedgePath(V, r, start, sweep)} />
              <path className="coord-angle-arc" d={wedgePath(V, r, start, sweep, false)} />
              {item.label && <text className="coord-angle-label" x={V[0] + lr * Math.cos(mid)} y={V[1] - lr * Math.sin(mid)} textAnchor="middle" dominantBaseline="central">{svgName(item.label)}</text>}
            </g>
          );
        })}
        {(node.rights ?? []).map((item, index) => {
          // rechter Winkel: Viertelkreis mit Punkt (wie figure „right-angle“)
          const [cx, cy] = toPx(item.at);
          const unit = (p: Pt): XY => { const [px, py] = toPx(p); const l = Math.hypot(px - cx, py - cy) || 1; return [(px - cx) / l, (py - cy) / l]; };
          const ua = unit(item.a), ub = unit(item.b);
          const r = clamp(Math.min(ux, uy) * 0.7, 14, 22);
          const sweep = ua[0] * ub[1] - ua[1] * ub[0] > 0 ? 1 : 0;
          return (
            <g key={"wr" + index} className={"coord-right" + (item.color ? " " + item.color : "")}>
              <path d={`M ${cx + ua[0] * r} ${cy + ua[1] * r} A ${r} ${r} 0 0 ${sweep} ${cx + ub[0] * r} ${cy + ub[1] * r}`} />
              <circle cx={cx + (ua[0] + ub[0]) * r * 0.36} cy={cy + (ua[1] + ub[1]) * r * 0.36} r={2.4} />
            </g>
          );
        })}
        {labelsOnTop && numLabels}
        <PlaceLayer place={place} state={state} toPx={toPx} connect={node.connect} />
        {constructing && <ConstructLayer state={construct} geo={constructGeo} />}
        {drawing && <CurvesLayer draw={draw} state={curves} geo={curveGeo} clipId={clipId} />}
        {sliders.length > 0 && <SliderGraphs sliders={sliders} views={sliderViews} toPx={toPx} window={[xMin, node.xMax, yMin, node.yMax]} clipId={clipId} />}
      </svg>
      {overlays.map((item) => (
        <span
          key={item.key}
          className={"coord-overlay " + item.anchor}
          style={{ left: `${(item.at[0] / VW) * 100}%`, top: `${(item.at[1] / VH) * 100}%` }}
        >
          {item.before && <span className="coord-overlay-before">{item.before}</span>}
          {item.gap && <NumberField gap={item.gap} />}
        </span>
      ))}
      </div>
      <PlaceNote place={place} state={state} />
      {constructing && <ConstructNote state={construct} />}
      {drawing && <CurveNote draw={draw} state={curves} />}
      {sliders.length > 0 && <SliderControls sliders={sliders} views={sliderViews} />}
    </div>
  );
}
