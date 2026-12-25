// Tiere, Decken und der Molch, aus runden Körpern gebaut. Kopfmaß: Kopf hat Radius 1 und schaut nach +z.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const DUNKEL = 0x2a1f2e,
  WEISS = 0xffffff,
  ROSA = 0xf0a08c,
  WANGE = 0xf08a78;
/** Farbe des Fells und des Saums der Decke. 5 = Frosch aus der Kanone */
export const TIERE = [
  { fell: 0xe39a45, saum: 0xd9804a },
  { fell: 0x8a77ad, saum: 0x9a86c4 },
  { fell: 0x935f3c, saum: 0xb98a4e },
  { fell: 0x6b4c3a, saum: 0x7fa06a },
  { fell: 0xd6cdc6, saum: 0x7f9fc0 },
  { fell: 0x6db04a, saum: 0x4f9a62 },
];
const lager = new Map();
const merk = (name, baue) => {
  if (!lager.has(name)) lager.set(name, baue());
  return lager.get(name);
};

/** laune: schlaf, wach, froh, verlegen */
function augen(b, laune, { x = 0.36, y = 0.1, z = 0.84, r = 0.17 } = {}) {
  for (const v of [-1, 1]) {
    if (laune === "schlaf")
      b.ring(r * 1.05, 0.05, DUNKEL, { p: [v * x, y + 0.05, z + 0.04], r: [-0.1, v * 0.35, Math.PI], bogen: Math.PI, n: 12, m: 6 });
    else if (laune === "froh") b.ring(r * 1.05, 0.055, DUNKEL, { p: [v * x, y - 0.04, z + 0.04], r: [0, v * 0.35, 0], bogen: Math.PI, n: 12, m: 6 });
    else {
      const seite = laune === "verlegen" ? 0.07 : 0;
      b.kugel(r, DUNKEL, { p: [v * x + seite, y, z], s: [0.9, 1.1, 0.6] });
      b.kugel(r * 0.36, WEISS, { p: [v * x + seite + r * 0.3, y + r * 0.45, z + r * 0.6], n: 10, m: 8 });
    }
  }
}
function maleKopf(b, tier, laune) {
  const { fell } = TIERE[tier];
  if (tier === 0) {
    // Haselmaus
    for (const v of [-1, 1]) {
      b.kugel(0.5, 0xc97d34, { p: [v * 0.76, 0.68, -0.1], s: [1, 1, 0.42] });
      b.kugel(0.34, ROSA, { p: [v * 0.75, 0.67, 0.07], s: [1, 1, 0.35] });
    }
    b.kugel(1, fell, { s: [1.05, 0.94, 0.92], n: 20, m: 14 });
    b.kugel(0.5, 0xffe6bf, { p: [0, -0.3, 0.62], s: [1.15, 0.72, 0.75] });
    b.kugel(0.13, 0xd4606a, { p: [0, -0.12, 1.0] });
    augen(b, laune);
  } else if (tier === 1) {
    // Fledermaus
    for (const v of [-1, 1]) {
      b.kugel(0.5, fell, { p: [v * 0.66, 0.92, -0.1], r: [0, 0, -v * 0.42], s: [0.86, 1.35, 0.4] });
      b.kugel(0.34, 0xeda6ba, { p: [v * 0.65, 0.9, 0.06], r: [0, 0, -v * 0.42], s: [0.84, 1.4, 0.35] });
    }
    b.kugel(1, fell, { s: [1.06, 0.92, 0.92], n: 20, m: 14 });
    b.kugel(0.44, 0xc3b2dc, { p: [0, -0.3, 0.64], s: [1.2, 0.7, 0.7] });
    b.kugel(0.13, 0xeda6ba, { p: [0, -0.12, 0.98], s: [1.1, 0.95, 0.8] });
    for (const v of [-1, 1]) b.rolle(0.055, 0.005, 0.17, WEISS, { p: [v * 0.17, -0.5, 0.93], n: 8 });
    augen(b, laune);
  } else if (tier === 2) {
    // Bär
    for (const v of [-1, 1]) {
      b.kugel(0.36, fell, { p: [v * 0.72, 0.68, 0], s: [1, 1, 0.6] });
      b.kugel(0.21, 0xd9a878, { p: [v * 0.71, 0.67, 0.16], s: [1, 1, 0.5] });
    }
    b.kugel(1, fell, { s: [1.06, 0.95, 0.92], n: 20, m: 14 });
    b.kugel(0.46, 0xe0b588, { p: [0, -0.28, 0.66], s: [1.05, 0.78, 0.7] });
    b.kugel(0.17, DUNKEL, { p: [0, -0.1, 0.99], s: [1.25, 0.85, 0.7] });
    augen(b, laune);
  } else if (tier === 3) {
    // Igel
    for (let i = 0; i < 46; i++) {
      const t = i / 46,
        w = i * 2.399,
        h = 0.05 + t * 0.98,
        q = Math.sqrt(1 - h * h * 0.92),
        x = Math.cos(w) * q,
        z = Math.sin(w) * q;
      if (z > 0.45 && h < 0.62) continue;
      const v = new THREE.Vector3(x, h, z - 0.12);
      b.stange(v.toArray(), v.clone().multiplyScalar(1.4).toArray(), 0.17, i % 3 ? 0x5a3d2d : 0x8b6648, { r2: 0.01, n: 6 });
    }
    b.kugel(1, 0x5e4130, { s: [1.05, 0.98, 0.9], p: [0, 0.03, -0.08], n: 20, m: 14 });
    b.kugel(0.86, 0xf0cfa4, { p: [0, -0.16, 0.28], s: [1.02, 0.86, 0.78], n: 20, m: 16 });
    b.kugel(0.3, 0xf0cfa4, { p: [0, -0.22, 0.95], s: [0.9, 0.75, 0.8] });
    b.kugel(0.14, DUNKEL, { p: [0, -0.16, 1.19] });
    augen(b, laune, { y: 0.08, z: 0.86, x: 0.34 });
  } else if (tier === 4) {
    // Hase
    for (const v of [-1, 1]) {
      b.kugel(0.32, fell, { p: [v * 0.62, 1.0, -0.12], r: [0, 0, -v * 0.62], s: [0.85, 2.3, 0.55] });
      b.kugel(0.2, 0xf2b0a8, { p: [v * 0.63, 0.98, 0.06], r: [0, 0, -v * 0.62], s: [0.8, 2.5, 0.4] });
    }
    b.kugel(1, fell, { s: [1.04, 0.95, 0.92], n: 20, m: 14 });
    for (const v of [-1, 1]) b.kugel(0.3, 0xf7f2ec, { p: [v * 0.2, -0.32, 0.76], s: [1, 0.8, 0.7] });
    b.kugel(0.12, 0xe07a80, { p: [0, -0.13, 0.99], s: [1.2, 0.8, 0.8] });
    augen(b, laune);
  } else {
    // Frosch
    b.kugel(1, fell, { s: [1.16, 0.8, 0.9], n: 20, m: 14 });
    b.kugel(0.8, 0xcfe08a, { p: [0, -0.28, 0.24], s: [1.16, 0.6, 0.82], n: 20, m: 16 });
    for (const v of [-1, 1]) {
      b.kugel(0.42, fell, { p: [v * 0.52, 0.66, 0.2] });
      if (laune === "froh" || laune === "schlaf") {
        b.ring(0.2, 0.06, DUNKEL, {
          p: [v * 0.52, laune === "froh" ? 0.64 : 0.76, 0.6],
          r: [0, 0, laune === "froh" ? 0 : Math.PI],
          bogen: Math.PI,
          n: 12,
          m: 6,
        });
      } else {
        const dx = laune === "verlegen" ? 0.1 : 0;
        b.kugel(0.31, 0xfffbe8, { p: [v * 0.52, 0.7, 0.36] });
        b.kugel(0.18, DUNKEL, { p: [v * 0.52 + dx, 0.7, 0.56] });
        b.kugel(0.065, WEISS, { p: [v * 0.52 + dx + 0.06, 0.78, 0.71], n: 10, m: 8 });
      }
      if (laune === "verlegen") b.kugel(0.2, WANGE, { p: [v * 0.68, -0.02, 0.66], s: [1.2, 0.75, 0.5] });
    }
    if (laune === "verlegen") b.kugel(0.1, 0x7a3b3b, { p: [0.05, -0.14, 0.92], s: [1.1, 0.8, 0.5] });
    else b.ring(0.36, 0.05, 0x35602a, { p: [0, 0.06, 0.93], r: [0.25, 0, Math.PI + 0.35], bogen: Math.PI - 0.7, n: 14, m: 6 });
  }
  if (tier < 5 && laune !== "schlaf") for (const v of [-1, 1]) b.kugel(0.15, WANGE, { p: [v * 0.62, -0.16, 0.74], s: [1.1, 0.7, 0.5] });
  return b;
}
export const kopf = (tier, laune) => merk(`k${tier}${laune}`, () => maleKopf(new Bau(), tier, laune).netz().geometry);

/** ganzes Tier, steht bei y = 0, etwa 2,9 hoch (Kopfmaß). arme: hoch oder unten */
export const ganz = (tier, laune, arme = "unten") =>
  merk(`g${tier}${laune}${arme}`, () => {
    const b = new Bau(),
      { fell } = TIERE[tier],
      hell = [0xffe6bf, 0xc3b2dc, 0xe0b588, 0xf0cfa4, 0xf7f2ec, 0xcfe08a][tier],
      h = 0.62;
    const k = new THREE.Mesh(kopf(tier, laune));
    b.kugel(0.7, fell, { p: [0, 0.68, 0], s: [1, 1, 0.9], n: 20, m: 16 });
    b.kugel(0.5, hell, { p: [0, 0.62, 0.28], s: [1, 1.1, 0.8] });
    for (const v of [-1, 1]) {
      b.kugel(0.27, fell, { p: [v * 0.36, 0.14, 0.24], s: [1, 0.6, 1.35] });
      b.kugel(
        0.2,
        fell,
        arme === "hoch"
          ? { p: [v * 0.72, 1.42, 0.2], s: [0.8, 2, 0.8], r: [0, 0, -v * 0.35] }
          : { p: [v * 0.66, 0.78, 0.22], s: [0.8, 1.6, 0.8], r: [0, 0, v * 0.5] },
      );
    }
    if (tier === 1)
      for (const v of [-1, 1])
        for (const [x, y, q] of [
          [0.95, 1.0, 0.36],
          [1.3, 1.12, 0.3],
          [1.62, 1.3, 0.2],
        ])
          b.kugel(q, 0x6a5889, { p: [v * x, y, -0.12], s: [0.9, 1.25, 0.2], r: [0, 0, -v * 0.3] });
    const g = k.geometry.clone().translate(0, h + 1.22, 0.05);
    b.teile.push(g);
    return b.netz().geometry;
  });

/** Fallschirm aus der Decke, Öffnung bei y = 0 */
export const schirm = (tier) =>
  merk("s" + tier, () => {
    const b = new Bau(),
      g = new THREE.SphereGeometry(1.7, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
      saum = new THREE.Color(TIERE[tier].saum),
      hell = new THREE.Color(0xfff3d8);
    b.dazu(g, (c, x, y, z) => c.copy(Math.floor(((Math.atan2(z, x) / Math.PI + 1) * 5 + 0.001) % 10) % 2 ? saum : hell), {
      p: [0, 0.6, 0],
      s: [1, 0.85, 1],
    });
    for (const v of [-1, 1]) for (const z of [-0.7, 0.7]) b.stange([v * 0.7, -0.35, 0.1], [v * 1.45, 1.0, z], 0.03, 0xe8d7b0, { n: 5 });
    return b.netz({ beidseitig: true }).geometry;
  });

/** Bettdecke in der Blase (Blasenradius 1): unten rund, oben gerade, darauf steht die Zahl */
export const decke = (tier) =>
  merk("d" + tier, () => {
    const R = 0.84,
      oben = 0.34,
      w = Math.asin(oben / R),
      form = new THREE.Shape(),
      b = new Bau();
    form.absarc(0, 0, R, Math.PI - w, Math.PI * 2 + w, false);
    form.quadraticCurveTo(0, oben + 0.13, -Math.cos(w) * R, oben);
    const g = new THREE.ExtrudeGeometry(form, { depth: 0.1, bevelThickness: 0.12, bevelSize: 0.07, bevelSegments: 4, curveSegments: 28 });
    const saum = new THREE.Color(TIERE[tier].saum),
      hell = new THREE.Color(0xfff6e2);
    b.dazu(g, hell.getHex(), { p: [0, 0, 0.12] });
    // umgeschlagener Saum
    const bogen = new THREE.CatmullRomCurve3(
      [
        [-0.79, 0.35, 0.18],
        [-0.42, 0.42, 0.29],
        [0, 0.44, 0.32],
        [0.42, 0.42, 0.29],
        [0.79, 0.35, 0.18],
      ].map((p) => new THREE.Vector3(...p)),
    );
    b.dazu(new THREE.TubeGeometry(bogen, 24, 0.085, 10), saum.getHex());
    for (const v of [-1, 1]) b.kugel(0.085, saum.getHex(), { p: [v * 0.79, 0.35, 0.18], n: 10, m: 8 });
    return b.netz().geometry;
  });

/** Der Molch an der Kurbel. Gruppe mit userData { kopf, arm, schwanz, augen }, Füße bei y = 0, etwa 1,5 hoch */
export function molch(stoff) {
  const g = new THREE.Group(),
    BLAU = 0x2f8f9e,
    HELL = 0xf59a3c,
    TIEF = 0x1f6b7a,
    teil = (b, p, eltern = g) => {
      const m = b.netz();
      m.position.set(...p);
      eltern.add(m);
      return m;
    };
  const rumpf = new Bau();
  rumpf
    .kugel(0.36, BLAU, { p: [0, 0.42, 0], s: [0.95, 1.15, 0.85], n: 22, m: 16 })
    .kugel(0.29, HELL, { p: [0.02, 0.4, 0.14], s: [0.92, 1.15, 0.7], n: 18, m: 14 });
  for (const [x, y] of [
    [-0.1, 0.55],
    [0.12, 0.42],
    [-0.06, 0.28],
    [0.14, 0.6],
  ])
    rumpf.kugel(0.03, 0xc05f20, { p: [x, y, 0.335], s: [1, 1, 0.4], n: 8, m: 6 });
  for (const v of [-1, 1]) {
    rumpf.kugel(0.13, BLAU, { p: [v * 0.2, 0.08, 0.1], s: [1, 0.6, 1.5] });
    for (const k of [-1, 0, 1]) rumpf.kugel(0.045, HELL, { p: [v * 0.2 + k * 0.07, 0.04, 0.29], n: 8, m: 6 });
  }
  teil(rumpf, [0, 0, 0]);
  const schwanz = new Bau();
  for (let i = 0; i < 9; i++)
    schwanz.kugel(0.17 - i * 0.015, i % 2 ? BLAU : TIEF, { p: [-0.14 - i * 0.095, 0.14 + 0.0065 * i * i, -0.12], s: [1, 1, 0.8], n: 12, m: 10 });
  const s = teil(schwanz, [0, 0, 0]);
  const kopfG = new THREE.Group(),
    k = new Bau();
  kopfG.position.set(0.03, 0.88, 0.05);
  g.add(kopfG);
  k.kugel(0.4, BLAU, { s: [1.12, 0.84, 0.95], n: 26, m: 18 }).kugel(0.34, HELL, { p: [0, -0.1, 0.1], s: [1.12, 0.62, 0.92], n: 22, m: 14 });
  for (const v of [-1, 1])
    for (let i = 0; i < 3; i++)
      k.kugel(0.05, 0xf2674a, {
        p: [v * (0.47 + i * 0.012), 0.12 - i * 0.12, -0.1],
        s: [2.4, 0.7, 0.7],
        r: [0, 0, v * (0.5 - i * 0.45)],
        n: 10,
        m: 8,
      });
  k.ring(0.17, 0.016, 0x7c3512, { p: [0, -0.04, 0.405], r: [0.2, 0, Math.PI + 0.3], bogen: Math.PI - 0.6, n: 16, m: 6 });
  // Grubenhelm mit Lampe
  k.dazu(new THREE.SphereGeometry(0.41, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), 0xf0c03e, { p: [0, 0.08, -0.03], s: [1.1, 0.98, 1.02] });
  k.rolle(0.47, 0.49, 0.045, 0xd9a62a, { p: [0, 0.19, -0.01], s: [1, 1, 0.98], n: 28 });
  k.rolle(0.09, 0.11, 0.09, 0x6b5a48, { p: [0, 0.33, 0.37], r: [Math.PI / 2 - 0.3, 0, 0], n: 16 });
  teil(k, [0, 0, 0], kopfG);
  const licht = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff2b8 }));
  licht.position.set(0, 0.345, 0.42);
  licht.scale.z = 0.5;
  kopfG.add(licht);
  const au = new Bau(),
    zu = new Bau();
  for (const v of [-1, 1]) {
    au.kugel(0.1, WEISS, { p: [v * 0.19, 0.07, 0.31], s: [1, 1.1, 0.6] })
      .kugel(0.062, DUNKEL, { p: [v * 0.185, 0.065, 0.362], s: [1, 1.15, 0.5] })
      .kugel(0.022, WEISS, { p: [v * 0.185 + 0.024, 0.098, 0.39], n: 8, m: 6 });
    zu.ring(0.075, 0.017, DUNKEL, { p: [v * 0.19, 0.045, 0.37], bogen: Math.PI, n: 12, m: 6 });
  }
  const auf = teil(au, [0, 0, 0], kopfG),
    froh = teil(zu, [0, 0, 0], kopfG);
  froh.visible = false;
  // Arme: Schulter im Ursprung, zeigen nach +x und sind 1 lang (werden zur Kurbel gestreckt)
  const arme = [0.2, -0.02].map((z) => {
    const a = new Bau();
    a.stange([0, 0, 0], [1, 0, 0], 0.075, BLAU, { n: 10 });
    const m = teil(a, [0.16, 0.56, z]);
    const hand = teil(new Bau().kugel(0.1, HELL, { n: 12, m: 10 }), [0, 0, 0]);
    return { m, hand };
  });
  g.userData = { kopf: kopfG, schwanz: s, auf, froh, arme };
  return g;
}
