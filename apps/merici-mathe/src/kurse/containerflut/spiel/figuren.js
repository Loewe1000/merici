// Figuren am Hafen: Kapitän Walross und die Möwen. Blick nach +z, Füße auf y = 0.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const FELL = 0xa0745a,
  HELL = 0xe9cdb2,
  JACKE = 0x2f4468,
  GOLD = 0xe7b64a,
  WEISS = 0xfaf6ee,
  DUNKEL = 0x2a2230;
const an = (eltern, netz, ort = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...ort);
  if (netz) g.add(netz);
  eltern.add(g);
  return g;
};

/** { gruppe, jeBild(dt, zeit), stimmung("ruhig" | "froh" | "schreck" | "traurig"), schau(x, y): −1 bis 1 } */
export function walross() {
  const gruppe = new THREE.Group(),
    leib = an(gruppe),
    b = new Bau();
  // Rumpf mit Jacke, Bauch schaut hervor, Schwanzflossen vorn
  b.kugel(0.6, JACKE, { p: [0, 0.62, -0.02], s: [1.02, 1.06, 0.94], n: 48, m: 36 });
  b.kugel(0.45, HELL, { p: [0, 0.55, 0.2], s: [0.78, 0.98, 0.86], n: 56, m: 44 });
  b.kugel(0.3, 0x7d5743, { p: [-0.27, 0.09, 0.42], s: [0.72, 0.3, 1], r: [0, -0.4, 0] });
  b.kugel(0.3, 0x7d5743, { p: [0.27, 0.09, 0.42], s: [0.72, 0.3, 1], r: [0, 0.4, 0] });
  b.ring(0.44, 0.1, 0x263858, { p: [0, 1.02, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.92, 1], n: 28 });
  for (const y of [0.42, 0.66]) for (const x of [-0.42, 0.42]) b.kugel(0.05, GOLD, { p: [x, y, 0.38 - Math.abs(y - 0.6) * 0.1], n: 10, m: 8 });
  leib.add(b.netz());

  const arm = (seite) => {
    const a = new Bau();
    a.kugel(0.2, JACKE, { p: [0, -0.18, 0], s: [0.78, 1.5, 0.8] });
    a.rolle(0.14, 0.15, 0.07, GOLD, { p: [0, -0.4, 0], n: 16 });
    a.kugel(0.17, FELL, { p: [0, -0.52, 0.02], s: [0.85, 1, 0.55] });
    const g = an(leib, a.netz(), [seite * 0.52, 0.88, 0.05]);
    g.rotation.z = seite * 0.45;
    return g;
  };
  const armL = arm(-1),
    armR = arm(1);

  const kopf = an(leib, null, [0, 1.16, 0.04]),
    k = new Bau();
  k.kugel(0.44, FELL, { p: [0, 0.2, 0], s: [1.04, 0.95, 0.95], n: 28, m: 20 });
  k.kugel(0.21, HELL, { p: [-0.155, 0.08, 0.36], s: [1.05, 0.86, 0.82], n: 20 });
  k.kugel(0.21, HELL, { p: [0.155, 0.08, 0.36], s: [1.05, 0.86, 0.82], n: 20 });
  k.kugel(0.1, 0x5a3a35, { p: [0, 0.23, 0.48], s: [1.25, 0.8, 0.8] });
  for (const x of [-1, 1]) {
    k.stange([x * 0.13, -0.02, 0.44], [x * 0.16, -0.34, 0.47], 0.045, 0xfff7e2, { r2: 0.018, n: 10 });
    for (const [dx, dy] of [
      [0.1, 0.1],
      [0.18, 0.04],
      [0.09, 0.02],
    ])
      k.kugel(0.017, 0x8a6550, { p: [x * (0.06 + dx), dy, 0.52 - dx * 0.3], n: 6, m: 5 });
    k.stange([x * 0.3, 0.07, 0.42], [x * 0.52, 0.0, 0.46], 0.009, 0xfff7e2, { n: 5 });
    k.stange([x * 0.3, 0.1, 0.42], [x * 0.54, 0.09, 0.46], 0.009, 0xfff7e2, { n: 5 });
  }
  // Mütze
  k.rolle(0.36, 0.33, 0.13, 0x263858, { p: [0, 0.55, -0.03], r: [-0.1, 0, 0], n: 28 });
  k.kugel(0.42, WEISS, { p: [0, 0.66, -0.05], s: [1.08, 0.36, 1.06], r: [-0.1, 0, 0], n: 28 });
  k.kugel(0.3, 0x1d2a44, { p: [0, 0.5, 0.25], s: [1, 0.16, 0.66], r: [0.22, 0, 0], n: 24 });
  k.kugel(0.055, GOLD, { p: [0, 0.57, 0.32], s: [1, 1, 0.5] });
  k.ring(0.075, 0.016, GOLD, { p: [0, 0.57, 0.33] });
  kopf.add(k.netz());

  const augen = [-1, 1].map((x) => {
    const w = new Bau().kugel(0.088, 0xffffff, { s: [0.92, 1.1, 0.6], n: 18 }).netz({ schatten: false }),
      g = an(kopf, w, [x * 0.165, 0.33, 0.355]);
    const p = an(
      g,
      new Bau()
        .kugel(0.05, DUNKEL, { s: [1, 1.12, 0.5] })
        .kugel(0.017, 0xffffff, { p: [0.017, 0.022, 0.026], n: 8 })
        .netz({ schatten: false }),
      [0, 0, 0.034],
    );
    const lid = an(g, new Bau().kugel(0.098, 0x8f644c, { s: [1, 1.12, 0.68], n: 18 }).netz({ schatten: false }), [0, 0, -0.004]);
    const braue = an(kopf, new Bau().kugel(0.1, 0x6b4636, { s: [1, 0.24, 0.3] }).netz({ schatten: false }), [x * 0.18, 0.455, 0.385]);
    return { g, p, lid, braue, x };
  });

  let art = "ruhig",
    seit = 0,
    blinzel = 2,
    bx = 0,
    by = 0,
    zx = 0,
    zy = 0;
  const f = {
    gruppe,
    stimmung(neu) {
      if (neu !== art) seit = 0;
      art = neu;
    },
    schau(x, y) {
      zx = Math.max(-1, Math.min(1, x));
      zy = Math.max(-1, Math.min(1, y));
    },
    jeBild(dt, zeit) {
      seit += dt;
      blinzel -= dt;
      if (blinzel < -0.13) blinzel = 2 + Math.random() * 3;
      const n = Math.min(1, dt * 7),
        misch = (a, z) => a + (z - a) * n;
      bx = misch(bx, zx);
      by = misch(by, zy);
      const froh = art === "froh",
        schreck = art === "schreck",
        traurig = art === "traurig";
      leib.position.y = froh ? Math.abs(Math.sin(seit * 6.5)) * 0.32 : 0;
      const atem = Math.sin(zeit * 1.9) * 0.012;
      leib.scale.set(1 - atem, 1 + atem, 1 - atem);
      const kopfN = traurig ? 0.32 : schreck ? -0.12 : -by * 0.28;
      kopf.rotation.x = misch(kopf.rotation.x, kopfN);
      kopf.rotation.y = misch(kopf.rotation.y, traurig ? Math.sin(seit * 2.2) * 0.22 : bx * 0.7);
      const arme = froh ? 2.5 + Math.sin(seit * 13) * 0.25 : schreck ? 2.2 : 0.45;
      armL.rotation.z = misch(armL.rotation.z, -arme);
      armR.rotation.z = misch(armR.rotation.z, arme);
      for (const a of augen) {
        a.p.position.x = bx * 0.026;
        a.p.position.y = by * 0.03;
        const zu = blinzel < 0 ? 1 : traurig ? 0.45 : froh ? 0.12 : 0;
        a.lid.scale.y = misch(a.lid.scale.y, zu ? 1 : 0.62);
        a.lid.position.y = misch(a.lid.position.y, zu === 1 ? 0 : traurig ? 0.05 : schreck ? 0.13 : 0.118);
        a.lid.position.z = zu === 1 ? 0.012 : -0.012;
        a.g.scale.setScalar(misch(a.g.scale.x, schreck ? 1.22 : 1));
        a.braue.position.y = misch(a.braue.position.y, schreck ? 0.52 : froh ? 0.49 : 0.47);
        a.braue.rotation.z = misch(a.braue.rotation.z, traurig ? -a.x * 0.45 : -a.x * 0.12);
      }
    },
  };
  return f;
}

/** Möwe: { gruppe, jeBild, flieg(an) } */
export function moewe() {
  const gruppe = new THREE.Group(),
    leib = an(gruppe, null, [0, 0.16, 0]),
    b = new Bau();
  b.kugel(0.16, WEISS, { p: [0, 0.1, 0], s: [0.85, 0.86, 1.35], r: [-0.15, 0, 0], n: 18 });
  b.kugel(0.115, WEISS, { p: [0, 0.27, 0.15], n: 18 });
  b.dazu(new THREE.ConeGeometry(0.035, 0.13, 10), 0xf0a23c, { p: [0, 0.255, 0.3], r: [Math.PI / 2 + 0.12, 0, 0] });
  b.kugel(0.09, 0x5d6473, { p: [0, 0.12, -0.24], s: [0.6, 0.35, 1.3], r: [-0.1, 0, 0] });
  for (const x of [-1, 1]) {
    b.kugel(0.03, DUNKEL, { p: [x * 0.07, 0.3, 0.225], n: 10, m: 8 });
    b.kugel(0.01, 0xffffff, { p: [x * 0.077, 0.31, 0.25], n: 6, m: 5 });
  }
  leib.add(b.netz());
  const beine = an(
    gruppe,
    new Bau()
      .stange([-0.05, 0.18, 0], [-0.05, 0, 0.01], 0.012, 0xf0a23c, { n: 5 })
      .stange([0.05, 0.18, 0], [0.05, 0, 0.01], 0.012, 0xf0a23c, { n: 5 })
      .kugel(0.035, 0xf0a23c, { p: [-0.05, 0.008, 0.03], s: [1, 0.25, 1.3], n: 8 })
      .kugel(0.035, 0xf0a23c, { p: [0.05, 0.008, 0.03], s: [1, 0.25, 1.3], n: 8 })
      .netz({ schatten: false }),
  );
  const fluegel = [-1, 1].map((x) => {
    const g = an(
      leib,
      new Bau()
        .kugel(0.16, 0xa9b4c4, { p: [x * 0.15, 0, -0.03], s: [1.15, 0.12, 0.72], n: 14 })
        .kugel(0.09, 0x4b5160, { p: [x * 0.33, 0, -0.07], s: [1, 0.12, 0.62], n: 10 })
        .netz(),
      [x * 0.1, 0.16, 0],
    );
    g.rotation.z = -x * 1.3;
    return { g, x };
  });
  let fliegt = false,
    t = Math.random() * 9;
  return {
    gruppe,
    flieg(ja) {
      fliegt = ja;
    },
    jeBild(dt, zeit) {
      t += dt;
      beine.visible = !fliegt;
      for (const { g, x } of fluegel) {
        const ziel = fliegt ? x * Math.sin(t * 13) * 0.65 : -x * 1.32;
        g.rotation.z += (ziel - g.rotation.z) * Math.min(1, dt * (fliegt ? 40 : 10));
      }
      leib.rotation.x = fliegt ? 0.12 : Math.max(0, Math.sin(zeit * 0.7 + t) - 0.93) * 6;
      leib.position.y = 0.16 + (fliegt ? 0 : Math.sin(t * 2) * 0.005);
    },
  };
}
