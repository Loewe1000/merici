// Piet der Papageitaucher in seinem Boot, Robbe und Möwe. Blick nach +z, Wasserlinie auf y = 0.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const PI = Math.PI,
  SCHWARZ = 0x2b3140,
  WEISS = 0xfbf6ec,
  GELB = 0xf7c33c,
  GELB_TIEF = 0xdc9f22,
  SCHNABEL = 0xf0713a,
  TUCH = 0x2fa39a,
  HOLZ = 0xa8713f;
const an = (eltern, netz, ort = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...ort);
  if (netz) g.add(netz);
  eltern.add(g);
  return g;
};

/** Bootsrumpf aus Spanten, vorn (+x) spitz */
function rumpf() {
  const N = 40,
    M = 12,
    punkt = (i, j, innen) => {
      const x = (i / N) * 2 - 1,
        breit = x > 0 ? Math.sqrt(Math.max(0, 1 - x ** 2.4)) : Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 6)),
        b = 0.5 * breit * (innen ? 0.86 : 1),
        rand = 0.27 + 0.16 * Math.max(0, x) ** 2 + 0.05 * Math.max(0, -x) ** 2,
        tief = innen ? 0.12 : 0.26,
        w = (j / M) * PI;
      return [x * (innen ? 0.93 : 1), rand - (rand + tief) * Math.sin(w) ** 0.6, Math.cos(w) * b];
    },
    schale = (innen) => {
      const l = [];
      for (let i = 0; i < N; i++)
        for (let j = 0; j < M; j++) {
          const [a, b, c, d] = [punkt(i, j, innen), punkt(i + 1, j, innen), punkt(i + 1, j + 1, innen), punkt(i, j + 1, innen)];
          l.push(...(innen ? [[a, b, c], [a, c, d]] : [[a, c, b], [a, d, c]]));
        }
      return l;
    },
    b = new Bau();
  b.dreiecke(schale(false), (c, x, y) => c.set(y > 0.16 ? 0xfdf3df : y > 0.07 ? 0x2c8f88 : 0x1d5f66));
  b.dreiecke(schale(true), 0xc48f58);
  for (let i = 0; i < N; i++) for (const j of [0, M]) b.stange(punkt(i, j), punkt(i + 1, j), 0.04, 0xfdf3df, { n: 8 });
  for (const x of [-0.5, 0.42]) b.kasten(0.2, 0.05, 0.84 * (x > 0 ? 0.86 : 1), HOLZ, { p: [x, 0.13, 0] });
  // Mast mit Laterne am Heck
  b.stange([-0.86, 0.2, 0], [-0.86, 0.78, 0], 0.03, 0x7a4f2c, { n: 8 });
  b.rolle(0.09, 0.09, 0.03, 0x4a3a30, { p: [-0.86, 0.79, 0], n: 12 }).rolle(0.02, 0.1, 0.09, 0x4a3a30, { p: [-0.86, 1.0, 0], n: 12 });
  return b.netz({ beidseitig: true });
}

function kescher() {
  const b = new Bau();
  b.stange([0, 0, 0], [0, 0.78, 0], 0.024, 0xd9a566, { n: 8 });
  b.ring(0.2, 0.022, 0xf2e6cd, { p: [0, 0.97, 0], n: 26 });
  for (let i = 0; i < 9; i++) {
    const w = (i / 9) * PI * 2;
    b.stange([Math.cos(w) * 0.19, 0.97 + Math.sin(w) * 0.19, 0], [0, 0.93, -0.24], 0.008, 0xe9dcc2, { n: 4 });
  }
  for (const [r, z] of [[0.14, -0.08], [0.08, -0.16]]) b.ring(r, 0.007, 0xe9dcc2, { p: [0, 0.95, z], m: 4, n: 18 });
  return b.netz();
}

/** { gruppe, fahrt(Drehung des Rumpfs), lebe(dt, zeit), kescher: 0 bis 1 (Ausholen), schau (Drehung), laune } */
export function pietsBoot() {
  const gruppe = new THREE.Group(),
    boot = an(gruppe, rumpf()),
    licht = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe7a6, toneMapped: false }));
  licht.position.set(-0.86, 0.88, 0);
  boot.add(licht);
  const leib = an(gruppe, null, [0, 0.12, 0]),
    b = new Bau();
  leib.rotation.x = -0.42; // schaut hoch zum Betrachter
  b.kugel(0.32, SCHWARZ, { p: [0, 0.34, -0.03], s: [1, 1.2, 0.92], n: 30, m: 22 });
  b.kugel(0.275, WEISS, { p: [0, 0.3, 0.09], s: [0.95, 1.14, 0.88], n: 28, m: 20 });
  for (const v of [-1, 1]) b.kugel(0.09, SCHNABEL, { p: [v * 0.14, -0.02, 0.2], s: [1, 0.45, 1.5], n: 14, m: 8 });
  leib.add(b.netz());
  const kopf = an(leib, null, [0, 0.72, 0.02]),
    k = new Bau();
  k.kugel(0.265, SCHWARZ, { p: [0, 0.04, -0.03], s: [1, 0.98, 0.96], n: 28, m: 20 });
  for (const v of [-1, 1]) k.kugel(0.185, WEISS, { p: [v * 0.105, 0.03, 0.105], s: [0.86, 1, 0.82], n: 22, m: 16 });
  // Schnabel: hoch und schmal, drei Farben
  const sch = { r: [PI / 2 + 0.12, 0, 0], n: 20 };
  k.rolle(0.125, 0.145, 0.09, 0x4d6a86, { ...sch, p: [0, 0.0, 0.29], s: [0.62, 1, 1] });
  k.rolle(0.115, 0.125, 0.035, 0xffd95e, { ...sch, p: [0, -0.008, 0.352], s: [0.62, 1, 1] });
  k.rolle(0.02, 0.115, 0.2, SCHNABEL, { ...sch, p: [0, -0.022, 0.468], s: [0.62, 1, 1] });
  // Augen mit rotem Ring
  for (const v of [-1, 1]) {
    k.kugel(0.068, 0xe9674a, { p: [v * 0.15, 0.075, 0.222], s: [0.9, 1, 0.5], r: [0, v * 0.5, 0], n: 16, m: 10 });
    k.kugel(0.052, 0x17151c, { p: [v * 0.157, 0.077, 0.246], s: [1, 1, 0.6], r: [0, v * 0.5, 0], n: 16, m: 10 });
    k.kugel(0.018, 0xffffff, { p: [v * 0.157 + 0.014, 0.1, 0.276], n: 8, m: 6 });
  }
  // Südwester
  k.dazu(new THREE.SphereGeometry(0.29, 28, 12, 0, PI * 2, 0, PI / 2), GELB, { p: [0, 0.155, -0.07], s: [0.98, 0.86, 1] });
  k.dazu(new THREE.RingGeometry(0.26, 0.42, 34), GELB_TIEF, { p: [0, 0.165, -0.12], r: [-PI / 2 - 0.3, 0, 0], s: [0.96, 1.05, 1] });
  k.ring(0.42, 0.022, GELB, { p: [0, 0.165, -0.12], r: [-PI / 2 - 0.3, 0, 0], s: [0.96, 1.05, 1], n: 34 });
  k.ring(0.28, 0.018, TUCH, { p: [0, 0.2, -0.075], r: [PI / 2 - 0.2, 0, 0], n: 30 });
  kopf.add(k.netz({ beidseitig: true }));
  const lid = new Bau();
  for (const v of [-1, 1]) lid.kugel(0.073, 0xe4ddd0, { p: [v * 0.152, 0.077, 0.23], s: [0.95, 1.05, 0.62], r: [0, v * 0.5, 0], n: 14, m: 10 });
  const lider = lid.netz();
  lider.visible = false;
  kopf.add(lider);
  const schal = new Bau();
  schal.ring(0.21, 0.062, TUCH, { p: [0, 0.6, 0.01], r: [PI / 2, 0, 0], n: 26, m: 10 });
  schal.kugel(0.07, TUCH, { p: [0.12, 0.54, 0.22], s: [0.9, 1.7, 0.6], r: [0, 0, 0.25], n: 12 });
  leib.add(schal.netz());
  const fluegel = (v) => {
    const f = new Bau();
    f.kugel(0.13, SCHWARZ, { p: [v * 0.03, -0.17, 0], s: [0.55, 1.75, 0.95], n: 18 });
    return an(leib, f.netz(), [v * 0.3, 0.55, 0.02]);
  };
  const links = fluegel(-1),
    rechts = fluegel(1),
    netz = an(rechts, kescher(), [0.03, -0.34, 0.1]);
  links.rotation.z = -0.3;
  let lidZeit = 2;
  const p = {
    gruppe,
    boot,
    leib,
    kopf,
    /** 0 ruhig, 1 ganz ausgestreckt */
    holt: 0,
    /** Blick zur Seite */
    schau: 0,
    froh: 0,
    traurig: 0,
    lebe(dt, zeit) {
      const w = Math.sin(zeit * 1.7);
      boot.rotation.x = w * 0.045;
      gruppe.position.y = Math.sin(zeit * 1.3) * 0.02 - 0.02;
      leib.rotation.z = w * 0.03 - p.holt * 0.3;
      leib.position.y = 0.12 + Math.abs(Math.sin(zeit * 9)) * 0.13 * p.froh;
      kopf.rotation.set(0.05 + 0.42 * p.traurig, p.schau * 0.6 + Math.sin(zeit * 0.6) * 0.1, 0);
      rechts.rotation.set(-0.2 - p.holt * 0.75, 0, 0.28 + p.holt * 0.75);
      netz.rotation.set(0.25, 0, -0.35 - p.holt * 0.55);
      links.rotation.z = -0.3 - p.froh * (1.5 + Math.sin(zeit * 18) * 0.35) + p.traurig * 0.2;
      if ((lidZeit -= dt) < 0) lidZeit = 2 + Math.random() * 3;
      lider.visible = lidZeit < 0.13;
    },
  };
  p.lebe(0, 0);
  return p;
}

/** Robbe auf einem Felsen, nur Kulisse */
export function robbe() {
  const g = new THREE.Group(),
    b = new Bau(),
    F = 0x8fa3b0,
    H = 0xc9d4d8;
  b.brocken(0.62, 0x54627a, { p: [0, -0.12, 0], s: [1.25, 0.5, 0.95], fein: 2, beule: 0.2 });
  b.kugel(0.3, F, { p: [-0.12, 0.3, 0], s: [1.65, 0.78, 0.92], r: [0, 0, 0.2], n: 24, m: 16 });
  b.kugel(0.13, F, { p: [-0.66, 0.2, 0.02], s: [1.3, 0.4, 1.3], n: 14 });
  for (const v of [-1, 1]) b.kugel(0.11, 0x7b909e, { p: [0.12, 0.17, 0.05 + v * 0.27], s: [0.8, 0.35, 1.4], n: 12 });
  g.add(b.netz());
  const kopf = an(g, null, [0.32, 0.55, 0.05]),
    k = new Bau();
  k.kugel(0.22, F, { s: [1, 0.96, 1], n: 24, m: 18 });
  for (const v of [-1, 1]) {
    k.kugel(0.09, H, { p: [v * 0.065, -0.06, 0.185], s: [1, 0.8, 0.8], n: 14 });
    k.kugel(0.037, 0x1b1f2a, { p: [v * 0.1, 0.045, 0.19], n: 12 });
    k.kugel(0.012, 0xffffff, { p: [v * 0.1 + 0.01, 0.06, 0.222], n: 6, m: 4 });
  }
  k.kugel(0.034, 0x2a2d38, { p: [0, -0.01, 0.25], s: [1.3, 0.8, 0.8], n: 10 });
  kopf.add(k.netz());
  kopf.rotation.x = -0.4;
  g.userData.lebe = (zeit) => {
    kopf.rotation.y = Math.sin(zeit * 0.5) * 0.5;
    kopf.position.y = 0.55 + Math.sin(zeit * 1.1) * 0.015;
  };
  return g;
}

/** sitzende Möwe */
export function moewe(b, p, dreh = 0, s = 1) {
  const q = (x, y, z) => [p[0] + (x * Math.cos(dreh) + z * Math.sin(dreh)) * s, p[1] + y * s, p[2] + (-x * Math.sin(dreh) + z * Math.cos(dreh)) * s];
  b.kugel(0.1 * s, 0xf6f4ee, { p: q(0, 0.12, 0), s: [1.5, 0.9, 0.9], r: [0, dreh, 0], n: 14 });
  b.kugel(0.085 * s, 0x9aa8b8, { p: q(-0.05, 0.15, 0), s: [1.6, 0.65, 1], r: [0, dreh, -0.12], n: 14 });
  b.kugel(0.065 * s, 0xf6f4ee, { p: q(0.13, 0.23, 0), n: 14 });
  b.rolle(0.002 * s, 0.022 * s, 0.08 * s, 0xf3a73c, { p: q(0.215, 0.225, 0), r: [0, dreh, -PI / 2], n: 8 });
  for (const v of [-1, 1]) b.kugel(0.011 * s, 0x1b1f2a, { p: q(0.165, 0.245, v * 0.045), n: 6, m: 4 });
}
