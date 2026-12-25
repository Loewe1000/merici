// Die Leute im Hotel: Gäste mit Koffer, die Eule als Liftführerin, Gespenster, der Nachtbus. Ursprung an den Füßen, Blick nach +z.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand, matt } from "../../spielwerk/welt.js";

const PUPILLE = 0x1a1420;
const rund = (b, h, t, r = 0.06) => new RoundedBoxGeometry(b, h, t, 2, r);
const teil = (bau, eltern, ort = [0, 0, 0], o) => {
  const m = bau.netz(o);
  m.position.set(...ort);
  eltern.add(m);
  return m;
};

// Fell, Bauch, Kofferfarbe, Kleidung
const ARTEN = {
  fuchs: { fell: 0xe8793a, bauch: 0xfff0dc, koffer: 0x3f7f8c, tuch: 0x2f6f73 },
  hase: { fell: 0xe9dccb, bauch: 0xfffaf0, koffer: 0xc7556a, tuch: 0xd9607a },
  baer: { fell: 0x9a6240, bauch: 0xe3bb8c, koffer: 0xd9a441, tuch: 0xe0b23c },
  katze: { fell: 0x7f8aa8, bauch: 0xeef0f6, koffer: 0x7a5aa0, tuch: 0xe58a4a },
  pinguin: { fell: 0x35456b, bauch: 0xfdfaf2, koffer: 0xd4583f, tuch: 0xd4583f },
  frosch: { fell: 0x6fb04e, bauch: 0xe6f0b4, koffer: 0x9c6a3c, tuch: 0xf0c24b },
  schwein: { fell: 0xf0a5a6, bauch: 0xf9c9c4, koffer: 0x5b7fb5, tuch: 0x5b7fb5 },
};
export const GASTARTEN = Object.keys(ARTEN);

function auge(eltern, x, y, z, r = 0.085) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const b = new Bau();
  b.kugel(r, PUPILLE, { s: [0.88, 1.15, 0.55] });
  b.kugel(r * 0.36, 0xffffff, { p: [-r * 0.28, r * 0.42, r * 0.5], n: 8, m: 6 });
  b.kugel(r * 0.17, 0xffffff, { p: [r * 0.3, -r * 0.35, r * 0.5], n: 6, m: 5 });
  teil(b, g, [0, 0, 0], { schatten: false, empfang: false });
  eltern.add(g);
  return g;
}

/** Gast oder Liftführerin („eule“). → { ding, mund, arme, augen, tick(t), miene("froh" | "traurig" | "schreck"), wink (0 bis 1) } */
export function baueGast(art) {
  const f = ARTEN[art] ?? { fell: 0x8a6748, bauch: 0xf1ddb6, tuch: 0x9c2f45 },
    ding = new THREE.Group(),
    innen = new THREE.Group(), // atmet und hüpft
    kopf = new THREE.Group();
  ding.add(innen);
  innen.add(kopf);
  const vogel = art === "pinguin" || art === "eule";

  // Rumpf und Füße
  const k = new Bau();
  k.kugel(0.5, f.fell, { p: [0, 0.6, 0], s: [0.92, 1.08, 0.8], n: 30, m: 22 });
  k.kugel(0.4, f.bauch, { p: [0, 0.57, 0.16], s: [0.82, 1, 0.68], n: 30, m: 22 });
  for (const s of [-1, 1]) k.kugel(0.17, vogel ? 0xf0a03c : f.fell, { p: [s * 0.22, 0.09, 0.12], s: [0.95, 0.55, 1.35] });
  // Halstuch
  k.ring(0.33, 0.085, f.tuch, { p: [0, 1.0, 0.02], r: [Math.PI / 2 - 0.08, 0, 0], s: [1, 0.9, 1], n: 22 });
  if (art !== "eule") k.dazu(rund(0.17, 0.36, 0.07), f.tuch, { p: [0.17, 0.82, 0.4], r: [-0.18, 0, 0.16] });
  // Schwänze
  if (art === "fuchs") {
    k.kugel(0.24, f.fell, { p: [0.5, 0.45, -0.3], s: [1.5, 0.85, 0.8], r: [0, 0, 0.55] });
    k.kugel(0.15, f.bauch, { p: [0.79, 0.65, -0.32], s: [1.2, 0.9, 0.85], r: [0, 0, 0.6] });
  }
  if (art === "katze")
    k.stange([0.35, 0.35, -0.3], [0.66, 0.62, -0.32], 0.075, f.fell)
      .stange([0.66, 0.62, -0.32], [0.63, 0.98, -0.32], 0.07, f.fell)
      .kugel(0.09, f.bauch, { p: [0.63, 1.0, -0.32] });
  if (art === "hase") k.kugel(0.15, 0xffffff, { p: [0.4, 0.4, -0.3] });
  teil(k, innen);

  // Kopf
  kopf.position.set(0, 1.42, 0.02);
  const h = new Bau(),
    K = (r, farbe, p, s, mehr) => h.kugel(r, farbe, { p, s, n: 26, m: 18, ...mehr });
  let augeY = 0.05,
    augeX = 0.2,
    augeZ = 0.475,
    mundY = -0.17,
    mundZ = 0.52,
    augeR = 0.085;
  if (art !== "eule") K(0.52, f.fell, [0, 0, 0], [1.08, 0.94, 0.94]);
  const spitz = (x, y, farbe, innenfarbe, gross = 1, neig = 0.35) => {
    for (const s of [-1, 1]) {
      h.rolle(0.02, 0.17 * gross, 0.36 * gross, farbe, { p: [s * x, y, 0], r: [0, 0, -s * neig], n: 14 });
      h.rolle(0.012, 0.1 * gross, 0.23 * gross, innenfarbe, { p: [s * x, y - 0.02, 0.09 * gross], r: [0.12, 0, -s * neig], n: 12 });
    }
  };
  const nase = (y, z, farbe = 0x3a2530, r = 0.06) => h.kugel(r, farbe, { p: [0, y, z], s: [1.3, 0.85, 0.8] });
  if (art === "fuchs") {
    spitz(0.33, 0.5, f.fell, 0x5a3528, 1.15);
    for (const s of [-1, 1]) K(0.25, f.bauch, [s * 0.21, -0.18, 0.25], [1.12, 0.68, 0.84]);
    h.rolle(0.05, 0.2, 0.3, f.bauch, { p: [0, -0.1, 0.54], r: [Math.PI / 2, 0, 0], n: 16 });
    nase(-0.07, 0.71);
    mundY = -0.26;
    mundZ = 0.5;
    augeY = 0.08;
    augeX = 0.23;
    augeZ = 0.46;
  } else if (art === "hase") {
    for (const s of [-1, 1]) {
      h.kugel(0.15, f.fell, { p: [s * 0.2, 0.74, -0.02], s: [0.8, 2.5, 0.55], r: [0, 0, -s * 0.13] });
      h.kugel(0.1, 0xf2b3b6, { p: [s * 0.2, 0.73, 0.055], s: [0.7, 2.6, 0.4], r: [0, 0, -s * 0.13] });
      K(0.15, f.bauch, [s * 0.1, -0.16, 0.43], [1, 0.82, 0.7]);
    }
    nase(-0.06, 0.55, 0xd9607a, 0.05);
    for (const s of [-1, 1]) h.dazu(rund(0.06, 0.11, 0.03, 0.01), 0xffffff, { p: [s * 0.033, -0.29, 0.5] });
    mundY = -0.2;
    mundZ = 0.545;
  } else if (art === "baer") {
    for (const s of [-1, 1]) {
      K(0.17, f.fell, [s * 0.38, 0.4, 0], [1, 1, 0.6]);
      K(0.1, f.bauch, [s * 0.38, 0.4, 0.07], [1, 1, 0.5]);
    }
    K(0.24, f.bauch, [0, -0.13, 0.36], [1.15, 0.85, 0.85]);
    nase(-0.03, 0.57, 0x3a2530, 0.075);
    mundY = -0.17;
    mundZ = 0.575;
  } else if (art === "katze") {
    spitz(0.33, 0.47, f.fell, 0xf0a9a6, 0.95, 0.4);
    for (const s of [-1, 1]) {
      K(0.14, f.bauch, [s * 0.1, -0.14, 0.43], [1.05, 0.8, 0.7]);
      for (const y of [-0.1, -0.17]) h.stange([s * 0.2, y, 0.48], [s * 0.52, y + (y + 0.13) * 1.2, 0.42], 0.011, 0xffffff);
      h.dazu(rund(0.05, 0.16, 0.04, 0.02), 0x5a6484, { p: [s * 0.11, 0.42, 0.3], r: [-0.75, 0, 0] });
    }
    h.dazu(rund(0.05, 0.2, 0.04, 0.02), 0x5a6484, { p: [0, 0.42, 0.32], r: [-0.75, 0, 0] });
    nase(-0.05, 0.54, 0xe0837f, 0.045);
    mundY = -0.13;
    mundZ = 0.565;
    augeY = 0.09;
  } else if (art === "pinguin") {
    for (const s of [-1, 1]) K(0.27, f.bauch, [s * 0.17, 0.02, 0.27], [0.95, 1.1, 0.85]);
    K(0.25, f.bauch, [0, -0.2, 0.28], [1.3, 0.8, 0.85]);
    h.rolle(0.02, 0.12, 0.24, 0xf0a03c, { p: [0, -0.07, 0.58], r: [Math.PI / 2, 0, 0], s: [1.25, 1, 0.8], n: 14 });
    augeZ = 0.5;
    augeY = 0.08;
    augeX = 0.19;
    mundY = -0.24;
    mundZ = 0.5;
  } else if (art === "frosch") {
    for (const s of [-1, 1]) {
      K(0.2, f.fell, [s * 0.27, 0.42, 0.1], [1, 1, 0.95]);
      K(0.155, 0xfffdf2, [s * 0.27, 0.45, 0.19], [1, 1, 0.75]);
    }
    K(0.4, f.bauch, [0, -0.2, 0.2], [1.12, 0.62, 0.8]);
    augeY = 0.46;
    augeX = 0.27;
    augeZ = 0.3;
    mundY = -0.09;
    mundZ = 0.52;
  } else if (art === "schwein") {
    spitz(0.32, 0.43, f.fell, 0xd97f86, 0.85, 0.7);
    h.rolle(0.17, 0.18, 0.16, 0xe48a92, { p: [0, -0.03, 0.51], r: [Math.PI / 2, 0, 0], s: [1.15, 1, 0.88], n: 22 });
    for (const s of [-1, 1]) h.kugel(0.035, 0x8d4552, { p: [s * 0.075, -0.03, 0.595], s: [0.8, 1.3, 0.5] });
    mundY = -0.25;
    mundZ = 0.47;
    augeY = 0.12;
    augeX = 0.24;
  } else if (art === "eule") {
    K(0.52, f.fell, [0, 0, 0], [1.1, 0.92, 0.9]);
    for (const s of [-1, 1]) {
      h.rolle(0.01, 0.12, 0.26, f.fell, { p: [s * 0.4, 0.4, 0.05], r: [0, 0, -s * 0.6], n: 10 });
      K(0.24, 0xfff3d6, [s * 0.2, 0.0, 0.34], [1, 1.05, 0.55]);
    }
    h.rolle(0.01, 0.075, 0.18, 0xf0a03c, { p: [0, -0.12, 0.54], r: [2.5, 0, 0], n: 10 });
    // Pagenkappe
    h.rolle(0.27, 0.29, 0.22, 0x9c2f45, { p: [0, 0.53, 0], n: 24 })
      .rolle(0.3, 0.3, 0.05, 0xd9a441, { p: [0, 0.44, 0], n: 24 })
      .kugel(0.05, 0xd9a441, { p: [0, 0.66, 0] });
    augeZ = 0.47;
    augeY = 0.02;
    augeR = 0.105;
    mundY = -9;
  }
  if (art !== "frosch" && art !== "eule")
    for (const s of [-1, 1]) h.kugel(0.085, 0xf08d84, { p: [s * 0.36, -0.13, art === "fuchs" ? 0.42 : 0.36], s: [1.1, 0.7, 0.4], n: 12, m: 8 });
  teil(h, kopf);
  const augen = [-1, 1].map((s) => auge(kopf, s * augeX, augeY, augeZ, augeR));
  const mund = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.017, 6, 12, Math.PI), matt(0x4a2a2e, 0.7));
  mund.position.set(0, mundY, mundZ);
  mund.rotation.z = Math.PI;
  kopf.add(mund);

  // Arme, am Anfasser drehbar. Links hängt der Koffer.
  const arme = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.4, 0.88, 0.08);
    const b = new Bau();
    if (vogel) b.kugel(0.13, f.fell, { p: [s * 0.03, -0.22, 0], s: [0.65, 2.1, 1.1] });
    else
      b.stange([0, 0, 0], [s * 0.05, -0.32, 0.04], 0.105, f.fell, { n: 12 })
        .kugel(0.105, f.fell)
        .kugel(0.125, f.fell, { p: [s * 0.05, -0.34, 0.04] });
    teil(b, a);
    innen.add(a);
    return a;
  });
  if (f.koffer) {
    const b = new Bau();
    b.dazu(rund(0.52, 0.38, 0.2, 0.06), f.koffer, { p: [0, -0.28, 0] });
    for (const s of [-1, 1]) b.dazu(rund(0.06, 0.4, 0.22, 0.02), 0x5a3a28, { p: [s * 0.14, -0.28, 0] });
    b.ring(0.08, 0.022, 0x5a3a28, { p: [0, -0.08, 0], bogen: Math.PI, n: 12 }).dazu(rund(0.08, 0.05, 0.03, 0.01), 0xe9c46a, { p: [0, -0.14, 0.11] });
    teil(b, arme[0], [-0.09, -0.36, 0.14]);
  }

  let m = "froh";
  const phase = Math.random() * 7;
  const gast = {
    art,
    ding,
    innen,
    kopf,
    arme,
    augen,
    mund,
    wink: 0,
    miene(neu) {
      m = neu;
      const traurig = m === "traurig";
      mund.rotation.z = traurig ? 0 : Math.PI;
      mund.position.y = mundY - (traurig ? 0.06 : 0);
      mund.scale.set(1, 1, 1);
      if (m === "schreck") mund.scale.set(0.8, 1.4, 1);
      kopf.rotation.x = traurig ? 0.16 : 0;
    },
    tick(t) {
      const a = Math.sin(t * 2.1 + phase);
      innen.scale.set(1 - a * 0.008, 1 + a * 0.014, 1);
      const zu = (t + phase) % 4.6 < 0.13 ? 0.12 : 1;
      for (const g of augen) g.scale.y = m === "schreck" ? 1.35 : zu;
      // winken: rechter Arm hoch, wippt
      arme[1].rotation.z = gast.wink * (2.5 + 0.32 * Math.sin(t * 9 + phase)) + (1 - gast.wink) * (0.12 + 0.03 * a);
      arme[0].rotation.z = -0.12 - 0.03 * a - (m === "schreck" ? 1.6 : 0);
      if (m === "schreck") arme[1].rotation.z = 2.4 + 0.2 * Math.sin(t * 30);
      kopf.rotation.z = 0.05 * Math.sin(t * 0.9 + phase) + gast.wink * 0.08 * Math.sin(t * 4.5 + phase);
    },
  };
  return gast;
}

/** Gespenst, schwebt und wabert. buh (0 bis 1): groß, Arme hoch, Mund auf */
export function baueGeist() {
  const ding = new THREE.Group(),
    innen = new THREE.Group();
  ding.add(innen);
  const form = [
      [0, 1.62],
      [0.21, 1.585],
      [0.38, 1.47],
      [0.485, 1.29],
      [0.525, 1.06],
      [0.535, 0.8],
      [0.565, 0.5],
      [0.63, 0.22],
    ].map((p) => new THREE.Vector2(...p)),
    g = new THREE.LatheGeometry(
      new THREE.SplineCurve(form).getPoints(24).map((q) => new THREE.Vector2(Math.max(0.001, q.x), q.y)),
      56,
    ),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      w = Math.atan2(p.getZ(i), p.getX(i)),
      k = Math.max(0, 1 - y / 1.1); // Saum in Wellen
    p.setXYZ(i, p.getX(i) * (1 + 0.1 * k * Math.sin(w * 7)), y - 0.12 * k * Math.cos(w * 7), p.getZ(i) * (1 + 0.1 * k * Math.sin(w * 7)));
  }
  g.computeVertexNormals();
  const stoff = new THREE.MeshStandardMaterial({
      color: 0xdff3ee,
      roughness: 0.65,
      emissive: 0x5fb6b0,
      emissiveIntensity: 0.32,
      side: THREE.DoubleSide,
    }),
    laken = new THREE.Mesh(g, stoff);
  laken.castShadow = true;
  innen.add(laken);
  const augen = [-1, 1].map((s) => auge(innen, s * 0.18, 1.14, 0.475, 0.1)),
    mund = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), matt(PUPILLE, 0.6));
  mund.position.set(0, 0.9, 0.5);
  innen.add(mund);
  const wangen = new Bau();
  for (const s of [-1, 1]) wangen.kugel(0.075, 0xf3a9b4, { p: [s * 0.32, 0.97, 0.41], s: [1.1, 0.65, 0.4] });
  teil(wangen, innen, [0, 0, 0], { schatten: false });
  const arme = [-1, 1].map((s) => {
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), stoff);
    a.scale.set(1.5, 0.85, 0.85);
    a.position.set(s * 0.6, 0.86, 0.14);
    a.castShadow = true;
    innen.add(a);
    return a;
  });
  const phase = Math.random() * 7;
  const geist = {
    ding,
    innen,
    buh: 0,
    tick(t) {
      const b = geist.buh;
      innen.position.y = 0.14 + 0.08 * Math.sin(t * 1.7 + phase) + b * 0.15;
      innen.rotation.z = 0.05 * Math.sin(t * 1.1 + phase);
      innen.scale.setScalar(1 + 0.28 * b);
      mund.scale.set(0.75 + 0.7 * b, 0.55 + 1.5 * b, 0.45);
      arme.forEach((a, i) => {
        const s = i ? 1 : -1;
        a.position.y = 0.86 + 0.05 * Math.sin(t * 2.3 + phase + i) + 0.45 * b;
        a.rotation.z = s * (0.35 + 0.8 * b);
      });
      const zu = (t + phase) % 5.2 < 0.14 ? 0.12 : 1;
      for (const a of augen) (a.scale.setScalar(1 + 0.25 * b), (a.scale.y *= zu));
    },
  };
  return geist;
}

/** Offener Doppeldecker, steht rechts neben dem Hotel. platz(i) → Sitz auf dem Oberdeck */
export function baueBus() {
  const ding = new THREE.Group(),
    b = new Bau(),
    ROT = 0xa8374b,
    HELL = 0xf6e6c6,
    DUNKEL = 0x2a2036;
  b.dazu(rund(5, 1.62, 1.7, 0.22), ROT, { p: [0, 1.12, 0] });
  b.dazu(rund(5.04, 0.16, 1.74, 0.06), HELL, { p: [0, 0.86, 0] });
  // Oberdeck: Brüstung rundum, vorn niedriger, damit man die Gäste sieht
  b.dazu(rund(5, 0.34, 0.12, 0.05), ROT, { p: [0, 2.02, 0.79] }).dazu(rund(5, 0.62, 0.12, 0.05), ROT, { p: [0, 2.16, -0.79] });
  b.dazu(rund(0.12, 0.62, 1.7, 0.05), ROT, { p: [-2.44, 2.16, 0] }).dazu(rund(0.12, 0.62, 1.7, 0.05), ROT, { p: [2.44, 2.16, 0] });
  b.dazu(rund(5.04, 0.07, 0.16, 0.03), HELL, { p: [0, 2.2, 0.79] });
  for (let i = 0; i < 6; i++) b.dazu(rund(0.5, 0.5, 0.14, 0.05), 0x4a5f8c, { p: [-1.98 + i * 0.79, 2.12, -0.55] });
  for (const x of [-1.55, 1.55]) {
    b.rolle(0.46, 0.46, 0.2, DUNKEL, { p: [x, 0.42, 0.78], r: [Math.PI / 2, 0, 0], n: 28 });
    b.rolle(0.22, 0.22, 0.24, 0xcbbfa8, { p: [x, 0.42, 0.79], r: [Math.PI / 2, 0, 0], n: 20 });
    b.rolle(0.4, 0.4, 1.4, DUNKEL, { p: [x, 0.4, -0.1], r: [Math.PI / 2, 0, 0], n: 20 });
  }
  b.dazu(rund(0.16, 0.2, 1.5, 0.05), HELL, { p: [2.5, 0.42, 0] });
  teil(b, ding);
  const licht = new THREE.MeshBasicMaterial({ color: 0xffd98a }),
    fenster = [];
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(rund(0.68, 0.5, 0.05, 0.04), licht);
    f.position.set(-1.88 + i * 0.8, 1.36, 0.85);
    ding.add(f);
    fenster.push(f);
  }
  const front = new THREE.Mesh(rund(0.05, 0.7, 1.3, 0.02), licht);
  front.position.set(2.5, 1.36, 0);
  const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
  lampe.position.set(2.5, 0.68, 0.55);
  const schild = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.48),
    new THREE.MeshBasicMaterial({
      map: leinwand(256, 88, (g) => {
        g.fillStyle = "#1d2447";
        g.fillRect(0, 0, 256, 88);
        g.fillStyle = "#ffd98a";
        g.font = '700 52px "Jost"';
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("Nachtbus", 128, 47);
      }),
    }),
  );
  schild.position.set(0, 0.6, 0.875);
  ding.add(front, lampe, schild);
  return { ding, platz: (i) => [-1.95 + (i % 6) * 0.79, 1.72, 0.05] };
}

/** Goldener Koffer: Preis für eine richtig vorhergesagte Fahrt */
export function baueGoldkoffer() {
  const g = new THREE.Group(),
    gold = matt(0xf0b93a, 0.28, { metalness: 0.75, emissive: 0x6b4300, emissiveIntensity: 0.5 }),
    dunkel = matt(0x8a5a1c, 0.5);
  const k = new THREE.Mesh(rund(0.62, 0.46, 0.26, 0.08), gold);
  k.position.y = 0.23;
  g.add(k);
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(rund(0.07, 0.48, 0.28, 0.02), dunkel);
    r.position.set(s * 0.17, 0.23, 0);
    g.add(r);
  }
  const griff = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 8, 16, Math.PI), dunkel);
  griff.position.y = 0.46;
  g.add(griff);
  g.traverse((x) => x.isMesh && (x.castShadow = true));
  return g;
}
