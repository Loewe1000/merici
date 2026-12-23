import * as THREE from 'three';
import { MAT } from '../engine.js';
import { Kit, surf, hash, cellUV } from '../gfx/materials.js';
import { PI, N, S, EAST, W } from './common.js';
import { seil } from './umgebung.js';
import { KAPITELFARBE, kapiteltore, wappenAtlas } from './wappen.js';
// ------------------------------------------------------------------ Vorburg: Brücke, Torhaus und der Platz, von dem alle Wege ausgehen
// Handschrift der drei Tore: Westen = Eule (rot, schwerer Rundbogen), Norden = Tribar (grün, Dreiecksbogen), Osten = Mond (blau, Spitzbogen). Die Pflasterlinien vom Wegweiser zu den Toren tragen dieselben Farben.
const M = n => `assets/blender/vorburg_${n}.glb`;
export const MODELS = { bl_vb_eule: M('eule'), bl_vb_tribar: M('tribar'), bl_vb_mond: M('mond'), bl_vb_wappen: M('wappen'), bl_vb_laterne: M('laterne'), bl_vb_amboss: M('amboss'), bl_vb_esse: M('esse'), bl_vb_schleifstein: M('schleifstein'), bl_vb_botenpost: M('botenpost'), bl_vb_boot: M('boot'), bl_vb_sattel: M('sattel') };
const st = (c, o) => surf('block', c, o), BLOCK = st(0x827e77), HELL = st(0xa09b90, { moos: 0.3 }), DUNKEL = st(0x5c5a56), LICHT = surf('licht', 0xff9a3c), LICHT_B = surf('licht', 0x5a8dff), SCHWARZ = surf('stoff', 0x050506), PUTZ = surf('putz', 0x9c8f78), STROH = surf('stoff', 0x8d773e), STREU = surf('erde', 0x7a6a45), GLUT = surf('licht', 0xff5a14), WASSER = surf('metall', 0x16303a);
const FARBE = KAPITELFARBE, STEIN = { eule: st(0x94682f), tribar: st(0x664a88), mond: st(0x7189ac) };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function vorburg(E, api) {
  const k = new Kit(), fix = m => { if (m) E.staticMeshes.push(m); return m; }, set = (key, x, y, z, ry = 0, s = 1) => fix(E.model('bl_vb_' + key, { x, y, z, ry, s }));
  const laterne = (x, y, z, farbe, s = 0.8, licht = 6) => { const n = E.flames.length; set('laterne', x, y, z, x + z, s); const f = E.flames[n]; if (f && farbe) f.color = farbe; if (licht) E.lamp(x, y + 0.55 * s, z, farbe || 0xff9a45, licht, 10); };

  // ---- Mauern
  E.floor(-12, -10, 12, 12, 0.03, MAT.paving, 0.06);
  E.wall(-12, 12, 12, 12, { gaps: [{ c: 0, w: 4.6, h: 5 }], merlons: true, h: 7 });
  E.wall(-12, -12, -12, 14, { gaps: [{ c: 1, w: 3.6, h: 4 }], merlons: true, h: 7 });
  E.wall(-12, -10, 12, -10, { gaps: [{ c: 0, w: 3.6, h: 4 }], h: 7 });
  E.wall(12, -10, 12, 12, { gaps: [{ c: 0, w: 3.6, h: 4 }], merlons: true, h: 7 });
  for (const s of [-1, 1]) { E.tower(s * 12, 12, 1.9, 8.4, { roof: false, out: [0, 1] }); k.at(s * 12, 0, 13.45); k.lathe([[2.75, -3.3], [2.4, -1.1]], 24, MAT.stoneDark); }
  torhaus(E, k, set, laterne); bruecke(E, k, laterne);

  // ---- Platz: Ring um den Wegweiser, farbige Linien zu den Toren
  platz(k); k.at(0, 0, 0); k.ground = 0; for (const [r, y0, y1] of [[0.78, 0, 0.2], [0.56, 0.2, 0.42]]) k.lathe([[r, y0], [r, y1 - 0.04], [r - 0.04, y1], [0.01, y1]], 8, HELL, { weich: false, ring: true, seed: r });
  E.colliderC(0, 0, 0.72, 0, 1); E.wegweiser(0, 0, [{ text: 'Burgturm', dir: PI }, { text: 'Burghof', dir: 1.5 * PI }, { text: 'Gruft', dir: 0.5 * PI }, { text: 'Höhle (vor dem Tor)', dir: 0 }], { h: 3.3 }); set('laterne', 0, 3.4, 0, 0, 0.72);
  // Anschlagbrett am Eingang, mit Dach
  E.doc('intro', { x: 0, y: 1.9, z: 7, w: 1.6, frame: true }); E.collider(-0.92, 6.87, 0.92, 7.5, 0, 2.8); // niemand läuft durch den Brief oder steht mit der Nase daran
  for (const s of [-1, 1]) { E.box(0.14, 2.8, 0.14, s * 0.85, 1.4, 6.94, MAT.woodDark, { collide: true, static: true }); k.at(s * 0.85, 0.12, 6.94); k.box(0.34, 0.3, 0.34, BLOCK, { topX: 0.13, topZ: 0.13, seed: s }); k.at(s * 0.62, 2.56, 6.94, 0, 0, s * 0.8); k.box(0.07, 0.5, 0.07, MAT.woodDark); }
  for (const s of [-1, 1]) { k.at(0, 2.98, 6.94 + s * 0.2, s * 0.62); k.box(2.3, 0.05, 0.56, MAT.wood, { seed: s, tint: 0.8 }); } k.at(0, 3.14, 6.94); k.box(2.36, 0.09, 0.12, MAT.woodDark);

  tore(E, k, set, laterne); kapiteltore(E, api); stall(E, k, set); schmiede(E, k, set); kapelle(E, k, api, laterne);
  // ---- Botenpost: Kolks Sitzplatz
  { const x = -5.3, z = 5.0, ry = 0.72, c = Math.cos(ry), s = Math.sin(ry); set('botenpost', x, 0.03, z, ry); E.collider(x - 0.62, z - 0.6, x + 0.62, z + 0.6, 0, 2.1); const px = x + 0.98 * c, pz = z - 0.98 * s; E.colliderC(px, pz, 0.14, 1.85, 2.08); }
  // ---- Baum mit Rundbank im Nordwesten
  { const x = -8.2, z = -5.8; E.tree(x, z, 1.1); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + PI / 8; k.at(x + Math.sin(a) * 1.42, 0, z + Math.cos(a) * 1.42, 0, a); for (const q of [-0.13, 0.08]) k.box(1.2 + q * 0.8, 0.06, 0.19, MAT.wood, { y: 0.47, z: q, seed: i + q, tint: 0.8 + 0.4 * hash(i, 2) }); k.at(x + Math.sin(a + PI / 8) * 1.45, 0, z + Math.cos(a + PI / 8) * 1.45, 0, a + PI / 8); k.box(0.2, 0.44, 0.36, BLOCK, { y: 0.22, seed: i }); }
    laterne(x + 1.15, 0.5, z - 0.85, 0, 0.6, 5); E.colliderC(x, z, 1.62, 0, 0.5); }
  // ---- Vorräte an den Rändern
  E.deco('kk_boxes', -10.7, 0, -8.6, 0.4, 0.45, [0.7, 0.7, 1.5]); E.barrel(-9.2, -9); E.barrel(-10.9, -3.4); E.deco('kk_keg', 4.1, 0, -9.0, 0, 0.5, [0.45, 0.45, 1]); E.crate(3.9, -7.6, 0.7);
  E.torch(-5.45, 2.75, 11.44, N, { intensity: 6 }); E.torch(5.45, 2.75, 11.44, N, { intensity: 6 });
  E.kit(k); banner(E);
}

// Bogen in der Ebene z = konst.: in = Laibung von rechts nach links. Keilsteine, Zwickel bis zum Rechteck (±B, top) und Untersicht von z0 bis z1
function bogen(k, inn, { ring = 0.42, z0 = 0, z1 = 0.35, B = 0, top = 5, mat = MAT.stone2, stein = BLOCK, vor = 0.05, seed = 0, unten = true }) {
  const n = inn.length, out = inn.map((p, i) => { const a = inn[Math.max(0, i - 1)], b = inn[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / l * ring, p[1] - (b[0] - a[0]) / l * ring]; }), zz = z1 + vor, yc = inn[0][1];
  for (let i = 0; i < n - 1; i++) { const a = inn[i], b = inn[i + 1], c = out[i + 1], d = out[i], t = 0.8 + 0.4 * hash(i, seed), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = cellUV(i * 1.3 + seed), Z = q => [q[0], q[1], zz];
    k.face([Z(a), Z(d), Z(c), Z(b)], [u[0], u[3], u[2], u[1]], stein, t); k.face([[...d, z0], [...c, z0], Z(c), Z(d)], [[0, 0], [l, 0], [l, 0.3], [0, 0.3]], stein, t * 0.9);
    k.face([[...a, z1 - 0.3], Z(a), Z(b), [...b, z1 - 0.3]], [u[0], u[1], u[2], u[3]], stein, t * 0.85); if (unten && z1 - z0 > 0.3) { const s = i * l; k.face([[...a, z0], [...a, z1 - 0.3], [...b, z1 - 0.3], [...b, z0]], [[z0, s], [z1 - 0.3, s], [z1 - 0.3, s + l], [z0, s + l]], mat, 0.8); } }
  if (B) { const R = p => { const dx = p[0], dy = Math.max(p[1] - yc, 0), q = Math.min(B / Math.max(1e-4, Math.abs(dx)), (top - yc) / Math.max(1e-4, dy)); return [dx * q, yc + dy * q]; }, F = (...p) => k.face(p.map(q => [q[0], q[1], z1]), p, mat);
    for (let i = 0; i < n - 1; i++) { const a = out[i], b = out[i + 1], c = R(b), d = R(a); F(a, d, c, b); if (Math.abs(c[0] - d[0]) > 1e-3 && Math.abs(c[1] - d[1]) > 1e-3) F(d, [Math.sign(c[0] + d[0]) * B, top], c); } }
}
const rund = (r, ys, n = 13, ry = r) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(PI * i / n) * r, ys + Math.sin(PI * i / n) * ry]);

// ------------------------------------------------------------------ Torhaus
function torhaus(E, k, set, laterne) {
  const r = 2.1, ys = 2.6, Q = { uv: 'welt' }; k.ground = 0;
  for (const s of [-1, 1]) {
    E.tower(s * 6.1, 14.6, 2.2, 11.4); k.at(s * 6.1, 0, 14.6); k.lathe([[3.05, -3.3], [2.73, -1.1]], 24, MAT.stoneDark);
    k.at(0, 0, 0); k.box(2.1, 5.8, 3.12, MAT.stone2, { ...Q, x: s * 3.15, y: -0.3, z: 14.04, skip: 'yYz' }); k.box(0.24, 2.62, 1.05, MAT.stone2, { ...Q, x: s * 2.22, y: 1.3, z: 11.955 }); // Pfeiler und Laibung
    k.box(0.9, 2.6, 0.2, BLOCK, { x: s * 2.62, y: 1.3, z: 11.42, seed: s, tint: 0.7 }); for (let i = 0, y = 0; i < 7; i++) { const h = 2.6 / 7; for (const [z, w] of [[15.66, 0.44 + 0.16 * (i % 2)], [11.36, 0.44 + 0.16 * (i % 2)]]) { k.at(0, 0, 0); k.box(w, h - 0.012, 0.22, BLOCK, { x: s * (r + w / 2 - 0.015), y: y + h / 2, z: z + (z > 13 ? -0.04 : 0.04), seed: i * 5 + s + z, tint: 0.85 + 0.35 * hash(i, s, z) }); } y += h; } // Eckquader der Torleibung
    E.collider(s > 0 ? r : -4.2, 11.3, s > 0 ? 4.2 : -r, 15.75, -3, 7.2); // Torleibung
    E.torch(s * 3.12, 3.0, 15.68, S, { light: false }); schlitz(k, s * 3.0, 5.45, 15.62, 0, LICHT, 0.6);
  }
  k.at(0, 0, 15.6); bogen(k, rund(r, ys, 15), { z0: -3.86, z1: 0, B: 4.2, top: 6.72, ring: 0.5, vor: 0.09, seed: 3 }); k.at(0, 0, 11.44, 0, PI); bogen(k, rund(r, ys, 15), { z0: -0.4, z1: 0, B: 3.1, top: 5.9, ring: 0.42, vor: 0.07, seed: 8, unten: false }); for (const s of [-1, 1]) { k.at(s * 3.02, 0, 11.44, 0, PI); }
  k.at(0, 5.98, 11.38); k.box(6.4, 0.18, 0.34, BLOCK, { topZ: 0.1, tint: 1.1 }); E.surface(-2.3, 12, 2.3, 15.72, 0.03);
  k.at(0, 0.03, 13.9); k.face([[-2.2, 0, 1.75], [2.2, 0, 1.75], [2.2, 0, -1.9], [-2.2, 0, -1.9]], [[0, 0], [4.4, 0], [4.4, 3.65], [0, 3.65]], MAT.paving, 0.85); k.at(0, -1.6, 15.5); k.box(4.4, 3.2, 0.2, MAT.stoneDark, Q);
  E.light({ position: new THREE.Vector3(0, 3.7, 18.4), color: new THREE.Color(0xff9440), get intensity() { return 85 * THREE.MathUtils.smoothstep(E.sicht ? E.sicht.eye.z : 0, -10, -6); }, distance: 62, decay: 1.9, offen: p => p.z > 14 }); // ein weit reichendes Licht statt zweier Fackeln: das Tor leuchtet schon bei der Ankunft. Nördlich der Vorburg aus, sonst verdrängt es dort Fackeln und Uhrlicht
  // Wehrgang: Kragsteine, Brüstung, Zinnen
  for (let i = 0; i < 11; i++) { const x = -3.5 + i * 0.7; if (Math.abs(x) < 0.9) continue; k.at(x, 6.42, 15.75); k.box(0.3, 0.32, 0.5, BLOCK, { seed: i, tint: 0.9 }); k.box(0.3, 0.26, 0.28, BLOCK, { y: -0.27, z: -0.08, seed: i + 9, tint: 0.8 }); }
  k.at(0, 6.8, 15.72); k.box(8.4, 0.44, 0.6, MAT.stone2, Q); k.at(0, 6.64, 14); k.box(8.4, 0.16, 3.4, MAT.floor, { ...Q, skip: 'y' });
  for (let i = 0; i < 6; i++) { const x = -3.2 + i * 1.28; k.at(x, 7.28, 15.74); k.box(0.78, 0.52, 0.48, MAT.stone2, { ...Q, tint: 0.95 + 0.1 * hash(i) }); k.box(0.88, 0.14, 0.6, BLOCK, { y: 0.33, topZ: 0.1, seed: i }); }
  set('wappen', 0, 5.86, 15.62, 0, 0.72);
  // Fallgitter, hochgezogen: Spitzen auf 3,3 m
  for (let i = 0; i < 11; i++) { const x = -1.8 + i * 0.36, t = ys + Math.sqrt(r * r - x * x) + 0.05, h = t - 3.45; if (h < 0.05) continue; k.at(x, 3.45 + h / 2, 14.7, 0, PI / 4); k.box(0.075, h, 0.075, MAT.iron, { tint: 1.1 }); k.box(0.004, 0.24, 0.004, MAT.iron, { y: -h / 2 - 0.12, topX: 0.05, topZ: 0.05, tint: 1.3 }); }
  for (const y of [3.62, 4.05, 4.45]) { const w = 2 * Math.sqrt(Math.max(0, r * r - (y - ys) ** 2)); k.at(0, y, 14.7); k.box(w, 0.09, 0.12, MAT.iron, { tint: 1.1 }); }
  // Torflügel, zum Hof hin aufgeschlagen
  const TH = d => 2.45 + 1.4 * Math.sqrt(Math.max(0, 1 - (1 - d / 2.05) ** 2)); // Oberkante des Flügels: halber Torbogen
  for (const s of [-1, 1]) { const n = 8, w = 2.05 / n, X = d => s * (2.66 + d); for (let i = 0; i < n; i++) { const d = (i + 0.5) * w, h = Math.min(TH(i * w + 0.03), TH((i + 1) * w)); k.at(X(d), h / 2 + 0.08, 11.17); k.box(w - 0.012, h, 0.12, MAT.wood, { seed: i + s * 7, tint: 0.75 + 0.45 * hash(i, s) }); for (const y of [0.55, 1.5, 2.35]) k.box(0.045, 0.045, 0.04, MAT.iron, { y: y - h / 2, z: -0.09, tint: 2 }); }
    for (let i = 0; i < 9; i++) { const a = 2.05 * (i / 9) ** 1.6, b = 2.05 * ((i + 1) / 9) ** 1.6, ya = TH(a), yb = TH(b); k.at(X((a + b) / 2), (ya + yb) / 2 + 0.05, 11.17, 0, 0, s * Math.atan2(yb - ya, b - a)); k.box(Math.hypot(b - a, yb - ya) + 0.05, 0.16, 0.18, MAT.woodDark, { seed: i, tint: 1.3 }); } for (const [d, h] of [[0.03, 2.55], [2.02, 3.85]]) { k.at(X(d), h / 2 + 0.06, 11.17); k.box(0.15, h, 0.17, MAT.woodDark, { seed: d, tint: 1.3 }); }
    for (const y of [0.63, 1.58, 2.43]) { k.at(X(0.95), y, 11.09); k.box(1.8, 0.13, 0.03, MAT.iron, { tint: 1.15 }); k.box(0.2, 0.2, 0.03, MAT.iron, { x: s * 0.86, tint: 1.15 }); k.box(0.1, 0.28, 0.07, MAT.iron, { x: -s * 0.88 }); } E.collider(s > 0 ? 2.6 : -4.7, 11.08, s > 0 ? 4.7 : -2.6, 11.5, 0, 3); }
  k.at(0, 4.3, 13.4); k.box(0.03, 0.75, 0.03, MAT.iron, { y: 0.02 }); laterne(0, 3.05, 13.4, 0, 0.9, 7); // Hängelaterne in der Durchfahrt
}
function schlitz(k, x, y, z, ry, licht, h = 0.9, w = 0.13) { k.at(x, y, z, 0, ry); k.box(w, h, 0.03, licht, { z: 0.02, tint: 0.55 }); for (const s of [-1, 1]) k.box(0.15, h + 0.08, 0.2, BLOCK, { x: s * (w / 2 + 0.075), seed: s + x, tint: 1.05 }); k.box(w + 0.42, 0.16, 0.24, BLOCK, { y: h / 2 + 0.1, seed: x, tint: 1.1 }); k.box(w + 0.42, 0.11, 0.28, BLOCK, { y: -h / 2 - 0.07, seed: x + 1 }); }

// ------------------------------------------------------------------ Zugbrücke und Steinbrücke
const deck = z => (z < 19.6 ? 0.06 : 0.035 + 0.025 * (27.1 - z) / 7.5 + 0.5 * Math.sin(PI * (z - 19.6) / 7.5) ** 1.4);
function bruecke(E, k, laterne) {
  E.surface(-2.1, 15.6, 2.1, 27.1, (x, z) => deck(z)); k.ground = null; const A = 19.6, L = 7.5, NS = 15, dz = L / NS;
  // Zugbrücke: Bohlen auf zwei Balken, Ketten zum Torhaus
  for (let i = 0; i < 11; i++) { k.at(0, 0.0, 15.82 + i * 0.36, 0, 0.012 * (hash(i, 5) - 0.5)); k.box(3.94 + 0.12 * hash(i), 0.12, 0.345, MAT.wood, { seed: i * 3, tint: 0.7 + 0.45 * hash(i, 1) }); } for (const s of [-1, 1]) { k.at(s * 1.45, -0.2, 17.65); k.box(0.24, 0.28, 3.95, MAT.woodDark); k.at(s * 1.9, 0.14, 17.65); k.box(0.13, 0.16, 3.9, MAT.woodDark, { seed: s });
    for (let i = 0; i < 3; i++) { k.at(s * 1.98, 0.5, 16.2 + i * 1.5); k.box(0.1, 1.05, 0.1, MAT.woodDark, { seed: i, tint: 1.2 }); k.box(0.13, 0.1, 0.13, MAT.iron, { y: 0.5 }); } seil(k, [s * 1.98, 0.92, 15.75], [s * 1.98, 0.92, 17.7], 0.1, 0.045, MAT.hay, 6); seil(k, [s * 1.98, 0.92, 17.7], [s * 1.98, 0.92, 19.2], 0.08, 0.045, MAT.hay, 5);
    k.at(s * 1.72, 4.95, 15.7); k.box(0.34, 0.42, 0.14, MAT.stoneDark, { tint: 0.4 }); k.box(0.12, 0.2, 0.3, MAT.iron, { z: 0.05 });
    const P = [s * 1.72, 4.9, 15.85], Q = [s * 1.86, 0.2, 19.25], n = 31, at = t => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t - 0.9 * t * (1 - t), P[2] + (Q[2] - P[2]) * t]; // Kettenglieder abwechselnd gedreht
    for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n), m = at((i + 0.5) / n), v = b.map((q, j) => q - a[j]), l = Math.hypot(...v), g = i % 2 * PI / 2; k.at(...m, -Math.asin(v[1] / l), Math.atan2(v[0], v[2]), g); for (const q of [-1, 1]) { k.box(0.028, 0.028, l + 0.05, MAT.iron, { x: q * 0.042, tint: 1.2 }); k.box(0.084, 0.028, 0.028, MAT.iron, { z: q * (l / 2 + 0.018), tint: 1.2 }); } }
    E.collider(s > 0 ? 1.9 : -2.36, 15.6, s > 0 ? 2.36 : -1.9, 27.3, -3, 2.15); }
  // Steinbrücke: Rücken, Brüstung, Bogen
  const unter = z => { const t = (z - 23.15) / 2.35; return Math.abs(t) < 1 ? -1.7 + 1.35 * Math.sqrt(1 - t * t) : -3.2; }, zs = []; for (let i = 0; i <= NS; i++) zs.push(A + i * dz); for (const t of [-1, -0.93, -0.75, 0.75, 0.93, 1]) zs.push(23.15 + t * 2.35); zs.sort((a, b) => a - b); k.at(0, 0, 0);
  for (let i = 0; i < zs.length - 1; i++) { const a = zs[i], b = zs[i + 1], ya = deck(a), yb = deck(b), m = (a + b) / 2, inn = Math.abs(m - 23.15) < 2.35, ua = inn ? Math.max(-1.7, unter(a)) : -3.2, ub = inn ? Math.max(-1.7, unter(b)) : -3.2; if (b - a < 1e-3) continue;
    k.face([[-1.95, ya, a], [-1.95, yb, b], [1.95, yb, b], [1.95, ya, a]], [[0, a], [0, b], [3.9, b], [3.9, a]], MAT.paving);
    for (const s of [-1, 1]) { const o = s * 2.27, q = s * 1.93, F = (p, u) => k.face(s > 0 ? p : [...p].reverse(), s > 0 ? u : [...u].reverse(), MAT.stone2, 0.95); F([[o, ub, b], [o, ua, a], [o, ya + 0.82, a], [o, yb + 0.82, b]], [[b, ub], [a, ua], [a, ya + 0.82], [b, yb + 0.82]]); F([[q, ya, a], [q, yb, b], [q, yb + 0.82, b], [q, ya + 0.82, a]], [[a, ya], [b, yb], [b, yb + 0.82], [a, ya + 0.82]]); }
    if (inn) k.face([[-2.27, ua, a], [2.27, ua, a], [2.27, ub, b], [-2.27, ub, b]].reverse(), [[0, a], [4.5, a], [4.5, b], [0, b]].reverse(), MAT.stoneDark, 0.8); }
  for (const s of [-1, 1]) { k.at(s * 2.27, 0, 23.15, 0, s * PI / 2); bogen(k, rund(2.35, -1.7, 15, 1.35), { ring: 0.34, z0: -0.05, z1: 0, vor: 0.07, seed: 5 + s, unten: false });
    for (let i = 0; i < NS; i += 1.5) { const a = A + i * dz, b = a + 1.5 * dz, ya = deck(a) + 0.87, yb = deck(b) + 0.87; k.at(s * 2.1, (ya + yb) / 2, (a + b) / 2, -Math.atan2(yb - ya, b - a)); k.box(0.5, 0.13, Math.hypot(b - a, yb - ya) - 0.012, BLOCK, { topX: 0.2, seed: i * 3 + s, tint: 0.9 + 0.3 * hash(i, s) }); }
    for (const [z, y0] of [[19.95, -3.2], [26.95, -0.4]]) { k.at(s * 2.12, 0, z); k.box(0.66, 1.3 - y0, 0.66, MAT.stone2, { uv: 'welt', y: (1.3 + y0) / 2 }); k.box(0.82, 0.14, 0.82, BLOCK, { y: 1.36, topX: 0.36, topZ: 0.36, seed: z }); k.box(0.82, 0.16, 0.82, BLOCK, { y: 0.12, seed: z + 1 }); laterne(s * 2.12, 1.42, z, 0, 0.82, z > 25 || s > 0 ? 6 : 0); } E.collider(s > 0 ? 1.79 : -2.45, 26.6, s > 0 ? 2.45 : -1.79, 27.3, -1, 2.15); }
  k.at(0, -1.66, 20.25); k.box(4.4, 3.2, 1.25, MAT.stoneDark, { uv: 'welt', skip: 'Yy' });
}

// ------------------------------------------------------------------ Bodenmosaik
function platz(k) {
  const y = 0.052; k.at(0, 0, 0); k.ground = 0; const sek = (r0, r1, a, b, mat, t = 1, h = y) => { const P = (r, q) => [Math.sin(q) * r, h, Math.cos(q) * r]; k.face([P(r0, a), P(r1, a), P(r1, b), P(r0, b)], cellUV(a * 9 + r0), mat, t, [0, 1, 0]); };
  const n = 40; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 0.94) / n * 2 * PI; sek(3.72, 4.16, a, b, HELL, 1.15 + 0.45 * hash(i, 1)); if (i % 2 === 0) sek(2.32, 2.6, a, (i + 1.9) / n * 2 * PI, DUNKEL, 0.45 + 0.25 * hash(i, 2)); }
  for (let i = 0; i < 8; i++) { const a = i * PI / 4, lang = i % 2 ? 1.55 : 2.25, P = (r, q) => [Math.sin(q) * r, y + 0.004, Math.cos(q) * r]; for (const s of [-1, 1]) { const f = [P(0.7, a), P(0.86, a + s * PI / 8), P(lang, a)]; if (s < 0) f.reverse(); k.face(f, [[0, 0], [0.4, 0], [0.2, 0.2]], s > 0 ? HELL : DUNKEL, s > 0 ? 1.5 : 0.5, [0, 1, 0]); } } // Windrose
  const linie = (dx, dz, mat, von, bis) => { const s = Math.hypot(dx, dz); dx /= s; dz /= s; for (let d = von, i = 0; d < bis - 0.2; i++) { const l = 0.42 + 0.3 * hash(i, dx, dz), e = Math.min(bis, d + l), w = 0.17, P = (q, o) => [dx * q - dz * o, y + 0.008, dz * q + dx * o]; k.face([P(d, w), P(e - 0.03, w), P(e - 0.03, -w), P(d, -w)], cellUV(i * 2.3 + d), mat, 0.8 + 0.5 * hash(i, 3), [0, 1, 0]); d = e; } };
  const zu = (x0, z0, x1, z1, mat) => { const m = k.m.clone(); k.at(x0, 0, z0); linie(x1 - x0, z1 - z0, mat, 0, Math.hypot(x1 - x0, z1 - z0)); k.m.copy(m); k.nm.setFromMatrix4(m); };
  zu(-4.15, 0.36, -11.4, 1, STEIN.eule); zu(0, -4.15, 0, -9.4, STEIN.tribar); zu(4.15, 0, 11.4, 0, STEIN.mond); zu(-0.42, 4.15, -0.42, 11.2, HELL); zu(0.42, 4.15, 0.42, 11.2, HELL);
}

// ------------------------------------------------------------------ Die drei Tore, jedes mit eigener Handschrift. Lage: k steht auf der Wandfläche, +z zeigt in den Hof
function tore(E, k, set, laterne) {
  const T = [['eule', -11.5, 1, EAST], ['tribar', 0, -9.5, S], ['mond', 11.5, 0, W]];
  for (const [id, X, Z, ry] of T) { const c = Math.cos(ry), s = Math.sin(ry), at = (x, y, z) => [X + x * c + z * s, y, Z - x * s + z * c], st = STEIN[id], here = () => k.at(X, 0, Z, 0, ry); k.ground = 0;
    const inn = id === 'eule' ? rund(1.8, 2.15, 11) : id === 'mond' ? spitz(1.8, 1.55, 2.6, 7) : [[1.8, 2.3], [1.42, 2.88], [1.04, 3.46], [0.66, 4.02], [0, 4.02], [-0.66, 4.02], [-1.04, 3.46], [-1.42, 2.88], [-1.8, 2.3]], ys = inn[0][1];
    here(); bogen(k, inn, { ring: id === 'eule' ? 0.52 : 0.4, z0: -0.95, z1: 0.34, B: 2.42, top: 4.75, mat: MAT.stone2, stein: st, vor: 0.07, seed: X });
    for (const q of [-1, 1]) { const m = Math.round(ys / 0.36), h = ys / m; for (let i = 0; i < m; i++) { here(); k.box(0.6 + 0.05 * (i % 2), h - 0.012, 0.38 + 0.05 * (i % 2), i % 3 === 1 ? st : BLOCK, { x: q * 2.11, y: (i + 0.5) * h, z: 0.19, seed: i + q * 5 + X, tint: 0.85 + 0.35 * hash(i, q, X) }); } k.box(0.78, 0.14, 0.52, HELL, { x: q * 2.11, y: ys, z: 0.2, seed: q }); k.box(0.76, 0.26, 0.54, DUNKEL, { x: q * 2.11, y: 0.13, z: 0.2, topX: 0.33, topZ: 0.22, seed: q + 2 });
      const a = at(q * 2.11 - 0.33, 0, 0), b = at(q * 2.11 + 0.33, 0, 0.44); E.collider(Math.min(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[2], b[2]), 0, 4); }
    here(); k.box(5.1, 0.2, 0.6, HELL, { y: 4.85, z: 0.2, topZ: 0.16 });
    // Giebelfeld mit dem Wappenzeichen
    k.box(0.02, 0.02, 0.02, SCHWARZ, { y: 5 }); const G = [[-1.5, 4.95], [1.5, 4.95], [1.5, 5.6], [0, 7.15], [-1.5, 5.6]].map(p => [p[0], p[1], 0.24]); k.face([G[0], G[1], G[2], G[4]], [[0, 0], [3, 0], [3, 0.65], [0, 0.65]], MAT.stoneDark, 0.3); k.face([G[4], G[2], G[3]], [[0, 0.65], [3, 0.65], [1.5, 2.2]], MAT.stoneDark, 0.3); // dunkles Feld, damit sich das Zeichen abhebt
    for (const q of [-1, 1]) { k.box(0.02, 0.65, 0.24, MAT.stoneDark, { x: q * 1.49, y: 5.27, z: 0.12 }); for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4, m = new THREE.Matrix4().makeRotationZ(-q * Math.atan2(1.55, 1.5)).setPosition(q * 1.56 * (1 - t), 5.66 + 1.55 * t, 0.16); here(); k.m.multiply(m); k.nm.setFromMatrix4(k.m); k.box(0.53, 0.17, 0.42, st, { seed: i + q, tint: 0.85 + 0.3 * hash(i, q) }); } }
    if (id === 'eule') { const p = at(0, 4.96, 0.42); set('eule', ...p, ry, 1.0); for (const q of [-1, 1]) { const e = at(q * 2.95, 0, 0.62); here(); k.box(0.86, 0.62, 0.8, BLOCK, { x: q * 2.95, y: 0.31, z: 0.55, topX: 0.38, topZ: 0.35, seed: q }); set('eule', e[0], 0.62, e[2], ry - q * 0.25, 0.92); E.collider(e[0] - 0.42, e[2] - 0.45, e[0] + 0.42, e[2] + 0.45, 0, 1.85); } }
    if (id === 'tribar') set('tribar', ...at(0, 5.72, 0.24), ry, 0.95); if (id === 'mond') set('mond', ...at(-0.03, 5.75, 0.26), ry, 0.8);
    if (id !== 'eule') for (const q of [-1, 1]) { const e = at(q * 2.11, ys + 0.07, 0.24); laterne(...e, FARBE[id], 0.7, 0); }
    E.lamp(...at(0, 3.2, 1.1), new THREE.Color(FARBE[id]).lerp(new THREE.Color(1, 0.95, 0.85), 0.3), id === 'eule' ? 2.8 : 1.9, 6); }
  for (const z of [-2.55, 4.55]) E.torch(-11.44, 3.1, z, EAST, { light: false });
}
const spitz = (w, ys, R, n) => { const c = R - w, h = Math.acos(c / R), p = []; for (let i = 0; i <= n; i++) { const a = h * i / n; p.push([Math.cos(a) * R - c, ys + Math.sin(a) * R]); } return [...p, ...p.slice(0, -1).reverse().map(q => [-q[0], q[1]])]; };

// ------------------------------------------------------------------ Botenstall im Südwesten: unten offen, oben Fachwerk
function stall(E, k, set) {
  const x0 = -11.5, x1 = -6.7, z0 = 5.6, z1 = 11.5, H = MAT.woodDark, y1 = 2.65, y2 = 4.7, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; k.ground = 0;
  const balken = (x, y, z, w, h, d, s = 0, t = 1) => { k.at(x, y, z); k.box(w, h, d, H, { seed: s, tint: t }); };
  k.at(0, 0.05, 0); k.face([[x0, 0, z1], [x1 + 0.3, 0, z1], [x1 - 0.1, 0, z0 - 0.2], [x0, 0, z0]], [[0, 0], [5, 0], [5, 6], [0, 6]], STREU, 0.8); for (let i = 0; i < 90; i++) { const x = x0 + 0.3 + hash(i, 11) * (x1 - x0), z = z0 + hash(i, 12) * (z1 - z0); k.at(x, 0.065 + 0.02 * hash(i, 13), z, 0, hash(i, 14) * 6, 0.12 * hash(i, 15)); k.box(0.3 + 0.3 * hash(i, 16), 0.012, 0.018, STROH, { tint: 0.7 + 0.8 * hash(i, 17), skip: 'yxX' }); }
  for (const [x, z] of [[x1, z0], [x1, 8.5], [x1, 11.35], [-9.1, z0], [-11.35, z0]]) { balken(x, y1 / 2, z, 0.24, y1, 0.24, x + z); k.at(x, 0.12, z); k.box(0.38, 0.26, 0.38, BLOCK, { topX: 0.15, topZ: 0.15, seed: x }); E.collider(x - 0.14, z - 0.14, x + 0.14, z + 0.14, 0, 2.1); }
  for (const [x, z, a, b] of [[x1, z0, 0, 1], [x1, 8.5, 0, 1], [x1, 8.5, 0, -1], [x1, 11.35, 0, -1], [x1, z0, -1, 0], [-9.1, z0, 1, 0], [-9.1, z0, -1, 0]]) { k.at(x + a * 0.36, y1 - 0.42, z + b * 0.36, b ? b * 0.78 : 0, 0, a ? -a * 0.78 : 0); k.box(0.13, 0.95, 0.13, H, { seed: z + a }); } // Kopfbänder
  balken(x1, y1 + 0.13, cz, 0.28, 0.28, z1 - z0 + 0.2, 1); balken(cx, y1 + 0.13, z0, x1 - x0 + 0.2, 0.28, 0.28, 2); for (let i = 0; i < 5; i++) balken(cx, y1 + 0.14, z0 + 0.9 + i * 1.12, x1 - x0, 0.18, 0.18, i, 0.8);
  k.at(cx, y1 + 0.27, cz); k.box(x1 - x0, 0.06, z1 - z0, MAT.wood, { skip: 'Y', tint: 0.5 });
  // Obergeschoss mit Putzfeldern, Ständern und Streben; nur Ost- und Nordseite sind zu sehen
  const h = y2 - y1 - 0.2, ym = y1 + 0.25 + h / 2; k.at(0, 0, 0); k.box(x1 - x0 + 0.24, h, z1 - z0, PUTZ, { x: cx + 0.12, y: ym, z: cz + 0.0, skip: 'xZyY' });
  const feld = (n, len, P) => { for (let i = 0; i <= n; i++) P(i / n * len, ym, 0.17, h, i); }, Fx = x1 + 0.26, Fz = z0 - 0.03;
  feld(5, z1 - z0 - 0.2, (d, y, w, hh, i) => { balken(Fx, y, z0 + 0.08 + d, 0.12, hh, w, i, 0.9 + 0.3 * hash(i)); }); feld(4, x1 - x0, (d, y, w, hh, i) => balken(x0 + 0.1 + d, y, Fz, w, hh, 0.12, i + 7, 0.9 + 0.3 * hash(i, 1)));
  for (const y of [y1 + 0.33, ym + 0.1, y2 + 0.02]) { balken(Fx, y, cz, 0.11, 0.15, z1 - z0, y); balken(cx + 0.12, y, Fz, x1 - x0 + 0.3, 0.15, 0.11, y + 1); }
  for (const [z, s] of [[z0 + 0.65, 1], [z1 - 0.75, -1]]) { k.at(Fx, ym, z, s * 0.62); k.box(0.1, h * 1.1, 0.14, H, { seed: z }); }
  for (const z of [7.4, 9.7]) { k.at(Fx + 0.02, ym + 0.02, z, 0, PI / 2); k.box(0.72, 0.8, 0.04, LICHT, { z: 0.0, tint: 0.42 }); for (const q of [-0.36, 0, 0.36]) k.box(0.05, 0.86, 0.07, H, { x: q, z: 0.03 }); for (const q of [-0.42, 0, 0.42]) k.box(0.8, 0.05, 0.07, H, { y: q, z: 0.03 }); for (const q of [-1, 1]) { k.box(0.34, 0.84, 0.05, MAT.wood, { x: q * 0.58, z: 0.06, seed: q + z, tint: 0.9 }); } }
  E.gableRoof(cx + 0.15, y2 + 0.08, cz, x1 - x0 + 0.3, z1 - z0 + 0.1, 2.5, { gable: PUTZ }); { const gx = x1 + 0.33; for (const s of [-1, 1]) { k.at(gx, y2 + 0.95, cz + s * 1.15, s * 0.5); k.box(0.09, 1.7, 0.14, H, { seed: s }); } k.at(gx, y2 + 0.2, cz); k.box(0.1, 0.16, z1 - z0, H); }
  // Einrichtung: Box mit Heu, Sattelbock mit Emils Taschen, Tränke davor
  for (let i = 0; i < 5; i++) balken(-9.1, 0.22 + i * 0.26, 8.5, 4.6, 0.23, 0.07, i + 3, 1.3 + 0.3 * hash(i, 9)); for (const y of [0.55, 1.05]) balken(x1, y, 9.95, 0.09, 0.14, 2.8, y, 1.4);
  for (const [x, z, r, hh] of [[-10.3, 10.2, 1.15, 1.15], [-8.9, 10.7, 0.9, 0.75], [-10.7, 9.3, 0.8, 0.6]]) { k.at(x, 0, z, 0, x); k.lathe([[r, 0], [r * 0.93, hh * 0.45], [r * 0.6, hh * 0.85], [0.05, hh]], 9, STROH, { weich: false, tint: 0.8 }); } E.collider(x0, 8.4, x1 + 0.1, z1, 0, 2.1);
  set('sattel', -9.2, 0.05, 7.3, 0.5); E.collider(-9.95, 6.75, -8.5, 7.85, 0, 1.2);
  k.at(-7.9, 2.42, 7.0); k.box(0.025, 0.3, 0.025, MAT.iron, { y: 0.2 }); set('laterne', -7.9, 1.72, 7.0, 0, 0.62); E.lamp(-7.6, 1.9, 6.6, 0xffa050, 7, 8);
  // Tränke an der Nordseite
  k.at(-10.0, 0, 4.75); k.box(2.1, 0.62, 0.8, BLOCK, { y: 0.31, seed: 4, skip: 'Y' }); for (const q of [-1, 1]) { k.box(2.1, 0.08, 0.14, HELL, { y: 0.64, z: q * 0.33, seed: q }); k.box(0.14, 0.08, 0.52, HELL, { x: q * 0.98, y: 0.64, seed: q + 3 }); } k.box(1.84, 0.02, 0.54, WASSER, { y: 0.56, skip: 'xXzZ' }); E.collider(-11.1, 4.3, -8.9, 5.2, 0, 0.7);
}

// ------------------------------------------------------------------ Schmiede im Südosten: Pultdach an der Mauer, Esse, Amboss
function schmiede(E, k, set) {
  const x0 = 6.9, x1 = 11.5, z0 = 4.4, z1 = 11.5, ya = 2.95, yb = 4.35, H = MAT.woodDark, L = z1 - z0, sl = Math.hypot(x1 - x0 + 0.5, yb - ya), w = Math.atan2(yb - ya, x1 - x0); k.ground = 0;
  k.at((x0 + x1) / 2 - 0.25, (ya + yb) / 2 + 0.16, (z0 + z1) / 2 - 0.15, 0, 0, w); { const X = sl / 2, Z = L / 2 + 0.15; k.face([[-X, 0.07, Z], [X, 0.07, Z], [X, 0.07, -Z], [-X, 0.07, -Z]], [[0, 0], [0, sl], [2 * Z, sl], [2 * Z, 0]], MAT.roof); k.box(sl, 0.12, 2 * Z, MAT.wood, { skip: 'Y', tint: 0.8 }); }
  for (const z of [4.6, 7.9, 11.2]) { k.at(x0, ya / 2, z); k.box(0.24, ya, 0.24, H, { seed: z }); k.at(x0, 0.13, z); k.box(0.4, 0.28, 0.4, BLOCK, { topX: 0.15, topZ: 0.15, seed: z }); E.collider(x0 - 0.14, z - 0.14, x0 + 0.14, z + 0.14, 0, 2.1); k.at((x0 + x1) / 2, (ya + yb) / 2 - 0.02, z, 0, 0, w); k.box(sl - 0.4, 0.2, 0.16, H, { seed: z + 1 }); for (const s of z < 5 ? [1] : z > 11 ? [-1] : [1, -1]) { k.at(x0, ya - 0.4, z + s * 0.34, s * 0.78); k.box(0.12, 0.9, 0.12, H, { seed: z + s }); } }
  k.at(x0, ya + 0.02, (z0 + z1) / 2); k.box(0.22, 0.22, L, H);
  set('esse', 9.5, 0.03, 10.82, PI, 1.0); E.collider(8.4, 10.05, 10.6, 11.5, 0, 2.1); E.collider(10.6, 10.3, 11.3, 11.4, 0, 1.1);
  for (let i = 0; i < 13; i++) { const a = hash(i, 1) * 6.28, r = Math.sqrt(hash(i, 2)) * 0.31; k.at(9.5 + Math.cos(a) * r, 1.075 + 0.03 * hash(i, 3), 10.87 + Math.sin(a) * r, a, a * 2); k.box(0.11, 0.07, 0.1, GLUT, { tint: 0.5 + 0.8 * hash(i, 4), topX: 0.03, topZ: 0.03 }); } E.flame(9.42, 1.06, 10.85, 0.7); E.flame(9.66, 1.06, 10.9, 0.45); E.lamp(9.5, 1.75, 9.9, 0xff6a22, 9, 9);
  set('amboss', 8.6, 0.03, 8.5, 0.5); E.colliderC(8.6, 8.5, 0.42, 0, 1); set('schleifstein', 10.6, 0.03, 5.9, 0.35); E.collider(10.2, 5.4, 11.05, 6.4, 0, 1.2); E.barrel(7.6, 10.6); E.barrel(10.95, 7.2);
  // Werkzeugbrett an der Ostwand
  k.at(11.44, 1.75, 8.6, 0, W); k.box(1.9, 0.9, 0.06, MAT.wood, { tint: 0.7 }); for (let i = 0; i < 6; i++) { const x = -0.75 + i * 0.3, h = 0.42 + 0.2 * hash(i, 6); k.box(0.035, h, 0.035, i % 2 ? MAT.iron : MAT.wood, { x, y: 0.28 - h / 2, z: 0.07, seed: i }); k.box(i % 2 ? 0.07 : 0.17, 0.08, 0.07, MAT.iron, { x, y: 0.3 - h, z: 0.075, tint: 1.2 }); }
}

// ------------------------------------------------------------------ Kapelle: bleibt zu, der Küster hat den Schlüssel
function kapelle(E, k, api) {
  E.wall(5, -4, 11, -4, { h: 4.5, gaps: [{ c: 8, w: 1.8, h: 2.8 }], mat: MAT.stone3 }); E.wall(5, -9.5, 5, -4, { h: 4.5, mat: MAT.stone3 });
  E.gableRoof(8.4, 4.5, -6.9, 7.2, 6.4, 2.3);
  E.door('hof', { x: 8, z: -4, w: 1.8, h: 2.8, label: 'Kapelle: verschlossen', use: () => api.toast('Die Kapelle. Der Küster hat den Schlüssel mitgenommen.') });
  k.ground = 0; k.at(8, 0, -3.5); const p = spitz(1.02, 2.15, 1.7, 5); bogen(k, p, { ring: 0.24, z0: -0.05, z1: 0, vor: 0.13, stein: HELL, unten: false, seed: 2 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box(0.24, 0.42, 0.2, HELL, { x: s * 1.14, y: 0.22 + i * 0.43, z: 0.04, seed: i + s, tint: 0.85 + 0.3 * hash(i, s) });
  k.face([...p.slice(0, 6)].map(q => [q[0], q[1], 0.02]).concat([]).slice(0, 4), [[0, 0], [1, 0], [1, 1], [0, 1]], MAT.stoneDark); for (let i = 0; i < p.length - 1; i++) k.face([[0, 2.75, 0.03], [p[i][0], Math.max(2.75, p[i][1]), 0.03], [p[i + 1][0], Math.max(2.75, p[i + 1][1]), 0.03]], [[0, 0], [0.4, 0.1], [0.4, 0.3]], LICHT_B, 0.14); // Bogenfeld über der Tür
  const lanz = (x, z, ry) => { k.at(x, 1.35, z, 0, ry); const q = spitz(0.3, 1.0, 0.52, 4); for (let i = 0; i < q.length - 1; i++) k.face([[0, 0.6, 0.03], [...q[i], 0.03], [...q[i + 1], 0.03]], [[0, 0], [0.1, 0], [0.1, 0.1]], LICHT_B, 0.2); k.face([[-0.3, 0, 0.03], [0.3, 0, 0.03], [0.3, 1.0, 0.03], [0, 0.6, 0.03]], [[0, 0], [1, 0], [1, 1], [0, 1]], LICHT_B, 0.2); k.face([[-0.3, 0, 0.03], [0, 0.6, 0.03], [-0.3, 1.0, 0.03]], [[0, 0], [1, 1], [0, 1]], LICHT_B, 0.2); bogen(k, q, { ring: 0.17, z0: 0, z1: 0, vor: 0.13, stein: HELL, unten: false, seed: x }); for (const s of [-1, 1]) k.box(0.17, 1.0, 0.14, HELL, { x: s * 0.385, y: 0.5, z: 0.06, seed: s }); k.box(1.1, 0.12, 0.26, HELL, { y: -0.06, z: 0.09 }); k.box(0.03, 1.45, 0.04, MAT.iron, { y: 0.72, z: 0.06 }); for (const y of [0.35, 0.75, 1.1]) k.box(0.58, 0.025, 0.04, MAT.iron, { y, z: 0.06 }); };
  lanz(6.1, -3.5, 0); lanz(4.5, -5.6, W); lanz(4.5, -7.9, W);
  // Dachreiter mit Glocke
  k.at(6.3, 6.75, -6.9); k.box(1.0, 0.5, 1.0, MAT.woodDark, { y: 0.0 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.12, 1.05, 0.12, MAT.woodDark, { x: a * 0.4, y: 0.75, z: b * 0.4, seed: a + b }); k.box(1.0, 0.12, 1.0, MAT.woodDark, { y: 1.3 }); k.at(6.3, 8.1, -6.9, 0, PI / 4); k.lathe([[0.9, 0], [0.42, 0.75], [0.02, 1.75]], 4, MAT.roof, { weich: false, ring: true }); k.lathe([[0.03, 1.7], [0.025, 2.4], [0.001, 2.45]], 5, MAT.gold, { ring: true }); k.at(6.3, 7.25, -6.9); k.lathe([[0.27, 0], [0.24, 0.05], [0.17, 0.28], [0.13, 0.42], [0.02, 0.5]], 10, MAT.gold, { ring: true });
  E.lamp(8, 2.6, -2.5, 0x7fa4ff, 5, 7);
}

// ------------------------------------------------------------------ Banner: ein Netz, eine Textur, Wind im Eckpunkt-Programm
export function wappenMalen() {
  const W0 = 256, H0 = 768, c = document.createElement('canvas'); c.width = W0 * 4; c.height = H0; const x = c.getContext('2d'); x.lineJoin = x.lineCap = 'round';
  [['#7a4708', '#9c6114'], ['#38195f', '#4e2a82'], ['#3b5275', '#4f6b92'], ['#5a1518', '#7b2420']].forEach(([a, b], i) => {
    const X = i * W0; x.save(); x.beginPath(); x.moveTo(X + 4, 0); x.lineTo(X + W0 - 4, 0); x.lineTo(X + W0 - 4, H0 - 10); x.lineTo(X + W0 / 2, H0 - 120); x.lineTo(X + 4, H0 - 10); x.closePath(); x.clip(); x.fillStyle = a; x.fillRect(X, 0, W0, H0);
    x.fillStyle = b; x.fillRect(X + W0 / 2, 0, W0 / 2, H0); for (let f = 0; f < 5; f++) { const g = x.createLinearGradient(X + f * 52, 0, X + f * 52 + 52, 0); g.addColorStop(0, 'rgba(0,0,0,0.26)'); g.addColorStop(0.5, 'rgba(255,240,210,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.26)'); x.fillStyle = g; x.fillRect(X + f * 52, 0, 52, H0); }
    x.strokeStyle = '#c9983f'; x.lineWidth = 12; x.beginPath(); x.moveTo(X + 20, -10); x.lineTo(X + 20, H0 - 52); x.lineTo(X + W0 / 2, H0 - 148); x.lineTo(X + W0 - 20, H0 - 52); x.lineTo(X + W0 - 20, -10); x.stroke(); x.lineWidth = 7; for (const y of [70, 88]) { x.beginPath(); x.moveTo(X + 26, y); x.lineTo(X + W0 - 26, y); x.stroke(); }
    x.translate(X + W0 / 2, 300); x.fillStyle = x.strokeStyle = '#e8c878'; [eule, tribar, mond, schluessel][i](x);
    x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.fest = true; return t;
}
function eule(x) { x.beginPath(); x.ellipse(0, 40, 62, 92, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-64, -92); x.quadraticCurveTo(-30, -64, 0, -64); x.quadraticCurveTo(30, -64, 64, -92); x.quadraticCurveTo(76, -20, 0, 16); x.quadraticCurveTo(-76, -20, -64, -92); x.fill(); x.fillStyle = '#4d2c06'; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 26, -34, 19, 0, 7); x.fill(); } x.fillStyle = '#e8c878'; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 26, -34, 8, 0, 7); x.fill(); } x.fillStyle = '#4d2c06'; x.beginPath(); x.moveTo(-9, -18); x.lineTo(9, -18); x.lineTo(0, 6); x.fill(); x.strokeStyle = '#4d2c06'; x.lineWidth = 6; for (let r = 0; r < 3; r++) for (let i = -1; i <= 1; i++) { x.beginPath(); x.arc(i * 30, 34 + r * 28, 13, 0, PI); x.stroke(); } }
function tribar(x) { const n = 3, s = 26, e = Math.sqrt(3) / 2, cx = n / 2, cy = n * e / 3; let P = [[-2, -1], [-1, -2], [n + 3, -2], [0, n + 1], [0, n], [n + 1, -1]]; for (const f of ['#f0d692', '#c49a48', '#8f6a2c']) { x.fillStyle = f; x.beginPath(); P.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo']((a + b / 2 - cx) * s, -(b * e - cy) * s)); x.closePath(); x.fill(); x.strokeStyle = '#1f0d3a'; x.lineWidth = 4; x.stroke(); P = P.map(([a, b]) => [n - a - b, a]); } }
function mond(x) { x.beginPath(); x.arc(0, 0, 84, 0.95, 5.33); x.quadraticCurveTo(-40, 0, Math.cos(0.95) * 84, Math.sin(0.95) * 84); x.fill(); for (const [a, b, r] of [[44, -26, 24], [66, 32, 15], [22, 40, 12]]) { x.beginPath(); for (let i = 0; i < 10; i++) { const w = -PI / 2 + i * PI / 5, q = i % 2 ? r * 0.42 : r; x.lineTo(a + Math.cos(w) * q, b + Math.sin(w) * q); } x.fill(); } }
function schluessel(x) { for (const s of [-1, 1]) { x.save(); x.rotate(s * 0.62); x.lineWidth = 15; x.beginPath(); x.moveTo(0, -52); x.lineTo(0, 92); x.stroke(); x.lineWidth = 13; x.beginPath(); x.arc(0, -76, 25, 0, 7); x.stroke(); x.fillRect(s > 0 ? 0 : -36, 60, 36, 13); x.fillRect(s > 0 ? 0 : -28, 82, 28, 13); x.restore(); } }
function banner(E) {
  const p = [], n = [], u = [], w = [], ix = [], k = new Kit(), NY = 10, NX = 3;
  const haenge = (x, y, z, ry, b, h, art, phase, stange = true, ab = 0.16) => { const c = Math.cos(ry), s = Math.sin(ry), o = p.length / 3; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const a = (i / NX - 0.5) * b; p.push(x + a * c + ab * s, y - h * j / NY, z - a * s + ab * c); n.push(s, 0, c); u.push((art + 0.012 + 0.976 * i / NX) / 4, 1 - j / NY); w.push(j / NY * h * 0.3, phase); if (i < NX && j < NY) { const q = o + j * (NX + 1) + i; ix.push(q, q + NX + 1, q + 1, q + 1, q + NX + 1, q + NX + 2); } }
    if (stange) { k.at(x + ab * s, y + 0.02, z + ab * c, 0, ry); k.box(b + 0.3, 0.07, 0.07, MAT.woodDark); for (const q of [-1, 1]) { k.box(0.1, 0.1, 0.1, MAT.gold, { x: q * (b / 2 + 0.18) }); k.box(0.04, 0.04, ab + 0.05, MAT.iron, { x: q * (b / 2 - 0.1), z: -ab / 2 }); } } };
  for (const s of [-1, 1]) haenge(s * 6.1, 9.0, 14.6 + 2.42, 0, 1.35, 4.2, s < 0 ? 3 : 2, s, true, 0.2); // Tortürme
  for (const s of [-1, 1]) haenge(-11.5, 6.35, 1 + s * 2.95, EAST, 0.95, 2.6, 0, s + 2); haenge(3.35, 6.35, -9.5, S, 0.95, 2.9, 1, 5); haenge(-3.35, 6.35, -9.5, S, 0.95, 2.7, 1, 6); for (const s of [-1, 1]) haenge(11.5, 6.35, s * 2.95, W, 0.95, 2.6, 2, s + 8); // Hoftore
  for (const s of [-1, 1]) haenge(s * 5.45, 6.6, 11.5, N, 0.95, 2.1, 3, s + 11);
  const arm = (dir, y, d, art) => haenge(Math.sin(dir) * d, y, Math.cos(dir) * d, dir - PI / 2, 0.34, 0.62, art, dir, false, 0); arm(1.5 * PI, 2.33, 0.85, 0); arm(PI, 2.8, 0.85, 1); arm(0.5 * PI, 1.86, 0.7, 2); // Wimpel am Wegweiser
  E.kit(k); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 2)); g.setIndex(ix);
  const zeit = { value: 0 }, m = new THREE.MeshLambertMaterial({ map: wappenAtlas(wappenMalen), side: THREE.DoubleSide, alphaTest: 0.5 }); if (!calm) E.timeUniforms.push(zeit); m.name = 'Banner'; m.customProgramCacheKey = () => 'vb-banner';
  m.onBeforeCompile = s => { s.uniforms.uZeit = zeit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aW; uniform float uZeit;\nfloat wind( vec3 q ){ float t = uZeit; return sin( t * 1.5 + aW.y * 2.1 - q.y * 1.4 ) * 0.6 + sin( t * 2.7 + aW.y - q.y * 2.6 + ( q.x + q.z ) * 1.7 ) * 0.3 + 0.35 * sin( t * 0.37 + aW.y ); }')
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize( normal + vec3( 0.0, 1.0, 0.0 ) * cos( uZeit * 1.5 + aW.y * 2.1 - position.y * 1.4 ) * aW.x * 0.28 );').replace('#include <begin_vertex>', 'vec3 transformed = position + normal * wind( position ) * aW.x * 0.17;'); };
  const f = new THREE.Mesh(g, m); f.receiveShadow = true; f.userData.dyn = true; f.name = 'banner'; E.scene.add(f);
}
