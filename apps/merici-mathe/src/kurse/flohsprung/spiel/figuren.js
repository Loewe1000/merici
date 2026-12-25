// Flöhe, Fliegen und Spinnen aus runden Körpern. Füße bei y = 0, Blick nach +x und zur Kamera (+z).
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const DUNKEL = 0x2b1d24,
  WEISS = 0xffffff,
  FELL = 0xc97a35,
  FELL_HELL = 0xf0b56c,
  FELL_TIEF = 0x96511f;
const _hell = new THREE.Color(FELL_HELL),
  _tief = new THREE.Color(FELL_TIEF);
export const TUCH = [
  { farbe: 0xc93a2b, tief: 0x9c2a1f },
  { farbe: 0x2c68b8, tief: 0x1f4c8c },
];

/** Auge aus drei Kugeln, blickt in Richtung w (um y) */
function auge(b, [x, y, z], r, w, { pupille = 0.62, hell = WEISS } = {}) {
  const dx = Math.sin(w),
    dz = Math.cos(w);
  b.kugel(r, hell, { p: [x, y, z], n: 18, m: 14 });
  const vor = r * (1.08 - pupille * 0.9);
  b.kugel(r * pupille, DUNKEL, { p: [x + dx * vor, y, z + dz * vor], n: 16, m: 12 });
  b.kugel(r * 0.2, WEISS, { p: [x + dx * r * 0.98 + dz * r * 0.2, y + r * 0.3, z + dz * r * 1.0 - dx * r * 0.2], n: 10, m: 8 });
}
/** Bogen als Strich im Gesicht: geschlossenes oder lachendes Auge, Mund */
const strich = (b, p, r, w, auf, dick = 0.022, farbe = DUNKEL, bogen = Math.PI) =>
  b.ring(r, dick, farbe, { p, r: [0, w, auf ? (Math.PI - bogen) / 2 : Math.PI + (Math.PI - bogen) / 2], bogen, n: 12, m: 6 });

/** Floh, etwa 1,15 hoch. teile: gesicht je Laune, Beine geduckt oder gestreckt, Schalende */
export function baueFloh(nr) {
  const g = new THREE.Group(),
    leib = new THREE.Group(), // bekommt den Bauch voller Fliegen
    { farbe, tief } = TUCH[nr];
  const b = new Bau();
  // Hinterleib: heller Bauch, dunkle Ringe
  b.kugel(1, (c, x, y, z) => {
    const s = Math.abs((((x + 0.93) / 0.42) % 1) - 0.5);
    c.set(FELL).lerp(_hell, Math.min(1, Math.max(0, (-y - 0.18 + z * 0.2) * 5)));
    if (x < 0.62) c.lerp(_tief, Math.max(0, 1 - s * 7) * 0.75);
  }, { p: [-0.13, 0.4, 0], r: [0, 0, 0.42], s: [0.45, 0.36, 0.32], n: 64, m: 40 });
  const bauch = b.netz();
  const k = new Bau();
  // Kopf
  k.kugel(0.31, FELL, { p: [0.3, 0.78, 0.02], s: [1.06, 1, 0.96], n: 26, m: 20 });
  k.kugel(0.17, FELL_HELL, { p: [0.45, 0.68, 0.12], s: [1.1, 0.8, 1], n: 18, m: 14 });
  k.kugel(0.055, 0x7a3d1c, { p: [0.62, 0.74, 0.2], n: 12, m: 10 });
  for (const [z, x] of [
    [-0.1, 0.24],
    [0.12, 0.3],
  ]) {
    k.stange([x, 1.05, z], [x + 0.12, 1.27, z + 0.02], 0.022, FELL_TIEF);
    k.kugel(0.052, farbe, { p: [x + 0.13, 1.29, z + 0.02], n: 12, m: 10 });
  }
  k.kugel(0.06, 0xf08a68, { p: [0.36, 0.66, 0.29], s: [1.2, 0.75, 0.5], n: 12, m: 8 });
  const kopf = k.netz();
  // Schal
  const s = new Bau();
  s.ring(0.225, 0.085, farbe, { p: [0.14, 0.585, 0], r: [Math.PI / 2, -0.55, 0], s: [1, 0.95, 1], n: 26, m: 12 });
  s.kugel(0.09, tief, { p: [0.12, 0.55, 0.25], n: 12, m: 10 });
  const schal = s.netz();
  // zwei Enden wehen über dem Rücken
  const zipfel = [0, 1].map((i) => {
    const z = new Bau();
    for (let j = 0; j < 5; j++)
      z.kasten(0.12, 0.15 - j * 0.006, 0.03, j === 4 ? 0xfff3dc : j % 2 ? tief : farbe, { p: [-0.05 - j * 0.105, 0,
        Math.sin(j * 0.9) * 0.02], r: [0, 0, 0] });
    const n = z.netz();
    n.position.set(-0.06, 0.74 - i * 0.03, 0.08 - i * 0.16);
    n.rotation.z = -0.35 + i * 0.3;
    return n;
  });
  // Gesichter
  const gesicht = {};
  const baue = (laune, tu) => {
    const f = new Bau();
    tu(f);
    gesicht[laune] = f.netz({ schatten: false });
    gesicht[laune].visible = false;
  };
  const A = [0.44, 0.88, 0.2],
    Z = [0.55, 0.87, -0.06]; // vorderes und hinteres Auge
  baue("wach", (f) => {
    auge(f, A, 0.125, 0.75);
    auge(f, Z, 0.115, 1.0);
    strich(f, [0.5, 0.66, 0.27], 0.085, 0.75, false, 0.02, DUNKEL, 2.2);
  });
  baue("zu", (f) => {
    strich(f, [0.51, 0.86, 0.28], 0.075, 0.7, false, 0.022, DUNKEL, 2.6);
    strich(f, [0.63, 0.86, 0.02], 0.07, 1.05, false, 0.022, DUNKEL, 2.6);
    strich(f, [0.5, 0.66, 0.27], 0.085, 0.75, false, 0.02, DUNKEL, 2.2);
  });
  baue("froh", (f) => {
    strich(f, [0.51, 0.86, 0.28], 0.08, 0.7, true, 0.026);
    strich(f, [0.63, 0.86, 0.02], 0.075, 1.05, true, 0.026);
    f.kugel(0.085, 0x7a2430, { p: [0.51, 0.64, 0.25], r: [0, 0.75, 0], s: [1, 0.85, 0.5], n: 14, m: 10 });
    f.kugel(0.05, 0xe8737a, { p: [0.525, 0.605, 0.275], r: [0, 0.75, 0], s: [1, 0.6, 0.5], n: 12, m: 8 });
  });
  baue("schreck", (f) => {
    auge(f, A, 0.145, 0.75, { pupille: 0.34 });
    auge(f, Z, 0.135, 1.0, { pupille: 0.34 });
    f.kugel(0.055, 0x6a2030, { p: [0.53, 0.63, 0.26], r: [0, 0.75, 0], s: [0.9, 1.2, 0.5], n: 14, m: 10 });
  });
  baue("schnute", (f) => {
    auge(f, A, 0.125, 0.3);
    auge(f, Z, 0.115, 0.6);
    strich(f, [0.51, 0.61, 0.27], 0.07, 0.75, true, 0.02, DUNKEL, 2);
  });
  // Beine
  const beine = (gestreckt) => {
    const l = new Bau();
    for (const v of [-1, 1]) {
      const z = v * 0.27,
        h = gestreckt ? [[-0.2, 0.34], [-0.52, 0.16], [-0.72, -0.2], [-0.86, -0.26]] : [[-0.14, 0.3], [-0.5, 0.66], [-0.38, 0.05], [-0.2, 0.03]];
      l.stange([...h[0], z * 0.8], [...h[1], z * 1.15], 0.095, FELL, { r2: 0.06, n: 12 });
      l.kugel(0.066, FELL, { p: [...h[1], z * 1.15], n: 12, m: 10 });
      l.stange([...h[1], z * 1.15], [...h[2], z * 1.15], 0.055, FELL_TIEF, { r2: 0.036, n: 10 });
      l.stange([...h[2], z * 1.15], [...h[3], z * 1.2], 0.038, FELL_TIEF, { n: 10 });
      l.kugel(0.045, FELL_TIEF, { p: [...h[3], z * 1.2], n: 10, m: 8 });
      for (const [x, y] of [[0.12, 0.36], [0.02, 0.28]]) {
        const u = gestreckt ? [x + 0.26, y + 0.02] : [x + 0.1, 0.03];
        l.stange([x, y, z * 0.7], [...u, z * 0.95], 0.036, FELL_TIEF, { r2: 0.028, n: 8 });
        l.kugel(0.038, FELL_TIEF, { p: [...u, z * 0.95], n: 10, m: 8 });
      }
    }
    return l.netz();
  };
  const geduckt = beine(false),
    gestreckt = beine(true);
  gestreckt.visible = false;
  leib.add(bauch);
  g.add(leib, kopf, schal, ...zipfel, geduckt, gestreckt, ...Object.values(gesicht));
  g.userData = { leib, zipfel, geduckt, gestreckt, gesicht, laune: "" };
  return g;
}
export function laune(floh, name) {
  const { gesicht } = floh.userData;
  if (floh.userData.laune === name) return;
  floh.userData.laune = name;
  for (const n of Object.keys(gesicht)) gesicht[n].visible = n === name;
}

const fluegelStoff = new THREE.MeshStandardMaterial({
  color: 0xeaf6fb,
  transparent: true,
  opacity: 0.62,
  roughness: 0.25,
  side: THREE.DoubleSide,
  depthWrite: false,
});
/** Fliege, etwa 0,6 hoch, sitzt und schaut zur Kamera */
export function baueFliege() {
  const g = new THREE.Group(),
    b = new Bau();
  b.kugel(0.17, 0x3f6f78, { p: [-0.07, 0.2, -0.06], r: [0, 0.6, 0.25], s: [1.3, 0.98, 1], n: 20, m: 16, oben: 0x6fb0a8 });
  for (const x of [-0.17, -0.07]) b.ring(0.152, 0.014, 0x2c4f58, { p: [x, 0.19 + (x + 0.17) * 0.25, -0.12 + (x + 0.17) * -0.5 + 0.06],
    r: [0, 2.1, 0], n: 20, m: 6 });
  b.kugel(0.155, 0x4a7f86, { p: [0.1, 0.28, 0.06], n: 20, m: 16 });
  for (const [x, y, z, r, w] of [
    [0.03, 0.36, 0.15, 0.095, 0.05],
    [0.205, 0.36, 0.11, 0.09, 0.75],
  ])
    auge(b, [x, y, z], r, w, { pupille: 0.6, hell: 0xffe9df });
  strich(b, [0.125, 0.24, 0.205], 0.05, 0.4, false, 0.012, 0x1d2f36, 2.3);
  for (const x of [0.04, 0.16]) b.stange([x, 0.42, 0.08], [x + (x - 0.1) * 0.8, 0.52, 0.1], 0.011, 0x2c4f58);
  for (const v of [-1, 1])
    for (const x of [-0.1, 0.0, 0.1]) b.stange([x, 0.14, v * 0.08], [x * 1.5 + 0.02, 0, v * 0.15], 0.014, 0x2c4f58);
  g.add(b.netz());
  const form = new THREE.SphereGeometry(0.17, 14, 10);
  form.scale(0.62, 0.05, 1.35);
  form.translate(0, 0, -0.2);
  const fluegel = [-1, 1].map((v) => {
    const f = new THREE.Mesh(form, fluegelStoff);
    f.position.set(-0.02 + v * 0.02, 0.34, -0.02);
    f.rotation.set(0.75, v * 0.95 + 0.25, 0);
    f.userData = { v };
    g.add(f);
    return f;
  });
  g.userData = { fluegel };
  return g;
}

/** Spinne, sitzt über Kopf im Netz oder steht. Beine einzeln, damit sie sich die Beine reiben kann */
export function baueSpinne() {
  const g = new THREE.Group(),
    b = new Bau(),
    P = 0x5d3f73,
    P2 = 0x8a62a0;
  b.kugel(0.25, P, { p: [-0.08, 0.36, -0.12], s: [1.1, 1, 1.05], n: 22, m: 18, oben: P2 });
  for (const [x, y, z] of [[-0.14, 0.6, -0.06], [0.03, 0.59, -0.1], [-0.26, 0.5, 0.03]]) b.kugel(0.045, 0xe7b84f, { p: [x, y, z], s: [1.2,
    0.5, 1.2], n: 12, m: 8 });
  b.kugel(0.185, P, { p: [0.1, 0.3, 0.12], n: 22, m: 18, oben: P2 });
  auge(b, [0.04, 0.38, 0.25], 0.085, 0.05);
  auge(b, [0.2, 0.38, 0.22], 0.08, 0.6);
  for (const [x, y, z] of [[0.0, 0.5, 0.2], [0.21, 0.5, 0.17]]) b.kugel(0.034, WEISS, { p: [x, y, z], n: 10, m: 8 }).kugel(0.021, DUNKEL,
    { p: [x + 0.004, y, z + 0.018], n: 8, m: 6 });
  strich(b, [0.13, 0.27, 0.29], 0.065, 0.3, false, 0.014, DUNKEL, 2.4);
  for (const x of [0.1, 0.17]) b.rolle(0.016, 0.002, 0.045, WEISS, { p: [x, 0.2, 0.3], n: 8 });
  g.add(b.netz());
  const beine = [];
  for (const v of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const l = new Bau(),
        w = i - 1.5,
        knie = [v * (0.2 + 0.05 * i), 0.3 - 0.07 * i, 0.1 * w],
        fuss = [v * (0.27 + 0.11 * i), -0.02 - 0.09 * i, 0.16 * w];
      l.stange([0, 0, 0], knie, 0.032, P, { r2: 0.025, n: 8 });
      l.kugel(0.028, P2, { p: knie, n: 8, m: 6 });
      l.stange(knie, fuss, 0.025, P2, { r2: 0.014, n: 8 });
      const n = l.netz();
      n.position.set(0.02 + v * 0.12, 0.3, 0.02 - w * 0.07);
      n.userData = { v, i };
      beine.push(n);
      g.add(n);
    }
  g.userData = { beine };
  return g;
}
/** eingesponnener Floh: nur die Augen schauen heraus */
export function baueKokon() {
  const b = new Bau();
  b.kugel(0.42, 0xf3efe6, { p: [0.05, 0.5, 0], s: [0.95, 1.22, 0.9], n: 24, m: 18, oben: 0xffffff });
  for (let i = 0; i < 7; i++) {
    const y = 0.14 + i * 0.12,
      r = 0.42 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.5) / 0.51) ** 2));
    b.ring(r * 0.95, 0.022, 0xd8d0c4, { p: [0.05, y, 0], r: [Math.PI / 2 + 0.24 * (i % 2 ? 1 : -1), 0, 0], n: 26, m: 6 });
  }
  b.kugel(0.24, 0x6b3a1c, { p: [0.17, 0.66, 0.26], s: [1.05, 0.55, 0.5], n: 18, m: 12 });
  auge(b, [0.09, 0.68, 0.36], 0.085, 0.3, { pupille: 0.42 });
  auge(b, [0.26, 0.68, 0.32], 0.08, 0.7, { pupille: 0.42 });
  return b.netz();
}
