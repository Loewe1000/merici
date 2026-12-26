// Plätze im Wald, je mit einem eigenen Bauwerk. Alles steht bei y = 0 und schaut nach +z. leucht: Teile, die selbst leuchten.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { scheinStoff } from "./figuren.js";

const PI = Math.PI,
  LICHT = 0xffcf6b,
  leuchtstoff = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const HOLZ = 0x8a5c43,
  HOLZ_T = 0x5f3f36,
  STEIN = 0x9a98b5;

function fertig(b, l, schein = []) {
  const g = new THREE.Group();
  g.add(b.netz());
  if (l?.teile.length) {
    const m = l.netz({ schatten: false, empfang: false });
    m.material = leuchtstoff;
    g.add(m);
  }
  for (const [p, r, farbe = 0xffb648, deck = 0.55] of schein) {
    const s = new THREE.Sprite(scheinStoff(farbe, deck));
    s.position.set(...p);
    s.scale.setScalar(r);
    g.add(s);
  }
  return g;
}
/** weiche Baumkrone aus drei Ballen, oben vom Mond beschienen */
export const baumkrone = (b, x, y, z, r, farbe, oben) => {
  b.kugel(r, farbe, { p: [x, y, z], s: [1, 0.92, 1], n: 16, m: 10, oben });
  b.kugel(r * 0.66, farbe, { p: [x - r * 0.52, y - r * 0.28, z + r * 0.42], n: 11, m: 8, oben });
  b.kugel(r * 0.6, farbe, { p: [x + r * 0.55, y - r * 0.2, z + r * 0.36], n: 11, m: 8, oben });
};
const BAUTEN = {
  laterne() {
    const b = new Bau(),
      l = new Bau();
    b.rolle(0.13, 0.17, 0.12, 0x46506e, { p: [0, 0.06, 0], n: 12 }).stange([0, 0, 0], [0, 1.45, 0], 0.045, 0x56618a);
    b.ring(0.17, 0.035, 0x56618a, { p: [0.17, 1.43, 0], bogen: PI, n: 14 });
    b.rolle(0.05, 0.2, 0.13, 0x46506e, { p: [0.34, 1.4, 0], n: 14 });
    l.kugel(0.125, 0xffe9a8, { p: [0.34, 1.29, 0], s: [1, 1.1, 1] });
    // Bank
    for (const z of [-0.02, 0.12]) b.kasten(0.8, 0.045, 0.11, HOLZ, { p: [-0.55, 0.32, z] });
    b.kasten(0.8, 0.12, 0.04, HOLZ, { p: [-0.55, 0.55, -0.1] }).kasten(0.8, 0.1, 0.04, HOLZ, { p: [-0.55, 0.42, -0.1] });
    for (const x of [-0.88, -0.22])
      b.kasten(0.05, 0.6, 0.06, 0x46506e, { p: [x, 0.3, -0.1] }).kasten(0.05, 0.3, 0.06, 0x46506e, { p: [x, 0.15, 0.14] });
    return fertig(b, l, [[[0.34, 1.27, 0.1], 1.9, 0xffb648, 0.7]]);
  },
  muehle() {
    const b = new Bau(),
      l = new Bau();
    b.rolle(0.4, 0.58, 1.25, 0xe9e2ee, { p: [0, 0.62, 0], n: 18 }).rolle(0.6, 0.64, 0.14, STEIN, { p: [0, 0.07, 0], n: 18 });
    b.dazu(new THREE.SphereGeometry(0.44, 20, 10, 0, PI * 2, 0, PI / 2), 0x9a4a58, { p: [0, 1.24, 0], s: [1, 0.95, 1] })
      .ring(0.42, 0.04, 0x7c3a4a, { p: [0, 1.25, 0], r: [PI / 2, 0, 0], n: 22 });
    b.kasten(0.24, 0.4, 0.06, HOLZ_T, { p: [0, 0.3, 0.55] }).kasten(0.3, 0.06, 0.1, HOLZ, { p: [0, 0.53, 0.55] });
    l.kasten(0.15, 0.17, 0.05, LICHT, { p: [-0.2, 0.86, 0.45], r: [0, -0.35, 0] });
    const g = fertig(b, l, [[[-0.2, 0.86, 0.6], 0.8]]),
      f = new Bau();
    f.kugel(0.09, HOLZ_T, { p: [0, 0, 0.03] });
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2,
        c = Math.cos(a),
        s = Math.sin(a);
      f.stange([0, 0, 0], [c * 0.86, s * 0.86, 0], 0.024, HOLZ_T);
      f.kasten(0.6, 0.2, 0.02, 0xf4e8d2, { p: [c * 0.54 - s * 0.11, s * 0.54 + c * 0.11, 0], r: [0, 0, a] });
    }
    const m = f.netz();
    m.position.set(0, 1.28, 0.52);
    g.add(m);
    g.userData.lebe = (dt) => (m.rotation.z -= dt * 0.5);
    return g;
  },
  teich() {
    const b = new Bau(),
      wasser = new THREE.Mesh(
        new THREE.CircleGeometry(0.86, 36),
        new THREE.MeshStandardMaterial({ color: 0x3f74b8, roughness: 0.12, metalness: 0.25, emissive: 0x1c3f78, emissiveIntensity: 0.6 }),
      );
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * PI * 2;
      b.brocken(0.13 + (i % 3) * 0.03, STEIN, { p: [Math.cos(a) * 0.9, 0.03, Math.sin(a) * 0.68], s: [1.2, 0.7, 1] });
    }
    for (const [x, z, r] of [[-0.35, 0.2, 0.17], [-0.05, 0.36, 0.12], [0.38, -0.2, 0.15]]) b.rolle(r, r, 0.025, 0x5fae72, { p: [x, 0.06, z], n: 16 });
    b.kugel(0.07, 0xf7b6cf, { p: [-0.33, 0.12, 0.2], s: [1, 0.8, 1] }).kugel(0.035, 0xffe08a, { p: [-0.33, 0.17, 0.2], n: 8, m: 6 });
    for (const [x, h] of [[0.55, 0.85], [0.68, 1.05], [0.78, 0.75], [-0.72, 0.8], [-0.62, 0.62]]) {
      b.stange([x, 0, -0.42], [x + 0.05, h, -0.44], 0.018, 0x5f9a6a).kugel(0.05, 0x7a4a34, { p: [x + 0.05, h, -0.44], s: [1, 2.6, 1], n: 8, m: 6 });
    }
    const g = fertig(b, null, []);
    wasser.rotation.x = -PI / 2;
    wasser.scale.y = 0.78;
    wasser.position.y = 0.045;
    const mond = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), new THREE.MeshBasicMaterial({ color: 0xfff4cf, toneMapped: false }));
    mond.rotation.x = -PI / 2;
    mond.position.set(0.16, 0.052, 0.12);
    mond.scale.y = 0.72;
    g.add(wasser, mond);
    g.userData.lebe = (dt, zeit) => mond.scale.set(1 + Math.sin(zeit * 1.6) * 0.05, 0.72, 1);
    return g;
  },
  eiche() {
    const b = new Bau(),
      l = new Bau();
    b.rolle(0.17, 0.3, 0.95, HOLZ, { p: [0, 0.45, 0], n: 12, rausch: 0.1 });
    for (const [x, z] of [[-0.28, 0.12], [0.26, 0.16], [0.05, 0.3]]) b.stange([0, 0.22, 0], [x, 0, z], 0.09, HOLZ, { r2: 0.04 });
    b.stange([0, 0.75, 0], [0.45, 1.15, 0.05], 0.08, HOLZ).stange([0, 0.75, 0], [-0.42, 1.1, 0], 0.08, HOLZ);
    for (const [x, y, z, r] of [[0, 1.55, 0, 0.52], [-0.48, 1.25, 0.02, 0.4], [0.5, 1.28, 0, 0.4], [0.18, 1.3, 0.3, 0.34], [-0.2, 1.2, 0.3, 0.3]])
      baumkrone(b, x, y, z, r, 0x24685a, 0x6dbb85);
    b.kugel(0.105, 0x3a2430, { p: [0, 0.55, 0.19], s: [1, 1.3, 0.5] });
    l.kugel(0.022, LICHT, { p: [-0.035, 0.57, 0.25], n: 8 }).kugel(0.022, LICHT, { p: [0.035, 0.57, 0.25], n: 8 });
    return fertig(b, l);
  },
  zelt() {
    const b = new Bau(),
      l = new Bau(),
      B = 0.72,
      H = 0.95,
      T = 0.55;
    l.dreiecke([[[-B, 0, T], [B, 0, T], [0, H, T]]], (c, x, y) => c.set(0xffc15a)
      .lerp(new THREE.Color(0xe8703a), Math.min(1, y / H + Math.abs(x) * 0.5)));
    for (const v of [-1, 1]) {
      const A = [v * B, 0, T + 0.03],
        C = [0, H + 0.03, T + 0.03],
        D = [0, H + 0.03, -T],
        E = [v * B, 0, -T];
      l.dreiecke(v > 0 ? [[A, E, D], [A, D, C]] : [[A, D, E], [A, C, D]], (c, x, y) => c.set(0xe97a3e).lerp(new THREE.Color(0xb9484a), y / H));
    }
    l.dreiecke([[[-0.16, 0, T + 0.01], [0.16, 0, T + 0.01], [0, 0.62, T + 0.01]]], 0x8f3b3a);
    for (const v of [-1, 1]) b.stange([v * 0.05, H + 0.15, T + 0.03], [-v * B * 1.02, -0.02, T + 0.05], 0.028, 0xf2dfc0);
    // Lagerfeuer
    for (let i = 0; i < 3; i++) b.stange([-0.95 + 0.17 * Math.cos(i * 2.1), 0.03, T + 0.17 * Math.sin(i * 2.1)],
      [-0.95 - 0.15 * Math.cos(i * 2.1), 0.12, T - 0.15 * Math.sin(i * 2.1)], 0.04, HOLZ_T);
    l.rolle(0.005, 0.1, 0.32, 0xffa73d, { p: [-0.95, 0.24, T], n: 8 }).rolle(0.005, 0.06, 0.2, 0xffe48a, { p: [-0.94, 0.2, T + 0.05], n: 8 });
    return fertig(b, l, [[[0, 0.4, T + 0.3], 1.7, 0xff8f3a, 0.25], [[-0.95, 0.25, T + 0.15], 0.9, 0xff9a3a, 0.7]]);
  },
  pilze() {
    const b = new Bau(),
      l = new Bau();
    for (const [x, z, h, r, f, d] of [[0, 0, 0.95, 0.46, 0xff7f92, 0xffb3a8], [-0.55, 0.15, 0.6, 0.3, 0xf26a86, 0xffa79f],
      [0.52, 0.2, 0.48, 0.27, 0xff8f7a, 0xffc3a0], [0.22, 0.42, 0.26, 0.16, 0xf26a86, 0xffa79f]]) {
      b.rolle(r * 0.24, r * 0.36, h, 0xf6e6d8, { p: [x, h / 2, z], n: 12 });
      l.dazu(new THREE.SphereGeometry(r, 22, 10, 0, PI * 2, 0, PI / 2), f, { p: [x, h - 0.03, z], s: [1, 0.85, 1], oben: d });
      b.rolle(r * 0.98, r * 0.5, 0.05, 0xf9d5c4, { p: [x, h - 0.04, z], n: 20 });
      for (const [a, k] of [[0.5, 0.6], [1.5, 0.75], [2.4, 0.55], [1.1, 0.3]]) {
        const y = Math.sqrt(1 - k * k);
        l.kugel(r * 0.13, 0xfff6e0, { p: [x + Math.cos(a) * r * k, h - 0.03 + y * r * 0.85, z + Math.sin(a) * r * k], n: 8, m: 6 });
      }
    }
    return fertig(b, l, [[[0, 0.75, 0.4], 2, 0xff7a86, 0.4]]);
  },
  kirche() {
    const b = new Bau(),
      l = new Bau();
    b.kasten(0.52, 1.25, 0.5, 0xeae4f0, { p: [-0.32, 0.62, 0] }).kasten(0.58, 0.06, 0.56, 0xc4bcd6, { p: [-0.32, 1.25, 0] });
    b.dazu(new THREE.ConeGeometry(0.44, 0.85, 4), 0x4b6a9a, { p: [-0.32, 1.7, 0], r: [0, PI / 4, 0], flach: true });
    b.stange([-0.32, 2.1, 0], [-0.32, 2.3, 0], 0.016, 0xf0c45a).kasten(0.13, 0.025, 0.025, 0xf0c45a, { p: [-0.32, 2.23, 0] });
    b.kasten(0.95, 0.55, 0.5, 0xeae4f0, { p: [0.4, 0.27, 0] });
    b.dreiecke([[[-0.08, 0.53, 0.32], [0.9, 0.53, 0.32], [0.9, 0.98, 0]], [[-0.08, 0.53, 0.32], [0.9, 0.98, 0], [-0.08, 0.98, 0]],
      [[0.88, 0.53, 0.26], [0.88, 0.53, -0.26], [0.88, 0.97, 0]]], 0x4b6a9a);
    l.rolle(0.13, 0.13, 0.03, 0xfff3cf, { p: [-0.32, 1.02, 0.26], r: [PI / 2, 0, 0], n: 20 });
    b.kasten(0.018, 0.1, 0.02, 0x3a2430, { p: [-0.32, 1.06, 0.285] }).kasten(0.075, 0.018, 0.02, 0x3a2430, { p: [-0.29, 1.02, 0.285] });
    for (const x of [0.18, 0.44, 0.7])
      l.kasten(0.11, 0.24, 0.03, LICHT, { p: [x, 0.28, 0.25] }).kugel(0.055, LICHT, { p: [x, 0.4, 0.25], s: [1, 1, 0.3], n: 10 });
    b.kasten(0.2, 0.34, 0.04, HOLZ_T, { p: [-0.32, 0.17, 0.26] });
    return fertig(b, l, [[[0.44, 0.3, 0.4], 1.1]]);
  },
  scheuche() {
    const b = new Bau();
    b.stange([0, 0, 0], [0, 1.1, 0], 0.05, HOLZ_T).stange([-0.62, 0.86, 0], [0.62, 0.86, 0], 0.04, HOLZ_T);
    b.rolle(0.16, 0.36, 0.62, 0x3f78a8, { p: [0, 0.64, 0], n: 14 });
    for (const v of [-1, 1]) {
      b.stange([v * 0.12, 0.87, 0], [v * 0.52, 0.85, 0], 0.1, 0x3f78a8, { r2: 0.12, n: 10 });
      for (let i = -1; i < 2; i++) b.stange([v * 0.52, 0.85, 0], [v * 0.72, 0.85 + i * 0.09, i * 0.03], 0.02, 0xe8c56a);
    }
    b.kasten(0.13, 0.13, 0.02, 0xd9824a, { p: [0.12, 0.58, 0.27], r: [-0.3, 0.3, 0.2] })
      .kasten(0.1, 0.1, 0.02, 0xe8c56a, { p: [-0.13, 0.76, 0.22], r: [-0.3, -0.3, -0.1] });
    b.kugel(0.24, 0xf0cf96, { p: [0, 1.2, 0], s: [1, 0.95, 0.95], n: 18, m: 14 });
    for (const v of [-1, 1]) b.kugel(0.036, 0x3a2430, { p: [v * 0.085, 1.24, 0.215], s: [1, 1.2, 0.6], n: 8, m: 6 });
    b.ring(0.08, 0.013, 0x3a2430, { p: [0, 1.17, 0.225], r: [0.15, 0, PI + 0.35], bogen: PI - 0.7, n: 12, m: 5 })
      .rolle(0.005, 0.035, 0.14, 0xe2763a, { p: [0, 1.19, 0.28], r: [PI / 2, 0, 0], n: 8 });
    b.rolle(0.38, 0.4, 0.035, 0xd9ad58, { p: [0, 1.36, 0], r: [0.1, 0, 0.1], n: 20 })
      .rolle(0.12, 0.22, 0.24, 0xe3ba68, { p: [0.01, 1.48, 0], r: [0.1, 0, 0.1], n: 16 })
      .rolle(0.215, 0.225, 0.05, 0xb9484a, { p: [0, 1.4, 0], r: [0.1, 0, 0.1], n: 16 });
    for (const [x, z] of [[-0.55, 0.35], [0.6, 0.3], [0.45, -0.3]])
      b.kugel(0.15, 0xe88a3a, { p: [x, 0.11, z], s: [1.15, 0.85, 1.1], n: 14 }).stange([x, 0.2, z], [x + 0.03, 0.31, z], 0.022, 0x5f9a6a);
    return fertig(b, null);
  },
  heu() {
    const b = new Bau();
    for (const [x, y, z] of [[-0.42, 0.36, 0], [0.42, 0.36, 0.02], [0, 1.0, 0]]) {
      b.rolle(0.38, 0.38, 0.62, 0xe5bd62, { p: [x, y, z], r: [PI / 2, 0, 0], n: 20, rausch: 0.14 });
      for (const r of [0.3, 0.2, 0.1]) b.ring(r, 0.018, 0xc2934a, { p: [x, y, z + 0.315], n: 20, m: 5 });
    }
    b.stange([0.95, 0, 0.1], [0.72, 1.1, 0.05], 0.025, HOLZ).kasten(0.24, 0.03, 0.03, 0x7f86a6, { p: [0.72, 1.12, 0.05] });
    for (const v of [-0.1, 0, 0.1]) b.stange([0.72 + v, 1.12, 0.05], [0.68 + v, 1.36, 0.04], 0.014, 0x7f86a6);
    return fertig(b, null);
  },
  beere() {
    const b = new Bau(),
      f = new Bau();
    for (const [x, y, z, r] of [[0, 0.42, 0, 0.5], [-0.42, 0.3, 0.08, 0.36], [0.42, 0.32, 0.06, 0.38], [0.05, 0.28, 0.32, 0.34]])
      baumkrone(b, x, y, z, r, 0x24685a, 0x6dbb85);
    const punkte = [[-0.52, 0.46, 0.38], [-0.24, 0.72, 0.38], [0.08, 0.56, 0.6], [0.36, 0.7, 0.36], [0.6, 0.42, 0.38], [-0.18, 0.36, 0.62],
      [0.32, 0.32, 0.6], [0.05, 0.94, 0.18], [-0.62, 0.22, 0.4]];
    for (const p of punkte) f.kugel(0.105, 0xe8354a, { p, n: 14, m: 10 })
      .kugel(0.03, 0xffd0d0, { p: [p[0] + 0.035, p[1] + 0.05, p[2] + 0.08], n: 6, m: 5 });
    const g = fertig(b, null),
      m = f.netz();
    m.material = m.material.clone();
    m.material.emissive = new THREE.Color(0x7a0f1f);
    m.material.emissiveIntensity = 0.55;
    g.add(m);
    g.userData.fruechte = m;
    return g;
  },
};
export const bau = (platz) => BAUTEN[platz]();

/** Höhle: Fels mit warm beleuchtetem Eingang. userData.stange: Punkte, an denen die Kinder hängen; userData.tor: Mitte des Eingangs */
export function hoehle() {
  const b = new Bau(),
    l = new Bau();
  // Bogen aus Felsbrocken
  for (let i = 0; i <= 10; i++) {
    const a = PI * (i / 10),
      x = Math.cos(a) * 1.22,
      y = Math.sin(a) * 1.42;
    b.brocken(0.44 + (i % 3) * 0.05, 0x7d7aa3, { p: [x, y + 0.08, -0.1 + (i % 2) * 0.08], fein: 2, beule: 0.2, oben: 0xb9b6d8 });
    b.brocken(0.6, 0x5f5d88, { p: [x * 0.94, y * 0.92, -0.75], fein: 1, beule: 0.25, oben: 0x9a98c2 });
  }
  b.brocken(0.85, 0x5f5d88, { p: [0, 1.0, -1.2], s: [1.5, 1, 0.8], fein: 2, beule: 0.2, oben: 0x9a98c2 });
  for (const [x, y, z, r] of [[-1.55, 0.12, 0.4, 0.27], [1.6, 0.14, 0.32, 0.3], [1.35, 0.06, 0.62, 0.16]])
    b.brocken(r, 0x7d7aa3, { p: [x, y, z], oben: 0xb9b6d8 });
  for (const [x, y, z, r] of [[-0.7, 1.72, 0.05, 0.24], [0.15, 1.98, -0.05, 0.28], [0.85, 1.55, 0.02, 0.2], [-1.35, 1.0, 0.05, 0.2]])
    b.brocken(r, 0x2f7f62, { p: [x, y, z], s: [1.5, 0.55, 1], fein: 2, oben: 0x86cf8a });
  // Rückwand, leuchtet warm von unten
  const form = new THREE.Shape();
  form.moveTo(-1, 0);
  form.lineTo(1, 0);
  form.absarc(0, 0.02, 1.02, 0, PI, false);
  l.dazu(new THREE.ShapeGeometry(form, 24), (c, x, y) => c.set(0xf5a04c).lerp(new THREE.Color(0x6a2f4a), Math.min(1, y * 0.62 + x * x * 0.45)),
    { p: [0, 0, -0.35], s: [1.05, 1.3, 1] });
  l.kugel(0.1, 0xffe9a8, { p: [-0.72, 0.18, -0.12] });
  b.rolle(0.09, 0.13, 0.1, HOLZ_T, { p: [-0.72, 0.05, -0.12] });
  b.stange([-0.95, 1.12, 0.05], [0.95, 1.16, 0.05], 0.045, HOLZ);
  const g = fertig(b, l, [[[0, 0.55, 0.35], 2.8, 0xff9a3c, 0.4]]);
  g.userData = { stange: [[-0.52, 1.12, 0.12], [0.02, 1.13, 0.16], [0.54, 1.14, 0.12]] };
  return g;
}

/** Laubnest am Wegrand, darin schläft Frieda */
export function laubnest() {
  const b = new Bau();
  b.kugel(0.62, 0x5a4a3a, { p: [0, 0.02, 0], s: [1.15, 0.2, 0.95], n: 24, m: 10 });
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4,
      r = 0.42 + 0.34 * ((i * 0.618) % 1),
      y = 0.1 + 0.1 * Math.sin(i * 1.7) * (r < 0.65 ? 1 : 0.3);
    b.kugel(0.12, [0xc98a3e, 0xb5622f, 0xd9ad58, 0x8a9a4a][i % 4], {
      p: [Math.cos(a) * r * 1.12, Math.max(0.04, y), Math.sin(a) * r * 0.95 + 0.08],
      s: [1.25, 0.22, 0.7],
      r: [Math.sin(i) * 0.5, a, Math.cos(i * 1.3) * 0.5], n: 8, m: 5 });
  }
  return b.netz();
}
