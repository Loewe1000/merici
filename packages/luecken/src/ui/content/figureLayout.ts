// Reine Lage-Berechnung der Zeichnung (figure) ohne React: Rahmen, Maßstab, Beschriftungen.
// FigureView (drawings.tsx) zeichnet damit; Generatoren/Selbsttest prüfen damit Beschriftungs-Überdeckungen
// (figureLabelBoxes, figureLabelCollisions) – dieselbe Formel wie die Darstellung.
import type { Content, FigureItem, Pt } from "../../content/types";
import { solidPoints, drawSolid } from "../../content/solids";

type FigureNode = Extract<Content, { t: "figure" }>;

/** Zeichnungen werden immer für diese Breite (px) angelegt und bei schmalerem Platz als Ganzes verkleinert –
 *  so bleibt das Verhältnis Schrift : Figur überall wie bei 560 px */
export const FIG_MAX_W = 560;
export const FIG_MAX_H = 460;
/** Schriftgröße der Beschriftungen (viewBox-Einheiten, wie .ct-svg text) */
export const FIG_FONT = 17;
/** kleinste sichtbare Schrift (px) beim Verkleinern; darunter wird die Zeichnung waagerecht scrollbar */
export const FIG_MIN_FONT = 13;
const PAD = 26;
const EXT = 0.6; // Geraden/Strahlen ragen so weit (Kästchen) über den Rand

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const textWidth = (text: string, size = FIG_FONT) => text.length * size * 0.6;

export const centroid = (points: readonly Pt[]): Pt => [
  points.reduce((sum, p) => sum + p[0], 0) / points.length,
  points.reduce((sum, p) => sum + p[1], 0) / points.length,
];

// ---------------------------------------------------------------------------
// Würfelgebäude (isometrisch): x nach rechts, y nach hinten (0 = vordere Reihe), z = Stockwerk.
// Blick von vorne rechts oben → sichtbar sind Deckfläche, Vorderseite (−y) und rechte Seite (+x).

const ISO_C = Math.cos(Math.PI / 6);
const ISO_S = 0.5;
/** Kantenlänge eines Würfels in Kästchen */
const CUBE_EDGE = 2;

export type P3 = [number, number, number];
/** Projektion mit Blickrichtung (1, −1, 1): x nach rechts unten, y (nach hinten) nach rechts oben, z nach oben */
export const iso = ([x, y, z]: P3): Pt => [(x + y) * ISO_C * CUBE_EDGE, ((x - y) * ISO_S - z) * CUBE_EDGE];

export function cubeFaces(cells: readonly P3[]) {
  const sorted = [...cells].sort((a, b) => (a[0] - a[1] + a[2]) - (b[0] - b[1] + b[2]) || a[2] - b[2] || a[0] - b[0]);
  return sorted.flatMap(([x, y, z]) => [
    { kind: "front", pts: [[x, y, z], [x + 1, y, z], [x + 1, y, z + 1], [x, y, z + 1]] as P3[] },
    { kind: "right", pts: [[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]] as P3[] },
    { kind: "top", pts: [[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]] as P3[] },
  ]);
}

/** Ausdehnung eines Gebäudes in der Projektion (Kästchen, ohne Verschiebung) */
export function cubesBox(cells: readonly P3[]) {
  const pts = cubeFaces(cells).flatMap((face) => face.pts.map(iso));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

/** Ein Würfelgebäude, wie es gezeichnet wird: Würfel, Verschiebung, Beschriftung */
export interface CubeBuilding { cells: P3[]; offset: Pt; label?: string; box: ReturnType<typeof cubesBox>; /** Unterkante für die Beschriftung (alle Beschriftungen auf einer Linie) */ labelBase?: number }
export type CubesItem = Extract<FigureItem, { k: "cubes" }>;

/** Würfel einer Liste in Gebäude teilen, die in x-Richtung durch Lücken getrennt sind (links → rechts) */
function splitByGaps(cells: readonly P3[]): P3[][] {
  const xs = [...new Set(cells.map((cell) => cell[0]))].sort((a, b) => a - b);
  const groups: number[][] = [];
  for (const x of xs) {
    const last = groups.at(-1);
    if (last && x - last[last.length - 1] <= 1) last.push(x);
    else groups.push([x]);
  }
  return groups.map((group) => cells.filter((cell) => group.includes(cell[0])));
}

/**
 * Lage aller Würfelgebäude einer Zeichnung.
 * - mit `at`: vordere linke untere Ecke an diese Stelle
 * - ein Gebäude ohne `at`: mittig (wie bisher)
 * - mehrere Gebäude ohne `at` (mehrere Einträge oder ein Eintrag mit Lücken): nebeneinander, unten bündig, mittig
 */
export function layoutCubes(node: FigureNode): Map<CubesItem, CubeBuilding[]> {
  const result = placeCubes(node);
  // Beschriftungen mehrerer Gebäude auf eine gemeinsame Linie unter dem tiefsten Gebäude
  const labeled = [...result.values()].flat().filter((building) => building.label);
  const base = Math.max(...labeled.map((building) => building.offset[1] + building.box.y1));
  for (const building of labeled) building.labelBase = base;
  return result;
}

export function placeCubes(node: FigureNode): Map<CubesItem, CubeBuilding[]> {
  const result = new Map<CubesItem, CubeBuilding[]>();
  const items = node.items.filter((item): item is CubesItem => item.k === "cubes" && item.cells.length > 0);
  const free: { item: CubesItem; cells: P3[]; label?: string }[] = [];
  for (const item of items) {
    if (item.at) {
      const minX = Math.min(...item.cells.map((c) => c[0]));
      const minY = Math.min(...item.cells.map((c) => c[1]));
      const minZ = Math.min(...item.cells.map((c) => c[2]));
      const corner = iso([minX, minY, minZ]);
      result.set(item, [{ cells: item.cells, label: item.label, offset: [item.at[0] - corner[0], item.at[1] - corner[1]], box: cubesBox(item.cells) }]);
    } else {
      free.push({ item, cells: item.cells, label: item.label });
    }
  }
  if (free.length === 0) return result;
  let parts = free;
  if (free.length === 1 && !free[0].label) {
    const pieces = splitByGaps(free[0].cells);
    if (pieces.length > 1) parts = pieces.map((cells) => ({ item: free[0].item, cells }));
  }
  if (parts.length === 1) {
    const box = cubesBox(parts[0].cells);
    const w = box.x1 - box.x0;
    const h = box.y1 - box.y0 + (parts[0].label ? 1.6 : 0);
    const offset: Pt = [(node.width - w) / 2 - box.x0, (node.height - h) / 2 - box.y0];
    result.set(parts[0].item, [{ cells: parts[0].cells, label: parts[0].label, offset, box }]);
    return result;
  }
  const GAP = 2;
  const boxes = parts.map((part) => cubesBox(part.cells));
  const total = boxes.reduce((sum, box) => sum + box.x1 - box.x0, 0) + GAP * (parts.length - 1);
  const tallest = Math.max(...boxes.map((box) => box.y1 - box.y0)) + (parts.some((part) => part.label) ? 1.6 : 0);
  const base = (node.height - tallest) / 2 + Math.max(...boxes.map((box) => box.y1 - box.y0));
  let x = (node.width - total) / 2;
  parts.forEach((part, index) => {
    const box = boxes[index];
    const building: CubeBuilding = { cells: part.cells, label: part.label, offset: [x - box.x0, base - box.y1], box };
    result.set(part.item, [...(result.get(part.item) ?? []), building]);
    x += box.x1 - box.x0 + GAP;
  });
  return result;
}

/** Stelle der Beschriftung unter einem Gebäude */
export const cubesLabelAt = (building: CubeBuilding): Pt => [
  building.offset[0] + (building.box.x0 + building.box.x1) / 2,
  (building.labelBase ?? building.offset[1] + building.box.y1) + 0.9,
];

// ---------------------------------------------------------------------------
// Quader im Schrägbild: at = vordere untere linke Ecke; a nach rechts, c nach oben,
// Tiefe b unter 45° verkürzt (Karo-Regel: 2 Kästchen Tiefe = 1 Kästchendiagonale → dx = dy = b/2).

export function cuboidCorners(item: Extract<FigureItem, { k: "cuboid" }>) {
  const [x, y] = item.at;
  const d = item.b / 2;
  const A: Pt = [x, y];
  const B: Pt = [x + item.a, y];
  const C: Pt = [x + item.a, y - item.c];
  const D: Pt = [x, y - item.c];
  const shift = (p: Pt): Pt => [p[0] + d, p[1] - d];
  return { A, B, C, D, E: shift(A), F: shift(B), G: shift(C), H: shift(D) };
}

/** Punkte eines Zeichenelements (für die Ausdehnung der Zeichnung) */
export function itemPoints(item: FigureItem, cubes: Map<CubesItem, CubeBuilding[]>): Pt[] {
  switch (item.k) {
    case "segment": return [item.from, item.to];
    case "circle": return [[item.center[0] - item.r, item.center[1] - item.r], [item.center[0] + item.r, item.center[1] + item.r]];
    case "arc": {
      // nur der Bogen selbst: Endpunkte und die erreichten Extrempunkte (0°, 90°, 180°, 270°)
      const sweep = (((item.to - item.from) % 360) + 360) % 360 || 360;
      const at = (d: number): Pt => [item.center[0] + item.r * Math.cos((d * Math.PI) / 180), item.center[1] - item.r * Math.sin((d * Math.PI) / 180)];
      const pts = [at(item.from), at(item.from + sweep)];
      for (const d of [0, 90, 180, 270, 360, 450, 540, 630]) if (d > item.from && d < item.from + sweep) pts.push(at(d));
      return pts;
    }
    case "angle": return [item.at];
    case "polygon": return item.points;
    case "point": case "text": return [item.at];
    case "right-angle": return [item.at];
    case "cuboid": return Object.values(cuboidCorners(item));
    case "solid": return solidPoints(item);
    case "cubes":
      return (cubes.get(item) ?? []).flatMap((building) => {
        const [ox, oy] = building.offset;
        const { x0, x1, y0, y1 } = building.box;
        const pts: Pt[] = [[x0 + ox, y0 + oy], [x1 + ox, y1 + oy]];
        if (building.label) { const [lx, ly] = cubesLabelAt(building); pts.push([lx, ly + 0.6]); }
        return pts;
      });
    case "net": {
      const size = item.size ?? 2;
      return item.faces.flatMap(([fx, fy]) => [[fx, fy], [fx + size, fy + size]] as Pt[]);
    }
  }
}

/** Strecke bis an den Rand der Zeichenfläche verlängern (Strahl: über `to` hinaus; Gerade: beide Seiten) */
export function extendLine(from: Pt, to: Pt, extend: "ray" | "line" | undefined, W: number, H: number, margin: number): [Pt, Pt] {
  if (!extend) return [from, to];
  const d: Pt = [to[0] - from[0], to[1] - from[1]];
  const reach = (sign: 1 | -1) => {
    let t = Infinity;
    for (const axis of [0, 1] as const) {
      const v = d[axis] * sign;
      const limit = axis === 0 ? W : H;
      if (v > 1e-9) t = Math.min(t, (limit + margin - from[axis]) / v);
      else if (v < -1e-9) t = Math.min(t, (-margin - from[axis]) / v);
    }
    return Number.isFinite(t) ? t : 1;
  };
  const tEnd = Math.max(1, reach(1));
  const end: Pt = [from[0] + d[0] * tEnd, from[1] + d[1] * tEnd];
  if (extend === "ray") return [from, end];
  const tStart = Math.max(0, reach(-1));
  return [[from[0] - d[0] * tStart, from[1] - d[1] * tStart], end];
}


/** Rahmen und Maßstab einer Zeichnung für eine verfügbare Breite (Standard: FIG_MAX_W) */
/** pad: Rand um die Zeichnung (Bildkarten: kleiner, sonst bleibt auf ~100 px Kartenbreite kaum Platz für die Figur) */
export function figureFrame(node: FigureNode, avail: number = FIG_MAX_W, pad: number = PAD): FigureFrame {
  const cubes = layoutCubes(node);
  // Mehrere frei angeordnete Würfelgebäude: die Zeichenfläche an die Gebäude anpassen (kein leerer Rand)
  const onlyCubes = node.items.every((item) => item.k === "cubes" && !item.at) && [...cubes.values()].flat().length > 1;
  const frame: Pt[] = onlyCubes ? [] : [[0, 0], [node.width, node.height]];
  // Kreise und Punkte zum Konstruieren müssen ganz hineinpassen
  for (const gap of node.compass ?? []) frame.push([gap.center[0] - gap.r, gap.center[1] - gap.r], [gap.center[0] + gap.r, gap.center[1] + gap.r]);
  for (const gap of node.place ?? []) frame.push(gap.answer);
  const all = [...frame, ...node.items.flatMap((item) => itemPoints(item, cubes))] as Pt[];
  const hasExtended = node.items.some((item) => item.k === "segment" && item.extend);
  const e = hasExtended ? EXT : 0;
  const x0 = Math.min(...all.map((p) => p[0])) - e;
  const y0 = Math.min(...all.map((p) => p[1])) - e;
  const x1 = Math.max(...all.map((p) => p[0])) + e;
  const y1 = Math.max(...all.map((p) => p[1])) + e;
  const width = Math.min(avail, FIG_MAX_W);
  const u = clamp(Math.min((width - 2 * pad) / Math.max(1, x1 - x0), (FIG_MAX_H - 2 * pad) / Math.max(1, y1 - y0)), 8, 44);
  const make = (left: number, top: number, right: number, bottom: number) => {
    const X = (x: number) => left + (x - x0) * u;
    const Y = (y: number) => top + (y - y0) * u;
    return { cubes, x0, y0, x1, y1, pad: left, padTop: top, u, VW: Math.ceil((x1 - x0) * u + left + right), VH: Math.ceil((y1 - y0) * u + top + bottom), X, Y, EXT };
  };
  const base = make(pad, pad, pad, pad);
  // Zeichenfläche um überstehende Beschriftungen erweitern (z. B. lange Seitenlabels an gedrehten Figuren)
  const boxes = labelRects(figureLabels(node, base));
  if (!boxes.length) return base;
  const M = 2;
  const extra = [
    Math.max(0, M - Math.min(...boxes.map((b) => b.x0))),
    Math.max(0, M - Math.min(...boxes.map((b) => b.y0))),
    Math.max(0, Math.max(...boxes.map((b) => b.x1)) - (base.VW - M)),
    Math.max(0, Math.max(...boxes.map((b) => b.y1)) - (base.VH - M)),
  ].map(Math.ceil);
  return extra.some((e) => e > 0) ? make(pad + extra[0], pad + extra[1], pad + extra[2], pad + extra[3]) : base;
}
export interface FigureFrame {
  cubes: Map<CubesItem, CubeBuilding[]>; x0: number; y0: number; x1: number; y1: number;
  /** linker bzw. oberer Rand (viewBox-Einheiten) */
  pad: number; padTop: number; u: number; VW: number; VH: number; X: (x: number) => number; Y: (y: number) => number; EXT: number;
}

type Cand = [number, number, FigureLabel["anchor"]];

/** Beschriftung einer Zeichnung in viewBox-Einheiten */
export interface FigureLabel {
  key: string; cls: string; x: number; y: number; anchor: "start" | "middle" | "end"; text: string;
  /** eigene Linie(n) in viewBox-Einheiten (Strecke/Gerade, Vieleckseite, Schenkel eines Winkels) – für die Zuordnungsprüfung */
  own?: [[number, number], [number, number]][];
}

/** alle Beschriftungen (Reihenfolge wie in node.items) */
export function figureLabels(node: FigureNode, f: FigureFrame): FigureLabel[] {
  const { X, Y, u } = f;
  const labels: FigureLabel[] = [];
  /** Ausweich-Orte je Beschriftung (entlang der eigenen Linie bzw. im eigenen Winkelraum): der erste freie wird genommen,
   *  wenn der Standardort eine andere Beschriftung überdeckt oder auf einer Linie liegt. Nur Darstellung – taskKey unberührt. */
  const alts = new Map<number, Cand[]>();
  const push = (key: string, cls: string, x: number, y: number, anchor: FigureLabel["anchor"], text: string, cands?: Cand[], own?: FigureLabel["own"]) => {
    labels.push({ key, cls, x, y, anchor, text, ...(own ? { own } : {}) });
    if (cands?.length) alts.set(labels.length - 1, cands);
  };
  const around = (cx: number, cy: number, rx = 14, ry = 16): Cand[] =>
    [[0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], [1, 0], [-1, 0], [0, -1], [0, 1]].map(([dx, dy]) => [cx + dx * rx, cy + dy * ry, dx > 0.35 ? "start" : dx < -0.35 ? "end" : "middle"]);
  node.items.forEach((item, key) => {
    switch (item.k) {
      case "segment": {
        if (!item.label) break;
        const [a, b] = extendLine(item.from, item.to, item.extend, node.width, node.height, EXT);
        const dx = X(b[0]) - X(a[0]);
        const dy = Y(b[1]) - Y(a[1]);
        const len = Math.hypot(dx, dy) || 1;
        // Normale nach oben/links; Strecke: Mitte, Strahl/Gerade: nahe dem Ende
        let nx = -dy / len, ny = dx / len;
        if (ny > 0 || (Math.abs(ny) < 1e-6 && nx > 0)) { nx = -nx; ny = -ny; }
        const t = item.extend ? Math.max(0.5, 1 - 26 / len) : 0.5;
        const at = (tt: number, side: number, off: number): Cand => [X(a[0]) + dx * tt + nx * off * side, Y(a[1]) + dy * tt + ny * off * side, "middle"];
        const ts = item.extend ? [t, t - 0.1, t - 0.2, 0.2, 0.35] : [0.5, 0.35, 0.65, 0.25, 0.75];
        // breite Schrift (z. B. „h = 7,9 dm“) neben fast senkrechten Linien: Abstand nach der Schriftbreite; zuletzt am Ende der Strecke
        const wide = 12 + textWidth(item.label) * Math.abs(nx) * 0.5;
        const tx = dx / len, ty = dy / len;
        const beyond = 8 + (textWidth(item.label) * Math.abs(tx) + FIG_FONT * Math.abs(ty)) / 2;
        const ends: Cand[] = item.extend ? [] : [[X(a[0]) - tx * beyond, Y(a[1]) - ty * beyond, "middle"], [X(b[0]) + tx * beyond, Y(b[1]) + ty * beyond, "middle"]];
        push("l" + key, "fig-label", ...at(t, 1, 15), item.label, [...ts.map((tt) => at(tt, 1, 15)), ...ts.map((tt) => at(tt, -1, 15)), ...ts.map((tt) => at(tt, 1, 26)), ...ts.map((tt) => at(tt, 1, wide)), ...ts.map((tt) => at(tt, -1, wide)), ...ends], [[[X(a[0]), Y(a[1])], [X(b[0]), Y(b[1])]]]);
        break;
      }
      case "circle":
        if (item.label) {
          const cx = X(item.center[0]), cy = Y(item.center[1]), R = item.r * u;
          const at = (deg: number): Cand => { const a = (deg * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a); return [cx + (R + 10) * c, cy - (R + 10) * sn, c > 0.35 ? "start" : c < -0.35 ? "end" : "middle"]; };
          push("l" + key, "fig-label", cx + R * 0.72 + 10, cy - R * 0.72 - 10, "start", item.label, [at(20), at(70), at(135), at(-30), at(-135), at(160)]);
        }
        break;
      case "angle": {
        if (!item.label) break;
        const V: [number, number] = [X(item.at[0]), Y(item.at[1])];
        const { start, sweep, r } = angleArc(item, f);
        const mid = ((start + sweep / 2) * Math.PI) / 180;
        const lr = r + 8 + textWidth(item.label) * 0.45;
        const at = (ang: number, rr: number): Cand => [V[0] + rr * Math.cos(ang), V[1] - rr * Math.sin(ang), "middle"];
        const spread = ((sweep * Math.PI) / 180) * 0.25;
        push("l" + key, "fig-label angle", ...at(mid, lr), item.label, [at(mid, lr + 10), at(mid - spread, lr), at(mid + spread, lr), at(mid, lr + 20), at(mid - spread, lr + 12), at(mid + spread, lr + 12),
          // spitze Winkel: weiter außen bzw. innerhalb des Bogens (näher am Scheitel)
          at(mid, lr + 32), at(mid - spread, lr + 26), at(mid + spread, lr + 26), at(mid, Math.max(10, r - 6 - textWidth(item.label) * 0.45)), at(mid, r * 0.55)], [[V, [X(item.a[0]), Y(item.a[1])]], [V, [X(item.b[0]), Y(item.b[1])]]]);
        break;
      }
      case "polygon": {
        const c = centroid(item.points);
        const area = signedArea(item.points);
        if (item.label) {
          // Flächenname/-inhalt, der breiter ist als die Fläche: seitlich/oben/unten verschoben, zuletzt neben die Fläche
          const cx = X(c[0]), cy = Y(c[1]), xs = item.points.map((p) => X(p[0]));
          const half = textWidth(item.label) / 2;
          const shift: Cand[] = [20, -20, 40, -40, 60, -60].map((dy) => [cx, cy + dy, "middle"]);
          const outside: Cand[] = [Math.max(...xs) + half + 10, Math.min(...xs) - half - 10].flatMap((x) => [0, 22, -22].map((dy): Cand => [x, cy + dy, "middle"]));
          push("l" + key, "fig-label", cx, cy, "middle", item.label, [...shift, ...outside]);
        }
        item.sideLabels?.forEach((text, i) => {
          if (!text) return;
          const p = item.points[i];
          const q = item.points[(i + 1) % item.points.length];
          const mx = (X(p[0]) + X(q[0])) / 2;
          const my = (Y(p[1]) + Y(q[1])) / 2;
          const dx = X(q[0]) - X(p[0]);
          const dy = Y(q[1]) - Y(p[1]);
          const len = Math.hypot(dx, dy) || 1;
          let nx = -dy / len, ny = dx / len;
          // nach außen über den Umlaufsinn (links der Kante liegt bei positivem Flächeninhalt das Innere) –
          // stimmt auch bei nicht konvexen Vielecken (L-Form, Einschnitt); entartet: weg vom Schwerpunkt
          if (area > 1e-9 || (Math.abs(area) <= 1e-9 && (mx - X(c[0])) * nx + (my - Y(c[1])) * ny < 0)) { nx = -nx; ny = -ny; }
          const off = 12 + textWidth(text) * Math.abs(nx) * 0.5;
          const at = (tt: number, extra: number): Cand => [X(p[0]) + dx * tt + nx * (off + extra), Y(p[1]) + dy * tt + ny * (off + extra + 1), "middle"];
          push(`s${key}-${i}`, "fig-label side", mx + nx * off, my + ny * (off + 1), "middle", text, [at(0.35, 0), at(0.65, 0), at(0.5, 10), at(0.25, 0), at(0.75, 0), at(0.35, 10), at(0.65, 10)], [[[X(p[0]), Y(p[1])], [X(q[0]), Y(q[1])]]]);
        });
        break;
      }
      case "point": {
        if (!item.label) break;
        // Ecke eines Vielecks → Name nach außen (weg vom Schwerpunkt), sonst rechts oben
        const owner = node.items.find((other): other is Extract<FigureItem, { k: "polygon" }> => other.k === "polygon" && other.points.some((p) => p[0] === item.at[0] && p[1] === item.at[1]));
        let dx = 0.7, dy = -0.7;
        if (owner) {
          const c = centroid(owner.points);
          const vx = item.at[0] - c[0], vy = item.at[1] - c[1];
          const len = Math.hypot(vx, vy) || 1;
          dx = vx / len; dy = vy / len;
        } else {
          // freier Punkt: Richtung, die möglichst weit weg von Linien und Winkelbögen am Punkt liegt (Standard rechts oben)
          const away = pointLabelDirection(node, item.at);
          dx = away[0]; dy = away[1];
        }
        // senkrecht etwas weiter weg: die Schrift (≈ 16 px hoch) soll das Punktkreuz (± 6 px) nicht berühren
        push("l" + key, "fig-label point", X(item.at[0]) + dx * 14, Y(item.at[1]) + dy * 21, dx > 0.35 ? "start" : dx < -0.35 ? "end" : "middle", item.label, [...around(X(item.at[0]), Y(item.at[1])), ...around(X(item.at[0]), Y(item.at[1]), 24, 26)]);
        break;
      }
      case "text":
        {
          // vom Generator gesetzte Beschriftung: nur kleine Stupser (bleibt an ihrer Kante bzw. Stelle)
          const x = X(item.at[0]), y = Y(item.at[1]);
          const dirs = [[0, -1], [0, 1], [1, 0], [-1, 0], [0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]];
          const nudges: Cand[] = [6, 11].flatMap((d) => dirs.map(([dx, dy]) => [x + dx * d, y + dy * d, "middle"] as Cand));
          // breite Schrift (z. B. „h = 7,9 dm“) rückt seitlich um ihre halbe Breite ab, damit sie die Linie daneben freigibt
          const half = textWidth(item.text) / 2;
          for (const d of [8, 20]) for (const [dx, dy] of dirs) nudges.push([x + dx * (half + d), y + dy * (d + FIG_FONT / 2), "middle"]);
          push("l" + key, "fig-label", x, y, "middle", item.text, nudges);
        }
        break;
      case "cuboid": {
        const k = cuboidCorners(item);
        const mid = (p: Pt, q: Pt): [number, number] => [(X(p[0]) + X(q[0])) / 2, (Y(p[1]) + Y(q[1])) / 2];
        if (item.labels?.a) { const [mx, my] = mid(k.A, k.B); push("a" + key, "fig-label edge", mx, my + 16, "middle", item.labels.a); }
        if (item.labels?.c) { const [mx, my] = mid(k.A, k.D); push("c" + key, "fig-label edge", mx - 10, my, "end", item.labels.c); }
        if (item.labels?.b) { const [mx, my] = mid(k.B, k.F); push("b" + key, "fig-label edge", mx + 10, my + 8, "start", item.labels.b); }
        break;
      }
      case "solid":
        drawSolid(item).labels.forEach((l, i) => push(`s${key}-${i}`, "fig-label edge", X(l.at[0]), Y(l.at[1]), l.anchor as FigureLabel["anchor"], l.text, l.alts?.map((a): Cand => [X(a.at[0]), Y(a.at[1]), a.anchor])));
        break;
      case "cubes":
        (f.cubes.get(item) ?? []).forEach((building, b) => {
          if (!building.label) return;
          const [lx, ly] = cubesLabelAt(building);
          push(`c${key}-${b}`, "fig-label", X(lx), Y(ly), "middle", building.label);
        });
        break;
      case "net": {
        const size = item.size ?? 2;
        item.marks?.forEach((mark, i) => {
          const face = item.faces[mark.face];
          if (face) push(`m${key}-${i}`, "fig-label net", X(face[0] + size / 2), Y(face[1] + size / 2), "middle", mark.text);
        });
        break;
      }
    }
  });
  if (alts.size) {
    const lines = figureLines(node, f);
    const core = (r: LabelRect) => { const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, hw = (r.x1 - r.x0) * 0.35, hh = (r.y1 - r.y0) * 0.35; return { x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh }; };
    const rectOf = (label: FigureLabel) => labelRects([label])[0];
    // Güte eines Orts: Überdeckung ≫ Linie durch die Schrift ≫ näher an fremder Linie (Zuordnung)
    const score = (label: FigureLabel, self: number) => {
      const r = rectOf(label);
      if (!r) return 0;
      const overlaps = labels.filter((other, i) => i !== self && other.text.trim() && rectsHit(r, rectOf(other))).length;
      const hits = lines.filter((l) => segmentHitsRect(l.a, l.b, core(r))).length;
      return overlaps * 100 + hits * 10 + (ambiguous(label, lines) ? 3 : 0);
    };
    // zwei Durchgänge: eine verschobene Beschriftung kann einer späteren Platz machen; nur echte Verbesserungen
    for (let pass = 0; pass < 2; pass++) for (const [index, cands] of alts) {
      let best = score(labels[index], index);
      if (best === 0) continue;
      for (const [x, y, anchor] of cands) {
        const moved: FigureLabel = { ...labels[index], x, y, anchor };
        const value = score(moved, index);
        if (value < best) { best = value; labels[index] = moved; if (value === 0) break; }
      }
    }
  }
  return labels;
}

type Line = { a: [number, number]; b: [number, number] };
const segDist = (p: [number, number], a: [number, number], b: [number, number]) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};
/** Linie l liegt auf der Geraden durch o (Teilstück der eigenen Seite zählt als eigen) */
const onOwn = (l: Line, o: [[number, number], [number, number]]) => {
  const len = Math.hypot(o[1][0] - o[0][0], o[1][1] - o[0][1]) || 1;
  const off = (p: [number, number]) => Math.abs((o[1][0] - o[0][0]) * (p[1] - o[0][1]) - (o[1][1] - o[0][1]) * (p[0] - o[0][0])) / len;
  return off(l.a) < 1.5 && off(l.b) < 1.5;
};
/** Beschriftung liegt näher (3 px Spielraum) an einer fremden Linie als an ihrer eigenen */
function ambiguous(label: FigureLabel, lines: readonly Line[]): boolean {
  if (!label.own?.length) return false;
  const [r] = labelRects([label]);
  if (!r) return false;
  const c: [number, number] = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
  const ownDist = Math.min(...label.own.map(([a, b]) => segDist(c, a, b)));
  const foreign = lines.filter((l) => !label.own!.some((o) => onOwn(l, o)));
  return foreign.some((l) => segDist(c, l.a, l.b) + 3 < ownDist);
}

/** Richtung (Einheitsvektor, y nach unten) für den Namen eines freien Punkts: weg von Linien und Winkeln am Punkt */
function pointLabelDirection(node: FigureNode, at: Pt): [number, number] {
  const dirs: number[] = [];
  const angleOf = (to: Pt) => Math.atan2(-(to[1] - at[1]), to[0] - at[0]);
  const onSegment = (p: Pt, q: Pt) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], len2 = dx * dx + dy * dy;
    if (len2 < 1e-12) return false;
    const t = ((at[0] - p[0]) * dx + (at[1] - p[1]) * dy) / len2;
    return t >= -1e-6 && t <= 1 + 1e-6 && Math.abs((at[0] - p[0]) * dy - (at[1] - p[1]) * dx) / Math.sqrt(len2) < 1e-6;
  };
  const addLine = (p: Pt, q: Pt) => {
    if (!onSegment(p, q)) return;
    for (const end of [p, q]) if (Math.hypot(end[0] - at[0], end[1] - at[1]) > 1e-6) dirs.push(angleOf(end));
  };
  for (const other of node.items) {
    if (other.k === "segment") { const [a, b] = extendLine(other.from, other.to, other.extend, node.width, node.height, EXT); addLine(a, b); }
    if (other.k === "polygon") other.points.forEach((p, i) => addLine(p, other.points[(i + 1) % other.points.length]));
    if (other.k === "angle" && other.at[0] === at[0] && other.at[1] === at[1]) {
      // Winkelbogen samt Beschriftung: Mitte des Winkels meiden
      const a = angleOf(other.a), b = angleOf(other.b);
      let sweep = (((b - a) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      let start = a;
      if ((sweep <= Math.PI) === !!other.reflex) { start = b; sweep = 2 * Math.PI - sweep; }
      dirs.push(start + sweep / 2);
    }
  }
  if (!dirs.length) return [0.7, -0.7];
  const diff = (x: number, y: number) => { const d = Math.abs((((x - y) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)); return Math.min(d, 2 * Math.PI - d); };
  const deg = Math.PI / 180;
  let best = 45 * deg, bestScore = -1;
  for (const cand of [45, 135, -45, -135, 0, 180, 90, -90].map((d) => d * deg)) {
    const score = Math.min(...dirs.map((d) => diff(cand, d)));
    if (score >= 40 * deg) { best = cand; break; }
    if (score > bestScore) { bestScore = score; best = cand; }
  }
  const c = Math.cos(best), s = -Math.sin(best);
  // diagonal wie bisher (0,7), waagerecht/senkrecht volle Länge
  return [Math.abs(c) < 1e-9 ? 0 : c, Math.abs(s) < 1e-9 ? 0 : s];
}

/** Flächeninhalt mit Vorzeichen (Umlaufsinn) */
export const signedArea = (points: readonly Pt[]) => points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** Winkelbogen: Startrichtung, Überstreichung (Grad, mathematisch positiv) und Radius in viewBox-Einheiten */
export function angleArc(item: Extract<FigureItem, { k: "angle" }>, f: Pick<FigureFrame, "X" | "Y" | "u">) {
  const V: [number, number] = [f.X(item.at[0]), f.Y(item.at[1])];
  const dir = (p: Pt) => (Math.atan2(-(f.Y(p[1]) - V[1]), f.X(p[0]) - V[0]) * 180) / Math.PI;
  const da = dir(item.a);
  const db = dir(item.b);
  const ccw = (((db - da) % 360) + 360) % 360;
  // Standard: der Winkel bis 180°; reflex: der andere
  const small = ccw <= 180;
  const [start, sweep] = small !== !!item.reflex ? [da, ccw] : [db, 360 - ccw];
  return { start, sweep, r: clamp((item.r ?? 1.2) * f.u, 18, 60) };
}

/** Rechtecke (viewBox-Einheiten) zu Beschriftungen */
export function labelRects(labels: readonly FigureLabel[]) {
  return labels.filter((label) => label.text.trim()).map((label) => {
    const w = textWidth(label.text), h = FIG_FONT;
    const left = label.anchor === "start" ? label.x : label.anchor === "end" ? label.x - w : label.x - w / 2;
    return { text: label.text, cls: label.cls, x0: left, x1: left + w, y0: label.y - h / 2, y1: label.y + h / 2 };
  });
}
export type LabelRect = ReturnType<typeof labelRects>[number];

/** Beschriftungs-Rechtecke (viewBox-Einheiten = px bei 560 px Breite) für Überdeckungsprüfungen in Generatoren.
 *  Da die Zeichnung bei schmalem Platz als Ganzes verkleinert wird, gilt das Ergebnis für jede Bildschirmbreite. */
export function figureLabelBoxes(node: FigureNode, avail: number = FIG_MAX_W): LabelRect[] {
  return labelRects(figureLabels(node, figureFrame(node, avail)));
}

const rectsHit = (a: LabelRect, b: LabelRect, gap = 0) => a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.y0 < b.y1 + gap && b.y0 < a.y1 + gap;

/** Paare sich überdeckender Beschriftungen (mit Mindestabstand gap) */
export function figureLabelCollisions(node: FigureNode, gap = 2, avail: number = FIG_MAX_W): [string, string][] {
  const boxes = figureLabelBoxes(node, avail);
  const hits: [string, string][] = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (rectsHit(boxes[i], boxes[j], gap)) hits.push([boxes[i].text, boxes[j].text]);
  return hits;
}

/** sichtbare Linien der Zeichnung (viewBox-Einheiten): Strecken, Vieleckseiten, Quader- und Körperkanten */
export function figureLines(node: FigureNode, f: FigureFrame): { a: [number, number]; b: [number, number]; kind: string; dashed: boolean }[] {
  const P = (p: Pt): [number, number] => [f.X(p[0]), f.Y(p[1])];
  const out: { a: [number, number]; b: [number, number]; kind: string; dashed: boolean }[] = [];
  for (const item of node.items) {
    if (item.k === "segment") { const [a, b] = extendLine(item.from, item.to, item.extend, node.width, node.height, EXT); out.push({ a: P(a), b: P(b), kind: "segment", dashed: !!item.dashed }); }
    if (item.k === "polygon") item.points.forEach((p, i) => out.push({ a: P(p), b: P(item.points[(i + 1) % item.points.length]), kind: "polygon", dashed: false }));
    if (item.k === "cuboid") {
      const k = cuboidCorners(item);
      const edges: [Pt, Pt, boolean][] = [[k.E, k.F, true], [k.E, k.H, true], [k.A, k.E, true], [k.A, k.B, false], [k.B, k.C, false], [k.C, k.D, false], [k.D, k.A, false], [k.B, k.F, false], [k.F, k.G, false], [k.G, k.H, false], [k.H, k.D, false], [k.C, k.G, false]];
      for (const [a, b, hidden] of edges) out.push({ a: P(a), b: P(b), kind: "edge", dashed: hidden });
    }
    if (item.k === "solid") for (const edge of drawSolid(item).edges) for (let i = 0; i + 1 < edge.points.length; i++) out.push({ a: P(edge.points[i]), b: P(edge.points[i + 1]), kind: "edge", dashed: !!edge.hidden });
  }
  return out;
}

function segmentHitsRect(p: [number, number], q: [number, number], b: { x0: number; x1: number; y0: number; y1: number }): boolean {
  let t0 = 0, t1 = 1;
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const clip = (pp: number, qq: number) => { if (Math.abs(pp) < 1e-12) return qq >= 0; const r = qq / pp; if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true; };
  return clip(-dx, p[0] - b.x0) && clip(dx, b.x1 - p[0]) && clip(-dy, p[1] - b.y0) && clip(dy, b.y1 - p[1]) && t0 <= t1;
}

/**
 * Figuren-Prüfung für den Selbsttest (Breite in px; bei Handy-Breiten wird wie in FigureView verkleinert):
 * - „Beschriftungen überdecken sich“, „Beschriftung auf einer Linie“ (Kernbereich 70 % der Textbox),
 * - „Beschriftung abgeschnitten“ (außerhalb der Zeichenfläche), „Schrägbild entartet“ (Kanten liegen aufeinander).
 */
export function figureLint(node: FigureNode, width: number = FIG_MAX_W, card = false): string[] {
  const compact = card || !!node.angle || !!node.tool || !!node.compass?.length || !!node.place?.length;
  const f = figureFrame(node, compact ? (width * FIG_FONT) / FIG_MIN_FONT : FIG_MAX_W);
  const rects = labelRects(figureLabels(node, f));
  const issues: string[] = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (rectsHit(rects[i], rects[j])) issues.push(`Beschriftungen überdecken sich: „${rects[i].text}“/„${rects[j].text}“`);
  const lines = figureLines(node, f);
  for (const r of rects) {
    const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, hw = (r.x1 - r.x0) * 0.35, hh = (r.y1 - r.y0) * 0.35;
    // Beschriftung im Inneren eines Vielecks (Flächenname, Maß an einer Hilfslinie) ist erlaubt, nur Linien dürfen nicht durchgehen
    if (lines.some((l) => segmentHitsRect(l.a, l.b, { x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh }))) issues.push(`Beschriftung auf einer Linie: „${r.text}“`);
    if (r.x0 < -1 || r.y0 < -1 || r.x1 > f.VW + 1 || r.y1 > f.VH + 1) issues.push(`Beschriftung abgeschnitten: „${r.text}“`);
  }
  // Zuordnung mehrdeutig: Beschriftung liegt näher an einer fremden Linie als an ihrer eigenen
  for (const label of figureLabels(node, f)) if (label.text.trim() && ambiguous(label, lines)) issues.push(`Beschriftung näher an fremder Linie: „${label.text}“`);
  // aus Einzelstrecken gezeichnetes Schrägbild (gestrichelte verdeckte Kanten) bzw. Körper: Kanten an einer Ecke unter 6° = entartet
  const oblique = node.items.some((item) => item.k === "solid" || item.k === "cuboid" || (item.k === "segment" && item.dashed));
  if (oblique) {
    const edgesAll = lines.filter((l) => Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]) > 10);
    const near = (p: [number, number], q: [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1;
    let flat = false;
    for (let i = 0; i < edgesAll.length && !flat; i++) for (let j = i + 1; j < edgesAll.length && !flat; j++) {
      const A = edgesAll[i], B = edgesAll[j];
      const shared = [[A.a, A.b], [A.b, A.a]].flatMap(([p, pOther]) => [[B.a, B.b], [B.b, B.a]].filter(([q]) => near(p, q)).map(([, qOther]) => [p, pOther, qOther] as const));
      for (const [v, p, q] of shared) {
        const u1 = [p[0] - v[0], p[1] - v[1]], u2 = [q[0] - v[0], q[1] - v[1]];
        const ang = (Math.acos(Math.max(-1, Math.min(1, (u1[0] * u2[0] + u1[1] * u2[1]) / (Math.hypot(u1[0], u1[1]) * Math.hypot(u2[0], u2[1]))))) * 180) / Math.PI;
        // deckungsgleiche/überlappende Linien (doppelt gezeichnet, Teilstück) sind kein Winkel
        const off = Math.abs(u1[0] * u2[1] - u1[1] * u2[0]) / Math.max(Math.hypot(u1[0], u1[1]), Math.hypot(u2[0], u2[1]));
        if (ang < 6 && off > 1.5) { flat = true; break; }
      }
    }
    if (flat) issues.push("Schrägbild entartet: zwei Kanten an einer Ecke fast in einer Flucht (< 6°)");
  }
  // Schrägbild entartet: zwei verschiedene Kanten eines Körpers liegen (teilweise) aufeinander
  const edges = lines.filter((l) => l.kind === "edge" && Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]) > 10);
  outer: for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const A = edges[i], B = edges[j];
    // eine verdeckte (gestrichelte) Kante unter einer sichtbaren ist im Karo-Schrägbild möglich (Quader mit c = b/2: die hintere
    // untere Kante liegt auf der vorderen oberen) und zeichnerisch richtig – nur gleichartige Kanten übereinander sind entartet
    if (A.dashed !== B.dashed) continue;
    const d1 = [A.b[0] - A.a[0], A.b[1] - A.a[1]], d2 = [B.b[0] - B.a[0], B.b[1] - B.a[1]];
    const L1 = Math.hypot(d1[0], d1[1]), L2 = Math.hypot(d2[0], d2[1]);
    if (Math.abs(d1[0] * d2[1] - d1[1] * d2[0]) / (L1 * L2) > 0.03) continue;
    const off = (p: number[]) => Math.abs(d1[0] * (p[1] - A.a[1]) - d1[1] * (p[0] - A.a[0])) / L1;
    if (off(B.a) > 1.5 || off(B.b) > 1.5) continue;
    const t = (p: number[]) => ((p[0] - A.a[0]) * d1[0] + (p[1] - A.a[1]) * d1[1]) / (L1 * L1);
    const overlap = Math.min(1, Math.max(t(B.a), t(B.b))) - Math.max(0, Math.min(t(B.a), t(B.b)));
    if (overlap * L1 > 3) { issues.push("Schrägbild entartet: Kanten liegen aufeinander"); break outer; }
  }
  return issues;
}
