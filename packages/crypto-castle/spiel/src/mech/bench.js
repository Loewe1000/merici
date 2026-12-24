// Häufigkeits-Werkbank (bench) und Substitutions-Tafel (owl): das Finale des Burghofs.
// bench: ein Plättchen unter E vermuten, dann kurbeln (jeder Buchstabe des Geheimtexts fällt als Kugel in seine Röhre), ordnen, fünf Plättchen unter E N I S R legen, prüfen.
// owl:   Klartextplättchen auf Geheimbuchstaben setzen, der Satz glüht auf; stimmt er, werden die vier Walzen frei.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MM, damp } from './core.js';
import { sag } from '../game/eingabe.js';
import { drum, lever, crank, box, cyl, LETTERS, DIGITS, reihum } from './drums.js';
import { SUBST as TEXT } from '../content.js';

// ---------------------------------------------------------------- Daten
// vollständige Zuordnung Geheim → Klar, nachgerechnet am ganzen Text (E, O und S kommen als Geheimbuchstaben nicht vor)
const KLAR = { A: 'O', B: 'L', C: 'B', D: 'N', F: 'C', G: 'R', H: 'P', I: 'E', J: 'H', K: 'G', L: 'K', M: 'T', N: 'D', P: 'M', Q: 'S', R: 'Y', T: 'F', U: 'I', V: 'V', W: 'W', X: 'A', Y: 'Z', Z: 'U' };
const FUENF = [...'ENISR'], LOESUNG = [...'IDUQG'], ZEILEN = ['DAMUIGI NUG NID FANI', 'QUICID-IUDQ-VUIG-IUDQ'], CODE = [...'7141'];
const isL = c => c >= 'A' && c <= 'Z', NUR = [...TEXT].filter(isL), ANZAHL = {}; for (const c of LETTERS) ANZAHL[c] = 0; for (const c of NUR) ANZAHL[c]++;
// deutsche Häufigkeiten in Prozent, geordnet (Werte wie auf dem Blatt „Häufigkeitsanalyse“)
const DEUTSCH = [17.4, 9.78, 7.55, 7.27, 7.0, 6.51, 6.15, 5.08, 4.76, 4.35, 3.44, 3.06, 3.01, 2.53, 2.51, 1.89, 1.89, 1.66, 1.21, 1.13, 0.79, 0.67, 0.27, 0.04, 0.03, 0.02];
const SATZ0 = TEXT.indexOf('DAMUIGI');
const RUHIG = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = k => k * k * (3 - 2 * k), later = ms => new Promise(r => setTimeout(r, ms));

// ---------------------------------------------------------------- Oberflächen: Holz und Stein mit Relief (kachelbar)
const SURF = {};
function surface(kind) {
  if (SURF[kind]) return SURF[kind]; const N = 256, H = new Float32Array(N * N), rnd = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, y, px, py, s) => { const X = Math.floor(x), Y = Math.floor(y), fx = smooth(x - X), fy = smooth(y - Y), g = (i, j) => rnd((X + i) % px, (Y + j) % py, s); return (g(0, 0) * (1 - fx) + g(1, 0) * fx) * (1 - fy) + (g(0, 1) * (1 - fx) + g(1, 1) * fx) * fy; };
  const holz = kind.startsWith('holz'), col = { holz: [112, 82, 54], holzDunkel: [58, 44, 33], stein: [118, 116, 112], steinDunkel: [44, 45, 49] }[kind], c = document.createElement('canvas'), n = document.createElement('canvas'); c.width = c.height = n.width = n.height = N; const cx = c.getContext('2d'), nx = n.getContext('2d'), ci = cx.createImageData(N, N), ni = nx.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N; let h;
    if (holz) { const w = noise(u * 3, v * 6, 3, 6, 1) * 1.6, g = noise(u * 4, v * 44 + w * 0, 4, 44, 2), f = noise(u * 9, v * 110, 9, 110, 3), ring = 0.5 + 0.5 * Math.sin((v * 7 + w) * 6.283); h = 0.34 * ring + 0.42 * g + 0.24 * f; }
    else { const w1 = noise(u * 9, v * 9, 9, 9, 8) * 0.09, w2 = noise(u * 9, v * 9, 9, 9, 9) * 0.09, U = u + w1, V = v + w2, a = noise(U * 5, V * 5, 5, 5, 4), b = noise(U * 14, V * 14, 14, 14, 5), d = noise(U * 38, V * 38, 38, 38, 6), pit = noise(U * 22, V * 22, 22, 22, 7); h = 0.42 * a + 0.32 * b + 0.26 * d - (pit > 0.8 ? (pit - 0.8) * 2.2 : 0); }
    H[y * N + x] = h; const k = holz ? 0.62 + h * 0.72 : 0.72 + h * 0.52, i = (y * N + x) * 4; ci.data[i] = col[0] * k; ci.data[i + 1] = col[1] * k; ci.data[i + 2] = col[2] * k; ci.data[i + 3] = 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const g = (a, b) => H[((y + b + N) % N) * N + ((x + a + N) % N)], s = holz ? 2.4 : 3.0, dx = (g(-1, 0) - g(1, 0)) * s, dy = (g(0, 1) - g(0, -1)) * s, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4; ni.data[i] = (dx / l * 0.5 + 0.5) * 255; ni.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; ni.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; ni.data[i + 3] = 255; }
  cx.putImageData(ci, 0, 0); nx.putImageData(ni, 0, 0); const T = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.fest = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const m = new THREE.MeshStandardMaterial({ map: T(c, true), normalMap: T(n), roughness: holz ? 0.74 : 0.92, metalness: 0 }); m.normalScale.set(0.9, 0.9); m.userData.grain = holz; return (SURF[kind] = m);
}
// Unbewegtes zu wenigen Netzen verschmelzen; Holz bekommt die Maserung längs der Teile, Kachelgröße 0,42 m
function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), out = [];
  g.traverse(o => { if (o.isMesh && !o.userData.live) { let p = o, live = false; while (p && p !== g) { live ||= p.userData.live; p = p.parent; } if (!live) out.push(o); } });
  for (const o of out) { let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); project(q, o.material.userData.grain); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(q); }
  out.forEach(o => o.parent.remove(o)); for (const [m, l] of by) { const k = new THREE.Mesh(mergeGeometries(l), m); k.castShadow = k.receiveShadow = true; g.add(k); }
}
let seedUV = 0;
function project(q, grain) { q.computeBoundingBox(); const s = q.boundingBox.getSize(new THREE.Vector3()).toArray(), L = s.indexOf(Math.max(...s)), P = q.attributes.position, n = q.attributes.normal, uv = q.attributes.uv, o1 = (++seedUV * 0.37) % 1, o2 = (seedUV * 0.61) % 1;
  for (let i = 0; i < P.count; i += 3) { const a = [0, 1, 2].map(k => Math.abs(n.getComponent(i, k) + n.getComponent(i + 1, k) + n.getComponent(i + 2, k))), D = a.indexOf(Math.max(...a)); let [U, W] = [0, 1, 2].filter(k => k !== D); if (grain && W === L) [U, W] = [W, U]; for (let j = i; j < i + 3; j++) uv.setXY(j, P.getComponent(j, U) / 0.42 + o1, P.getComponent(j, W) / 0.42 + o2); } }
// Platte mit gefasten Kanten, Vorderseite bei z = d
function plate(w, h, d, b = 0.006, cut = 0.012) { const x = w / 2 - b, y = h / 2 - b, s = new THREE.Shape(); s.moveTo(-x + cut, -y); s.lineTo(x - cut, -y); s.lineTo(x, -y + cut); s.lineTo(x, y - cut); s.lineTo(x - cut, y); s.lineTo(-x + cut, y); s.lineTo(-x, y - cut); s.lineTo(-x, -y + cut); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0001, d - b), bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, 0); return g; }
const mesh = (geo, mat, x = 0, y = 0, z = 0, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = sh; return m; };
const live = o => { o.userData.live = true; return o; };

// ---------------------------------------------------------------- Zeichenstapel: beliebig viele Zeichen in einem Aufruf
// Kalt = gemeißelt/gemalt in einer Farbe, heiß = Glut (heat 0…1, darüber Weißglut). Zwei Schriften: 0 Schreibmaschine, 1 Inschrift. '*' ist ein weicher Funke.
const ZEICHEN = [...LETTERS, ...DIGITS, ...',.-!=×*ÜÄÖ'], AC = 16, AR = 6; let ATLAS = null, GLUT = null;
function glyphMat() {
  if (GLUT) return GLUT; const S = 128, c = document.createElement('canvas'); c.width = AC * S; c.height = AR * S; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.textBaseline = 'middle'; x.globalCompositeOperation = 'lighter';
  [0, 1].forEach(f => ZEICHEN.forEach((ch, i) => { const k = i + f * AC * 3, X = (k % AC) * S + S / 2, Y = Math.floor(k / AC) * S + S / 2; x.save(); x.beginPath(); x.rect(X - S / 2, Y - S / 2, S, S); x.clip();
    if (ch === '*') { const g = x.createRadialGradient(X, Y, 0, X, Y, S / 2); g.addColorStop(0, '#ff0'); g.addColorStop(0.18, '#a90'); g.addColorStop(0.5, '#020'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(X - S / 2, Y - S / 2, S, S); x.restore(); return; }
    x.font = f ? '700 84px "Cinzel", Georgia, serif' : 'bold 98px "Courier Prime", "Courier New", monospace'; const dy = f ? 5 : 8; x.fillStyle = '#f00'; x.fillText(ch, X, Y + dy); if (!f) { x.lineWidth = 3; x.strokeStyle = '#f00'; x.strokeText(ch, X, Y + dy); }
    x.shadowColor = '#0f0'; x.fillStyle = '#0f0'; x.shadowOffsetX = 5000; for (const b of [10, 26]) { x.shadowBlur = b; x.globalAlpha = 0.6; x.fillText(ch, X - 5000, Y + dy); } x.restore(); }));
  ATLAS = new THREE.CanvasTexture(c); ATLAS.anisotropy = 8; ATLAS.fest = true; ATLAS.colorSpace = THREE.NoColorSpace;
  GLUT = new THREE.ShaderMaterial({ uniforms: { uT: { value: ATLAS }, uTime: { value: 0 }, uKalt: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    vertexShader: 'attribute vec4 aCol; attribute float aHeat; varying vec2 vU; varying vec4 vC; varying float vH; varying vec2 vP; void main(){ vU = uv; vC = aCol; vH = aHeat; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uT; uniform float uTime, uKalt; varying vec2 vU; varying vec4 vC; varying float vH; varying vec2 vP;
      void main(){ float px = fwidth(vU.x) * 2048.0; vec3 t = texture2D(uT, vU, -0.8).rgb; float m = min(1.0, t.r * 1.1), h = t.g * mix(1.0, 0.3, smoothstep(3.4, 5.6, px)), heat = clamp(vH, 0.0, 1.0), over = max(vH - 1.0, 0.0);
        float edge = max(texture2D(uT, vU + vec2(-0.0011, 0.0036)).r - m, 0.0) * 0.32 * (1.0 - heat) * step(dot(vC.rgb, vec3(1.0)), 0.6);
        float n = 0.5 + 0.25 * sin(vP.x * 41.0 + uTime * 1.7 + sin(vP.y * 57.0 - uTime * 1.1) * 1.6) + 0.25 * sin(vP.y * 73.0 - uTime * 2.3 + vP.x * 19.0);
        vec3 core = mix(vec3(1.0, 0.27, 0.02), vec3(1.0, 0.52, 0.08), 0.25 + 0.75 * n) * (1.25 + over * 1.5) + vec3(0.0, 0.35, 0.3) * over;
        vec3 halo = vec3(1.0, 0.2, 0.02) * (0.7 + 0.4 * n + over * 1.4);
        float wc = m * (1.0 - heat), wh = m * heat, wg = h * heat * 0.55 * (1.0 - m), W = wc + wh + wg + edge;
        if (W * vC.a < 0.004) discard;
        gl_FragColor = vec4((vC.rgb * uKalt * wc + core * wh + halo * wg + vec3(0.75, 0.72, 0.66) * edge) / W, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * min(W, 1.2), clamp(wc + wh + wg * 0.25 + edge * 0.6, 0.0, 1.0)) * vC.a; }` });
  return GLUT;
}
class Glyphs {
  constructor(n, r = 1.6) { this.n = 0; this.max = n; const g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < n; i++) { const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); } const A = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(n * 4 * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.P = A('position', 3); this.U = A('uv', 2); this.C = A('aCol', 4); this.H = A('aHeat', 1); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), r); this.mesh = new THREE.Mesh(g, glyphMat()); this.mesh.userData.live = true; this.mesh.renderOrder = 3; this.st = []; this.hell = 0.4; this.mesh.onBeforeRender = () => { GLUT.uniforms.uKalt.value = this.hell; GLUT.uniformsNeedUpdate = true; }; }
  add(k = 1) { const a = this.n; this.n += k; if (this.n > this.max) throw new Error('Zeichenstapel voll'); return a; }
  // Zeichen i: { ch, f (Schrift), x, y, z, s (Zellengröße in m), c (Farbe), a (Deckkraft), h (Glut) }; nur Änderungen werden geschrieben
  set(i, o) { const s = (this.st[i] ||= {}); let p = false, u = false, c = false, h = false; for (const k in o) if (s[k] !== o[k]) { s[k] = o[k]; if (k === 'x' || k === 'y' || k === 'z' || k === 's') p = true; else if (k === 'ch' || k === 'f') u = true; else if (k === 'h') h = true; else c = true; }
    const b = i * 4; if (p) { const e = (s.s || 0) / 2, x = s.x || 0, y = s.y || 0, z = s.z || 0; this.P.setXYZ(b, x - e, y - e, z); this.P.setXYZ(b + 1, x + e, y - e, z); this.P.setXYZ(b + 2, x + e, y + e, z); this.P.setXYZ(b + 3, x - e, y + e, z); this.P.needsUpdate = true; }
    if (u) { const j = ZEICHEN.indexOf(s.ch), k = Math.max(0, j) + (s.f ? AC * 3 : 0), U0 = (k % AC) / AC, V1 = 1 - Math.floor(k / AC) / AR, q = 0.004, d = 1 / AC - q / 4, e = 1 / AR - q; this.U.setXY(b, U0 + q / 4, V1 - e); this.U.setXY(b + 1, U0 + d, V1 - e); this.U.setXY(b + 2, U0 + d, V1 - q); this.U.setXY(b + 3, U0 + q / 4, V1 - q); this.U.needsUpdate = true; if (j < 0) { s.leer = true; c = true; } else if (s.leer) { s.leer = false; c = true; } }
    if (c) { const k = s.c || TINTE, a = s.leer ? 0 : s.a ?? 1; for (let v = b; v < b + 4; v++) this.C.setXYZW(v, k.r, k.g, k.b, a); this.C.needsUpdate = true; } if (h) { for (let v = b; v < b + 4; v++) this.H.setX(v, s.h); this.H.needsUpdate = true; } }
}
const TINTE = new THREE.Color(0x1d120a), SIEGELROT = new THREE.Color(0xa81408), GOLD = new THREE.Color(0xf6dfa6), KREIDE = new THREE.Color(0xe9e4d4), ROT = new THREE.Color(0xff6a4a), GRAU = new THREE.Color(0x8d8472), MEISSEL = new THREE.Color(0xb3aea2);

// Schiefertafel für den nächsten Schritt: tafel(w, h, zeilen) -> { mesh, set(text) }
function schiefer(w, h, zeilen = 1, px = 900) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 0, 0, false); m.userData.live = true; let alt = null;
  return { mesh: m, get text() { return alt; }, set(s, warn) { s = sag(s); if (s === alt) return; alt = s; const W = c.width, H = c.height, g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#171a1d'); g.addColorStop(1, '#22262a'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(230,225,210,.05)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo((i * 97) % W, (i * 41) % H); x.lineTo((i * 97 + 130) % W + 40, (i * 41 + 9) % H); x.lineWidth = 3 + i % 5; x.stroke(); }
    let f = H * 0.62 / zeilen, L; for (; f > 10; f -= 1) { x.font = `${f}px "IM Fell English", Georgia, serif`; L = ['']; for (const wort of s.split(' ')) { const k = L.length - 1, v = L[k] ? L[k] + ' ' + wort : wort; if (x.measureText(v).width > W - H * 0.3 && L[k]) L.push(wort); else L[k] = v; } if (L.length <= zeilen && L.every(z => x.measureText(z).width <= W - H * 0.3)) break; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = warn ? '#ffb08a' : '#f0ead8'; L.forEach((z, i) => x.fillText(z, W / 2, H / 2 + (i - (L.length - 1) / 2) * f * 1.15 + f * 0.03)); t.needsUpdate = true; } };
}
const MATT = { gold: new THREE.MeshStandardMaterial({ color: 0xb48a42, metalness: 0.35, roughness: 0.62 }), bein: new THREE.MeshStandardMaterial({ color: 0xcdbf9c, metalness: 0, roughness: 0.85 }), bronze: new THREE.MeshStandardMaterial({ color: 0x9a6532, metalness: 0.3, roughness: 0.66 }) };
const env = m => { m.envMap = MM.env || null; m.envMapIntensity = 0.9; return m; };

// ================================================================ Häufigkeits-Werkbank
export function bench(ctx) {
  const G = new THREE.Group(); G.userData.mechRoot = true; const HOLZ = surface('holz'), DUNKEL = surface('holzDunkel'), au = ctx.audio;
  const PI2 = 0.0668, X0 = -12.5 * PI2, BR = 0.0078, DY = BR * Math.sqrt(3), TY = 0.1, TH = 0.385, TZ = 0.03, RAIL = 0.505, SLX = i => -0.42 + i * 0.165, SLY = -0.275;
  // --- Gehäuse und Werkbank
  G.add(box(1.86, 1.3, 0.04, DUNKEL, 0, 0, -0.06)); for (const s of [-1, 1]) G.add(box(0.06, 1.42, 0.19, HOLZ, s * 0.945, 0, 0.005), box(0.075, 0.06, 0.2, MM.brass, s * 0.945, 0.66, 0.008), box(0.075, 0.06, 0.2, MM.brass, s * 0.945, -0.6, 0.008));
  G.add(box(1.98, 0.07, 0.22, HOLZ, 0, 0.71, 0.0), box(1.9, 0.03, 0.17, HOLZ, 0, 0.665, 0.0), box(1.83, 0.035, 0.13, HOLZ, 0, 0.078, 0.02), box(1.83, 0.022, 0.05, HOLZ, 0, -0.092, 0.0), box(1.83, 0.03, 0.09, MM.iron, 0, RAIL, 0.0));
  G.add(box(2.1, 0.07, 0.42, HOLZ, 0, -0.69, 0.13), box(1.96, 0.1, 0.04, HOLZ, 0, -0.775, 0.28)); for (const s of [-1, 1]) { G.add(box(0.11, 0.86, 0.11, HOLZ, s * 0.93, -1.17, 0.26), box(0.11, 0.86, 0.06, HOLZ, s * 0.93, -1.17, -0.04), box(0.07, 0.07, 0.3, HOLZ, s * 0.93, -1.38, 0.11)); } G.add(box(1.8, 0.06, 0.05, HOLZ, 0, -1.38, 0.11));
  // Fächer hinter Zahl und Plättchen, Felder der fünf Klartextbuchstaben, Bandführung, Lesekopf
  G.add(box(1.8, 0.055, 0.012, MM.dark, 0, 0.032, -0.0), mesh(plate(0.86, 0.29, 0.02), DUNKEL, -0.09, -0.262, -0.04));
  for (let i = 0; i < 5; i++) { G.add(mesh(plate(0.13, 0.076, 0.022, 0.006), MATT.gold, SLX(i), -0.158, -0.018)); G.add(box(0.136, 0.012, 0.03, MATT.gold, SLX(i), SLY - 0.074, -0.01), box(0.009, 0.15, 0.03, MATT.gold, SLX(i) - 0.068, SLY, -0.01), box(0.009, 0.15, 0.03, MATT.gold, SLX(i) + 0.068, SLY, -0.01)); }
  G.add(box(1.84, 0.014, 0.05, MM.brass, 0, 0.632, 0.0), box(1.84, 0.014, 0.05, MM.brass, 0, 0.532, 0.0)); for (const s of [-1, 1]) { const r = cyl(0.045, 0.12, MM.brass, 20); r.position.set(s * 0.875, 0.582, 0.02); G.add(r); }
  const papier = new THREE.MeshStandardMaterial({ color: 0xd9c693, roughness: 0.95 }); G.add(box(1.72, 0.082, 0.004, papier, 0, 0.582, 0.012)); const kopf = new THREE.Group(); for (const [w, h, x, y] of [[0.012, 0.13, -0.031, 0], [0.012, 0.13, 0.031, 0], [0.074, 0.016, 0, 0.062], [0.074, 0.016, 0, -0.062]]) kopf.add(box(w, h, 0.03, MM.brass, x, y, 0)); kopf.position.set(0, 0.582, 0.032); G.add(kopf);
  const trichter = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.04, 4), MM.brass); trichter.rotation.set(Math.PI, Math.PI / 4, 0); trichter.position.set(0, 0.497, 0.05); G.add(trichter);
  G.add(box(1.8, 0.108, 0.02, HOLZ, 0, -0.512, -0.03)); bake(G);
  const tafel = schiefer(1.74, 0.085, 1); tafel.mesh.position.set(0, -0.512, -0.015); G.add(tafel.mesh);
  // --- Röhren, Ringe, Kugeln (je ein Aufruf)
  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.userData.live = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.add(m); return m; }, M4 = new THREE.Matrix4(), put = (m, i, x, y, z, s = 1) => { M4.makeScale(s, s, s); M4.setPosition(x, y, z); m.setMatrixAt(i, M4); };
  const glas = env(new THREE.MeshStandardMaterial({ color: 0xbfd6e6, transparent: true, opacity: 0.12, roughness: 0.3, metalness: 0, depthWrite: false })), kugelM = env(new THREE.MeshStandardMaterial({ color: 0xe2b56a, roughness: 0.36, metalness: 0.25 })), ringM = env(new THREE.MeshStandardMaterial({ color: 0xc79a45, roughness: 0.36, metalness: 0.75 }));
  const ring = inst(mergeGeometries([new THREE.CylinderGeometry(0.0335, 0.0335, 0.016, 14).translate(0, 0.004, 0), new THREE.TorusGeometry(0.0315, 0.0035, 6, 14).rotateX(Math.PI / 2).translate(0, TH, 0)]), ringM, 26), kugeln = inst(new THREE.OctahedronGeometry(BR, 1), kugelM, NUR.length), roehre = inst(new THREE.CylinderGeometry(0.0315, 0.0315, TH, 14, 1, true), glas, 26); kugeln.geometry.computeVertexNormals(); roehre.renderOrder = 2; ring.castShadow = true;
  // --- Schablone der deutschen Sprache: Treppenlinie aus Messing in Kugelhöhen, wächst nach dem Ordnen
  const hoehe = p => (p / 100 * NUR.length / 3) * DY, schab = new THREE.Group(); schab.userData.live = true; { const l = []; DEUTSCH.forEach((p, i) => { const x = X0 + i * PI2, y = Math.max(0.004, hoehe(p)); l.push(new THREE.BoxGeometry(PI2 + 0.003, 0.0035, 0.004).translate(x, y, 0)); const n = i < 25 ? Math.max(0.004, hoehe(DEUTSCH[i + 1])) : 0; if (y - n > 0.001) l.push(new THREE.BoxGeometry(0.0035, y - n, 0.004).translate(x + PI2 / 2, (y + n) / 2, 0)); }); l.push(new THREE.BoxGeometry(0.0035, hoehe(DEUTSCH[0]), 0.004).translate(X0 - PI2 / 2, hoehe(DEUTSCH[0]) / 2, 0)); schab.add(mesh(mergeGeometries(l), MATT.gold, 0, 0, 0, false)); } schab.position.set(0, TY + 0.012, TZ + 0.036); schab.scale.y = 0.001; schab.visible = false; G.add(schab);
  // --- Zeichen
  const Z = new Glyphs(260); G.add(Z.mesh); const BAND = 46, gBand = Z.add(BAND), gZahl = Z.add(52), gFest = Z.add(26), gPl = Z.add(26), gKl = Z.add(5), gUhr = Z.add(6), gSch = Z.add(5), gWort = Z.add(24);
  FUENF.forEach((c, i) => Z.set(gKl + i, { ch: c, f: 1, x: SLX(i), y: -0.158, z: 0.006, s: 0.125, c: TINTE }));
  const wort = (o, s, x, y, k) => [...s].forEach((ch, i) => Z.set(gWort + o + i, { ch, f: 0, x: x + (i - (s.length - 1) / 2) * k * 0.47, y, z: 0.004, s: k, c: GOLD })); wort(0, 'KURBELN', -0.735, -0.432, 0.058); wort(7, 'ORDNEN', 0.42, -0.427, 0.058); wort(13, 'PRÜFEN', 0.79, -0.427, 0.058);
  // --- Zustand
  const sv = ctx.load(6) || {}, ST = { tipp: sv.g || null, n: sv.n || 0, geordnet: !!sv.s, v: sv.l || [null, null, null, null, null] }; let solved = false, geprueft = '', fach = -1 /* angeklicktes leeres Fach */, zieh = null, budget = 0, stufe = sv.k || 0, gelandet = ST.n, lese = ST.n, kugelKlang = 0, uhr = sv.u ?? null, uhrA = 0, hov = null, dirty = 30, zt = -1;
  const save = () => ctx.save({ g: ST.tipp, n: ST.n, s: ST.geordnet, l: ST.v, k: stufe, u: uhr }), fertig = () => gelandet >= NUR.length;
  const zahl = {}, reihe = [...LETTERS], col = {}; LETTERS.forEach((c, i) => { zahl[c] = 0; col[c] = { c, x: X0 + i * PI2, i, lift: 0 }; });
  const rang = () => [...LETTERS].sort((a, b) => ANZAHL[b] - ANZAHL[a] || (a < b ? -1 : 1)); if (ST.geordnet) rang().forEach((c, i) => { reihe[i] = c; col[c].i = i; col[c].x = X0 + i * PI2; });
  const slot = {}; const kug = NUR.map((c, i) => { const k = slot[c] || 0; slot[c] = k + 1; const r = Math.floor(k / 3), q = k % 3; return { c, da: i < ST.n, dx: (-2.5 + q * 2 + (r % 2)) * BR, y: TY + 0.012 + BR + r * DY, t: 0, dz: ((i * 7) % 5 - 2) * 0.0012 }; }); for (let i = 0; i < ST.n; i++) zahl[NUR[i]]++;
  const flug = new Set(); const orte = []; [...TEXT].forEach((c, i) => isL(c) && orte.push(i));
  // --- Plättchen
  const PG = plate(0.06, 0.074, 0.018, 0.005, 0.009), pm = LETTERS.map((c, i) => { const m = mesh(PG, MATT.bein, 0, 0, 0); m.userData.live = true; G.add(m); return { c, m, x: col[c].x, y: -0.03, z: 0.014, s: 1, slot: -1 }; }), P = Object.fromEntries(pm.map(p => [p.c, p]));
  ST.v.forEach((c, i) => c && (P[c].slot = i));
  const wimpel = new THREE.Group(); wimpel.userData.live = true; { const s = new THREE.Shape(); s.moveTo(-0.026, 0.03); s.lineTo(0.026, 0.03); s.lineTo(0.026, -0.03); s.lineTo(0, -0.012); s.lineTo(-0.026, -0.03); s.closePath(); const w = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xa8281c, roughness: 0.7 })), k = mesh(new THREE.SphereGeometry(0.009, 10, 8), MM.brass, 0, 0.028, 0.01); wimpel.add(w, k); } G.add(wimpel);
  const raus = i => { const c = ST.v[i]; if (c) { P[c].slot = -1; ST.v[i] = null; } }, lege = (c, i) => { if (P[c].slot >= 0) ST.v[P[c].slot] = null; raus(i); ST.v[i] = c; P[c].slot = i; fach = -1; au.play('wood'); save(); melde(); };
  const naechstes = () => (fach >= 0 ? fach : ST.v.indexOf(null)); // dorthin kommt das nächste Plättchen
  const setzeTipp = c => { ST.tipp = c; lege(c, 0); au.play('coin'); }; // die Vermutung liegt gleich unter E
  function melde() {
    faecher.forEach((f, i) => (f.obj.material = ST.geordnet && !solved && i === naechstes() ? MATT.bronze : DUNKEL)); ctx.melde('gezaehlt', fertig()); ctx.melde('geordnet', ST.geordnet);
    if (solved) tafel.set('Gefunden: I = E, D = N, U = I, Q = S, G = R. Damit wird der lange Text lesbar.');
    else if (!ST.tipp) tafel.set('Rate zuerst: Welcher Buchstabe des Geheimtexts steht wohl für E? Klick sein Plättchen an.');
    else if (ST.n === 0) tafel.set(`Deine Vermutung: ${ST.tipp} steht für E. Jetzt die Kurbel drehen, die Werkbank zählt nach.`);
    else if (!fertig()) tafel.set(`Gezählt: ${gelandet} von ${NUR.length} Buchstaben. Dreh weiter!`);
    else if (!ST.geordnet) tafel.set(`${ST.tipp} kommt ${ANZAHL[ST.tipp]}-mal vor. Gibt es einen häufigeren? Klick auf Ordnen.`);
    else if (ST.v.every(Boolean) && !(uhr !== null && geprueft === ST.v.join(''))) tafel.set('Alle fünf Fächer sind belegt. Klick auf Prüfen.');
    else if (ST.v.every(Boolean)) tafel.set(`Letzte Prüfung: ${uhr} von 5 stimmen. Klick ein falsches Plättchen an, dann ist sein Fach wieder frei.`);
    else tafel.set(`Welcher Geheimbuchstabe steht für ${FUENF[naechstes()]}? Klick sein Plättchen an.`);
  }
  // --- Bedienung
  const K = crank({ label: 'Kurbel: Text zählen', audio: au, r: 0.098, onTurn: () => { if (!ST.tipp) { ctx.toast('Leg erst ein Plättchen unter E: Welchen Buchstaben vermutest du?'); return; } budget += [3, 5, 9, 15, 22, 32, 44, 58, 74, 90][Math.min(9, stufe++)]; } }); K.group.position.set(-0.735, -0.232, -0.02); K.group.userData.live = true; K.part.enabled = () => !solved && !!ST.tipp && ST.n < NUR.length;
  { const l = [new THREE.TorusGeometry(0.122, 0.011, 8, 36).toNonIndexed()]; for (let i = 0; i < 3; i++) l.push(new THREE.BoxGeometry(0.24, 0.014, 0.012).toNonIndexed().rotateZ(i * Math.PI / 3)); const rad = mesh(mergeGeometries(l), MM.iron, 0, 0, 0.012), fang = mesh(new THREE.CircleGeometry(0.15, 24), new THREE.MeshBasicMaterial({ visible: false }), 0, 0, 0.02, false); K.group.children[0].add(rad); K.group.add(fang); } // Schwungrad dreht mit; große Greiffläche
  const ordne = () => { if (!fertig() || ST.geordnet) return; ST.geordnet = true; raus(0); /* die Vermutung bleibt am Wimpel zu sehen */ rang().forEach((c, i) => { reihe[i] = c; col[c].von = col[c].x; col[c].i = i; col[c].k = 0; col[c].w = i * 0.028; }); au.play('chain'); save(); melde(); };
  const O = lever({ label: 'Nach Häufigkeit ordnen', audio: au, s: 0.82, onPull: ordne }), H = lever({ label: 'Zuordnung prüfen', audio: au, s: 0.82, onPull: pruefe }); O.group.position.set(0.42, -0.255, -0.02); H.group.position.set(0.79, -0.255, -0.02); O.group.userData.live = H.group.userData.live = true; O.part.enabled = () => !solved && fertig() && !ST.geordnet; H.part.enabled = () => !solved && ST.geordnet; G.add(K.group, O.group, H.group); ctx.nenne('kurbel', K.group); ctx.nenne('ordnen', O.group); ctx.nenne('plaettchen', pm.map(p => p.m));
  function pruefe() {
    if (ST.v.some(x => !x)) { ctx.toast('Erst wenn unter allen fünf Buchstaben ein Plättchen liegt, kann die Werkbank prüfen.'); au.play('wood'); return; }
    const n = ST.v.filter((c, i) => c === LOESUNG[i]).length; uhr = n; geprueft = ST.v.join(''); save();
    const ok = ctx.check(n === 5, `${n} von 5 stimmen. Häufigster unter E, zweithäufigster unter N.`, geprueft); if (ok) { solved = true; zt = 0; au.play('fire'); } melde();
  }
  // Prüfuhr 0…5
  const zeiger = new THREE.Group(); zeiger.userData.live = true; const uhrG = new THREE.Group(); { const d = cyl(0.074, 0.02, MATT.bein, 32); d.rotation.x = Math.PI / 2; const r = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.009, 8, 32), MM.brass); r.position.z = 0.008; uhrG.add(d, r); zeiger.add(box(0.006, 0.05, 0.004, MM.dark, 0, 0.019, 0), cyl(0.009, 0.012, MM.brass, 12)); zeiger.children[1].rotation.x = Math.PI / 2; zeiger.position.set(0.605, -0.255, -0.004); uhrG.position.set(0.605, -0.255, -0.022); uhrG.userData.live = true; } G.add(uhrG, zeiger);
  const uw = n => (2.5 - n) * 0.72; for (let i = 0; i < 6; i++) Z.set(gUhr + i, { ch: String(i), f: 0, x: 0.605 - Math.sin(uw(i)) * 0.052, y: -0.255 + Math.cos(uw(i)) * 0.052, z: -0.011, s: 0.052, c: TINTE });
  const waehle = c => { if (solved) return; if (!ST.tipp || (ST.n === 0 && budget === 0)) { setzeTipp(c); return; } if (!fertig()) return; const i = P[c].slot; if (i >= 0) { raus(i); fach = -1; au.play('wood'); save(); melde(); } else if (naechstes() >= 0) lege(c, naechstes()); else ctx.toast('Alle fünf Fächer sind belegt. Klick eines an, um es zu leeren.'); };
  const teile = pm.map(p => ({ obj: p.m, label: `Buchstabe ${p.c}`, c: p.c, enabled: () => !solved && (ST.geordnet || (ST.n === 0 && budget === 0)), onClick: () => waehle(p.c), gleitet: true,
    onDrag: e => { if (!fertig()) return; zieh = { p, x: e.local.x, y: e.local.y }; }, onRelease: () => { if (!zieh) return; const { x, y } = zieh; zieh = null; let b = -1, bd = 0.105; for (let i = 0; i < 5; i++) { const d = Math.max(Math.abs(x - SLX(i)), Math.abs(y - SLY + 0.03) * 0.75); if (d < bd) { bd = d; b = i; } } if (b >= 0) lege(p.c, b); else if (p.slot >= 0) { raus(p.slot); au.play('wood'); save(); melde(); } } }));
  const faecher = FUENF.map((k, i) => { const m = mesh(plate(0.124, 0.142, 0.012, 0.004), DUNKEL, SLX(i), SLY, -0.024); m.userData.live = true; G.add(m); return { obj: m, label: `Fach unter ${k}`, slot: i, enabled: () => !solved && ST.geordnet, onClick: () => { if (ST.v[i]) return waehle(ST.v[i]); fach = i; au.play('click'); melde(); }, step: d => { const j = ST.v[i] ? reihe.indexOf(ST.v[i]) : d > 0 ? 25 : 26; lege(reihe[(j + (d > 0 ? 1 : -1) + 26) % 26], i); } }; });
  ctx.nenne('faecher', faecher.map(f => f.obj));
  const parts = [K.part, O.part, ...faecher, H.part, ...teile];
  Z.set(gWort + 19, { ch: '*', a: 0 });
  // --- Bild je Augenblick
  function male() {
    LETTERS.forEach((c, i) => { const k = col[c], n = zahl[c], s = String(n), gr = hov === c ? 1.12 : 1, z = 0.022 + (hov === c ? 0.006 : 0), an = gelandet > 0; put(ring, i, k.x, TY, TZ + k.lift); put(roehre, i, k.x, TY + TH / 2, TZ + k.lift); const kz = k.lift;
      for (let d = 0; d < 2; d++) Z.set(gZahl + i * 2 + d, { ch: s[d] || ' ', f: 0, x: k.x + (s.length === 2 ? (d - 0.5) * 0.029 * gr : 0), y: 0.033, z: z + kz, s: 0.068 * gr, c: GOLD, a: an ? (n ? 1 : 0.35) : 0 }); Z.set(gFest + i, { ch: c, f: 0, x: k.x, y: -0.03, z: 0.008 + kz, s: 0.07, c: GRAU, a: 0.8 }); });
    ring.instanceMatrix.needsUpdate = roehre.instanceMatrix.needsUpdate = true;
    kug.forEach((b, i) => { if (b.da) put(kugeln, i, col[b.c].x + b.dx, b.y, TZ + b.dz + col[b.c].lift); else if (!flug.has(i)) put(kugeln, i, 0, -9, 0, 0.0001); }); kugeln.instanceMatrix.needsUpdate = true;
  }
  function band() { const w = 0.0372, von = lese; for (let i = 0; i < BAND; i++) { const j = Math.floor(von) - BAND / 2 + i, x = (j - von) * w, ch = TEXT[j], im = ch !== undefined && ch !== ' ', rand = clamp((0.83 - Math.abs(x)) / 0.05); Z.set(gBand + i, { ch: im ? ch : ' ', f: 0, x, y: 0.578, z: 0.0165, s: 0.085, c: TINTE, a: im ? rand * (j < von - 0.5 && !solved ? 0.42 : 1) : 0 }); if (solved && im && LOESUNG.includes(ch)) Z.set(gBand + i, { ch: FUENF[LOESUNG.indexOf(ch)], c: SIEGELROT }); } }
  LETTERS.forEach((c, i) => Z.set(gPl + i, { ch: c, f: 0, c: TINTE })); lese = ST.n ? orte[ST.n - 1] + 1 : 0; band(); male(); melde();
  const M = { group: G, size: [2.1, 1.36], lamp: 0.55, view: { x: 0.2, y: 0.03 }, title: 'Häufigkeits-Werkbank', help: 'Klick auf ein Plättchen legt es ins helle Fach, noch ein Klick nimmt es weg.', parts,
    knoepfe: () => (solved ? [] : !fertig() ? [{ text: 'Kurbel drehen', haupt: true, aus: ST.tipp ? false : 'Erst ein Plättchen anklicken.', tu: () => K.part.step(1), halten: true }] : !ST.geordnet ? [{ text: 'Ordnen', haupt: true, tu: () => O.pull() }] : [{ text: 'Prüfen', haupt: true, aus: ST.v.every(Boolean) ? false : 'Erst unter alle fünf Buchstaben ein Plättchen legen.', tu: () => H.pull() }]),
    vormachen(teil) { if (teil === 'zaehlen' || teil === 'lern') { if (!ST.tipp) setzeTipp('I'); budget = NUR.length; } else if (teil === 'ordnen') ordne(); else LOESUNG.forEach((c, i) => lege(c, i)); }, lamp: 0.72, solveDelay: 4200,
    onChar(ch, sel) { if (!isL(ch) || solved) return false; if (!fertig()) { if (ST.n === 0 && budget === 0) setzeTipp(ch); return true; } const f = parts[sel], am = f && f.slot !== undefined ? f.slot : -1, i = am >= 0 && !ST.v[am] ? am : ST.v.includes(null) ? ST.v.indexOf(null) : am; if (i < 0) waehle(ch); else lege(ch, i); return true; },
    onBlur() { fach = -1; zieh = null; melde(); },
    update(dt, t, o = {}) {
      GLUT.uniforms.uTime.value = RUHIG ? 0 : t; Z.hell = damp(Z.hell, o.focused ? 1 : 0.4, 5, dt); tafel.mesh.material.color.setScalar(Z.hell); K.update(dt); O.update(dt); H.update(dt);
      const hp = o.hover, hc = hp && hp.c ? hp.c : null; if (hc !== hov) { hov = hc; dirty = Math.max(dirty, 1); }
      // Lösungsszene: Fach für Fach rastet ein, die zugehörige Röhre springt vor, dann wird das Band lesbar
      if (zt >= 0 && zt < 9) { const v = zt; zt += dt; LOESUNG.forEach((c, i) => { const s = 0.25 + i * 0.34, a = zt - s; if (v < s && a >= 0) { au.play('metal', { rate: 0.8 + i * 0.14, vol: 0.8 }); au.play('chime', { rate: 0.75 + i * 0.12, vol: 0.45 }); ctx.ruck?.(0.14); ctx.fx?.('unlock', SLX(i), SLY, 0.12, { scale: 0.28 }); } if (a >= 0 && a < 1.2) { col[c].lift = RUHIG ? 0 : Math.sin(Math.min(1, a / 0.7) * Math.PI) * 0.09; dirty = Math.max(dirty, 2); } }); if (v < 2.1 && zt >= 2.1) { au.play('magic'); au.play('chain', { rate: 0.8 }); ctx.ruck?.(0.45); ctx.fx?.('embers', 0, 0.58, 0.12, { scale: 0.6 }); } M.lamp = 0.72 + (zt > 2.1 ? 0.7 * Math.exp(-(zt - 2.1) * 1.4) : 0); }
      // Kugeln ausgeben: jede läuft die Schiene entlang und fällt
      if (budget > 0 && ST.n < NUR.length) { const vor = Math.min(budget, NUR.length - ST.n), r = Math.max(1, Math.min(vor, Math.ceil(dt * Math.max(14, vor * 2.2)))); if ((M.takt = (M.takt || 0) - dt) <= 0 || vor > 12) { M.takt = 0.09; for (let k = 0; k < r; k++) { const i = ST.n++; budget--; kug[i].t = -k * 0.012; kug[i].x0 = 0; flug.add(i); } if (ST.n >= NUR.length) budget = 0; save(); } }
      if (flug.size) { let n = 0; for (const i of flug) { const b = kug[i], zx = col[b.c].x + b.dx; b.t += dt; const th = 0.12 + Math.abs(zx) / 2.7, fall = RAIL - b.y, tf = Math.sqrt(2 * fall / 5.2), u = b.t; let x = zx, y = b.y;
          if (u < th) { x = zx * clamp(u / th); y = RAIL; } else if (u < th + tf) { const q = u - th; y = RAIL - 2.6 * q * q; } else if (u < th + tf + 0.16) { if (!b.auf) { b.auf = true; zahl[b.c]++; gelandet++; n++; dirty = Math.max(dirty, 1); } const q = (u - th - tf) / 0.16; y = b.y + 0.012 * Math.sin(q * Math.PI) * (1 - q * 0.4); } else { b.da = true; flug.delete(i); }
          put(kugeln, i, x, y, TZ + b.dz + (u < th ? 0.012 : 0)); } kugeln.instanceMatrix.needsUpdate = true; if (n) { const jetzt = performance.now(); if (jetzt - kugelKlang > 45) { kugelKlang = jetzt; au.play('tick', { rate: 0.8 + (gelandet % 7) * 0.09 }); } melde(); if (fertig()) { au.play('chime'); save(); } } }
      const ziel = solved && (zt < 0 || zt > 1.9) ? SATZ0 + 14 : ST.n ? orte[ST.n - 1] + 1 : 0; if (Math.abs(ziel - lese) > 0.004) { lese = damp(lese, ziel, solved ? 3 : 9, dt); band(); } else if (lese !== ziel) { lese = ziel; band(); }
      // Umordnen: Röhren heben nach vorn ab und gleiten an ihren Platz
      if (ST.geordnet) { let wandert = false; for (const c of LETTERS) { const k = col[c]; if (k.k === undefined || k.k >= 1) continue; wandert = true; if (k.w > 0) { k.w -= dt; continue; } k.k = Math.min(1, k.k + dt / (RUHIG ? 0.05 : 0.75)); const e = smooth(k.k), z = X0 + k.i * PI2; k.x = k.von + (z - k.von) * e; k.lift = Math.sin(k.k * Math.PI) * 0.07 * (0.4 + (LETTERS.indexOf(c) % 4) * 0.25); if (k.k >= 1) { k.x = z; k.lift = 0; au.play('click'); } } if (wandert) dirty = Math.max(dirty, 2);
        if (!wandert && schab.scale.y < 1) { schab.visible = true; schab.scale.y = Math.min(1, damp(schab.scale.y, 1.02, 4, dt)); } if (schab.visible) FUENF.forEach((c, i) => Z.set(gSch + i, { ch: c, f: 1, x: X0 + i * PI2, y: TY + 0.045 + hoehe(DEUTSCH[i]) * schab.scale.y, z: TZ + 0.045, s: 0.085, c: GOLD, a: uhr !== null || solved ? schab.scale.y : 0 })); } // die Buchstaben erst nach der ersten Prüfung: zuordnen soll man selbst
      if (dirty > 0) { dirty--; male(); }
      // Plättchen gleiten zu ihrem Ziel
      pm.forEach((p, i) => { const k = col[p.c], hv = hov === p.c; let x = k.x, y = -0.03, z = 0.014 + k.lift, s = 1; if (p.slot >= 0) { x = SLX(p.slot); y = SLY; z = -0.01; s = 1.62; } if (hv) { z += 0.022; s *= 1.08; } if (zieh && zieh.p === p) { x = zieh.x; y = zieh.y; z = 0.1; s = 1.5; p.x = x; p.y = y; } const r = k.lift || (k.k > 0 && k.k < 1) ? 60 : 15; p.x = damp(p.x, x, r, dt); p.y = damp(p.y, y, 15, dt); p.z = damp(p.z, z, 15, dt); p.s = damp(p.s, s, 15, dt); p.m.position.set(p.x, p.y, p.z); p.m.scale.set(p.s, p.s, 1); Z.set(gPl + i, { x: p.x, y: p.y, z: p.z + 0.0185, s: 0.082 * p.s, c: solved && p.slot >= 0 ? SIEGELROT : TINTE }); });
      if (ST.tipp) { wimpel.visible = true; const k = col[ST.tipp]; wimpel.position.set(k.x, 0.462, TZ + 0.036 + k.lift); } else wimpel.visible = false;
      if (uhr !== null) { uhrA = damp(uhrA, uw(uhr), 7, dt); } else uhrA = uw(0); zeiger.rotation.z = uhrA;
    },
    setSolved() { solved = true; if (!ST.tipp) ST.tipp = LOESUNG[0]; budget = 0; flug.clear(); ST.n = gelandet = NUR.length; stufe = 9; for (const c of LETTERS) zahl[c] = ANZAHL[c]; kug.forEach(b => (b.da = b.auf = true)); ST.geordnet = true; uhr = 5; rang().forEach((c, i) => { const k = col[c]; reihe[i] = c; if (k.i !== i || k.k === undefined || k.k >= 1) { k.i = i; k.x = X0 + i * PI2; k.lift = 0; k.k = 1; } }); pm.forEach(p => (p.slot = LOESUNG.indexOf(p.c))); ST.v = [...LOESUNG]; dirty = 3; melde(); },
    async testSolve() { if (!ST.tipp) setzeTipp('Q'); await later(200); while (ST.n + budget < NUR.length) { K.part.step(1); await later(60); } while (!fertig()) await later(80); await later(300); O.pull(); await later(2600); ST.v.forEach((_, i) => raus(i)); LOESUNG.forEach(waehle); await later(500); H.pull(); await later(700); },
    zustand: () => ({ ...ST, gelandet, zahl: { ...zahl }, fach, uhr, solved, tafel: tafel.text, reihe: reihe.join('') }) };
  return M;
}

// ================================================================ Substitutions-Tafel
export function owl(ctx) {
  const G = new THREE.Group(); G.userData.mechRoot = true; const STEIN = surface('stein'), DUNKEL = surface('steinDunkel'), au = ctx.audio;
  // --- Stele: steht auf dem Boden, reicht nach hinten bis an die Wand (0,4 m)
  const TI = -0.4; G.add(box(2.0, 1.4, 0.4, STEIN, 0, 0, -0.2)); for (const s of [-1, 1]) { G.add(mesh(plate(0.13, 1.5, 0.5, 0.02, 0.03), STEIN, s * 1.045, 0, TI), mesh(plate(0.2, 0.09, 0.56, 0.015, 0.02), STEIN, s * 1.045, 0.77, TI), mesh(plate(0.2, 0.09, 0.56, 0.015, 0.02), STEIN, s * 1.045, -0.72, TI)); }
  G.add(mesh(plate(2.3, 0.1, 0.52, 0.02, 0.03), STEIN, 0, 0.86, TI), mesh(plate(1.98, 0.13, 0.535, 0.02, 0.03), STEIN, 0, -0.715, TI), box(2.06, 0.9, 0.36, DUNKEL, 0, -1.2, -0.22), mesh(plate(2.4, 0.16, 0.6, 0.025, 0.04), STEIN, 0, -1.6, TI));
  { const s = new THREE.Shape(); s.moveTo(-0.62, 0); s.lineTo(0.62, 0); s.quadraticCurveTo(0.56, 0.2, 0.33, 0.27); s.lineTo(0.31, 0.42); s.lineTo(0.17, 0.335); s.quadraticCurveTo(0, 0.37, -0.17, 0.335); s.lineTo(-0.31, 0.42); s.lineTo(-0.33, 0.27); s.quadraticCurveTo(-0.56, 0.2, -0.62, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 1, curveSegments: 6 }); G.add(mesh(g, STEIN, 0, 0.905, TI)); }
  const augen = []; for (const s of [-1, 1]) { for (const [r, d] of [[0.115, 0.014], [0.075, 0.011]]) { const k = new THREE.Mesh(new THREE.TorusGeometry(r, d, 6, 24), STEIN); k.position.set(s * 0.14, 1.09, -0.018); G.add(k); } const a = cyl(0.045, 0.02, new THREE.MeshStandardMaterial({ color: 0x1a1512, emissive: 0xff7a1e, emissiveIntensity: 0, roughness: 0.5 }), 20); a.rotation.x = Math.PI / 2; a.position.set(s * 0.14, 1.09, -0.012); a.userData.live = true; augen.push(a); G.add(a); }
  { const b = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 4), DUNKEL); b.rotation.set(Math.PI - 0.25, Math.PI / 4, 0); b.position.set(0, 1.0, 0.0); G.add(b); }
  // zwei dunkle Schriftfelder im hellen Rahmen, Leisten, Walzenkammer, Ablage
  G.add(mesh(plate(1.9, 0.385, 0.004, 0.003), DUNKEL, 0, 0.466, 0), mesh(plate(1.9, 0.365, 0.004, 0.003), DUNKEL, 0, 0.067, 0));
  for (const y of [0.262, -0.128]) G.add(mesh(plate(1.92, 0.016, 0.016, 0.006, 0.004), STEIN, 0, y, 0)); G.add(mesh(plate(0.018, 0.5, 0.016, 0.006, 0.004), STEIN, 0.265, -0.385, 0));
  const WX = i => 0.375 + i * 0.118, WY = -0.375; G.add(box(0.5, 0.27, 0.006, MM.dark, 0.552, WY, 0.002)); for (const s of [-1, 1]) G.add(box(0.022, 0.31, 0.05, MM.iron, 0.552 + s * 0.255, WY, 0.02), box(0.53, 0.022, 0.05, MM.iron, 0.552, WY + s * 0.146, 0.02));
  { const l = [], b = (w, h, x, y) => l.push(new THREE.BoxGeometry(w, h, 0.014).translate(x, y, 0.007)); ZEILEN.forEach((z, r) => [...z].forEach((ch, i) => { if (!isL(ch)) return; const x = (i - (z.length - 1) / 2) * 0.0855, y = 0.118 - r * 0.182; for (const s of [-1, 1]) { b(0.0045, 0.104, x + s * 0.0395, y); b(0.0835, 0.0045, x, y + s * 0.05); } })); G.add(mesh(mergeGeometries(l), MATT.bronze)); }
  bake(G);
  const tafel = schiefer(1.13, 0.15, 2, 950); tafel.mesh.position.set(-0.352, -0.53, 0.008); const rahm = mesh(plate(1.16, 0.18, 0.006, 0.004), surface('holzDunkel'), -0.352, -0.53, 0, false); rahm.userData.live = true; G.add(rahm, tafel.mesh);
  // --- Zeichen: kleiner Gesamttext, großer Satz (Geheimzeichen über Klartextfeld), Ablage, Marken, Funken
  const Z = new Glyphs(760, 1.8); G.add(Z.mesh); const KP = 0.0246, ZL = 0.0505, klein = []; { const w = TEXT.split(' '); let z = 0, s = 0; const max = 72; const zeilen = [[]]; for (const q of w) { if (s + q.length > max) { zeilen.push([]); s = 0; z++; } zeilen[z].push(q); s += q.length + 1; } zeilen.forEach((l, r) => { const str = l.join(' '); [...str].forEach((ch, i) => { if (ch !== ' ') klein.push({ ch, x: -0.885 + i * KP, y: 0.618 - r * ZL }); }); }); }
  const gK = Z.add(klein.length); klein.forEach((k, i) => { k.g = gK + i; Z.set(k.g, { ch: k.ch, f: 0, x: k.x, y: k.y, z: 0.0055, s: 0.0555, c: MEISSEL, h: 0, a: 0.95 }); });
  const satz = [], CP = 0.0855, FG = plate(0.076, 0.098, 0.01, 0.005, 0.008), gruppen = {}, reihenfolge = [];
  ZEILEN.forEach((l, r) => [...l].forEach((ch, i) => { if (ch === ' ') return; const x = (i - (l.length - 1) / 2) * CP, y = 0.118 - r * 0.182, g = Z.add(4); const q = { ch, x, y, g, h: 0, i: satz.length }; satz.push(q); Z.set(g, { ch, f: 0, x, y: ch === '-' ? y : y + 0.088, z: 0.0055, s: 0.092, c: MEISSEL, h: 0 }); if (!isL(ch)) return;
    if (!gruppen[ch]) { gruppen[ch] = new THREE.Group(); gruppen[ch].userData.live = true; G.add(gruppen[ch]); reihenfolge.push(ch); } gruppen[ch].add(mesh(FG, DUNKEL, x, y, 0.001)); }));
  // Ablage A–Z; aus der Ferne ein einziges Netz, in der Nahansicht einzelne Teile (für die Umrandung)
  const TX = i => -0.885 + (i % 13) * 0.0888, TYY = i => (i < 13 ? -0.215 : -0.34), TG = plate(0.08, 0.104, 0.02, 0.006, 0.01), gT = Z.add(26), gM = Z.add(52), gFun = Z.add(90);
  const steine = LETTERS.map((c, i) => { const m = mesh(TG, MATT.bronze, TX(i), TYY(i), 0); m.userData.live = true; G.add(m); return { c, m, i, x: TX(i), y: TYY(i), z: 0 }; }), geistS = mesh(TG, MATT.bronze, 0, 0, 0); geistS.userData.live = true; geistS.visible = false; G.add(geistS); const gG = Z.add(1);
  const fern = new THREE.Group(); fern.userData.live = true; fern.add(mesh(mergeGeometries(steine.map(s => TG.clone().translate(s.x, s.y, 0))), MATT.bronze)); const fg = mergeGeometries(satz.filter(q => isL(q.ch)).map(q => FG.clone().translate(q.x, q.y, 0.001))); project(fg, false); fern.add(mesh(fg, DUNKEL)); G.add(fern); project(FG, false);
  let nah = false; const nahAn = v => { nah = v; steine.forEach(s => (s.m.visible = v)); Object.values(gruppen).forEach(g => (g.visible = v)); fern.visible = !v; }; nahAn(false);
  // --- Walzen, Hebel, Fallgitter
  const sv = ctx.load(6) || {}, ST = { map: sv.map || {}, bench: !!sv.b, w: sv.w || [0, 0, 0, 0] }; let solved = false, solvedT = -1, gewaehlt = null, feld = null, zieh = null, frei = 0, freiZ = 0, hov = null, zeit = 0, ruhe = 0;
  const save = () => ctx.save({ map: ST.map, b: ST.bench, w: ds.map(d => d.index) });
  const ds = CODE.map((c, i) => { const d = drum({ chars: DIGITS, style: 'bone', label: `Walze ${i + 1}`, audio: au, start: ST.w[i], onChange: () => ds.length === 4 && save() }); d.group.scale.setScalar(0.6); d.group.position.set(WX(i), WY, -0.03); d.group.userData.live = true; d.part.enabled = () => !solved && frei > 0; G.add(d.group); ctx.nenne('walze' + (i + 1), d.group); return d; });
  const H = lever({ label: 'Code prüfen', audio: au, s: 0.78, onPull: pruefe }); { const l = [-1, 1].map(s => new THREE.BoxGeometry(0.484, 0.005, 0.006).translate(0.552, WY + s * 0.0275, 0.071).toNonIndexed()); for (const s of [-1, 1]) l.push(new THREE.ConeGeometry(0.016, 0.028, 4).rotateZ(s * Math.PI / 2).translate(0.552 + s * 0.255, WY, 0.052).toNonIndexed()); const z = mesh(mergeGeometries(l), MM.brass, 0, 0, 0); z.userData.live = true; G.add(z); } /* diese Reihe gilt */ H.group.position.set(0.895, WY, 0.015); H.group.userData.live = true; H.part.enabled = () => !solved && frei > 0; G.add(H.group);
  const gitter = new THREE.Group(); gitter.userData.live = true; { const t = new THREE.Group(); for (let i = 0; i < 6; i++) { t.add(box(0.016, 0.28, 0.016, MM.iron, -0.225 + i * 0.09, 0, 0)); const s = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.03, 4), MM.iron); s.position.set(-0.225 + i * 0.09, 0.15, 0); t.add(s); } for (const y of [-0.09, 0.0, 0.09]) t.add(box(0.49, 0.016, 0.012, MM.iron, 0, y, 0.006)); t.add(box(0.1, 0.085, 0.022, MM.brass, 0, 0, 0.016)); const l = cyl(0.012, 0.026, MM.dark, 12); l.rotation.x = Math.PI / 2; l.position.set(0, 0.008, 0.018); t.add(l, box(0.009, 0.026, 0.026, MM.dark, 0, -0.012, 0.018)); bake(t); gitter.add(t); } gitter.position.set(0.552, WY, 0.085); G.add(gitter);
  // --- Zuordnung
  const doppelt = () => { const z = {}; for (const c of reihenfolge) { const p = ST.map[c]; if (p) (z[p] ||= []).push(c); } return Object.entries(z).filter(([, l]) => l.length > 1); }, offen = () => reihenfolge.filter(c => !ST.map[c]), stimmt = () => reihenfolge.every(c => ST.map[c] === KLAR[c]);
  const klartext = w => [...w].map(c => ST.map[c]).join(''), falsch = () => (doppelt().length ? '' : ZEILEN.join(' ').split(/[ -]/).find(w => [...w].every(c => ST.map[c]) && [...w].some(c => ST.map[c] !== KLAR[c]))), frage = w => `${w} wird zu ${klartext(w)}. Passt das in den Satz?`; let gefragt = '';
  ctx.nenne('felder', () => (nah ? offen().flatMap(c => gruppen[c].children) : fern));
  const zuende = {}; reihenfolge.forEach(c => (zuende[c] = -9)); const funken = []; let fz = 0; const funke = (x, y, k = 1) => { const f = { x, y, z: 0.03, vx: (Math.random() - 0.5) * 0.12 * k, vy: 0.1 + Math.random() * 0.28 * k, l: 0.7 + Math.random() * 1.1, t: 0, s: 0.012 + Math.random() * 0.02 }; funken[fz++ % 90] = f; };
  function setze(c, p, still) { if (solved) return; if (p) ST.map[c] = p; else delete ST.map[c]; zuende[c] = zeit; feld = null; gewaehlt = null; if (!still) { au.play(p ? 'fire' : 'stone'); if (p && !RUHIG) satz.forEach(q => { if (q.ch === c) for (let i = 0; i < 4; i++) funke(q.x + (Math.random() - 0.5) * 0.05, q.y, 0.7); }); } stand(); save(); }
  // Erst der richtige Satz gibt die Walzen frei. Ist ein Wort voll belegt und falsch, fragt die Tafel gleich danach
  function stand() { const v = stimmt() ? 1 : 0; if (v !== frei) { frei = v; au.play('chain'); if (v) au.play('gate'); } ctx.melde('satz', !!v); melde(); const w = !solved && falsch(); if (w) { const sig = klartext(w); if (sig !== gefragt) { gefragt = sig; ctx.check(false, frage(w), sig); } } }
  function melde() {
    const d = doppelt(), o = offen().length;
    if (solved) tafel.set('Notiere dir den Code: sieben, eins, vier, eins. Die Tür zur Wappenkammer hebt sich.');
    else if (gewaehlt) tafel.set(`Du hältst ${gewaehlt} in der Hand. Für welchen Geheimbuchstaben steht es? Klicke ein Feld im Satz an.`);
    else if (feld && !d.length) tafel.set(ST.map[feld] ? `${feld} steht bei dir für ${ST.map[feld]}. Wähle einen anderen Buchstaben oder klicke noch einmal, um ihn zu löschen.` : `${feld} kommt im ganzen Text ${ANZAHL[feld]}-mal vor. Welcher Klartextbuchstabe passt hier ins Wort?`);
    else if (d.length) tafel.set(`${d[0][0]} ist doppelt vergeben: für ${d[0][1].join(' und ')}. Verschiedene Geheimbuchstaben stehen für verschiedene Klartextbuchstaben.`, true);
    else if (falsch()) tafel.set(frage(falsch()), true);
    else if (!o) tafel.set('Der Satz stimmt, die Walzen sind frei. Welche vier Ziffern nennt er?');
    else if (o === 11) tafel.set('Klick ein leeres Feld an, dann einen Buchstaben. Die Werkbank nebenan verrät die häufigsten.');
    else tafel.set(`Noch ${o === 1 ? 'ein Geheimbuchstabe' : o + ' Geheimbuchstaben'} im Satz offen. Suche angefangene Wörter und ergänze, was fehlt.`);
  }
  const vonBank = () => { if (ST.bench || solved || !ctx.isSolved('bench')) return; ST.bench = true; ruhe = -200; LOESUNG.forEach((c, i) => { if (!ST.map[c]) { setze(c, FUENF[i], true); zuende[c] = zeit + 0.7 + i * 0.28; } }); au.play('fire'); melde(); };
  function pruefe() {
    const i = ds.findIndex((d, i) => d.char !== CODE[i]); if (ctx.check(i < 0, `Ziffer ${i + 1} passt nicht. Der Satz nennt vier Zahlwörter, lies sie der Reihe nach.`, ds.map(d => d.char).join(''))) finale(false);
  }
  const finale = sofort => { if (solvedT >= 0 || solvedT === -2) return; solved = true; solvedT = sofort ? -2 : zeit; ruhe = -400; gewaehlt = feld = zieh = null; for (const c in KLAR) if (reihenfolge.includes(c)) ST.map[c] = KLAR[c]; frei = 1; melde(); if (!sofort) { au.play('fire'); setTimeout(() => au.play('magic'), 500); setTimeout(() => au.play('chime'), 2700); } };
  // --- Bedienung
  const schreibe = (f, p) => { setze(f, p); if (!falsch()) { feld = naechstes(f); melde(); } }, greif = p => { if (feld) { schreibe(feld, p); return; } gewaehlt = gewaehlt === p ? null : p; au.play('click'); melde(); }, trefferFeld = (x, y) => { let b = null, bd = 0.075; for (const q of satz) if (isL(q.ch)) { const d = Math.max(Math.abs(x - q.x), Math.abs(y - q.y - 0.03) * 0.72); if (d < bd) { bd = d; b = q; } } return b && b.ch; };
  const felder = reihenfolge.map(c => ({ obj: gruppen[c], stelle: gruppen[c].children[0], label: `Geheimbuchstabe ${c}`, k: c, enabled: () => !solved, onClick: () => { if (gewaehlt) setze(c, gewaehlt); else if (feld === c && ST.map[c]) setze(c, null); else { feld = c; au.play('stone'); melde(); } }, gleitet: true,
    onDrag: e => { if (!zieh && !ST.map[c]) return; if (!zieh) { zieh = { p: ST.map[c], von: c }; setze(c, null, true); } zieh.x = e.local.x; zieh.y = e.local.y; }, onRelease: ablegen, step: d => { const j = ST.map[c] ? LETTERS.indexOf(ST.map[c]) : d > 0 ? -1 : 26, n = j + d; setze(c, n < 0 || n > 25 ? null : LETTERS[n]); feld = c; melde(); } }));
  function ablegen() { if (!zieh) return; const { p, x, y } = zieh; zieh = null; const c = trefferFeld(x, y); if (c) setze(c, p); else { au.play('stone'); stand(); } }
  const ablage = steine.map(s => ({ obj: s.m, label: `Klartextbuchstabe ${s.c}`, c: s.c, enabled: () => !solved, onClick: () => greif(s.c), gleitet: true, onDrag: e => { gewaehlt = feld = null; zieh = { p: s.c, x: e.local.x, y: e.local.y }; }, onRelease: ablegen })), parts = [...felder, ...ds.map(d => d.part), H.part, ...ablage];
  const naechstes = c => { const i = reihenfolge.indexOf(c); for (let k = 1; k <= 11; k++) { const n = reihenfolge[(i + k) % 11]; if (!ST.map[n]) return n; } return null; };
  const zifferIn = reihum(4); let folge = '', folgeT = 0;
  const M = { group: G, size: [2.42, 1.44], view: { x: -0.23, y: 0.035 }, title: 'Substitutions-Tafel', help: 'Klick ein leeres Feld an, dann einen Buchstaben. Noch ein Klick löscht.', parts,
    knoepfe: () => (frei && !solved ? [{ text: 'Prüfen', haupt: true, tu: () => H.pull() }] : []),
    vormachen(teil) { if (teil === 'code') ds.forEach((d, i) => d.set(CODE[i])); else { reihenfolge.forEach(c => { ST.map[c] = KLAR[c]; zuende[c] = zeit; }); stand(); save(); } }, lamp: 0.8, solveDelay: RUHIG ? 1800 : 5200,
    onFocus() { nahAn(true); vonBank(); }, onBlur() { gewaehlt = feld = zieh = null; stand(); nahAn(false); },
    onChar(ch, sel) { if (solved) return false; if (ch >= '0' && ch <= '9') { if (!frei) return false; const w = sel - felder.length, aufWalze = w >= 0 && w < 4; ds[zifferIn(aufWalze ? w : -1)].set(ch); au.play('drum'); const jetzt = performance.now(); folge = (jetzt - folgeT < 2500 ? folge : '') + ch; folgeT = jetzt; if (folge.length === 4) { ds.forEach((d, i) => d.set(folge[i])); folge = ''; } /* vier Ziffern am Stück sind der ganze Code, egal auf welcher Walze die Maus liegt */ if (aufWalze) return true; feld = null; melde(); return { sel: -1 }; } // kein Feld mehr gewählt, die Eingabetaste zieht dann den Hebel
      if (!isL(ch)) return false; const f = feld || (parts[sel] && parts[sel].k); if (f) schreibe(f, ch); else greif(ch); return true; },
    update(dt, t, o = {}) {
      zeit += dt; GLUT.uniforms.uTime.value = RUHIG ? 0 : t; Z.hell = damp(Z.hell, o.focused ? 1 : 0.4, 5, dt); tafel.mesh.material.color.setScalar(Z.hell); ds.forEach(d => d.update(dt)); H.update(dt); if (!o.focused && !ST.bench && !solved && ctx.isSolved('bench')) vonBank();
      freiZ = damp(freiZ, frei, frei ? 2.6 : 6, dt); gitter.position.y = WY - freiZ * 0.36; gitter.visible = freiZ < 0.985;
      if (o.focused || o.near) ruhe = 0; else if (++ruhe > 60) return; // aus der Ferne ändert sich nichts
      hov = o.hover || null; const T = solvedT === -2 ? 99 : solvedT >= 0 ? zeit - solvedT : -1, dd = new Set(doppelt().flatMap(([, l]) => l)), hk = hov && hov.k;
      // Glut je Geheimbuchstabe: beim Setzen kurz Weißglut, dann ruhiges Glimmen
      const hitze = (c, vz) => { const a = zeit - zuende[c] - vz; return a < 0 ? 0 : clamp(a / 0.35) + 1.1 * Math.exp(-a * 2.2) * clamp(a / 0.2); };
      satz.forEach((q, n) => { if (!isL(q.ch)) { Z.set(q.g, { h: T >= 0 ? clamp(T * 1.6 - n * 0.03) : 0 }); return; } const p = ST.map[q.ch], w = clamp((q.x + 0.9) / 1.8) * 0.18, h = p ? hitze(q.ch, w) : 0, akt = feld === q.ch, dop = dd.has(q.ch), wel = T >= 0 ? 1.5 * Math.exp(-Math.pow((T - 0.25 - n * 0.045) * 3.2, 2)) + (T > 2.4 ? 0.35 : 0) : 0;
        Z.set(q.g, { c: akt || hk === q.ch ? GOLD : MEISSEL, a: T >= 0 ? 0.35 + 0.65 * clamp(1 - T) : 1, s: akt ? 0.106 : 0.092 }); Z.set(q.g + 1, { ch: p || (akt ? '-' : ' '), f: p ? 1 : 0, x: q.x, y: q.y - 0.002, z: 0.0125, s: 0.128, c: dop ? ROT : KREIDE, a: p ? 1 : akt ? 0.5 + 0.4 * Math.sin(zeit * 5) : 0, h: dop ? 0 : h + wel }); 
        const mk = dop ? 1 : 0; Z.set(q.g + 2, { ch: '2', f: 0, x: q.x + 0.026, y: q.y + 0.106, z: 0.0135, s: 0.05, c: ROT, a: mk }); Z.set(q.g + 3, { ch: '×', f: 0, x: q.x + 0.0415, y: q.y + 0.104, z: 0.0135, s: 0.045, c: ROT, a: mk }); });
      // kleiner Gesamttext läuft mit; im Finale brennt sich der Rest Zeichen für Zeichen frei
      klein.forEach((k, n) => { if (!isL(k.ch)) { Z.set(k.g, { h: T >= 0 ? clamp(T * 2 - n * 0.008) * 0.9 : 0 }); return; } const p = ST.map[k.ch]; let ch = p || k.ch, h = p ? hitze(k.ch, clamp((k.x + 0.9) / 1.8) * 0.35 + (0.62 - k.y) * 0.5) * 0.95 : 0; if (T >= 0) { const a = T - 0.5 - n * 0.0072; if (!p) { if (a > 0) { ch = KLAR[k.ch]; h = clamp(a / 0.25); } } h += a > 0 ? 1.3 * Math.exp(-a * 3) * clamp(a / 0.08) : 0; if (a > 0 && a < dt * 1.5 && T < 20 && n % 5 === 0 && !RUHIG) funke(k.x, k.y, 0.8); } const dop = dd.has(k.ch); Z.set(k.g, { ch: h > 0.02 || dop ? ch : k.ch, h: dop ? 0 : h, c: dop ? ROT : MEISSEL }); });
      // Ablage
      const benutzt = {}; for (const c of reihenfolge) if (ST.map[c]) (benutzt[ST.map[c]] ||= []).push(c);
      steine.forEach((s, i) => { const w = gewaehlt === s.c, hv = hov && hov.c === s.c, z = zieh && zieh.p === s.c && !zieh.von, b = benutzt[s.c]; s.z = damp(s.z, w ? 0.05 : hv ? 0.018 : b || z ? -0.012 : 0, 16, dt); s.m.position.z = s.z; const k = w ? 1.14 : 1; s.m.scale.set(k, k, 1); Z.set(gT + i, { ch: s.c, f: 1, x: s.x, y: s.y + (b ? 0.017 : 0), z: s.z + 0.0208, s: (b ? 0.096 : 0.118) * k, c: b ? GOLD : TINTE, a: z ? 0.3 : b ? 0.75 : 1 });
        for (let j = 0; j < 2; j++) Z.set(gM + i * 2 + j, { ch: b && b[j] ? b[j] : ' ', f: 0, x: s.x + (b && b.length > 1 ? (j - 0.5) * 0.028 : 0), y: s.y - 0.036, z: s.z + 0.0209, s: 0.056, c: b && b.length > 1 ? ROT : KREIDE, a: b && b[j] ? 1 : 0 }); });
      geistS.visible = !!zieh && zieh.x !== undefined; if (geistS.visible) { geistS.position.set(zieh.x, zieh.y, 0.05); Z.set(gG, { ch: zieh.p, f: 1, x: zieh.x, y: zieh.y, z: 0.0712, s: 0.118, c: TINTE, a: 1 }); } else Z.set(gG, { ch: 'A', x: 0, y: 0, z: 0, s: 0.01, a: 0 });
      // Funken steigen
      if (T >= 0 && T < 4 && !RUHIG && Math.random() < dt * 40) { const q = satz[Math.floor(Math.random() * satz.length)]; funke(q.x, q.y, 1.3); }
      for (let i = 0; i < 90; i++) { const f = funken[i]; if (f && f.t < f.l) { f.t += dt; f.x += (f.vx + Math.sin(f.t * 7 + i) * 0.04) * dt; f.y += f.vy * dt; f.z += 0.03 * dt; const k = 1 - f.t / f.l; Z.set(gFun + i, { ch: '*', f: 0, x: f.x, y: f.y, z: f.z, s: f.s * 2.2, h: 1 + k * 0.4, a: k }); } else Z.set(gFun + i, { a: 0, ch: '*' }); }
      const glanz = T >= 0 ? clamp((T - 2.2) / 1.2) * (RUHIG ? 1.6 : 1.6 + 0.25 * Math.sin(t * 1.3)) : 0; augen.forEach(a => (a.material.emissiveIntensity = glanz));
    },
    setSolved(sofort) { if (sofort) finale(true); else if (!solved) finale(false); ds.forEach((d, i) => { d.set(CODE[i], sofort); d.enabled = false; }); },
    async testSolve() { reihenfolge.forEach((c, i) => { if (ST.map[c] !== KLAR[c]) { gewaehlt = null; feld = c; greif(KLAR[c]); } }); await later(1200); ds.forEach((d, i) => d.set(CODE[i])); await later(300); H.pull(); await later(700); },
    zustand: () => ({ map: { ...ST.map }, frei, gewaehlt, feld, solved, offen: offen().join(''), doppelt: doppelt(), walzen: ds.map(d => d.char).join(''), tafel: tafel.text, klar: klein.map(k => Z.st[k.g].ch).join('') }) };
  if (stimmt()) freiZ = 1; stand(); return M;
}

const mitBank = ctx => ({ ...ctx, isSolved: l => l === 'bench' || ctx.isSolved(l) });
export const DEMOS = { bench: ctx => bench(ctx), owl: ctx => owl(mitBank(ctx)), owlLeer: ctx => owl(ctx) };
