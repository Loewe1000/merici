// Räumliches Koordinatensystem im Schrägbild (nur Anzeige): Achsen, Punkte, Strecken, Vektorpfeile, Geradenstücke, Ebenenstücke.
// Layout und Beschriftung: coord3Layout.ts (reines Modul). Farben über CSS-Variablen (hell/dunkel).
import { useMemo } from "react";
import { svgName } from "./mathName";
import type { Content } from "../../content/types";
import { arrowHeadPath } from "./arrow";
import { coord3Layout, hasExtras, type C3Layout } from "./coord3Layout";
import { projSchrag, type SvgModel } from "../../content/solid3proj";
import { Coord3Gl, coord3Extras, S3Shapes, useBigSize } from "./solid3";
import { SvgLabel } from "./vecLabel";
import { parseVecLabel } from "./vecLabelParse";
import { useWidth } from "./geometry";

type Node3 = Extract<Content, { t: "coord3" }>;
const MAX_W = 560;

const pts = (list: [number, number][]) => list.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");

export function Coord3View({ node, big }: { node: Node3; big?: boolean }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const [bigRef, bigW, bigH] = useBigSize();
  const lay = useMemo(() => (big ? coord3Layout(node, bigW, bigH, 120) : coord3Layout(node, Math.min(measured, MAX_W))), [node, measured, big, bigW, bigH]);
  // Körper, Schnitte, rechte Winkel … (Space3Extra) kommen in dasselbe Schrägbild
  const extra = useMemo(() => (hasExtras(node) ? coord3Extras(node, lay, projSchrag(node.depth, node.angle)) : null), [node, lay]);
  const svg = <Coord3Svg lay={lay} extra={extra} />;
  // rotatable: zusätzlich drehbare 3D-Ansicht (three.js, nur bei Bedarf geladen); die Zeichnung bleibt Fallback
  return <div className="ct-coord3" ref={(el) => { (ref as { current: HTMLDivElement | null }).current = el; (bigRef as { current: HTMLDivElement | null }).current = el; }}>{node.rotatable ? <Coord3Gl node={node} W={Math.round(lay.VW)} H={Math.round(lay.VH)} vx={lay.vx} vy={lay.vy}>{svg}</Coord3Gl> : svg}</div>;
}

/** Die Zeichnung zu einem fertigen Layout (auch für SVG-Export/Selbsttest mit fester Breite) */
export function Coord3Svg({ lay, extra }: { lay: C3Layout; extra?: SvgModel | null }) {
  const f = (n: number) => n.toFixed(1);
  return (
      <svg className="ct-svg coord3" viewBox={`${f(lay.vx)} ${f(lay.vy)} ${f(lay.VW)} ${f(lay.VH)}`} width={Math.round(lay.VW)} height={Math.round(lay.VH)} style={{ maxWidth: "100%" }} role="img" aria-label="Räumliches Koordinatensystem im Schrägbild">
        {lay.planes.map((pl) => <polygon key={pl.key} className={pl.cls} points={pts(pl.pts)} />)}
        {extra && <S3Shapes model={extra} />}
        {lay.grid.map((g) => <line key={g.key} className="c3-grid" x1={f(g.a[0])} y1={f(g.a[1])} x2={f(g.b[0])} y2={f(g.b[1])} />)}
        {lay.guides.map((g) => <line key={g.key} className="c3-guide" x1={f(g.a[0])} y1={f(g.a[1])} x2={f(g.b[0])} y2={f(g.b[1])} />)}
        {lay.axes.map((a) => (
          <g key={a.key}>
            <line className={a.cls} x1={f(a.a[0])} y1={f(a.a[1])} x2={f(a.b[0])} y2={f(a.b[1])} />
            {a.arrow && <path className={"c3-axis-arrow" + (a.hid ? " hid" : "")} d={arrowHeadPath(a.arrowFrom ?? a.a, a.b, 12, 5)} />}
          </g>
        ))}
        {lay.ticks.map((t) => <line key={t.key} className="c3-tick" x1={f(t.a[0])} y1={f(t.a[1])} x2={f(t.b[0])} y2={f(t.b[1])} />)}
        {lay.lines.map((l) => (
          <g key={l.key} className={l.cls}>
            <line x1={f(l.a[0])} y1={f(l.a[1])} x2={f(l.b[0])} y2={f(l.b[1])} />
            {l.arrow && <path className="c3-arrowhead" d={arrowHeadPath(l.arrowFrom ?? l.a, l.b, 13, 5.5)} />}
          </g>
        ))}
        {lay.dots.map((d) => <circle key={d.key} className={d.cls + (d.hollow ? " hollow" : "")} cx={f(d.at[0])} cy={f(d.at[1])} r={4.6} />)}
        {lay.labels.map((l) => (
          parseVecLabel(l.text)
            ? <SvgLabel key={l.key} className={l.cls + (l.color ? " " + l.color : "")} x={l.x} y={l.y} size={17} text={l.text} />
            : <text key={l.key} className={l.cls + (l.color ? " " + l.color : "")} x={f(l.x)} y={f(l.y)} textAnchor="middle" dominantBaseline="central">
              {svgName(l.text)}{l.sub && <tspan className="c3-sub" dy="5">{l.sub}</tspan>}
            </text>
        ))}
      </svg>
  );
}
