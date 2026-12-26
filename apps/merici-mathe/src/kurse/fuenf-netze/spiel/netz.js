// Leuchtfäden: die Schnur zwischen den Pfosten und das Netz, das sich spannt, zuschnappt, zum Beutel wird, sich verheddert oder reißt.
import * as THREE from "three";
import { FARBE, lichtfleck } from "./figuren.js";

const MAX = 420,
  OBEN = new THREE.Vector3(0, 1, 0),
  klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  HOCH = 1.5, // so hoch spannt sich das Netz über die Tiere
  mulde = (u, v) => Math.sin(Math.PI * u) * Math.sin(Math.PI * v);

/** Bündel dünner Fäden in einem Netz (Instanzen) */
function buendel(radius, farbe, deck = 1, max = MAX) {
  const m = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(radius, radius, 1, 6, 1, true),
      new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false, transparent: deck < 1, opacity: deck }),
      max,
    ),
    o = new THREE.Object3D(),
    d = new THREE.Vector3();
  m.frustumCulled = false;
  m.count = 0;
  let n = 0;
  return {
    netz: m,
    von: () => (n = 0),
    faden(a, b, dick = 1) {
      if (n >= max) return;
      d.subVectors(b, a);
      const l = d.length();
      if (l < 1e-4) return;
      o.position.addVectors(a, b).multiplyScalar(0.5);
      o.quaternion.setFromUnitVectors(OBEN, d.divideScalar(l));
      o.scale.set(dick, l, dick);
      o.updateMatrix();
      m.setMatrixAt(n++, o.matrix);
    },
    bis() {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
    },
  };
}

/** steil: Höhe und Verschiebung nach vorn heben sich im Bild auf (Blickrichtung) */
export function baueFaeden(w, steil) {
  const g = new THREE.Group(),
    schnur = buendel(0.032, FARBE.faden, 1, 8),
    maschen = buendel(0.017, 0xffe39a),
    kante = buendel(0.034, FARBE.faden, 1, 80);
  // Lichtsaum unter der Schnur
  const saum = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: lichtfleck(), color: 0xffd98a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending,
        depthWrite: false, toneMapped: false }),
    );
    m.rotation.order = "YXZ";
    m.visible = false;
    g.add(m);
    return m;
  });
  g.add(schnur.netz, maschen.netz, kante.netz);
  w.szene.add(g);

  let ecken = [], // Weltpunkte A B C D
    beule = 0, // so weit wölbt sich das Netz im Bild
    nu = 6,
    nv = 6;
  const p = new THREE.Vector3();
  const boden = (u, v, ziel) => {
    const [a, b, c, d] = ecken;
    return ziel
      .set(0, 0, 0)
      .addScaledVector(a, (1 - u) * (1 - v))
      .addScaledVector(b, u * (1 - v))
      .addScaledVector(c, u * v)
      .addScaledVector(d, (1 - u) * v);
  };
  /** Anheben, ohne dass das Netz im Bild über seine Schnur hinausragt: Sonst läge es scheinbar über Igeln, die draußen schlafen */
  const hebe = (q, u, v, k) => {
    const h = (HOCH * mulde(u, v) + 0.15 * Math.min(1, 6 * mulde(u, v))) * k;
    q.y += h;
    q.z += h * steil - beule * mulde(u, v) * k;
  };
  /** knoten(u, v, p): verschiebt p. da(i + j): 0 bis 1, wie weit der Faden schon gezogen ist. ganz(p): fehlt hier der Faden? */
  function male(knoten, { da = () => 1, loch = () => false, dick = 1 } = {}) {
    const k = [];
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const q = boden(i / nu, j / nv, new THREE.Vector3());
        knoten(i / nu, j / nv, q);
        k.push(q);
      }
    const bei = (i, j) => k[i * (nv + 1) + j];
    maschen.von();
    kante.von();
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++)
        for (const [x, y] of [[1, 0], [0, 1]]) {
          if (i + x > nu || j + y > nv) continue;
          const t = klemm(da(i + j)),
            rand = x ? j === 0 || j === nv : i === 0 || i === nu;
          if (!t || loch((i + x / 2) / nu, (j + y / 2) / nv)) continue;
          p.lerpVectors(bei(i, j), bei(i + x, j + y), t);
          (rand ? kante : maschen).faden(bei(i, j), p, dick);
        }
    maschen.bis();
    kante.bis();
  }
  const leer = () => {
    for (const b of [maschen, kante]) b.von(), b.bis();
  };
  return {
    /** Schnur zwischen den Pfosten. orte: Weltpunkte, zu: auch vom letzten zum ersten */
    schnur(orte, zu) {
      const v = orte.map((o) => new THREE.Vector3(...o));
      schnur.von();
      saum.forEach((s) => (s.visible = false));
      const n = zu ? v.length : Math.max(0, v.length - 1);
      for (let i = 0; i < n; i++) {
        const a = v[i], b = v[(i + 1) % v.length], l = a.distanceTo(b);
        schnur.faden(a, b);
        saum[i].visible = true;
        saum[i].position.copy(a).add(b).multiplyScalar(0.5).setY(0.02);
        saum[i].rotation.set(-Math.PI / 2, Math.atan2(-(b.z - a.z), b.x - a.x), 0);
        saum[i].scale.set(l * 1.25, 0.6, 1);
      }
      schnur.bis();
    },
    /** Netz wächst von A nach C und wölbt sich über den Tieren */
    async spanne(orte, dauer = 0.4) {
      ecken = orte.map((o) => new THREE.Vector3(...o));
      const l = (a, b) => ecken[a].distanceTo(ecken[b]);
      nu = klemm(Math.round(Math.max(l(0, 1), l(2, 3)) * 1.7), 3, 11);
      nv = klemm(Math.round(Math.max(l(1, 2), l(3, 0)) * 1.7), 3, 11);
      const kreuz = (a, b, c) => Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)),
        schmal = Math.min(...ecken.map((a, i) => Math.max(...ecken.map((c) => kreuz(a, ecken[(i + 1) % 4], c))) / a.distanceTo(ecken[(i + 1) % 4])));
      beule = Math.min(0.5, schmal * 0.2);
      await w.lauf(dauer, (k) =>
        male((u, v, q) => hebe(q, u, v, k), { da: (s) => k * (nu + nv + 1) - s }),
      );
    },
    /** Zuschnappen: fällt und federt nach */
    async schnapp() {
      await w.lauf(0.16, (k) => male((u, v, q) => hebe(q, u, v, 1 - k)), (t) => t * t);
      await w.lauf(
        0.34,
        (k) =>
          male((u, v, q) => {
            const r = Math.hypot(u - 0.5, v - 0.5);
            q.y += Math.max(0, 0.42 * Math.cos(r * 9 - k * 11) * (1 - k) ** 2 * mulde(u, v));
          }, { dick: 1 + (1 - k) * 0.7 }),
        (t) => t,
      );
    },
    /** Zum Beutel raffen und tragen. mitte(k): Weltpunkt des Beutels, k von 0 bis 1 */
    async beutel(radius, mitte, dauer) {
      const m = new THREE.Vector3();
      await w.lauf(
        dauer,
        (k) => {
          const z = klemm(k / 0.45),
            f = z * z * (3 - 2 * z);
          m.set(...mitte(k));
          male((u, v, q) => {
            const x = 2 * u - 1, y = 2 * v - 1, d = Math.min(0.94, Math.max(Math.abs(x), Math.abs(y))), a = Math.atan2(-y, x),
              r = radius * Math.sin(Math.PI * d);
            p.set(m.x + Math.cos(a) * r, m.y + radius * (0.2 - Math.cos(Math.PI * d) * 1.1), m.z + Math.sin(a) * r);
            q.lerp(p, f);
          });
        },
        (t) => t,
      );
    },
    /** Passt nicht: zieht sich schief zusammen */
    async verheddere(dauer = 0.75) {
      const mitte = boden(0.5, 0.5, new THREE.Vector3());
      await w.lauf(
        dauer,
        (k) =>
          male((u, v, q) => {
            const f = Math.sin(Math.min(1, k * 1.5) * 1.57), i = u * 12.7 + v * 31.1, a = f * (1.5 + Math.sin(i) * 1.2),
              s = 1 - 0.62 * f + 0.16 * f * Math.sin(i * 3.1 + k * 9);
            const x = (q.x - mitte.x) * s, z = (q.z - mitte.z) * s;
            q.set(mitte.x + x * Math.cos(a) - z * Math.sin(a), q.y + 0.35 * f + 0.4 * f * Math.sin(i * 1.7 + k * 6), mitte.z + x * Math.sin(a)
              + z * Math.cos(a));
          }, { dick: k < 0.7 ? 1 : 1 - (k - 0.7) / 0.31 }),
        (t) => t,
      );
      leer();
    },
    /** Ein Igel reißt ein Loch hinein. ort: Weltpunkt */
    async reisse(ort, dauer = 0.7) {
      const o = new THREE.Vector3(...ort),
        q0 = new THREE.Vector3();
      await w.lauf(
        dauer,
        (k) =>
          male((u, v, q) => {
            const dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz) || 0.01, s = (1.3 * Math.min(1, k * 2)) / (1 + d);
            q.x += (dx / d) * s;
            q.z += (dz / d) * s;
            q.y += 0.5 * Math.sin(Math.min(1, k * 1.4) * Math.PI) + (d < 1.2 ? 0.5 * (1 - k) : 0);
          }, { loch: (u, v) => boden(u, v, q0).distanceTo(o) < 0.5 + k * 1.6, dick: 1 - k * 0.9 }),
        (t) => t,
      );
      leer();
    },
    leer,
    weg() {
      leer();
      schnur.von();
      schnur.bis();
      saum.forEach((s) => (s.visible = false));
    },
  };
}
