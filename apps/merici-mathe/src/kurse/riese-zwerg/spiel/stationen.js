// Zauberbogen, Hindernisse, Kirsche und Ziel. Alle Bauteile haben ihre maßgebliche Höhe 1, die Szene macht sie passend groß.
// Weg: von links (−x) nach rechts. Schräg gestellt, damit man die Vorderseiten sieht.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { BERG, masse, MAUER } from "./strecke.js";

const SCHRAEG = 0.78; // Drehung der Vorderseiten zur Kamera
const HOLZ = 0x9a6b45,
  KALK = 0xe9ddc6;

/** Zauberbogen: Öffnung für einen Wichtel der Höhe 1, davor schimmert eine Haut. → { ding, haut } */
export function baueBogen() {
  const ding = new THREE.Group(),
    b = new Bau();
  for (const s of [-1, 1]) {
    b.rolle(0.15, 0.17, 0.1, 0xcdbf9f, { p: [s * 0.6, 0.05, 0], n: 18 });
    for (let i = 0; i < 4; i++) b.rolle(0.105, 0.11, 0.2, i % 2 ? KALK : 0xf4ead6, { p: [s * 0.6, 0.2 + i * 0.205, 0], n: 18 });
    b.rolle(0.15, 0.12, 0.08, 0xcdbf9f, { p: [s * 0.6, 0.97, 0], n: 18 });
  }
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * Math.PI;
    b.kasten(0.23, 0.2, 0.22, i % 2 ? KALK : 0xf4ead6, { p: [Math.cos(a) * 0.6, 1 + Math.sin(a) * 0.6, 0], r: [0, 0, a - Math.PI / 2] });
  }
  // Schlussstein mit Kristall, Efeu an einer Seite
  b.dazu(new THREE.OctahedronGeometry(0.14), 0x8a63c9, { p: [0, 1.76, 0], s: [0.8, 1.2, 0.8], oben: 0xc7a7f2, flach: true });
  for (let i = 0; i < 9; i++)
    b.kugel(0.055, i % 2 ? 0x6fa84a : 0x4f8f45, { p: [-0.62 - Math.sin(i * 2.1) * 0.07, 0.15 + i * 0.12, 0.11], s: [1.2, 0.9, 0.6], n: 10 });
  ding.add(b.netz());
  const form = new THREE.Shape();
  form.moveTo(-0.5, 0).lineTo(-0.5, 1).absarc(0, 1, 0.5, Math.PI, 0, true).lineTo(0.5, 0);
  const haut = new THREE.Mesh(
    new THREE.ShapeGeometry(form, 20),
    new THREE.MeshBasicMaterial({ color: 0xd9c4f5, transparent: true, opacity: 0.9, side: THREE.DoubleSide, toneMapped: false }),
  );
  haut.position.z = -0.02;
  ding.add(haut);
  ding.rotation.y = SCHRAEG - Math.PI / 2;
  return { ding, haut };
}
/**
 * Hindernis quer über den Weg, die Krone in Höhe 1. meter bestimmt das Aussehen: Gartenzaun, Steinmauer, Berg mit Sattel.
 * hinten: so weit reicht es von der Kamera weg. flucht: So schräg läuft der Berg hinter dem Weg nach rechts davon (Tangens).
 */
export function baueMauer(meter, hinten = 3, flucht = 0.7) {
  const b = new Bau(),
    g = new THREE.Group(),
    vorn = masse(["mauer", String(meter)]).heran / meter;
  if (meter < 0.9) {
    // Zaun: Latten zwischen zwei Riegeln, der obere trägt
    const n = Math.max(3, Math.round((vorn + hinten) / 0.24));
    for (let i = 0; i <= n; i++) {
      const z = vorn - (i / n) * (vorn + hinten);
      b.kasten(0.05, 0.96, 0.17, i % 2 ? 0xf6ecd9 : 0xece0c8, { p: [-0.03, 0.44, z] });
      if (i % 4 === 0) b.kasten(0.11, 1.04, 0.11, 0xd8c7a6, { p: [0.05, 0.48, z] });
    }
    const mitte = (vorn - hinten) / 2;
    b.kasten(0.045, 0.09, vorn + hinten, 0xd8c7a6, { p: [0.02, 0.3, mitte] });
    b.kasten(0.17, 0.06, vorn + hinten + 0.06, 0xf6ecd9, { p: [0, 0.97, mitte] });
  } else if (meter < 30) {
    const reihen = 6,
      hoehe = 0.92 / reihen,
      ganz = vorn + hinten,
      n = Math.max(3, Math.round(ganz / 0.36)),
      l = ganz / n;
    for (let r = 0; r < reihen; r++)
      for (let i = 0; i < n + (r % 2); i++) {
        const halb = r % 2 && (i === 0 || i === n), // Läuferverband, am Ende halbe Steine
          z = vorn - (r % 2 ? (i === 0 ? l / 4 : i === n ? ganz - l / 4 : i * l) : (i + 0.5) * l),
          farbe = (r ? [0xcfc3b4, 0xc2b5a6, 0xd9cebd, 0xb9afa6] : [0xa9a28c, 0x9f9a82, 0xb1a992, 0x98937d])[(i * 5 + r * 3) % 4]; // unten bemoost
        // die unterste Reihe steckt in der Wiese, sonst schwebte die Mauer für einen Winzling davor
        const tief = r ? 0 : 0.05;
        b.kasten(0.31 + ((i + r) % 3) * 0.012, hoehe * 0.93 + tief, (halb ? l / 2 : l) * 0.95, farbe, { p: [0, hoehe * (r + 0.5) - tief / 2, z], rausch: 0.05 });
      }
    b.kasten(0.29, 0.92, ganz - 0.08, 0xa1958a, { p: [0, 0.46, (vorn - hinten) / 2] });
    for (let i = 0; i < n; i++) b.kasten(0.39, 0.08, l * 0.97, i % 2 ? 0xe2d8c8 : 0xd9cebd, { p: [0, 0.96, vorn - (i + 0.5) * l] });
    for (let i = 0; i < 7; i++) b.kugel(0.05, i % 2 ? 0x6fa84a : 0x4f8f45, { p: [-0.17, 0.98 - i * 0.075, vorn - 0.22 + Math.sin(i * 2.3) * 0.05], s: [0.6, 1, 1.2], n: 9, m: 7 });
  } else {
    // Berg: Am Weg ein Sattel genau in Höhe 1. Vor dem Weg kommt er auf die Kamera zu, dahinter weicht er nach rechts zurück.
    // So steht seine Flanke frei vor dem Himmel, und er ragt nicht ins Bild, bevor der Wichtel ankommt
    const farbe = (c, x, y) => c.set(y > 0.78 ? 0xfcfbf7 : y > 0.4 ? 0xaaa3ab : 0x938d96),
      { fuss, krone } = BERG,
      rueck = (z) => (z < 0 ? -z * flucht : 0),
      zacke = (r, h, x, z, dreh) => {
        const k = new THREE.ConeGeometry(r, h, 7, 4),
          p = k.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const f = 1 + Math.sin(p.getX(i) * 19 + p.getZ(i) * 27) * 0.09;
          p.setXYZ(i, p.getX(i) * f, p.getY(i) + h / 2, p.getZ(i) * f);
        }
        b.dazu(k, farbe, { p: [x, 0, z], r: [0, dreh, 0], flach: true, rausch: 0.06 });
      },
      // Die Flanke steigt gleichmäßig an (wie hang() in strecke.js), viele Stufen geben ihr Falten
      flanke = [-0.02, 0, 0.03, 0.08, 0.16, 0.27, 0.42, 0.6, 0.8, 1].map((y) => [fuss - (fuss - krone) * Math.max(0, y), y]),
      querschnitt = new THREE.Shape([...flanke.map(([x, y]) => [-x, y]), ...flanke.reverse()].map(([x, y]) => new THREE.Vector2(x, y))),
      tief = 0.6,
      sattel = new THREE.ExtrudeGeometry(querschnitt, { depth: vorn + tief, bevelEnabled: false, steps: 22 }),
      p = sattel.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        z = p.getZ(i) - tief,
        welle = y > 0 && y < 0.94 ? Math.abs(Math.sin(z * 23 + y * 17)) * Math.min(0.035, 0.01 + y * 0.12) * klemm01(Math.abs(z) * 6 - 0.6) : 0; // nur nach innen, am Weg bleibt sie glatt
      p.setXYZ(i, p.getX(i) - Math.sign(p.getX(i)) * welle + rueck(z), y, z);
    }
    b.dazu(sattel, farbe, { flach: true, rausch: 0.08 });
    for (let i = 0; i < 5; i++) zacke(0.5, 1.14 + ((i * 37) % 10) * 0.035, 0.12 + rueck(-(0.75 + i * 0.42)), -(0.75 + i * 0.42), i);
    zacke(0.36, 0.62, 0.06, vorn - 0.02, 2);
  }
  g.add(b.netz());
  g.rotation.y = meter < 30 ? MAUER : 0;
  return g;
}

/**
 * Tunnel mit einem Tor vorn und einem hinten, lichte Höhe genau 1. Er ist zur Kamera hin aufgeschnitten: Man sieht den ganzen Weg hindurch.
 * Unter einem Meter ein Erdhügel, darüber ein Felsen.
 */
export function baueLoch(meter) {
  const g = new THREE.Group(),
    b = new Bau(),
    fels = meter >= 1,
    L = 0.7, // halbe Länge des Gangs
    R = 1.16, // halbe Länge des Hügels dahinter
    VORN = 0.44, // Schnittfläche
    WAND = -0.46, // Rückwand des Gangs
    TIEF = 1.2,
    kuppe = (x) => (1.36 + 0.24 * Math.cos((x / R) * 1.9)) * Math.max(0, 1 - Math.abs(x / R) ** 7) ** 0.4,
    vier = (a, c, d, e) => [
      [a, c, d],
      [a, d, e],
    ],
    reihe = (von, bis, n, tu) => {
      for (let i = 0; i < n; i++) tu(von + ((bis - von) * i) / n, von + ((bis - von) * (i + 1)) / n);
    },
    gruen = (c, x, y) => c.set(0x6fa353).lerp(_hell, klemm01(y / 1.6));
  // Decke mit Erdschichten in der Schnittfläche
  const schichten = fels
    ? [[0, 0x8f847c], [0.36, 0xa89c91], [0.68, 0xb9aea1], [0.84, 0x6fa353], [1, 0x9cc75c]]
    : [[0, 0x7a5239], [0.34, 0x96694a], [0.66, 0xb08059], [0.84, 0x6fa353], [1, 0x9cc75c]];
  const D = 0.98; // Unterkante der Decke, die Tore sind eine Spur höher
  schichten.slice(0, -1).forEach(([t0, farbe], s) => {
    const t1 = schichten[s + 1][0],
      y = (x, t) => D + 0.02 + (kuppe(x) - D) * t,
      liste = [];
    reihe(-L, L, 24, (x0, x1) => liste.push(...vier([x0, y(x0, t0), VORN], [x1, y(x1, t0), VORN], [x1, y(x1, t1), VORN], [x0, y(x0, t1), VORN])));
    b.dreiecke(liste, farbe, { rausch: 0.05 });
  });
  const oben = [],
    decke = [],
    hinten = [],
    flanke = [];
  reihe(-L, L, 24, (x0, x1) => {
    oben.push(...vier([x0, kuppe(x0) + 0.02, VORN], [x1, kuppe(x1) + 0.02, VORN], [x1, kuppe(x1), WAND], [x0, kuppe(x0), WAND]));
    decke.push(...vier([x1, D + 0.02, VORN], [x0, D + 0.02, VORN], [x0, D + 0.02, WAND], [x1, D + 0.02, WAND]));
  });
  reihe(-R, R, 40, (x0, x1) => {
    if (Math.abs((x0 + x1) / 2) > L - 0.02) flanke.push(...vier([x0, 0, WAND], [x1, 0, WAND], [x1, kuppe(x1), WAND], [x0, kuppe(x0), WAND]));
    for (let k = 0; k < 9; k++) {
      const q = (i) => [WAND - TIEF * Math.sin((i / 9) * 1.5708), Math.cos((i / 9) * 1.5708)],
        [z0, h0] = q(k),
        [z1, h1] = q(k + 1);
      hinten.push(...vier([x0, kuppe(x0) * h0, z0], [x1, kuppe(x1) * h0, z0], [x1, kuppe(x1) * h1, z1], [x0, kuppe(x0) * h1, z1]));
    }
  });
  b.dreiecke(oben, gruen).dreiecke(hinten, gruen, { rausch: 0.04 }).dreiecke(flanke, gruen);
  b.dreiecke(decke, fels ? 0x6d625b : 0x563726);
  const wand = [];
  reihe(-L - 0.12, L + 0.12, 10, (x0, x1) => wand.push(...vier([x0, 0, WAND + 0.005], [x1, 0, WAND + 0.005], [x1, D + 0.03, WAND + 0.005], [x0, D + 0.03, WAND + 0.005])));
  b.dreiecke(wand, fels ? 0x877b71 : 0x6b4833, { oben: fels ? 0x6d625b : 0x54382a, rausch: 0.05 });
  for (let i = 0; i < 8; i++) b.brocken(0.045 + (i % 3) * 0.016, fels ? 0x9c9087 : 0x86634c, { p: [-0.5 + i * 0.145, 0.16 + ((i * 37) % 10) * 0.072, WAND + 0.02], s: [1.2, 0.8, 0.4] });
  for (let i = 0; i < 7; i++) b.brocken(0.04 + (i % 3) * 0.012, 0xd7cbb8, { p: [-0.42 + i * 0.14, 1.1 + ((i * 53) % 10) * 0.016, VORN], s: [1.3, 0.85, 0.4] });
  g.add(b.netz({ beidseitig: true }));
  // Tore an beiden Enden, etwas zur Kamera gedreht, damit man hinein- und hinaussieht
  for (const s of [-1, 1]) {
    const tor = new Bau(),
      a = 0.68, // halbe Breite
      form = new THREE.Shape();
    form.moveTo(-a, 0).lineTo(-a, 1.12).lineTo(-a + 0.14, 1.12).lineTo(-a + 0.14, 1.24).lineTo(a - 0.14, 1.24).lineTo(a - 0.14, 1.12).lineTo(a, 1.12).lineTo(a, 0).lineTo(0.46, 0).lineTo(0.46, 0.62);
    form.absellipse(0, 0.62, 0.46, 0.4, 0, Math.PI, false, 0).lineTo(-0.46, 0);
    tor.dazu(new THREE.ExtrudeGeometry(form, { depth: 0.16, bevelEnabled: false, curveSegments: 20 }), fels ? 0xc2b5a6 : 0xcdbfaa, { p: [0, 0, -0.08], oben: 0xe2d8c8 });
    // Steine rund um die Öffnung
    for (let i = 0; i < 11; i++) {
      const w = ((i + 0.5) / 11) * Math.PI;
      tor.kasten(0.135, 0.13, 0.2, i === 5 ? 0xf6ecd9 : i % 2 ? 0xe9ddc6 : 0xd3c6b2, { p: [Math.cos(w) * 0.525, 0.62 + Math.sin(w) * 0.465, 0], r: [0, 0, Math.atan2(Math.sin(w) * 0.46, Math.cos(w) * 0.4) - Math.PI / 2] });
    }
    for (const x of [-0.525, 0.525]) for (let i = 0; i < 4; i++) tor.kasten(0.13, 0.145, 0.2, i % 2 ? 0xe9ddc6 : 0xd3c6b2, { p: [x, 0.075 + i * 0.15, 0] });
    const m = tor.netz();
    m.position.set(s * L, 0, -0.04);
    m.rotation.y = Math.PI / 2 + s * TOR;
    g.add(m);
  }
  return g;
}
const TOR = -0.38,
  klemm01 = (x) => Math.max(0, Math.min(1, x)),
  _hell = new THREE.Color(0x9cc75c);

/** Teich mit drei Blättern, Maß 1 = passende Wichtelhöhe. blaetter: Ort je Blatt, einzeln beweglich */
export function baueTeich() {
  const g = new THREE.Group(),
    b = new Bau(),
    wasser = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: 0x5fb0bb, roughness: 0.18, metalness: 0.05 }));
  wasser.rotation.x = -Math.PI / 2;
  wasser.scale.set(1.62, 0.95, 1);
  wasser.position.y = 0.035;
  wasser.receiveShadow = true;
  g.add(wasser);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.283;
    if (Math.abs(Math.sin(a)) < 0.25) continue; // Ein- und Ausstieg frei
    b.brocken(0.1 + ((i * 7) % 5) * 0.014, i % 3 ? 0xc9bdab : 0xb7ac9d, { p: [Math.cos(a) * 1.68, 0.03, Math.sin(a) * 1.0], s: [1.2, 0.7, 1] });
  }
  for (const [x, z, h] of [
    [-1.05, -0.78, 0.85],
    [-0.92, -0.86, 1.05],
    [-1.16, -0.7, 0.7],
    [1.1, -0.74, 0.95],
    [1.22, -0.66, 0.75],
  ]) {
    b.stange([x, 0, z], [x + 0.05, h, z], 0.014, 0x5b9743);
    b.rolle(0.035, 0.035, 0.2, 0x7a4f35, { p: [x + 0.05, h, z], n: 10 });
  }
  g.add(b.netz());
  const blaetter = [-0.92, 0, 0.92].map((x, i) => {
    const p = new THREE.Group();
    p.position.set(x, 0.05, i === 1 ? -0.06 : 0.04);
    b.rolle(0.32, 0.29, 0.035, 0x4f9a55, { n: 26, oben: 0x7cbd62 });
    b.dreiecke(
      [
        [
          [0, 0.02, 0],
          [0.33, 0.02, 0.09],
          [0.33, 0.02, -0.09],
        ],
      ],
      0x5fb0bb,
      { r: [0, 2 + i, 0] },
    );
    if (i === 1)
      for (let k = 0; k < 8; k++)
        b.kugel(0.075, k % 2 ? 0xf8c9d6 : 0xfff0f3, {
          p: [0.17 + Math.cos(k * 0.785) * 0.06, 0.07, 0.17 + Math.sin(k * 0.785) * 0.06],
          s: [0.75, 1, 0.45],
          r: [0, -k * 0.785, 0.5],
          n: 8,
        });
    p.add(b.netz());
    g.add(p);
    return p;
  });
  return { ding: g, blaetter };
}

/** Kirsche: Unterkante genau in Höhe 1. → { ding, frucht, ast } */
export function baueKirsche() {
  const g = new THREE.Group(),
    b = new Bau(),
    punkte = [
      [0.3, 0, -0.32],
      [0.36, 0.45, -0.34],
      [0.3, 0.95, -0.28],
      [0.17, 1.27, -0.14],
      [0, 1.36, 0],
    ];
  for (let i = 0; i < 4; i++)
    b.stange(punkte[i], punkte[i + 1], 0.05 - i * 0.009, 0x8a6244, { r2: 0.041 - i * 0.009, n: 12 }).kugel(0.041 - i * 0.009, 0x8a6244, {
      p: punkte[i + 1],
      n: 12,
    });
  for (const [x, y, z, r] of [
    [0.22, 1.26, -0.16, 0.6],
    [0.1, 1.38, -0.06, -0.5],
    [0.38, 0.98, -0.3, -0.9],
    [0.4, 0.6, -0.33, -0.6],
    [0.02, 1.42, 0, 0.4],
  ])
    b.kugel(0.13, 0x5fa24c, { p: [x + Math.cos(r) * 0.08, y + 0.02, z], s: [1.3, 0.32, 0.65], r: [0, r, r * 0.5], n: 12, oben: 0x86b955 });
  b.brocken(0.12, 0xb7ac9d, { p: [0.42, 0.03, -0.25] });
  const ast = b.netz();
  g.add(ast);
  const frucht = new THREE.Group();
  frucht.position.set(0, 1.12, 0);
  for (const s of [-1, 1]) {
    b.stange([s * 0.1, 0.02, s * 0.03], [0, 0.24, 0], 0.012, 0x6b8f3a);
    b.kugel(0.12, 0xb3203c, { p: [s * 0.1, 0, s * 0.03], s: [1, 1, 1], oben: 0xe0465a, n: 22 });
    b.kugel(0.026, 0xffe3e3, { p: [s * 0.1 - 0.04, 0.05, s * 0.03 + 0.095], n: 8 });
  }
  frucht.add(b.netz());
  g.add(frucht);
  return { ding: g, frucht, ast };
}

/** Ziel: zwei Stangen mit Wimpeln */
export function baueZiel() {
  const g = new THREE.Group(),
    b = new Bau();
  for (const s of [-1, 1])
    b.rolle(0.035, 0.045, 1.5, HOLZ, { p: [0, 0.75, s * 0.62], n: 12 }).kugel(0.065, 0xf2c14e, { p: [0, 1.53, s * 0.62], n: 14 });
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7,
      z = -0.62 + t * 1.24,
      y = 1.46 - Math.sin(t * Math.PI) * 0.16,
      f = [0xc4374a, 0xf2c14e, 0x2f7f83][i % 3];
    b.dreiecke(
      [
        [
          [0.01, y, z - 0.085],
          [0.01, y - 0.2, z],
          [0.01, y, z + 0.085],
        ],
        [
          [-0.01, y, z + 0.085],
          [-0.01, y - 0.2, z],
          [-0.01, y, z - 0.085],
        ],
      ],
      f,
    );
  }
  g.add(b.netz({ beidseitig: false }));
  g.rotation.y = SCHRAEG;
  return g;
}

/** Fähnchen der Höhe 1, das ein winziges Hindernis zeigt */
export function baueFaehnchen() {
  const g = new THREE.Group(),
    b = new Bau();
  b.rolle(0.018, 0.022, 1, HOLZ, { p: [0, 0.5, 0], n: 12 }).kugel(0.034, 0xf2c14e, { p: [0, 1.01, 0], n: 14 });
  b.dreiecke([[[0.015, 0.97, 0], [0.015, 0.63, 0], [0.46, 0.8, 0.04]]], 0xf2c14e);
  g.add(b.netz({ beidseitig: true }));
  g.rotation.y = -0.2;
  return g;
}
