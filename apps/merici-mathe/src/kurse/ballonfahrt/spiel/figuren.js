// Figuren der Ballonfahrt: Dachs im Ballon, Krähen, Leute in den Fenstern, Maus in der Gondel. Blick nach +z, 1 Einheit = 1 m.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

const DUNKEL = 0x1d1a26,
  GOLD = 0xf2b632;
export const BUNT = { rot: 0xd8503c, creme: 0xfbeed3, blau: 0x2c5f8a, holz: 0x9a6538, krabe: 0x2b2d48, grau: 0x8d93a6 };

const teil = (bau, eltern, ort = [0, 0, 0], o) => {
  const m = bau.netz(o);
  m.position.set(...ort);
  eltern.add(m);
  return m;
};
/** Auge mit Glanzpunkt, zum Blinzeln in y stauchbar */
function auge(eltern, x, y, z, r, weiss = 0) {
  const g = new THREE.Group(),
    b = new Bau();
  g.position.set(x, y, z);
  if (weiss) b.kugel(weiss, 0xffffff, { s: [1, 1.08, 0.5], n: 18, m: 14 });
  const v = weiss ? weiss * 0.42 : 0;
  b.kugel(r, DUNKEL, { p: [0, 0, v], s: [0.92, 1.12, 0.5], n: 14, m: 10 });
  b.kugel(r * 0.36, 0xffffff, { p: [-r * 0.3, r * 0.42, v + r * 0.42], n: 8, m: 6 });
  teil(b, g, [0, 0, 0], { schatten: false, empfang: false });
  eltern.add(g);
  return g;
}
const blinzle = (augen, t, versatz) => {
  const k = (t + versatz) % 3.7;
  for (const a of augen) a.scale.y = k < 0.13 ? 0.12 : 1;
};

export function sternForm(r = 0.2, dick = 0.09) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 + Math.PI / 2,
      q = i % 2 ? r * 0.52 : r;
    s[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s,
    { depth: dick * 0.4, bevelEnabled: true, bevelThickness: dick * 0.4, bevelSize: r * 0.14, bevelSegments: 3 });
  g.translate(0, 0, -dick * 0.2);
  return g;
}
const sternStoff = () => new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.38, metalness: 0.15, emissive: 0xd98a10,
  emissiveIntensity: 0.35 });
export function baueStern(r = 0.2) {
  const m = new THREE.Mesh(sternForm(r, r * 0.5), sternStoff());
  m.castShadow = true;
  return m;
}

/**
 * Ballon mit Dachs. Ursprung = Mitte (Messingring), darauf bezieht sich die Höhe. Ganze Höhe etwa 1,5.
 * → { ding, huelle, dachs, tick(t), laune(name), schau(dy), flicken(n), beute(n) }
 */
export function baueBallon() {
  const ding = new THREE.Group(),
    innen = new THREE.Group(),
    huelle = new THREE.Group(),
    korb = new THREE.Group();
  ding.add(innen);
  innen.add(huelle, korb);
  // Hülle: Birne aus gestreiften Bahnen
  const h = new Bau();
  for (let i = 0; i < 12; i++) {
    const g = new THREE.SphereGeometry(0.56, 6, 32, ((i - 0.5) * Math.PI) / 6 + Math.PI / 2, Math.PI / 6),
      p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k) / 0.56,
        eng = y < 0 ? 1 - 0.42 * y * y : 1;
      p.setXYZ(k, p.getX(k) * eng, p.getY(k) * (y < 0 ? 1.08 : 1), p.getZ(k) * eng);
    }
    h.dazu(g, i % 2 ? BUNT.creme : BUNT.rot);
  }
  h.ring(0.555, 0.022, 0xd9a441, { p: [0, -0.18, 0], r: [Math.PI / 2, 0, 0], n: 48 });
  h.rolle(0.09, 0.12, 0.06, 0xd9a441, { p: [0, 0.565, 0], n: 18 });
  h.ring(0.05, 0.016, 0x7a4a26, { p: [0, 0.63, 0], n: 14 });
  teil(h, huelle, [0, 0.18, 0]);
  const flicken = [];
  for (const [x, y, farbe, dreh] of [[0.2, 0.36, 0x3f7f8c, 0.3], [-0.24, 0.24, 0xe9b84a, -0.4], [0.06, 0.55, 0x6f9a54, 0.1],
    [-0.12, 0.42, 0x8a5fa0, 0.6], [0.32, 0.18, 0x3f6fae, -0.2]]) {
    const b = new Bau(),
      r = Math.sqrt(Math.max(0.01, 0.565 ** 2 - x * x - (y - 0.18) ** 2));
    b.kasten(0.15, 0.13, 0.02, farbe);
    for (const [u, v] of [[-0.075, 0.03], [0.075, -0.02], [0.02, 0.065], [-0.03, -0.065]]) b.kasten(0.04, 0.012, 0.03, 0xfff6e4,
      { p: [u, v, 0], r: [0, 0, Math.abs(u) > 0.05 ? 0 : 1.57] });
    const f = teil(b, huelle, [x, y, r]);
    f.lookAt(x * 9, 0.18 + (y - 0.18) * 9, r * 9);
    f.rotateZ(dreh);
    f.visible = false;
    flicken.push(f);
  }
  // Korb
  const k = new Bau();
  k.rolle(0.29, 0.235, 0.27, 0xb9814a, { n: 26, oben: 0xc99559 });
  for (const y of [-0.07, 0.0, 0.07]) k.ring(0.255 + (y + 0.13) * 0.13, 0.014, 0x9a6538, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], n: 26, m: 6 });
  k.ring(0.29, 0.032, 0x7a4a26, { p: [0, 0.135, 0], r: [Math.PI / 2, 0, 0], n: 28 });
  teil(k, korb, [0, -0.59, 0.2]);
  const seile = new Bau();
  for (const s of [-1, 1]) seile.stange([s * 0.28, -0.46, 0.2], [s * 0.4, -0.02, 0.2], 0.012, 0x7a4a26);
  teil(seile, korb);

  // Dachs: großer weißer Kopf mit zwei dunklen Streifen, Fliegerbrille, Schal
  const dachs = new THREE.Group(),
    kopf = new THREE.Group();
  dachs.position.set(0, -0.33, 0.29);
  dachs.scale.setScalar(1.22);
  korb.add(dachs);
  dachs.add(kopf);
  const d = new Bau();
  d.kugel(0.17, 0x6f7280, { p: [0, -0.1, 0], s: [1.15, 1, 0.8] });
  d.ring(0.12, 0.045, 0x2f7f86, { p: [0, 0.01, 0.02], r: [Math.PI / 2 - 0.2, 0, 0], n: 20 });
  teil(d, dachs);
  const q = new Bau();
  q.kugel(0.2, 0xfaf4e6, { p: [0, 0.02, 0], s: [1.12, 0.94, 0.95], n: 26, m: 18 });
  for (const s of [-1, 1]) {
    q.kugel(0.125, 0x33323f, { p: [s * 0.098, 0.055, 0.075], s: [0.62, 1.18, 0.98], r: [0, 0, s * 0.16], n: 18, m: 14 });
    q.kugel(0.06, 0x33323f, { p: [s * 0.19, 0.165, -0.01], s: [1, 1, 0.6] });
    q.kugel(0.034, 0xf3e6d0, { p: [s * 0.19, 0.165, 0.025], s: [1, 1, 0.6] });
  }
  q.kugel(0.09, 0xfffaf0, { p: [0, -0.045, 0.17], s: [1.05, 0.78, 1], n: 18, m: 14 });
  q.kugel(0.034, DUNKEL, { p: [0, -0.012, 0.262], s: [1.3, 0.9, 0.8] });
  // Brille, auf die Stirn geschoben
  for (const s of [-1, 1]) q.ring(0.05, 0.016, 0xd9a441, { p: [s * 0.062, 0.2, 0.135], r: [-0.55, 0, 0], n: 18 }).kugel(0.046, 0x8fc4d6,
    { p: [s * 0.062, 0.2, 0.135], r: [-0.55, 0, 0], s: [1, 1, 0.35] });
  q.ring(0.195, 0.014, 0x7a4a26, { p: [0, 0.14, 0], r: [Math.PI / 2 - 0.25, 0, 0], n: 26 });
  teil(q, kopf, [0, 0.1, 0]);
  const augen = [-1, 1].map((s) => auge(kopf, s * 0.083, 0.155, 0.198, 0.03, 0.044)),
    mund = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x5a3038, roughness: 0.8 }));
  mund.position.set(0, 0.052, 0.262);
  mund.rotation.z = Math.PI;
  kopf.add(mund);
  const arme = [-1, 1].map((s) => {
    const a = new THREE.Group(),
      b = new Bau();
    a.position.set(s * 0.16, -0.06, 0.05);
    b.stange([0, 0, 0], [s * 0.05, 0.1, 0.09], 0.036, 0x5b5d6b, { n: 10 }).kugel(0.045, 0x33323f, { p: [s * 0.055, 0.11, 0.1] });
    teil(b, a);
    dachs.add(a);
    return a;
  });
  const beute = Array.from({ length: 6 }, (_, i) => {
    const s = baueStern(0.052);
    s.position.set(-0.19 + i * 0.076, -0.6 - 0.015 * Math.sin(((i + 0.5) / 6) * Math.PI), 0.47 - Math.abs(i - 2.5) * 0.026);
    s.visible = false;
    korb.add(s);
    return s;
  });

  let laune = "ruhig",
    blick = 0,
    ziel = 0;
  return {
    ding,
    innen,
    huelle,
    korb,
    dachs,
    tick(t) {
      blinzle(augen, t, 0.7);
      blick += (ziel - blick) * 0.12;
      kopf.rotation.x = -blick * 0.4;
      kopf.position.y = Math.sin(t * 2.1) * 0.006;
      const froh = laune === "froh";
      dachs.position.y = -0.33 + (froh ? Math.abs(Math.sin(t * 7)) * 0.07 : 0);
      arme.forEach((a, i) => (a.rotation.z = froh ? (i ? -1 : 1) * (-1.2 + Math.sin(t * 14) * 0.3) : laune === "schreck" ? (i ? 1 : -1) * 1.1 : 0));
      innen.rotation.z = Math.sin(t * 1.3) * 0.025;
      huelle.scale.setScalar(1 + Math.sin(t * 1.7) * 0.008);
    },
    laune(neu) {
      laune = neu;
      mund.rotation.z = neu === "schreck" ? 0 : Math.PI;
      mund.scale.setScalar(neu === "froh" ? 1.35 : 1);
    },
    schau: (dy) => (ziel = dy),
    flicken: (n) => flicken.forEach((f, i) => (f.visible = i < n)),
    beute: (n) => beute.forEach((s, i) => (s.visible = i < n)),
  };
}

/** Umriss des Ballons als Zeichnung, mit einer Linie auf der Höhe, die zählt (Messingring) */
export function baueUmriss() {
  const H = 1.62,
    B = 1.5,
    unten = -0.8,
    bild = leinwand(384, Math.round((384 * H) / B), (g, b, h) => {
      const e = b / B,
        X = (x) => b / 2 + x * e,
        Y = (y) => h - (y - unten) * e;
      const form = () => {
        g.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = -0.98 + (i / 40) * (Math.PI + 1.96),
            y = Math.sin(a) * 0.56,
            q = y < 0 ? 1 - 0.42 * (y / 0.56) ** 2 : 1;
          g[i ? "lineTo" : "moveTo"](X(Math.cos(a) * 0.56 * q), Y(0.18 + (y < 0 ? y * 1.08 : y)));
        }
        g.lineTo(X(-0.28), Y(-0.46));
        g.lineTo(X(-0.22), Y(-0.72));
        g.lineTo(X(0.22), Y(-0.72));
        g.lineTo(X(0.28), Y(-0.46));
        g.closePath();
        g.moveTo(X(-0.28), Y(-0.46));
        g.lineTo(X(0.28), Y(-0.46));
      };
      g.lineJoin = g.lineCap = "round";
      form();
      g.fillStyle = "#fff6e473";
      g.fill();
      g.strokeStyle = "#fffaf0";
      g.lineWidth = 17;
      g.stroke();
      g.strokeStyle = "#a82a1a";
      g.lineWidth = 9;
      g.stroke();
      g.beginPath();
      g.moveTo(X(-0.7), Y(0));
      g.lineTo(X(0.7), Y(0));
      g.lineWidth = 10;
      g.stroke();
    }),
    n = new THREE.Mesh(new THREE.PlaneGeometry(B, H),
      new THREE.MeshBasicMaterial({ map: bild, transparent: true, depthWrite: false, toneMapped: false }));
  n.geometry.translate(0, unten + H / 2, 0);
  n.position.z = -0.22; // hinter der Krähe, vor der roten Zone
  n.renderOrder = 2;
  return n;
}

/** Krähe, Ursprung in der Körpermitte. Ganze Höhe etwa 0,75. art: "schwarz" | "grau" */
export function baueKraehe(art = "schwarz") {
  const f = art === "grau" ? { k: 0x9aa0b4, d: 0x3a3c50, b: 0xc3c7d4 } : { k: 0x343758, d: 0x262842, b: 0x565a85 },
    ding = new THREE.Group(),
    innen = new THREE.Group(),
    kopf = new THREE.Group();
  ding.add(innen);
  innen.add(kopf);
  const k = new Bau();
  k.kugel(0.25, f.k, { p: [0, -0.1, 0], s: [1, 1.05, 0.92], n: 26, m: 18 });
  k.kugel(0.2, f.b, { p: [0, -0.13, 0.09], s: [0.88, 0.98, 0.72], n: 22, m: 16 });
  for (const s of [-1, 0, 1]) k.kugel(0.07, f.d, { p: [s * 0.055, -0.3, -0.14], s: [0.8, 2.1, 0.5], r: [0.5, 0, s * 0.22] });
  for (const s of [-1, 1]) {
    k.stange([s * 0.08, -0.3, 0.05], [s * 0.05, -0.37, 0.09], 0.017, 0xe39a35);
    for (const z of [-0.035, 0, 0.035]) k.stange([s * 0.05, -0.365, 0.09], [s * 0.05 + z, -0.375, 0.15], 0.014, 0xe39a35);
  }
  teil(k, innen);
  const h = new Bau();
  h.kugel(0.22, f.d, { s: [1.08, 0.96, 0.98], n: 26, m: 18 });
  for (const [x, w, l] of [[-0.06, 0.5, 1.6], [0, 0.05, 2], [0.06, -0.45, 1.5]]) h.kugel(0.035, f.d,
    { p: [x, 0.22, 0], s: [0.8, l, 0.8], r: [0, 0, w] });
  h.rolle(0.012, 0.075, 0.24, 0xf0a63a, { p: [0, -0.045, 0.28], r: [Math.PI / 2 + 0.16, 0, 0], n: 16, s: [1, 1, 0.85] });
  h.rolle(0.01, 0.05, 0.13, 0xd4842a, { p: [0, -0.1, 0.23], r: [Math.PI / 2 + 0.3, 0, 0], n: 14 });
  for (const s of [-1, 1]) h.kasten(0.115, 0.026, 0.05, f.d, { p: [s * 0.095, 0.125, 0.19], r: [0.2, 0, s * 0.42] });
  teil(h, kopf);
  kopf.position.set(0, 0.17, 0.05);
  const augen = [-1, 1].map((s) => auge(kopf, s * 0.092, 0.045, 0.165, 0.036, 0.072));
  const fluegel = [-1, 1].map((s) => {
    const a = new THREE.Group(),
      b = new Bau();
    a.position.set(s * 0.19, 0.0, 0);
    b.kugel(0.12, f.d, { p: [s * 0.13, 0, 0], s: [1.55, 0.95, 0.32], n: 18, m: 12 });
    for (let i = 0; i < 4; i++) b.kugel(0.07, i % 2 ? f.k : f.d,
      { p: [s * (0.16 + i * 0.075), -0.08 + i * 0.012, -0.01], s: [0.62, 1.75 - i * 0.15, 0.3], r: [0, 0, s * (0.1 + i * 0.22)] });
    teil(b, a);
    innen.add(a);
    return a;
  });
  let nr = Math.random() * 3;
  return {
    ding,
    /** flug 0 = sitzt, 1 = fliegt; duck: Kopf einziehen; hack: zuschnappen 0 bis 1 */
    tick(t, flug, { duck = 0, hack = 0, dreh = 0 } = {}) {
      blinzle(augen, t, nr);
      const schlag = Math.sin(t * 17) * 0.75;
      fluegel.forEach((a, i) => {
        const s = i ? 1 : -1;
        a.rotation.z = s * (flug * schlag - (1 - flug) * 1.25);
        a.rotation.y = -s * (1 - flug) * 0.35;
        a.position.x = s * (0.19 + (1 - flug) * 0.02);
      });
      innen.position.y = flug * Math.sin(t * 17 + 1.5) * 0.03;
      innen.rotation.x = flug * 0.35;
      innen.rotation.y = dreh;
      kopf.rotation.set(hack * 0.7, Math.sin(t * 0.9 + nr) * 0.35 * (1 - flug) * (1 - hack), Math.sin(t * 1.4 + nr) * 0.07);
      kopf.position.y = 0.17 - duck * 0.08;
    },
  };
}

const LEUTE = {
  eule: { fell: 0x9a6b43, hell: 0xf7e3bd },
  katze: { fell: 0xe39a4a, hell: 0xfff0d8 },
  huhn: { fell: 0xfaf3e4, hell: 0xffffff },
  schwein: { fell: 0xf0a8a4, hell: 0xf6c3bd },
  frosch: { fell: 0x74ad54, hell: 0xdcebaa },
  igel: { fell: 0xf0cfa2, hell: 0xfbe6c8 },
};
export const WER = Object.keys(LEUTE);
/** Kopf und Schultern für ein Fenster, etwa 0,55 breit. Ursprung in der Kopfmitte */
export function baueNachbar(art) {
  const f = LEUTE[art],
    ding = new THREE.Group(),
    b = new Bau();
  const K = (r, farbe, p, s, mehr) => b.kugel(r, farbe, { p, s, n: 22, m: 16, ...mehr });
  let ax = 0.085, ay = 0.03, az = 0.19, ar = 0.036, weiss = 0;
  if (art !== "igel") K(0.2, f.fell, [0, -0.3, -0.02], [1.15, 0.8, 0.7]);
  K(0.21, f.fell, [0, 0, 0], [1.1, 0.95, 0.92]);
  if (art === "eule") {
    for (const s of [-1, 1]) {
      K(0.1, f.hell, [s * 0.088, 0.02, 0.135], [1, 1.05, 0.55]);
      b.rolle(0.008, 0.055, 0.13, f.fell, { p: [s * 0.16, 0.19, 0], r: [0, 0, -s * 0.5], n: 12 });
    }
    b.rolle(0.006, 0.032, 0.08, 0xf0a03c, { p: [0, -0.05, 0.22], r: [2.6, 0, 0], n: 10 });
    ar = 0.043;
  } else if (art === "katze") {
    for (const s of [-1, 1]) {
      b.rolle(0.008, 0.075, 0.15, f.fell, { p: [s * 0.14, 0.185, 0], r: [0, 0, -s * 0.35], n: 14 });
      b.rolle(0.005, 0.042, 0.09, 0xf3b3a4, { p: [s * 0.14, 0.178, 0.042], r: [0.12, 0, -s * 0.35], n: 12 });
      K(0.058, f.hell, [s * 0.042, -0.062, 0.175], [1.05, 0.8, 0.7]);
      for (const y of [-0.05, -0.08]) b.stange([s * 0.08, y, 0.19], [s * 0.22, y * 1.3, 0.16], 0.005, 0xffffff);
    }
    K(0.019, 0xc9606a, [0, -0.03, 0.217], [1.3, 0.8, 0.8]);
  } else if (art === "huhn") {
    for (const [x, y, r] of [[-0.05, 0.215, 0.045], [0.0, 0.24, 0.055], [0.055, 0.215, 0.042]]) K(r, 0xd8453a, [x, y, 0.02], [0.9, 1.15, 0.7]);
    b.rolle(0.006, 0.045, 0.11, 0xf0a63a, { p: [0, -0.02, 0.235], r: [Math.PI / 2, 0, 0], n: 14 });
    for (const s of [-1, 1]) K(0.03, 0xd8453a, [s * 0.022, -0.1, 0.2], [0.9, 1.4, 0.7]);
  } else if (art === "schwein") {
    for (const s of [-1, 1]) {
      b.rolle(0.008, 0.07, 0.13, 0xe08c8c, { p: [s * 0.14, 0.17, 0.02], r: [0.5, 0, -s * 0.65], n: 14 });
      K(0.014, 0x8d4552, [s * 0.028, -0.045, 0.262], [0.8, 1.3, 0.5]);
    }
    b.rolle(0.068, 0.072, 0.07, 0xe48a92, { p: [0, -0.045, 0.22], r: [Math.PI / 2, 0, 0], s: [1.15, 1, 0.9], n: 20 });
    ay = 0.055;
  } else if (art === "frosch") {
    for (const s of [-1, 1]) K(0.085, f.fell, [s * 0.11, 0.17, 0.05]);
    K(0.16, f.hell, [0, -0.09, 0.09], [1.12, 0.6, 0.8]);
    ax = 0.11;
    ay = 0.18;
    az = 0.095;
    weiss = 0.066;
    ar = 0.034;
  } else {
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        q = 0.35 + (i / 46) * 1.45,
        n = new THREE.Vector3(Math.sin(q) * Math.cos(a), Math.sin(q) * Math.sin(a) * 1, -Math.cos(q) * 0.7 + 0.12).normalize();
      b.stange([n.x * 0.17, n.y * 0.17, n.z * 0.17 - 0.05], [n.x * 0.33, n.y * 0.32, n.z * 0.3 - 0.06], 0.03, i % 2 ? 0x5e4334 : 0x7d5a42,
        { r2: 0.003, n: 6 });
    }
    K(0.07, f.hell, [0, -0.04, 0.19], [1, 0.8, 1.1]);
    K(0.026, DUNKEL, [0, -0.025, 0.268], [1.2, 0.9, 0.8]);
  }
  if (art !== "eule" && art !== "frosch") for (const s of [-1, 1]) K(0.034, 0xee8f7e, [s * 0.145, -0.055, 0.155], [1.1, 0.7, 0.4]);
  teil(b, ding);
  const augen = [-1, 1].map((s) => auge(ding, s * ax, ay, az, ar, weiss)),
    nr = Math.random() * 3;
  return { ding, tick(t, froh) {
      blinzle(augen, t, nr);
      ding.rotation.z = Math.sin(t * (froh ? 9 : 2) + nr) * (froh ? 0.16 : 0.06);
      ding.position.y = froh ? Math.abs(Math.sin(t * 6 + nr)) * 0.05 : 0;
    } };
}

/** Maus in ihrer kleinen Gondel, Ursprung auf Höhe des Mittelpunkts */
export function baueMaus() {
  const ding = new THREE.Group(),
    k = new Bau();
  k.kasten(0.5, 0.24, 0.32, 0x3f7f8c, { p: [0, -0.26, 0], oben: 0x4d95a2 });
  k.kasten(0.56, 0.05, 0.38, 0xf3dfb6, { p: [0, -0.13, 0] }).kasten(0.44, 0.05, 0.27, 0x2f626d, { p: [0, -0.4, 0] });
  for (const s of [-1, 1]) k.stange([s * 0.24, -0.13, 0], [0, 0.42, -0.05], 0.013, 0x6a4a2c);
  k.ring(0.04, 0.014, 0xd9a441, { p: [0, 0.44, -0.05], n: 14 });
  teil(k, ding);
  const maus = new THREE.Group(),
    b = new Bau();
  b.kugel(0.13, 0xa9a6b4, { p: [0, -0.12, 0], s: [1.05, 0.9, 0.85] });
  b.kugel(0.145, 0xb7b4c2, { p: [0, 0.06, 0.02], s: [1.08, 0.95, 0.95], n: 24, m: 16 });
  for (const s of [-1, 1]) b.kugel(0.095, 0xb7b4c2, { p: [s * 0.145, 0.18, -0.02], s: [1, 1, 0.4], n: 20, m: 14 }).kugel(0.066, 0xf0b0ad,
    { p: [s * 0.145, 0.18, 0.018], s: [1, 1, 0.35], n: 18, m: 12 });
  b.kugel(0.066, 0xd9d6e0, { p: [0, 0.02, 0.135], s: [1, 0.8, 1] }).kugel(0.024, 0xd9607a, { p: [0, 0.035, 0.2] });
  teil(b, maus);
  const augen = [-1, 1].map((s) => auge(maus, s * 0.06, 0.09, 0.145, 0.028));
  ding.add(maus);
  const stern = baueStern(0.13);
  stern.position.set(0, -0.2, 0.24);
  stern.visible = false;
  ding.add(stern);
  return {
    ding,
    stern,
    tick(t, froh) {
      blinzle(augen, t, 1.9);
      maus.position.y = froh ? Math.abs(Math.sin(t * 8)) * 0.06 : Math.sin(t * 2.3) * 0.008;
      maus.rotation.z = Math.sin(t * 1.6) * 0.05;
    },
  };
}
