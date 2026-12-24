// Baukasten für die Burg: Mauern, Türme, Gewölbe, Dächer, Türen, Truhen, Pergamente, Requisiten.
// Unbewegtes wird beim ersten Bild (dress) mit Zierrat versehen und zu wenigen Netzen verschmolzen. Oberflächen: src/gfx/materials.js
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DOCS, drawShield, finishDoc } from './content.js';
import { rnd } from './world/common.js';
import { Q } from './gfx/quality.js';
import { leereKits, surf, Kit, surfGeometry, mergeSurf, components, colorCode, cellUV, BAKED, SURF_U, hash, gedeckelt } from './gfx/materials.js';
import { createSicht, lage } from './gfx/sicht.js';
import { malTextur } from './gfx/speicher.js';

// ---- glTF-Modelle (KayKit Dungeon Pack, Kenney Castle Kit – beide CC0): Farben aus der Palettentextur wandern in die Eckpunkte,
//      danach nutzen alle Modelle dasselbe Material wie die Mauern und lassen sich mit ihnen verschmelzen.
export const MODELS = {};
export async function loadModels(list, onProgress) {
  const L = new GLTFLoader(); let done = 0; const queue = Object.entries(list);
  const worker = async () => { while (queue.length) { const [key, path] = queue.shift(); await one(key, path); } };
  const one = async (key, path) => {
    try {
      let g = null; for (let k = 0; k < 5 && !g; k++) { try { g = await L.loadAsync(path); } catch (er) { if (k === 4) throw er; await new Promise(r => setTimeout(r, 300 * 2 ** k + Math.random() * 300)); } }
      MODELS[key] = refine(key, g.scene);
    } catch (e) { console.warn('Modell fehlt:', path, e.message); }
    onProgress && onProgress(++done, Object.keys(list).length);
  };
  await Promise.all([1, 2, 3, 4].map(worker));
}
const sRGB = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace), HOLZ_D = [0x2d, 0x23, 0x1a], HOLZ_H = [0x76, 0x5f, 0x47];
const holzTon = v => { const t = Math.max(0, Math.min(1, (v - 0.4) / 0.4)); return sRGB(...HOLZ_D.map((a, i) => (a + (HOLZ_H[i] - a) * t) / 255)); }; // rot-oranges Modellholz wird dunkle Eiche
const SM = { holz: surf('dielen', 0xffffff), eisen: surf('metall', 0xffffff), stein: surf('block', 0xffffff), stoff: surf('stoff', 0xffffff), erde: surf('erde', 0xffffff), glut: surf('licht', 0xffffff) };
const BL = { wood: ['holz', 0x6f5236], wood2: ['holz', 0x5b432c], wood_dark: ['holz', 0x402d1d], iron: ['eisen', 0x3d4048], stone: ['stein', 0x8d8f90], stone2: ['stein', 0x777a7d], stone_dark: ['stein', 0x585a5d], roof: ['holz', 0x55432f], roof_dark: ['holz', 0x403224], gold: ['eisen', 0xd2a144], keyhole: ['stoff', 0x0c0c0c], cloth: ['stoff', 0x6e1f1f], wax: ['stoff', 0xe6dabd], coal: ['stoff', 0x1c1512], earth: ['erde', 0x3d3022], rune: ['glut', 0x58c4ea], hay: ['stoff', 0xa88f4e] };
// Palettenfarbe (0…1) einordnen: Holz, Eisen, Stein, Stoff
function pick(key, r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, sat = mx ? d / mx : 0; let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360;
  if (/^kn_/.test(key)) { if (h >= 190 && h <= 260 && sat > 0.12) return ['eisen', sRGB(0.20 + mx * 0.08, 0.21 + mx * 0.08, 0.24 + mx * 0.09)]; if (h >= 8 && h <= 50 && sat > 0.2) return ['holz', holzTon(mx * 0.74)]; return ['stoff', sRGB(r * 0.8, g * 0.8, b * 0.8)]; }
  if (/pillar|column|rubble/.test(key)) return ['stein', sRGB(mx * 0.95, mx * 0.94, mx * 0.92)];
  if (h >= 28 && h <= 56 && sat > 0.6 && mx > 0.8) return ['eisen', sRGB(r * 0.86, g * 0.8, b * 0.9)]; // Gold
  if (h >= 6 && h <= 40 && sat > 0.3 && mx < 0.8 && !/bedroll|bottle|coins/.test(key)) return ['holz', holzTon(mx)];
  if (h >= 180 && h <= 250 && sat < 0.3 && mx < 0.8) return ['eisen', sRGB(r * 0.55, g * 0.55, b * 0.58)];
  return ['stoff', sRGB(r * 0.82, g * 0.8, b * 0.78).multiplyScalar(sat > 0.7 && /banner/.test(key) ? 0.42 : 1)];
}
const palette = new Map(); // je Paket einmal auslesen
function pixels(img, pack) { if (!palette.has(pack)) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); palette.set(pack, x.getImageData(0, 0, c.width, c.height)); } return palette.get(pack); }
function refine(key, root) {
  root.updateMatrixWorld(true); const pack = key.slice(0, 2), flames = [], parts = [], T = new THREE.Vector3(), lit = /candle|shelf|table|boxes/.test(key), grain = /^kk_(barrel|barrel_small)$/.test(key) ? new THREE.Vector3(0, 1, 0) : null;
  const addFlame = (bb) => flames.push({ x: (bb.min.x + bb.max.x) / 2, y: bb.min.y, z: (bb.min.z + bb.max.z) / 2, h: bb.max.y - bb.min.y });
  root.traverse(o => {
    if (/^bl_turm_schale/.test(key) && /^Text/.test(o.name)) return; // die Ziffern der Feuerschalen erscheinen erst mit dem Kugelfeld (raum/binaerplatz_kugeln.js)
    if (!o.isMesh) return; const M = o.material, name = (M.name || '').replace(/\.\d+$/, ''); let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); const local = /^bl_/.test(key) ? o.matrixWorld : null; if (!geo.attributes.normal || local) geo.computeVertexNormals(); if (local) geo.applyMatrix4(local);
    if (name === 'flame') { geo.computeBoundingBox(); addFlame(geo.boundingBox); return; }
    const n = geo.attributes.position.count, mats = new Array(n / 3);
    if (M.map && geo.attributes.uv) {
      const px = pixels(M.map.image, pack), uv = geo.attributes.uv, w = px.width, hh = px.height, drop = new Set();
      for (let i = 0; i < n; i += 3) { let r = 0, g = 0, b = 0; for (let k = 0; k < 3; k++) { const x = Math.min(w - 1, Math.floor((((uv.getX(i + k) % 1) + 1) % 1) * w)), y = Math.min(hh - 1, Math.floor((((uv.getY(i + k) % 1) + 1) % 1) * hh)), q = (y * w + x) * 4; r += px.data[q]; g += px.data[q + 1]; b += px.data[q + 2]; } r /= 765; g /= 765; b /= 765;
        if (lit && r > 0.88 && g > 0.5 && g < 0.86 && b < 0.42) drop.add(i / 3); const [m, c] = pick(key, r, g, b); mats[i / 3] = { mat: SM[m], code: colorCode(c) }; }
      if (drop.size) { // Kerzenflamme aus dem Modell lösen und als Feuer melden
        const cp = components(geo.attributes.position), by = new Map(); drop.forEach(t => { const id = cp[t].id; if (!by.has(id)) by.set(id, new THREE.Box3()); for (let k = 0; k < 3; k++) by.get(id).expandByPoint(T.fromBufferAttribute(geo.attributes.position, t * 3 + k)); }); by.forEach(addFlame);
        const keep = []; for (let t = 0; t < n / 3; t++) if (!drop.has(t)) keep.push(t); const g2 = new THREE.BufferGeometry(); for (const a of ['position', 'normal']) { const A = geo.attributes[a], out = new Float32Array(keep.length * 9); keep.forEach((t, i) => { for (let k = 0; k < 3; k++) { out[i * 9 + k * 3] = A.getX(t * 3 + k); out[i * 9 + k * 3 + 1] = A.getY(t * 3 + k); out[i * 9 + k * 3 + 2] = A.getZ(t * 3 + k); } }); g2.setAttribute(a, new THREE.BufferAttribute(out, 3)); } geo = g2; const m2 = keep.map(t => mats[t]); mats.length = 0; mats.push(...m2); }
    } else { const e = BL[name], c = e ? new THREE.Color(e[1]) : M.color, m = SM[e ? e[0] : 'stoff']; mats.fill({ mat: m, code: colorCode(c, e && e[0] === 'glut' ? 0.5 : 0) }); }
    if (!mats.length) return; const g = surfGeometry(geo, mats, { seed: parts.length + key.length, grain });
    if (local) parts.push(g); else { o.geometry = g; o.material = BAKED; o.castShadow = o.receiveShadow = true; }
  });
  if (/^bl_/.test(key)) { root.clear(); const m = new THREE.Mesh(mergeSurf(parts.map(geo => ({ geo, matrix: new THREE.Matrix4() }))), BAKED); m.castShadow = m.receiveShadow = true; root.add(m); }
  root.userData.flames = flames; return root;
}
// Gemeinsame Materialien der Modelle (nach Art); die Palettentexturen werden nach dem Laden nicht mehr gebraucht
const INVIS = new THREE.MeshBasicMaterial({ visible: false });

export const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
export const MAT = {
  stone: surf('quader', 0x8f8b83), stone2: surf('quader', 0x827e77), stone3: surf('quader', 0x9b968c), stoneDark: surf('quader', 0x68655f, { moos: 0.4 }), crypt: surf('bruch', 0x726d66),
  floor: surf('quader', 0x7b766d, { moos: 0.12 }), paving: surf('pflaster', 0x86827b), wood: surf('dielen', 0x69553f), woodDark: surf('dielen', 0x44362a), iron: surf('metall', 0x3a3d45),
  grass: surf('erde', 0x4f6638), grass2: surf('erde', 0x45592f), path: surf('erde', 0x7d6f58), rock: surf('fels', 0x6b6863), rock2: surf('fels', 0x595753), sand: surf('erde', 0xa8997a),
  water: new THREE.MeshLambertMaterial({ color: 0x0c2a3a, transparent: true, opacity: 0.93 }), roof: surf('schiefer', 0x5b6472), leaf: lam(0x4c7a37), leaf2: lam(0x3e6a2e),
  trunk: surf('dielen', 0x4a3a2a, { moos: 0.8 }), gold: surf('metall', 0xd8a83c), ivy: surf('stoff', 0x3a5a2a), hay: surf('stoff', 0xa88f4e), plaster: surf('putz', 0xc9c2b2),
  white: surf('putz', 0xe4dfd2), cloth: surf('stoff', 0x7a2220), black: lam(0x0a0a0a), merlon: surf('block', 0x86847e, { moos: 0.8 }), slate: surf('schiefer', 0x4b4e55, { kachel: 2.5 }),
  flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.25, 0.4) }),
  portal: new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }),
  ghost: new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9aa8b8, transparent: true, opacity: 0.72 }),
};
const STONES = [MAT.stone, MAT.stone2, MAT.stone3];
// Ein einzelner Steinblock in der Farbe eines Mauermaterials (ohne Fugen quer durchs Bauteil)
const monos = new Map(); const mono = m => { if (!m.isSurf || !['quader', 'bruch', 'pflaster'].includes(m.art)) return m; if (!monos.has(m)) monos.set(m, surf('block', m.color, { moos: m.moos })); return monos.get(m); };
const FENSTER = surf('licht', 0xff9a3c), DUNKEL = surf('stoff', 0x050506), FAHNE = surf('stoff', 0x7a1f22), HOLZROT = surf('dielen', 0x4a3524);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const ed0 = g => g.s * 0.37;
const KOHLE = surf('stoff', 0x1d1410), TAFEL = surf('block', 0x625f5a, { moos: 0.3 }), TAFEL_K = surf('putz', 0x3a3d44, { moos: 0 });
// Türblatt aus Bohlen: Fugen, Bänder mit Nagelköpfen, Ringgriff und Schlossblech auf beiden Seiten
function tuerblatt(k, w, h, sd, dark) {
  const n = Math.max(4, Math.round(w / 0.3)), bw = w / n, H = dark ? MAT.woodDark : MAT.wood, I = MAT.iron, b0 = 0.05; k.box(w - 0.02, h - 0.02, 0.07, MAT.woodDark, { x: w / 2, y: h / 2, tint: 0.35 });
  for (let i = 0; i < n; i++) k.box(bw - 0.014, h - 0.02 - 0.02 * hash(i, sd), 0.115 + 0.02 * hash(i, sd, 2), H, { x: bw * (i + 0.5), y: h / 2, seed: i + sd, tint: (dark ? 0.9 : 0.8) + 0.4 * hash(i, sd, 5) });
  const nagel = (x, y, z, s = 0.036) => { const d = z > 0 ? 1 : -1; k.box(s, s, 0.03, I, { x, y, z: z + d * 0.008, tint: 1.7 }); };
  for (const d of [1, -1]) { const z = d * 0.075;
    for (const y of h > 2.9 ? [0.42, h * 0.52, h - 0.42] : [0.42, h - 0.42]) { k.box(w * 0.86, 0.11, 0.022, I, { x: w * 0.43, y, z }); k.box(0.17, 0.17, 0.022, I, { x: w * 0.86, y, z }); k.box(0.07, 0.24, 0.05, I, { x: 0.035, y, z: z * 0.95 }); for (let i = 0; i < n; i++) nagel(bw * (i + 0.5), y, z + d * 0.01); }
    const gx = w * 0.88, gy = h * 0.4; k.box(0.18, 0.3, 0.02, I, { x: gx, y: gy, z, tint: 1.2 }); k.box(0.028, 0.06, 0.024, DUNKEL, { x: gx, y: gy - 0.08, z: z + d * 0.004 }); const m0 = k.m.clone(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.m.copy(m0).multiply(new THREE.Matrix4().makeRotationZ(a).setPosition(gx + Math.cos(a) * 0.075, gy + 0.03 + Math.sin(a) * 0.075, z + d * 0.035)); k.nm.setFromMatrix4(k.m); k.box(0.02, 0.066, 0.02, I, { tint: 1.6 }); } k.m.copy(m0); k.nm.setFromMatrix4(m0); }
}
// Fallgitter aus gekanteten Stäben mit Spitzen, Querbändern und Nieten
function gitter(k, w, h, sd) {
  const I = MAT.iron, n = Math.max(4, Math.round(w / 0.3)), m0 = k.m.clone(); for (let i = 0; i <= n; i++) { const x = 0.05 + (w - 0.1) * i / n; k.m.copy(m0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(x, 0, 0)); k.nm.setFromMatrix4(k.m); k.box(0.052, h - 0.2, 0.052, I, { y: h / 2 + 0.08, tint: 0.9 + 0.3 * hash(i, sd) }); k.box(0.004, 0.18, 0.004, I, { y: 0.09, topX: 0.034, topZ: 0.034 }); }
  k.m.copy(m0); k.nm.setFromMatrix4(m0); const q = Math.max(3, Math.round(h / 0.75)); for (let j = 0; j < q; j++) { const y = 0.34 + (h - 0.5) * j / (q - 1); for (const d of [1, -1]) { k.box(w, 0.085, 0.02, I, { x: w / 2, y, z: d * 0.042, tint: 1.05, seed: j }); for (let i = 0; i <= n; i++) k.box(0.034, 0.034, 0.02, I, { x: 0.05 + (w - 0.1) * i / n, y, z: d * 0.056, tint: 1.7 }); } }
}
// Schmales Fenster oder Schießscharte mit Steinrahmen; k steht auf der Wandfläche, +z zeigt nach außen
function fenster(k, st, licht, scharte = false) { const w = scharte ? 0.12 : 0.34, h = scharte ? 0.95 : 0.9; k.box(w + 0.02, h, 0.05, licht ? FENSTER : DUNKEL, { y: 0, z: 0.03, tint: licht ? 0.5 : 1 }); for (const s of [-1, 1]) k.box(0.16, h + 0.1, 0.24, st, { x: s * (w / 2 + 0.08), seed: s + h, tint: 1.05 }); k.box(w + 0.44, 0.18, 0.28, st, { y: h / 2 + 0.12, tint: 1.1 }); k.box(w + 0.44, 0.12, 0.32, st, { y: -h / 2 - 0.08, tint: 1 }); if (!scharte) { k.box(0.03, h, 0.03, MAT.iron, { z: 0.09 }); k.box(w, 0.03, 0.03, MAT.iron, { z: 0.09, y: 0.12 }); } }
// Kegeldach: Schindelreihen je Höhenring, damit sie nach oben nicht zusammenlaufen
function coneRoof({ radius = 1, height: h = 1 }, mat) { const k = new Kit(), m = Math.max(5, Math.round(h / 1.2)), p = []; for (let i = 0; i <= m; i++) { const t = i / m; p.push([Math.max(0.03, radius * (1 - t) * (1.02 - 0.18 * Math.sin(t * Math.PI))), -h / 2 + h * t]); } k.lathe(p, 36, mat, { ring: true }); k.lathe([[radius - 1.6, -h / 2 + 0.05], [radius, -h / 2]], 36, MAT.woodDark); return k.geometry(); }
// Gelände-Material: vier Bodenarten, zwei bis drei Texturzugriffe; Wege bekommen halb überwachsene Pflastersteine
function terrainMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); m.name = 'Gelände'; m.defines = { CC_DETAIL: Q.detail }; m.customProgramCacheKey = () => 'cc-terrain-' + Q.detail;
  m.userData.farben = { gras: new THREE.Color(0.070, 0.115, 0.040), weg: new THREE.Color(0.170, 0.135, 0.092), sand: new THREE.Color(0.30, 0.265, 0.19), fels: new THREE.Color(0.135, 0.13, 0.12) };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, SURF_U); for (const [k, c] of Object.entries(m.userData.farben)) sh.uniforms['c_' + k] = { value: c };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW; varying vec4 vK; varying vec3 vP;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvK = aW; vP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; varying vec4 vK; varying vec3 vP; uniform sampler2DArray tSurf; uniform sampler2D tGround; uniform vec4 uGround; uniform vec3 c_gras, c_weg, c_sand, c_fels;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 K = vK; vec3 tc; vec2 nx = vec2( 0.0 );
        #if CC_DETAIL > 0
          vec4 a = texture( tSurf, vec3( vP.xz * 0.27, 6.0 ) ), b = texture( tSurf, vec3( vP.zx * 0.037 + 0.3, 7.0 ) ), p = texture( tSurf, vec3( vP.xz * 0.25, 2.0 ) ); float La = a.r * a.r * 1.8, Lb = b.r * b.r * 1.8, Lp = p.r * p.r * 1.8;
          K += ( La - 1.0 ) * vec4( 0.28, -0.14, -0.10, 0.0 ) * step( 0.02, vK ) + ( Lb - 1.0 ) * vec4( 0.25, -0.2, 0.0, 0.0 ) * step( 0.02, vK ); K = max( K, 0.0 ); K = K * K * K; K /= dot( K, vec4( 1.0 ) ) + 1e-4;
          float stein = K.y * smoothstep( 0.62, 0.9, vK.y + ( Lb - 1.0 ) * 0.9 ) * smoothstep( 0.62, 0.95, Lp + ( La - 1.0 ) * 0.5 );
          tc = c_gras * mix( vec3( 0.72, 0.86, 0.9 ), vec3( 1.35, 1.12, 0.8 ), Lb * 0.5 ) * K.x + c_weg * K.y + c_sand * K.z + c_fels * K.w; tc *= mix( 1.0, La, 0.85 ) * ( 0.6 + 0.4 * Lb ); tc = mix( tc, vec3( 0.19, 0.185, 0.18 ) * Lp, stein );
          nx = mix( ( a.ba * 2.0 - 1.0 ) * 0.9, p.ba * 2.0 - 1.0, stein );
        #else
          K = K * K; K /= dot( K, vec4( 1.0 ) ) + 1e-4; tc = c_gras * K.x + c_weg * K.y + c_sand * K.z + c_fels * K.w;
        #endif
        tc *= 1.0 - 0.7 * texture2D( tGround, ( vP.xz - uGround.xy ) * uGround.zw ).r; diffuseColor.rgb = tc;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize( normal + ( viewMatrix * vec4( nx.x, 0.0, nx.y, 0.0 ) ).xyz );'); };
  return m;
}

// Große Netze in Stücke von höchstens STUECK Dreiecken teilen, immer quer zur längsten Seite. Die Ecken bleiben gemeinsam auf der Grafikkarte, nur die Reihenfolge ist eigen:
// so fällt weg, was hinter dem Rücken oder hinter einer Mauer liegt. n = Zahl der Indizes, die Schatten werfen (sie stehen vorn, auch in jedem Stück). Liefert [[Geometrie, n], …]
const STUECK = 9000;
function stuecke(g, n) {
  const I = g.index.array, P = g.attributes.position.array, z = I.length / 3; if (z <= STUECK) return [[g, n]]; const M = new Float32Array(z * 3), L = [];
  for (let t = 0; t < z; t++) for (let k = 0; k < 3; k++) M[t * 3 + k] = (P[I[t * 3] * 3 + k] + P[I[t * 3 + 1] * 3 + k] + P[I[t * 3 + 2] * 3 + k]) / 3;
  const teile = T => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of T) for (let k = 0; k < 3; k++) { const v = M[t * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    if (T.length > STUECK) { const a = [0, 1, 2].sort((p, q) => hi[q] - lo[q] - hi[p] + lo[p])[0], s = Float32Array.from(T, t => M[t * 3 + a]).sort(), m = s[s.length >> 1], u = T.filter(t => M[t * 3 + a] < m), o = T.filter(t => M[t * 3 + a] >= m); if (u.length && o.length) { teile(u); teile(o); return; } }
    T.sort((p, q) => p - q); const J = new I.constructor(T.length * 3), b = new THREE.Box3(), v = V3(0, 0, 0), h = new THREE.BufferGeometry(); let c = 0, w = 0; for (const t of T) { if (t * 3 < n) c += 3; for (let k = 0; k < 3; k++) { const i = I[t * 3 + k]; J[w++] = i; b.expandByPoint(v.fromArray(P, i * 3)); } }
    for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new THREE.BufferAttribute(J, 1)); h.boundingBox = b; h.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); L.push([h, c]); };
  teile(Uint32Array.from({ length: z }, (_, t) => t)); return L;
}

// Safari kann kein WebP schreiben und liefert PNG, je Zettel bis zu 3 MB Text. Dann liegt das Bild als Datei im Speicher des Browsers statt im Dokument
const bildUrl = c => { const u = c.toDataURL('image/webp', 0.94); if (u.startsWith('data:image/webp')) return u; const b = atob(u.slice(u.indexOf(',') + 1)), n = b.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = b.charCodeAt(i); return URL.createObjectURL(new Blob([a], { type: 'image/png' })); };
export class Engine {
  constructor(scene) {
    this.scene = scene; this.colliders = []; this.solids = []; this.interactables = []; this.anims = [];
    this.doors = {}; this.chests = {}; this.effects = {}; this.merlons = new Map(); this.lights = []; this.docMeshes = {};
    this.flames = []; this.lightSpecs = []; this.surfaces = []; this.holes = []; this.terrain = null; this.placed = []; this.wallBoxes = []; this.timeUniforms = []; this.pebbles = []; this.treeSpots = []; this.staticMeshes = []; this.shadowDirty = 3;
    this.wallSpecs = []; this.ceils = []; this.floors = []; this.pillars = []; this.doorSpecs = []; this.bakeList = []; this.obst = []; this.useFlameShader = false; this.sicht = createSicht(this, scene);
  }
  // ---------------- Höhenmodell: Gelände + begehbare Flächen (Böden, Treppen) ----------------
  gy(x, z) { return this.terrain ? this.terrain(x, z) : 0; }
  surface(x0, z0, x1, z1, h) { this.surfaces.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), h }); }
  // Höchste Fläche unter (x, z), die von Höhe y aus erreichbar ist (Stufe bis 0.62 m)
  floorAt(x, z, y) {
    const lim = y + 0.62; let best = -Infinity;
    if (this.terrain && !this.holes.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3])) { const h = this.terrain(x, z); if (h <= lim) best = h; }
    for (const s of this.surfaces) { if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue; const h = typeof s.h === 'function' ? s.h(x, z, lim) : s.h; if (h <= lim && h > best) best = h; }
    return best;
  }
  // Gelände: weiche Normalen, Bodenarten (Gras, Weg, Sand, Fels) als Gewichte je Eckpunkt, im Shader mit natürlicher Kante gemischt. Verweis: E.terrainMesh
  buildTerrain({ x0, z0, x1, z1, step = 1, fn, holes = [], skip = [], color }) {
    this.terrain = fn; this.holes = holes; const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), W = nx + 1, n = W * (nz + 1);
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), w = new Uint8Array(n * 4), h2 = 2 * nx + 1, S = new Uint8Array(h2 * (2 * nz + 1)), c = new THREE.Color();
    // Bodenart auf einem doppelt feinen Raster bestimmen (0 Gras, 1 Weg, 2 Sand, 3 Fels) und auf die Eckpunkte mitteln
    for (let j = 0; j <= 2 * nz; j++) for (let i = 0; i < h2; i++) { const x = x0 + i * step / 2, z = z0 + j * step / 2, y = fn(x, z), sl = Math.max(Math.abs(fn(x + step, z) - y), Math.abs(fn(x, z + step) - y)) / step; color(c, x, z, y, sl); S[j * h2 + i] = c.g > c.r ? 0 : c.b > c.r * 0.84 ? 3 : c.g > c.r * 0.875 ? 2 : 1; }
    const v = new THREE.Vector3();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = j * W + i, x = x0 + i * step, z = z0 + j * step, y = fn(x, z); pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
      v.set(fn(x - 0.5, z) - fn(x + 0.5, z), 1, fn(x, z - 0.5) - fn(x, z + 0.5)).normalize(); nor[k * 4] = v.x * 127; nor[k * 4 + 1] = v.y * 127; nor[k * 4 + 2] = v.z * 127;
      const a = [0, 0, 0, 0]; let sum = 0; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const ii = 2 * i + p, jj = 2 * j + q; if (ii < 0 || jj < 0 || ii >= h2 || jj > 2 * nz) continue; const g = 1 / (1 + p * p + q * q); a[S[jj * h2 + ii]] += g; sum += g; } for (let q = 0; q < 4; q++) w[k * 4 + q] = Math.round(255 * a[q] / sum); }
    const idx = [], out = (rs, x, z) => rs.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const mx = x0 + (i + 0.5) * step, mz = z0 + (j + 0.5) * step; if (out(holes, mx, mz) || out(skip, mx, mz)) continue; const a = j * W + i, b = a + 1, d = a + W, e = d + 1; if ((i + j) % 2) idx.push(a, d, b, b, d, e); else idx.push(a, d, e, a, e, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aW', new THREE.BufferAttribute(w, 4, true)); g.setIndex(idx);
    const m = new THREE.Mesh(g, terrainMaterial()); m.receiveShadow = true; m.name = 'Gelände'; this.terrainMesh = this.add(m); return m;
  }
  // Begehbare Treppe: entlang axis von a0 (Höhe h0) nach a1 (Höhe h1), quer von b0 bis b1
  stairs({ axis = 'z', a0, a1, b0, b1, h0, h1, mat = MAT.stone2, solid = false, base }) {
    const n = Math.max(2, Math.round(Math.abs(h1 - h0) / 0.26)), da = (a1 - a0) / n, lo = Math.min(h0, h1);
    for (let i = 0; i < n; i++) {
      const top = h0 + ((h1 - h0) * (h1 > h0 ? i + 1 : i)) / n - 0.015, bot = base ?? (solid ? lo : top - 0.6), ac = a0 + da * (i + 0.5), hh = top - bot;
      if (hh < 0.05) continue;
      if (axis === 'z') this.box(b1 - b0, hh, Math.abs(da) + 0.02, (b0 + b1) / 2, bot + hh / 2, ac, mat, { static: true }); else this.box(Math.abs(da) + 0.02, hh, b1 - b0, ac, bot + hh / 2, (b0 + b1) / 2, mat, { static: true });
    }
    const f = (x, z) => { const t = Math.max(0, Math.min(1, ((axis === 'z' ? z : x) - a0) / (a1 - a0))); return h0 + (h1 - h0) * t; };
    if (axis === 'z') this.surface(b0, a0, b1, a1, f); else this.surface(a0, b0, a1, b1, f);
    if (solid) { // unter der Treppe ist massiv: seitlich nicht „hindurch“ laufen
      const segs = Math.ceil(Math.abs(a1 - a0) / 1.2);
      for (let i = 0; i < segs; i++) { const s = a0 + ((a1 - a0) * i) / segs, e = a0 + ((a1 - a0) * (i + 1)) / segs, hLow = Math.min(h0 + ((h1 - h0) * i) / segs, h0 + ((h1 - h0) * (i + 1)) / segs) - 0.35; if (hLow - lo < 0.3) continue;
        if (axis === 'z') this.collider(b0, s, b1, e, lo, hLow); else this.collider(s, b0, e, b1, lo, hLow); }
    }
  }
  // ---------------- Runde Bauteile (Turm): Ringmauer, Wendeltreppe, Ringböden ----------------
  // Polar: a = 0 zeigt nach Süden (+z), a = π/2 nach Osten (+x)
  ringCollider(cx, cz, rIn, rOut, y0, y1, gaps = []) { const c = { ring: true, cx, cz, rIn, rOut, y0, y1, gaps, on: true }; this.colliders.push(c); return c; }
  brickMat() { return (this._brick ||= surf('quader', 0x86827a)); }
  // Quader mit durchlaufender Mauertextur. In Ringmauern sind die Segmente innen schmaler als außen: a und i = [Anfang, Länge] der Textur auf beiden Seiten, dann läuft sie an jeder Kante durch
  brickBox(w, h, d, x, y, z, ry = 0, a = [0, w], i = a) {
    const k = new Kit(), X = w / 2, Y = h / 2, Z = d / 2, m = this.brickMat(), q = (pts, uv) => k.face(pts, uv, m), v0 = y - Y, v1 = y + Y;
    q([[-X, -Y, Z], [X, -Y, Z], [X, Y, Z], [-X, Y, Z]], [[a[0], v0], [a[0] + a[1], v0], [a[0] + a[1], v1], [a[0], v1]]); q([[X, -Y, -Z], [-X, -Y, -Z], [-X, Y, -Z], [X, Y, -Z]], [[i[0] + i[1], v0], [i[0], v0], [i[0], v1], [i[0] + i[1], v1]]);
    q([[X, -Y, Z], [X, -Y, -Z], [X, Y, -Z], [X, Y, Z]], [[0, v0], [d, v0], [d, v1], [0, v1]]); q([[-X, -Y, -Z], [-X, -Y, Z], [-X, Y, Z], [-X, Y, -Z]], [[0, v0], [d, v0], [d, v1], [0, v1]]);
    q([[-X, Y, Z], [X, Y, Z], [X, Y, -Z], [-X, Y, -Z]], [[0, 0], [w, 0], [w, d], [0, d]]); q([[-X, -Y, -Z], [X, -Y, -Z], [X, -Y, Z], [-X, -Y, Z]], [[0, 0], [w, 0], [w, d], [0, d]]);
    const o = this.mesh(k.geometry(), BAKED, x, y, z, { ry }); this.solids.push(o); this.staticMeshes.push(o); return o;
  }
  // Ringmauer aus n flachen Segmenten; skip = [{ a, half, h }] lässt Türöffnungen (darüber Sturz)
  roundWall(cx, cz, r, t, y0, h, { n = 24, skip = [], merlons = false } = {}) {
    const w = 2 * (r + t / 2) * Math.tan(Math.PI / n) + 0.001, arc = Math.round(TAU * r / 4) * 4 / n, big = r > 8;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2, px = cx + Math.sin(a) * r, pz = cz + Math.cos(a) * r;
      const g = skip.find(k => Math.abs(((a - k.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < k.half);
      const yb = g ? g.h : 0; if (h - yb > 0.05) { const l = arc * (r + t / 2) / (r - t / 2); this.brickBox(w, h - yb, t, px, y0 + yb + (h - yb) / 2, pz, a, [i * arc, arc], [(i + 0.5) * arc - l / 2, l]); }
      if (merlons && i % 2 === 0) this.box(w * 0.7, 0.9, t * 0.7, px, y0 + h + 0.45, pz, MAT.merlon, { ry: a, static: true });
    }
    if (!big) return; // große Rundtürme außen gliedern: Sockel, Gurtgesims, Kragsteine, Fenster
    const k = new Kit(), R = (r + t / 2) / Math.cos(Math.PI / n), st = mono(MAT.stone2), s0 = skip[0], a0 = s0 ? s0.a + s0.half + 0.05 : 0, sw = s0 ? TAU - 2 * s0.half - 0.1 : TAU;
    k.ground = y0; k.at(cx, y0, cz); k.lathe([[R + 0.12, -0.3], [R + 0.12, 0.55], [R, 0.72]], 56, MAT.stoneDark, { a0, sweep: sw });
    for (const y of [h * 0.52, h - 1.5]) k.lathe([[R - 0.02, y], [R + 0.16, y + 0.12], [R + 0.16, y + 0.3], [R - 0.02, y + 0.36]], 56, st, { ring: true });
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; k.at(cx + Math.sin(a) * R, y0 + h - 1.8, cz + Math.cos(a) * R, 0, a); k.box(0.3, 0.42, 0.44, st, { seed: i, tint: 0.85 + 0.3 * hash(i, 4) }); k.box(0.3, 0.2, 0.3, st, { y: -0.3, z: -0.05, seed: i + 50, tint: 0.8 }); }
    for (const [a, y, on] of [[1.9, 3.6, 1], [2.9, 5.4, 0], [4.3, 4.2, 1], [0.95, 6.2, 1], [5.5, 6.6, 0], [2.2, 11.6, 1], [3.5, 11.9, 1], [4.6, 11.4, 1], [0.75, 11.8, 1], [5.6, 11.8, 1], [0, 11.7, 1]]) { k.at(cx + Math.sin(a) * R, y0 + y, cz + Math.cos(a) * R, 0, a); fenster(k, st, on); }
    this.kit(k);
  }
  // Wendeltreppe um eine Mittelsäule: Start bei Winkel a0, dreht in Richtung wachsender Winkel, Höhe H über sweep (rad)
  spiral(cx, cz, { rIn = 1, rOut = 3.9, a0 = 0, sweep = Math.PI * 3, H = 9, y0 = 0, mat = MAT.stone2 } = {}) {
    const n = Math.round(H / 0.2), da = sweep / n, rm = (rIn + rOut) / 2;
    for (let i = 0; i < n; i++) { const a = a0 + da * (i + 0.5), top = y0 + (H * (i + 1)) / n; const sx = cx + Math.sin(a) * rm, sz = cz + Math.cos(a) * rm; this.box(da * rOut * 1.08, 0.5, rOut - rIn, sx, top - 0.27, sz, MAT.stone2, { ry: a, static: true }); this.box(da * rOut * 1.1, 0.07, rOut - rIn + 0.04, sx, top - 0.02, sz, i % 2 ? MAT.stoneDark : MAT.stone2, { ry: a, static: true, cast: false }); }
    this.mesh(new THREE.CylinderGeometry(rIn, rIn * 1.05, H + 1.3, 10), MAT.stoneDark, cx, y0 + (H + 1.3) / 2, cz); this.colliderC(cx, cz, rIn, y0, y0 + H + 1.3);
    const TAU = Math.PI * 2;
    this.surface(cx - rOut, cz - rOut, cx + rOut, cz + rOut, (x, z, lim) => {
      const dx = x - cx, dz = z - cz, r = Math.hypot(dx, dz); if (r < rIn - 0.1 || r > rOut + 0.15) return -Infinity;
      const rel = (((Math.atan2(dx, dz) - a0) % TAU) + TAU) % TAU; let best = -Infinity;
      for (let k = 0; k <= Math.ceil(sweep / TAU); k++) { const t = rel + TAU * k; if (t > sweep + 0.04) break; const h = y0 + (H * Math.min(t, sweep)) / sweep; if (h <= lim && h > best) best = h; }
      return best;
    });
    // unten ist die Treppe massiv: nicht seitlich „hindurch“ laufen
    for (let t = 0.6; (H * t) / sweep < 2.5; t += 0.36) this.colliderC(cx + Math.sin(a0 + t) * rm, cz + Math.cos(a0 + t) * rm, (rOut - rIn) * 0.5, y0, y0 + (H * t) / sweep - 0.4);
  }
  // Ringförmiger Boden (optional nur ein Sektor a1…a2), begehbar
  ringFloor(cx, cz, rIn, rOut, y, mat, { a1 = 0, a2 = Math.PI * 2, walk = true } = {}) {
    const full = a2 - a1 >= TAU - 1e-6; if (!mat.isSurf) mat = mat.color.r > mat.color.b * 2 ? HOLZROT : MAT.crypt; const wood = mat.art === 'dielen', k = new Kit(), n = full ? 48 : Math.ceil(24 * (a2 - a1) / Math.PI);
    const P = (a, r, yy) => [Math.sin(a) * r, yy, Math.cos(a) * r], uv = p => [p[0], p[2]], th = wood ? 0.16 : 0.3; k.at(cx, y, cz); k.ground = walk || y < 1 ? y : y - 6;
    for (let i = 0; i < n; i++) { const a = a1 + (a2 - a1) * i / n, b = a1 + (a2 - a1) * (i + 1) / n, top = rIn > 0 ? [P(a, rIn, 0), P(a, rOut, 0), P(b, rOut, 0), P(b, rIn, 0)] : [P(a, rOut, 0), P(b, rOut, 0), [0, 0, 0]]; k.face(top, top.map(uv), mat); const bot = top.map(p => [p[0], -th, p[2]]).reverse(); k.face(bot, bot.map(uv), mat, 0.8);
      if (rIn > 0) { const e = [P(b, rIn, -th), P(a, rIn, -th), P(a, rIn, 0), P(b, rIn, 0)], l = (b - a) * rIn; k.face(e, [[0, 0], [l, 0], [l, th], [0, th]], mat); } }
    if (!full) for (const [a, d] of [[a1, 1], [a2, -1]]) { const e = [P(a, rOut, -th), P(a, rIn, -th), P(a, rIn, 0), P(a, rOut, 0)]; if (d < 0) { e.reverse(); } k.face(e, [[0, 0], [rOut - rIn, 0], [rOut - rIn, th], [0, th]], mat); }
    if (y > 2 && full) { // Balkenlage darunter
      const u = MAT.woodDark, y1 = -th, h = 0.24; for (let x = -Math.floor(rOut / 1.25) * 1.25; x < rOut; x += 1.25) { const R = Math.sqrt(Math.max(0, rOut * rOut - x * x)), r = Math.abs(x) < rIn ? Math.sqrt(rIn * rIn - x * x) : 0; for (const [s, e] of r ? [[-R, -r], [r, R]] : [[-R, R]]) if (e - s > 0.5) k.box(0.18, h, e - s, u, { x, y: y1 - h / 2 + 0.01, z: (s + e) / 2, seed: x, tint: 0.85 + 0.3 * hash(x, s) }); }
      if (rIn > 1) k.lathe([[rIn, y1], [rIn, y1 - 0.34], [rIn + 0.22, y1 - 0.34], [rIn + 0.22, y1]].reverse(), 32, u, { ring: true });
      k.lathe([[rOut - 0.55, y1], [rOut - 0.55, y1 - 0.3], [rOut, y1 - 0.5]].reverse(), 48, u, { ring: true }); }
    const m = this.kit(k, { cast: y > 2 });
    if (walk) this.surface(cx - rOut, cz - rOut, cx + rOut, cz + rOut, (x, z) => { const dx = x - cx, dz = z - cz, r = Math.hypot(dx, dz); if (r < rIn || r > rOut) return -Infinity; if (full) return y; const rel = (((Math.atan2(dx, dz) - a1) % TAU) + TAU) % TAU; return rel <= a2 - a1 ? y : -Infinity; });
    return m;
  }
  // Fackel an einer runden Wand (zeigt zur Mitte)
  torchAt(cx, cz, r, a, y, o) { return this.torch(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r, a + Math.PI, o); }
  // Lichtquelle anmelden (die nächsten Quellen bekommen in main.js echte Lichter aus einem festen Pool)
  light(spec) { this.lightSpecs.push(spec); return spec; }
  portalMat(color = 0x7fd8ff) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vUv; uniform float uTime; uniform vec3 uColor;
        void main(){ vec2 p = vUv - 0.5; float r = length(p), a = atan(p.y, p.x);
          float n = (sin(a * 3.0 + uTime * 1.3 + r * 14.0) * 0.5 + 0.5) * (sin(r * 26.0 - uTime * 3.5) * 0.5 + 0.5);
          float w = sin(vUv.y * 40.0 + uTime * 2.0 + sin(vUv.x * 9.0 + uTime) * 2.0) * 0.5 + 0.5;
          float edge = smoothstep(0.5, 0.42, abs(p.x)) * smoothstep(0.5, 0.44, abs(p.y));
          float al = (0.10 + 0.32 * n + 0.10 * w) * edge;
          gl_FragColor = vec4(uColor * (0.45 + 1.0 * n), al); }` });
    this.timeUniforms.push(m.uniforms.uTime); return m;
  }
  add(o) { this.scene.add(o); return o; }
  collider(x0, z0, x1, z1, y0 = -100, y1 = 100) { const c = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1, on: true }; this.colliders.push(c); return c; }
  colliderC(cx, cz, r, y0 = -100, y1 = 100) { const c = { cx, cz, r, y0, y1, on: true, circle: true }; this.colliders.push(c); return c; }
  // Gehört der Zettel zur heutigen Auswahl? (api.dran kommt aus main.js)
  dran(id) { return !this.api.dran || this.api.dran(id); }
  // Durchsuchbarer Gegenstand: Ziel ist er nur, wenn heute ein Zettel darin steckt (handle.doc)
  searchable(obj, label, handle = {}) {
    this.interact(obj, { label: () => (handle.doc && this.dran(handle.doc) ? `${label} öffnen` : null), use: () => { handle.found = true; this.api.showDoc(handle.doc); } }); return handle;
  }
  // Welt-Dinge, die mit einem Schritt gehen: fn(offen, sofort) kommt beim Start und bei jeder Änderung. offen: Alles, was vor dem Schloss id kommt, ist gelöst (oder das Schloss gehört heute nicht dazu)
  onDran(id, fn) { const d = (this.dranFn ||= {}), s = (this.dranStand ||= {}); (d[id] ||= []).push(fn); if (id in s) fn(s[id], true); }
  meldeDran(id, offen, sofort) { (this.dranStand ||= {})[id] = offen; for (const f of (this.dranFn || {})[id] || []) f(offen, sofort); }
  // Anvisierbar machen. data: { label, use, schritt?: 'schloss', teil?: 'id', immer? } schritt: nur Ziel, solange dieses Schloss dran ist (main.js, darfZiel)
  interact(obj, data) { obj.traverse(o => { if (o.isMesh) { o.userData.interact = data; this.interactables.push(o); } }); }
  hitPlane(w, h) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), (this._hitM ||= new THREE.MeshBasicMaterial({ visible: false }))); } // unsichtbar, aber anvisierbar
  onSolve(id, fn) { (this.effects[id] ||= []).push(fn); }
  applySolve(id, instant) { (this.effects[id] || []).forEach(f => f(instant)); this.shadowDirty = 3; }

  // Modell-Kopie platzieren (gibt null zurück, wenn das Modell nicht geladen ist)
  model(key, { x = 0, y = 0, z = 0, ry = 0, s = 1, sx, sy, sz, parent } = {}) {
    const src = MODELS[key]; if (!src) { if (this._dressed) console.warn('Modell kommt zu spät, die Vorlagen sind nach dem Verschmelzen weg:', key); return null; }
    const m = src.clone(true); m.position.set(x, y, z); m.rotation.y = ry; m.scale.set(sx ?? s, sy ?? s, sz ?? s);
    (parent || this.scene).add(m); this.placed.push({ key, obj: m });
    const fl = src.userData.flames; if (fl && fl.length) { m.updateWorldMatrix(true, false); for (const f of fl) { const p = V3(f.x, f.y, f.z).applyMatrix4(m.matrixWorld); this.flame(p.x, p.y, p.z, Math.max(0.12, f.h * (sy ?? s)) / 0.42, m); } }
    return m;
  }
  // Flamme anmelden: (x, y, z) = Fußpunkt in Weltkoordinaten, s = 1 entspricht 42 cm Höhe, ohne color brennt es feuerfarben. fx.js zeichnet alle Einträge instanziert; bis dahin steht ein einfacher Kegel da.
  flame(x, y, z, s = 1, owner = null, color) { const f = { x, y, z, s, owner, color, p: rnd() * 10 }; if (!this.useFlameShader) { f.m = new THREE.Mesh((this._flameGeo ||= new THREE.ConeGeometry(0.11, 0.36, 5).translate(0, 0.18, 0)), MAT.flame); f.m.position.set(x, y, z); f.k = s * 1.17; f.m.scale.setScalar(f.k); this.scene.add(f.m); } this.flames.push(f); return f; }
  // Bauteilsammlung als unbewegtes Netz in die Szene stellen
  kit(k, { cast = true, solid = false, parent } = {}) { if (!k.count) return null; const m = new THREE.Mesh(k.geometry(), BAKED); m.castShadow = cast; m.receiveShadow = true; m.userData.kit = true; (parent || this.scene).add(m); if (!parent) this.staticMeshes.push(m); if (solid) this.solids.push(m); return m; }
  mesh(geo, mat, x, y, z, { cast = true, receive = true, ry = 0, parent } = {}) {
    if (mat && mat.isSurf && !geo.attributes.aS) { geo = geo.type === 'ConeGeometry' && mat.art === 'schiefer' ? coneRoof(geo.parameters, mat) : surfGeometry(geo, mat, { seed: hash(x, z) * 3, grain: /Cylinder|Cone/.test(geo.type) && mat.art === 'dielen' ? V3(0, 1, 0) : null }); mat = BAKED; }
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = cast; m.receiveShadow = receive;
    (parent || this.scene).add(m); return m;
  }
  box(w, h, d, x, y, z, mat, o = {}) {
    if (mat === MAT.sand) y += 0.02; // Strand liegt sonst genau in der Geländefläche und flimmert
    let geo; if (o.invisible || !mat.isSurf) geo = new THREE.BoxGeometry(w, h, d); else { const dim = [w, h, d].sort((a, b) => b - a); geo = new Kit().box(w, h, d, dim[1] < 0.75 || dim[0] < 1.3 ? mono(mat) : mat, { seed: hash(x, y, z) * 50 }).geometry(); }
    const m = this.mesh(geo, o.invisible ? INVIS : mat.isSurf ? BAKED : mat, x, y, z, o); if (o.invisible) { m.castShadow = false; m.receiveShadow = false; } else if (o.static) this.staticMeshes.push(m);
    if (o.collide) { const sw = o.ry && Math.abs(Math.sin(o.ry)) > 0.5 ? d : w, sd = o.ry && Math.abs(Math.sin(o.ry)) > 0.5 ? w : d; m.userData.col = this.collider(x - sw / 2, z - sd / 2, x + sw / 2, z + sd / 2, y - h / 2, y + h / 2); this.solids.push(m); }
    return m;
  }
  // Boden: Pflaster im Freien, Steinplatten innen. Die Schattierung an Wänden und Möbeln kommt aus der Bodenschatten-Karte
  floor(x0, z0, x1, z1, y, mat, t = 0.3) {
    this.floors.push({ x0, z0, x1, z1, y }); const k = new Kit(), X = (x1 - x0) / 2, Z = (z1 - z0) / 2, c = [(x0 + x1) / 2, (z0 + z1) / 2]; k.at(c[0], y, c[1]); k.ground = y;
    k.face([[-X, 0, Z], [X, 0, Z], [X, 0, -Z], [-X, 0, -Z]], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], mat); k.box(2 * X, t, 2 * Z, mat, { y: -t / 2, skip: 'Yy' }); return this.kit(k, { cast: false });
  }
  // Decke: style 'kreuz' (Kreuzrippengewölbe, Vorgabe für gemauerte Räume), 'balken' (Balkendecke) oder 'glatt'
  ceiling(x0, z0, x1, z1, y, mat = MAT.stoneDark, t = 0.5, { style } = {}) {
    const m = this.box(x1 - x0, t, z1 - z0, (x0 + x1) / 2, y + t / 2, (z0 + z1) / 2, mat, { static: true }); this.solids.push(m);
    this.ceils.push({ x0, z0, x1, z1, y, mat, style: style || (mat.isSurf && mat.art !== 'fels' && Math.min(x1 - x0, z1 - z0) >= 5 ? 'kreuz' : 'glatt') }); return m;
  }

  mauerstein(k, { horiz, mid, t, my, mat, u0, tint, fuss }, s, e, lo, up) { // ein Quader einer Mauer, Flächen mit durchlaufenden Fugen
    const a = s - mid, b = e - mid, T = t / 2, [x0, x1, z0, z1] = horiz ? [a, b, -T, T] : [-T, T, a, b], l = lo - my, o = up - my, ux = horiz ? [s + u0, e + u0] : [0, t], uz = horiz ? [0, t] : [s + u0, e + u0], f = (p, a, b, v0 = lo, v1 = up) => k.face(p, [[a, v0], [b, v0], [b, v1], [a, v1]], mat, tint);
    f([[x0, l, z1], [x1, l, z1], [x1, o, z1], [x0, o, z1]], ux[0], ux[1]); f([[x1, l, z0], [x0, l, z0], [x0, o, z0], [x1, o, z0]], ux[1], ux[0]);
    f([[x1, l, z1], [x1, l, z0], [x1, o, z0], [x1, o, z1]], uz[1], uz[0]); f([[x0, l, z0], [x0, l, z1], [x0, o, z1], [x0, o, z0]], uz[0], uz[1]);
    f([[x0, o, z1], [x1, o, z1], [x1, o, z0], [x0, o, z0]], ux[0], ux[1], 0, z1 - z0); if (fuss) f([[x0, l, z0], [x1, l, z0], [x1, l, z1], [x0, l, z1]], ux[0], ux[1], 0, z1 - z0);
  }
  // Stumpfe Ecken: endet eine Mauer im Körper einer Quermauer, hört sie an deren Vorderseite auf (an Hausecken weicht die Mauer in z-Richtung), und wo zwei Mauern derselben Flucht
  // ineinanderstecken, beginnt die spätere am Ende der früheren. Sonst lägen Außenflächen aufeinander und flimmerten. Nur das Sichtbare, die Körper bleiben
  mauerEcken() {
    const W = this.wallBoxes.map(m => m.userData.mauer && Object.assign(m.userData.mauer, { m, L: [[m.userData.mauer.s, m.userData.mauer.e, m.userData.mauer.lo, m.userData.mauer.up]] })).filter(Boolean), e0 = 1e-3, da = (q, h) => q.L.find(l => l[2] < h && l[3] > h);
    const kuerze = (w, andere, grenze) => { // grenze(q, z, ende, h): neue Lage des Endes oder null
      const Q = andere.filter(q => q !== w && q.up > w.lo + e0 && q.lo < w.up - e0 && [w.s, w.e].some((z, k) => grenze(q, z, k, null) !== null)); if (!Q.length) return; const neu = [];
      for (const [s0, z0, lo, up] of w.L) { const H = [...new Set([lo, up, ...Q.flatMap(q => q.L.flatMap(l => [l[2], l[3]]))].filter(v => v >= lo && v <= up))].sort((p, q) => p - q);
        for (let i = 1; i < H.length; i++) { if (H[i] - H[i - 1] < e0) continue; const h = (H[i] + H[i - 1]) / 2; let s = s0, z = z0; for (const q of Q) { const a = Math.abs(w.s - w.a0) < e0 ? grenze(q, w.s, 0, h) : null, b = Math.abs(w.e - w.a1) < e0 ? grenze(q, w.e, 1, h) : null; if (a !== null) s = Math.max(s, a); if (b !== null) z = Math.min(z, b); } if (z - s > 0.01) neu.push([s, z, H[i - 1], H[i]]); } }
      if (neu.length) { w.L = neu; w.anders = true; } };
    const quer = w => (q, z, k, h) => { if (z < q.c - q.t / 2 - e0 || z > q.c + q.t / 2 + e0) return null; const l = h === null ? q.L[0] : da(q, h); return l && l[0] < w.c - w.t / 2 + e0 && l[1] > w.c + w.t / 2 - e0 ? (k ? q.c - q.t / 2 : q.c + q.t / 2) : null; };
    const flucht = w => (q, z, k, h) => { if (Math.abs(q.c - w.c) > e0 || Math.abs(q.t - w.t) > e0) return null; const l = h === null ? q.L[0] : da(q, h); return l && z > l[0] + e0 && z < l[1] - e0 ? (k ? l[0] : l[1]) : null; };
    const X = W.filter(w => w.horiz), Z = W.filter(w => !w.horiz); for (const w of Z) kuerze(w, X, quer(w)); for (const w of X) kuerze(w, Z, quer(w)); for (const G of [X, Z]) G.forEach((w, i) => kuerze(w, G.slice(0, i), flucht(w)));
    for (const w of W) if (w.anders) { const p = w.m.geometry.parameters; w.m.geometry.dispose(); w.m.geometry = w.bau(w.L); w.m.geometry.parameters = p; } for (const w of W) { delete w.m; delete w.bau; delete w.L; }
  }

  // Achsenparallele Wand mit Öffnungen. gaps: [{c, w, h}] (c = Mitte entlang der Wand), stein: Material der Gewände, wenn die Wand verputzt ist. Zierrat (Sockel, Gesims, Eckquader, Gewände, Pfeiler, Zinnen) entsteht in dress()
  wall(x0, z0, x1, z1, o = {}) {
    const { h = 6, y = 0, t = 1, gaps = [], merlons = false } = o; const mat = o.mat || STONES[Math.floor(rnd() * 3)];
    const horiz = Math.abs(z1 - z0) < 1e-6; let a0 = horiz ? Math.min(x0, x1) : Math.min(z0, z1), a1 = horiz ? Math.max(x0, x1) : Math.max(z0, z1); const c = horiz ? z0 : x0;
    if (horiz) { a0 -= t / 2; a1 += t / 2; }
    const hs = k => { const v = Math.sin(x0 * 12.9898 + z0 * 78.233 + x1 * 37.719 + z1 * 11.13 + k * 5.17) * 43758.5453; return v - Math.floor(v); }, u0 = hs(6) * 4;
    const ku = [u0, 0.94 + 0.12 * hs(8)], seg = (s, e, yb, yt) => {
      if (e - s < 0.01 || yt - yb < 0.01) return; const len = e - s, mid = (s + e) / 2, hh = yt - yb, X = (horiz ? len : t) / 2, Z = (horiz ? t : len) / 2, lo = y + yb, up = y + yt, px = horiz ? mid : c, pz = horiz ? c : mid;
      const bau = L => { const k = new Kit(); k.ground = y; for (const [p, q, l, o] of L) this.mauerstein(k, { horiz, mid, t, my: lo + hh / 2, mat, u0: ku[0], tint: mat.art === 'fels' ? 1 : ku[1], fuss: l > y + 1e-4 }, p, q, l, o); return k.geometry(); };
      const m = this.mesh(bau([[s, e, lo, up]]), BAKED, px, lo + hh / 2, pz); m.geometry.parameters = { width: 2 * X, height: hh, depth: 2 * Z }; m.userData.col = this.collider(px - X, pz - Z, px + X, pz + Z, lo, up); m.userData.mauer = { horiz, c, t, s, e, lo, up, a0, a1, bau }; this.solids.push(m); this.staticMeshes.push(m); this.wallBoxes.push(m);
    };
    let cur = a0; const gs = gaps.map(g => ({ s: g.c - g.w / 2, e: g.c + g.w / 2, h: g.h ?? 3.2 })).sort((p, q) => p.s - q.s);
    for (const g of gs) { seg(cur, g.s, 0, h); seg(g.s, g.e, g.h, h); cur = g.e; }
    seg(cur, a1, 0, h); this.wallSpecs.push({ horiz, c, a0, a1, t, y, h, gs, mat, merlons, hs, stein: o.stein });
    if (merlons) { let k = 0;
      for (let p = a0 + 2; p < a1 - 2; p += 2.6) { k++; if (hs(k + 70) < 0.45) continue; const side = hs(k + 90) < 0.5 ? -1 : 1, off = side * (t / 2 + 0.25 + hs(k + 110) * 0.7), px = horiz ? p : c + off, pz = horiz ? c + off : p; this.pebble(px, y + (y === 0 ? this.gy(px, pz) : 0), pz, 0.18 + hs(k + 130) * 0.38); } // Geröll am Mauerfuß
    }
  }
  pebble(x, y, z, r) { this.pebbles.push([x, y, z, r]); }
  // Unbewegliche Modelle und Bauteile je Geländezelle zu wenigen Netzen verschmelzen (alle teilen sich ein Material)
  bakeStatic() {
    const STATIC = /^(kn_tree|kk_pillar|kk_banner|bl_portal|bl_ruin|bl_roof|bl_well$|bl_sarco|bl_grave|kk_shel|kk_candle|kk_column|kk_stool|kk_keg|kk_boxes|kk_crates|kk_barrels|kk_barrel_small|kk_rubble|kk_trunk|kk_bed|kk_bottle|kk_plates|kk_sword|kk_coins_small|kn_catapult|kn_ballista|kn_ram|kn_siege|kn_stump|kn_log|kk_table|kk_chair|kk_keyring|bl_altar|bl_brazier|bl_lectern)/;
    const roots = [...this.placed.filter(p => STATIC.test(p.key)).map(p => p.obj), ...this.staticMeshes], buckets = new Map(), c = V3(0, 0, 0), bb = new THREE.Box3();
    this.scene.updateMatrixWorld(true); const put = (geo, matrix, tint, cast, ground) => {
      if (!geo.boundingBox) geo.computeBoundingBox(); bb.copy(geo.boundingBox).applyMatrix4(matrix).getCenter(c); if (ground === undefined) { ground = this.floorAt(c.x, c.z, bb.min.y + 0.05); if (!(ground > bb.min.y - 1.2)) ground = bb.min.y - 1.2; }
      const l = lage(bb), key = `${l}|${Math.floor(c.x / (l ? 14 : 24))}|${Math.floor(c.z / (l ? 14 : 24))}|${c.y < -1 ? 'u' : c.y > 7.5 ? 'h' : 'g'}`; if (!buckets.has(key)) buckets.set(key, { l, list: [], ohne: [] }); buckets.get(key)[cast ? 'list' : 'ohne'].push({ geo, matrix, tint, ground }); }; // ohne = wirft keinen Schatten, steht hinten im Netz
    for (const root of new Set(roots)) {
      let ok = !!root.parent; root.traverse(m => { if (m.isMesh && (!m.geometry.attributes.aS || !m.material.isSurf || m.userData.interact)) ok = false; }); if (!ok) continue; { let p = root.parent; while (p) { if (!p.visible) ok = false; p = p.parent; } if (!ok) continue; }
      root.traverse(m => { if (m.isMesh) put(m.geometry, m.matrixWorld, m.material.color, m.castShadow); }); root.removeFromParent();
    }
    for (const b of this.bakeList) put(b.geo, b.matrix, b.tint, b.cast !== false, b.ground);
    this.baked = []; this.verschmilz(buckets); this.bakedCount = this.baked.length; this.entlaste(roots);
  }
  verschmilz(buckets) {
    for (const b of buckets.values()) { const n0 = b.list.reduce((a, { geo }) => a + (geo.index ? geo.index.count : geo.attributes.position.count), 0), g0 = mergeSurf([...b.list, ...b.ohne]); for (const [g, n] of stuecke(g0, n0)) { const m = new THREE.Mesh(g, BAKED); m.castShadow = n > 0; m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'gebacken'; m.userData.lage = b.l; m.userData.wurf = n; if (n && n < g.index.count) { m.onBeforeShadow = () => m.geometry.setDrawRange(0, n); m.onAfterShadow = () => m.geometry.setDrawRange(0, Infinity); } this.scene.add(m); this.baked.push(m); } }
  }
  // Nach dem Verschmelzen liegt jede Mauer doppelt im Hauptspeicher. Weg damit: Einzelteile (bis auf die Mauern, die der Blickstrahl noch trifft), Bauteillisten, Modellvorlagen,
  // und bei der gebackenen Welt alles außer Lage und Normalen (die braucht Kolk zum Landen), sobald es auf der Grafikkarte ist. Adresszusatz ?netze=1 behält alles, für Prüfskripte.
  entlaste(roots) {
    if (/[?&]netze=1/.test(location.search)) return; const fest = new Set(this.solids), leer = new THREE.BufferGeometry(), mager = g => { for (const n of ['aU', 'aC', 'aS']) g.deleteAttribute(n); };
    for (const r of roots) if (!r.parent) r.traverse(m => { if (!m.isMesh) return; if (fest.has(m)) mager(m.geometry); else m.geometry = leer; });
    for (const m of this.baked) for (const n of ['aU', 'aC', 'aS']) { const a = m.geometry.attributes[n], k = a.array.constructor; a.onUpload(() => { a.array = new k(0); }); }
    leereKits(); this.placed = this.placed.filter(p => p.obj.parent); for (const k in MODELS) delete MODELS[k];
  }
  finalize() {
    const e = new THREE.Euler(), q = new THREE.Quaternion(), geos = [1, 2, 3, 4].map(sd => surfGeometry(this.rockGeo(1, 0, 0.32, sd), MAT.merlon, { seed: sd })); // Geröll
    this.pebbles.forEach((a, i) => { q.setFromEuler(e.set(a[0] * 3.1, a[2] * 2.3, a[0] + a[2])); this.bakeList.push({ geo: geos[i % 4], matrix: new THREE.Matrix4().compose(V3(a[0], a[1] + a[3] * 0.3, a[2]), q, V3(a[3], a[3] * 0.7, a[3])), tint: new THREE.Color().setScalar(0.6 + 0.4 * hash(i)), cast: a[3] > 0.2, ground: a[1] - 0.1 }); });
  }
  // Einmalig vor dem ersten Bild, wenn Apparate, Zettel und Natur stehen: Zettel anlegen, Mauern gliedern, Gewölbe spannen, alles verschmelzen
  dress() {
    this._dressed = true; this.mauerEcken(); this.scene.updateMatrixWorld(true); this.fitDocs(); this.collectObstacles();
    for (const w of this.wallSpecs) this.dressWall(w); for (const c of this.ceils) this.vault(c);
    this.bakeStatic(); this.groundShade(); this.wallSpecs = this.obst = this.bakeList = this.staticMeshes = null; this.staticMeshes = []; this.sicht.bau(); this.shadowDirty = 3;
  }
  // Wandzettel hingen für die alten Buckelwände 3–6 cm in der Luft: bis dicht an die Mauer schieben
  fitDocs() {
    const ray = new THREE.Raycaster(), o = V3(0, 0, 0), n = V3(0, 0, 0);
    for (const gs of Object.values(this.docMeshes)) for (const g of gs) { const d = g.userData.wand; if (!d) continue; g.updateMatrixWorld(true); n.set(0, 0, 1).transformDirection(g.matrixWorld); if (Math.abs(n.y) > 0.12) continue; let near = 9;
      for (const [u, v] of [[0, 0], [-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]]) { o.set(u * d.w, v * d.h, 0).applyMatrix4(g.matrixWorld).addScaledVector(n, 0.3); ray.set(o, n.clone().negate()); ray.far = 0.6; const h = ray.intersectObjects(this.solids, false)[0]; if (h) near = Math.min(near, h.distance - 0.3); }
      if (near < 0.3 && near > d.back) { g.position.addScaledVector(n, d.back - near); g.updateMatrixWorld(true); }
      if (near < 0.3 && d.nagel && g.visible) { const k = new Kit(); for (const s of [-1, 1]) k.at(s * (d.w / 2 - 0.05), d.h / 2 - 0.036, 0.012, Math.PI / 2).lathe([[0.017, 0], [0.015, 0.008], [0.008, 0.013], [0.001, 0.014]], 8, MAT.gold, { ring: true, tint: 0.8 }); this.kit(k, { cast: false, parent: g }); } } // zwei runde Messingnägel in den Ecken, nie in der Überschrift. Sie gehen mit dem Zettel an den Rand
  }
  collectObstacles() { // alles, was an Wänden hängt oder davor steht: dort bleibt die Mauer glatt
    const add = (o, pad = 0.06) => { const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) this.obst.push(b.expandByScalar(pad)); };
    for (const gs of Object.values(this.docMeshes)) gs.forEach(g => add(g, 0.1)); for (const p of this.placed) if (p.obj.parent && !/^kn_t/.test(p.key)) add(p.obj); for (const f of this.flames) { const x = f.x, y = f.y, z = f.z; if (x !== undefined) this.obst.push(new THREE.Box3(V3(x - 0.45, y - 0.8, z - 0.45), V3(x + 0.45, y + 0.6, z + 0.45))); }
    this.scene.traverse(o => { if (o.userData.mechRoot) add(o, 0.12); }); const sz = V3(0, 0, 0);
    for (const o of this.scene.children) if (o.isMesh && o.geometry && !this.wallBoxes.includes(o) && !o.userData.kit && o !== this.terrainMesh) { const b = new THREE.Box3().setFromObject(o); b.getSize(sz); if (Math.max(sz.x, sz.z) < 4 && sz.y < 4) this.obst.push(b.expandByScalar(0.05)); }
    this.wallAABB = this.wallBoxes.map(m => new THREE.Box3().setFromObject(m));
  }
  dressWall(w) {
    const { horiz, c, a0, a1, t, y, h, gs, mat, merlons, hs } = w; if (!mat.isSurf || mat.art === 'fels') return; const k = new Kit(), st = w.stein || mono(mat), deep = y < -2; k.ground = y;
    const inWall = (a, f, yy) => this.wallAABB.some(b => (horiz ? a > b.min.x && a < b.max.x && f > b.min.z && f < b.max.z : a > b.min.z && a < b.max.z && f > b.min.x && f < b.max.x) && yy > b.min.y && yy < b.max.y);
    const open = (a, f) => { const x = horiz ? a : f, z = horiz ? f : a; return deep || Math.abs(y) > 2 ? this.floors.some(r => Math.abs(r.y - y) < 0.6 && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) || Math.abs(y - 9) < 0.5 : true; };
    // Lage: a = entlang der Mauer, f = senkrecht dazu; side zeigt nach außen
    const place = (a, yy, f, side) => { if (horiz) k.at(a, yy, f, 0, side > 0 ? 0 : Math.PI); else k.at(f, yy, a, 0, side > 0 ? Math.PI / 2 : -Math.PI / 2); };
    for (const side of [1, -1]) {
      const F = c + side * t / 2, ceil = this.ceils.find(q => { const a = (a0 + a1) / 2, x = horiz ? a : F + side * 0.4, z = horiz ? F + side * 0.4 : a; return q.y > y + 1 && q.y < y + h + 1.5 && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1; }), top = ceil ? ceil.y : y + h, out = !ceil && !deep && y < 1;
      const hit = (s, e, yb, yt, p) => { const f0 = Math.min(F, F + side * p), f1 = Math.max(F, F + side * p); return this.obst.some(b => (horiz ? b.min.x < e && b.max.x > s && b.min.z < f1 && b.max.z > f0 : b.min.z < e && b.max.z > s && b.min.x < f1 && b.max.x > f0) && b.min.y < yt && b.max.y > yb) || this.wallAABB.some(b => (horiz ? b.min.x < e - 0.02 && b.max.x > s + 0.02 && b.min.z < f1 - 0.01 && b.max.z > f0 + 0.01 : b.min.z < e - 0.02 && b.max.z > s + 0.02 && b.min.x < f1 - 0.01 && b.max.x > f0 + 0.01) && b.min.y < yt && b.max.y > yb); };
      // Enden: an Außenecken läuft der Zierrat um die Ecke
      const ends = [[a0, -1], [a1, 1]].map(([a, d]) => { let e = a; if (!horiz && inWall(a + d * t * 0.25, c, y + 0.5)) e = a + d * t / 2; const frei = !inWall(e + d * 0.06, F - side * 0.06, y + 0.5) && !inWall(e + d * 0.06, F + side * 0.06, y + 0.5); return { e, d, frei }; });
      const p0 = horiz ? 0 : 0.005, E0 = ends[0].e, E1 = ends[1].e, runs = (yb, yt, p) => { // freie Abschnitte in 25-cm-Schritten
        const r = []; let s = null; const n = Math.max(1, Math.round((E1 - E0) / 0.25)), d = (E1 - E0) / n; for (let i = 0; i <= n; i++) { const a = E0 + i * d, bad = i === n || gs.some(g => yb < y + g.h && a + d > g.s - 0.001 && a < g.e + 0.001) || !open(a + d / 2, F + side * 0.3) || hit(a, a + d, yb, yt, p); if (bad) { if (s !== null) r.push([s, a]); s = null; } else if (s === null) s = a; }
        return r.map(([a, b]) => [ends[0].frei && a < E0 + 0.01 ? a - p - p0 : a, ends[1].frei && b > E1 - 0.01 ? b + p + p0 : b]).filter(([a, b]) => b - a > 0.2); };
      const strip = (s, e, prof, m, tint = 1) => { // Profil [[Vorsprung, Höhe], …] entlang der Mauer ziehen
        const l = e - s; place((s + e) / 2, 0, F, side); let v = 0; const sg = horiz ? side : -side, stein = m.art === 'block'; for (let i = 0; i < prof.length - 1; i++) { const [q0, y0] = prof[i], [q1, y1] = prof[i + 1], d = Math.hypot(q1 - q0, y1 - y0); k.face([[-l / 2, y0, q0], [l / 2, y0, q0], [l / 2, y1, q1], [-l / 2, y1, q1]], (stein ? [[s * sg, 0.246 - Math.min(0.242, d)], [s * sg + l, 0.246 - Math.min(0.242, d)], [s * sg + l, 0.246], [s * sg, 0.246]].map(r => [r[0], r[1] + 0.25 * Math.floor(hash(i, c) * 8)]) : [[s * sg, v], [s * sg + l, v], [s * sg + l, v + d], [s * sg, v + d]]), m, tint); v += d; }
        for (const d of [-1, 1]) { const pts = prof.map(([q, yy]) => [d * l / 2, yy, q]); for (let i = 1; i < pts.length - 1; i++) { const tri = [pts[0], pts[i], pts[i + 1]]; if (d > 0) tri.reverse(); k.face(tri, tri.map(q => [q[2] + d, q[1]]), m, tint); } } };
      // Sockel
      for (const [s, e] of runs(y + 0.02, y + 0.42, 0.09)) strip(s, e, [[0, y - 0.35], [0.09, y - 0.35], [0.09, y + 0.34], [0, y + 0.44]].slice(1), mat, 0.8);
      // Gesims und Kragsteine
      const tall = top - y > 4.2;
      if (tall && (!ceil || ceil.style === 'glatt')) { const g = top - 0.42; for (const [s, e] of runs(g, top - 0.05, 0.1)) { strip(s, e, [[0, g], [0.05, g + 0.03], [0.1, g + 0.12], [0.1, g + 0.26], [0, g + 0.34]], st, 1.05);
        if (out) { const n = Math.floor((e - s) / 0.95); for (let i = 0; i < n; i++) { const a = s + (e - s) * (i + 0.5) / n; if (hit(a - 0.12, a + 0.12, g - 0.35, g, 0.1)) continue; place(a, g - 0.12, F, side); k.box(0.24, 0.26, 0.2, st, { seed: a, tint: 0.85 + 0.3 * hash(a, c) }); k.box(0.24, 0.14, 0.1, st, { y: -0.2, seed: a + 1, tint: 0.85 }); } } } }
      // Eckquader an Außenecken
      ends.forEach((E, i) => { if (!E.frei || !tall) return; let yy = y + 0.44, n = 0; const p = 0.035, end = top - (out ? 0.8 : 0.45); while (yy < end - 0.15) { const bh = Math.min(end - yy, 0.34 + 0.12 * hs(20 + n)), l = (n + (horiz ? 0 : 1)) % 2 ? 0.7 : 0.4, s = E.d > 0 ? E.e - l : E.e - p - p0, e = E.d > 0 ? E.e + p + p0 : E.e + l; if (!hit(s, e, yy, yy + bh, 0.05) && open((s + e) / 2, F + side * 0.3)) { place((s + e) / 2, yy + bh / 2, F, side); k.box(e - s, bh - 0.025, 2 * p, st, { seed: n + i * 9 + hs(3), tint: 0.95 + 0.35 * hs(n + 30 + i) }); } yy += bh; n++; } });
      // Gewände und Sturz um Öffnungen. Die Steine ragen 1,2 cm in die Öffnung, sonst liegen sie in derselben Fläche wie die Leibung und flimmern
      for (const g of gs) { if (g.h > h - 0.3 || g.e - g.s > 6) continue; const p = 0.055, gh = y + g.h, vor = 0.012;
        for (const d of [-1, 1]) { const ed = d < 0 ? g.s : g.e; let yy = y, n = d > 0 ? 1 : 0; while (yy < gh - 0.05) { const bh = Math.min(gh - yy, 0.4 + 0.14 * hs(n + ed)), l = n % 2 ? 0.46 : 0.28, s = d < 0 ? ed - l : ed, e = s + l; if (!hit(s, e, yy, yy + bh, p) && open(ed, F + side * 0.3)) { place((s + e - d * vor) / 2, yy + bh / 2, F, side); k.box(l + vor, bh - 0.022, 2 * p, st, { seed: n + ed, tint: 0.9 + 0.35 * hs(n + ed + 2) }); } yy += bh; n++; } }
        const ww = g.e - g.s + 0.56, n = Math.max(5, Math.round(ww / 0.42) | 1), room = Math.min(0.62, y + h - gh - 0.05, ceil ? ceil.y - gh - 0.05 : 9); if (room > 0.25 && open((g.s + g.e) / 2, F + side * 0.3) && !hit(g.s - 0.28, g.e + 0.28, gh + 0.02, gh + room, p)) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, bw = ww / n, key = i === (n - 1) / 2, bh = key ? room : room * (0.92 - 0.22 * u * u), lean = u * 0.16; place((g.s + g.e) / 2, gh, F, side); // Keilsteine
          const xl = -ww / 2 + i * bw + 0.011, xr = xl + bw - 0.022, q = key ? p + 0.03 : p, uu = i * 0.9 + ed0(g), P = [[xl, 0, q], [xr, 0, q], [xr + lean * (1 + 1 / n) * bh, bh, q], [xl + lean * bh, bh, q]], tn = 0.95 + 0.35 * hs(i + g.s); k.face(P, cellUV(uu + side), st, tn);
          const B = P.map(r => [r[0], r[1], 0]); for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) k.face([B[a], B[b], P[b], P[a]], [[0, 0], [0.4, 0], [0.4, q], [0, q]].map(r => [r[0] + uu, r[1]]), st, tn * 0.9); } }
      // Strebepfeiler (höchstens 12 cm, daher ohne Kollision) dort, wo wirklich nichts hängt
      if (out && h >= 5.5 && E1 - E0 > 7) { const bw = 0.82, y1 = y + h * 0.42, y2 = y + h * 0.74, n = Math.max(1, Math.round((E1 - E0) / 5)); for (let i = 0; i < n; i++) for (const o of [0, 0.7, -0.7, 1.4, -1.4]) { const a = E0 + (E1 - E0) * (i + 0.5) / n + o, s = a - bw / 2, e = a + bw / 2; if (s < E0 + 0.9 || e > E1 - 0.9 || gs.some(g => e > g.s - 0.6 && s < g.e + 0.6) || hit(s - 0.05, e + 0.05, y + 0.05, y2 + 0.2, 0.14) || !open(a, F + side * 0.3)) continue;
          const lay = (yy, bh, w, q, tn, sd2) => { place(a, yy + bh / 2, F, side); k.box(w, bh - 0.018, 2 * q, st, { seed: sd2, tint: tn }); }; let yy = y + 0.5, j = 0; strip(s - 0.05, e + 0.05, [[0.12, y - 0.35], [0.12, y + 0.4], [0.1, y + 0.5]], st, 0.8);
          while (yy < y2 - 0.1) { const lo = yy < y1, bh = Math.min((lo ? y1 : y2) - yy, 0.34 + 0.16 * hash(a, j)), w = (lo ? bw : bw - 0.12) - (j % 2 ? 0.05 : 0); lay(yy, Math.max(0.12, bh), w, lo ? 0.105 : 0.065, 0.85 + 0.35 * hash(a, j, 3), a + j); yy += Math.max(0.12, bh); if (lo && yy >= y1 - 0.01) { strip(s, e, [[0.115, yy], [0.115, yy + 0.08], [0.06, yy + 0.2]], st, 1.05); yy += 0.1; } j++; }
          strip(s + 0.03, e - 0.03, [[0.08, yy], [0.08, yy + 0.07], [0, yy + 0.24]], st, 1.05); break; } }
    }
    if (merlons) { // Zinnen mit schräger Deckplatte, einzelne abgebrochen
      const T = y + h, cap = t + 0.14, len = a1 - a0; const lay = (a, yy) => (horiz ? k.at(a, yy, c) : k.at(c, yy, a, 0, Math.PI / 2)); lay((a0 + a1) / 2, T + 0.05); k.box(len - (horiz ? 0 : 0.02), 0.12, cap, st, { tint: 0.95 });
      const n = Math.max(1, Math.round((len - 0.9) / 1.85)), d = (len - 1.1) / n; for (let i = 0; i <= n; i++) { const a = a0 + 0.55 + i * d, r = hs(i + 10), mh = r < 0.1 ? 0.34 : r < 0.2 ? 0.62 : 0.92, bw = 1.02, bt = t * 0.62; lay(a, T + 0.1); const tn = 0.9 + 0.25 * hs(i + 60);
        if (r < 0.2) { k.box(bw, mh, bt, mat, { y: mh / 2, topX: bw / 2 - 0.12, seed: i, tint: tn }); continue; } k.box(bw, mh, bt, mat, { y: mh / 2, seed: i, tint: tn }); k.box(bw + 0.1, 0.1, bt + 0.12, st, { y: mh + 0.05, seed: i, tint: tn * 1.1 }); k.box(bw + 0.1, 0.17, bt + 0.12, st, { y: mh + 0.185, topZ: 0.05, topX: bw / 2 - 0.03, seed: i + 3, tint: tn * 1.1, skip: 'y' }); } }
    this.kit(k);
  }
  // Kreuzrippengewölbe unter einer Decke: Joche richten sich nach Trennwänden und Pfeilern; Balkendecke bei style 'balken'
  vault(q) {
    if (q.style === 'glatt') return; const { x0, z0, x1, z1, y } = q, k = new Kit(), floorY = Math.max(...this.floors.filter(f => f.y < y - 1 && f.x0 < x1 - 0.5 && f.x1 > x0 + 0.5 && f.z0 < z1 - 0.5 && f.z1 > z0 + 0.5).map(f => f.y), y - 6); k.ground = floorY;
    const cutsOf = (ax, lo, hi, l2, h2) => { // Teilungslinien: [Position, Einzug nach links, Einzug nach rechts]
      const W = this.wallSpecs.filter(w => w.horiz === (ax === 'z') && w.y < y && w.y + w.h > y - 1 && Math.min(w.a1, h2) - Math.max(w.a0, l2) > (h2 - l2) * 0.6), near = p => W.find(w => Math.abs(w.c - p) < 0.8), a = near(lo), b = near(hi), L = [[a ? a.c + a.t / 2 : lo, 0, 0]];
      for (const w of W.filter(w => w.c > lo + 1 && w.c < hi - 1).sort((p, r) => p.c - r.c)) L.push([w.c, w.t / 2, w.t / 2]); const end = [b ? b.c - b.t / 2 : hi, 0, 0]; const P = [...new Set(this.pillars.filter(p => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && Math.abs(p.y - floorY) < 1).map(p => p[ax]))].filter(p => p > lo + 1 && p < hi - 1).sort((p, r) => p - r).map(p => [p, 0, 0]); return { L: [...L, ...P, end].sort((p, r) => p[0] - r[0]), pil: P.length }; };
    if (q.style === 'balken') { const lx = x1 - x0 < z1 - z0, L = lx ? x1 - x0 : z1 - z0, D = lx ? z1 - z0 : x1 - x0, n = Math.max(2, Math.round(D / 2.4)); const at = (a, yy, b, w, h, d, m, sd) => (lx ? k.box(w, h, d, m, { x: a, y: yy, z: b, seed: sd }) : k.box(d, h, w, m, { x: b, y: yy, z: a, seed: sd })); k.at((x0 + x1) / 2, y, (z0 + z1) / 2);
      at(0, -0.03, 0, L, 0.06, D, MAT.wood, 1); for (let i = 0; i < n; i++) at(0, -0.3, -D / 2 + D * (i + 0.5) / n, L, 0.34, 0.28, MAT.woodDark, i); const m = Math.round(L / 0.9); for (let i = 0; i < m; i++) at(-L / 2 + L * (i + 0.5) / m, -0.12, 0, 0.13, 0.15, D, MAT.woodDark, i + 9); this.kit(k, { cast: false }); return; }
    const X = cutsOf('x', x0, x1, z0, z1), Z = cutsOf('z', z0, z1, x0, x1), fein = (A, B) => { const o = []; for (let i = 0; i < A.L.length - 1; i++) { const s = A.L[i][0] + A.L[i][2], e = A.L[i + 1][0] - A.L[i + 1][1], other = Math.min(...B.L.slice(1).map((l, j) => l[0] - B.L[j][0])), n = A.pil ? 1 : Math.max(1, Math.round((e - s) / Math.max(other, 4) * 0.8)); for (let j = 0; j < n; j++) o.push([s + (e - s) * j / n, s + (e - s) * (j + 1) / n, j === 0 && !(A.pil && i > 0), j === n - 1 && !(A.pil && i < A.L.length - 2)]); } return o; };
    const bx = fein(X, Z), bz = fein(Z, X), web = q.mat && q.mat.isSurf ? q.mat : MAT.crypt, rib = mono(MAT.stone2), top = y - 0.05, M = 10, S = i => Math.sin(Math.PI / 2 * (i / M * 2 - 1)), H = u => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.3)), 0.62), rise = Math.min(1.55, (y - floorY) * 0.36);
    for (const [xa, xb, wa, wb] of bx) for (const [za, zb, wc, wd] of bz) {
      const cx = (xa + xb) / 2, cz = (za + zb) / 2, rx = (xb - xa) / 2, rz = (zb - za) / 2, sp = top - rise; k.at(cx, 0, cz); const Y = (u, v) => sp + rise * Math.max(H(u), H(v)), N = (u, v, alongZ) => { const s = alongZ ? u : v, r = alongZ ? rx : rz, e = 0.03, g = rise * (H(Math.min(1, s + e)) - H(Math.max(-1, s - e))) / ((Math.min(1, s + e) - Math.max(-1, s - e)) * r), l = Math.hypot(g, 1); return alongZ ? [g / l, -1 / l, 0] : [0, -1 / l, g / l]; };
      for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { const u = [S(i), S(i + 1)], v = [S(j), S(j + 1)], P = [[u[0], v[0]], [u[1], v[0]], [u[1], v[1]], [u[0], v[1]]], tri = (i < M / 2) === (j < M / 2) ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
        for (const t of tri) { const c = t.map(a => P[a]), mu = (c[0][0] + c[1][0] + c[2][0]) / 3, mv = (c[0][1] + c[1][1] + c[2][1]) / 3, az = Math.abs(mu) < Math.abs(mv); k.face(c.map(([a, b]) => [a * rx, Y(a, b), b * rz]), c.map(([a, b]) => (az ? [b * rz + cz, Math.asin(a) * rx * 1.15] : [a * rx + cx, Math.asin(b) * rz * 1.15])), web, 1.05, c.map(([a, b]) => N(a, b, az))); } }
      // Rippen: Diagonalen, dazu Gurtbögen an den Jochgrenzen
      const ribbon = (f, w, d, tn) => { const m = 12; let len = 0; for (let i = 0; i < m; i++) { const a = V3(...f(S(i * M / m))), b = V3(...f(S((i + 1) * M / m))), dir = b.clone().sub(a), l = dir.length(); if (l < 1e-3) continue; const sd = V3(dir.x, 0, dir.z).normalize().cross(V3(0, 1, 0)).multiplyScalar(w / 2), dn = V3(0, -d, 0), hs2 = sd.clone().multiplyScalar(0.6), pt = (p, s, o) => p.clone().addScaledVector(s, o).toArray(), pd = (p, s, o) => p.clone().addScaledVector(s, o).add(dn).toArray(), uv = (h0, h1) => [[len, h0], [len + l, h0], [len + l, h1], [len, h1]];
          const st0 = uv(0, 0.242).map(r => [r[0], r[1] + 0.254]); for (const f of [[pd(a, hs2, 1), pd(b, hs2, 1), pt(b, sd, 1), pt(a, sd, 1)], [pd(b, hs2, -1), pd(a, hs2, -1), pt(a, sd, -1), pt(b, sd, -1)], [pd(b, hs2, 1), pd(a, hs2, 1), pd(a, hs2, -1), pd(b, hs2, -1)]]) k.face(f, st0, rib, tn); len += l; } };
      const tiefer = 0.04; ribbon(u => [u * rx, Y(u, u) + tiefer, u * rz], 0.26, 0.2, 1.15); ribbon(u => [u * rx, Y(u, -u) + tiefer, -u * rz], 0.26, 0.2, 1.15); const bogen = (u, r) => sp + rise * H(u) + tiefer;
      for (const [sd, wand] of [[-1, wa], [1, wb]]) if (wand || sd > 0) ribbon(u => [sd * (rx - (wand ? 0.08 : 0)), bogen(u), u * rz], wand ? 0.2 : 0.34, 0.24, 1.05); for (const [sd, wand] of [[-1, wc], [1, wd]]) if (wand || sd > 0) ribbon(u => [u * rx, bogen(u), sd * (rz - (wand ? 0.08 : 0))], wand ? 0.2 : 0.34, 0.24, 1.05);
      k.at(cx, top - 0.34, cz); k.lathe([[0.02, 0], [0.2, 0.02], [0.5, 0.34]], 12, rib, { weich: false, ring: true }); // Schlussstein
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = cx + a * rx, pz = cz + b * rz; if (this.pillars.some(p => Math.hypot(p.x - px, p.z - pz) < 1)) continue; k.at(px, sp - 0.32, pz); k.lathe([[0.05, 0], [0.16, 0.1], [0.3, 0.3], [0.34, 0.32], [0.34, 0.44], [0.2, 0.44]], 8, rib, { weich: false, ring: true }); } // Konsolen in den Ecken
    }
    this.kit(k, { cast: false });
  }
  // Bodenschatten: Grundriss aller Hindernisse weichgezeichnet in eine kleine Karte (R = oben, G = unterirdisch, B = Turmzimmer)
  groundShade() {
    const x0 = -126, z0 = -92, w = 1184, h = 880, m = 5, D = new Uint8Array(w * h * 4), tmp = new Float32Array(w * h), A = new Float32Array(w * h), doors = new Set(Object.values(this.doors).map(d => d.col));
    [[-0.5, 1.2], [-7, -5], [9, 9]].forEach(([lo, hi], ch) => { A.fill(0);
      for (const c of this.colliders) { if (c.y1 - c.y0 > 60 || c.y0 > hi + 0.6 || c.y1 < lo + 0.35 || doors.has(c)) continue; const cx = c.cx, r = c.circle ? c.r : c.rOut;
        const [ax, az, bx, bz] = c.circle || c.ring ? [cx - r, c.cz - r, cx + r, c.cz + r] : [c.x0, c.z0, c.x1, c.z1]; for (let j = Math.max(0, Math.floor((az - z0) * m)); j <= Math.min(h - 1, (bz - z0) * m); j++) for (let i = Math.max(0, Math.floor((ax - x0) * m)); i <= Math.min(w - 1, (bx - x0) * m); i++) { const px = x0 + (i + 0.5) / m, pz = z0 + (j + 0.5) / m; if (c.ring || c.circle) { const d = Math.hypot(px - cx, pz - c.cz); if (d > r || (c.ring && d < c.rIn)) continue; if (c.ring && c.gaps.some(g => Math.abs(((Math.atan2(px - cx, pz - c.cz) - g.a + Math.PI * 3) % TAU) - Math.PI) < g.half)) continue; } else if (px < ax || px > bx || pz < az || pz > bz) continue; A[j * w + i] = 1; } }
      for (const [n, len, st, step] of [[h, w, w, 1], [w, h, 1, w], [h, w, w, 1], [w, h, 1, w]]) { const R = 2; for (let a = 0; a < n; a++) { let s = 0; const o = a * st; for (let i = -R; i <= R; i++) s += A[o + Math.max(0, i) * step]; for (let i = 0; i < len; i++) { tmp[o + i * step] = s / (2 * R + 1); s += A[o + Math.min(len - 1, i + R + 1) * step] - A[o + Math.max(0, i - R) * step]; } } A.set(tmp); }
      for (let i = 0; i < w * h; i++) D[i * 4 + ch] = Math.round(255 * Math.min(1, A[i])); });
    const T = new THREE.DataTexture(D, w, h); T.magFilter = T.minFilter = THREE.LinearFilter; T.needsUpdate = true; T.name = 'Bodenschatten'; SURF_U.tGround.value = T; SURF_U.uGround.value.set(x0, z0, m / w, m / h);
  }
  // Rundturm (hex: achteckig) mit geböschtem Sockel, Gurten, Schießscharten, Kragsteinkranz; oben Schieferkegel mit Fähnchen oder Zinnenkranz
  tower(x, z, r, h, { roof = true, merl = true, mat = MAT.stone2, out = [0, 0], hex = false } = {}) {
    const kk = r * 2.1, R = hex ? kk * 0.5 : kk * 0.5, n = hex ? 8 : 24, k = new Kit(), st = mono(mat), soft = { weich: !hex }, hs = i => hash(x, z, i); x += out[0] * (kk / 2 - 0.55); z += out[1] * (kk / 2 - 0.55);
    k.ground = Math.min(0, this.gy(x, z)); k.at(x, 0, z, 0, hex ? Math.PI / 8 : 0); const top = h - 0.15;
    k.lathe([[R + 0.42, -1.2], [R + 0.34, 0.5], [R + 0.1, 1.5], [R, 1.75]], n, MAT.stoneDark, soft); k.lathe([[R, 1.7], [R * 0.985, top - 0.9]], n, mat, soft);
    k.lathe([[R - 0.05, h * 0.5], [R + 0.13, h * 0.5 + 0.1], [R + 0.13, h * 0.5 + 0.24], [R - 0.05, h * 0.5 + 0.34]], n, st, { ...soft, ring: true });
    const Q0 = R + 0.38, m = hex ? 16 : 18; for (let i = 0; i < m; i++) { const a = i / m * TAU + (hex ? Math.PI / 8 : 0), f = hex ? 0.95 : 1; k.at(x + Math.sin(a) * R * f, top - 0.75, z + Math.cos(a) * R * f, 0, a); k.box(0.3, 0.34, 0.76, st, { seed: i, tint: 0.85 + 0.3 * hs(i) }); k.box(0.3, 0.26, 0.42, st, { y: -0.28, seed: i + 20, tint: 0.8 }); }
    k.at(x, 0, z, 0, hex ? Math.PI / 8 : 0); k.lathe([[R - 0.1, top - 0.58], [Q0, top - 0.58], [Q0, h + (roof ? 0.1 : 0.42)], [Q0 - 0.42, h + (roof ? 0.1 : 0.42)], [Q0 - 0.42, h]], n, mat, soft);
    if (!roof) { k.lathe([[Q0 - 0.4, h], [0.001, h + 0.02]], n, MAT.floor, soft); if (merl) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, rr = Q0 - 0.21, mh = hs(i + 5) < 0.2 ? 0.4 : 0.8; k.at(x + Math.sin(a) * rr, h + 0.42, z + Math.cos(a) * rr, 0, a); k.box(1.1, mh, 0.42, mat, { y: mh / 2, seed: i, tint: 0.9 + 0.2 * hs(i) }); k.box(1.18, 0.16, 0.52, st, { y: mh + 0.08, topZ: 0.08, seed: i }); } }
    else { const e = Q0 + 0.42, H = R * 2.45; k.lathe([[Q0 - 0.3, h + 0.02], [e, h - 0.12]], n, MAT.woodDark, soft); const p = []; for (let i = 0; i <= 7; i++) { const t = i / 7; p.push([0.05 + (e - 0.05) * (1 - t) * (0.74 + 0.26 * (1 - t) * (1 - t)), h - 0.1 + H * Math.pow(t, 0.94)]); } k.lathe(p, hex ? 8 : 20, MAT.roof, { ...soft, ring: true });
      k.lathe([[0.16, h + H - 0.45], [0.2, h + H - 0.28], [0.05, h + H - 0.1], [0.035, h + H + 1.5], [0.001, h + H + 1.6]], 6, MAT.iron, { ring: true }); k.lathe([[0.01, h + H + 0.12], [0.13, h + H + 0.24], [0.01, h + H + 0.36]], 8, MAT.gold, { ring: true });
      k.at(x, h + H + 1.2, z, 0, hs(1) * 1.2 - 0.3); const fl = i => [0.03 + i * 0.24, 0.05 * Math.sin(i * 1.5 + hs(2) * 6)]; for (let i = 0; i < 4; i++) { const [a, za] = fl(i), [b, zb] = fl(i + 1), ha = 0.26 * (1 - i / 4.4), hb = 0.26 * (1 - (i + 1) / 4.4), P = [[a, -ha, za], [b, -hb, zb], [b, hb, zb], [a, ha, za]], U = P.map(q => [q[0], q[1]]); k.face(P, U, FAHNE); k.face([...P].reverse(), [...U].reverse(), FAHNE); } }
    for (let i = 0; i < 4; i++) for (const [f, on] of h > 8 ? [[0.33, 0], [0.7, 1]] : [[0.5, 0]]) { const a = (i + 0.5) * Math.PI / 2 + (f > 0.6 ? Math.PI / 4 : 0), f2 = hex ? 0.93 : 1; k.at(x + Math.sin(a) * R * f2, h * f, z + Math.cos(a) * R * f2, 0, a); fenster(k, st, on && hs(i + 9) > 0.45, true); }
    this.kit(k); this.colliderC(x, z, kk / 2, 0, h); this.obst.push(new THREE.Box3(V3(x - kk / 2 - 0.4, -1, z - kk / 2 - 0.4), V3(x + kk / 2 + 0.4, h, z + kk / 2 + 0.4)));
  }
  // Tür: axis 'x' = Türblatt liegt entlang x (in einer Wand mit z = konst.)
  //   dir 1 | -1      Drehsinn. axis 'z': 1 öffnet nach Westen, -1 nach Osten. axis 'x': 1 öffnet nach Süden, -1 nach Norden. Mit anschlag 'ende' umgekehrt
  //   anschlag        'anfang' | 'ende'   Angel am kleineren oder größeren Ende der Achse
  //   heben: true     Bohlenblatt fährt nach oben in die Wand und verschwindet dort. Gitter (kind 'iron', 'gate') heben sich immer, die Spitzen bleiben sichtbar
  //   schieben [x, z] das Blatt gleitet um diesen Weg in die Mauer
  // Der Durchgang wird erst frei, wenn das Blatt aus dem Weg ist. Zurück: closeDoor(id, sofort)
  door(id, { x, z, y = 0, axis = 'x', w = 2.4, h = 3.2, kind = 'wood', label = 'Tür', use, dir = 1, anschlag = 'anfang', heben = false, schieben = null }) {
    const pivot = new THREE.Group(); const along = axis === 'x', ende = anschlag === 'ende', q = ende ? w / 2 : -w / 2;
    pivot.position.set(along ? x + q : x, y, along ? z : z + q); this.add(pivot);
    const parts = new THREE.Group(); if (ende) parts.position[axis] = -w; pivot.add(parts); const k = new Kit(), sd = hash(x, z, y) * 9;
    k.at(0, 0, 0, 0, along ? 0 : -Math.PI / 2); if (kind === 'iron' || kind === 'gate') gitter(k, w, h, sd); else tuerblatt(k, w, h, sd, kind === 'dark');
    const leaf = new THREE.Mesh(k.geometry(), BAKED); leaf.castShadow = leaf.receiveShadow = true; parts.add(leaf);
    { const hit = new THREE.Mesh(new THREE.BoxGeometry(along ? w : 0.22, h, along ? 0.22 : w), INVIS); hit.position.set(along ? w / 2 : 0, h / 2, along ? 0 : w / 2); parts.add(hit); } // unsichtbare Klickfläche
    const col = this.collider(along ? x - w / 2 : x - 0.35, along ? z - 0.35 : z - w / 2, along ? x + w / 2 : x + 0.35, along ? z + 0.35 : z + w / 2, y, y + h);
    const d = { id, pivot, parts, col, kind, open: false, h, dir, axis, art: kind === 'iron' || kind === 'gate' ? 'gitter' : heben ? 'heben' : schieben ? 'schieben' : 'schwenken', schieben, null: parts.position.clone() }; this.doors[id] = d;
    this.interact(parts, { label: () => (d.open || !this.api.apparat?.(id) ? null : label.replace(/: verschlossen$/, '')), use: () => !d.open && use && use() });
    return d;
  }
  openDoor(id, instant) {
    const d = this.doors[id]; if (!d || d.open) return; d.open = true; this.tuerLauf(d, true, instant ? 0 : d.art === 'schwenken' ? 1.4 : 1.6);
  }
  closeDoor(id, instant) {
    const d = this.doors[id]; if (!d || !d.open) return; d.open = false; this.tuerLauf(d, false, instant ? 0 : d.art === 'schwenken' ? 1.4 : 0.9);
  }
  tuerLauf(d, auf, dur) {
    const P = d.parts.position, o = d.art === 'schwenken' ? d.pivot.rotation : P, frei = () => { if (d.open) d.col.on = false; }; this.anims = this.anims.filter(a => a.obj !== o); d.parts.visible = true; d.col.on = true; this.shadowDirty = 3;
    if (d.art === 'schwenken') this.animate(o, 'y', auf ? -Math.PI / 2 * 0.95 * d.dir : 0, dur);
    else if (d.art === 'schieben') { this.animate(P, 'x', d.null.x + (auf ? d.schieben[0] : 0), dur); this.animate(P, 'z', d.null.z + (auf ? d.schieben[1] : 0), dur); }
    else this.animate(P, 'y', d.null.y + (auf ? (d.art === 'heben' ? d.h : d.h - 0.3) : 0), dur);
    if (!auf) return; if (!dur) { frei(); if (d.art === 'heben') d.parts.visible = false; return; }
    Object.assign(this.anims[this.anims.length - 1], { bei: 0.62, tu: frei, ende: () => { frei(); if (d.open && d.art === 'heben') d.parts.visible = false; } });
  }
  animate(obj, key, to, dur, shadow = true) { if (!dur) { obj[key] = to; return; } this.anims.push({ obj, key, from: obj[key], to, t: 0, dur, shadow }); }
  update(dt, time) {
    if (!this._dressed) this.dress();
    this.anims = this.anims.filter(a => { a.t += dt; const k = Math.min(1, a.t / a.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; a.obj[a.key] = a.from + (a.to - a.from) * e; if (a.tu && k >= a.bei) { a.tu(); a.tu = null; } if (k >= 1 && a.ende) a.ende(); return k < 1; });
    for (const u of this.timeUniforms) u.value = time;
    for (const f of this.flames) { if (f.p === undefined) f.p = (f.x ?? 0) * 7; if (f.x === undefined && f.m) this.adoptFlame(f);
      const s = 1 + Math.sin(time * 13 + f.p) * 0.12 + Math.sin(time * 7.3 + f.p * 2) * 0.08; if (f.l && !this.useFlameShader) f.l.intensity = f.i * (0.85 + 0.15 * s); // sonst flackert gfx/lights.js
      if (f.m) { if (this.useFlameShader) { f.m.removeFromParent(); f.m = null; } else { const o = f.k ?? 1; f.m.scale.set(o, s * o, o); if (f.owner) { let v = true, q = f.owner; while (q) { v = v && q.visible; q = q.parent; } f.m.visible = v; } } } }
  }
  adoptFlame(f) { const g = f.m.geometry, p = f.m.getWorldPosition(V3(0, 0, 0)); g.computeBoundingBox(); const h = g.boundingBox.max.y - g.boundingBox.min.y; f.x = p.x; f.y = p.y + g.boundingBox.min.y; f.z = p.z; f.s = h * 1.4 / 0.42; f.owner ??= f.m.parent; } // alte Schreibweise { m, l, i, p } aus den Weltdateien
  // Pergament / Schild als lesbare Fläche
  docCanvas(id, texte = null) { const d = DOCS[id], W = d.W || 1024, H = Math.round(W * d.aspect), c = document.createElement('canvas'); c.width = W; c.height = H; const cx = c.getContext('2d'); if (texte) { const alt = cx.fillText; cx.fillText = function (s, x, y, ...r) { const m = cx.getTransform(), g = parseFloat(cx.font.match(/([\d.]+)px/)?.[1] || 0) * Math.abs(m.d); if (String(s).trim()) texte.push({ text: String(s), x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f, g }); return alt.call(cx, s, x, y, ...r); }; } d.draw(cx, W, H); finishDoc(cx, W, H, d, id); return c; }
  // Bild zum Lesen (volle Auflösung, erst bei Bedarf erzeugt)
  docUrl(id) { const d = DOCS[id]; return (d._url ||= bildUrl(this.docCanvas(id))); } // WebP: ein Zehntel von PNG, sonst liegen nach einem Blick ins Notizbuch 60 MB Text im Speicher
  docTexture(id) { // Textur in der Welt: verkleinert und erst gemalt, wenn der Zettel zum ersten Mal zu sehen ist
    const d = DOCS[id], W = d.W || 1024, H = Math.round(W * d.aspect); return (d._tex ||= malTextur(W, H, x => { d.draw(x, W, H); finishDoc(x, W, H, d, id); }, { k: Q.schrift * Math.min(1, (d.W ? 760 : 560) / W), aniso: 8 }));
  }
  doc(id, { x, y, z, ry = 0, rx = 0, rz = 0, w = 1, frame = false, visible = true, parent, use }) {
    const d = DOCS[id]; if (!d) { console.warn('Doc fehlt', id); return; }
    if (Math.abs(rx) < 0.15) rz = 0; // was hängt oder steht, hängt gerade; nur liegende Blätter dürfen verdreht sein
    const tex = this.docTexture(id), h = w * d.aspect;
    const mat = gedeckelt(d.transparent ? new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.05, depthWrite: false, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 }) : new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.05 }));
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz, 'YXZ'); (parent || this.scene).add(g);
    const onWall = Math.abs(rx) < 0.15 && !parent; // an der Wand: Aufrufer setzt die Gruppe 6 cm vor die Mauer-Außenkante
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.z = onWall ? 0.012 : 0.03; g.add(m);
    if (onWall && (d.transparent || d.material === 'stone')) { const back = new THREE.Mesh(new THREE.BoxGeometry(w * (d.chalk ? 1.06 : 0.97), h * (d.chalk ? 1.06 : 0.97), 0.13), d.chalk ? TAFEL_K : TAFEL); back.position.z = -0.062; back.castShadow = true; g.add(back); } // Steintafel, ragt 4 cm aus der Mauer
    if (frame && !d.transparent) { const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.05), MAT.woodDark); f.position.z = onWall ? -0.022 : 0; f.castShadow = true; g.add(f); }
    if (onWall) { const slab = d.transparent || d.material === 'stone'; g.userData.wand = { w, h, back: slab ? 0.045 : frame ? 0.05 : 0.004, nagel: !slab && !frame && visible }; } // Abstand der Gruppe zur Mauer, siehe fitDocs()
    g.visible = visible; this.interact(g, { weit: onWall && w >= 1.5 ? 5.5 : 0, label: `Lesen: ${d.title}`, use: use || (() => this.api.showDoc(id)) });
    if (!this.dran(id)) { g.visible = false; g.traverse(o => (o.userData.nie = true)); } // heute nicht gefragt: wird weder gemalt noch hochgeladen
    (this.docMeshes[id] ||= []).push(g); return g;
  }
  // Holzschild auf Pfosten
  signpost(id, { x, z, ry = 0, w = 1.1, y = 1.5 }) {
    const gy = this.gy(x, z); const g = new THREE.Group(); g.position.set(x, gy, z); g.rotation.y = ry; this.add(g);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, y + 0.4, 0.1), MAT.woodDark); p.position.set(s * (w / 2 - 0.05), (y + 0.4) / 2, -0.06); p.castShadow = true; g.add(p); }
    this.doc(id, { x: 0, y, z: 0, w, parent: g });
    this.collider(x - 0.4, z - 0.4, x + 0.4, z + 0.4, gy, gy + 2);
  }
  // Verwittertes Holzbrett mit eingebrannter Schrift; die Schrift wird verkleinert, bis sie passt
  signTexture(text, W, H, bg = '#6b4628', fg = '#f0dfb2') {
    return malTextur(W, H, ctx => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    let sd = text.length * 97 + W; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 26; i++) { const y = rnd() * H; ctx.strokeStyle = `rgba(${rnd() > 0.5 ? 30 : 150},${rnd() > 0.5 ? 16 : 110},8,${0.12 + rnd() * 0.18})`; ctx.lineWidth = 1 + rnd() * 3; ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W * 0.3, y + (rnd() - 0.5) * 12, W * 0.7, y + (rnd() - 0.5) * 12, W, y); ctx.stroke(); }
    const v = ctx.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(0,0,0,0.3)'); v.addColorStop(0.3, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    let size = Math.round(H * 0.56); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    do { ctx.font = `600 ${size}px "Cinzel", Georgia, serif`; size -= 2; } while (ctx.measureText(text).width > W * 0.88 && size > 12);
    ctx.fillStyle = 'rgba(20,8,0,0.75)'; ctx.fillText(text, W / 2 + 2, H / 2 + 5); ctx.fillStyle = fg; ctx.fillText(text, W / 2, H / 2 + 3); });
  }
  // Wegweiser: Pfosten mit Pfeilbrettern, die in Richtung des Ziels zeigen (dir: 0 = Süden, π/2 = Osten, π = Norden, 3π/2 = Westen)
  wegweiser(x, z, items, { h = 3.1 } = {}) {
    const gy = this.gy(x, z), g = new THREE.Group(); g.position.set(x, gy, z); this.add(g);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, h, 7), MAT.woodDark); post.position.y = h / 2; post.castShadow = true; g.add(post);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 7), MAT.woodDark); cap.position.y = h + 0.1; g.add(cap);
    for (const [bx, bz] of [[0.2, 0.1], [-0.15, 0.18], [0.02, -0.22]]) { const st = new THREE.Mesh(this.rockGeo(0.2, 0, 0.3, 5), MAT.rock2); st.position.set(bx, 0.06, bz); st.scale.y = 0.6; g.add(st); }
    items.forEach((it, i) => {
      const L = it.len ?? Math.max(1.5, it.text.length * 0.125 + 0.5), bh = 0.36, y = h - 0.32 - i * 0.47;
      const sh = new THREE.Shape(); sh.moveTo(-0.22, -bh / 2); sh.lineTo(L - 0.3, -bh / 2); sh.lineTo(L, 0); sh.lineTo(L - 0.3, bh / 2); sh.lineTo(-0.22, bh / 2); sh.lineTo(-0.12, 0); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }); geo.translate(0, 0, -0.03);
      const b = new THREE.Group(); b.position.y = y; b.rotation.y = it.dir - Math.PI / 2; b.rotation.z = (Math.sin(i * 5.3 + x) * 0.05);
      const board = new THREE.Mesh(geo, MAT.wood); board.castShadow = true; b.add(board);
      const tw = L - 0.45, tex = this.signTexture(it.text, 512, Math.round(512 * (bh - 0.06) / tw), '#7a5230');
      for (const sd of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(tw, bh - 0.06), new THREE.MeshLambertMaterial({ map: tex })); p.position.set((L - 0.4) / 2 - 0.02, 0, sd * 0.034); if (sd < 0) p.rotation.y = Math.PI; b.add(p); }
      const nail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.1), MAT.iron); b.add(nail);
      g.add(b);
    });
    this.colliderC(x, z, 0.22, gy, gy + h); return g;
  }
  // Torschild: zwei Pfosten mit Querbalken und Streben, das Brett hängt an Ketten
  hangSign(text, x, z, ry = 0, { w = 4.2, h = 5.2, bw = 3.3, bh = 0.72 } = {}) {
    const g = new THREE.Group(); g.position.set(x, Math.min(this.gy(x - w / 2, z), this.gy(x + w / 2, z)) - 0.3, z); g.rotation.y = ry; this.add(g);
    const add = (geo, mat, px, py, pz, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.z = rz; m.castShadow = true; g.add(m); return m; };
    for (const sd of [-1, 1]) { add(new THREE.CylinderGeometry(0.13, 0.18, h + 0.6, 7), MAT.woodDark, sd * w / 2, (h + 0.6) / 2, 0); add(new THREE.BoxGeometry(0.12, 1.3, 0.12), MAT.woodDark, sd * (w / 2 - 0.42), h - 0.42, 0, sd * 0.78); add(new THREE.ConeGeometry(0.2, 0.3, 7), MAT.woodDark, sd * w / 2, h + 0.72, 0); }
    add(new THREE.BoxGeometry(w + 0.9, 0.24, 0.24), MAT.woodDark, 0, h + 0.1, 0);
    for (const sd of [-1, 1]) add(new THREE.BoxGeometry(0.04, 0.5, 0.04), MAT.iron, sd * (bw / 2 - 0.3), h - 0.26, 0);
    const tex = this.signTexture(text, 1024, Math.round(1024 * bh / bw));
    const board = add(new THREE.BoxGeometry(bw, bh, 0.09), [MAT.wood, MAT.wood, MAT.wood, MAT.wood, new THREE.MeshLambertMaterial({ map: tex }), new THREE.MeshLambertMaterial({ map: tex })], 0, h - 0.86, 0); board.rotation.z = 0.012;
    const c = Math.cos(ry), sn = Math.sin(ry); for (const sd of [-1, 1]) this.colliderC(x + sd * (w / 2) * c, z - sd * (w / 2) * sn, 0.24, -5, 10);
    return g;
  }
  label(text, { x, y, z, ry = 0, w = 1.6, h = 0.4, bg = '#6b4628', fg = '#f2e2b8' }) {
    const t = this.signTexture(text, 512, Math.round(512 * h / w), bg, fg);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), [MAT.woodDark, MAT.woodDark, MAT.woodDark, MAT.woodDark, new THREE.MeshLambertMaterial({ map: t }), new THREE.MeshLambertMaterial({ map: t })]);
    m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; this.add(m); return m;
  }

  chest(id, { x, z, y = 0, ry = 0, lock, contents = [], big = false, label = 'Truhe' }) {
    const s = big ? 1.5 : 1; const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; this.add(g);
    let W = 1.2 * s, H = 0.6 * s, D = 0.72 * s; const woodM = big ? MAT.woodDark : MAT.wood;
    let base, lid, lidP = new THREE.Group();
    const mk = this.model(big ? 'kk_chest_gold' : 'kk_chest', { s: big ? 1.0 : 0.72, parent: g });
    if (mk) {
      g.updateMatrixWorld(true); const meshes = []; mk.traverse(o => o.isMesh && meshes.push(o)); base = meshes.find(o => !/lid/.test(o.name)) || meshes[0]; lid = meshes.find(o => /lid/.test(o.name));
      base.geometry.computeBoundingBox(); const gi = new THREE.Matrix4().copy(g.matrixWorld).invert(), bb = base.geometry.boundingBox.clone().applyMatrix4(base.matrixWorld).applyMatrix4(gi); // nur der Truhenkörper, ohne Deckel
      W = bb.max.x - bb.min.x; D = bb.max.z - bb.min.z; H = bb.max.y;
      if (lid) { lid.geometry.computeBoundingBox(); const lb = lid.geometry.boundingBox.clone().applyMatrix4(lid.matrixWorld).applyMatrix4(gi); big ? lidP.position.set(0, lb.min.y, lb.min.z) : lidP.position.set(0, H, bb.min.z); /* Scharnier an der hinteren Oberkante */ g.add(lidP); lidP.updateMatrixWorld(true); lidP.attach(lid); }
      else lid = base;
    } else {
      base = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), woodM); base.position.y = H / 2; base.castShadow = true; base.receiveShadow = true; g.add(base);
      for (const bx of [-W * 0.35, W * 0.35]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, H + 0.02, D + 0.02), big ? MAT.gold : MAT.iron); b.position.set(bx, H / 2, 0); g.add(b); }
      lidP.position.set(0, H, -D / 2); g.add(lidP);
      lid = new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, W, 6, 1, false, 0, Math.PI), woodM); lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.position.set(0, 0, D / 2); lid.castShadow = true; lidP.add(lid);
      const lk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.06), big ? MAT.gold : MAT.iron); lk.position.set(0, H * 0.85, D / 2 + 0.03); g.add(lk);
    }
    if (mk && !big) { // gefüttert: ein Polster trägt den Inhalt, ein zweites schließt den hohlen Deckel, an dem Zettel lehnen
      const q = new THREE.PlaneGeometry(0.94, 0.56, 10, 6).rotateX(-Math.PI / 2), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const u = Math.abs(a.getX(i)) / 0.47, v = Math.abs(a.getZ(i)) / 0.28; a.setY(i, -0.09 * Math.max(u ** 8, v ** 8) + 0.006 * Math.sin(a.getX(i) * 19 + a.getZ(i) * 11)); } q.computeVertexNormals();
      const p = new THREE.Mesh(q, MAT.cloth), f = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.03, 0.62), MAT.cloth); p.position.set(0, H - 0.09, 0); f.position.set(0, 0.03, -lidP.position.z); p.receiveShadow = f.receiveShadow = true; g.add(p); lidP.add(f);
    }
    const cw = Math.cos(ry), sw = Math.sin(ry), ex = Math.abs(cw) * W / 2 + Math.abs(sw) * D / 2, ez = Math.abs(sw) * W / 2 + Math.abs(cw) * D / 2;
    this.collider(x - ex, z - ez, x + ex, z + ez, y, y + H + 0.3);
    const ch = { group: g, lidP, auf: mk && !big ? -1.15 : -1.95, open: false, contents: [] }; this.chests[id] = ch;
    contents.forEach((cid, i) => {
      const n = contents.length, off = (i - (n - 1) / 2) * (W / Math.max(n, 1)) * 0.9;
      if (typeof cid === 'string') ch.contents.push(this.doc(cid, { x: off * 0.8, y: H - (big ? 0.07 : 0.1) + i * 0.012, z: big ? 0.03 : 0, rx: -Math.PI / 2 + (big ? 0.16 : 0.05), ry: (i - (n - 1) / 2) * 0.18, w: Math.min(D * 0.62, (W / n) * 0.74, big ? 9 : 0.5 / (DOCS[cid]?.aspect || 1)), frame: false, visible: false, parent: g })); // liegt in der Truhe
      else { const o = cid(g, H); o.visible = false; ch.contents.push(o); }
    });
    if (contents.length && contents.every(c => typeof c === 'string' && this.api.dran && !this.api.dran(c))) for (const [mx, mz, mr, ms] of [[-0.2, 0.02, 0.4, 0.4], [0.16, -0.05, 2.1, 0.34]]) { // heute gehört kein Zettel hinein: eine Handvoll Münzen statt einer leeren Truhe
      const m = this.model('kk_coins_small', { s: ms, parent: g }); if (m) { m.position.set(mx, H - 0.1, mz); m.rotation.y = mr; m.visible = false; ch.contents.push(m); } }
    this.interact(base, { label: () => (ch.open || !this.api.apparat?.(lock) ? null : label), use: () => !ch.open && this.api.lock(lock) });
    this.interact(lid, { label: () => (ch.open || !this.api.apparat?.(lock) ? null : label), use: () => !ch.open && this.api.lock(lock) });
    this.onSolve(lock, inst => this.openChest(id, inst));
    return ch;
  }
  openChest(id, instant) { const c = this.chests[id]; if (!c || c.open) return; c.open = true; this.animate(c.lidP.rotation, 'x', c.auf, instant ? 0 : 1.2); c.contents.forEach(o => (o.visible = true)); }

  shieldMesh(emblem, w = 0.9) { // Schild aus Holz: die Form ist geschnitten, vorn liegt das Bild
    const h = w * 290 / 256, q = (a, b) => [(a - 0.5) * w, (0.5 - b) * h], S = new THREE.Shape(); S.moveTo(...q(0.09, 0.05)); S.lineTo(...q(0.91, 0.05)); S.lineTo(...q(0.91, 0.45)); S.quadraticCurveTo(...q(0.89, 0.81), ...q(0.5, 0.97)); S.quadraticCurveTo(...q(0.11, 0.81), ...q(0.09, 0.45));
    const g = new THREE.ExtrudeGeometry(S, { depth: w * 0.06, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -w * 0.06), P = g.attributes.position; for (let i = 0; i < P.count; i++) g.attributes.uv.setXY(i, 0.5 + P.getX(i) / w * 0.985, 0.5 + P.getY(i) / h * 0.985);
    const mk = active => { const c = document.createElement('canvas'); c.width = 256; c.height = 290; drawShield(c.getContext('2d'), 256, 290, emblem, active); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.fest = true; return t; };
    const mat = new THREE.MeshLambertMaterial({ map: mk(false), emissive: 0x222222 });
    const m = new THREE.Mesh(g, mat); m.userData.activeMap = mk(true);
    m.userData.activate = () => { mat.map = m.userData.activeMap; mat.emissive.set({ eule: 0x3a2206, tribar: 0x24104a, mond: 0x1c2a40 }[emblem] || 0x551111); mat.needsUpdate = true; };
    return m;
  }

  // Wandfackel: Eisenplatte, geschwungener Arm, Ring und Korb mit Pechkopf
  torch(x, y, z, ry = 0, { light = true, intensity = 7, dist = 11 } = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; this.add(g); g.updateMatrixWorld(true);
    const k = new Kit(), I = MAT.iron; k.at(x, y, z, 0, ry); k.box(0.13, 0.46, 0.035, I, { y: -0.02, z: -0.045, tint: 1.1 }); k.box(0.07, 0.12, 0.03, I, { y: 0.26, z: -0.045, topX: 0.004 }); k.box(0.07, 0.10, 0.03, I, { y: -0.3, z: -0.045 }); for (const yy of [0.15, -0.19]) k.box(0.035, 0.035, 0.03, I, { y: yy, z: -0.02, topX: 0.012, topZ: 0.008, tint: 1.5 });
    const arm = [[-0.03, -0.16], [0.07, -0.19], [0.17, -0.16], [0.25, -0.08], [0.28, 0.02]]; for (let i = 0; i < arm.length - 1; i++) { const [z0, y0] = arm[i], [z1, y1] = arm[i + 1], l = Math.hypot(z1 - z0, y1 - y0), b = k.m.clone(); k.m.multiply(new THREE.Matrix4().makeRotationX(-Math.atan2(y1 - y0, z1 - z0)).setPosition(0, (y0 + y1) / 2, (z0 + z1) / 2)); k.nm.setFromMatrix4(k.m); k.box(0.034, 0.034, l + 0.02, I); k.m.copy(b); k.nm.setFromMatrix4(b); }
    k.box(0.024, 0.024, 0.3, I, { y: 0.1, z: 0.11 });
    const p = V3(0, 0, 0.28).applyMatrix4(k.m); k.at(p.x, p.y, p.z, 0, ry); k.lathe([[0.012, -0.36], [0.034, -0.3], [0.045, 0.16]], 7, MAT.wood, { ring: true }); k.lathe([[0.058, 0.02], [0.066, 0.02], [0.066, 0.06], [0.058, 0.06]], 10, I, { ring: true }); k.lathe([[0.045, 0.12], [0.085, 0.2], [0.1, 0.3]], 9, I, { ring: true, tint: 0.9 }); k.lathe([[0.1, 0.27], [0.106, 0.3], [0.09, 0.31]], 9, I, { ring: true, tint: 1.3 }); k.lathe([[0.088, 0.27], [0.06, 0.345], [0.001, 0.36]], 7, KOHLE, { weich: false });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; k.box(0.014, 0.12, 0.014, I, { x: Math.sin(a) * 0.105, y: 0.35, z: Math.cos(a) * 0.105 }); }
    this.kit(k);
    let l = null; if (light) l = this.light({ position: g.localToWorld(V3(0, 0.6, 0.5)), color: new THREE.Color(0xff9a45), intensity: intensity * 2.5, distance: dist * 1.25, decay: 1.4, owner: g });
    const f = this.flame(p.x, p.y + 0.29, p.z, 1.15, g); f.l = l; f.i = intensity * 2.5; return g;
  }
  lamp(x, y, z, color = 0xffd9a0, intensity = 10, dist = 16) { return this.light({ position: new THREE.Vector3(x, y, z), color: new THREE.Color(color), intensity: intensity * 2.5, distance: dist * 1.25, decay: 1.3 }); }
  // Laterne auf Pfosten (für Wege und Höfe)
  lantern(x, z, { intensity = 6, dist = 11 } = {}) {
    const gy = this.gy(x, z), k = new Kit(), I = MAT.iron, W = MAT.woodDark; k.at(x, gy, z); k.ground = gy; k.box(0.17, 2.55, 0.17, W, { y: 1.2, topX: 0.06, topZ: 0.06, seed: x }); k.box(0.2, 0.06, 0.2, W, { y: 2.5, topX: 0.05, topZ: 0.05 }); k.box(0.62, 0.09, 0.09, W, { x: 0.22, y: 2.36, seed: x + 1 });
    k.at(x + 0.17, gy + 2.2, z, 0, 0, 0.75); k.box(0.36, 0.06, 0.06, W, { seed: 3 }); for (const [a, b, r] of [[0.16, 0.1, 1], [-0.13, 0.14, 2], [0.02, -0.18, 3]]) { k.at(x + a, gy + 0.05, z + b, 0, r); k.box(0.24, 0.24, 0.2, mono(MAT.stone2), { topX: 0.08, topZ: 0.07, seed: r }); }
    const lx = x + 0.45, ly = gy + 2.0; k.at(lx, ly, z); k.lathe([[0.012, 0.26], [0.012, 0.34]], 5, I); k.lathe([[0.17, 0.16], [0.16, 0.18], [0.03, 0.28]], 6, I, { weich: false }); k.lathe([[0.001, 0.165], [0.17, 0.16]].reverse(), 6, I, { weich: false }); k.lathe([[0.1, -0.19], [0.14, -0.16], [0.14, -0.13], [0.001, -0.13]], 6, I, { weich: false }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.box(0.016, 0.31, 0.016, I, { x: Math.sin(a) * 0.135, y: 0.02, z: Math.cos(a) * 0.135 }); } k.lathe([[0.142, 0.03], [0.142, 0.045]], 6, I, { weich: false }); this.kit(k);
    const l = this.light({ position: V3(lx, gy + 2.05, z), color: new THREE.Color(0xff9a45), intensity: intensity * 2.5, distance: dist * 1.25, decay: 1.4 }); const f = this.flame(lx, ly - 0.12, z, 0.6); f.l = l; f.i = intensity * 2.5; this.collider(x - 0.2, z - 0.2, x + 0.2, z + 0.2, gy, gy + 2.4);
  }
  rockGeo(r, detail = 1, jit = 0.28, seed = 1) {
    let g = new THREE.IcosahedronGeometry(r, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
    const p = g.attributes.position; let s = seed * 999;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < p.count; i++) { const k = 1 + (rnd() - 0.5) * 2 * jit; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    g = g.toNonIndexed(); g.computeVertexNormals(); return g;
  }
  rock(x, y, z, r, { sy = 0.7, mat = MAT.rock, collide = false, seed } = {}) {
    const m = this.mesh(this.rockGeo(r, 1, 0.3, seed ?? Math.floor(rnd() * 1000) + 1), mat, x, y, z, { ry: rnd() * 6 }); m.scale.y = sy;
    if (collide) this.colliderC(x, z, r * 0.82, y - r * sy, y + r * sy);
    this.staticMeshes.push(m); return m;
  }
  // Unregelmäßige Felswand aus Blöcken entlang einer Linie; inward = Richtung ins Rauminnere, skip = [[von, bis], …] entlang der Linie
  boulderWall(x0, z0, x1, z1, { inward = [0, 0], h = 7, rMin = 1.5, rMax = 3, depth = 1.3, step = 2.3, skip = [], seed = 1, mats = [MAT.rock, MAT.rock2] } = {}) {
    let sd = seed * 7919; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, horiz = Math.abs(ux) > Math.abs(uz);
    for (let d = 0; d <= len; d += step * (0.7 + rnd() * 0.6)) {
      const px = x0 + ux * d, pz = z0 + uz * d, a = horiz ? px : pz; if (skip.some(([s, e]) => a > s && a < e)) { rnd(); rnd(); rnd(); continue; }
      const r = rMin + rnd() * (rMax - rMin), off = (rnd() - 0.25) * depth, bx = px + inward[0] * off + (rnd() - 0.5), bz = pz + inward[1] * off + (rnd() - 0.5);
      this.rock(bx, r * 0.45, bz, r, { sy: 1.1 + rnd() * 0.7, mat: mats[Math.floor(rnd() * mats.length)], seed: Math.floor(rnd() * 900) + 1 }); this.colliderC(bx, bz, r * 0.8, -1, h);
      if (h > r * 2) this.rock(px + inward[0] * (rnd() * depth * 0.8) + (rnd() - 0.5), h - r * 0.7 - rnd(), pz + inward[1] * (rnd() * depth * 0.8) + (rnd() - 0.5), r * (0.8 + rnd() * 0.5), { sy: 1.0, mat: mats[Math.floor(rnd() * mats.length)], seed: Math.floor(rnd() * 900) + 1 });
    }
  }
  // Verformte Felsdecke mit Stalaktiten
  caveCeiling(x0, z0, x1, z1, y, { drop = 2.2, step = 2, seed = 3, stal = 40 } = {}) {
    const nz = (x, z) => Math.sin(x * 0.31 + seed) * Math.cos(z * 0.27 - seed) * 0.5 + Math.sin(x * 0.83 + z * 0.61) * 0.3 + Math.sin(x * 1.7 - z * 1.3) * 0.2;
    const edge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z), hf = (x, z) => y - (nz(x, z) * 0.5 + 0.5) * drop - Math.max(0, 3.5 - edge(x, z)) * 0.55;
    const pos = []; for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) { const a = [x, hf(x, z), z], b = [x + step, hf(x + step, z), z], c = [x, hf(x, z + step), z + step], d = [x + step, hf(x + step, z + step), z + step]; pos.push(...a, ...b, ...c, ...b, ...d, ...c); } // Dreiecke zeigen nach unten
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = this.mesh(g, MAT.rock2, 0, 0, 0, { cast: false }); this.staticMeshes.push(m);
    let sd = seed * 131; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < stal; i++) { const x = x0 + 2 + rnd() * (x1 - x0 - 4), z = z0 + 2 + rnd() * (z1 - z0 - 4), L = 0.5 + rnd() * 1.6; const st = this.mesh(new THREE.ConeGeometry(0.12 + rnd() * 0.22, L, 5), i % 2 ? MAT.rock : MAT.rock2, x, hf(x, z) - L / 2 + 0.1, z, { cast: false }); st.rotation.x = Math.PI; this.staticMeshes.push(st); }
    return m;
  }
  // Bäume: hier nur Standort und Kollision; die Netze baut src/gfx/nature.js aus E.treeSpots
  tree(x, z, s = 1) { const gy = this.gy(x, z) - 0.05; this.treeSpots.push({ x, y: gy, z, s }); const c = this.collider(x - 0.35 * s, z - 0.35 * s, x + 0.35 * s, z + 0.35 * s, gy, gy + 5); c.noTop = true; }
  bigTree(x, z, s = 1) { const gy = this.gy(x, z); this.treeSpots.push({ x, y: gy, z, s, big: true }); this.collider(x - 0.5 * s, z - 0.5 * s, x + 0.5 * s, z + 0.5 * s, 0, 5).noTop = true; }
  treeMesh({ x, y, z, s }) { this.model(s > 1.05 ? 'kn_tree_large' : 'kn_tree_small', { x, y, z, ry: x * 7 + z, s: 3.2 * s }); }
  bigTreeMesh({ x, y, z, s }) { this.mesh(new THREE.CylinderGeometry(0.35 * s, 0.5 * s, 3 * s, 7), MAT.trunk, x, y + 1.5 * s, z); for (let i = 0; i < 5; i++) { const a = i * 1.3; this.mesh(this.rockGeo(1.6 * s, 0, 0.25, i + 3), i % 2 ? MAT.leaf : MAT.leaf2, x + Math.cos(a) * 1.1 * s, y + (3.6 + (i % 2) * 0.8) * s, z + Math.sin(a) * 1.1 * s); } }
  crate(x, z, s = 1, y = 0, ry = 0) { const km = this.model('kk_box', { x, y, z, ry, s: s / 1.5 }); if (km) { this.collider(x - s * 0.6, z - s * 0.6, x + s * 0.6, z + s * 0.6, y, y + s); return this.searchable(km, s < 0.85 ? 'Kleine Kiste' : 'Große Kiste'); } const m = this.box(s, s, s, x, y + s / 2, z, MAT.wood, { ry }); this.box(s * 1.02, s * 0.12, s * 1.02, x, y + s * 0.5, z, MAT.woodDark, { ry }); this.collider(x - s * 0.6, z - s * 0.6, x + s * 0.6, z + s * 0.6, y, y + s); return this.searchable(m, 'Kiste'); }
  barrel(x, z, y = 0) { const km = this.model('kk_barrel', { x, y, z, ry: x * 3, s: 0.5 }); if (km) { this.colliderC(x, z, 0.45, y, y + 1); return this.searchable(km, 'Fass'); } const bm = this.mesh(new THREE.CylinderGeometry(0.4, 0.4, 1, 8), MAT.wood, x, y + 0.5, z); for (const hy of [0.2, 0.8]) this.mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 8), MAT.iron, x, y + hy, z); this.colliderC(x, z, 0.42, y, y + 1); return this.searchable(bm, 'Fass'); }
  table(x, z, y = 0, w = 2, d = 1, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; this.add(g);
    if (!this.model('kk_table', { sx: w / 2, sy: 0.9, sz: d / 2, parent: g })) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), MAT.wood); top.position.y = 0.85; top.castShadow = true; top.receiveShadow = true; g.add(top);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.1), MAT.woodDark); l.position.set(sx * (w / 2 - 0.1), 0.42, sz * (d / 2 - 0.1)); g.add(l); }
    }
    const ex = Math.abs(Math.cos(ry)) * w / 2 + Math.abs(Math.sin(ry)) * d / 2, ez = Math.abs(Math.sin(ry)) * w / 2 + Math.abs(Math.cos(ry)) * d / 2;
    this.collider(x - ex, z - ez, x + ex, z + ez, y, y + 0.9); return g;
  }
  chair(x, z, y = 0, ry = 0) { if (this.model('kk_chair', { x, y, z, ry: ry + Math.PI / 2, s: 0.85 })) return; const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; this.add(g); const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), MAT.wood); s.position.y = 0.48; g.add(s); const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.08), MAT.wood); b.position.set(0, 0.8, -0.22); g.add(b); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.06), MAT.woodDark); l.position.set(sx * 0.2, 0.24, sz * 0.2); g.add(l); } }
  lectern(x, z, ry, docId, y = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; this.add(g);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.05, 0.25), MAT.woodDark); p.position.y = 0.52; p.castShadow = true; g.add(p);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 0.62), MAT.wood); t.position.set(0, 1.1, 0); t.rotation.x = -0.5; g.add(t);
    if (this.model('bl_lectern', { parent: g })) { p.material = INVIS; t.material = INVIS; p.castShadow = false; t.castShadow = false; t.rotation.x = 0.5; } // Klickfläche folgt der Neigung der Pultplatte
    this.collider(x - 0.45, z - 0.45, x + 0.45, z + 0.45, y, y + 1.2);
    if (docId) this.doc(docId, { x: 0, y: 1.14, z: 0.03, rx: 0.5 - Math.PI / 2, w: 0.75, frame: false, parent: g });
    if (docId && this.dran(docId)) this.interact(t, { label: `Lesen: ${DOCS[docId].title}`, use: () => this.api.showDoc(docId) }); // auch der Pultrand führt zum Blatt
    return g;
  }
  // Achteckiger Pfeiler mit Basis und Kapitell; unter einem Gewölbe sitzt das Kapitell auf Kämpferhöhe
  pillar(x, z, y = 0, h = 5, r = 0.45, mat = MAT.stone) {
    const k = new Kit(), st = mono(mat), hc = h > 5 ? h - 1.7 : h - 0.35; k.at(x, y, z, 0, Math.PI / 8); k.ground = y; this.pillars.push({ x, z, y }); const f = { weich: false, ring: true }, R = r * 1.02;
    k.lathe([[R * 1.45, -0.05], [R * 1.45, 0.2], [R * 1.34, 0.26], [R * 1.34, 0.4], [R * 1.08, 0.56]], 8, st, f); k.lathe([[R * 1.02, 0.5], [R * 0.94, hc - 0.2]], 8, mat, { weich: false }); k.lathe([[R * 0.94, hc - 0.34], [R * 1.08, hc - 0.3], [R * 1.08, hc - 0.22], [R * 0.95, hc - 0.18], [R * 1.35, hc + 0.08], [R * 1.42, hc + 0.1], [R * 1.42, hc + 0.26], [R * 0.8, hc + 0.3]], 8, st, f); if (h > hc + 0.4) k.lathe([[R * 0.8, hc + 0.25], [R * 0.8, h + 0.02]], 8, mat, { weich: false });
    this.kit(k); this.collider(x - r, z - r, x + r, z + r, y, y + h);
  }
  arch(x, z, ry = 0, w = 3, h = 4) { // gemauerter Torbogen: zwei Pfeiler, Rundbogen aus Keilsteinen, Decksteine
    const k = new Kit(), st = mono(MAT.stone2), sw = Math.abs(Math.sin(ry)) > 0.5, gy = this.gy(x, z), r = w / 2 - 0.35, ys = h - r, top = h + 0.62; k.ground = 0; k.at(x, 0, z, 0, ry);
    for (const s of [-1, 1]) { k.box(0.98, 0.5, 0.98, st, { x: s * w / 2, y: 0.1, seed: s }); k.box(0.98, 0.12, 0.98, st, { x: s * w / 2, y: 0.41, topX: 0.36, topZ: 0.36, seed: s, skip: 'y' }); let yy = 0.44, n = 0; while (yy < ys - 0.05) { const bh = Math.min(ys - yy, 0.36 + 0.14 * hash(n, s, x)); k.box(0.7 + 0.03 * (n % 2), bh - 0.012, 0.7 + 0.03 * ((n + 1) % 2), st, { x: s * w / 2, y: yy + bh / 2, seed: n + s * 9, tint: 0.85 + 0.35 * hash(n, s) }); yy += bh; n++; } k.box(0.86, 0.16, 0.86, st, { x: s * w / 2, y: ys + 0.0, tint: 1.1 });
      const px = x + (sw ? 0 : s * w / 2), pz = z + (sw ? s * w / 2 : 0); this.collider(px - 0.35, pz - 0.35, px + 0.35, pz + 0.35, 0, h); }
    const N = 13, d = 0.33; for (let i = 0; i < N; i++) { const a0 = Math.PI * i / N + 0.012, a1 = Math.PI * (i + 1) / N - 0.012, key = i === (N - 1) / 2, ro = r + (key ? 0.62 : 0.46), zz = key ? d + 0.06 : d, P = (a, q, e) => [Math.cos(a) * q, ys + Math.sin(a) * q, e], tn = 0.85 + 0.35 * hash(i, x), l = (a1 - a0) * ro, uu = i * 1.3;
      for (const e of [zz, -zz]) { const q = [P(a0, r, e), P(a0, ro, e), P(a1, ro, e), P(a1, r, e)]; if (e < 0) q.reverse(); k.face(q, (([a, b, c, d]) => [a, d, c, b])(cellUV(uu)), st, tn); } k.face([P(a0, r, -zz), P(a0, r, zz), P(a1, r, zz), P(a1, r, -zz)], [[uu, 0], [uu, 0.7], [uu + l, 0.7], [uu + l, 0]], st, tn * 0.8); for (const [a, q] of [[a0, 0], [a1, 1]]) { const e = [P(a, r, zz), P(a, r, -zz), P(a, ro, -zz), P(a, ro, zz)]; if (q) e.reverse(); k.face(e, [[0, 0], [0.6, 0], [0.6, 0.4], [0, 0.4]], st, tn * 0.8); } }
    const M = 14, W2 = w / 2 + 0.35, zz = 0.28; for (let i = 0; i < M; i++) { const a0 = Math.PI * i / M, a1 = Math.PI * (i + 1) / M, O = a => { const c = Math.cos(a), s = Math.sin(a), q = Math.min(W2 / Math.max(1e-4, Math.abs(c)), (top - ys) / Math.max(1e-4, s)); return [c * q, ys + s * q]; }, I = a => [Math.cos(a) * (r + 0.4), ys + Math.sin(a) * (r + 0.4)], A = I(a0), B = O(a0), C = O(a1), D = I(a1); for (const e of [zz, -zz]) { let q = [A, B, C, D].map(p => [p[0], p[1], e]); if (e < 0) q.reverse(); k.face(q, q.map(p => [p[0], p[1]]), MAT.stone2); } } // Zwickel
    for (const s of [-1, 1]) k.box(0.02, top - ys, 2 * zz, MAT.stone2, { x: s * (W2 - 0.011), y: (top + ys) / 2 }); k.box(w + 1.05, 0.16, 0.8, st, { y: top + 0.08, tint: 1.05 }); k.box(w + 1.05, 0.16, 0.8, st, { y: top + 0.24, topZ: 0.06, tint: 1.05, skip: 'y' }); this.kit(k);
  }
  // Giebeldach: First entlang x (Länge L), Spannweite span entlang z, Höhe h; Schieferdeckung, Ortgang und First aus Holz und Stein, Sparrenköpfe
  gableRoof(cx, y, cz, L, span, h, { gable = MAT.stone3 } = {}) {
    const half = span / 2, sl = Math.hypot(half, h), X = L / 2 + 0.38, dy = -h / sl, dz = half / sl, over = 0.5, th = 0.13, k = new Kit(), W = MAT.woodDark; k.at(cx, y, cz); k.ground = y - 5;
    for (const s of [-1, 1]) { const E = [sl + over], p = (t, o) => [h + dy * t + dz * o, s * (dz * t - dy * o)], q = (a, b, c, d, m, uv, tn) => { let P = [[-X, ...a], [X, ...b], [X, ...c], [-X, ...d]]; if (s < 0) { P = P.map(r => [-r[0], r[1], r[2]]); } k.face(P, uv, m, tn); }, e = E[0];
      q(p(e, th), p(e, th), p(0, th), p(0, th), MAT.roof, [[0, 0], [2 * X, 0], [2 * X, e], [0, e]], 1); q(p(e, 0), p(e, 0), p(e, th), p(e, th), MAT.roof, [[0, 0], [2 * X, 0], [2 * X, 0.1], [0, 0.1]], 0.7); { let P = [[-X, ...p(0, 0)], [X, ...p(0, 0)], [X, ...p(e, 0)], [-X, ...p(e, 0)]]; if (s < 0) P = P.map(r => [-r[0], r[1], r[2]]); k.face(P, [[0, 0], [2 * X, 0], [2 * X, e], [0, e]], MAT.wood, 0.7); }
      const ang = Math.atan2(h, half), mid = p(e / 2, 0.02), n = Math.round(L / 0.9); for (const sx of [-1, 1]) { const M = new THREE.Matrix4().makeRotationX(s * ang).setPosition(cx + sx * (X + 0.02), y + mid[0], cz + mid[1]); k.m.copy(M); k.nm.setFromMatrix4(M); k.box(0.09, 0.3, e + 0.08, W, { seed: sx + s }); }
      for (let i = 0; i <= n; i++) { const c = p(e - 0.3, -0.07), M = new THREE.Matrix4().makeRotationX(s * ang).setPosition(cx - L / 2 + L * i / n, y + c[0], cz + c[1]); k.m.copy(M); k.nm.setFromMatrix4(M); k.box(0.1, 0.13, 0.7, W, { seed: i }); } k.at(cx, y, cz); }
    const nr = Math.round(2 * X / 0.5); for (let i = 0; i < nr; i++) { k.at(cx - X + (i + 0.5) * 2 * X / nr, y + h + 0.13, cz); k.box(2 * X / nr - 0.02, 0.18, 0.34, mono(MAT.stoneDark), { topZ: 0.07, seed: i, tint: 0.9 + 0.3 * hash(i, 7) }); }
    k.at(cx, y, cz, 0, Math.PI / 2); for (const s of [-1, 1]) { const zz = s * (L / 2 - 0.02), t = [[-half, 0, zz], [half, 0, zz], [0, h, zz]], b = t.map(q => [q[0], q[1], zz - s * 0.34]); if (s < 0) t.reverse(); else b.reverse(); for (const f of [t, b]) k.face(f, f.map(q => [q[0], q[1]]), gable); k.box(0.16, 0.7, 0.1, W, { x: 0, y: h - 0.35, z: s * (X + 0.02) }); { k.m.multiply(new THREE.Matrix4().makeTranslation(0, h * 0.36, s * (L / 2 + 0.0))); k.nm.setFromMatrix4(k.m); const R = 0.3; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; const m0 = k.m.clone(); k.m.multiply(new THREE.Matrix4().makeRotationZ(a)); k.nm.setFromMatrix4(k.m); k.box(0.17, 0.16, 0.12, mono(gable), { y: R + 0.06, seed: i, tint: 1 + 0.3 * hash(i) }); k.m.copy(m0); } k.box(R * 1.5, R * 1.5, 0.03, DUNKEL); k.at(cx, y, cz, 0, Math.PI / 2); } }
    this.kit(k);
  }
  grave(x, z, ry = 0) { const gy = this.gy(x, z); this.box(0.7, 1.2, 0.18, x, gy + 0.5, z, MAT.stoneDark, { ry }).rotation.z = (Math.sin(x * 9 + z) * 0.12); this.box(0.8, 0.3, 1.6, x + Math.sin(ry) * 0.8, gy + 0.02, z + Math.cos(ry) * 0.8, MAT.rock2, { ry, cast: false }); this.collider(x - 0.4, z - 0.4, x + 0.4, z + 0.4, gy, gy + 1); }
  spiralStairs(x, z, y0, y1, r = 2.2) {
    this.mesh(new THREE.CylinderGeometry(0.3, 0.3, y1 - y0, 8), MAT.stone, x, (y0 + y1) / 2, z);
    const n = Math.round((y1 - y0) / 0.4);
    for (let i = 0; i < n; i++) { const a = i * 0.5, yy = y0 + (i + 0.5) * ((y1 - y0) / n); const m = this.box(r, 0.18, 0.8, x + Math.cos(a) * r / 2, yy, z + Math.sin(a) * r / 2, MAT.wood); m.rotation.y = -a; }
    this.collider(x - r, z - r, x + r, z + r, y0, y1);
  }
  // Deko-Modell an einer Wand / am Boden (ohne Kollision, außer collide = [hx, hz, h])
  deco(key, x, y, z, ry = 0, s = 1, collide) { const m = this.model(key, { x, y, z, ry, s }); if (m && collide) this.collider(x - collide[0], z - collide[1], x + collide[0], z + collide[1], y, y + collide[2]); return m; }
  ghost(x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); this.add(g);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), MAT.ghost); b.position.y = 0.9; g.add(b);
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.2, 10, 1, true), MAT.ghost); t.position.y = 0.3; t.rotation.x = Math.PI; g.add(t);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), MAT.black); e.position.set(s * 0.15, 1.0, 0.4); g.add(e); }
    this.light({ position: new THREE.Vector3(x, y + 1, z), color: new THREE.Color(0xbfd8ff), intensity: 8, distance: 9, decay: 1.5, owner: g });
    this.ghosts = [...(this.ghosts || []), g]; return g;
  }
}
