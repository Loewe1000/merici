import * as THREE from 'three';
import { MAT } from '../engine.js';
import { surf, Kit } from '../gfx/materials.js';
import { schild } from './wappen.js';
import { PI, N, S, EAST, W, FLATX, rnd } from './common.js';
// ------------------------------------------------------------------ Gruft: Friedhof, Mausoleum, Kammern A bis C, Krypta
const NAMEN = ['engel', 'rabe', 'zaun', 'kreuz', 'weide', 'presse', 'regal', 'pult', 'werkbank', 'kerzen', 'kristall', 'ritter']; // blender/gruft.py
export const MODELS = Object.fromEntries(NAMEN.map(n => ['bl_gruft_' + n, `assets/blender/gruft_${n}.glb`]));
const DOCHTE = [[-0.346, 0.404, 0.286], [-0.034, 0.289, 0.456], [0.423, 0.279, 0.134], [-0.273, 0.482, -0.046], [0.26, 0.593, -0.018], [0.022, 0.386, 0.189], [-0.147, 0.632, 0.114], [0.066, 0.581, -0.214], [-0.134, 0.31, -0.453], [0.152, 0.354, -0.443], [0.24, 0.356, 0.161], [-0.026, 0.554, 0.017], [-0.156, 0.294, -0.302]]; // Dochtspitzen des Kerzenmeers
const TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), BLAU = 0x4f9dff, GLUT = 0xff6a3a;
const F = {
  grab: surf('block', 0x9298a0, { moos: 0.8 }), grab2: surf('block', 0x757b86, { moos: 0.6 }), huegel: surf('erde', 0x4a5f36), wein: surf('stoff', 0x6e2230), marmor: surf('putz', 0x8b97ad), marmorD: surf('putz', 0x4e5a74),
  kalt: surf('bruch', 0x6b7d7c), kaltT: surf('stoff', 0x2f5a58), kaltB: surf('pflaster', 0x66706c), violett: surf('putz', 0x75608c), violettT: surf('stoff', 0x4d2c66), violettD: surf('putz', 0x3c2b4e), dunkelB: surf('dielen', 0x59463f),
  putz: surf('putz', 0xa9b8d2), stein: surf('block', 0x8792a6), blauB: surf('quader', 0x5c6d8c), nacht: surf('putz', 0x22366a), blauT: surf('stoff', 0x2b4580), krypta: surf('quader', 0x6c7484), kryptaB: surf('quader', 0x5f6674), saeule: surf('quader', 0x8d929c), nachtS: surf('block', 0x8a92a4),
  gold: MAT.gold, holz: surf('dielen', 0x4a3326), holzH: surf('dielen', 0x6b4a30), papier: surf('stoff', 0xd8c89e), papier2: surf('stoff', 0xbfae86), seil: surf('stoff', 0x6e5f45), wachsR: surf('stoff', 0x9c1f1b), wachsV: surf('stoff', 0x6a35a0), wachsB: surf('stoff', 0x2c55b0), eisen: MAT.iron,
  lRot: surf('licht', 0xd02a18), lBlau: surf('licht', 0x2f7ae0), lGruen: surf('licht', 0x3fc08a), lViolett: surf('licht', 0x8a4be0), lStern: surf('licht', 0xd8b45a),
};
// Vieleck (gegen den Uhrzeigersinn, konvex) mit Dicke d; Vorderseite +z
function platte(k, pts, d, mat, tint = 1, seed = 0) {
  const z = d / 2, uv = p => [p[0] + seed, p[1] + seed * 0.3], n = pts.length;
  for (let i = 1; i < n - 1; i++) { const t = [pts[0], pts[i], pts[i + 1]]; k.face(t.map(p => [p[0], p[1], z]), t.map(uv), mat, tint); const r = [t[0], t[2], t[1]]; k.face(r.map(p => [p[0], p[1], -z]), r.map(uv), mat, tint); }
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.face([[a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z], [a[0], a[1], z]].reverse(), [[0, d], [l, d], [l, 0], [0, 0]], mat, tint * 0.92); }
}
const bogen = (w, h, n = 6, spitz = 1) => { const r = w / 2, p = [[-r, 0], [r, 0]]; for (let i = 0; i <= n; i++) { const a = PI * i / n; p.push([Math.cos(a) * r, h - r * spitz + Math.sin(a) * r * spitz * (1 - 0.12 * (spitz > 1 ? Math.abs(Math.cos(a)) : 0))]); } return p; };
const halbmond = (k, r, d, mat) => { const m = k.m.clone(); for (let i = 0; i < 9; i++) { const a = -1.25 + 2.5 * i / 9, b = -1.25 + 2.5 * (i + 1) / 9, P = t => [[-Math.cos(t) * r, Math.sin(t) * r], [-Math.cos(t) * r * (0.99 - 0.42 * Math.cos(t * 1.2)), Math.sin(t) * r * 0.96]]; const [o0, i0] = P(a), [o1, i1] = P(b); platte(k, [i0, i1, o1, o0], d, mat); } k.m.copy(m); };

// Buntglas: ein Bild für alle Fenster (Schlüssel, Mond, Rabe, rundes Mondfenster) und den Verlauf der Lichtstrahlen
function glasbild() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const scheiben = (X, Y, w, h, farben, q = 42) => { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.fillStyle = '#05070f'; x.fillRect(X, Y, w, h);
    for (let j = -1; j < h / q * 2 + 1; j++) for (let i = -1; i < w / q + 1; i++) { const cx = X + (i + (j % 2 ? 0.5 : 0)) * q, cy = Y + j * q * 0.62, t = 1 - Math.abs((cy - Y) / h - 0.42) * 0.9; x.fillStyle = farben[Math.floor(r() * farben.length)]; x.globalAlpha = Math.max(0.25, Math.min(1, t * (0.7 + 0.5 * r()))); x.beginPath(); x.moveTo(cx, cy - q * 0.57); x.lineTo(cx + q * 0.46, cy); x.lineTo(cx, cy + q * 0.57); x.lineTo(cx - q * 0.46, cy); x.fill(); } x.globalAlpha = 1; x.restore(); };
  const rand = (X, Y, w, h, a, b) => { const q = 32; for (let i = 0; i * q < h; i++) for (const e of [X, X + w - 20]) { x.fillStyle = i % 2 ? a : b; x.fillRect(e + 2, Y + i * q + 2, 16, q - 4); } x.fillStyle = '#05070f'; x.fillRect(X + 20, Y, 5, h); x.fillRect(X + w - 25, Y, 5, h); };
  const B = ['#1c4fd0', '#2a6df0', '#173a9c', '#3c8cff', '#2456c8', '#5a35c0'], blei = () => { x.strokeStyle = '#05070f'; x.lineWidth = 7; x.lineJoin = 'round'; };
  for (const i of [0, 1, 2]) { scheiben(i * 256, 0, 256, 768, i === 1 ? ['#1d45b8', '#2e63e6', '#16328a', '#3f7dff', '#24309a'] : B); rand(i * 256, 0, 256, 768, '#d79a2c', '#7a3fd0'); }
  const strahlen = (X, Y, n, r0, r1) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = 0.4 / n * TAU; x.fillStyle = i % 2 ? '#8fc0ff' : '#cfe4ff'; x.beginPath(); x.moveTo(X + Math.cos(a - b) * r0, Y + Math.sin(a - b) * r0); x.lineTo(X + Math.cos(a) * r1, Y + Math.sin(a) * r1); x.lineTo(X + Math.cos(a + b) * r0, Y + Math.sin(a + b) * r0); x.fill(); blei(); x.lineWidth = 3; x.stroke(); } };
  const mond = (X, Y, R) => { const g = x.createRadialGradient(X - R * 0.3, Y, R * 0.1, X, Y, R); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#cfe0ff'); x.fillStyle = '#0d2468'; x.beginPath(); x.arc(X, Y, R * 1.12, 0, 7); x.fill(); blei(); x.stroke(); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0.62, TAU - 0.62); x.arc(X + R * 0.62, Y, R * 0.6, TAU - 1.32, 1.32, true); x.closePath(); x.fill(); x.stroke(); for (const w of [2.2, 3.14, 4.08]) { x.beginPath(); x.moveTo(X + Math.cos(w) * R, Y + Math.sin(w) * R); x.lineTo(X + Math.cos(w) * R * 0.2, Y + Math.sin(w) * R * 0.55); x.lineWidth = 4; x.stroke(); } };
  strahlen(384, 330, 16, 104, 150); mond(384, 330, 84); for (const [a, b, q] of [[384, 130, 20], [330, 560, 14], [438, 560, 14], [384, 620, 22]]) strahlen(a, b, 6, q * 0.4, q * 1.5);
  { x.fillStyle = '#ffcf5e'; blei(); const X = 128, Y = 250; for (const [a, b] of [[-34, 0], [34, 0], [0, -46]]) { x.beginPath(); x.arc(X + a, Y + b, 32, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#15328c'; x.beginPath(); x.arc(X + a, Y + b, 14, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#ffcf5e'; } x.beginPath(); x.rect(X - 11, Y + 26, 22, 270); x.fill(); x.stroke(); for (const [y, l] of [[250, 56], [200, 42]]) { x.beginPath(); x.rect(X + 11, Y + y, l, 26); x.fill(); x.stroke(); } x.beginPath(); x.ellipse(X, Y + 44, 24, 11, 0, 0, 7); x.fill(); x.stroke(); strahlen(128, 640, 8, 10, 34); strahlen(128, 110, 6, 8, 26); }
  { const X = 640, Y = 340, P = (l, f, b = true) => { x.beginPath(); l.forEach((p, i) => (i ? x.lineTo : x.moveTo).call(x, X + p[0], Y + p[1])); x.closePath(); x.fillStyle = f; x.fill(); if (b) { blei(); x.lineWidth = 5; x.stroke(); } };
    x.fillStyle = '#ffe2a0'; x.beginPath(); x.arc(X, Y - 60, 86, 0, 7); x.fill(); blei(); x.stroke(); P([[-52, 40], [-70, 170], [-30, 260], [-6, 130]], '#27306a'); P([[-6, 130], [-30, 260], [14, 230], [34, 90]], '#3b4690'); P([[-40, -90], [-66, 10], [-52, 60], [-6, 130], [40, 90], [52, 10], [30, -70]], '#1a2150'); P([[-6, -20], [52, 10], [64, 130], [22, 190], [-4, 90]], '#34408c'); P([[-40, -90], [-22, -132], [14, -136], [36, -106], [30, -70], [-10, -60]], '#232b62'); P([[-22, -132], [-40, -90], [-92, -84], [-60, -112]], '#ffb340'); x.fillStyle = '#fff'; x.beginPath(); x.arc(X - 14, Y - 106, 8, 0, 7); x.fill(); strahlen(640, 660, 8, 10, 34); }
  scheiben(768, 0, 256, 256, ['#3f6fe8', '#5c93ff', '#2c55c4', '#86b4ff'], 36); strahlen(896, 128, 12, 74, 112); mond(896, 128, 62);
  { const d = x.createImageData(256, 512); for (let j = 0; j < 512; j++) for (let i = 0; i < 256; i++) { const u = i / 127.5 - 1, v = j / 511, a = Math.pow(Math.max(0, 1 - u * u), 1.6) * Math.min(1, v * 7) * Math.pow(1 - v, 1.35) * (0.72 + 0.28 * Math.sin(i * 0.13 + 1) * Math.sin(i * 0.047)), k = (j * 256 + i) * 4; d.data[k] = 120 * a; d.data[k + 1] = 170 * a; d.data[k + 2] = 255 * a; d.data[k + 3] = 255; } x.putImageData(d, 768, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.fest = true; return t;
}
// Sammelt Flächen mit Texturlage (Pixel im Buntglasbild) zu einem Netz
class Glas {
  constructor() { this.p = []; this.u = []; this.i = []; this.c = []; }
  add(pts, px, hell = 1) { const b = this.p.length / 3; pts.forEach((q, i) => { this.p.push(...q); this.u.push(px[i][0] / 1024, 1 - px[i][1] / 1024); this.c.push(hell, hell, hell); }); for (let i = 1; i < pts.length - 1; i++) this.i.push(b, b + i, b + i + 1); }
  mesh(mat, name) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.name = name; return m; }
}

// Wege zu jeder Station und Umrisse für den Burgplan (Felder: world.js)
const u = -7, weg = (id, punkte, mehr) => ({ id, punkte, ...mehr }), raum = (id, name, x0, z0, x1, z1, ebene, schritte) => ({ id, name, form: [[x0, z0], [x1, z1]], ebene, schritte });
export const ANBAU = {
  ersetzt: ['friedhof', 'gruft'],
  wege: [
    weg('friedhof', [[14.5, 0, 0], [20, 0, 0], [25, 0, 0], [27, 0, 0]]), weg('friedhof', [[14.5, 0, 0], [14.5, 0, -1.6]]),
    weg('gruft', [[27, 0, 0], [31, 0, 0]], { tuer: 'ivy', flug: 1.9 }), weg('gruft', [[31, 0, 0], [31.3, 0, 0.8]]),
    weg('gruft', [[31, 0, 0], [33.6, -1.1, 0], [36.4, -3.1, 0], [40, -5.6, 0], [43.4, u, 0]], { tuer: 'gitter', flug: 1.8 }),
    weg('gruft', [[43.4, u, 0], [48, u, 0], [52.4, u, 0]]), weg('gruft', [[48, u, 0], [48, u, -1.8]]), weg('gruft', [[52.4, u, 0], [57, u, 0]], { tuer: 'mitm', flug: 1.9 }),
    weg('gruft', [[57, u, 0], [61, u, 0], [66.4, u, 0]]), weg('gruft', [[61, u, 0], [60, u, -0.8]]), weg('gruft', [[66.4, u, 0], [71.4, u, 0]], { tuer: 'cert', flug: 1.9 }),
    weg('gruft', [[71.4, u, 0], [71.4, u, -1.8]]), weg('gruft', [[71.4, u, 0], [77.2, u, 0]], { tuer: 'altar', flug: 1.9 }), weg('gruft', [[77.2, u, 0], [77.2, u, -1.6]]), weg('gruft', [[77.2, u, 0], [80.4, u, 0]]),
    weg('gruft', [[80.4, u, 0], [83.4, u, 0]], { tuer: 'sig', flug: 1.9 }), weg('gruft', [[83.4, u, 0], [85.6, u, 1.1]]), weg('gruft', [[83.4, u, 0], [86, u, 0], [90, u, 0], [94.5, u, 0]])],
  plan: [raum('friedhof', 'Friedhof', 12, -10, 36, 10, 0, ['ivy']), raum('mausoleum', 'Mausoleum', 29.5, -3.5, 36, 3.5, 0, ['gitter']), raum('kammerA', 'Kammer A', 42, -6, 54, 6, -1, ['mitm']), raum('kammerB', 'Kammer B', 54.6, -4, 67.6, 4, -1, ['cert']),
    raum('kammerC', 'Kammer C', 68.6, -4, 81.4, 4, -1, ['altar', 'sig']), raum('krypta', 'Krypta', 82, -10, 102, 10, -1, ['fracht', 'quiz', 'frag:mond'])],
};

export function gruft(E, api) {
  const y = -7, k0 = new Kit(); let seed = 11; const zz = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647); // eigener Zufall, lässt rnd() in Ruhe
  const kerze = (x, yy, z, s = 0.24, color) => { const m = new THREE.Object3D(); m.position.set(x, yy, z); E.flames.push({ x, y: yy, z, s, color, owner: null, p: zz(0, 10), m }); }; // wie E.flame, aber ohne rnd() und ohne Ersatzkegel
  const mod = (name, x, yy, z, ry = 0, s = 1, { rx = 0, rz = 0, sx, cast = yy > -2 } = {}) => { const m = E.model('bl_gruft_' + name, { x, y: yy, z, ry, s, sx }); if (!m) return null; m.rotation.set(rx, ry, rz, 'YXZ'); m.traverse(o => { if (o.isMesh) o.castShadow = cast; }); E.staticMeshes.push(m); return m; };
  const kerzenmeer = (x, yy, z, ry = 0, s = 1, col = true) => { mod('kerzen', x, yy, z, ry, s); const c = Math.cos(ry) * s, n = Math.sin(ry) * s; for (const [a, h, b] of DOCHTE) kerze(x + a * c + b * n, yy + h * s, z - a * n + b * c, 0.26); if (col) festC(x, z, 0.6 * s, yy, yy + 0.6 * s); };
  const fest = (x0, z0, x1, z1, y0, y1) => (E.collider(x0, z0, x1, z1, y0, y1).noTop = true), festC = (x, z, r, y0, y1) => (E.colliderC(x, z, r, y0, y1).noTop = true); // Hindernis ohne Sitzplatz für den Raben
  const glas = new Glas(), schein = new Glas();

  // ================================================================ Friedhof
  E.wall(12, -10, 36, -10, { merlons: true }); E.wall(36, -10, 36, 10, { merlons: true }); E.wall(12, 10, 36, 10, { merlons: true });
  E.pebbles = E.pebbles.filter(q => !(q[0] > 28.4 && q[0] < 36 && Math.abs(q[2]) < 4.6) && !(q[0] > 13.8 && q[0] < 28.6 && Math.abs(q[2] + 3.2) < 0.9)); // kein Geröll im Mausoleum und über dem Treppenschacht
  E.tower(36, 10, 2.4, 9, { out: [1, 1], hex: true }); E.tower(36, -10, 2.4, 9, { roof: false, out: [1, -1] });
  E.lantern(12.75, -3.95, { intensity: 24, dist: 9 }); E.lantern(26.6, -1.9, { intensity: 2.6 }); E.torch(28.44, 3.3, -1.7, W, { light: false }); E.torch(28.44, 3.3, 1.7, W, { light: false });
  E.lamp(26.9, 3.5, 0.2, 0xff9a45, 3.4, 9);
  E.arch(23, 0, PI / 2, 3.2, 4.3); // nur ein Bogen, vor dem Mausoleum: Ein zweiter am Eingang verdeckte Annas Botenbahn
  // Die Geschichte steht auf zwei alten Grabmälern
  const slab = (id, x, z, ry, zier) => { const gy = E.gy(x, z), W0 = 1.36, H0 = 2.02; k0.ground = gy; k0.at(x, gy, z, 0, ry); k0.box(1.6, 0.5, 0.62, F.grab2, { y: -0.12, topX: 0.76, topZ: 0.27, seed: x }); k0.box(W0 + 0.1, 0.12, 0.4, F.grab, { y: 0.19, seed: x + 1 });
    k0.at(x, gy + 0.22, z, 0, ry); platte(k0, bogen(W0, H0 - 0.22, 10), 0.2, F.grab, 0.95, x); // Stele mit Rundbogen, die Schrift sitzt auf dem Stein
    for (const s of [-1, 1]) k0.box(0.09, 1.1, 0.06, F.grab2, { x: s * (W0 / 2 - 0.05), y: 0.6, z: 0.11, seed: s }); k0.box(W0, 0.08, 0.09, F.grab2, { y: 1.25, z: 0.12 }); zier(gy + 1.73, x, z + 0.1);
    E.colliderC(x, z, 0.62, gy, gy + H0); if (!id) return; const g = E.doc(id, { x, y: gy + 0.85, z, ry, w: 1.05 }), d = g.userData.wand.back + 0.1; g.position.x += Math.sin(ry) * d; g.position.z += Math.cos(ry) * d; };
  slab('gruft_story', 16.2, -6.6, S, (y1, x, z) => { k0.at(x + 0.08, y1, z, 0, 0); halbmond(k0, 0.24, 0.07, F.gold); });
  slab(null, 24.8, -6.8, S, (y1, x, z) => { for (const s of [-1, 1]) { k0.at(x + s * 0.16, y1 + 0.12, z, PI / 2); k0.lathe([[0.1, 0], [0.1, 0.05], [0.055, 0.05], [0.055, 0]], 10, F.gold, { ring: true, weich: false }); k0.at(x + s * 0.16, y1 + 0.09, z + 0.02); k0.box(0.05, 0.24, 0.05, F.gold, { y: -0.18 }); k0.box(0.1, 0.04, 0.05, F.gold, { x: 0.05, y: -0.27 }); k0.box(0.08, 0.04, 0.05, F.gold, { x: 0.05, y: -0.19 }); } });
  // Grablicht: Glas in Rot oder Blau mit Eisendeckel
  const boden = (x, z, d = 0.45) => Math.max(E.gy(x, z), (E.gy(x + d, z) + E.gy(x - d, z) + E.gy(x, z + d) + E.gy(x, z - d)) / 4); // das Geländenetz glättet schmale Mulden
  const grablicht = (x, z, blau, yy = boden(x, z), s = 1) => { k0.at(x, yy, z); k0.ground = yy; k0.lathe([[0.075 * s, 0], [0.08 * s, 0.03 * s], [0.06 * s, 0.04 * s]], 7, F.eisen, { weich: false }); k0.lathe([[0.058 * s, 0.04 * s], [0.07 * s, 0.09 * s], [0.062 * s, 0.2 * s]], 7, blau ? F.lBlau : F.lRot, { weich: false }); k0.lathe([[0.07 * s, 0.2 * s], [0.045 * s, 0.24 * s], [0.03 * s, 0.24 * s]], 7, F.eisen, { weich: false }); kerze(x, yy + 0.235 * s, z, 0.22 * s, blau ? BLAU : GLUT); };
  // Grabstein (Umriss je nach Art) mit Sockel, darüber ein gewölbter Hügel
  const stein = (x, z, ry, art, kipp = 0, h = 1.05, licht = null, sd = 1) => {
    const gy = Math.min(E.gy(x, z), E.gy(x + 0.3, z), E.gy(x - 0.3, z)), w = 0.62 + 0.12 * (art % 2), mat = art % 3 ? F.grab : F.grab2; k0.ground = gy; k0.at(x, gy - 0.12, z, kipp * 0.6, ry, kipp);
    k0.box(w + 0.24, 0.24, 0.4, F.grab2, { y: 0.06, topX: w / 2 + 0.07, topZ: 0.16, seed: x }); const o = art === 0 ? bogen(w, h) : art === 1 ? bogen(w, h, 6, 1.5) : art === 2 ? [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.8], [w * 0.28, h * 0.92], [w * 0.06, h * 0.78], [-w * 0.2, h * 0.7], [-w / 2, h * 0.52]] : [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.76], [0, h], [-w / 2, h * 0.76]];
    if (art === 2) { platte(k0, [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.6], [-w / 2, h * 0.42]], 0.17, mat, 1, x); } else { platte(k0, o, 0.17, mat, 1, x); const m = k0.m.clone(); k0.m.multiply(new THREE.Matrix4().makeTranslation(0, h * 0.2, 0.07)); platte(k0, bogen(w * 0.68, h * 0.5, 4), 0.06, mat, 0.72, z); k0.m.copy(m); }
    const bx = x + Math.sin(ry) * 1.02, bz = z + Math.cos(ry) * 1.02; k0.at(bx, E.gy(bx, bz) - 0.1, bz, 0, ry); k0.m.scale(V(0.52, 1, 0.92)); k0.nm.getNormalMatrix(k0.m); k0.lathe([[1, 0], [0.92, 0.13], [0.66, 0.23], [0.3, 0.28], [0.01, 0.29]], 10, F.huegel, { tint: 1 });
    if (licht !== null) grablicht(x + Math.sin(ry) * 0.3 + Math.cos(ry) * 0.66 * sd, z + Math.cos(ry) * 0.3 - Math.sin(ry) * 0.66 * sd, licht, undefined, 1.1); festC(x, z, 0.38, gy, gy + 1); };
  [[20.4, -8.95, 0.05, 0, -0.07, 1.25, 0, 1], [13.7, -5.6, 0.1, 3, 0.09, 1.2, 1, -1], [18.1, -5.7, 0.25, 2, 0.1, 1.2], [14.2, -8.5, -0.1, 1, 0.05, 1.1], [22.7, -8.4, 0.05, 0, -0.06, 1.3], [29.4, -6.95, -0.1, 1, 0.08, 1.1, 1, -1], [27.7, -7.6, -0.25, 3, 0.07, 1.25, 0, -1], [26.3, -5.8, -0.1, 2, -0.09, 1.15], // Nordseite
    [15.4, 5.6, PI - 0.3, 1, 0.1, 1.25, 0, 1], [13.5, 7.2, PI + 0.3, 0, -0.08, 1.15, 1, -1], [21.3, 4.2, PI + 0.25, 3, 0.08, 1.2, 0, 1], [15.6, 8.5, PI, 3, 0.05, 1.1], [21.4, 8.7, PI + 0.1, 0, 0.09, 1.3]].forEach(a => stein(...a));
  // Blickpunkt: der trauernde Engel hält den Schlüssel, ringsum blaue Lichter
  { const x = 20.7, z = -5.5, gy = E.gy(x, z) - 0.06; k0.at(x, gy, z, 0, 0.4); k0.ground = gy; k0.lathe([[1.25, -0.5], [1.25, 0.1], [1.18, 0.16], [0.4, 0.17]], 8, F.grab, { weich: false }); mod('engel', x, gy + 0.15, z, -0.88, 1.12); festC(x, z, 1.0, gy - 0.3, gy + 2.6);
    for (const [a, r, b] of [[-2.0, 0.95, 1], [-1.45, 1.02, 1], [-0.3, 0.98, 1], [0.2, 1.0, 1], [-2.5, 1.0, 0]]) grablicht(x + Math.sin(a) * r, z + Math.cos(a) * r, b, gy + 0.15, 1.15); E.light({ position: V(x - 1.3, gy + 1.5, z + 1.5), color: new THREE.Color(0x6aa8ff), intensity: 11, distance: 9, decay: 1.4, steady: true }); }
  // Familiengrab hinter Eisenzaun, rote Lichter
  const zaun = (x, z, laengs, sx = 1) => { const gy = Math.min(E.gy(x - 0.9, z), E.gy(x, z), E.gy(x + 0.9, z)) - 0.06, l = 1.2 * sx; mod('zaun', x, gy, z, laengs ? 0 : PI / 2, 1, { sx }); E.collider(x - (laengs ? l : 0.16), z - (laengs ? 0.16 : l), x + (laengs ? 0.16 * 0 + l : 0.16), z + (laengs ? 0.16 : l), gy, gy + 1.9).noTop = true; };
  zaun(25.35, 3.75, true); zaun(27.55, 3.75, true, 0.83); zaun(24.15, 4.95, false); zaun(24.15, 7.35, false); { const gy = E.gy(24.15, 9) - 0.06; zaun(24.15, 9.0, false, 0.4); }
  for (const [x, z, r, s, t] of [[26.0, 6.9, PI + 0.12, 1.05, 0.03], [27.9, 6.3, PI - 0.2, 0.86, -0.07]]) { const gy = E.gy(x, z) - 0.08; mod('kreuz', x, gy, z, r, s, { rz: t }); festC(x, z, 0.5, gy, gy + 1.6); }
  { const x = 26.9, z = 8.6; stein(x, z, PI, 1, -0.05, 1.2); } for (const [x, z, b] of [[25.4, 6.3, 0], [26.6, 6.2, 0], [27.4, 5.6, 0], [28.35, 5.7, 1], [25.0, 5.2, 0]]) grablicht(x, z, b); E.light({ position: V(26.6, E.gy(26.6, 5.6) + 1.0, 5.4), color: new THREE.Color(0xff6238), intensity: 5, distance: 6, decay: 1.5 });
  for (const [x, z, b] of [[17.1, -6.3, 1], [24.0, -6.4, 0], [23.4, 6.5, 1]]) grablicht(x, z, b, undefined, 1.1);
  // Trauerweide, kahle Bäume, steinerne Raben
  { const x = 18.4, z = 7.1, gy = E.gy(x, z); mod('weide', x, gy, z, 0.5, 1); E.collider(x - 0.4, z - 0.4, x + 0.4, z + 0.4, gy, gy + 5).noTop = true; }
  E.tree(18, -7.6, 1); E.tree(31, -7.5, 0.9); E.tree(31.5, 7.5, 1.1); E.deco('kn_stump', 23.6, E.gy(23.6, 3.6), 3.6, 0, 3);
  mod('rabe', 16.2, E.gy(16.2, -6.6) + 2.0, -6.6, 0.5, 0.95); mod('rabe', 26.06, E.gy(26, 6.9) - 0.08 + 1.98 * 1.05, 6.9, PI + 0.9, 0.95);

  // ================================================================ Mausoleum mit Efeutür
  E.wall(29, -4, 29, 4, { h: 5, gaps: [{ c: 0, w: 2.2, h: 3 }], mat: MAT.stoneDark }); E.wall(29, -4, 35.5, -4, { h: 5, mat: MAT.stoneDark }); E.wall(29, 4, 35.5, 4, { h: 5, mat: MAT.stoneDark });
  E.ceiling(29, -4, 36, 4, 5, MAT.stoneDark);
  E.gableRoof(32.31, 5.5, 0, 7.22, 8.8, 2.6, { gable: MAT.stoneDark }); // Giebel zeigt zur Tür, hinten endet das Dach auf der Burgmauer (x bis 36,5)
  for (let i = 0; i < 167; i++) rnd(); // hält die Zufallsfolge stabil; Efeu setzt gfx/nature.js
  E.door('ivy', { x: 29, z: 0, axis: 'z', w: 2.2, h: 3, dir: -1, label: 'Efeuberankte Tür' }); // Bert öffnet von innen, die Tür selbst ist kein Ziel
  E.onSolve('ivy', i => E.openDoor('ivy', i));
  E.box(2.5, 0.1, 7, 30.75, 0.03, 0, F.blauB, { cast: false, static: true }); E.box(3.5, 0.1, 2.5, 33.75, 0.03, -2.25, F.blauB, { cast: false, static: true }); E.box(3.5, 0.1, 2.5, 33.75, 0.03, 2.25, F.blauB, { cast: false, static: true });
  for (const sz of [-1.15, 1.15]) E.box(3.6, 0.5, 0.25, 33.8, 0.25, sz, MAT.stone2, { collide: true });
  { const k = new Kit(); k.ground = 0.08;
    for (const s of [-1, 1]) { k.at(32.5, 0, s * 3.5, 0, s < 0 ? 0 : PI); k.box(5.9, 3.0, 0.08, F.marmor, { y: 1.75, z: 0.03 }); k.box(5.95, 0.36, 0.14, F.marmorD, { y: 0.24, z: 0.06 }); k.box(5.95, 0.12, 0.16, F.marmorD, { y: 3.28, z: 0.07 }); // Marmortafeln mit Namensschildern
      for (const x of [-1.9, 0, 1.9]) { k.at(32.5 + (s < 0 ? x : -x), 0.62, s * 3.42, 0, s < 0 ? 0 : PI); platte(k, bogen(1.34, 2.3, 8), 0.07, F.marmorD, 0.9, x); k.box(0.78, 0.34, 0.05, F.stein, { y: 0.78, z: 0.05 }); k.box(0.62, 0.2, 0.05, F.gold, { y: 0.78, z: 0.07, tint: 0.3 }); k.at(32.5 + (s < 0 ? x : -x) + (s < 0 ? 0.12 : -0.12), 2.15, s * 3.36, 0, s < 0 ? 0 : PI); halbmond(k, 0.33, 0.07, F.stein); }
      k.at(34.7, 0.08, s * 2.45); k.ground = 0.08; k.box(0.95, 0.14, 0.95, F.stein, { y: 0.07 }); k.box(0.72, 0.62, 0.72, F.marmor, { y: 0.45, topX: 0.33, topZ: 0.33 }); k.box(0.86, 0.12, 0.86, F.stein, { y: 0.82 }); mod('rabe', 34.72, 0.955, s * 2.45, W + s * 0.32, 2.3); fest(34.2, s * 2.45 - 0.5, 35.2, s * 2.45 + 0.5, 0, 1.0); fest(34.9, s > 0 ? 1.0 : -3.7, 36, s > 0 ? 3.7 : -1.0, 0, 3); }
    k.at(35.42, 3.35, 0, 0, W); for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU, m = k.m.clone(); k.m.multiply(new THREE.Matrix4().makeRotationZ(a).setPosition(Math.cos(a) * 0.98, Math.sin(a) * 0.98, 0.05)); k.nm.setFromMatrix4(k.m); k.box(0.24, 0.36, 0.24, F.stein, { seed: i, tint: 0.85 + 0.3 * zz() }); k.m.copy(m); }
    E.kit(k, { cast: false }); const P = [], U = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; P.push([35.38, 3.35 + Math.sin(a) * 0.9, Math.cos(a) * 0.9]); U.push([896 + Math.cos(a) * 122, 128 - Math.sin(a) * 122]); } glas.add(P, U);
    for (const q of [-1, 1]) schein.add([[35.3, 3.35 + 0.7 * q, -0.6], [35.3, 3.35 - 0.7 * q, 0.6], [30.4, 0.6 - 0.8 * q, 0.9], [30.4, 0.6 + 0.8 * q, -0.9]], [[770, 262], [1022, 262], [1022, 766], [770, 766]]); }
  E.lamp(34.4, 3.3, 0, 0x86b0ff, 4, 9); kerzenmeer(32.9, 0.08, -2.85, 0.5, 0.85); kerzenmeer(32.9, 0.08, 2.85, 2.4, 0.75); E.lamp(32.6, 1.5, -2.2, 0xff9a50, 1.6, 6);

  // Schwenkgitter über der Treppe (Blatt „Schlüssel zählen“) und Zaun auf den Brüstungen, sonst springt man daran vorbei
  { const k = new Kit(), I = F.eisen, x = 31.78; k.ground = 0.08; for (const s of [-1, 1]) { k.at(x, 0.08, s * 1.13); k.box(0.2, 2.62, 0.2, F.stein, { y: 1.31, seed: s }); k.box(0.3, 0.14, 0.3, F.stein, { y: 2.66 }); k.lathe([[0.1, 2.73], [0.13, 2.84], [0.08, 2.96], [0.001, 3.0]], 7, F.stein, { weich: false });
      for (let i = 0; i < 15; i++) { k.at(32.12 + i * 0.24, 0.5, s * 1.15); k.box(0.03, 1.2, 0.03, I, { y: 0.6 }); k.lathe([[0.035, 1.18], [0.001, 1.32]], 4, I, { weich: false }); } k.at(33.72, 0, s * 1.15); for (const h of [0.66, 1.52]) k.box(3.68, 0.05, 0.05, I, { y: h }); fest(31.68, s * 1.15 - 0.14, 35.6, s * 1.15 + 0.14, 0, 3); }
    k.at(x, 2.5, 0); k.box(0.16, 0.16, 2.1, F.stein); E.kit(k); const d = E.door('tor_gitter', { x, z: 0, y: 0.08, axis: 'z', w: 1.9, h: 2.3, kind: 'gate', dir: -1, label: 'Gitter zur Gruft', use: () => api.toast('Das Gitter ist zu. Die vier Ziffern stellst du am Pult rechts ein.') }); d.kind = 'fluegel'; E.openDoor('tor_gitter', true); E.onSolve('gitter', i => E.openDoor('tor_gitter', i)); }
  // ================================================================ Treppe
  const cm = F.krypta;
  E.stairs({ axis: 'x', a0: 32, a1: 42, b0: -1, b1: 1, h0: 0, h1: y, mat: MAT.stoneDark });
  E.wall(32, -1.3, 41.2, -1.3, { y, h: 6.97, t: 0.6, mat: cm }); E.wall(32, 1.3, 41.2, 1.3, { y, h: 6.97, t: 0.6, mat: cm });
  E.ceiling(35.9, -1.6, 42, 1.6, -0.6, cm, 0.5);
  E.torch(38.5, -2.2, 0.98, N, { intensity: 5 });

  // Unterirdisch (y = −7): Kammern A bis C und Krypta, x 42…102
  E.floor(42, -10, 54, 10, y, F.kaltB); E.floor(54, -10, 68, 10, y, F.dunkelB); E.floor(68, -10, 82, 10, y, F.blauB); E.floor(82, -10, 102, 10, y, F.kryptaB); E.surface(42, -10, 102, 10, y); E.surface(102, -5, 106, 5, y);
  E.ceiling(42, -6, 54, 6, y + 4.5, MAT.woodDark, 0.5, { style: 'balken' }); E.ceiling(54, -4, 68, 4, y + 4.2, F.violettD, 0.5, { style: 'glatt' }); E.ceiling(68, -4, 82, 4, y + 4.2, F.nacht, 0.5, { style: 'glatt' }); E.ceiling(82, -10, 102, 10, y + 6, F.krypta);
  const A = F.kalt, B = F.violett, C = F.putz;
  E.wall(42, -6, 42, 6, { y, h: 4.5, mat: A, gaps: [{ c: 0, w: 2, h: 3.2 }] }); E.wall(42, -6, 54, -6, { y, h: 4.5, mat: A }); E.wall(42, 6, 54, 6, { y, h: 4.5, mat: A });
  E.wall(54, -6, 54, 6, { y, h: 4.5, mat: A, gaps: [{ c: 0, w: 2.2, h: 3 }] });
  for (const m of E.wallBoxes) { const c = m.userData.col; if (c.x0 < 42 && c.x1 > 42 && c.y0 > y + 3 && c.y0 < y + 3.4) c.y0 = y + 4; } // am Treppenfuß springt man höher, der Sturz drückte einen sonst in die Mauer
  for (const z of [-4, 4]) { E.wall(54.6, z, 67.6, z, { y, h: 4.2, mat: B }); E.wall(68.6, z, 81.4, z, { y, h: 4.2, mat: C }); }
  E.wall(68, -4, 68, 4, { y, h: 4.2, mat: C, stein: F.stein, gaps: [{ c: 0, w: 2.2, h: 3 }] });
  E.wall(82, -10, 82, 10, { y, h: 6, mat: cm, gaps: [{ c: 0, w: 2.2, h: 3 }] });
  E.wall(82, -10, 102, -10, { y, h: 6, mat: cm }); E.wall(82, 10, 102, 10, { y, h: 6, mat: cm }); E.wall(102, -10, 102, 10, { y, h: 6, mat: cm, gaps: [{ c: 0, w: 5.8, h: 5.3 }] });
  // Vorsatzschale auf der Rückseite einer Trennwand, damit jeder Raum seine eigene Wand hat (x = Wandfläche, d = Richtung in den Raum)
  const schale = (k, x, d, z0, z1, h, mat, gw = 2.224, gh = 3.012) => { /* eine Spur größer als die Türöffnung, sonst flimmern die Laibungen */ k.at(x, y, 0); const t = 0.045; for (const [a, b, lo, hi] of [[z0, -gw / 2, 0, h], [gw / 2, z1, 0, h], [-gw / 2, gw / 2, gh, h]]) k.box(2 * t, hi - lo, b - a, mat, { y: (lo + hi) / 2, z: (a + b) / 2 }); };
  const sarco = (x, z, ry, figur) => { if (figur ? mod('ritter', x, y, z, ry) : E.model('bl_sarco', { x, y, z, ry })) { const lx = Math.abs(Math.sin(ry)) > 0.5; E.collider(x - (lx ? 0.6 : 1.2), z - (lx ? 1.2 : 0.6), x + (lx ? 0.6 : 1.2), z + (lx ? 1.2 : 0.6), y, y + 1).noTop = !!figur; } };
  // Hängelampe mit farbigem Glas an Kette
  const ampel = (k, x, yy, z, glasM, color, oben, int = 11) => { k.at(x, yy, z); k.box(0.02, oben - yy - 0.3, 0.02, F.eisen, { y: (oben - yy + 0.3) / 2 }); k.lathe([[0.02, -0.2], [0.09, -0.16], [0.15, -0.1]], 8, F.gold, { weich: false }); k.lathe([[0.14, -0.1], [0.19, 0.03], [0.13, 0.16]], 8, glasM, { weich: false }); k.lathe([[0.16, 0.15], [0.17, 0.18], [0.05, 0.27], [0.015, 0.32]], 8, F.gold, { weich: false }); E.light({ position: V(x, yy - 0.35, z), color: new THREE.Color(color), intensity: int, distance: 11, decay: 1.3, steady: true }); };

  // ================================================================ Kammer A: Emils Versteck (Man-in-the-middle)
  sarco(45.2, 4.4, 0);
  E.door('mitm', { x: 54, z: 0, y, axis: 'z', w: 2.2, h: 3, kind: 'dark', dir: -1, label: 'Tür' });
  E.onSolve('mitm', i => E.openDoor('mitm', i));
  E.torch(42.56, y + 2.5, -3.5, EAST, { intensity: 8 }); E.torch(53.44, y + 2.5, 3.5, W, { light: false });
  E.barrel(52.6, -4.9, y); fest(52.1, -5.5, 53.5, -4.3, y, y + 4.5); /* hinter Berts Kisten kommt niemand wieder heraus */ E.deco('kk_boxes', 52.4, y, 4.6, 0.4, 0.4, [0.75, 0.75, 1.3]);
  { const k = new Kit(); k.ground = y; mod('werkbank', 50.98, y, -4.9, 0, 1); fest(49.85, -5.45, 52.12, -4.45, y, y + 1); kerze(51.1, y + 1.0, -5.17, 0.26); // Emils Werkbank, der Kessel ist kalt
    k.at(48.3, y, 0.2); k.lathe([[1.75, 0], [1.75, 0.02], [0.01, 0.022]], 18, F.seil, { tint: 0.8 }); k.lathe([[1.6, 0.02], [1.6, 0.028], [0.01, 0.03]], 18, F.kaltT); k.lathe([[1.05, 0.028], [1.05, 0.036], [0.01, 0.038]], 18, F.seil, { tint: 0.8 }); k.lathe([[0.95, 0.036], [0.95, 0.044], [0.01, 0.046]], 18, F.wein, { tint: 0.7 }); // geflickter Teppich
    if (E.deco('kk_crates', 46.6, y, 4.95, PI, 0.36)) fest(45.9, 4.35, 47.3, 5.45, y, y + 1);
    ampel(k, 48.9, y + 3.35, 1.6, F.lGruen, 0x70d8b8, y + 4.3, 7);
    { // Arbeitslampe an der Kette über dem Umladetisch: Blechschirm, darunter Licht
      const X = 47.6, Z = -2.5, Y = y + 3.05; k.at(X, Y, Z); k.box(0.02, 1.0, 0.02, F.eisen, { y: 0.75 }); k.lathe([[0.03, 0.26], [0.07, 0.24], [0.42, 0.02], [0.44, -0.02], [0.41, -0.02], [0.06, 0.2]], 12, F.eisen, { weich: false, tint: 1.5 }); k.lathe([[0.001, 0.12], [0.07, 0.08], [0.085, 0.0], [0.05, -0.07], [0.001, -0.08]], 10, F.lStern, { weich: false }); E.lamp(X, Y - 0.25, Z + 0.1, 0xffbe78, 7.5, 9); }
    k.at(43.15, y, 2.85); k.box(0.9, 0.16, 1.9, F.papier2, { y: 0.08, topX: 0.4, topZ: 0.9, tint: 0.6 }); k.box(0.84, 0.05, 1.2, F.wachsB, { y: 0.19, z: 0.25, tint: 0.45, topX: 0.4 }); k.box(0.5, 0.12, 0.34, F.seil, { y: 0.21, z: -0.68, topX: 0.2, topZ: 0.13 }); fest(42.5, 1.85, 43.65, 3.85, y, y + 0.3); // Emils Nachtlager
    for (const [x, z, r] of [[47.3, -2.5, 0.6], [46.4, -2.2, -0.4], [44.4, 2.4, 1.2], [47.0, 3.6, 0.2], [43.6, -2.4, 2], [50.6, -2.6, 0.9], [51.7, -2.2, -0.3]]) { k.at(x, y + 0.012, z, 0, r); k.box(0.26, 0.012, 0.18, F.papier, { tint: 0.9 }); } E.kit(k, { cast: false }); }

  // ================================================================ Kammer B: Zeras Siegelkammer (Zertifikate)
  E.door('cert', { x: 68, z: 0, y, axis: 'z', w: 2.2, h: 3, kind: 'dark', anschlag: 'ende', label: 'Tür' }); // schlägt nach Süden auf, sonst verdeckt das Blatt die Mühle
  E.onSolve('cert', i => E.openDoor('cert', i));
  { const k = new Kit(); k.ground = y; schale(k, 54.5, 1, -3.5, 3.5, 4.2, B); schale(k, 67.5, -1, -3.5, 3.5, 4.2, B);
    mod('presse', 57.7, y, -2.6, 0, 1); fest(56.75, -3.5, 58.65, -1.9, y, y + 2.1); mod('regal', 65.2, y, -3.22, 0, 1); fest(64.0, -3.5, 66.4, -2.95, y, y + 2.1);
    for (const s of [-1, 1]) { k.at(61, y, s * 3.5, 0, s < 0 ? 0 : PI); k.box(13, 0.82, 0.11, F.holz, { y: 0.41, z: 0.05 }); k.box(13, 0.07, 0.17, F.holz, { y: 0.84, z: 0.06 }); k.box(13, 0.025, 0.1, F.gold, { y: 0.885, z: 0.06, tint: 0.8 }); for (let i = 0; i < 14; i++) k.box(0.09, 0.78, 0.06, F.holz, { x: -6.5 + i, y: 0.4, z: 0.11, tint: 1.2 }); k.box(13, 0.05, 0.08, F.gold, { y: 3.72, z: 0.02 }); k.box(13, 0.34, 0.12, F.holz, { y: 3.95, z: 0.03 }); }
    const O = y + 4.2; for (const z of [-2.2, 0, 2.2]) { k.at(61, O - 0.13, z); k.box(13, 0.26, 0.24, F.holz); k.box(13, 0.03, 0.1, F.gold, { y: -0.13, tint: 0.5 }); } for (let i = 0; i <= 6; i++) { k.at(54.9 + i * 2.03, O - 0.1, 0); k.box(0.2, 0.2, 7, F.holz, { tint: 1.1 }); for (const z of [-2.2, 0, 2.2]) { k.at(54.9 + i * 2.03, O - 0.34, z); k.lathe([[0.01, 0], [0.09, 0.04], [0.13, 0.12]], 8, F.gold, { weich: false }); } } // Kassettendecke
    k.at(61, y, 0); k.box(11.4, 0.025, 2.5, F.gold, { y: 0.0125, tint: 0.75 }); k.box(11.2, 0.034, 2.3, F.violettT, { y: 0.017 }); k.box(10.8, 0.04, 1.9, F.gold, { y: 0.02, tint: 0.75 }); k.box(10.72, 0.046, 1.82, F.violettT, { y: 0.023, tint: 0.8 }); for (let i = 0; i < 5; i++) { k.at(57 + i * 2, y + 0.047, 0, FLATX, 0); platte(k, [[0, -0.5], [0.42, 0], [0, 0.5], [-0.42, 0]], 0.008, F.gold, 0.8); platte(k, [[0, -0.36], [0.3, 0], [0, 0.36], [-0.3, 0]], 0.014, F.violettT, 1.2); }
    const L = [61, y + 2.95, 0]; k.at(...L); k.lathe([[0.60, -0.03], [0.65, -0.03], [0.65, 0.03], [0.60, 0.03]], 16, F.gold, { ring: true, weich: false }); k.lathe([[0.60, 0.03], [0.60, -0.03]], 16, F.gold, { weich: false }); for (let i = 0; i < 4; i++) { k.at(L[0], L[1], L[2], 0, i * PI / 4); k.box(1.24, 0.035, 0.035, F.gold); } k.at(...L); k.lathe([[0.01, -0.22], [0.1, -0.12], [0.07, 0.02], [0.03, 0.2]], 8, F.gold, { weich: false }); k.box(0.03, 1.0, 0.03, F.eisen, { y: 0.6 }); // Kronleuchter
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, cx = L[0] + Math.sin(a) * 0.63, cz = Math.cos(a) * 0.63; k.at(cx, L[1] + 0.03, cz); k.lathe([[0.03, 0], [0.065, 0.03], [0.06, 0.04]], 6, F.gold, { weich: false }); k.lathe([[0.03, 0.03], [0.028, 0.19], [0.001, 0.19]], 6, F.papier, { weich: false }); kerze(cx, L[1] + 0.22, cz, 0.3); }
    E.lamp(61, y + 2.3, 0, 0xffbe78, 9, 14).vor = 4; /* leuchtet schon, wenn man in der Tür steht */ ampel(k, 56.0, y + 3.25, -2.4, F.lViolett, 0xb48cff, O, 6); ampel(k, 66.2, y + 3.25, 2.4, F.lViolett, 0xb48cff, O, 6);
    for (const [x, s] of [[59.6, -1], [63.35, -1], [66.7, 1]]) { k.at(x, y + 1.15, s * 3.44, 0, s < 0 ? 0 : PI); platte(k, [[-0.36, 0.3], [0, 0], [0.36, 0.3], [0.36, 2.3], [-0.36, 2.3]], 0.03, F.violettT, 1.25); k.box(0.86, 0.05, 0.07, F.gold, { y: 2.31, z: 0.02 }); k.at(x, y + 2.5, s * 3.41, 0, s < 0 ? 0 : PI); platte(k, Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * TAU) * 0.22, Math.sin(i / 12 * TAU) * 0.22]), 0.03, F.gold); platte(k, [[0, -0.13], [0.11, 0.07], [-0.11, 0.07]], 0.05, F.violettT); } // Behänge mit Zeras Siegel
    E.kit(k, { cast: false }); E.deco('kk_trunk_small', 55.3, y, -3.0, 0.4, 1); E.barrel(67.0, 3.0, y); }

  // ================================================================ Kammer C: Berts Schreibkammer (Signatur)
  E.barrel(70, 3, y);
  E.door('sig', { x: 82, z: 0, y, axis: 'z', w: 2.2, h: 3, kind: 'dark', heben: true, label: 'Tür zur Krypta' });
  // Trennwand: Die Mühle steht in der Westhälfte, Prüfpult und Torrad kommen erst dahinter in den Blick
  E.wall(74.75, -4, 74.75, 4, { y, h: 4.2, t: 0.2, mat: C, stein: F.stein, gaps: [{ c: 0, w: 2.2, h: 3 }] }); E.door('altar', { x: 74.75, z: 0, y, axis: 'z', w: 2.2, h: 3, kind: 'dark', heben: true, label: 'Bohlentür' }); E.onSolve('altar', i => E.openDoor('altar', i)); if (E.dran('lern_hash')) E.doc('lern_hash', { x: 74.62, y: y + 1.75, z: -2.3, ry: -PI / 2, w: 0.95 });
  E.onSolve('sig', i => E.openDoor('sig', i));
  E.torch(70, y + 2.35, -3.44, S, { intensity: 5 }); E.torch(78.3, y + 2.35, 3.44, N, { intensity: 4 });
  { const k = new Kit(); k.ground = y; schale(k, 81.5, -1, -3.5, 3.5, 4.2, C);
    const R = 5.9, cy = y + 4.08 - R, n = 10, am = Math.asin(3.5 / R), rip = [68.62, 71.8, 75, 78.2, 81.38]; const at = a => [cy + Math.cos(a) * R, Math.sin(a) * R]; // blaues Tonnengewölbe mit goldenen Sternen
    k.at(0, 0, 0); for (let i = 0; i < n; i++) { const a = -am + 2 * am * i / n, b = -am + 2 * am * (i + 1) / n, [ya, za] = at(a), [yb, zb] = at(b), n0 = [0, -Math.cos(a), -Math.sin(a)], n1 = [0, -Math.cos(b), -Math.sin(b)]; k.face([[68.5, ya, za], [81.5, ya, za], [81.5, yb, zb], [68.5, yb, zb]], [[0, a * R], [13, a * R], [13, b * R], [0, b * R]], F.nacht, 1, [n0, n0, n1, n1]); for (const x of rip) { const m = (a + b) / 2, [yy, z] = at(m); k.at(x, yy, z, m, 0, 0); k.box(0.24, 0.16, 2 * R * Math.sin((b - a) / 2) + 0.03, F.stein, { seed: i + x, tint: 0.95 + 0.15 * zz() }); } k.at(0, 0, 0); }
    for (const s of [-1, 1]) { k.at(75, y + 2.86, s * 3.5, 0, s < 0 ? 0 : PI); k.box(13, 0.16, 0.2, F.stein, { z: 0.02 }); k.box(13, 0.05, 0.24, F.gold, { y: 0.09, z: 0.02, tint: 0.8 }); }
    for (let i = 0; i < 46; i++) { const a = (zz() * 2 - 1) * am * 0.9, x = 69 + 12 * ((i * 0.618) % 1); if (rip.some(q => Math.abs(q - x) < 0.28)) continue; const [yy, z] = at(a), q = zz(0.045, 0.11); k.at(x, yy - Math.cos(a) * 0.02, z - Math.sin(a) * 0.02, a, 0, 0); k.m.multiply(new THREE.Matrix4().makeRotationX(PI / 2)); for (const w of [0, PI / 4]) { const l = w ? q * 0.55 : q, P = j => { const t = w + j * PI / 2; return [Math.cos(t) * l, Math.sin(t) * l]; }, I = j => { const t = w + (j + 0.5) * PI / 2; return [Math.cos(t) * l * 0.3, Math.sin(t) * l * 0.3]; }; for (let j = 0; j < 4; j++) k.face([[0, 0, w ? 0.004 : 0.008], [...I(j - 1), 0], [...P(j), 0], [...I(j), 0]], [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], F.lStern, w ? 0.7 : 1); } }
    const freimauer = (x, yb, s, zeilen) => { zeilen.forEach(([a, b], j) => { let q = a; while (q < b - 0.12) { const l = Math.min(b - q, zz(0.28, 0.52)); k.at(x + q + l / 2, y + yb + j * 0.25, s * 3.5, 0, s < 0 ? 0 : PI); k.box(l - 0.025, 0.225, 0.1, F.stein, { seed: q + j, tint: zz(0.7, 1.05) }); q += l; } }); }; // abgeplatzter Putz: freiliegende Steinlagen
    freimauer(75.2, 0.5, 1, [[0, 1.5], [0.2, 1.8], [0.5, 1.3]]); freimauer(71.0, 1.6, 1, [[0.1, 0.9], [0, 1.2], [0.3, 0.8]]);
    mod('pult', 72.5, y, 3.0, PI, 1); fest(71.4, 2.5, 73.6, 3.5, y, y + 1.1); kerze(72.5 - 0.78, y + 1.2, 3.12, 0.3); E.lamp(72.1, y + 1.7, 2.3, 0xffb060, 2, 6); E.deco('kk_stool', 72.7, y, 1.95, 0.4, 0.8); E.colliderC(72.7, 1.95, 0.25, y, y + 0.5);
    k.at(72.5, y + 1.55, 3.46, 0, PI); k.box(3.3, 0.06, 0.08, F.gold, { y: 1.18 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(0.17, 1.62 - 0.05 * i, 0.09 + 0.03 * (i % 2), F.blauT, { x: s * (1.5 - i * 0.16), y: 0.35 + 0.025 * i, tint: i % 2 ? 0.8 : 1.1 }); // Vorhang um Annas Bild
    k.box(0.92, 1.12, 0.07, F.gold, { y: 0.42, z: 0.01, tint: 0.85 }); k.box(0.76, 0.96, 0.03, F.nacht, { y: 0.42, z: 0.05, tint: 1.5 }); { const b = k.m.clone(), e = (px, py, w, h, m, z, t = 1) => { k.m.copy(b).multiply(new THREE.Matrix4().makeTranslation(px, py, z)); platte(k, Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * TAU) * w, Math.sin(i / 12 * TAU) * h]), 0.012, m, t); }; e(0, 0.5, 0.2, 0.26, F.holzH, 0.066, 1.1); e(0, 0.5, 0.115, 0.15, F.papier, 0.076, 1.05); e(0, 0.62, 0.13, 0.07, F.holzH, 0.084, 1.1); e(-0.045, 0.49, 0.014, 0.01, F.nacht, 0.086); e(0.045, 0.49, 0.014, 0.01, F.nacht, 0.086); e(0, 0.42, 0.03, 0.008, F.wachsR, 0.086); k.m.copy(b); platte(k, [[-0.3, -0.04], [0.3, -0.04], [0.16, 0.27], [-0.16, 0.27]], 0.142, F.wachsB, 1.2); k.m.copy(b); k.nm.setFromMatrix4(b); }
    k.at(75, y, 0); k.box(9, 0.025, 2.1, F.papier, { y: 0.0125, tint: 0.8 }); k.box(8.86, 0.034, 1.96, F.blauT, { y: 0.017 }); k.box(8.4, 0.04, 1.5, F.papier, { y: 0.02, tint: 0.7 }); k.box(8.32, 0.046, 1.42, F.blauT, { y: 0.023, tint: 0.75 });
    mod('kristall', 80.6, y, -2.75, 0.4, 0.8); festC(80.6, -2.75, 0.4, y, y + 0.8); E.lamp(80.2, y + 1.2, -2.3, 0x5aa8ff, 1.8, 8); for (const x of [77.55, 79.25]) { k.at(x, y + 2.46, -3.3); k.lathe([[0.03, 0], [0.028, 0.14], [0.001, 0.14]], 6, F.papier, { weich: false }); kerze(x, y + 2.63, -3.3, 0.3); } E.lamp(77.2, y + 2.4, -2.1, 0xffc88a, 2.6, 7); E.lamp(72, y + 2.4, -1.6, 0x7fb0ff, 2.2, 9); E.kit(k, { cast: false }); }

  // ================================================================ Krypta
  for (const px of [86, 90, 94, 98]) for (const pz of [-5, 5]) E.pillar(px, pz, y, 6, 0.5, F.saeule);
  const hasAltar = !!E.model('bl_altar', { x: 97, y, z: 0 });
  const altar = E.box(2.4, 1.1, 1.4, 97, y + 0.55, 0, MAT.stone3, { collide: true, invisible: hasAltar });
  if (!hasAltar) E.box(2.7, 0.15, 1.7, 97, y + 1.12, 0, MAT.stone);
  sarco(88, -8.4, -PI / 2, true); sarco(92, 8.4, PI / 2); sarco(96, -8.4, -PI / 2, true);
  const gh = new THREE.Group(); gh.position.set(97.2, y + 1.9, 0); gh.visible = false; E.add(gh); E.light({ position: new THREE.Vector3(97.2, y + 2.1, 0), color: new THREE.Color(0xbfd8ff), intensity: 8, distance: 9, decay: 1.5, owner: gh, steady: true }); // Schein des Geistes, die Figur kommt aus mech/finale.js
  E.onSolve('fracht', i => { gh.visible = true; if (!i) api.toast('Ein Geist erscheint über dem Altar …'); });
  const moon = schild(E, 'mond', 0.6); moon.position.set(96.2, y + 1.6, 0); moon.rotation.y = W; moon.visible = false; E.add(moon);
  E.interact(moon, { label: () => (api.hasFrag('mond') ? null : 'Mond-Wappen an dich nehmen'), use: () => !api.hasFrag('mond') && api.pickup('mond', 'moon_frag') }); api.nenne('frag:mond', 'wappen', moon);
  { const m = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.5, 1.6), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(97, y + 0.75, 0); m.userData.dyn = true; E.add(m); E.interact(m, { label: () => (api.apparat('quiz') ? 'Die Prüfung beginnen' : null), use: () => api.quiz() }); } // auch ein Klick auf Altar und Buch ruft den Geist
  E.onSolve('quiz', () => { moon.visible = !api.hasFrag('mond'); gh.visible = false; });
  api.onFrag('mond', () => (moon.visible = false));
  const hell = new THREE.Group(), altarlicht = (x, yy, z, c, int, dist) => E.light({ position: V(x, yy, z), color: new THREE.Color(c), intensity: int * 2.5, distance: dist * 1.25, decay: 1.3, owner: hell }); hell.visible = !E.dran('fracht'); E.add(hell); E.onSolve('fracht', () => (hell.visible = true)); // der Altar liegt im Dunkeln, bis die Fracht angekommen ist
  E.torch(82.56, y + 3, 3, EAST, { intensity: 8 }); E.torch(82.56, y + 3, -3, EAST, { intensity: 8 }); E.lamp(85.6, y + 3.6, -6.6, 0x7fa8ff, 3.4, 11); E.lamp(85.6, y + 3.6, 6.6, 0x7fa8ff, 3.4, 11); for (const z of [-7.6, 7.6]) E.torch(101.44, y + 3, z, W, { intensity: 6 }); // z 3,3 bis 6,7 bleibt frei für die Leuchtschrift
  { const k = new Kit(), st = F.nachtS; k.ground = y;
    // Apsis: halbes Zehneck hinter dem Altar, drei Buntglasfenster, Podest
    const R = 3.2, cx = 102, H = 5.35; k.at(cx, y, 0); k.lathe([[0.01, 6.3], [R * 0.45, 6.15], [R * 0.8, 5.75], [R, H]], 5, F.nacht, { a0: 0, sweep: PI, weich: false }); k.lathe([[R, H], [R, 0]], 5, F.krypta, { a0: 0, sweep: PI, weich: false }); for (let i = 1; i < 5; i++) { const a = i * PI / 5; k.at(cx + Math.sin(a) * (R - 0.06), y + H / 2, Math.cos(a) * (R - 0.06), 0, a); k.box(0.2, H, 0.2, st, { tint: 1.1 }); }
    k.at(cx + 0.4, y, 0); k.box(1.9, 0.34, 5.78, F.saeule, { y: 0.17 }); k.box(1.98, 0.07, 5.79, st, { y: 0.35 }); k.at(cx + 2.0, y, 0); k.box(1.6, 0.37, 5.0, F.saeule, { y: 0.185 });
    { const g = 2.9, sp = H - 0.05 - g, m = 10, x0 = 101.5, x1 = 102.5, P = i => { const a = PI * i / m; return [Math.cos(a) * g, sp + Math.sin(a) * g]; }; k.at(0, y, 0); for (let i = 0; i < m; i++) { const [z0, h0] = P(i), [z1, h1] = P(i + 1), T = 5.3; k.face([[x0, h0, z0], [x0, T, z0], [x0, T, z1], [x0, h1, z1]].reverse(), [[z0, h0], [z0, T], [z1, T], [z1, h1]].reverse(), F.krypta); k.face([[x0, h0, z0], [x0, h1, z1], [x1, h1, z1], [x1, h0, z0]].reverse(), [[0, 0], [0, 0.8], [1, 0.8], [1, 0]].reverse(), F.krypta, 0.9); const a = PI * (i + 0.5) / m; k.at(x0, y + sp + Math.sin(a) * (g + 0.2), Math.cos(a) * (g + 0.2), a - PI / 2 + PI, 0, 0); k.m.makeRotationX(-(a - PI / 2)).setPosition(x0, y + sp + Math.sin(a) * (g + 0.2), Math.cos(a) * (g + 0.2)); k.nm.setFromMatrix4(k.m); k.box(0.22, 0.42, 0.95, st, { seed: i, tint: 0.95 + 0.25 * zz() }); k.at(0, y, 0); }
      for (const s of [-1, 1]) { k.at(x0 - 0.02, y, s * (g + 0.24)); k.lathe([[0.3, 0], [0.3, 0.16], [0.2, 0.3], [0.17, 0.34], [0.17, sp - 0.36], [0.2, sp - 0.3], [0.31, sp - 0.06], [0.31, sp]], 8, F.saeule, { weich: false }); } E.obst.push(new THREE.Box3(V(101, y, -3.6), V(102.6, y + 5.9, 3.6))); }
    const fenster = [[1.5, 0], [2.5, 256], [3.5, 512]]; for (const [i, px] of fenster) { const a = i * PI / 5, mitte = i === 2.5, d = R * Math.cos(PI / 10), w = mitte ? 1.5 : 1.34, h = mitte ? 3.75 : 3.3, y0 = mitte ? 1.3 : 1.5, X = cx + Math.sin(a) * (d - 0.05), Z = Math.cos(a) * (d - 0.05), ry = a + PI, U = V(Math.cos(ry), 0, -Math.sin(ry)), O = bogen(w, h, 8, 1.35); glas.add(O.map(([u, v]) => [X + U.x * u, y + y0 + v, Z + U.z * u]), O.map(([u, v]) => [px + 128 + u / w * 250, 764 - v / h * 756]));
      for (let q = 0; q < O.length; q++) { const [u0, v0] = O[q], [u1, v1] = O[(q + 1) % O.length], l = Math.hypot(u1 - u0, v1 - v0), w2 = Math.atan2(v1 - v0, u1 - u0); k.at(X, y + y0, Z, 0, ry); k.m.multiply(new THREE.Matrix4().makeRotationZ(w2).setPosition((u0 + u1) / 2 + Math.sin(w2) * 0.05, (v0 + v1) / 2 - Math.cos(w2) * 0.05, 0.05)); k.nm.setFromMatrix4(k.m); k.box(l + 0.1, 0.14, 0.2, st, { seed: q + i, tint: 1.15 }); }
      const D = V(-Math.sin(a), 0, -Math.cos(a)).multiplyScalar(mitte ? 6.4 : 4.6).setY(-3.2), c = V(X, y + y0 + h * 0.55, Z); for (const [ax, ay, az] of [[U.x * w * 0.5, 0, U.z * w * 0.5], [U.x * w * 0.36, h * 0.38, U.z * w * 0.36], [-U.x * w * 0.36, h * 0.38, -U.z * w * 0.36]]) schein.add([[c.x - ax, c.y - ay, c.z - az], [c.x + ax, c.y + ay, c.z + az], [c.x + D.x + ax * 1.5, c.y + D.y + ay, c.z + D.z + az * 1.5], [c.x + D.x - ax * 1.5, c.y + D.y - ay, c.z + D.z - az * 1.5]], [[772, 258], [1020, 258], [1020, 764], [772, 764]]); }
    E.collider(101.4, -2.95, 105.3, 2.95, y, y + 1.3).noTop = true; mod('kristall', 102.75, y + 0.38, 0, 0.3, 1.25); kerzenmeer(102.25, y + 0.38, -1.55, 0.6, 0.95, false); kerzenmeer(102.25, y + 0.38, 1.55, 3.6, 0.95, false); altarlicht(100.6, y + 3, 0, 0x6ca6ff, 4.5, 12);
    // Mondlicht der Fenster auf dem Boden
    for (const [z, px, w, l] of [[0, 256, 1.5, 3.7], [-2.5, 512, 1.2, 3.1], [2.5, 0, 1.2, 3.1]]) { const O = bogen(w, l, 8, 1.35), x1 = 94.0 - (z ? 0.5 : 0); schein.add(O.map(([u, v]) => [x1 - v, y + 0.045, z * (1 + v * 0.06) + u * (1 + v * 0.08)]), O.map(([u, v]) => [px + 128 + u / w * 250, 764 - v / l * 756]), z ? 0.32 : 0.45); }
    // Läufer, Kerzenmeere, Kristalle, Seelenlichter in Wandschalen
    for (const [a, b] of [[83.4, 89.4]]) { k.at((a + b) / 2, y, 0); k.box(b - a, 0.025, 2.2, F.gold, { y: 0.0125, tint: 0.7 }); k.box(b - a - 0.14, 0.034, 2.06, F.wein, { y: 0.017 }); k.box(b - a - 0.5, 0.04, 1.7, F.gold, { y: 0.02, tint: 0.6 }); k.box(b - a - 0.58, 0.046, 1.62, F.wein, { y: 0.023, tint: 0.8 }); }
    for (const [x, z] of [[87.2, -7.0], [88.8, -7.0], [95.2, -7.0], [96.8, -7.0], [91.2, 7.0], [92.8, 7.0]]) grablicht(x, z, x < 92 || x > 95, y, 1.5);
    kerzenmeer(95.9, y, -2.75, 0.4, 1); kerzenmeer(95.9, y, 2.75, 2.2, 1); kerzenmeer(100.7, y, 6.6, 1.2, 0.9); mod('kristall', 100.6, y, -8.7, 1, 1.1); festC(100.6, -8.7, 0.5, y, y + 1); mod('kristall', 83.7, y, 8.7, 2, 1); festC(83.7, 8.7, 0.5, y, y + 1); E.deco('kk_coins_small', 99.4, y, -8.9, 0, 0.8);
    for (const s of [-1, 1]) for (const x of [86, 90, 94, 98]) { k.at(x, y + 1.95, s * 9.5, 0, s < 0 ? 0 : PI); k.box(0.3, 0.4, 0.12, st, { y: -0.2, z: 0.04 }); k.box(0.12, 0.12, 0.3, st, { y: -0.12, z: 0.18 }); k.at(x, y + 1.93, s * 9.18); k.lathe([[0.04, -0.12], [0.16, -0.04], [0.21, 0.06], [0.16, 0.06], [0.01, 0.02]], 8, F.eisen, { weich: false }); kerze(x, y + 1.95, s * 9.18, 0.7, BLAU); }
    E.lamp(92, y + 2.4, -8, 0x6ba4ff, 2, 9); E.lamp(92, y + 2.4, 8, 0x6ba4ff, 2, 9); E.lamp(88, y + 4.2, 0, 0x9ab6ff, 7, 30); altarlicht(95.2, y + 1.7, 1.6, 0xff9c4c, 4.5, 11); E.kit(k, { cast: false }); }
  // Über jeder Tür steht, wohin sie führt
  for (const [t, x, yy, b] of [['Mausoleum', 28.6, 3.42, 1.9], ['Kammer A', 41.6, y + 3.42, 1.4], ['Kammer B', 53.6, y + 3.36, 1.6], ['Kammer C', 67.44, y + 3.26, 1.6], ['Krypta', 81.36, y + 3.26, 1.4]]) E.label(t, { x, y: yy, z: 0, ry: W, w: b, h: 0.32 });
  E.kit(k0);
  const bild = glasbild(), gm = glas.mesh(new THREE.MeshBasicMaterial({ map: bild, vertexColors: true, color: new THREE.Color(2.1, 2.1, 2.2), fog: false }), 'buntglas'), sm = schein.mesh(new THREE.MeshBasicMaterial({ map: bild, vertexColors: true, color: new THREE.Color(0.4, 0.42, 0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), 'mondschein'); sm.renderOrder = 5; for (const m of [gm, sm]) { m.castShadow = m.receiveShadow = false; E.add(m); }
}
