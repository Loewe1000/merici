// Die beiden Wichtel mit den zu großen Mützen. Höhe genau 1 von der Sohle bis zur Mützenspitze, Ursprung zwischen den Füßen, Blick nach +z.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { armLang } from "./film.js";

const ARTEN = [
  { muetze: 0xc4374a, tief: 0x9c2438, band: 0xf2c14e, jacke: 0x2f7f83, saum: 0xf2c14e, hose: 0x4b4a6b, stiefel: 0x6b3f2a, bart: 0xfff6e6 },
  { muetze: 0x4d62b0, tief: 0x37488c, band: 0xf6d7dd, jacke: 0xe08a3c, saum: 0xfff1d6, hose: 0x6a4a5c, stiefel: 0x4a3a44, zopf: 0xd9803a },
];
const HAUT = 0xf3b993,
  WANGE = 0xee9a86,
  PUPILLE = 0x231a26;

/** Drehkörper aus [Radius, Höhe]-Paaren, danach verschoben mit biege(t) → [x, z] */
function drehkoerper(profil, biege, n = 28) {
  const kurve = new THREE.SplineCurve(profil.map(([r, y]) => new THREE.Vector2(r, y)))
      .getPoints(26)
      .map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)),
    g = new THREE.LatheGeometry(kurve, n);
  if (biege) {
    const p = g.attributes.position,
      y0 = profil[0][1],
      h = profil.at(-1)[1] - y0;
    for (let i = 0; i < p.count; i++) {
      const [x, z] = biege(Math.max(0, (p.getY(i) - y0) / h));
      p.setXYZ(i, p.getX(i) + x, p.getY(i), p.getZ(i) + z);
    }
    g.computeVertexNormals();
  }
  return g;
}
const teil = (bau, eltern, ort = [0, 0, 0]) => {
  const m = bau.netz();
  m.position.set(...ort);
  eltern.add(m);
  return m;
};

/** → { ding, tick(t, haltung) } */
export function baueWichtel(nr = 0) {
  const f = ARTEN[nr],
    ding = new THREE.Group(),
    innen = new THREE.Group(),
    kopf = new THREE.Group(),
    muetze = new THREE.Group();
  ding.add(innen);
  innen.add(kopf);
  const b = new Bau();

  // Jacke, unten weit, mit Saum, Gürtel und Knöpfen
  b.dazu(
    drehkoerper([
      [0, 0.115],
      [0.15, 0.115],
      [0.163, 0.15],
      [0.15, 0.235],
      [0.118, 0.33],
      [0.08, 0.38],
    ]),
    f.jacke,
    { s: [1, 1, 0.9] },
  );
  b.ring(0.157, 0.013, f.saum, { p: [0, 0.128, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.9, 1], n: 36 });
  b.ring(0.147, 0.017, 0x5a3626, { p: [0, 0.232, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.92, 1], n: 36 });
  b.kasten(0.05, 0.044, 0.02, 0xf2c14e, { p: [0, 0.232, 0.147] });
  teil(b, innen);

  // Beine mit dicken Stiefeln
  const beine = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.066, 0.17, 0);
    b.rolle(0.046, 0.042, 0.12, f.hose, { p: [0, -0.06, 0], n: 14 });
    b.kugel(0.058, f.stiefel, { p: [0, -0.128, 0.022], s: [0.95, 0.72, 1.45], n: 18 });
    b.rolle(0.05, 0.05, 0.03, f.stiefel, { p: [0, -0.095, 0], n: 16 });
    teil(b, g);
    innen.add(g);
    return g;
  });
  // Arme mit Fäustlingen
  const arme = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.108, 0.335, 0.005);
    b.stange([0, 0, 0], [s * 0.028, -0.115, 0.012], 0.034, f.jacke, { r2: 0.04, n: 14 });
    b.kugel(0.034, f.jacke, { n: 14 });
    b.rolle(0.043, 0.043, 0.018, f.saum, { p: [s * 0.028, -0.112, 0.012], n: 16 });
    b.kugel(0.04, HAUT, { p: [s * 0.03, -0.145, 0.016], n: 16 });
    b.kugel(0.018, HAUT, { p: [s * 0.004, -0.138, 0.038], n: 10 });
    teil(b, g);
    innen.add(g);
    return g;
  });

  // Kopf: große Nase, Wangen, Ohren
  kopf.position.set(0, 0.36, 0.01);
  b.kugel(0.128, HAUT, { p: [0, 0.085, 0], s: [1.06, 0.95, 0.96], n: 30, m: 22 });
  for (const s of [-1, 1]) {
    b.kugel(0.036, HAUT, { p: [s * 0.138, 0.08, -0.01], s: [0.7, 1.2, 0.55], r: [0, 0, -s * 0.5], n: 14 });
    b.kugel(0.03, WANGE, { p: [s * 0.078, 0.052, 0.094], s: [1, 0.75, 0.45], n: 14 });
  }
  b.kugel(0.037, WANGE, { p: [0, 0.076, 0.134], s: [1.1, 0.95, 0.95], n: 18 });
  if (f.bart) {
    // Bart aus weichen Büscheln
    b.kugel(0.1, f.bart, { p: [0, -0.02, 0.066], s: [1.12, 0.92, 0.62], n: 22 });
    b.kugel(0.07, f.bart, { p: [0, -0.1, 0.092], s: [0.95, 1.05, 0.62], n: 18 });
    b.kugel(0.034, f.bart, { p: [0, -0.165, 0.1], s: [0.85, 1.2, 0.65], n: 14 });
    for (const s of [-1, 1]) {
      b.kugel(0.058, f.bart, { p: [s * 0.094, 0.0, 0.038], s: [0.85, 1.15, 0.8], n: 16 });
      b.kugel(0.036, f.bart, { p: [s * 0.036, 0.042, 0.118], s: [1.3, 0.62, 0.72], r: [0, 0, -s * 0.35], n: 14 });
    }
  } else {
    for (const s of [-1, 1]) {
      // Zöpfe
      for (let i = 0; i < 4; i++)
        b.kugel(0.037 - i * 0.003, f.zopf, { p: [s * (0.13 + i * 0.012), 0.012 - i * 0.05, 0.03 + i * 0.008], s: [1, 0.86, 1], n: 14 });
      b.ring(0.024, 0.011, f.band, { p: [s * 0.168, -0.165, 0.052], r: [Math.PI / 2, 0, 0], n: 14 });
      b.kugel(0.03, f.zopf, { p: [s * 0.172, -0.195, 0.054], s: [0.8, 1.1, 0.8], n: 12 });
      b.kugel(0.05, f.zopf, { p: [s * 0.075, 0.137, 0.085], s: [1.35, 0.6, 0.7], r: [0, 0, s * 0.35], n: 16 });
    }
  }
  teil(b, kopf);

  // Augen und Mund liegen einzeln, sie bewegen sich
  const augen = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.052, 0.104, 0.112);
    b.kugel(0.0195, PUPILLE, { s: [0.88, 1.2, 0.6], n: 14 });
    b.kugel(0.0072, 0xffffff, { p: [-0.005, 0.0085, 0.0105], n: 8 });
    b.kugel(0.0036, 0xffffff, { p: [0.006, -0.008, 0.0105], n: 6 });
    teil(b, g);
    kopf.add(g);
    return g;
  });
  const mund = new THREE.Group();
  mund.position.set(0, 0.018, 0.123);
  b.kugel(0.021, 0x7a2f35, { s: [1.2, 0.8, 0.5], n: 14 });
  teil(b, mund);
  kopf.add(mund);

  // Mütze: viel zu weit, sitzt tief in der Stirn, die Spitze lehnt sich nach hinten
  muetze.position.set(0, 0.135, -0.004);
  const lehne = (t) => [0.055 * Math.sin(t * 2.6) * t, -0.085 * t * t - 0.03 * Math.sin(t * 6) * t];
  b.dazu(
    drehkoerper(
      [
        [0.158, 0],
        [0.17, 0.03],
        [0.15, 0.1],
        [0.118, 0.19],
        [0.084, 0.28],
        [0.054, 0.37],
        [0.026, 0.448],
        [0, 0.462],
      ],
      lehne,
    ),
    f.tief,
    { oben: f.muetze },
  );
  b.ring(0.163, 0.022, f.band, { p: [0, 0.018, 0], r: [Math.PI / 2, 0, 0], n: 40, m: 12 });
  const [sx, sz] = lehne(1);
  b.kugel(0.028, f.band, { p: [sx, 0.476, sz], n: 16 });
  teil(b, muetze);
  kopf.add(muetze);

  let blinzeln = 2;
  ding.rotation.order = "YXZ"; // erst neigen, dann drehen
  return {
    ding,
    /** Haltung p aus dem Film (film.js, HALTUNG) einnehmen. t: laufende Zeit für Atmen und Blinzeln */
    tick(t, p) {
      const l = p.lauf,
        phase = Math.sin(p.gang),
        z = p.zappel ? Math.sin(t * 17) * p.zappel : 0;
      ding.position.set(p.x, p.y, p.z);
      ding.scale.setScalar(p.h);
      ding.rotation.set(0, p.ry, p.roll);
      innen.rotation.x = p.neig + 0.1 * l;
      // Ein Bein steht und dreht sich gegen den Boden, das andere schwingt angehoben nach vorn
      beine.forEach((bein, k) => {
        const s = k ? -1 : 1,
          schwung = Math.max(0, -s * Math.cos(p.gang)) * l,
          hoch = Math.max(0, s * p.bein);
        bein.rotation.x = s * phase * 0.94 * l + s * z * 0.9 - hoch * 1.5 - p.knie * 0.8;
        bein.position.y = 0.17 + schwung * 0.035 + p.knie * 0.06 + hoch * 0.03;
        bein.position.z = p.knie * 0.03 + hoch * 0.05;
      });
      arme.forEach((arm, k) => {
        const s = k ? 1 : -1;
        arm.rotation.set(s * phase * 0.8 * l * (1 - p.arme) - p.vor * 1.1 * (1 - p.arme * 0.6), 0, s * (0.18 + p.arme * 2.5) + z * 0.3);
        arm.scale.y = armLang(p.arme);
      });
      const atmen = Math.sin(t * 2.1) * 0.008 * (1 - l) * (p.streck === 1 ? 1 : 0),
        breit = 1 / Math.sqrt(p.streck);
      innen.position.y = Math.abs(phase) * 0.045 * l; // beim Laufen zwischen den Schritten in der Luft
      innen.scale.set(breit, p.streck + atmen, breit);
      kopf.rotation.set(p.blick - p.neig * 0.5 + Math.sin(t * 1.3) * 0.02 * (1 - l), p.schau, phase * 0.04 * l);
      muetze.rotation.set(-0.05 * l + Math.sin(t * 1.7) * 0.012 - p.neig * 0.25, 0, -phase * 0.06 * l);
      if (t > blinzeln) blinzeln = t + 0.13 + (blinzeln < t - 0.5 ? 0 : 1.8 + ((t * 7.3) % 2.4));
      const gross = 1 + 0.4 * p.schreck;
      for (const a of augen) a.scale.set(gross, blinzeln - t < 0.13 ? 0.12 : gross, 1);
      const misch = (froh, schreck, traurig) => froh + (schreck - froh) * p.schreck + (traurig - froh) * p.traurig * (1 - p.schreck);
      mund.scale.set(misch(1.15, 0.85, 0.8), misch(0.75, 1.6, 0.45), 1);
    },
  };
}
