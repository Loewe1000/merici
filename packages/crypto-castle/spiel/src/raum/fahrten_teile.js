// Gemeinsame Bauteile der drei Fahrten: Damm mit Gleis, Klappenhaus, bewegte Kleinteile in einem Netz, Zettelbrett, mitfahrender Blick, Dinge zum Anklicken, Emils Tricks
import * as THREE from 'three';
import { Kit, surf } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { Sammel } from './sammel.js';

export const W = MAT.wood, D = MAT.woodDark, I = MAT.iron, G = MAT.gold, S = MAT.merlon, TAU = Math.PI * 2;
export const SCHWARZ = surf('stoff', 0x05060b), GLUT = surf('licht', 0xffa23c);
export const BRETT = { fg: '#f3deaa', bg: '#33241a' };
export const weich = k => k * k * (3 - 2 * k), M4 = () => new THREE.Matrix4();
export const lage = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => M4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z);
export const warte = ms => new Promise(r => setTimeout(r, ms));

// Viele bewegte Teile, ein Zeichenaufruf. teil(name, kit, matrix | null) · setze(name, matrix | null)
export function werk(C, name = 'werk', schatten = true) {
  const N = new Sammel({ name, schatten }), nr = {}; C.root.add(N.netz); let alt = true;
  return { N, teil(n, kit, m = M4()) { const g = kit.isBufferGeometry ? kit : kit.geometry(); nr[n] = N.teil(g, { m: m || M4() }); if (!m) N.lage(nr[n], null); return g; }, bau() { N.bau(); }, setze(n, m) { N.lage(nr[n], m); alt = true; }, geister: n => N.geister(N.netz.matrixWorld, [].concat(n).map(x => nr[x])), update() { if (alt) { alt = false; N.huelle(); } } };
}

// Gleis auf einem niedrigen Bohlendamm entlang x: y = Schwellenhöhe. Man kann überall darübergehen, niemand wird eingesperrt.
export function damm(C, x0, x1, y, { z = 0, tief = 0.5, boden = null, prell = [false, false] } = {}) {
  const k = C.bau, L = x1 - x0, m = (x0 + x1) / 2, n = Math.max(2, Math.round(L / 0.36)); for (let i = 0; i <= n; i++) k.at(x0 + 0.06 + (L - 0.12) * i / n, y, z, 0, 0.012 * ((i * 7) % 5 - 2)).box(0.27, 0.07, 1.02 + 0.03 * ((i * 5) % 3), D, { y: 0.02, seed: i, tint: 0.85 + 0.1 * ((i * 3) % 4) });
  for (const q of [-1, 1]) { k.at(m, y, z).box(L, 0.055, 0.05, I, { y: 0.082, z: q * 0.33, topZ: 0.018, tint: 2.4 }); }
  if (y > 0.05) { for (const q of [-1, 1]) k.at(m, y, z).box(L, 0.13, 0.12, D, { y: -0.08, z: q * 0.4, seed: 4 + q }); const p = Math.max(1, Math.round(L / 1.55)); for (let i = 0; i <= p; i++) { const x = x0 + 0.12 + (L - 0.24) * i / p, b = boden ? boden(x, z) : 0; for (const q of [-1, 1]) k.at(x, 0, z).box(0.14, y - b + tief - 0.1, 0.14, D, { y: (y - 0.1 + b - tief) / 2, z: q * 0.4, seed: i + q }); k.at(x, y - 0.17, z).box(0.1, 0.08, 0.9, D, { seed: i }); } C.boden(x0, z - 0.5, x1, z + 0.5, y + 0.055); }
  prell.forEach((an, i) => { if (!an) return; const x = i ? x1 - 0.1 : x0 + 0.1; k.at(x, y, z, 0, Math.PI / 2); for (const q of [-1, 1]) k.box(0.12, 0.44, 0.12, D, { x: q * 0.36, y: 0.22, seed: q }); k.box(0.98, 0.13, 0.13, W, { y: 0.36, seed: 3 }); });
}

// Klappenhaus: die Lore fährt hinein und ist weg. Öffnung nach −x (richtung −1) oder +x (1). x = Vorderkante, Tiefe 1,2
export function klappenhaus(C, WK, name, x, r, y, { z = 0, hoch = 2.05, unten = 0 } = {}) {
  const k = C.bau, t = 1.2, mx = x - r * t / 2, w = 0.62, oben = y + 1.24; k.at(mx, 0, z);
  for (const q of [-1, 1]) { k.box(t, hoch - unten, 0.12, D, { y: (hoch + unten) / 2, z: q * w, seed: q + 2 }); for (const e of [-1, 0, 1]) k.box(0.1, hoch - unten + 0.02, 0.05, D, { x: e * (t / 2 - 0.06), y: (hoch + unten) / 2, z: q * (w + 0.075), tint: 1.3, seed: e + q * 3 }); k.box(t + 0.02, 0.07, 0.03, I, { y: oben + 0.05, z: q * (w + 0.11), tint: 1.3 }); }
  k.box(0.1, hoch - oben, w * 2 - 0.1, D, { x: r * (t / 2 - 0.05), y: (hoch + oben) / 2, seed: 9 }).box(t - 0.04, 0.05, w * 2 - 0.1, SCHWARZ, { y: oben + 0.05 }).box(0.03, oben - y, w * 2 - 0.1, SCHWARZ, { x: -r * (t / 2 - 0.02), y: (oben + y) / 2 });
  for (const q of [-1, 1]) k.box(t - 0.12, oben - y, 0.01, SCHWARZ, { z: q * (w - 0.066), y: (oben + y) / 2, x: -r * 0.03 }).box(0.13, oben - unten + 0.1, 0.17, D, { x: r * (t / 2), y: (oben + unten) / 2, z: q * (w - 0.03), tint: 1.25, seed: q }); k.box(0.16, 0.16, w * 2 + 0.2, D, { x: r * (t / 2), y: oben + 0.08, tint: 1.25, seed: 5 });
  for (const q of [-1, 1]) for (let i = 0; i < 4; i++) k.at(mx, hoch + 0.42 - i * 0.125, z + q * (0.1 + i * 0.205), q * 0.55).box(t + 0.3, 0.035, 0.27, MAT.slate, { seed: i + q * 5, tint: 0.85 + 0.12 * (i % 3) }); k.at(mx, hoch + 0.48, z).box(t + 0.34, 0.07, 0.1, D); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) k.at(mx, 0, z).box(0.06, 0.15, w * 2 - 0.1 - i * 0.42, D, { x: e * (t / 2 - 0.03), y: hoch + 0.06 + i * 0.14, seed: i });
  C.collider(mx - t / 2, z - w - 0.08, mx + t / 2, z + w + 0.08, unten - 0.3, hoch + 0.5);
  const f = new Kit(), h = oben - y - 0.13; for (let i = 0; i < 5; i++) f.box(0.05, h, 0.2, W, { y: -h / 2, z: -0.432 + i * 0.216, seed: i, tint: 0.85 + 0.12 * (i % 3) }); for (const q of [0.16, h - 0.16]) f.box(0.02, 0.07, 1.06, I, { x: r * 0.033, y: -q, tint: 1.35 }); f.box(0.03, 0.05, 0.2, I, { x: r * 0.05, y: -h * 0.62, tint: 1.7 });
  const m = k0 => lage(x + r * 0.03, oben - 0.01, z, 0, 0, r * 1.62 * k0); WK.teil(name, f, m(0)); let st = 0;
  return { get offen() { return st; }, stelle(v) { st = v; WK.setze(name, m(v)); }, tat(auf) { const a = st, b = auf ? 1 : 0; if (a === b) return 0.05; C.klang(auf ? 'ratchet' : 'wood', [x, oben, z], { vol: 0.8, rate: 0.8 }); return { dauer: 0.5, bild: q => { st = a + (b - a) * weich(q); WK.setze(name, m(st)); }, ende: () => { st = b; WK.setze(name, m(st)); if (!auf) C.klang('wood', [x, y + 0.4, z], { vol: 0.9, rate: 0.7 }); } }; }, mitte: [mx, y, z], oben, x };
}

// Brett auf zwei Pfosten für Zettel: hängt sie als E.doc davor. zettel: [[id, dx, dy, breite], …], Vorderseite +z
export function zettelbrett(C, { x, z, ry = 0, b = 2, h = 1, mitte = 1.6, unten = 0, zettel = [], dach = true }) {
  const k = C.bau, O = [x, 0, z], p = (dx, dy, dz) => [O[0] + dx * Math.cos(ry) + dz * Math.sin(ry), dy, O[2] - dx * Math.sin(ry) + dz * Math.cos(ry)]; k.at(x, 0, z, 0, ry); for (const q of [-1, 1]) k.box(0.11, mitte + h / 2 + 0.12 - unten, 0.11, D, { x: q * (b / 2 - 0.03), y: (mitte + h / 2 + 0.12 + unten) / 2, z: -0.05, seed: q + 2 }); const n = Math.max(3, Math.round(h / 0.24)); for (let i = 0; i < n; i++) k.box(b, h / n - 0.012, 0.045, W, { y: mitte - h / 2 + h * (i + 0.5) / n, z: 0.025, seed: i + x, tint: 0.75 + 0.1 * (i % 3) });
  if (dach) for (const q of [-1, 1]) k.at(...p(0, mitte + h / 2 + 0.17, q * 0.11), q * 0.5, ry).box(b + 0.26, 0.03, 0.27, MAT.slate, { seed: q + 3 }); C.collider(-b / 2, -0.1, b / 2, 0.06, unten, mitte + h / 2, { x, z, ry });
  return zettel.map(([id, dx, dy, w]) => { const q = C.welt(p(dx, mitte + dy, 0.062)); return C.E.doc(id, { x: q.x, y: q.y, z: q.z, ry: ry + C.root.rotation.y, w }); });
}

// Schlüssel liegt, Schloss steht: Tisch mit Platte auf Höhe h (Oberkante)
export function tisch(C, { x, z, b, t, h = 0.86, ry = 0, unten = 0, farbe = W, kollision = true }) { const k = C.bau; k.at(x, 0, z, 0, ry); for (let i = 0; i < 4; i++) k.box(b, 0.055, t / 4 - 0.006, farbe, { y: h - 0.0275, z: -t / 2 + t * (i + 0.5) / 4, seed: i + x, tint: 0.95 + 0.08 * (i % 3) }); for (const q of [-1, 1]) { k.box(b - 0.1, 0.09, 0.05, D, { y: h - 0.1, z: q * (t / 2 - 0.07), seed: q }); for (const r of [-1, 1]) k.box(0.09, h - 0.05 - unten, 0.09, D, { x: q * (b / 2 - 0.09), y: (h - 0.05 + unten) / 2, z: r * (t / 2 - 0.09), seed: q + r }); } k.box(b - 0.2, 0.05, 0.06, D, { y: 0.2, seed: 8 }); if (kollision) C.collider(-b / 2, -t / 2, b / 2, t / 2, unten - 0.3, h, { x, z, ry }); }

// Papier mit einer Zeile Schrift, ein Satz: liegt flach, die Schrift zeigt nach oben
export function blaetter(C, { name = 'briefe', dinge, b = 0.32, t = 0.2, hell = 0.92 }) { const k = new Kit(); k.box(b, 0.006, t, MAT.white, { y: 0.003, tint: hell }).box(b * 0.66, 0.002, 0.008, D, { y: 0.007, z: t * 0.3, tint: 1.6 }).box(b * 0.5, 0.002, 0.008, D, { y: 0.007, z: t * 0.4, x: -b * 0.08, tint: 1.6 }); return C.satz({ name, kit: k, art: 'brief', klang: 'papier', gewicht: 0.06, farbe: 0xe7dcc0, text: { w: b * 0.98, h: t * 0.62, y: 0.0075, z: -t * 0.1, rx: -Math.PI / 2, fg: '#3a1a10' }, hand: { rx: 0.75, ry: -0.15, y: -0.42 }, dinge }); }

// Laternen, die beim Lösen eine nach der anderen angehen
export function laternen(C, WK, orte, h = 1.7) { const k = C.bau; orte.forEach(([x, z, b = 0], i) => { k.at(x, 0, z).box(0.09, h - b + 0.3, 0.09, D, { y: (h + b - 0.3) / 2, seed: i }).box(0.2, 0.03, 0.2, I, { y: h + 0.02 }).box(0.2, 0.03, 0.2, I, { y: h + 0.28 }).box(0.12, 0.07, 0.12, I, { y: h + 0.33, topX: 0.02, topZ: 0.02 }).box(0.1, 0.2, 0.1, SCHWARZ, { y: h + 0.14 }); for (const p of [-1, 1]) for (const q of [-1, 1]) k.box(0.018, 0.24, 0.018, I, { x: p * 0.085, y: h + 0.15, z: q * 0.085 }); const g = new Kit(); g.box(0.135, 0.215, 0.135, GLUT); WK.teil('licht' + i, g, null); }); return (i, an) => { const [x, z] = orte[i]; WK.setze('licht' + i, an ? lage(x, h + 0.145, z) : null); if (an === 'neu') { C.klang('fire', [x, h, z], { vol: 0.35, rate: 1.5 }); C.fx.burst('embers', C.welt([x, h + 0.2, z]), { scale: 0.5 }); } }; }

// ---------------------------------------------------------------- Im Sitz
// Blick, der mitfährt: kamera und blick sind lebende Felder für ctx.sitz. zu(kamera, blick) setzt das Ziel, strecke(s) sucht es zwischen Stützstellen [[s, kamera, blick], …]. Bei „weniger Bewegung“ springt er von Stelle zu Stelle
export function blickfahrt(C, stellen) {
  const [, k0, b0] = stellen[0], k = [...k0], b = [...b0]; let zk = k0, zb = b0; const mix = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t);
  return { kamera: k, blick: b, zu(a, c) { zk = a; zb = c; }, heim() { zk = k0; zb = b0; },
    strecke(s) { let i = 1; while (i < stellen.length - 1 && s > stellen[i][0]) i++; const [a, ka, ba] = stellen[i - 1], [c, kc, bc] = stellen[i], t = Math.max(0, Math.min(1, (s - a) / (c - a))); if (C.ruhig) { zk = t < 0.5 ? ka : kc; zb = t < 0.5 ? ba : bc; } else { zk = mix(ka, kc, weich(t)); zb = mix(ba, bc, weich(t)); } },
    update(dt) { const f = C.ruhig ? 1 : 1 - Math.exp(-dt * 4.5); for (let i = 0; i < 3; i++) { k[i] += (zk[i] - k[i]) * f; b[i] += (zb[i] - b[i]) * f; } } };
}
// Dunkle Bretterwand hinter zwei Tippfeldern übereinander: Auf hellem Putz wäre die Leuchtschrift blass. x, y: Mitte von Feld I, z: Wand, n: +1 oder −1 in den Raum
export function tippwand(k, x, y, z, b, n = 1) { const h = b * 1.25 + 0.18, m = Math.round(h / 0.19), y0 = y - b * 0.3125 - 0.03 - h / 2; k.at(x, 0, z + n * 0.02).box(b + 0.1, h - 0.02, 0.016, D, { y: y0 + h / 2, tint: 0.4 }); for (let i = 0; i < m; i++) k.box(b + 0.12, h / m - 0.006, 0.03, D, { y: y0 + (i + 0.5) * h / m, seed: i + 3 }); }
// Wahre Form eines Dings aus einem ctx.satz (das Ding selbst ist nur eine Nummer im Sammelnetz), für Umriss und Schimmer
export const form = d => { const g = (d.platz ? d.platz.ziel.daten.umriss() : [])[0]; if (g) g.matrix.copy(g.matrixWorld); return g; };
// Ein Ding anklicken statt tragen: Die Klickfläche folgt ihm, der Umriss zeigt seine echte Form. da() false: gerade nicht zu haben. Meldet es zugleich unter ding:<name> an, sonst: der Ort dafür, solange es noch unter dem Boden wartet
export function griffig(C, d, [b, h, t], { label, use, da = () => true, immer = true, sonst }) {
  d.sperre = true; const inv = C.root.matrixWorld.clone().invert(), geist = () => form(d);
  const z = C.kasten([b, h, t], [0, 0, 0], { label: h0 => (da() && d.platz && !d.flug ? (typeof label === 'function' ? label(h0) : label) : null), use, immer, umriss: () => [geist()].filter(Boolean) }), n = z.netz; n.geometry.translate(0, h / 2, 0); n.matrixAutoUpdate = false; d.form = () => geist() || n; C.nenne(d.name, () => (d.flug ? null : sonst && d.platz && d.platz.pos.y < -1 ? C.welt(sonst).toArray() : d.form()));
  return () => { n.matrix.multiplyMatrices(inv, d.lage); n.matrixWorldNeedsUpdate = true; };
}
// Was Emil mit Schlössern und Schlüsseln anstellt, für die Taten der Bahn. o: { B, T (Truhe), bord (Platz neben der Truhe), wachsOrt(schritt) → [x, y, z] des Schlüssels, hand: [x, y, z] vor Emils Brust, brief?, weg? (versteckter Platz), neu(zahl) → Schloss, das er einhängt }. Baut seine Teile in WK
export function emilTaten(C, WK, { B, T, bord, wachsOrt, hand, brief, weg, neu }) {
  { const w = new Kit(); w.box(0.3, 0.05, 0.2, D, { y: 0.02, seed: 4 }).box(0.26, 0.035, 0.16, surf('stoff', 0xa8442c), { y: 0.05 }); WK.teil('wachs', w, null); const f = new Kit(); f.box(0.02, 0.01, 0.13, SCHWARZ, { y: 0.07 }).box(0.05, 0.01, 0.018, SCHWARZ, { x: 0.02, y: 0.07, z: 0.05 }).lathe([[0.02, 0.066], [0.04, 0.066], [0.04, 0.074], [0.02, 0.074]], 10, SCHWARZ, { ring: true }); WK.teil('abdruck', f, null);
    const s = new Kit(); s.box(0.026, 0.026, 0.24, I, { tint: 3 }).box(0.07, 0.022, 0.026, I, { x: 0.04, z: 0.1, tint: 3 }).box(0.055, 0.022, 0.024, I, { x: 0.034, z: 0.055, tint: 3 }).at(0, -0.011, -0.15).lathe([[0.035, 0], [0.07, 0], [0.07, 0.022], [0.035, 0.022], [0.035, 0]], 12, I, { ring: true, tint: 3 }); WK.teil('nach', s, null); }
  const hoch = (a, b, k, h = 0.25) => a.map((v, i) => v + (b[i] - v) * weich(k) + (i === 1 ? Math.sin(k * Math.PI) * h : 0)), zeig = (n, p, r = 0, y = 0) => WK.setze(n, p ? lage(p[0], p[1], p[2], r, y) : null), ort = () => { const p = T.ding.obj.position; return C.lokal(p).toArray(); };
  const schuettel = (s, wer) => { const m = B.lore.position, p = !T.zu && bord && bord.ding ? bord : T.ding.platz, y = p.pos.y, r = p.rx; [[0, 'jam', 1], [0.45, 'metal', 1.4], [0.8, 'jam', 1.1]].forEach(([t, n, rate]) => C.nach(t, () => C.klang(n, [m.x, 0.9, m.z], { vol: 0.8, rate }))); if (wer) B.emil.haltung('zuckt'); return { dauer: s, bild: k => { const a = C.ruhig ? 0 : Math.sin(k * 46) * (1 - k) * (k % 0.4 < 0.28 ? 1 : 0); p.rx = r + a * 0.055; p.pos.y = y + Math.abs(a) * 0.03; }, ende: () => { p.rx = r; p.pos.y = y; } }; };
  // Schloss wechseln: Das alte wandert in Emils Hand, das neue von dort an dieselbe Stelle
  const tr = [0, 1].map(i => { const g = new THREE.Group(); g.position.set(...hand); C.root.add(g); return { g, p: C.platz({ name: 'emilhand' + i, pos: [0, 0, 0], an: g, fleck: 0, aus: () => true }) }; }), reise = (t, d, a, b) => { t.g.position.set(...a); d.setze(t.p, true); return k => t.g.position.set(...hoch(a, b, k, 0.2)); };
  return {
    ruettelt: () => schuettel(1.5, true), ruckt: () => schuettel(1.1, false), klick: () => { C.klang('key', ort()); return 0.6; }, weg: () => { B.emil.haltung('wartet'); B.wegSchau = true; return { dauer: 0.7, ende() {} }; },
    reibt: () => { B.emil.haltung('zuckt'); C.klang('murmur', hand, { vol: 0.6, rate: 1.3 }); const g = B.emil.group, x = g.position.x; return { dauer: 1.6, bild: k => { g.position.x = x + (C.ruhig ? 0 : Math.sin(k * 40) * 0.018); }, ende: () => { g.position.x = x; } }; },
    wachs: x => { B.emil.haltung('wartet'); const z = wachsOrt(x), da = [z[0], z[1] + 0.05, z[2]]; C.klang('wood', hand, { vol: 0.5 }); return { dauer: 2.6, bild(k) { const a = Math.min(1, k / 0.35), c = Math.max(0, (k - 0.55) / 0.45); const p = k < 0.55 ? hoch(hand, da, a) : hoch(da, hand, Math.min(1, c)); zeig('wachs', p, k > 0.6 ? 0.9 * Math.min(1, c * 1.5) : Math.PI * weich(a)); zeig('abdruck', k > 0.6 ? p : null, 0.9 * Math.min(1, c * 1.5)); if (k > 0.4 && !this.d) { this.d = 1; C.klang('stone', da, { vol: 0.7, rate: 0.7 }); } }, ende: () => { C.nach(1.2, () => { zeig('wachs'); zeig('abdruck'); }); } }; },
    nachschluessel: () => { B.emil.haltung('wartet'); C.klang('key', hand, { rate: 1.3 }); const u = C.lokal(T.ueberwurf.ziel.netz.getWorldPosition(C.root.position.clone())).toArray(); return { dauer: 1.8, bild(k) { const a = Math.min(1, k / 0.55); zeig('nach', hoch(hand, [u[0], u[1] - 0.05, u[2] + 0.22], a, 0.45), 0, Math.PI * weich(a)); if (k > 0.75 && !this.d) { this.d = 1; C.klang('key', u, { vol: 1 }); } }, ende: () => zeig('nach') }; },
    tauscht: x => { const n = neu(x.zahl), p = T.schloss ? T.ueberwurf : bord, a = p.ding, da = C.lokal(p.an.localToWorld(p.pos.clone())).toArray(); B.emil.haltung('zuckt'); C.klang('metal', da, { rate: 1.3 }); const w1 = reise(tr[0], a, da, hand); let w2 = null; return { dauer: 2.4, bild(k) { if (k < 0.45) return w1(k / 0.45); if (!w2) { w1(1); a.setze(weg, true); if (n.platz !== p) n.schliesse(p === bord, true); w2 = reise(tr[1], n, hand, da); C.klang('metal', hand); } w2(Math.min(1, (k - 0.45) / 0.5)); }, ende: () => { n.setze(p, true); C.klang('click', da, { rate: 0.8 }); } }; },
    nimmt: () => { if (brief) { brief.setze(weg, true); C.klang('paper', hand); } B.emil.haltung('liest'); return 0.3; }, legt: () => { if (brief) { brief.setze(T.innen, true); C.klang('paper', ort()); } B.emil.haltung('wartet'); return 0.4; },
  };
}
// Eine Fahrt vom Knopf aus: Bis zur letzten Tat gilt im Spielstand der Stand davor
// Sätze einer Fahrt lösen einander sofort ab, statt sich anzustellen: Auch mit „Schneller“ steht immer der da, der zum Bild gehört
export const sagt = (C, wer, text, dauer = 0) => C.toast(wer ? `${wer}: ${text}` : text, { dur: dauer * 1000 });
export const sprecher = (C, mehr) => Object.create(C, { say: { value: (wer, text, dauer) => sagt(C, wer, text, dauer) }, ...mehr });
export async function abfahrt(C, B, liste, danach) { if (B.laeuft) return; C.unterwegs(true); try { await B.spiele(liste); B.wegSchau = false; danach(); } finally { C.unterwegs(false); } }
// Bis eine Bedingung gilt, die Fahrt vorspulen (testSolve)
export async function bis(B, fertig, grenze = 24000) { const t0 = Date.now(); while (!fertig() && Date.now() - t0 < grenze) { if (B.laeuft) B.vor(); await warte(90); } }
