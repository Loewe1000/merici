// Figuren: Schaf, Ziege, Hütehund, Schäferin, Ente. Blickrichtung +z, Einheit 1 m = 1 Kästchen (Tiere etwas zu groß, damit man sie erkennt).
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const auge = (bau, x, y, z, r, dreh = 0) => {
  const s = Math.sin(dreh), c = Math.cos(dreh);
  bau.kugel(r, "#fffdf6", { p: [x, y, z], n: 14, m: 10 });
  bau.kugel(r * 0.66, "#1d1614", { p: [x + s * r * 0.5, y + r * 0.12, z + c * r * 0.5], n: 12, m: 9 });
  bau.kugel(r * 0.25, "#ffffff", { p: [x + s * r * 0.98 + r * 0.16, y + r * 0.52, z + c * r * 0.92], n: 8, m: 6 });
};
/** Beine über Kreuz: je Netz eins vorn und eins hinten, Drehpunkt in Hüfthöhe (0|0|0) */
function beine(seite, farbe, huf, { b = 0.15, v = 0.2, h = 0.22, l = 0.3, r = 0.05 } = {}) {
  const u = new Bau();
  for (const [x, z] of [[b * seite, v], [-b * seite, -h]]) {
    u.rolle(r, r * 0.85, l, farbe, { p: [x, -l / 2, z], n: 9 });
    u.rolle(r * 1.05, r * 1.15, 0.05, huf, { p: [x, -l + 0.02, z], n: 9 });
  }
  return u;
}
const geo = (bau) => {
  const m = bau.netz();
  return m.geometry;
};

/** Teile eines Tiers für die Herde: Geometrien und Drehpunkte */
export function schafTeile() {
  const rumpf = new Bau(), w1 = "#d3c2a8", w2 = "#fffaf0";
  rumpf.kugel(0.3, w1, { s: [0.92, 0.86, 1.3], p: [0, 0.48, -0.02], oben: w2, n: 12, m: 8 });
  // Wollbüschel gleichmäßig über den Rumpf verteilt
  const N = 34;
  for (let i = 0; i < N; i++) {
    const y = 1 - (1.75 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const k = 0.115 + 0.022 * Math.sin(i * 5.3);
    rumpf.kugel(k, w1, { p: [Math.cos(a) * r * 0.25, 0.49 + y * 0.225, Math.sin(a) * r * 0.36 - 0.02], oben: w2, n: 9, m: 6 });
  }
  rumpf.kugel(0.085, w1, { p: [0, 0.52, -0.45], oben: w2, n: 10, m: 8 });
  const nackt = new Bau();
  nackt.kugel(0.25, "#e2bfa6", { s: [0.84, 0.86, 1.38], p: [0, 0.47, -0.02], oben: "#fbe6d6", n: 20, m: 14 });
  nackt.kugel(0.05, "#e9c9b2", { p: [0, 0.5, -0.38], n: 8, m: 6 });
  nackt.kugel(0.13, "#f0d2bd", { p: [0, 0.55, 0.27], n: 12, m: 8 });
  const kopf = new Bau(), f = "#4d3e3b", f2 = "#7a655d";
  kopf.kugel(0.15, f, { s: [0.92, 0.94, 1.12], p: [0, 0.05, 0.12], n: 18, m: 14 });
  kopf.kugel(0.105, f2, { s: [0.95, 0.82, 0.95], p: [0, -0.005, 0.24], n: 14, m: 10 });
  for (const s of [-1, 1]) {
    kopf.kugel(0.075, f, { s: [1.45, 0.42, 0.7], p: [s * 0.2, 0.07, 0.07], r: [0, 0, s * -0.35], n: 12, m: 8 });
    kopf.kugel(0.05, "#c08f84", { s: [1.4, 0.3, 0.6], p: [s * 0.205, 0.082, 0.09], r: [0.25, 0, s * -0.35], n: 10, m: 6 });
    kopf.kugel(0.013, "#2a1f1d", { p: [s * 0.035, 0.025, 0.335], n: 6, m: 5 });
  }
  for (const [x, y, z, r] of [[0, 0.2, 0.08, 0.09], [-0.08, 0.17, 0.05, 0.075], [0.08, 0.17, 0.05, 0.075], [0, 0.17, 0.0, 0.09],
    [0, 0.18, 0.155, 0.06]]) kopf.kugel(r, w1, { p: [x, y, z], oben: w2, n: 10, m: 8 });
  const augen = new Bau();
  for (const s of [-1, 1]) auge(augen, s * 0.088, 0.105, 0.205, 0.05, s * 0.3);
  return {
    hals: [0, 0.6, 0.32], huefte: 0.3,
    rumpf: geo(rumpf), nackt: geo(nackt), kopf: geo(kopf), augen: geo(augen), beinA: geo(beine(1, "#4d3e3b", "#2c2321")),
      beinB: geo(beine(-1, "#4d3e3b", "#2c2321")),
  };
}
export function ziegeTeile() {
  const braun = "#a9713f", hell = "#e8c79a";
  const mach = (fell) => {
    const u = new Bau();
    u.kugel(0.26, braun, { s: [0.88, 0.95, 1.5], p: [0, 0.52, -0.02], oben: "#c78c52", n: 20, m: 14 });
    u.kugel(0.2, "#fbf1df", { s: [0.96, 0.8, 1.0], p: [0, 0.45, 0.05], n: 16, m: 12 });
    u.kugel(0.17, braun, { p: [0, 0.62, 0.28], oben: "#c78c52", n: 14, m: 10 });
    u.kugel(0.06, "#fbf1df", { s: [0.8, 1.7, 0.8], p: [0, 0.72, -0.4], r: [-0.5, 0, 0], n: 10, m: 8 });
    if (fell) {
      // zottiges Bauchfell, wird bei der Schur kürzer
      u.kugel(0.24, hell, { s: [0.95, 0.62, 1.42], p: [0, 0.4, -0.03], oben: "#d9a869", n: 20, m: 12 });
      for (let i = 0; i < 5; i++) for (const v of [-1, 1]) u.rolle(0.075, 0.012, 0.16, hell,
        { p: [v * 0.17, 0.32 - 0.015 * (i % 2), -0.25 + i * 0.115], n: 7 });
    }
    return u;
  };
  const kopf = new Bau();
  kopf.kugel(0.14, braun, { s: [0.9, 1, 1.15], p: [0, 0.08, 0.1], oben: "#c78c52", n: 18, m: 14 });
  kopf.kugel(0.095, "#fbf1df", { s: [0.9, 0.85, 1.15], p: [0, 0.03, 0.225], n: 14, m: 10 });
  kopf.kugel(0.05, "#fbf1df", { s: [0.6, 1.7, 0.6], p: [0, -0.1, 0.24], n: 10, m: 8 });
  for (const s of [-1, 1]) {
    kopf.kugel(0.07, braun, { s: [1.6, 0.4, 0.75], p: [s * 0.2, 0.1, 0.03], r: [0, 0, s * 0.18], n: 12, m: 8 });
    kopf.kugel(0.013, "#3a2a22", { p: [s * 0.032, 0.06, 0.325], n: 6, m: 5 });
    let p = [s * 0.055, 0.19, 0.06], a = 0.15;
    for (let i = 0; i < 6; i++) {
      const q = [p[0] + s * 0.012, p[1] + Math.cos(a) * 0.062, p[2] - Math.sin(a) * 0.062];
      kopf.stange(p, q, 0.034 - i * 0.004, i % 2 ? "#6b5a48" : "#7f6c57", { r2: 0.031 - i * 0.004, n: 8 });
      p = q;
      a += 0.33;
    }
  }
  const augen = new Bau();
  for (const s of [-1, 1]) auge(augen, s * 0.082, 0.13, 0.18, 0.047, s * 0.3);
  const o = { l: 0.36, r: 0.045, b: 0.13, v: 0.24, h: 0.28 };
  return {
    hals: [0, 0.72, 0.34], huefte: 0.36,
    rumpf: geo(mach(true)), nackt: geo(mach(false)), kopf: geo(kopf), augen: geo(augen), beinA: geo(beine(1, "#8a5a31", "#3a2a22", o)),
      beinB: geo(beine(-1, "#8a5a31", "#3a2a22", o)),
  };
}

const teil = (bau, eltern, ort = [0, 0, 0]) => {
  const m = bau.netz();
  m.position.set(...ort);
  eltern.add(m);
  return m;
};
export function baueHund() {
  const g = new THREE.Group(), s = "#33302f", s2 = "#565050", w = "#fbf6ec";
  const r = new Bau();
  r.kugel(0.2, s, { s: [0.85, 0.9, 1.6], p: [0, 0.4, -0.05], oben: s2, n: 18, m: 12 });
  r.kugel(0.155, w, { s: [0.95, 1.1, 0.9], p: [0, 0.4, 0.2], n: 14, m: 10 });
  r.kugel(0.13, s, { p: [0, 0.52, 0.2], oben: s2, n: 14, m: 10 });
  teil(r, g);
  const schwanz = new Bau();
  schwanz.kugel(0.075, s, { s: [0.8, 0.8, 2.3], p: [0, 0.04, -0.14], n: 12, m: 8 });
  schwanz.kugel(0.06, w, { s: [0.8, 0.8, 1.3], p: [0, 0.07, -0.3], n: 10, m: 8 });
  const sch = teil(schwanz, g, [0, 0.46, -0.34]);
  const k = new Bau();
  k.kugel(0.15, s, { s: [0.95, 0.95, 1], p: [0, 0.05, 0.08], oben: s2, n: 18, m: 14 });
  k.kugel(0.085, w, { s: [0.55, 1.3, 1], p: [0, 0.08, 0.145], n: 12, m: 10 });
  k.kugel(0.09, w, { s: [0.82, 0.72, 1.25], p: [0, -0.02, 0.22], n: 14, m: 10 });
  k.kugel(0.033, "#1d1614", { p: [0, 0.025, 0.33], n: 10, m: 8 });
  k.kugel(0.035, "#e2707a", { s: [0.8, 0.35, 1.2], p: [0, -0.085, 0.27], n: 10, m: 6 });
  for (const v of [-1, 1]) {
    k.rolle(0.005, 0.065, 0.14, s, { p: [v * 0.1, 0.2, 0.04], r: [0.1, 0, v * -0.35], n: 8 });
    auge(k, v * 0.075, 0.08, 0.185, 0.038, v * 0.3);
  }
  const kopf = teil(k, g, [0, 0.62, 0.3]);
  const o = { l: 0.28, r: 0.04, b: 0.1, v: 0.18, h: 0.26 };
  const a = teil(beine(1, w, w, o), g, [0, 0.28, 0]), b = teil(beine(-1, s, w, o), g, [0, 0.28, 0]);
  g.scale.setScalar(1.2);
  return { g, kopf, schwanz: sch, a, b };
}
export function baueSchaeferin() {
  const g = new THREE.Group(), r = new Bau(), haut = "#f0b98f", kleid = "#2f6f9f";
  for (const v of [-1, 1]) {
    r.rolle(0.06, 0.055, 0.3, "#6a4a35", { p: [v * 0.09, 0.2, 0], n: 10 });
    r.kugel(0.085, "#4b3223", { s: [0.9, 0.7, 1.4], p: [v * 0.09, 0.06, 0.04], n: 12, m: 8 });
  }
  r.rolle(0.15, 0.27, 0.48, kleid, { p: [0, 0.55, 0], oben: "#3f86b8", n: 18 });
  r.kugel(0.155, "#3f86b8", { p: [0, 0.79, 0], n: 16, m: 12 });
  r.rolle(0.19, 0.24, 0.22, "#fbf1df", { p: [0, 0.52, 0.05], n: 18 });
  r.ring(0.13, 0.04, "#d9503c", { p: [0, 0.91, 0], r: [Math.PI / 2, 0, 0] });
  teil(r, g);
  const k = new Bau();
  k.kugel(0.21, haut, { s: [1, 0.96, 0.96], n: 20, m: 16 });
  k.kugel(0.215, "#a5522b", { s: [1.03, 0.98, 0.94], p: [0, 0.035, -0.045], n: 18, m: 14 });
  for (const v of [-1, 1]) {
    k.kugel(0.065, "#a5522b", { p: [v * 0.2, -0.13, 0.03], n: 12, m: 8 });
    k.kugel(0.055, "#a5522b", { p: [v * 0.215, -0.22, 0.05], n: 12, m: 8 });
    k.kugel(0.022, "#d9503c", { p: [v * 0.208, -0.175, 0.05], n: 8, m: 6 });
    auge(k, v * 0.075, 0.0, 0.178, 0.04, v * 0.25);
    k.kugel(0.038, "#ee9478", { s: [1, 0.6, 0.4], p: [v * 0.125, -0.07, 0.155], n: 10, m: 6 });
  }
  k.kugel(0.026, "#e29d74", { p: [0, -0.035, 0.212], n: 10, m: 8 });
  k.ring(0.05, 0.011, "#8c3b2e", { p: [0, -0.07, 0.178], r: [0.25, 0, Math.PI], bogen: Math.PI, m: 6, n: 10 });
  // Strohhut
  k.rolle(0.36, 0.38, 0.035, "#e7c068", { p: [0, 0.13, -0.02], r: [-0.12, 0, 0], n: 26 });
  k.kugel(0.2, "#e7c068", { s: [1, 0.72, 1], p: [0, 0.16, -0.035], oben: "#f4d88c", n: 20, m: 12 });
  k.rolle(0.203, 0.208, 0.05, "#d9503c", { p: [0, 0.175, -0.035], r: [-0.12, 0, 0], n: 22 });
  const kopf = teil(k, g, [0, 1.1, 0]);
  const arm = (v) => {
    const u = new Bau();
    u.stange([0, 0, 0], [v * 0.1, -0.24, 0.05], 0.05, "#3f86b8", { n: 10, r2: 0.055 });
    u.kugel(0.055, haut, { p: [v * 0.11, -0.28, 0.06], n: 12, m: 8 });
    return teil(u, g, [v * 0.15, 0.84, 0]);
  };
  const links = arm(-1), rechts = arm(1), stab = new Bau();
  stab.stange([0, -0.72, 0], [0, 0.55, 0], 0.024, "#8a5a31", { n: 8 });
  stab.ring(0.09, 0.024, "#8a5a31", { p: [0.09, 0.55, 0], bogen: Math.PI * 1.25, r: [0, 0, -0.3], n: 16 });
  stab.netz && teil(stab, links, [-0.12, -0.12, 0.08]);
  g.scale.setScalar(1.25);
  return { g, kopf, links, rechts };
}
export function baueEnte() {
  const u = new Bau();
  u.kugel(0.16, "#fff6e2", { s: [0.85, 0.7, 1.3], p: [0, 0.07, 0], oben: "#ffffff", n: 16, m: 12 });
  u.kugel(0.06, "#ffffff", { s: [0.8, 0.8, 1.4], p: [0, 0.14, -0.2], r: [0.5, 0, 0], n: 10, m: 8 });
  for (const v of [-1, 1]) u.kugel(0.09, "#f3e6cc", { s: [0.4, 0.7, 1.3], p: [v * 0.125, 0.1, -0.02], n: 10, m: 8 });
  u.kugel(0.095, "#ffffff", { p: [0, 0.27, 0.13], n: 14, m: 10 });
  u.kugel(0.06, "#ffffff", { s: [1, 1.5, 1], p: [0, 0.17, 0.12], n: 10, m: 8 });
  u.kugel(0.05, "#ef9a2c", { s: [0.95, 0.4, 1.3], p: [0, 0.255, 0.23], n: 10, m: 8 });
  for (const v of [-1, 1]) u.kugel(0.018, "#1d1614", { p: [v * 0.055, 0.3, 0.2], n: 8, m: 6 });
  return u.netz();
}
