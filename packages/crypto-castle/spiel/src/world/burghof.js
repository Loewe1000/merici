// Burghof (Marktplatz einer belagerten Burg), Brunnenhof mit Kellerhaus, darunter Brunnenstube, Emils Werkstatt und der Gang zum Kellerhals vor der Kettentür.
// Eigene Modelle: blender/burghof.py. Alles Unbewegte landet über st() und E.kit() in den verschmolzenen Netzen.
import * as THREE from 'three';
import { MAT } from '../engine.js';
import { surf, Kit, hash } from '../gfx/materials.js';
import { wandtuecher } from './wappen.js';
import { wappenMalen } from './vorburg.js';
import { PI, N, S, EAST, W } from './common.js';

const NAMEN = ['blide', 'stand', 'schreiber', 'karren', 'ruine', 'eiche', 'brunnen', 'efeu', 'pilze', 'quelle', 'bote', 'vorrat'];
export const MODELS = Object.fromEntries(NAMEN.map(n => ['bl_bh_' + n, `assets/blender/burghof_${n}.glb`]));

// Räume, Wege und Umrisse unter und neben dem Hof (world.js, ANBAU)
const GANG = (x, z) => -5 * Math.max(0, Math.min(1, (z + 10) / 8)); // zweite Treppe: oben Kellerhals z -10, unten Gang z -2
export const ANBAU = {
  ersetzt: ['burghof', 'brunnen'], keller: [[-42.75, -12, -39.25, 14]], dunkel: [[-42.75, -12, -39.25, 14.2, -2]], treppen: [[-42.05, -10, -39.95, -2, GANG]],
  sicht: [
    { id: 'werkstatt', innen: [[-45.5, -5.6, 20.5, -39.5, -1.4, 26.5]], tore: [{ tuer: 'strukto' }, { fest: true, b: [-39.6, -5, 22.9, -38.4, -2.6, 24.3] }], block: null },
    { id: 'gang', innen: [[-42.1, -5.6, -2, -39.9, -2.3, 19.5], [-42.1, -5.6, -10.2, -39.9, 0, -1.8], [-42.4, -0.5, -11.5, -39.6, 4.6, -5.1]], tore: [{ tuer: 'strukto' }, { tuer: 'kurz' }, { tuer: 'chain371' }], block: null },
  ],
  wege: [
    { id: 'hof', punkte: [[-14.5, 0, 1], [-19, 0, 1], [-24, 0, 0.4], [-28, 0, -2.6], [-33, 0, -2.6], [-34.6, 0, 0], [-35.6, 0, 5], [-36, 0, 9], [-36, 0, 12.4]] }, { id: 'hof_rad', punkte: [[-24, 0, 0.4], [-23.9, 0, -3.6]] },
    { id: 'hof_wehrgang', punkte: [[-36, 0, 9], [-32.4, 0, 10.6], [-31.2, 0, 12.8], [-27, 2.83, 12.8], [-23.4, 5.83, 12.8], [-20, 5.86, 12.2], [-16.2, 5.86, 12.4]] }, // Aussicht: Auch von oben soll die Hilfe zurückführen
    { id: 'hof_kurz', punkte: [[-33, 0, -2.6], [-36, 0, -6], [-38.3, 0, -9.9], [-38.7, 0, -10.75], [-41, 0, -10.75]], tuer: 'kurz' },
    { id: 'hof_tor', punkte: [[-36, 0, 12.4], [-36, 0, 15.4]], tuer: 'gate894' }, { id: 'hof_brunnen', punkte: [[-36, 0, 15.4], [-34.3, 0, 15.3]] }, { id: 'hof_brunnen', punkte: [[-34.3, 0, 15.3], [-34.3, 0, 17.5]] },
    { id: 'hof_keller', punkte: [[-34.3, 0, 15.3], [-33.2, 0, 15.25], [-31.1, 0, 15.25]], tuer: 'keller', flug: 1.6 }, { id: 'hof_treppe', punkte: [[-31.1, 0, 15.25], [-31, 0, 16.6], [-31, -2.5, 20], [-31, -5, 24.4], [-33.5, -5, 24.7], [-36, -5, 24.7]], flug: 1.6 },
    { id: 'hof_werkstatt', punkte: [[-36, -5, 24.7], [-38, -5, 23.7], [-40.4, -5, 23.6], [-42.6, -5, 23.2]], flug: 1.6 }, { id: 'hof_gang', punkte: [[-42.6, -5, 23.2], [-41, -5, 21.6], [-41, -5, 18.5]], tuer: 'strukto', flug: 1.6 },
    { id: 'hof_gang', punkte: [[-41, -5, 18.5], [-41, -5, 13], [-41, -5, 7.5], [-41, -5, 2], [-41, -5, -1.6], [-41, -2.5, -6], [-41, 0, -10.4], [-41, 0, -10.75]], flug: 1.6 }, { id: 'hof_kettentuer', punkte: [[-41, 0, -10.75], [-41, 0, -13.8]], tuer: 'chain371', flug: 1.6 },
  ],
  plan: [
    { id: 'burghof', name: 'Burghof', form: [[-46, -12], [-12, 14]], ebene: 0 }, { id: 'brunnenhof', name: 'Brunnenhof', form: [[-46, 14], [-26, 30]], ebene: 0 }, { id: 'kellerhaus', name: 'Kellerhaus', form: [[-32.5, 14.5], [-29.5, 21.5]], ebene: 0, schritte: ['well'] }, { id: 'kellerhals', name: 'Kettentür', form: [[-42.8, -12], [-39.2, -4.7]], ebene: 0, schritte: ['chain371'] },
    { id: 'brunnenstube', name: 'Brunnenstube', form: [[-38.5, 20], [-29.7, 26.3]], ebene: -1 }, { id: 'werkstatt', name: 'Emils Werkstatt', form: [[-45.5, 20.5], [-39.5, 26.5]], ebene: -1, schritte: ['strukto'] }, { id: 'gang', name: 'Gang', form: [[-42.1, -2], [-39.9, 19.5]], ebene: -1 },
  ],
};

const TAU = PI * 2, NASS = surf('bruch', 0x4a625f, { moos: 1 }), NASSB = surf('block', 0x5a726d, { moos: 0.9 }), PLATTE = surf('block', 0x7f7b74, { moos: 0.5 }), WEG = surf('block', 0x7b776f, { moos: 0.2 }), WEG_D = surf('block', 0x625f59, { moos: 0.3 }), PLATTE_D = surf('block', 0x5e5c58, { moos: 0.9 });
const STURZ = surf('block', 0x857b80, { moos: 0.35 }), SCHWARZ = surf('stoff', 0x040506), ROT = surf('stoff', 0x8a2b22), OCKER = surf('stoff', 0xa8822f), SEIL = surf('stoff', 0x7d6843), KOHLE = surf('stoff', 0x1c1512);

// ---- Hilfen
const st = (E, key, x, y, z, ry = 0, s = 1, o = {}) => { const m = E.model(/^k[kn]_/.test(key) ? key : 'bl_bh_' + key, { x, y, z, ry, s, ...o }); if (m) { if (o.rx) m.rotation.x = o.rx; E.staticMeshes.push(m); } return m; };
const balken = (k, a, b, w, h, mat, o = {}) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(B, A, Math.abs(d.y / l) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0))); k.m.compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)); k.nm.setFromMatrix4(k.m); k.box(w, h, l, mat, o); };
const ampel = (E, k, x, y, z, top, i = 5, d = 8) => { const I = MAT.iron; k.at(x, y, z); if (top) k.box(0.012, top - y - 0.2, 0.012, I, { y: (top - y) / 2 + 0.1 }); k.lathe([[0.13, 0.13], [0.03, 0.23]], 6, I, { weich: false }); k.lathe([[0.001, 0.13], [0.13, 0.13]].reverse(), 6, I, { weich: false }); k.lathe([[0.06, -0.17], [0.1, -0.14], [0.1, -0.11], [0.001, -0.11]], 6, I, { weich: false }); for (let j = 0; j < 6; j++) k.box(0.012, 0.26, 0.012, I, { x: Math.sin(j / 6 * TAU) * 0.1, z: Math.cos(j / 6 * TAU) * 0.1, y: 0.01 });
  E.flame(x, y - 0.1, z, 0.5); if (i) E.light({ position: new THREE.Vector3(x, y - 0.05, z), color: new THREE.Color(0xff9a45), intensity: i * 2.5, distance: d, decay: 1.4 }); };
const kalt = (E, x, y, z, i, d, c = 0x4fc8dc) => E.light({ position: new THREE.Vector3(x, y, z), color: new THREE.Color(c), intensity: i, distance: d, decay: 1.3, steady: true });

// ---- Wasser: ein Programm für Becken (0), Rinne (1), Strahl (2), fallende Tropfen (3) und den Lichtkegel im Schacht (4)
class Wasser {
  constructor() { this.p = []; this.a = []; this.c = []; }
  quad(P, U, art, col, ph = 0) { for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...P[i]); this.a.push(U[i][0], U[i][1], art, ph); this.c.push(...col); } return this; }
  lache(x, y, z, r, sd, col) { const n = 22, P = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = r * (1 + 0.24 * Math.sin(a * 2 + sd) + 0.14 * Math.sin(a * 3 + sd * 2) + 0.07 * Math.sin(a * 5 + sd)); P.push([x + Math.cos(a) * q * 1.5, y, z - Math.sin(a) * q]); } for (let i = 0; i < n; i++) this.quad([[x, y, z], P[i], P[i + 1], [x, y, z]], [[0, 0], [1, 0], [1, 0], [0, 0]], 5, col, sd); return this; }
  scheibe(x, y, z, r, col, ph = 0, a0 = 0, sw = TAU) { const n = 20; for (let i = 0; i < n; i++) { const a = a0 + sw * i / n, b = a0 + sw * (i + 1) / n, A = [Math.sin(a) * r, Math.cos(a) * r], B = [Math.sin(b) * r, Math.cos(b) * r]; this.quad([[x, y, z], [x + A[0], y, z + A[1]], [x + B[0], y, z + B[1]], [x, y, z]], [[0, 0], A, B, [0, 0]], 0, col, ph); } return this; }
  tropfen(x, y0, y1, z, ph, col, s = 0.035) { for (const [dx, dz] of [[1, 0], [0, 1]]) this.quad([[x - dx * s, y0 - s * 2.2, z - dz * s], [x + dx * s, y0 - s * 2.2, z + dz * s], [x + dx * s, y0 + s * 2.2, z + dz * s], [x - dx * s, y0 + s * 2.2, z - dz * s]], [[-1, y0 - y1], [1, y0 - y1], [1, y0 - y1], [-1, y0 - y1]], 3, col, ph); return this; }
  mesh(E) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(this.a, 4)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3)); const m = new THREE.Mesh(g, Wasser.mat(E)); m.userData.dyn = true; m.userData.noAO = true; m.raycast = () => {}; m.renderOrder = 5; m.name = 'brunnenwasser'; E.add(m); return m; }
  static mat(E) { if (Wasser._m) return Wasser._m; const u = { uTime: { value: 0 } }; E.timeUniforms.push(u.uTime);
    return (Wasser._m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
      vertexShader: 'attribute vec4 aW; attribute vec3 aCol; varying vec4 vA; varying vec3 vC, vV; uniform float uTime; void main(){ vec3 p = position; vA = aW; vC = aCol; if (aW.z > 2.5 && aW.z < 3.5) { float t = fract(uTime / 2.6 + aW.w) * 2.6, f = 4.9 * t * t; p.y -= min(f, aW.y); vA.y = step(f, aW.y); } vec4 w = modelMatrix * vec4(p, 1.0); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec4 vA; varying vec3 vC, vV; uniform float uTime;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.71, 78.23))) * 4375.55); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }
        void main(){ float T = uTime, a = 0.9; vec3 c = vC, V = normalize(vV); vec2 u = vA.xy; float fr = 0.25 + 0.75 * pow(1.0 - abs(V.y), 3.0);
          if (vA.z < 0.5) { float r = length(u), t = fract(T / 2.6 + vA.w) * 2.6 - 0.95; if (t < 0.0) t += 2.6; float w = n(u * 4.0 + T * 0.25) + n(u * 7.0 - T * 0.33), rg = sin((r - t * 0.75) * 26.0) * exp(-6.0 * abs(r - t * 0.75)) * exp(-t * 1.5); c = c * (0.35 + 0.5 * w * fr) + vC * 1.1 * smoothstep(1.2, 1.6, w + rg * 0.9) + vC * max(rg, 0.0) * 1.6; }
          else if (vA.z < 1.5) { float w = n(vec2(u.x * 2.2 - T * 1.5, u.y * 9.0)) * 0.6 + n(vec2(u.x * 5.0 - T * 2.3, u.y * 17.0)) * 0.4; c *= 0.5 + 0.5 * fr + 2.6 * smoothstep(0.62, 0.86, w); }
          else if (vA.z < 2.5) { float w = n(vec2(u.x * 7.0, u.y * 2.4 - T * 4.2)) * 0.65 + n(vec2(u.x * 15.0, u.y * 5.0 - T * 6.5)) * 0.35; a = smoothstep(1.0, 0.55, abs(u.x)) * (0.35 + 0.65 * smoothstep(0.3, 0.7, w)); c *= 0.8 + 1.8 * smoothstep(0.55, 0.8, w); }
          else if (vA.z < 3.5) { a = vA.y * 0.8 * smoothstep(1.0, 0.1, abs(u.x)); c *= 2.0; }
          else if (vA.z > 4.5) { float g = pow(1.0 - abs(V.y), 2.0), w = n(cameraPosition.xz * 0.6 + V.xz * 5.0 + T * 0.04); c = c * (0.3 + 1.5 * g) * (0.35 + 1.5 * w * w); a = smoothstep(1.0, 0.86, u.x) * 0.88; }
          else { float d = u.x * 0.4488, s = 0.55 + 0.45 * n(vec2(u.x * 3.0, T * 0.12 + vA.w)); a = 0.17 * s * pow(abs(dot(vec2(sin(d), cos(d)), normalize(V.xz + 1e-4))), 1.5) * smoothstep(0.0, 0.35, u.y) * (1.0 - 0.45 * u.y) * vA.w; }
          gl_FragColor = vec4(c, a); }` })); }
}

// ------------------------------------------------------------------ Mauern, Türen, Zettel
export function burghof(E, api) {
  for (const [a, b, c, d] of [[-46, -12, -12, -10], [-46, -10, -42.2, -5], [-39.8, -10, -12, -5], [-46, -5, -12, 14]]) E.floor(a, b, c, d, 0.03, MAT.paving, 0.06); // um den Schacht der zweiten Treppe herum
  E.holes.push([-42.2, -10, -39.8, -5]);
  E.wall(-46, -12, -12, -12, { gaps: [{ c: -41, w: 2.6, h: 3.4 }] });
  E.wall(-46, -26, -46, 30, { merlons: true, h: 7 });
  E.wall(-46, 14, -12, 14, { gaps: [{ c: -36, w: 3.2, h: 3.8 }], merlons: true, h: 7 });
  E.wall(-46, 30, -26, 30, { merlons: true, h: 7 }); E.wall(-26, 14, -26, 30, { merlons: true, h: 7 });
  E.tower(-46, 30, 2.6, 10, { out: [-1, 1], hex: true }); E.tower(-26, 30, 2.4, 10, { roof: false, out: [1, 1] }); E.tower(-46, -26, 2.2, 11, { out: [-1, -1], hex: true }); E.tower(-46, 14, 2.2, 9, { roof: false, out: [-1, 0] });
  // Kettentür (371) zum Gewölbe
  E.door('chain371', { x: -41, z: -12, w: 2.6, h: 3.4, kind: 'dark', schieben: [2.55, 0], label: 'Kettentür: verschlossen', use: () => api.lock('chain371') });
  E.onSolve('chain371', i => E.openDoor('chain371', i));
  // Eisentor (894) zum Brunnenhof
  E.door('gate894', { x: -36, z: 14, w: 3.2, h: 3.8, kind: 'iron', label: 'Eisentor: verschlossen', use: () => api.lock('gate894') });
  E.onSolve('gate894', i => E.openDoor('gate894', i));
  E.pebbles = E.pebbles.filter(([x, , z]) => !(x > -40 && x < -34 && z > 11 && z < 14) && !(x > -35.5 && x < -28.5 && z > 14 && z < 22.6)); // kein Geröll vor dem Tor und im Kellerhaus
  marktplatz(E, api); wehrgang(E, api); brunnenhof(E, api); brunnenstube(E, api); werkstatt(E, api); gang(E, api);
}

// ------------------------------------------------------------------ Marktplatz
function marktplatz(E, api) {
  const bx = -30.5, bz = 1.2, k = new Kit(), b = new Kit();
  E.obst.push(new THREE.Box3(new THREE.Vector3(-39.4, 0, 13.1), new THREE.Vector3(-37.7, 2.7, 13.6))); // Platz des Walzenkastens: kein Strebepfeiler
  // Verblichene Wappentücher in den Ecken
  wandtuecher(E, [[-45.5, 2.45, -9.95, EAST, 0.95, 1.75, 0], [-22, 2.6, 9.93, S, 0.8, 1.6, 0], [-12.5, 2.85, 8.7, W, 0.95, 1.9, 3], [-45.5, 3.0, 8.6, EAST, 1.1, 2.3, 0]], wappenMalen);
  E.barrel(-44.5, -10.5); E.barrel(-44.5, -9.5); // Nordwest-Ecke
  E.crate(-14.15, 10.5, 1); E.crate(-14.3, 9.3, 0.8, 0, 0.4); // Südost-Ecke

  // Alte Eiche mit runder Bank: in ihrer Höhlung lagen Annas und Berts Briefe, bevor es Emil gab
  E.bigTree(bx, bz, 1.3); st(E, 'eiche', bx, 0.03, bz); E.colliderC(bx, bz, 1.2, 0, 5).noTop = true; E.colliderC(bx, bz, 2.6, 0, 0.47);
  for (const [a, h] of [[0.75, 0.16], [0.86, 0.1], [1.62, 0.13], [2.9, 0.12]]) { const x = bx + Math.sin(a) * 2.34, z = bz + Math.cos(a) * 2.34; b.at(x, 0.47, z); b.lathe([[0.035, 0], [0.033, h], [0.001, h - 0.01]], 7, surf('stoff', 0xd9cba4)); E.flame(x, 0.47 + h, z, 0.3); }
  ampel(E, b, bx + 2.45, 2.75, bz + 0.7, 4.3, 8, 14); ampel(E, b, bx - 0.4, 2.6, bz + 2.7, 4.2, 7, 13); ampel(E, b, bx - 2.1, 2.95, bz - 1.5, 4.3, 0); ampel(E, b, bx + 1.2, 3.0, bz - 2.3, 4.4, 0); // Laternen im Geäst

  // Bodenmuster: Randsteine innen am großen Rad, von außen Plattenwege zum Osttor, zum Eisentor und zur Kettentür
  for (let i = 0; i < 30; i++) { const a = (i + 0.5) / 30 * TAU; k.at(bx + Math.sin(a) * 3.0, 0.035, bz + Math.cos(a) * 3.0, 0, a); k.box(0.62, 0.05, 0.16, PLATTE, { seed: i, tint: 0.8 + 0.4 * hash(i, 3), skip: 'y' }); }
  const weg = (x0, z0, x1, z1, w) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.05), l = L / n, b = w / 3, an = Math.atan2(x1 - x0, z1 - z0); // große Platten im Verband, der Rand ausgebrochen
    for (let i = 0; i < n; i++) for (const s of [-1, 0, 1]) { if (hash(i, s, x0) < (s ? 0.24 : 0.04)) continue; const t = (i + 0.5 + (s ? 0.25 : -0.25)) / n; k.at(x0 + (x1 - x0) * t, 0.03 + 0.008 * hash(i, s, 9), z0 + (z1 - z0) * t, 0, an + 0.05 * (hash(i, s, 6) - 0.5)); k.box(b - 0.05, 0.05, l - 0.05, i * 3 + s & 1 ? WEG : WEG_D, { x: s * b + 0.05 * (hash(i, s) - 0.5), topX: b / 2 - 0.045, topZ: l / 2 - 0.045, seed: i + s * 7, tint: (i * 3 + s & 1 ? 0.8 : 1.05) + 0.3 * hash(i, s, 2), skip: 'y' }); } };
  weg(-12.6, 1.1, bx + 5.6, bz, 2.5); weg(-35.9, 13.2, bx - 2.75, bz + 4.95, 2.5); weg(-38.7, -10.4, bx - 4.0, bz - 4.0, 2.3); // enden am Radius 5,6: bis dorthin liegt das große Rad
  const nass = new Wasser(); for (const [x, z, r, s] of [[-15.3, -5.4, 0.7, 1], [-35.6, 7.6, 0.9, 2], [-33.4, -8.2, 0.6, 3], [-42.6, -3.6, 0.9, 4], [-26.6, 9.6, 0.7, 5]]) nass.lache(x, 0.046, z, r, s, [0.016, 0.03, 0.065]); nass.mesh(E); // Pfützen spiegeln den Nachthimmel
  E.kit(k, { cast: false });

  // Westen: Blide, der Schuss ist gefallen
  st(E, 'blide', -39.9, 0.03, 3.2, PI + 0.12); E.collider(-42.9, 1.95, -36.9, 4.45, 0, 2.2); E.collider(-39.1, 0.95, -38.2, 5.3, 0, 1.6); st(E, 'vorrat', -44.35, 0.03, 0.2, EAST); E.collider(-45.5, -1.4, -43.7, 2.0, 0, 1.0);
  // Norden: Marktzeile unter der dunklen Mauer, warm beleuchtet
  st(E, 'schreiber', -26.4, 0.03, -9.75); E.collider(-28.8, -10.9, -24.6, -8.7, 0, 1.0).noTop = true; ampel(E, b, -25.1, 1.98, -8.62, 2.35, 5, 9);
  st(E, 'stand', -19.4, 0.03, -9.8, -0.03); E.collider(-21.2, -10.95, -17.1, -8.75, 0, 1.0).noTop = true; ampel(E, b, -20.75, 1.98, -8.7, 2.35, 5, 9);
  st(E, 'vorrat', -13.35, 0.03, -8.4, W); E.collider(-14.2, -10.1, -12.5, -6.7, 0, 1.0); E.crate(-22.95, -10.6, 0.9, 0, 0.2);
  for (const [x, c] of [[-29.4, 'kk_banner_red'], [-22.9, 'kk_banner_red'], [-16.2, 'kk_banner_red']]) E.deco(c, x, 2.7, -11.85, 0); E.deco('kk_banner_blue', -45.85, 2.6, -4.4, EAST); E.deco('kk_banner_blue', -45.85, 2.6, 10.6, EAST);
  E.torch(-38.6, 2.6, -11.42, S, { intensity: 6 }); E.torch(-43.4, 2.6, -11.42, S, { light: false }); E.torch(-45.44, 3, 5.4, EAST, { intensity: 6 }); E.torch(-33.4, 3, 13.42, N, { intensity: 6 }); E.torch(-12.56, 3, -5, W, { intensity: 6 });
  E.tree(-43.4, 11.4, 1);

  // Osten: umgestürzter Karren gleich hinter dem Eingang, davor ein herabgefallener Zinnenstein mit dem Siegel
  st(E, 'karren', -17.2, 0.03, 3.75, PI - 0.2); E.collider(-19.0, 2.9, -15.5, 4.7, 0, 1.5).noTop = true; b.at(-16.38, 0.2, 1.83, 0.06, 0.15, 0.05); b.box(0.74, 0.5, 0.4, PLATTE, { topX: 0.3, seed: 4 });

  // Turmruine mit Wachfeuer: durch die Bresche begehbar
  const rx = -22, rz = 7; st(E, 'ruine', rx, 0.03, rz); E.ringCollider(rx, rz, 2.3, 2.95, 0, 6, [{ a: 2.45, half: 0.36 }]);
  { const fx = rx - 0.35, fz = rz + 0.25; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.at(fx + Math.sin(a) * 0.42, 0.13, fz + Math.cos(a) * 0.42, 0, a); b.box(0.27, 0.2, 0.2, PLATTE_D, { topX: 0.09, topZ: 0.07, seed: i, tint: 0.6 }); } b.at(fx, 0.1, fz); b.lathe([[0.36, 0], [0.001, 0.07]], 9, KOHLE); for (let i = 0; i < 4; i++) { const a = i * 0.8 + 0.3; balken(b, [fx + Math.sin(a) * 0.36, 0.14, fz + Math.cos(a) * 0.36], [fx - Math.sin(a) * 0.05, 0.42, fz - Math.cos(a) * 0.05], 0.08, 0.08, MAT.woodDark, { seed: i, tint: 0.6 }); }
    E.flame(fx, 0.16, fz, 1.5); E.light({ position: new THREE.Vector3(fx, 1.0, fz), color: new THREE.Color(0xff8a3a), intensity: 19, distance: 13, decay: 1.4 }); E.colliderC(fx, fz, 0.42, 0, 0.5); E.deco('kk_bedroll', rx + 1.1, 0.06, rz + 0.75, 2.2, 0.62); E.deco('kk_stool', rx - 1.0, 0.06, rz + 1.25, 0.5, 0.8); E.deco('kk_bottle', rx + 0.5, 0.06, rz + 1.6, 0, 0.7); }
  E.kit(b);
}

// ------------------------------------------------------------------ Wehrgang aus Holz an der Südmauer: Treppe hinauf, Blick über Burg und Wald
function wehrgang(E, api) {
  const k = new Kit(), H = 6.0, x0 = -30.4, x1 = -23.2, xe = -15.3, zi = 11.55, zw = 13.5, D = MAT.woodDark, h = x => H * Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
  // Mauerkrone gesperrt: der Wehrgang ist eine Aussicht, keine Abkürzung
  E.collider(-46.6, 13.5, -11.4, 14.5, 7, 8.95); E.collider(-12.5, 4, -11.5, 14.5, 7, 8.95);
  const n = 23, da = (x1 - x0) / n; for (let i = 0; i < n; i++) { k.at(x0 + da * (i + 0.5), H * (i + 1) / n - 0.035, 12.82, 0, 0, 0.012 * (hash(i) - 0.5)); k.box(da + 0.05, 0.06, 1.34, i % 3 ? MAT.wood : D, { seed: i, tint: 0.85 + 0.3 * hash(i, 2) }); }
  for (const z of [12.2, 13.42]) balken(k, [x0 - 0.1, -0.12, z], [x1 + 0.1, H - 0.2, z], 0.09, 0.3, D, { seed: z }); E.surface(x0, 12.13, x1, zw, x => h(x));
  for (let x = x0; x < x1 - 0.1; x += 0.9) { const a = Math.min(x + 0.9, x1), lo = h(x); if (lo < 2.2) E.collider(x, 12.12, a, zw, 0, Math.max(0.02, lo - 0.05)); E.collider(x, 11.98, a, 12.1, lo < 2.2 ? 0 : lo - 0.1, h(a) + 1.0).noTop = true; }
  for (const x of [-30.3, -28.55, -26.8, -23.85]) { const y = h(x + 0.05); k.at(x, y / 2 + 0.5, 12.06); k.box(0.1, y + 1.05, 0.1, D, { seed: x, topX: 0.04, topZ: 0.04 }); } balken(k, [x0, 0.98, 12.06], [x1, H + 0.98, 12.06], 0.07, 0.09, MAT.wood); balken(k, [x0, 0.5, 12.06], [x1, H + 0.5, 12.06], 0.05, 0.07, D);
  // Plattform auf Ständern mit Kopfbändern
  for (const [i, x] of [-23.1, -19.3, -15.45].entries()) { k.at(x, H / 2 - 0.15, zi + 0.08); k.box(0.24, H - 0.1, 0.24, D, { seed: i }); k.at(x, 0.1, zi + 0.08); k.box(0.46, 0.3, 0.46, PLATTE_D, { topX: 0.17, topZ: 0.17, seed: i }); k.at(x, H - 0.33, (zi + zw) / 2); k.box(0.2, 0.24, zw - zi + 0.2, D, { seed: i + 5 }); balken(k, [x, H - 1.35, zi + 0.1], [x, H - 0.45, zi + 1.0], 0.12, 0.12, MAT.wood); for (const s of [-1, 1]) if (x + s < xe + 0.3) balken(k, [x, H - 1.4, zi + 0.08], [x + s * 1.0, H - 0.42, zi + 0.08], 0.12, 0.13, MAT.wood); balken(k, [x, H - 1.5, zw - 0.02], [x, H - 0.45, zw - 0.75], 0.13, 0.13, D); E.collider(x - 0.13, zi - 0.05, x + 0.13, zi + 0.21, 0, H - 0.1); }
  k.at((x1 + xe) / 2, H - 0.31, zi + 0.06); k.box(xe - x1 + 0.3, 0.24, 0.17, D); for (let i = 0; i < 7; i++) { k.at((x1 + xe) / 2 + 0.05 * (hash(i, 4) - 0.5), H - 0.17 + 0.0, zi + 0.13 + i * 0.279); k.box(xe - x1 + 0.12, 0.05, 0.267, i % 2 ? MAT.wood : D, { seed: i + 20, tint: 0.8 + 0.35 * hash(i, 7) }); }
  k.at(0, 0, 0); E.surface(x1, zi - 0.05, xe, zw, H - 0.14); const y0 = H - 0.14;
  for (const x of [-23.1, -21.2, -19.3, -17.4, -15.45]) { k.at(x, y0 + 0.5, zi + 0.03); k.box(0.1, 1.05, 0.1, D, { seed: x }); } for (const y of [0.5, 0.98]) { k.at((x1 + xe) / 2, y0 + y, zi + 0.03, 0, 0, 0.004); k.box(xe - x1 + 0.2, 0.08, 0.06, MAT.wood, { seed: y }); } for (const y of [0.5, 0.98]) { k.at(xe - 0.13, y0 + y, (zi + zw) / 2); k.box(0.06, 0.08, zw - zi, MAT.wood, { seed: y + 3 }); }
  E.collider(x1 + 0.0, zi - 0.1, xe, zi + 0.08, y0 - 0.1, y0 + 1.9).noTop = true; E.collider(xe - 0.18, zi - 0.1, xe, zw, y0 - 0.1, y0 + 1.9).noTop = true;
  // Wachdach am Ostende, Feuerkorb als Leuchtzeichen, gekreuzte Wachfahnen
  { const a = -18.7, e = xe + 0.1; for (const x of [a, e - 0.15]) { k.at(x, y0 + 1.2, zi + 0.1); k.box(0.11, 2.4, 0.11, D, { seed: x }); k.at(x, y0 + 1.5, zw - 0.1); k.box(0.11, 3.0, 0.11, D, { seed: x + 1 }); balken(k, [x, y0 + 2.36, zi - 0.35], [x, y0 + 2.98, zw + 0.25], 0.1, 0.12, D); }
    for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) { const w = (e - a + 0.6) / 9, t = (j + 0.5) / 5; k.at(a - 0.3 + w * (i + 0.5), y0 + 2.45 + 0.6 * t + 0.02 * hash(i, j), zi - 0.4 + 2.7 * t, -0.28); k.box(w - 0.012, 0.035, 0.6, (i * 3 + j) % 4 ? D : MAT.wood, { seed: i * 7 + j, tint: 0.65 + 0.4 * hash(i, j, 3) }); } }
  st(E, 'kk_barrel_small', -17.85, y0, 13.1, 0.4, 0.55); st(E, 'kk_stool', -18.4, y0, 12.95, 0.8, 0.8);
  { const x = -21.4, z = 13.14; E.staticMeshes.push(E.model('bl_brazier', { x, y: y0, z, s: 0.8 }) || new THREE.Group()); E.colliderC(x, z, 0.3, y0, y0 + 1); E.flame(x, y0 + 1.06, z, 1.35); E.light({ position: new THREE.Vector3(x, y0 + 1.7, 12.7), color: new THREE.Color(0xff8a3a), intensity: 9, distance: 14, decay: 1.4 }); }
  for (const [s, m] of [[-1, ROT], [1, OCKER]]) { const a = [-16.55 + s * 0.42, y0, 13.12], b = [-16.55 - s * 0.38, y0 + 1.75, 13.38]; balken(k, a, b, 0.035, 0.035, MAT.wood); const dx = (b[0] - a[0]) / 1.75, F = (u, v) => [b[0] - dx * (0.08 + v * 0.55) + s * -0.02 - s * u * 0.6, b[1] - 0.08 - v * 0.55 - u * 0.12, 13.36 - 0.05 * Math.sin(u * 5) - v * 0.05]; k.at(0, 0, 0); for (let i = 0; i < 4; i++) for (const [q, c] of [[0, m], [1, s < 0 ? OCKER : ROT]]) { const P = [F(i / 4, (q + 1) / 2), F((i + 1) / 4, (q + 1) / 2), F((i + 1) / 4, q / 2), F(i / 4, q / 2)]; if (s < 0) P.reverse(); const U = P.map(p => [p[0], p[1]]); k.face([...P].reverse(), [...U].reverse(), c); k.face(P, U, c); } }
  // Unter dem Wehrgang: Vorräte im Trockenen
  st(E, 'vorrat', -18.6, 0.03, 12.75, PI); E.collider(-20.4, 12.0, -16.9, 13.5, 0, 1.0); ampel(E, k, -21.2, 2.7, 12.2, H - 0.4, 5, 9);
  E.kit(k);
}

// ------------------------------------------------------------------ Brunnenhof
const wx = -36, wz = 23;
function brunnenhof(E, api) {
  const k = new Kit(), g = (x, z) => E.gy(x, z), w = new Wasser(), C = [0.035, 0.095, 0.115];
  { const t = E.terrainMesh && E.terrainMesh.geometry; if (t) { const ix = t.index, P = t.attributes.position, out = []; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2), x = (P.getX(a) + P.getX(b) + P.getX(c)) / 3, z = (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3; if (Math.abs(x - wx) < 1 && Math.abs(z - wz) < 1) continue; out.push(a, b, c); } t.setIndex(out); E.holes.push([wx - 1, wz - 1, wx + 1, wz + 1]); } } // der Brunnen ist wirklich hohl: Schacht bis in die Brunnenstube
  st(E, 'brunnen', wx, 0, wz); E.colliderC(wx, wz, 1.6, 0, 3.4).noTop = true;
  // Wandquelle mit lauschender Maske; das Wasser läuft in einer Rinne zum Brunnen
  const qx = -37.4, qz = 29.5, gq = g(qx, 28.6) - 0.05; st(E, 'quelle', qx, gq, qz, PI); E.collider(qx - 1.2, 28.25, qx + 1.2, 29.6, 0, 0.75); w.scheibe(qx, gq + 0.55, qz - 0.25, 0.8, C, 0.3, PI / 2, PI);
  { const P = [], n = 8; for (let i = 0; i <= n; i++) { const t = i / n; P.push([gq + 1.24 - 0.69 * t * t, qz - 0.4 - 0.34 * t]); } for (let i = 0; i < n; i++) for (const [dx, dz] of [[0.05 + 0.03 * i / n, 0], [0, 0.04]]) w.quad([[qx - dx, P[i][0], P[i][1] - dz], [qx + dx, P[i][0], P[i][1] + dz], [qx + dx, P[i + 1][0], P[i + 1][1] + dz], [qx - dx, P[i + 1][0], P[i + 1][1] - dz]], [[-1, i / n], [1, i / n], [1, (i + 1) / n], [-1, (i + 1) / n]], 2, [0.09, 0.2, 0.23]); }
  { const pts = [[qx + 0.75, 28.55], [-35.4, 27.6], [-33.95, 26.2], [-33.6, 25.2], [-34.0, 24.5], [wx + 0.8 * 1.56, wz + 0.6 * 1.56]], cur = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))), n = 24; let last = null, L = 0; const y = t => gq + 0.50 + (0.14 - gq - 0.5) * Math.min(1, t * 1.02);
    for (let i = 0; i <= n; i++) { const t = i / n, p = cur.getPoint(t), d = cur.getTangent(t), s = [d.z, -d.x], yy = y(t); if (last) { const q = last, l = Math.hypot(p.x - q.p.x, p.z - q.p.z), m = [(p.x + q.p.x) / 2, (p.z + q.p.z) / 2], an = Math.atan2(p.x - q.p.x, p.z - q.p.z), ym = (yy + q.yy) / 2, pit = Math.atan2(q.yy - yy, l), gr = g(m[0], m[1]) - 0.15; k.ground = gr + 0.15;
          for (const e of [-1, 1]) { k.at(m[0], ym, m[1], pit, an); k.box(0.12, 0.17, l - 0.025, i % 3 ? NASSB : PLATTE_D, { x: e * 0.17, y: 0.0, seed: i + e * 30, tint: 0.85 + 0.35 * hash(i, e) }); } k.at(m[0], ym, m[1], pit, an); k.box(0.42, 0.07, l - 0.01, PLATTE_D, { y: -0.09, seed: i + 60, tint: 0.7 }); if (ym - 0.12 - gr > 0.12 && i % 2) { k.at(m[0], (ym - 0.12 + gr) / 2, m[1], 0, an + 0.2); k.box(0.34, ym - 0.12 - gr, 0.4, PLATTE_D, { seed: i + 90, tint: 0.8, topX: 0.13 }); }
          const A = 0.11, u0 = L, u1 = L + l; w.quad([[q.p.x - q.s[0] * A, q.yy, q.p.z - q.s[1] * A], [q.p.x + q.s[0] * A, q.yy, q.p.z + q.s[1] * A], [p.x + s[0] * A, yy, p.z + s[1] * A], [p.x - s[0] * A, yy, p.z - s[1] * A]], [[u0, 0], [u0, 0.22], [u1, 0.22], [u1, 0]], 1, C); L = u1; } last = { p, s, yy }; } }
  // Einlauf: gemauerte Öffnung in der Brunnenwand. Innen ragt ein Ausguss in den Schacht, von dort fällt das Wasser bis in das Becken der Brunnenstube
  { const a = Math.atan2(0.8, 0.6), in_ = (x, y, z) => [wx + 0.6 * x + 0.8 * z, y, wz - 0.8 * x + 0.6 * z]; k.ground = -0.1; k.at(wx, 0, wz, 0, a);
    for (const e of [-1, 1]) k.box(0.2, 0.52, 0.42, STURZ, { x: e * 0.335, y: 0.16, z: 1.62, seed: 200 + e, tint: 1.05 }); k.box(0.94, 0.17, 0.5, STURZ, { y: 0.5, z: 1.62, seed: 203, tint: 1.1, topX: 0.44, topZ: 0.22 }); k.box(0.5, 0.42, 0.03, SCHWARZ, { y: 0.21, z: 1.56 });
    k.box(0.3, 0.08, 0.36, NASSB, { y: -0.03, z: 0.95, seed: 204, tint: 1.1 }); for (const e of [-1, 1]) k.box(0.07, 0.14, 0.36, NASSB, { x: e * 0.13, y: 0.04, z: 0.95, seed: 206 + e, tint: 1.1 }); k.box(0.26, 0.24, 0.02, SCHWARZ, { y: 0.14, z: 1.025 });
    const W = 0.075, D = [[1.03, 0.05], [0.79, 0.045], [0.74, -0.02], [0.7, -0.16], [0.665, -0.4], [0.635, -0.8], [0.61, -1.4], [0.59, -2.2], [0.575, -3.1], [0.565, -4.0], [0.56, -4.94]];
    w.quad([in_(-W, 0.05, 1.03), in_(W, 0.05, 1.03), in_(W, 0.045, 0.79), in_(-W, 0.045, 0.79)], [[0, 0], [0, 0.15], [0.24, 0.15], [0.24, 0]], 1, C);
    for (let i = 1; i < D.length - 1; i++) { const [z0, y0] = D[i], [z1, y1] = D[i + 1], b = t => W * (1 - 0.35 * Math.min(1, -t)), h = [[-1, -y0], [1, -y0], [1, -y1], [-1, -y1]]; w.quad([in_(-b(y0), y0, z0), in_(b(y0), y0, z0), in_(b(y1), y1, z1), in_(-b(y1), y1, z1)], h, 2, [0.09, 0.2, 0.23]); if (i > 2) w.quad([in_(0, y0, z0 - 0.05), in_(0, y0, z0 + 0.05), in_(0, y1, z1 + 0.05), in_(0, y1, z1 - 0.05)], h, 2, [0.09, 0.2, 0.23]); } }
  // Trittplatten vom Tor zum Brunnen und zur Kellertür
  const tritt = (P, n) => { const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], 0, p[1]))); for (let i = 0; i < n; i++) { const p = c.getPoint((i + 0.5) / n), a = hash(i, P[0][0]) * 6, r = 0.36 + 0.14 * hash(i, 4), x = p.x + 0.16 * (hash(i, 8) - 0.5), z = p.z; k.ground = g(x, z); k.at(x, g(x, z) - 0.01, z, 0, a); k.lathe([[r, -0.12], [r, 0.03], [r - 0.05, 0.055], [0.001, 0.06]], 7, PLATTE, { weich: false, seed: i, tint: 0.75 + 0.35 * hash(i, 6) }); } };
  tritt([[-36, 15.0], [-36.3, 17.5], [-35.9, 20.7]], 7); tritt([[-35.4, 15.3], [-34.2, 15.3], [-33.0, 15.25]], 3); tritt([[-34.2, 16.2], [-34.0, 17.6]], 2); tritt([[-37.6, 21.6], [-38.8, 24.5], [-37.8, 27.6]], 7);
  // Bank unter dem Baum, in die Lehne sind zwei Buchstaben geritzt
  { const x = -41.0, z = 28.85, y = g(x, z); k.ground = y; k.at(x, y, z, 0, PI - 0.12); for (const s of [-1, 1]) { k.box(0.24, 0.42, 0.42, PLATTE_D, { x: s * 0.62, y: 0.2, topX: 0.1, topZ: 0.18, seed: s }); k.box(0.17, 0.62, 0.16, PLATTE_D, { x: s * 0.72, y: 0.78, z: -0.2, seed: s + 2 }); } k.box(1.75, 0.11, 0.5, PLATTE, { y: 0.46, seed: 3 }); k.box(1.62, 0.46, 0.1, PLATTE, { y: 0.84, z: -0.21, topX: 0.74, seed: 5 });
    const D = surf('stoff', 0x23241f), s = (x0, y0, x1, y1) => { const m = k.m.clone(), l = Math.hypot(x1 - x0, y1 - y0); k.m.multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(y1 - y0, x1 - x0)).setPosition((x0 + x1) / 2, (y0 + y1) / 2, -0.158)); k.nm.setFromMatrix4(k.m); k.box(l + 0.015, 0.018, 0.006, D, { skip: 'z' }); k.m.copy(m); k.nm.setFromMatrix4(m); }; // A + B
    s(-0.32, 0.74, -0.24, 0.95); s(-0.24, 0.95, -0.16, 0.74); s(-0.29, 0.82, -0.19, 0.82); s(-0.06, 0.84, 0.06, 0.84); s(0, 0.78, 0, 0.9); s(0.18, 0.74, 0.18, 0.95); s(0.18, 0.95, 0.27, 0.93); s(0.27, 0.93, 0.27, 0.86); s(0.27, 0.86, 0.18, 0.85); s(0.18, 0.85, 0.3, 0.82); s(0.3, 0.82, 0.29, 0.75); s(0.29, 0.75, 0.18, 0.74); E.collider(x - 0.9, z - 0.35, x + 0.9, z + 0.4, 0, 0.62); }
  E.kit(k); w.mesh(E); E.doc('caesar_stein', { x: qx, y: 3.02, z: 29.13, ry: PI, w: 1.7 });
  E.tree(-43.3, 26.4, 1); E.tree(-29, 27.5, 0.9); E.crate(-41.5, 15.9, 1); E.lantern(-34.3, 19.6); st(E, 'kn_stump', -42.9, g(-42.9, 22.9) - 0.05, 22.9, 0, 2.6); E.colliderC(-42.9, 22.9, 0.4, -0.5, 0.9);
  // Efeu, Farn und leuchtende Pilze in wenigen dichten Gruppen
  for (const [x, z, ry, s, sx] of [[-39.4, 14.5, S, 1.2, 1], [-45.5, 25.2, EAST, 1.35, 1], [-45.5, 27.0, EAST, 1.05, -1], [-40.9, 29.5, N, 1.3, 1], [-34.4, 29.5, N, 1.2, -1], [-26.5, 24.6, W, 1.35, 1]]) st(E, 'efeu', x, g(x, z) - 0.05, z, ry, s, { sx: s * sx });
  for (const [x, z, s, r] of [[-39.25, 28.95, 1.25, 0.4], [-35.5, 28.9, 1.0, 2], [-42.25, 23.4, 0.9, 1.2], [-43.4, 22.2, 0.7, 3], [-27.4, 26.4, 1.3, 5], [-28.4, 28.6, 0.9, 2.6]]) st(E, 'pilze', x, g(x, z) - 0.02, z, r, s);
  kalt(E, -38.4, 0.9, 28.3, 9, 8); kalt(E, -28.0, 0.8, 26.6, 8, 8); kalt(E, -42.6, 0.8, 22.6, 6, 6);
  kellerhaus(E, api);
}

// Kellerhaus über der Treppe: Tür nach Westen, rechts daneben Schild und Walzenkasten (raum/hof_rad.js)
function kellerhaus(E, api) {
  const X0 = -32.35, X1 = -29.65, Z0 = 14.5, Z1 = 21.35, H = 2.9, F = 4.1, k = new Kit(), D = MAT.woodDark, wand = { h: H, t: 0.3, y: -0.05, mat: MAT.stone2 };
  E.wall(X0, Z0, X0, Z1, { ...wand, gaps: [{ c: 15.25, w: 1.1, h: 2.25 }] }); E.wall(X1, Z0, X1, Z1, wand); E.wall(X0, Z1, X1, Z1, wand);
  E.door('keller', { x: X0, z: 15.25, axis: 'z', w: 1.1, h: 2.2, kind: 'dark', dir: -1, label: 'Kellertür: verschlossen', use: () => api.lock('well') }); E.onSolve('well', i => E.openDoor('keller', i));
  E.floor(X0 + 0.1, Z0, X1 - 0.1, 16, 0.07, MAT.paving, 0.2); E.surface(X0, Z0, X1, 16, 0.07); for (const [a, b] of [[X0 + 0.1, -31.7], [-30.3, X1 - 0.1]]) { k.at((a + b) / 2, -0.03, (16 + Z1) / 2); k.box(b - a, 0.1, Z1 - 16, MAT.stone2, { seed: a }); } k.at(-31, -0.03, 21.12); k.box(1.4, 0.1, 0.24, MAT.stone2, { seed: 2 });
  for (const [a, b] of [[X0 + 0.15, -31.7], [-30.3, X1 - 0.15]]) { k.at((a + b) / 2, 0.38, (16 + Z1 - 0.15) / 2).box(b - a, 0.84, Z1 - 16.15, MAT.stone2, { seed: a }); k.at((a + b) / 2, 0.84, (16 + Z1 - 0.15) / 2).box(b - a, 0.08, Z1 - 16.13, PLATTE_D, { seed: b }); E.collider(a, 16, b, Z1, -0.1, 0.88).noTop = true; } // Brüstung: Neben den Stufen geht niemand auf dem Sims entlang
  E.light({ position: new THREE.Vector3(-31, 2.2, 15.3), color: new THREE.Color(0xffa552), intensity: 7, distance: 6, decay: 1.4 }); ampel(E, k, -31, 2.0, 15.3, F - 0.2, 0);
  // Satteldach, First von der Hofmauer nach Süden
  const xm = (X0 + X1) / 2, half = (X1 - X0) / 2 + 0.15, za = Z0 + 0.01, zb = Z1 + 0.5, L = zb - za, h = F - H, sl = Math.hypot(half, h), nx = h / sl, ny = half / sl, u = 1 + 0.32 / half, y0 = H - 0.06; k.at(0, 0, 0);
  for (const s of [-1, 1]) { const P = (t, o) => [xm + s * (half * t + nx * o), y0 + h * (1 - t) + ny * o], q = (a, b, m, w0, w1, tn = 1) => { const f = [[a[0], a[1], za], [b[0], b[1], za], [b[0], b[1], zb], [a[0], a[1], zb]]; if (s > 0) f.reverse(); k.at(); k.face(f, s > 0 ? [[L, w0], [L, w1], [0, w1], [0, w0]] : [[0, w0], [0, w1], [L, w1], [L, w0]], m, tn); };
    q(P(0, 0.13), P(u, 0.13), MAT.roof, sl * u, 0); q(P(u, 0.13), P(u, 0), D, 0.1, 0, 0.8); q(P(u, 0), P(0, 0), MAT.wood, sl * u, 0, 0.8);
    for (let i = 0; i < 6; i++) { const z = za + 0.3 + (L - 0.95) * i / 5, a = P(0.02, -0.06), b = P(u - 0.04, -0.06); balken(k, [a[0], a[1], z], [b[0], b[1], z], 0.1, 0.12, D, { seed: i }); }
    { const a = P(0, 0.05), b = P(u, 0.05); balken(k, [a[0], a[1], zb + 0.03], [b[0], b[1], zb + 0.03], 0.08, 0.26, D, { seed: s }); }
    const g = [[xm - half + 0.02, y0, Z1], [xm + half - 0.02, y0, Z1], [xm, y0 + h - 0.02, Z1]].map(p => [p[0], p[1], p[2] + s * 0.14]); if (s < 0) g.reverse(); k.at(); k.face(g, g.map(p => [p[0], p[1]]), MAT.stone3); }
  for (let i = 0; i < 14; i++) { k.at(xm, y0 + h + 0.13, za + (i + 0.5) * L / 14, 0, PI / 2); k.box(L / 14 - 0.02, 0.14, 0.32, PLATTE_D, { topZ: 0.07, seed: i, tint: 0.9 + 0.3 * hash(i, 7) }); }
  E.kit(k); E.doc('caesar_sign', { x: X0 - 0.17, y: 2.07, z: 17.5, ry: W, w: 1.6 });
}

// ------------------------------------------------------------------ Schacht und Brunnenstube: Emils Versteck unter dem offenen Brunnen
function brunnenstube(E, api) {
  const y = -5, k = new Kit(), w = new Wasser(), T = [0.05, 0.2, 0.2];
  E.stairs({ axis: 'z', a0: 16, a1: 24, b0: -31.7, b1: -30.3, h0: 0, h1: y, mat: NASSB }); E.surface(-32.05, 16, -29.95, 24, (x, z) => y * Math.max(0, Math.min(1, (z - 16) / 8))); // auch die Ränder neben den Stufen tragen, sonst schwebt man dort
  E.wall(-32, 16, -32, 24, { y, h: 4.96, t: 0.6, mat: NASS }); E.wall(-30, 16, -30, 23, { y, h: 4.96, t: 0.6, mat: NASS }); E.wall(-30, 23, -30, 26, { y, h: 4.3, t: 0.6, mat: NASS }); E.wall(-33, 26, -30, 26, { y, h: 4.3, t: 0.6, mat: NASS });
  E.box(1.96, 4.9, 0.36, -31, y + 2.45, 15.8, NASS, { cast: false }); // endet knapp unter dem Gelände (kein Flimmern)
  E.ceiling(-32.28, 21, -29.72, 23, -0.6, NASS, 0.5); E.ceiling(-33.3, 23, -29.7, 26.3, -1.25, NASS, 0.5);
  E.floor(-39, 20, -29.7, 26.3, y, NASS); E.surface(-39, 20, -30, 26.3, y);
  E.wall(-39, 20, -33, 20, { y, h: 3.6, mat: NASS }); E.wall(-39, 26, -33, 26, { y, h: 3.6, mat: NASS }); E.wall(-39, 20, -39, 26, { y, h: 3.6, mat: NASS, gaps: [{ c: 23.6, w: 1.4, h: 2.4 }] });
  E.wall(-33, 20, -33, 26, { y, h: 3.6, mat: NASS, gaps: [{ c: 24.9, w: 1.8, h: 2.6 }] });
  // Kuppel über dem quadratischen Raum, in der Mitte offen zum Brunnen
  { const n = 32, m = 7, R = 1.04, half = 2.52, ys = y + 2.72, top = -0.95; k.ground = y; k.at(wx, 0, wz);
    const P = (i, j) => { const a = i / n * TAU, sx = Math.sin(a), cz = Math.cos(a), q = half / Math.max(Math.abs(sx), Math.abs(cz)), t = j / m, r = q + (R - q) * t; return [sx * r, ys + (top - ys) * Math.pow(Math.sin(t * PI / 2), 0.85), cz * r]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], u = (a, b) => [a / n * 12, b * 0.42]; k.face(q, [u(i, j), u(i, j + 1), u(i + 1, j + 1), u(i + 1, j)], NASS, 1.0); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < m; j++) { const a = P(i * 4, j), b = P(i * 4, j + 1); balken(k, [wx + a[0], a[1] + 0.03, wz + a[2]], [wx + b[0], b[1] + 0.03, wz + b[2]], 0.26, 0.2, NASSB, { seed: i * 9 + j, tint: 0.9 + 0.3 * hash(i, j) }); }
    k.at(wx, 0, wz); k.lathe([[R, 0.2], [R, top - 0.02]], 24, NASS); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.at(wx + Math.sin(a) * 1.16, top - 0.04, wz + Math.cos(a) * 1.16, 0, a); k.box(0.43, 0.3, 0.26, NASSB, { seed: i, tint: 0.95 + 0.3 * hash(i) }); } }
  // Becken unter der Öffnung, flach genug zum Durchwaten; darüber der Eimer am Seil
  for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; k.at(wx + Math.sin(a) * 1.28, y + 0.05, wz + Math.cos(a) * 1.28, 0, a); k.box(0.5, 0.17, 0.27, NASSB, { topX: 0.2, topZ: 0.1, seed: i + 30, tint: 0.85 + 0.35 * hash(i, 2) }); } w.scheibe(wx, y + 0.055, wz, 1.17, T, 0);
  { const bx = wx + 0.12, by = -2.62; k.at(bx, by, wz); k.box(0.022, 1.9 - by - 0.3, 0.022, SEIL, { y: (1.9 - by + 0.3) / 2 }); k.lathe([[0.13, 0], [0.175, 0.3], [0.155, 0.3], [0.12, 0.05]], 10, MAT.wood); k.lathe([[0.001, 0.02], [0.13, 0]].reverse(), 10, MAT.woodDark); for (const h of [0.05, 0.22]) k.lathe([[0.142 + h * 0.13, h], [0.146 + h * 0.13, h + 0.03]], 10, MAT.iron); for (const s of [-1, 1]) balken(k, [bx + s * 0.16, by + 0.29, wz], [bx, by + 0.6, wz], 0.012, 0.012, MAT.iron); w.tropfen(bx, by, y + 0.06, wz, 0, T); }
  for (const [x, z, h, p] of [[-37.7, 25.4, -2.2, 0.37], [-34.3, 21.5, -2.1, 0.71], [-31.3, 24.9, -1.3, 0.55]]) w.tropfen(x, h, y + 0.02, z, p, T, 0.026);
  { const n = 14, r0 = 0.98, r1 = 1.3, y1 = -0.4; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, q = (t, r, yy) => [wx + Math.sin(t) * r, yy, wz + Math.cos(t) * r], s = 0.4 + 0.6 * hash(i, 5); w.quad([q(a, r1, y + 0.1), q(b, r1, y + 0.1), q(b, r0, y1), q(a, r0, y1)], [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]], 4, [0.22, 0.62, 0.68], s); } } // Mondlicht fällt durch den Brunnen
  kalt(E, wx, -2.0, wz, 26, 10, 0x55c4cc); kalt(E, -31.2, -2.7, 24.7, 7, 7, 0x4aaebc);
  // Rinnsal von oben: läuft die Treppenwand hinab in eine Lache
  { const x = -31.68, z = 20.5, a = -0.08, b = -2.75; for (let i = 0; i < 4; i++) w.quad([[x, a + (b - a) * i / 4, z - 0.13 - 0.03 * i], [x, a + (b - a) * i / 4, z + 0.13 + 0.03 * i], [x, a + (b - a) * (i + 1) / 4, z + 0.16 + 0.03 * i], [x, a + (b - a) * (i + 1) / 4, z - 0.16 - 0.03 * i]], [[-1, i], [1, i], [1, i + 1], [-1, i + 1]], 2, [0.06, 0.17, 0.19]); }
  // Emils Schreibtisch: Kessel für den Dampf, abgelöste Siegel, Briefe zum Trocknen auf der Leine
  st(E, 'bote', -35.75, y, 20.52); E.collider(-36.65, 20.5, -34.85, 21.3, y, y + 0.85); E.flame(-35.25, y + 0.87, 20.9, 0.28, null); k.at(-36.45, y + 0.8, 21.1); k.lathe([[0.04, 0], [0.036, 0.15], [0.001, 0.145]], 8, surf('stoff', 0xd9cba4)); E.flame(-36.45, y + 0.95, 21.1, 0.32);
  E.light({ position: new THREE.Vector3(-35.7, y + 1.35, 21.35), color: new THREE.Color(0xffa552), intensity: 8, distance: 6, decay: 1.4 });
  st(E, 'kk_stool', -35.4, y, 21.75, 0.5, 0.85); st(E, 'kk_bedroll', -37.6, y, 21.4, 0.3, 0.66); st(E, 'kk_bottle', -38.2, y, 22.0, 0, 0.7);
  for (const [x, z, s, r] of [[-38.2, 25.6, 0.62, 1.4], [-36.6, 25.2, 0.8, 3]]) st(E, 'pilze', x, y, z, r, s);
  E.torch(-30.32, -1.9, 20.0, W, { intensity: 4 });
  E.kit(k); w.mesh(E);
}

// ------------------------------------------------------------------ Emils Werkstatt: hier steht die Maschine (mech/strukto.js), dahinter beginnt sein Gang
function werkstatt(E, api) {
  const y = -5, k = new Kit(), D = MAT.woodDark, I = MAT.iron, w = { y, h: 3.6, mat: NASS };
  E.floor(-46, 20, -39, 27, y, NASS); E.surface(-46, 20, -39, 27, y);
  E.wall(-46, 20, -46, 27, w); E.wall(-46, 27, -39, 27, w); E.wall(-46, 20, -39.5, 20, { ...w, gaps: [{ c: -41, w: 1.8, h: 2.4 }] }); E.wall(-39, 26.5, -39, 27, w);
  E.ceiling(-46, 20, -39, 27, y + 3.5, MAT.wood, 0.2, { style: 'balken' });
  E.door('strukto', { x: -41, z: 20, y, w: 1.8, h: 2.4, kind: 'iron', label: 'Gitter zum Gang: verschlossen', use: () => api.lock('strukto') }); E.onSolve('strukto', i => E.openDoor('strukto', i));
  E.doc('lern_strukt', { x: -43.75, y: y + 1.75, z: 20.53, ry: 0, w: 1.5 });
  // Werkbank an der Südwand: Zahnräder, Hammer, Kerze; daneben Emils Aushub mit Schaufel
  k.ground = y; for (const x of [-43.9, -42.0]) for (const z of [25.75, 26.35]) k.at(x, y + 0.41, z).box(0.09, 0.82, 0.09, D, { seed: x + z }); k.at(-42.95, y + 0.86, 26.05).box(2.2, 0.08, 0.8, MAT.wood, { seed: 4 }); k.at(-42.95, y + 0.25, 26.05).box(1.95, 0.05, 0.6, D, { seed: 5 }); E.collider(-44.05, 25.65, -41.85, 26.5, y, y + 0.95).noTop = true;
  const rad = (x, h, z, r, n, m, rx = 0) => { k.at(x, y + h, z, rx).lathe([[r * 0.86, 0], [r * 0.86, 0.035], [r * 0.3, 0.035], [r * 0.3, 0.06], [0.001, 0.06]], 18, m); for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(rx), s = Math.sin(rx), px = Math.sin(a) * r * 0.9, pz = Math.cos(a) * r * 0.9; k.at(x + px, y + h + 0.0175 * c - pz * s, z + pz * c + 0.0175 * s, rx, a).box(r * 0.16, 0.034, r * 0.2, m); } };
  rad(-43.5, 0.9, 25.95, 0.19, 12, MAT.gold); rad(-43.15, 0.9, 26.2, 0.12, 9, I); rad(-42.75, 0.9, 25.9, 0.09, 8, MAT.gold); rad(-43.2, 0.275, 26.05, 0.24, 14, I);
  k.at(-42.3, y + 0.925, 25.95, 0, 0.7).box(0.34, 0.03, 0.03, MAT.wood).box(0.05, 0.06, 0.15, I, { x: 0.17 }); k.at(-42.1, y + 0.9, 26.25).lathe([[0.04, 0], [0.036, 0.13], [0.001, 0.125]], 8, surf('stoff', 0xd9cba4)); E.flame(-42.1, y + 1.03, 26.25, 0.3);
  st(E, 'kk_stool', -42.6, y, 25.25, 0.4, 0.85); st(E, 'kk_rubble', -40.3, y, 25.85, 0.8, 0.3); E.collider(-40.9, 25.3, -39.5, 26.5, y, y + 0.9).noTop = true;
  balken(k, [-40.55, y + 0.35, 25.35], [-40.2, y + 1.6, 26.38], 0.04, 0.04, MAT.wood); balken(k, [-40.62, y + 0.12, 25.15], [-40.54, y + 0.4, 25.38], 0.22, 0.02, I);
  ampel(E, k, -42.6, y + 2.55, 23.4, y + 3.5, 6, 9); E.torch(-39.52, y + 1.95, 22.2, W, { intensity: 4 });
  E.kit(k);
}

// ------------------------------------------------------------------ Emils Gang unter dem Burghof, am Ende die Treppe hinauf in den Kellerhals vor der Kettentür
function gang(E, api) {
  const y = -5, k = new Kit(), D = MAT.woodDark, w = { y, h: 2.7, t: 0.6, mat: NASS };
  E.floor(-42.1, -2, -39.9, 20, y, NASS); E.surface(-42.1, -2.2, -39.9, 20.5, y); E.ceiling(-42.7, -2, -39.3, 19.5, y + 2.6, NASS, 0.4);
  E.wall(-42.4, -2, -42.4, 19.5, w); E.wall(-39.6, -2, -39.6, 19.5, w);
  for (const z of [14, 7, 0]) E.torch(-39.92, y + 1.8, z, W, { intensity: 5 });
  for (const z of [16.6, 11.4, 4.4, -1.2]) { for (const s of [-1, 1]) k.at(-41 + s * 1.02, y + 1.24, z).box(0.14, 2.48, 0.18, D, { seed: z + s }); k.at(-41, y + 2.52, z).box(2.2, 0.16, 0.2, D, { seed: z }); } // Emils Stempel
  // Treppe mit schräger Decke
  E.stairs({ axis: 'z', a0: -10, a1: -2, b0: -41.7, b1: -40.3, h0: 0, h1: y, mat: NASSB });
  E.wall(-42, -10, -42, -2, { y, h: 4.96, t: 0.6, mat: NASS }); E.wall(-40, -10, -40, -2, { y, h: 4.96, t: 0.6, mat: NASS }); E.box(1.96, 4.9, 0.36, -41, y + 2.45, -10.18, NASS, { cast: false });
  { const l = Math.hypot(3, 1.9), n = [1.9 / l * 0.2, 3 / l * 0.2]; balken(k, [-41, -0.5 + n[1], -5.06 + n[0]], [-41, -2.4 + n[1], -1.9 + n[0]], 1.9, 0.4, NASS, { seed: 3 }); k.at(-41, -0.28, -4.9).box(1.9, 0.5, 0.2, NASS, { seed: 4 }); }

  // Kellerhals: Pultdach an der Nordmauer, Tür nach Osten in den Hof
  const X0 = -42.65, X1 = -39.35, ZN = -11.5, ZS = -4.85, U = z => 2.62 + (ZS - z) * 0.24, wand = { t: 0.3, y: -0.05, mat: MAT.stone2 }; E.obst.push(new THREE.Box3(new THREE.Vector3(-43.1, 0, ZN), new THREE.Vector3(-38.9, 5.2, -4.4)));
  E.wall(X0, ZN, X0, ZS, { ...wand, h: 2.62 }); E.wall(X1, ZN, X1, ZS, { ...wand, h: 2.62, gaps: [{ c: -10.75, w: 1.1, h: 2.25 }] }); E.wall(X0, ZS, X1, ZS, { ...wand, h: 2.67 });
  for (const x of [X0, X1]) for (const s of [-1, 1]) { const g = [[x + s * 0.15, 2.56, ZS], [x + s * 0.15, 2.56, ZN], [x + s * 0.15, U(ZN) + 0.05, ZN]]; if (s < 0) g.reverse(); k.at(0, 0, 0).face(g, g.map(p => [p[2], p[1]]), MAT.stone2); }
  for (const [d, b, m, zs] of [[0.06, 3.7, MAT.wood, -4.4], [0.16, 3.9, MAT.roof, -4.3]]) balken(k, [-41, U(zs) + d, zs], [-41, U(ZN) + d, ZN], b, 0.1, m, { seed: d });
  for (let i = 0; i < 6; i++) { const z = -5.3 - i * 1.15; k.at(-41, U(z) - 0.07, z).box(3.05, 0.14, 0.12, D, { seed: i }); }
  for (const [a, b, z0] of [[-42.5, -41.7, -10], [-40.3, -39.5, -10]]) { k.at((a + b) / 2, 0.38, (z0 - 5) / 2).box(b - a, 0.84, -5 - z0, MAT.stone2, { seed: a }); k.at((a + b) / 2, 0.84, (z0 - 5) / 2).box(b - a, 0.08, -5 - z0 + 0.02, PLATTE_D, { seed: b }); E.collider(a, z0, b, -5, -0.1, 0.88).noTop = true; }
  E.door('kurz', { x: X1, z: -10.75, axis: 'z', w: 1.1, h: 2.2, kind: 'dark', dir: -1, label: 'Kleine Tür: von innen verriegelt', use: () => api.toast('Diese Tür geht nur von innen auf.') }); E.onSolve('strukto', i => E.openDoor('kurz', i)); // wer innen ankommt, kann gleich hinaus
  E.doc('shaft_scroll', { x: -42.48, y: 1.5, z: -10.7, ry: EAST, w: 1.0 }); E.light({ position: new THREE.Vector3(-41, -1.5, -5.6), color: new THREE.Color(0xff9a45), intensity: 6, distance: 6, decay: 1.4 });
  E.light({ position: new THREE.Vector3(-41, 2.6, -9.9), color: new THREE.Color(0xffa552), intensity: 7, distance: 8, decay: 1.4 }); ampel(E, k, -41, 2.75, -9.9, U(-9.9) - 0.1, 0);
  E.kit(k);
}
