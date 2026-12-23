// Kapitelfarben: Eule = Bernstein, Tribar = Violett, Mond = Silberblau. Schilde, Fallgitter der Vorburg und Kapitelschilder.
import * as THREE from 'three';
import { MAT } from '../engine.js';
import { F } from '../content.js';
import { Kit } from '../gfx/materials.js';
import { EAST, S, W } from './common.js';

export const KAPITELFARBE = { eule: 0xffa032, tribar: 0xa468ff, mond: 0xa8ccff };
const TON = { eule: '#e0a01c', tribar: '#7d3fd0', mond: '#86a9d8' }, SCHIMMER = { eule: 0x3a2206, tribar: 0x24104a, mond: 0x1c2a40 };
// Schild der Engine in die Kapitelfarbe umtönen: Form, Licht und Schatten bleiben
export function schild(E, em, w) {
  const m = E.shieldMesh(em, w), toene = (t, kraft) => { const c = t.image, W0 = c.width, H0 = c.height, f = document.createElement('canvas'); f.width = W0; f.height = H0; const x = f.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = TON[em]; x.fillRect(0, 0, W0, H0);
    const y = c.getContext('2d'); y.save(); y.globalAlpha = kraft; y.globalCompositeOperation = 'color'; y.drawImage(f, 0, 0); y.globalAlpha = 0.5 * kraft; y.globalCompositeOperation = 'soft-light'; y.drawImage(f, 0, 0); y.globalAlpha = 0.34 * kraft; y.globalCompositeOperation = 'lighter'; y.drawImage(f, 0, 0); y.restore(); t.needsUpdate = true; };
  toene(m.material.map, 0.55); toene(m.userData.activeMap, 1); const an = m.userData.activate; m.userData.activate = () => { an(); m.material.emissive.set(SCHIMMER[em]); };
  return m;
}

// ------------------------------------------------------------------ Fallgitter mit Schild. Immer offen, bis der Kern eines schließt: E.closeDoor('tor_turm')
const TORE = [['tor_burghof', -12, 1, 'z', EAST, 'eule', 'Burghof', 'Symmetrische Verschlüsselung'], ['tor_turm', 0, -10, 'x', S, 'tribar', 'Burgturm', 'Codierung'], ['tor_gruft', 12, 0, 'z', W, 'mond', 'Gruft', 'Asymmetrische Verschlüsselung']];
export function kapiteltore(E, api) {
  const BB = 4.0, BH = 0.86, NW = 1024, NH = Math.round(NW * BH / BB), c = document.createElement('canvas'); c.width = NW; c.height = NH * 3; const x = c.getContext('2d'), p = [], u = [], n = [], ix = [], k = new Kit();
  TORE.forEach(([id, X, Z, axis, ry, em, ort, name], i) => {
    const d = E.door(id, { x: X, z: Z, axis, w: 3.84, h: 4, kind: 'gate', label: `Fallgitter zum Kapitel ${name}`, use: () => api.toast('Das Fallgitter ist unten. Dieses Kapitel gehört heute nicht zu deinem Weg.') });
    d.h = 3.3; E.openDoor(id, true); // hochgezogen hängen die Spitzen auf 3 m, die Oberkante bleibt in der Mauer
    // Schild: Eichenbohle mit Eisenbändern, hängt am Gesims über dem Scheitel
    const co = Math.cos(ry), si = Math.sin(ry), at = (a, h, t) => [X + a * co + t * si, h, Z - a * si + t * co], T = 1.06, Y = 4.36;
    k.at(X, 0, Z, 0, ry); k.box(BB, BH, 0.09, MAT.woodDark, { y: Y, z: T, seed: i }); for (const q of [-1, 1]) { k.box(0.1, BH + 0.06, 0.13, MAT.iron, { x: q * (BB / 2 - 0.06), y: Y, z: T }); k.box(0.05, 0.05, 0.62, MAT.iron, { x: q * 1.6, y: Y + BH / 2 + 0.05, z: T - 0.25 }); }
    const b = p.length / 3, h2 = BH / 2 - 0.02, w2 = BB / 2 - 0.12; for (const [a, h] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(...at(a * w2, Y + h * h2, T + 0.05)); n.push(si, 0, co); u.push((a + 1) / 2, 1 - (i + (1 - h) / 2) / 3); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
    const y0 = i * NH, g = x.createLinearGradient(0, y0, 0, y0 + NH); g.addColorStop(0, '#4a321d'); g.addColorStop(0.5, '#5b3e25'); g.addColorStop(1, '#38250f'); x.fillStyle = g; x.fillRect(0, y0, NW, NH);
    for (let j = 0; j < 34; j++) { const q = y0 + (j * 37.7 % NH); x.strokeStyle = j % 2 ? 'rgba(20,10,4,0.28)' : 'rgba(190,140,80,0.10)'; x.lineWidth = 1 + j % 3; x.beginPath(); x.moveTo(0, q); x.bezierCurveTo(NW * 0.3, q + (j % 5) - 2, NW * 0.7, q - (j % 7) + 3, NW, q); x.stroke(); }
    const farbe = { eule: '#ffb648', tribar: '#c49bff', mond: '#c3dcff' }[em]; x.strokeStyle = farbe; x.lineWidth = 6; x.strokeRect(16, y0 + 14, NW - 32, NH - 28);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,0,0,0.8)'; x.shadowBlur = 8; x.fillStyle = farbe; x.font = `600 58px ${F.title}`; x.fillText(ort, NW / 2, y0 + NH * 0.31);
    x.fillStyle = '#fbeccb'; let s = 74; do { x.font = `700 ${s}px ${F.title}`; s -= 2; } while (x.measureText(name).width > NW - 90); x.fillText(name, NW / 2, y0 + NH * 0.68); x.shadowBlur = 0;
  });
  E.kit(k); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.fest = true;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.16 })); m.name = 'kapitelschilder'; m.receiveShadow = true; E.scene.add(m);
}

// ------------------------------------------------------------------ Wappentücher an der Wand, alle in einem Netz: [x, y oben, z, ry, Breite, Höhe, Motiv]. Motiv 0 Eule, 1 Tribar, 2 Mond, 3 Schlüssel
let atlas = null; export const wappenAtlas = malen => (atlas ||= malen());
export function wandtuecher(E, liste, malen) {
  const p = [], u = [], ix = [], k = new Kit(), NX = 8, NY = 6;
  for (const [x, y, z, ry, b, h, art] of liste) { const c = Math.cos(ry), s = Math.sin(ry), o = p.length / 3, ph = x * 1.7 + z;
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const a = (i / NX - 0.5) * b, t = 0.07 + 0.022 * Math.sin(i * 1.55 + ph) * (0.35 + j / NY) + 0.03 * j / NY; p.push(x + a * c + t * s, y - h * j / NY, z - a * s + t * c); u.push((art + 0.012 + 0.976 * i / NX) / 4, 1 - j / NY); if (i < NX && j < NY) { const q = o + j * (NX + 1) + i; ix.push(q, q + NX + 1, q + 1, q + 1, q + NX + 1, q + NX + 2); } }
    k.at(x, y + 0.02, z, 0, ry); k.box(b + 0.26, 0.06, 0.06, MAT.woodDark, { z: 0.07 }); for (const q of [-1, 1]) { k.box(0.09, 0.09, 0.09, MAT.gold, { x: q * (b / 2 + 0.15), z: 0.07 }); k.box(0.04, 0.05, 0.1, MAT.iron, { x: q * (b / 2 - 0.08), z: 0.03 }); } }
  E.kit(k); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: wappenAtlas(malen), side: THREE.DoubleSide, alphaTest: 0.5, color: 0xd8cdbb })); m.receiveShadow = true; m.name = 'wandtuecher'; E.scene.add(m); return m;
}

// ------------------------------------------------------------------ Gitter der Raumrätsel: stehen offen, bis das Rätsel sie schließt (E.closeDoor) und beim Lösen wieder öffnet

// ------------------------------------------------------------------ Anschlagbrett im Gelände: zwei Pfosten bis in den Boden, geschlossene Bohlenwand, kleines Dach, der Zettel sitzt fest auf dem Holz. w, h = Maße des Zettels
export function anschlag(E, id, { x, z, ry = 0, w = 1, h = 1, unten = 0.75 }) {
  const y = E.gy(x, z), k = new Kit(), B = w + 0.24, H = h + 0.2, top = unten + H; k.ground = y; k.at(x, y, z, 0, ry);
  for (const s of [-1, 1]) { k.box(0.13, top + 0.62, 0.13, MAT.woodDark, { x: s * (B / 2 + 0.05), y: (top + 0.62) / 2 - 0.45, seed: s + x }); k.box(0.26, 0.2, 0.26, MAT.stoneDark, { x: s * (B / 2 + 0.05), y: 0.02, topX: 0.09, topZ: 0.09, seed: s }); }
  const n = Math.max(3, Math.round(H / 0.21)); for (let i = 0; i < n; i++) k.box(B, H / n - 0.01, 0.05, MAT.wood, { y: unten + H * (i + 0.5) / n, seed: i + z, tint: 0.62 + 0.2 * ((i * 7 + 3) % 5) / 5 });
  for (const s of [-1, 1]) { k.at(x, y + top + 0.15, z, 0, ry); k.m.multiply(new THREE.Matrix4().makeRotationX(s * 0.6).setPosition(0, 0, s * 0.11)); k.nm.setFromMatrix4(k.m); k.box(B + 0.44, 0.035, 0.31, MAT.wood, { seed: s + 5, tint: 0.7 }); }
  E.kit(k); const c = E.colliderC(x, z, B / 2 + 0.05, y, y + 2.2); c.noTop = true;
  const g = new THREE.Group(); g.position.set(x, y + unten + H / 2, z); g.rotation.y = ry; E.add(g); E.doc(id, { x: 0, y: 0, z: 0.002, w, parent: g }); return g;
}
