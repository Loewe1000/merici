// 3D-Baustein, Teil 2: Netze. Ein Netz besteht aus Flächen in der Ebene; jede Fläche außer der ersten hängt mit einer
// Faltkante (hinge) an einer anderen. Gefaltet wird, indem jede Fläche um ihre Faltkante um den Winkel `angle` aufgeklappt
// wird (0 = flach). Reines Modul.
import type { Solid3Net, Vec2, Vec3 } from "@app/src/content/types";
import { add, baseCorners, centroid2, circlePts, cross, dot, mul, norm, sub, type V3 } from "./solid3geom";

export interface NetFace {
  pts: Vec2[];
  /** Fläche, an der diese hängt (−1 = Wurzel) */
  parent: number;
  /** Faltkante in Netzkoordinaten (gemeinsame Kante mit der Elternfläche) */
  hinge?: [Vec2, Vec2];
  /** Faltwinkel vom flachen Netz bis zum Körper (Bogenmaß) */
  angle: number;
}
export interface NetModel {
  faces: NetFace[];
  /** faltbar (alle Flächen hängen mit Faltkanten zusammen und der Körper ist eckig) */
  foldable: boolean;
  /** Netzmitte (zum Zentrieren) */
  center: Vec2;
}

type P = Vec2;
const sub2 = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const add2 = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const mul2 = (a: P, k: number): P => [a[0] * k, a[1] * k];
const len2 = (a: P) => Math.hypot(a[0], a[1]);
const same2 = (a: P, b: P) => Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7;

/** Würfelnetze: 11 Anordnungen aus Quadraten [Spalte, Zeile]; 0–5 = 1-4-1, 6–8 = 2-3-1, 9 = 2-2-2, 10 = 3-3 */
export const CUBE_NETS: [number, number][][] = [
  [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2]],
  [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]],
  [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [2, 2]],
  [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]],
  [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]],
  [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [2, 2]],
  [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [1, 2]],
  [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [2, 2]],
  [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [3, 2]],
  [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]],
  [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]],
];

/** Faltkanten aus gemeinsamen Kanten bestimmen (Breitensuche ab Fläche 0); Winkel für alle gleich */
function connect(polys: P[][], angle: number): NetFace[] {
  const faces: NetFace[] = polys.map((pts) => ({ pts, parent: -1, angle }));
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length) {
    const i = queue.shift()!;
    for (let j = 0; j < faces.length; j++) {
      if (seen.has(j)) continue;
      const h = sharedEdge(faces[i].pts, faces[j].pts);
      if (!h) continue;
      faces[j].parent = i; faces[j].hinge = h; seen.add(j); queue.push(j);
    }
  }
  return faces;
}
function sharedEdge(a: P[], b: P[]): [P, P] | null {
  for (let i = 0; i < a.length; i++) {
    const p = a[i], q = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j++) {
      const r = b[j], s = b[(j + 1) % b.length];
      if ((same2(p, r) && same2(q, s)) || (same2(p, s) && same2(q, r))) return [p, q];
    }
  }
  return null;
}

const rect = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Netz zu einer Netz-Angabe; null bei unbrauchbaren Maßen */
export function buildNet(net: Solid3Net): NetModel | null {
  let faces: NetFace[] = [];
  let foldable = true;
  if (net.faces) {
    // freie Flächen: Faltkanten, wo Flächen eine Kante teilen
    const polys = net.faces.map((f) => f.pts.map((p) => [p[0], p[1]] as P));
    faces = connect(polys, Math.PI / 2);
    net.faces.forEach((f, i) => { if (f.angle !== undefined) faces[i].angle = f.angle; });
    // Falten nur, wenn alle Flächen zusammenhängen UND jede hängende Fläche ihren Faltwinkel ausdrücklich hat (sonst würde ein Netz
    // „gefaltet“, das gar nicht zu einem Körper schließt, z. B. ein Netz zur Auswahl) – und es mehr als eine Fläche gibt
    foldable = net.faces.length > 1 && faces.every((f, i) => i === 0 || f.parent >= 0) && net.faces.every((f, i) => i === 0 || f.angle !== undefined);
  } else if (net.of) {
    const o = net.of;
    switch (o.body) {
      case "cube": {
        const cells = CUBE_NETS[Math.max(0, Math.min(10, net.layout ?? 3))] ?? CUBE_NETS[3];
        faces = connect(cells.map(([c, r]) => rect(c * o.a, -r * o.a, (c + 1) * o.a, -(r + 1) * o.a)), Math.PI / 2);
        break;
      }
      case "cuboid": {
        // Kreuz: Boden a × b in der Mitte, vorn/hinten a × c, links/rechts b × c, Deckel hinter der Rückwand
        const { a, b, c } = o;
        faces = connect([rect(0, 0, a, b), rect(0, -c, a, 0), rect(a, 0, a + c, b), rect(0, b, a, b + c), rect(-c, 0, 0, b), rect(0, b + c, a, 2 * b + c)], Math.PI / 2);
        break;
      }
      case "prism": {
        const base = baseCorners(o.base);
        const c = centroid2(base);
        const pts = base.map((p) => sub2(p, c));
        const n = pts.length;
        faces.push({ pts: pts, parent: -1, angle: 0 });
        const out = (i: number): P => { const e = sub2(pts[(i + 1) % n], pts[i]); const l = len2(e) || 1; return [e[1] / l, -e[0] / l]; };
        for (let i = 0; i < n; i++) {
          const p = pts[i], q = pts[(i + 1) % n], nn = mul2(out(i), o.h);
          faces.push({ pts: [p, q, add2(q, nn), add2(p, nn)], parent: 0, hinge: [p, q], angle: Math.PI / 2 });
        }
        // Deckel: Spiegelbild der Grundfläche an der Kante 0, hinter die Rückkante der Seitenfläche 0 gelegt
        const p0 = pts[0], p1 = pts[1], e = norm3([p1[0] - p0[0], p1[1] - p0[1], 0]);
        const reflect = (p: P): P => { const d = sub2(p, p0); const al = d[0] * e[0] + d[1] * e[1]; const par = mul2([e[0], e[1]], al); const perp = sub2(d, par); return add2(p0, sub2(par, perp)); };
        const shift = mul2(out(0), o.h);
        const top = pts.map((p) => add2(reflect(p), shift));
        faces.push({ pts: top, parent: 1, hinge: [add2(p0, shift), add2(p1, shift)], angle: Math.PI / 2 });
        break;
      }
      case "pyramid": {
        const base = baseCorners(o.base);
        const c = centroid2(base);
        const pts = base.map((p) => sub2(p, c));
        const n = pts.length;
        faces.push({ pts, parent: -1, angle: 0 });
        for (let i = 0; i < n; i++) {
          const p = pts[i], q = pts[(i + 1) % n];
          const e = sub2(q, p), L = len2(e) || 1, eu = mul2(e, 1 / L), nu: P = [eu[1], -eu[0]];
          const d1 = Math.hypot(len2(p), o.h), d2 = Math.hypot(len2(q), o.h);
          const x = (d1 * d1 - d2 * d2 + L * L) / (2 * L);
          const y = Math.sqrt(Math.max(0, d1 * d1 - x * x));
          const apex = add2(add2(p, mul2(eu, x)), mul2(nu, y));
          // Abstand des Fußpunkts (Ursprung) von der Kante nach innen
          const dist = -(((0 - p[0]) * nu[0]) + ((0 - p[1]) * nu[1]));
          const delta = Math.atan2(o.h, dist);
          faces.push({ pts: [p, q, apex], parent: 0, hinge: [p, q], angle: Math.PI - delta });
        }
        break;
      }
      case "cylinder": {
        const W = 2 * Math.PI * o.r;
        const rc = o.r;
        const lay = net.layout ?? 0;
        const xb = W / 2, xt = lay === 1 ? W / 4 : lay === 2 ? (3 * W) / 4 : W / 2;
        faces = [
          { pts: rect(0, 0, W, o.h), parent: -1, angle: 0 },
          { pts: circlePts([xb, -rc], rc, 64).slice(0, 64), parent: 0, angle: 0 },
          { pts: circlePts([xt, o.h + rc], rc, 64).slice(0, 64), parent: 0, angle: 0 },
        ];
        foldable = false;
        break;
      }
      case "cone": {
        const s = Math.hypot(o.r, o.h);
        const phi = (2 * Math.PI * o.r) / s;
        const arc: P[] = Array.from({ length: 49 }, (_, i) => { const t = -phi / 2 + (phi * i) / 48; return [s * Math.sin(t), -s * Math.cos(t)] as P; });
        faces = [
          { pts: [[0, 0], ...arc], parent: -1, angle: 0 },
          { pts: circlePts([0, -s - o.r], o.r, 64).slice(0, 64), parent: 0, angle: 0 },
        ];
        foldable = false;
        break;
      }
      case "cutout": {
        const { w, l, x } = o;
        faces = [
          { pts: rect(x, x, w - x, l - x), parent: -1, angle: 0 },
          { pts: rect(x, 0, w - x, x), parent: 0, hinge: [[x, x], [w - x, x]], angle: Math.PI / 2 },
          { pts: rect(w - x, x, w, l - x), parent: 0, hinge: [[w - x, x], [w - x, l - x]], angle: Math.PI / 2 },
          { pts: rect(x, l - x, w - x, l), parent: 0, hinge: [[x, l - x], [w - x, l - x]], angle: Math.PI / 2 },
          { pts: rect(0, x, x, l - x), parent: 0, hinge: [[x, x], [x, l - x]], angle: Math.PI / 2 },
        ];
        break;
      }
    }
  }
  if (!faces.length) return null;
  // Ausrichtung: nichts wird gedreht; Netzmitte aus dem Umriss
  const all = faces.flatMap((f) => f.pts);
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const center: P = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  return { faces, foldable, center };
}
const norm3 = (v: V3): V3 => norm(v);

/** Eckpunkte jeder Fläche im Raum bei Faltstand `unfold` (1 = flach, 0 = zum Körper gefaltet); z ≥ 0, Wurzelfläche liegt auf z = 0 */
export function foldFaces(model: NetModel, unfold: number): Vec3[][] {
  const t = Math.max(0, Math.min(1, unfold));
  const result: Vec3[][] = [];
  const maps: ((p: V3) => V3)[] = [];
  const done = new Set<number>();
  const doFace = (i: number) => {
    if (done.has(i)) return;
    done.add(i);
    const f = model.faces[i];
    const flat = f.pts.map((p) => [p[0] - model.center[0], p[1] - model.center[1], 0] as V3);
    if (f.parent < 0 || !f.hinge || !model.foldable) { maps[i] = (p) => p; result[i] = flat; return; }
    doFace(f.parent);
    const a: V3 = [f.hinge[0][0] - model.center[0], f.hinge[0][1] - model.center[1], 0];
    const b: V3 = [f.hinge[1][0] - model.center[0], f.hinge[1][1] - model.center[1], 0];
    const axis = norm(sub(b, a));
    const rot = (p: V3, ang: number): V3 => {
      const d = sub(p, a);
      const c = Math.cos(ang), s = Math.sin(ang);
      return add(a, add(add(mul(d, c), mul(cross(axis, d), s)), mul(axis, dot(axis, d) * (1 - c))));
    };
    const cen = flat.reduce((s, p) => add(s, p), [0, 0, 0] as V3).map((v) => v / flat.length) as V3;
    const sign = rot(cen, Math.PI / 2)[2] >= 0 ? 1 : -1;
    const ang = sign * f.angle * (1 - t);
    const parent = maps[f.parent];
    maps[i] = (p) => parent(rot(p, ang));
    result[i] = flat.map((p) => maps[i](p));
  };
  model.faces.forEach((_, i) => doFace(i));
  return result;
}

/** Prüfung: gefaltet liegen alle Ecken auf wenigen Punkten und alle Flächen sind geschlossen (Netz des Körpers stimmt) */
export function foldedVertexCount(model: NetModel): number {
  const pts = foldFaces(model, 0).flat();
  const keys = new Set(pts.map((p) => p.map((v) => Math.round(v * 1e4)).join(",")));
  return keys.size;
}
