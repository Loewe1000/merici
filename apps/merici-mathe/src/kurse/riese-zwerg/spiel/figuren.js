// Die beiden Wichtel mit den zu großen Mützen. Höhe genau 1 von der Sohle bis zur Mützenspitze, Ursprung zwischen den Füßen, Blick nach +z.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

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

/** → { ding, tick(t, { gang, tempo }), miene(art), pose } */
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

  let art = "froh",
    blinzeln = 2;
  const w = {
    ding,
    innen,
    kopf,
    arme,
    beine,
    /** überschreibt die Haltung: { neig, arme, zappel, streck } */
    pose: {},
    /** "froh", "schreck", "traurig" */
    miene(neu) {
      art = neu;
    },
    /** gang: Schrittphase in Radiant, laeuft: 0 bis 1 */
    tick(t, gang, laeuft) {
      const p = w.pose,
        s = Math.sin(gang),
        z = p.zappel ? Math.sin(t * 17) : 0;
      beine[0].rotation.x = s * 0.85 * laeuft + z * 0.9;
      beine[1].rotation.x = -s * 0.85 * laeuft - z * 0.9;
      const arm = p.arme ?? 0;
      arme[0].rotation.set(-s * 0.7 * laeuft, 0, -0.18 - arm * 2.5 + (p.zappel ? z * 0.3 : 0));
      arme[1].rotation.set(s * 0.7 * laeuft, 0, 0.18 + arm * 2.5 + (p.zappel ? z * 0.3 : 0));
      const atmen = Math.sin(t * 2.1) * 0.008 * (1 - laeuft),
        streck = p.streck ?? 1;
      innen.position.y = Math.abs(Math.cos(gang)) * 0.035 * laeuft;
      innen.scale.set(1 / Math.sqrt(streck), streck + atmen, 1 / Math.sqrt(streck));
      kopf.rotation.set((p.blick ?? 0) + Math.sin(t * 1.3) * 0.02, p.schau ?? 0, s * 0.05 * laeuft);
      muetze.rotation.set(-0.05 * laeuft + Math.sin(t * 1.7) * 0.012, 0, -s * 0.07 * laeuft);
      if (t > blinzeln) blinzeln = t + 0.13 + (blinzeln < t - 0.5 ? 0 : 1.8 + ((t * 7.3) % 2.4));
      const zu = blinzeln - t < 0.13,
        gross = art === "schreck" ? 1.4 : 1;
      for (const a of augen) a.scale.set(gross, zu ? 0.12 : gross, 1);
      mund.scale.set(...(art === "schreck" ? [0.85, 1.6, 1] : art === "traurig" ? [0.8, 0.45, 1] : [1.15, 0.75, 1]));
    },
  };
  return w;
}
