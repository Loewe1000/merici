// Der Otter und sein Boot. Blick nach +z, das Boot liegt längs der x-Achse, Wasserlinie auf y = 0.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const FELL = 0x8a5a3c,
  FELL_TIEF = 0x6b432c,
  HELL = 0xf0d9ba,
  WESTE = 0xf2a02e,
  MUETZE = 0x24506e,
  GELB = 0xf6cf62,
  DUNKEL = 0x21181a;
const an = (eltern, netz, ort = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...ort);
  if (netz) g.add(netz);
  eltern.add(g);
  return g;
};

/** Bootsrumpf: Schale aus Spanten, vorn (+x) spitz und hochgezogen */
function rumpf() {
  const N = 22,
    M = 12,
    punkt = (i, j, innen) => {
      const x = (i / N) * 2 - 1, // Heck −1, Bug 1
        spitz = x > 0 ? Math.sqrt(Math.max(0, 1 - x ** 2.6)) : Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 7)),
        b = 0.46 * spitz * (innen ? 0.88 : 1),
        rand = 0.3 + 0.17 * Math.max(0, x) ** 2 + 0.05 * Math.max(0, -x) ** 2,
        tief = (0.3 + 0.02 * (innen ? -6 : 0)) * (1 - 0.35 * Math.max(0, x) ** 3),
        w = (j / M) * Math.PI;
      return [x * 0.98 * (innen ? 0.94 : 1), rand - (rand + tief) * Math.sin(w) ** 0.7, Math.cos(w) * b];
    },
    schale = (innen) => {
      const l = [];
      for (let i = 0; i < N; i++)
        for (let j = 0; j < M; j++) {
          const a = punkt(i, j, innen),
            b = punkt(i + 1, j, innen),
            c = punkt(i + 1, j + 1, innen),
            d = punkt(i, j + 1, innen);
          l.push(
            ...(innen
              ? [
                  [a, b, c],
                  [a, c, d],
                ]
              : [
                  [a, c, b],
                  [a, d, c],
                ]),
          );
        }
      return l;
    };
  const b = new Bau();
  b.dreiecke(schale(false), (c, x, y) => c.set(y > 0.17 ? 0xfaf0dc : y > 0.08 ? 0xd8483a : 0xa8322b));
  b.dreiecke(schale(true), 0xc79a63);
  for (let i = 0; i < N; i++) for (const j of [0, M]) b.stange(punkt(i, j), punkt(i + 1, j), 0.035, 0x8a5a34, { n: 8 });
  b.kasten(0.24, 0.05, 0.78, 0xb07d48, { p: [-0.42, 0.14, 0] });
  return b.netz({ beidseitig: true });
}

/** Weiße Spur hinter dem fahrenden Boot, zwei Streifen, die sich öffnen */
function spur() {
  const form = new THREE.Shape(),
    streif = (s) => form.moveTo(0.55, s * 0.05).lineTo(-3.4, s * 0.95).lineTo(-3.1, s * 0.62).lineTo(-0.5, s * 0.12);
  streif(1);
  const netz = new THREE.Group(),
    stoff = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  for (const s of [-1, 1]) {
    const n = new THREE.Mesh(new THREE.ShapeGeometry(form), stoff);
    n.rotation.x = (s * Math.PI) / 2;
    n.position.y = 0.03;
    n.renderOrder = 6;
    netz.add(n);
  }
  netz.visible = false;
  return { netz, stoff };
}

/** { gruppe, jeBild(dt, zeit), stimmung("ruhig" | "wirbel" | "froh" | "traurig"), schau(x, y) } */
export function otterboot() {
  const gruppe = new THREE.Group(),
    boot = an(gruppe, rumpf()),
    leib = an(boot, null, [-0.12, 0.02, 0]),
    welle = spur(),
    b = new Bau();
  gruppe.add(welle.netz);
  b.kugel(0.33, FELL, { p: [0, 0.32, 0], s: [0.98, 1.25, 0.9], n: 32, m: 24 });
  b.kugel(0.345, WESTE, { p: [0, 0.36, 0], s: [1.02, 0.92, 0.95], n: 36, m: 26 });
  b.kugel(0.2, HELL, { p: [0, 0.46, 0.2], s: [0.62, 1.05, 0.66], n: 24, m: 18 });
  b.kasten(0.5, 0.05, 0.05, 0xfff3d6, { p: [0, 0.3, 0.315] });
  b.kasten(0.09, 0.08, 0.04, 0x9a5a14, { p: [0, 0.3, 0.335] });
  leib.add(b.netz());

  const arm = (seite) => {
    const a = new Bau();
    a.kugel(0.105, FELL, { p: [0, -0.15, 0], s: [0.85, 1.75, 0.85], n: 16 });
    a.kugel(0.085, FELL_TIEF, { p: [0, -0.32, 0.01], n: 14 });
    const g = an(leib, a.netz(), [seite * 0.29, 0.56, 0.06]);
    g.rotation.z = seite * 0.5;
    return g;
  };
  const armL = arm(-1),
    armR = arm(1);

  const kopf = an(leib, null, [0, 0.76, 0.03]),
    k = new Bau();
  k.kugel(0.31, FELL, { p: [0, 0.14, 0], s: [1.14, 0.93, 0.98], n: 32, m: 24 });
  // Backen und Schnauze hell, breit wie beim echten Otter
  k.kugel(0.15, HELL, { p: [-0.105, 0.035, 0.225], s: [1.15, 0.86, 0.72], n: 22 });
  k.kugel(0.15, HELL, { p: [0.105, 0.035, 0.225], s: [1.15, 0.86, 0.72], n: 22 });
  k.kugel(0.13, HELL, { p: [0, -0.05, 0.19], s: [1.2, 0.7, 0.8], n: 20 });
  k.kugel(0.066, DUNKEL, { p: [0, 0.115, 0.33], s: [1.3, 0.82, 0.7], n: 18 });
  k.kugel(0.014, 0xffffff, { p: [0.025, 0.14, 0.372], n: 8, m: 6 });
  for (const x of [-1, 1]) {
    k.kugel(0.085, FELL_TIEF, { p: [x * 0.325, 0.23, -0.03], s: [0.8, 1, 0.55], n: 16 });
    k.kugel(0.05, 0xc48a6a, { p: [x * 0.335, 0.23, 0.0], s: [0.8, 1, 0.5], n: 12 });
    for (const [dy, l] of [
      [0.03, 0.24],
      [-0.02, 0.22],
    ])
      k.stange([x * 0.17, 0.03 + dy, 0.31], [x * (0.2 + l), 0.03 + dy * 3.4, 0.27], 0.006, 0xfff6e4, { n: 5 });
  }
  kopf.add(k.netz());
  const mund = {
    froh: an(
      kopf,
      new Bau()
        .kugel(0.06, 0x7a2b2b, { s: [1.15, 0.85, 0.4], p: [0, -0.055, 0.3], n: 18 })
        .kugel(0.035, 0xe98a86, { s: [1.1, 0.6, 0.4], p: [0, -0.078, 0.316], n: 12 })
        .netz({ schatten: false }),
    ),
    ruhig: an(
      kopf,
      new Bau()
        .ring(0.045, 0.009, 0x5b3425, { p: [-0.045, 0.03, 0.334], r: [0, 0, Math.PI], bogen: Math.PI, n: 12 })
        .ring(0.045, 0.009, 0x5b3425, { p: [0.045, 0.03, 0.334], r: [0, 0, Math.PI], bogen: Math.PI, n: 12 })
        .netz({ schatten: false }),
    ),
    traurig: an(kopf, new Bau().ring(0.05, 0.01, 0x5b3425, { p: [0, -0.07, 0.31], bogen: Math.PI, n: 14 }).netz({ schatten: false })),
  };
  const muetze = an(
    kopf,
    new Bau()
      .rolle(0.215, 0.235, 0.12, MUETZE, { n: 28 })
      .kugel(0.235, MUETZE, { p: [0, 0.07, -0.01], s: [1.14, 0.42, 1.12], n: 28 })
      .ring(0.232, 0.02, GELB, { p: [0, -0.035, 0], r: [Math.PI / 2, 0, 0], n: 32 })
      .kugel(0.18, 0x173549, { p: [0, -0.045, 0.17], s: [1.05, 0.14, 0.75], r: [0.2, 0, 0], n: 22 })
      .kugel(0.034, GELB, { p: [0, 0.03, 0.225], n: 12 })
      .netz(),
    [0, 0.4, -0.02],
  );
  const augen = [-1, 1].map((x) => {
    const g = an(
      kopf,
      new Bau()
        .kugel(0.053, DUNKEL, { s: [0.95, 1.15, 0.6], n: 18 })
        .kugel(0.018, 0xffffff, { p: [0.014, 0.025, 0.026], n: 10, m: 8 })
        .kugel(0.009, 0xffffff, { p: [-0.016, -0.02, 0.028], n: 8, m: 6 })
        .netz({ schatten: false }),
      [x * 0.135, 0.205, 0.262],
    );
    g.rotation.y = x * 0.32;
    return { g, x };
  });

  let art = "ruhig",
    seit = 0,
    blinzel = 2,
    zx = 0,
    zy = 0;
  return {
    gruppe,
    boot,
    stimmung(neu) {
      if (neu !== art) seit = 0;
      art = neu;
    },
    /** Kielwasser, 0 bis 1 */
    fahrt(k) {
      welle.netz.visible = k > 0.01;
      welle.stoff.opacity = 0.6 * k;
    },
    schau(x, y) {
      zx = Math.max(-1, Math.min(1, x));
      zy = Math.max(-1, Math.min(1, y));
    },
    jeBild(dt, zeit) {
      seit += dt;
      blinzel -= dt;
      if (blinzel < -0.12) blinzel = 2 + Math.random() * 3;
      const n = Math.min(1, dt * 8),
        misch = (a, z) => a + (z - a) * n,
        froh = art === "froh",
        wirbel = art === "wirbel",
        traurig = art === "traurig",
        atem = Math.sin(zeit * 2) * 0.012;
      leib.scale.set(1 - atem, 1 + atem, 1 - atem);
      leib.position.y = 0.02 + (froh ? Math.abs(Math.sin(seit * 7)) * 0.16 : 0);
      kopf.rotation.x = misch(kopf.rotation.x, traurig ? 0.3 : -zy * 0.3);
      kopf.rotation.y = misch(kopf.rotation.y, traurig ? Math.sin(seit * 2) * 0.2 : zx * 0.6);
      kopf.rotation.z = misch(kopf.rotation.z, wirbel ? Math.sin(seit * 9) * 0.05 : 0);
      // Im Wirbel hält er die Mütze fest
      armR.rotation.z = misch(armR.rotation.z, froh ? 2.6 + Math.sin(seit * 14) * 0.25 : wirbel ? 2.75 : 0.5);
      armL.rotation.z = misch(armL.rotation.z, froh ? -2.6 - Math.sin(seit * 14) * 0.25 : wirbel ? -1.2 : -0.5);
      muetze.position.y = misch(muetze.position.y, froh ? 0.4 + Math.abs(Math.sin(seit * 7)) * 0.07 : 0.4);
      muetze.rotation.z = misch(muetze.rotation.z, wirbel ? -0.12 : 0.06);
      mund.froh.visible = froh || wirbel;
      mund.ruhig.visible = art === "ruhig";
      mund.traurig.visible = traurig;
      for (const a of augen) {
        const zu = blinzel < 0;
        a.g.scale.y = misch(a.g.scale.y, zu ? 0.12 : traurig ? 0.75 : 1);
        a.g.scale.x = misch(a.g.scale.x, wirbel ? 1.18 : 1);
      }
    },
  };
}

/** Ente zur Zierde: { gruppe, jeBild } */
export function ente() {
  const gruppe = new THREE.Group(),
    b = new Bau();
  b.kugel(0.15, 0xf7f0e2, { p: [0, 0.07, 0], s: [1.45, 0.8, 0.95], n: 20 });
  b.kugel(0.08, 0xf7f0e2, { p: [-0.2, 0.13, 0], s: [1.2, 0.7, 0.7], r: [0, 0, -0.5], n: 14 });
  b.kugel(0.095, 0x2f7a5b, { p: [0.17, 0.27, 0], n: 18 });
  b.rolle(0.06, 0.075, 0.03, 0xffffff, { p: [0.16, 0.18, 0], n: 16 });
  b.kugel(0.05, 0xf0a531, { p: [0.28, 0.255, 0], s: [1.3, 0.45, 0.9], n: 14 });
  for (const z of [-1, 1]) b.kugel(0.016, DUNKEL, { p: [0.215, 0.3, z * 0.075], n: 8, m: 6 });
  gruppe.add(b.netz());
  return gruppe;
}
