// Blätter zum Anfassen (Urkunden, Briefe): alle Vorder- und Rückseiten eines Rätsels in einem Bild, je Blatt ein Netz.
//   const B = blattsatz([{ vorn(x, w, h), hinten?(x, w, h) }, …], { w, h (Meter), px, biege })     B.netz(i) → Mesh, Ursprung unten Mitte, Vorderseite +z · B.leer() alle Aufschriften weg
//   papier(x, w, h, nr) malt ein Pergament mit rauem Rand
import * as THREE from 'three';
import { F } from '../content.js';
import { wecke } from '../gfx/speicher.js';

export const zufall = s => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
export function papier(x, w, h, nr = 1) {
  const r = zufall(nr * 7919 + 5), n = 26, e = () => 1 + r() * w * 0.012; x.save(); x.beginPath(); for (let i = 0; i <= n; i++) x.lineTo(w * i / n, e()); for (let i = 1; i <= n; i++) x.lineTo(w - e(), h * i / n); for (let i = 1; i <= n; i++) x.lineTo(w - w * i / n, h - e()); for (let i = 1; i < n; i++) x.lineTo(e(), h - h * i / n); x.closePath(); x.clip();
  const g = x.createLinearGradient(0, 0, w * 0.4, h); g.addColorStop(0, '#ecd9a8'); g.addColorStop(0.5, '#e2ca92'); g.addColorStop(1, '#cfb176'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(110,70,25,${0.02 + r() * 0.05})`; x.beginPath(); x.ellipse(r() * w, r() * h, 8 + r() * w * 0.16, 5 + r() * w * 0.08, r() * 3, 0, 7); x.fill(); } x.lineWidth = w * 0.03; x.strokeStyle = 'rgba(96,58,18,.24)'; x.strokeRect(0, 0, w, h); x.restore();
}
export const satz = (x, t, px, py, groesse, { mw = 1e9, font = F.title, fett = 700, fg = '#2a1607', align = 'center' } = {}) => { let s = groesse; x.font = `${fett} ${s}px ${font}`; const m = x.measureText(t).width; if (m > mw) { s *= mw / m; x.font = `${fett} ${s}px ${font}`; } x.fillStyle = fg; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(t, px, py); return s; };

export function blattsatz(Z, { w, h, px = 800, biege = 0.018 }) {
  const cw = Math.round(w * px), ch = Math.round(h * px), n = Z.length * 2, sp = Math.min(n, Math.floor(2048 / (cw + 4))), c = document.createElement('canvas'); c.width = sp * (cw + 4); c.height = Math.ceil(n / sp) * (ch + 4); const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.fest = true;
  const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.16 }), ort = i => [i % sp * (cw + 4) + 2, Math.floor(i / sp) * (ch + 4) + 2];
  const male = leer => { wecke(c); x.clearRect(0, 0, c.width, c.height); Z.forEach((z, i) => { for (const s of [0, 1]) { const [a, b] = ort(i * 2 + s); x.save(); x.translate(a, b); x.beginPath(); x.rect(0, 0, cw, ch); x.clip(); papier(x, cw, ch, i * 2 + s + 1); if (s ? z.hinten : !leer) (s ? z.hinten : z.vorn)(x, cw, ch); x.restore(); } }); tex.needsUpdate = true; };
  male(false);
  return { mat, leer: () => male(true), netz(i) {
    const p = [], u = [], ix = [], m = 6; for (const s of [0, 1]) { const [a, b] = ort(i * 2 + s), o = p.length / 3; for (let j = 0; j <= m; j++) for (const q of [0, 1]) { const k = j / m, X = (q - 0.5) * w * (s ? -1 : 1), Y = k * h; p.push(X, Y, biege * (Math.sin(k * 3.1) * 0.5 + (1 - k) * (1 - k)) + (s ? -0.002 : 0.002)); u.push((a + q * cw) / c.width, 1 - (b + (1 - k) * ch) / c.height); } for (let j = 0; j < m; j++) { const e = o + j * 2; ix.push(e, e + 1, e + 3, e, e + 3, e + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); const t = new THREE.Mesh(g, mat); t.receiveShadow = true; return t; } };
}
// rotes Wachssiegel mit gezacktem Rand
export function wachs(x, cx, cy, r, nr = 1) { const q = zufall(nr * 331 + 7); x.save(); x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, k = r * (1 + (i === 40 ? 0 : (q() - 0.5) * 0.09)); x.lineTo(cx + Math.sin(a) * k, cy - Math.cos(a) * k); } x.closePath(); x.fillStyle = '#8c1a16'; x.shadowColor = 'rgba(40,10,5,.6)'; x.shadowBlur = r * 0.18; x.shadowOffsetY = r * 0.06; x.fill(); x.restore(); x.lineWidth = r * 0.07; x.strokeStyle = 'rgba(255,170,150,.35)'; x.beginPath(); x.arc(cx, cy, r * 0.84, 3.6, 5.6); x.stroke(); x.strokeStyle = 'rgba(50,5,5,.45)'; x.beginPath(); x.arc(cx, cy, r * 0.84, 0.4, 2.6); x.stroke(); }
