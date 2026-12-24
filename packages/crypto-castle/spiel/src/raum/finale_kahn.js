// Kahn (Finale, Modul a1): Bert sitzt auf der anderen Seite des Beckens. Man sitzt am Tisch (ctx.sitz), belädt mit Klicks die Truhe im Boot, schickt es an Emil vorbei und schließt Berts Antwort auf.
// Gedanke: Bert kann mir nur geheim antworten, wenn ich ihm vorher mein offenes Schloss schicke (öffentlicher Schlüssel). Mein Schlüssel bleibt hier.
// Was unterwegs geschieht, rechnet kahnFahrt() in finale_regeln.js aus. Nach jeder Fahrt steht der Kahn wieder am Steg, und das Schloss vor der Truhe ist ab: Festfahren geht nicht.
import * as THREE from 'three';
import { Kit } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { F } from '../content.js';
import { truhe, schloesser, schluessel, emil } from './bahn.js';
import { kahnFahrt, KAHN_TIPP, MEIN, BERTS, EMILS } from './finale_regeln.js';

const PI = Math.PI, W = MAT.wood, D = MAT.woodDark, I = MAT.iron, WASSER = -0.12, OX = -90.5, OZ = 44.1; // Ursprung des Rätsels, Vorderseite nach Norden (−z)
export const ORT = { x: OX, y: 0, z: OZ, ry: PI, maxDist: 45, radius: 16 };
const L = (x, z) => [OX - x, OZ - z], W0 = 57, WEITE = 277, BOGEN = 5.4 * WEITE * PI / 180, ring = w => L(-97.3 + Math.sin(w * PI / 180) * 5.4, 43 + Math.cos(w * PI / 180) * 5.4), meter = w => (W0 - w) / WEITE * BOGEN;

// Rumpf: spitz an beiden Enden, 2,5 m lang, 1,1 m breit, 8 cm Tiefgang. Ursprung auf der Wasserlinie.
function rumpf() {
  const k = new Kit(), n = 12, LG = 1.25, B = t => Math.max(0.012, 0.54 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.7)), 0.62)) /* nie 0: Flächen ohne Breite haben keine Normale */, sp = t => 0.24 + 0.17 * Math.pow(Math.abs(t), 3), P = (t, q, h) => { const b = B(t) * [0.62, 0.9, 1][h]; return [q * b, [-0.08, 0.06, sp(t)][h] + (h ? 0 : 0.1 * Math.pow(Math.abs(t), 6)), t * LG]; };
  for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n; k.at(0, 0, 0); { const u = B(a) * 0.62, w = B(b) * 0.62; k.face([[-u, 0.022, a * LG], [-w, 0.022, b * LG], [w, 0.022, b * LG], [u, 0.022, a * LG]], [[a, 0], [b, 0], [b, w], [a, u]], W, 0.6); } for (const q of [-1, 1]) for (let h = 0; h < 2; h++) { const f = [P(a, q, h), P(b, q, h), P(b, q, h + 1), P(a, q, h + 1)], v = [[a * LG, h * 0.2], [b * LG, h * 0.2], [b * LG, h * 0.2 + 0.18], [a * LG, h * 0.2 + 0.18]], um = l => (q > 0 ? [l[1], l[0], l[3], l[2]] : l); k.face(um(f), um(v), W, h ? 0.95 : 0.7); const g = f.map(([x, y, z]) => [x * 0.93, y < 0.03 ? 0.022 : y + 0.005, z * 0.975]), z = l => (q > 0 ? l : [l[1], l[0], l[3], l[2]]); k.face(z(g), z(v), W, 0.6); }
    for (const q of [-1, 1]) { const u = P(a, q, 2), w = P(b, q, 2), l = Math.hypot(w[0] - u[0], w[2] - u[2]); if (l > 0.02) k.at((u[0] + w[0]) / 2, (u[1] + w[1]) / 2 + 0.005, (u[2] + w[2]) / 2, -Math.atan2(w[1] - u[1], l), Math.atan2(w[0] - u[0], w[2] - u[2])).box(0.055, 0.035, l + 0.03, D, { seed: i, tint: 1.25 }); } }
  k.at(0, 0, 0); for (let i = 0; i < 5; i++) k.box(0.17, 0.03, 1.5 - Math.abs(i - 2) * 0.16, W, { x: -0.36 + i * 0.18, y: 0.045, seed: i + 3, tint: 1.1 }); for (const r of [-1, 1]) { k.box(0.78, 0.035, 0.3, W, { y: 0.19, z: r * 0.74, seed: r + 7, tint: 1.2 }).box(0.6, 0.14, 0.03, D, { y: 0.11, z: r * 0.62, seed: 4 }).box(0.06, 0.34, 0.06, D, { y: 0.4, z: r * 1.22, topX: 0.02, topZ: 0.02 }); }
  k.at(0, 0.34, -1.22).lathe([[0.03, 0.05], [0.05, 0.06], [0.05, 0.08], [0.03, 0.09]], 8, I, { tint: 1.4 }); return k;
}
const blatt = zeilen => { const c = document.createElement('canvas'); c.width = 420; c.height = 540; const x = c.getContext('2d'); x.fillStyle = '#e9dcb8'; x.fillRect(0, 0, 420, 540); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${i % 2 ? '120,80,30' : '255,250,225'},.05)`; x.beginPath(); x.ellipse(i * 97 % 420, i * 61 % 540, 30 + i % 7 * 9, 16 + i % 5 * 8, i, 0, 7); x.fill(); } x.strokeStyle = 'rgba(90,55,20,.45)'; x.lineWidth = 6; x.strokeRect(5, 5, 410, 530); x.fillStyle = '#2a1607'; x.textAlign = 'center'; for (const [t, px, y, f] of zeilen) { x.font = `${px}px ${f || F.body}`; const m = x.measureText(t).width; if (m > 380) x.font = `${px * 380 / m}px ${f || F.body}`; x.fillText(t, 210, y); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const PLATZ = 0.3, KH = 0.8, warte = ms => new Promise(r => setTimeout(r, ms)); // PLATZ: Mitte des Tischs, KH: seine Höhe
export function kahn(ctx) {
  if (ctx.api.unbenutzt && ctx.api.unbenutzt(ctx.id)) return { wo: null, testSolve: async () => {} }; // ohne die Gruft wartet am Ufer niemand auf Post
  const { E, api } = ctx, asy = api.B ? api.B.w.asy : [1, 2, 3], a3 = asy.includes(3), a2 = asy.includes(2), k = ctx.bau, gy = (x, z) => { const h = E.floorAt(OX - x, OZ - z, 1.2); return Number.isFinite(h) ? h : 0; };
  let phase = 0, siegel = false, fahrt = null; // phase 0: laden, 1: Berts Antwort liegt verschlossen im Kahn, 2: gelesen
  // ---- Tisch am Wasser (Kiste mit Bohlen), daneben der Steg
  for (const x of [-0.98, -0.49, 0, 0.49, 0.98]) k.at(PLATZ + x, 0, 0).box(0.09, KH - 0.08, 0.66, D, { y: (KH - 0.08) / 2, seed: x * 7 }); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) k.at(PLATZ, 0.1 + i * 0.18, q * 0.3).box(2.0, 0.165, 0.035, W, { seed: i + q * 3, tint: 0.95 }); for (const q of [-1, 1]) k.at(PLATZ + q * 1.0, 0.37, 0).box(0.035, 0.7, 0.6, W, { seed: q + 9, tint: 0.85 }); for (let i = 0; i < 4; i++) k.at(PLATZ, KH - 0.025, -0.27 + i * 0.18).box(2.14, 0.05, 0.175, W, { seed: i + 20, tint: 1.15 });
  ctx.collider(PLATZ - 1.08, -0.36, PLATZ + 1.08, 0.36, 0, KH).noTop = true; // Kolk setzt sich sonst zwischen die Schlösser
  const [sx, sz] = ring(W0), tx = sx + 0.7; /* der Steg liegt längsseits neben dem Kahn, mit einer Handbreit Wasser dazwischen */ for (let i = 0; i < 5; i++) k.at(tx, 0.1, -0.42 - i * 0.165).box(0.8, 0.045, 0.15, W, { seed: i + 31, tint: 1.05 }); for (const q of [-1, 1]) { k.at(tx + q * 0.33, 0.03, -0.75).box(0.08, 0.1, 0.8, D, { seed: q }); for (const z of [-0.45, -1.08]) k.at(tx + q * 0.36, -0.25, z).box(0.1, z < -1 && q > 0 ? 1.15 : 0.7, 0.1, D, { y: z < -1 && q > 0 ? 0.2 : 0, seed: z * 4, topX: 0.035, topZ: 0.035 }); } ctx.boden(tx - 0.4, -0.36, tx + 0.4, -1.16, 0.122);
  ctx.collider(tx + 0.31, -1.13, tx + 0.41, -1.03, 0, 0.6);
  // ---- Berts Anleger drüben: Pfosten, Bohlen, Laterne
  const [bx, bz] = L(-92.35, 38.75), by = gy(bx, bz), [ex, ez] = ring(140); for (let i = 0; i < 5; i++) k.at(bx + 0.25 + i * 0.18, by + 0.06, bz - 0.05).box(0.165, 0.045, 0.8, W, { seed: i + 41 }); for (const q of [-1, 1]) k.at(bx + 0.95, -0.15, bz - 0.05 + q * 0.36).box(0.1, 0.9, 0.1, D, { seed: q, topX: 0.035, topZ: 0.035 });
  k.at(bx - 0.35, by, bz).box(0.11, 1.95, 0.11, D, { y: 0.95, seed: 2 }).box(1.16, 0.52, 0.05, W, { y: 1.5, z: -0.075, seed: 6 }).box(1.24, 0.05, 0.09, D, { y: 1.78, z: -0.07, seed: 7 }); ctx.colliderC(bx - 0.35, bz, 0.14, by, by + 2);
  // Bert wartet auf den Bohlen, Gestalt wie Emil, aber in warmem Stoff (wie im Lager, fahrten_fracht.js)
  const bert = emil(ctx, { pos: [bx + 0.52, by + 0.083, bz + 0.02], ry: PI }); bert.group.traverse(o => { const c = o.geometry && o.geometry.attributes.aC; if (!c || o.geometry.userData.warm) return; const a = c.array; for (let i = 0; i < a.length; i += 4) { const r = a[i], g = a[i + 1], b = a[i + 2]; if (b > r) { a[i] = Math.min(255, b * 1.08); a[i + 1] = Math.min(255, g * 0.88); a[i + 2] = r * 0.72; } } c.needsUpdate = true; });
  // ---- Emils Bündel
  const [qx, qz] = L(-100.95, 49.35), qy = gy(qx, qz); k.at(qx, qy, qz, 0, 0.4).box(0.56, 0.36, 0.42, D, { y: 0.17, seed: 8 }).box(0.62, 0.05, 0.48, W, { y: 0.37, seed: 9 }); ctx.collider(qx - 0.32, qz - 0.28, qx + 0.32, qz + 0.28, qy, qy + 0.4);
  // ---- Kahn: eigene Form, das Fahrwerk kommt von der Bahn. Die Truhe steht fest darin
  const sy = [L(-100.05, 49.75)][0], ey = gy(...sy), N = 60;
  const B = ctx.bahn({ name: 'kahn', schienen: false, rund: 0.1, strecke: Array.from({ length: N + 1 }, (_, i) => { const [x, z] = ring(W0 - WEITE * i / N); return [x, WASSER, z]; }), halte: { start: 0, emil: meter(-22), emilR: meter(-22), bert: 'ende' }, geloest: 'start', emil: { pos: [sy[0], ey, sy[1]], ry: -0.39 }, taten: { gleitet, tauscht, bertOeffnet, antwort } });
  B.lore.children.forEach(o => (o.visible = false)); const boot = new THREE.Group(); B.lore.add(boot); const bn = ctx.netz(rumpf(), { an: boot, schatten: true }); bn.name = 'rumpf';
  const nie = () => true, still = (name, pos, mehr) => ctx.platz({ name, pos, fleck: 0, aus: nie, ...mehr }), deck = still('deck', [0, 0.062, 0.02], { ry: PI, an: boot, nimmt: 'truhe' }), bug = still('bug', [0, 0.21, 0.74], { ry: PI, an: boot }); // bug: hier legt Bert das geöffnete Schloss ab
  const T = truhe(ctx, { name: 'truhe', platz: deck, tragbar: false, einschliessen: true, offen: true }); B.truhen.truhe = T; T.sperre = true; T.innen.pos.x = -0.15; // zwei Fächer: links der Brief, rechts das Schloss
  const innen2 = still('truhe:innen2', [0.17, 0.078, 0.02], { an: T.innen.an });

  // ---- Dinge auf dem Tisch
  const tisch = [-0.84, -0.46, -0.1, 0.24, 0.52, 0.86].map((x, i) => ctx.platz({ name: 'kiste' + i, pos: [PLATZ + x, KH + (i > 1 && i < 5 ? 0.012 : 0), -0.08], rx: i > 1 && i < 5 ? -0.42 : 0, fleck: 0, aus: nie })), emilP = still('emilP', [qx - 0.12, qy + 0.395, qz], { ry: 0.4 }), emilP2 = still('emilP2', [qx + 0.14, qy + 0.395, qz], { ry: 0.4 });
  const [m1, m2, b1, e1] = schloesser(ctx, { dinge: [{ name: 'meins1', zahl: MEIN, schild: 'dir', platz: tisch[3] }, { name: 'meins2', zahl: MEIN, schild: 'dir', platz: tisch[4] }, { name: 'berts', zahl: BERTS, schild: 'Bert', platz: tisch[2] }, { name: 'emils', zahl: EMILS, schild: 'Emil', platz: emilP }] });
  const [mk] = schluessel(ctx, { dinge: [{ name: 'key', zahl: MEIN, platz: tisch[5] }] }), meine = [m1, m2];
  // Brief: Papier, Aufschrift (Frage oder Antwort), Wachssiegel
  const bild = blatt([['An Bert', 50, 78, F.title], ['Ich habe die Wappen.', 38, 160], ['Schick mir das letzte', 38, 214], ['Zeichen, aber so, dass', 38, 268], ['nur ich es lesen kann.', 38, 322]]), bild2 = E.docTexture('bert_stern');
  const obj = new THREE.Group(), pk = new Kit(); pk.box(0.235, 0.008, 0.3, MAT.white, { y: 0.004, tint: 0.62 }); const papier = ctx.netz(pk, { an: obj }), auf = new THREE.Mesh(new THREE.PlaneGeometry(0.232, 0.297).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: bild, color: 0xb8ac96, alphaTest: 0.5 }) /* gedämpft, sonst überstrahlt die Laterne das Papier */); auf.position.y = 0.0098; auf.receiveShadow = true; auf.userData.dyn = true; obj.add(auf);
  const wk = new Kit(); wk.lathe([[0.001, 0], [0.034, 0], [0.036, 0.006], [0.026, 0.012], [0.024, 0.009], [0.001, 0.009]], 14, MAT.cloth, { tint: 1.7 }); const wachs = ctx.netz(wk, { an: obj, x: 0.075, y: 0.01, z: 0.11 });
  const brief = ctx.ding({ name: 'brief', obj, platz: tisch[0], art: 'brief', gewicht: 0.05, klang: 'papier' });
  let stempel = null; if (a3) { const sk = new Kit(); sk.lathe([[0.001, 0], [0.036, 0], [0.038, 0.012], [0.03, 0.022], [0.012, 0.03], [0.014, 0.06], [0.024, 0.09], [0.026, 0.11], [0.014, 0.128], [0.001, 0.13]], 14, MAT.gold, { tint: 0.9 }); stempel = ctx.ding({ name: 'stempel', kit: sk, platz: tisch[1], art: 'stempel', gewicht: 0.15, klang: 'metall' }); }
  const zeige = () => { wachs.visible = siegel && !phase; auf.material.map = phase ? bild2 : bild; }; zeige();
  const schild = (text, x, w = 0.36) => { k.at(PLATZ + x, KH, 0.262, 0.32).box(w + 0.02, 0.03, 0.13, D, { y: 0.012, seed: x }); return { text, w, h: 0.115, x: PLATZ + x, y: KH + 0.0275, z: 0.267, rx: 0.32 - PI / 2, fg: '#b8a884', bg: '#2c2118', fein: 2, schrift: 'Georgia, serif', gewicht: 600 }; }; // liegen schräg vorn auf dem Tisch
  ctx.schilder([schild('Dein Brief', -0.84, 0.3), ...(a3 ? [schild('Dein\nPrägestempel', -0.46)] : []), schild(`Berts Schloss ${BERTS}\n${a2 ? 'geprüft von Zera' : 'für Post an ihn'}`, -0.07, 0.38), schild(`Deine Schlösser ${MEIN}\noffen, zum Verteilen`, 0.36, 0.42), schild(`Dein Schlüssel\n${MEIN}`, 0.84, 0.32),
    { text: 'BERT', w: 1.0, h: 0.3, x: bx - 0.35, y: by + 1.59, z: bz - 0.103, ry: PI, fg: '#f4e4b8' }, { text: 'Post nur per Kahn', w: 1.08, h: 0.17, x: bx - 0.35, y: by + 1.36, z: bz - 0.103, ry: PI, fg: '#f4e4b8', schrift: 'Georgia, serif' }]);

  // ---- Beladen mit Klicks. Zurücknehmen geht immer, nur Berts zugeschnapptes Schloss bekommt man nicht wieder auf
  const drin = d => d.platz === T.innen || d.platz === innen2, fertig = () => brief.platz === T.innen && (!a3 || siegel), ruhig = () => !B.laeuft && phase < 2 && ![brief, mk, b1, m1, m2].some(d => d.flug && !d.flug.liegt);
  const melden = () => { const b = fertig(); ctx.melde('brief', b || phase > 0); ctx.melde('dazu', (b && !!innen2.ding) || phase > 0); ctx.melde('zurueck', phase > 0); }, wandel = () => { zeige(); melden(); ctx.merke(); };
  function siegeln() { if (siegel || !ruhig()) return; siegel = true; ctx.klang('seal', null, { vol: 0.9 }); ctx.toast('Dein Siegel sitzt. Bert kann es mit deinem öffentlichen Schlüssel prüfen.'); wandel(); }
  function ab(leise) { const s = T.schloss; if (s) { s.schliesse(true, true); s.nachHause(leise); } T.deckel(true, leise); } // Schloss herunter, Truhe auf
  function vonVorn() { ab(); if (innen2.ding) innen2.ding.nachHause(); wandel(); }
  function lege(d) {
    if (!ruhig()) return; if (phase === 1) return d === mk ? oeffne() : undefined;
    if (d === stempel) return siegeln(); if (d === T.schloss) return d === b1 ? ctx.say('Kolk', 'Das ist zu. Aufschließen kann es nur Bert.') : (ab(), wandel()); if (T.schloss) return;
    if (d === brief) { if (d.platz === T.innen) d.nachHause(); else { d.setze(T.innen); if (!fertig()) ctx.toast('Der Brief liegt in der Truhe. Es fehlt noch dein Siegel.'); } } else if (drin(d)) d.nachHause();
    else if (!fertig()) return ctx.toast(a3 && !siegel ? 'Siegle zuerst den Brief und leg ihn in die Truhe.' : 'Leg zuerst den Brief in die Truhe.');
    else if (!innen2.ding) { if (d === b1) return ctx.toast('Berts Schloss gehört Bert. Womit könnte er dir antworten?'); d.setze(innen2); }
    else if (d === mk) return ctx.toast('In der Truhe liegt schon etwas für Berts Antwort.'); else haenge(d);
    wandel();
  }
  function haenge(d) { T.deckel(false); d.setze(T.ueberwurf); }
  const frei207 = () => meine.find(d => d.platz === d.heim), WORT = new Map([[brief, ['Brief in die Truhe legen', 'Brief herausnehmen']], [stempel, ['Brief siegeln']], [mk, [`Schlüssel ${MEIN} dazulegen`, `Schlüssel ${MEIN} zurücknehmen`]], ...[...meine, b1].map(d => [d, [`Schloss ${d.daten.zahl} dazulegen`, `Schloss ${d.daten.zahl} zurücknehmen`, `Schloss ${d.daten.zahl} vor die Truhe hängen`]])]);
  const wort = d => { if (phase === 1) return d === mk ? 'Berts Antwort aufschließen' : null; if (d === stempel) return siegel ? null : WORT.get(d)[0]; if (d === T.schloss) return d === b1 ? 'Berts Schloss ist zu' : 'Schloss abnehmen'; if (T.schloss) return null; return WORT.get(d)[drin(d) ? 1 : innen2.ding && d.art === 'schnapp' ? 2 : 0]; };
  const folgen = [brief, stempel, mk, m1, m2, b1].filter(Boolean).map(d => griffig(ctx, d, d === brief ? [0.26, 0.06, 0.32] : d === stempel ? [0.14, 0.18, 0.14] : d === mk ? [0.24, 0.1, 0.28] : [0.2, 0.26, 0.16], () => (ruhig() ? wort(d) : null), () => lege(d)));
  ctx.kasten([0.8, 0.66, 0.6], [0, 0.33, 0], { label: () => (!ruhig() || T.schloss && phase !== 1 ? null : phase === 1 ? 'Berts Antwort aufschließen' : !fertig() ? 'Brief in die Truhe legen' : null), use: () => (phase === 1 ? oeffne() : brief.platz !== T.innen && lege(brief)), umriss: () => T.ding.obj.children }, { an: T.ding.obj }); ctx.nenne('truhe', () => T.ding.obj);

  // ---- Fahrt
  async function los() {
    if (!ruhig() || phase) return; if (T.offen && !T.schloss) T.deckel(false);
    const m = meine.find(drin), r = kahnFahrt({ a3, truhe: true, schloss: T.zu ? T.schloss.daten.zahl : null, brief: 'truhe', meins: m ? 'truhe' : null, schluessel: drin(mk) ? 'truhe' : null, siegel });
    if (r.fehler) { if (r.kolk) ctx.klang('caw'); vonVorn(); ctx.nach(0.5, () => ctx.pruefung({ ok: false, msg: 'Dein Schlüssel bleibt hier. Immer.', sig: 'schluessel' })); /* erst nach dem Abräumen, der Schrittwechsel löscht Meldungen */ return; }
    fahrt = { ...r, m, alt: null }; ctx.unterwegs(true); try { await B.spiele(r.liste); angekommen(); } finally { ctx.unterwegs(false); } wandel();
  }
  function gleitet(x) { const a = B.ort, b = x.nach === 'bert' ? BOGEN : x.nach === 'start' ? 0 : meter(-22), d = Math.abs(b - a); let pl = 0; if (d < 0.02) return 0; return { dauer: d / 2.5 + 0.9, bild(q) { const e = q * q * (3 - 2 * q); B.stelle(a + (b - a) * e); const n = Math.floor(e * d / 2.6); if (n > pl || !q) { pl = n; ctx.klang('splash', [B.lore.position.x, 0, B.lore.position.z], { vol: 0.22, rate: 0.8 + 0.15 * (n % 3) }); } }, ende() { B.stelle(b); ctx.klang('wood', [B.lore.position.x, 0.2, B.lore.position.z], { vol: 0.4, rate: 0.8 }); } }; }
  const stufen = (dauer, l) => { let i = 0; return { dauer, bild(q) { while (i < l.length && q >= l[i][0]) l[i++][1](); } }; };
  function tauscht() { const d = fahrt.m; return stufen(1.8, [[0.1, () => { if (!d) return; fahrt.alt = [d, d.platz]; d.setze(emilP2); }], [0.55, () => fahrt.alt && e1.setze(fahrt.alt[1])]]); }
  function bertOeffnet() { return stufen(1.5, [[0.05, () => T.schliesse(true)], [0.4, () => T.schloss && T.schloss.setze(bug)], [0.75, () => { T.deckel(true); bert.haltung('liest'); }]]); }
  function antwort() { const s = fahrt.m; return stufen(2.6, [[0.1, () => { phase = 1; bert.haltung('wartet'); zeige(); ctx.klang('paper', [ex, 0.4, ez]); }], [0.35, () => T.deckel(false)], [0.65, () => s.setze(T.ueberwurf)]]); }
  function angekommen() {
    bert.haltung('wartet'); const f = fahrt; fahrt = null; if (!f) return; if (f.alt) { const [d, p] = f.alt; e1.setze(emilP, true); d.setze(p, true); } // Emil gibt zurück, was er vertauscht hat
    if (bug.ding) bug.ding.nachHause(); if (f.ok) { ctx.say('Kolk', `Schloss ${MEIN}. Dein Schlüssel hat die ganze Zeit hier gewartet.`); ctx.klang('bell', [sx, 1, sz], { vol: 0.5 }); return; }
    ab(); ctx.pruefung({ ok: false, msg: KAHN_TIPP[f.grund], sig: f.grund });
  }
  const lies = () => api.showDoc('bert_stern');
  async function oeffne() { if (phase !== 1 || !ruhig()) return; phase = 2; ctx.klang('key', [sx, 0.6, sz]); await warte(350); const s = T.schloss; T.schliesse(true); await warte(500); if (s) s.setze(tisch[3]); await warte(250); T.deckel(true); await warte(700); ctx.klang('chime', [sx, 0.6, sz]); ctx.pruefung({ ok: true }); await warte(900); lies(); }
  ctx.kasten([0.36, 0.36, 0.5], [-0.15, 0.25, 0.02], { immer: true, label: () => (phase === 2 && ctx.zustand === 'geloest' ? 'Berts Antwort lesen' : null), use: lies, umriss: () => [papier] }, { an: T.innen.an });

  // ---- Sitz am Tisch. Während der Fahrt folgt der Blick dem Kahn: Stützstellen [Meter, Auge, Blickpunkt]
  const O = (x, y, z) => { const [a, b] = L(x, z); return [a, y, b]; }, STELLEN = [[0, [0.82, 1.92, 1.34], [0.82, 0.42, -0.7]], [meter(22), O(-94.3, 2.5, 44.9), O(-96.6, 0.3, 48.4)], [meter(-22), O(-97.9, 2.0, 46.9), O(-99.9, 0.75, 49.4)], [meter(-90), O(-98.9, 2.6, 41.6), O(-102.4, 0.4, 42.2)], [meter(-170), O(-97.3, 2.5, 40.6), O(-97.6, 0.4, 37.4)], [BOGEN, O(-94.9, 2.0, 41.2), O(-93, 0.75, 38.6)]], NAH = [[1.95, 1.62, -0.45], [2.22, 0.42, -1.86]];
  const auge = [...STELLEN[0][1]], blick = [...STELLEN[0][2]], mix = (a, b, q) => a.map((v, i) => v + (b[i] - v) * q);
  function schau(dt) { let a = STELLEN[0][1], b = STELLEN[0][2]; if (B.laeuft) { const s = B.ort; let i = 1; while (i < STELLEN.length - 1 && s > STELLEN[i][0]) i++; const u = STELLEN[i - 1], v = STELLEN[i], q0 = Math.max(0, Math.min(1, (s - u[0]) / (v[0] - u[0]))), q = ctx.ruhig ? Math.round(q0) : q0 * q0 * (3 - 2 * q0); a = mix(u[1], v[1], q); b = mix(u[2], v[2], q); } else if (phase) [a, b] = NAH; const f = ctx.ruhig ? 1 : 1 - Math.exp(-dt * 4); for (let i = 0; i < 3; i++) { auge[i] += (a[i] - auge[i]) * f; blick[i] += (b[i] - blick[i]) * f; } }
  const knopf = (text, tu, haupt) => ({ text, tu, haupt });
  function knoepfe() {
    if (B.laeuft) return [knopf('Schneller', () => B.vor(), true)]; if (phase === 2) return []; if (phase) return [knopf(`Mit Schlüssel ${MEIN} aufschließen`, oeffne, true)];
    if (!fertig()) return [...(a3 && !siegel ? [knopf('Brief siegeln', siegeln)] : []), ...(brief.platz !== T.innen ? [knopf('Brief in die Truhe legen', () => lege(brief))] : [])];
    if (!innen2.ding) return [knopf(`Offenes Schloss ${MEIN} dazulegen`, () => lege(m1)), knopf(`Schlüssel ${MEIN} dazulegen`, () => lege(mk))]; // beide gleich, das ist die Entscheidung
    return T.schloss ? [knopf('Von vorn', vonVorn), knopf('Losschicken', los, true)] : [knopf(`Schloss ${MEIN}`, () => lege(frei207())), knopf(`Schloss ${BERTS}`, () => lege(b1)), knopf('Ohne Schloss losschicken', los)];
  }
  const sitz = ctx.sitz({ name: 'tisch', titel: 'Berts Kahn', klick: [[2.3, 1.1, 0.9], [PLATZ, 0.6, 0]], label: 'An den Tisch am Wasser setzen', kamera: auge, blick, huelle: false, fov: 50, frage: () => (B.laeuft ? { text: 'Der Kahn ist unterwegs.', format: 'Schau zu, was Emil sieht und was Bert tun kann.' } : null), knoepfe, nachher: 1.2 });
  melden();

  let zeit = 0, geholt = false;
  return { v: 6, wo: 'Am Becken wartet noch ein Kahn auf Post.', solveDelay: 1.4, sitz,
    save: () => ({ phase: Math.min(phase, 1), siegel }), load(d) { phase = d.phase || 0; siegel = !!d.siegel; wandel(); }, zurueck() { phase = 0; siegel = false; for (const s of [m1, m2, b1, e1]) s.schliesse(true, true); T.deckel(true, true); wandel(); },
    setSolved(still) { phase = 2; siegel = true; zeige(); if (T.schloss) { T.schliesse(true); T.schloss.setze(tisch[3], true); } for (const d of [...meine, b1, mk]) if (d.platz !== d.heim) d.nachHause(true); brief.setze(T.innen, true); T.deckel(true, still); if (!B.laeuft) B.stelle('start'); },
    setUnbenutzt() { auf.visible = false; brief.obj.visible = false; },
    update(dt) { if (!geholt) { geholt = true; heimholen([brief, stempel, mk, m1, m2, b1, e1]); } zeit += dt; const r = ctx.ruhig ? 0.2 : 1, f = B.laeuft ? 1.6 : 1; boot.position.y = Math.sin(zeit * 1.1) * 0.008 * r * f; boot.rotation.z = Math.sin(zeit * 0.83) * 0.012 * r * f; boot.rotation.x = Math.sin(zeit * 0.61 + 1) * 0.007 * r * f; const p = ctx.lokal(B.laeuft ? B.lore.getWorldPosition(new THREE.Vector3()) : ctx.camera.position); B.emil.schau([p.x, p.z]); bert.schau([p.x, p.z]); bert.update(dt); if (sitz.offen) schau(dt); for (const g of folgen) g(); },
    // Einen Teilschritt vormachen, was schon liegt, bleibt liegen
    async vormachen(teil) {
      const still = async () => { await warte(150); for (let i = 0; i < 80 && !ruhig(); i++) await warte(100); }; await still(); if (phase === 1) return teil === 'lesen' && oeffne(); if (phase) return;
      siegel = a3; if (brief.platz !== T.innen) brief.setze(T.innen); wandel(); await still(); if (teil === 'brief') return;
      if (innen2.ding !== m1 && innen2.ding !== m2) { if (T.schloss || innen2.ding) { vonVorn(); await still(); } frei207().setze(innen2); wandel(); await still(); } if (teil === 'antwort') return;
      if (T.schloss !== b1) { if (T.schloss) { ab(); await still(); } haenge(b1); await still(); } await los();
    },
    async testSolve() { await this.vormachen('los'); await warte(200); await this.vormachen('lesen'); } };
}
// Früher wurden diese Dinge getragen. Aus alten Spielständen kommen sie so aus Hand und Tasche zurück
export const heimholen = L => { for (const d of L) if (d && d.wo !== 'platz') d.nachHause(true); };
// Ein Ding anklicken statt tragen: Die Klickfläche folgt ihm, der Umriss zeigt seine echte Form
export function griffig(ctx, d, [b, h, t], label, use) {
  d.sperre = true; const inv = ctx.root.matrixWorld.clone().invert(), geist = () => { const g = (d.platz ? d.platz.ziel.daten.umriss() : [])[0]; if (g) g.matrix.copy(g.matrixWorld); return g; };
  const n = ctx.kasten([b, h, t], [0, 0, 0], { label, use, umriss: () => [geist()].filter(Boolean) }).netz; n.geometry.translate(0, h / 2, 0); n.matrixAutoUpdate = false; ctx.nenne(d.name, () => geist() || n);
  return () => { n.matrix.multiplyMatrices(inv, d.lage); n.matrixWorldNeedsUpdate = true; };
}
