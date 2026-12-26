// Das Bergwerk im Schnitt: oben die Halle mit dem Fördergerüst, darunter der Schacht zwischen zwei Felswänden. y = 0 ist die Rampe, z =
// 0.9 die Schnittfläche.
import * as THREE from "three";
import { Bau, viereck } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

export const SCHACHT = 1.7, // halbe Breite
  HALLE = 4.5,
  VORN = 0.9,
  HINTEN = -1.7,
  WEIT = 36;
const HOLZ = 0x9a6b3f, HOLZ_HELL = 0xb98650, HOLZ_TIEF = 0x6b472a, EISEN = 0x4a5254, MESSING = 0xc99a45;
/** Gesteinsschichten von oben nach unten: [bis Anteil der Tiefe, Farbe] */
const SCHICHTEN = [[0.1, 0x8f7350], [0.27, 0xa98a58], [0.42, 0x7d7a5b], [0.6, 0x5c7468], [0.8, 0x43605f], [2, 0x33494f]];
const rausch = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const farbe = new THREE.Color();
function schicht(c, x, y, H) {
  const t = -y / H + Math.sin(x * 0.55 + 1) * 0.02 + Math.sin(x * 1.7) * 0.008;
  c.set((SCHICHTEN.find(([bis]) => t < bis) ?? SCHICHTEN.at(-1))[1]);
}
/** Felswand im Schnitt mit leicht unebener, facettierter Fläche */
function wand(b, seite, H) {
  const x0 = SCHACHT - 0.05, unten = -H - 1.6, SX = 54, SY = Math.round((H + 1.6) / 0.34), breit = WEIT - x0;
  const p = (i, j) => {
      const rand = i === 0 || j === 0,
        x = x0 + (i / SX) ** 1.25 * breit + (rand ? 0 : (rausch(i, j) - 0.5) * 0.2),
        y = (j / SY) * unten + (rand || j === SY ? 0 : (rausch(j, i + 9) - 0.5) * 0.16);
      return [seite * x, y, VORN + (rand ? 0 : (rausch(i + 3, j + 5) - 0.5) * 0.17)];
    },
    l = [];
  for (let i = 0; i < SX; i++) for (let j = 0; j < SY; j++) {
    const q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)];
    if (seite < 0) q.reverse();
    l.push(...((i + j) % 2 ? viereck(...q) : viereck(q[1], q[2], q[3], q[0])));
  }
  // eine Farbe je Dreieck: Schichtgrenzen laufen in Facetten
  let n = 0, x = 0, y = 0;
  b.dreiecke(l, (c, px, py) => {
    if (n++ % 3 === 0) ((x = px), (y = py));
    schicht(c, x, y, H);
  }, { rausch: 0.13 });
  // Seitenfläche zum Schacht und Boden der Halle
  b.kasten(0.06, H + 1.6, VORN - HINTEN - 0.06, 0x3d4242, { p: [seite * (SCHACHT + 0.03), unten / 2, (VORN + HINTEN) / 2 - 0.05] });
  b.kasten(breit, 0.3, VORN - HINTEN, 0x7b6246, { p: [seite * (x0 + breit / 2), -0.152, (VORN + HINTEN) / 2 - 0.01], rausch: 0.05 });
  for (let i = 0; i < 46; i++) {
    const w = 0.92 + rausch(i, 4) * 0.05;
    b.kasten(0.7, 0.07, VORN - HINTEN + 0.1, i % 2 ? HOLZ : HOLZ_HELL,
      { p: [seite * (SCHACHT + 0.42 + i * 0.74), 0.0, (VORN + HINTEN) / 2 + 0.03], s: [w, 1, 1], rausch: 0.05 });
  }
}
function schachtBau(b, H) {
  const unten = -H - 1.6, mitte = unten / 2;
  b.kasten(2 * SCHACHT + 0.2, H + 1.6, 0.1, 0x39403e, { p: [0, mitte, HINTEN - 0.05] });
  // Verzug: Bretter an der Rückwand
  for (let i = 0; i < 7; i++) b.kasten(0.44, H + 1.5, 0.05,
    (c, x, y) => c.set(i % 2 ? 0x5b4632 : 0x523e2c).multiplyScalar(1 - Math.min(0.45, (-y / H) * 0.45)),
    { p: [-1.45 + i * 0.483, mitte, HINTEN + 0.04] });
  const jochs = Math.round(H / 2.2);
  for (let i = 0; i <= jochs; i++) {
    const y = -0.5 - (i / jochs) * (H + 0.2);
    b.kasten(2 * SCHACHT, 0.2, 0.18, HOLZ_TIEF, { p: [0, y, HINTEN + 0.15], rausch: 0.04 });
    for (const s of [-1, 1]) b.stange([s * 1.55, y - 0.1, HINTEN + 0.16], [s * 1.0, y - 0.62, HINTEN + 0.12], 0.05, HOLZ_TIEF, { n: 6 });
  }
  for (const s of [-1, 1]) {
    b.kasten(0.2, H + 1.6, 0.2, HOLZ, { p: [s * SCHACHT, mitte - 0.02, VORN + 0.02], rausch: 0.06 });
    for (let i = 0; i <= jochs; i++) b.kasten(0.26, 0.09, 0.26, EISEN, { p: [s * SCHACHT, -0.7 - (i / jochs) * H, VORN + 0.02] });
  }
  // Schachtsohle
  b.kasten(2 * SCHACHT, 0.6, 2.7, 0x2c393c, { p: [0, unten + 0.3, -0.4] });
  for (let i = 0; i < 9; i++) b.brocken(0.16 + rausch(i, 2) * 0.16, 0x55676a, { p: [-1.4 + i * 0.35, unten + 0.66, -0.9 + rausch(i, 7) * 1.4] });
}
function halle(b) {
  // Rückwand mit Gewölbe und Decke
  const l = [], N = 122, M = 9,
    p = (i, j) => {
      const x = -WEIT + (i / N) * 2 * WEIT, r = i && j && i < N ? 1 : 0;
      return [x + r * (rausch(i, j) - 0.5) * 0.3, (j / M) * (HALLE + 0.7) - 0.1, HINTEN - 0.12 + r * (rausch(j, i) - 0.5) * 0.34];
    };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) l.push(...viereck(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)));
  let n = 0, hell = 1;
  b.dreiecke(l, (c, x, y) => {
    if (n++ % 3 === 0) hell = 1 - Math.max(0, y) * 0.07;
    c.set(0x6a5644).multiplyScalar(hell);
  }, { rausch: 0.14 });
  const d = [], q = (i, j) => {
    const x = -WEIT + (i / N) * 2 * WEIT;
    return [x, HALLE + 0.25 - Math.abs(Math.sin(i * 1.9)) * 0.28 + (j ? 0 : 0.05) + rausch(i, j) * 0.14, [VORN + 0.1, -0.4, HINTEN - 0.2][j]];
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < 2;
    j++) d.push(...viereck(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)).map((t) => [...t].reverse()));
  b.dreiecke(d, 0x4d3e33, { rausch: 0.12 });
  const f = [];
  for (let i = 0; i < N; i++) f.push(...viereck(q(i, 0), q(i + 1, 0), [q(i + 1, 0)[0], HALLE + 5, VORN + 0.12],
    [q(i, 0)[0], HALLE + 5, VORN + 0.12]));
  b.dreiecke(f, 0x7a6146, { rausch: 0.12 });
  // Stollen links und rechts, aus denen die Monster kommen
  for (const s of [-1, 1]) {
    const x = s * 5.7;
    b.dazu(new THREE.CircleGeometry(1.35, 28, 0, Math.PI), 0x1b1613, { p: [x, 1.25, HINTEN + 0.18] });
    b.kasten(2.7, 1.3, 0.02, 0x1b1613, { p: [x, 0.62, HINTEN + 0.17] });
    for (const t of [-1, 1]) b.kasten(0.24, 2.1, 0.3, HOLZ, { p: [x + t * 1.4, 1.03, HINTEN + 0.26], r: [0, 0, t * 0.05] });
    b.kasten(3.3, 0.28, 0.36, HOLZ_HELL, { p: [x, 2.2, HINTEN + 0.28] });
  }
  // Fördergerüst: vier Stützen, Querbalken, Streben
  for (const s of [-1, 1]) {
    b.kasten(0.2, HALLE - 0.45, 0.2, HOLZ, { p: [s * 1.86, HALLE / 2 - 0.2, -1.1], rausch: 0.05 });
    b.stange([s * 1.84, 3.05, -1.05], [s * 0.95, 4.0, -0.4], 0.075, HOLZ_TIEF, { n: 7 });
    b.kasten(0.2, 0.2, 1.3, HOLZ_TIEF, { p: [s * 1.86, HALLE - 0.42, -0.6] });
  }
  b.kasten(4.3, 0.3, 0.34, HOLZ_HELL, { p: [0, HALLE - 0.38, -0.1], rausch: 0.05 });
  for (const s of [-1, 1]) b.kasten(0.09, 0.36, 0.4, EISEN, { p: [s * 1.6, HALLE - 0.38, -0.1] });
  b.kasten(0.5, 0.36, 0.42, EISEN, { p: [0, HALLE - 0.38, -0.1] });
  b.ring(0.11, 0.035, MESSING, { p: [0, HALLE - 0.62, -0.1], r: [0, Math.PI / 2, 0], n: 18 });
  // Fässer und Pilze, wo keine Monster stehen
  for (const [x, z] of [[-7.6, -1.1], [-8.35, -0.9], [7.9, -1.0]]) {
    b.rolle(0.32, 0.32, 0.8, HOLZ, { p: [x, 0.43, z], n: 16 }).ring(0.33, 0.03, EISEN, { p: [x, 0.62, z], r: [Math.PI / 2, 0, 0] }).ring(0.33, 0.03,
      EISEN, { p: [x, 0.25, z], r: [Math.PI / 2, 0, 0] });
  }
  for (const [x, y, k] of [[-6.85, 0.03, 1], [-7.12, 0.03, 0.65], [3.72, 0.03, 0.7]]) pilz(b, x, y, HINTEN + 0.35, k);
}
function pilz(b, x, y, z, k) {
  b.rolle(0.05 * k, 0.08 * k, 0.3 * k, 0xe7dcc0, { p: [x, y + 0.15 * k, z], n: 10 });
  b.dazu(new THREE.SphereGeometry(0.2 * k, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x7fb79a,
    { p: [x, y + 0.27 * k, z], s: [1, 0.8, 1], oben: 0xb7dcbc });
}
/** Dinge im Fels: Ammonit, Knochen, Kristalle, Wurzeln. Nur neben dem Spielfeld */
function funde(b, H) {
  const z = VORN + 0.1, ammonit = (x, y, k) => {
    for (let i = 0; i < 26; i++) {
      const a = i * 0.42, r = (0.06 + i * 0.022) * k;
      b.kugel((0.035 + i * 0.0052) * k, i % 2 ? 0xcdb488 : 0xb99d6e,
        { p: [x + Math.cos(a) * r, y + Math.sin(a) * r, z], n: 10, m: 8, s: [1, 1, 0.55] });
    }
  };
  ammonit(-5.3, -H * 0.32, 1);
  ammonit(6.6, -H * 0.86, 0.75);
  // Fischskelett
  const fx = 6.3, fy = -H * 0.4, knochen = 0xd8c9a2;
  b.stange([fx - 0.95, fy, z], [fx + 0.8, fy + 0.08, z], 0.035, knochen);
  for (let i = 0; i < 8; i++) {
    const x = fx - 0.45 + i * 0.16, l = 0.36 - Math.abs(i - 2.5) * 0.045;
    for (const s of [-1, 1]) b.stange([x, fy + 0.03, z], [x + 0.11, fy + 0.03 + s * l, z], 0.022, knochen, { r2: 0.012 });
  }
  b.kugel(0.24, knochen, { p: [fx - 1.05, fy, z], s: [1.25, 0.9, 0.4], n: 16 }).kugel(0.05, 0x3f4b46, { p: [fx - 1.12, fy + 0.06, z + 0.09], n: 10 });
  for (const s of [-1, 1]) b.stange([fx + 0.8, fy + 0.08, z], [fx + 1.12, fy + 0.08 + s * 0.3, z], 0.035, knochen, { r2: 0.015 });
  // Kristalle in der Tiefe, grünlich
  for (const [x, y] of [[-6.4, -H * 0.8], [-4.4, -H * 0.97], [5.0, -H * 0.99]])
    for (let i = 0; i < 6; i++) b.rolle(0, 0.09, 0.5 + rausch(i, 1) * 0.4, 0x7fcfb0,
      { p: [x + (i - 2.5) * 0.13, y + 0.1, z - 0.05], r: [0.35, 0, (2.5 - i) * 0.26], n: 6, flach: true });
  for (const [x, y] of [[-3.9, -H * 0.55], [-7.2, -H * 0.5], [4.6, -H * 0.17], [5.4, -H * 0.68], [-4.6, -H * 0.12], [7.6, -H * 0.6]])
    for (let i = 0; i < 3; i++) b.brocken(0.13 + rausch(i, x) * 0.13, 0x9aa08e,
      { p: [x + rausch(i, 3) * 0.7, y + rausch(i, 5) * 0.4, z - 0.08], s: [1.2, 0.8, 0.6] });
}
/** Messlatte links am Schacht: Striche je Meter, alle 5 und 10 m länger */
function latte(b, H, tief) {
  const x = -SCHACHT - 0.33, z = VORN + 0.12;
  b.kasten(0.4, H + 0.3, 0.07, 0xe5d3a6, { p: [x, -H / 2, z], rausch: 0.03 });
  for (let d = 0; d <= tief; d++) {
    const l = d % 10 === 0 ? 0.4 : d % 5 === 0 ? 0.2 : 0.11;
    b.kasten(l, d % 10 === 0 ? 0.03 : 0.018, 0.012, 0x3a2e22, { p: [x + 0.2 - l / 2, (-d / tief) * H, z + 0.04] });
  }
}
/** Goldnische: Brett, Rahmen, dunkle Höhlung. Ursprung ist die Mitte des Bretts in der Schnittfläche */
export function nische() {
  const b = new Bau();
  b.dazu(new THREE.CircleGeometry(0.4, 24), 0x17191a, { p: [0, 0.36, 0.11], s: [1, 0.95, 1] });
  for (let i = 0; i < 9; i++) {
    const a = -0.35 + (i / 8) * (Math.PI + 0.7);
    b.brocken(0.12, 0x8b8f80, { p: [Math.cos(a) * 0.43, 0.36 + Math.sin(a) * 0.41, 0.08], s: [1, 1, 0.7] });
  }
  b.kasten(1.0, 0.07, 0.34, HOLZ_HELL, { p: [0, -0.035, 0.2] });
  for (const s of [-1, 1]) b.stange([s * 0.36, -0.06, 0.32], [s * 0.36, -0.24, 0.08], 0.03, HOLZ_TIEF);
  return b.netz();
}
export function lore() {
  const b = new Bau();
  b.dreiecke([...viereck([-0.62, 0.72, 0.42], [-0.46, 0.2, 0.32], [0.46, 0.2, 0.32], [0.62, 0.72, 0.42]),
    ...viereck([0.62, 0.72, 0.42], [0.46, 0.2, 0.32], [0.46, 0.2, -0.32], [0.62, 0.72, -0.42]),
    ...viereck([-0.62, 0.72, -0.42], [-0.46, 0.2, -0.32], [-0.46, 0.2, 0.32], [-0.62, 0.72, 0.42]),
      ...viereck([0.62, 0.72, -0.42], [0.46, 0.2, -0.32], [-0.46, 0.2, -0.32], [-0.62, 0.72, -0.42])], 0x4f6466);
  b.kasten(1.1, 0.04, 0.74, 0x26302f, { p: [0, 0.58, 0] });
  for (const z of [-0.42, 0.42]) b.kasten(1.32, 0.07, 0.07, 0x7d8f8d, { p: [0, 0.73, z] });
  for (const x of [-0.62, 0.62]) b.kasten(0.07, 0.07, 0.9, 0x7d8f8d, { p: [x, 0.73, 0] });
  for (const x of [-0.3, 0.3]) for (const z of [-0.36, 0.36]) b.rolle(0.16, 0.16, 0.07, 0x33393a,
    { p: [x, 0.17, z], r: [Math.PI / 2, 0, 0], n: 18 }).rolle(0.05, 0.05, 0.09, MESSING, { p: [x, 0.17, z], r: [Math.PI / 2, 0, 0], n: 10 });
  return b.netz({ beidseitig: true });
}
/** Grubenlaterne, hängt an einem Seil der Länge l. Ursprung ist die Aufhängung */
export function laterne(l) {
  const g = new THREE.Group(), b = new Bau();
  b.stange([0, 0, 0], [0, -l, 0], 0.018, 0x2f2a25);
  b.rolle(0.05, 0.15, 0.1, EISEN, { p: [0, -l - 0.05, 0], n: 14 }).rolle(0.15, 0.15, 0.05, EISEN, { p: [0, -l - 0.42, 0], n: 14 });
  for (let i = 0; i < 4; i++) b.stange([Math.cos(i * 1.57 + 0.78) * 0.13, -l - 0.1, Math.sin(i * 1.57 + 0.78) * 0.13],
    [Math.cos(i * 1.57 + 0.78) * 0.13, -l - 0.4, Math.sin(i * 1.57 + 0.78) * 0.13], 0.014, EISEN, { n: 5 });
  const glas = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.28, 14), new THREE.MeshBasicMaterial({ color: 0xffdf95, toneMapped: false }));
  glas.position.y = -l - 0.25;
  g.add(b.netz(), glas, schein(1.9, -l - 0.25));
  return g;
}
let scheinTextur = null;
/** weicher Lichthof */
export function schein(gross, y = 0, staerke = 0.5) {
  scheinTextur ??= leinwand(128, 128, (g) => {
    const v = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    v.addColorStop(0, "rgba(255,214,130,1)");
    v.addColorStop(0.3, "rgba(255,190,96,.42)");
    v.addColorStop(1, "rgba(255,170,70,0)");
    g.fillStyle = v;
    g.fillRect(0, 0, 128, 128);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: scheinTextur, transparent: true, opacity: staerke, depthWrite: false,
    blending: THREE.AdditiveBlending }));
  s.scale.setScalar(gross);
  s.position.set(0, y, 0.1);
  return s;
}
export const scheinWeg = () => (scheinTextur = null);
/** Alles Feste für einen Schacht der Höhe H (Einheiten) und Tiefe `tief` (Meter) */
export function bergwerk(H, tief) {
  const g = new THREE.Group(), b = new Bau();
  wand(b, -1, H);
  wand(b, 1, H);
  schachtBau(b, H);
  halle(b);
  g.add(b.netz());
  funde(b, H);
  latte(b, H, tief);
  g.add(b.netz());
  for (const [x, l] of [[-3.05, 0.75], [3.05, 0.75], [-6.9, 0.9], [6.9, 0.9]]) {
    const n = laterne(l);
    n.position.set(x, HALLE + 0.15, -0.55);
    g.add(n);
  }
  const anzahl = Math.max(2, Math.round(H / 3.6));
  for (let i = 0; i < anzahl; i++) {
    const n = laterne(0.14);
    n.position.set(i % 2 ? 1.12 : -1.12, -1.1 - (i / anzahl) * H, HINTEN + 0.42);
    g.add(n);
  }
  return g;
}
