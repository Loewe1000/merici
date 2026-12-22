// Landschaft unter der Kartenstrecke (MapView): Stadt, See, Küste, Berge oder Land.
// Die Strecke (a → b) steht fest; die Landschaft wird um die beiden Orte herum gebaut, sodass Hafen und Strand am Ufer,
// die Festung auf der Insel, die Burg auf dem Hügel, die Mühle am Fluss und der Bahnhof an der Bahnlinie liegen –
// und alle anderen Orte sicher an Land.
import { useId, type ReactNode } from "react";
import type { MapScene, MapSpot } from "../../content/types";

export type P = { x: number; y: number };
export type Box = { x0: number; y0: number; x1: number; y1: number };

const TAU = Math.PI * 2;

function mulberry(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const dist = (p: P, q: P) => Math.hypot(p.x - q.x, p.y - q.y);

function distSeg(p: P, a: P, b: P): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

const distLine = (p: P, line: P[]) => line.reduce((m, q, i) => (i ? Math.min(m, distSeg(p, line[i - 1], q)) : m), Infinity);

function inPoly(p: P, poly: P[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

const inBox = (p: P, box: Box, pad = 0) => p.x >= box.x0 - pad && p.x <= box.x1 + pad && p.y >= box.y0 - pad && p.y <= box.y1 + pad;

/** dichte Punktfolge einer Catmull-Rom-Kurve durch die Stützpunkte */
function spline(pts: P[], closed = false, steps = 10): P[] {
  if (pts.length < 2) return pts;
  const n = pts.length;
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const out: P[] = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

const pathOf = (pts: P[], closed = false) =>
  pts.map((p, i) => `${i ? "L" : "M"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") + (closed ? " Z" : "");

// ---------------------------------------------------------------------------
// Blob (See, Insel, Hügel): Radius je Winkel; Ufer-Orte liegen genau auf dem Rand

type Blob = { c: P; r: (theta: number) => number };

function makeBlob(c: P, R: number, shore: P[], phase: number, wobble = 0.07): Blob | null {
  const wob = (th: number) => R * (1 + wobble * Math.sin(3 * th + phase) + wobble * 0.6 * Math.sin(5 * th + 2 * phase));
  const sigma = 0.6;
  const g = (d: number) => {
    const w = ((d % TAU) + TAU + Math.PI) % TAU - Math.PI;
    return Math.exp(-(w * w) / (2 * sigma * sigma));
  };
  const th = shore.map((p) => Math.atan2(p.y - c.y, p.x - c.x));
  const need = shore.map((p, i) => dist(p, c) - wob(th[i]));
  let coef: number[] = [];
  if (shore.length === 1) coef = [need[0]];
  else if (shore.length === 2) {
    const k = g(th[0] - th[1]);
    const det = 1 - k * k;
    if (det < 0.08) return null;
    coef = [(need[0] - k * need[1]) / det, (need[1] - k * need[0]) / det];
  }
  const r = (t: number) => wob(t) + coef.reduce((s, a, i) => s + a * g(t - th[i]), 0);
  for (let i = 0; i < 36; i++) {
    const v = r((i / 36) * TAU);
    if (v < 0.4 * R || v > 2.2 * R) return null;
  }
  return { c, r };
}

const blobDist = (blob: Blob, p: P) => dist(p, blob.c) - blob.r(Math.atan2(p.y - blob.c.y, p.x - blob.c.x));
const blobPoly = (blob: Blob, n = 72): P[] =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * TAU;
    const r = blob.r(t);
    return { x: blob.c.x + Math.cos(t) * r, y: blob.c.y + Math.sin(t) * r };
  });

// ---------------------------------------------------------------------------

export interface SceneProps {
  W: number;
  H: number;
  a: P;
  b: P;
  scene: MapScene;
  spots: [MapSpot | undefined, MapSpot | undefined];
  /** Flächen, auf die keine Bäume/Deko sollen (Namen, Längenschild, Maßstab, Nordpfeil) */
  keep: Box[];
  /** Mitte der Ortsnamen (zu a und b) */
  labels: [P, P];
  seed: number;
}

/** Landschaft als SVG-Elemente (hinter Strecke und Orten) */
export function MapSceneLayer({ W, H, a, b, scene, spots, keep, labels, seed }: SceneProps) {
  const clip = useId().replace(/:/g, "");
  const rng = mulberry(seed);
  const pts = [a, b];
  const out: ReactNode[] = [];
  const water: P[][] = [];
  const lines: P[][] = [];
  const hills: { c: P; r: number }[] = [];
  const route = (p: P) => distSeg(p, a, b);
  const spotOf = (i: number) => spots[i];
  const isShore = (s: MapSpot | undefined) => s === "ufer" || s === "hafen";
  const ux = (b.x - a.x) / (dist(a, b) || 1), uy = (b.y - a.y) / (dist(a, b) || 1);
  const len = dist(a, b);
  const labelPt = (p: P): P => (p === a ? labels[0] : p === b ? labels[1] : { x: p.x, y: p.y - 20 });

  // ----- Stadt: Straßenraster entlang der Strecke (die Strecke folgt der Hauptstraße)
  if (scene === "stadt") {
    const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const deg = (Math.atan2(uy, ux) * 180) / Math.PI;
    const half = Math.hypot(W, H);
    const n = Math.max(1, Math.round(len / 72));
    const su = len / n;
    const us: number[] = [];
    for (let u = -len / 2 - su * Math.ceil(half / su); u <= half; u += su) us.push(u);
    const sv = 56;
    const vs: number[] = [];
    for (let v = -sv * Math.ceil(half / sv); v <= half; v += sv) vs.push(v);
    const blocks: ReactNode[] = [];
    const parkAt = Math.floor(rng() * 5);
    let count = 0;
    for (let i = 0; i + 1 < us.length; i++) {
      for (let j = 0; j + 1 < vs.length; j++) {
        const hw = (v: number) => (Math.abs(v) < 1 ? 6 : 4);
        const x0 = us[i] + 4, x1 = us[i + 1] - 4;
        const y0 = vs[j] + hw(vs[j]), y1 = vs[j + 1] - hw(vs[j + 1]);
        const park = vs[j] !== 0 && vs[j + 1] !== 0 && count++ % 7 === parkAt;
        blocks.push(<rect key={`${i}-${j}`} className={park ? "map-park" : "map-block"} x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={3} />);
      }
    }
    out.push(<rect key="streets" className="map-streets" x={0} y={0} width={W} height={H} />);
    out.push(<g key="blocks" transform={`translate(${c.x} ${c.y}) rotate(${deg})`}>{blocks}</g>);
  }

  // ----- See: großer See, Ufer-Orte auf dem Ufer, Insel-Orte im Wasser, alle anderen an Land
  if (scene === "see") {
    const shore = pts.filter((_, i) => isShore(spotOf(i)));
    const island = pts.filter((_, i) => spotOf(i) === "insel");
    const land = pts.filter((_, i) => !isShore(spotOf(i)) && spotOf(i) !== "insel");
    const phase = rng() * TAU;
    const samples: P[] = [];
    for (let i = 0; i < 16; i++) for (let j = 0; j < 9; j++) samples.push({ x: ((i + 0.5) / 16) * W, y: ((j + 0.5) / 9) * H });
    const routeSamples = Array.from({ length: 11 }, (_, k) => ({ x: a.x + ((b.x - a.x) * (k + 2)) / 15, y: a.y + ((b.y - a.y) * (k + 2)) / 15 }))
      .filter((p) => shore.every((q) => dist(p, q) > 16));
    let best = null as { blob: Blob; score: number } | null;
    for (const margin of [26, 12]) {
      for (let gx = -4; gx <= 20; gx++) {
        for (let gy = -4; gy <= 14; gy++) {
          const c = { x: (gx / 16) * W, y: (gy / 10) * H };
          for (const R of [0.18, 0.24, 0.3, 0.38, 0.48].map((f) => f * W)) {
            const blob = makeBlob(c, R, shore, phase);
            if (!blob) continue;
            if (island.some((p) => blobDist(blob, p) > -34)) continue;
            if (land.some((p) => blobDist(blob, p) < margin || blobDist(blob, labelPt(p)) < margin / 2)) continue;
            // die Strecke führt übers Land, außer sie muss zur Insel oder verbindet zwei Ufer-Orte
            if (margin > 12 && !island.length && shore.length < 2 && routeSamples.some((p) => blobDist(blob, p) < 8)) continue;
            const f = samples.filter((p) => blobDist(blob, p) < 0).length / samples.length;
            if (f < 0.12) continue;
            const distort = Math.abs(blob.r(0) - R) + Math.abs(blob.r(Math.PI) - R);
            const score = -Math.abs(f - 0.34) - (0.25 * distort) / R - (0.002 * dist(c, { x: W / 2, y: H / 2 })) / 10;
            if (!best || score > best.score) best = { blob, score };
          }
        }
      }
      if (best) break;
    }
    const lake = best?.blob;
    if (lake) {
      const poly = blobPoly(lake);
      water.push(poly);
      out.push(<path key="lake" className="map-water" d={pathOf(spline(poly, true, 3), true)} />);
      for (const p of island) {
        const isle = makeBlob(p, 21, [], phase + 1, 0.12)!;
        out.push(<path key={`isle-${p.x}`} className="map-island" d={pathOf(spline(blobPoly(isle, 24), true, 3), true)} />);
      }
      pts.forEach((p, i) => {
        if (spotOf(i) !== "hafen") return;
        const dx = lake.c.x - p.x, dy = lake.c.y - p.y, d = Math.hypot(dx, dy) || 1;
        out.push(<line key={`pier-${i}`} className="map-pier" x1={p.x} y1={p.y} x2={p.x + (dx / d) * 18} y2={p.y + (dy / d) * 18} />);
      });
    }
  }

  // ----- Küste: Meer im Norden; Ufer-Orte auf der Küstenlinie, alle anderen darunter an Land
  if (scene === "kueste") {
    const anchors: P[] = [];
    const shore = pts.filter((_, i) => isShore(spotOf(i)));
    pts.forEach((p, i) => {
      if (isShore(spotOf(i))) anchors.push(p);
      else
        for (const dx of [-38, 0, 38]) {
          const x = p.x + dx;
          if (shore.every((s) => Math.abs(s.x - x) > 34)) anchors.push({ x, y: Math.max(12, p.y - 58) });
        }
    });
    if (!shore.length) {
      const y0 = Math.max(12, Math.min(H * 0.2, ...anchors.map((p) => p.y)));
      anchors.length = 0;
      for (let i = 0; i <= 6; i++) anchors.push({ x: (i / 6) * W, y: y0 + (rng() - 0.5) * 8 });
    }
    anchors.sort((p, q) => p.x - q.x);
    const first = anchors[0], last = anchors[anchors.length - 1];
    const left = { x: -12, y: Math.max(10, first.y + (first.x > 60 ? (rng() - 0.5) * 30 : 0)) };
    const right = { x: W + 12, y: Math.max(10, last.y + (W - last.x > 60 ? (rng() - 0.5) * 30 : 0)) };
    const all = [left, ...anchors, right];
    // Wellen der Küste in langen Lücken
    const coastAnchors: P[] = [all[0]];
    for (let i = 1; i < all.length; i++) {
      const p = all[i - 1], q = all[i];
      if (q.x - p.x > 90) {
        const lo = Math.min(p.y, q.y);
        coastAnchors.push({ x: (p.x + q.x) / 2, y: Math.max(10, (p.y + q.y) / 2 + (rng() - 0.5) * 16 - (lo === p.y && lo === q.y ? 0 : 0)) });
      }
      coastAnchors.push(q);
    }
    const coast = spline(coastAnchors, false, 8);
    const sea = [...coast, { x: W + 12, y: -12 }, { x: -12, y: -12 }];
    water.push(sea);
    out.push(<path key="sea" className="map-water" d={pathOf(sea, true)} />);
    pts.forEach((p, i) => {
      if (spotOf(i) === "hafen") out.push(<line key={`pier-${i}`} className="map-pier" x1={p.x} y1={p.y} x2={p.x} y2={p.y - 18} />);
    });
  }

  // ----- Linien durch Orte: Fluss, Bahn, Straße – sie enden am Wasser (Küste, Seeufer)
  const wetAt = (q: P) => water.some((poly) => inPoly(q, poly));
  const trimDry = (curve: P[], p: P): P[] => {
    if (!water.length) return curve;
    let k = 0;
    curve.forEach((q, i) => { if (dist(q, p) < dist(curve[k], p)) k = i; });
    let lo = k, hi = k;
    while (lo > 0 && (!wetAt(curve[lo - 1]) || dist(curve[lo - 1], p) < 10)) lo--;
    while (hi < curve.length - 1 && (!wetAt(curve[hi + 1]) || dist(curve[hi + 1], p) < 10)) hi++;
    return curve.slice(lo, hi + 1);
  };
  const throughLine = (i: number, angles: number[], wiggle: number): P[] | null => {
    const p = pts[i], other = pts[1 - i];
    for (const deg of angles) {
      const t = (deg * Math.PI) / 180;
      const dx = ux * Math.cos(t) - uy * Math.sin(t), dy = ux * Math.sin(t) + uy * Math.cos(t);
      const nx = -dy, ny = dx;
      const reach = Math.hypot(W, H);
      const anchors: P[] = [];
      for (let s = -reach; s <= reach + 1; s += 45) {
        const w = s === 0 ? 0 : Math.sin(s / 40 + i) * wiggle;
        anchors.push({ x: p.x + dx * s + nx * w, y: p.y + dy * s + ny * w });
      }
      const curve = spline(anchors, false, 6);
      if (distLine(other, curve) < 38 || distLine(labelPt(other), curve) < 22) continue;
      const dry = trimDry(curve, p);
      if (dry.length < 4) continue;
      return dry;
    }
    return null;
  };
  const bothLine = (wiggle: number): P[] => {
    const nx = -uy, ny = ux;
    const ext = Math.hypot(W, H);
    const m = { x: (a.x + b.x) / 2 + nx * wiggle, y: (a.y + b.y) / 2 + ny * wiggle };
    return spline([{ x: a.x - ux * ext, y: a.y - uy * ext }, { x: a.x - ux * 50, y: a.y - uy * 50 + 6 }, a, m, b, { x: b.x + ux * 50, y: b.y + uy * 50 - 6 }, { x: b.x + ux * ext, y: b.y + uy * ext }], false, 8);
  };
  const featureLines = (spot: MapSpot, angles: number[], wiggle: number): P[][] => {
    const idx = pts.map((_, i) => i).filter((i) => spotOf(i) === spot);
    if (idx.length === 2) return [trimDry(bothLine(wiggle), a)];
    return idx.flatMap((i) => {
      const line = throughLine(i, angles, wiggle);
      return line ? [line] : [];
    });
  };

  const rivers = featureLines("fluss", [90, 75, 105, 60, 120, 45, 135], 14);
  // Land: ein Fluss, auch wenn kein Ort daran liegt – dann so, dass er beide Orte meidet
  if (scene === "land" && !rivers.length) {
    for (const fx of [0.14, 0.86, 0.5, 0.32, 0.68]) {
      const anchors: P[] = [];
      for (let y = -20; y <= H + 20; y += 40) anchors.push({ x: fx * W + Math.sin(y / 45 + seed) * 18, y });
      const curve = spline(anchors, false, 6);
      if (pts.every((p) => distLine(p, curve) > 40 && distLine(labelPt(p), curve) > 26) && keep.every((box) => !curve.some((q) => inBox(q, box, 4)) || box.y0 > H - 60)) {
        rivers.push(curve);
        break;
      }
    }
  }
  for (const [k, river] of rivers.entries()) {
    out.push(<path key={`river-${k}`} className="map-river" d={pathOf(river)} />);
    lines.push(river);
  }

  // kleiner See an einem Ort (Waldsee): der Ort liegt am Ufer, der See liegt nach außen
  pts.forEach((p, i) => {
    if (spotOf(i) !== "see") return;
    const other = pts[1 - i];
    let dx = p.x - other.x, dy = p.y - other.y;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    const t = 0.7 * (dx >= 0 ? 1 : -1);
    const ox = dx * Math.cos(t) - dy * Math.sin(t), oy = dx * Math.sin(t) + dy * Math.cos(t);
    const r = 24;
    const blob = makeBlob({ x: p.x + ox * (r + 2), y: p.y + oy * (r + 2) }, r, [p], seed % 7, 0.1);
    if (!blob) return;
    const poly = blobPoly(blob, 36);
    water.push(poly);
    out.push(<path key={`pond-${i}`} className="map-water" d={pathOf(spline(poly, true, 3), true)} />);
  });

  // Hügel mit Höhenlinien um Gipfel-Orte
  const hillRings = (c: P, maxR: number, key: string, phase: number) => {
    const rings = [15, 29, 43, 57].filter((r) => r <= maxR);
    if (!rings.length) return;
    hills.push({ c, r: rings[rings.length - 1] });
    rings.reverse().forEach((r, k) => {
      const blob = makeBlob(c, r, [], phase + k * 0.3, 0.1)!;
      out.push(<path key={`${key}-${k}`} className="map-hill" d={pathOf(spline(blobPoly(blob, 30), true, 3), true)} />);
    });
  };
  pts.forEach((p, i) => {
    if (spotOf(i) === "gipfel") hillRings(p, Math.min(57, dist(p, pts[1 - i]) - 34, scene === "berg" ? 57 : 43), `peak-${i}`, seed % 5 + i);
  });
  if (scene === "berg") {
    // weitere Hügel, die keinen Ort berühren
    let extra = 0;
    for (let k = 0; k < 40 && extra < 2; k++) {
      const c = { x: (0.08 + 0.84 * rng()) * W, y: (0.12 + 0.76 * rng()) * H };
      const room = Math.min(...pts.map((p) => dist(p, c) - 30), ...pts.map((p) => dist(labelPt(p), c) - 34), route(c) - 22, ...hills.map((h) => dist(h.c, c) - h.r - 8));
      if (room < 29) continue;
      hillRings(c, Math.min(57, room), `hill-${k}`, k);
      extra++;
    }
  }

  const rails = featureLines("bahn", scene === "stadt" ? [90] : [60, 120, 45, 135, 90], scene === "stadt" ? 0 : 10);
  for (const [k, rail] of rails.entries()) {
    out.push(<path key={`rail-${k}`} className="map-rail" d={pathOf(rail)} />);
    out.push(<path key={`ties-${k}`} className="map-rail-ties" d={pathOf(rail)} />);
    lines.push(rail);
  }

  const roads = scene === "stadt" ? [] : featureLines("strasse", [70, 110, 50, 130, 90], 16);
  if ((scene === "land" || scene === "kueste" || scene === "see") && !roads.length) {
    for (const fy of [0.86, 0.14, 0.92]) {
      const anchors: P[] = [];
      for (let x = -20; x <= W + 20; x += 60) anchors.push({ x, y: fy * H + Math.sin(x / 70 + seed) * 10 });
      const curve = spline(anchors, false, 6);
      if (pts.every((p) => distLine(p, curve) > 34 && distLine(labelPt(p), curve) > 20) && !curve.some((q) => water.some((poly) => inPoly(q, poly)))) {
        roads.push(curve);
        break;
      }
    }
  }
  for (const [k, road] of roads.entries()) {
    out.push(<path key={`road-${k}`} className="map-road" d={pathOf(road)} />);
    lines.push(road);
  }

  pts.forEach((p, i) => {
    if (spotOf(i) !== "flughafen") return;
    const deg = (Math.atan2(uy, ux) * 180) / Math.PI + (i ? -35 : 35);
    out.push(
      <g key={`runway-${i}`} transform={`translate(${p.x} ${p.y}) rotate(${deg})`}>
        <rect className="map-runway" x={-40} y={-6} width={80} height={12} rx={2} />
        <line className="map-runway-mark" x1={-34} y1={0} x2={34} y2={0} />
      </g>,
    );
  });

  // Bäume / Wäldchen auf freien Flächen
  const density = { stadt: 0, see: 0.3, kueste: 0.18, berg: 0.55, land: 0.28 }[scene];
  if (density > 0) {
    const trees: ReactNode[] = [];
    const placed: P[] = [];
    const wet = (p: P, m: number) => water.some((poly) => [p, { x: p.x + m, y: p.y }, { x: p.x - m, y: p.y }, { x: p.x, y: p.y + m }, { x: p.x, y: p.y - m }].some((q) => inPoly(q, poly)));
    for (let gx = 0; gx < W; gx += 30) {
      for (let gy = 0; gy < H; gy += 30) {
        if (rng() > density) continue;
        const p = { x: gx + 15 + (rng() - 0.5) * 16, y: gy + 15 + (rng() - 0.5) * 16 };
        const r = 9 + rng() * 6;
        if (p.x < r + 4 || p.x > W - r - 4 || p.y < r + 4 || p.y > H - r - 4) continue;
        if (route(p) < r + 14 || pts.some((q) => dist(q, p) < r + 18)) continue;
        if (keep.some((box) => inBox(p, box, r + 4))) continue;
        if (wet(p, r + 3) || lines.some((line) => distLine(p, line) < r + 9)) continue;
        if (hills.some((h) => dist(h.c, p) < h.r + r + 2)) continue;
        if (placed.some((q) => dist(q, p) < r + 6)) continue;
        placed.push(p);
        trees.push(<circle key={trees.length} cx={p.x} cy={p.y} r={r} />);
      }
    }
    out.push(<g key="trees" className="map-forest">{trees}</g>);
  }

  // Wellen im Wasser
  if (scene === "kueste" || scene === "see") {
    let waves = 0;
    for (let k = 0; k < 60 && waves < (scene === "kueste" ? 5 : 3); k++) {
      const p = { x: (0.06 + 0.88 * rng()) * W, y: (0.06 + 0.88 * rng()) * H };
      const ok = water.some((poly) => [p, { x: p.x - 16, y: p.y }, { x: p.x + 16, y: p.y }, { x: p.x, y: p.y + 10 }, { x: p.x, y: p.y - 10 }].every((q) => inPoly(q, poly)));
      if (!ok || route(p) < 22 || pts.some((q) => dist(q, p) < 30 || dist(labelPt(q), p) < 40) || keep.some((box) => inBox(p, box, 10))) continue;
      out.push(<path key={`wave-${k}`} className="map-wave" d={`M ${p.x - 12} ${p.y} q 6 -5 12 0 t 12 0`} />);
      waves++;
    }
  }

  return (
    <>
      <clipPath id={clip}><rect x={2} y={2} width={W - 4} height={H - 4} rx={11} /></clipPath>
      <g clipPath={`url(#${clip})`}>{out}</g>
    </>
  );
}
