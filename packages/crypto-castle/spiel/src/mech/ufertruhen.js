// Zwei Stationen am Ufer der Höhle: Pixeltafel (chestA, nur ohne Modul ASCII) und Strandorgel (chestB). Angemeldet in raum/finale.js. Vertrag: siehe core.js.
import * as THREE from 'three';
import { MM, damp } from './core.js';
import { drum, lever, cyl } from './drums.js';

const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mod = (a, b) => ((a % b) + b) % b;
const later = (ms, f) => new Promise(r => setTimeout(() => { f && f(); r(); }, ms));
// ---- Oberflächen: drei kachelbare Graustufen-Reliefs (Holz, Metall, Stein), eingefärbt je Material
function relief(kind) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S), d = im.data;
  const h = (i, j, n, s) => { let v = (mod(i, n) * 374761393 + mod(j, n) * 668265263 + s * 982451653) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967295; };
  const nz = (u, v, n, s, m = n) => { const X = u * n, Y = v * m, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), q = (p, r) => h(mod(p, n) + mod(r, m) * 131, 0, 1e9, s); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = i / S, v = j / S; let k;
    if (kind === 'wood') { const w = nz(u, v, 5, 1, 2) * 0.7 + nz(u, v, 14, 2, 3) * 0.3, r = Math.abs(((w * 7 + u * 4) % 1) - 0.5) * 2; k = 0.62 + 0.3 * r + 0.1 * nz(u, v, 64, 3, 4) - (nz(u, v, 24, 9, 2) > 0.86 ? 0.22 : 0); } // Maserung läuft in v-Richtung
    else if (kind === 'metal') { let m1 = 9, m2 = 9; const n = 9, X = u * n, Y = v * n, a = Math.floor(X), b = Math.floor(Y); for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const px = a + p + h(a + p, b + q, n, 5), py = b + q + h(a + p, b + q, n, 6), l = Math.hypot(px - X, py - Y); if (l < m1) { m2 = m1; m1 = l; } else if (l < m2) m2 = l; } k = 0.78 + 0.14 * Math.min(1, (m2 - m1) * 2.2) * (1 - m1 * 0.35) + 0.08 * nz(u, v, 6, 7); } // gehämmert
    else { k = 0.52 + 0.24 * nz(u, v, 4, 11) + 0.16 * nz(u, v, 9, 12) + 0.12 * nz(u, v, 22, 13); k -= 0.05 * clamp(nz(u, v, 13, 14) * 6 - 4.4, 0, 1); }
    const e = clamp(k, 0, 1) * 255, o = (j * S + i) * 4; d[o] = d[o + 1] = d[o + 2] = e; d[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.fest = true; return t;
}
let KM = null;
function mats() {
  if (KM) return KM; const T = { wood: relief('wood'), metal: relief('metal'), stone: relief('stone') };
  const m = (t, color, metalness, roughness, bump = 0.6, env = 0.9) => new THREE.MeshStandardMaterial({ color, map: T[t], bumpMap: T[t], bumpScale: bump, metalness, roughness, envMap: MM.env || null, envMapIntensity: env });
  return (KM = { T, iron: m('metal', 0x5b5f69, 0.7, 0.52, 0.9), black: m('metal', 0x2b2c31, 0.55, 0.6, 1), steel: m('metal', 0x949ca6, 0.85, 0.46, 0.6, 0.7), brass: m('metal', 0xd6a049, 0.85, 0.42, 0.6, 0.7), copper: m('metal', 0xc06c3e, 0.85, 0.45, 0.6, 0.75), green: m('metal', 0x6fa890, 0.45, 0.6, 1.2), gold: m('metal', 0xf0b845, 0.9, 0.34, 0.6, 0.8),
    oak: m('wood', 0xa5703f, 0, 0.75, 1.4, 0.25), oakDark: m('wood', 0x5f3c22, 0, 0.82, 1.4, 0.2), drift: m('wood', 0x85786a, 0, 0.9, 1.6, 0.2), rope: m('wood', 0xa98a55, 0, 0.95, 1.6, 0.1),
    stone: m('stone', 0xa39b8c, 0, 0.9, 1.6, 0.2), slate: m('stone', 0x4c5058, 0.05, 0.75, 1.6, 0.35), bone: m('stone', 0xc9ba96, 0, 0.6, 0.5, 0.35), cells: m('stone', 0xffffff, 0, 0.7, 1.2, 0.3) });
}
// UV in Metern aus der Hauptrichtung der Fläche: kein Verzerren, egal wie groß das Teil ist
function uvMeter(geo, scale = 2.2) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) { const ax = [0, 0, 0]; for (let k = 0; k < 3; k++) { ax[0] += Math.abs(n.getX(i + k)); ax[1] += Math.abs(n.getY(i + k)); ax[2] += Math.abs(n.getZ(i + k)); } const a = ax.indexOf(Math.max(...ax)); for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k); uv[(i + k) * 2] = (a === 0 ? z : x) * scale; uv[(i + k) * 2 + 1] = (a === 1 ? z : y) * scale; } }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
const long = geo => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); return geo; }; // Maserung quer legen
// fasst alle festen Netze unter g je Material zusammen (skip: bewegliche Gruppen)
function bake(g, skip = []) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), del = [];
  const walk = o => { if (skip.includes(o) || o.userData.dyn) return; if (o.isMesh && !o.material.transparent && o.material.visible) { let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(inv.clone().multiply(o.matrixWorld)); const w = o.material.map && KM && Object.values(KM).includes(o.material); if (w) { uvMeter(q); if (o.userData.quer) long(q); } if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(q); del.push(o); } o.children.slice().forEach(walk); };
  walk(g); del.forEach(o => o.parent.remove(o));
  for (const [mat, L] of by) { const n = L.reduce((a, q) => a + q.attributes.position.count, 0), geo = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const A = new Float32Array(n * s); let o = 0; for (const q of L) { const a = q.attributes[k]; if (a) A.set(a.array.subarray(0, a.count * s), o); o += q.attributes.position.count * s; } geo.setAttribute(k, new THREE.BufferAttribute(A, s)); } const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
// ausgeschnittene Platte mit gefaster Kante; pts: Eckpunkte gegen den Uhrzeigersinn, Vorderseite bei z = 0
function plate(pts, d, m, z = 0, b = 0.008, holes = []) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); holes.forEach(h => s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))))); const q = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 8 }); q.translate(0, 0, -(d - b)); return mesh(q, m, 0, 0, z); }
// Quader mit gebrochenen Kanten (Mitte im Ursprung)
function bar(w, h, d, m, x = 0, y = 0, z = 0, b = 0.008) { b = Math.min(b, w * 0.3, h * 0.3, d * 0.3); const o = plate([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, m, 0, b); o.geometry.translate(0, 0, d / 2); o.position.set(x, y, z); if (w > h * 1.5) o.userData.quer = true; return o; }
const lathe = (pts, m, n = 14) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), m);
const rivet = (x, y, z, r, m) => { const o = mesh(new THREE.SphereGeometry(r, 8, 5, 0, 2 * PI, 0, PI / 2), m, x, y, z); o.rotation.x = PI / 2; return o; };
const HID = new THREE.MeshBasicMaterial({ visible: false }), GHOST = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
const hit = (w, h, x = 0, y = 0, z = 0.1, m = HID) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); return o; }; // großzügige Trefferfläche
const root = () => { const g = new THREE.Group(); g.userData.mechRoot = true; return g; };
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p && p.add(g); return g; };
// ---- Beschriftung: alle festen Texte eines Apparats auf einer Leinwand und in einem Netz
function labels(px = 460) {
  const L = []; return { add(t, x, y, z, w, h, o = {}) { L.push({ t: String(t), x, y, z, w, h, ...o }); return this; },
    build(g, lit = true) {
      const W = 1024, P = 4; let X = 0, Y = 0, R = 0; for (const l of L) { l.iw = Math.min(W - P, Math.ceil(l.w * px)); l.ih = Math.ceil(l.h * px); if (X + l.iw + P > W) { X = 0; Y += R + P; R = 0; } l.X = X; l.Y = Y; X += l.iw + P; R = Math.max(R, l.ih); }
      const H = Y + R + P, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), pos = [], uv = [], nor = [], idx = [];
      L.forEach((l, i) => { x.save(); x.beginPath(); x.rect(l.X, l.Y, l.iw, l.ih); x.clip(); if (l.bg) { x.fillStyle = l.bg; x.fillRect(l.X, l.Y, l.iw, l.ih); x.strokeStyle = l.rim || 'rgba(0,0,0,.45)'; x.lineWidth = 5; x.strokeRect(l.X, l.Y, l.iw, l.ih); }
        const N = l.t.split('\n'), fam = l.font || '"Cinzel", Georgia, serif', wt = l.weight || 700; let f = l.ih / N.length * (l.k || 0.72); x.font = `${wt} ${f}px ${fam}`; const mw = Math.max(...N.map(s => x.measureText(s).width)), lim = l.iw - 8; if (mw > lim) { f *= lim / mw; x.font = `${wt} ${f}px ${fam}`; }
        x.fillStyle = l.fg || '#f3dfae'; x.textAlign = l.align || 'center'; x.textBaseline = 'middle'; const tx = l.align === 'left' ? l.X + 4 : l.align === 'right' ? l.X + l.iw - 4 : l.X + l.iw / 2; N.forEach((s, k) => x.fillText(s, tx, l.Y + l.ih * (k + 0.5) / N.length + f * 0.05)); x.restore();
        const b = i * 4; for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(l.x + a * l.w / 2, l.y + e * l.h / 2, l.z); nor.push(0, 0, 1); uv.push((l.X + (a > 0 ? l.iw : 0)) / W, 1 - (l.Y + (e > 0 ? 0 : l.ih)) / H); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.fest = true; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx);
      const m = new THREE.Mesh(q, new (lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial)({ map: t, transparent: true, depthWrite: false })); m.renderOrder = 1; g.add(m); return m;
    } };
}
// ---- Wechselnde Zeichen: ein gemeinsamer Zeichenatlas, je Anzeige ein Netz
const GC = ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ–#:;<=>?₂₁₀'; let GA = null; const GW = {}, GM = {};
function glyphMat(color, lit) {
  if (!GA) { const S = 128, c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; [...GC].forEach((ch, i) => { let f = 122; x.font = `700 ${f}px Cinzel, Georgia, serif`; while (x.measureText(ch).width > S - 6 && f > 30) { f -= 4; x.font = `700 ${f}px Cinzel, Georgia, serif`; } x.save(); x.beginPath(); x.rect(i % 8 * S + 1, Math.floor(i / 8) * S + 1, S - 2, S - 2); x.clip(); x.fillText(ch, (i % 8 + 0.5) * S - (ch === 'Q' ? 8 : 0), (Math.floor(i / 8) + 0.5) * S + 6); x.restore(); GW[ch] = x.measureText(ch).width / S; }); GA = new THREE.CanvasTexture(c); GA.fest = true; GA.colorSpace = THREE.SRGBColorSpace; GA.anisotropy = 4; }
  return (GM[color + (lit ? 'l' : '')] ||= new (lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial)({ map: GA, color, transparent: true, depthWrite: false }));
}
function glyphs(n, h, color = 0xffe2a0, { adv = 0.72, lit = false, text = '' } = {}) {
  const q = new THREE.BufferGeometry(), P = new Float32Array(n * 12), N = new Float32Array(n * 12), U = new Float32Array(n * 8), I = []; for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) N[i * 12 + k * 3 + 2] = 1; I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.BufferAttribute(U, 2)); q.setIndex(I); const m = new THREE.Mesh(q, glyphMat(color, lit)); m.renderOrder = 2; let last = null;
  m.set = s => { s = String(s); if (s === last) return m; last = s; const L = [...s], B = L.map(c => (adv ? adv : c === ' ' ? 0.3 : GW[c] + 0.05)), sum = B.reduce((a, b) => a + b, 0); let at = -sum / 2; for (let i = 0; i < n; i++) { const c = Math.max(0, GC.indexOf(L[i] ?? ' ')), x = i < L.length ? (at + (at += B[i])) / 2 * h : 0, w = i < L.length && c ? h / 2 : 0, a = c % 8 / 8, b = 1 - Math.floor(c / 8) / 8; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([e, f], k) => { P[i * 12 + k * 3] = x + e * w; P[i * 12 + k * 3 + 1] = f * w; U[i * 8 + k * 2] = a + (e > 0 ? 0.125 : 0); U[i * 8 + k * 2 + 1] = b - (f > 0 ? 0 : 0.125); }); } q.attributes.position.needsUpdate = q.attributes.uv.needsUpdate = true; q.computeBoundingSphere(); return m; };
  return m.set(text);
}
// Tippen: das erste Zeichen gilt dem gewählten Teil, jedes weitere rückt eins weiter
// Tippen läuft von Feld zu Feld weiter. Liegt die Wahl auf dem Hebel (nach einem Fehlversuch), beginnt es wieder vorn.
const typer = () => { let last = null, off = 0; return (sel, n) => { if (sel !== last) { last = sel; off = 0; } else off++; return mod(Math.max(0, sel) + off, n); }; };
// Hebel samt Zusammenfassung der festen Teile
function pull(g, o, x, y, z, s = 1.25) { const L = lever({ ...o, s }); L.group.position.set(x, y, z); const piv = L.group.children.find(c => c.isGroup); bake(L.group, [piv]); piv.children.length && bake(piv); g.add(L.group); L.group.add(hit(0.2, 0.42, 0, 0, 0.05)); return L; }
const slim = d => { const rot = d.group.children[0], w = rot.children[0]; w.userData.dyn = true; bake(rot); return d; }; // Messingringe einer Walze zu einem Netz
// Nach dem richtigen Hebelzug geht der Apparat sofort in die Endstellung, damit der Code noch in der Nahansicht zu lesen ist
// ctx.fehl(): war der letzte Hebelzug ein Fehlversuch?
const baue = f => c0 => { let m, falsch = false; const c = { ...c0, fehl: () => falsch, check: (...a) => { const ok = c0.check(...a); falsch = !ok; if (ok) m.setSolved(false); return ok; } }; return (m = f(c)); };

// ================================================================ chestA: Pixeltafel, drei Ziffern zu 3 × 5 Steinen. 1 = hell und erhaben, 0 = dunkel und eingelassen
const BILD = ['101101111001001', '111001111100111', '001011101001001'];
export const chestA = baue(ctx => {
  const k = mats(), g = root(), st = grp(g), sv = ctx.load(6) || {}, on = [...(sv.p || '0'.repeat(45))].map(Number), c = 0.125, X = n => -0.715 + Math.floor(n / 15) * (3 * c + 0.075) + (n % 3) * c, Y = n => 0.25 - Math.floor((n % 15) / 3) * c; let done = false, wave = 0, gold = 0, mode = null, lastN = -1, key = -1, focused = false;
  // Schiefertafel in Treibholz, mit Tau verzurrt, auf zwei Pfosten
  st.add(plate([[-0.86, -0.37], [-0.5, -0.385], [0.1, -0.37], [0.58, -0.38], [0.6, 0.0], [0.585, 0.37], [0.0, 0.385], [-0.45, 0.37], [-0.865, 0.38], [-0.875, 0.05]], 0.06, k.slate, -0.03, 0.015));
  const log = (x0, y0, x1, y1, r, z, m = k.drift) => { const l = Math.hypot(x1 - x0, y1 - y0), o = cyl(r, l, m, 9, r * 1.15); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); o.rotation.z = -Math.atan2(x1 - x0, y1 - y0); st.add(o); return o; };
  log(-0.95, 0.385, 0.9, 0.375, 0.04, -0.01); log(-0.93, -0.375, 0.9, -0.385, 0.042, -0.01); log(-0.835, -1.95, -0.82, 0.5, 0.045, -0.055); log(0.56, -1.95, 0.535, 0.5, 0.045, -0.055); log(0.83, -0.5, 0.82, 0.47, 0.036, -0.055); for (const x of [-0.3025, 0.1475]) log(x, -0.36, x, 0.36, 0.017, -0.012);
  for (const x of [-0.825, 0.545, 0.822]) for (const y of [0.38, -0.38]) for (let i = -1; i < 2; i++) for (const s of [-1, 1]) { const o = mesh(new THREE.TorusGeometry(0.056, 0.0085, 5, 12), k.rope, x, y, -0.03); o.rotation.set(0, PI / 2, 0); o.rotation.z = 0; o.rotateX(s * 0.78); o.translateZ(i * 0.017); st.add(o); }
  st.add(bar(0.2, 0.44, 0.03, k.drift, 0.69, 0, -0.045), bar(0.3, 0.05, 0.03, k.drift, 0.69, 0.15, -0.065), bar(0.3, 0.05, 0.03, k.drift, 0.69, -0.15, -0.065)); { const m = mesh(new THREE.SphereGeometry(0.04, 9, 6), k.bone, -0.62, 0.43, 0.0); m.scale.set(1, 0.7, 0.8); st.add(m); } bake(st);
  // 45 Steine als eine Instanzgruppe
  const base = bar(c - 0.01, c - 0.01, 0.05, k.cells, 0, 0, 0, 0.012).geometry; uvMeter(base, 3); const im = new THREE.InstancedMesh(base, k.cells, 45); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(1, 1, 1), hell = new THREE.Color(0xb9a985), dunkel = new THREE.Color(0x15171d), GOLD = new THREE.Color(0xe89a1c), tmp = new THREE.Color(), lv = on.map(v => v), rnd = i => Math.sin(i * 127.1) * 43758.5 % 1; let dirty = true;
  const place = t => { for (let i = 0; i < 45; i++) { const v = 1 - lv[i], f = Math.sin(v * PI), w = Math.sin(clamp(wave * 2 - (X(i) + 0.8) * 0.6, 0, 1) * PI) * 0.03, hi = gold * on[i]; P3.set(X(i), Y(i), 0.012 + rnd(i) * 0.003 - v * 0.02 * (1 - gold) + f * 0.05 + w + hi * 0.035 - gold * (1 - on[i]) * 0.022); E3.set(v * PI, 0, rnd(i + 50) * 0.015); im.setMatrixAt(i, M.compose(P3, Q.setFromEuler(E3), S3)); tmp.copy(hell).multiplyScalar(0.88 + 0.12 * Math.abs(rnd(i + 9))).multiplyScalar(1 - 0.6 * gold * (1 - on[i])).lerp(dunkel, clamp(v * 4 - 1.5, 0, 1)).lerp(GOLD, hi); im.setColorAt(i, tmp); } im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; }; place(0);
  const store = () => ctx.save({ p: on.join('') }), put = (n, v) => { if (done || n < 0 || on[n] === v) return; on[n] = v; dirty = true; ctx.audio.play('click'); store(); };
  const at = p => { for (let n = 0; n < 45; n++) if (Math.abs(p.x - X(n)) < c / 2 && Math.abs(p.y - Y(n)) < c / 2) return n; return -1; };
  const cells = grp(g), parts = on.map((_, n) => { const o = hit(c, c, X(n), Y(n), 0.045, GHOST); cells.add(o); ctx.nenne('stein' + (n + 1), o); return { obj: o, label: `Ziffer ${Math.floor(n / 15) + 1}, Zeile ${Math.floor(n % 15 / 3) + 1}, Spalte ${n % 3 + 1}`, enabled: () => !done, onClick: () => put(n, on[n] ? 0 : 1), step: d => put(n, d > 0 ? 1 : 0),
    onDrag: e => { if (mode === null) { mode = on[n] ? 0 : 1; put(n, mode); P3.copy(e.start); cells.userData.p = e.start.clone(); } const a = cells.userData.p, b = e.local, m = Math.max(1, Math.ceil(a.distanceTo(b) / 0.03)); for (let i = 1; i <= m; i++) put(at(P3.lerpVectors(a, b, i / m)), mode); cells.userData.p = b.clone(); }, onRelease: () => { mode = null; } }; });
  const cursor = grp(g, 0, 0, 0.05); cursor.add(plate([[-c / 2, -c / 2], [c / 2, -c / 2], [c / 2, c / 2], [-c / 2, c / 2]], 0.01, k.gold, 0, 0.003, [[[-0.052, -0.052], [-0.052, 0.052], [0.052, 0.052], [0.052, -0.052]]])); bake(cursor); cursor.visible = false; const ans = [0, 1, 2].map(d => { const q = glyphs(1, 0.08, 0x1c0d04); q.position.set(X(d * 15 + 1), -0.372, 0.062); g.add(q); return q; }), ty = typer();
  const L = pull(g, { audio: ctx.audio, onPull: () => { const s = on.join(''), Z = BILD.join(''), n = [...Z].findIndex((v, i) => v !== s[i]); if (!ctx.check(n < 0, `Ziffer ${Math.floor(n / 15) + 1} sieht noch nicht aus wie auf der Planke. Vergleiche Reihe ${Math.floor(n % 15 / 3) + 1}.`, s)) { if (ctx.fehl()) wave = 1; } } }, 0.69, 0, -0.02);
  return { group: g, size: [1.8, 1.12], view: { x: -0.02, y: 0.03 }, title: 'Die Pixeltafel', feld: true, parts: [...parts, L.part], pixels: on, lamp: 0.42, solveDelay: 2600,
    onFocus() { focused = true; }, onBlur() { focused = false; key = -1; }, onChar(ch, sel) { if (ch !== '0' && ch !== '1') return false; key = ty(sel > 44 ? 0 : sel, 45); put(key, +ch); return true; },
    update(dt, t) { cells.visible = focused; wave = Math.max(0, wave - dt * 1.1); const g0 = gold; gold = damp(gold, done ? 1 : 0, 2.2, dt); let mv = wave > 0 || Math.abs(gold - g0) > 1e-4; for (let i = 0; i < 45; i++) if (lv[i] !== on[i]) { lv[i] = Math.abs(lv[i] - on[i]) < dt * 6 ? on[i] : lv[i] + Math.sign(on[i] - lv[i]) * dt * 6; mv = true; } if (mv || dirty) { place(t); dirty = mv; } const n = key < 0 ? -1 : Math.min(44, key + 1); cursor.visible = focused && n >= 0 && !done; if (n >= 0) cursor.position.set(X(n), Y(n), 0.048); L.update(dt); },
    setSolved(now) { [...BILD.join('')].forEach((v, i) => (on[i] = +v)); done = true; dirty = true; ans.forEach((q, i) => q.set('421'[i])); if (now) { gold = 1; on.forEach((v, i) => (lv[i] = v)); } },
    async testSolve() { for (let i = 0; i < 45; i++) { put(i, +BILD.join('')[i]); if (i % 3 === 2) await later(40); } await later(400); L.pull(); await later(600); } };
});

// ================================================================ chestB: Strandorgel. Vier Byte stehen in der Flaschenpost, hier stellt man die Buchstaben ein
// Zieht man den Hebel, spielt die Orgel die eingestellten Zeichen nacheinander: Die Pfeifen zeigen deren Bitmuster, das lässt sich mit der Flaschenpost vergleichen.
const ZEICHEN = [' ', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], bitsVon = z => [...z.charCodeAt(0).toString(2).padStart(8, '0')].map(Number), TON = [0.5, 0.56, 0.63, 0.67, 0.75, 0.84, 1, 1.12];
// Lichtschlitze vieler Pfeifen: ein Instanznetz, setze(i, 0…1)
function schlitze(orte, w, h) { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ toneMapped: false, map: (() => { const c = document.createElement('canvas'); c.width = 32; c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(16, 34, 3, 16, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.55, '#ddd'); q.addColorStop(1, '#333'); x.fillStyle = q; x.fillRect(0, 0, 32, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() }), orte.length), M = new THREE.Matrix4(), c = new THREE.Color(); orte.forEach((o, i) => { m.setMatrixAt(i, M.makeTranslation(...o)); m.setColorAt(i, c.setRGB(0.02, 0.016, 0.014)); }); m.raycast = () => {}; m.frustumCulled = false; m.setze = (i, k) => { m.setColorAt(i, c.setRGB(0.02 + 1.2 * k, 0.016 + 0.52 * k * k, 0.014 + 0.1 * k * k)); m.instanceColor.needsUpdate = true; }; return m; }
export const chestB = baue(ctx => {
  const k = mats(), g = root(), st = grp(g), sv = ctx.load() || {}, SOLL = 'MOND', X = b => -0.56 + b * 0.16, H = b => 0.56 - Math.abs(b - 2.6) * 0.04, DX = i => -0.54 + i * 0.28; let done = false, spiel = null, shake = 0, jubel = -1, stufe = 0;
  for (let b = 0; b < 8; b++) { const p = lathe([[0.016, 0], [0.058, 0.09], [0.058, H(b)], [0.063, H(b) + 0.004], [0.063, H(b) + 0.022], [0.048, H(b) + 0.022], [0.046, H(b) - 0.05]], b % 2 ? k.green : k.copper, 12); p.position.set(X(b), 0.14, -0.04); st.add(p, bar(0.078, 0.125, 0.014, k.oakDark, X(b), 0.33, 0.014, 0.003)); }
  st.add(bar(1.4, 0.04, 0.06, k.drift, 0, 0.48, 0.0), bar(1.5, 0.05, 0.18, k.drift, 0, 0.13, -0.02)); for (const x of [-0.76, 0.76]) st.add(bar(0.07, 2.58, 0.1, k.drift, x, -0.68, -0.05), rivet(x, 0.55, 0.0, 0.016, k.copper));
  st.add(plate([[-0.8, -0.56], [0.8, -0.56], [0.83, -0.3], [0.8, 0.0], [-0.8, 0.0], [-0.83, -0.3]], 0.045, k.drift, 0.12, 0.012, [[[DX(0) - 0.135, -0.46], [DX(0) - 0.135, -0.12], [DX(3) + 0.135, -0.12], [DX(3) + 0.135, -0.46]]]), bar(1.6, 0.62, 0.03, k.drift, 0, -0.29, -0.44), bar(0.03, 0.62, 0.54, k.drift, -0.785, -0.29, -0.17), bar(0.03, 0.62, 0.54, k.drift, 0.785, -0.29, -0.17), bar(1.6, 0.03, 0.56, k.drift, 0, -0.59, -0.17), bar(1.6, 0.03, 0.56, k.drift, 0, 0.012, -0.17));
  for (let i = 0; i < 5; i++) { const c = lathe([[0.028, 0], [0.019, 0.013], [0.001, 0.021]], k.drift, 7); c.rotation.x = PI / 2; c.position.set(-0.72 + (i * 0.37) % 1.4, -0.515 + (i % 3) * 0.01, 0.12); st.add(c); }
  const lb = labels(); ['I', 'II', 'III', 'IV'].forEach((c, i) => lb.add(c, DX(i), -0.06, 0.123, 0.2, 0.085, { k: 0.95, fg: '#2a1607' })); lb.build(g);
  const licht = schlitze([...Array(8).keys()].map(b => [X(b), 0.33, 0.0215]), 0.062, 0.108), lv = Array(8).fill(0); g.add(licht);
  const ds = [0, 1, 2, 3].map(i => { const d = slim(drum({ chars: ZEICHEN, r: 0.27, w: 0.235, style: 'stone', label: `Buchstabenwalze ${i + 1}`, audio: ctx.audio, start: sv.w ? sv.w[i] : 0, onChange: () => ds && ctx.save({ w: ds.map(d => d.index) }) })); d.group.position.set(DX(i), -0.29, -0.13); g.add(d.group); ctx.nenne('walze' + (i + 1), d.group); return d; });
  for (const d of ds) { const w = d.group.children[0], q = w.children.find(c => !c.userData.dyn); if (q) { q.material = k.copper; q.position.copy(d.group.position); st.add(q); } } bake(st); // die Ringe stehen still, so genügt ein Netz für alle vier Walzen
  const juble = () => { if (jubel < 0) { jubel = 0; stufe = 0; } }, ton = (b, vol, okt = 1) => ctx.audio.play('organ', { rate: TON[b] * okt, vol }); // richtiges Wort: eine Welle durch die Pfeifen, dann der Schlussakkord
  const ty = typer(), text = () => ds.map(d => d.char).join(''), spiele = ende => { const T = [...text()]; spiel = { z: T, i: -1, t: 0, ende }; };
  const L = pull(g, { audio: ctx.audio, onPull: () => { if (spiel || done) return; spiele(() => { const t = text(), n = [...SOLL].findIndex((c, i) => c !== t[i]); if (!ctx.check(n < 0, t[n] === ' ' ? `Buchstabe ${n + 1} fehlt noch. Stelle auf der Walze einen Buchstaben ein.` : `Buchstabe ${n + 1} stimmt nicht: ${t[n]} hat den Code ${t[n] && bitsVon(t[n]).join('')}.`, t)) { if (ctx.fehl()) shake = 1; } else juble(); }); } }, 0.65, -0.29, 0.125, 1.0);
  return { group: g, size: [1.7, 1.38], view: { y: 0.1 }, title: 'Die Strandorgel', parts: [...ds.map(d => d.part), L.part], lamp: 0.42, solveDelay: 2800,
    onChar(ch, sel) { const i = ty(sel > 3 ? 0 : sel, 4); if (!ZEICHEN.includes(ch)) return false; ds[i].set(ch); return true; },
    update(dt) { shake = Math.max(0, shake - dt); if (spiel) { spiel.t -= dt; if (spiel.t <= 0) { spiel.i++; spiel.t = 0.62; if (spiel.i >= 4) { const e = spiel.ende; spiel = null; e && e(); } else bitsVon(spiel.z[spiel.i]).forEach((v, b) => v && ctx.audio.play('organ', { rate: TON[b], vol: 0.55 })); } }
      if (jubel >= 0) { jubel += dt; while (stufe < 8 && jubel > 0.1 + stufe * 0.09) ton(stufe++, 0.55); if (stufe === 8 && jubel > 1.0) { stufe = 9; for (const b of [0, 2, 4, 6]) { ton(b, 0.7); ton(b, 0.5, 0.5); } ctx.audio.play('celesta', { vol: 0.6 }); } if (jubel > 3.2) jubel = -1; }
      const glut = b => (jubel < 1 ? (b < stufe ? 0.9 : 0) : 1.4 * Math.max(0, 1 - (jubel - 1) / 2.2));
      const M = spiel && spiel.i >= 0 && spiel.t > 0.08 ? bitsVon(spiel.z[spiel.i]) : null; for (let b = 0; b < 8; b++) { const v = damp(lv[b], jubel >= 0 ? glut(b) : M ? M[b] : shake > 0 ? 0.5 * shake * Math.random() : 0, 14, dt); if (Math.abs(v - lv[b]) > 1e-3) licht.setze(b, (lv[b] = v)); } ds.forEach((d, i) => { d.update(dt); d.group.position.z = damp(d.group.position.z, spiel && spiel.i === i ? -0.112 : -0.13, 12, dt); }); L.update(dt); },
    setSolved(now) { ds.forEach((d, r) => { d.set(SOLL[r], now); d.enabled = false; }); const neu = !done; done = true; if (!now && neu && stufe < 9) juble(); },
    async testSolve() { ds.forEach((d, r) => d.set(SOLL[r])); await later(400); L.pull(); await later(3800); } };
});
