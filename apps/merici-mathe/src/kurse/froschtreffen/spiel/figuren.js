// Kängurus und Emu. Blick nach +x, Füße auf y = 0, Standpunkt bei x = 0. Größe etwa 3 Einheiten, die Szene verkleinert.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { ei, faerbe, haut, kegel } from "./haut.js";

/** Feste Farben: Tuch im Spiel, Term im Bedienfeld */
export const FARBE = { rot: 0xc8321f, blau: 0x1f63b5, gruen: 0x2c8443, lila: 0x7d3fa6, emu: 0x4a3a34 };
const FELL = {
  rot: { fell: 0xc4703c, dunkel: 0x8c4522, hell: 0xf6d9b4 },
  blau: { fell: 0x9aa3b0, dunkel: 0x5b6472, hell: 0xf0ece4 },
  gruen: { fell: 0xb99a63, dunkel: 0x7a6036, hell: 0xf5e6c4 },
  lila: { fell: 0x87604f, dunkel: 0x543629, hell: 0xeed2bd },
};
const stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
  auge = new THREE.MeshStandardMaterial({ color: 0x1d120d, roughness: 0.12 }),
  glanz = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
  mischer = new THREE.Color(),
  stufe = (x, a, b) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

// ---------- Häute, einmal für alle ----------
let formen = null;
function baueFormen() {
  const spiegel = (z, tu) => [tu(z), tu(-z)];
  const dreieck = new THREE.Shape();
  dreieck.moveTo(-0.27, 0).quadraticCurveTo(0, -0.1, 0.27, 0).quadraticCurveTo(0.2, -0.3, 0.03, -0.42).quadraticCurveTo(0, -0.44, -0.03, -0.42)
    .quadraticCurveTo(-0.2, -0.3, -0.27, 0);
  const zipfel = new THREE.ExtrudeGeometry(dreieck, { depth: 0.03, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 10 }),
    zp = zipfel.attributes.position;
  for (let i = 0; i < zp.count; i++) zp.setZ(i, zp.getZ(i) + 0.05 - 1.6 * zp.getX(i) ** 2); // um die Brust gelegt
  zipfel.computeVertexNormals();
  formen = {
    zipfel,
    rumpf: haut(
      [
        ei([-0.28, 1.0, 0], [0.58, 0.58, 0.46]),
        kegel([-0.08, 1.1, 0], [0.2, 1.66, 0], 0.45, 0.27),
        kegel([0.2, 1.66, 0], [0.34, 2.05, 0], 0.22, 0.19),
        ei([0.42, 2.26, 0], [0.37, 0.33, 0.33]),
        kegel([0.6, 2.18, 0], [0.92, 2.1, 0], 0.2, 0.155),
        kegel([-0.62, 0.84, 0], [-1.08, 0.44, 0], 0.3, 0.2),
        kegel([-1.08, 0.44, 0], [-1.62, 0.2, 0], 0.2, 0.135),
        kegel([-1.62, 0.2, 0], [-2.2, 0.24, 0], 0.135, 0.075),
        ...spiegel(0.2, (z) => ei([0.24, 2.86, z], [0.1, 0.4, 0.15], 0.2, z > 0 ? 0.22 : -0.22)),
      ],
      { k: 0.17, kasten: [[-2.45, -0.05, -0.75], [1.25, 3.45, 0.75]], schritt: 0.05 },
    ),
    schenkel: haut([kegel([0, 0, 0], [0.3, -0.3, 0], 0.35, 0.2)], { kasten: [[-0.45, -0.6, -0.45], [0.6, 0.45, 0.45]], schritt: 0.05 }),
    fuss: haut([kegel([0, 0, 0], [-0.44, -0.44, 0], 0.17, 0.095), kegel([-0.44, -0.46, 0], [0.2, -0.5, 0], 0.095, 0.1), ei([0.22, -0.5, 0], [0.2,
      0.09, 0.13])],
      { k: 0.1, kasten: [[-0.7, -0.75, -0.25], [0.6, 0.3, 0.25]], schritt: 0.04 }),
    arm: haut([kegel([0, 0, 0], [0.06, -0.34, 0], 0.13, 0.09), kegel([0.06, -0.34, 0], [0.36, -0.36, 0], 0.085, 0.075), ei([0.42, -0.36, 0],
      [0.12, 0.08, 0.09])],
      { k: 0.08, kasten: [[-0.25, -0.6, -0.25], [0.65, 0.25, 0.25]], schritt: 0.036 }),
    kind: haut(
      [ei([0, 0, 0], [0.23, 0.21, 0.21]), kegel([0.1, -0.05, 0], [0.27, -0.08, 0], 0.12, 0.09),
        ...spiegel(0.13, (z) => ei([-0.06, 0.3, z], [0.06, 0.2, 0.085], 0.2, z > 0 ? 0.3 : -0.3))],
      { k: 0.08, kasten: [[-0.35, -0.35, -0.35], [0.45, 0.6, 0.35]], schritt: 0.036 }),
    emu: haut(
      [
        ei([-0.12, 1.5, 0], [0.86, 0.52, 0.5], -0.12),
        ei([-0.78, 1.32, 0], [0.42, 0.34, 0.32], 0.5),
        kegel([0.5, 1.68, 0], [0.76, 2.2, 0], 0.24, 0.13),
        kegel([0.76, 2.2, 0], [0.74, 2.78, 0], 0.13, 0.11),
        ei([0.82, 2.92, 0], [0.25, 0.2, 0.19]),
      ],
      {
        k: 0.2, kasten: [[-1.4, 0.75, -0.7], [1.3, 3.3, 0.7]], schritt: 0.05,
        beule: (x, y, z) => (y > 2.1 ? 0 : 0.028 * Math.sin(x * 17 + y * 6) * Math.sin(Math.atan2(z, y - 1.4) * 9 + x * 5) * stufe(2.1 - y, 0, 0.4)),
      }),
  };
}
const netz = (form, farbe) => {
  const m = new THREE.Mesh(faerbe(form, farbe), stoff);
  m.castShadow = true;
  return m;
};
const kugel = new THREE.SphereGeometry(1, 20, 16);
function augen(gruppe, ort, r, art = auge) {
  return [1, -1].map((s) => {
    const g = new THREE.Group(),
      a = new THREE.Mesh(kugel, art),
      p = new THREE.Mesh(kugel, glanz);
    a.scale.set(r * 0.72, r * 1.1, r * 0.5);
    p.scale.setScalar(r * 0.3);
    p.position.set(r * 0.12, r * 0.42, s * r * 0.42);
    g.add(a, p);
    g.position.set(ort[0], ort[1], ort[2] * s);
    g.rotation.y = -s * 0.42;
    gruppe.add(g);
    return g;
  });
}

function fell(art) {
  const { fell: f, dunkel, hell } = FELL[art];
  return {
    rumpf(c, x, y, z, nx, ny) {
      c.set(f);
      // Bauch und Kehle hell, Rücken etwas dunkler, Schwanzspitze und Ohrränder dunkel
      const bauch = stufe(nx - ny * 0.25, 0.25, 0.72) * stufe(y, 0.55, 0.8) * (1 - stufe(y, 1.95, 2.1)) * (1 - stufe(Math.abs(z), 0.24,
        0.4)) * stufe(x, -0.3, 0);
      c.lerp(mischer.set(hell), bauch);
      if (y > 1.98 && y < 2.6) c.lerp(mischer.set(hell), stufe(x, 0.66, 0.92) * 0.85 * (1 - stufe(y, 2.24, 2.36)));
      c.lerp(mischer.set(dunkel), stufe(-x, 1.1, 2.1) * 0.85 + stufe(ny, 0.55, 1) * 0.18 * (1 - stufe(y, 2.5, 2.6)));
      if (y > 2.56) {
        const offen = stufe(nx, 0.45, 0.8) * stufe(y, 2.62, 2.75);
        c.lerp(mischer.set(0xe9a08e), offen);
        c.lerp(mischer.set(dunkel), stufe(y, 3.0, 3.2) * (1 - offen) * 0.9);
      }
    },
    glied: (c, x, y) => c.set(f).lerp(mischer.set(dunkel), stufe(-y, 0.34, 0.5) * 0.9),
    schenkel: (c) => c.set(f),
    arm: (c, x) => c.set(f).lerp(mischer.set(dunkel), stufe(x, 0.24, 0.4) * 0.95),
    kind(c, x, y, z, nx) {
      c.set(f).lerp(mischer.set(hell), 0.18 + 0.5 * stufe(x, 0.12, 0.3));
      if (y > 0.2) c.lerp(mischer.set(0xe9a08e), stufe(nx, 0.45, 0.8));
    },
  };
}

/** Haltungen: Winkel von Rumpf, Schenkel, Fuß, Armen und die Höhe des Rumpfs */
const HALTUNG = {
  steht: { rumpf: 0, bein: 0, fuss: 0, arm: 0, hoch: 0 },
  duckt: { rumpf: -0.16, bein: 0.42, fuss: -0.34, arm: -0.5, hoch: -0.26 },
  fliegt: { rumpf: -0.42, bein: -1.5, fuss: 0.62, arm: -0.45, hoch: 0.02 },
  landet: { rumpf: 0.05, bein: 0.62, fuss: 0.25, arm: 0.35, hoch: 0 },
  klatscht: { rumpf: 0.04, bein: -0.1, fuss: 0, arm: 1.75, hoch: 0 },
  staunt: { rumpf: 0.14, bein: 0, fuss: 0, arm: 0.5, hoch: 0 },
  trauert: { rumpf: -0.2, bein: 0.1, fuss: -0.08, arm: -0.55, hoch: -0.05 },
};

/** Ein Känguru. art: rot, blau, gruen, lila. Rot trägt ein Junges im Beutel */
export function baueKaenguru(art) {
  if (!formen) baueFormen();
  const g = new THREE.Group(),
    rumpf = new THREE.Group(), // dreht sich um die Hüfte
    innen = new THREE.Group(),
    f = fell(art);
  rumpf.position.set(-0.18, 0.95, 0);
  innen.position.set(0.18, -0.95, 0);
  rumpf.add(innen);
  g.add(rumpf);
  innen.add(netz(formen.rumpf, f.rumpf));
  const ae = augen(innen, [0.66, 2.36, 0.255], 0.105);
  // Nase, Mund, Tuch
  const b = new Bau(),
    tuch = FARBE[art];
  b.kugel(1, 0x2b1a16, { p: [1.05, 2.17, 0], s: [0.075, 0.065, 0.1] });
  b.ring(0.285, 0.085, tuch, { p: [0.27, 1.86, 0], r: [Math.PI / 2, -0.32, 0], n: 28, m: 10, s: [1, 0.98, 0.85] });
  b.dazu(formen.zipfel, tuch, { p: [0.47, 1.84, 0], r: [0, Math.PI / 2, 0] });
  b.kugel(0.085, tuch, { p: [-0.04, 1.96, 0] });
  b.kugel(1, tuch, { p: [-0.2, 1.88, 0.07], s: [0.17, 0.06, 0.07], r: [0, 0.3, 0.55] });
  b.kugel(1, tuch, { p: [-0.18, 1.98, -0.06], s: [0.16, 0.06, 0.07], r: [0, -0.3, 0.1] });
  innen.add(b.netz());
  const mund = [1, -1].map((s) => {
    const kurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(1.0, 2.04, 0.045 * s), new THREE.Vector3(0.9, 1.97, 0.16 * s),
        new THREE.Vector3(0.72, 2.07, 0.2 * s)),
      m = new THREE.Mesh(new THREE.TubeGeometry(kurve, 10, 0.014, 6), auge);
    innen.add(m);
    return m;
  });
  if (art === "rot") {
    const k = new THREE.Group();
    k.add(netz(formen.kind, f.kind));
    augen(k, [0.15, 0.05, 0.155], 0.058);
    const n = new THREE.Mesh(kugel, auge);
    n.scale.set(0.035, 0.03, 0.045);
    n.position.set(0.355, -0.05, 0);
    k.add(n);
    k.position.set(0.5, 1.24, 0);
    k.rotation.z = 0.08;
    innen.add(k);
    const rand = new Bau();
    rand.ring(0.24, 0.05, FELL.rot.hell, { p: [0.38, 1.06, 0], r: [Math.PI / 2, 0.5, 0], n: 24, s: [0.85, 1.15, 1] });
    innen.add(rand.netz());
    g.userData.kind = k;
  }
  const beine = [1, -1].map((s) => {
      const o = new THREE.Group(),
        u = new THREE.Group();
      o.position.set(-0.2, 0.92, 0.33 * s);
      o.add(netz(formen.schenkel, f.schenkel));
      u.position.set(0.3, -0.3, 0.03 * s);
      u.add(netz(formen.fuss, f.glied));
      o.add(u);
      g.add(o);
      return { o, u };
    }),
    arme = [1, -1].map((s) => {
      const a = new THREE.Group();
      a.position.set(0.24, 1.56, 0.25 * s);
      a.add(netz(formen.arm, f.arm));
      a.rotation.y = -s * 0.3;
      innen.add(a);
      return a;
    });
  const jetzt = { ...HALTUNG.steht };
  Object.assign(g.userData, {
    augen: ae, mund,
    /** Haltung einnehmen, k = wie weit (0 bis 1) von der jetzigen aus */
    haltung(name, k = 1) {
      for (const n in jetzt) jetzt[n] += (HALTUNG[name][n] - jetzt[n]) * k;
      rumpf.rotation.z = jetzt.rumpf;
      rumpf.position.y = 0.95 + jetzt.hoch;
      for (const { o, u } of beine) {
        o.rotation.z = jetzt.bein;
        o.position.y = 0.92 + jetzt.hoch;
        u.rotation.z = jetzt.fuss;
      }
      arme.forEach((a) => (a.rotation.z = jetzt.arm));
    },
    blinzle: (zu) => ae.forEach((a) => (a.scale.y = zu ? 0.12 : 1)),
    miene: (froh) => mund.forEach((m) => ((m.scale.y = froh ? 1 : -1), (m.position.y = froh ? 0 : 4.06))),
  });
  return g;
}

/** Der Emu, immer schlecht gelaunt */
export function baueEmu() {
  if (!formen) baueFormen();
  const g = new THREE.Group(),
    rumpf = new THREE.Group();
  g.add(rumpf);
  rumpf.add(
    netz(formen.emu, (c, x, y, z, nx, ny) => {
      c.set(0x5d463c).lerp(mischer.set(0x35272a), 0.5 + 0.5 * Math.sin(x * 19 + y * 9 + z * 7));
      c.lerp(mischer.set(0x8a6a55), stufe(-ny, 0.2, 0.9) * 0.5);
      const hals = stufe(y, 2.0, 2.3);
      c.lerp(mischer.set(0x5f8fa8), hals * (1 - stufe(y, 2.72, 2.86)));
      c.lerp(mischer.set(0x3a2c2e), stufe(y, 2.74, 2.9));
    }),
  );
  const b = new Bau();
  b.dazu(new THREE.ConeGeometry(0.1, 0.42, 12), 0xe3a23a, { p: [1.2, 2.87, 0], r: [0, 0, -Math.PI / 2 - 0.12], s: [1, 1, 0.9] });
  for (const [x, z, r, l] of [[0.62, 0, 0.5, 0.36], [0.74, 0.07, 0.18, 0.34], [0.74, -0.07, 0.2, 0.32], [0.86, 0.02, -0.18, 0.28], [0.56, 0.1,
    0.8, 0.28], [0.56, -0.1, 0.8, 0.28]])
    b.dazu(new THREE.ConeGeometry(0.035, l, 6), 0x2a1f22, { p: [x, 3.14 + l * 0.18, 0 + z], r: [z * 2.5, 0, r] });
  for (const s of [1, -1]) {
    b.kugel(1, 0xf4b83c, { p: [0.93, 2.98, 0.145 * s], s: [0.09, 0.095, 0.06] });
    b.kasten(0.27, 0.055, 0.09, 0x2a1f22, { p: [0.95, 3.075, 0.165 * s], r: [0, -0.3 * s, -0.42] });
  }
  rumpf.add(b.netz());
  for (const s of [1, -1]) {
    const p = new THREE.Mesh(kugel, auge);
    p.scale.set(0.042, 0.05, 0.03);
    p.position.set(0.97, 2.97, 0.19 * s);
    rumpf.add(p);
  }
  const beine = [1, -1].map((s) => {
    const o = new THREE.Group(),
      q = new Bau(),
      haut2 = 0x9a8b74;
    q.stange([0, 0.1, 0], [-0.12, -0.52, 0], 0.17, 0x4a3833, { r2: 0.075, n: 12 });
    q.stange([-0.12, -0.5, 0], [0.06, -1.13, 0], 0.06, haut2, { n: 10 });
    q.kugel(0.075, haut2, { p: [-0.12, -0.5, 0] });
    for (const w of [-0.5, 0, 0.5]) q.stange([0.04, -1.13, 0], [0.04 + Math.cos(w) * 0.34, -1.17, Math.sin(w) * 0.3], 0.045, haut2, { n: 8 });
    q.stange([0.04, -1.13, 0], [-0.16, -1.17, 0], 0.04, haut2, { n: 8 });
    o.add(q.netz());
    o.position.set(-0.05, 1.21, 0.2 * s);
    g.add(o);
    return o;
  });
  g.userData = {
    /** Schritt: k von 0 bis 1 */
    lauf(k) {
      beine[0].rotation.z = Math.sin(k * Math.PI * 2) * 0.75;
      beine[1].rotation.z = -Math.sin(k * Math.PI * 2) * 0.75;
    },
    pick: (k) => ((rumpf.rotation.z = -k * 0.75), (rumpf.position.set(k * 0.35, k * 0.5, 0))),
  };
  return g;
}
