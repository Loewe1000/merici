import * as THREE from 'three';
import { MAT } from '../engine.js';
import { Kit, surf, hash } from '../gfx/materials.js';
import { PI, wassersaum } from './common.js';
import { terrainHeight, pathDist, moatDist, cliffEdge, MOAT } from './terrain.js';
// ------------------------------------------------------------------ Umgebung: Ankunftsweg, Burggraben, Klippenpfad, Meer
const BLOCK = surf('block', 0x7d7a73, { moos: 0.9 }), LICHT = surf('licht', 0xffb455), KALK = surf('putz', 0xb9b3a6), ROT = surf('putz', 0x6d2b25), SCHILF = surf('stoff', 0x4d5632, { moos: 0 });
let sd = 7411; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; // eigener fester Zufall, damit andere Räume unverändert bleiben

export function environment(E, api) {
  const gy = terrainHeight;
  const land = E.buildTerrain({
    x0: -150, z0: -112, x1: 126, z1: 68, step: 1, fn: terrainHeight,
    holes: [[-32, 16, -30, 21], [32, -1, 36, 1]], // Treppenschächte: Brunnen, Mausoleum
    skip: [[-12, -10, 12, 12], [-3, 12, 3, 15], [-46, -12, -12, 14], [-46, -26, -14, -12], [-10, -32, 10, -10], [10, -32, 28, -14], [-112, 22, -80, 64], [-80, 34, -56, 46], [-105, 62, -87, 68]], // unter gepflasterten Böden kein Gelände (kein Flimmern)
    color: (c, x, z, y, slope) => {
      const r = hash(x, z), p = pathDist(x, z), m = moatDist(x, z), weg = z < 29 ? 2.1 : 1.5;
      c.setRGB(0.20 + r * 0.05, 0.31 + r * 0.07, 0.15 + r * 0.04);
      if (slope > 0.55) c.setRGB(0.33 + r * 0.05, 0.32 + r * 0.05, 0.30 + r * 0.05);
      if (z > 49 && y < -0.6) x < -10 ? c.setRGB(0.33, 0.32, 0.30) : c.setRGB(0.42 + r * 0.06, 0.38 + r * 0.05, 0.28 + r * 0.04);
      if (m < 6.2 + r * 0.5) c.setRGB(...(r > 0.5 ? [0.35, 0.34, 0.32] : [0.38, 0.32, 0.24])); // Uferböschung: Schlamm und Steine
      if (p < weg + r * 0.7 && y > -0.4) c.setRGB(0.40 + r * 0.06, 0.34 + r * 0.05, 0.25 + r * 0.04);
      if (x > 12 && x < 29 && Math.abs(z) < 1.4) c.setRGB(0.36 + r * 0.05, 0.31 + r * 0.05, 0.24 + r * 0.04);
    },
  });
  wieseMelden(land);
  // Meer (zuerst angelegt, gfx/nature.js sucht es an erster Stelle) und Burggraben
  E.mesh(new THREE.PlaneGeometry(700, 409), MAT.water, 0, -1.5, 252.5, { cast: false }).rotation.x = -PI / 2;
  E.mesh(new THREE.PlaneGeometry(56, 13.4), MAT.water, (MOAT.x0 + MOAT.x1) / 2, MOAT.water, MOAT.z, { cast: false }).rotation.x = -PI / 2;
  for (const [a, b] of [[MOAT.x0, -2.36], [2.36, MOAT.x1]]) E.collider(a, 12.6, b, 25.5, -3, 5).noTop = true; // hoch und ohne Oberseite: niemand steht über dem Wasser in der Luft
  for (const x of [MOAT.x0, MOAT.x1]) E.colliderC(x, MOAT.z, 5.2, -3, 5).noTop = true;
  // Spielgrenzen
  E.collider(-125, -90, -124, 90); E.collider(104, -90, 105, 90); E.collider(-125, -91, 105, -90); E.collider(-125, 58.6, -104.5, 59); E.collider(-87.5, 58.6, 105, 59);
  wassersaum(E, -11, 104, 50, gy);

  const k = new Kit(); ufer(E, k); vorwerk(E, k); klippenpfad(E, k, api); leuchtturm(k); E.kit(k);

  for (let x = -84; x < 100; x += 9) { const xx = x + rnd() * 4, zz = 57 + rnd() * 3; if (xx < -52 || xx > -8) E.rock(xx, gy(xx, zz), zz, 1.8 + rnd() * 2, { sy: 0.7, mat: rnd() > 0.5 ? MAT.rock : MAT.rock2 }); }
  [[-15, 34.5], [-10.5, 32.5], [13.5, 32], [18, 34], [15.5, 38], [44, 24], [48, 36], [30, 48], [55, 20], [52, -24], [45, -45], [20, -62], [-30, -42], [-55, -10], [-60, 10], [-58, -38], [60, -60], [-20, -70], [10, -72], [70, 30], [80, -22], [-70, -60], [-9.5, 53.5], [-16, 38.5], [-24, 37], [-33, 37.5], [-41, 36.5], [22, 40], [-66, 2], [-75, -25], [34, -66], [62, 44], [-6.6, 51.2], [38, 27], [-23, 31]]
    .forEach(([x, z]) => E.tree(x, z, 0.9 + rnd() * 0.7));
  [[-9, 30, 1.2], [9.5, 29.2, 0.9], [-18.5, 41, 1.1], [24, 30, 1.5], [-49, 45.6, 1.1], [50, 0, 1.4], [-60, -20, 1.6], [0, -68, 1.3], [38, 40, 1.0], [-22, 27.5, 1.1], [6.6, 37, 0.7], [8.8, 45.6, 1.25], [9.8, 43.9, 0.7], [15, 51.8, 1.3], [13, 49.6, 1.0], [17.6, 51.2, 0.9], [14.6, 47, 0.9], [12.2, 46.6, 0.6], [16.8, 47.6, 0.7], [-37, 41.5, 1.3]].forEach(([x, z, r]) => E.rock(x, gy(x, z) + r * 0.15, z, r, { sy: 0.7, collide: true, mat: MAT.rock2 }));
  E.colliderC(-49, 45.6, 0.9, 0, 6).noTop = true; // auf den Findling am Höhlenschild kommt niemand, dahinter säße man fest
  [[-6.5, 34], [4, 47], [-26, 40.5], [11.5, 34], [-31.5, 41.4], [10.6, 40.9], [7.8, 33.6]].forEach(([x, z], i) => E.deco(i % 2 ? 'kn_stump' : 'kn_log', x, gy(x, z) + (i % 2 ? (i === 1 ? -0.50 : 0) : 0.3), z, i * 1.3, 3)); // auf dem zweiten Stumpf liegt ein Siegel
  for (let i = 0; i < 90; i++) { const x = -60 + rnd() * 110, z = 14 + rnd() * 42, y = gy(x, z); if (y !== 0 && y > -3 && (Math.abs(x) > 2.6 || z > 28)) E.pebble(x, y, z, 0.12 + rnd() * 0.3); }
  E.wegweiser(-3.3, 43.6, [{ text: 'Höhle im Burgfelsen', dir: 1.5 * PI }, { text: 'Burgtor', dir: PI }]);
  E.lantern(3.1, 45.4); E.lantern(-5.4, 36.2); E.lantern(-11.4, 45.7); E.lantern(-21, 47.7); E.lantern(-39.5, 46.8); E.lantern(-48.2, 43.8);
}

// gfx/nature.js erkennt das Gelände an einem Farb-Attribut mit mehr als 60000 Punkten und liest die Farbe je Dreiecksecke. Das neue Gelände ist indiziert und liefert Gewichte (aW): ohne diese Brücke fehlen Gras, Farne und Wald.
// Die Farbe wird erst beim Lesen bestimmt, weil andere Räume noch Dreiecke aus dem Index schneiden. Entfällt, sobald nature.js selbst E.terrainMesh und aW nutzt.
function wieseMelden(m) {
  const g = m.geometry, w = g.attributes.aW, alt = g.attributes.position; if (g.attributes.color) return;
  if (alt.count <= 60000) for (const a of ['position', 'normal', 'aW']) { const o = g.attributes[a], q = new o.array.constructor(60030 * o.itemSize); q.set(o.array); for (let i = alt.count; i < 60030; i++) q.set(o.array.subarray(o.array.length - o.itemSize), i * o.itemSize); g.setAttribute(a, new THREE.BufferAttribute(q, o.itemSize, o.normalized)); } // unbenutzte Kopien des letzten Punkts
  const c = new THREE.BufferAttribute(new Uint8Array(3), 3, true), P = g.attributes.position, wiese = i => { const v = g.index.getX(i); return w.getX(v) > 0.55 && pathDist(P.getX(v), P.getZ(v)) > 1.2; };
  c.getX = i => (wiese(i) ? 0.21 : 0.40); c.getY = i => (wiese(i) ? 0.32 : 0.34); c.getZ = i => (wiese(i) ? 0.16 : 0.25); g.setAttribute('color', c);
}

// Ufer des Grabens: Felsbrocken an der Wasserlinie, Schilf, ein vertäutes Boot
function ufer(E, k) {
  for (const [x, z, r] of [[-19.6, 21, 1.1], [-16.5, 25.6, 0.8], [-10.2, 25.5, 0.9], [-4.4, 25.6, 0.7], [5.3, 25.7, 0.8], [13.4, 25.8, 1.0], [21, 25.4, 0.8], [28.6, 25, 1.2], [32, 19, 1.0], [15.5, 14.9, 0.9], [23, 15, 0.8], [-17.6, 15.6, 0.9]]) E.rock(x, terrainHeight(x, z) + r * 0.1, z, r, { sy: 0.65, mat: MAT.rock2 });
  for (const [x, z, n] of [[-13, 24.7, 16], [-7.4, 24.9, 18], [8.8, 24.9, 16], [17.4, 24.8, 18], [25, 24.6, 14], [-18.5, 22.6, 14], [10.6, 16.2, 12]]) for (let i = 0; i < n; i++) {
    const a = rnd() * 7, r = Math.sqrt(rnd()) * 0.95, h = 1.0 + rnd() * 1.0, X = x + Math.cos(a) * r * 1.5, Z = z + Math.sin(a) * r * 0.6; k.at(X, MOAT.water - 0.25, Z, rnd() * 0.24 - 0.12, rnd() * 3, rnd() * 0.24 - 0.12); k.ground = MOAT.water;
    k.box(0.05, h, 0.012, SCHILF, { y: h / 2, topX: 0.004, topZ: 0.004, tint: 0.7 + rnd() * 0.7, skip: 'yY' }); if (i % 4 === 0) k.box(0.05, 0.2, 0.05, MAT.woodDark, { y: h, tint: 1.1 }); }
  k.ground = null; const b = E.model('bl_vb_boot', { x: 6.6, y: MOAT.water + 0.06, z: 23.6, ry: 0.22, s: 1.05 }); if (b) E.staticMeshes.push(b);
  k.at(4.4, terrainHeight(4.4, 26.2) + 0.35, 26.2, 0.1, 0.4); k.box(0.16, 1.3, 0.16, MAT.woodDark, { topX: 0.06, topZ: 0.06 }); // Pflock
  seil(k, [4.4, 0.05, 26.2], [5.0, MOAT.water + 0.5, 23.95], 0.5, 0.03, MAT.hay);
}
export function seil(k, a, b, sack, d, mat, n = 9) { // durchhängendes Seil
  const P = i => { const t = i / n; return a.map((v, j) => v + (b[j] - v) * t - (j === 1 ? sack * 4 * t * (1 - t) : 0)); };
  for (let i = 0; i < n; i++) { const p = P(i), q = P(i + 1), v = q.map((w, j) => w - p[j]), l = Math.hypot(...v); k.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, -Math.asin(v[1] / l), Math.atan2(v[0], v[2])); k.box(d, d, l + d * 0.5, mat, { skip: 'zZ', seed: i }); }
}

// Reste des alten Vorwerks beiderseits des Wegs: rechts wächst Geheimschrift, links hängt das Namensschild
export function truemmer(k, x0, x1, z, dick, hoehe, s0 = 1) { // Mauerrest aus einzelnen Quadern mit gebrochener Krone
  const y0 = Math.min(terrainHeight(x0, z), terrainHeight(x1, z)) - 0.25; k.ground = y0 + 0.25; let y = y0;
  for (let r = 0; y < y0 + 5; r++) { const h = 0.36 + 0.12 * hash(r, s0); let x = x0 - (r % 2) * 0.3 * hash(r, 3); for (let i = 0; x < x1 - 0.12; i++) { const w = Math.min(x1 - x, 0.55 + 0.5 * hash(r, i, s0)), m = x + w / 2; if (y + h * 0.6 < y0 + hoehe((m - x0) / (x1 - x0)) ) { k.at(m, y + h / 2, z + 0.03 * (hash(i, r) - 0.5), 0, 0.02 * (hash(i, r, 2) - 0.5)); k.box(w - 0.012, h - 0.012, dick + 0.05 * hash(i, r, 4), BLOCK, { seed: r * 7 + i, tint: 0.75 + 0.45 * hash(i, r, 5) }); } x += w; } y += h; }
  k.ground = null;
}
function vorwerk(E, k) {
  truemmer(k, -7.4, -3.1, 31, 0.75, t => 1.5 + 2.3 * Math.sin(Math.min(1, t * 1.25) * 1.5), 1); truemmer(k, 3.1, 7.2, 31, 0.75, t => 3.5 - 2.3 * t * t, 2);
  E.collider(-7.4, 30.6, -3.1, 31.4, -1, 3); E.collider(3.1, 30.6, 7.2, 31.4, -1, 3);
  for (const [x, z, r] of [[-7.9, 31.9, 0.5], [-5.2, 29.9, 0.42], [7.7, 30.2, 0.55], [6.1, 32.1, 0.36]]) { k.at(x, terrainHeight(x, z) + r * 0.3, z, 0.3, x * 2, 0.2); k.box(r * 1.5, r, r, BLOCK, { seed: x, tint: 0.9 }); }
  for (const s of [-1, 1]) { k.at(-4.75 + s * 1.05, 3.12, 31.44); k.box(0.05, 0.05, 0.35, MAT.iron); k.box(0.028, 0.5, 0.028, MAT.iron, { y: -0.24, z: 0.12 }); } // Haken und Kettenstücke
  E.label('Crypto-Castle', { x: -4.75, y: 2.55, z: 31.56, w: 2.7, h: 0.62, bg: '#5a3d24', fg: '#f0dfb2' }).rotation.z = 0.02;
}

// Klippenpfad: Geländer zur See, Aussichtskanzel mit Bank, Felsen in der Wand
function klippenpfad(E, k, api) {
  const P = []; for (let x = -9.5; x >= -49.6; x -= 1.9) { const zz = Math.min(cliffEdge(x) - 0.75, x > -12 ? 50 : 60), z = x < -44 ? zz - (-44 - x) * 0.42 : zz; P.push([x, terrainHeight(x, z), z]); }
  for (const [x, z] of [[-51.2, 46.75], [-52.75, 47.25]]) P.push([x, terrainHeight(x, z), z]); // bis an den Findling vor der Höhle, sonst rutscht man dort unter das Gelände
  P.forEach(([x, y, z], i) => { const h = 1.12 + 0.06 * hash(i, 4); k.ground = y; k.at(x, y - 0.25, z, 0.08 * (hash(i) - 0.5), i * 0.7, 0.08 * (hash(i, 2) - 0.5)); k.box(0.15, h + 0.25, 0.15, MAT.woodDark, { y: (h + 0.25) / 2, topX: 0.055, topZ: 0.055, seed: i, tint: 0.9 + 0.5 * hash(i, 7) });
    if (!i) return; const q = P[i - 1]; for (const [yy, d] of [[0.96, 0.1], [0.52, 0.085]]) { const a = [q[0], q[1] + yy + 0.05 * (hash(i, yy) - 0.5), q[2] + 0.07], b = [x, y + yy + 0.05 * (hash(i, yy, 2) - 0.5), z + 0.07], v = b.map((w, j) => w - a[j]), l = Math.hypot(...v); k.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, -Math.asin(v[1] / l), Math.atan2(v[0], v[2])); k.box(0.07, d, l + 0.16, MAT.wood, { seed: i * 3 + yy, tint: 0.7 + 0.5 * hash(i, yy, 3) }); }
    for (let s = 0; s < 2; s++) { const t0 = s / 2, t1 = (s + 1) / 2, za = q[2] + (z - q[2]) * t0, zb = q[2] + (z - q[2]) * t1, xa = q[0] + (x - q[0]) * t0, xb = q[0] + (x - q[0]) * t1; E.collider(Math.min(xa, xb) - 0.05, Math.min(za, zb) - 0.12, Math.max(xa, xb) + 0.05, Math.max(za, zb) + 0.16, Math.min(y, q[1]) - 0.3, Math.max(y, q[1]) + 5).noTop = true; } }); // hoch genug, dass man auch von der Bank oder einem Findling aus nicht hinüberspringt
  const p0 = P[0], pn = P[P.length - 1]; E.collider(p0[0] - 0.1, p0[2] - 0.1, p0[0] + 0.2, 58.6, -4, 6).noTop = true; E.collider(pn[0] - 0.2, pn[2] - 0.1, pn[0] + 0.1, 58.6, -4, 6).noTop = true; // zum Klippenfuß kommt niemand
  for (let i = 0; i < 7; i++) E.rock(p0[0] + 0.3 + 0.35 * Math.sin(i * 2), terrainHeight(p0[0], p0[2] + 0.9 + i * 1.25) + 0.1, p0[2] + 0.9 + i * 1.25, 0.75 + 0.3 * hash(i, 3), { sy: 0.8, mat: MAT.rock2 });
  k.ground = null;
  for (let x = -11.5, i = 0; x > -52; x -= 3.1, i++) { const z = cliffEdge(x) + 1.9 + hash(i, 1) * 1.3, r = 1.5 + 1.1 * hash(i, 2); E.rock(x, -1.5 + 0.9 * hash(i, 3), z, r, { sy: 0.85 + 0.5 * hash(i, 5), mat: i % 3 ? MAT.rock : MAT.rock2 }); }
  for (const [x, z, r, sy] of [[-20, 60.5, 2.1, 1.3], [-22.6, 62, 1.5, 0.9], [-38.5, 63, 2.8, 1.5], [-41.5, 61, 1.6, 0.9], [-9, 66, 2.2, 1.0], [-55, 72, 3.4, 1.4]]) E.rock(x, -2.0, z, r, { sy, mat: MAT.rock }); // Klippen im Wasser
  // Kanzel: Bank mit Blick auf den Leuchtturm
  const bx = -28, bz = 49.1, by = terrainHeight(bx, bz); k.ground = by;
  for (const s of [-1, 1]) { k.at(bx + s * 0.72, by, bz); k.box(0.34, 0.46, 0.42, BLOCK, { y: 0.2, seed: s + 4, tint: 0.95 }); k.at(bx + s * 0.72, by + 0.4, bz - 0.24, -0.16); k.box(0.09, 1.0, 0.08, MAT.woodDark, { y: 0.3 }); }
  k.at(bx, by, bz); for (const z of [-0.12, 0.1]) k.box(1.9, 0.07, 0.2, MAT.wood, { y: 0.47, z, seed: z * 9, tint: 1.05 }); for (const y of [0.72, 0.95]) { k.at(bx, by + y, bz - 0.22 - (y - 0.4) * 0.16, -0.16); k.box(1.9, 0.16, 0.05, MAT.wood, { seed: y * 9, tint: 0.95 }); }
  E.collider(bx - 0.95, bz - 0.34, bx + 0.95, bz + 0.22, by, by + 1);
  E.lantern(-30.4, 48.7);
}

// Leuchtturm auf einem Riff weit draußen, der Lichtpunkt am Horizont
function leuchtturm(k) {
  const X = -40, Z = 122; k.ground = -1.5; k.at(X, 0, Z);
  k.lathe([[9, -2.4], [7.4, -0.4], [5.2, 1.0], [3.4, 1.9], [0.01, 2.1]], 9, MAT.rock, { weich: false }); k.at(X + 7, 0, Z - 2); k.lathe([[4, -2.4], [2.6, -0.2], [0.01, 0.9]], 7, MAT.rock2, { weich: false }); k.at(X, 0, Z);
  const R = [2.5, 2.3, 2.12, 1.96, 1.82, 1.7]; for (let i = 0; i < 5; i++) k.lathe([[R[i], 1.6 + i * 2.7], [R[i + 1], 1.6 + (i + 1) * 2.7]], 14, i % 2 ? ROT : KALK);
  k.lathe([[1.7, 14.9], [2.5, 15.4], [2.5, 15.7], [0.01, 15.7]], 14, MAT.stoneDark, { ring: true }); k.lathe([[1.25, 15.7], [1.25, 17.6]], 10, LICHT, { ring: true, tint: 1.6 }); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; k.at(X + Math.sin(a) * 1.3, 16.65, Z + Math.cos(a) * 1.3, 0, a); k.box(0.09, 1.95, 0.09, MAT.iron); k.at(X + Math.sin(a) * 2.42, 16.1, Z + Math.cos(a) * 2.42, 0, a); k.box(0.07, 0.9, 0.07, MAT.iron); }
  k.at(X, 0, Z); k.lathe([[1.8, 17.55], [1.75, 17.75], [0.9, 18.9], [0.12, 19.5], [0.05, 20.8]], 12, ROT, { ring: true }); k.lathe([[2.42, 16.5], [2.42, 16.58]], 14, MAT.iron, { ring: true });
}
