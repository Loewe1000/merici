// 3D-Baustein, Teil 3: Szene. Aus einem Knoten (t:"solid3d" oder t:"coord3" mit parts/cuts/…) entsteht eine Szene aus
// Gittern, Linien, Flächenstücken, Punkten und Beschriftungen in Raumkoordinaten (z nach oben). Aus derselben Szene zeichnen
// die statische SVG-Fassung (solid3proj.ts: Parallelprojektion, verdeckte Kanten) und die drehbare three.js-Ansicht.
// Reines Modul ohne React und three.js.
import { compileFn } from "./fn";
import type { Coord3Content, Coord3Plane, Solid3Color, Solid3Content, Solid3Cut, Solid3Globe, Solid3Part, Solid3Revolve, Vec2, Vec3 } from "@app/src/content/types";
import {
  add, baseCorners, centroid2, circlePts, coneP, cross, cuboid, cuboidWithHole, cubeBuild, cylinderP, dot, faceInfo, frustumP, lathe, len, lerp, mean, MeshBuilder,
  mul, norm, platonic, polyhedron, prism, pyramid, pyramidFrustum, spherePoint, sphereP, sub, type Built, type FaceInfo, type V3,
} from "./solid3geom";
import { buildNet, foldFaces } from "./solid3net";
import { projFromView, svgModel } from "./solid3proj";

/** Farbtöne der 3D-Zeichnung (Zeichenrollen: accent = Graph 1 blau, coral = Graph 2 orange, violet = Graph 3, muted = Hilfslinie, gold = gelb/Markierung, blue = wie accent) */
export type Tone = "ink" | "accent" | "coral" | "violet" | "muted" | "blue" | "gold";
const ROLE_TONE: Record<string, Tone> = { g1: "accent", g2: "coral", g3: "violet", aux: "muted", mark: "gold", ink: "ink" };
/** Farbe aus dem Inhalt (auch Rollennamen g1 … mark) als Ton */
export const toneOf = (c: Solid3Color | undefined, d: Tone = "ink"): Tone => (c ? ROLE_TONE[c] ?? (c as Tone) : d);
const tone = toneOf;

/** Reihenfolge der Körperfarben (Zeichenrollen): jeder Körper bekommt der Reihe nach seine eigene */
export const BODY_TONES: Tone[] = ["accent", "coral", "violet", "gold"];

export interface S3Mesh {
  part: number;
  /** Farbton der Fläche */
  tone: Tone;
  /** Farbton der Kanten */
  edgeTone: Tone;
  ghost: boolean;
  /** Vorder- und Rückseite zeichnen (offene Gitter, Netze) */
  twoSided: boolean;
  /** Schattierung über Ecken gemittelt (runde Körper) */
  smooth: boolean;
  /** Kanten stehen schon als Linien da (Würfelbau, Netze) */
  noEdges: boolean;
  pos: number[];
  idx: number[];
  /** Flüssigkeit: durchscheinend gefärbt */
  liquid?: boolean;
  /** verdeckte Kanten nicht zeigen */
  noHiddenEdges?: boolean;
}
export interface S3Line {
  pts: Vec3[];
  tone: Tone;
  dashed: boolean;
  /** 0 = dünn, 1 = normal, 2 = kräftig */
  weight: 0 | 1 | 2;
  arrow: boolean;
  /** von Körpern verdeckte Stücke erkennen */
  occlude: boolean;
  /** verdeckte Stücke: gestrichelt zeigen oder weglassen */
  hidden: "dash" | "none";
  /** Körper, zu dem die Linie gehört (Geister-Körper verdecken nur sich selbst) */
  part: number;
  role: "edge" | "aux" | "curve" | "axis" | "tick" | "line" | "guide" | "mark" | "dim" | "net";
}
export interface S3Poly { pts: Vec3[]; tone: Tone; fill: number; dashed: boolean; outline: boolean; role: "plane" | "cut" | "net" | "mark" | "disc" }
export interface S3Dot {
  at: Vec3;
  tone: Tone;
  hollow: boolean;
  /** kleiner Punkt (Marke am rechten Winkel) */
  small?: boolean;
  /** von Körpern verdeckt: nicht zeichnen */
  occlude?: boolean;
  part?: number;
}
export interface S3Label {
  at: Vec3;
  text: string;
  tone: Tone;
  role: "name" | "dim" | "point" | "face" | "axis" | "num" | "plane" | "line" | "angle";
  /** Richtung (Raum), in die die Beschriftung neben dem Anker rückt */
  dir?: Vec3;
  /** Flächenbeschriftung: nur sichtbar, wenn die Fläche zum Betrachter zeigt */
  normal?: Vec3;
  /** Beschriftung einer Strecke/eines Pfeils: Anker in der Mitte, Lage senkrecht zur Bildrichtung dieser Raumrichtung (bevorzugt oben) */
  along?: Vec3;
  /** Ebenenname: weitere Lagen (Ecken des Ebenenstücks), falls die Mitte belegt ist */
  alts?: Vec3[];
}
export interface Scene3 {
  meshes: S3Mesh[];
  lines: S3Line[];
  polys: S3Poly[];
  dots: S3Dot[];
  labels: S3Label[];
  /** Umkugel für Zoom und Maßstäbe */
  center: Vec3;
  radius: number;
  min: Vec3;
  max: Vec3;
  view: { az: number; el: number };
  /** Regler, die diese Szene braucht */
  controls: { fold?: boolean; sweep?: boolean };
  /** Weitere Hinweise (z. B. ein unbegrenzt langer Körper) */
  notes: string[];
}

export interface SceneOpts {
  /** Faltstand der Netze (1 = flach) */
  fold?: number;
  /** Drehwinkel der Rotationsflächen (0…1) */
  sweep?: number;
  /** nur die Zusätze (parts, cuts, rights, angles, spheres, dims) – für das Schrägbild von coord3, das Achsen/Punkte selbst zeichnet */
  extrasOnly?: boolean;
}

/** Ansicht (Grad) mit Sinn: Blick von vorn leicht von oben; mit Koordinatensystem die Schulansicht (x₁ vorn links) */
export const VIEW_SOLID = { az: 28, el: 22 };
export const VIEW_SCHOOL = { az: 116, el: 20 };
export const VIEW_TOP = { az: 0, el: 90 };
/** Netze mit „Falten“: schräg von vorn oben – flach gut lesbar, gefaltet als Körper erkennbar (die Ansicht bleibt beim Falten fest) */
export const VIEW_NET = { az: 24, el: 46 };

type Node = Solid3Content | Coord3Content;
/** die Koordinatenelemente, die coord3 und solid3d gemeinsam haben */
type SpaceLike = Pick<Coord3Content, "points" | "segments" | "vectors" | "lines" | "planes" | "guides" | "numbers"> & { axes?: boolean | { pos?: Vec3; neg?: Vec3 } };

interface PartOut {
  meshes: Omit<S3Mesh, "part">[];
  lines: Omit<S3Line, "part">[];
  polys: S3Poly[];
  dots: S3Dot[];
  labels: S3Label[];
  faces: FaceInfo[];
}
const emptyOut = (): PartOut => ({ meshes: [], lines: [], polys: [], dots: [], labels: [], faces: [] });

const shiftP = (p: V3, d: V3): V3 => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
function shiftOut(o: PartOut, d: V3) {
  for (const m of o.meshes) for (let i = 0; i < m.pos.length; i += 3) { m.pos[i] += d[0]; m.pos[i + 1] += d[1]; m.pos[i + 2] += d[2]; }
  for (const l of o.lines) l.pts = l.pts.map((p) => shiftP(p, d));
  for (const q of o.polys) q.pts = q.pts.map((p) => shiftP(p, d));
  for (const q of o.dots) q.at = shiftP(q.at, d);
  for (const q of o.labels) q.at = shiftP(q.at, d);
  o.faces = o.faces.map((f) => ({ c: shiftP(f.c, d), n: f.n }));
}
function outBox(o: PartOut): { min: V3; max: V3 } {
  const min: V3 = [Infinity, Infinity, Infinity], max: V3 = [-Infinity, -Infinity, -Infinity];
  const eat = (x: number, y: number, z: number) => { if (x < min[0]) min[0] = x; if (y < min[1]) min[1] = y; if (z < min[2]) min[2] = z; if (x > max[0]) max[0] = x; if (y > max[1]) max[1] = y; if (z > max[2]) max[2] = z; };
  for (const m of o.meshes) for (let i = 0; i < m.pos.length; i += 3) eat(m.pos[i], m.pos[i + 1], m.pos[i + 2]);
  for (const l of o.lines) for (const p of l.pts) eat(p[0], p[1], p[2]);
  for (const q of o.polys) for (const p of q.pts) eat(p[0], p[1], p[2]);
  return { min, max };
}

const mid = (a: V3, b: V3): V3 => mul(add(a, b), 0.5);

/** Linie des Körpers (Hilfslinie, Maßkante …) */
function auxLine(o: PartOut, pts: V3[], t: Tone, role: S3Line["role"] = "aux", extra: Partial<Omit<S3Line, "pts" | "part">> = {}) {
  o.lines.push({ pts, tone: t, dashed: true, weight: 1, arrow: false, occlude: true, hidden: "dash", role, ...extra });
}
function dimLabel(o: PartOut, at: V3, text: string | undefined, dir: V3, t: Tone) {
  if (text) o.labels.push({ at, text, tone: t, role: "dim", dir });
}
/**
 * Rechter Winkel nach deutscher Schulkonvention: Viertelkreisbogen zwischen den Schenkeln mit einem Punkt darin (kein Quadrat).
 * a und b sind Richtungen (nicht unbedingt gleich lang); der Bogen liegt in der von beiden aufgespannten Ebene.
 */
export function rightMark(at: V3, a: V3, b: V3, s: number): { arc: V3[]; dot: V3 } {
  const ua = norm(a);
  const w = norm(sub(b, mul(ua, dot(ua, b))));
  const arc = Array.from({ length: 13 }, (_, i) => { const t = (Math.PI / 2) * (i / 12); return add(at, mul(add(mul(ua, Math.cos(t)), mul(w, Math.sin(t))), s)); });
  return { arc, dot: add(at, mul(add(ua, w), s * 0.5)) };
}
/** rechten Winkel in ein PartOut / eine Szene eintragen */
function pushRight(into: { lines: Omit<S3Line, "part">[]; dots: S3Dot[] }, at: V3, a: V3, b: V3, s: number, t: Tone, occlude: boolean) {
  const m = rightMark(at, a, b, s);
  // innen liegende Marken (Fuß der Höhe) folgen der Hilfslinie: verdeckt gestrichelt, der Punkt bleibt stehen
  into.lines.push({ pts: m.arc, tone: t, dashed: false, weight: 0, arrow: false, occlude, hidden: "dash", role: "mark" });
  into.dots.push({ at: m.dot, tone: t, hollow: false, small: true });
}

function toMeshes(b: Built, t: Tone, edgeTone: Tone, ghost: boolean, extra: Partial<Omit<S3Mesh, "pos" | "idx">> = {}): Omit<S3Mesh, "part"> {
  return { tone: t, edgeTone, ghost, twoSided: b.twoSided, smooth: b.smooth, noEdges: b.noEdges, pos: b.mesh.pos, idx: b.mesh.idx, ...extra };
}

// ---------------------------------------------------------------------------
// Körper

function buildPart(p: Solid3Part, params: Required<Pick<SceneOpts, "fold" | "sweep">>, t: Tone): PartOut | null {
  const o = emptyOut();
  const edgeTone: Tone = p.ghost ? t : p.color ? tone(p.color) : "ink";
  const push = (b: Built) => {
    o.meshes.push(toMeshes(b, t, edgeTone, !!p.ghost));
    for (const l of b.lines) o.lines.push({ pts: l, tone: edgeTone, dashed: false, weight: 1, arrow: false, occlude: true, hidden: "none", role: "edge" });
    o.faces = b.faces;
  };
  const L = p.labels ?? {};
  const show = new Set(p.show ?? []);
  switch (p.shape) {
    case "cuboid": case "cube": {
      const a = p.a, b = p.shape === "cube" ? p.a : p.b, c = p.shape === "cube" ? p.a : p.c;
      if (!(a > 0 && b > 0 && c > 0)) return null;
      if (p.open && !p.hole) {
        // offene Schachtel: fünf Flächen, Kanten einzeln; der Rand oben ist der fehlende Deckel (gestrichelt)
        const built = cuboid(a, b, c);
        built.mesh.idx.splice(0, 6);
        built.twoSided = true; built.noEdges = true;
        o.meshes.push(toMeshes(built, t, edgeTone, !!p.ghost));
        const hx = a / 2, hy = b / 2;
        const bot: V3[] = [[-hx, -hy, 0], [hx, -hy, 0], [hx, hy, 0], [-hx, hy, 0]], top: V3[] = bot.map((q) => [q[0], q[1], c] as V3);
        const edge = (pts: V3[], dashed: boolean) => o.lines.push({ pts, tone: edgeTone, dashed, weight: 1, arrow: false, occlude: !dashed, hidden: "dash", role: "edge" });
        edge([...bot, bot[0]], false);
        for (let i = 0; i < 4; i++) edge([bot[i], top[i]], false);
        edge([...top, top[0]], true);
        o.faces = [];
      } else push(p.hole ? cuboidWithHole(a, b, c, p.hole.r, p.hole.axis ?? "y") : cuboid(a, b, c));
      const x = a / 2, y = b / 2;
      // Länge mittig unter der vorderen Unterkante: Richtung fast senkrecht nach unten (mit [0, -1, -0.8] zeigte sie im
      // Schrägbild nach links unten, die Beschriftung endete dann an der Kantenmitte und stand links versetzt)
      dimLabel(o, [0, -y, 0], L.a, [0, -0.3, -1], t);
      dimLabel(o, [x, 0, 0], L.b, [1, 0, -0.8], t);
      // Höhe an der vorderen linken Senkrechten (Umriss in der Standardansicht): rechts davon läge sie auf der Seitenfläche
      dimLabel(o, [-x, -y, c / 2], L.c, [-1, -0.4, 0], t);
      if (p.hole && L.d) {
        const ax = p.hole.axis ?? "y", r = p.hole.r;
        const pts: V3[] = ax === "y" ? [[-r, -y, c / 2], [r, -y, c / 2]] : ax === "z" ? [[-r, 0, c], [r, 0, c]] : [[x, -r, c / 2], [x, r, c / 2]];
        auxLine(o, pts, t, "dim", { dashed: false, hidden: "dash" });
        // Bohrung von vorn: Beschriftung rechts der Mitte – genau über der Mitte kreuzt im Schrägbild die verdeckte hintere Senkrechte
        const at = ax === "y" ? [Math.max(r * 0.5, Math.min(a, c) * 0.15), -y, c / 2] as V3 : mid(pts[0], pts[1]);
        dimLabel(o, at, L.d, ax === "z" ? [0, -1, 1] : [0, -0.2, 1], t);
      }
      break;
    }
    case "cubes": {
      if (!p.cells.length) return null;
      push(cubeBuild(p.cells));
      break;
    }
    case "prism": {
      if (!(p.h > 0)) return null;
      const base = baseCorners(p.base);
      const cc = centroid2(base);
      const pts = base.map((q) => [q[0] - cc[0], q[1] - cc[1]] as Vec2);
      const built = prism(p.base, p.h, !!p.lying);
      push(built);
      const n = pts.length;
      // Kanten der Grundfläche: vorn bei stehend (unten), vorn bei liegend (Fläche an der Vorderseite)
      const front = (q: Vec2, hh = 0): V3 => (p.lying ? [q[0], -p.h / 2 + hh, q[1] - Math.min(...pts.map((r) => r[1]))] : [q[0], q[1], hh]);
      (p.baseLabels ?? []).forEach((text, i) => {
        if (!text || i >= n) return;
        const a = front(pts[i]), b = front(pts[(i + 1) % n]);
        const out = sub(mid(a, b), p.lying ? front(cc.map(() => 0) as unknown as Vec2) : [0, 0, 0]);
        dimLabel(o, mid(a, b), text, p.lying ? [out[0], -0.6, out[2] - 0.0] : [out[0], out[1], -0.5], t);
      });
      if (L.a && n >= 2) { const a = front(pts[0]), b = front(pts[1]); dimLabel(o, mid(a, b), L.a, p.lying ? [0, -1, -0.8] : [0, -1, -0.8], t); }
      const h = p.h;
      if (p.lying) {
        const zmin = -Math.min(...pts.map((r) => r[1]));
        void zmin;
        dimLabel(o, [Math.max(...pts.map((r) => r[0])), 0, 0], L.l ?? L.h, [1, 0, -0.5], t);
      } else {
        const q = pts[1 % n];
        dimLabel(o, [q[0], q[1], h / 2], L.h, [1, -0.4, 0], t);
      }
      break;
    }
    case "pyramid": case "pyramidFrustum": {
      if (!(p.h > 0)) return null;
      const base = baseCorners(p.base);
      const cc = centroid2(base);
      const pts = base.map((q) => [q[0] - cc[0], q[1] - cc[1]] as Vec2);
      const n = pts.length;
      const frustum = p.shape === "pyramidFrustum";
      if (frustum && !(p.k > 0 && p.k < 1)) return null;
      const built = frustum ? pyramidFrustum(p.base, p.h, p.k) : pyramid(p.base, p.h, p.apex);
      push(built);
      const apex: V3 = frustum ? [0, 0, p.h] : [p.apex ? p.apex[0] - cc[0] : 0, p.apex ? p.apex[1] - cc[1] : 0, p.h];
      (p.baseLabels ?? []).forEach((text, i) => {
        if (!text || i >= n) return;
        const a: V3 = [pts[i][0], pts[i][1], 0], b: V3 = [pts[(i + 1) % n][0], pts[(i + 1) % n][1], 0];
        dimLabel(o, mid(a, b), text, [mid(a, b)[0], mid(a, b)[1], -0.5], t);
      });
      if (L.a && n >= 2) dimLabel(o, mid([pts[0][0], pts[0][1], 0], [pts[1][0], pts[1][1], 0]), L.a, [0, -1, -0.8], t);
      const foot: V3 = [apex[0], apex[1], 0];
      if (!frustum && (L.h || show.has("h"))) {
        auxLine(o, [apex, foot], t, "aux");
        const s = Math.min(p.h, Math.max(...pts.map((q) => Math.hypot(q[0], q[1])))) * 0.16;
        pushRight(o, foot, [1, 0, 0], [0, 0, 1], s, t, true);
        dimLabel(o, mid(apex, foot), L.h, [-1, 0, 0], t);
      } else if (frustum && L.h) {
        const top: V3 = [0, 0, p.h];
        auxLine(o, [top, [0, 0, 0]], t, "aux");
        dimLabel(o, mid(top, [0, 0, 0]), L.h, [-1, 0, 0], t);
      }
      if (!frustum && (L.s || show.has("s"))) {
        const v0: V3 = [pts[0][0], pts[0][1], 0];
        auxLine(o, [apex, v0], t, "aux", { dashed: false });
        dimLabel(o, mid(apex, v0), L.s, [-1, -0.5, 0], t);
      }
      break;
    }
    case "cylinder": case "cone": case "frustum": {
      const r1 = p.shape === "frustum" ? p.r1 : p.r, r2 = p.shape === "cylinder" ? p.r : p.shape === "cone" ? 0 : p.r2, h = p.h;
      if (!(r1 > 0 && h > 0) || r2 < 0) return null;
      const prof = p.shape === "cylinder" ? cylinderP(r1, h) : p.shape === "cone" ? coneP(r1, h) : frustumP(r1, r2, h);
      const b = lathe(prof, { seg: 48 });
      push(b);
      // Hilfslinien: Höhe in der Mitte, Radius an der Grundfläche nach rechts, Mantellinie rechts
      if (L.h || show.has("h")) {
        auxLine(o, [[0, 0, h], [0, 0, 0]], t, "aux");
        const s = Math.min(h, r1) * 0.2;
        pushRight(o, [0, 0, 0], [1, 0, 0], [0, 0, 1], s, t, true);
        dimLabel(o, [0, 0, h / 2], L.h, [-1, 0, 0], t);
      }
      if (L.r || show.has("r")) {
        const rr = p.shape === "frustum" || p.shape === "cylinder" || p.shape === "cone" ? r1 : r1;
        auxLine(o, [[0, 0, 0], [rr, 0, 0]], t, "aux", { dashed: false });
        dimLabel(o, [rr / 2, 0, 0], L.r, [0, -1, -0.6], t);
      }
      if (p.shape === "frustum" && L.r2) {
        auxLine(o, [[0, 0, h], [r2, 0, h]], t, "aux", { dashed: false });
        dimLabel(o, [r2 / 2, 0, h], L.r2, [0, -1, 0.6], t);
      }
      if (L.d) {
        auxLine(o, [[-r1, 0, 0], [r1, 0, 0]], t, "aux", { dashed: false });
        dimLabel(o, [0, 0, 0], L.d, [0, -1, -0.6], t);
      }
      if (L.s || show.has("s")) {
        const top: V3 = p.shape === "cone" ? [0, 0, h] : [r2, 0, h];
        auxLine(o, [[r1, 0, 0], top], t, "aux", { dashed: false });
        dimLabel(o, mid([r1, 0, 0], top), L.s, [1, 0, 0.3], t);
      }
      break;
    }
    case "sphere": {
      if (!(p.r > 0)) return null;
      const b = lathe(sphereP(p.r, -90, 90, 24), { seg: 48, smooth: true });
      push(b);
      if (L.r || show.has("r")) {
        auxLine(o, [[0, 0, 0], spherePoint(p.r, 0, 60)], t, "aux", { dashed: false, occlude: false });
        dimLabel(o, mul(spherePoint(p.r, 0, 60), 0.5), L.r, [0, -0.3, 1], t);
      }
      if (L.d) {
        auxLine(o, [[-p.r, 0, 0], [p.r, 0, 0]], t, "aux", { dashed: false, occlude: false });
        dimLabel(o, [0, 0, 0], L.d, [0, -0.3, 1], t);
      }
      if (p.globe) globe(o, p.r, p.globe, p.color);
      break;
    }
    case "hemisphere": {
      if (!(p.r > 0)) return null;
      const prof = [[0, 0] as Vec2, ...sphereP(p.r, 0, 90, 14).map((q) => [q[0], q[1]] as Vec2)];
      // Profil: Mittelpunkt (Achse) → Rand → Kuppel: sphereP beginnt am Rand (r, 0)
      push(lathe(prof, { seg: 48, smooth: false }));
      if (L.r || show.has("r")) {
        auxLine(o, [[0, 0, 0], [p.r, 0, 0]], t, "aux", { dashed: false });
        dimLabel(o, [p.r / 2, 0, 0], L.r, [0, -1, -0.6], t);
      }
      if (L.d) {
        auxLine(o, [[-p.r, 0, 0], [p.r, 0, 0]], t, "aux", { dashed: false });
        dimLabel(o, [0, 0, 0], L.d, [0, -1, -0.6], t);
      }
      break;
    }
    case "poly": {
      push(platonic(p.kind, p.a ?? 1));
      break;
    }
    case "polyhedron": {
      if (p.verts.length < 4 || !p.faces.length || p.faces.some((f) => f.length < 3 || f.some((i) => !p.verts[i]))) return null;
      push(polyhedron(p.verts, p.faces));
      break;
    }
    case "revolve": {
      return revolvePart(p, t, edgeTone, !!p.ghost, params.sweep);
    }
    case "net": {
      return netPart(p, params.fold, t);
    }
    default: return null;
  }
  // Beschriftung auf den Flächen
  (p.faceLabels ?? []).forEach((text, i) => {
    const f = o.faces[i];
    if (f && text) o.labels.push({ at: add(f.c, mul(f.n, 0.001)), text, tone: "ink", role: "face", normal: f.n });
  });
  (p.faceMarks ?? []).forEach((i) => {
    const f = o.faces[i];
    if (!f) return;
    // Markierte Fläche: Gitter dieser Fläche (Dreiecke an f) als Fläche zeigen – über die Flächen der Gitter suchen
    const mesh = o.meshes[0];
    const tris: V3[][] = [];
    for (let k = 0; k < mesh.idx.length; k += 3) {
      const P = [0, 1, 2].map((q) => { const j = mesh.idx[k + q]; return [mesh.pos[3 * j], mesh.pos[3 * j + 1], mesh.pos[3 * j + 2]] as V3; });
      const n = norm(cross(sub(P[1], P[0]), sub(P[2], P[0])));
      if (dot(n, f.n) > 0.999 && Math.abs(dot(sub(mean(P), f.c), f.n)) < 1e-6) tris.push(P);
    }
    for (const tri of tris) o.polys.push({ pts: tri.map((q) => add(q, mul(f.n, 0.002))), tone: "coral", fill: 0.45, dashed: false, outline: false, role: "mark" });
  });
  return o;
}

/** Rotationskörper aus Profil oder Vorschrift */
function revolvePart(p: Solid3Revolve, t: Tone, edgeTone: Tone, ghost: boolean, sweep: number): PartOut | null {
  const o = emptyOut();
  const axis = p.axis ?? (p.fn || p.inner ? "x" : "z");
  let outer: Vec2[] = [], inner: Vec2[] | null = null;
  if (p.fn) {
    const f = compileFn(p.fn);
    const from = p.from ?? 0, to = p.to ?? 1;
    if (!f || !(to > from)) return null;
    const N = 40;
    outer = Array.from({ length: N + 1 }, (_, i) => { const x = from + ((to - from) * i) / N; return [x, Math.abs(f(x)) || 0] as Vec2; });
    if (p.inner) {
      const g = compileFn(p.inner);
      if (!g) return null;
      inner = Array.from({ length: N + 1 }, (_, i) => { const x = from + ((to - from) * i) / N; return [x, Math.abs(g(x)) || 0] as Vec2; });
    }
  } else if (p.profile && p.profile.length >= 2) {
    outer = p.profile.map((q) => [q[0], q[1]] as Vec2);
  } else return null;
  // Profil als (Radius, Position) für lathe (um z); danach für axis "x" die Achsen tauschen
  let prof: Vec2[];
  let closed = false;
  if (inner) {
    // Hohlkörper: außen von from nach to, dann innen zurück
    prof = [...outer.map((q) => [q[1], q[0]] as Vec2), ...[...inner].reverse().map((q) => [q[1], q[0]] as Vec2)];
    closed = true;
  } else if (p.fn) {
    // massiv: Achse am Anfang, Graph, Achse am Ende
    prof = [[0, outer[0][0]], ...outer.map((q) => [q[1], q[0]] as Vec2), [0, outer[outer.length - 1][0]]];
  } else {
    // Gefäß/Profil: Punkte (Position, Radius); Boden auf der Achse schließen, oben offen oder zu
    prof = outer.map((q) => [q[1], q[0]] as Vec2);
    if (prof[0][0] > 1e-12) prof.unshift([0, prof[0][1]]);
    if (!p.open && prof[prof.length - 1][0] > 1e-12) prof.push([0, prof[prof.length - 1][1]]);
  }
  const angle = Math.max(0.02, Math.min(1, sweep)) * 2 * Math.PI;
  const smooth = !!p.fn;
  const swapAxis = (q: V3): V3 => (axis === "x" ? [q[2], q[1], q[0]] : q);
  const built = lathe(prof, { seg: 40, smooth, closed, angle });
  if (p.open) built.twoSided = true;
  const toWorld = (b: Built) => { const pos = b.mesh.pos; for (let i = 0; i < pos.length; i += 3) { const q = swapAxis([pos[i], pos[i + 1], pos[i + 2]]); pos[i] = q[0]; pos[i + 1] = q[1]; pos[i + 2] = q[2]; } if (axis === "x") for (let k = 0; k < b.mesh.idx.length; k += 3) { const tmp = b.mesh.idx[k + 1]; b.mesh.idx[k + 1] = b.mesh.idx[k + 2]; b.mesh.idx[k + 2] = tmp; } };
  toWorld(built);
  const gh = ghost || !!p.discs;
  o.meshes.push(toMeshes(built, t, edgeTone, gh));
  if (p.fill !== undefined && p.open && axis === "z") {
    // Flüssigkeit bis zur Höhe fill: Profil unterhalb der Höhe
    const cut: Vec2[] = [];
    for (let i = 0; i < prof.length; i++) {
      const [r, z] = prof[i];
      if (z <= p.fill + 1e-9) cut.push([r, z]);
      else {
        const prev = prof[i - 1];
        if (prev && prev[1] < p.fill) { const k = (p.fill - prev[1]) / (z - prev[1]); cut.push([prev[0] + (r - prev[0]) * k, p.fill]); }
        break;
      }
    }
    if (cut.length >= 2) {
      cut.push([0, cut[cut.length - 1][1]]);
      const w = lathe(cut.map((q) => [q[0] * 0.995, q[1]] as Vec2), { seg: 56, closed: false });
      o.meshes.push(toMeshes(w, "accent", "accent", false, { liquid: true }));
    }
  }
  // Zylinderscheiben
  if (p.discs && p.fn) {
    const f = compileFn(p.fn)!;
    const from = p.from ?? 0, to = p.to ?? 1, n = Math.max(1, Math.min(40, Math.round(p.discs.n)));
    for (let i = 0; i < n; i++) {
      const x0 = from + ((to - from) * i) / n, x1 = from + ((to - from) * (i + 1)) / n;
      let rr = Math.abs(f(x0));
      for (let k = 0; k <= 16; k++) { const v = Math.abs(f(x0 + ((x1 - x0) * k) / 16)); rr = p.discs.mode === "under" ? Math.min(rr, v) : Math.max(rr, v); }
      if (!(rr > 1e-9)) continue;
      const d = lathe([[0, x0], [rr, x0], [rr, x1], [0, x1]], { seg: 40 });
      toWorld(d);
      // Scheiben in der Körperfarbe (Standard blau, Rolle Graph 1); Maße/Radien heben sich davon in Orange ab
      o.meshes.push(toMeshes(d, t, t, false));
    }
  }
  // Querschnittsfläche am Anfang der Drehung (Fläche, die dreht)
  if (p.sweep && sweep < 0.999 && p.fn) {
    // Die Fläche liegt dort, wo die Drehung beginnt: in der Ebene durch die Achse, Radius nach oben (x-Achse: Ebene y = 0)
    const poly: V3[] = [...outer.map((q) => (axis === "x" ? [q[0], 0, q[1]] : [q[1], 0, q[0]]) as V3), (axis === "x" ? [outer[outer.length - 1][0], 0, 0] : [0, 0, outer[outer.length - 1][0]]) as V3, (axis === "x" ? [outer[0][0], 0, 0] : [0, 0, outer[0][0]]) as V3];
    o.polys.push({ pts: poly, tone: "coral", fill: 0.4, dashed: false, outline: true, role: "mark" });
  }
  if (p.unbounded && axis === "x") {
    const end = outer[outer.length - 1];
    o.labels.push({ at: [end[0], 0, end[1]], text: "…", tone: "ink", role: "dim", dir: [1, 0, 0] });
  }
  return o;
}

/** Farben beschrifteter Kanten, wenn nichts angegeben ist (Strecke und Beschriftung tragen dieselbe Farbe) */
const LABEL_TONES: Tone[] = ["coral", "accent", "violet", "gold"];

/** Netz in der Ebene (Faltstand fold) */
function netPart(p: import("@app/src/content/types").Solid3Net, fold: number, t: Tone): PartOut | null {
  const model = buildNet(p);
  if (!model) return null;
  const o = emptyOut();
  const unfold = p.unfold !== undefined ? Math.min(p.unfold, fold) : fold;
  let faces = foldFaces(model, model.foldable && !p.upright ? unfold : 1);
  // senkrecht: (x, y) → (x, 0, y) auf den Boden gestellt
  if (p.upright) {
    const minY = Math.min(...faces.flat().map((q) => q[1]));
    faces = faces.map((f) => f.map((q) => [q[0], 0, q[1] - minY] as V3));
  }
  const marks = new Set(p.faceMarks ?? p.faces?.map((f, i) => (f.mark ? i : -1)).filter((i) => i >= 0) ?? []);
  const dashedFolds = p.folds ?? p.of?.body === "cutout";
  const ek = (a: Vec2, b: Vec2) => { const k = (q: Vec2) => `${Math.round(q[0] * 1e5)},${Math.round(q[1] * 1e5)}`; const x = k(a), y = k(b); return x < y ? x + "|" + y : y + "|" + x; };
  const hinges = new Set<string>();
  model.faces.forEach((f) => { if (f.hinge && model.foldable) hinges.add(ek(f.hinge[0], f.hinge[1])); });
  const line = (pts: V3[], dashed: boolean) => o.lines.push({ pts, tone: "ink", dashed, weight: dashed ? 0 : 1, arrow: false, occlude: false, hidden: "dash", role: "net" });
  faces.forEach((pts, i) => {
    const b = new MeshBuilder();
    b.face(pts);
    o.meshes.push({ tone: marks.has(i) ? (t === "coral" ? "gold" : "coral") : t, edgeTone: "ink", ghost: false, twoSided: true, smooth: false, noEdges: true, pos: b.pos, idx: b.idx });
    const mf = model.faces[i];
    const n = pts.length;
    // Rand: Kanten, die keine Faltkante sind, als Zug; Faltkanten (einmal, bei der hängenden Fläche) einzeln
    let run: V3[] = [];
    for (let k = 0; k < n; k++) {
      const a = mf.pts[k], c = mf.pts[(k + 1) % n];
      const isHinge = hinges.has(ek(a, c));
      if (isHinge) {
        if (run.length) { line(run, false); run = []; }
        if (mf.hinge && ek(mf.hinge[0], mf.hinge[1]) === ek(a, c)) line([pts[k], pts[(k + 1) % n]], dashedFolds);
      } else {
        if (!run.length) run.push(pts[k]);
        run.push(pts[(k + 1) % n]);
      }
    }
    if (run.length) line(run, false);
    const text = p.faceLabels?.[i] ?? p.faces?.[i]?.label;
    if (text) o.labels.push({ at: mean(pts), text, tone: "ink", role: "face" });
  });
  // Beschriftete Kanten: die Kante wird in der Farbe der Beschriftung nachgezogen (folgt dem Falten), Strecke und Text gehören so zusammen
  const edgeLabel = (face: number, edge: number, text: string, color: Tone) => {
    const pts = faces[face];
    if (!pts) return;
    const a = pts[edge % pts.length], b = pts[(edge + 1) % pts.length];
    const m = mid(a, b);
    o.lines.push({ pts: [a, b], tone: color, dashed: false, weight: 2, arrow: false, occlude: true, hidden: "dash", role: "dim" });
    o.labels.push({ at: m, text, tone: color, role: "dim", dir: sub(m, mean(pts)) });
  };
  (p.edgeLabels ?? []).forEach((e, k) => edgeLabel(e.face, e.edge, e.text, e.color ? tone(e.color) : LABEL_TONES[k % LABEL_TONES.length]));
  let nFace = 0;
  p.faces?.forEach((f, i) => {
    (f.edgeLabels ?? []).forEach((text, k) => {
      if (!text) return;
      edgeLabel(i, k, text, LABEL_TONES[((p.edgeLabels?.length ?? 0) + nFace++) % LABEL_TONES.length]);
    });
  });
  return o;
}

/** Gradnetz, Kreise, Orte und Wege auf einer Kugel (Radius R, Mittelpunkt im Ursprung) */
function globe(o: PartOut, R: number, g: Solid3Globe, color: Solid3Color | undefined) {
  const r = R * 1.003;
  const t = tone(color, "accent");
  void t;
  const step = g.grid === false ? 0 : g.grid ?? 30;
  const push = (pts: V3[], tn: Tone, weight: 0 | 1 | 2, hidden: "dash" | "none", dashed = false) =>
    o.lines.push({ pts, tone: tn, dashed, weight, arrow: false, occlude: true, hidden, role: "curve" });
  const parallel = (lat: number, lon0 = -180, lon1 = 180, n = 72) => Array.from({ length: n + 1 }, (_, i) => spherePoint(r, lat, lon0 + ((lon1 - lon0) * i) / n));
  const meridian = (lon: number, n = 48) => Array.from({ length: n + 1 }, (_, i) => spherePoint(r, -90 + (180 * i) / n, lon));
  if (step > 0) {
    for (let lat = -90 + step; lat < 90; lat += step) if (Math.abs(lat) > 1e-9) push(parallel(lat), "muted", 0, "none");
    for (let lon = -180; lon < 180; lon += step) push(meridian(lon), "muted", 0, "none");
  }
  if (g.equator !== false && step > 0) push(parallel(0), "ink", 1, "dash");
  for (const c of g.circles ?? []) {
    const tn = tone(c.color, "coral");
    if (c.lat !== undefined) {
      push(parallel(c.lat), tn, 2, "dash");
      // Breitenkreis (nicht Äquator): Name zum Pol hin dicht am eigenen Kreis, nicht zwischen zwei Kreisen
      if (c.label) o.labels.push({ at: spherePoint(r, c.lat, 0), text: c.label, tone: tn, role: "line", dir: c.lat > 0 ? [0, 0, 1] : c.lat < 0 ? [0, 0, -1] : [0, -1, 0] });
    } else if (c.lon !== undefined) {
      push(c.full ? [...meridian(c.lon), ...meridian(c.lon + 180).reverse()] : meridian(c.lon), tn, 2, "dash");
      if (c.label) o.labels.push({ at: spherePoint(r, 40, c.lon), text: c.label, tone: tn, role: "line", dir: [0, -1, 0] });
    }
  }
  for (const a of g.arcs ?? []) {
    const tn = tone(a.color, "coral");
    if (a.kind === "great") {
      const p = spherePoint(1, a.from[0], a.from[1]), q = spherePoint(1, a.to[0], a.to[1]);
      const ang = Math.acos(Math.max(-1, Math.min(1, dot(p, q))));
      // fast gegenüberliegende Punkte: Weg über den Pol (die Ebene ist nicht eindeutig) – Hilfspunkt am Pol
      let pts: V3[];
      const n = 48;
      const slerp = (u: V3, v: V3, k: number, w: number): V3 => (Math.sin(w) < 1e-6 ? u : add(mul(u, Math.sin((1 - k) * w) / Math.sin(w)), mul(v, Math.sin(k * w) / Math.sin(w))));
      if (Math.abs(ang - Math.PI) < 1e-4) {
        const pole: V3 = [0, 0, a.from[0] >= 0 ? 1 : -1];
        const half = (u: V3, v: V3) => Array.from({ length: n / 2 + 1 }, (_, i) => slerp(u, v, i / (n / 2), Math.PI / 2));
        pts = [...half(p, pole), ...half(pole, q).slice(1)];
      } else pts = Array.from({ length: n + 1 }, (_, i) => slerp(p, q, i / n, ang));
      pts = pts.map((u) => mul(norm(u), r * 1.002));
      push(pts, tn, 2, "dash", a.dashed);
      if (a.label) o.labels.push({ at: pts[Math.floor(pts.length / 2)], text: a.label, tone: tn, role: "line", dir: [0, -0.3, 1] });
    } else {
      let d = a.to[1] - a.from[1];
      while (d > 180) d -= 360;
      while (d < -180) d += 360;
      const pts = Array.from({ length: 49 }, (_, i) => spherePoint(r * 1.002, a.from[0], a.from[1] + (d * i) / 48));
      push(pts, tn, 2, "dash", a.dashed);
      if (a.label) o.labels.push({ at: pts[24], text: a.label, tone: tn, role: "line", dir: [0, -0.3, -1] });
    }
  }
  for (const pt of g.points ?? []) {
    const at = spherePoint(r, pt.lat, pt.lon);
    o.dots.push({ at, tone: tone(pt.color, "ink"), hollow: !!pt.hollow });
    if (pt.label) o.labels.push({ at, text: pt.label, tone: tone(pt.color, "ink"), role: "point", dir: at });
  }
  if (g.poles) {
    o.dots.push({ at: [0, 0, r], tone: "ink", hollow: false }, { at: [0, 0, -r], tone: "ink", hollow: false });
    o.labels.push({ at: [0, 0, r], text: "N", tone: "ink", role: "point", dir: [0, 0, 1] }, { at: [0, 0, -r], text: "S", tone: "ink", role: "point", dir: [0, 0, -1] });
  }
  if (g.center) {
    o.dots.push({ at: [0, 0, 0], tone: "ink", hollow: false });
    o.labels.push({ at: [0, 0, 0], text: g.center, tone: "ink", role: "point", dir: [-1, 0, -0.3] });
  }
}

// ---------------------------------------------------------------------------
// Ebene ∩ Gitter, Ebene ∩ Kasten

/** Streckenzüge, in denen die Ebene (p, n) die Dreiecke der Gitter schneidet */
export function sectionLines(meshes: Pick<S3Mesh, "pos" | "idx">[], p: V3, n: V3): V3[][] {
  const segs: [V3, V3][] = [];
  const seen = new Set<string>();
  const qk = (q: V3) => q.map((v) => Math.round(v * 1e6)).join(",");
  for (const m of meshes) {
    for (let k = 0; k < m.idx.length; k += 3) {
      const P = [0, 1, 2].map((q) => { const j = m.idx[k + q]; return [m.pos[3 * j], m.pos[3 * j + 1], m.pos[3 * j + 2]] as V3; });
      const d = P.map((q) => dot(sub(q, p), n));
      const pts: V3[] = [];
      // Ecken auf der Ebene und Kanten, die sie durchstößt; liegt das ganze Dreieck in der Ebene, gibt es keine Linie
      if (d.every((x) => Math.abs(x) <= 1e-9)) continue;
      for (let e = 0; e < 3; e++) {
        const a = e, b = (e + 1) % 3;
        if (Math.abs(d[a]) <= 1e-9) pts.push(P[a]);
        else if ((d[a] > 0 && d[b] < -1e-9) || (d[a] < 0 && d[b] > 1e-9)) pts.push(lerp(P[a], P[b], d[a] / (d[a] - d[b])));
      }
      if (pts.length >= 2 && len(sub(pts[0], pts[1])) > 1e-9) {
        const ka = qk(pts[0]), kb = qk(pts[1]), key = ka < kb ? ka + "|" + kb : kb + "|" + ka;
        if (!seen.has(key)) { seen.add(key); segs.push([pts[0], pts[1]]); }
      }
    }
  }
  // zu Zügen verketten
  const key = (q: V3) => q.map((v) => Math.round(v * 1e5)).join(",");
  const used = new Array(segs.length).fill(false);
  const byEnd = new Map<string, number[]>();
  segs.forEach((s, i) => { for (const e of s) { const k = key(e); byEnd.set(k, [...(byEnd.get(k) ?? []), i]); } });
  const out: V3[][] = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const chain: V3[] = [segs[i][0], segs[i][1]];
    for (let guard = 0; guard < 5000; guard++) {
      const end = chain[chain.length - 1];
      const next = (byEnd.get(key(end)) ?? []).find((j) => !used[j]);
      if (next === undefined) break;
      used[next] = true;
      const [a, b] = segs[next];
      chain.push(key(a) === key(end) ? b : a);
    }
    out.push(chain);
  }
  return out;
}

/** Ebene (p, n) ∩ Quader [min, max]: Vieleck der Schnittfläche (in Umlaufreihenfolge) */
export function planeBoxPolygon(p: V3, n: V3, min: V3, max: V3): V3[] {
  const c: V3[] = [];
  const corner = (i: number, j: number, k: number): V3 => [i ? max[0] : min[0], j ? max[1] : min[1], k ? max[2] : min[2]];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) for (let ax = 0; ax < 3; ax++) {
    const idx = [i, j, k];
    if (idx[ax] === 1) continue;
    const nx = [...idx]; nx[ax] = 1;
    const a = corner(i, j, k), b = corner(nx[0], nx[1], nx[2]);
    const da = dot(sub(a, p), n), db = dot(sub(b, p), n);
    if ((da > 1e-9 && db < -1e-9) || (da < -1e-9 && db > 1e-9)) c.push(lerp(a, b, da / (da - db)));
    else if (Math.abs(da) <= 1e-9 && !c.some((q) => len(sub(q, a)) < 1e-9)) c.push(a);
    else if (Math.abs(db) <= 1e-9 && !c.some((q) => len(sub(q, b)) < 1e-9)) c.push(b);
  }
  if (c.length < 3) return c;
  const m = mean(c);
  const nn = norm(n);
  const e1 = norm(sub(c[0], m)), e2 = cross(nn, e1);
  return [...c].sort((a, b) => Math.atan2(dot(sub(a, m), e2), dot(sub(a, m), e1)) - Math.atan2(dot(sub(b, m), e2), dot(sub(b, m), e1)));
}

// ---------------------------------------------------------------------------
// Szene

const planeCorners = (pl: Coord3Plane): Vec3[] => {
  if (pl.points) return pl.points;
  const [r0, r1] = pl.r ?? [0, 1], [s0, s1] = pl.s ?? [0, 1];
  const at = (r: number, s: number): Vec3 => [0, 1, 2].map((k) => pl.p[k] + r * pl.u[k] + s * pl.v[k]) as Vec3;
  return [at(r0, s0), at(r1, s0), at(r1, s1), at(r0, s1)];
};

/** Achsenlängen wie coord3: positive/negative Länge je Achse */
export function axesExtent(pts: Vec3[], explicit?: { pos?: Vec3; neg?: Vec3 }): { pos: Vec3; neg: Vec3 } {
  const pos: Vec3 = [2, 2, 2], neg: Vec3 = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const max = Math.max(0, ...pts.map((p) => p[k])), min = Math.min(0, ...pts.map((p) => p[k]));
    pos[k] = Math.max(2, Math.ceil(max - 1e-9) + 1);
    neg[k] = min < -1e-9 ? Math.ceil(-min - 1e-9) + 1 : 0;
  }
  return { pos: explicit?.pos ?? pos, neg: explicit?.neg ?? neg };
}

/** Zahlen an den Achsen sparsam: nur jede n-te Marke, höchstens zwei Zahlen je Richtung (Achsenlänge n: 1–2 → alle, 3–5 → 2, 6–7 → 3, 8 → 3, 9 → 4 …) */
export function axisLabelStep(n: number): number {
  return Math.max(1, Math.ceil((n + 1) / 3));
}

/** Farbe je Körper: ausdrücklich gesetzte bleiben; die übrigen bekommen der Reihe nach eigene (Geister grau, Netze wie der Körper, zu dem sie gehören) */
export function partColors(parts: Solid3Part[]): Tone[] {
  const used = new Set<string>(parts.map((p) => p.color).filter((c): c is Solid3Color => !!c).map((c) => tone(c)));
  const pool = BODY_TONES.filter((c) => !used.has(c));
  const free = pool.length ? pool : BODY_TONES;
  let k = 0;
  const out: Tone[] = [];
  parts.forEach((p, i) => {
    if (p.color) { out.push(tone(p.color)); return; }
    if (p.ghost) { out.push("muted"); return; }
    if (p.shape === "net" && p.of) {
      const body = p.of.body;
      const j = parts.findIndex((q, qi) => qi < i && !q.ghost && q.shape === body);
      if (j >= 0) { out.push(out[j]); return; }
    }
    out.push(free[k++ % free.length]);
  });
  return out;
}

const sub1 = (s: string) => s; // Platzhalter für Namen mit Tiefstellung (x₁ …)
const AXNAME = ["x₁", "x₂", "x₃"].map(sub1);

export function buildScene(node: Node, opts: SceneOpts = {}): Scene3 {
  const params = { fold: opts.fold ?? 1, sweep: opts.sweep ?? 1 };
  const parts = node.parts ?? [];
  const noLabels = !!node.noLabels;
  const scene: Scene3 = { meshes: [], lines: [], polys: [], dots: [], labels: [], center: [0, 0, 0], radius: 1, min: [0, 0, 0], max: [0, 0, 0], view: VIEW_SOLID, controls: {}, notes: [] };

  // --- Körper bauen und anordnen
  const colors = partColors(parts);
  const outs: (PartOut | null)[] = parts.map((p, i) => buildPart(p, params, colors[i]));
  const solids = node.t === "solid3d";
  const gaps: { w: number }[] = [];
  // Anordnung nach den Maßen im Ausgangszustand (flaches Netz, ganze Drehung): so wandern die Körper beim Falten/Drehen nicht
  const refOuts = params.fold === 1 && params.sweep === 1 ? outs : parts.map((p, i) => buildPart(p, { fold: 1, sweep: 1 }, colors[i]));
  const boxes = refOuts.map((o) => (o ? outBox(o) : null));
  boxes.forEach((b) => gaps.push({ w: b ? b.max[0] - b.min[0] : 0 }));
  const floating = parts.map((p, i) => !!outs[i] && p.at === undefined && !p.onTop);
  const floatIdx = parts.map((_, i) => i).filter((i) => floating[i]);
  const nFloat = floatIdx.length;
  const maxW = Math.max(0, ...gaps.map((g) => g.w));
  const spread = node.t === "solid3d" ? node.spread : undefined;
  const gap = typeof spread === "number" ? spread : maxW * 0.45;
  // Anordnung nebeneinander: je Zeile `columns` Körper, weitere Zeilen dahinter
  const cols = Math.max(1, Math.min(nFloat || 1, Math.round(node.t === "solid3d" ? node.columns ?? nFloat : nFloat) || nFloat || 1));
  const rowW: number[] = [];
  floatIdx.forEach((i, k) => { const r = Math.floor(k / cols); rowW[r] = (rowW[r] ?? -gap) + gaps[i].w + gap; });
  const cursor = rowW.map((w) => -w / 2);
  const slot = new Map<number, { x: number; row: number }>();
  floatIdx.forEach((i, k) => { const r = Math.floor(k / cols); slot.set(i, { x: cursor[r], row: r }); cursor[r] += gaps[i].w + gap; });
  const maxD = Math.max(0, ...boxes.map((bx) => (bx ? bx.max[1] - bx.min[1] : 0)));
  const maxH = Math.max(0, ...boxes.map((bx) => (bx ? bx.max[2] - bx.min[2] : 0)));
  const rowStep = Math.max(maxD * 1.5, maxH * 2.2) + gap * 0.3;
  let prevTop = 0, prevAt: V3 = [0, 0, 0];
  const placed: { at: V3; top: number }[] = [];
  parts.forEach((p, i) => {
    const o = outs[i];
    if (!o) { placed.push({ at: prevAt, top: prevTop }); return; }
    const box = boxes[i]!;
    let at: V3 = p.at ?? [0, 0, 0];
    if (p.onTop) at = [prevAt[0] + (p.at?.[0] ?? 0), prevAt[1] + (p.at?.[1] ?? 0), prevTop + (p.at?.[2] ?? 0)];
    else if (floating[i] && solids && spread !== false && nFloat > 1) {
      // nebeneinander auf dem Boden: x-Mitte, y-Mitte (je Zeile gestaffelt) und Unterkante (Kugeln werden angehoben)
      const sl = slot.get(i)!;
      at = [sl.x + (box.max[0] - box.min[0]) / 2 - (box.max[0] + box.min[0]) / 2, sl.row * rowStep - (box.max[1] + box.min[1]) / 2, -box.min[2]];
    }
    // Revolve mit Achse x und Netze behalten ihre Koordinaten
    const absolute = p.shape === "revolve" && (p.axis ?? (p.fn ? "x" : "z")) === "x";
    const d: V3 = absolute && !p.at ? [0, 0, 0] : at;
    shiftOut(o, d);
    const nb = outBox(o);
    placed.push({ at: d, top: nb.max[2] });
    prevTop = nb.max[2]; prevAt = [d[0], d[1], d[2]];
    // Name unter dem Körper
    if (p.name && !noLabels) o.labels.push({ at: [(nb.min[0] + nb.max[0]) / 2, nb.min[1], nb.min[2]], text: p.name, tone: colors[i], role: "name", dir: [0, -1, -1.2] });
    // Falten-Schieber nur, wenn sich das Netz wirklich zu einem Körper faltet (nicht beim stehenden Mantel, nicht bei Netzen zur Auswahl ohne Faltwinkel)
    if (p.shape === "net" && !p.upright) { const m = buildNet(p); if (m?.foldable) scene.controls.fold = true; }
    if (p.shape === "revolve" && p.sweep) scene.controls.sweep = true;
    if (p.shape === "revolve" && p.unbounded) scene.notes.push("unbegrenzt");
    o.meshes.forEach((m) => scene.meshes.push({ ...m, part: i, noHiddenEdges: p.hiddenEdges === false }));
    if (p.hiddenEdges === false) for (const l of o.lines) if (l.role === "edge") l.hidden = "none";
    o.lines.forEach((l) => scene.lines.push({ ...l, part: i }));
    scene.polys.push(...o.polys);
    scene.dots.push(...o.dots.map((d) => ({ ...d, part: i })));
    scene.labels.push(...o.labels);
  });

  // --- Begrenzungen der Körper
  const bb = (() => {
    const min: V3 = [Infinity, Infinity, Infinity], max: V3 = [-Infinity, -Infinity, -Infinity];
    const eat = (p: readonly number[]) => { for (let k = 0; k < 3; k++) { if (p[k] < min[k]) min[k] = p[k]; if (p[k] > max[k]) max[k] = p[k]; } };
    for (const m of scene.meshes) for (let i = 0; i < m.pos.length; i += 3) eat([m.pos[i], m.pos[i + 1], m.pos[i + 2]]);
    for (const l of scene.lines) for (const p of l.pts) eat(p);
    for (const q of scene.polys) for (const p of q.pts) eat(p);
    return { min, max, any: scene.meshes.length + scene.lines.length + scene.polys.length > 0 };
  })();

  // --- Schnittebenen
  for (const c of node.cuts ?? []) cut(scene, c, bb);

  // --- Koordinatenelemente (Achsen, Punkte, Strecken …)
  const full = !opts.extrasOnly;
  const space = node as unknown as SpaceLike;
  const pts3: Vec3[] = [];
  for (const p of space.points ?? []) pts3.push(p.at);
  for (const s of space.segments ?? []) pts3.push(s.from, s.to);
  for (const v of space.vectors ?? []) { const at = v.at ?? [0, 0, 0]; pts3.push(at, [at[0] + v.v[0], at[1] + v.v[1], at[2] + v.v[2]]); }
  for (const l of space.lines ?? []) { const [t0, t1] = l.range ?? [-1, 1]; for (const t of [t0, t1]) pts3.push([0, 1, 2].map((k) => l.p[k] + t * l.u[k]) as Vec3); }
  for (const pl of space.planes ?? []) pts3.push(...planeCorners(pl));
  for (const q of node.rights ?? []) pts3.push(q.at);
  for (const q of node.dims ?? []) pts3.push(q.from, q.to);
  for (const q of node.spheres ?? []) pts3.push([q.c[0] - q.r, q.c[1] - q.r, q.c[2] - q.r], [q.c[0] + q.r, q.c[1] + q.r, q.c[2] + q.r]);
  if (bb.any) pts3.push(bb.min, bb.max);
  // Achsen nach dem vollständigen Körper (ganz gedreht, flaches Netz): sonst wären sie bei halber Drehung kürzer
  if (params.fold !== 1 || params.sweep !== 1) boxes.forEach((box, i) => {
    if (!box || !placed[i]) return;
    const d = placed[i].at;
    pts3.push([box.min[0] + d[0], box.min[1] + d[1], box.min[2] + d[2]], [box.max[0] + d[0], box.max[1] + d[1], box.max[2] + d[2]]);
  });
  const wantAxes = node.t === "coord3" ? true : !!(node as Solid3Content).axes;
  const hasAxes = wantAxes && full;
  if (full) addSpace(scene, space, hasAxes, pts3, noLabels);

  // --- Zusätze
  addExtras(scene, node, noLabels, pts3);
  if (noLabels) scene.labels = scene.labels.filter((l) => l.role === "face" && false);

  // --- Maße der Szene
  const min: V3 = [Infinity, Infinity, Infinity], max: V3 = [-Infinity, -Infinity, -Infinity];
  const eat = (p: readonly number[]) => { for (let k = 0; k < 3; k++) { if (p[k] < min[k]) min[k] = p[k]; if (p[k] > max[k]) max[k] = p[k]; } };
  for (const m of scene.meshes) for (let i = 0; i < m.pos.length; i += 3) eat([m.pos[i], m.pos[i + 1], m.pos[i + 2]]);
  for (const l of scene.lines) if (l.role !== "guide") for (const p of l.pts) eat(p);
  for (const q of scene.polys) if (q.role !== "cut") for (const p of q.pts) eat(p);
  for (const d of scene.dots) eat(d.at);
  if (!Number.isFinite(min[0])) { min.fill(0); max.fill(1); }
  scene.min = min; scene.max = max;
  scene.center = mul(add(min, max), 0.5);
  scene.radius = Math.max(1e-6, len(sub(max, min)) / 2);

  // Startansicht
  const onlyNets = parts.length > 0 && parts.every((p) => p.shape === "net") && !space.points?.length;
  // Rotation um die x-Achse: x liegt waagerecht (wie im Graphen), sonst bei Koordinatensystem die Schulansicht
  const alongX = parts.some((p) => p.shape === "revolve" && (p.axis ?? (p.fn ? "x" : "z")) === "x");
  scene.view = node.view ?? (alongX ? VIEW_SOLID : hasAxes || node.t === "coord3" ? VIEW_SCHOOL : onlyNets ? (scene.controls.fold ? VIEW_NET : VIEW_TOP) : VIEW_SOLID);
  return scene;
}

/**
 * Die Szenen aller Zustände der Regler (Falten, Drehen): aus ihnen bestimmt die Ansicht EINMAL einen festen Bildausschnitt, der in
 * keinem Zustand etwas abschneidet und sich beim Schieben nicht mehr ändert. Ohne Regler: nur die Ausgangsszene.
 */
export function stateScenes(node: Node, base: Scene3): Scene3[] {
  const out: Scene3[] = [base];
  if (base.controls.fold) for (const fold of [0, 0.2, 0.4, 0.6, 0.8]) out.push(buildScene(node, { fold, sweep: 1 }));
  if (base.controls.sweep) for (const sweep of [0.02, 0.25, 0.5, 0.75]) out.push(buildScene(node, { fold: 1, sweep }));
  return out;
}

function cut(scene: Scene3, c: Solid3Cut, bb: { min: V3; max: V3; any: boolean }) {
  if (!bb.any) return;
  const pad = len(sub(bb.max, bb.min)) * 0.03;
  const min = sub(bb.min, [pad, pad, pad]), max = add(bb.max, [pad, pad, pad]);
  const poly = planeBoxPolygon(c.p, c.n, min, max);
  if (poly.length >= 3) scene.polys.push({ pts: poly, tone: tone(c.color, "coral"), fill: c.fill ? 0.14 : 0, dashed: c.dashed !== false, outline: true, role: "cut" });
  if (c.label && poly.length) scene.labels.push({ at: poly[0], text: c.label, tone: tone(c.color, "coral"), role: "plane", dir: sub(poly[0], mean(poly)) });
  if (c.section !== false) {
    const solid = scene.meshes.filter((m) => !m.ghost && !m.liquid && !m.noEdges);
    const meshes = solid.length ? solid : scene.meshes.filter((m) => !m.noEdges);
    for (const chain of sectionLines(meshes, c.p, c.n)) scene.lines.push({ pts: chain.map((q) => add(q, mul(norm(c.n), 0.0))), tone: tone(c.color, "coral"), dashed: true, weight: 2, arrow: false, occlude: true, hidden: "dash", part: -1, role: "curve" });
  }
}

/** Punkte, Strecken, Vektoren, Geraden, Ebenenstücke, Achsen (Koordinatenraum wie coord3) */
function addSpace(scene: Scene3, node: SpaceLike, withAxes: boolean, pts3: Vec3[], noLabels: boolean) {
  const line = (pts: V3[], t: Tone, extra: Partial<S3Line> = {}) => scene.lines.push({ pts, tone: t, dashed: false, weight: 1, arrow: false, occlude: false, hidden: "dash", part: -1, role: "line", ...extra });
  if (withAxes) {
    const { pos, neg } = axesExtent(pts3, typeof node.axes === "object" ? node.axes : undefined);
    for (let k = 0; k < 3; k++) {
      const e = (s: number): V3 => { const v: V3 = [0, 0, 0]; v[k] = s; return v; };
      line([e(-neg[k]), e(pos[k] + 0.5)], "ink", { weight: 2, arrow: true, role: "axis" });
      scene.labels.push({ at: e(pos[k] + 0.9), text: (node as { axisNames?: string[] }).axisNames?.[k] ?? AXNAME[k], tone: "ink", role: "axis", dir: e(1) });
      const td: V3 = k === 1 ? [0, 0, 1] : k === 2 ? [0, 1, 0] : [0, 1, 0];
      const every = axisLabelStep(Math.max(pos[k], neg[k]));
      for (let v = -Math.floor(neg[k]); v <= Math.floor(pos[k]); v++) {
        if (v === 0) continue;
        line([sub(e(v), mul(td, 0.07)), add(e(v), mul(td, 0.07))], "ink", { weight: 1, role: "tick" });
        if (node.numbers !== false && v % every === 0) scene.labels.push({ at: e(v), text: String(v), tone: "muted", role: "num", dir: k === 0 ? [0, -1, -0.6] : k === 1 ? [0, 0, -1] : [0, -1, 0] });
      }
    }
  }
  const guide = (a: V3, b: V3) => line([a, b], "muted", { dashed: true, role: "guide", weight: 0 });
  (node.points ?? []).forEach((pt) => {
    const mode = pt.guides ?? node.guides;
    const [a, b, c] = pt.at;
    if (mode === "path") { guide([0, 0, 0], [a, 0, 0]); guide([a, 0, 0], [a, b, 0]); guide([a, b, 0], [a, b, c]); }
    else if (mode === "box") {
      guide([a, 0, 0], [a, b, 0]); guide([0, b, 0], [a, b, 0]); guide([a, b, 0], [a, b, c]);
      guide([a, 0, 0], [a, 0, c]); guide([0, 0, c], [a, 0, c]); guide([a, 0, c], [a, b, c]);
      guide([0, b, 0], [0, b, c]); guide([0, 0, c], [0, b, c]); guide([0, b, c], [a, b, c]);
    }
    scene.dots.push({ at: pt.at, tone: tone(pt.color, "ink"), hollow: !!pt.hollow });
    if (pt.label) scene.labels.push({ at: pt.at, text: pt.label, tone: tone(pt.color, "ink"), role: "point", dir: pt.labelDir ?? (pt.place ? COMPASS[pt.place] : sub(pt.at, scene.center)) });
  });
  for (const s of node.segments ?? []) {
    line([s.from, s.to], tone(s.color, "accent"), { dashed: !!s.dashed, arrow: !!s.arrow, weight: 2 });
    if (s.label) scene.labels.push({ at: mid(s.from, s.to), text: s.label, tone: tone(s.color, "accent"), role: "line", ...(s.labelDir ? { dir: s.labelDir } : { along: sub(s.to, s.from) }) });
  }
  for (const v of node.vectors ?? []) {
    const at = v.at ?? [0, 0, 0];
    const to = add(at, v.v);
    line([at, to], tone(v.color, "accent"), { dashed: !!v.dashed, arrow: true, weight: 2 });
    // Beschriftung neben der Pfeilmitte (wie im Schrägbild von coord3) – an der Spitze säße oft schon ein Punkt mit Namen
    if (v.label) scene.labels.push({ at: mid(at, to), text: v.label, tone: tone(v.color, "accent"), role: "line", along: v.v });
  }
  for (const l of node.lines ?? []) {
    const [t0, t1] = l.range ?? [-1, 1];
    const a = add(l.p, mul(l.u, t0)), b = add(l.p, mul(l.u, t1));
    line([a, b], tone(l.color, "accent"), { dashed: !!l.dashed, arrow: !!l.arrow, weight: 2 });
    if (l.label) scene.labels.push({ at: b, text: l.label, tone: tone(l.color, "accent"), role: "line", dir: l.u });
  }
  for (const pl of node.planes ?? []) {
    const c = planeCorners(pl);
    scene.polys.push({ pts: c, tone: tone(pl.color, "accent"), fill: 0.16, dashed: !!pl.dashed, outline: true, role: "plane" });
    // Ausweichstellen: Ecken (etwas nach innen), dann Kantenmitten und halbe Wege zu den Ecken (nur genutzt, wenn Mitte und Ecken belegt sind)
    if (pl.label) scene.labels.push({ at: mean(c), text: pl.label, tone: tone(pl.color, "accent"), role: "plane", alts: [...c.map((q) => add(q, mul(sub(mean(c), q), 0.28))), ...c.map((q, i) => { const m = mul(add(q, c[(i + 1) % c.length]), 0.5); return add(m, mul(sub(mean(c), m), 0.3)); }), ...c.map((q) => add(q, mul(sub(mean(c), q), 0.55)))] });
  }
  void noLabels;
}
const COMPASS: Record<string, V3> = { n: [0, 0, 1], ne: [0, 1, 1], e: [0, 1, 0], se: [0, 1, -1], s: [0, 0, -1], sw: [0, -1, -1], w: [0, -1, 0], nw: [0, -1, 1] };

/** rechte Winkel, Winkelbögen, Kugelhüllen, Maßlinien */
function addExtras(scene: Scene3, node: Node, noLabels: boolean, pts3: Vec3[]) {
  const size = (() => {
    if (!pts3.length) return 1;
    const min = [0, 1, 2].map((k) => Math.min(...pts3.map((p) => p[k]))), max = [0, 1, 2].map((k) => Math.max(...pts3.map((p) => p[k])));
    return Math.max(1e-6, Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]));
  })();
  for (const r of node.rights ?? []) {
    const m = rightMark(r.at, sub(r.a, r.at), sub(r.b, r.at), r.r && r.r > 0 ? r.r : size * 0.07);
    scene.lines.push({ pts: m.arc, tone: "ink", dashed: false, weight: 1, arrow: false, occlude: false, hidden: "dash", part: -1, role: "mark" });
    scene.dots.push({ at: m.dot, tone: "ink", hollow: false, small: true, part: -1 });
  }
  for (const g of node.angles ?? []) {
    const a = norm(sub(g.a, g.at)), b = norm(sub(g.b, g.at));
    const ang = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
    if (ang < 1e-6) continue;
    const rad = g.r && g.r > 0 ? g.r : size * 0.09;
    const w = norm(sub(b, mul(a, dot(a, b))));
    const arc = Array.from({ length: 17 }, (_, i) => add(g.at, mul(add(mul(a, Math.cos((ang * i) / 16)), mul(w, Math.sin((ang * i) / 16))), rad)));
    const tn = tone(g.color, "coral");
    scene.lines.push({ pts: arc, tone: tn, dashed: false, weight: 1, arrow: false, occlude: false, hidden: "dash", part: -1, role: "mark" });
    if (g.label) scene.labels.push({ at: arc[8], text: g.label, tone: tn, role: "angle", dir: add(a, b) });
  }
  for (const s of node.spheres ?? []) {
    const tn = tone(s.color, "muted");
    const ring = (f: (t: number) => V3) => Array.from({ length: 65 }, (_, i) => add(s.c, mul(f((2 * Math.PI * i) / 64), s.r)));
    for (const f of [(t: number): V3 => [Math.cos(t), Math.sin(t), 0], (t: number): V3 => [Math.cos(t), 0, Math.sin(t)], (t: number): V3 => [0, Math.cos(t), Math.sin(t)]])
      scene.lines.push({ pts: ring(f), tone: tn, dashed: true, weight: 0, arrow: false, occlude: false, hidden: "dash", part: -1, role: "curve" });
    if (s.label) scene.labels.push({ at: add(s.c, [s.r, 0, 0]), text: s.label, tone: tn, role: "line", dir: [1, 0, 0] });
  }
  for (const d of node.dims ?? []) {
    scene.lines.push({ pts: [d.from, d.to], tone: tone(d.color, "ink"), dashed: false, weight: 1, arrow: false, occlude: false, hidden: "dash", part: -1, role: "dim" });
    // Endstriche
    const dir = norm(sub(d.to, d.from)), perp = norm(cross(dir, [0, 0, 1])), q = len(perp) < 0.5 ? norm(cross(dir, [1, 0, 0])) : perp;
    for (const e of [d.from, d.to]) scene.lines.push({ pts: [sub(e, mul(q, size * 0.02)), add(e, mul(q, size * 0.02))], tone: tone(d.color, "ink"), dashed: false, weight: 1, arrow: false, occlude: false, hidden: "dash", part: -1, role: "dim" });
    if (d.text) scene.labels.push({ at: mid(d.from, d.to), text: d.text, tone: tone(d.color, "ink"), role: "dim", dir: d.side ?? q });
  }
  void noLabels;
}

// ---------------------------------------------------------------------------
// Prüfung

const COMMON_KEYS = ["shape", "at", "onTop", "ghost", "color", "name", "labels", "baseLabels", "faceLabels", "faceMarks", "show", "open", "hole", "hiddenEdges"];
const SHAPE_KEYS: Record<string, string[]> = {
  cuboid: ["a", "b", "c"], cube: ["a"], cubes: ["cells"], prism: ["base", "h", "lying"], pyramid: ["base", "h", "apex"], pyramidFrustum: ["base", "h", "k"],
  cylinder: ["r", "h"], cone: ["r", "h"], frustum: ["r1", "r2", "h"], sphere: ["r", "globe"], hemisphere: ["r"], poly: ["kind", "a"], polyhedron: ["verts", "faces"],
  revolve: ["axis", "fn", "inner", "from", "to", "profile", "open", "fill", "discs", "unbounded", "sweep"],
  net: ["of", "layout", "faces", "unfold", "upright", "edgeLabels", "folds"],
};
const LABEL_KEYS = ["a", "b", "c", "h", "r", "r2", "s", "d", "l"];

/** Hinweise auf unbrauchbare Angaben (Selbsttest, Werkstatt) */
export function solid3Lint(node: Node): string[] {
  const out: string[] = [];
  const who = node.t === "solid3d" ? "solid3d" : "coord3";
  const finite = (v: readonly number[]) => v.every((x) => Number.isFinite(x));
  const parts = node.parts ?? [];
  if (node.t === "solid3d" && !parts.length && !node.points?.length && !node.segments?.length && !node.lines?.length && !node.planes?.length && !node.vectors?.length) out.push("solid3d ohne Inhalt");
  parts.forEach((p, i) => {
    const w = `${who}: Körper ${i + 1} (${p.shape})`;
    // Tippfehler in Feldnamen (sonst stillschweigend ignoriert, z. B. „lable“): nur bei bekannter Körperart
    if (SHAPE_KEYS[p.shape]) {
      const allowed = [...COMMON_KEYS, ...SHAPE_KEYS[p.shape]];
      for (const k of Object.keys(p)) if (!allowed.includes(k)) out.push(`${w}: unbekanntes Feld „${k}“ (erlaubt: ${allowed.join(", ")})`);
      for (const k of Object.keys(p.labels ?? {})) if (!LABEL_KEYS.includes(k)) out.push(`${w}: unbekannte Beschriftung „${k}“ in labels (erlaubt: ${LABEL_KEYS.join(", ")})`);
    }
    const pos = (...v: (number | undefined)[]) => v.forEach((x) => { if (x !== undefined && !(x > 0 && Number.isFinite(x))) out.push(`${w}: Maß muss eine Zahl größer 0 sein`); });
    switch (p.shape) {
      case "cuboid": pos(p.a, p.b, p.c); break;
      case "cube": pos(p.a); break;
      case "cubes":
        if (!p.cells.length) out.push(`${w}: keine Würfel`);
        if (p.cells.some((c) => !finite(c) || c.some((x) => !Number.isInteger(x) || x < 0))) out.push(`${w}: Würfelnummern müssen ganze Zahlen ≥ 0 sein`);
        if (new Set(p.cells.map((c) => c.join(","))).size !== p.cells.length) out.push(`${w}: ein Würfel doppelt`);
        break;
      case "prism": case "pyramid": pos(p.h); if (!baseOk(p.base)) out.push(`${w}: Grundfläche unbrauchbar (mindestens 3 Ecken)`); break;
      case "pyramidFrustum": pos(p.h); if (!(p.k > 0 && p.k < 1)) out.push(`${w}: k muss zwischen 0 und 1 liegen`); if (!baseOk(p.base)) out.push(`${w}: Grundfläche unbrauchbar`); break;
      case "cylinder": case "cone": pos(p.r, p.h); break;
      case "frustum": pos(p.r1, p.h); if (!(p.r2 >= 0)) out.push(`${w}: r2 muss ≥ 0 sein`); break;
      case "sphere": case "hemisphere": pos(p.r); break;
      case "poly": pos(p.a); break;
      case "polyhedron":
        if (p.verts.length < 4 || !p.faces.length || p.faces.some((f) => f.length < 3 || f.some((i) => !Number.isInteger(i) || !p.verts[i]))) out.push(`${w}: Ecken (mind. 4) und Flächen (je mind. 3 gültige Eckennummern) nötig`);
        break;
      case "revolve":
        if (p.fn !== undefined && (!compileFn(p.fn) || !(p.to! > p.from!) || p.from === undefined || p.to === undefined)) out.push(`${w}: Vorschrift/Grenzen (fn, from, to) unbrauchbar`);
        if (p.inner !== undefined && !compileFn(p.inner)) out.push(`${w}: inner nicht lesbar`);
        if (p.fn === undefined && !(p.profile && p.profile.length >= 2)) out.push(`${w}: fn oder profile fehlt`);
        if (p.discs && !p.fn) out.push(`${w}: discs braucht fn`);
        break;
      case "net": {
        const m = buildNet(p);
        if (!m) out.push(`${w}: Netz unbrauchbar (of oder faces fehlen)`);
        break;
      }
      default: out.push(`${w}: unbekannte Körperart „${String((p as { shape?: unknown }).shape)}“`);
    }
    if (p.hole && !(p.shape === "cuboid" || p.shape === "cube")) out.push(`${w}: Bohrung nur bei Quader/Würfel`);
    if (p.hole && (p.shape === "cuboid" || p.shape === "cube")) {
      const a = p.a, b = p.shape === "cube" ? p.a : p.b, c = p.shape === "cube" ? p.a : p.c;
      const lim = { x: Math.min(b, c), y: Math.min(a, c), z: Math.min(a, b) }[p.hole.axis ?? "y"];
      if (!(p.hole.r > 0) || p.hole.r * 2 >= lim) out.push(`${w}: Bohrung zu groß oder 0`);
    }
    if (p.faceLabels && (p.shape === "sphere" || p.shape === "cylinder")) out.push(`${w}: faceLabels nur bei ebenflächigen Körpern`);
  });
  for (const c of node.cuts ?? []) if (!finite(c.p) || !finite(c.n) || len(c.n as V3) < 1e-9) out.push(`${who}: Schnittebene mit Normalenvektor o`);
  for (const s of node.spheres ?? []) if (!(s.r > 0)) out.push(`${who}: Kugelhülle mit Radius ≤ 0`);
  for (const d of node.dims ?? []) if (len(sub(d.to, d.from)) < 1e-9) out.push(`${who}: Maßlinie der Länge 0`);
  if (node.view && !(Number.isFinite(node.view.az) && Number.isFinite(node.view.el))) out.push(`${who}: view unbrauchbar`);
  // Szene muss sich bauen lassen
  try {
    const sc = buildScene(node);
    if (!sc.meshes.length && !sc.lines.length && !sc.polys.length && !sc.dots.length) out.push(`${who}: leere Szene`);
    for (const m of sc.meshes) if (m.pos.some((x) => !Number.isFinite(x))) { out.push(`${who}: Körper mit ungültigen Koordinaten`); break; }
    // Beschriftungen der statischen Fassung dürfen sich nicht überdecken (nur solid3d: bei coord3 prüft coord3Lint das Schrägbild)
    if (node.t === "solid3d") for (const avail of [340, 560]) {
      const m = svgModel(sc, projFromView(sc.view), { avail });
      if (m.collisions.length) out.push(`${who}: Beschriftungen überdecken sich bei ${avail} px: ${[...new Set(m.collisions)].join(", ")}`);
    }
  } catch (e) {
    out.push(`${who}: Szene nicht erstellbar (${(e as Error).message})`);
  }
  return out;
}
const baseOk = (b: import("@app/src/content/types").Solid3Base): boolean => (Array.isArray(b) ? b.length >= 3 && b.every((q) => q.length === 2 && q.every(Number.isFinite)) : b.n >= 3 && (b.a ?? b.r ?? 1) > 0);

export { circlePts, faceInfo };
