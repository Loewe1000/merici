// <text> für Beschriftungen in SVG-Diagrammen, die Einheiten mit Nenner als echten Bruch zeichnet (Zähler, Bruchstrich, Nenner).
// Ohne Bruch (und ohne LaTeX) ist es genau das bisherige <text> mit svgName. Die Breiten werden am gezeichneten Text gemessen.
import { useLayoutEffect, useMemo, useRef, useState, type SVGProps } from "react";
import { parseUnitLabel, type LabelAtom } from "../../content/unitLabel";
import { nameGlyphs, svgName } from "./mathName";
import "./svgUnit.css";

type Props = Omit<SVGProps<SVGTextElement>, "children" | "x" | "y" | "ref"> & {
  text: string;
  x: number;
  y: number;
  /** ungefähre Schriftgröße in Bildeinheiten (bis gemessen ist) */
  size?: number;
};

const atomViews = (atoms: readonly LabelAtom[]) => atoms.map((atom, i) => atom.sub
  ? <tspan key={i} fontSize="72%" baselineShift="sub">{atom.text}</tspan>
  : atom.name ? <tspan key={i} className="mm-name">{nameGlyphs(atom.text)}</tspan> : atom.text);

export function SvgUnitText({ text, x, y, size = 16, textAnchor, dominantBaseline, className, style, ...rest }: Props) {
  const parsed = useMemo(() => parseUnitLabel(text), [text]);
  const root = useRef<SVGGElement>(null);
  const [measured, setMeasured] = useState<{ key: string; fs: number; widths: number[] } | null>(null);

  useLayoutEffect(() => {
    const g = root.current;
    if (!g || !parsed) return;
    const measure = () => {
      const probe = g.querySelector<SVGTextElement>("text[data-probe]");
      if (!probe) return;
      const fs = parseFloat(getComputedStyle(probe).fontSize) || size;
      const widths = [...g.querySelectorAll<SVGTextElement>("text[data-m]")].map((el) => el.getComputedTextLength?.() ?? 0);
      if (widths.some((w) => !w)) return; // unsichtbar: Schätzung behalten
      const key = `${text}|${fs}|${widths.map((w) => w.toFixed(1)).join(",")}`;
      setMeasured((old) => (old?.key === key ? old : { key, fs, widths }));
    };
    measure();
    document.fonts?.ready.then(measure).catch(() => undefined);
  });

  if (!parsed) {
    return <text className={className} style={style} x={x} y={y} textAnchor={textAnchor} dominantBaseline={dominantBaseline} {...rest}>{svgName(text)}</text>;
  }
  const fs = measured?.fs ?? size;
  const small = fs * 0.88;
  // Breiten in der Reihenfolge der gemessenen Texte: Textstück = 1 Wert, Bruch = Zähler und Nenner
  let k = 0;
  const widthOf = (estimate: number) => measured?.widths[k++] ?? estimate;
  const boxes = parsed.parts.map((part) => {
    if (part.kind === "text") return { part, w: widthOf(part.atoms.reduce((n, a) => n + a.text.length, 0) * fs * 0.55), num: 0 };
    const num = widthOf(part.num.length * small * 0.6), den = widthOf(part.den.length * small * 0.6);
    return { part, w: Math.max(num, den) + fs * 0.36, num };
  });
  const total = boxes.reduce((sum, box) => sum + box.w, 0);
  let at = textAnchor === "middle" ? x - total / 2 : textAnchor === "end" ? x - total : x;
  const base = dominantBaseline === "central" || dominantBaseline === "middle" ? y + fs * 0.34 : y;
  const barY = base - fs * 0.34;
  const fracStyle = { ...style, fontSize: `${small}px`, fontStyle: "normal" as const };
  const views = boxes.map(({ part, w }, i) => {
    const left = at;
    at += w;
    if (part.kind === "text") {
      return <text key={i} data-m="" {...rest} className={className} style={{ ...style, whiteSpace: "pre" }} x={left} y={base} textAnchor="start">{atomViews(part.atoms)}</text>;
    }
    const mid = left + w / 2;
    return (
      <g key={i}>
        <rect className={"unit-bar " + (className ?? "")} style={style} fill={rest.fill} x={left + fs * 0.08} y={barY - fs * 0.055} width={Math.max(0, w - fs * 0.16)} height={fs * 0.11} />
        <text data-m="" {...rest} className={className} style={fracStyle} x={mid} y={barY - fs * 0.24} textAnchor="middle">{part.num}</text>
        <text data-m="" {...rest} className={className} style={fracStyle} x={mid} y={barY + fs * 0.8} textAnchor="middle">{part.den}</text>
      </g>
    );
  });
  return (
    <g ref={root} className="unit-label" role="img" aria-label={parsed.spoken}>
      <text data-probe="" className={className} style={style} aria-hidden="true" />
      {views}
    </g>
  );
}
