// 3D-Baustein, Teil 1: Vektorrechnung und Netze aus Dreiecken für die Körperarten (reines Modul, ohne React und three.js).
// Raumkoordinaten [x, y, z] mit z nach oben. Alle Körper stehen mit der Mitte der Grundfläche bei x = y = 0 auf z = 0
// (Kugel: Mittelpunkt im Ursprung). Jede Fläche hat eigene Eckpunkte (flache Schattierung); runde Körper teilen die Ringe.
import type { Solid3Base, Vec2, Vec3 } from "@app/src/content/types";

export type V3 = Vec3;
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mean = (ps: V3[]): V3 => { const s: V3 = [0, 0, 0]; for (const p of ps) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } return mul(s, 1 / (ps.length || 1)); };

/** Punkt auf der Kugel (Radius R, Mittelpunkt im Ursprung): Breite lat (+ Nord), Länge lon (+ Ost) in Grad; Länge 0 zeigt zum Betrachter (−y) */
export function spherePoint(R: number, lat: number, lon: number): V3 {
  const f = (lat * Math.PI) / 180, l = (lon * Math.PI) / 180;
  return [R * Math.cos(f) * Math.sin(l), -R * Math.cos(f) * Math.cos(l), R * Math.sin(f)];
}

/** Kreis (Mitte c, Radius r, in der xy-Ebene) als Linienzug aus n Stücken (geschlossen: erster = letzter Punkt) */
export function circlePts(c: Vec2, r: number, n = 64): Vec2[] {
  return Array.from({ length: n + 1 }, (_, i) => [c[0] + r * Math.cos((2 * Math.PI * i) / n), c[1] + r * Math.sin((2 * Math.PI * i) / n)] as Vec2);
}

/** Ecken der Grundfläche: regelmäßiges n-Eck (erste Ecke vorn, Mitte im Ursprung) bzw. gegebene Ecken (Schwerpunkt im Ursprung), gegen den Uhrzeigersinn */
export function baseCorners(base: Solid3Base): Vec2[] {
  let pts: Vec2[];
  if (Array.isArray(base)) pts = base.map((p) => [p[0], p[1]] as Vec2);
  else {
    const n = Math.max(3, Math.round(base.n));
    const R = base.r ?? (base.a ?? 1) / (2 * Math.sin(Math.PI / n));
    // eine Seite liegt unten (parallel zur x-Achse), die Ecken laufen gegen den Uhrzeigersinn
    const start = -Math.PI / 2 - Math.PI / n;
    pts = Array.from({ length: n }, (_, i) => [R * Math.cos(start + (2 * Math.PI * i) / n), R * Math.sin(start + (2 * Math.PI * i) / n)] as Vec2);
    return pts;
  }
  return orient(pts);
}
const area2 = (p: Vec2[]): number => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0);
/** gegen den Uhrzeigersinn */
export const orient = (p: Vec2[]): Vec2[] => (area2(p) < 0 ? [...p].reverse() : p);
export const polyArea = (p: Vec2[]): number => Math.abs(area2(p)) / 2;
export function centroid2(p: Vec2[]): Vec2 {
  const a = area2(p);
  if (Math.abs(a) < 1e-12) return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  let x = 0, y = 0;
  p.forEach((q, i) => { const r = p[(i + 1) % p.length], c = q[0] * r[1] - r[0] * q[1]; x += (q[0] + r[0]) * c; y += (q[1] + r[1]) * c; });
  return [x / (3 * a), y / (3 * a)];
}

/** Gitter aus Dreiecken: Eckpunkte flach in pos, Dreiecke in idx */
export class MeshBuilder {
  pos: number[] = [];
  idx: number[] = [];
  vertex(p: V3): number { this.pos.push(p[0], p[1], p[2]); return this.pos.length / 3 - 1; }
  tri(a: number, b: number, c: number) { this.idx.push(a, b, c); }
  /** ebene Fläche mit eigenen Eckpunkten; `outside` (ein Punkt außerhalb, nur Richtung) legt die Außenseite fest – sonst gegeben Reihenfolge */
  face(pts: V3[], inside?: V3): number[] {
    let ps = pts;
    if (inside) {
      let n: V3 = [0, 0, 0];
      for (let i = 1; i + 1 < ps.length; i++) n = add(n, cross(sub(ps[i], ps[0]), sub(ps[i + 1], ps[0])));
      if (dot(n, sub(mean(ps), inside)) < 0) ps = [...ps].reverse();
    }
    const ids = ps.map((p) => this.vertex(p));
    for (let i = 1; i + 1 < ids.length; i++) this.tri(ids[0], ids[i], ids[i + 1]);
    return ids;
  }
}

/** Flächenmitte und Normale (nach außen) einer ebenen Fläche, für Beschriftungen auf Flächen */
export interface FaceInfo { c: V3; n: V3 }
export function faceInfo(pts: V3[], inside: V3): FaceInfo {
  let n: V3 = [0, 0, 0];
  for (let i = 1; i + 1 < pts.length; i++) n = add(n, cross(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0])));
  n = norm(n);
  const c = mean(pts);
  if (dot(n, sub(c, inside)) < 0) n = mul(n, -1);
  return { c, n };
}

export interface Built { mesh: MeshBuilder; faces: FaceInfo[]; /** Rand/Eckpunkte für Kanten, die nicht aus dem Gitter folgen (Würfelbau) */ lines: V3[][]; smooth: boolean; twoSided: boolean; noEdges: boolean }

const rotZ = (p: V3, a: number): V3 => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]];

/** Konvexer Körper aus Ecken und Flächen (Indexlisten); center = innerer Punkt zur Ausrichtung */
export function polyhedron(verts: V3[], faces: number[][]): Built {
  const mesh = new MeshBuilder();
  const center = mean(verts);
  const infos = faces.map((f) => { const ps = f.map((i) => verts[i]); const info = faceInfo(ps, center); mesh.face(ps, center); return info; });
  return { mesh, faces: infos, lines: [], smooth: false, twoSided: false, noEdges: false };
}

export function cuboid(a: number, b: number, c: number): Built {
  const x = a / 2, y = b / 2;
  const v: V3[] = [[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0], [-x, -y, c], [x, -y, c], [x, y, c], [-x, y, c]];
  // Reihenfolge: oben, unten, vorn (−y), hinten (+y), links (−x), rechts (+x)
  return polyhedron(v, [[4, 5, 6, 7], [0, 1, 2, 3], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]]);
}

/** Quader mit mittiger Bohrung (Radius r, Richtung axis): Vorder-/Rückseite als Ringfläche aus Kreis und Rechteckrand */
export function cuboidWithHole(a: number, b: number, c: number, r: number, axis: "x" | "y" | "z", seg = 48): Built {
  // lokal bohren wir längs z und drehen die Achsen zurück
  const dims: Record<string, [number, number, number]> = { z: [a, b, c], y: [a, c, b], x: [b, c, a] };
  const [w, d, L] = dims[axis]; // Ringfläche w × d, Bohrlänge L
  const mesh = new MeshBuilder();
  const infos: FaceInfo[] = [];
  const hw = w / 2, hd = d / 2;
  const rr = Math.min(r, Math.min(hw, hd) * 0.98);
  // Randpunkt des Rechtecks in Richtung t
  const rim = (t: number): [number, number] => { const cx = Math.cos(t), cy = Math.sin(t); const k = Math.min(Math.abs(cx) > 1e-12 ? hw / Math.abs(cx) : Infinity, Math.abs(cy) > 1e-12 ? hd / Math.abs(cy) : Infinity); return [cx * k, cy * k]; };
  const to = (p: [number, number], z: number): V3 => {
    // lokal (u, v, z) → Welt je nach Achse; die Grundfläche z = 0 des Körpers bleibt unten (Mitte der Bodenfläche im Ursprung)
    if (axis === "z") return [p[0], p[1], z];
    if (axis === "y") return [p[0], z - L / 2, p[1] + hd];
    return [z - L / 2, p[0], p[1] + hd];
  };
  const center = to([0, 0], L / 2);
  const ring = (z: number) => {
    for (let i = 0; i < seg; i++) {
      const t0 = (2 * Math.PI * i) / seg, t1 = (2 * Math.PI * (i + 1)) / seg;
      const q = [to([rr * Math.cos(t0), rr * Math.sin(t0)], z), to([rr * Math.cos(t1), rr * Math.sin(t1)], z), to(rim(t1), z), to(rim(t0), z)];
      mesh.face(q, center);
    }
  };
  ring(0); ring(L);
  // Bohrwand (Normale zur Achse hin): nach innen gerichtet
  for (let i = 0; i < seg; i++) {
    const t0 = (2 * Math.PI * i) / seg, t1 = (2 * Math.PI * (i + 1)) / seg;
    const p0 = [rr * Math.cos(t0), rr * Math.sin(t0)] as [number, number], p1 = [rr * Math.cos(t1), rr * Math.sin(t1)] as [number, number];
    let q = [to(p0, 0), to(p1, 0), to(p1, L), to(p0, L)];
    // Normale muss zur Bohrachse hin zeigen
    const n = cross(sub(q[1], q[0]), sub(q[3], q[0]));
    if (dot(n, sub(to([0, 0], L / 2), mean(q))) < 0) q = [...q].reverse();
    mesh.face(q);
  }
  // vier Außenflächen (Rechteck) aus den Rändern
  const c4: [number, number][] = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
  for (let i = 0; i < 4; i++) mesh.face([to(c4[i], 0), to(c4[(i + 1) % 4], 0), to(c4[(i + 1) % 4], L), to(c4[i], L)], center);
  // Beschriftungsflächen wie beim Quader (oben, unten, vorn, hinten, links, rechts)
  const hx = a / 2, hy = b / 2;
  const f6: FaceInfo[] = [
    { c: [0, 0, c], n: [0, 0, 1] }, { c: [0, 0, 0], n: [0, 0, -1] }, { c: [0, -hy, c / 2], n: [0, -1, 0] },
    { c: [0, hy, c / 2], n: [0, 1, 0] }, { c: [-hx, 0, c / 2], n: [-1, 0, 0] }, { c: [hx, 0, c / 2], n: [1, 0, 0] },
  ];
  infos.push(...f6);
  return { mesh, faces: infos, lines: [], smooth: false, twoSided: false, noEdges: false };
}

/** Würfelbau aus Einheitswürfeln; innere Flächen entfallen, jede sichtbare Einheitsfläche bekommt ihren Rand als Linie */
export function cubeBuild(cells: V3[]): Built {
  const mesh = new MeshBuilder();
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const set = new Set(cells.map((c) => key(c[0], c[1], c[2])));
  const xs = cells.map((c) => c[0]), ys = cells.map((c) => c[1]);
  const cx = (Math.min(...xs) + Math.max(...xs) + 1) / 2, cy = (Math.min(...ys) + Math.max(...ys) + 1) / 2;
  const lines: V3[][] = [];
  const dirs: [number, number, number][] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const [x, y, z] of cells) {
    const o: V3 = [x - cx, y - cy, z];
    const centerCube: V3 = [o[0] + 0.5, o[1] + 0.5, o[2] + 0.5];
    for (const d of dirs) {
      if (set.has(key(x + d[0], y + d[1], z + d[2]))) continue;
      // Fläche in Richtung d: vier Ecken
      const ax = d[0] !== 0 ? 0 : d[1] !== 0 ? 1 : 2;
      const u = (ax + 1) % 3, v = (ax + 2) % 3;
      const base: V3 = [o[0], o[1], o[2]];
      if (d[ax] > 0) base[ax] += 1;
      const corner = (du: number, dv: number): V3 => { const p: V3 = [base[0], base[1], base[2]]; p[u] += du; p[v] += dv; return p; };
      const quad = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
      mesh.face(quad, centerCube);
      lines.push([...quad, quad[0]]);
    }
  }
  return { mesh, faces: [], lines, smooth: false, twoSided: false, noEdges: true };
}

/** Prisma: Grundfläche in der xy-Ebene (stehend) bzw. in der xz-Ebene, Länge nach hinten (liegend) */
export function prism(base: Solid3Base, h: number, lying: boolean): Built {
  const b = baseCorners(base);
  const c = centroid2(b);
  const p2 = b.map((q) => [q[0] - c[0], q[1] - c[1]] as Vec2);
  const to = (q: Vec2, t: number): V3 => (lying ? [q[0], t - h / 2, q[1] - Math.min(...p2.map((r) => r[1]))] : [q[0], q[1], t]);
  const n = p2.length;
  const bottom = p2.map((q) => to(q, 0)), top = p2.map((q) => to(q, h));
  const verts = [...bottom, ...top];
  const faces: number[][] = [Array.from({ length: n }, (_, i) => i), Array.from({ length: n }, (_, i) => n + i)];
  for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n + ((i + 1) % n), n + i]);
  const built = polyhedron(verts, faces);
  return built;
}

/** Pyramide über der Grundfläche, Spitze über apex (Standard Schwerpunkt) in der Höhe h */
export function pyramid(base: Solid3Base, h: number, apex?: Vec2): Built {
  const b = baseCorners(base);
  const c = centroid2(b);
  const p2 = b.map((q) => [q[0] - c[0], q[1] - c[1]] as Vec2);
  const top: V3 = [apex ? apex[0] - c[0] : 0, apex ? apex[1] - c[1] : 0, h];
  const verts: V3[] = [...p2.map((q) => [q[0], q[1], 0] as V3), top];
  const n = p2.length;
  const faces: number[][] = [Array.from({ length: n }, (_, i) => i)];
  for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n]);
  // für die Ausrichtung nach außen: innerer Punkt über dem Schwerpunkt
  const mesh = new MeshBuilder();
  const inner: V3 = [0, 0, h / 4];
  const infos = faces.map((f) => { const ps = f.map((i) => verts[i]); mesh.face(ps, inner); return faceInfo(ps, inner); });
  return { mesh, faces: infos, lines: [], smooth: false, twoSided: false, noEdges: false };
}

export function pyramidFrustum(base: Solid3Base, h: number, k: number): Built {
  const b = baseCorners(base);
  const c = centroid2(b);
  const p2 = b.map((q) => [q[0] - c[0], q[1] - c[1]] as Vec2);
  const n = p2.length;
  const verts: V3[] = [...p2.map((q) => [q[0], q[1], 0] as V3), ...p2.map((q) => [q[0] * k, q[1] * k, h] as V3)];
  const faces: number[][] = [Array.from({ length: n }, (_, i) => i), Array.from({ length: n }, (_, i) => n + i)];
  for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n + ((i + 1) % n), n + i]);
  return polyhedron(verts, faces);
}

/**
 * Drehkörper um die z-Achse aus einem Profil [Radius, Höhe]. Ringe teilen sich die Eckpunkte entlang des Umfangs;
 * smooth teilt sie auch entlang des Profils (Kugel). Ein Ring mit Radius 0 wird zu einer Spitze.
 * `angle` (Bogenmaß, Standard volle Drehung) macht nur einen Ausschnitt (Schieber „Drehwinkel“).
 */
export function lathe(profile: Vec2[], opts: { seg?: number; smooth?: boolean; closed?: boolean; angle?: number } = {}): Built {
  const seg = opts.seg ?? 48;
  const angle = opts.angle ?? 2 * Math.PI;
  const full = angle >= 2 * Math.PI - 1e-9;
  const mesh = new MeshBuilder();
  const n = profile.length;
  const pr = (r: number, z: number, j: number): V3 => [r * Math.cos((angle * j) / seg), r * Math.sin((angle * j) / seg), z];
  const segCount = opts.closed ? n : n - 1;
  const ringCache = new Map<number, number[]>();
  const ring = (i: number, shared: boolean): number[] => {
    if (shared && ringCache.has(i)) return ringCache.get(i)!;
    const [r, z] = profile[i];
    const ids = Array.from({ length: seg + 1 }, (_, j) => mesh.vertex(pr(r, z, j)));
    if (full) ids[seg] = ids[0];
    if (shared) ringCache.set(i, ids);
    return ids;
  };
  for (let i = 0; i < segCount; i++) {
    const a = profile[i], b = profile[(i + 1) % n];
    if (Math.abs(a[0]) < 1e-12 && Math.abs(b[0]) < 1e-12) continue;
    const ra = ring(i, !!opts.smooth), rb = ring((i + 1) % n, !!opts.smooth);
    const aOnAxis = Math.abs(a[0]) < 1e-12, bOnAxis = Math.abs(b[0]) < 1e-12;
    for (let j = 0; j < seg; j++) {
      const A0 = ra[j], A1 = ra[j + 1], B0 = rb[j], B1 = rb[j + 1];
      if (aOnAxis) mesh.tri(A0, B1, B0);
      else if (bOnAxis) mesh.tri(A0, A1, B0);
      else { mesh.tri(A0, A1, B1); mesh.tri(A0, B1, B0); }
    }
  }
  const twoSided = (!opts.closed && !isClosedProfile(profile)) || !full;
  if (!twoSided) orientOutward(mesh);
  return { mesh, faces: [], lines: [], smooth: !!opts.smooth, twoSided, noEdges: false };
}
const isClosedProfile = (p: Vec2[]): boolean => Math.abs(p[0][0]) < 1e-12 && Math.abs(p[p.length - 1][0]) < 1e-12;

/** Dreiecke so drehen, dass das Volumen positiv ist (Normalen zeigen nach außen) – nur für geschlossene Gitter */
export function orientOutward(m: MeshBuilder) {
  let vol = 0;
  for (let k = 0; k < m.idx.length; k += 3) {
    const P = [0, 1, 2].map((q) => { const i = m.idx[k + q]; return [m.pos[3 * i], m.pos[3 * i + 1], m.pos[3 * i + 2]] as V3; });
    vol += dot(P[0], cross(P[1], P[2]));
  }
  if (vol < 0) for (let k = 0; k < m.idx.length; k += 3) { const t = m.idx[k + 1]; m.idx[k + 1] = m.idx[k + 2]; m.idx[k + 2] = t; }
}

export const cylinderP = (r: number, h: number): Vec2[] => [[0, 0], [r, 0], [r, h], [0, h]];
export const coneP = (r: number, h: number): Vec2[] => [[0, 0], [r, 0], [0, h]];
export const frustumP = (r1: number, r2: number, h: number): Vec2[] => [[0, 0], [r1, 0], [r2, h], [0, h]];
/** Halbkreisprofil der Kugel um den Mittelpunkt (0, 0): von Südpol bis Nordpol */
export function sphereP(R: number, from = -90, to = 90, steps = 24): Vec2[] {
  return Array.from({ length: steps + 1 }, (_, i) => { const f = ((from + ((to - from) * i) / steps) * Math.PI) / 180; return [Math.abs(Math.cos(f)) < 1e-9 ? 0 : R * Math.cos(f), R * Math.sin(f)] as Vec2; });
}

/** Regelmäßige Körper: Ecken und Flächen, danach so gedreht, dass Fläche 0 unten liegt (Normale −z) */
export function platonic(kind: "tetrahedron" | "octahedron" | "dodecahedron" | "icosahedron", a: number): Built {
  const phi = (1 + Math.sqrt(5)) / 2;
  let v: V3[] = [];
  let faces: number[][] = [];
  let edge = 1;
  if (kind === "tetrahedron") {
    v = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    faces = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]];
    edge = 2 * Math.SQRT2;
  } else if (kind === "octahedron") {
    v = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    faces = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
    edge = Math.SQRT2;
  } else if (kind === "icosahedron") {
    v = [[0, 1, phi], [0, -1, phi], [0, 1, -phi], [0, -1, -phi], [1, phi, 0], [-1, phi, 0], [1, -phi, 0], [-1, -phi, 0], [phi, 0, 1], [-phi, 0, 1], [phi, 0, -1], [-phi, 0, -1]];
    edge = 2;
    // Flächen: Dreiecke aus je drei paarweise benachbarten Ecken
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
      const d = (p: number, q: number) => Math.abs(len(sub(v[p], v[q])) - 2) < 1e-6;
      if (d(i, j) && d(j, k) && d(i, k)) faces.push([i, j, k]);
    }
  } else {
    const ip = 1 / phi;
    v = [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1],
      [0, phi, ip], [0, phi, -ip], [0, -phi, ip], [0, -phi, -ip], [ip, 0, phi], [ip, 0, -phi], [-ip, 0, phi], [-ip, 0, -phi],
      [phi, ip, 0], [phi, -ip, 0], [-phi, ip, 0], [-phi, -ip, 0]];
    edge = 2 / phi;
    // Flächen = zu den 12 Ecken des Ikosaeders duale Richtungen: die fünf Ecken mit größtem Skalarprodukt
    const dirs: V3[] = [[0, 1, phi], [0, -1, phi], [0, 1, -phi], [0, -1, -phi], [1, phi, 0], [-1, phi, 0], [1, -phi, 0], [-1, -phi, 0], [phi, 0, 1], [-phi, 0, 1], [phi, 0, -1], [-phi, 0, -1]];
    for (const d of dirs) {
      const nd = norm(d);
      const best = Math.max(...v.map((p) => dot(p, nd)));
      const ids = v.map((p, i) => [dot(p, nd), i] as const).filter(([s]) => s > best - 1e-6).map(([, i]) => i);
      const c = mean(ids.map((i) => v[i]));
      const e1 = norm(sub(v[ids[0]], c)), e2 = cross(nd, e1);
      ids.sort((p, q) => Math.atan2(dot(sub(v[p], c), e2), dot(sub(v[p], c), e1)) - Math.atan2(dot(sub(v[q], c), e2), dot(sub(v[q], c), e1)));
      faces.push(ids);
    }
  }
  const scale = a / edge;
  v = v.map((p) => mul(p, scale));
  // Fläche 0 nach unten drehen (Normale → −z)
  const f0 = faces[0].map((i) => v[i]);
  const n0 = norm(cross(sub(f0[1], f0[0]), sub(f0[2], f0[0])));
  const out0 = dot(n0, sub(mean(f0), mean(v))) < 0 ? mul(n0, -1) : n0;
  v = v.map((p) => alignTo(p, out0, [0, 0, -1]));
  // Mitte über den Boden, z ≥ 0, Mitte der Fläche 0 im Ursprung (xy)
  const minZ = Math.min(...v.map((p) => p[2]));
  const bc = mean(faces[0].map((i) => v[i]));
  v = v.map((p) => [p[0] - bc[0], p[1] - bc[1], p[2] - minZ] as V3);
  return polyhedron(v, faces);
}

/** Drehung, die Richtung a auf Richtung b legt (Rodrigues) */
export function alignTo(p: V3, a: V3, b: V3): V3 {
  const axis = cross(a, b);
  const s = len(axis), c = dot(a, b);
  if (s < 1e-9) return c > 0 ? p : [p[0], -p[1], -p[2]] as V3;
  const k = mul(axis, 1 / s);
  return add(add(mul(p, c), mul(cross(k, p), s)), mul(k, dot(k, p) * (1 - c)));
}

export { rotZ };
