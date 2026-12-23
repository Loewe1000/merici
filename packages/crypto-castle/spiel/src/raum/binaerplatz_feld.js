// Gemeinsames zu Kugelfeld und Schachfeld: Lage des Feldes, Blick von oben, Wendeplatten, Signalfeuer, Aushang.
// Beide Rätsel benutzen dieselbe Fläche. Solange das Kugelfeld gilt, zeigen die 64 Platten ihre Kuhlen. Fürs Schachfeld drehen sie sich um und zeigen Sockel.
import * as THREE from 'three';
import { Kit, BAKED, hash } from '../gfx/materials.js';
import { MAT } from '../engine.js';

export const MITTE = [19.4, 0, -22.6], HALB = 4.0, SUED = -Math.PI / 2; // Zeile 1 im Osten vor den Feuern, Spalte 1 im Norden: mit ry = SUED zählt das Raster genau so
export const platz = { gewendet: false, kugelfeld: null, platten: null, hebel: null }; // Verbindung zwischen den beiden Rätseln
export const OBEN = { klick: [[8.9, 0.5, 8.9], [0, 0.22, 0]], kamera: [-4.3, 10.6, 0], blick: [-1.0, 0, 0], fov: 45 }; // Sitz über dem Feld: Zeile 1 liegt oben, Spalte 1 links, wie auf der Rolle
export const boden = (i, j) => [(3.5 - j), (i - 3.5)]; // Spalte i, Zeile j (ab 0) → x, z im Feld
export const zelle = (C, p) => { const a = C.camera.position, q = (0.12 - a.y) / (p.y - a.y), i = Math.round(a.z + (p.z - a.z) * q - MITTE[2] + 3.5), j = Math.round(3.5 - (a.x + (p.x - a.x) * q - MITTE[0])); return i < 0 || j < 0 || i > 7 || j > 7 ? null : [i, j]; }; // Blickstrahl durch p (Welt) → [Spalte, Zeile]
// Schild flach auf dem Pflaster, im Blick von oben aufrecht
export const liegt = (k, x, z, w, h, seed = 0) => { k.at(x, 0, z).box(h + 0.08, 0.07, w + 0.08, MAT.woodDark, { y: 0.035, seed, tint: 0.8 }); return { x, y: 0.074, z, w, h, rx: -Math.PI / 2, ry: SUED }; };

// ---------------------------------------------------------------- 64 Wendeplatten, je 32 dunkle und helle auf der Schachseite
export const DICK = 0.06, SOCKEL = 0.24;
export function platten(C) {
  const mach = dunkel => { const k = new Kit(), S = MAT.merlon, U = dunkel ? MAT.slate : MAT.plaster, h = DICK / 2;
    k.box(0.965, DICK, 0.965, S, { seed: dunkel ? 3 : 8, skip: 'y' }); k.at(0, h, 0).lathe([[0.31, 0], [0.29, 0.02], [0.2, 0.004]], 18, S, { seed: 5, tint: 1.12 }).lathe([[0.2, 0.004], [0.001, 0.002]], 18, MAT.stoneDark, { tint: 0.3 });
    k.at(0, -h, 0, Math.PI).box(0.965, 0.004, 0.965, U, { tint: dunkel ? 1.15 : 0.9, skip: 'y', seed: 1 }).lathe([[0.25, 0], [0.25, 0.05], [0.2, 0.08], [0.185, SOCKEL - 0.05], [0.215, SOCKEL - 0.02], [0.215, SOCKEL], [0.15, SOCKEL]], 14, S, { seed: 2, ring: true, tint: 0.92 }).lathe([[0.15, SOCKEL], [0.13, SOCKEL - 0.1], [0.001, SOCKEL - 0.1]], 14, MAT.stoneDark, { tint: 0.25 });
    const m = new THREE.InstancedMesh(k.geometry(), BAKED, 32); m.receiveShadow = true; m.userData.dyn = true; m.raycast = () => {}; C.root.add(m); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.4, 0), 6.6); return m; };
  const netze = [mach(true), mach(false)], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E1 = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(0, 0, 1);
  const lage = q => { const nr = [0, 0]; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const n = (i + j) % 2, [x, z] = boden(i, j), k = Math.min(1, Math.max(0, q(i, j))), e = k * k * (3 - 2 * k); Q.setFromAxisAngle(Z, e * Math.PI); M.compose(P.set(x, DICK / 2 - 0.008 + Math.sin(k * Math.PI) * 0.6, z), Q, E1); netze[n].setMatrixAt(nr[n]++, M); } for (const m of netze) m.instanceMatrix.needsUpdate = true; };
  lage(() => 0); return { netze, stell: v => lage(() => v), welle: t => lage((i, j) => (t - (7 - j) * 0.13 - Math.abs(i - 3.5) * 0.03) / 0.55), dauer: 0.13 * 7 + 0.11 + 0.55 };
}

// ---------------------------------------------------------------- Signalfeuer der Welt an- und ausschalten
export const SCHALE = i => -22.6 + (i - 3) * 1.85, BITS = [1, 1, 1, 1, 0, 1, 1];
export function feuer(E) {
  const F = BITS.map((b, i) => E.flames.filter(f => f.x !== undefined && Math.abs(f.x - 26.62) < 0.3 && Math.abs(f.z - SCHALE(i)) < 0.4 && f.y > 1.5 && f.y < 3)), licht = E.lightSpecs.find(l => Math.abs(l.position.x - 24.7) < 0.2 && Math.abs(l.position.z + 22.6) < 0.2 && l.position.y > 2.5), voll = licht ? licht.intensity : 0;
  F[4] = [[0, 2.46, 0, 2.2], [0.12, 2.4, 0.22, 1.4]].map(([dx, y, dz, s]) => { const f = E.flame(26.62 + dx, y, SCHALE(4) + dz, s); f.on = false; return f; }); // das fünfte flackert nur kurz auf
  const A = { an: (i, v) => { for (const f of F[i]) f.on = v; }, hell: k => { if (licht) licht.intensity = voll * k; }, alle(v) { BITS.forEach((b, i) => A.an(i, v && !!b)); A.hell(v ? 1 : 0); } }; return A;
}

// Aushang auf zwei Pfosten: Rückwand geschlossen, die Zettel hängen davor. Liefert die Ebene für E.doc
export function aushang(k, x, y, z, ry, b, h, unten = 0.62) {
  k.at(x, y, z, 0, ry); for (const s of [-1, 1]) k.box(0.1, unten + h + 0.24, 0.1, MAT.woodDark, { x: s * (b / 2 + 0.03), y: (unten + h + 0.24) / 2 - 0.03, z: -0.03, seed: s + x }); const n = Math.max(3, Math.round(h / 0.2)); for (let i = 0; i < n; i++) k.box(b, h / n - 0.012, 0.045, MAT.wood, { y: unten + h * (i + 0.5) / n, z: -0.03, seed: i + z, tint: 0.8 + 0.3 * hash(i, x) });
  for (const s of [-1, 1]) k.box(b + 0.34, 0.03, 0.2, MAT.woodDark, { y: unten + h + 0.21, z: -0.03 + s * 0.085, seed: s + 5 }); k.box(b + 0.3, 0.07, 0.1, MAT.woodDark, { y: unten + h + 0.16, z: -0.03 });
  return (dx, dy) => ({ x: x + Math.cos(ry) * dx + Math.sin(ry) * 0.012, y: y + unten + dy, z: z - Math.sin(ry) * dx + Math.cos(ry) * 0.012, ry });
}
// ein Zettel an einem Aushang (eigener Träger, damit ihn die Welt nicht an eine Wand schmiegt)
export function zettel(C, id, { x, y, z, ry = 0, rx = 0, w = 0.5 }) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, 0, 'YXZ'); C.scene.add(g); C.E.doc(id, { x: 0, y: 0, z: -0.022, w, parent: g }); return g; }
