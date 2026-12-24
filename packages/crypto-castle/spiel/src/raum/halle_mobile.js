// Buchstaben-Mobile: ein Huffman-Baum zum Anfassen. Fünf Säcke hängen an einem Tragbalken, vier Querhölzer verbinden sie. Regeln: halle_regeln.js
//
// Ablauf (stufe): 0 alles liegt unter Planen, bis die Orgel gespielt hat · 1 Baum bauen, Band messen · 2 Wort auf dem Band lesen · 4 gelöst, das Mobile steigt zur Decke
//   Alles geschieht im Blick von vorn (Sitz): Last anklicken, zweite Last anklicken, schon hängen beide an einem Querholz (die erste links, die zweite rechts).
//   Die Schiefertafel rechts schreibt jede Verbindung mit: 2 + 4 = 6. Alles hängt immer waagerecht, nichts kann verloren gehen.
// Alles Bewegliche steckt in einem Sammelnetz (Säcke, Seile, Hölzer, Schranktüren), alle Aufschriften in einem zweiten, das Leuchten in einem dritten, Band, Tafel und Maßstab in einem vierten.
import * as THREE from 'three';
import { Kit, surf } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { Sammel } from './sammel.js';
import { quader } from '../game/wahl.js';
import * as H from './halle_regeln.js';
import { WAHL } from '../inhalt/finale.js';

const SACKTUCH = surf('stoff', 0xa08455), FLICKEN = surf('stoff', 0x8c7447), SEIL = surf('stoff', 0x9c8455), PI = Math.PI;
const MASS = { E: [0.3, 1.4], N: [0.262, 1.2], A: [0.232, 1.06], R: [0.21, 0.96], B: [0.172, 0.82] }, LUFT = 0.14, UNTEN = 0.27; // Halbmesser und Höhe wachsen mit der Anzahl
const SCHIENE = 3.96, STUFE = 0.385, HUB = 3.35, TIEFE = -3.12, ZB = 0.42, ZH = 0.48, BIT = 0.05, LANG = 3.1, GROSS = 0.215, XR = 1.55, TAG = 0.55, TIEF = 1.045; // Tragbalken, Höhe je Baumebene, Hub nach dem Lösen, Lage unter der Plane, Bandmaß, Größe der Sackschilder
const SCHRANK = { x: 0.23, z: -2.117, ry: 0.387, b: 2.92, h: 2.5, t: 0.74 }, BLATT = 0.665, BLATTH = 2.14;
const M4 = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(sx, sy, sz)).setPosition(x, y, z);
const HOCH = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion();
const seilM = (a, b) => { v1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = v1.length() || 1e-3; q1.setFromUnitVectors(HOCH, v1.divideScalar(l)); return new THREE.Matrix4().compose(v2.set(...a), q1, new THREE.Vector3(1, l, 1)); };

// ---------------------------------------------------------------- Bauteile
function sackGeo(b) { // Ursprung oben am Knoten, der Sack hängt darunter: praller Bauch, Zipfel unten, Raffung über dem Strick
  const [r, h] = MASS[b], k = new Kit(), P = [[0.001, 0.015], [0.6, 0], [0.88, 0.035], [1, 0.13], [1.02, 0.3], [0.99, 0.5], [0.93, 0.66], [0.78, 0.775], [0.5, 0.85], [0.3, 0.885]].map(([a, y]) => [a * r, -h + y * h]), n = 20;
  k.at(0, 0, 0).lathe(P, n, SACKTUCH, { seed: r * 10 }).lathe([[0.3 * r, -h * 0.115], [0.34 * r, -h * 0.08], [0.6 * r, -h * 0.015], [0.66 * r, 0.02]], n, SACKTUCH, { tint: 1.1 }).lathe([[0.62 * r, 0.018], [0.3 * r, -h * 0.05], [0.001, -h * 0.06]], n, SACKTUCH, { tint: 0.55 });
  const V = (i, f) => { const x = k.p[i], y = k.p[i + 1], z = k.p[i + 2], a = Math.atan2(x, z), t = -y / h, q = f(a, t); k.p[i] = x * q; k.p[i + 2] = z * q; }, s = r * 57; // Beulen vom Korn unten, tiefe Falten an der Raffung
  for (let i = 0; i < k.p.length; i += 3) V(i, (a, t) => 1 + 0.035 * Math.sin(2 * a + s + t * 5) + 0.028 * Math.sin(3 * a - s + t * 9) * Math.min(1, t * 2) + (t < 0.32 ? 0.13 * Math.pow(1 - t / 0.32, 0.7) * Math.sin(7 * a + s) : 0));
  for (let i = 0; i < k.i.length; i += 6) { const e = [k.i[i], k.i[i + 1], k.i[i + 2], k.i[i + 5]], q = j => new THREE.Vector3(k.p[e[j] * 3], k.p[e[j] * 3 + 1], k.p[e[j] * 3 + 2]), m = q(1).sub(q(0)).cross(q(2).sub(q(0))); if (m.lengthSq() < 1e-14) continue; m.normalize(); for (const j of e) { const o = j * 3, w = new THREE.Vector3(k.n[o], k.n[o + 1], k.n[o + 2]).lerp(m, 0.55).normalize(); k.n[o] = w.x; k.n[o + 1] = w.y; k.n[o + 2] = w.z; } }
  k.lathe([[0.3 * r, -h * 0.13], [0.33 * r + 0.018, -h * 0.12], [0.33 * r + 0.018, -h * 0.09], [0.3 * r, -h * 0.08]], 12, SEIL, { ring: true, tint: 0.6 });
  for (const s of [1, -1]) { k.at(0, -h * TAG, 0, 0, s > 0 ? 0 : PI).box(ZB + 0.03, ZH + 0.03, 0.03, MAT.wood, { z: r * TIEF, seed: r * 40, tint: 1.25 }); }
  if (b === 'N' || b === 'E') k.at(r * 0.97, -h * 0.66, 0, 0, PI / 2).box(0.16, 0.2, 0.02, FLICKEN, { z: 0.02, tint: 0.9 });
  return k.geometry();
}
const teil = f => { const k = new Kit(); k.at(0, 0, 0); f(k); return k.geometry(); };
const GEO = {
  seil: () => teil(k => k.lathe([[0.016, 0], [0.016, 1]], 6, SEIL)), kette: () => teil(k => k.lathe([[0.024, 0], [0.024, 1]], 6, SEIL, { tint: 0.75 })),
  holz: () => teil(k => k.box(1, 0.1, 0.085, MAT.wood, { seed: 3, tint: 1.1 })),
  mitte: () => teil(k => { k.box(0.32, 0.29, 0.13, MAT.woodDark, { seed: 2 }).box(0.05, 0.32, 0.142, MAT.iron, { x: -0.15, tint: 1.2 }).box(0.05, 0.32, 0.142, MAT.iron, { x: 0.15, tint: 1.2 }).box(0.05, 0.05, 0.05, MAT.iron, { y: 0.17, tint: 1.4 }); }),
  scheibe: () => teil(k => k.at(0, 0, 0, PI / 2).lathe([[0.001, -0.066], [0.1, -0.066], [0.116, -0.05], [0.116, 0.05], [0.1, 0.066], [0.001, 0.066]], 16, MAT.iron, { ring: true, weich: false, tint: 0.8 })),
  haken: () => teil(k => { k.box(0.11, 0.1, 0.31, MAT.iron, { y: 0.02, tint: 1.3 }).box(0.03, 0.14, 0.03, MAT.iron, { y: -0.08, tint: 1.5 }); }),
  tuer: s => teil(k => { for (let i = 0; i < 3; i++) k.box(BLATT / 3 - 0.012, BLATTH, 0.042, MAT.wood, { x: s * (BLATT / 3 * (i + 0.5)), y: BLATTH / 2, seed: i + 3 * s, tint: 0.92 + 0.12 * (i % 2) }); for (const y of [0.3, BLATTH - 0.3]) k.box(BLATT - 0.04, 0.09, 0.062, MAT.iron, { x: s * BLATT / 2, y, tint: 1.1 }); }),
};

// Aufschriften: Vierecke, die ihre Lage und ihren Bildausschnitt wechseln können, alle in einem Netz
class Zettel {
  constructor(n, mat) { const g = this.g = new THREE.BufferGeometry(), ix = []; for (const [k, z] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(n * 4 * z), z)); for (let i = 0; i < n; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); g.setIndex(ix); this.netz = new THREE.Mesh(g, mat); this.netz.frustumCulled = false; this.netz.raycast = () => {}; this.netz.userData.dyn = this.netz.userData.noOutline = true; for (let i = 0; i < n; i++) this.setze(i, null); }
  setze(i, m, w = 1, h = 1, uv = null) { const { position: P, normal: N, uv: U } = this.g.attributes; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], k) => { if (!m) return P.setXYZ(i * 4 + k, 0, -999, 0); v1.set(a * w / 2, b * h / 2, 0).applyMatrix4(m); P.setXYZ(i * 4 + k, v1.x, v1.y, v1.z); v2.set(0, 0, 1).transformDirection(m); N.setXYZ(i * 4 + k, v2.x, v2.y, v2.z); uv && U.setXY(i * 4 + k, uv[0] + (a + 1) / 2 * uv[2], uv[1] + (b + 1) / 2 * uv[3]); }); P.needsUpdate = N.needsUpdate = U.needsUpdate = true; }
}
function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), Z = {}; let X = 0, Y = 0, zh = 0;
  const zelle = (name, w, h, male) => { if (X + w > 1024) { X = 0; Y += zh + 4; zh = 0; } x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, w, h); x.clip(); male(w, h); x.restore(); Z[name] = [X / 1024, 1 - (Y + h) / 1024, w / 1024, h / 1024]; X += w + 4; zh = Math.max(zh, h); };
  const schrift = (t, px, X, Y, f, font = 'Cinzel, Georgia, serif') => { x.font = `700 ${px}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = f; x.fillText(t, X, Y); };
  for (const b in H.SAECKE) zelle(b, 168, 184, (w, h) => { x.fillStyle = '#ead9ae'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5a3a1c'; x.lineWidth = 7; x.strokeRect(5, 5, w - 10, h - 10); schrift(b, 84, w / 2, 50, '#7a1a0a'); x.fillStyle = '#5a3a1c'; x.fillRect(26, 90, w - 52, 4); schrift(H.SAECKE[b], 92, w / 2, 140, '#2a1708'); });
  for (let n = 0; n <= 28; n++) if ([6, 7, 9, 11, 12, 14, 15, 17].includes(n) || (n > 7 && n <= 28)) zelle('s' + n, 96, 84, (w, h) => { x.fillStyle = '#ead9ae'; x.fillRect(0, 0, w, h); schrift(n, 80, w / 2, h * 0.55, '#2a1708'); });
  for (const [z, f, g] of [['0', '#cfe6ff', '#1d3a5c'], ['1', '#ffe2a0', '#6b3a0c']]) { zelle('b' + z, 92, 92, (w, h) => { x.beginPath(); x.arc(w / 2, h / 2, 44, 0, 7); x.fillStyle = g; x.fill(); schrift(z, 74, w / 2, h * 0.55, f); }); zelle('g' + z, 128, 128, (w, h) => { const r = x.createRadialGradient(64, 64, 4, 64, 64, 64), k = z === '0' ? '130,190,255' : '255,190,80'; r.addColorStop(0, `rgba(${k},.95)`); r.addColorStop(0.35, `rgba(${k},.42)`); r.addColorStop(1, `rgba(${k},0)`); x.fillStyle = r; x.fillRect(0, 0, w, h); }); }
  zelle('schild', 300, 170, (w, h) => { x.fillStyle = '#ead9ae'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5a3a1c'; x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10); schrift('Ich gehe auf,', 30, w / 2, 48, '#2a1708'); schrift('wenn die Orgel', 30, w / 2, 88, '#2a1708'); schrift('richtig spielt.', 30, w / 2, 128, '#2a1708'); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.fest = true; return { tex: t, Z };
}

// Band, Schiefertafel und Maßstab: ein Bild, ein Netz. Das Band kommt rechts aus dem Kasten, der Anfang läuft voraus nach links, was nicht in die Rinne passt, hängt am Ende herunter.
class Band {
  constructor() {
    const c = this.c = document.createElement('canvas'); c.width = 2048; c.height = 512; this.x = c.getContext('2d'); this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const N = this.N = 48, g = this.g = new THREE.BufferGeometry(), n = (N + 1) * 2 + 8, ix = []; g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(n * 3).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    for (let i = 0; i < N; i++) { const a = i * 2; ix.push(a, a + 2, a + 3, a, a + 3, a + 1); } for (let j = 0; j < 2; j++) { const a = (N + 1) * 2 + j * 4; ix.push(a, a + 1, a + 2, a, a + 2, a + 3); } g.setIndex(ix);
    const Q = (o, x0, x1, y0, y1, z, u0, u1, v0, v1) => [[x0, y0, u0, v0], [x1, y0, u1, v0], [x1, y1, u1, v1], [x0, y1, u0, v1]].forEach(([x, y, u, v], k) => { g.attributes.position.setXYZ(o + k, x, y, z); g.attributes.uv.setXY(o + k, u, v); });
    Q((N + 1) * 2, -LANG / 2, LANG / 2, -0.165, -0.065, 0.171, 0, 1, 1 - 200 / 512, 1 - 134 / 512); Q((N + 1) * 2 + 4, -1.3, 1.3, 0.235, 0.655, 0.066, 0, 1, 0, 1 - 204 / 512); // Maßstab unter der Rinne, Tafel darüber
    this.netz = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: this.tex, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: this.tex, emissiveIntensity: 0.1 })); this.netz.frustumCulled = false; this.netz.raycast = () => {}; this.netz.userData.dyn = this.netz.userData.noOutline = true; this.aus = 0; this.L = 0; this.bits = null; this.massstab(); this.tafel(['']); this.lege(0);
  }
  massstab() { const { x } = this; x.fillStyle = '#d9c48f'; x.fillRect(0, 134, 2048, 66); x.fillStyle = '#2a1708'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i <= 62; i++) { const X = 4 + i / 62 * 2040; x.fillRect(X - 1.5, 134, 3, i % 10 ? 12 : 22); if (i && i % 10 === 0 && i < 60) { x.font = '700 40px Cinzel, Georgia, serif'; x.fillText(i, X, 180); } } x.font = '700 40px Cinzel, Georgia, serif'; x.fillStyle = '#7a1a0a'; x.textAlign = 'left'; x.fillText('62 Bit', 12, 180); this.tex.needsUpdate = true; }
  tafel(L) { const { x } = this; x.fillStyle = '#23262b'; x.fillRect(0, 204, 2048, 308); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${0.01 + (i % 5) * 0.004})`; x.fillRect((i * 337) % 2048, 204 + (i * 71) % 300, 260, 5); } x.fillStyle = '#eef0e6'; x.textAlign = 'center'; x.textBaseline = 'middle'; const f0 = L.length > 1 ? 118 : 210; L.forEach((t, i) => { let f = f0; x.font = `700 ${f}px Cinzel, Georgia, serif`; const m = x.measureText(t).width; if (m > 1900) x.font = `700 ${f = f * 1900 / m}px Cinzel, Georgia, serif`; x.fillText(t, 1024, 358 + (i - (L.length - 1) / 2) * 134); }); this.tex.needsUpdate = true; }
  schreibe(bits, gross) { const { x } = this, n = bits.length; this.bits = bits; this.m = gross ? GROSS : BIT; this.L = n * this.m; x.fillStyle = '#efe3c2'; x.fillRect(0, 0, 2048, 130); x.fillStyle = 'rgba(90,60,20,.25)'; x.fillRect(0, 0, 2048, 4); x.fillRect(0, 126, 2048, 4); const w = 2048 / n; x.textAlign = 'center'; x.textBaseline = 'middle'; [...bits].forEach((b, i) => { x.font = `700 ${gross ? 122 : Math.min(74, w * 1.65)}px "Courier Prime", monospace`; x.fillStyle = b === '1' ? '#8a2a08' : '#16324f'; x.fillText(b, (i + 0.5) * w, gross ? 72 : 70); if (i) { x.fillStyle = 'rgba(90,60,20,.3)'; x.fillRect(i * w - 1, 10, 2, 110); } }); this.tex.needsUpdate = true; }
  lege(aus) { // aus = so viel Band ist schon heraus (Meter)
    this.aus = aus; const { N } = this, P = this.g.attributes.position, U = this.g.attributes.uv, L = this.L || 1, sicht = Math.min(aus, L); for (let i = 0; i <= N; i++) { const s = i / N * sicht, d = Math.min(aus, L) - s; const hoch = this.m === GROSS; let X = XR - d, y = hoch ? 0.06 : 0.035, z = 0.172 + 0.004 * Math.sin(d * 9), dy = hoch ? 0.125 : 0.085, dx = 0; const u = d - LANG; if (u > 0) { const w = Math.min(1, u / 0.18), a = w * PI / 2; X = -XR - 0.02 - 0.09 * Math.sin(a); y = 0.035 - Math.max(0, u - 0.05); dx = 0.085 * Math.sin(a); dy *= Math.cos(a); } P.setXYZ(i * 2, X + dx, y - dy, z); P.setXYZ(i * 2 + 1, X - dx, y + dy, z); const uu = s / L; U.setXY(i * 2, uu, 1 - 130 / 512); U.setXY(i * 2 + 1, uu, 1); }
    P.needsUpdate = U.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- Das Rätsel
export function mobile(ctx) {
  const kulisse = !!(ctx.api.unbenutzt && ctx.api.unbenutzt(ctx.id)); // heute nicht dran: Annas Gestell bleibt weg, es sähe nur leer aus
  const { E, api, bau: k, root, P, ruhig } = ctx, D = MAT.woodDark, I = MAT.iron, S = new Sammel({ name: 'mobile', schatten: true });
  let L = [...H.REIHE], folge = [], stufe = 0, wort = '', hub = TIEFE, hand = null, auf = 0, aufZiel = 0, laeuft = false, wach = 3, glanz = 0, gemessen = null, tot = false; const pfad = {};

  // ---- Fester Bau: Schrank an der Wand, Gestell mit Annas Notiz, Umlenkrollen unter der Decke
  { const { x, z, ry, b, h, t } = SCHRANK, q = () => k.at(x, 0, z, 0, ry); q().box(b + 0.12, 0.16, t + 0.08, D, { y: 0.08, seed: 1 }).box(b + 0.2, 0.12, t + 0.14, D, { y: h + 0.06, seed: 2 }).box(b + 0.04, 0.07, t + 0.02, MAT.wood, { y: h + 0.155, seed: 3 }).box(b, h - 0.1, 0.05, D, { y: h / 2 + 0.05, z: -t / 2 + 0.025, tint: 0.55 });
    for (const s of [-1, 1]) { q().box(0.09, h - 0.12, t, D, { x: s * (b / 2 - 0.045), y: h / 2 + 0.06, seed: s }).box(0.16, 0.5, 0.05, I, { x: s * (b / 2 - 0.05), y: 0.5, z: t / 2 + 0.01 }).box(0.16, 0.5, 0.05, I, { x: s * (b / 2 - 0.05), y: h - 0.4, z: t / 2 + 0.01 }); } q().box(b - 0.18, 0.13, 0.06, D, { y: h - 0.065, z: t / 2 - 0.03, seed: 5 }).box(b - 0.16, 0.05, 0.05, I, { y: h - 0.22, z: 0.02, tint: 1.2 });
    q().box(1.25, 0.34, 0.05, D, { y: h + 0.33, z: t / 2 - 0.12, topX: 0.42, seed: 7 }).at(x + Math.sin(ry) * 0.29, h + 0.32, z + Math.cos(ry) * 0.29, 0, ry); const c = ctx.collider(-b / 2 - 0.05, -t / 2, b / 2 + 0.05, t / 2 + 0.03, 0, 3, { x, z, ry }); for (const q of c.teile || [c]) q.noTop = true; // niemand steht oben
    for (const u of [-1.3, -0.45, 0.45, 1.3]) { const w = -t / 2 - 0.55; ctx.colliderC(x + u * Math.cos(ry) + w * Math.sin(ry), z - u * Math.sin(ry) + w * Math.cos(ry), 0.8, 0, 3.2).noTop = true; } // Hohlraum dahinter: wer von oben kommt, landet vor dem Schrank
    const l = ctx.lokal(new THREE.Vector3(-8.95, 0, -40.8)); ctx.colliderC(l.x, l.z, 0.5, 0, 8).noTop = true; } // Spalt zwischen Schrank, Uhr und Rundwand geschlossen
  // Gestell mit Annas Zettel links, Schiefertafel rechts: beides steht erst da, wenn die Plane weg ist
  const G = { x: -2.16, z: 0.5, ry: 0.62 }, T = { x: 2.5, z: 0.35, ry: -0.5 }, beiwerk = new THREE.Group(), stehen = []; root.add(beiwerk); let rechnung = null; const vor = (o, u, y, w) => ({ x: o.x + u * Math.cos(o.ry) + w * Math.sin(o.ry), y, z: o.z - u * Math.sin(o.ry) + w * Math.cos(o.ry), ry: o.ry });
  if (!kulisse) { const g = new Kit(); for (const o of [G, T]) { for (const s of [-1, 1]) { const f = vor(o, s * 0.5, 0, 0); g.at(f.x, 0, f.z, 0, o.ry).box(0.09, 2.05, 0.09, D, { y: 1.02, seed: s }).box(0.12, 0.09, 0.6, D, { y: 0.045, seed: s + 4 }); } g.at(o.x, 0, o.z, 0, o.ry).box(1.2, 0.09, 0.1, D, { y: 2.05, seed: 6 }).box(1.02, 1.42, 0.04, o === T ? surf('putz', 0x22282c) : MAT.wood, { y: 1.27, z: 0.01, seed: 8, tint: 0.85 }).box(1.12, 0.07, 0.08, D, { y: 0.53, seed: 9 }); stehen.push(ctx.collider(-0.58, -0.16, 0.58, 0.16, 0, 2.1, o)); } ctx.netz(g, { an: beiwerk, schatten: true });
    const s = ctx.schilder([{ text: 'Verbindungen', w: 0.96, h: 0.17, ...vor(T, 0, 1.88, 0.036), fg: '#ffd98a' }, ...[0, 1, 2, 3].map(i => ({ text: ' ', w: 0.98, h: 0.25, ...vor(T, 0, 1.65 - i * 0.235, 0.036), fg: '#eef0e6' })), { text: ' ', w: 0.98, h: 0.22, ...vor(T, 0, 0.71, 0.036), fg: '#ffd98a' }]); beiwerk.add(s.netz); rechnung = s.setze; }
  E.doc('anna_huffman', { x: 0, y: 0, z: 0, w: 0.9, parent: (() => { const g = new THREE.Group(), o = vor(G, 0, 1.27, 0.032); g.position.set(o.x, o.y, o.z); g.rotation.y = G.ry; beiwerk.add(g); return g; })() });
  const plane = (() => { const g = new Kit(), S = surf('stoff', 0xa8966a), falten = (n, b, y, z) => { for (let i = 0; i < n; i++) g.box(0.09, y, 0.07, S, { x: (i / (n - 1) - 0.5) * b, y: y / 2, z, topX: 0.02, topZ: 0.01, seed: i, tint: 0.85 + 0.3 * ((i * 7) % 5) / 5 }); };
    g.at(0, 0, -0.1).box(3.9, 1.5, 1.5, S, { y: 0.75, topX: 1.82, topZ: 0.62, seed: 2 }).box(3.64, 0.16, 1.24, S, { y: 1.58, topX: 1.5, topZ: 0.3, seed: 3, tint: 1.08 }); falten(13, 3.6, 1.42, 0.72); for (const o of [G, T]) { g.at(o.x, 0, o.z, 0, o.ry).box(1.5, 2.1, 0.62, S, { y: 1.05, topX: 0.62, topZ: 0.14, seed: o.x, tint: 0.95 }).box(1.24, 0.08, 0.28, S, { y: 2.14, topX: 0.5, topZ: 0.05, seed: 5 }); falten(7, 1.3, 1.5, 0.28); }
    const m = ctx.netz(g, { schatten: true }); m.raycast = () => {}; return m; })(), planeC = [ctx.collider(-1.95, -0.85, 1.95, 0.65, 0, 1.7)]; for (const c of planeC) c.on = false;
  const zeigPlane = v => { plane.visible = v; plane.scale.y = 1; beiwerk.visible = !v && !kulisse; for (const c of planeC) c.on = v; for (const c of stehen) c.on = v || !kulisse; };
  { const DECKE = 8.42; for (const s of [-1, 1]) k.at(s * 1.15, DECKE, 0).box(0.16, 0.2, 0.3, D, { seed: s }).at(s * 1.15, DECKE - 0.12, 0, PI / 2).lathe([[0.02, -0.05], [0.13, -0.05], [0.09, 0], [0.13, 0.05], [0.02, 0.05]], 12, I, { ring: true }); k.at(0, DECKE - 0.05, 0, 0, 0, PI / 2).lathe([[0.02, -1.15], [0.02, 1.15]], 6, SEIL); }
  const innen = new THREE.Group(); { const g = innen, { x, z, ry, t } = SCHRANK; g.position.set(x - (t / 2 - 0.06) * Math.sin(ry), 1.74, z - (t / 2 - 0.06) * Math.cos(ry)); g.rotation.y = ry; root.add(g); E.doc('emil_hex', { x: 0, y: 0, z: 0, w: 0.92, parent: g }); }

  // ---- Tragbalken mit Rinne und Bandkasten: ein Netz, hebt sich mit der Winde
  const rk = new Kit(); rk.at(0, 0, 0).box(LANG + 0.42, 0.2, 0.24, MAT.wood, { seed: 3 }).box(LANG + 0.1, 0.14, 0.05, D, { y: -0.115, z: 0.143, seed: 5 }).box(LANG + 0.06, 0.03, 0.09, D, { y: -0.052, z: 0.145, seed: 6 }).box(0.3, 0.34, 0.34, D, { x: XR + 0.15, y: 0.03, z: 0.07, seed: 7 }).box(0.32, 0.05, 0.36, I, { x: XR + 0.15, y: 0.17, z: 0.07 }).box(0.32, 0.05, 0.36, I, { x: XR + 0.15, y: -0.12, z: 0.07 }).box(2.76, 0.56, 0.05, D, { y: 0.44, z: 0.035, seed: 9 }).box(0.08, 0.3, 0.1, D, { x: -1, y: 0.2 }).box(0.08, 0.3, 0.1, D, { x: 1, y: 0.2 });
  for (const s of [-1, 1]) rk.box(0.07, 0.07, 0.62, D, { x: s * 0.32, y: 0.1, z: -0.36, seed: s }).box(0.07, 0.24, 0.05, D, { x: s * 0.32, y: 0.2, z: -0.66 }).box(0.09, 0.3, 0.3, I, { x: s * 1.15, y: 0, tint: 1.1 }).box(0.05, 0.08, 0.05, I, { x: s * 1.15, y: 0.17, tint: 1.4 });
  const balken = ctx.netz(rk, { schatten: true, y: SCHIENE }), band = new Band(); band.netz.position.y = SCHIENE; root.add(band.netz);

  // ---- Bewegliches
  const sack = {}, holz = [], N = {}; for (const b of H.REIHE) { sack[b] = { s: S.teil(sackGeo(b)), seil: S.teil(GEO.seil()), haken: S.teil(GEO.haken()) }; N[b] = { x: 0, y: UNTEN + MASS[b][1], z: 0, vx: 0, vy: 0, vz: 0 }; }
  for (let i = 0; i < 4; i++) { holz.push({ h: S.teil(GEO.holz()), m: S.teil(GEO.mitte()), l: S.teil(GEO.scheibe()), r: S.teil(GEO.scheibe()), seil: S.teil(GEO.seil()), haken: S.teil(GEO.haken()) }); N[i] = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, l: -0.4, r: 0.4 }; }
  const ketten = [S.teil(GEO.kette()), S.teil(GEO.kette())], blatt = [GEO.tuer(1), GEO.tuer(1), GEO.tuer(-1), GEO.tuer(-1)].map(g => S.teil(g)); S.bau(); root.add(S.netz);
  const besitzer = new Map(); for (const b of H.REIHE) for (const i of [sack[b].s, sack[b].seil, sack[b].haken]) besitzer.set(i, b); holz.forEach((o, q) => { for (const i of Object.values(o)) besitzer.set(i, q); });
  const bild = atlas(), Zt = new Zettel(35, new THREE.MeshLambertMaterial({ map: bild.tex, alphaTest: 0.4, emissive: 0xffffff, emissiveMap: bild.tex, emissiveIntensity: 0.07 })), Gl = new Zettel(16, new THREE.MeshBasicMaterial({ map: bild.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); Gl.netz.renderOrder = 3; Gl.netz.userData.noAO = true; Zt.netz.receiveShadow = true; root.add(Zt.netz, Gl.netz);
  const fleck = {}; for (const b of H.REIHE) fleck[b] = ctx.fleck(MASS[b][0] * 2.1);

  // ---- Lage: Säcke in der Reihenfolge der Blätter nebeneinander, Querhölzer in der Mitte ihrer beiden Seiten, Höhe nach Baumebene
  const ziel = {}; function ordne() {
    const alle = L.flatMap(H.blaetter); let x = -(alle.reduce((s, b) => s + MASS[b][0] * 2, 0) + LUFT * 4) / 2; for (const b of alle) { x += MASS[b][0]; ziel[b] = { x, y: UNTEN + MASS[b][1] }; x += MASS[b][0] + LUFT; }
    const geh = n => { if (H.istSack(n)) return { x: ziel[n].x, h: 0 }; const l = geh(n.l), r = geh(n.r), h = Math.max(l.h, r.h) + 1; ziel[n.q] = { x: (l.x + r.x) / 2, y: 1.98 + STUFE * h, l: l.x, r: r.x }; return { x: ziel[n.q].x, h }; }; L.forEach(geh); const an = new Set(L.flatMap(H.balken).map(b => b.q)); for (let i = 0; i < 4; i++) if (!an.has(i)) ziel[i] = { x: 0, y: SCHIENE + 0.19, z: -0.2 - i * 0.125, l: -0.42, r: 0.42, lager: true }; wach = 3;
  }
  const knoten = n => (H.istSack(n) ? [n] : [n.q, ...knoten(n.l), ...knoten(n.r)]), wurzel = n => (H.istSack(n) ? n : n.q), last = w => L[H.lastVon(L, w)];
  const lok = new THREE.Vector3();
  function versatz(n) { // die gewählte Last kommt nach vorn, wer im Raum zwischen den Säcken steht, schiebt sie beiseite
    if (hand !== null) return [0, n === last(hand) ? 0.45 : 0]; if ((stufe !== 1 && stufe !== 2) || sitz.offen) return [0, 0]; let dx = 0, dz = 0;
    for (const b of H.blaetter(n)) { const x = ziel[b].x - lok.x, z = -lok.z, d = Math.hypot(x, z), r = MASS[b][0] + 0.4; if (d < r) { const w = Math.min(0.5, (r - d) * 1.15), q = d > 0.02 ? 1 / d : 0; dx += x * q * w; dz += (q ? z * q : 1) * w; } } const l = Math.hypot(dx, dz); if (l > 0.6) { dx *= 0.6 / l; dz *= 0.6 / l; } return [dx, dz];
  }
  function schritt(dt) {
    const om = 6.5, ze = ruhig ? 1 : 0.42, feder = (o, a, v, z) => { o[v] += ((z - o[a]) * om * om - 2 * ze * om * o[v]) * dt; o[a] += o[v] * dt; return Math.abs(o[v]) + Math.abs(z - o[a]); }; let m = 0;
    for (const n of L) { const [dx, dz] = versatz(n); for (const i of knoten(n)) { const o = N[i], z = ziel[i]; if (o.warte > 0) { o.warte -= dt; m = 1; continue; } m = Math.max(m, feder(o, 'x', 'vx', z.x + dx), feder(o, 'z', 'vz', dz), feder(o, 'y', 'vy', z.y)); } }
    for (let i = 0; i < 4; i++) { const o = N[i], z = ziel[i]; if (z.lager) m = Math.max(m, feder(o, 'x', 'vx', 0), feder(o, 'z', 'vz', z.z), feder(o, 'y', 'vy', z.y)); const e = 1 - Math.exp(-9 * dt); o.l += (z.l - z.x - o.l) * e; o.r += (z.r - z.x - o.r) * e; m = Math.max(m, Math.abs(z.l - z.x - o.l)); } return m;
  }
  const heben = i => { const o = N[i], z = ziel[i]; if (z.lager) return 0; const d2 = (o.x - z.x) ** 2 + o.z ** 2; return Math.min(1, d2 / 5.2); }; // ein Pendel steigt, wenn es ausschlägt
  function stelle() {
    const da = stufe > 0 && !tot, Y = hub;
    const oben = {}, geh = (n, an) => { oben[H.istSack(n) ? n : n.q] = an; if (!H.istSack(n)) { const o = N[n.q]; geh(n.l, [() => [o.x + o.l, o.y + Y + heben(n.q), o.z]]); geh(n.r, [() => [o.x + o.r, o.y + Y + heben(n.q), o.z]]); } }; for (const n of L) geh(n, null);
    const schiene = o => Math.max(-1.5, Math.min(1.5, o.x)); let zi = 0;
    for (const b of H.REIHE) { const o = N[b], t = sack[b], [r, h] = MASS[b]; let m;
      if (tot) { const u = { E: -1.0, R: -0.45, B: 0, A: 0.46, N: 1.0 }[b], /* die kleinen in der Mitte, darüber hängt der Zettel */ c = Math.cos(SCHRANK.ry), s = Math.sin(SCHRANK.ry); m = M4(SCHRANK.x + u * c, 0.17 + h, SCHRANK.z - u * s, 1, 1, 1, SCHRANK.ry); S.lage(t.s, auf > 0 ? m : null); S.lage(t.seil, null); S.lage(t.haken, null); fleck[b].weg(); zi += 2; continue; }
      if (!da) { for (const i of Object.values(t)) S.lage(i, null); fleck[b].weg(); Zt.setze(zi++, null); Zt.setze(zi++, null); continue; }
      const y = o.y + Y + heben(b); m = M4(o.x, y, o.z); S.lage(t.s, m); const an = oben[b] ? oben[b][0]() : [schiene(o), SCHIENE + Y - 0.14, 0]; S.lage(t.seil, seilM([o.x, y - 0.03, o.z], an)); S.lage(t.haken, oben[b] ? null : M4(an[0], SCHIENE + Y - 0.02, 0)); fleck[b].setze(o.x, 0.05, o.z, Math.max(0.35, 1 - (y - h) / 5));
      for (const s of [1, -1]) Zt.setze(zi++, M4(o.x, y - h * TAG, o.z + s * (r * TIEF + 0.0165), 1, 1, 1, s > 0 ? 0 : PI), ZB, ZH, bild.Z[b]); }
    let gi = 0; for (let i = 0; i < 4; i++) { const o = N[i], t = holz[i], lager = ziel[i].lager, y = o.y + Y + heben(i), xl = o.x + o.l, xr = o.x + o.r; S.lage(t.h, M4((xl + xr) / 2, y, o.z, Math.max(0.05, xr - xl), 1, 1)); S.lage(t.m, M4(o.x, y, o.z)); S.lage(t.l, M4(xl, y, o.z)); S.lage(t.r, M4(xr, y, o.z));
      const an = lager ? null : oben[i] ? oben[i][0]() : [schiene(o), SCHIENE + Y - 0.14, 0]; S.lage(t.seil, an ? seilM([o.x, y + 0.16, o.z], an) : null); S.lage(t.haken, an && !oben[i] ? M4(an[0], SCHIENE + Y - 0.02, 0) : null);
      for (const s of [1, -1]) { const zeig = !lager && !tot, w = s > 0 ? 0 : PI, z = o.z + s * 0.0675, summe = zeig ? 's' + H.gewicht(H.lastVon(L, i) < 0 ? 'E' : findeQ(i)) : null; Zt.setze(zi++, zeig ? M4(o.x, y, o.z + s * 0.0665, 1, 1, 1, w) : null, 0.27, 0.24, bild.Z[summe]); for (const [X, b] of [[xl, '0'], [xr, '1']]) { Zt.setze(zi++, zeig ? M4(X, y, z, 1, 1, 1, w) : null, 0.2, 0.2, bild.Z['b' + b]); const g = zeig ? Math.max(glanz, pfad[i + b] || 0) : 0; Gl.setze(gi++, g > 0.02 ? M4(X, y, z + s * 0.02, 1, 1, 1, w) : null, 0.72 * g, 0.72 * g, bild.Z['g' + b]); } } }
    for (let j = 0; j < 2; j++) S.lage(ketten[j], seilM([(j ? 1 : -1) * 1.15, SCHIENE + Y + 0.18, 0], [(j ? 1 : -1) * 1.15, 8.32, 0])); balken.position.y = band.netz.position.y = SCHIENE + Y;
    tueren(); S.huelle(); S.netz.geometry.boundingBox = null; /* sonst prüft der Strahl gegen einen veralteten Kasten */ E.shadowDirty = Math.max(E.shadowDirty, 1);
  }
  const findeQ = q => L.flatMap(H.balken).find(b => b.q === q);
  function tueren() { // Faltflügel: außen am Schrank angeschlagen, der innere Flügel klappt gegen den äußeren
    innen.visible = auf > 0.3; // durch die geschlossene Tür liest niemand den Zettel
    const { x, z, ry, t } = SCHRANK, A = 1.66 * auf; blatt.forEach((i, n) => { const s = n < 2 ? 1 : -1, innen = n % 2, B = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0.17, z), m = new THREE.Matrix4().makeRotationY(-s * A).setPosition(-s * (BLATT * 2 + 0.004), 0, t / 2 + 0.012); if (innen) m.multiply(new THREE.Matrix4().makeRotationY(s * A * 1.84).setPosition(s * BLATT, 0, 0.004 + 0.05 * auf * -1)); B.multiply(m); S.lage(i, B); if (n === 1) Zt.setze(34, auf > 0.02 || tot || api.isSolved('orgel') ? null : B.multiply(M4(0.33, 1.32, 0.024)), 0.6, 0.34, bild.Z.schild); });
  }
  const tuerC = [-1, 1].map(s => { const { x, z, ry, t } = SCHRANK, u = s * (BLATT * 2 + 0.02), w = t / 2 + 0.36, c = ctx.colliderC(x + u * Math.cos(ry) + w * Math.sin(ry), z - u * Math.sin(ry) + w * Math.cos(ry), 0.2, 0, 2.4); c.on = false; return c; });
  const imSchrank = (b, i) => { const u = (i - 2) * 0.5, { x, z, ry } = SCHRANK; Object.assign(N[b], { x: x + u * Math.cos(ry), z: z - u * Math.sin(ry), y: ziel[b].y, vx: 0, vz: 0, vy: 0, warte: 0.25 + 0.2 * i }); };
  function ruhe() { for (const [i, z] of Object.entries(ziel)) { const o = N[i]; Object.assign(o, { x: z.x, y: z.y, z: z.z || 0, vx: 0, vy: 0, vz: 0, warte: 0 }); if (z.l !== undefined) { o.l = z.l - z.x; o.r = z.r - z.x; } } wach = 3; }

  function oeffne(still) { // die Orgel hat gespielt
    if (aufZiel) return; aufZiel = 1; tuerC.forEach(c => (c.on = true)); if (still) { auf = 1; if (stufe < 1 && !tot) stufe = 1; if (!tot) hub = 0; zeigPlane(false); ordne(); ruhe(); zeigTafel(); return; }
    ctx.klang('gate', [SCHRANK.x, 1.2, SCHRANK.z], { vol: 0.8, rate: 1.3 }); ctx.klang('chain', [0, 3.5, 0], { vol: 0.7, delay: 0.6 }); ctx.fahre(ruhig ? 0.6 : 1.1, k => { auf = k < 0.8 ? 1.06 * Math.sin(k / 0.8 * PI / 2) : 1.06 - 0.06 * (k - 0.8) / 0.2; wach = 3; }, () => { auf = 1; wach = 3; });
    if (!tot) { for (let i = 0; i < 5; i++) ctx.fx.burst('dust', ctx.welt([i - 2, 0.6, 0.4]), { scale: 1 }); ctx.klang('wing', [0, 1, 0], { vol: 0.8, rate: 0.6 }); ctx.fahre(ruhig ? 0.05 : 0.7, k => (plane.scale.y = Math.max(0.01, (1 - k) ** 2)), () => zeigPlane(false)); ctx.nach(0.5, () => ctx.fahre(ruhig ? 0.1 : 1.3, k => { hub = TIEFE * (1 - k) ** 3; wach = 3; }, () => { hub = 0; wach = 3; })); }
    ctx.nach(1.6, () => { if (tot || stufe > 0) return; stufe = 1; hub = 0; ordne(); ruhe(); L.flatMap(H.blaetter).forEach((b, i) => { imSchrank(b, i); ctx.nach(0.3 + 0.2 * i, () => ctx.klang('wood', [ziel[b].x, 1.4, 0], { vol: 0.6, rate: 1.4 - MASS[b][0] * 1.8 })); }); zeigTafel(); ctx.merke(); });
  }
  E.onSolve('orgel', still => { if (still) oeffne(true); else { zeigSchrank(0); } });
  // Die Antwort auf das richtige Wort: Der Blick geht quer durch die Halle zum Schrank, erst dann springt er auf. Kann die Kamera gerade nicht (Fenster offen), wartet er höchstens vier Sekunden
  function zeigSchrank(n) {
    if (aufZiel) return; const W = p => ctx.welt(p).toArray(), c = ctx.camera, von = c.position.toArray(), vorn = c.getWorldDirection(new THREE.Vector3()).multiplyScalar(4).add(c.position).toArray(), ziel = W([SCHRANK.x + 0.3, 1.75, SCHRANK.z + 0.4]), hin = W([1.6, 2.15, 4.9]), nah = W([1.35, 2.05, 4.3]);
    const text = kulisse ? 'Hörst du? Mein Schrank ist aufgesprungen. Innen hängt ein Zettel für dich.' : 'Hörst du? Mein Schrank ist aufgesprungen. Da kommen die Säcke für das Mobile!';
    if (api.fahrt && api.fahrt([{ from: ruhig ? hin : von, to: hin, look: ruhig ? ziel : vorn, lookTo: ziel, dur: ruhig ? 0.4 : 1.2 }, { from: hin, to: ruhig ? hin : nah, look: ziel, dur: 3.6, who: 'Emil', text }])) return ctx.nach(ruhig ? 0.5 : 1.4, () => oeffne(false));
    if (n < 16) ctx.nach(0.25, () => zeigSchrank(n + 1)); else { oeffne(false); ctx.say('Emil', text, 5); }
  }

  // ---- Tafel und Band
  function zeigTafel() {
    band.tafel(stufe >= 3 ? [H.LOSUNG, WAHL.cod.includes(2) ? '14 Bit, in ASCII wären es 48' : '14 Bit, mit 8 je Buchstabe 48'] : stufe === 2 ? [[...wort.padEnd(6, '_')].join(' ')] : gemessen ? [`dein Band: ${gemessen} Bit`, 'es geht mit 62 Bit'] : ['28 Buchstaben, kürzestes Band?', 'jeder Buchstabe mit 3 Bit: 84 Bit']);
    const Q = L.flatMap(H.balken).sort((a, b) => folge.indexOf(a.q) - folge.indexOf(b.q) || H.gewicht(a) - H.gewicht(b)); if (rechnung) { for (let i = 0; i < 4; i++) rechnung(i + 1, Q[i] ? `${H.gewicht(Q[i].l)} + ${H.gewicht(Q[i].r)} = ${H.gewicht(Q[i])}` : ' '); rechnung(5, Q.length < 4 ? ' ' : gemessen || stufe > 1 ? `Band: ${H.laenge(L[0])} Bit` : ' '); }
    ctx.melde('verbunden', 5 - L.length); ctx.melde('band', stufe >= 2);
  }
  const klick = (b, x) => ctx.klang('ratchet', [x, SCHIENE, 0.3], { vol: 0.35, rate: 1.3 + 0.2 * b });
  function lauf(bits, gross, ende) { band.schreibe(bits, gross); laeuft = true; let n = 0; ctx.fahre(ruhig ? 0.5 : 0.7 + band.L * 0.42, k => { band.lege(band.L * k); const m = Math.floor(k * bits.length / (gross ? 1 : 4)); if (m > n) { n = m; klick(+bits[Math.min(bits.length - 1, m)], XR - band.aus); } }, () => { laeuft = false; ende && ende(); }); }
  function einziehen(ende) { const a = band.aus; if (a < 0.01) return ende && ende(); laeuft = true; ctx.klang('paper', [0, SCHIENE, 0.3], { vol: 0.7 }); ctx.fahre(ruhig ? 0.2 : 0.45, k => band.lege(a * (1 - k)), () => { laeuft = false; ende && ende(); }); }
  const losband = () => H.schreibe(L[0], H.LOSUNG);
  function zuStufe2(still) { stufe = 2; wort = ''; hand = null; if (still) { band.schreibe(losband(), true); band.lege(band.L); zeigTafel(); wach = 3; return; } zeigTafel(); ctx.merke(); laeuft = true; ctx.nach(1.5, () => einziehen(() => { wach = 3; lauf(losband(), true, () => { ctx.say('Emil', 'Zweiundsechzig Bit, kürzer geht es nicht! Und da kommt gleich Annas nächste Nachricht. Lies sie mit deinem Baum.', 6); }); })); }
  function messe() {
    if (laeuft || stufe !== 1 || L.length > 1) return; hand = null; const r = H.pruefeBaum(L[0]); laeuft = true;
    einziehen(() => lauf(H.schreibe(L[0], H.BRIEF), false, () => { gemessen = r.n; zeigTafel(); ctx.merke(); if (r.ok) { ctx.klang('chime', [0, SCHIENE, 0]); zuStufe2(false); } else { ctx.klang('paper', [-XR, 3, 0.2]); ctx.pruefung(r); zeigLetztes(); } }));
  }
  function pruefeWort() { if (laeuft || stufe !== 2) return; const r = H.pruefeLosung(wort); if (r.ok) { stufe = 3; ctx.klang('seal', [0, SCHIENE, 0]); } else { wort = wort.slice(0, r.gut); zeigTafel(); ctx.merke(); } ctx.pruefung(r); }

  // ---- Anfassen
  const nenne = n => (H.istSack(n) ? `Sack ${n} (${H.SAECKE[n]}×)` : `Last ${H.gewicht(n)}`);
  function nimm(w) { hand = w; ctx.klang('chain', [N[w].x, 2, 0], { vol: 0.4, rate: 1.3 }); wach = 3; }
  function haenge() { hand = null; ctx.klang('wood', [0, 3, 0], { vol: 0.4 }); wach = 3; }
  function verbinde(a, b) { const i = H.lastVon(L, a), j = H.lastVon(L, b), q = [0, 1, 2, 3].find(x => ziel[x].lager); if (i < 0 || j < 0 || i === j || q === undefined) return; hand = null; L = H.verbinde(L, i, j, q); folge.push(q); gemessen = null; ordne(); N[q].vy = -1.5; ctx.klang('wood', [ziel[q].x, ziel[q].y, 0], { vol: 0.9, rate: 0.9 }); ctx.klang('metal', [ziel[q].x, ziel[q].y, 0], { vol: 0.3, delay: 0.25 }); einziehen(); zeigTafel(); ctx.merke(); }
  const letztes = () => L.filter(n => !H.istSack(n)).sort((a, b) => folge.indexOf(b.q) - folge.indexOf(a.q) || H.gewicht(b) - H.gewicht(a))[0]; // zuletzt gebunden, das hängt immer oben
  function zeigLetztes() { const n = letztes(); if (n) for (const s of [0, 1.1, 2.2]) ctx.nach(s, () => { if (stufe === 1 && letztes() === n) { pfad[n.q + '0'] = pfad[n.q + '1'] = 1; wach = 3; } }); } // nach einem zu langen Band pulsen seine beiden Enden
  function loese(q) { L = H.loese(L, q); folge = folge.filter(x => x !== q); hand = null; gemessen = null; ordne(); ctx.klang('chain', [0, 3, 0], { vol: 0.6 }); einziehen(); zeigTafel(); ctx.merke(); }
  function schlage(b) { if (wort.length >= 6) return ctx.toast('Alle sechs Buchstaben stehen da. Klick auf Prüfen.'); wort += b; zeigTafel(); N[b].vz += ruhig ? 0.4 : 1.6; wach = 3; ctx.klang('bell', [N[b].x, 1.2, 0], { vol: 0.35, rate: { E: 0.8, N: 0.9, A: 1, R: 1.12, B: 1.26 }[b] }); let n = L[0]; for (const z of H.codes(L[0])[b]) { pfad[n.q + z] = 1.3; n = z === '0' ? n.l : n.r; } ctx.merke(); }
  const wer = h => besitzer.get(S.von(h));
  const sitz = ctx.sitz({ name: 'mobile', titel: 'Annas Mobile', klick: [[4.0, 3.6, 1.5], [0, 1.85, 0.1]], label: () => (stufe > 0 ? 'Das Mobile von vorn ansehen' : null), kamera: [0.15, 2.1, 5.0], blick: [0.15, 2.3, 0], huelle: [[4.0, 3.9, 0.7], [0.1, 2.5, 0]], fov: 50, hinaus: () => { hand = null; wach = 3; }, nachher: 5,
    knoepfe: () => (stufe === 1 ? [{ text: 'Band messen', haupt: true, aus: L.length > 1 ? `Noch hängen ${L.length} Lasten einzeln.` : laeuft ? 'Das Band läuft noch.' : false, tu: messe }, { text: 'Verbindung lösen', aus: laeuft ? 'Das Band läuft noch.' : letztes() ? false : 'Noch ist nichts verbunden.', tu: () => loese(letztes().q) }]
      : stufe === 2 ? [{ text: 'Prüfen', haupt: true, aus: laeuft ? 'Das Band läuft noch.' : wort.length < 6 ? `Es fehlen noch ${6 - wort.length} Buchstaben.`.replace('fehlen noch 1 Buchstaben', 'fehlt noch ein Buchstabe') : false, tu: pruefeWort }, { text: 'Buchstabe löschen', aus: wort && !laeuft ? false : 'Noch steht kein Buchstabe da.', tu() { wort = wort.slice(0, -1); zeigTafel(); ctx.klang('paper', [0, SCHIENE, 0], { vol: 0.6 }); ctx.merke(); } }] : []) });
  ctx.nenne('mobile', sitz.ziel.netz); for (let i = 0; i < 5; i++) ctx.nenne('last' + i, () => (stufe === 1 && L[i] ? ctx.welt([ziel[wurzel(L[i])].x, 0.1, 0]).toArray() : null)); ctx.nenne('band', ctx.kasten([LANG, 0.34, 0.1], [0, SCHIENE, 0.2], { im: 'mobile', label: () => null }).netz);
  ctx.ziel(S.netz, {
    im: 'mobile', zellen: () => (stufe === 1 ? L.map(wurzel) : stufe === 2 ? H.REIHE : []).map(w => { const t = S.T[typeof w === 'number' ? holz[w].h : sack[w].s], o = N[w]; return { id: ':' + w, hit: { object: S.netz, face: { a: t.ab } }, ecken: () => (typeof w === 'number' ? quader(ctx.root.matrixWorld, [o.x + (o.l + o.r) / 2, o.y, 0], [(o.r - o.l) / 2 + 0.06, 0.12, 0.08]) : quader(ctx.root.matrixWorld, [o.x, o.y - MASS[w][1] / 2, 0], [MASS[w][0] + 0.03, MASS[w][1] / 2 + 0.03, 0.05])) }; }),
    label(h) { const w = wer(h); if (w === undefined || laeuft) return null; if (stufe === 2) return typeof w === 'string' ? `Buchstabe ${w}` : null; if (stufe !== 1 || L.length < 2 || (typeof w === 'number' && ziel[w].lager)) return null;
      const n = last(w); return hand === null ? `${nenne(n)} wählen` : n === last(hand) ? `${nenne(n)} doch nicht` : `${nenne(last(hand))} mit ${nenne(n)} verbinden`; },
    use(h) { const w = wer(h); if (w === undefined || laeuft) return; if (stufe === 2) return typeof w === 'string' ? schlage(w) : undefined; if (stufe !== 1 || L.length < 2) return; const n = last(w); if (hand === null) nimm(H.blaetter(n)[0]); else if (n === last(hand)) haenge(); else verbinde(hand, w); },
    umriss(h) { const w = wer(h); if (w === undefined || (stufe === 1 && !last(w))) return []; const T = []; for (const i of stufe === 1 ? knoten(last(w)) : [w]) typeof i === 'number' ? T.push(holz[i].h, holz[i].m, holz[i].l, holz[i].r) : T.push(sack[i].s); return S.geister(undefined, T); },
  });

  zeigPlane(!kulisse); ordne(); ruhe(); band.lege(0); zeigTafel(); stelle();
  const std = d => { if (!d || !H.gueltig(d.L)) return; L = d.L; folge = Array.isArray(d.f) ? d.f : []; stufe = Math.max(stufe, d.s || 0); if (stufe >= 2 && (L.length > 1 || H.laenge(L[0]) !== H.HUELSE)) stufe = 1; const w = stufe === 2 ? String(d.w || '').replace(/[^ENARB]/g, '').slice(0, 6) : ''; gemessen = L.length === 1 && d.g ? H.laenge(L[0]) : null; hand = null; ordne(); ruhe(); if (stufe === 2) { zuStufe2(true); wort = w; } zeigTafel(); stelle(); };
  const R = {
    v: 6, sitz, wo: () => (stufe === 0 ? 'In der Turmhalle liegt noch etwas unter einer Plane. Es wartet auf die Orgel.' : stufe === 1 ? 'In der Turmhalle hängen noch die Buchstabensäcke.' : 'Am Mobile in der Turmhalle steht noch eine Nachricht auf dem Band.'),
    update(dt, t, nah) {
      dt = Math.min(dt, 0.05); lok.copy(ctx.lokal(v2.set(P.x, P.y, P.z))); if (nah && (stufe === 1 || stufe === 2) && Math.abs(lok.x) < 2.1 && Math.abs(lok.z) < 1) wach = Math.max(wach, 1);
      let gl = false; for (const i in pfad) if (pfad[i] > 0) { pfad[i] -= dt * 0.8; gl = true; } if (stufe === 4 && glanz < 1) { glanz = Math.min(1, glanz + dt * 0.5); gl = true; }
      if (!wach && !gl) return; const n = Math.max(1, Math.ceil(dt / 0.012)); let m = 0; for (let i = 0; i < n; i++) m = schritt(dt / n); if (m > 2e-3) wach = 3; else if (wach > 0) wach--; stelle();
    },
    save: () => ({ L, f: folge, s: Math.min(stufe, 2), w: wort, g: gemessen ? 1 : 0 }), load: std,
    zurueck() { L = [...H.REIHE]; folge = []; wort = ''; gemessen = null; hand = null; if (stufe > 1) stufe = 1; ordne(); band.lege(0); zeigTafel(); },
    vormachen() { if (stufe === 1 && L.length > 1) { const [a, b] = [...L].sort((x, y) => H.gewicht(x) - H.gewicht(y)); verbinde(H.blaetter(a)[0], H.blaetter(b)[0]); } },
    setSolved(still) { oeffne(true); hand = null; if (L.length > 1 || H.laenge(L[0]) !== H.HUELSE) { L = H.muster(); ordne(); ruhe(); } stufe = 4; wort = H.LOSUNG; gemessen = null; if (still) hub = HUB; else { ctx.klang('chain', [0, 5, 0], { vol: 0.5, rate: 0.8 }); ctx.nach(1.2, () => ctx.fahre(ruhig ? 0.1 : 3.4, k => { hub = HUB * k * k * (3 - 2 * k); wach = 3; })); } band.schreibe(losband(), true); band.lege(band.L); if (still) { ruhe(); glanz = 1; } wach = 3; zeigPlane(false); zeigTafel(); stelle(); if (!still) { ctx.klang('celesta', [0, 6, 0], { vol: 0.9 }); ctx.fx && ctx.fx.burst('magic', ctx.welt([0, 5.6, 0.3])); } },
    setUnbenutzt() { tot = true; stufe = 0; hub = HUB; zeigPlane(false); beiwerk.visible = false; for (const c of stehen) c.on = false; band.netz.visible = false; Gl.netz.visible = false; for (let i = 0; i < 35; i++) if (i !== 34) Zt.setze(i, null); if (!(api.unbenutzt && api.unbenutzt('orgel')) && api.isSolved('orgel')) { aufZiel = 0; oeffne(true); auf = 1; } else { auf = 0; if (api.unbenutzt && api.unbenutzt('orgel')) { aufZiel = 1; tuerC.forEach(c => (c.on = false)); } } stelle(); },
    async testSolve() { const w = s => new Promise(r => ctx.nach(s, r)); if (stufe === 0) { oeffne(false); await w(2.6); } hand = null; if (stufe === 1) { L = [...H.REIHE]; folge = []; ordne(); for (const [a, b] of [['B', 'R'], ['A', 'R'], ['N', 'E'], ['A', 'N']]) { verbinde(a, b); await w(0.45); } while (laeuft) await w(0.1); messe(); while (stufe === 1 || laeuft) await w(0.2); } if (stufe === 2) { while (laeuft) await w(0.1); wort = ''; for (const b of H.LOSUNG) { schlage(b); await w(0.12); } pruefeWort(); await w(1); } }, get stand() { return { wach, L, stufe, wort, hub, hand, laeuft, gemessen, auf }; }, N, ziel,
  };
  if (api.isSolved('orgel') && !(api.unbenutzt && api.unbenutzt('orgel') && api.unbenutzt(ctx.id))) oeffne(true);
  return R;
}
