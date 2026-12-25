// Zauberbogen, Hindernisse, Kirsche und Ziel. Alle Bauteile haben ihre maßgebliche Höhe 1, die Szene macht sie passend groß.
// Weg: von links (−x) nach rechts. Schräg gestellt, damit man die Vorderseiten sieht.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

export const SCHRAEG = 0.78; // Drehung der Vorderseiten zur Kamera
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
/** leere Lücke: zwei Sockel und ein Kreis im Gras */
export function baueLuecke() {
  const g = new THREE.Group(),
    b = new Bau();
  for (const s of [-1, 1])
    b.rolle(0.15, 0.17, 0.1, 0xcdbf9f, { p: [s * 0.6, 0.05, 0], n: 18 }).rolle(0.11, 0.11, 0.05, 0xf4ead6, { p: [s * 0.6, 0.12, 0], n: 18 });
  g.add(b.netz());
  const kreis = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.44, 40),
    new THREE.MeshBasicMaterial({ color: 0x8a63c9, transparent: true, opacity: 0.9, toneMapped: false }),
  );
  kreis.rotation.x = -Math.PI / 2;
  kreis.position.y = 0.02;
  g.add(kreis);
  g.rotation.y = SCHRAEG - Math.PI / 2;
  return { ding: g, kreis };
}

/** Mauer der Höhe 1. meter bestimmt das Aussehen: Zaun, Burgmauer, Felswand */
export function baueMauer(meter, breit = 3.2) {
  const b = new Bau(),
    g = new THREE.Group(),
    von = -breit * 0.74,
    bis = breit * 0.26;
  if (meter < 0.9) {
    const n = Math.round(breit / 0.27);
    for (let i = 0; i <= n; i++) {
      const z = von + (i / n) * breit,
        h = 0.8 + (i % 2) * 0.03;
      b.kasten(0.07, h, 0.19, i % 2 ? 0xf6ecd9 : 0xece0c8, { p: [0, h / 2, z] });
      b.rolle(0.002, 0.135, 1 - h, i % 2 ? 0xf6ecd9 : 0xece0c8, { p: [0, h + (1 - h) / 2, z], n: 4, r: [0, Math.PI / 4, 0], s: [0.38, 1, 1] });
    }
    for (const y of [0.25, 0.62]) b.kasten(0.05, 0.08, breit, 0xd8c7a6, { p: [0.05, y, (von + bis) / 2] });
  } else if (meter < 30) {
    const reihen = 6,
      hoehe = 0.8 / reihen;
    for (let r = 0; r < reihen; r++) {
      const n = Math.round(breit / 0.34);
      for (let i = 0; i < n; i++) {
        const z = von + ((i + (r % 2 ? 0.75 : 0.25)) / n) * breit;
        if (z > bis + 0.05) continue;
        const farbe = [0xcfc3b4, 0xc2b5a6, 0xd9cebd, 0xb9afa6][(i * 5 + r * 3) % 4];
        b.kasten(0.3 + ((i + r) % 3) * 0.012, hoehe * 0.93, (breit / n) * 0.95, farbe, { p: [0, hoehe * (r + 0.5), z], rausch: 0.05 });
      }
    }
    b.kasten(0.27, 0.8, breit * 0.99, 0xa79b8e, { p: [0, 0.4, (von + bis) / 2] });
    b.kasten(0.38, 0.05, breit * 1.01, 0xddd2c1, { p: [0, 0.82, (von + bis) / 2] });
    const n = Math.round(breit / 0.36);
    for (let i = 0; i < n; i += 1)
      b.kasten(0.3, 0.16, (breit / n) * 0.58, i % 2 ? 0xcfc3b4 : 0xd9cebd, { p: [0, 0.92, von + ((i + 0.5) / n) * breit] });
  } else {
    const n = Math.round(breit / 0.42);
    for (let i = 0; i < n; i++) {
      const z = von + ((i + 0.5) / n) * breit,
        mitte = Math.abs(z) < 0.3,
        h = mitte ? 1 : 0.82 + ((i * 37) % 10) * 0.017;
      b.dazu(new THREE.ConeGeometry(0.36, h, 7, 1), (c, x, y) => c.set(y > h * 0.2 ? 0xfcfbf7 : y > -h * 0.1 ? 0xaaa3ab : 0x938d96), {
        p: [((i * 13) % 5) * 0.02, h / 2, z],
        r: [0, i, 0],
        flach: true,
        rausch: 0.08,
      });
    }
  }
  g.add(b.netz());
  g.rotation.y = SCHRAEG;
  return g;
}

/**
 * Hügel oder Fels mit einem Gang der Höhe 1. masse: Höhe des Hügels in Ganghöhen.
 * Die Öffnung liegt im Ursprung auf dem Weg, der Hügel dahinter. halb: so weit reicht er nach rechts.
 */
export function baueLoch(meter, masse = 2) {
  const g = new THREE.Group(),
    b = new Bau(),
    R = masse * 0.82,
    nx = Math.cos(SCHRAEG),
    nz = Math.sin(SCHRAEG),
    fels = meter >= 1,
    c = [nx * R * 1.06, -nz * R * 1.06];
  if (fels) {
    b.brocken(1, 0xb1a79c, { p: [c[0], masse * 0.34, c[1]], s: [R * 1.02, masse * 0.68, R * 1.02], fein: 2, beule: 0.1, oben: 0xcfc6b8 });
    b.brocken(1, 0xa59b92, {
      p: [c[0] + R * 0.75, masse * 0.12, c[1] + R * 0.35],
      s: [R * 0.38, masse * 0.3, R * 0.38],
      beule: 0.16,
      oben: 0xbfb5a8,
    });
    b.brocken(1, 0xb9afa3, { p: [c[0] - R * 0.8, masse * 0.1, c[1] - R * 0.3], s: [R * 0.4, masse * 0.34, R * 0.4], beule: 0.16, oben: 0xcfc6b8 });
  } else {
    b.dazu(new THREE.SphereGeometry(1, 36, 20, 0, 6.29, 0, 1.7), 0x6fa353, { p: [c[0], 0, c[1]], s: [R, masse, R], oben: 0x9cc75c });
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        e = 0.25 + ((i * 17) % 10) / 14;
      b.rolle(0.002, masse * 0.02, masse * 0.12, 0x5b9743, {
        p: [c[0] + Math.cos(a) * Math.cos(e) * R, Math.sin(e) * masse, c[1] + Math.sin(a) * Math.cos(e) * R],
        r: [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3],
        n: 5,
      });
    }
  }
  g.add(b.netz());
  // Gang: dunkle Öffnung mit einem Rand aus Steinen
  const tor = new THREE.Group(),
    form = new THREE.Shape();
  form.moveTo(-0.45, 0).lineTo(-0.45, 0.55).absarc(0, 0.55, 0.45, Math.PI, 0, true).lineTo(0.45, 0);
  const tief = Math.max(0.5, R * 0.6),
    dunkel = new THREE.Mesh(
      new THREE.ExtrudeGeometry(form, { depth: tief, bevelEnabled: false, curveSegments: 18 }),
      new THREE.MeshBasicMaterial({ color: 0x3a2a2c }),
    );
  dunkel.position.z = -tief;
  dunkel.scale.set(0.99, 0.99, 1);
  tor.add(dunkel);
  for (let i = 0; i < 11; i++) {
    const t = i / 10,
      a = (t * 1.5 - 0.25) * Math.PI,
      gerade = a < 0 || a > Math.PI,
      x = gerade ? (t < 0.5 ? 0.51 : -0.51) : Math.cos(a) * 0.51,
      y = gerade ? 0.55 - (a < 0 ? -a : a - Math.PI) * 0.6 : 0.55 + Math.sin(a) * 0.51;
    b.brocken(0.115, i % 2 ? 0xd7cbb8 : 0xc7baa8, { p: [x, y, -0.02], s: [1, 1, 0.9], beule: 0.12 });
  }
  b.dazu(new THREE.TorusGeometry(0.5, 0.05, 8, 24, Math.PI), 0xa79b8e, { p: [0, 0.55, -0.06] });
  // Mantel, damit der Gang vor dem Hügel steht
  const mantel = new THREE.Shape();
  mantel
    .moveTo(-0.6, 0)
    .lineTo(-0.6, 0.55)
    .absarc(0, 0.55, 0.6, Math.PI, 0, true)
    .lineTo(0.6, 0)
    .lineTo(0.46, 0)
    .lineTo(0.46, 0.55)
    .absarc(0, 0.55, 0.46, 0, Math.PI, false)
    .lineTo(-0.46, 0);
  b.dazu(new THREE.ExtrudeGeometry(mantel, { depth: tief, bevelEnabled: false, curveSegments: 16 }), fels ? 0xb1a79c : 0x7fae55, {
    p: [0, 0, -tief - 0.03],
  });
  tor.add(b.netz());
  tor.rotation.y = -(Math.PI / 2 - SCHRAEG);
  g.add(tor);
  g.userData.halb = c[0] + R * 0.95;
  return g;
}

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

/** Kirsche: Unterkante genau in Höhe 1. → { ding, frucht } */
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
  g.add(b.netz());
  const frucht = new THREE.Group();
  frucht.position.set(0, 1.12, 0);
  for (const s of [-1, 1]) {
    b.stange([s * 0.1, 0.02, s * 0.03], [0, 0.24, 0], 0.012, 0x6b8f3a);
    b.kugel(0.12, 0xb3203c, { p: [s * 0.1, 0, s * 0.03], s: [1, 1, 1], oben: 0xe0465a, n: 22 });
    b.kugel(0.026, 0xffe3e3, { p: [s * 0.1 - 0.04, 0.05, s * 0.03 + 0.095], n: 8 });
  }
  frucht.add(b.netz());
  g.add(frucht);
  return { ding: g, frucht };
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

/** ein Stück Weg als Band entlang von Punkten [x, z] */
export function baueBand(punkte, breite, farbe, y = 0.008) {
  const k = new THREE.CatmullRomCurve3(
      punkte.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      false,
      "centripetal",
    ),
    n = punkte.length * 14,
    pos = [],
    idx = [];
  for (let i = 0; i <= n; i++) {
    const p = k.getPointAt(i / n),
      t = k.getTangentAt(i / n),
      w = breite * (1 + 0.035 * Math.sin(i * 0.55) + 0.025 * Math.sin(i * 0.23));
    pos.push(p.x - t.z * w, y, p.z + t.x * w, p.x + t.z * w, y, p.z - t.x * w);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.95, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}
