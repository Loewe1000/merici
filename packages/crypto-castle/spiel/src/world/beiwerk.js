// Beiwerk an kahlen Wänden im Freien und im Turm: Tücher, Signalflaggen, Waffen, Räder, Reusen, Mondphasen.
// Alles steht still und landet über E.kit() in den verschmolzenen Netzen: keine neuen Texturen, Lichter oder Zeichenaufrufe. Zufall nur über hash(), die Zufallsfolge der Welt bleibt unberührt.
import * as THREE from 'three';
import { MAT } from '../engine.js';
import { surf, Kit, hash } from '../gfx/materials.js';
import { PI, N, S, W, TOWER as C } from './common.js';

const TAU = PI * 2, stoff = c => surf('stoff', c), GOLD = stoff(0xb98f3e), ROT = stoff(0x8a2b22), WEISS = stoff(0xc9c0a4), BLAU = stoff(0x2c4a86), LILA = stoff(0x4a3b8a), SEIL = stoff(0x8a7448), KORK = stoff(0xb5652c), HELL = surf('block', 0xb3aca0, { moos: 0.15 }), DUNKEL = surf('block', 0x3c3f47, { moos: 0.2 }),
  STEIN = surf('block', 0x77736f, { moos: 0.35 }), GLAS = surf('licht', 0x5f92ff), NACHT = stoff(0x1b2348), MOND = surf('licht', 0xffe0a0);

// ---- Werkzeug. Alles in der Lage (x, y, z, ry): +z zeigt von der Wand weg
const lage = (k, x, y, z, ry = 0) => { k.at(x, y, z, 0, ry); return k.m.clone(); };
const setze = (k, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { k.m.copy(m).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'ZYX')).setPosition(x, y, z)); k.nm.setFromMatrix4(k.m); return k; };
const flaeche = (k, p, z, mat, tint = 1) => { const cx = p.reduce((a, q) => a + q[0], 0) / p.length, cy = p.reduce((a, q) => a + q[1], 0) / p.length; for (let i = 0; i < p.length; i++) { const f = [[cx, cy, z], [...p[i], z], [...p[(i + 1) % p.length], z]]; k.face(f, f, mat, tint); } }; // Umriss gegen den Uhrzeigersinn, sternförmig um die Mitte
const kreis = (x, y, r, n = 14) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r]);
const stange = (k, m, a, b, d, mat, tint = 1) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), v = B.clone().sub(A), l = v.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); k.m.copy(m).multiply(new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))); k.nm.setFromMatrix4(k.m); k.box(d, l, d, mat, { seed: l * 7, tint }); };
// Tuch mit Falten und spitzem Saum, Oberkante bei y = 0; bild(k) malt flache Zeichen davor
function tuch(k, m, w, h, mat, saum, bild) {
  const nx = 8, falte = u => 0.055 + 0.022 * Math.sin(u * 3 * TAU), P = (u, v) => [(u - 0.5) * w, -h * v - (v >= 1 ? 0.3 * (1 - Math.abs(2 * u - 1)) : 0), falte(u)]; setze(k, m);
  for (let i = 0; i < nx; i++) { const a = i / nx, b = (i + 1) / nx, rand = i === 0 || i === nx - 1; for (const [v0, v1, s] of [[0, 0.035, 1], [0.035, 0.95, rand], [0.95, 1, 1]]) { const f = [P(a, v1), P(b, v1), P(b, v0), P(a, v0)]; k.face(f, f, s ? saum : mat, 0.8 + 0.3 * (0.5 + 0.5 * Math.cos(a * 3 * TAU + 0.6))); } }
  setze(k, m, 0, 0.03, 0.06); k.box(w + 0.24, 0.07, 0.07, MAT.woodDark); for (const s of [-1, 1]) { setze(k, m, s * (w / 2 + 0.13), 0.03, 0.06); k.box(0.1, 0.1, 0.1, MAT.gold); } setze(k, m, 0, 0, 0.09); bild?.(k);
}
const flammenbild = k => { flaeche(k, [[-0.3, -1.62], [0.3, -1.62], [0.46, -1.34], [-0.46, -1.34]], 0, GOLD, 1.2); flaeche(k, [[-0.08, -1.95], [0.08, -1.95], [0.06, -1.62], [-0.06, -1.62]], 0, GOLD, 1.0); flaeche(k, [[-0.22, -1.96], [-0.22, -2.03], [0.22, -2.03], [0.22, -1.96]], 0, GOLD, 1.0);
  flaeche(k, [[-0.24, -1.28], [0.24, -1.28], [0.3, -1.02], [0.16, -0.78], [0.14, -0.94], [-0.02, -0.5], [-0.13, -0.86], [-0.2, -0.8], [-0.3, -1.04]], 0.002, ROT, 1.9); flaeche(k, [[-0.12, -1.28], [0.12, -1.28], [0.15, -1.08], [0.0, -0.8], [-0.14, -1.08]], 0.006, GOLD, 1.7); }; // Feuerschale
// Zwei gekreuzte Signalflaggen, dazwischen ein kleiner Rundschild
function flaggen(k, m, f1, f2) {
  for (const s of [-1, 1]) { stange(k, m, [-s * 0.85, -1.0, 0.07 + 0.03 * s], [s * 0.8, 1.15, 0.07 + 0.03 * s], 0.055, MAT.wood, 0.9); const c = Math.cos(-s * 0.655), n = Math.sin(-s * 0.655), q = (a, b) => [s * 0.8 + a * s * c - b * n, 1.15 + a * s * n + b * c, 0.12 + 0.03 * s + 0.02 * Math.sin(a * 9)], F = (p, mat, t) => { if (s < 0) p.reverse(); setze(k, m); k.face(p, p, mat, t); }; // die Tücher sitzen am Stockende
    F([q(0.03, -0.72), q(0.75, -0.72), q(0.75, 0)], f1, 1); F([q(0.03, -0.72), q(0.75, 0), q(0.03, 0)], f2, 1); }
  setze(k, m, 0, 0.09, 0.13, PI / 2); k.lathe([[0.3, 0], [0.3, 0.03], [0.24, 0.05]], 16, MAT.iron, { ring: true }); k.lathe([[0.24, 0.05], [0.1, 0.08], [0.001, 0.09]], 16, LILA, { ring: true }); k.lathe([[0.08, 0.08], [0.05, 0.13], [0.001, 0.14]], 10, MAT.gold, { ring: true });
}
function rad(k, m, x, y, z, r, rx = 0, rz = 0) { // Wagenrad, Achse zeigt von der Wand weg
  setze(k, m, x, y, z, rx, 0, rz); const b = k.m.clone(); setze(k, b, 0, 0, 0, PI / 2); k.lathe([[r, -0.035], [r, 0.035], [r - 0.09, 0.035], [r - 0.09, -0.035], [r, -0.035]], 20, MAT.wood, { ring: true, weich: false, tint: 0.8 }); k.lathe([[r + 0.012, -0.03], [r + 0.012, 0.03]], 20, MAT.iron, { ring: true }); k.lathe([[0.1, -0.07], [0.1, 0.09], [0.05, 0.12], [0.001, 0.12]], 9, MAT.woodDark, { ring: true });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; stange(k, b, [Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0], [Math.cos(a) * (r - 0.07), Math.sin(a) * (r - 0.07), 0], 0.045, MAT.wood, 0.85); }
}
const seil = (k, m, x, y, z, r) => { for (let i = 0; i < 4; i++) { setze(k, m, x, y - i * 0.02, z + i * 0.018, PI / 2, 0, 0); k.lathe([[r + i * 0.016, -0.02], [r + i * 0.016 + 0.02, 0], [r + i * 0.016, 0.02], [r + i * 0.016 - 0.02, 0], [r + i * 0.016, -0.02]], 14, SEIL, { ring: true, tint: 0.8 + 0.12 * i }); } };
const halter = (k, m, x, y) => { setze(k, m, x, y, 0.05); k.box(0.06, 0.06, 0.14, MAT.iron); };

// ================================================================
function binaerplatz(E) {
  const k = new Kit(); k.ground = 0;
  tuch(k, lage(k, 19.0, 4.7, -31.5, S), 1.35, 2.35, LILA, GOLD, flammenbild); flaggen(k, lage(k, 23.8, 3.15, -31.5, S), KORK, WEISS); // Nordmauer: Zeichen der Feuerwache
  tuch(k, lage(k, 19.95, 4.7, -14.5, N), 1.35, 2.35, LILA, GOLD, flammenbild);
  { const m = lage(k, 16.0, 0, -31.5, S); for (let i = 0; i < 4; i++) { const x = -0.6 + i * 0.3 + 0.05 * hash(i); stange(k, m, [x, 0.03, 0.42 - 0.03 * i], [x + 0.1, 2.0 + 0.12 * hash(i, 2), 0.05], 0.05, MAT.wood, 0.8 + 0.2 * hash(i, 3)); setze(k, m, x + 0.1, 2.05 + 0.12 * hash(i, 2), 0.05, 0.18); k.lathe([[0.03, -0.16], [0.09, -0.1], [0.1, 0.08], [0.06, 0.17], [0.001, 0.2]], 7, stoff(0x2a211a), { ring: true, weich: false }); } } // Pechfackeln zum Anzünden
  E.kit(k);
}
function kapelle(E) {
  const k = new Kit(), m = lage(k, 10.05, 0, -3.5, S); k.ground = 0;
  setze(k, m, -0.42, 1.55, 0.02); k.box(0.4, 0.3, 0.04, MAT.woodDark); k.box(0.46, 0.05, 0.1, MAT.wood, { y: 0.17, z: 0.02 }); setze(k, m, -0.42, 1.6, 0.045, PI / 2); k.lathe([[0.03, 0], [0.012, 0.03], [0.012, 0.06], [0.028, 0.075], [0.001, 0.08]], 7, MAT.gold, { ring: true }); // Schlüsselbrett neben der Tür: der Haken ist leer
  setze(k, m, -0.42, 1.47, 0.043); flaeche(k, [...kreis(0, 0, 0.034, 9)], 0, stoff(0x120c08), 1); flaeche(k, [[-0.012, -0.08], [0.012, -0.08], [0.012, 0], [-0.012, 0]], 0, stoff(0x120c08), 1); // Schatten des Schlüssels im Holz
  // Nische mit Kerzen und kleinem Gewölbe
  const X = 0.42, w = 0.27; setze(k, m, X, 1.35, 0.012); k.box(2 * w, 0.62, 0.02, DUNKEL, { y: 0.31, tint: 0.35 }); setze(k, m, X, 1.97, 0.022); flaeche(k, [[-w, 0], [w, 0], ...Array.from({ length: 7 }, (_, i) => { const a = (i + 1) / 8 * PI; return [Math.cos(a) * w, Math.sin(a) * w * 1.25]; })], 0, DUNKEL, 0.35);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { setze(k, m, X + s * (w + 0.07), 1.51 + i * 0.32, 0.06); k.box(0.15, 0.31, 0.13, HELL, { seed: i + s }); } for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * PI; setze(k, m, X + Math.cos(a) * (w + 0.07), 1.97 + Math.sin(a) * (w * 1.25 + 0.07), 0.06, 0, 0, a - PI / 2); k.box(0.17, 0.15, 0.13 + (i === 3 ? 0.03 : 0), HELL, { seed: i }); } setze(k, m, X, 1.29, 0.12); k.box(0.86, 0.13, 0.28, HELL, { seed: 5 });
  for (const [x, h, r] of [[-0.14, 0.2, 0.035], [0.0, 0.3, 0.042], [0.13, 0.14, 0.035]]) { setze(k, m, X + x, 1.355, 0.13); k.lathe([[r * 1.25, 0], [r, 0.02], [r, h], [0.001, h]], 8, WEISS, { ring: true, tint: 1.3 }); setze(k, m, X + x, 1.365 + h, 0.13); k.lathe([[0.001, 0], [0.016, 0.03], [0.008, 0.07], [0.001, 0.1]], 6, MOND, { ring: true }); }
  // Steinbank darunter
  setze(k, m, 0.12, 0, 0.3); for (const s of [-1, 1]) k.box(0.2, 0.42, 0.36, STEIN, { x: s * 0.33, y: 0.21, seed: s }); k.box(1.0, 0.1, 0.44, HELL, { y: 0.47, seed: 3 }); E.collider(9.67, -3.45, 10.67, -2.97, 0, 0.52).noTop = true;
  E.kit(k);
}
function halle(E) { // kahles Wandstück zwischen Mondfenstern und Standuhr: Rundschild mit gekreuzten Spießen
  const k = new Kit(), a = 4.29, r = 9.17; k.ground = 0; const m = lage(k, C.x + Math.sin(a) * r, 2.85, C.z + Math.cos(a) * r, a + PI);
  for (const s of [-1, 1]) { stange(k, m, [-s * 0.8, -1.35, 0.1 + 0.03 * s], [s * 0.72, 1.2, 0.1 + 0.03 * s], 0.05, MAT.wood, 0.9); setze(k, m, s * 0.75, 1.25, 0.1 + 0.03 * s, 0, 0, -s * 0.538); k.box(0.12, 0.2, 0.03, MAT.iron, { y: 0.05, topX: 0.07 }); k.box(0.14, 0.26, 0.03, MAT.iron, { y: 0.28, topX: 0.004 }); }
  setze(k, m, 0, 0, 0.15, PI / 2); k.lathe([[0.62, -0.02], [0.62, 0.04], [0.55, 0.06]], 24, MAT.gold, { ring: true }); k.lathe([[0.55, 0.05], [0.3, 0.12], [0.16, 0.14]], 24, stoff(0x1c5a52), { ring: true, tint: 1.3 }); k.lathe([[0.17, 0.13], [0.12, 0.2], [0.001, 0.23]], 14, MAT.gold, { ring: true }); for (let i = 0; i < 16; i++) { const w = i / 16 * TAU; setze(k, m, Math.cos(w) * 0.585, Math.sin(w) * 0.585, 0.21); k.box(0.035, 0.035, 0.03, MAT.iron); }
  E.kit(k, { cast: false });
}
function sternwarte(E) { // Fries über der Tür: der Mond in neun Phasen, von neu zu neu
  const k = new Kit(), Y = C.y; k.ground = null;
  for (let i = 0; i < 7; i++) { const a = (i + 7.5) / 14 * TAU, p = i / 6, r = i === 3 ? 0.36 : 0.27, m = lage(k, C.x + Math.sin(a) * 4.655, Y + 4.05, C.z + Math.cos(a) * 4.655, a), d = Math.cos(p * TAU); setze(k, m, 0, 0, 0, PI / 2); k.lathe([[r + 0.05, 0], [r + 0.045, 0.03], [r, 0.03], [r, 0.012]], 20, MAT.gold, { ring: true }); setze(k, m); flaeche(k, kreis(0, 0, r, 20), 0.012, NACHT, 0.9);
    const L = [], n = 10, s = p <= 0.5 ? 1 : -1; if (i > 0 && i < 6) { for (let j = 0; j < n; j++) { const u = -PI / 2 + j / n * PI, v = u + PI / n, f = [[s * Math.cos(u) * r * d, Math.sin(u) * r], [s * Math.cos(u) * r, Math.sin(u) * r], [s * Math.cos(v) * r, Math.sin(v) * r], [s * Math.cos(v) * r * d, Math.sin(v) * r]].map(q => [q[0], q[1], 0.018]); if (s < 0) f.reverse(); k.face(f, f, MOND, 0.2); } } }
  E.kit(k, { cast: false });
}
function burghof(E) {
  const k = new Kit(); k.ground = 0;
  { const m = lage(k, -31.9, 0, -11.5, S); // Nordmauer: Waffenständer der Belagerten
    for (const s of [-1, 1]) { setze(k, m, s * 1.15, 0.85, 0.2); k.box(0.12, 1.7, 0.12, MAT.woodDark, { seed: s }); setze(k, m, s * 1.15, 0.06, 0.3); k.box(0.14, 0.12, 0.62, MAT.woodDark); } for (const y of [0.35, 1.5]) { setze(k, m, 0, y, 0.2); k.box(2.5, 0.1, 0.16, MAT.wood, { seed: y }); }
    for (let i = 0; i < 6; i++) { const x = -0.9 + i * 0.36, h = 2.25 + 0.2 * hash(i, 5), t = 0.05 * (hash(i, 6) - 0.5); stange(k, m, [x, 0.06, 0.38], [x + t, h, 0.13], 0.045, MAT.wood, 0.75 + 0.3 * hash(i)); setze(k, m, x + t, h + 0.1, 0.12, -0.1); if (i % 3 === 1) { k.box(0.3, 0.24, 0.02, MAT.iron, { x: 0.13, topX: 0.09 }); k.box(0.05, 0.42, 0.03, MAT.iron, { y: 0.1, topX: 0.004 }); } else { k.box(0.1, 0.12, 0.03, MAT.iron, { topX: 0.06 }); k.box(0.12, 0.22, 0.03, MAT.iron, { y: 0.17, topX: 0.004 }); } }
    for (const [x, r, a, b] of [[-0.62, 0.4, BLAU, WEISS], [0.72, 0.43, ROT, GOLD]]) { setze(k, m, x, r + 0.03, 0.62, -0.3); const q = k.m.clone(); setze(k, q, 0, 0, 0, PI / 2); k.lathe([[r, -0.02], [r, 0.03], [r - 0.05, 0.045]], 18, MAT.iron, { ring: true }); setze(k, q); for (let i = 0; i < 16; i++) { const u = i / 16 * TAU, v = (i + 1) / 16 * TAU, f = [[0, 0, 0.09], [Math.cos(u) * (r - 0.04), Math.sin(u) * (r - 0.04), 0.045], [Math.cos(v) * (r - 0.04), Math.sin(v) * (r - 0.04), 0.045]]; k.face(f, f, Math.floor(i / 4) % 2 ? a : b, 1); } setze(k, q, 0, 0, 0.08, PI / 2); k.lathe([[0.1, 0], [0.06, 0.05], [0.001, 0.07]], 10, MAT.iron, { ring: true }); }
    E.collider(-33.2, -11.5, -30.6, -10.75, 0, 2.2).noTop = true; }
  { const m = lage(k, -35.6, 0, -11.5, S); rad(k, m, -0.75, 0.66, 0.3, 0.64, -0.26, 0.2); rad(k, m, -0.1, 0.56, 0.42, 0.54, -0.3, 0.7); // daneben: Ersatzräder, Seile, Leiter an Haken
    for (const s of [-1, 1]) { halter(k, m, s * 1.0, 2.1); stange(k, m, [-1.5, 2.25 + (s > 0 ? 0.42 : 0), 0.13], [1.5, 2.25 + (s > 0 ? 0.42 : 0), 0.13], 0.07, MAT.wood, 0.9); } for (let i = 0; i < 9; i++) { const x = -1.32 + i * 0.33; stange(k, m, [x, 2.23, 0.13], [x, 2.69, 0.13], 0.045, MAT.wood, 0.75 + 0.3 * hash(i)); }
    halter(k, m, 1.2, 1.72); seil(k, m, 1.2, 1.5, 0.08, 0.19); E.collider(-37.05, -11.5, -35.1, -10.85, 0, 1.35).noTop = true; }
  E.kit(k);
}
function mausoleum(E) { // Portal aus hellem Stein, im Giebel ein blaues Rundfenster mit Mondsichel
  const k = new Kit(), m = lage(k, 28.5, 0, 0, W); k.ground = 0;
  for (const s of [-1, 1]) { setze(k, m, s * 1.36, 0, 0.09); k.box(0.52, 0.34, 0.36, DUNKEL, { y: 0.17, z: 0.02, seed: s, tint: 1.6 }); for (let i = 0; i < 5; i++) k.box(0.4, 0.535, 0.24, HELL, { y: 0.61 + i * 0.54, seed: i + s * 3, tint: 0.85 + 0.25 * hash(i, s) }); k.box(0.54, 0.16, 0.36, HELL, { y: 3.12, z: 0.02, seed: s + 9 }); }
  setze(k, m, 0, 3.32, 0.12); for (let i = 0; i < 5; i++) k.box(0.65, 0.24, 0.3, HELL, { x: -1.32 + i * 0.66, seed: i, tint: 0.9 + 0.2 * hash(i, 4) }); setze(k, m, 0, 3.48, 0.14); k.box(3.6, 0.09, 0.42, HELL, { seed: 4 });
  const m5 = lage(k, 28.68, 6.44, 0, W); setze(k, m5, 0, 0, 0.06, PI / 2); k.lathe([[0.66, -0.06], [0.66, 0.08], [0.58, 0.14], [0.5, 0.14], [0.46, 0.03]], 20, HELL, { ring: true }); setze(k, m5, 0, 0, 0.09); flaeche(k, kreis(0, 0, 0.48, 20), 0, GLAS, 0.14); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = a + 0.62, f = [[Math.cos(a + 0.08) * 0.2, Math.sin(a + 0.08) * 0.2], [Math.cos(a + 0.08) * 0.44, Math.sin(a + 0.08) * 0.44], [Math.cos(b + 0.08) * 0.44, Math.sin(b + 0.08) * 0.44], [Math.cos(b + 0.08) * 0.2, Math.sin(b + 0.08) * 0.2]].map(q => [...q, 0.006]); k.face(f, f, GLAS, i % 2 ? 0.3 : 0.5); } flaeche(k, kreis(0, 0, 0.17, 12), 0.008, MOND, 0.75);
  E.kit(k);
}
function kueste(E) { // Fischerzeug neben der Bank: zwei Reusen und eine Taurolle
  const k = new Kit();
  for (const [x, z, ry, s] of [[-25.6, 48.4, 0.3, 1], [-24.7, 48.0, 1.2, 0.85]]) { const y = E.gy(x, z), m = lage(k, x, y, z, ry); k.ground = y; setze(k, m, 0, 0.05 * s, 0); k.box(0.95 * s, 0.07 * s, 0.56 * s, MAT.woodDark); for (let i = 0; i < 4; i++) { let v = null; for (let j = 0; j <= 7; j++) { const a = j / 7 * PI, q = [(-0.42 + i * 0.28) * s, 0.08 * s + Math.sin(a) * 0.44 * s, Math.cos(a) * 0.26 * s]; if (v) stange(k, m, v, q, 0.035 * s, MAT.wood, 0.9); v = q; } } for (let j = 0; j < 8; j++) { const a = (j + 0.5) / 8 * PI; stange(k, m, [-0.46 * s, 0.08 * s + Math.sin(a) * 0.45 * s, Math.cos(a) * 0.265 * s], [0.46 * s, 0.08 * s + Math.sin(a) * 0.45 * s, Math.cos(a) * 0.265 * s], 0.022 * s, SEIL, 0.9); } E.colliderC(x, z, 0.42 * s, y, y + 0.5 * s).noTop = true; }
  { const x = -26.45, z = 48.75, y = E.gy(x, z); k.ground = y; for (let i = 0; i < 4; i++) { k.at(x, y + 0.05 + i * 0.06, z); const r = 0.27 - i * 0.012; k.lathe([[r, -0.035], [r + 0.035, 0], [r, 0.035], [r - 0.035, 0], [r, -0.035]], 14, SEIL, { ring: true, tint: 0.75 + 0.1 * i, seed: i }); } }
  E.kit(k);
}
export function beiwerk(E) { binaerplatz(E); kapelle(E); halle(E); sternwarte(E); burghof(E); mausoleum(E); kueste(E); }
