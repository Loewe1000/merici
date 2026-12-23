// Zuordnung: Dinge bekommen Marken (Buchstaben, Zahlen, Wörter), geprüft wird gemeinsam. Nie verrät das Spiel, welche Marke stimmt.
//
// ctx.zuordnung({ name, marken: ['A', 'B', …], dinge: [{ name, pos: [x, y, z], ry, rx, was, umriss }], groesse: [b, h], … }) → Zuordnung
//   Jedes Ding trägt eine Schiefertafel. E schaltet auf die nächste Marke, die leere Tafel gehört dazu (leer: false schaltet sie ab). Alle Tafeln zusammen: zwei Zeichenaufrufe.
//   label(ding, marke)   Text beim Zielen („Tafel am roten Turm: B“) · einmal: true nimmt eine schon vergebene Marke dort weg (jede Marke nur einmal)
//   onAendere(name, marke) · hit [b, h, t] · fest()
//   Zuordnung: { ist() → { name: marke | null }, setze(name, marke, still), voll, pruefe(soll, { leer, falsch }) → { ok, msg } für den Hebel, sperre }
// Ohne Tafeln, wenn die Marken selbst getragen werden: vergleiche(ist, soll) mit { platzname: platz.ding?.daten.x }.
import * as THREE from 'three';
import { Kit, BAKED, surf } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { zeichenAtlas } from './tragen.js';

const TAFEL = surf('putz', 0x23262e);
// reine Prüfung, auch in node benutzbar: soll = { name: marke | [erlaubte Marken] }
export function vergleiche(ist, soll, { leer = 'Noch fehlt eine Marke.', falsch = 'Die Zuordnung geht nicht auf. Prüfe jede Marke noch einmal.' } = {}) {
  const N = Object.keys(soll); if (N.some(n => ist[n] === null || ist[n] === undefined || ist[n] === '')) return { ok: false, msg: leer };
  return N.every(n => [].concat(soll[n]).map(String).includes(String(ist[n]))) ? { ok: true } : { ok: false, msg: falsch };
}

export function zuordnung(C, { name = 'marken', marken, dinge, groesse: [b, h] = [0.34, 0.26], leer = true, einmal = false, label, hit, fest, onAendere, fg = '#efe9da', schrift }) {
  const L = [...(leer ? [''] : []), ...marken.map(String)], n = dinge.length, stand = new Int16Array(n).fill(0), k = new Kit(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E1 = new THREE.Euler(), eins = new THREE.Vector3(1, 1, 1), dreh = new Float32Array(n), uhren = new Float32Array(n);
  k.box(b, h, 0.022, TAFEL, { z: -0.006 }); for (const q of [-1, 1]) k.box(b + 0.05, 0.03, 0.038, MAT.wood, { y: q * (h / 2 + 0.008), seed: q }).box(0.03, h, 0.038, MAT.wood, { x: q * (b / 2 + 0.01), seed: q + 4 }); k.box(0.02, 0.02, 0.02, MAT.iron, { y: h / 2 + 0.03, z: 0.01 });
  const at = zeichenAtlas(L, { fg, seite: b / h, px: 88, schrift }), bild = new THREE.InstancedMesh(k.geometry(), BAKED, n), pg = new THREE.PlaneGeometry(b * 0.92, h * 0.92).translate(0, 0, 0.008), z = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); pg.setAttribute('aZelle', z); const text = new THREE.InstancedMesh(pg, at.mat, n);
  for (const m of [bild, text]) { m.frustumCulled = false; m.receiveShadow = true; m.userData.dyn = true; C.root.add(m); } text.raycast = () => {}; text.userData.noOutline = true; C.R.items.get(C.id).schrift.push(text);
  const lage = i => { const d = dinge[i]; return M.compose(P.set(...d.pos), Q.setFromEuler(E1.set((d.rx || 0) + dreh[i], d.ry || 0, 0, 'YXZ')), eins); }, zeig = i => { lage(i); bild.setMatrixAt(i, M); text.setMatrixAt(i, M); bild.instanceMatrix.needsUpdate = text.instanceMatrix.needsUpdate = true; bild.boundingSphere = null; }, male = i => { z.array.set(at.zelle(L[stand[i]]), i * 4); z.needsUpdate = true; };
  const Z = { sperre: false, get voll() { return stand.every(s => L[s] !== ''); }, ist: () => Object.fromEntries(dinge.map((d, i) => [d.name, L[stand[i]] || null])), pruefe: (soll, t) => vergleiche(Z.ist(), soll, t),
    setze(nm, marke, still) { const i = dinge.findIndex(d => d.name === nm), s = Math.max(0, L.indexOf(marke == null ? '' : String(marke))); if (i < 0) return; stell(i, s, still); } };
  function stell(i, s, still) { if (stand[i] === s) return; if (einmal && L[s] !== '') { const j = stand.findIndex((v, q) => q !== i && v === s); if (j >= 0) { stand[j] = 0; if (still) male(j); else uhren[j] = 1e-4; } } stand[i] = s; if (still || C.ruhig) male(i); else { uhren[i] = 1e-4; C.klang('click', dinge[i].pos, { rate: 0.95 + s * 0.02 }); } C.merke(); onAendere && onAendere(dinge[i].name, L[s] || null); }
  const geist = new THREE.Mesh(bild.geometry, BAKED); geist.matrixAutoUpdate = false; const zu = () => Z.sperre || (fest && fest());
  const daten = i => ({ label: () => { if (zu()) return null; const m = L[stand[i]]; return label ? label(dinge[i], m || null) : `${dinge[i].was || dinge[i].name}: ${m || 'leer'}`; }, use: () => { if (zu()) return; let s = stand[i]; do s = (s + 1) % L.length; while (einmal && L[s] !== '' && stand.some((v, q) => q !== i && v === s) && s !== stand[i]); if (s !== stand[i]) stell(i, s); }, umriss: () => { geist.matrixWorld.multiplyMatrices(C.root.matrixWorld, lage(i)); return [geist, ...[].concat(dinge[i].umriss || [])]; } });
  dinge.forEach((d, i) => { C.kasten(hit || [b + 0.12, h + 0.12, 0.14], d.pos, daten(i), { ry: d.ry || 0 }); zeig(i); male(i); });
  // Umblättern: die Tafel klappt nach hinten, in der Mitte wechselt die Schrift. Danach schwingt sie kurz nach.
  C.R.items.get(C.id).hebel.push({ update(dt) { for (let i = 0; i < n; i++) { if (!uhren[i]) continue; const t0 = uhren[i], t = (uhren[i] += dt), T = 0.09; if (t < T) dreh[i] = -t / T * 1.35; else { if (t0 < T) male(i); const q = t - T; dreh[i] = -1.35 * Math.exp(-q * 11) * Math.cos(q * 17); if (q > 0.55) { dreh[i] = 0; uhren[i] = 0; } } zeig(i); } }, ende() { for (let i = 0; i < n; i++) { dreh[i] = uhren[i] = 0; male(i); zeig(i); } } });
  C.teil('zuordnung:' + name, { save: () => Z.ist(), load: d => { for (const [a, m] of Object.entries(d)) Z.setze(a, m, true); } }); return Z;
}

export const DEMOS = {
  tuerme(ctx) { // vier Türmchen, jedes bekommt ein Verfahren
    const F = [['rot', MAT.cloth, 'am roten Turm'], ['gold', MAT.gold, 'am goldenen Turm'], ['grün', MAT.ivy, 'am grünen Turm'], ['grau', MAT.slate, 'am grauen Turm']], k = ctx.bau, soll = { rot: 'Caesar', gold: 'Vigenère', grün: 'Skytale', grau: 'Caesar' };
    F.forEach(([, m], i) => { const x = -2.4 + i * 1.6; k.at(x, 0, -0.6).lathe([[0.62, -0.02], [0.55, 0.2], [0.46, 0.3], [0.42, 1.35], [0.54, 1.5], [0.54, 1.72], [0.44, 1.72], [0.44, 1.6], [0.001, 1.6]], 12, MAT.merlon, { weich: false, seed: i }); for (let j = 0; j < 6; j++) k.at(x + Math.sin(j / 6 * 6.283) * 0.49, 1.8, -0.6 + Math.cos(j / 6 * 6.283) * 0.49, 0, j / 6 * 6.283).box(0.24, 0.17, 0.1, MAT.merlon, { seed: j }); k.at(x, 2.0, -0.6).box(0.03, 0.9, 0.03, MAT.woodDark).box(0.42, 0.26, 0.012, m, { x: 0.22, y: 0.3 }); ctx.colliderC(x, -0.6, 0.6); });
    const Z = ctx.zuordnung({ marken: ['Caesar', 'Vigenère', 'Skytale'], groesse: [0.56, 0.26], dinge: F.map(([nm, , w], i) => ({ name: nm, was: `Tafel ${w}`, pos: [-2.4 + i * 1.6, 1.08, -0.12] })) }), h = ctx.hebel({ pos: [3.6, 0, 0], pruefe: () => Z.pruefe(soll, { leer: 'Eine Tafel ist noch leer.', falsch: 'Mindestens ein Turm ist mit dem falschen Verfahren angegriffen.' }) });
    return { wo: 'Vier Türme warten auf ihre Tafeln.', testSolve: () => { for (const [a, m] of Object.entries(soll)) Z.setze(a, m); return new Promise(r => setTimeout(() => { h.ziehe(); setTimeout(r, 2200); }, 700)); } };
  },
};
