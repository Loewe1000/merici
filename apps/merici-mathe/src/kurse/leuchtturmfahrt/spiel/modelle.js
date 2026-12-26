// Leuchttürme, Inseln, Felsen, Flaschen, Zirkel und die Küste mit dem Hafen.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { moewe } from "./figuren.js";

const PI = Math.PI;
/** Rot, Gelb, Blau: dieselben Farben in Welt, Strecken und Text (spiel.css) */
export const FARBE = [0xe8483a, 0xffc62e, 0x3f8dff];
const TIEF = [0xb52f27, 0xd99a12, 0x2563c4],
  PUTZ = 0xfdf6e6;
export const LAMPE = 1.13; // Höhe des Lichts

/** weicher runder Schein */
let scheinT = null;
export const schein = () => (scheinT ??= leinwand(128, 128, (g) => {
  const v = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [a, b] of [[0, 1], [0.25, 0.55], [0.6, 0.13], [1, 0]]) v.addColorStop(a, `rgba(255,255,255,${b})`);
  g.fillStyle = v;
  g.fillRect(0, 0, 128, 128);
}));
export const glanz = (farbe, gross, deck = 0.6) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(gross, gross), new THREE.MeshBasicMaterial({ map: schein(), color: farbe, transparent: true,
    opacity: deck, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.rotation.x = -PI / 2;
  return m;
};

export function turm(k) {
  const g = new THREE.Group(),
    b = new Bau(),
    r = (y) => 0.27 - 0.1 * (y / 0.95), // Halbmesser in Höhe y
    ring = (von, bis, farbe) => b.rolle(r(bis), r(von), bis - von, farbe, { p: [0, (von + bis) / 2, 0], n: 28 });
  b.rolle(0.31, 0.35, 0.09, 0x8f97a8, { p: [0, 0.03, 0], n: 28 });
  if (k === 0) [0.07, 0.25, 0.43, 0.61, 0.79, 0.95].forEach((y, i, l) => i && ring(l[i - 1], y, i % 2 ? FARBE[0] : PUTZ));
  else if (k === 1) {
    ring(0.07, 0.95, PUTZ);
    // schräges Band rundherum
    for (let i = 0; i < 66; i++) {
      const w = (i / 66) * PI * 4,
        y = 0.13 + (i / 66) * 0.74;
      b.kasten(0.075, 0.15, 0.03, FARBE[1], { p: [Math.sin(w) * r(y), y, Math.cos(w) * r(y)], r: [0, w, 0.14] });
    }
  } else {
    ring(0.07, 0.3, FARBE[2]);
    ring(0.3, 0.62, PUTZ);
    ring(0.62, 0.95, FARBE[2]);
  }
  b.kasten(0.13, 0.2, 0.04, 0x5a3b2a, { p: [0, 0.17, 0.262] });
  b.kugel(0.065, 0x5a3b2a, { p: [0, 0.27, 0.25], s: [1, 1, 0.35], n: 12 });
  // Galerie
  b.rolle(0.27, 0.22, 0.05, 0x39445a, { p: [0, 0.965, 0], n: 28 });
  b.ring(0.255, 0.014, 0x39445a, { p: [0, 1.08, 0], r: [PI / 2, 0, 0], n: 28, m: 6 });
  for (let i = 0; i < 10; i++) b.rolle(0.01, 0.01, 0.1, 0x39445a, { p: [Math.cos(i * 0.628) * 0.255, 1.03, Math.sin(i * 0.628) * 0.255], n: 5 });
  // Dach
  b.dazu(new THREE.ConeGeometry(0.215, 0.2, 28), TIEF[k], { p: [0, 1.37, 0], oben: FARBE[k] });
  b.rolle(0.225, 0.225, 0.03, TIEF[k], { p: [0, 1.265, 0], n: 28 });
  b.kugel(0.04, 0xffe9b0, { p: [0, 1.485, 0], n: 12 });
  const netz = b.netz();
  netz.name = "bau";
  g.add(netz);
  const glas = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.26, 20), new THREE.MeshBasicMaterial({ color: 0xfff0be, toneMapped: false }));
  glas.position.y = LAMPE;
  const fenster = new Bau();
  for (const [y, w] of [[0.52, 0.1], [0.74, -0.25]]) fenster.kasten(0.06, 0.09, 0.03, 0xffdf8e,
    { p: [Math.sin(w) * r(y), y, Math.cos(w) * r(y)], r: [0, w, 0] });
  const f = fenster.netz({ schatten: false });
  f.material = new THREE.MeshBasicMaterial({ color: 0xffdf8e, toneMapped: false });
  const hof = new THREE.Sprite(new THREE.SpriteMaterial({ map: schein(), color: 0xffdf9a, transparent: true, opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false, depthTest: false, toneMapped: false }));
  hof.scale.setScalar(1.05);
  hof.position.y = LAMPE;
  g.add(glas, f, hof);
  g.userData.hof = hof;
  return g;
}

/** Inselchen mit rundem Bauplatz in der Mitte. art: 0 bis 5 */
export function insel(art, z) {
  const g = new THREE.Group(),
    b = new Bau(),
    dreh = z.zahl() * 7,
    am = (w, r, y = 0.1) => [Math.cos(w) * r, y, Math.sin(w) * r];
  b.kugel(0.6, 0xe6cf9c, { p: [0, -0.1, 0], s: [1, 0.3, 1], n: 30, m: 12 });
  b.kugel(0.53, 0x3f8a58, { p: [0, -0.045, 0], s: [1, 0.33, 1], n: 30, m: 12, oben: 0x62b061 });
  for (let i = 0; i < 5; i++) {
    const w = dreh + i * 1.31 + z.zahl() * 0.6;
    b.brocken(0.07 + z.zahl() * 0.06, 0x8d95a5, { p: am(w, 0.53 + z.zahl() * 0.04, 0.02), fein: 1 });
  }
  b.rolle(0.34, 0.37, 0.05, 0xb7bcc6, { p: [0, 0.125, 0], n: 26 });
  for (let i = 0; i < 9; i++) b.kasten(0.1, 0.03, 0.075, i % 2 ? 0xcdd0d6 : 0xa6acb9,
    { p: am((i / 9) * PI * 2, 0.29, 0.145), r: [0, -(i / 9) * PI * 2 + PI / 2, 0] });
  // eine Kleinigkeit am Rand, links oder rechts, nie vor dem Turm
  const v = art % 2 ? 1 : -1,
    x = v * 0.42;
  if (art === 0) moewe(b, [x, 0.08, 0.12], 0.6, 0.95);
  else if (art === 1) {
    b.kugel(0.1, 0x3b7d54, { p: [x, 0.16, 0], n: 14, oben: 0x74bd6d }).kugel(0.075, 0x3b7d54, { p: [x - 0.08, 0.13, 0.12], n: 12, oben: 0x74bd6d });
  } else if (art === 2) {
    // Schaf
    b.kugel(0.095, 0xf7f1e4, { p: [x, 0.2, 0.1], s: [1.25, 0.95, 1], n: 14 }).kugel(0.05, 0x3a3440, { p: [x + 0.11, 0.22, 0.14], n: 12 });
    for (const [a, c] of [[-0.06, 0.05], [0.06, 0.05], [-0.06, 0.15], [0.06, 0.15]]) b.rolle(0.012, 0.012, 0.1, 0x3a3440,
      { p: [x + a, 0.1, c], n: 5 });
  } else if (art === 3) {
    b.kasten(0.13, 0.12, 0.13, 0xa9743f, { p: [x, 0.17, 0.08], r: [0, 0.4, 0] }).kasten(0.1, 0.09, 0.1, 0xc08a50,
      { p: [x - 0.03, 0.14, 0.22], r: [0, -0.3, 0] });
  } else if (art === 4) {
    for (let i = 0; i < 7; i++) b.kugel(0.026, [0xf49ac1, 0xfff0b8, 0xf6f4ee][i % 3],
      { p: [x + Math.cos(i * 2.4) * 0.03 * i * 0.6, 0.13, 0.05 + Math.sin(i * 2.4) * 0.03 * i * 0.6], n: 8 });
  } else {
    // Ruderboot am Strand
    b.kugel(0.13, 0x9b5f38, { p: [x * 1.15, 0.05, 0.16], s: [0.6, 0.45, 1.35], r: [0, 0.5, 0], n: 14 }).kugel(0.1, 0x5f3a22,
      { p: [x * 1.15, 0.095, 0.16], s: [0.6, 0.25, 1.35], r: [0, 0.5, 0], n: 14 });
  }
  g.add(b.netz());
  return g;
}

export function fels(z) {
  const b = new Bau();
  b.brocken(0.44, 0x66718a, { p: [0, 0.06, 0], s: [1, 0.95, 0.95], r: [0, z.zahl() * 7, 0], fein: 2, beule: 0.26, oben: 0x9aa5b8 });
  b.brocken(0.25, 0x5b667f, { p: [-0.3, 0.02, 0.2], r: [0, z.zahl() * 7, 0], fein: 1, oben: 0x8b96ab });
  b.brocken(0.22, 0x5b667f, { p: [0.32, 0.02, 0.12], r: [0, z.zahl() * 7, 0], fein: 1, oben: 0x8b96ab });
  b.brocken(0.17, 0x55607a, { p: [0.12, 0.0, 0.36], r: [0, z.zahl() * 7, 0], fein: 1 });
  return b.netz();
}

export function flasche() {
  const g = new THREE.Group(),
    lage = new THREE.Group(),
    profil = [[0, -0.27], [0.1, -0.27], [0.125, -0.24], [0.125, 0.02], [0.115, 0.08], [0.05, 0.15], [0.043, 0.26], [0.055, 0.265], [0.055, 0.29],
      [0.04, 0.295]]
      .map(([x, y]) => new THREE.Vector2(x, y)),
    glas = new THREE.Mesh(new THREE.LatheGeometry(profil, 22), new THREE.MeshStandardMaterial({ color: 0x7fe0a0, roughness: 0.12, transparent: true,
      opacity: 0.55,
      emissive: 0x2f9c62, emissiveIntensity: 0.75, side: THREE.DoubleSide, depthWrite: false })),
    b = new Bau();
  b.rolle(0.062, 0.062, 0.29, 0xfff3d0, { p: [0, -0.07, 0], n: 14 }).ring(0.064, 0.014, 0xe2584a,
    { p: [0, -0.07, 0], r: [PI / 2, 0, 0], n: 16, m: 6 });
  b.rolle(0.047, 0.04, 0.09, 0xb98149, { p: [0, 0.315, 0], n: 12 });
  const innen = b.netz({ schatten: false });
  innen.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: 0xffe9b0, emissiveIntensity: 0.3 });
  const blink = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.17, 4, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
  blink.position.set(-0.075, -0.1, 0.085);
  lage.add(innen, glas, blink);
  lage.rotation.set(-0.55, 0, -0.62);
  g.add(lage);
  g.userData.lage = lage;
  return g;
}

/** Zirkel aus Messing: Spitze im Ursprung, zweites Bein bei x = weite */
export function zirkel() {
  const g = new THREE.Group(),
    bein = (farbe, spitze) => {
      const b = new Bau();
      b.rolle(0.045, 0.028, 0.86, farbe, { p: [0, 0.5, 0], n: 12 }).rolle(0.028, 0.003, 0.14, spitze, { p: [0, 0.07, 0], n: 10 });
      return b.netz();
    },
    a = bein(0xe5b455, 0x39445a),
    c = bein(0xe5b455, 0xf3f0e6),
    kopf = new Bau();
  kopf.kugel(0.09, 0xc98f33, { n: 16 }).rolle(0.03, 0.03, 0.16, 0xc98f33, { p: [0, 0.13, 0], n: 10 });
  const k = kopf.netz();
  const kipp = new THREE.Group();
  kipp.add(a, c, k);
  g.add(kipp);
  /** zeigt der Zirkel nach oben oder unten, neigt er sich zur Seite, sonst lägen beide Beine übereinander */
  g.userData.dreh = (w) => {
    g.rotation.y = w;
    kipp.rotation.x = -Math.sin(w) * 0.8;
  };
  g.userData.weite = (r) => {
    const h = Math.min(2.4, 0.8 + r * 0.3), // bei großer Weite länger, nie flach
      l = Math.hypot(r / 2, h),
      w = Math.atan2(r / 2, h);
    a.rotation.z = -w;
    c.position.x = r;
    c.rotation.z = w;
    a.scale.y = c.scale.y = l / 0.93;
    k.position.set(r / 2, h, 0);
  };
  g.userData.weite(1);
  return g;
}

/** Küste am linken Rand: links = x der Uferlinie, von vorn (z groß) nach hinten. hafen: Ort des Anlegers */
export function kueste(z, links, vorn, hinten, hafen) {
  const g = new THREE.Group(),
    b = new Bau(),
    ufer = (y) => links - 0.12 + Math.sin(y * 1.1 + 1) * 0.16 + Math.sin(y * 2.7) * 0.07 - 0.5 * Math.exp(-((y - hafen[1]) ** 2) / 1.2),
    flaeche = (innen, y0, y1, farbe, oben) => {
      const l = [],
        N = 60,
        V = (i) => vorn + ((hinten - vorn) * i) / N;
      for (let i = 0; i < N; i++) {
        const [p, q] = [V(i), V(i + 1)],
          a = [ufer(p) - innen, y0, p],
          c = [ufer(q) - innen, y0, q],
          d = [ufer(q) - innen - 0.16, y1, q],
          e = [ufer(p) - innen - 0.16, y1, p];
        l.push([a, c, d], [a, d, e], [e, d, [links - 14, y1, q]], [e, [links - 14, y1, q], [links - 14, y1, p]]);
      }
      b.dreiecke(l, farbe, oben ? { rausch: 0.05 } : {});
    };
  flaeche(0, -0.1, 0.06, 0xd9c08e);
  flaeche(0.24, 0.05, 0.34, 0x3d7f5c, true);
  // Häuser mit hellen Fenstern
  const fenster = new Bau(),
    haus = (x, y, s, wand, dach) => {
      b.kasten(0.8 * s, 0.6 * s, 0.6 * s, wand, { p: [x, 0.34 + 0.3 * s, y] });
      b.dreiecke([
        [[-0.46, 0.6, 0.36], [0.46, 0.6, 0.36], [0.46, 0.98, 0]], [[-0.46, 0.6, 0.36], [0.46, 0.98, 0], [-0.46, 0.98, 0]],
        [[0.46, 0.6, -0.36], [-0.46, 0.6, -0.36], [-0.46, 0.98, 0]], [[0.46, 0.6, -0.36], [-0.46, 0.98, 0], [0.46, 0.98, 0]],
        [[0.4, 0.6, 0.3], [0.4, 0.6, -0.3], [0.4, 0.95, 0]], [[-0.4, 0.6, -0.3], [-0.4, 0.6, 0.3], [-0.4, 0.95, 0]],
      ], dach, { p: [x, 0.34, y], s });
      b.kasten(0.12 * s, 0.3 * s, 0.12 * s, 0x8a5b48, { p: [x + 0.22 * s, 0.34 + 0.95 * s, y - 0.1 * s] });
      b.kasten(0.16 * s, 0.32 * s, 0.03, 0x5a3b2a, { p: [x, 0.34 + 0.16 * s, y + 0.3 * s] });
      for (const v of [-0.25, 0.25]) fenster.kasten(0.15 * s, 0.17 * s, 0.03, 0xffd57a, { p: [x + v * s, 0.34 + 0.34 * s, y + 0.305 * s] });
    };
  const X = (y) => ufer(y) - 0.24;
  const spanne = vorn - hinten,
    haeuser = [[0.2, 0.95, 0xf1e4cf, 0xa8483e], [0.33, 1.1, 0xc9dbe2, 0x44566f], [0.5, 0.9, 0xf0d39a, 0x7a4a56], [0.66, 1.0, 0xe9c8b8, 0x3f6b72],
      [0.85, 0.95, 0xf1e4cf, 0x8a4a3c]];
  for (const [t, s, wand, dach] of haeuser) {
    const y = vorn - 1.4 - spanne * t * 0.86;
    haus(X(y) - 0.72 - z.zahl() * 0.25, y, s, wand, dach);
    haus(X(y) - 2.05 - z.zahl() * 0.3, y - 0.7, s * 1.05, [0xc9dbe2, 0xf0d39a, 0xf1e4cf][z.ganz(0, 2)], [0x7a4a56, 0x44566f, 0xa8483e][z.ganz(0, 2)]);
  }
  for (let i = 0; i < 80; i++) {
    const y = hinten + z.zahl() * spanne,
      x = X(y) - 0.35 - z.zahl() * 5,
      s = 0.7 + z.zahl() * 0.5;
    if (haeuser.some(([t]) => { const q = vorn - 1.4 - spanne * t * 0.86; return y > q - 1.5 && y < q + 1.1 && x > X(q) - 3; })) continue;
    b.rolle(0.04 * s, 0.05 * s, 0.3 * s, 0x5a4038, { p: [x, 0.42, y], n: 6 });
    for (const [h, r] of [[0.5, 0.3], [0.75, 0.23], [0.98, 0.15]]) b.dazu(new THREE.ConeGeometry(r * s, 0.42 * s, 12), 0x1f5a52,
      { p: [x, 0.34 + h * s, y], oben: 0x4c9a78 });
  }
  // Anleger
  const [hx, hz] = hafen;
  for (let i = 0; i < 9; i++) b.kasten(0.13, 0.05, 0.42, i % 2 ? 0xa9784c : 0xb98656, { p: [hx - 0.42 - i * 0.14, 0.2, hz + 0.1] });
  for (const [x, y] of [[-0.45, -0.1], [-0.45, 0.32], [-1.0, -0.1], [-1.0, 0.32]]) b.rolle(0.045, 0.05, 0.5, 0x6d4a30,
    { p: [hx + x, 0.1, hz + y], n: 8 });
  b.stange([hx - 0.45, 0.3, hz - 0.1], [hx - 0.45, 0.85, hz - 0.1], 0.025, 0x4a3a30, { n: 6 });
  fenster.kugel(0.075, 0xffe7a6, { p: [hx - 0.45, 0.9, hz - 0.1], n: 12 });
  g.add(b.netz());
  const f = fenster.netz({ schatten: false });
  f.material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  g.add(f);
  return g;
}

/** Tonne mit Licht am Rand des Feldes, nur Kulisse */
export function tonne() {
  const b = new Bau();
  b.rolle(0.2, 0.2, 0.1, 0x46536b, { p: [0, 0.03, 0], n: 18 }).rolle(0.05, 0.15, 0.42, 0xe6edf0, { p: [0, 0.28, 0], n: 16 });
  b.rolle(0.09, 0.115, 0.12, 0x58a08c, { p: [0, 0.27, 0], n: 16 }).kugel(0.07, 0xfff0b8, { p: [0, 0.54, 0], n: 12 });
  return b.netz();
}
