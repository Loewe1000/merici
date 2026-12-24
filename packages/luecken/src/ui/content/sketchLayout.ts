// Reine Lage-Berechnung der Sachskizze (sketch) ohne React: Rahmen/Maßstab, Beschriftungen mit Ausweichen, Linien für die
// Prüfung. SketchView (sketch.tsx) zeichnet damit; der Selbsttest prüft damit Beschriftungs-Überdeckungen (sketchLint).
// Koordinaten der Elemente: Skizzen-Einheiten, y nach oben; Bildschirm-Koordinaten (px) haben y nach unten.
import type { Pt, SketchContent, SketchItem } from "../../content/types";
import { curvePoints, itemExtent, sketchProblems, vesselOutline } from "../../content/sketch";
import { hasUnitFraction, unitLabelWidth } from "../../content/unitLabel";
import { ICONS } from "./sketchIcons";

type Item<K extends SketchItem["k"]> = Extract<SketchItem, { k: K }>;

/** Zeichnungen werden für die verfügbare Breite angelegt (höchstens so breit, px) */
export const SK_MAX_W = 560;
export const SK_MAX_H = 440;
/** Schriftgröße der Beschriftungen (viewBox-Einheiten = px bei Maßstab 1) */
export const SK_FONT = 16;
/** kleinste sichtbare Schrift (px) in Bildkarten */
export const SK_MIN_FONT = 12;
/** kleinste Schrift (px) für Skizzen außerhalb von Bildkarten (Handy): breite Skizzen werden höchstens so weit verkleinert */
export const SK_MIN_FONT_PAGE = 15;
const PAD = 20;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const finite = (p: readonly number[]) => p.every(Number.isFinite);
export const sketchTextWidth = (text: string) => (hasUnitFraction(text) ? unitLabelWidth(text, SK_FONT) : text.length * SK_FONT * 0.6);
/** Höhe einer Beschriftung: ein Einheitenbruch braucht fast zwei Zeilen (Zähler, Strich, Nenner) */
export const sketchTextHeight = (text: string) => (hasUnitFraction(text) ? SK_FONT * 1.9 : SK_FONT);

type Seg = [[number, number], [number, number]];
type Anchor = "start" | "middle" | "end";
type Cand = [number, number, Anchor];

/** Beschriftung in viewBox-Einheiten */
export interface SketchLabel { key: string; text: string; x: number; y: number; anchor: Anchor; cls: string }

/** Elemente samt abgeleiteten Maßpfeilen (Gefäß: Höhe links, Breite oben) – so, wie sie gezeichnet werden */
export function sketchParts(node: SketchContent): SketchItem[] {
  const out: SketchItem[] = [];
  for (const item of node.items ?? []) {
    out.push(item);
    if (item.k === "vessel" && (item.labels?.h || item.labels?.d)) {
      const o = vesselOutline(item);
      const w = item.w ?? item.h * 0.6;
      const left = Math.min(...o.left.map((p) => p[0]));
      if (item.labels.h) {
        const x = left - 0.12 * w - 0.12;
        out.push({ k: "dim", from: [x, item.at[1]], to: [x, item.at[1] + item.h], label: item.labels.h });
      }
      if (item.labels.d) {
        const topW = o.top.x1 - o.top.x0, wideW = o.widest.x1 - o.widest.x0;
        if (topW >= wideW * 0.95) out.push({ k: "dim", from: [o.top.x0, item.at[1] + item.h], to: [o.top.x1, item.at[1] + item.h], offset: 0.06 * item.h + 0.12, label: item.labels.d });
        else out.push({ k: "dim", from: [o.widest.x0, o.widest.y], to: [o.widest.x1, o.widest.y], label: item.labels.d });
      }
    }
  }
  return out;
}

export interface SketchFrame {
  x0: number; y0: number; x1: number; y1: number; u: number; VW: number; VH: number;
  X: (x: number) => number; Y: (y: number) => number;
}

/** Rahmen und Maßstab für eine verfügbare Breite (px) */
export function sketchFrame(node: SketchContent, avail: number = SK_MAX_W): SketchFrame {
  const pts: Pt[] = [[0, 0], [node.width, node.height]];
  for (const item of sketchParts(node)) for (const p of itemExtent(item, node.width)) if (finite(p)) pts.push(p);
  const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]));
  const y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
  const width = Math.min(avail, SK_MAX_W);
  const u = clamp(Math.min((width - 2 * PAD) / Math.max(1e-6, x1 - x0), (SK_MAX_H - 2 * PAD) / Math.max(1e-6, y1 - y0)), 6, 64);
  const make = (l: number, t: number, r: number, b: number): SketchFrame => ({
    x0, y0, x1, y1, u,
    VW: Math.ceil((x1 - x0) * u + l + r), VH: Math.ceil((y1 - y0) * u + t + b),
    X: (x) => l + (x - x0) * u, Y: (y) => t + (y1 - y) * u,
  });
  const base = make(PAD, PAD, PAD, PAD);
  // Zeichenfläche um überstehende Beschriftungen erweitern (mit etwas Luft zum Bildrand)
  const boxes = labelRects(sketchLabels(node, base).labels);
  if (!boxes.length) return base;
  const M = 6;
  const extra = [
    Math.max(0, M - Math.min(...boxes.map((b) => b.x0))),
    Math.max(0, M - Math.min(...boxes.map((b) => b.y0))),
    Math.max(0, Math.max(...boxes.map((b) => b.x1)) - (base.VW - M)),
    Math.max(0, Math.max(...boxes.map((b) => b.y1)) - (base.VH - M)),
  ].map(Math.ceil);
  return extra.some((e) => e > 0) ? make(PAD + extra[0], PAD + extra[1], PAD + extra[2], PAD + extra[3]) : base;
}

/**
 * Breite, für die eine Skizze außerhalb von Bildkarten angelegt wird: die gemessene Breite – bei breiten, flachen Skizzen auf
 * schmalem Platz (Handy) etwas mehr, bis die Zeichnung die Höhe ausnutzt; das Bild wird dann per CSS auf die Breite verkleinert,
 * die Schrift bleibt dabei mindestens SK_MIN_FONT_PAGE groß. So werden Profile, Straßen und Reliefs auf dem Handy nicht winzig.
 */
export function sketchAvail(node: SketchContent, measured: number): number {
  const width = Math.min(measured, SK_MAX_W);
  if (!(width > 0) || width >= SK_MAX_W) return width;
  const pts: Pt[] = [[0, 0], [node.width, node.height]];
  for (const item of sketchParts(node)) for (const p of itemExtent(item, node.width)) if (finite(p)) pts.push(p);
  const w = Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0]));
  const h = Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1]));
  // Breite, bei der die Zeichnung die Höhe voll ausnutzt (dann bringt mehr Breite nichts)
  const full = ((SK_MAX_H - 2 * PAD) / Math.max(1e-6, h)) * w + 2 * PAD;
  return Math.floor(clamp(full, width, Math.min(SK_MAX_W, (width * SK_FONT) / SK_MIN_FONT_PAGE)));
}

// ---------------------------------------------------------------------------
// Geometrie einzelner Elemente (px)

/** Maßpfeil: Maßlinie a–b (px), Hilfslinien, Mitte und Normale (nach oben/links bzw. zur Seite des Versatzes) */
export function dimGeometry(item: Item<"dim">, f: SketchFrame) {
  const P = (p: Pt): [number, number] => [f.X(p[0]), f.Y(p[1])];
  const F = P(item.from), T = P(item.to);
  const dx = T[0] - F[0], dy = T[1] - F[1];
  const len = Math.hypot(dx, dy) || 1;
  // links von from→to auf dem Bildschirm (y nach unten): (dy, −dx)
  const left: [number, number] = [dy / len, -dx / len];
  const shift = (item.offset ?? 0) * f.u;
  const a: [number, number] = [F[0] + left[0] * shift, F[1] + left[1] * shift];
  const b: [number, number] = [T[0] + left[0] * shift, T[1] + left[1] * shift];
  const ext: Seg[] = [];
  if (Math.abs(shift) > 1) {
    const s = Math.sign(shift), over = 5;
    ext.push([[F[0] + left[0] * s * 3, F[1] + left[1] * s * 3], [a[0] + left[0] * s * over, a[1] + left[1] * s * over]]);
    ext.push([[T[0] + left[0] * s * 3, T[1] + left[1] * s * 3], [b[0] + left[0] * s * over, b[1] + left[1] * s * over]]);
  }
  // bevorzugte Seite der Beschriftung: Seite des Versatzes; sonst oben (bzw. links bei fast senkrechter Linie)
  let n: [number, number] = shift !== 0 ? [left[0] * Math.sign(shift), left[1] * Math.sign(shift)] : left;
  if (item.side) n = item.side === "left" ? left : [-left[0], -left[1]];
  else if (shift === 0 && (n[1] > 1e-6 || (Math.abs(n[1]) < 1e-6 && n[0] > 0))) n = [-n[0], -n[1]];
  return { a, b, ext, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as [number, number], n, len: Math.hypot(b[0] - a[0], b[1] - a[1]), dir: [dx / len, dy / len] as [number, number] };
}

/** Winkelbogen: Start (Grad, math. positiv), Überstreichung und Radius (px) */
export function angleArcGeometry(item: Item<"angle">, f: SketchFrame) {
  const V: [number, number] = [f.X(item.at[0]), f.Y(item.at[1])];
  const dir = (p: Pt) => (Math.atan2(-(f.Y(p[1]) - V[1]), f.X(p[0]) - V[0]) * 180) / Math.PI;
  const da = dir(item.a), db = dir(item.b);
  const ccw = (((db - da) % 360) + 360) % 360;
  const small = ccw <= 180;
  const [start, sweep] = small !== !!item.reflex ? [da, ccw] : [db, 360 - ccw];
  // kleinster Bogen 14 px: sonst ragt er bei engen Winkeln (steile Leiter) in die Nachbarlinien
  return { V, start, sweep, r: clamp((item.r ?? 0.9) * f.u, 14, 54), da, db };
}

/** Punkte eines Bogens (px) von start (Grad, math. positiv) über sweep */
export function arcPx(c: [number, number], r: number, start: number, sweep: number, steps = 24): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((start + (sweep * i) / steps) * Math.PI) / 180;
    return [c[0] + r * Math.cos(a), c[1] - r * Math.sin(a)];
  });
}

const polyCenter = (pts: readonly Pt[]): Pt => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
const signedArea = (pts: readonly [number, number][]) => pts.reduce((sum, p, i) => { const q = pts[(i + 1) % pts.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** Ecken der Seitenansicht eines Hauses (Wand + Dach), Umlauf gegen den Uhrzeigersinn ab links unten */
export function housePoints(item: Item<"house">): Pt[] {
  const x0 = item.at[0] - item.w / 2, x1 = item.at[0] + item.w / 2, y0 = item.at[1], y1 = item.at[1] + item.h;
  return item.roof ? [[x0, y0], [x1, y0], [x1, y1], [item.at[0], y1 + item.roof], [x0, y1]] : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

// ---------------------------------------------------------------------------
// Linien (zum Ausweichen und für die Prüfung)

/** alle gezeichneten Linien (px) – grob, aber genug für „Beschriftung auf einer Linie“ */
export function sketchLines(node: SketchContent, f: SketchFrame): Seg[] {
  const P = (p: Pt): [number, number] => [f.X(p[0]), f.Y(p[1])];
  const out: Seg[] = [];
  const chain = (pts: readonly [number, number][], closed = false) => {
    for (let i = 0; i + 1 < pts.length; i++) out.push([pts[i], pts[i + 1]]);
    if (closed && pts.length > 2) out.push([pts[pts.length - 1], pts[0]]);
  };
  for (const item of sketchParts(node)) {
    switch (item.k) {
      case "line": if (finite(item.from) && finite(item.to)) out.push([P(item.from), P(item.to)]); break;
      case "dim": if (finite(item.from) && finite(item.to)) { const g = dimGeometry(item, f); out.push([g.a, g.b], ...g.ext); } break;
      case "poly": chain(item.points.filter(finite).map(P), !item.open); break;
      case "rect": chain([item.at, [item.at[0] + item.w, item.at[1]], [item.at[0] + item.w, item.at[1] + item.h], [item.at[0], item.at[1] + item.h]].map((p) => P(p as Pt)), true); break;
      case "circle": {
        const c = P(item.center);
        chain(arcPx(c, item.r * f.u, 0, 360, 28), false);
        if (item.radius) { const a = ((item.radius.angle ?? 0) * Math.PI) / 180; out.push([c, [c[0] + Math.cos(a) * item.r * f.u, c[1] - Math.sin(a) * item.r * f.u]]); }
        break;
      }
      case "arc": chain(arcPx(P(item.center), item.r * f.u, item.from, (((item.to - item.from) % 360) + 360) % 360 || 360, 20)); break;
      case "sector": {
        const sweep = (((item.to - item.from) % 360) + 360) % 360 || 360, c = P(item.center);
        const arc = arcPx(c, item.r * f.u, item.from, sweep, 20);
        chain([c, ...arc], true);
        break;
      }
      case "curve": {
        const pts = curvePoints(item, node.width).filter(finite).map(P);
        const step = Math.max(1, Math.floor(pts.length / 60));
        chain(pts.filter((_, i) => i % step === 0 || i === pts.length - 1));
        break;
      }
      case "ground": {
        if (!finite(item.from) || !finite(item.to)) break;
        const a = P(item.from), b = P(item.to);
        out.push([a, b]);
        // Schraffur-Streifen (≈ 9 px zur Seite `side`): Beschriftungen sollen auch ihm ausweichen
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
        const want = ({ below: [0, 1], above: [0, -1], left: [-1, 0], right: [1, 0] } as Record<string, [number, number]>)[item.side ?? "below"];
        let nx = dy / len, ny = -dx / len;
        if (nx * want[0] + ny * want[1] < 0) { nx = -nx; ny = -ny; }
        out.push([[a[0] + nx * 7, a[1] + ny * 7], [b[0] + nx * 7, b[1] + ny * 7]]);
        break;
      }
      case "level": out.push([[f.X(f.x0), f.Y(item.y)], [f.X(f.x1), f.Y(item.y)]]); break;
      case "axes": { const at = item.at ?? [0, 0]; if (item.x !== 0) out.push([P(at), P([at[0] + (item.x ?? 0), at[1]])]); if (item.y !== 0) out.push([P(at), P([at[0], at[1] + (item.y ?? 0)])]); break; }
      case "ladder": {
        // Leiter ist 11 px breit: beide Holme als Hindernis, damit keine Beschriftung auf den Sprossen landet
        const a = P(item.foot), b = P(item.top), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len * 5.5, ny = (b[0] - a[0]) / len * 5.5;
        out.push([P(item.foot), P(item.top)], [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]], [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny]]);
        break;
      }
      case "spring": out.push([P(item.from), P(item.to)]); break;
      case "house": {
        chain(housePoints(item).map(P), true);
        for (let i = 1; i < (item.floors ?? 1); i++) { const y = item.at[1] + (item.h * i) / item.floors!; out.push([P([item.at[0] - item.w / 2, y]), P([item.at[0] + item.w / 2, y])]); }
        break;
      }
      case "vessel": {
        const o = vesselOutline(item);
        chain(o.left.map(P)); chain(o.right.map(P));
        chain([P(o.left[0]), P(o.right[0])]);
        if (o.closedTop) chain([P(o.left[o.left.length - 1]), P(o.right[o.right.length - 1])]);
        break;
      }
      case "icon": {
        // Umriss des Piktogramms (Breite aus seinem Seitenverhältnis)
        const hw = (item.w ?? item.h * (ICONS[item.name]?.aspect ?? 0.6)) / 2;
        chain([[item.at[0] - hw, item.at[1]], [item.at[0] + hw, item.at[1]], [item.at[0] + hw, item.at[1] + item.h], [item.at[0] - hw, item.at[1] + item.h]].map((p) => P(p as Pt)), true);
        break;
      }
      case "pic": {
        const a = P(item.at), b = P([item.at[0] + item.w, item.at[1] + item.h]);
        chain([a, [b[0], a[1]], b, [a[0], b[1]]], true);
        break;
      }
      case "north": out.push([P(item.at), P([item.at[0], item.at[1] + (item.len ?? 1)])]); break;
      default: break;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Beschriftungen

const DIRS: Record<string, [number, number]> = { n: [0, -1], ne: [0.7, -0.7], e: [1, 0], se: [0.7, 0.7], s: [0, 1], sw: [-0.7, 0.7], w: [-1, 0], nw: [-0.7, -0.7] };
const anchorOf = (dx: number): Anchor => (dx > 0.35 ? "start" : dx < -0.35 ? "end" : "middle");
/** Ausweich-Orte rund um einen Punkt (Bildschirm-Richtungen) */
const around = (cx: number, cy: number, rx = 14, ry = 16, first?: [number, number]): Cand[] => {
  const dirs = [...(first ? [first] : []), [0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], [1, 0], [-1, 0], [0, -1], [0, 1]] as [number, number][];
  return dirs.map(([dx, dy]) => [cx + dx * rx, cy + dy * ry, anchorOf(dx)] as Cand);
};

interface Pending { key: string; cls: string; text: string; cands: Cand[] }

function pendingLabels(node: SketchContent, f: SketchFrame): Pending[] {
  const P = (p: Pt): [number, number] => [f.X(p[0]), f.Y(p[1])];
  const out: Pending[] = [];
  const add = (key: string, cls: string, text: string | null | undefined, cands: Cand[]) => { if (text && text.trim()) out.push({ key, cls, text, cands }); };
  /** Orte neben einer Strecke a–b (px): Mitte und ±, beide Seiten, zwei Abstände; n = bevorzugte Seite */
  const beside = (a: [number, number], b: [number, number], n: [number, number], text: string, off = 13): Cand[] => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const wide = off + sketchTextWidth(text) * Math.abs(n[0]) * 0.5 + ((sketchTextHeight(text) - SK_FONT) / 2) * Math.abs(n[1]);
    const at = (t: number, side: number, o: number): Cand => [a[0] + dx * t + n[0] * o * side, a[1] + dy * t + n[1] * o * side + (n[1] * side > 0.3 ? 2 : 0), "middle"];
    const ts = [0.5, 0.35, 0.65, 0.25, 0.75];
    return [...ts.map((t) => at(t, 1, wide)), ...ts.map((t) => at(t, -1, wide)), ...ts.map((t) => at(t, 1, wide + 12)), ...ts.map((t) => at(t, -1, wide + 12))];
  };
  sketchParts(node).forEach((item, key) => {
    switch (item.k) {
      case "line": {
        if (!item.label || !finite(item.from) || !finite(item.to)) break;
        const a = P(item.from), b = P(item.to);
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
        let n: [number, number] = [dy / len, -dx / len];
        if (item.side === "right") n = [-n[0], -n[1]];
        else if (!item.side && (n[1] > 1e-6 || (Math.abs(n[1]) < 1e-6 && n[0] > 0))) n = [-n[0], -n[1]];
        add("l" + key, "sk-label", item.label, beside(a, b, n, item.label));
        break;
      }
      case "dim": {
        if (!item.label || !finite(item.from) || !finite(item.to)) break;
        const g = dimGeometry(item, f);
        add("d" + key, "sk-label", item.label, beside(g.a, g.b, g.n, item.label, 12));
        break;
      }
      case "poly": {
        const pts = item.points.filter(finite);
        if (!pts.length) break;
        const px = pts.map(P);
        if (item.label && !item.open) {
          const c = P(polyCenter(pts)), half = sketchTextWidth(item.label) / 2;
          add("p" + key, "sk-label", item.label, [[c[0], c[1], "middle"], ...[18, -18, 36, -36].map((dy): Cand => [c[0], c[1] + dy, "middle"]), ...[Math.max(...px.map((p) => p[0])) + half + 10, Math.min(...px.map((p) => p[0])) - half - 10].map((x): Cand => [x, c[1], "middle"])]);
        } else if (item.label) add("p" + key, "sk-label", item.label, around(...P(pts[pts.length - 1])));
        const area = signedArea(px);
        const cp = P(polyCenter(pts));
        item.sideLabels?.forEach((text, i) => {
          if (!text) return;
          const a = px[i], b = px[(i + 1) % px.length];
          if (!a || !b) return;
          const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
          let n: [number, number] = [dy / len, -dx / len];
          // nach außen: bei positivem Flächeninhalt (Bildschirm, y nach unten) liegt das Innere rechts der Kante
          if (area < -1e-9 || (Math.abs(area) <= 1e-9 && ((a[0] + b[0]) / 2 - cp[0]) * n[0] + ((a[1] + b[1]) / 2 - cp[1]) * n[1] < 0)) n = [-n[0], -n[1]];
          add(`s${key}-${i}`, "sk-label", text, beside(a, b, n, text));
        });
        break;
      }
      case "rect": {
        const x0 = item.at[0], y0 = item.at[1], x1 = x0 + item.w, y1 = y0 + item.h;
        if (item.label) { const c = P([(x0 + x1) / 2, (y0 + y1) / 2]); add("r" + key, "sk-label", item.label, [[c[0], c[1], "middle"], ...[18, -18, 36, -36].map((dy): Cand => [c[0], c[1] + dy, "middle"])]); }
        const sides: [Pt, Pt, [number, number]][] = [[[x0, y0], [x1, y0], [0, 1]], [[x1, y0], [x1, y1], [1, 0]], [[x0, y1], [x1, y1], [0, -1]], [[x0, y0], [x0, y1], [-1, 0]]];
        item.sideLabels?.slice(0, 4).forEach((text, i) => { if (text) add(`rs${key}-${i}`, "sk-label", text, beside(P(sides[i][0]), P(sides[i][1]), sides[i][2], text)); });
        break;
      }
      case "circle": {
        const c = P(item.center), R = item.r * f.u;
        if (item.label) add("c" + key, "sk-label", item.label, [[c[0], c[1], "middle"], ...[16, -16, 30].map((dy): Cand => [c[0], c[1] + dy, "middle"])]);
        if (item.radius?.label) {
          const a = ((item.radius.angle ?? 0) * Math.PI) / 180;
          const e: [number, number] = [c[0] + Math.cos(a) * R, c[1] - Math.sin(a) * R];
          let n: [number, number] = [-Math.sin(a), -Math.cos(a)];
          if (n[1] > 0 || (Math.abs(n[1]) < 1e-6 && n[0] > 0)) n = [-n[0], -n[1]];
          add("cr" + key, "sk-label", item.radius.label, beside(c, e, n, item.radius.label));
        }
        break;
      }
      case "arc": {
        if (!item.label) break;
        const c = P(item.center), R = item.r * f.u;
        const sweep = (((item.to - item.from) % 360) + 360) % 360 || 360;
        const at = (deg: number, extra = 0): Cand => { const a = (deg * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a); return [c[0] + (R + 14 + extra + (Math.abs(cs) * sketchTextWidth(item.label!)) / 2) * cs, c[1] - (R + 14 + extra) * sn, anchorOf(cs) === "start" ? "middle" : anchorOf(cs) === "end" ? "middle" : "middle"]; };
        const mid = item.from + sweep / 2;
        add("a" + key, "sk-label", item.label, [at(mid), at(mid, 12), at(mid - sweep * 0.2), at(mid + sweep * 0.2), at(mid, 26)]);
        break;
      }
      case "sector": {
        if (!item.label) break;
        const c = P(item.center), R = item.r * f.u;
        const sweep = (((item.to - item.from) % 360) + 360) % 360 || 360;
        const at = (frac: number, rr: number): Cand => { const a = ((item.from + sweep * frac) * Math.PI) / 180; return [c[0] + R * rr * Math.cos(a), c[1] - R * rr * Math.sin(a), "middle"]; };
        add("q" + key, "sk-label", item.label, [at(0.5, 0.6), at(0.5, 0.45), at(0.35, 0.6), at(0.65, 0.6), at(0.5, 0.75)]);
        break;
      }
      case "curve": {
        if (!item.label) break;
        const pts = curvePoints(item, node.width).filter(finite);
        if (!pts.length) break;
        const e = P(pts[pts.length - 1]);
        add("k" + key, "sk-label", item.label, around(e[0], e[1], 12, 14, [0.7, -0.7]));
        break;
      }
      case "ground": {
        if (!item.label || !finite(item.from) || !finite(item.to)) break;
        const a = P(item.from), b = P(item.to);
        const below = (item.side ?? "below") === "below";
        add("g" + key, "sk-label", item.label, beside(a, b, below ? [0, 1] : [0, -1], item.label, 26));
        break;
      }
      case "level": {
        if (!item.label) break;
        const y = f.Y(item.y);
        add("v" + key, "sk-label", item.label, [[f.X(f.x0) + 4, y - 11, "start"], [f.X(f.x0) + 4, y + 13, "start"], [f.X(f.x1) - 4, y - 11, "end"], [f.X(f.x1) - 4, y + 13, "end"]]);
        break;
      }
      case "angle": {
        if (!item.label || item.right || !finite(item.at)) break;
        const { V, start, sweep, r } = angleArcGeometry(item, f);
        const mid = ((start + sweep / 2) * Math.PI) / 180;
        const lr = r + 8 + sketchTextWidth(item.label) * 0.45;
        const at = (ang: number, rr: number): Cand => [V[0] + rr * Math.cos(ang), V[1] - rr * Math.sin(ang), "middle"];
        const spread = ((sweep * Math.PI) / 180) * 0.25;
        const inner = at(mid, Math.max(10, r - 6 - sketchTextWidth(item.label) * 0.45));
        const outer = [at(mid, lr), at(mid, lr + 10), at(mid - spread, lr), at(mid + spread, lr), at(mid, lr + 20), at(mid - spread, lr + 12), at(mid + spread, lr + 12), at(mid, lr + 32)];
        // stumpfer Winkel mit großem Bogen: Beschriftung zuerst innen in den Bogen (außen landet sie sonst weit weg, z. B. jenseits einer Diagonale)
        const roomy = sweep >= 100 && r - 6 - sketchTextWidth(item.label) * 0.95 >= 4;
        add("w" + key, "sk-label angle", item.label, roomy ? [inner, ...outer] : [...outer, inner]);
        break;
      }
      case "axes": {
        const at = item.at ?? [0, 0];
        if (item.xLabel && item.x !== 0) {
          const e = P([at[0] + (item.x ?? 0), at[1]]);
          // Achse auf einem schraffierten Boden (Wurfbahn): Name über die Achse statt in die Schraffur
          const onGround = (node.items ?? []).some((g) => g.k === "ground" && (g.side ?? "below") === "below" && Math.abs(g.from[1] - at[1]) < 1e-6 && Math.abs(g.to[1] - at[1]) < 1e-6);
          const below: [number, number, "end"] = [e[0] - 2, e[1] + 16, "end"], above: [number, number, "end"] = [e[0] - 2, e[1] - 12, "end"];
          add("ax" + key, "sk-label var", item.xLabel, onGround ? [above, [e[0] + 10, e[1] + 4, "start"], below] : [below, [e[0] + 10, e[1] + 4, "start"], above]);
        }
        if (item.yLabel && item.y !== 0) { const e = P([at[0], at[1] + (item.y ?? 0)]); add("ay" + key, "sk-label var", item.yLabel, [[e[0] + 10, e[1] + 4, "start"], [e[0] - 10, e[1] + 4, "end"], [e[0], e[1] - 12, "middle"]]); }
        break;
      }
      case "mark": {
        if (!item.label || !finite(item.at)) break;
        const c = P(item.at);
        const first = item.place ? DIRS[item.place] : undefined;
        add("m" + key, "sk-label point", item.label, [...around(c[0], c[1], 14, 16, first), ...around(c[0], c[1], 26, 26)]);
        break;
      }
      case "text": {
        if (!finite(item.at)) break;
        const c = P(item.at);
        const d = item.place && item.place !== "c" ? DIRS[item.place] : [0, 0];
        const half = sketchTextWidth(item.text) / 2;
        const x = c[0] + d[0] * (half + 4), y = c[1] + d[1] * 12;
        const nudges: Cand[] = [6, 12].flatMap((s) => [[0, -1], [0, 1], [1, 0], [-1, 0]].map(([dx, dy]) => [x + dx * s, y + dy * s, "middle"] as Cand));
        add("t" + key, "sk-label" + (item.bold ? " bold" : ""), item.text, [[x, y, "middle"], ...nudges]);
        break;
      }
      case "house": {
        if (!item.label) break;
        const c = P([item.at[0], item.at[1] + item.h / 2]);
        add("h" + key, "sk-label", item.label, [[c[0], c[1], "middle"], [c[0], c[1] + 20, "middle"], [c[0], c[1] - 20, "middle"]]);
        break;
      }
      case "vessel": {
        // Namen der Schichten: in der Schicht, sonst rechts bzw. links neben dem Gefäß auf ihrer Höhe
        if (item.layers?.length) {
          const o = vesselOutline(item);
          item.layers.forEach((layer, i) => {
            if (!layer.label) return;
            const from = i ? item.layers![i - 1].to : 0;
            const y = item.at[1] + ((from + layer.to) / 2) * item.h;
            const band = o.layers?.[i] ?? [];
            const xs = band.filter((p) => Math.abs(p[1] - y) <= ((layer.to - from) * item.h) / 2 + 1e-9).map((p) => p[0]);
            const x0 = xs.length ? Math.min(...xs) : item.at[0], x1 = xs.length ? Math.max(...xs) : item.at[0];
            const c = P([item.at[0], y]), l = P([x0, y]), r = P([x1, y]);
            // dünne Schicht (unter ≈ 22 px) oder schmales Gefäß: Name gleich neben das Gefäß
            const thick = Math.abs(P([0, item.at[1] + from * item.h])[1] - P([0, item.at[1] + layer.to * item.h])[1]) >= 22 && r[0] - l[0] >= sketchTextWidth(layer.label) + 12;
            const side: Cand[] = [[r[0] + 10, r[1], "start"], [l[0] - 10, l[1], "end"], [r[0] + 10, r[1] - 10, "start"], [r[0] + 10, r[1] + 10, "start"]];
            add("v" + key + "-" + i, "sk-label", layer.label, thick ? [[c[0], c[1], "middle"], ...side] : side);
          });
        }
        if (!item.label) break;
        const b = P([item.at[0], item.at[1]]);
        add("f" + key, "sk-label", item.label, [[b[0], b[1] + 18, "middle"], [b[0], b[1] + 34, "middle"]]);
        break;
      }
      case "icon": {
        if (!item.label) break;
        const top = P([item.at[0], item.at[1] + item.h]);
        add("i" + key, "sk-label", item.label, [[top[0], top[1] - 12, "middle"], [top[0] + 20, top[1] - 12, "start"], [top[0] - 20, top[1] - 12, "end"]]);
        break;
      }
      case "north": {
        const top = P([item.at[0], item.at[1] + (item.len ?? 1)]);
        add("n" + key, "sk-label bold", "N", [[top[0], top[1] - 12, "middle"]]);
        break;
      }
      default: break;
    }
  });
  return out;
}

/** schraffierte Flächen (px) – Beschriftungen darauf bekommen eine Hintergrundfläche (sonst laufen Schraffurlinien durch die Schrift) */
export function hatchedAreas(node: SketchContent, f: SketchFrame): [number, number][][] {
  const P = (p: Pt): [number, number] => [f.X(p[0]), f.Y(p[1])];
  const out: [number, number][][] = [];
  for (const item of sketchParts(node)) {
    if (item.k === "poly" && item.hatch && !item.open) out.push(item.points.filter(finite).map(P));
    else if (item.k === "rect" && item.hatch) out.push(([[item.at[0], item.at[1]], [item.at[0] + item.w, item.at[1]], [item.at[0] + item.w, item.at[1] + item.h], [item.at[0], item.at[1] + item.h]] as Pt[]).map(P));
    else if (item.k === "circle" && item.hatch) out.push(arcPx(P(item.center), item.r * f.u, 0, 360, 28));
  }
  return out;
}
/** Punkt in einem Vieleck (px) */
export function insidePoly(p: [number, number], poly: readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export interface LabelRect { text: string; cls: string; x0: number; x1: number; y0: number; y1: number }
export function labelRects(labels: readonly SketchLabel[]): LabelRect[] {
  return labels.filter((label) => label.text.trim()).map((label) => {
    const w = sketchTextWidth(label.text), h = sketchTextHeight(label.text);
    const left = label.anchor === "start" ? label.x : label.anchor === "end" ? label.x - w : label.x - w / 2;
    return { text: label.text, cls: label.cls, x0: left, x1: left + w, y0: label.y - h / 2, y1: label.y + h / 2 };
  });
}
const rectsHit = (a: LabelRect, b: LabelRect, gap = 0) => a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.y0 < b.y1 + gap && b.y0 < a.y1 + gap;

function segHitsRect(p: [number, number], q: [number, number], b: { x0: number; x1: number; y0: number; y1: number }): boolean {
  let t0 = 0, t1 = 1;
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const clip = (pp: number, qq: number) => { if (Math.abs(pp) < 1e-12) return qq >= 0; const r = qq / pp; if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true; };
  return clip(-dx, p[0] - b.x0) && clip(dx, b.x1 - p[0]) && clip(-dy, p[1] - b.y0) && clip(dy, b.y1 - p[1]) && t0 <= t1;
}
/** Kernbereich (70 %) einer Beschriftung */
const core = (r: LabelRect) => { const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, hw = (r.x1 - r.x0) * 0.35, hh = (r.y1 - r.y0) * 0.35; return { x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh }; };

/** alle Beschriftungen mit dem ersten freien Ort (Überdeckung ≫ Linie durch die Schrift) und die Linien der Skizze */
export function sketchLabels(node: SketchContent, f: SketchFrame): { labels: SketchLabel[]; lines: Seg[] } {
  const lines = sketchLines(node, f);
  const pending = pendingLabels(node, f);
  const labels: SketchLabel[] = pending.map((p) => ({ key: p.key, cls: p.cls, text: p.text, x: p.cands[0][0], y: p.cands[0][1], anchor: p.cands[0][2] }));
  const rectOf = (label: SketchLabel) => labelRects([label])[0];
  const score = (label: SketchLabel, self: number) => {
    const r = rectOf(label);
    if (!r) return 0;
    const overlaps = labels.filter((other, i) => i !== self && other.text.trim() && rectsHit(r, rectOf(other), 4)).length;
    const hits = lines.filter(([a, b]) => segHitsRect(a, b, core(r))).length;
    // Linie streift den Rand der Schrift: kein Fehler, aber ein freier Ort ist besser (wirkt sonst gedrängt)
    const pad = { x0: r.x0 - 4, x1: r.x1 + 4, y0: r.y0 - 3, y1: r.y1 + 3 };
    // (Achsennamen ausgenommen: sie stehen gewollt dicht an der Pfeilspitze)
    const grazes = label.cls.includes("var") ? 0 : lines.filter(([a, b]) => segHitsRect(a, b, pad)).length;
    return overlaps * 100 + hits * 10 + grazes;
  };
  for (let pass = 0; pass < 2; pass++) pending.forEach((p, index) => {
    let best = score(labels[index], index);
    if (best === 0) return;
    for (const [x, y, anchor] of p.cands) {
      const moved: SketchLabel = { ...labels[index], x, y, anchor };
      const value = score(moved, index);
      if (value < best) { best = value; labels[index] = moved; if (value === 0) break; }
    }
  });
  return { labels, lines };
}

/**
 * Prüfung für den Selbsttest (Breite in px; Bildkarten bei schmalem Platz): ungültige Daten, „Beschriftungen überdecken sich“,
 * „Beschriftung auf einer Linie“, „Beschriftung abgeschnitten“.
 */
export function sketchLint(node: SketchContent, width: number = SK_MAX_W, card = false): string[] {
  const issues = sketchProblems(node);
  if (issues.length) return issues;
  const f = sketchFrame(node, card ? (width * SK_FONT) / SK_MIN_FONT : width);
  const { labels, lines } = sketchLabels(node, f);
  const rects = labelRects(labels);
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (rectsHit(rects[i], rects[j], 2)) issues.push(`Beschriftungen überdecken sich: „${rects[i].text}“/„${rects[j].text}“`);
  for (const r of rects) {
    if (lines.some(([a, b]) => segHitsRect(a, b, core(r)))) issues.push(`Beschriftung auf einer Linie: „${r.text}“`);
    if (r.x0 < -1 || r.y0 < -1 || r.x1 > f.VW + 1 || r.y1 > f.VH + 1) issues.push(`Beschriftung abgeschnitten: „${r.text}“`);
  }
  return issues;
}
