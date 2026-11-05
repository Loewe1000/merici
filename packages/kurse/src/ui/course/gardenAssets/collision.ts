import * as THREE from "three";

/**
 * Grobe Durchdringungsprüfung zwischen Nutrotto und Gegenständen (Test und Galerie).
 * Jede Mesh-Fläche wird als Körper ihrer Form behandelt (Kugel, Zylinder, Kapsel, Ring, sonst Quader) und mit
 * Stützpunkten (Ecken, Achsen, Gitter) des anderen Körpers verglichen; Durchdringung tiefer als `tolerance` gilt als Treffer.
 */
type Shape = (p: THREE.Vector3) => number; // > 0: so tief liegt der lokale Punkt im Körper

type Body = {
  mesh: THREE.Mesh;
  box: THREE.Box3;
  inverse: THREE.Matrix4;
  depth: Shape;
  samples: () => THREE.Vector3[];
  label: string;
};

function shapeOf(geometry: THREE.BufferGeometry): { depth: Shape; local: THREE.Vector3[] } {
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox!;
  const centre = bb.getCenter(new THREE.Vector3());
  const half = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const boxDepth: Shape = (p) =>
    Math.min(half.x - Math.abs(p.x - centre.x), half.y - Math.abs(p.y - centre.y), half.z - Math.abs(p.z - centre.z));
  const grid = (step: number) => {
    const points: THREE.Vector3[] = [];
    const n = (h: number) => Math.max(1, Math.ceil((2 * h) / step));
    for (let i = 0; i <= n(half.x); i++)
      for (let j = 0; j <= n(half.y); j++)
        for (let k = 0; k <= n(half.z); k++)
          points.push(new THREE.Vector3(
            centre.x - half.x + (2 * half.x * i) / n(half.x),
            centre.y - half.y + (2 * half.y * j) / n(half.y),
            centre.z - half.z + (2 * half.z * k) / n(half.z),
          ));
    return points;
  };
  const vertices = () => {
    const position = geometry.getAttribute("position");
    const out: THREE.Vector3[] = [];
    for (let i = 0; i < position.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(position, i));
    return out;
  };
  const type = geometry.type;
  const p = (geometry as unknown as { parameters: Record<string, number> }).parameters ?? {};
  if (type === "SphereGeometry") {
    const r = p.radius ?? 1;
    return { depth: (v) => r - v.length(), local: vertices() };
  }
  if (type === "CylinderGeometry" || type === "ConeGeometry") {
    const rt = type === "ConeGeometry" ? 0 : p.radiusTop, rb = type === "ConeGeometry" ? p.radius : p.radiusBottom;
    const h = p.height;
    const axis: THREE.Vector3[] = [];
    for (let y = -h / 2; y <= h / 2 + 1e-6; y += Math.max(0.02, h / 8)) axis.push(new THREE.Vector3(0, y, 0));
    return {
      depth: (v) => {
        const t = (v.y + h / 2) / h;
        const r = rb + (rt - rb) * t;
        return Math.min(r - Math.hypot(v.x, v.z), h / 2 - Math.abs(v.y));
      },
      local: [...vertices(), ...axis],
    };
  }
  if (type === "CapsuleGeometry") {
    const r = p.radius, l = p.height ?? p.length ?? 0;
    const axis: THREE.Vector3[] = [];
    for (let y = -l / 2; y <= l / 2 + 1e-6; y += 0.02) axis.push(new THREE.Vector3(0, y, 0));
    return {
      depth: (v) => {
        const y = Math.max(-l / 2, Math.min(l / 2, v.y));
        return r - Math.hypot(v.x, v.y - y, v.z);
      },
      local: [...vertices(), ...axis],
    };
  }
  if (type === "TorusGeometry") {
    const R = p.radius, t = p.tube;
    return { depth: (v) => t - Math.hypot(Math.hypot(v.x, v.y) - R, v.z), local: vertices() };
  }
  if (type === "LatheGeometry") {
    // Drehkörper (Möhre, Hütchen, Baumstufe): Außenradius je Höhe aus den Eckpunkten, hier als Zylinder der Eckpunkte genähert.
    const verts = vertices();
    return {
      depth: (v) => {
        let r = 0;
        for (const q of verts) if (Math.abs(q.y - v.y) < 0.02) r = Math.max(r, Math.hypot(q.x, q.z));
        return Math.min(r - Math.hypot(v.x, v.z), bb.max.y - v.y, v.y - bb.min.y);
      },
      local: verts,
    };
  }
  return { depth: boxDepth, local: [...vertices(), ...grid(0.06)] };
}

type Tube = { points: THREE.Vector3[]; radii: ArrayLike<number> };
const segment = new THREE.Vector3(), toPoint = new THREE.Vector3();

/** Verformbare glatte Röhre (Schwanz): Tiefe aus dem Abstand zur Mittellinie, Stützpunkte sind die aktuellen Eckpunkte und die Mittellinie. */
function surfaceShape(geometry: THREE.BufferGeometry): ReturnType<typeof shapeOf> {
  const position = geometry.getAttribute("position");
  const local: THREE.Vector3[] = [];
  for (let i = 0; i < position.count; i++) local.push(new THREE.Vector3().fromBufferAttribute(position, i));
  return { depth: () => -1, local };
}

function tubeShape(geometry: THREE.BufferGeometry, tube: Tube): ReturnType<typeof shapeOf> {
  const position = geometry.getAttribute("position");
  const local: THREE.Vector3[] = [];
  for (let i = 0; i < position.count; i++) local.push(new THREE.Vector3().fromBufferAttribute(position, i));
  local.push(...tube.points.map((p) => p.clone()));
  return {
    depth: (v) => {
      let best = -Infinity;
      for (let i = 0; i + 1 < tube.points.length; i++) {
        const a = tube.points[i];
        segment.copy(tube.points[i + 1]).sub(a);
        const length2 = segment.lengthSq();
        const t = length2 > 0 ? Math.max(0, Math.min(1, toPoint.copy(v).sub(a).dot(segment) / length2)) : 0;
        const r = tube.radii[i] + (tube.radii[i + 1] - tube.radii[i]) * t;
        best = Math.max(best, r - toPoint.copy(a).addScaledVector(segment, t).distanceTo(v));
      }
      return best;
    },
    local,
  };
}

const cache = new WeakMap<THREE.BufferGeometry, ReturnType<typeof shapeOf>>();

function visibleChain(object: THREE.Object3D) {
  for (let o: THREE.Object3D | null = object; o; o = o.parent) if (!o.visible) return false;
  return true;
}

export type Probe = { name: string; skip?: (mesh: THREE.Mesh) => boolean };

/** Alle sichtbaren Meshes unterhalb von `root` als Körper (Stand: aktuelle Weltmatrizen). */
export function bodiesOf(root: THREE.Object3D, skip?: (mesh: THREE.Mesh) => boolean): Body[] {
  root.updateWorldMatrix(true, true);
  const out: Body[] = [];
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !visibleChain(object)) return;
    if (skip?.(object)) return;
    const geometry = object.geometry as THREE.BufferGeometry;
    const tube = geometry.userData.tube as Tube | undefined;
    let shape = tube ? undefined : cache.get(geometry);
    if (tube) shape = tubeShape(geometry, tube);
    else if (!shape) {
      // dünne Flächen (Tuch): nur ihre Eckpunkte zählen, sie selbst nehmen keine Punkte anderer auf
      cache.set(geometry, (shape = geometry.userData.surface ? surfaceShape(geometry) : shapeOf(geometry)));
    }
    const box = new THREE.Box3().setFromObject(object);
    const matrix = object.matrixWorld.clone();
    const inverse = matrix.clone().invert();
    const local = shape.local;
    const scale = new THREE.Vector3().setFromMatrixScale(matrix);
    const unit = Math.min(scale.x, scale.y, scale.z);
    out.push({
      mesh: object,
      box,
      inverse,
      // Tiefe in Weltmaßen (ungefähr): lokale Tiefe mal kleinster Maßstab
      depth: (p) => shape!.depth(p) * unit,
      samples: () => local.map((v) => v.clone().applyMatrix4(matrix)),
      label: object.name || object.geometry.type,
    });
  });
  return out;
}

export type Hit = { depth: number; a: string; b: string; at: THREE.Vector3 };

/** Größte Durchdringung zwischen zwei Körpermengen (leer: keine über `tolerance`). */
export function worstOverlap(a: Body[], b: Body[], tolerance: number): Hit | undefined {
  let worst: Hit | undefined;
  const local = new THREE.Vector3();
  const check = (from: Body, into: Body) => {
    for (const point of from.samples()) {
      if (!into.box.containsPoint(point)) continue;
      local.copy(point).applyMatrix4(into.inverse);
      const depth = into.depth(local);
      if (depth > tolerance && (!worst || depth > worst.depth)) worst = { depth, a: from.label, b: into.label, at: point.clone() };
    }
  };
  for (const x of a)
    for (const y of b) {
      if (!x.box.intersectsBox(y.box)) continue;
      check(x, y);
      check(y, x);
    }
  return worst;
}
