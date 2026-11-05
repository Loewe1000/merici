import * as THREE from "three";

/**
 * Wasserflächen als zusammenhängende Gewässer: aus den Wasserfeldern (Feldmitten, ganzzahlig) werden Gebiete
 * (4er-Nachbarschaft) und ihre Umrisse gebildet, damit Oberfläche, Grund, Ufersaum und die Mulde der Insel je
 * Gewässer ein Stück sind (keine Rahmen zwischen Nachbarfeldern).
 *
 * Koordinaten: Ecken des Rasters liegen auf ganzen Zahlen (Ecke (i, j) = Weltpunkt (i - 0,5, j - 0,5) in Feldmitten-
 * Koordinaten). Alle Umrisse laufen so, dass das Wasser links liegt (Links von d = (-d.z, d.x)); äußere Umrisse und
 * Umrisse um Landinseln im Wasser haben dadurch entgegengesetzten Drehsinn.
 */
export type Cell = { x: number; z: number };
export type Pt = { x: number; z: number };
export type Region = { cells: Cell[]; loops: Pt[][] };

const key = (x: number, z: number) => `${x},${z}`;

/** Zusammenhängende Gebiete der Felder samt Umrissen. */
export function regionsOf(cells: Cell[]): Region[] {
  const water = new Map(cells.map((cell) => [key(cell.x, cell.z), cell]));
  const seen = new Set<string>();
  const out: Region[] = [];
  for (const start of cells) {
    if (seen.has(key(start.x, start.z))) continue;
    const part: Cell[] = [];
    const stack = [start];
    seen.add(key(start.x, start.z));
    while (stack.length) {
      const cell = stack.pop()!;
      part.push(cell);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const next = water.get(key(cell.x + dx, cell.z + dz));
        if (next && !seen.has(key(next.x, next.z))) {
          seen.add(key(next.x, next.z));
          stack.push(next);
        }
      }
    }
    out.push({ cells: part, loops: loopsOf(part) });
  }
  return out;
}

type Edge = { from: [number, number]; to: [number, number] };

function loopsOf(cells: Cell[]): Pt[][] {
  const inside = new Set(cells.map((cell) => key(cell.x, cell.z)));
  const edges: Edge[] = [];
  for (const { x, z } of cells) {
    if (!inside.has(key(x, z - 1))) edges.push({ from: [x, z], to: [x + 1, z] });
    if (!inside.has(key(x + 1, z))) edges.push({ from: [x + 1, z], to: [x + 1, z + 1] });
    if (!inside.has(key(x, z + 1))) edges.push({ from: [x + 1, z + 1], to: [x, z + 1] });
    if (!inside.has(key(x - 1, z))) edges.push({ from: [x, z + 1], to: [x, z] });
  }
  const from = new Map<string, Edge[]>();
  for (const edge of edges) {
    const k = key(...edge.from);
    (from.get(k) ?? from.set(k, []).get(k)!).push(edge);
  }
  const used = new Set<Edge>();
  const loops: Pt[][] = [];
  for (const first of edges) {
    if (used.has(first)) continue;
    const corners: [number, number][] = [];
    let edge: Edge | undefined = first;
    while (edge && !used.has(edge)) {
      used.add(edge);
      corners.push(edge.from);
      const options: Edge[] = (from.get(key(...edge.to)) ?? []).filter((item) => !used.has(item));
      const current: Edge = edge;
      const din = [edge.to[0] - edge.from[0], edge.to[1] - edge.from[1]];
      // an Engstellen (zwei Möglichkeiten) die engere Linkskurve: so trennen sich diagonal berührende Felder
      void current;
      options.sort((a: Edge, b: Edge) => {
        const cross = (e: Edge) => din[0] * (e.to[1] - e.from[1]) - din[1] * (e.to[0] - e.from[0]);
        return cross(b) - cross(a);
      });
      edge = options[0];
    }
    loops.push(simplify(corners.map(([i, j]) => ({ x: i - 0.5, z: j - 0.5 }))));
  }
  return loops;
}

/** Entfernt Punkte auf geraden Strecken. */
function simplify(points: Pt[]): Pt[] {
  const n = points.length;
  return points.filter((p, i) => {
    const a = points[(i + n - 1) % n],
      b = points[(i + 1) % n];
    return (p.x - a.x) * (b.z - p.z) - (p.z - a.z) * (b.x - p.x) !== 0;
  });
}

const dirOf = (a: Pt, b: Pt): Pt => {
  const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  return { x: (b.x - a.x) / l, z: (b.z - a.z) / l };
};

/** Verschiebt den Umriss um `d` nach links (zum Wasser hin; negativ: nach außen). */
export function offsetLoop(loop: Pt[], d: number): Pt[] {
  const n = loop.length;
  return loop.map((p, i) => {
    const din = dirOf(loop[(i + n - 1) % n], p),
      dout = dirOf(p, loop[(i + 1) % n]);
    return { x: p.x + d * (-din.z - dout.z), z: p.z + d * (din.x + dout.x) };
  });
}

/** Fläche mit Vorzeichen (in x,z). */
export function areaOf(loop: Pt[]) {
  let sum = 0;
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length];
    sum += p.x * q.z - q.x * p.z;
  });
  return sum / 2;
}

/**
 * Punktfolge des Umrisses mit gerundeten Ecken: Wasserecken (Linkskurven) mit `convex`, einspringende Ecken mit
 * `concave`. Die Folge liegt in Shape-Koordinaten (x, -z), damit sie nach `rotateX(-PI/2)` an der Weltstelle landet.
 */
export function roundedPoints(loop: Pt[], convex = 0.1, concave = 0.04, steps = 4): THREE.Vector2[] {
  const n = loop.length;
  const out: THREE.Vector2[] = [];
  loop.forEach((p, i) => {
    const a = loop[(i + n - 1) % n],
      b = loop[(i + 1) % n];
    const din = dirOf(a, p),
      dout = dirOf(p, b);
    const left = din.x * dout.z - din.z * dout.x > 0;
    const r = Math.min(left ? convex : concave, Math.hypot(p.x - a.x, p.z - a.z) / 2.2, Math.hypot(b.x - p.x, b.z - p.z) / 2.2);
    const start = { x: p.x - din.x * r, z: p.z - din.z * r },
      end = { x: p.x + dout.x * r, z: p.z + dout.z * r };
    for (let s = 0; s <= steps; s++) {
      const t = s / steps,
        u = 1 - t;
      out.push(new THREE.Vector2(u * u * start.x + 2 * u * t * p.x + t * t * end.x, -(u * u * start.z + 2 * u * t * p.z + t * t * end.z)));
    }
  });
  return out;
}

/** Wie viele Rundungen: Wasserfläche (im Inneren des Gewässers) mit Inseln als Löchern. */
export function waterShapes(region: Region, d: number, convex = 0.1, concave = 0.04): THREE.Shape[] {
  const loops = region.loops;
  if (!loops.length) return [];
  // Gewässer-Außenseite: größte Fläche; alle Umrisse mit gleichem Drehsinn sind (gleichberechtigt) Außenränder
  const sign = Math.sign(areaOf(loops.reduce((best, loop) => (Math.abs(areaOf(loop)) > Math.abs(areaOf(best)) ? loop : best))));
  const outer = loops.filter((loop) => Math.sign(areaOf(loop)) === sign);
  const inner = loops.filter((loop) => Math.sign(areaOf(loop)) !== sign);
  return outer.map((loop) => {
    const shape = new THREE.Shape(roundedPoints(offsetLoop(loop, d), convex, concave));
    for (const hole of inner) {
      const first = hole[0];
      if (inside(loop, first)) shape.holes.push(new THREE.Path(roundedPoints(offsetLoop(hole, d), convex, concave)));
    }
    return shape;
  });
}

/** Landstücke im Gewässer (Umriss um Land): als eigene Formen, z. B. für die Rasenplatte unter Wegfeldern. */
export function landPatches(region: Region, d = 0): THREE.Shape[] {
  const loops = region.loops;
  if (!loops.length) return [];
  const sign = Math.sign(areaOf(loops.reduce((best, loop) => (Math.abs(areaOf(loop)) > Math.abs(areaOf(best)) ? loop : best))));
  return loops.filter((loop) => Math.sign(areaOf(loop)) !== sign).map((loop) => new THREE.Shape(roundedPoints(offsetLoop(loop, d), 0.04, 0.1)));
}

function inside(loop: Pt[], p: Pt) {
  let c = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const a = loop[i],
      b = loop[j];
    if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) c = !c;
  }
  return c;
}

/** Rahmen entlang aller Umrisse zwischen den Abständen `from` und `to` (zum Wasser hin gemessen). */
export function frameShapes(region: Region, from: number, to: number): THREE.Shape[] {
  const out: THREE.Shape[] = [];
  for (const loop of region.loops) {
    const a = roundedPoints(offsetLoop(loop, from)),
      b = roundedPoints(offsetLoop(loop, to));
    // Der Außenrand des Rahmens ist der größere der beiden Umrisse.
    const aBig = Math.abs(polyArea(a)) > Math.abs(polyArea(b));
    out.push(Object.assign(new THREE.Shape(aBig ? a : b), { holes: [new THREE.Path(aBig ? b : a)] }));
  }
  return out;
}

function polyArea(points: THREE.Vector2[]) {
  let sum = 0;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    sum += p.x * q.y - q.x * p.y;
  });
  return sum / 2;
}
