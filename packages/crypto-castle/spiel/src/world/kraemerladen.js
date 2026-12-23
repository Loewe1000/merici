// Krämerladen im Dezimalhof: ein Verschlag an der Westmauer mit zwei Nischen. Vorn hängt je ein Lattenrollladen, der nach oben auf seine Walze läuft.
// Links steht das Schreibpult (strich), rechts das Prüfrad (pruefrad), beide aus raum/laden.js. Wird nach turm.js gebaut (world.js). Die Wege bis vor den Laden liefert turm.js.
import * as THREE from 'three';
import { MAT } from '../engine.js';
import { Kit, surf, BAKED } from '../gfx/materials.js';
import { DOCS } from '../content.js';
import { PI, EAST } from './common.js';

export const MODELS = {};
export const ANBAU = { plan: [{ id: 'kraemerladen', name: 'Krämerladen', form: [[-9.5, -24.6], [-7.7, -24.6], [-7.7, -19.35], [-9.5, -19.35]], ebene: 0, schritte: ['strich', 'pruefrad'] }] };

const WAND = -9.5, X = -8, ENDEN = [-24.5, -21.65, -19.45], BALKEN = 2.5; // Mauerfläche, Pfostenreihe, Pfosten von Nord nach Süd
const LADEN = [['strich', ENDEN[1], ENDEN[2]], ['pruefrad', ENDEN[0], ENDEN[1]]];
const ROT = surf('stoff', 0x8a2f26), HELL = surf('stoff', 0xcbbd9a), BRETT = surf('dielen', 0x7c6245), LATTE = surf('dielen', 0x8b6b45);

// Rollladen: gleich hohe Latten hängen aneinander. auf = 0 zu, 1 ganz auf der Walze
function rollladen(E, z0, z1) {
  const N = 17, H = BALKEN, h = H / N, r = 0.15, cx = X - 0.1 - r, B = z1 - z0 - 0.16, k = new Kit(); k.box(0.032, h - 0.012, B, LATTE, { seed: z0 }).box(0.044, 0.026, B, MAT.woodDark, { y: -h / 2 + 0.014, seed: 3 });
  const m = new THREE.InstancedMesh(k.geometry(), BAKED, N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), eins = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(0, 0, 1); m.position.z = (z0 + z1) / 2; m.castShadow = m.receiveShadow = true; m.userData.dyn = true; m.raycast = () => {}; m.name = 'rollladen'; E.add(m);
  const wa = new Kit(); wa.at(cx, H, z0 + 0.06, PI / 2).lathe([[0.001, 0], [0.05, 0], [0.05, z1 - z0 - 0.12], [0.001, z1 - z0 - 0.12]], 8, MAT.woodDark); E.kit(wa);
  const col = E.collider(X - 0.24, z0, X + 0.06, z1, 0, 3); let auf = -1;
  return { get auf() { return auf; }, set auf(v) { if (v === auf) return; auf = v;
    for (let i = 0; i < N; i++) { const s = (i + 0.5) * h + v * (H - h * 0.7), a = Math.max(0, s - H) / (r - 0.03); if (a) { const q = r - 0.005 * a; P.set(cx + Math.cos(a) * q, H + Math.sin(a) * q, 0); } else P.set(X - 0.1, s + 0.03, 0); m.setMatrixAt(i, M.compose(P, Q.setFromAxisAngle(Z, a), eins)); }
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); col.on = v < 0.8; } };
}

export function kraemerladen(E, api) {
  const k = new Kit(), mitte = (ENDEN[0] + ENDEN[2]) / 2, L = ENDEN[2] - ENDEN[0]; k.ground = 0;
  // Pfosten, Balken, Seitenwände und Trennwand aus stehenden Brettern
  for (const z of ENDEN) { k.at(X, 0, z).box(0.26, 0.16, 0.26, MAT.stoneDark, { y: 0.08, seed: z }).box(0.15, BALKEN - 0.16, 0.15, MAT.woodDark, { y: (BALKEN + 0.16) / 2, seed: z + 1 }); E.collider(X - 0.13, z - 0.13, X + 0.13, z + 0.13, 0, 3);
    for (let i = 0; i < 6; i++) k.at(WAND + 0.13 + i * 0.235, 0, z).box(0.225, 2.72 + 0.03 * ((i * 7) % 3), 0.045, BRETT, { y: 1.38, seed: i + z, tint: 0.85 + 0.09 * ((i * 5) % 4) }); k.at((WAND + X) / 2, 0, z).box(1.4, 0.09, 0.075, MAT.woodDark, { y: 0.45, seed: z + 4 }).box(1.4, 0.09, 0.075, MAT.woodDark, { y: 2.2, seed: z + 5 }); E.collider(WAND, z - 0.06, X, z + 0.06, 0, 3); }
  k.at(X, BALKEN + 0.09, mitte).box(0.17, 0.18, L + 0.3, MAT.woodDark, { seed: 9 });
  // Vordach: Bahnen aus rotem und hellem Tuch auf Sparren, vorn ein gezackter Saum
  const n = 12, b = (L + 0.36) / n, x0 = WAND, y0 = 3.2, x1 = -7.7, y1 = 2.78, lg = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
  for (let i = 0; i < n; i++) { const z = mitte - (L + 0.36) / 2 + (i + 0.5) * b, m = i % 2 ? HELL : ROT; k.at((x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, a).box(lg, 0.03, b, m, { seed: i }); k.at(x1 - 0.01, y1, z, PI).box(0.022, 0.2, b, m, { y: 0.1, seed: i, topZ: b * 0.45, tint: 0.92 }); }
  for (const z of [...ENDEN, (ENDEN[0] + ENDEN[1]) / 2, (ENDEN[1] + ENDEN[2]) / 2]) k.at((x0 + x1) / 2, (y0 + y1) / 2 - 0.055, z, 0, 0, a).box(lg - 0.08, 0.075, 0.07, MAT.woodDark, { seed: z });
  // Laterne am Mittelpfosten: das eine Licht für beide Nischen
  const lx = X + 0.36, ly = 1.98, lz = ENDEN[1]; k.at(X + 0.2, ly + 0.5, lz).box(0.42, 0.04, 0.04, MAT.iron, { x: 0.02 }); k.at(lx, ly, lz).lathe([[0.001, 0], [0.12, 0], [0.13, 0.03], [0.1, 0.045], [0.001, 0.045]], 8, MAT.iron, { ring: true }).lathe([[0.14, 0.28], [0.06, 0.37], [0.03, 0.41], [0.012, 0.5], [0.001, 0.5]], 8, MAT.iron, { ring: true }); for (let i = 0; i < 4; i++) k.at(lx + Math.cos(i * PI / 2) * 0.105, ly + 0.16, lz + Math.sin(i * PI / 2) * 0.105).box(0.016, 0.26, 0.016, MAT.iron);
  E.flame(lx, ly + 0.12, lz, 0.4); E.light({ position: new THREE.Vector3(lx + 0.12, ly + 0.2, lz), color: new THREE.Color(0xffb468), intensity: 11, distance: 11, decay: 1.4 });
  // Ware vor den Seitenwänden: Säcke im Süden, Kisten im Norden
  const sack = (x, z, s, i) => k.at(x, 0.03, z, 0, i).lathe([[0.001, 0], [0.24 * s, 0.01], [0.29 * s, 0.16 * s], [0.25 * s, 0.4 * s], [0.1 * s, 0.52 * s], [0.085 * s, 0.56 * s], [0.14 * s, 0.66 * s], [0.001, 0.62 * s]], 9, MAT.hay, { ring: true, seed: i, tint: 0.85 + 0.1 * (i % 3) }); sack(-9.1, -19.02, 1, 1); sack(-8.5, -19.05, 0.85, 2); E.collider(-9.4, -19.35, -8.25, -18.75, 0, 0.6);
  E.deco('kk_barrel_small', -8.95, 0.03, -24.95, 0.7, 0.8, [0.36, 0.3, 0.8]);
  E.kit(k); E.label('Krämerladen', { x: x1 + 0.055, y: 2.72, z: mitte, ry: EAST, w: 1.9, h: 0.36 });
  // Zettel: das Lernblatt an der Bretterwand links vom Schreibpult, die beiden Prüfsummen an der rechts vom Prüfrad. Die ISBN hängt erst da, wenn sie gebraucht wird (Nummer 2)
  if (DOCS.lern_strich) E.doc('lern_strich', { x: -8.75, y: 1.5, z: ENDEN[2] - 0.034, ry: PI, w: 0.6 });
  const nord = (id, x, visible) => E.doc(id, { x, y: 1.55, z: ENDEN[0] + 0.034, w: 0.6, visible }); nord('ean_info', -9.08, true); const isbn = E.dran('isbn_info') && nord('isbn_info', -8.42, false); // ohne Nägel, die sonst schon vorher in der Wand steckten
  if (isbn) { let da = true, s = -1; const alle = E.docMeshes.isbn_info; E.timeUniforms.push({ set value(t) { if (Math.floor(t * 4) === s) return; s = Math.floor(t * 4); const an = api.isSolved('pruefrad') || api.istDran('pruefrad', 'n2'); if (an !== da) { da = isbn.visible = an; E.docMeshes.isbn_info = an ? alle : []; } } }); }
  // Rollläden: Ein Laden, den heute niemand braucht, bleibt zu
  for (const [id, z0, z1] of LADEN) { const r = rollladen(E, z0, z1); r.auf = 0; E.onDran(id, (offen, sofort) => { const v = offen && api.zustand(id) !== 'unbenutzt' ? 1 : 0; if (r.auf !== v) E.animate(r, 'auf', v, sofort ? 0 : 2.4); }); }
}
