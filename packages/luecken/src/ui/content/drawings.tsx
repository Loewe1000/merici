// Geometrie-Darstellungen: Zeichnung auf Karopapier (figure), Kästchenpapier zum Färben (grid, ShadeGap)
// und Koordinatensystem zum Punkte-Setzen (coord, GridPointGap). Reines SVG, Pointer Events.
// Grundsatz: Eingabehilfen verraten nichts – keine Zähler für gefärbte Kästchen, keine Koordinaten an Punkten.
import { SvgLabel } from "./vecLabel";
import { svgName } from "./mathName";
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { RotateCcw, TriangleRight } from "lucide-react";
import type { Content, FigureItem, GapInput, Pt, ShadeGap } from "../../content/types";
import { clamp, useWidth } from "./geometry";
import { ErrorFlag, okFlag, useGap } from "./gaps";
import { AngleLayer, Geodreieck, wedgePath } from "./tools";
import { PlaceChips, PlaceLayer, PlaceNote, usePlace } from "./place";
import { ConstructChips, ConstructLayer, ConstructNote, useConstruct, type ConstructGeometry } from "./construct";
import { drawSolid } from "../../content/solids";
import { arrowHeadPath } from "./arrow";
import { FIG_FONT, FIG_MIN_FONT, angleArc, centroid, cubeFaces, cuboidCorners, extendLine, figureFrame, figureLabelCollisions, figureLabels, iso } from "./figureLayout";
// Beschriftungs-Rechtecke für Generatoren/Selbsttest (reines Modul ohne React: ./figureLayout)
export { figureLabelBoxes, figureLabelCollisions } from "./figureLayout";

type FigureNode = Extract<Content, { t: "figure" }>;
type GridNode = Extract<Content, { t: "grid" }>;

/** Zeichnungen höchstens so breit (px) */
const FIG_MAX_W = 560;

/** Stelle innerhalb des SVG (viewBox-Einheiten) aus einem Pointer-Ereignis */
function svgPoint(svg: SVGSVGElement | null, clientX: number, clientY: number, VW: number, VH: number): [number, number] | null {
  const rect = svg?.getBoundingClientRect();
  if (!rect || rect.width === 0 || rect.height === 0) return null;
  return [((clientX - rect.left) / rect.width) * VW, ((clientY - rect.top) / rect.height) * VH];
}

// ---------------------------------------------------------------------------
// Zeichnung

/** Farbklasse eines Zeichenelements */
const colorClass = (color: string | undefined) => (color ? " " + color : "");

/** Pfeilspitzen (parallel) bzw. Striche (gleich lang) in der Mitte einer Strecke, Bildschirm-Koordinaten */
function segmentMarks(a: [number, number], b: [number, number], parallel: number | undefined, ticks: number | undefined, key: string | number): ReactNode {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const nx = -uy, ny = ux;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const d: string[] = [];
  for (let i = 0; i < (parallel ?? 0); i++) {
    const off = (i - ((parallel ?? 1) - 1) / 2) * 8 + 4;
    const tx = mx + ux * off, ty = my + uy * off;
    d.push(`M ${tx - ux * 9 + nx * 7} ${ty - uy * 9 + ny * 7} L ${tx} ${ty} L ${tx - ux * 9 - nx * 7} ${ty - uy * 9 - ny * 7}`);
  }
  for (let i = 0; i < (ticks ?? 0); i++) {
    const off = (i - ((ticks ?? 1) - 1) / 2) * 6;
    const tx = mx + ux * off, ty = my + uy * off;
    d.push(`M ${tx + nx * 7} ${ty + ny * 7} L ${tx - nx * 7} ${ty - ny * 7}`);
  }
  return d.length ? <path key={"m" + key} className="fig-mark" d={d.join(" ")} /> : null;
}

/** Zielschrift (px) für Zeichnungen auf schmalem Platz */
const FIG_PHONE_FONT = 11;
/** Rand der Zeichnung in Bild-/Zuordnungskarten (statt 26) */
const CARD_PAD = 10;

export function FigureView({ node }: { node: FigureNode }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const [toolOn, setToolOn] = useState(false);
  /** Zähler für „Zurücksetzen“ (neue Anfangslage des Geodreiecks) */
  const [toolKey, setToolKey] = useState(0);
  const hatchId = "hatch" + useId().replace(/[^a-zA-Z0-9]/g, "");
  // Anlage immer für 560 px: bei schmalem Platz wird die ganze Zeichnung (samt Schrift) verkleinert – das Verhältnis
  // Schrift : Figur bleibt wie bei 560 px, überdeckungsfreie Beschriftungen bleiben überdeckungsfrei.
  // Auf schmalem Platz wird die ganze Zeichnung verkleinert (bei 560 px Anlage und ~327 px Platz bleibt die Schrift ≈ 10 px), kein waagerechtes Scrollen.
  // Ausnahmen ohne Scrollen: interaktive Zeichnungen (Ziehen/Konstruieren) und Bildkarten (Auswahl/Zuordnen) werden für
  // die Breite angelegt, bei der die Schrift gerade FIG_MIN_FONT groß erscheint.
  const constructing = (node.compass?.length ?? 0) + (node.place?.length ?? 0) > 0;
  const interactive = !!node.angle || !!node.tool || constructing;
  const [inCard, setInCard] = useState(false);
  useLayoutEffect(() => { setInCard(!!ref.current?.closest(".choice-card, .match-card")); }, [ref]);
  const compact = interactive || inCard;
  // Bildkarten sind schmaler als MIN_W (useWidth klemmt dort bei 320): mit der echten Kartenbreite anlegen, damit die Schrift
  // wirklich ≈ 13 px groß erscheint (sonst ~6 px). Gibt es dann Überdeckungen der Beschriftungen, bleibt es bei der bisherigen Anlage.
  const [cardW, setCardW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!inCard || !el) return;
    const update = () => setCardW(el.clientWidth);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [inCard, ref]);
  // Überdecken sich die Beschriftungen bei ≈ 13 px Schrift, zuerst etwas kleinere Schrift versuchen (bis ≈ 9 px), bevor die
  // ganze Zeichnung auf die viel kleinere Standard-Anlage zurückfällt
  const cardAvail0 = inCard && !interactive && cardW > 0 ? (cardW * FIG_FONT) / FIG_MIN_FONT : 0;
  const cardAvail = cardAvail0 > 0 ? cardAvail0 * ([1, 1.15, 1.3, 1.45].find((k) => figureLabelCollisions(node, 2, cardAvail0 * k).length === 0) ?? 1) : 0;
  const useCardW = cardAvail > 0 && figureLabelCollisions(node, 2, cardAvail).length === 0;
  // Schmaler Platz (Handy): nicht für 560 px anlegen und dann auf ~10 px Schrift verkleinern, sondern für die Breite, bei der die Schrift
  // ≈ 11 px groß erscheint; bei Überdeckungen der Beschriftungen bleibt es bei der 560-px-Anlage
  const phoneAvail = !compact && measured > 0 ? (measured * FIG_FONT) / FIG_PHONE_FONT : FIG_MAX_W;
  const usePhone = phoneAvail < FIG_MAX_W && figureLabelCollisions(node, 2, phoneAvail).length === 0;
  // Bildkarten: schmaler Rand (überstehende Beschriftungen vergrößern den Rahmen ohnehin), damit die Figur die Karte füllt
  const frameAll = figureFrame(node, compact ? (useCardW ? cardAvail : (measured * FIG_FONT) / FIG_MIN_FONT) : usePhone ? phoneAvail : FIG_MAX_W, useCardW ? CARD_PAD : undefined);
  const { cubes, x0, y0, x1, y1, pad, padTop, u, VW, VH, X, Y, EXT } = frameAll;
  const P = (p: Pt) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`;

  // Konstruieren: gegebene Punkte (Mittelpunkte, Radius-Ziele) und Linien (für Schnittpunkte)
  const givenPoints: Pt[] = [];
  const givenLines: [Pt, Pt, boolean][] = [];
  for (const item of node.items) {
    if (item.k === "point") givenPoints.push(item.at);
    if (item.k === "segment") { givenPoints.push(item.from, item.to); givenLines.push([item.from, item.to, item.extend === "line" || item.extend === "ray"]); }
    if (item.k === "polygon") item.points.forEach((p, i) => { givenPoints.push(p); givenLines.push([p, item.points[(i + 1) % item.points.length], false]); });
    if (item.k === "circle") givenPoints.push(item.center);
  }
  const constructGeo: ConstructGeometry = {
    toPx: (p) => [X(p[0]), Y(p[1])],
    fromPx: ([px, py]) => [x0 + (px - pad) / u, y0 + (py - padTop) / u],
    unitPx: u,
    gridSnap: ([x, y]) => [Math.round(x), Math.round(y)],
    rStep: 0.2,
    points: givenPoints,
    lines: givenLines,
    clamp: ([x, y]) => [clamp(x, Math.ceil(x0), Math.floor(x1)), clamp(y, Math.ceil(y0), Math.floor(y1))],
    VW,
    VH,
  };
  const construct = useConstruct(node.compass ?? [], node.place ?? [], constructGeo);
  const svgRef = construct.svgRef;

  const out: ReactNode[] = [];
  const labels = figureLabels(node, frameAll).map((l) => <SvgLabel key={l.key} className={l.cls} x={l.x} y={l.y} textAnchor={l.anchor} text={l.text} />);
  node.items.forEach((item, key) => {
    switch (item.k) {
      case "segment": {
        const [a, b] = extendLine(item.from, item.to, item.extend, node.width, node.height, EXT);
        const cls = "fig-line" + colorClass(item.color) + (item.dashed ? " dashed" : "");
        out.push(<line key={key} className={cls} x1={X(a[0])} y1={Y(a[1])} x2={X(b[0])} y2={Y(b[1])} />);
        if (item.arrow && !item.extend) out.push(<path key={key + "a"} className={"fig-arrow" + colorClass(item.color)} d={arrowHeadPath([X(item.from[0]), Y(item.from[1])], [X(item.to[0]), Y(item.to[1])])} />);
        if (item.parallel || item.ticks) out.push(segmentMarks([X(item.from[0]), Y(item.from[1])], [X(item.to[0]), Y(item.to[1])], item.parallel, item.ticks, key));
        break;
      }
      case "circle": {
        const cls = "fig-circle" + colorClass(item.color) + (item.dashed ? " dashed" : "") + (item.fill ? " filled" : "");
        out.push(<circle key={key} className={cls} cx={X(item.center[0])} cy={Y(item.center[1])} r={item.r * u} />);
        break;
      }
      case "arc": {
        const cls = "fig-line" + colorClass(item.color) + (item.dashed ? " dashed" : "");
        const sweep = ((item.to - item.from) % 360 + 360) % 360 || 360;
        const d = sweep >= 360
          ? `M ${X(item.center[0]) + item.r * u} ${Y(item.center[1])} a ${item.r * u} ${item.r * u} 0 1 0 ${-2 * item.r * u} 0 a ${item.r * u} ${item.r * u} 0 1 0 ${2 * item.r * u} 0`
          : wedgePath([X(item.center[0]), Y(item.center[1])], item.r * u, item.from, sweep, false);
        out.push(<path key={key} className={cls} d={d} />);
        break;
      }
      case "angle": {
        const V: [number, number] = [X(item.at[0]), Y(item.at[1])];
        const { start, sweep, r } = angleArc(item, frameAll);
        const cls = "fig-angle" + colorClass(item.color);
        out.push(
          <g key={key} className={cls}>
            <path className="fig-angle-fill" d={wedgePath(V, r, start, sweep)} />
            <path className="fig-angle-arc" d={wedgePath(V, r, start, sweep, false)} />
          </g>,
        );
        break;
      }
      case "polygon": {
        const fillColor = typeof item.fill === "string" ? " fill-" + item.fill : "";
        const cls = "fig-poly" + (item.fill ? " filled" + fillColor : "") + colorClass(item.color);
        out.push(<polygon key={key} className={cls} points={item.points.map(P).join(" ")} />);
        if (item.hatch) {
          const hatchColor = typeof item.hatch === "string" ? item.hatch : "ink";
          out.push(<polygon key={key + "h"} className={"fig-hatch hatch-" + hatchColor} points={item.points.map(P).join(" ")} fill={`url(#${hatchId}-${hatchColor})`} />);
        }
        break;
      }
      case "point": {
        const cx = X(item.at[0]);
        const cy = Y(item.at[1]);
        out.push(<path key={key} className="fig-cross" d={`M ${cx - 6} ${cy - 6} L ${cx + 6} ${cy + 6} M ${cx + 6} ${cy - 6} L ${cx - 6} ${cy + 6}`} />);
        break;
      }
      case "right-angle": {
        const cx = X(item.at[0]);
        const cy = Y(item.at[1]);
        const unit = (p: Pt): Pt => { const dx = X(p[0]) - cx, dy = Y(p[1]) - cy; const l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
        const ua = unit(item.a);
        const ub = unit(item.b);
        const r = clamp(u * 0.9, 14, 22);
        const sweep = ua[0] * ub[1] - ua[1] * ub[0] > 0 ? 1 : 0;
        out.push(
          <g key={key} className="fig-right">
            <path d={`M ${cx + ua[0] * r} ${cy + ua[1] * r} A ${r} ${r} 0 0 ${sweep} ${cx + ub[0] * r} ${cy + ub[1] * r}`} />
            <circle cx={cx + (ua[0] + ub[0]) * r * 0.36} cy={cy + (ua[1] + ub[1]) * r * 0.36} r={2.4} />
          </g>,
        );
        break;
      }
      case "cuboid": {
        const k = cuboidCorners(item);
        // offener Kasten: hintere linke Kante E–H ist oberhalb der Vorderkante D–C durch die Öffnung sichtbar (bis zu diesem Punkt)
        const inner: Pt | null = item.b / 2 <= item.c && item.b / 2 <= item.a ? [k.H[0], k.D[1]] : null;
        const line = (p: Pt, q: Pt, hidden = false, i = 0) => <line key={i} className={"fig-edge" + (hidden ? " hidden" : "")} x1={X(p[0])} y1={Y(p[1])} x2={X(q[0])} y2={Y(q[1])} />;
        out.push(
          <g key={key} className="fig-cuboid">
            <polygon className="face front" points={[k.A, k.B, k.C, k.D].map(P).join(" ")} />
            {/* oben offen: keine Deckfläche – durch die Öffnung sieht man die hintere und die linke Innenwand */}
            {item.open && inner
              ? <>
                  <polygon className="face side inner" points={[k.H, k.G, k.C, inner].map(P).join(" ")} />
                  <polygon className="face top inner" points={[k.D, inner, k.H].map(P).join(" ")} />
                </>
              : !item.open && <polygon className="face top" points={[k.D, k.C, k.G, k.H].map(P).join(" ")} />}
            <polygon className="face side" points={[k.B, k.F, k.G, k.C].map(P).join(" ")} />
            {line(k.E, k.F, true, 1)}{line(k.E, k.H, true, 2)}{line(k.A, k.E, true, 3)}
            {item.open && inner && line(k.H, inner, false, 13)}
            {line(k.A, k.B, false, 4)}{line(k.B, k.C, false, 5)}{line(k.C, k.D, false, 6)}{line(k.D, k.A, false, 7)}
            {line(k.B, k.F, false, 8)}{line(k.F, k.G, false, 9)}{line(k.G, k.H, false, 10)}{line(k.H, k.D, false, 11)}{line(k.C, k.G, false, 12)}
          </g>,
        );
        break;
      }
      case "solid": {
        // Körper im Schrägbild (src/content/solids.ts): Flächen leicht gefärbt, Kanten, Hilfslinien Koralle
        const d = drawSolid(item);
        const line = (points: Pt[]) => points.map(P).join(" ");
        out.push(
          <g key={key} className="fig-solid">
            {d.faces.map((face, i) => <polygon key={"f" + i} className="face" points={line(face)} />)}
            {d.edges.map((edge, i) => <polyline key={"e" + i} className={"fig-edge" + (edge.hidden ? " hidden" : "")} points={line(edge.points)} fill="none" />)}
            {d.aux.map((aux, i) => <polyline key={"a" + i} className="fig-solid-aux" points={line(aux.points)} fill="none" />)}
            {d.right.map((mark, i) => {
              const [cx, cy] = [X(mark.at[0]), Y(mark.at[1])];
              const unit = (p: Pt): Pt => { const dx = X(p[0]) - cx, dy = Y(p[1]) - cy; const l = Math.hypot(dx, dy) || 1; return [(dx / l) * 10, (dy / l) * 10]; };
              const ua = unit(mark.a), ub = unit(mark.b);
              return <path key={"r" + i} className="fig-solid-right" d={`M ${cx + ua[0]} ${cy + ua[1]} L ${cx + ua[0] + ub[0]} ${cy + ua[1] + ub[1]} L ${cx + ub[0]} ${cy + ub[1]}`} fill="none" />;
            })}
          </g>,
        );
        break;
      }
      case "cubes": {
        (cubes.get(item) ?? []).forEach((building, b) => {
          const [ox, oy] = building.offset;
          out.push(
            <g key={`${key}-${b}`} className="fig-cubes">
              {cubeFaces(building.cells).map((face, i) => (
                <polygon key={i} className={"cube-" + face.kind} points={face.pts.map((p) => { const [px, py] = iso(p); return P([px + ox, py + oy]); }).join(" ")} />
              ))}
            </g>,
          );
        });
        break;
      }
      case "net": {
        const size = item.size ?? 2;
        out.push(
          <g key={key} className="fig-net">
            {item.faces.map(([fx, fy], i) => <rect key={i} x={X(fx)} y={Y(fy)} width={size * u} height={size * u} />)}
          </g>,
        );
        break;
      }
    }
  });

  const gridLines: ReactNode[] = [];
  if (node.grid) {
    for (let x = Math.ceil(x0); x <= Math.floor(x1); x++) gridLines.push(<line key={"x" + x} x1={X(x)} x2={X(x)} y1={Y(y0)} y2={Y(y1)} />);
    for (let y = Math.ceil(y0); y <= Math.floor(y1); y++) gridLines.push(<line key={"y" + y} x1={X(x0)} x2={X(x1)} y1={Y(y)} y2={Y(y)} />);
  }

  // Anfangslage des Geodreiecks: lesbar (Spitze oben); beim Winkelzeichnen mit der Kante am festen Schenkel,
  // aber mit dem Nullpunkt bewusst neben dem Scheitel; beim Messen neben dem Scheitel des ersten Winkels
  const toolStart = (() => {
    if (node.angle) {
      const [vx, vy] = [X(node.angle.at[0]), Y(node.angle.at[1])];
      const base = Math.atan2(-(Y(node.angle.from[1]) - vy), X(node.angle.from[0]) - vx);
      return { x: vx + 1.5 * u * Math.cos(base), y: vy - 1.5 * u * Math.sin(base), rot: (-base * 180) / Math.PI + (node.angle.clockwise ? 180 : 0) };
    }
    const first = node.items.find((item): item is Extract<FigureItem, { k: "angle" }> => item.k === "angle");
    if (first) return { x: X(first.at[0]) + 2 * u, y: Y(first.at[1]) + 1.2 * u, rot: 0 };
    return undefined;
  })();
  const geoRimOnly = !!node.angle || constructing;
  return (
    <div className="ct-figure" ref={ref}>
      {constructing && <ConstructChips state={construct} />}
      {node.tool && (
        <div className="fig-tools">
          <button type="button" className={"tool-toggle" + (toolOn ? " on" : "")} aria-pressed={toolOn} onClick={() => setToolOn(!toolOn)} data-keep-enter>
            <TriangleRight size={20} aria-hidden="true" /> Geodreieck
          </button>
          {toolOn && (
            <button type="button" className="tool-toggle" onClick={() => setToolKey(toolKey + 1)} data-keep-enter>
              <RotateCcw size={20} aria-hidden="true" /> Zurücksetzen
            </button>
          )}
        </div>
      )}
      {node.tool && toolOn && (
        <p className="fig-tool-hint">
          <b>Verschieben:</b> {geoRimOnly ? "am Rand des Geodreiecks ziehen" : "am Geodreieck ziehen"}. <b>Drehen:</b> am runden Griff ziehen.
        </p>
      )}
      <svg
        ref={svgRef}
        className={"ct-svg fig" + (interactive ? " is-interactive" : "") + (toolOn ? " tool-on" : "") + (node.items.some((item) => item.k === "solid") ? " has-solid" : "")}
        viewBox={`0 0 ${VW} ${VH}`}
        width={VW}
        height={VH}
        style={{ maxWidth: `min(100%, ${VW}px)` }}
        role={interactive ? "group" : "img"}
        aria-label={constructing && construct.editable ? "Zeichnung: Mittelpunkt antippen und Radius aufziehen bzw. Punkt setzen. Pfeiltasten verschieben, Plus und Minus ändern den Radius." : "Zeichnung"}
        tabIndex={constructing && construct.editable ? 0 : undefined}
        data-gap={constructing ? (construct.current?.kind === "circle" ? construct.circleViews[construct.current.index] : construct.pointViews[construct.current?.index ?? 0])?.index : undefined}
        {...(constructing ? construct.handlers : {})}
      >
        {node.items.some((item) => item.k === "polygon" && item.hatch) && (
          <defs>
            {["ink", "accent", "coral", "muted", "g1", "g2", "g3", "aux", "mark"].map((color) => (
              <pattern key={color} id={`${hatchId}-${color}`} className={"hatch-" + color} patternUnits="userSpaceOnUse" width={9} height={9} patternTransform="rotate(45)">
                <line x1={0} y1={0} x2={0} y2={9} />
              </pattern>
            ))}
          </defs>
        )}
        {node.grid && <g className="fig-grid">{gridLines}</g>}
        {out}
        <g className="fig-labels">{labels}</g>
        {node.angle && <AngleLayer gap={node.angle} toPx={(p) => [X(p[0]), Y(p[1])]} u={u} svgRef={svgRef} VW={VW} VH={VH} bounds={[X(0), Y(0), X(node.width), Y(node.height)]} />}
        {constructing && <ConstructLayer state={construct} geo={constructGeo} />}
        {node.tool && toolOn && <Geodreieck key={toolKey} svgRef={svgRef} VW={VW} VH={VH} u={u} start={toolStart} rimOnly={geoRimOnly} />}
      </svg>
      {constructing && <ConstructNote state={construct} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Kästchenpapier: gefärbte Kästchen (vorgegeben), Umrisse; ShadeGap = das Kind färbt Kästchen durch Tippen/Streichen.

type ShadeInput = Extract<GapInput, { kind: "shade" }>;
const cellKey = (x: number, y: number) => x + "," + y;
const DUMMY_SHADE: ShadeGap = { gap: "shade", answer: 0, cells: [] };

/** Lösung zum Zeigen: möglichst die eigenen (erlaubten) Kästchen behalten, fehlende auffüllen */
function shadeSolution(gap: ShadeGap, own: readonly Pt[]): Set<string> {
  if (gap.exact) return new Set(gap.exact.map(([x, y]) => cellKey(x, y)));
  const allowed = new Set(gap.cells.map(([x, y]) => cellKey(x, y)));
  const keep = own.map(([x, y]) => cellKey(x, y)).filter((key) => allowed.has(key)).slice(0, gap.answer);
  const result = new Set(keep);
  for (const [x, y] of gap.cells) {
    if (result.size >= gap.answer) break;
    result.add(cellKey(x, y));
  }
  return result;
}

export function GridView({ node }: { node: GridNode }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const view = useGap(node.shade ?? DUMMY_SHADE, { kind: "shade", cells: [] } as ShadeInput);
  const shade = node.shade;
  const place = node.place ?? [];
  const editable = !!shade && view.editable && place.length === 0;
  // Punkte/Linien mit Namen brauchen etwas Rand
  const pad = place.length || node.points?.length || node.lines?.length ? 18 : 6;
  const avail = Math.min(measured, FIG_MAX_W);
  const u = Math.floor(clamp((avail - 2 * pad) / node.cols, 20, 48));
  const VW = node.cols * u + 2 * pad;
  const VH = node.rows * u + 2 * pad;
  const snap = node.snap ?? 1;
  const toPx = (p: Pt): [number, number] => [pad + p[0] * u, pad + p[1] * u];
  const placeState = usePlace(place, {
    toPx,
    fromPx: ([px, py]) => [clamp(Math.round((px - pad) / u / snap) * snap, 0, node.cols), clamp(Math.round((py - pad) / u / snap) * snap, 0, node.rows)],
    step: ([x, y], key) => {
      const moves: Record<string, Pt> = { ArrowLeft: [-snap, 0], ArrowRight: [snap, 0], ArrowUp: [0, -snap], ArrowDown: [0, snap] };
      const move = moves[key];
      return move ? [clamp(x + move[0], 0, node.cols), clamp(y + move[1], 0, node.rows)] : null;
    },
    start: [Math.floor(node.cols / 2), Math.floor(node.rows / 2)],
    VW,
    VH,
  });
  const placing = placeState.editable;
  const svgRef = placeState.svgRef;
  const drag = useRef<{ paint: boolean; cells: Map<string, Pt> } | null>(null);
  const [cursor, setCursor] = useState<Pt | null>(null);
  const [focused, setFocused] = useState(false);

  const allowed = new Set((shade?.cells ?? []).map(([x, y]) => cellKey(x, y)));
  const filled = new Set((node.filled ?? []).map(([x, y]) => cellKey(x, y)));
  const own = shade ? view.input.cells : [];
  const ownSet = new Set(own.map(([x, y]) => cellKey(x, y)));
  const showSolution = !!shade && view.mode === "solution" && !view.ownCorrect;
  const solution = showSolution ? shadeSolution(shade, own) : null;
  const okState = !!shade && (view.mode === "done" || (view.mode === "solution" && view.ownCorrect));

  const cellAt = (event: PointerEvent<SVGSVGElement>): Pt | null => {
    const at = svgPoint(svgRef.current, event.clientX, event.clientY, VW, VH);
    if (!at) return null;
    const x = Math.floor((at[0] - pad) / u);
    const y = Math.floor((at[1] - pad) / u);
    return x >= 0 && y >= 0 && x < node.cols && y < node.rows ? [x, y] : null;
  };
  const commit = (cells: Map<string, Pt>) => view.set({ kind: "shade", cells: [...cells.values()] });
  const toggle = (cell: Pt) => {
    const key = cellKey(cell[0], cell[1]);
    if (!allowed.has(key)) return;
    const next = new Map(own.map((p) => [cellKey(p[0], p[1]), p] as [string, Pt]));
    if (next.has(key)) next.delete(key); else next.set(key, cell);
    commit(next);
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (!editable) return;
    const cell = cellAt(event);
    if (!cell) return;
    event.preventDefault();
    const key = cellKey(cell[0], cell[1]);
    if (!allowed.has(key)) return;
    const cells = new Map(own.map((p) => [cellKey(p[0], p[1]), p] as [string, Pt]));
    // erstes Kästchen entscheidet: färben oder entfärben – beim Streichen gilt das für alle weiteren
    const paint = !cells.has(key);
    if (paint) cells.set(key, cell); else cells.delete(key);
    drag.current = { paint, cells };
    try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* ohne Capture weiter */ }
    setCursor(cell);
    commit(cells);
  };
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const state = drag.current;
    if (!state || !editable) return;
    const cell = cellAt(event);
    if (!cell) return;
    const key = cellKey(cell[0], cell[1]);
    if (!allowed.has(key) || state.cells.has(key) === state.paint) return;
    if (state.paint) state.cells.set(key, cell); else state.cells.delete(key);
    commit(new Map(state.cells));
  };
  const endDrag = () => { drag.current = null; };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!editable) return;
    const [cx, cy] = cursor ?? shade!.cells[0] ?? [0, 0];
    const moves: Record<string, Pt> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (moves[event.key]) {
      event.preventDefault();
      setCursor([clamp(cx + moves[event.key][0], 0, node.cols - 1), clamp(cy + moves[event.key][1], 0, node.rows - 1)]);
    } else if (event.key === " ") {
      event.preventDefault();
      toggle([cx, cy]);
      setCursor([cx, cy]);
    }
  };

  const cells: ReactNode[] = [];
  for (let y = 0; y < node.rows; y++) {
    for (let x = 0; x < node.cols; x++) {
      const key = cellKey(x, y);
      const cls = ["gc"];
      if (filled.has(key)) cls.push("given");
      if (shade) cls.push(allowed.has(key) ? "open" : "locked");
      if (solution) {
        if (solution.has(key)) cls.push("sol");
        else if (ownSet.has(key)) cls.push("own-wrong");
      } else if (ownSet.has(key)) cls.push(okState ? "on ok" : "on");
      cells.push(<rect key={key} className={cls.join(" ")} x={pad + x * u} y={pad + y * u} width={u} height={u} />);
      if (solution && ownSet.has(key) && !solution.has(key)) {
        const x0 = pad + x * u + u * 0.25, y0 = pad + y * u + u * 0.25, s = u * 0.5;
        cells.push(<path key={key + "x"} className="gc-cross" d={`M ${x0} ${y0} l ${s} ${s} M ${x0 + s} ${y0} l ${-s} ${s}`} />);
      }
    }
  }

  const frame = "ct-gridpaper" + (shade ? (okState ? " is-ok" : showSolution ? " is-solution" : view.mark === "error" ? " is-error" : "") : "") + (editable || placing ? " is-editable" : "");
  const pointerHandlers = place.length
    ? placeState.handlers
    : { onPointerDown, onPointerMove, onPointerUp: endDrag, onPointerCancel: endDrag, onLostPointerCapture: endDrag, onKeyDown };
  const { onKeyDown: keyHandler, ...pointer } = pointerHandlers;
  return (
    <figure className={frame} ref={ref}>
      <ErrorFlag show={!!shade && view.mark === "error" && view.mode === "edit"} ok={!!shade && okFlag(view)} className="corner" />
      <PlaceChips place={place} state={placeState} />
      <div className="ct-scroll">
        <svg
          ref={svgRef}
          className="ct-svg gridpaper"
          viewBox={`0 0 ${VW} ${VH}`}
          width={VW}
          height={VH}
          style={{ maxWidth: VW }}
          role={shade || place.length ? "group" : "img"}
          aria-label={place.length
            ? (placing ? `Kästchenpapier: Tippe auf einen Gitterpunkt, um Punkt ${place[placeState.selected]?.label ?? ""} zu setzen. Pfeiltasten verschieben.` : "Kästchenpapier mit Punkten")
            : shade ? (editable ? "Kästchenpapier: Tippe Kästchen an oder streiche darüber, um sie zu färben. Nochmal tippen entfärbt." : "Kästchenpapier mit gefärbten Kästchen") : "Kästchenpapier"}
          tabIndex={editable || placing ? 0 : -1}
          data-gap={place.length ? placeState.views[placeState.selected]?.index : shade ? view.index : undefined}
          {...pointer}
          onKeyDown={keyHandler}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        >
          <g className="gc-cells">{cells}</g>
          {(node.polygons ?? []).map((poly, index) => {
            const c = centroid(poly.points);
            return (
              <g key={index}>
                <polygon className="gc-poly" points={poly.points.map(([x, y]) => `${pad + x * u},${pad + y * u}`).join(" ")} />
                {poly.label && <text className="gc-label" x={pad + c[0] * u} y={pad + c[1] * u} textAnchor="middle" dominantBaseline="central">{svgName(poly.label)}</text>}
              </g>
            );
          })}
          {(node.lines ?? []).map((item, index) => {
            const [a, b] = extendLine(item.from, item.to, item.extend, node.cols, node.rows, 0.4);
            const [ax, ay] = toPx(a);
            const [bx, by] = toPx(b);
            const cls = "gc-line" + colorClass(item.color) + (item.dashed ? " dashed" : "");
            return (
              <g key={"ln" + index}>
                <line className={cls} x1={ax} y1={ay} x2={bx} y2={by} />
                {item.label && <text className="gc-label line" x={bx + (bx >= VW - pad - 1 ? -8 : 8)} y={by + (by <= pad + 1 ? 14 : -8)} textAnchor={bx >= VW - pad - 1 ? "end" : "start"}>{svgName(item.label)}</text>}
              </g>
            );
          })}
          {(node.points ?? []).map((item, index) => {
            const [x, y] = toPx(item.at);
            return (
              <g key={"pt" + index} className="gc-point">
                {item.center
                  ? <><circle className="gc-center" cx={x} cy={y} r={7} /><circle className="gc-center-dot" cx={x} cy={y} r={2.5} /></>
                  : <path className="coord-cross" d={`M ${x - 7} ${y - 7} L ${x + 7} ${y + 7} M ${x + 7} ${y - 7} L ${x - 7} ${y + 7}`} />}
                {item.label && <text className="coord-label" x={x + 9} y={y - 12}>{svgName(item.label)}</text>}
              </g>
            );
          })}
          {place.length > 0 && <PlaceLayer place={place} state={placeState} toPx={toPx} connect={node.connect} />}
          {editable && focused && cursor && <rect className="gc-cursor" x={pad + cursor[0] * u + 2} y={pad + cursor[1] * u + 2} width={u - 4} height={u - 4} rx={3} />}
        </svg>
      </div>
      <PlaceNote place={place} state={placeState} />
      {node.caption && <figcaption className="ct-caption">{node.caption}</figcaption>}
    </figure>
  );
}
