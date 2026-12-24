// Beschriftung in SVG-Figuren: Vektoren als Buchstabe mit Pfeil darüber (kleines Polygon), alles andere als gewöhnlicher Text.
import type { SVGProps } from "react";
import { parseVecLabel } from "./vecLabelParse";
import { nameGlyphs } from "./mathName";
import { SvgUnitText } from "./svgUnit";

interface Props extends Omit<SVGProps<SVGTextElement>, "children" | "x" | "y" | "ref"> {
  text: string;
  x: number;
  y: number;
  /** Schriftgröße in Pixeln des Bildes (Standard 16) */
  size?: number;
}

/** Pfeil über der Buchstabenbreite w, Mitte bei (cx, cy): Schaft und Spitze als ein Polygon */
function arrowPoly(cx: number, cy: number, w: number, size: number): string {
  const half = Math.max(w / 2, size * 0.32), t = size * 0.055, hd = size * 0.2, hh = size * 0.15;
  const x0 = cx - half, x1 = cx + half;
  return [[x0, cy - t], [x1 - hd, cy - t], [x1 - hd, cy - hh], [x1 + size * 0.04, cy], [x1 - hd, cy + hh], [x1 - hd, cy + t], [x0, cy + t]].map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
}

export function SvgLabel({ text, x, y, size = 16, textAnchor = "middle", dominantBaseline = "central", className, ...rest }: Props) {
  const v = parseVecLabel(text);
  if (!v) return <SvgUnitText className={className} x={x} y={y} size={size} textAnchor={textAnchor} dominantBaseline={dominantBaseline} {...rest} text={text} />;
  const wBase = v.base.length * size * 0.62, wSub = v.sub ? size * 0.5 : 0, wAll = wBase + wSub;
  const left = textAnchor === "start" ? x : textAnchor === "end" ? x - wAll : x - wAll / 2;
  return (
    <g role="img" aria-label={`Vektor ${v.base}${v.sub}`}>
      <text className={className} x={left} y={y} textAnchor="start" dominantBaseline={dominantBaseline} {...rest}>
        <tspan className="mm-name">{nameGlyphs(v.base)}</tspan>{v.sub && <tspan fontSize={size * 0.7} dy={size * 0.22}>{v.sub}</tspan>}
      </text>
      <polygon className={className} points={arrowPoly(left + wBase / 2, y - size * 0.55, wBase, size)} style={{ stroke: "var(--surface)", strokeWidth: 3, paintOrder: "stroke" }} />
    </g>
  );
}
