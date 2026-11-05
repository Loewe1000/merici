// 3D-Baustein, Teil 4: statische Fassung. Parallelprojektion einer Szene (solid3.ts) mit verdeckten Kanten (gestrichelt),
// Flächen von hinten nach vorn und Beschriftungen ohne Überdeckung. Liefert fertige Zeichenbefehle in Pixeln (SvgModel) –
// für die SVG-Ansicht (Fallback ohne WebGL, reduzierte Bewegung, Export) und für die Selbsttests. Reines Modul.
import type { Scene3, S3Line, S3Mesh, Tone } from "./solid3";
import { add, cross, dot, len, mul, norm, sub, type V3 } from "./solid3geom";

/** Parallelprojektion: Bild x = R·p, Bild y (nach oben) = U·p; V zeigt zum Betrachter (Projektionsrichtung) */
export interface Proj { R: V3; U: V3; V: V3 }
type XY = [number, number];

/** Ansicht aus Drehung az und Höhe el (Grad): az 0 = Blick von vorn (−y), x nach rechts, z nach oben */
export function projFromView(view: { az: number; el: number }): Proj {
  const a = (view.az * Math.PI) / 180, e = (view.el * Math.PI) / 180;
  return {
    R: [Math.cos(a), Math.sin(a), 0],
    U: [-Math.sin(e) * Math.sin(a), Math.sin(e) * Math.cos(a), Math.cos(e)],
    V: [Math.cos(e) * Math.sin(a), -Math.cos(e) * Math.cos(a), Math.sin(e)],
  };
}
/** Schrägbild von coord3: x₂ nach rechts, x₃ nach oben, x₁ nach vorn-links um den Faktor depth verkürzt unter dem Winkel angle */
export function projSchrag(depth = Math.SQRT1_2, angle = 45): Proj {
  const c = Math.cos((angle * Math.PI) / 180), s = Math.sin((angle * Math.PI) / 180);
  return { R: [-depth * c, 1, 0], U: [-depth * s, 0, 1], V: [1, depth * c, depth * s] };
}
const scr = (pr: Proj, p: V3): XY => [dot(pr.R, p), dot(pr.U, p)];

export interface SvgModel {
  /** Zeichenfläche in Pixeln */
  w: number;
  h: number;
  /** Pixel je Einheit */
  u: number;
  /** Pixel der Mitte des Inhalts (für die 3D-Ansicht, die dieselbe Lage behält) */
  cx: number;
  cy: number;
  fills: { d: string; tone: Tone; op: number; role: string }[];
  strokes: { d: string; tone: Tone; weight: 0 | 1 | 2; hidden: boolean; dashed: boolean; role: S3Line["role"] }[];
  /** hid: Spitze liegt hinter einem durchscheinenden Ebenenstück (blasser) */
  arrows: { d: string; tone: Tone; hid?: boolean }[];
  dots: { x: number; y: number; tone: Tone; hollow: boolean; small?: boolean }[];
  labels: { x: number; y: number; text: string; tone: Tone; role: string; anchor: "start" | "middle" | "end" }[];
  /** Beschriftungen, die sich überdecken (nach der Suche) */
  collisions: string[];
  /** Zahl der sichtbaren / verdeckten Kantenstücke der Körper (Selbsttest) */
  stats: { visible: number; hidden: number };
}

/** Pixelabbildung: px = ox + Bild x · u, py = oy − Bild y · u */
export interface Viewport { u: number; ox: number; oy: number }

// ---------------------------------------------------------------------------
// Kanten aus Gittern

interface Tri { a: V3; b: V3; c: V3; n: V3 }
function trisOf(m: Pick<S3Mesh, "pos" | "idx">): Tri[] {
  const out: Tri[] = [];
  for (let k = 0; k < m.idx.length; k += 3) {
    const P = [0, 1, 2].map((q) => { const j = m.idx[k + q]; return [m.pos[3 * j], m.pos[3 * j + 1], m.pos[3 * j + 2]] as V3; });
    const c = cross(sub(P[1], P[0]), sub(P[2], P[0]));
    const l = len(c);
    if (l < 1e-12) continue;
    out.push({ a: P[0], b: P[1], c: P[2], n: mul(c, 1 / l) });
  }
  return out;
}

export interface MeshEdges {
  /** feste Kanten: Knicke und Ränder */
  hard: [V3, V3][];
  /** glatte Kanten mit den Normalen ihrer zwei Dreiecke (Umriss, wenn eine Seite zum Betrachter zeigt, die andere weg) */
  soft: { a: V3; b: V3; n1: V3; n2: V3 }[];
}
const CREASE = Math.cos((24 * Math.PI) / 180);

/** Kanten eines Gitters: Knicke (Winkel > 24°) und offene Ränder; die übrigen als mögliche Umrisse */
export function meshEdges(m: Pick<S3Mesh, "pos" | "idx">): MeshEdges {
  const tris = trisOf(m);
  let lo = Infinity, hi = -Infinity;
  for (const v of m.pos) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const q = Math.max(1e-9, (hi - lo) * 1e-6);
  const key = (p: V3) => `${Math.round(p[0] / q)},${Math.round(p[1] / q)},${Math.round(p[2] / q)}`;
  const map = new Map<string, { a: V3; b: V3; tris: number[] }>();
  tris.forEach((t, i) => {
    const vs = [t.a, t.b, t.c];
    for (let e = 0; e < 3; e++) {
      const a = vs[e], b = vs[(e + 1) % 3];
      const ka = key(a), kb = key(b);
      if (ka === kb) continue;
      const k = ka < kb ? ka + "|" + kb : kb + "|" + ka;
      const entry = map.get(k);
      if (entry) entry.tris.push(i);
      else map.set(k, { a, b, tris: [i] });
    }
  });
  const hard: [V3, V3][] = [], soft: MeshEdges["soft"] = [];
  for (const e of map.values()) {
    if (e.tris.length !== 2) { hard.push([e.a, e.b]); continue; }
    const n1 = tris[e.tris[0]].n, n2 = tris[e.tris[1]].n;
    if (dot(n1, n2) < CREASE) hard.push([e.a, e.b]);
    else soft.push({ a: e.a, b: e.b, n1, n2 });
  }
  return { hard, soft };
}

/** Punkte, die in den Ausschnitt passen müssen (Körper, Linien, Flächen, Punkte, Beschriftungsanker) */
export function fitPoints(scene: Scene3): V3[] {
  const out: V3[] = [];
  for (const m of scene.meshes) for (let i = 0; i < m.pos.length; i += 3) out.push([m.pos[i], m.pos[i + 1], m.pos[i + 2]]);
  for (const l of scene.lines) if (l.role !== "guide") out.push(...l.pts);
  for (const q of scene.polys) if (q.role !== "cut") out.push(...q.pts);
  for (const d of scene.dots) out.push(d.at);
  for (const l of scene.labels) out.push(l.at);
  return out;
}

// ---------------------------------------------------------------------------
// Sichtbarkeit (Strahl entlang der Projektionsrichtung)

interface Occ { minx: number; maxx: number; miny: number; maxy: number; x0: number; y0: number; x1: number; y1: number; x2: number; y2: number; d0: number; d1: number; d2: number; det: number }
class Occluders {
  list: Occ[] = [];
  constructor(private pr: Proj, private eps: number) {}
  add(t: Tri) {
    const { pr } = this;
    const A = scr(pr, t.a), B = scr(pr, t.b), C = scr(pr, t.c);
    const det = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
    if (Math.abs(det) < 1e-12) return;
    this.list.push({
      minx: Math.min(A[0], B[0], C[0]), maxx: Math.max(A[0], B[0], C[0]), miny: Math.min(A[1], B[1], C[1]), maxy: Math.max(A[1], B[1], C[1]),
      x0: A[0], y0: A[1], x1: B[0], y1: B[1], x2: C[0], y2: C[1], d0: dot(pr.V, t.a), d1: dot(pr.V, t.b), d2: dot(pr.V, t.c), det,
    });
  }
  /** Punkt p liegt hinter einem der Dreiecke (näher am Betrachter) */
  hides(p: V3): boolean {
    const s = scr(this.pr, p);
    const d = dot(this.pr.V, p);
    const px = s[0], py = s[1];
    for (const o of this.list) {
      if (px < o.minx || px > o.maxx || py < o.miny || py > o.maxy) continue;
      const l0 = ((o.y1 - o.y2) * (px - o.x2) + (o.x2 - o.x1) * (py - o.y2)) / o.det;
      const l1 = ((o.y2 - o.y0) * (px - o.x2) + (o.x0 - o.x2) * (py - o.y2)) / o.det;
      const l2 = 1 - l0 - l1;
      const tol = -1e-7;
      if (l0 < tol || l1 < tol || l2 < tol) continue;
      if (l0 * o.d0 + l1 * o.d1 + l2 * o.d2 > d + this.eps) return true;
    }
    return false;
  }
}

// ---------------------------------------------------------------------------
// Durchscheinende Ebenenstücke: was dahinter liegt, wird gestrichelt und blasser gezeichnet (Schulbuch)

export interface PlaneOcc { pts2: XY[]; p0: V3; n: V3; nv: number; eps: number }
/** Ebenenstücke (ebene Vielecke im Raum) als Verdecker für die Projektion pr vorbereiten; Sicht von der Kante: kein Verdecker */
export function planeOccluders(polys: V3[][], pr: Proj): PlaneOcc[] {
  const out: PlaneOcc[] = [];
  for (const q of polys) {
    if (q.length < 3) continue;
    // Normale nach Newell (auch für nicht ganz konvexe Vielecke)
    const n: V3 = [0, 0, 0];
    for (let i = 0; i < q.length; i++) {
      const a = q[i], b = q[(i + 1) % q.length];
      n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const ln = len(n);
    if (ln < 1e-12) continue;
    const nn = mul(n, 1 / ln);
    const nv = dot(nn, pr.V);
    if (Math.abs(nv) < 1e-6 * len(pr.V)) continue;
    let size = 0;
    for (const p of q) size = Math.max(size, len(sub(p, q[0])));
    // Toleranz 0,1 % der Größe: Strecken in der Ebene (Koordinaten gerundet) gelten nicht als „dahinter“
    out.push({ pts2: q.map((p) => scr(pr, p)), p0: q[0], n: nn, nv, eps: Math.max(1e-9, size * 1e-3) });
  }
  return out;
}
function inPoly2(p: XY, poly: XY[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
/** liegt p (aus Sicht des Betrachters) hinter einem der Ebenenstücke? */
export function behindPlane(p: V3, occ: PlaneOcc[], pr: Proj): boolean {
  if (!occ.length) return false;
  const s2 = scr(pr, p);
  for (const o of occ) {
    // Strahl p + s·V (zum Betrachter) trifft die Ebene bei s > 0: die Ebene liegt davor
    const s = dot(o.n, sub(o.p0, p)) / o.nv;
    if (s * Math.abs(o.nv) > o.eps && inPoly2(s2, o.pts2)) return true;
  }
  return false;
}
/**
 * Strecke a→b an allen Ebenenstücken teilen: Teilstücke [t0, t1] mit „hinter einer Ebene“. Geteilt wird am Durchstoßpunkt und dort,
 * wo das Bild der Strecke den Rand eines Ebenenbildes kreuzt; gleichartige Nachbarn werden zusammengefasst.
 */
export function splitBehindPlanes(a: V3, b: V3, occ: PlaneOcc[], pr: Proj): { t0: number; t1: number; hidden: boolean }[] {
  if (!occ.length) return [{ t0: 0, t1: 1, hidden: false }];
  const d = sub(b, a);
  const ts = [0, 1];
  const A = scr(pr, a), B = scr(pr, b);
  const D: XY = [B[0] - A[0], B[1] - A[1]];
  for (const o of occ) {
    const den = dot(o.n, d);
    if (Math.abs(den) > 1e-12) { const t = dot(o.n, sub(o.p0, a)) / den; if (t > 0 && t < 1) ts.push(t); }
    for (let i = 0; i < o.pts2.length; i++) {
      const P = o.pts2[i], Q = o.pts2[(i + 1) % o.pts2.length];
      const E: XY = [Q[0] - P[0], Q[1] - P[1]];
      const den2 = D[0] * E[1] - D[1] * E[0];
      if (Math.abs(den2) < 1e-12) continue;
      const w: XY = [P[0] - A[0], P[1] - A[1]];
      const t = (w[0] * E[1] - w[1] * E[0]) / den2, s = (w[0] * D[1] - w[1] * D[0]) / den2;
      if (t > 0 && t < 1 && s >= -1e-9 && s <= 1 + 1e-9) ts.push(t);
    }
  }
  ts.sort((x, y) => x - y);
  const out: { t0: number; t1: number; hidden: boolean }[] = [];
  for (let i = 0; i + 1 < ts.length; i++) {
    const t0 = ts[i], t1 = ts[i + 1];
    if (t1 - t0 < 1e-9) continue;
    const h = behindPlane(add(a, mul(d, (t0 + t1) / 2)), occ, pr);
    const last = out[out.length - 1];
    if (last && last.hidden === h) last.t1 = t1; else out.push({ t0, t1, hidden: h });
  }
  return out.length ? out : [{ t0: 0, t1: 1, hidden: false }];
}

// ---------------------------------------------------------------------------
// Beschriftungstexte

const VEC = /^\$\\(?:vec|overrightarrow)\{([A-Za-z]{1,2})\}(?:_\{?(\d)\}?)?\$$/;
const SUBS = "₀₁₂₃₄₅₆₇₈₉";
/** „$\vec{v}_{1}$“ → „v⃗₁“ */
export function plainLabel(text: string): string {
  const m = VEC.exec(text);
  return m ? m[1] + "⃗" + (m[2] ? SUBS[Number(m[2])] : "") : text;
}

// ---------------------------------------------------------------------------

const FONT = 15;
/** Helligkeitsstufen der Flächenfüllung */
const NB = 24;
const textW = (t: string) => Math.max(8, [...plainLabel(t)].length * FONT * 0.6 + 4);
interface Box { x: number; y: number; w: number; h: number }
const overlap = (a: Box, b: Box, gap = 1) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
/** Strecke a–b schneidet das Rechteck (Liang-Barsky) */
function segHitsBox(a: XY, b: XY, r: Box): boolean {
  let t0 = 0, t1 = 1;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const clip = (p: number, q: number) => { if (Math.abs(p) < 1e-12) return q >= 0; const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } return true; };
  return clip(-dx, a[0] - r.x) && clip(dx, r.x + r.w - a[0]) && clip(-dy, a[1] - r.y) && clip(dy, r.y + r.h - a[1]);
}
const f1 = (n: number) => n.toFixed(1);

interface Opts {
  /** feste Abbildung (coord3-Schrägbild); sonst passend zur Breite */
  viewport?: Viewport;
  /** verfügbare Breite / Höhe in px für die automatische Anpassung */
  avail?: number;
  maxH?: number;
  /** Rand in px für Beschriftungen */
  margin?: number;
  /** weitere Raumpunkte, die in den Ausschnitt passen müssen (feste Kamera: Punkte aller Zustände eines Reglers) */
  fit?: V3[];
  /** Mindest-Ausschnitt (viewBox-Rechteck), z. B. die Vereinigung der Ausschnitte aller Zustände samt Beschriftungen */
  minBox?: { x0: number; y0: number; x1: number; y1: number };
}

export function svgModel(scene: Scene3, pr: Proj, opts: Opts = {}): SvgModelBox {
  const eps = scene.radius * 2.5e-3 * dot(pr.V, pr.V);
  // Verdeckende Dreiecke: undurchsichtige Körper; Geister verdecken nur ihre eigenen Linien
  const occAll = new Occluders(pr, eps);
  const occGhost = new Map<number, Occluders>();
  const trisByMesh = new Map<S3Mesh, Tri[]>();
  for (const m of scene.meshes) {
    const tris = trisOf(m);
    trisByMesh.set(m, tris);
    if (m.liquid) continue;
    if (m.ghost) {
      const o = occGhost.get(m.part) ?? new Occluders(pr, eps);
      tris.forEach((t) => o.add(t));
      occGhost.set(m.part, o);
    } else tris.forEach((t) => occAll.add(t));
  }
  const hidden = (p: V3, part: number): boolean => occAll.hides(p) || (occGhost.get(part)?.hides(p) ?? false);

  const step = scene.radius / 40;
  const stats = { visible: 0, hidden: 0 };
  type Run = { pts: V3[]; hidden: boolean };
  /** Linienzug in sichtbare und verdeckte Stücke zerlegen */
  const splitPoly = (pts: V3[], part: number): Run[] => {
    const runs: Run[] = [];
    const push = (a: V3, b: V3, h: boolean) => {
      const last = runs[runs.length - 1];
      if (last && last.hidden === h && last.pts.length && len(sub(last.pts[last.pts.length - 1], a)) < 1e-9) last.pts.push(b);
      else runs.push({ pts: [a, b], hidden: h });
    };
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      const L = len(sub(b, a));
      if (L < 1e-12) continue;
      const n = Math.max(1, Math.ceil(L / step));
      let prev = a;
      let prevH = hidden(add(a, mul(sub(b, a), 0.5 / n)), part);
      for (let k = 1; k <= n; k++) {
        const q = add(a, mul(sub(b, a), k / n));
        const h = k < n ? hidden(add(a, mul(sub(b, a), (k + 0.5) / n)), part) : prevH;
        if (k < n && h !== prevH) {
          // Übergang zwischen k−1 und k: Mitte suchen
          let lo = (k - 1) / n, hi = k / n;
          const hl = prevH;
          for (let it = 0; it < 7; it++) {
            const m = (lo + hi) / 2;
            if (hidden(add(a, mul(sub(b, a), m)), part) === hl) lo = m; else hi = m;
          }
          const t = (lo + hi) / 2;
          const cut = add(a, mul(sub(b, a), t));
          push(prev, cut, prevH);
          prev = cut;
          prevH = h;
        }
        if (k === n) { push(prev, q, prevH); }
      }
    }
    return runs;
  };

  // --- Linien sammeln
  interface Stroke { runs: Run[]; line: Pick<S3Line, "tone" | "weight" | "dashed" | "role" | "hidden"> & { arrow?: V3[] } }
  const strokes: Stroke[] = [];
  const addPoly = (pts: V3[], line: Stroke["line"], part: number, occlude: boolean) => {
    if (pts.length < 2) return;
    strokes.push({ runs: occlude ? splitPoly(pts, part) : [{ pts, hidden: false }], line });
  };
  for (const m of scene.meshes) {
    if (m.noEdges || m.liquid) continue;
    const e = meshEdges(m);
    const segs: [V3, V3][] = [...e.hard];
    for (const s of e.soft) {
      const f1_ = dot(s.n1, pr.V), f2_ = dot(s.n2, pr.V);
      if ((f1_ > 1e-9 && f2_ < -1e-9) || (f1_ < -1e-9 && f2_ > 1e-9)) segs.push([s.a, s.b]);
    }
    const line = { tone: m.edgeTone, weight: 1 as const, dashed: false, role: "edge" as const, hidden: m.noHiddenEdges ? "none" as const : "dash" as const };
    // Geister: durchgehende dünne Kanten, verdeckte gestrichelt
    for (const [a, b] of segs) addPoly([a, b], line, m.part, true);
  }
  // Geraden, Strecken, Vektoren und Achsen hinter durchscheinenden Ebenenstücken: gestrichelt (wie verdeckte Kanten)
  const planeOcc = planeOccluders(scene.polys.filter((q) => q.role === "plane" && q.fill > 0).map((q) => q.pts), pr);
  for (const l of scene.lines) {
    const line = { tone: l.tone, weight: l.weight, dashed: l.dashed, role: l.role, hidden: l.hidden, arrow: l.arrow ? l.pts : undefined };
    if (planeOcc.length && !l.occlude && (l.role === "line" || l.role === "axis") && l.pts.length >= 2) {
      const runs: Run[] = [];
      for (let i = 0; i + 1 < l.pts.length; i++) {
        const a = l.pts[i], b = l.pts[i + 1];
        for (const r of splitBehindPlanes(a, b, planeOcc, pr)) {
          const p0 = add(a, mul(sub(b, a), r.t0)), p1 = add(a, mul(sub(b, a), r.t1));
          const last = runs[runs.length - 1];
          if (last && last.hidden === r.hidden) last.pts.push(p1); else runs.push({ pts: [p0, p1], hidden: r.hidden });
        }
      }
      strokes.push({ runs, line: { ...line, hidden: "dash" } });
      continue;
    }
    addPoly(l.pts, line, l.part, l.occlude);
  }
  for (const q of scene.polys) {
    if (!q.outline) continue;
    addPoly([...q.pts, q.pts[0]], { tone: q.tone, weight: q.role === "cut" ? 1 : 0, dashed: q.dashed, role: q.role === "cut" ? "mark" : "line", hidden: "dash" }, -1, q.role === "cut");
  }

  // --- Abbildung festlegen
  const labelsIn = scene.labels;
  const margin = opts.margin ?? 30;
  let vp = opts.viewport;
  const pts2: XY[] = [];
  const eat = (p: V3) => pts2.push(scr(pr, p));
  for (const m of scene.meshes) for (let i = 0; i < m.pos.length; i += 3) eat([m.pos[i], m.pos[i + 1], m.pos[i + 2]]);
  for (const s of strokes) for (const r of s.runs) if (s.line.role !== "guide") for (const p of r.pts) eat(p);
  for (const q of scene.polys) if (q.role !== "cut") for (const p of q.pts) eat(p);
  for (const d of scene.dots) eat(d.at);
  for (const l of labelsIn) eat(l.at);
  for (const p of opts.fit ?? []) eat(p);
  if (!pts2.length) pts2.push([0, 0]);
  const minX = Math.min(...pts2.map((p) => p[0])), maxX = Math.max(...pts2.map((p) => p[0]));
  const minY = Math.min(...pts2.map((p) => p[1])), maxY = Math.max(...pts2.map((p) => p[1]));
  const wU = Math.max(maxX - minX, 1e-9), hU = Math.max(maxY - minY, 1e-9);
  let W: number, H: number;
  if (!vp) {
    const avail = opts.avail ?? 480, maxH = opts.maxH ?? 380;
    const u = Math.min((avail - 2 * margin) / wU, (maxH - 2 * margin) / hU);
    W = Math.round(wU * u + 2 * margin); H = Math.round(hU * u + 2 * margin);
    vp = { u, ox: margin - minX * u, oy: margin + maxY * u };
  } else {
    W = Math.round((maxX - minX) * vp.u + 2 * margin); H = Math.round((maxY - minY) * vp.u + 2 * margin);
  }
  const P = (p: V3): XY => { const s = scr(pr, p); return [vp!.ox + s[0] * vp!.u, vp!.oy - s[1] * vp!.u]; };

  // --- Flächen
  const fills: SvgModel["fills"] = [];
  const Ld = norm(add(add(mul(pr.R, -0.45), mul(pr.U, 0.65)), mul(pr.V, 0.75)));
  const path = (poly: XY[]) => "M" + poly.map((p) => f1(p[0]) + " " + f1(p[1])).join("L") + "Z";
  const meshOrder = [...scene.meshes].sort((m1, m2) => meanDepth(m1, pr) - meanDepth(m2, pr));
  for (const m of meshOrder) {
    const tris = trisByMesh.get(m)!;
    const base = m.ghost ? 0.05 : m.liquid ? 0.28 : 0.1;
    const k = m.ghost || m.liquid ? 0 : 0.2;
    const items = tris.map((t) => {
      const facing = dot(t.n, pr.V);
      if (!m.twoSided && facing <= 1e-9) return null;
      const nn = facing < 0 ? mul(t.n, -1) : t.n;
      const shade = Math.max(0, dot(nn, Ld));
      return { p: [P(t.a), P(t.b), P(t.c)] as XY[], depth: (dot(pr.V, t.a) + dot(pr.V, t.b) + dot(pr.V, t.c)) / 3, bucket: Math.min(NB - 1, Math.floor(shade * NB)), shade };
    }).filter((x): x is NonNullable<typeof x> => !!x);
    if (!items.length) continue;
    if (m.twoSided) {
      // Reihenfolge wichtig: von hinten nach vorn, gleiche Stufen zusammenfassen
      items.sort((x, y) => x.depth - y.depth);
      let cur: typeof items = [];
      const flush = () => { if (cur.length) fills.push({ d: cur.map((x) => path(x.p)).join(""), tone: m.tone, op: round2(base + k * (cur[0].bucket / (NB - 1))), role: "face" }); cur = []; };
      for (const it of items) { if (cur.length && cur[0].bucket !== it.bucket) flush(); cur.push(it); }
      flush();
    } else {
      for (let b = 0; b < NB; b++) {
        const g = items.filter((x) => x.bucket === b);
        if (g.length) fills.push({ d: g.map((x) => path(x.p)).join(""), tone: m.tone, op: round2(base + k * (b / (NB - 1))), role: m.liquid ? "liquid" : "face" });
      }
    }
  }
  for (const q of scene.polys) {
    if (q.fill <= 0) continue;
    fills.push({ d: path(q.pts.map(P)), tone: q.tone, op: q.fill, role: q.role });
  }

  // --- Linien zu Pfaden
  const groups = new Map<string, SvgModel["strokes"][number] & { parts: string[] }>();
  const arrows: SvgModel["arrows"] = [];
  for (const s of strokes) {
    for (const r of s.runs) {
      if (r.hidden && s.line.hidden === "none") continue;
      if (r.pts.length < 2) continue;
      const dd = "M" + r.pts.map((p) => { const q = P(p); return f1(q[0]) + " " + f1(q[1]); }).join("L");
      const hid = r.hidden;
      const key = [s.line.tone, s.line.weight, hid, s.line.dashed, s.line.role].join("|");
      const g = groups.get(key) ?? { d: "", tone: s.line.tone, weight: s.line.weight, hidden: hid, dashed: s.line.dashed, role: s.line.role, parts: [] };
      g.parts.push(dd);
      groups.set(key, g);
      if (s.line.role === "edge") hid ? stats.hidden++ : stats.visible++;
    }
    if (s.line.arrow) {
      const pts = s.line.arrow, n = pts.length;
      const lastRun = s.runs[s.runs.length - 1];
      arrows.push({ d: arrowPath(P(pts[n - 2]), P(pts[n - 1])), tone: s.line.tone, ...(planeOcc.length && lastRun?.hidden && (s.line.role === "line" || s.line.role === "axis") ? { hid: true } : {}) });
    }
  }
  const strokesOut = [...groups.values()].map((g) => ({ d: g.parts.join(""), tone: g.tone, weight: g.weight, hidden: g.hidden, dashed: g.dashed, role: g.role }));
  // verdeckt zuerst
  strokesOut.sort((a, b) => Number(b.hidden) - Number(a.hidden));

  // --- Punkte und Beschriftungen
  const dots = scene.dots.filter((d) => !(d.occlude && hidden(d.at, d.part ?? -1))).map((d) => { const q = P(d.at); return { x: q[0], y: q[1], tone: d.tone, hollow: d.hollow, small: d.small }; });
  const centerPx = P(scene.center);
  const placedBoxes: Box[] = [];
  const pointBoxes: Box[] = dots.filter((d) => !d.small).map((d) => ({ x: d.x - 6, y: d.y - 6, w: 12, h: 12 }));
  const labels: SvgModel["labels"] = [];
  const collisions: string[] = [];
  const faceLabels = labelsIn.filter((l) => l.role === "face");
  const others = labelsIn.filter((l) => l.role !== "face");
  // gezeichnete Linien (ohne Körperkanten, Hilfslinien): Beschriftungen weichen ihnen aus, wo Platz ist
  const segs2: [XY, XY][] = [];
  for (const s of strokes) if (s.line.role !== "edge" && s.line.role !== "guide") for (const r of s.runs) for (let i = 0; i + 1 < r.pts.length; i++) segs2.push([P(r.pts[i]), P(r.pts[i + 1])]);
  const shrink = (b: Box): Box => ({ x: b.x + 1.5, y: b.y + 1.5, w: b.w - 3, h: b.h - 3 });
  // auch der Punkt im rechten Winkel: ein Name daneben läge im Winkelzeichen
  const markBoxes: Box[] = dots.filter((d) => d.small).map((d) => ({ x: d.x - 4, y: d.y - 4, w: 8, h: 8 }));
  const hits = (b: Box) => { const sb = shrink(b); let n = 0; for (const [a, c] of segs2) if (segHitsBox(a, c, sb)) n++; for (const o of markBoxes) if (overlap(sb, o, 0)) n++; return n; };
  const place = (l: Pick<S3Label2, "at" | "text" | "tone" | "role" | "dir" | "along" | "alts">, onFace: boolean) => {
    // Ebenenname: Mitte, sonst die erste freie Ecke (etwas nach innen) – möglichst ohne Linie durch den Namen
    if (l.alts?.length && !onFace) {
      const w0 = textW(l.text), h0 = FONT + 2;
      const boxOf = (at: V3): Box => { const q0 = P(at); return { x: q0[0] - w0 / 2, y: q0[1] - h0 / 2, w: w0, h: h0 }; };
      const free0 = (at: V3) => { const b = boxOf(at); return !placedBoxes.some((o) => overlap(b, o)) && !pointBoxes.some((o) => overlap(b, o)); };
      const free = (at: V3) => free0(at) && hits(boxOf(at)) === 0;
      const at = [l.at, ...l.alts].find(free) ?? [l.at, ...l.alts].find(free0);
      if (at && at !== l.at) l = { ...l, at };
    }
    const q = P(l.at);
    const w = textW(l.text), h = FONT + 2;
    if (onFace) {
      const b: Box = { x: q[0] - w / 2, y: q[1] - h / 2, w, h };
      placedBoxes.push(b);
      labels.push({ x: q[0], y: q[1], text: l.text, tone: l.tone, role: l.role, anchor: "middle" });
      return;
    }
    // Richtung im Bild: aus l.dir, sonst vom Mittelpunkt der Szene weg
    let dirPx: XY;
    const alongPx = l.along ? norm2([dot(pr.R, l.along), -dot(pr.U, l.along)]) : null;
    if (alongPx && Math.hypot(dot(pr.R, l.along!), dot(pr.U, l.along!)) > 1e-6) {
      // senkrecht zur Strecke, bevorzugt nach oben
      dirPx = alongPx[0] > 0 ? [alongPx[1], -alongPx[0]] : [-alongPx[1], alongPx[0]];
      if (dirPx[1] > 1e-9 || (Math.abs(dirPx[1]) <= 1e-9 && dirPx[0] < 0)) dirPx = [-dirPx[0], -dirPx[1]];
    } else if (l.dir) {
      const dx = dot(pr.R, l.dir), dy = -dot(pr.U, l.dir);
      dirPx = Math.hypot(dx, dy) > 1e-6 ? norm2([dx, dy]) : [0, -1];
    } else {
      const d: XY = [q[0] - centerPx[0], q[1] - centerPx[1]];
      dirPx = Math.hypot(d[0], d[1]) > 1 ? norm2(d) : [0, -1];
    }
    const dist = l.role === "num" ? 11 : l.role === "name" ? 26 : l.role === "plane" || l.role === "line" && !l.dir && !l.along ? 0 : 12;
    const base = Math.atan2(dirPx[1], dirPx[0]);
    // Strecke/Pfeil: zuerst die beiden Seiten (nicht schräg auf die Linie)
    const angles = l.along ? [0, Math.PI, 0.35, -0.35, Math.PI - 0.35, Math.PI + 0.35] : [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, Math.PI];
    const tries = angles.flatMap((a) => (dist === 0 ? [[0, 0]] : [[dist, a], [dist + 9, a]]));
    // Körpernamen: bei Platzmangel erst eine Zeile tiefer (versetzt, aber mittig unter dem Körper), dann seitlich
    if (l.role === "name") tries.splice(2, 0, [dist + FONT + 6, 0]);
    let best: { b: Box; x: number; y: number; anchor: "start" | "middle" | "end" } | null = null;
    // Achsen und Zahlen wie bisher; sonst: freie Lage ohne Linie durch den Text bevorzugt (sonst die mit den wenigsten)
    const avoid = l.role !== "num" && l.role !== "axis" && dist > 0;
    let bestHits = Infinity;
    for (const [dd, a] of tries) {
      const ang = base + a;
      const cx = q[0] + Math.cos(ang) * dd, cy = q[1] + Math.sin(ang) * dd;
      const ax = Math.cos(ang);
      const anchor = dd === 0 ? "middle" : ax > 0.35 ? "start" : ax < -0.35 ? "end" : "middle";
      const bx = anchor === "start" ? cx : anchor === "end" ? cx - w : cx - w / 2;
      const by = dd === 0 ? cy - h / 2 : Math.sin(ang) > 0.35 ? cy : Math.sin(ang) < -0.35 ? cy - h : cy - h / 2;
      const b: Box = { x: bx, y: by, w, h };
      const ok = !placedBoxes.some((o) => overlap(b, o)) && !pointBoxes.some((o) => o.x !== q[0] - 6 && overlap(b, o));
      if (!best) best = { b, x: anchor === "start" ? cx : anchor === "end" ? cx : cx, y: by + h / 2, anchor };
      if (ok && avoid) {
        const n = hits(b);
        if (n < bestHits) { bestHits = n; best = { b, x: cx, y: by + h / 2, anchor }; }
        if (n === 0) break;
        continue;
      }
      if (ok) { best = { b, x: cx, y: by + h / 2, anchor }; break; }
      if (dd === 0) break;
    }
    if (!best) return;
    if (placedBoxes.some((o) => overlap(best!.b, o))) collisions.push(l.text);
    placedBoxes.push(best.b);
    labels.push({ x: best.x, y: best.y, text: l.text, tone: l.tone, role: l.role, anchor: best.anchor });
  };
  // Flächenbeschriftung: nur vorn (zum Betrachter gerichtet)
  for (const l of faceLabels) if (!l.normal || dot(l.normal, pr.V) > 0.08 * Math.max(1, len(pr.V))) place(l, true);
  for (const l of others) if (!l.alts) place(l, false);
  for (const l of others) if (l.alts) place(l, false); // Ebenennamen zuletzt: sie weichen den übrigen aus

  // Ausschnitt um Beschriftungen vergrößern
  let growL = 0, growT = 0, growR = 0, growB = 0;
  for (const b of placedBoxes) { growL = Math.max(growL, 4 - b.x); growT = Math.max(growT, 4 - b.y); growR = Math.max(growR, b.x + b.w + 4 - W); growB = Math.max(growB, b.y + b.h + 4 - H); }
  const mb = opts.minBox;
  if (mb) { growL = Math.max(growL, -mb.x0); growT = Math.max(growT, -mb.y0); growR = Math.max(growR, mb.x1 - W); growB = Math.max(growB, mb.y1 - H); }
  // Der Ausschnitt wächst nach allen Seiten per viewBox-Versatz (Pixelangaben bleiben)
  return finish(W, H, vp.u, [vp.ox + ((minX + maxX) / 2) * vp.u, vp.oy - ((minY + maxY) / 2) * vp.u], fills, strokesOut, arrows, dots, labels, collisions, stats, -growL, -growT, growL + growR, growT + growB);
}
type S3Label2 = Scene3["labels"][number];
const round2 = (v: number) => Math.round(v * 100) / 100;
const norm2 = (v: XY): XY => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
function meanDepth(m: S3Mesh, pr: Proj): number {
  let s = 0, n = 0;
  for (let i = 0; i < m.pos.length; i += 3) { s += pr.V[0] * m.pos[i] + pr.V[1] * m.pos[i + 1] + pr.V[2] * m.pos[i + 2]; n++; }
  return n ? s / n : 0;
}
function arrowPath(from: XY, tip: XY, l = 16, w = 6.5): string {
  const dx = tip[0] - from[0], dy = tip[1] - from[1];
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return "";
  const ll = Math.min(l, d * 0.6), ww = w * (ll / l);
  const ux = dx / d, uy = dy / d;
  const bx = tip[0] - ux * ll, by = tip[1] - uy * ll;
  return `M${f1(tip[0])} ${f1(tip[1])}L${f1(bx - uy * ww)} ${f1(by + ux * ww)}L${f1(bx + uy * ww)} ${f1(by - ux * ww)}Z`;
}

/** Vereinigung der Ausschnitte (viewBox-Rechtecke) mehrerer Modelle */
export function unionBox(ms: SvgModelBox[]): { x0: number; y0: number; x1: number; y1: number } {
  return {
    x0: Math.min(...ms.map((m) => m.vx)), y0: Math.min(...ms.map((m) => m.vy)),
    x1: Math.max(...ms.map((m) => m.vx + m.w)), y1: Math.max(...ms.map((m) => m.vy + m.h)),
  };
}

/** viewBox-Versatz (vx, vy) und Zuwachs der Größe: Pixelangaben bleiben, nur der Ausschnitt wächst */
export interface SvgModelBox extends SvgModel { vx: number; vy: number }
function finish(W: number, H: number, u: number, c: XY, fills: SvgModel["fills"], strokes: SvgModel["strokes"], arrows: SvgModel["arrows"], dots: SvgModel["dots"], labels: SvgModel["labels"], collisions: string[], stats: SvgModel["stats"], vx: number, vy: number, dw: number, dh: number): SvgModelBox {
  return { w: W + dw, h: H + dh, u, cx: c[0], cy: c[1], fills, strokes, arrows, dots, labels, collisions, stats, vx, vy };
}
