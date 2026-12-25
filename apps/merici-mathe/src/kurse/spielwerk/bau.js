// Baukasten: viele kleine Körper werden zu einem Netz mit Eckfarben verschmolzen (wenige Zeichenaufrufe).
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Material für alles aus dem Baukasten. Nicht entsorgen, es gehört allen. */
export const stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
export const stoffBeidseitig = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });

let s = 11;
export const wuerfel = (a = 1, b = 0) => { s = (s * 16807) % 2147483647; return b + (a - b) * (s / 2147483647); };

const _c = new THREE.Color(), _c2 = new THREE.Color(), _o = new THREE.Object3D();

export class Bau {
  constructor() { this.teile = []; }
  /** o: {p:[x,y,z], r:[x,y,z], s:zahl|[x,y,z], flach, rausch, oben: zweite Farbe für einen Verlauf nach oben} */
  dazu(geo, farbe, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const n of Object.keys(g.attributes)) if (n !== "position" && n !== "normal") g.deleteAttribute(n);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), pos = g.attributes.position;
    g.computeBoundingBox();
    const y0 = g.boundingBox.min.y, h = g.boundingBox.max.y - y0 || 1;
    let hell = 1;
    for (let i = 0; i < n; i++) {
      if (i % 3 === 0) hell = 1 + (o.rausch ?? 0) * (wuerfel() - 0.5);
      if (typeof farbe === "function") farbe(_c, pos.getX(i), pos.getY(i), pos.getZ(i)); else _c.set(farbe);
      if (o.oben) _c.lerp(_c2.set(o.oben), (pos.getY(i) - y0) / h);
      col[i * 3] = _c.r * hell; col[i * 3 + 1] = _c.g * hell; col[i * 3 + 2] = _c.b * hell;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    _o.position.set(...(o.p ?? [0, 0, 0])); _o.rotation.set(...(o.r ?? [0, 0, 0]));
    const k = o.s ?? 1; if (typeof k === "number") _o.scale.setScalar(k); else _o.scale.set(...k);
    _o.updateMatrix(); g.applyMatrix4(_o.matrix);
    if (o.flach) g.computeVertexNormals();
    this.teile.push(g);
    return this;
  }
  kasten(b, h, t, farbe, o) { return this.dazu(new THREE.BoxGeometry(b, h, t), farbe, o); }
  rolle(r1, r2, h, farbe, o = {}) { return this.dazu(new THREE.CylinderGeometry(r1, r2, h, o.n ?? 10, 1, !!o.offen), farbe, o); }
  kugel(r, farbe, o = {}) { return this.dazu(new THREE.SphereGeometry(r, o.n ?? 16, o.m ?? 12), farbe, o); }
  brocken(r, farbe, o = {}) {
    const g = new THREE.IcosahedronGeometry(r, o.fein ?? 1), p = g.attributes.position, m = new Map();
    for (let i = 0; i < p.count; i++) {
      const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join();
      if (!m.has(k)) m.set(k, 1 + (wuerfel() - 0.5) * (o.beule ?? 0.3));
      const f = m.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
    }
    return this.dazu(g, farbe, { flach: true, rausch: 0.12, ...o });
  }
  ring(r, d, farbe, o = {}) { return this.dazu(new THREE.TorusGeometry(r, d, o.m ?? 8, o.n ?? 20, o.bogen ?? Math.PI * 2), farbe, o); }
  /** Stange zwischen zwei Punkten */
  stange(a, b, r, farbe, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const g = new THREE.CylinderGeometry(o.r2 ?? r, r, l, o.n ?? 7);
    g.applyQuaternion(q); const m = A.add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z);
    return this.dazu(g, farbe, { ...o, p: undefined, r: undefined, s: undefined });
  }
  /** Freie Dreiecke: Liste von [a,b,c] mit Punkten [x,y,z] */
  dreiecke(liste, farbe, o = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(liste.flat(2), 3)); g.computeVertexNormals();
    return this.dazu(g, farbe, o);
  }
  netz({ schatten = true, empfang = true, beidseitig = false } = {}) {
    const m = new THREE.Mesh(mergeGeometries(this.teile), beidseitig ? stoffBeidseitig : stoff);
    m.castShadow = schatten; m.receiveShadow = empfang; this.teile = [];
    return m;
  }
}
export const viereck = (a, b, c, d) => [[a, b, c], [a, c, d]];
