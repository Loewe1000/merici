// Ketten-Tresor (chain371): Schlüssel aus einem Buchstabenpaar. Auf dem Pergament steht das Bild einer Caesar-Scheibe mit V unter A, dazu drei verschlüsselte Zahlwörter. Entschlüsselt wird mit dem großen Rad im Hof (RAD in raum/hof_regeln.js): Man stellt es an der Winde ein und kann es vom Tresor aus noch einmal ansehen.
// Klick auf ein Fenster zählt die Ziffer hoch, das Griffrad prüft. Stimmt die Zahl, reißen die Ketten und der Kasten stürzt, danach fährt die Kettentür zur Seite.
import * as THREE from 'three';
import { I as EINGABE } from '../game/eingabe.js';
import { Kit, BAKED, surf } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { schilder } from '../raum/raum.js';
import { MM, damp } from './core.js';
import { drum, DIGITS } from './drums.js';
import { RAD } from '../raum/hof_regeln.js';

export const CODE = '371', GEHEIM = ['YMZD', 'NDZWZI', 'ZDIN'], SCHLUESSEL = 21, STELLE = ['erste', 'zweite', 'dritte'];
export function pruefeTresor(z) { const i = [...CODE].findIndex((c, j) => c !== z[j]); return i < 0 ? { ok: true, sig: z } : { ok: false, sig: z, msg: `Die ${STELLE[i]} Zahl stimmt nicht. Das ${STELLE[i]} Wort heißt ${GEHEIM[i]}.` }; }

export function chain371(ctx) {
  const g = new THREE.Group(), I = MAT.iron, D = surf('metall', 0x22252c), sv = ctx.load(6) || {}, k = new Kit(), W = 1.3, H = 1.16, WX = i => (i - 1) * 0.36, WY = 0.2, RY = -0.27, TAU = Math.PI * 2; g.userData.mechRoot = true;
  const kasten = new THREE.Group(); g.add(kasten); let won = false, tw = 0, zug = 0, fertig = false, dreh = 0, vy = 0, lag = false;
  // Kasten: Rückwand, Seiten, Front mit drei Fenstern
  k.box(W, H, 0.03, D, { z: -0.33 }); for (const s of [-1, 1]) k.box(0.06, H, 0.36, I, { x: s * (W / 2 - 0.03), z: -0.16 }).box(W, 0.06, 0.36, I, { y: s * (H / 2 - 0.03), z: -0.16 }); k.box(W - 0.1, 0.17, 0.03, I, { y: 0.45, z: -0.01, tint: 0.8 }).box(W - 0.1, 0.64, 0.03, I, { y: -0.24, z: -0.01, tint: 0.8 }); for (const x of [-0.565, -0.18, 0.18, 0.565]) k.box(x * x > 0.1 ? 0.07 : 0.09, 0.3, 0.03, I, { x: x * (x * x > 0.1 ? 1.0 : 1), y: WY, z: -0.01, tint: 0.8 });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.box(0.31, 0.02, 0.04, MAT.gold, { x: WX(i), y: WY + s * 0.142, z: 0.012, tint: 0.9 }).box(0.02, 0.3, 0.04, MAT.gold, { x: WX(i) + s * 0.146, y: WY, z: 0.012, tint: 0.9 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.at(a * (W / 2 - 0.05), b * (H / 2 - 0.05), 0.015, Math.PI / 2).lathe([[0.034, 0], [0.026, 0.018], [0.001, 0.024]], 10, MAT.gold).at();
  k.at(0, RY, 0.0, Math.PI / 2).lathe([[0.22, 0], [0.22, 0.02], [0.2, 0.025], [0.001, 0.025]], 30, I, { tint: 1.4 }).at(); const fest = new THREE.Mesh(k.geometry(), BAKED); fest.castShadow = fest.receiveShadow = true; kasten.add(fest);
  const L = schilder({ root: kasten }, null, [{ text: 'Drei Zahlwörter, drei Ziffern', w: 1.1, h: 0.12, x: 0, y: 0.45, z: 0.008, fg: '#ffe9b8', fein: 2 }, { text: 'Griffrad', w: 0.4, h: 0.08, x: -0.42, y: RY, z: 0.008, fg: '#f0dfb4', fein: 2 }]); void L;
  const val = sv.val || [0, 0, 0], row = val.map((v, i) => { const d = drum({ chars: DIGITS, style: 'iron', r: 0.22, w: 0.25, start: v, audio: ctx.audio, label: `Fenster ${i + 1}` }); d.group.position.set(WX(i), WY, -0.215); kasten.add(d.group); ctx.nenne('fenster' + (i + 1), d.group); return d; }), text = () => row.map(d => d.char).join(''), save = () => ctx.save({ val: row.map(d => d.index) });
  // Griffrad
  const rad = new THREE.Group(), q = new Kit(), RING = Array.from({ length: 28 }, (_, i) => i / 28 * TAU); for (const a of RING) q.at(Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0.09, 0, 0, -a).box(0.042, 0.03, 0.03, I, { tint: 1.6 }); for (let i = 0; i < 3; i++) q.at(0, 0, 0.085, 0, 0, i * TAU / 6).box(0.024, 0.33, 0.02, I, { tint: 1.6 }); q.at(0, 0, 0.02, Math.PI / 2).lathe([[0.05, 0], [0.05, 0.08], [0.03, 0.095], [0.001, 0.098]], 18, MAT.gold).at(0, 0.17, 0.1, Math.PI / 2).lathe([[0.02, 0], [0.036, 0.03], [0.036, 0.08], [0.001, 0.1]], 14, surf('stoff', 0xb3261b), { tint: 1.3 }); const rm = new THREE.Mesh(q.geometry(), BAKED); rm.castShadow = true; rad.add(rm); rad.position.set(0, RY, 0); kasten.add(rad); ctx.nenne('griffrad', rad);
  const hit = new THREE.MeshBasicMaterial({ visible: false }), flaeche = (b, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), hit); m.position.set(x, y, z); kasten.add(m); return m; };
  // drei Ketten je Seite, zum Türrahmen gespannt
  const N = 14, ketten = new THREE.InstancedMesh(new THREE.TorusGeometry(0.034, 0.0105, 5, 9), MM.steel, N * 6), glieder = [], O = new THREE.Object3D(), CY = [0.36, 0, -0.36]; ketten.frustumCulled = false; ketten.receiveShadow = true; g.add(ketten);
  for (let c = 0; c < 3; c++) for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const u = i / (N - 1); glieder.push({ c, s, u, x: s * (0.62 + u * 0.78), y: CY[c] + (u - 0.5) * 0.14 * (c - 1) - Math.sin(u * Math.PI) * 0.035, z: -0.09, vx: 0, vy: 0, vz: 0, r: i % 2 ? Math.PI / 2 : 0.25, w: 0, dreht: 0 }); }
  const lege = () => { glieder.forEach((l, i) => { O.position.set(l.x, l.y, l.z); O.rotation.set(l.r + l.w, 0, 0); O.scale.set(1.3, 0.85, 1); if (l.y < -1.5) O.scale.setScalar(0.001); O.updateMatrix(); ketten.setMatrixAt(i, O.matrix); }); ketten.instanceMatrix.needsUpdate = true; }; lege();
  { const A = new Kit(); for (const s of [-1, 1]) for (const c of [0, 1, 2]) { const y = CY[c] + 0.07 * (c - 1); A.box(0.12, 0.12, 0.03, I, { x: s * 1.44, y, z: -0.12, tint: 1.2 }).box(0.03, 0.03, 0.06, I, { x: s * 1.42, y, z: -0.09, tint: 1.6 }); } const m = new THREE.Mesh(A.geometry(), BAKED); m.receiveShadow = true; g.add(m); }

  const frei = () => !won && zug === 0, dreheRad = () => { if (!frei()) return; zug = 0.001; fertig = false; ctx.audio.play('lever'); }; RAD.tresor = () => !won && ctx.istDran('zahlen'); // ob das Rad richtig steht, sagt niemand: Das zeigen erst die Wörter
  const pruefe = () => { const r = pruefeTresor(text()); if (ctx.check(r.ok, r.msg, r.sig)) won = true; };
  const mech = { group: g, size: [W + 0.1, H + 0.12], title: 'Ketten-Tresor', lamp: 0.6, help: 'Stelle drei Ziffern ein, dann dreh das Griffrad.', solveDelay: 3300, row,
    frage: { text: 'Welche drei Zahlwörter stehen auf dem Pergament? Stelle drei Ziffern ein.', format: '' }, knoepfe: () => (won ? [] : [{ text: 'Griffrad drehen', haupt: true, tu: dreheRad }, ...(ctx.istDran('zahlen') ? [{ text: 'Großes Rad ansehen', taste: 'R', tu: () => RAD.zeig?.() }] : [])]),
    parts: [...row.map((d, i) => ({ obj: flaeche(0.3, 0.32, WX(i), WY, 0.04), umriss: d.group, get label() { return EINGABE.finger ? `Fenster ${i + 1}` : `Fenster ${i + 1}: eins weiter`; }, enabled: frei, step: s => { d.step(s); save(); }, onClick: e => { d.step(EINGABE.finger && e.local?.y < WY ? -1 : 1); /* am Finger wie bei allen Walzen: untere Hälfte zurück */ save(); } })), { obj: flaeche(0.46, 0.46, 0, RY, 0.14), umriss: rad, label: 'Griffrad drehen', enabled: frei, onClick: dreheRad }],
    onChar(ch, sel) { const i = DIGITS.indexOf(ch); if (i < 0 || !frei()) return false; const n = sel >= 0 && sel < 3 ? sel : 0; row[n].set(ch); save(); return { sel: (n + 1) % 3 }; },
    update(dt) {
      row.forEach(d => d.update(dt));
      if (zug > 0) { if (!fertig) { zug = Math.min(1, zug + dt * 2.2); if (zug >= 1) { fertig = true; pruefe(); } } else if (!won) zug = Math.max(0, zug - dt * 2.4); rad.rotation.z = dreh - 1.8 * zug * zug * (3 - 2 * zug); }
      if (won && tw < 6) { const t0 = tw; tw += dt; [0.35, 1.0, 1.65].forEach((s, c) => { if (t0 < s && tw >= s) { ctx.audio.play('chain', { rate: 1 - c * 0.12 }); ctx.audio.play('metal', { rate: 1.1 - c * 0.2 }); ctx.ruck?.(0.25 + c * 0.12); for (const s of [-1, 1]) ctx.fx?.('chain', s, CY[c], 0.05, { scale: 0.45 }); for (const l of glieder) if (l.c === c) { l.frei = true; l.vx = l.s * (0.4 + (1 - l.u) * 1.6) + (Math.random() - 0.5) * 0.5; l.vy = 0.4 + (1 - l.u) * 1.3 + Math.random() * 0.5; l.vz = 0.1 + Math.random() * 0.4; l.dreht = (Math.random() - 0.5) * 16; } } });
        if (tw < 1.65) { const n = tw < 0.35 ? 0 : tw < 1 ? 0.05 : -0.1; kasten.rotation.z = damp(kasten.rotation.z, n, 9, dt); kasten.position.y = damp(kasten.position.y, n ? -0.05 : 0, 9, dt); dreh -= dt * 8 * Math.max(0.15, 1 - tw * 0.5); }
        else if (!lag) { vy -= 9 * dt; kasten.position.y += vy * dt; kasten.position.z += 0.2 * dt; kasten.rotation.x += 0.35 * dt; if (kasten.position.y < -0.95) { lag = true; kasten.visible = false; ctx.audio.play('stone', { rate: 0.6 }); ctx.audio.play('metal', { rate: 0.55 }); ctx.ruck?.(0.7); ctx.fx?.('dust', 0, -0.95, 0.3, { scale: 1.8 }); ctx.fx?.('chain', 0, -0.7, 0.3, { scale: 0.9 }); } }
        for (const l of glieder) if (l.frei && l.y > -1.6) { l.vy -= 9.2 * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt; l.w += l.dreht * dt; } lege(); }
    },
    setSolved(sofort) { won = true; [...CODE].forEach((c, i) => row[i].set(c, sofort)); if (sofort) { tw = 9; lag = true; kasten.visible = false; glieder.forEach(l => (l.y = -9)); lege(); } },
    async testSolve() { [...CODE].forEach((c, i) => row[i].set(c)); dreheRad(); for (let t = 0; t < 1.2; t += 0.04) { mech.update(0.04, t, {}); await new Promise(r => setTimeout(r, 16)); } } };
  return mech;
}
export const DEMOS = { tresor: chain371 };
