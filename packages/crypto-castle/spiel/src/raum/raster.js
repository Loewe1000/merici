// Raster: ein Feld aus Kuhlen am Boden. E legt eine Kugel in die anvisierte Kuhle, E auf eine Kugel nimmt sie zurück, E halten und laufen streut (oder sammelt ein).
// Zwei Zeichenaufrufe, egal wie groß das Feld ist. Kugeln und Figuren haben keine Kollision, man läuft hindurch.
//
// ctx.raster({ name, nx, nz, abstand, pos: [x, y, z], ry, … }) → Raster          pos = Mitte des Feldes. Spalte i wächst nach +x, Zeile j nach +z (im Feld, mit ry gedreht).
//   start      Muster: ['00100000', …] (eine Zeile je Eintrag) · modus 'legen' (0 leer, 1 Kugel) oder 'wenden' (überall steht eine Figur, E dreht sie um: 0 = Oberseite hell, 1 = dunkel)
//   kit        eigene Form (Ursprung = Standfläche; bei 'wenden' Mitte der Drehung) · kuhlen: false ohne Kuhlen · was: 'Kugel' · klang: 'stone'
//   darf()     true oder ein Satz, warum es gerade nicht geht („Hol zuerst den Korb.“) · fest() true: nichts anfassen · onAendere(i, j, wert)
//   stoff, ton Material und Helligkeit der Kugel
//   tipp       Zusatz zur Beschriftung beim Legen, bis einmal gestreut wurde („ (E halten und gehen: streuen)“)
//   Raster: { get(i, j), setze(i, j, wert, still), muster() → ['…'], lade(muster, still), leere(still), zahl, gleich(muster), ort(i, j) → [x, y, z] im Rätsel, sperre }
import * as THREE from 'three';
import { Kit, BAKED, hash } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { quader } from '../game/wahl.js';

const WEG = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -999, 0), X = new THREE.Vector3(1, 0, 0);
export function raster(C, { name = 'feld', nx = 8, nz = 8, abstand = 1.05, pos = [0, 0, 0], ry = 0, start, modus = 'legen', kit, kuhlen = true, was = 'Kugel', klang = 'stone', r = 0.165, darf, fest, onAendere, tipp = '', stoff = MAT.iron, ton = 1.9 } = {}) {
  const n = nx * nz, wenden = modus === 'wenden', w = new Uint8Array(n), anim = new Map(), g = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E1 = new THREE.Euler(); g.position.set(...pos); g.rotation.y = ry; C.root.add(g); g.updateMatrixWorld(true);
  const ox = k => [(k % nx - (nx - 1) / 2) * abstand, (Math.floor(k / nx) - (nz - 1) / 2) * abstand], kugel = new Kit(), tief = kuhlen ? 0.012 : 0;
  if (kit) { /* eigene Form */ } else if (wenden) { for (const [q, m, t] of [[1, MAT.white, 1], [-1, MAT.slate, 0.6]]) kugel.at(0, 0, 0, q > 0 ? 0 : Math.PI).lathe([[0.2, 0], [0.2, 0.02], [0.14, 0.05], [0.075, 0.12], [0.06, 0.24], [0.105, 0.3], [0.1, 0.36], [0.001, 0.42]], 12, m, { tint: t }); }
  else kugel.at(0, r, 0).lathe(Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * Math.PI; return [Math.max(0.001, Math.cos(a) * r), Math.sin(a) * r]; }), 14, stoff, { tint: ton });
  const mitte = wenden ? 0.43 : 0, bild = new THREE.InstancedMesh(kit ? (kit.isBufferGeometry ? kit : kit.geometry()) : kugel.geometry(), BAKED, n); bild.receiveShadow = true; bild.userData.dyn = true; g.add(bild);
  if (kuhlen) { const k = new Kit(); k.lathe([[r * 1.95, -0.02], [r * 1.85, 0.032], [r * 1.5, 0.05], [r * 1.22, 0.034]], 16, MAT.merlon, { tint: 0.95, seed: 3 }).lathe([[r * 1.22, 0.034], [r * 0.7, 0.014], [0.001, 0.01]], 16, MAT.stoneDark, { tint: 0.34 }); const im = new THREE.InstancedMesh(k.geometry(), BAKED, n); for (let i = 0; i < n; i++) { const [x, z] = ox(i); im.setMatrixAt(i, M.makeRotationY(hash(i, 3) * 6.28).setPosition(x, 0, z)); } im.receiveShadow = true; im.raycast = () => {}; im.userData.dyn = true; g.add(im); im.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(nx, nz) * abstand / 2 + 1); }
  bild.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), Math.hypot(nx, nz) * abstand / 2 + 1);
  const lage = (i, h = 0, dreh = w[i] ? Math.PI : 0, s = 1) => { const [x, z] = ox(i); if (wenden) Q.setFromAxisAngle(X, dreh); else Q.setFromEuler(E1.set(hash(i) * 6 + h * 2, hash(i, 1) * 6, 0)); if (!wenden && !kit) { P.set(0, r, 0).applyQuaternion(Q); return M.compose(P.set(x - P.x, tief + r - P.y + h, z - P.z), Q, S.setScalar(s)); } return M.compose(P.set(x, tief + mitte + h, z), wenden ? Q : Q.identity(), S.setScalar(s)); };
  const zeig = i => { bild.setMatrixAt(i, wenden || w[i] ? lage(i) : WEG); bild.instanceMatrix.needsUpdate = true; };
  let bereit = false; const R = {
    name, nx, nz, sperre: false, group: g, get zahl() { return w.reduce((a, b) => a + b, 0); }, get: (i, j) => w[j * nx + i], ort: (i, j) => { const [x, z] = ox(j * nx + i); g.updateMatrix(); return P.set(x, 0, z).applyMatrix4(g.matrix).toArray(); },
    setze(i, j, v, still, warte = 0) { const k = j * nx + i; v = v ? 1 : 0; if (w[k] === v) return false; w[k] = v; if (still || C.ruhig) { anim.delete(k); zeig(k); } else anim.set(k, { t: -warte, v, laut: true }); C.merke(); bereit && onAendere && onAendere(i, j, v); return true; },
    muster: () => Array.from({ length: nz }, (_, j) => [...w.slice(j * nx, (j + 1) * nx)].join('')), gleich: m => R.muster().join() === [...m].join(),
    lade(m, still) { m.forEach((z, j) => [...z].slice(0, nx).forEach((c, i) => R.setze(i, j, c === '1' || c === '#', still, (i + j) * 0.05))); }, leere(still) { R.lade(Array(nz).fill('0'.repeat(nx)), still); },
  };
  const ort = h => { if (!h || !h.object) return -1; if (h.object === bild) return h.instanceId; g.worldToLocal(P.copy(h.point)); const i = Math.round(P.x / abstand + (nx - 1) / 2), j = Math.round(P.z / abstand + (nz - 1) / 2); if (i < 0 || j < 0 || i >= nx || j >= nz) return -1; const [x, z] = ox(j * nx + i); return Math.hypot(P.x - x, P.z - z) < abstand * 0.47 ? j * nx + i : -1; };
  const zu = () => R.sperre || (fest && fest()); let zug = null, streute = !tipp;
  const tu = (k, v) => { const d = v || wenden ? (darf ? darf() : true) : true; if (d !== true) { if (typeof d === 'string') C.toast(d); C.audio.play('tick'); return false; } R.setze(k % nx, Math.floor(k / nx), v); return true; };
  const zellen = () => Array.from({ length: n }, (_, k) => { const [x, z] = ox(k); return { id: ':' + k, hit: { object: boden.netz, point: new THREE.Vector3(x, 0.04, z).applyMatrix4(g.matrixWorld) }, ecken: () => quader(g.matrixWorld, [x, 0.05, z], [abstand * 0.42, 0.04, abstand * 0.42]) }; });
  const daten = { zellen, label: h => { if (zu()) return null; const k = ort(h); if (k < 0) return null; return wenden ? `${was} umdrehen` : w[k] ? `${was} nehmen` : `${was} legen${streute ? '' : tipp}`; }, use: h => { const k = ort(h); zug = null; if (k < 0 || zu()) return; const v = w[k] ? 0 : 1; if (tu(k, v)) zug = { v, seen: new Set([k]) }; },
    hold: (dt, h) => { const k = ort(h); if (!zug || k < 0 || zu() || zug.seen.has(k)) return; zug.seen.add(k); if (wenden) tu(k, w[k] ? 0 : 1); else if (w[k] !== zug.v && tu(k, zug.v) && zug.v) streute = true; },
    umriss: h => { const k = ort(h); if (k < 0) return []; geist.matrixWorld.multiplyMatrices(g.matrixWorld, lage(k)); return [geist]; } };
  const geist = new THREE.Mesh(bild.geometry, BAKED); geist.matrixAutoUpdate = false; C.ziel(bild, { ...daten, tasten: false }); const boden = C.kasten([nx * abstand, 0.02, nz * abstand], [0, 0.03, 0], daten, { an: g }); boden.netz.name = 'rasterboden';
  // Bewegung: fallen lassen mit einem kleinen Hüpfer, aufheben nach oben, umdrehen mit Schwung
  C.teil('raster:' + name, { save: () => R.muster(), load: m => R.lade(m, true) }); const uhr = { update(dt) { for (const [k, a] of anim) { a.t += dt; if (a.t < 0) continue; const [x, z] = ox(k); g.updateMatrix(); const hoer = f => { P.set(x, 0, z).applyMatrix4(g.matrix); C.klang(klang, P.toArray(), { vol: 0.32 * f, rate: 1.25 + hash(k) * 0.25 }); };
    if (wenden) { const q = Math.min(1, a.t / 0.34), e = q * q * (3 - 2 * q); bild.setMatrixAt(k, lage(k, Math.sin(q * Math.PI) * 0.34, (a.v ? e : 1 - e) * Math.PI)); if (q >= 1) { hoer(1); anim.delete(k); zeig(k); } }
    else if (a.v) { const T = 0.2, t = a.t, h = t < T ? 0.42 * (1 - (t / T) ** 2) : t < T + 0.16 ? 0.055 * (1 - ((t - T) / 0.08 - 1) ** 2) : 0; if (t >= T && a.laut) { a.laut = false; hoer(1); } bild.setMatrixAt(k, lage(k, h)); if (t >= T + 0.16) { anim.delete(k); zeig(k); } }
    else { if (a.laut) { a.laut = false; hoer(0.55); } const q = a.t / 0.16; if (q >= 1) { anim.delete(k); zeig(k); } else bild.setMatrixAt(k, lage(k, q * 0.4, 0, 1 - q * q)); } bild.instanceMatrix.needsUpdate = true; } } };
  C.R.items.get(C.id).hebel.push({ update: uhr.update, ende() { for (const k of anim.keys()) zeig(k); anim.clear(); } }); for (let i = 0; i < n; i++) zeig(i); if (start) R.lade(start, true); bereit = true; return R;
}

export const DEMOS = {
  kugeln(ctx) { // 8 × 8, Korb in beiden Händen, Leiterplan auf einer Tafel
    const Z = ['00111100', '01000010', '10100101', '10000001', '10100101', '10011001', '01000010', '00111100'], k = ctx.bau; k.at(0, 0, 0); for (const [x, z, b, t] of [[0, 4.55, 9.3, 0.28], [0, -4.55, 9.3, 0.28], [4.55, 0, 0.28, 8.82], [-4.55, 0, 0.28, 8.82]]) k.box(b, 0.14, t, MAT.merlon, { x, y: 0.05, z, seed: x + z });
    const F = ctx.raster({ darf: () => (ctx.R.tragen.hand?.name === 'korb' ? true : 'Du hast keine Kugeln. Neben dem Feld steht ein Korb.') }); const korb = new Kit(); korb.lathe([[0.001, 0.02], [0.2, 0], [0.3, 0.3], [0.32, 0.32], [0.29, 0.32], [0.2, 0.2], [0.001, 0.2]], 14, MAT.hay, { ring: true }); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i ? 0.17 : 0; korb.at(Math.sin(a) * q, 0.27 + (i ? 0 : 0.07), Math.cos(a) * q).lathe(Array.from({ length: 6 }, (_, j) => { const b = (j / 5 - 0.5) * Math.PI; return [Math.max(0.001, Math.cos(b) * 0.095), Math.sin(b) * 0.095]; }), 9, MAT.iron, { tint: 1.9 }); }
    const p = ctx.platz({ name: 'ort', pos: [-5.6, 0, 3], nimmt: 'korb', hit: [0.9, 0.6, 0.9], label: 'Korb abstellen', fleck: 0.45 }); ctx.ding({ name: 'korb', art: 'korb', kit: korb, platz: p, gross: true, gewicht: 0.45, klang: 'holz', was: 'den Korb', hand: { y: -1.1 } });
    const h = ctx.hebel({ pos: [-5.6, 0, 1.2], ry: Math.PI / 2, pruefe: () => ({ ok: F.gleich(Z), msg: 'Das Bild passt nicht zur Signalrolle. Jede Zeile füllt genau acht Kuhlen.' }) }); return { wo: 'Auf dem Platz fehlt noch das Bild aus Kugeln.', setSolved: s => F.lade(Z, s), testSolve: () => { F.lade(Z); return new Promise(r => setTimeout(() => { h.ziehe(); setTimeout(r, 2200); }, 1300)); }, feld: F, loesung: Z };
  },
  wenden(ctx) { const F = ctx.raster({ modus: 'wenden', was: 'Figur', kuhlen: false, nx: 5, nz: 4, start: ['10100', '01001', '11010', '00101'], onAendere: () => { if (F && F.zahl === 0) ctx.solve(); } }); return { wo: 'Auf dem Schachfeld stehen noch dunkle Figuren.', testSolve: () => { F.leere(); return new Promise(r => setTimeout(r, 1800)); }, feld: F }; },
};
