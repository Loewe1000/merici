// Sachskizze (t:"sketch"): schematisches Bild zu einer Sachaufgabe – reines SVG, nur Anzeige (kein Eingabeverhalten).
// Lage und Beschriftungen berechnet sketchLayout.ts; Piktogramme stehen in sketchIcons.ts. Farben aus den Variablen der App
// (hell/dunkel); Skalierung: für die gemessene Breite angelegt (Schrift bleibt lesbar), in Bildkarten für die Kartenbreite.
import { useId, useLayoutEffect, useState, type ReactNode } from "react";
import type { Pt, SketchContent, SketchFill } from "../../content/types";
import { SCALE_PIC_NAMES, isScalePic, scalePicSrc } from "../../content/scalePics";
import { curvePoints, describeSketch, vesselOutline } from "../../content/sketch";
import { arrowHeadPath } from "./arrow";
import { useWidth } from "./geometry";
import { wedgePath } from "./tools";
import "./sketch.css";
import { ICONS, type IconShape, type IconTone } from "./sketchIcons";
import { SK_FONT, SK_MIN_FONT, angleArcGeometry, arcPx, dimGeometry, housePoints, hatchedAreas, insidePoly, labelRects, sketchAvail, sketchFrame, sketchLabels, sketchParts, type SketchFrame } from "./sketchLayout";
import { SvgUnitText } from "./svgUnit";

type SketchNode = SketchContent;

const cls = (base: string, ...more: (string | false | undefined)[]) => [base, ...more.filter(Boolean)].join(" ");
const num = (n: number) => n.toFixed(1);
const pts = (points: readonly [number, number][]) => points.map((p) => `${num(p[0])},${num(p[1])}`).join(" ");
/** Standard-Töne der Schichten im Gefäß (vessel.layers) */
const LAYER_TONES = ["g1", "g2", "g3", "water"] as const;
const fillTone = (fill: SketchFill | undefined): string | null => (fill === undefined || fill === false ? null : fill === true ? "accent" : fill);
const finite = (p: readonly number[]) => p.every(Number.isFinite);

/** Pfeilspitzen-Größe der Skizze */
const HEAD = { len: 12, wid: 4.8 };

export function SketchView({ node }: { node: SketchNode }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const uid = "sk" + useId().replace(/[^a-zA-Z0-9]/g, "");
  // in Auswahl-/Zuordnungskarten für die Kartenbreite anlegen (Schrift ≈ SK_MIN_FONT groß), sonst für die gemessene Breite
  const [cardW, setCardW] = useState(0);
  const [inCard, setInCard] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    const card = !!el?.closest(".choice-card, .match-card");
    setInCard(card);
    if (!card || !el) return;
    const update = () => setCardW(el.clientWidth);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  const avail = inCard && cardW > 0 ? Math.max(120, (cardW * SK_FONT) / SK_MIN_FONT) : sketchAvail(node, measured);
  const f = sketchFrame(node, avail);
  const { labels } = sketchLabels(node, f);
  // Beschriftungen auf Schraffur: Hintergrundfläche in Kartenfarbe (der Schrift-Halo allein lässt Linien durch die Buchstaben)
  const hatched = hatchedAreas(node, f);
  const labelBg = hatched.length ? labelRects(labels).filter((r) => {
    const corners: [number, number][] = [[(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], [r.x0, r.y0], [r.x1, r.y0], [r.x0, r.y1], [r.x1, r.y1]];
    return corners.some((c) => hatched.some((poly) => insidePoly(c, poly)));
  }) : [];
  const P = (p: Pt): [number, number] => [f.X(p[0]), f.Y(p[1])];

  const back: ReactNode[] = [];
  const front: ReactNode[] = [];
  const hatchTones = new Set<string>();
  const hatchUrl = (tone: string) => { hatchTones.add(tone); return `url(#${uid}-${tone})`; };
  /** Fläche und/oder Schraffur unter einer Kontur (points in px) */
  const areaOf = (key: string, d: { points: [number, number][]; fill?: SketchFill; hatch?: SketchFill }, closed = true): ReactNode[] => {
    const out: ReactNode[] = [];
    const fill = fillTone(d.fill), hatch = fillTone(d.hatch);
    const Tag = closed ? "polygon" : "polyline";
    if (fill) out.push(<Tag key={key + "f"} className={"sk-fill " + fill} points={pts(d.points)} />);
    if (hatch) out.push(<Tag key={key + "h"} className="sk-hatch-area" points={pts(d.points)} fill={hatchUrl(hatch)} />);
    return out;
  };
  const arrowAt = (key: string, from: [number, number], tip: [number, number], color?: string, scale = 1) => <path key={key} className={cls("sk-arrow", color)} d={arrowHeadPath(from, tip, HEAD.len * scale, HEAD.wid * scale)} />;
  /** Linienende bis zur Basis der Pfeilspitze zurücknehmen – sonst schaut die (dicke, runde) Linie über die Spitze hinaus */
  const backOff = (from: [number, number], tip: [number, number], len: number): [number, number] => {
    const dx = tip[0] - from[0], dy = tip[1] - from[1], d = Math.hypot(dx, dy);
    if (d < 1e-6) return tip;
    const l = Math.min(len, d * 0.6) * 0.7;
    return [tip[0] - (dx / d) * l, tip[1] - (dy / d) * l];
  };

  sketchParts(node).forEach((item, k) => {
    const key = "i" + k;
    switch (item.k) {
      case "line": {
        if (!finite(item.from) || !finite(item.to)) break;
        const a = P(item.from), b = P(item.to);
        // dicke Pfeile: größere Spitze
        const head = item.thick ? 1.35 : 1;
        const b2 = item.arrow ? backOff(a, b, HEAD.len * head) : b, a2 = item.arrow === "both" ? backOff(b, a, HEAD.len * head) : a;
        front.push(<line key={key} className={cls("sk-line", item.color, item.dashed && "dashed", item.thick && "thick")} x1={a2[0]} y1={a2[1]} x2={b2[0]} y2={b2[1]} />);
        if (item.arrow) front.push(arrowAt(key + "a", a, b, item.color, head));
        if (item.arrow === "both") front.push(arrowAt(key + "b", b, a, item.color, head));
        if (item.ticks) {
          const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
          const d = Array.from({ length: item.ticks }, (_, i) => { const off = (i - (item.ticks! - 1) / 2) * 6, tx = (a[0] + b[0]) / 2 + ux * off, ty = (a[1] + b[1]) / 2 + uy * off; return `M ${num(tx - uy * 7)} ${num(ty + ux * 7)} L ${num(tx + uy * 7)} ${num(ty - ux * 7)}`; }).join(" ");
          front.push(<path key={key + "t"} className="sk-tick" d={d} />);
        }
        break;
      }
      case "poly": {
        const px = item.points.filter(finite).map(P);
        if (px.length < 2) break;
        front.push(...areaOf(key, { points: px, fill: item.fill, hatch: item.hatch }, !item.open));
        front.push(item.open
          ? <polyline key={key} className={cls("sk-line", item.color, item.dashed && "dashed")} points={pts(px)} />
          : <polygon key={key} className={cls("sk-line", "sk-nofill", item.color, item.dashed && "dashed")} points={pts(px)} />);
        break;
      }
      case "rect": {
        const px = ([[item.at[0], item.at[1]], [item.at[0] + item.w, item.at[1]], [item.at[0] + item.w, item.at[1] + item.h], [item.at[0], item.at[1] + item.h]] as Pt[]).map(P);
        front.push(...areaOf(key, { points: px, fill: item.fill, hatch: item.hatch }));
        front.push(<polygon key={key} className={cls("sk-line", "sk-nofill", item.color, item.dashed && "dashed")} points={pts(px)} />);
        break;
      }
      case "circle": {
        const c = P(item.center), R = item.r * f.u;
        const fill = fillTone(item.fill), hatch = fillTone(item.hatch);
        if (fill) front.push(<circle key={key + "f"} className={"sk-fill " + fill} cx={c[0]} cy={c[1]} r={R} />);
        if (hatch) front.push(<circle key={key + "h"} className="sk-hatch-area" cx={c[0]} cy={c[1]} r={R} fill={hatchUrl(hatch)} />);
        front.push(<circle key={key} className={cls("sk-line", "sk-nofill", item.color, item.dashed && "dashed")} cx={c[0]} cy={c[1]} r={R} />);
        if (item.radius) {
          const a = ((item.radius.angle ?? 0) * Math.PI) / 180;
          front.push(<line key={key + "r"} className="sk-line" x1={c[0]} y1={c[1]} x2={c[0] + Math.cos(a) * R} y2={c[1] - Math.sin(a) * R} />);
        }
        if (item.dot || item.radius) front.push(<circle key={key + "d"} className="sk-dot" cx={c[0]} cy={c[1]} r={3.6} />);
        break;
      }
      case "sector": {
        const sweep = (((item.to - item.from) % 360) + 360) % 360 || 360, c = P(item.center), R = item.r * f.u;
        const fill = fillTone(item.fill), hatch = fillTone(item.hatch), d = wedgePath(c, R, item.from, sweep);
        if (fill) back.push(<path key={key + "f"} className={"sk-fill " + fill} d={d} />);
        if (hatch) back.push(<path key={key + "h"} className="sk-hatch-area" d={d} fill={hatchUrl(hatch)} />);
        front.push(<path key={key} className={cls("sk-line", "sk-nofill", item.color, item.dashed && "dashed")} d={d} />);
        break;
      }
      case "arc": {
        const sweep = (((item.to - item.from) % 360) + 360) % 360 || 360;
        const line = arcPx(P(item.center), item.r * f.u, item.from, sweep, Math.max(12, Math.ceil(sweep / 6)));
        front.push(<polyline key={key} className={cls("sk-line", item.color, item.dashed && "dashed", item.thick && "thick")} points={pts(line)} />);
        if (item.arrow === "start" && line.length > 2) front.push(arrowAt(key + "a", line[2], line[0], item.color));
        else if (item.arrow && line.length > 2) front.push(arrowAt(key + "a", line[line.length - 3], line[line.length - 1], item.color));
        break;
      }
      case "curve": {
        const pu = curvePoints(item, node.width).filter(finite);
        if (pu.length < 2) break;
        const line = pu.map(P);
        if (item.fillTo !== undefined || item.fill || item.hatch) {
          const base = item.fillTo ?? f.y0;
          const poly: [number, number][] = [...line, P([pu[pu.length - 1][0], base]), P([pu[0][0], base])];
          back.push(...areaOf(key, { points: poly, fill: item.fill ?? (item.fillTo !== undefined ? "muted" : undefined), hatch: item.hatch }));
        }
        front.push(<polyline key={key} className={cls("sk-line", item.color, item.dashed && "dashed", item.thick && "thick")} points={pts(line)} />);
        if (item.arrow && line.length > 3) front.push(arrowAt(key + "a", line[line.length - 4], line[line.length - 1], item.color));
        break;
      }
      case "ground": {
        if (!finite(item.from) || !finite(item.to)) break;
        const a = P(item.from), b = P(item.to);
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, tx = dx / len, ty = dy / len;
        // Seite der Schraffur (Bildschirm): unten/oben/links/rechts → Normale zu dieser Seite
        const want: [number, number] = { below: [0, 1], above: [0, -1], left: [-1, 0], right: [1, 0] }[item.side ?? "below"] as [number, number];
        let nx = ty, ny = -tx;
        if (nx * want[0] + ny * want[1] < 0) { nx = -nx; ny = -ny; }
        const d: string[] = [];
        for (let s = 4; s < len - 2; s += 9) { const x = a[0] + tx * s, y = a[1] + ty * s; d.push(`M ${num(x)} ${num(y)} L ${num(x + nx * 9 - tx * 7)} ${num(y + ny * 9 - ty * 7)}`); }
        back.push(<path key={key + "h"} className="sk-groundhatch" d={d.join(" ")} />);
        back.push(<line key={key} className="sk-line thick" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />);
        break;
      }
      case "level": {
        const y = f.Y(item.y);
        if (item.water) back.push(<rect key={key + "w"} className="sk-fill water" x={f.X(f.x0)} y={y} width={f.X(f.x1) - f.X(f.x0)} height={Math.max(0, f.Y(f.y0) - y)} />);
        back.push(<line key={key} className={cls("sk-line", item.color ?? "muted", (item.dashed ?? !item.water) && "dashed")} x1={f.X(f.x0)} y1={y} x2={f.X(f.x1)} y2={y} />);
        break;
      }
      case "dim": {
        if (!finite(item.from) || !finite(item.to)) break;
        const g = dimGeometry(item, f);
        g.ext.forEach((e, i) => front.push(<line key={key + "e" + i} className="sk-ext" x1={e[0][0]} y1={e[0][1]} x2={e[1][0]} y2={e[1][1]} />));
        front.push(<line key={key} className={cls("sk-dim", item.color, item.dashed && "dashed")} x1={g.a[0]} y1={g.a[1]} x2={g.b[0]} y2={g.b[1]} />);
        front.push(arrowAt(key + "b", g.a, g.b, item.color));
        if (!item.single) front.push(arrowAt(key + "a", g.b, g.a, item.color));
        break;
      }
      case "angle": {
        if (!finite(item.at) || !finite(item.a) || !finite(item.b)) break;
        const { V, start, sweep, r, da, db } = angleArcGeometry(item, f);
        if (item.right) {
          const s = Math.min(16, r * 0.7), ua: [number, number] = [Math.cos((da * Math.PI) / 180), -Math.sin((da * Math.PI) / 180)], ub: [number, number] = [Math.cos((db * Math.PI) / 180), -Math.sin((db * Math.PI) / 180)];
          front.push(<path key={key} className={cls("sk-right", item.color)} d={`M ${num(V[0] + ua[0] * s)} ${num(V[1] + ua[1] * s)} L ${num(V[0] + (ua[0] + ub[0]) * s)} ${num(V[1] + (ua[1] + ub[1]) * s)} L ${num(V[0] + ub[0] * s)} ${num(V[1] + ub[1] * s)}`} />);
        } else {
          front.push(<g key={key} className={cls("sk-angle", item.color)}><path className="sk-angle-fill" d={wedgePath(V, r, start, sweep)} /><path className="sk-angle-arc" d={wedgePath(V, r, start, sweep, false)} /></g>);
        }
        break;
      }
      case "axes": {
        const at = item.at ?? [0, 0];
        const O = P(at);
        if (item.x !== 0) { const e = P([at[0] + (item.x ?? 3), at[1]]); front.push(<line key={key + "x"} className="sk-axis" x1={O[0]} y1={O[1]} x2={e[0]} y2={e[1]} />, arrowAt(key + "xa", O, e)); }
        if (item.y !== 0) { const e = P([at[0], at[1] + (item.y ?? 3)]); front.push(<line key={key + "y"} className="sk-axis" x1={O[0]} y1={O[1]} x2={e[0]} y2={e[1]} />, arrowAt(key + "ya", O, e)); }
        break;
      }
      case "mark": {
        if (!finite(item.at)) break;
        const c = P(item.at);
        front.push(<circle key={key} className={cls("sk-dot", item.color, item.hollow && "hollow")} cx={c[0]} cy={c[1]} r={item.hollow ? 4.6 : 4.4} />);
        break;
      }
      case "text": break; // steht bei den Beschriftungen
      case "dots": {
        const d = item.points.map((p) => { const [x, y] = P(p); return `M ${num(x)} ${num(y)} h 0`; }).join(" ");
        front.push(<path key={key} className={cls("sk-line", item.color)} d={d} style={{ strokeWidth: 2 * (item.r ?? 0.05) * f.u + 2.6 }} />);
        break;
      }
      case "ladder": {
        const a = P(item.foot), b = P(item.top);
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, w = 5.5;
        front.push(<line key={key + "1"} className="sk-line" x1={a[0] + nx * w} y1={a[1] + ny * w} x2={b[0] + nx * w} y2={b[1] + ny * w} />, <line key={key + "2"} className="sk-line" x1={a[0] - nx * w} y1={a[1] - ny * w} x2={b[0] - nx * w} y2={b[1] - ny * w} />);
        const n = item.rungs ?? Math.max(3, Math.min(14, Math.round(len / 22)));
        const d = Array.from({ length: n }, (_, i) => { const t = (i + 1) / (n + 1), x = a[0] + dx * t, y = a[1] + dy * t; return `M ${num(x + nx * w)} ${num(y + ny * w)} L ${num(x - nx * w)} ${num(y - ny * w)}`; }).join(" ");
        front.push(<path key={key + "r"} className="sk-rung" d={d} />);
        break;
      }
      case "spring": {
        const a = P(item.from), b = P(item.to);
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
        const coils = item.coils ?? Math.max(4, Math.round(len / 16)), lead = Math.min(14, len * 0.15), amp = 9;
        const body = len - 2 * lead;
        const zig: [number, number][] = [a, [a[0] + ux * lead, a[1] + uy * lead]];
        for (let i = 0; i < coils * 2; i++) { const t = lead + (body * (i + 0.5)) / (coils * 2), s = i % 2 === 0 ? 1 : -1; zig.push([a[0] + ux * t + nx * amp * s, a[1] + uy * t + ny * amp * s]); }
        zig.push([b[0] - ux * lead, b[1] - uy * lead], b);
        front.push(<polyline key={key} className="sk-line" points={pts(zig)} />);
        break;
      }
      case "house": {
        const px = housePoints(item).map(P);
        front.push(...areaOf(key, { points: px, fill: item.fill }));
        front.push(<polygon key={key} className="sk-line sk-nofill" points={pts(px)} />);
        for (let i = 1; i < (item.floors ?? 1); i++) { const y = item.at[1] + (item.h * i) / item.floors!, a = P([item.at[0] - item.w / 2, y]), b = P([item.at[0] + item.w / 2, y]); front.push(<line key={key + "fl" + i} className="sk-line muted" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />); }
        if (item.windows) {
          // je Stockwerk zwei Fenster (ohne Stockwerke: zwei hohe Fenster), nie über eine Stockwerkslinie hinweg
          const n = item.floors ?? 1, fh = item.h / n;
          for (let fl = 0; fl < n; fl++) {
            for (const [i, x] of [item.at[0] - item.w * 0.22, item.at[0] + item.w * 0.22].entries()) {
              const a = P([x - item.w * 0.08, item.at[1] + fl * fh + fh * 0.3]), b = P([x + item.w * 0.08, item.at[1] + fl * fh + fh * 0.75]);
              front.push(<rect key={key + "w" + fl + "-" + i} className="sk-window" x={a[0]} y={b[1]} width={b[0] - a[0]} height={a[1] - b[1]} />);
            }
          }
        }
        break;
      }
      case "vessel": {
        const o = vesselOutline(item);
        if (o.water) back.push(<polygon key={key + "w"} className="sk-fill water" points={pts(o.water.map(P))} />);
        // Schichten (layers): Fläche je Schicht in ihrer Rolle (Standard g1, g2, g3, water), Trennlinie an jeder Oberkante
        (o.layers ?? []).forEach((band, i) => {
          if (band.length < 3) return;
          const tone = item.layers![i].tone ?? LAYER_TONES[i % LAYER_TONES.length];
          back.push(<polygon key={key + "l" + i} className={"sk-fill sk-layer " + tone} points={pts(band.map(P))} />);
          const half = band.length / 2, top = [band[half - 1], band[half]].map(P);
          if (item.layers![i].to < 1) front.push(<line key={key + "ls" + i} className="sk-layer-top" x1={top[0][0]} y1={top[0][1]} x2={top[1][0]} y2={top[1][1]} />);
        });
        const outline = [...o.left.map(P).reverse(), ...o.right.map(P)];
        front.push(<polyline key={key} className={cls("sk-line", "thick", "sk-glass", item.color)} points={pts(o.closedTop ? [...outline, outline[0]] : outline)} />);
        if (o.water && item.fill !== undefined && item.fill < 1) {
          const wl = o.water.slice(0, o.water.length / 2), top = [wl[wl.length - 1], o.water[o.water.length / 2]].map(P);
          front.push(<line key={key + "s"} className="sk-surface" x1={top[0][0]} y1={top[0][1]} x2={top[1][0]} y2={top[1][1]} />);
        }
        break;
      }
      case "icon": {
        const def = ICONS[item.name];
        if (!def) break;
        const base = P(item.at), h = item.h * f.u;
        const sx = (item.w ? item.w / (item.h * def.aspect) : 1) * (item.flip ? -1 : 1);
        const X = (x: number) => base[0] + x * h * sx, Y = (y: number) => base[1] - y * h;
        const tone = (t: IconTone | undefined) => "sk-ic " + (t ?? "none");
        front.push(
          <g key={key} className={cls("sk-icon", item.color)}>
            {def.shapes.map((s: IconShape, i) => s.t === "circle"
              ? <circle key={i} className={cls(tone(s.fill), s.bold && "bold")} cx={X(s.c[0])} cy={Y(s.c[1])} r={s.r * h} />
              : s.closed
                ? <polygon key={i} className={cls(tone(s.fill), s.bold && "bold")} points={pts(s.pts.map(([x, y]) => [X(x), Y(y)]))} />
                : <polyline key={i} className={cls("sk-ic none", s.bold && "bold")} points={pts(s.pts.map(([x, y]) => [X(x), Y(y)]))} />)}
            {def.text && item.text && <text className="sk-sign-text" x={X(def.text.at[0])} y={Y(def.text.at[1])} textAnchor="middle" dominantBaseline="central" style={{ fontSize: `${Math.max(9, Math.min(15, def.text.size * h)).toFixed(1)}px` }}>{item.name === "sign" ? item.text.replace(/\s+%/, "%") : item.text}</text>}
          </g>,
        );
        break;
      }
      case "pic": {
        // Bild auf weißer Karte (auch im dunklen Modus weiß, damit der weiße Bildgrund nicht als Quadrat auffällt)
        if (!finite(item.at) || !(item.w > 0) || !(item.h > 0) || !isScalePic(item.name)) break;
        const a = P(item.at), b = P([item.at[0] + item.w, item.at[1] + item.h]);
        const x = a[0], y = b[1], w = b[0] - a[0], h = a[1] - b[1], pad = Math.max(2, Math.min(w, h) * 0.04), name = SCALE_PIC_NAMES[item.name];
        front.push(
          <g key={key} className="sk-pic" role="img" aria-label={name}>
            <title>{name}</title>
            <rect className="sk-pic-card" x={x} y={y} width={w} height={h} rx={Math.min(14, Math.min(w, h) * 0.12)} />
            <image href={scalePicSrc(item.name)} x={x + pad} y={y + pad} width={Math.max(0, w - 2 * pad)} height={Math.max(0, h - 2 * pad)} preserveAspectRatio="xMidYMid meet" />
          </g>,
        );
        break;
      }
      case "north": {
        const a = P(item.at), b = P([item.at[0], item.at[1] + (item.len ?? 1)]);
        front.push(<line key={key} className="sk-axis" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />, arrowAt(key + "a", a, b));
        break;
      }
    }
  });

  return (
    <div className="ct-figure ct-sketch" ref={ref}>
      <svg
        className="ct-svg sketch"
        viewBox={`0 0 ${f.VW} ${f.VH}`}
        width={f.VW}
        height={f.VH}
        style={{ maxWidth: `min(100%, ${f.VW}px)` }}
        role="img"
        aria-label={describeSketch(node)}
      >
        {hatchTones.size > 0 && (
          <defs>
            {[...hatchTones].map((tone) => (
              <pattern key={tone} id={`${uid}-${tone}`} className={"sk-pattern " + tone} patternUnits="userSpaceOnUse" width={9} height={9} patternTransform="rotate(45)">
                <line x1={0} y1={0} x2={0} y2={9} />
              </pattern>
            ))}
          </defs>
        )}
        <g className="sk-back">{back}</g>
        <g className="sk-front">{front}</g>
        <g className="sk-labels">
          {labelBg.map((r, i) => <rect key={"bg" + i} className="sk-label-bg" x={r.x0 - 6} y={r.y0 - 1} width={r.x1 - r.x0 + 12} height={r.y1 - r.y0 + 2} rx={4} />)}
          {labels.map((l) => <SvgUnitText key={l.key} className={cls(l.cls, !l.cls.includes("bold") && /^[A-Za-zα-ωΑ-Ω][0-9₀-₉]?$/.test(l.text) && "var")} x={l.x} y={l.y} textAnchor={l.anchor} dominantBaseline="central" text={l.text} />)}
        </g>
      </svg>
    </div>
  );
}

export type { SketchFrame };
