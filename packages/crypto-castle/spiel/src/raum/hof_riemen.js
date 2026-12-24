// Riemen und Pfähle (gate894): Skytale, Transposition. Drei Riemen liegen ausgerollt im Hof, jeder nennt eine Ziffer und passt nur an einen der vier Pfähle. Der passende steht nie nebenan.
// Ein Klick hebt einen Riemen auf, ein Klick auf einen Pfahl wickelt ihn dort auf. Am Pfahl (Sitz „pfahl0“ … „pfahl3“) dreht man Spalte für Spalte nach vorn und liest selbst: Die Anzeige verrät keinen Text.
// Ist ein Riemen am richtigen Pfahl gelesen, klappt am Eisentor der Deckel des Walzenkastens hoch (Sitz „tor“): drei Ziffern, Knopf „Prüfen“.
// Je Riemen ein Netz. Wo er gerade ist, sagt allein sein Ding „riemen_rot“ … (Platz boden_…, nagel0 … nagel3 oder Hand). Hängt am Pfahl schon einer, wandert der alte zurück an seinen Platz im Hof.
import * as THREE from 'three';
import { Kit, surf } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { Schriftbild } from './sammel.js';
import { weich } from './raum.js';
import { HOFLAUF } from '../inhalt/hof.js';
import { RIEMEN, UMFAENGE, FELD, BREIT, GANG, OBEN, radius, amUmfang, pruefeTor, rest, ZAHL } from './hof_regeln.js';

const TAU = Math.PI * 2, X0 = -28, Z0 = 4, w = (x, y, z) => [x - X0, y, z - Z0], PF = [[-17.4, -4.9], [-34.9, -9.6], [-41, 8.4], [-15.6, 7.4]]; // Orte der Pfähle, Umfänge in hof_regeln.js
const AM_BODEN = { rot: [-24.5, -0.75, 0], gruen: [-33.3, 10.35, 0], blau: [-36.55, 6.0, Math.PI / 2] }, FARBE = { rot: ['#b4553c', 0x9c3a26], gruen: ['#7f9a5a', 0x55702f], blau: ['#6d92b4', 0x3b6288] }; // Anfang des Riemens und Richtung, in die er läuft (0 = Osten, π/2 = Norden)
const LEDER_D = surf('stoff', 0x6b4526), STAMM = surf('dielen', 0x6e5136), FUSS = surf('block', 0x77736b, { moos: 0.6 }), ROT = surf('stoff', 0xa02c22);
export const PLATZ_RIEMEN = { x: X0, y: 0, z: Z0, ry: 0, radius: 22, maxDist: 60 };

// ---------------------------------------------------------------- Das Lederband: 25 oder 26 Felder, je Feld Vorder- und Rückseite und zwei Kanten
const TEIL = 6, SP = 9, ZW = 226, ZH = 136, TW = 2048, TH = 512;
function lederbild(TEXT, grund) { const N = TEXT.length;
  const c = document.createElement('canvas'); c.width = TW; c.height = TH; const x = c.getContext('2d'); let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  x.fillStyle = grund; x.fillRect(0, 0, TW, TH); for (let i = 0; i < 2600; i++) { const h = r() > 0.55; x.fillStyle = h ? `rgba(255,226,170,${0.03 + r() * 0.06})` : `rgba(70,34,10,${0.03 + r() * 0.08})`; x.beginPath(); x.ellipse(r() * TW, r() * TH, 4 + r() * 46, 2 + r() * 10, 0, 0, TAU); x.fill(); }
  for (let i = 0; i < 27; i++) { const X = i % SP * ZW, Y = Math.floor(i / SP) * ZH; if (i >= N) { x.fillStyle = 'rgba(58,28,8,.5)'; x.fillRect(X, Y, ZW, ZH); continue; }
    for (const y of [0, ZH - 15]) { const g = x.createLinearGradient(0, Y + y, 0, Y + y + 15); g.addColorStop(y ? 1 : 0, 'rgba(48,22,6,.75)'); g.addColorStop(y ? 0 : 1, 'rgba(48,22,6,0)'); x.fillStyle = g; x.fillRect(X, Y + y, ZW, 15); }
    x.strokeStyle = 'rgba(247,222,170,.8)'; x.lineWidth = 3; x.setLineDash([13, 9.6]); for (const y of [11, ZH - 11]) { x.beginPath(); x.moveTo(X, Y + y); x.lineTo(X + ZW, Y + y); x.stroke(); } x.setLineDash([]);
    x.font = '900 108px Cinzel, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,232,190,.55)'; x.fillText(TEXT[i], X + ZW / 2 + 2, Y + ZH / 2 + 9); x.fillStyle = '#1b0c04'; x.fillText(TEXT[i], X + ZW / 2, Y + ZH / 2 + 6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.fest = true; return t;
}
function band({ text, id }) {
  const N = text.length;
  const S = TEIL + 1, n = N * S * 8, p = new Float32Array(n * 3), q = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = [], D = 0.006;
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const o = (i * S + j) * 8, k = j / TEIL, U = (i % SP + 0.002 + k * 0.996) * ZW / TW, y0 = Math.floor(i / SP) * ZH, V = f => 1 - (y0 + f * ZH) / TH, bu = ((N % SP) + 0.05 + k * 0.9) * ZW / TW, by = Math.floor(N / SP) * ZH, B = f => 1 - (by + f * ZH) / TH;
    uv.set([U, V(0.985), U, V(0.015), bu, B(0.95), bu, B(0.05), bu, B(0.4), bu, B(0.5), bu, B(0.4), bu, B(0.5)], o * 2);
    if (j < TEIL) { const e = o + 8, f = (a, b, c, d) => ix.push(a, b, c, a, c, d); f(o, e, e + 1, o + 1); f(e + 2, o + 2, o + 3, e + 3); f(o + 4, e + 4, e + 5, o + 5); f(o + 6, e + 6, e + 7, o + 7); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 14);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: lederbild(text, FARBE[id][0]), alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.userData.dyn = m.userData.noOutline = true; m.receiveShadow = true; m.raycast = () => {}; m.name = 'riemen_' + id;
  const P = [0, 0, 0], T = [0, 0, 0], O = [0, 0, 0]; // Mitte, Laufrichtung, Breite (oben)
  // lage(u, P, T, O) füllt die drei Vektoren; gezeichnet wird nur das Stück von u0 bis u1
  m.stelle = (lage, u0, u1) => { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { lage(Math.min(u1, Math.max(u0, i + j / TEIL)), P, T, O); const o = (i * S + j) * 24, nx = T[1] * O[2] - T[2] * O[1], ny = T[2] * O[0] - T[0] * O[2], nz = T[0] * O[1] - T[1] * O[0], h = BREIT / 2;
      const s = (k, f, d, x, y, z) => { const e = o + k * 3; p[e] = P[0] + O[0] * f * h + nx * d; p[e + 1] = P[1] + O[1] * f * h + ny * d; p[e + 2] = P[2] + O[2] * f * h + nz * d; q[e] = x; q[e + 1] = y; q[e + 2] = z; };
      s(0, -1, D, nx, ny, nz); s(1, 1, D, nx, ny, nz); s(2, -1, -D, -nx, -ny, -nz); s(3, 1, -D, -nx, -ny, -nz); s(4, 1, D, O[0], O[1], O[2]); s(5, 1, -D, O[0], O[1], O[2]); s(6, -1, -D, -O[0], -O[1], -O[2]); s(7, -1, D, -O[0], -O[1], -O[2]); a0 = Math.min(a0, P[0]); a1 = Math.max(a1, P[0]); b0 = Math.min(b0, P[2]); b1 = Math.max(b1, P[2]); }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.boundingSphere.center.set((a0 + a1) / 2, 1.2, (b0 + b1) / 2); g.boundingSphere.radius = Math.hypot(a1 - a0, b1 - b0) / 2 + 1.6; };
  return m;
}
// ausgerollt am Boden, mit kleinen Wellen
const amBoden = id => { const [x0, z0, w0] = AM_BODEN[id], x = w(x0, 0, z0), C = Math.cos(w0), S = -Math.sin(w0); return (u, P, T, O) => { const s = u * FELD, q = 0.055 * Math.sin(s * 0.9 + 1), k = 0.05 * Math.cos(s * 0.9 + 1), l = Math.hypot(1, k); P[0] = x[0] + s * C - q * S; P[1] = 0.052 + 0.012 * Math.sin(s * 2.3) + 0.01 * Math.sin(s * 5.1 + 1); P[2] = x[2] + s * S + q * C; T[0] = (C - k * S) / l; T[1] = 0; T[2] = (S + k * C) / l; O[0] = T[2]; O[1] = 0; O[2] = -T[0]; }; };

export function riemen(ctx) {
  const { R, E, bau: k } = ctx, TR = R.tragen, I = MAT.iron, D = MAT.woodDark, still = () => ctx.zustand !== 'aktiv', M = new THREE.Matrix4();
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), LOS = 0.5, vorn = (q, s) => -(s + 0.5) / q.n * TAU; // LOS: Winkel, unter dem der Riemen beim Wickeln den Pfahl verlässt · vorn: Nagelwinkel, bei dem Spalte s zum Leser zeigt
  // ------------------------------------------------------------ Vier Pfähle: Fuß fest, Stamm mit Nagel dreht sich. Daneben je ein Schild
  const pf = PF.map(([x, z], i) => {
    const n = UMFAENGE[i], r = radius(n), [lx, , lz] = w(x, 0, z), t = new Kit(); k.at(lx, 0, lz).lathe([[r + 0.36, -0.03], [r + 0.34, 0.12], [r + 0.27, 0.17], [r + 0.1, 0.17]], 9, FUSS, { weich: false, seed: i }).lathe([[r + 0.13, 0.17], [r + 0.13, 0.24], [r + 0.07, 0.25]], 18, I, { tint: 1.2 });
    t.lathe([[r - 0.004, 0.16], [r - 0.004, 2.66], [r - 0.05, 2.7]], 26, STAMM, { ring: true, seed: i }); for (const y of [0.27, 2.52]) t.lathe([[r - 0.004, y], [r + 0.02, y + 0.008], [r + 0.02, y + 0.07], [r - 0.004, y + 0.078]], 26, I, { ring: true, tint: 1.35 }); t.lathe([[r + 0.05, 2.7], [r + 0.05, 2.76], [r * 0.55, 2.92], [0.001, 3.0]], 12, D, { weich: false }).lathe([[r - 0.05, 2.7], [r + 0.05, 2.7]], 12, D, {});
    t.at(0, OBEN + 0.08, r + 0.03, Math.PI / 2).lathe([[0.012, -0.05], [0.012, 0.03], [0.032, 0.035], [0.026, 0.05], [0.001, 0.055]], 8, MAT.gold); t.at(-0.02, OBEN + 0.02, r + 0.022, 0.1, 0, 0.12).box(0.035, 0.17, 0.008, ROT, {}).at(0.022, OBEN + 0.03, r + 0.024, 0.12, 0, -0.16).box(0.032, 0.14, 0.008, ROT, { tint: 0.8 }); // Nagel mit rotem Läppchen: hier beginnt der Riemen
    ctx.colliderC(lx, lz, r + 0.12, 0, 3).noTop = true; const netz = ctx.netz(t, { x: lx, z: lz }), q = { i, n, r, x: lx, z: lz, rho: [0.5, -0.4, 0.2, 0.7][i], netz }; q.ziel = q.rho; ctx.nenne('pfahl' + (i + 1), netz);
    const sx = lx + r + 0.62, sz = lz + 0.3; k.at(sx, 0, sz).box(0.07, 1.16, 0.07, D, { y: 0.55, z: -0.05, seed: i }).box(0.8, 0.54, 0.045, MAT.wood, { y: 1.12, seed: i + 9 }); ctx.colliderC(sx, sz, 0.1, 0, 1.4).noTop = true; q.schild = [sx, 1.12, sz + 0.0235];
    const F = new Kit(), h = 0.215, y1 = OBEN + 0.15, y0 = OBEN - (26 - 0.5) / n * GANG - 0.15, zf = r + 0.05; for (const s of [-1, 1]) F.box(0.022, y1 - y0 + 0.022, 0.016, MAT.gold, { x: s * h, y: (y0 + y1) / 2, z: zf, tint: 1.5 }).box(2 * h, 0.022, 0.016, MAT.gold, { y: s > 0 ? y1 : y0, z: zf, tint: 1.5 }); q.rahmen = ctx.netz(F, { x: lx, z: lz }); q.rahmen.visible = false; q.rahmen.raycast = () => {}; return q; }); // goldener Rahmen um die Spalte vor dem Leser
  ctx.schilder(pf.map(q => ({ text: `Pfahl ${q.i + 1}\nUmfang:\n${q.n} Buchstaben`, w: 0.76, h: 0.5, x: q.schild[0], y: q.schild[1], z: q.schild[2], fg: '#fff0c8', fein: 1.5 })));
  const drehe = q => { q.netz.rotation.y = q.rho; }; pf.forEach(drehe);

  // ------------------------------------------------------------ Riemen: je ein Ding (die Rolle in den Händen) und ein Band. q.anker = freies Ende: im Bild nur, solange aufgewickelt wird
  // ort: 'boden' | 'hand' | 0 … 3 · W: aufgewickelte Buchstaben · sp: Spalte vor dem Leser · lauf: wickelt sich gerade auf · gelesen: am richtigen Pfahl einmal alle Spalten gesehen, das bleibt
  const nagel = pf.map(q => platz('nagel' + q.i, (q.anker = new THREE.Group()))); function platz(name, an) { return ctx.platz({ name, pos: [0, 0, 0], an, nimmt: 'riemen', hit: [0.02, 0.02, 0.02], fleck: 0, aus: () => true, label: () => null }); }
  const L3 = RIEMEN.map((def, nr) => {
    const N = def.text.length, B = band(def), anker = new THREE.Group(), rk = new Kit(), LEDER = surf('stoff', FARBE[def.id][1]); ctx.root.add(B); ctx.nenne('riemen_' + def.id, B);
    { const h = BREIT / 2, n = 7; rk.lathe([[0.2, 0], [0.2, 2 * h]], 22, LEDER, { ring: true }); for (let i = 0; i < n; i++) { const a = 0.2 - i * 0.025, b = a - 0.025, d = i % 2 ? 0.006 : 0; for (const o of [1, 0]) { const y = o ? 2 * h - d : d; rk.lathe(o ? [[a, y], [b, y]] : [[b, y], [a, y]], 22, i % 2 ? LEDER_D : LEDER, { ring: true, tint: 0.85 + 0.25 * (i % 3) / 2 }); } } rk.lathe([[0.025, 2 * h], [0.025, 0]], 10, LEDER_D, { ring: true, tint: 0.5 }); rk.at(0.205, h, 0, 0, Math.PI / 2, 0).box(0.05, 2 * h + 0.01, 0.012, LEDER_D, {}); }
    const boden = platz('boden_' + def.id, anker), rolle = ctx.ding({ name: 'riemen_' + def.id, kit: rk, platz: boden, art: 'riemen', gross: true, gewicht: 0.4, klang: 'holz', was: def.wen, titel: def.gross, zeichen: '〰', hand: { rx: 0.62, y: -0.86, z: -1.1 } });
    return { ...def, nr, N, B, anker, boden, rolle, liegt: amBoden(def.id), ort: null, W: 0, sp: 0, lauf: false, gelesen: false, gesehen: new Set(), hell: N / 2, offen: 1, gezeigt: '', sx: 0, sy: 0, sz: 0, hx: 0, hy: 0, hz: 0, fl: 1 }; });
  let gesagt = [], genommen = false, lesbar = false; const wo = r => (r.rolle.wo === 'platz' && r.rolle.platz ? (r.rolle.platz === r.boden ? 'boden' : nagel.indexOf(r.rolle.platz)) : 'hand'), am = q => L3.find(r => r.ort === q.i), ruht = q => { const r = am(q); return r && !r.lauf ? r : null; }, inHand = () => L3.find(r => TR.hand === r.rolle);
  const melde = () => { ctx.melde('genommen', genommen); ctx.melde('gelesen', L3.filter(r => r.gelesen).length); ctx.melde('lesbar', lesbar); };
  function uebernimm(r) { // Wechsel des Ortes, auch nach dem Laden
    const o = wo(r); if (o === r.ort) return; const vor = r.ort; r.ort = o; r.gezeigt = ''; if (o !== 'boden' && !genommen) { genommen = true; melde(); }
    if (o === 'boden') r.offen = vor === null ? 1 : 0; if (typeof o !== 'number') r.W = 0; else if (!r.lauf) fertig(r, pf[o], true);
  }
  function fertig(r, q, sofort) { r.W = r.N; r.sp = 0; r.gesehen = new Set([0]); r.lauf = false; q.ziel = q.rho + wrap(vorn(q, 0) - q.rho); if (sofort) { q.rho = q.ziel; drehe(q); } r.gezeigt = ''; q.anker.removeFromParent(); ctx.merke(); }
  const pruefeAlle = () => { if (lesbar || !L3.some(r => r.gelesen)) return; lesbar = true; klappe(true); };

  // ------------------------------------------------------------ Aufwickeln, drehen, abnehmen, zurücklegen
  const heim = r => { r.rolle.setze(r.boden, true); uebernimm(r); ctx.merke(); };
  function wickle(q) {
    const r = inHand(); if (!r || r.lauf) return; const alt = am(q); if (alt) { if (alt.lauf) return; heim(alt); ctx.toast(`${alt.der} liegt wieder an seinem Platz im Hof.`); }
    r.lauf = true; r.W = 0; q.ziel = q.rho = LOS; drehe(q); lage(r, q); ctx.root.add(q.anker); q.anker.updateMatrixWorld(true); TR.setze(nagel[q.i], r.rolle); uebernimm(r); sitze[q.i].oeffne(); ctx.klang('metal', [q.x, 2.3, q.z], { vol: 0.5, rate: 1.4 }); let raste = 0;
    ctx.fahre(ctx.ruhig ? 0.6 : 2.5, x => { if (!r.lauf || r.ort !== q.i) return; r.W = r.N * (0.35 * x + 0.65 * weich(x)); q.ziel = q.rho = LOS - r.W / q.n * TAU; drehe(q); lage(r, q); if (Math.floor(r.W / 2) !== raste) { raste = Math.floor(r.W / 2); ctx.klang('drum', [q.x, 1.5, q.z], { vol: 0.3, rate: 1.1 }); } }, () => { if (r.lauf && r.ort === q.i) { fertig(r, q); ctx.klang('click', [q.x, 1, q.z], { vol: 0.8 }); } r.lauf = false; });
  }
  function dreheUm(q, d) {
    const r = ruht(q); if (!r) return; r.sp = rest(r.sp + d, q.n); q.ziel -= d * TAU / q.n; r.gesehen.add(r.sp); ctx.klang('wood', [q.x, 1.4, q.z], { vol: 0.5, rate: 1.1 }); const passt = q.i === r.pfahl;
    if (!passt && r.gesehen.size > 2 && !gesagt.includes(r.id + q.i)) { gesagt.push(r.id + q.i); ctx.merke(); ctx.say('Kolk', 'Findest du Wörter? Wenn nicht, liegt es am Pfahl.', 0, { vor: true }); }
    if (passt && r.gesehen.size === q.n && !r.gelesen) { r.gelesen = true; pruefeAlle(); melde(); ctx.merke(); const rest_ = L3.filter(x => !x.gelesen).length; ctx.say('Kolk', !rest_ ? 'Das war der letzte Riemen. Stell die drei Ziffern am Eisentor ein.' : `Merk dir diese Ziffer oder stell sie gleich am Eisentor ein. ${rest_ === 2 ? 'Zwei Riemen fehlen' : 'Ein Riemen fehlt'} noch.`, 0, { vor: true, statt: true }); }
  }
  function abnehmen(q) { const r = ruht(q); if (!r) return; sitze[q.i].zu(); if (TR.nimm(r.rolle)) ctx.klang('wood', [q.x, 1.6, q.z], { vol: 0.6, rate: 1.5 }); uebernimm(r); }
  const stelleHin = q => [q.x, q.z + q.r];
  const sitze = pf.map(q => ctx.sitz({ name: 'pfahl' + q.i, titel: `Pfahl ${q.i + 1}`, kamera: [q.x + (q.i === 1 ? 0.55 : 0) /* links davor steht ein Balken */, 1.68, stelleHin(q)[1] + 2.35], blick: [q.x, 1.6, q.z], huelle: [[2.2, 1.75, 0.6], [q.x, 1.6, q.z]], fov: 46, tasten: { ad: n => dreheUm(q, n) },
    frage: () => { const r = am(q); return !r || r.lauf ? { text: 'Der Riemen wickelt sich auf …', format: '' } : r.gelesen && r.pfahl === q.i ? { text: 'Welche Ziffer nennt dieser Riemen? Merk sie dir für das Eisentor.', format: '⟦A und D drehen den Pfahl.|Die Knöpfe unten drehen den Pfahl.⟧' } : { text: 'Passt der Riemen an diesen Pfahl? Was steht im goldenen Rahmen?', format: '⟦A und D drehen den Pfahl.|Die Knöpfe unten drehen den Pfahl.⟧' }; },
    knoepfe: () => (!ruht(q) ? [] : [{ text: 'Spalte davor', taste: 'A', tu: () => dreheUm(q, -1), halten: true }, { text: 'Riemen abnehmen', haupt: true, tu: () => abnehmen(q) }, { text: 'nächste Spalte', taste: 'D', tu: () => dreheUm(q, 1), halten: true }]) }));
  for (const q of pf) {
    const b = 2 * q.r + 0.1, umriss = () => [q.netz]; ctx.kasten([b, 2.9, b], [q.x, 1.55, q.z], { laufen: true, umriss, label: () => { const r = inHand(), a = am(q); return a?.lauf ? null : r ? `Riemen um Pfahl ${q.i + 1} wickeln` : a ? 'Riemen am Pfahl lesen' : null; }, use: () => (inHand() ? wickle(q) : am(q) && sitze[q.i].oeffne()) });
    for (const s of [-1, 1]) ctx.kasten([q.r + 0.05, 2.5, b], [q.x + s * (q.r + 0.05) / 2, 1.4, q.z], { im: 'pfahl' + q.i, umriss, label: () => (ruht(q) ? (s > 0 ? 'nächste Spalte' : 'Spalte davor') : null), use: () => dreheUm(q, s) });
  }
  for (const r of L3) { const [x0, z0, w0] = AM_BODEN[r.id], l = r.N * FELD, mx = x0 + Math.cos(w0) * l / 2, mz = z0 - Math.sin(w0) * l / 2, [x, , z] = w(mx, 0, mz), kante = new THREE.Mesh(new THREE.BoxGeometry(l + 0.05, 0.13, 0.29)); kante.matrixAutoUpdate = false; kante.matrixWorld.makeRotationY(w0).setPosition(mx, 0.035, mz);
    ctx.kasten([l + 0.3, 0.12, 1.0], [x, 0.09, z], { laufen: true, umriss: () => [kante], label: () => (r.ort === 'boden' ? `${inHand() ? 'Tauschen: ' : ''}${r.gross}${inHand() ? '' : ' aufheben'}` : inHand() === r ? `${r.gross} zurücklegen` : null),
      use: h => { const p = h?.point ? h.point : { x: mx, z: mz }; if (inHand() === r) { r.anker.position.set(p.x - X0, 0.1, p.z - Z0); r.hell = r.N / 2; heim(r); ctx.klang('wood', [x, 0.2, z], { vol: 0.5 }); return; } const a = inHand(); if (a) heim(a); r.hell = Math.max(0, Math.min(r.N, ((p.x - x0) * Math.cos(w0) - (p.z - z0) * Math.sin(w0)) / FELD)); r.anker.position.set(p.x - X0, 0.1, p.z - Z0); r.anker.updateMatrixWorld(true); r.rolle.lage.copy(r.anker.matrixWorld).setPosition(p.x, 0.1, p.z); TR.nimm(r.rolle); uebernimm(r); } }, { ry: w0 }); }

  // ------------------------------------------------------------ Bild der Riemen
  function lage(r, q) { // freies Ende: vom Pfahl weg nach rechts hinten, die Rolle schrumpft
    const e = amUmfang(r.W, q.n, q.rho), R_ = q.r + 0.012; r.fl = Math.max(0.05, Math.min(1.0, (r.N - r.W) * FELD)); r.sx = q.x + Math.sin(e.a) * R_; r.sy = e.y; r.sz = q.z + Math.cos(e.a) * R_; r.hx = r.sx + Math.cos(e.a) * r.fl; r.hy = r.sy - 0.1 * r.fl; r.hz = r.sz - Math.sin(e.a) * r.fl;
    const g = Math.sqrt(Math.max(0.04, 1 - r.W / r.N)); q.anker.position.set(r.hx + 0.12 * g, r.hy - 0.12, r.hz - 0.1 * g); q.anker.scale.set(g * 0.85, 0.95, g * 0.85); q.anker.rotation.set(0, r.W * 0.9, 0);
  }
  const amStamm = (r, q) => (u, p, t, o) => { const { W, sx, sy, sz, hx, hy, hz, fl } = r; if (u <= W) { const { a, y } = amUmfang(u, q.n, q.rho), s = Math.sin(a), c = Math.cos(a), R_ = q.r + 0.012, ty = -GANG / (q.n * FELD), l = Math.hypot(1, ty); p[0] = q.x + s * R_; p[1] = y; p[2] = q.z + c * R_; t[0] = c / l; t[1] = ty / l; t[2] = -s / l; o[0] = -c * ty / l; o[1] = 1 / l; o[2] = s * ty / l; return; }
    const f = Math.min(1, (u - W) * FELD / fl), d = 0.05 * Math.sin(f * Math.PI) * fl; p[0] = sx + (hx - sx) * f; p[1] = sy + (hy - sy) * f - d; p[2] = sz + (hz - sz) * f; const g = Math.hypot(hx - sx, hz - sz) || 1, y = (hy - sy) / g, l = Math.hypot(1, y), tx = (hx - sx) / g, tz = (hz - sz) / g; t[0] = tx / l; t[1] = y / l; t[2] = tz / l; o[0] = -tx * y / l; o[1] = 1 / l; o[2] = -tz * y / l; };
  function zeichne(r) {
    if (r.ort === 'hand') { r.B.visible = false; return; } r.B.visible = ctx.zustand !== 'unbenutzt';
    if (r.ort === 'boden') { const key = 'b' + r.offen.toFixed(3); if (key === r.gezeigt) return; r.gezeigt = key; const e = weich(r.offen); r.B.stelle(r.liegt, r.hell * (1 - e), r.hell + (r.N - r.hell) * e); return; }
    const q = pf[r.ort], key = [r.ort, r.W, q.rho].map(v => (+v).toFixed(3)).join(); if (key === r.gezeigt) return; r.gezeigt = key; if (r.lauf) lage(r, q); r.B.stelle(amStamm(r, q), 0, r.lauf ? Math.min(r.N, r.W + r.fl / FELD) : r.N);
  }
  function weiser() { // Ziel des gelben Zeichens: der nächste Riemen, der Pfahl, an dem gerade einer hängt, oder mit einem Riemen in der Hand Annas Brief
    const h = inHand(), offen = L3.filter(r => !r.gelesen), q = offen.find(r => typeof r.ort === 'number'); if (h) { HOFLAUF.ziel = 'zettel:riemen_brief'; HOFLAUF.wohin = 'Brief an Bert'; } else if (q) { const f = pf[q.ort], p = ctx.welt([f.x, 0, f.z + 1.2]); HOFLAUF.ziel = [p.x, 0, p.z]; HOFLAUF.wohin = `Pfahl ${q.ort + 1}`; } else if (offen[0]) { const [x, z, w0] = AM_BODEN[offen[0].id], l = offen[0].N * FELD / 2; HOFLAUF.ziel = [x + Math.cos(w0) * l, 0, z - Math.sin(w0) * l]; HOFLAUF.wohin = offen[0].gross; }
  }
  function update(dt) {
    weiser();
    for (const r of L3) { uebernimm(r); if (r.ort === 'boden' && r.offen < 1) r.offen = Math.min(1, r.offen + dt / (ctx.ruhig ? 0.3 : 1.1)); }
    for (const q of pf) if (Math.abs(q.ziel - q.rho) > 1e-4 && !am(q)?.lauf) { q.rho += (q.ziel - q.rho) * (ctx.ruhig ? 1 : 1 - Math.exp(-dt * 9)); drehe(q); }
    for (const q of pf) q.rahmen.visible = sitze[q.i].offen && !!ruht(q); L3.forEach(zeichne); for (let i = 0; i < 3; i++) if (Math.abs(soll[i] - ist[i]) > 1e-4) { ist[i] += (soll[i] - ist[i]) * (ctx.ruhig ? 1 : 1 - Math.exp(-dt * 13)); walze[i].rotation.x = ist[i] / 10 * TAU; }
    if (druck > 0) { druck = Math.max(0, druck - dt * 4); knopf.position.z = 0.09 - 0.03 * Math.sin(druck * Math.PI); }
  }

  // ------------------------------------------------------------ Walzenkasten an der Mauer rechts vom Eisentor. Lokal: Mauer bei z = 0, Vorderseite +z
  const [kx, ky, kz] = w(-38.55, 1.64, 13.5), K = new THREE.Group(), RW = 0.25, WZ = 0.12, WX = [-0.36, 0, 0.36], DZ = 0.41, SB = new Schriftbild(), Z = [...'0123456789'].map(c => SB.zelle(c, { px: 128, seite: 1.95, bg: '#3a2c1f', fg: '#ffe9b8' })); SB.bau(); K.position.set(kx, ky, kz); K.rotation.y = Math.PI; ctx.root.add(K);
  k.at(kx, ky, kz, 0, Math.PI).box(1.26, 0.72, 0.05, I, { z: 0.025, tint: 0.7 }); for (const y of [-0.31, 0.31]) k.box(1.24, 0.1, 0.36, D, { y, z: 0.18, seed: y * 9 }).box(1.26, 0.02, 0.37, I, { y: y * 0.82, z: 0.185, tint: 1.3 }); for (const x of [-0.58, 0.58]) k.box(0.08, 0.52, 0.36, D, { x, z: 0.18, seed: x }); for (const x of [-0.18, 0.18]) k.box(0.05, 0.52, 0.34, D, { x, z: 0.17, seed: x }); for (const x of [-0.53, 0.53]) k.at(kx - x, ky, kz - 0.375, 0, Math.PI, x < 0 ? -Math.PI / 2 : Math.PI / 2, 'YXZ').lathe([[0.03, 0], [0.001, 0.06]], 4, MAT.gold, { weich: false }); k.at();
  const wg = (() => { const p = [], q = [], uv = [], ix = [], b = 0.15, F = 3; for (let c = 0; c < 10; c++) for (let j = 0; j < F; j++) { const [u0, v0, uw, vh] = SB.uv(Z[c]), o = p.length / 3; for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const f = (j + y) / F, a = (c - 0.5 + f) / 10 * TAU; p.push((x * 2 - 1) * b, Math.sin(a) * RW, Math.cos(a) * RW); q.push(0, Math.sin(a), Math.cos(a)); uv.push(u0 + uw * (0.03 + 0.94 * x), v0 + vh * (0.03 + 0.94 * f)); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; })();
  const soll = [0, 0, 0], ist = [0, 0, 0], ziffern = () => soll.map(v => rest(v, 10)).join(''), STELLEN = ['erste', 'zweite', 'dritte'], walze = WX.map((x, i) => { const m = new THREE.Mesh(wg, SB.mat); m.position.set(x, 0, WZ); m.userData.dyn = true; m.raycast = () => {}; K.add(m); ctx.nenne('walze' + (i + 1), m);
    for (const s of [1, -1]) ctx.kasten([0.33, 0.25, 0.1], [x, s * 0.125, 0.36], { im: 'tor', umriss: () => [m], label: () => (auf ? `${STELLEN[i]} Ziffer: ${s > 0 ? 'eins weiter' : 'eins zurück'}` : null), dreh: n => walzeUm(i, n), zahl: n => walzeUm(i, rest(n - soll[i] + 5, 10) - 5), use: () => walzeUm(i, s) }, { an: K }); return m; });
  const walzeUm = (i, n) => { if (!auf) return; soll[i] += n; ctx.klang('dial', [kx, ky, kz]); ctx.merke(); };
  // Knopf unter dem Kasten
  const KN = new Kit(); KN.at(0, 0, 0, Math.PI / 2).lathe([[0.085, 0], [0.085, 0.03], [0.07, 0.045], [0.001, 0.05]], 20, MAT.gold); const knopf = ctx.netz(KN, { an: K, x: -0.3, y: -0.51, z: 0.09 }); let druck = 0; ctx.nenne('pruefen', knopf);
  k.at(kx, ky - 0.51, kz, 0, Math.PI).box(1.0, 0.24, 0.05, D, { z: 0.025, seed: 3 }); k.at(kx + 0.3, ky - 0.51, kz - 0.05, -Math.PI / 2).lathe([[0.1, 0], [0.1, 0.03], [0.001, 0.035]], 20, I, { tint: 1.3 }); k.at();
  { const m = ctx.schilder([{ text: 'Prüfen', w: 0.56, h: 0.18, x: 0.12, y: -0.51, z: 0.054, fg: '#fff0c8', fein: 1.4 }]).netz; K.add(m); }
  const pruefe = () => { if (druck > 0 || !auf || still()) return; druck = 1; ctx.klang('click', [kx, 1, kz]); if (ctx.pruefung(pruefeTor(ziffern(), L3.map(r => r.gelesen)))) schiebe(false); };
  ctx.kasten([1.0, 0.24, 0.16], [0, -0.51, 0.12], { im: 'tor', label: () => (auf ? 'Prüfen' : null), umriss: () => [knopf], use: pruefe }, { an: K });
  // Deckel: zu, bis der erste Riemen gelesen ist. Aufgeklappt steht innen die Frage
  const L = new THREE.Group(), LK = new Kit(); let auf = false; L.position.set(0, 0.37, DZ); K.add(L); LK.box(1.24, 0.72, 0.03, D, { y: -0.36, seed: 6 }); for (const x of [-0.5, 0.5]) LK.box(0.07, 0.74, 0.04, I, { x, y: -0.36, tint: 1.3 }); LK.at(0, 0, 0, 0, 0, Math.PI / 2).lathe([[0.024, -0.62], [0.024, 0.62]], 8, I, { ring: true, tint: 1.4 }); ctx.netz(LK, { an: L });
  L.add(ctx.schilder([{ text: 'Lies zuerst\neinen Riemen', w: 0.9, h: 0.34, x: 0, y: -0.36, z: 0.017, fg: '#fff0c8', fein: 1.4 }, { text: 'Welche Ziffer nennt\nwelcher Riemen?', w: 0.9, h: 0.4, x: 0, y: -0.36, z: -0.017, rx: Math.PI, fg: '#fff0c8', fein: 1.4 }]).netz);
  const kipp = f => { L.rotation.x = -3.3 * f; }; function klappe(langsam) { if (auf) return; if (!langsam) { auf = true; kipp(1); return; } ctx.klang('ratchet', [kx, ky, kz], { vol: 0.8 }); ctx.fahre(1.1, x => kipp(weich(x)), () => { auf = true; ctx.klang('wood', [kx, 2, kz], { vol: 0.8 }); }); }
  const tor = ctx.sitz({ name: 'tor', titel: 'Walzenkasten am Eisentor', klick: [[1.4, 1.3, 0.6], [kx, 1.6, kz - 0.25]], teil: 'wickeln', label: () => (lesbar || still() ? 'Ziffern einstellen' : null), kamera: w(-38.15, 1.74, 10.9), blick: w(-38.15, 1.7, 13.4), huelle: () => (auf ? [[1.4, 1.85, 0.5], [kx, 1.88, kz - 0.25]] : [[1.4, 1.1, 0.5], [kx, 1.5, kz - 0.25]]), fov: 46, frage: () => (still() ? { text: 'Das Eisentor ist offen.', format: '' } : { text: 'Welche Ziffer nennt welcher Riemen? Stelle die erste Ziffer links ein.', format: '' }), knoepfe: () => [{ text: 'Prüfen', haupt: true, tu: pruefe }] });

  // ------------------------------------------------------------ Sperrbalken in der Leibung vor dem Gitter. Er gleitet nach Westen in die Mauer
  const BK = new Kit(), WEG = -3.4; BK.box(3.42, 0.22, 0.15, D, { seed: 4 }); for (const x of [-1.5, -0.5, 0.5, 1.5]) BK.box(0.08, 0.24, 0.17, I, { x, tint: 1.3 }); const [bx, , bz] = w(-36, 0, 13.72), balken = ctx.netz(BK, { x: bx, y: 1.25, z: bz, schatten: true });
  for (const [x, s] of [[-37.6, 1], [-34.4, -1]]) { k.at(x - X0 + s * 0.012, 1.25, bz); for (const q of [-1, 1]) k.box(0.024, 0.07, 0.34, I, { y: q * 0.16, tint: 1.3 }).box(0.024, 0.26, 0.07, I, { z: q * 0.135, tint: 1.3 }); } k.at(); // Eisenkragen: Westen Loch, Osten Lager
  const zu = ctx.collider(-37.6 - X0, 13.62 - Z0, -34.4 - X0, 13.82 - Z0, 0, 3.8); zu.noTop = true;
  ctx.kasten([3.2, 2.6, 0.1], [bx, 1.5, bz - 0.2], { laufen: true, umriss: () => [balken], label: () => (lesbar ? 'Ziffern einstellen' : 'Eisentor'), use: () => (lesbar ? tor.oeffne() : ctx.toast('Das Eisentor ist verriegelt. Die drei Ziffern stehen auf den drei Lederriemen im Hof.')) });
  let fort = false; function schiebe(sofort) { zu.on = false; if (fort && !sofort) return; fort = true; if (sofort) { balken.position.x = bx + WEG; balken.visible = false; return; } const o = [bx, 1.25, bz]; ctx.klang('metal', o, { vol: 0.8, rate: 0.7 }); ctx.klang('wood', o, { vol: 0.8, rate: 0.6 }); ctx.fahre(ctx.ruhig ? 0.3 : 1.2, x => { balken.position.x = bx + WEG * weich(x); }, () => { balken.visible = false; ctx.klang('metal', [bx - 2, 1.25, bz], { vol: 1, rate: 0.5 }); E.shadowDirty = 3; }); }

  // ------------------------------------------------------------ Zettel: Brief in der Höhlung der Eiche, Blatt zur Skytale auf einer Tafel bei Pfahl 1
  { const a = 1.15, [x, , z] = w(-30.5 + Math.sin(a) * 1.33, 0, 1.2 + Math.cos(a) * 1.33); E.doc('riemen_brief', { x, y: 1.17, z, ry: a + 0.12, rx: -0.42, rz: 0.08, w: 0.36, parent: ctx.root }); const [px, , pz] = w(-30.5 + Math.sin(a) * 1.42, 0, 1.2 + Math.cos(a) * 1.42); ctx.kasten([0.95, 1.05, 0.1], [px, 1.35, pz], { laufen: true, immer: true, label: () => 'Brief aus der Höhlung lesen', use: () => ctx.api.showDoc && ctx.api.showDoc('riemen_brief') }, { ry: a }); }
  { const [x, , z] = w(-19.75, 0, -7.3); k.at(x, 0, z); for (const s of [-1, 1]) k.box(0.1, 1.85, 0.1, D, { x: s * 0.54, y: 0.92, seed: s }).box(0.2, 0.1, 0.34, FUSS, { x: s * 0.54, y: 0.05, topX: 0.07, topZ: 0.13 }); k.box(1.24, 1.12, 0.06, MAT.wood, { y: 1.3, z: 0.02, seed: 6 }).box(1.4, 0.07, 0.24, D, { y: 1.9, z: 0.03, topZ: 0.04 }); ctx.collider(x - 0.65, z - 0.14, x + 0.65, z + 0.14, 0, 1.95).noTop = true; E.doc('skytale_info', { x, y: 1.3, z: z + 0.035, rx: 0, w: 1.0, parent: ctx.root }); }

  const stelle = () => { [...ZAHL].forEach((c, i) => { soll[i] += rest(+c - soll[i] + 5, 10) - 5; }); }, zeigeWalzen = () => walze.forEach((m, i) => { ist[i] = soll[i]; m.rotation.x = ist[i] / 10 * TAU; });
  return {
    v: 7, wo: 'Rechts vom Eisentor hängt ein Kasten mit drei Walzen. Die drei Ziffern stehen auf den drei Lederriemen im Hof.', solveDelay: ctx.ruhig ? 0.4 : 1.3, update,
    save: () => ({ genommen, gelesen: L3.filter(r => r.gelesen).map(r => r.id), gesagt, soll }), load(d) { if (!d) return; genommen = !!d.genommen; for (const r of L3) { r.gelesen = (d.gelesen || []).includes(r.id); r.ort = null; } gesagt = d.gesagt || []; (d.soll || []).forEach((v, i) => (soll[i] = v)); zeigeWalzen(); lesbar = L3.some(r => r.gelesen); if (lesbar) klappe(false); melde(); },
    setSolved(s) { klappe(!s); stelle(); if (s) zeigeWalzen(); schiebe(s); for (const r of L3) { uebernimm(r); r.offen = 1; r.gezeigt = ''; zeichne(r); } E.shadowDirty = 3; },
    setUnbenutzt() { schiebe(true); walze.forEach(m => (m.visible = false)); for (const r of L3) { r.B.visible = false; uebernimm(r); zeichne(r); } },
    async testSolve() { for (const r of L3) { r.rolle.setze(nagel[r.pfahl], true); uebernimm(r); r.gelesen = true; r.gezeigt = ''; zeichne(r); } pruefeAlle(); melde(); stelle(); await new Promise(r => setTimeout(r, 900)); auf = true; pruefe(); await new Promise(r => setTimeout(r, ctx.ruhig ? 1200 : 2600)); },
    teste: { pf, L3, wickle: i => wickle(pf[i]), nimm: i => { const r = L3[i]; TR.nimm(r.rolle); uebernimm(r); }, dreheUm: (i, d) => dreheUm(pf[i], d), abnehmen: i => abnehmen(pf[i]), get lesbar() { return lesbar; }, ziffern, soll, tor, sitze, pruefe },
  };
}
