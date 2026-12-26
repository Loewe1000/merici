// Affe, Krokodil, Bananen, Wespennest. Blick nach +z.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const FELL = 0x7a4a30,
  FELL_TIEF = 0x5d3521,
  GESICHT = 0xf3cfa4,
  TUCH = 0xd2453a,
  DUNKEL = 0x20161a,
  GELB = 0xf7cb3a;
const an = (eltern, ding, ort = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...ort);
  if (ding) g.add(ding);
  eltern.add(g);
  return g;
};
const HOCH = new THREE.Vector3(0, 1, 0);

/** Banane: gebogener, zu den Enden schmaler Körper */
export function bananenstaude(n = 3) {
  const b = new Bau();
  for (let k = 0; k < n; k++) {
    const g = new THREE.TorusGeometry(0.3, 0.085, 10, 16, 1.75),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const w = Math.atan2(p.getY(i), p.getX(i)),
        t = Math.min(1, Math.max(0, w / 1.75)),
        s = 0.28 + 0.72 * Math.sin(Math.PI * (0.08 + 0.84 * t)) ** 0.55,
        [mx, my] = [Math.cos(w) * 0.3, Math.sin(w) * 0.3];
      p.setXYZ(i, mx + (p.getX(i) - mx) * s, my + (p.getY(i) - my) * s, p.getZ(i) * s);
    }
    g.computeVertexNormals();
    const dreh = [0, -0.62, 0.62][k] ?? 0;
    b.dazu(g, (c, x, y) => c.set(Math.atan2(y, x) < 0.09 ? 0x6b4a22 : Math.atan2(y, x) > 1.66 ? 0x8a9a3a : GELB), {
      p: [-0.14 + Math.sin(dreh) * 0.14, -0.3, k ? -0.05 : 0.1],
      r: [0, dreh * 1.25, -0.42],
    });
  }
  b.kugel(0.075, 0x7d8a3a, { p: [-0.02, 0.02, 0.02], s: [1, 1.3, 1] });
  return b.netz();
}

/**
 * { gruppe, jeBild(dt, zeit), haende(links, rechts) in Weltpunkten oder null
 * (dann hängen sie herab), stimmung("ruhig" | "froh" | "schreck" | "traurig"), schau(x, y), beine(k) }
 * Ursprung in der Brust, etwa 1,3 m hoch.
 */
export function affe() {
  const gruppe = new THREE.Group(),
    leib = an(gruppe, null),
    b = new Bau();
  b.kugel(0.27, FELL, { p: [0, -0.1, 0], s: [0.95, 1.2, 0.85], n: 32, m: 24 });
  b.kugel(0.2, GESICHT, { p: [0, -0.13, 0.115], s: [0.86, 1.12, 0.72], n: 24, m: 18 });
  b.ring(0.17, 0.05, TUCH, { p: [0, 0.18, 0.02], r: [Math.PI / 2 + 0.15, 0, 0], n: 28, m: 12 });
  b.dreiecke(
    [
      [
        [-0.11, 0.17, 0.2],
        [0.11, 0.17, 0.2],
        [0.02, -0.06, 0.27],
      ],
      [
        [0.11, 0.17, 0.2],
        [-0.11, 0.17, 0.2],
        [0.02, -0.06, 0.24],
      ],
    ],
    TUCH,
  );
  leib.add(b.netz());

  const kopf = an(leib, null, [0, 0.42, 0.05]),
    k = new Bau();
  k.kugel(0.29, FELL, { s: [1.04, 0.98, 0.95], n: 34, m: 26 });
  // helles Herzgesicht
  for (const x of [-1, 1]) k.kugel(0.15, GESICHT, { p: [x * 0.093, 0.055, 0.17], s: [0.95, 1.08, 0.76], n: 24, m: 18 });
  k.kugel(0.17, GESICHT, { p: [0, -0.1, 0.17], s: [1.28, 0.82, 0.95], n: 28, m: 20 });
  k.kugel(0.03, FELL_TIEF, { p: [-0.026, -0.035, 0.325], s: [0.6, 0.45, 0.4], n: 10 });
  k.kugel(0.03, FELL_TIEF, { p: [0.026, -0.035, 0.325], s: [0.6, 0.45, 0.4], n: 10 });
  for (const x of [-1, 1]) {
    k.kugel(0.115, FELL, { p: [x * 0.3, 0.02, -0.02], s: [0.95, 1.1, 0.5], n: 22 });
    k.kugel(0.078, 0xe2a27c, { p: [x * 0.312, 0.02, 0.022], s: [0.9, 1.1, 0.45], n: 18 });
  }
  for (const [x, w, h] of [
    [-0.05, 0.5, 0.13],
    [0.015, 0.05, 0.17],
    [0.07, -0.45, 0.12],
  ])
    k.dazu(new THREE.ConeGeometry(0.045, h, 10), FELL, { p: [x, 0.29 + h * 0.3, 0.03], r: [0.2, 0, w] });
  kopf.add(k.netz());
  const mund = {
    ruhig: an(
      kopf,
      new Bau()
        .ring(0.075, 0.011, FELL_TIEF, { p: [0, -0.085, 0.32], r: [-0.15, 0, Math.PI + 0.35], bogen: Math.PI - 0.7, n: 16 })
        .netz({ schatten: false }),
    ),
    froh: an(
      kopf,
      new Bau()
        .kugel(0.09, 0x7a2430, { p: [0, -0.125, 0.306], s: [1.2, 0.78, 0.46], r: [0.12, 0, 0], n: 28, m: 20 })
        .kugel(0.05, 0xee8d86, { p: [0, -0.156, 0.329], s: [1.2, 0.55, 0.42], n: 20 })
        .netz({ schatten: false }),
    ),
    schreck: an(kopf, new Bau().kugel(0.05, 0x7a2430, { p: [0, -0.135, 0.31], s: [0.9, 1.2, 0.4], n: 16 }).netz({ schatten: false })),
    traurig: an(
      kopf,
      new Bau().ring(0.06, 0.011, FELL_TIEF, { p: [0, -0.18, 0.315], r: [-0.1, 0, 0.35], bogen: Math.PI - 0.7, n: 16 }).netz({ schatten: false }),
    ),
  };
  const augen = [-1, 1].map((x) =>
    an(
      kopf,
      new Bau()
        .kugel(0.05, DUNKEL, { s: [0.9, 1.2, 0.55], n: 18 })
        .kugel(0.018, 0xffffff, { p: [0.014, 0.024, 0.022], n: 10, m: 8 })
        .kugel(0.009, 0xffffff, { p: [-0.014, -0.022, 0.024], n: 8, m: 6 })
        .netz({ schatten: false }),
      [x * 0.092, 0.062, 0.272],
    ),
  );
  const brauen = [-1, 1].map((x) =>
    an(kopf, new Bau().kugel(0.04, FELL_TIEF, { s: [1.15, 0.26, 0.4], n: 12 }).netz({ schatten: false }), [x * 0.095, 0.155, 0.268]),
  );

  const beine = [-1, 1].map((x) => {
    const g = an(leib, null, [x * 0.13, -0.3, 0.02]);
    g.add(
      new Bau()
        .kugel(0.1, FELL, { p: [0, -0.1, 0], s: [0.85, 1.5, 0.85], n: 16 })
        .kugel(0.09, GESICHT, { p: [x * 0.015, -0.25, 0.06], s: [0.8, 0.5, 1.35], n: 16 })
        .netz(),
    );
    return g;
  });
  // Schwanz mit Kringel
  const kurve = new THREE.CatmullRomCurve3(
    [
      [0, 0, 0],
      [-0.12, -0.12, -0.08],
      [-0.34, -0.1, -0.12],
      [-0.46, 0.12, -0.12],
      [-0.42, 0.34, -0.1],
      [-0.27, 0.36, -0.08],
      [-0.27, 0.24, -0.06],
    ].map((q) => new THREE.Vector3(...q)),
  );
  const schwanz = an(
    leib,
    new Bau()
      .dazu(new THREE.TubeGeometry(kurve, 34, 0.036, 9), FELL)
      .kugel(0.036, FELL, { p: [-0.27, 0.24, -0.06], n: 10 })
      .netz(),
    [-0.05, -0.3, -0.18],
  );

  // Arme: Schulter bis Hand, Länge passt sich an
  const arme = [-1, 1].map((x) => {
    const stiel = an(gruppe, new Bau().rolle(0.058, 0.074, 1, FELL, { p: [0, 0.5, 0], n: 14 }).netz()),
      hand = an(
        gruppe,
        new Bau()
          .kugel(0.085, GESICHT, { n: 16 })
          .kugel(0.04, GESICHT, { p: [x * -0.06, 0.02, 0.04], n: 10 })
          .netz(),
      ),
      schulter = an(leib, new Bau().kugel(0.079, FELL, { n: 16 }).netz(), [x * 0.21, 0.08, 0.02]);
    return { x, stiel, hand, schulter, ziel: null, jetzt: new THREE.Vector3(x * 0.36, -0.3, 0.1) };
  });

  let miene = "ruhig",
    blick = [0, 0],
    kopfruhe = [0, 0],
    blinz = 2,
    beinwinkel = 0;
  const V = new THREE.Vector3(),
    W = new THREE.Vector3();
  const f = {
    gruppe,
    leib,
    haende(l, r) {
      arme[0].ziel = l;
      arme[1].ziel = r;
    },
    stimmung(neu) {
      miene = neu;
      for (const [n, m] of Object.entries(mund)) m.visible = n === neu;
      brauen.forEach((q, i) => {
        q.rotation.z = (i ? -1 : 1) * (neu === "traurig" ? 0.5 : neu === "schreck" ? 0.3 : 0.14);
        q.position.y = neu === "schreck" ? 0.185 : neu === "froh" ? 0.17 : 0.155;
      });
    },
    schau(x, y) {
      blick = [x, y];
    },
    /** 0 = stehen, 1 = hängende, baumelnde Beine */
    beine(w) {
      beinwinkel = w;
    },
    jeBild(dt, zeit) {
      const zieh = 1 - Math.exp(-dt * 9);
      kopfruhe = kopfruhe.map((q, i) => q + (blick[i] - q) * zieh);
      kopf.rotation.set(-kopfruhe[1] * 0.5, kopfruhe[0] * 0.75, Math.sin(zeit * 1.1) * 0.03 + (miene === "traurig" ? 0.12 : 0));
      leib.scale.set(1, 1 + Math.sin(zeit * 2.4) * 0.012, 1);
      schwanz.rotation.z = Math.sin(zeit * 1.7) * 0.16;
      beine.forEach((g, i) => {
        g.rotation.x = -beinwinkel * (0.55 + Math.sin(zeit * 5 + i * 2.4) * 0.35);
        g.rotation.z = (i ? 1 : -1) * 0.12 * beinwinkel;
      });
      blinz -= dt;
      if (blinz < -0.13) blinz = 1.8 + Math.random() * 3;
      const auf = miene === "schreck" ? 1.25 : blinz < 0 ? 0.1 : miene === "froh" ? 0.95 : 1;
      for (const a of augen) a.scale.set(miene === "schreck" ? 1.15 : 1, auf, 1);
      gruppe.updateMatrixWorld();
      for (const a of arme) {
        if (a.ziel) gruppe.worldToLocal(V.set(...a.ziel));
        else V.set(a.x * 0.38, -0.3 + Math.sin(zeit * 1.6 + a.x) * 0.015, 0.1);
        a.jetzt.lerp(V, a.ziel ? 1 : 1 - Math.exp(-dt * 14));
        W.copy(a.schulter.position);
        const d = a.jetzt.clone().sub(W),
          l = d.length() || 1e-3;
        a.stiel.position.copy(W);
        a.stiel.quaternion.setFromUnitVectors(HOCH, d.divideScalar(l));
        a.stiel.scale.set(1, l, 1);
        a.hand.position.copy(a.jetzt);
      }
    },
  };
  f.stimmung("ruhig");
  return f;
}

/** Krokodil im Wasser, Schnauze nach links (−x). { gruppe, jeBild, auge(0 bis 1 offen), maul(0 bis 1) }, Wasserlinie y = 0 */
export function krokodil() {
  const gruppe = new THREE.Group(),
    leib = an(gruppe, null),
    b = new Bau(),
    GRUEN = 0x5f8f4e,
    TIEF = 0x3f6b3c,
    HELL = 0xd9d59a;
  b.kugel(0.5, GRUEN, { p: [0.95, -0.12, 0], s: [1.75, 0.72, 0.95], n: 34, m: 22 });
  for (let i = 0; i < 7; i++)
    for (const z of [-0.16, 0.16]) b.dazu(new THREE.ConeGeometry(0.075, 0.17, 6), TIEF, { p: [0.35 + i * 0.2, 0.25 - (i - 3) ** 2 * 0.012, z] });
  for (let i = 0; i < 6; i++)
    b.dazu(new THREE.ConeGeometry(0.07 - i * 0.006, 0.17, 6), TIEF, { p: [2.05 + i * 0.17, 0.02 + Math.sin(i * 0.6) * 0.05, -0.1 - i * 0.05] });
  b.kugel(0.25, GRUEN, { p: [2.3, -0.14, -0.2], s: [2.6, 0.6, 0.8], n: 22 });
  leib.add(b.netz());
  const kopf = an(leib, null, [0.2, 0.02, 0]),
    k = new Bau();
  k.kugel(0.38, GRUEN, { p: [0, 0.02, 0], s: [1.05, 0.72, 1.05], n: 30, m: 20 });
  k.kugel(0.3, GRUEN, { p: [-0.62, -0.01, 0], s: [1.9, 0.48, 0.95], n: 30, m: 20 });
  k.kugel(0.17, GRUEN, { p: [-1.08, 0.04, 0], s: [0.9, 0.68, 1.35], n: 22 });
  for (const z of [-0.09, 0.09]) k.kugel(0.03, 0x2b452b, { p: [-1.16, 0.145, z], s: [1, 0.6, 1], n: 10 });
  for (let i = 0; i < 6; i++)
    k.dazu(new THREE.ConeGeometry(0.035, 0.1, 7), 0xfffbe8, { p: [-1.05 + i * 0.15, -0.09, 0.225 + (i ? 0.03 : -0.02)], r: [Math.PI, 0, 0] });
  kopf.add(k.netz());
  const kiefer = an(kopf, new Bau().kugel(0.28, HELL, { p: [-0.6, -0.04, 0], s: [1.95, 0.32, 0.88], n: 26 }).netz(), [0, -0.12, 0]);
  const lider = [-1, 1].map((z) => {
    const h = an(kopf, null, [-0.06, 0.26, z * 0.2]);
    h.add(
      new Bau()
        .kugel(0.13, 0xfdf3c4, { n: 22 })
        .kugel(0.075, DUNKEL, { p: [-0.06, 0.01, 0.062], s: [0.6, 1.1, 0.75], n: 16 })
        .kugel(0.02, 0xffffff, { p: [-0.1, 0.045, 0.105], n: 8 })
        .netz(),
    );
    const deckel = new Bau().dazu(new THREE.SphereGeometry(0.143, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), GRUEN).netz();
    return an(h, deckel);
  });
  let auge = 0.35,
    offen = 0.35,
    zu = 3;
  return {
    gruppe,
    auge: (x) => (auge = x),
    maul: (x) => (kiefer.rotation.z = x * 0.5),
    jeBild(dt, zeit) {
      gruppe.children[0].position.y = Math.sin(zeit * 1.1) * 0.035;
      leib.rotation.z = Math.sin(zeit * 0.8) * 0.012;
      zu -= dt;
      if (zu < -0.3) zu = 2.5 + Math.random() * 4;
      const ziel = zu < 0 && auge < 0.8 ? 0 : auge;
      offen += (ziel - offen) * (1 - Math.exp(-dt * 12));
      for (const l of lider) l.rotation.set(0.35 * (1 - offen) + 0.15, 0, 0.55 - offen * 1.5);
    },
  };
}

/** Wespennest mit Wespen: { gruppe, jeBild, wild(liste von Orten, zu denen einige Wespen fliegen) } */
export function wespennest() {
  const gruppe = new THREE.Group(),
    b = new Bau();
  const farben = [0xb8956a, 0xd2b184, 0xa67f55, 0xcaa678, 0xb18a5e, 0xd8bb92, 0xa98359];
  [0.13, 0.25, 0.33, 0.36, 0.33, 0.25, 0.15].forEach((r, i) =>
    b.ring(r * 0.72, 0.105, farben[i], { p: [0, 0.36 - i * 0.12, 0], r: [Math.PI / 2, 0, 0], n: 28, m: 12 }),
  );
  b.kugel(0.3, 0xb8956a, { s: [0.95, 1.35, 0.95], n: 22 });
  b.kugel(0.09, 0x3a2617, { p: [0.03, -0.12, 0.33], s: [1, 1, 0.4], n: 16 });
  gruppe.add(b.netz());
  const wespen = Array.from({ length: 7 }, (_, i) => {
    const w = new Bau()
      .kugel(0.06, 0xf4b92a, { s: [1.5, 1, 1], n: 12 })
      .kugel(0.045, 0x2a1d18, { p: [-0.085, 0, 0], n: 10 })
      .ring(0.052, 0.014, 0x2a1d18, { p: [0.02, 0, 0], r: [0, Math.PI / 2, 0], n: 12 })
      .kugel(0.05, 0xf2f6f4, { p: [0, 0.075, 0.02], s: [0.6, 1.1, 0.3], r: [0, 0, 0.3], n: 10 })
      .netz();
    gruppe.add(w);
    return { w, a: i * 0.9, r: 0.55 + (i % 3) * 0.17, v: 1.1 + (i % 4) * 0.28, ort: null };
  });
  return {
    gruppe,
    wild(orte) {
      wespen.forEach((q, i) => (q.ort = orte.length && i % 2 ? orte[((i - 1) / 2) % orte.length] : null));
    },
    jeBild(dt, zeit) {
      for (const q of wespen) {
        const t = zeit * q.v + q.a * 2.1,
          m = q.ort ?? [0, 0, 0],
          r = q.ort ? 0.22 : q.r,
          x = m[0] + Math.cos(t) * r,
          y = m[1] + Math.sin(t * 1.3) * r * 0.7;
        q.w.rotation.y = Math.sin(t) > 0 ? 0 : Math.PI;
        q.w.position.lerp(W0.set(x, y, 0.35 + Math.sin(t) * 0.15), 1 - Math.exp(-dt * 7));
      }
    },
  };
}
const W0 = new THREE.Vector3();
