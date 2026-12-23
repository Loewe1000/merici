// Sammelnetz: viele starre Teile in einem einzigen Netz, also ein Zeichenaufruf für alle zusammen. Bewegt sich ein Teil, werden nur seine Eckpunkte neu gerechnet.
// So teilen sich alle Steine, Schlösser und Schlüssel eines Rätsels einen Aufruf (tragen.js, satz), ebenso Emil, die Lore samt Rädern und die Truhe samt Deckel (bahn.js).
// Gut für einige Dutzend Teile, die meist ruhen. Hunderte gleiche Stücke (Kuhlen, Kugeln) gehören in ein InstancedMesh (raster.js).
//
// const S = new Sammel({ name, material, schatten })     S.netz ins Bild hängen
//   S.teil(geometrie, { tint, m }) → Nummer i     alle Teile brauchen dieselben Merkmale (Kit.geometry() passt immer) · m: Anfangslage (Matrix4), ohne Angabe Ursprung
//   S.bau()            einmal, wenn alle Teile da sind (später noch ein Teil: noch einmal rufen)
//   S.lage(i, m)       Teil bewegen, m = Matrix4 im Raum des Netzes, null = unsichtbar
//   S.huelle()         nach Bewegungen, damit Strahl und Blickfeld stimmen · S.leer true: nichts zu sehen
//   S.von(hit) → i     welches Teil der Strahl trifft · S.geister(welt, [i, …]) → Netze ohne eigenes Bild für den goldenen Umriss
// const B = new Schriftbild()     ein Bild für alle Aufschriften: B.zelle(text, { px, seite, fg, bg, rand, schrift }) → Nummer, B.bau(), B.uv(nummer) → [u0, v0, Breite, Höhe], B.mat
import * as THREE from 'three';
import { BAKED } from '../gfx/materials.js';

const v = new THREE.Vector3();
export class Sammel {
  constructor({ name = '', material = BAKED, schatten = false } = {}) { this.T = []; this.netz = new THREE.Mesh(new THREE.BufferGeometry(), material); this.netz.name = name; this.netz.userData.dyn = true; this.netz.userData.sammel = this; this.netz.castShadow = schatten; this.netz.receiveShadow = true; this.gebaut = false; this.alt = true; this.netz.geometry.boundingSphere = new THREE.Sphere(); }
  teil(geo, { tint = null, m = null } = {}) { if (!geo.boundingSphere) geo.computeBoundingSphere(); this.T.push({ geo, tint, m: m ? m.clone() : new THREE.Matrix4(), da: true, ab: 0, n: geo.attributes.position.count, geist: null }); this.gebaut = false; return this.T.length - 1; }
  get leer() { return !this.T.some(t => t.da); }
  bau() {
    const alt = this.netz.geometry, g = new THREE.BufferGeometry(), T = this.T; let n = 0, ni = 0; for (const t of T) { t.ab = n; n += t.n; ni += t.geo.index ? t.geo.index.count : t.n; } if (!T.length) return this;
    const ix = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0; for (const t of T) { const q = t.geo.index; for (let i = 0; i < (q ? q.count : t.n); i++) ix[o++] = t.ab + (q ? q.array[i] : i); }
    for (const [k, a] of Object.entries(T[0].geo.attributes)) { const z = a.itemSize, arr = new a.array.constructor(n * z); for (const t of T) { const b = t.geo.attributes[k]; if (!b) { console.warn('Sammelnetz', this.netz.name, 'ohne Merkmal', k); continue; } arr.set(b.array.subarray(0, t.n * z), t.ab * z); if (k === 'aC' && t.tint) { const f = [t.tint.r, t.tint.g, t.tint.b].map(c => Math.sqrt(Math.max(0, c))); for (let i = 0; i < t.n; i++) for (let j = 0; j < 3; j++) { const q = (t.ab + i) * 4 + j; arr[q] = Math.min(255, arr[q] * f[j]); } } } g.setAttribute(k, new THREE.BufferAttribute(arr, z, a.normalized)); } // Farbe steht als Wurzel im Eckpunkt
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(); this.netz.geometry = g; alt.dispose(); this.gebaut = true; T.forEach((t, i) => this.schreibe(t, true)); this.huelle(); return this;
  }
  lage(i, m) { const t = this.T[i]; if (!m) { if (!t.da) return; t.da = false; } else { if (t.da && t.m.equals(m)) return; t.da = true; t.m.copy(m); } this.alt = true; if (this.gebaut) this.schreibe(t); }
  schreibe(t, ganz) {
    const g = this.netz.geometry, P = g.attributes.position, N = g.attributes.normal, p = P.array, n = N.array, a = t.geo.attributes.position.array, b = t.geo.attributes.normal.array, e = t.m.elements, k = 1 / (Math.hypot(e[0], e[1], e[2]) || 1); let o = t.ab * 3;
    if (!t.da) for (const z = o + t.n * 3; o < z; o += 3) { p[o] = p[o + 2] = 0; p[o + 1] = -999; }
    else for (let i = 0; i < t.n * 3; i += 3, o += 3) { const x = a[i], y = a[i + 1], z = a[i + 2], u = b[i] * k, w = b[i + 1] * k, q = b[i + 2] * k; p[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; p[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; p[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; n[o] = e[0] * u + e[4] * w + e[8] * q; n[o + 1] = e[1] * u + e[5] * w + e[9] * q; n[o + 2] = e[2] * u + e[6] * w + e[10] * q; }
    for (const A of [P, N]) { if (!ganz && A.addUpdateRange) { if (A.updateRanges.length > this.T.length * 2) { A.clearUpdateRanges(); A.addUpdateRange(0, A.array.length); } else A.addUpdateRange(t.ab * 3, t.n * 3); } A.needsUpdate = true; } // nur das Stück des Teils zur Grafikkarte schicken
  }
  huelle() { this.alt = false; const s = this.netz.geometry.boundingSphere; s.makeEmpty(); for (const t of this.T) if (t.da) { v.copy(t.geo.boundingSphere.center).applyMatrix4(t.m); const r = t.geo.boundingSphere.radius * t.m.getMaxScaleOnAxis(); if (s.isEmpty()) s.set(v, r); else { const d = v.distanceTo(s.center); if (d + r > s.radius) { if (d + s.radius <= r) s.set(v, r); else { const R = (d + r + s.radius) / 2; s.center.addScaledVector(v.sub(s.center), (R - s.radius) / d); s.radius = R; } } } } if (s.isEmpty()) s.set(v.set(0, -999, 0), 0); }
  von(hit) { const a = hit && hit.face ? hit.face.a : -1; return a < 0 ? -1 : this.T.findIndex(t => a >= t.ab && a < t.ab + t.n); }
  geister(welt = this.netz.matrixWorld, nur) { const L = []; this.T.forEach((t, i) => { if (!t.da || (nur && !nur.includes(i))) return; if (!t.geist) { t.geist = new THREE.Mesh(t.geo, BAKED); t.geist.matrixAutoUpdate = false; } t.geist.matrix.multiplyMatrices(welt, t.m); t.geist.matrixWorld.copy(t.geist.matrix); /* beide, sonst rechnet getWorldPosition die Lage auf null zurück */ L.push(t.geist); }); return L; }
}

// Eine Zelle mit Aufschrift malen. Unter verwechselbare Zeichen (6 und 9, N und Z, M und W) kommt ein Strich.
export function maleZelle(x, s, X, Y, w, px, { fg = '#f0dfb4', bg = null, schrift = 'Cinzel, Georgia, serif', rand = null } = {}) {
  x.textAlign = 'center'; x.textBaseline = 'middle'; if (bg) { x.fillStyle = bg; x.fillRect(X, Y, w, px); } if (rand) { x.strokeStyle = rand; x.lineWidth = 4; x.strokeRect(X + 4, Y + 4, w - 8, px - 8); }
  const Z = String(s).split('\n'); if (Z.length > 1) { let g = px * 0.8 / Z.length; const setz = () => (x.font = `700 ${g}px ${schrift}`), b = (setz(), Math.max(...Z.map(t => x.measureText(t).width))); if (b > w * 0.9) { g *= w * 0.9 / b; setz(); } x.fillStyle = fg; Z.forEach((t, i) => x.fillText(t, X + w / 2, Y + px * 0.52 + (i - (Z.length - 1) / 2) * Math.min(g * 1.12, px * 0.46))); return; } // mehrzeilig
  let f = px * 0.78; x.font = `700 ${f}px ${schrift}`; const m = x.measureText(s).width; if (m > w * 0.86) { f *= w * 0.86 / m; x.font = `700 ${f}px ${schrift}`; } x.fillStyle = fg; x.fillText(s, X + w / 2, Y + px * 0.54); if (/^[69NZMW]$/.test(s)) x.fillRect(X + w / 2 - f * 0.2, Y + px * 0.9, f * 0.4, px * 0.045);
}
export class Schriftbild {
  constructor() { this.Z = []; this.nr = new Map(); this.H = 1; this.mat = new THREE.MeshLambertMaterial({ alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); }
  zelle(text, { px = 96, seite = 1, fg, bg, rand, schrift } = {}) { const s = String(text), k = [s, px, seite, fg, bg, rand, schrift].join('|'); if (!this.nr.has(k)) { this.nr.set(k, this.Z.length); this.Z.push({ s, w: Math.min(1024, Math.round(px * seite)), h: px, o: { fg, bg, rand, schrift } }); } return this.nr.get(k); }
  bau() {
    let X = 0, Y = 0, zh = 0; for (const z of [...this.Z].sort((a, b) => b.h - a.h)) { if (X + z.w > 1024) { X = 0; Y += zh + 2; zh = 0; } z.x = X; z.y = Y; X += z.w + 2; zh = Math.max(zh, z.h); } this.H = THREE.MathUtils.ceilPowerOfTwo(Math.max(16, Y + zh));
    const c = document.createElement('canvas'); c.width = 1024; c.height = this.H; const x = c.getContext('2d'); for (const z of this.Z) { x.save(); x.beginPath(); x.rect(z.x, z.y, z.w, z.h); x.clip(); maleZelle(x, z.s, z.x, z.y, z.w, z.h, z.o); x.restore(); }
    const neu = !this.mat.map, t = new THREE.CanvasTexture(c); if (this.mat.map) this.mat.map.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.fest = true; this.mat.map = t; if (neu) this.mat.needsUpdate = true;
  }
  uv(i) { const z = this.Z[i]; return [z.x / 1024, 1 - (z.y + z.h) / this.H, z.w / 1024, z.h / this.H]; }
}
