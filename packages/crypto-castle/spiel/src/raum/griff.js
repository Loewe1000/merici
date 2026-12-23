// Griffe: Winden, Räder, Regale. E packt an, die Figur steht dabei (oder läuft mit), W/S oder A/D oder das Mausrad bewegt Raste für Raste, E, Q oder die andere Richtung lässt los.
//
// Beim Bedienen wird der Zeiger frei, unten stehen die Knöpfe G.knoepfe(): „◀ …“, „… ▶“, „Loslassen“ (Beschriftung: o.knoepfe = ['nach links', 'nach rechts']). Im Sitz bleibt die Figur stehen: anklicken wählt den Griff, Ziehen oder Rad bewegt ihn, dieselben Knöpfe stehen unten.
//
// ctx.griff({ name, form | stelle, pos, ry, … }) → Griff
//   form      fertige Grundform: 'winde' (Kurbel auf zwei Böcken), 'rad' (mannshohes Rad, stehend), 'goepel' (Drehkreuz, die Figur läuft im Kreis mit), 'regal' (Rollregal, fährt seitwärts)
//   stelle(v) statt form (oder zusätzlich): eigenes Bild einstellen. v = Stand in Rasten, gleitend, mit Nachschwingen. Bei eigener Form dazu hit [b, h, t], hitPos, an, umriss.
//   min, max, wert     Bereich in Rasten (ohne min/max endlos), Anfangsstand · teilung: Rasten je Umdrehung (Winde 8, Rad 24, Göpel 16) oder Meter je Raste (Regal 0,2)
//   achse     'ws' (Winde, Rad: W/S), 'ad' (Göpel, Regal: A/D) · sinn: −1 kehrt die Richtung um · tempo: Rasten je Sekunde bei gehaltener Taste (4)
//   steh      [x, z] oder Funktion(v) → [x, z]: wo die Figur steht · mitdrehen: true dreht den Blick mit (beim Göpel von selbst)
//   gewicht   0 … 1: Trägheit, Nachschwingen und Klang · klang: 'ratchet' · label: „Winde anpacken“ · hinweis: Text zwischen den Knöpfen (Funktion(griff) oder Text)
//   darf(neu, alt) → false hält an (Regal stößt an) · onRaste(n, richtung) bei jeder Raste · onLos(n) beim Loslassen · fest(): true = nicht anpackbar
//   Angepackt wird nur, wenn der Standplatz von hier aus zu Fuß erreichbar ist (P.erreichbar), sonst: „Geh auf die andere Seite.“ Beim Mitgehen gilt die Kollision, wer hängen bleibt, lässt los.
//   Tasten, die beim Anpacken schon gedrückt sind, zählen erst nach dem Loslassen. Mausrad: ein Klick = eine Raste. Trackpad: WISCH Pixel = eine Raste, ein kurzer Stups auch.
//   Griff: { wert (Raste, ganze Zahl), v (Bild), setze(n, still), sperre, greife(), dreh (bewegtes Netz), aktiv }
import * as THREE from 'three';
import { Kit } from '../gfx/materials.js';
import { MAT } from '../engine.js';

const WISCH = 110, TAU = Math.PI * 2, VOR = { KeyW: 1, ArrowUp: 1, KeyS: -1, ArrowDown: -1 }, QUER = { KeyD: 1, ArrowRight: 1, KeyA: -1, ArrowLeft: -1 };

export function createGriffe(R) {
  const { host } = R, { camera, player: P, audio } = host, ruhig = R.ruhig, alle = new Set(), auf = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const NAMEN = { winde: ['herunter', 'hinauf'], rad: ['zurück', 'weiter'], goepel: ['zurück', 'weiter'], regal: ['nach links', 'nach rechts'] };
  const G = { alle, aktiv: null, wahl: null, nachlauf: 0,
    waehle(g) { G.wahl = g; },
    knoepfe() { const g = G.aktiv || G.wahl; if (!g) return null; const [a, b] = g.o.knoepfe || NAMEN[g.form] || ['zurück', 'weiter'], zu = r => { const n = g.wert + r * g.sinn; return n < g.min || n > g.max ? 'Weiter geht es hier nicht.' : false; }; const T = g.achse === 'ad' ? 'AD' : 'SW'; return [{ text: '◀ ' + a, taste: T[0], aus: zu(-1), tu: () => schritt(g, -1), halten: true }, ...stand(g), { text: b + ' ▶', taste: T[1], aus: zu(1), tu: () => schritt(g, 1), halten: true }, { text: 'Loslassen', haupt: true, taste: 'E', tu: () => (G.aktiv ? G.lass() : (G.wahl = null)) }]; },
    radImSitz(dy, h) { const g = (h && h.it.griff) || G.wahl; if (!g || !dy) return false; schritt(g, dy < 0 ? 1 : -1); return true; }, vergiss(it) { for (const g of alle) if (g.it === it) alle.delete(g); } };
  const stand = g => { const h = typeof g.o.hinweis === 'function' ? g.o.hinweis(g) : g.o.hinweis; return h ? [{ info: h.replace(/<[^>]+>/g, '').replace(/:$/, '') }] : []; };
  G.lass = nachlauf => { const g = G.aktiv; if (!g) return; G.aktiv = null; if (nachlauf === true) G.nachlauf = 5; // Das Rätsel lässt selbst los: Wer die Taste noch hält, soll nicht losrennen, sondern stehen bleiben (höchstens 5 s)
    g.aktiv = false; g.F.los && g.F.los(); P.lass(); P.zugY = 0; host.griff && host.griff(null); g.C.klang('unfocus', null, { vol: 0.5 }); g.o.onLos && g.o.onLos(g.wert); g.C.merke(); };
  G.key = (e, tasten) => {
    const g = G.aktiv, c = e.code, an = g.achse === 'ad' ? QUER : VOR, ab = g.achse === 'ad' ? VOR : QUER;
    if (c === 'KeyE' || c === 'KeyQ' || c === 'Space') { if (!e.repeat) G.lass(); return true; }
    if (an[c]) { if (!e.repeat) { tasten[c] = true; g.alt.delete(c); g.warte = 0.26; schritt(g, an[c]); } return true; }
    if (ab[c]) { if (!e.repeat) { G.lass(); } return false; } // weggehen lässt los, die Taste gilt schon fürs Laufen
    return false;
  };
  // Mausrad: einzelne kräftige Klicks zählen sofort. Ein Trackpad schickt viele kleine Werte mit Nachlauf, die werden aufsummiert.
  const rad = { t: 0, sum: 0, n: 0 }, dreh = dy => { rad.n++; if (G.aktiv) schritt(G.aktiv, dy < 0 ? 1 : -1); };
  G.wheel = (dy, modus = 0) => {
    if (!dy) return true; if (modus) dy *= modus === 1 ? 36 : 400; const t = performance.now(), pause = t - rad.t; rad.t = t; if (pause > 200 || Math.sign(dy) !== Math.sign(rad.sum || dy)) { rad.sum = 0; rad.n = 0; }
    if (pause > 40 && Math.abs(dy) >= 50) { rad.sum = 0; dreh(dy); return true; } if (rad.n && Math.abs(dy) < 5) return true; // Nachlauf
    rad.sum += dy; if (Math.abs(rad.sum) >= WISCH) { rad.sum = 0; dreh(dy); } return true;
  };
  const stups = () => { if (!rad.sum || performance.now() - rad.t < 140) return; const s = rad.sum; rad.sum = 0; if (!rad.n && Math.abs(s) >= 3) dreh(s); }; // Wisch zu Ende, ohne dass eine Raste fiel: eine gibt es immer
  function schritt(g, r) {
    const n = g.wert + r * g.sinn, o = g.o; if (n < g.min || n > g.max || (o.darf && o.darf(n, g.wert) === false)) { g.tempo += r * g.sinn * (ruhig ? 0.5 : 3.2); if (!(g.stoss > 0)) { g.stoss = 0.3; g.C.klang(g.form === 'regal' ? 'wood' : 'metal', g.hoerPos(), { vol: 0.5, rate: 0.7 }); } return false; }
    g.wert = n; o.onRaste && o.onRaste(n, Math.sign(r * g.sinn)); g.C.merke(); return true;
  }

  G.griff = (C, it, o) => {
    const form = o.form, F = form ? FORMEN[form](C, o) : {}, pos = o.pos || [0, 0, 0], ry = o.ry || 0, cs = Math.cos(ry), sn = Math.sin(ry), nachRaum = ([x, z]) => [pos[0] + x * cs + z * sn, pos[2] - x * sn + z * cs];
    const w = o.gewicht ?? F.gewicht ?? 0.5, g = { o, C, it, form, F, name: o.name || 'griff', wert: o.wert ?? 0, v: o.wert ?? 0, tempo: 0, min: o.min ?? -Infinity, max: o.max ?? Infinity, achse: o.achse || F.achse || 'ws', sinn: o.sinn || 1, warte: 0, stoss: 0, sperre: false, aktiv: false, alt: new Set(), dreh: F.dreh || null };
    const steh = v => { const s = o.steh; if (Array.isArray(s)) return s; if (s) return s(v); return F.steh ? nachRaum(F.steh(v, g.naehe)) : nachRaum([0, 0.9]); }, stelle = v => { F.stelle && F.stelle(v); o.stelle && o.stelle(v); }; g.steh = steh;
    g.hoerPos = () => { const s = steh(g.v); return [s[0], pos[1] + 1, s[1]]; };
    g.greife = () => { if (G.aktiv || g.sperre || it.zustand !== 'aktiv') return false; if (R.sitz.offen) { G.wahl = g; audio.play('tick'); return true; } if (!R.tragen.handFrei(it)) { host.toast('Du brauchst beide Hände. Lege zuerst das große Stück ab.'); audio.play('tick'); return false; }
      const l = C.lokal(new THREE.Vector3(P.x, P.y, P.z)), dx = l.x - pos[0], dz = l.z - pos[2]; F.greife && F.greife(dx * cs - dz * sn, dx * sn + dz * cs, g.v);
      const da = (F.naehen || [undefined]).some(q => { g.naehe = q; const s = steh(g.v), w = C.welt([s[0], 0, s[1]]); return P.erreichbar(w.x, w.z); }); if (!da) { F.los && F.los(); host.toast('Von hier kommst du nicht heran. Geh auf die andere Seite.'); audio.play('tick'); return false; }
      rad.sum = 0; g.alt = new Set(Object.keys(R.tasten)); G.aktiv = g; g.aktiv = true; host.griff && host.griff(g); g.t = 0; g.vb = g.v; C.klang(form === 'regal' ? 'wood' : 'metal', g.hoerPos(), { vol: 0.35, rate: 1.2 }); return true; };
    g.setze = (n, still) => { const a = g.wert; g.wert = Math.min(g.max, Math.max(g.min, n)); if (still) { g.v = g.wert; g.tempo = 0; stelle(g.v); g.raste = Math.round(g.v); } if (a !== g.wert) { o.onRaste && o.onRaste(g.wert, Math.sign(g.wert - a)); C.merke(); } }; g.schritt = r => schritt(g, r); g.raste = Math.round(g.v);
    g.update = dt => { // Feder zur Raste: schwer = langsam und mit mehr Nachschwingen
      g.stoss -= dt; const d = g.wert - g.v; if (Math.abs(d) < 0.0015 && Math.abs(g.tempo) < 0.01) { if (g.v !== g.wert) { g.v = g.wert; g.tempo = 0; stelle(g.v); } return; }
      const om = 19 - 9 * w, z = ruhig ? 1 : 0.62 - 0.2 * w, n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n; for (let i = 0; i < n; i++) { g.tempo += ((g.wert - g.v) * om * om - 2 * z * om * g.tempo) * h; g.v += g.tempo * h; }
      const r = Math.round(g.v); if (r !== g.raste) { g.raste = r; C.klang(o.klang || F.klang || 'ratchet', g.hoerPos(), { vol: 0.45 + 0.4 * w, rate: 1.2 - 0.45 * w }); } stelle(g.v); };
    const treff = { label: () => (g.sperre || (o.fest && o.fest()) ? null : o.label || F.label || 'Anpacken'), use: () => g.greife(), teil: o.teil, zieh: { an: () => { G.wahl = g; g.zug = 0; }, zieht: (dx, dy) => { g.zug += g.achse === 'ad' || Math.abs(dx) > Math.abs(dy) ? dx : -dy; while (Math.abs(g.zug) > 26) { const r = Math.sign(g.zug); g.zug -= r * 26; schritt(g, r); } } } }, hit = o.hit || F.hit; if (hit) { const [hx, hz] = nachRaum([(o.hitPos || F.hitPos || [0, 1, 0])[0], (o.hitPos || F.hitPos || [0, 1, 0])[2]]); g.ziel = C.kasten(hit, o.hitPos ? o.hitPos : [hx, pos[1] + (F.hitPos || [0, 1, 0])[1], hz], treff, { an: o.an || F.an || C.root, ry: o.an || F.an ? 0 : ry, umriss: o.umriss || F.dreh }); g.ziel.daten.griff = g; if (F.an && !o.hitPos) g.ziel.netz.position.set(...F.hitPos); }
    C.teil('griff:' + g.name, { save: () => g.wert, load: v => g.setze(v, true) }); stelle(g.v); alle.add(g); return g;
  };

  G.update = (dt, t, tasten) => {
    if (G.nachlauf > 0) G.nachlauf = Object.keys({ ...VOR, ...QUER }).some(c => tasten[c]) ? Math.max(0, G.nachlauf - dt) : 0;
    for (const g of alle) if (g.it.nah) g.update(dt); const g = G.aktiv; if (!g) return; g.t += dt;
    if (g.it.zustand !== 'aktiv' || g.sperre || P.stun > 0) return G.lass();
    const an = g.achse === 'ad' ? QUER : VOR; let r = 0; for (const c of g.alt) if (!tasten[c]) g.alt.delete(c); for (const c in an) if (tasten[c] && !g.alt.has(c)) r = an[c]; stups(); if (G.aktiv !== g) return; if (r) { if ((g.warte -= dt) <= 0) { g.warte = 1 / (g.o.tempo || 4); schritt(g, r); } }
    const s = g.steh(g.v), p = g.C.welt([s[0], 0, s[1]]); if (Math.hypot(P.x - p.x, P.z - p.z) > (g.t < 1.6 ? 4 : 1.8)) return G.lass(); P.fuehre(p.x, p.z, g.t < 0.6 ? 2.6 : 5); if (P.fuehrung.haengt > 0.6) { host.toast('Hier kommst du nicht weiter.'); return G.lass(); }
    if (g.t < 0.5 && g.F.blick) { const y = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ').y, z = g.F.blick(g.v) + (g.o.ry || 0) + g.C.root.rotation.y, d = Math.atan2(Math.sin(z - y), Math.cos(z - y)); camera.quaternion.premultiply(q.setFromAxisAngle(auf, d * Math.min(1, dt * 9))); } // beim Anpacken einmal in Laufrichtung wenden, danach ist der Blick frei
    if (g.o.mitdrehen ?? g.form === 'goepel') { const a = -(g.v - g.vb) * TAU / (g.o.teilung || 16); if (Math.abs(a) > 1e-5) { camera.quaternion.premultiply(q.setFromAxisAngle(auf, a)); } } g.vb = g.v;
    P.zugY = ruhig ? 0 : THREE.MathUtils.clamp(-Math.abs(g.tempo) * 0.006 * (0.4 + (g.o.gewicht ?? 0.5)), -0.06, 0);
  };
  return G;
}

// ---------------------------------------------------------------- Grundformen. Stehendes kommt in ctx.bau (kein Zeichenaufruf), Bewegtes ist ein Netz.
const W = MAT.wood, D = MAT.woodDark, I = MAT.iron, S = MAT.merlon, B = MAT.gold;
export const seil = surfSeil(); function surfSeil() { const m = MAT.hay.clone(); m.color.set(0x8a7448); return m; }
export const FORMEN = {
  // Seilwinde: Trommel quer zwischen zwei Böcken, Kurbel rechts. b = Breite der Trommel
  winde(C, { pos: [x, y, z] = [0, 0, 0], ry = 0, teilung = 8, b = 0.7 }) {
    const k = C.bau, h = 0.92, s = b / 2 + 0.09; k.at(x, y, z, 0, ry); for (const q of [-1, 1]) { k.at(x, y, z, 0, ry); const m = k.m.clone(); for (const r of [-1, 1]) { k.m.copy(m).multiply(new THREE.Matrix4().makeRotationX(r * 0.3).setPosition(q * s, h / 2, -r * -0.14 * -1)); k.nm.setFromMatrix4(k.m); k.box(0.1, h + 0.16, 0.09, D, { seed: q + r * 2, y: 0.02 }); } k.at(x, y, z, 0, ry); k.box(0.13, 0.1, 0.86, D, { x: q * s, y: 0.05, seed: q }).box(0.13, 0.16, 0.2, I, { x: q * s, y: h, topZ: 0.06 }).box(0.11, 0.06, 0.34, D, { x: q * s, y: 0.4, seed: q + 3 }); } k.box(b + 0.2, 0.08, 0.1, D, { y: 0.1, seed: 7 });
    const t = new Kit(), quer = () => t.at(0, 0, 0, 0, 0, -Math.PI / 2); quer().lathe([[0.001, -b / 2 - 0.2], [0.03, -b / 2 - 0.2], [0.03, -b / 2], [0.12, -b / 2], [0.12, b / 2], [0.03, b / 2], [0.03, b / 2 + 0.36], [0.001, b / 2 + 0.36]], 12, W, { ring: true }); for (let i = 0; i < 9; i++) quer().lathe([[0.12, -0.034], [0.148, -0.017], [0.148, 0.017], [0.12, 0.034]].map(([r, a]) => [r, a + (i - 4) * 0.063]), 12, seil, { ring: true, tint: i % 2 ? 1 : 0.86 }); for (const q of [-1, 1]) quer().lathe([[0.12, -0.02], [0.19, -0.02], [0.19, 0.02], [0.12, 0.02]].map(([r, a]) => [r, a + q * (b / 2 - 0.02)]), 14, D, { ring: true, weich: false });
    const kx = b / 2 + 0.33; t.at(kx, 0, 0).box(0.035, 0.42, 0.06, I, { y: 0.17, topZ: 0.022 }); t.at(kx + 0.1, 0.35, 0, 0, 0, -Math.PI / 2).lathe([[0.001, -0.12], [0.022, -0.12], [0.034, 0], [0.026, 0.12], [0.001, 0.13]], 9, W); for (let i = 0; i < 8; i++) t.at(-b / 2 - 0.13, 0, 0, i / 8 * TAU).box(0.03, 0.05, 0.045, I, { y: 0.105, topZ: 0.008, tint: 1.4 }); quer().lathe([[0.03, -0.015], [0.09, -0.015], [0.09, 0.015], [0.03, 0.015]].map(([r, a]) => [r, a - b / 2 - 0.13]), 12, I, { ring: true, weich: false });
    const g = new THREE.Group(); g.position.set(x, y + h, z); g.rotation.set(0, ry, 0, 'YXZ'); C.root.add(g); const m = C.netz(t, { an: g }); C.collider(-s - 0.1, -0.42, s + 0.1, 0.42, y, y + 1.1, { x, z, ry });
    return { dreh: m, stelle: v => { m.rotation.x = v / teilung * TAU; }, steh: () => [0.12, 0.92], hit: [b + 0.75, 0.9, 0.7], hitPos: [0.08, 0.85, 0], label: 'Winde anpacken', gewicht: 0.45, achse: 'ws' };
  },
  // Mannshohes Rad vor einem Bock, Achse zeigt zur Figur. Sie geht beim Drehen zwei Schritte mit.
  rad(C, { pos: [x, y, z] = [0, 0, 0], ry = 0, teilung = 24, r = 1.0 }) {
    const k = C.bau, h = r + 0.32; for (const q of [-1, 1]) { k.at(x, y, z, 0, ry); const m = k.m.clone(); k.m.multiply(new THREE.Matrix4().makeRotationZ(q * 0.28).setPosition(q * 0.26, h / 2, -0.24)); k.nm.setFromMatrix4(k.m); k.box(0.16, h + 0.12, 0.16, D, { seed: q }); k.m.copy(m); k.nm.setFromMatrix4(m); } k.at(x, y, z, 0, ry).box(1.2, 0.12, 0.5, D, { y: 0.06, z: -0.24, seed: 5 }).box(0.42, 0.3, 0.2, D, { y: h, z: -0.24, seed: 2 }).box(0.7, 0.12, 0.14, D, { y: h * 0.45, z: -0.24, seed: 8 });
    const t = new Kit(), n = 8, flach = () => t.at(0, 0, 0, Math.PI / 2); flach().lathe([[r - 0.1, -0.045], [r, -0.045], [r, 0.045], [r - 0.1, 0.045], [r - 0.1, -0.045]], 32, W, { ring: true }); flach().lathe([[r - 0.006, -0.052], [r + 0.012, -0.052], [r + 0.012, 0.052], [r - 0.006, 0.052]], 32, I, { ring: true, tint: 1.3 }); flach().lathe([[0.001, -0.22], [0.045, -0.22], [0.045, -0.08], [0.15, -0.08], [0.15, 0.08], [0.1, 0.12], [0.001, 0.13]], 14, I, { ring: true, tint: 1.15 });
    for (let i = 0; i < n; i++) { const a = i / n * TAU; t.at(0, 0, 0, 0, 0, a).box(0.085, r - 0.2, 0.055, W, { y: 0.1 + (r - 0.2) / 2, topX: 0.03, seed: i }); t.at(-Math.sin(a) * (r - 0.05), Math.cos(a) * (r - 0.05), 0.13, Math.PI / 2).lathe([[0.02, -0.1], [0.024, -0.05], [0.036, 0.04], [0.03, 0.1], [0.001, 0.115]], 8, i ? D : MAT.cloth, { tint: i ? 1.3 : 1.6 }); }
    const g = new THREE.Group(); g.position.set(x, y + h, z); g.rotation.y = ry; C.root.add(g); const m = C.netz(t, { an: g }); C.collider(-r * 0.8, -0.42, r * 0.8, 0.12, y, y + 2.2, { x, z, ry });
    return { dreh: m, stelle: v => { m.rotation.z = -v / teilung * TAU; }, steh: v => [Math.sin(v / teilung * TAU * 2) * 0.34, 1.12], hit: [r * 2, r * 2, 0.4], hitPos: [0, h, 0], label: 'Rad anpacken', gewicht: 0.8, achse: 'ws' };
  },
  // Göpel: Säule mit vier Balken in Brusthöhe. Die Figur schiebt einen Balken und läuft im Kreis.
  goepel(C, { pos: [x, y, z] = [0, 0, 0], ry = 0, teilung = 16, r = 1.55 }) {
    const k = C.bau; k.at(x, y, z).lathe([[0.55, -0.02], [0.55, 0.12], [0.5, 0.16], [0.001, 0.16]], 12, S, { weich: false }).lathe([[0.24, 0.16], [0.24, 0.26], [0.2, 0.28]], 12, I); const t = new Kit(); t.lathe([[0.16, 0.2], [0.17, 0.3], [0.17, 1.3], [0.2, 1.34], [0.2, 1.42], [0.001, 1.5]], 10, D, { ring: true }); for (const q of [0.45, 1.24]) t.lathe([[0.172, q], [0.19, q + 0.01], [0.19, q + 0.06], [0.172, q + 0.07]], 10, I, { ring: true, tint: 1.3 });
    for (let i = 0; i < 4; i++) t.at(0, 1.06, 0, 0, i * TAU / 4).box(0.1, 0.11, r - 0.1, W, { z: 0.14 + (r - 0.1) / 2, seed: i }).box(0.12, 0.13, 0.06, I, { z: r - 0.06, tint: 1.3 });
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; C.root.add(g); const m = C.netz(t, { an: g }); C.colliderC(x, z, 0.5, y, y + 1.5);
    // Je Balken zwei kleine Körper, die mitdrehen. Wer anpackt, schiebt den Balken, hinter dem er steht (Winkel sinkt mit wachsendem Stand), so lange sind sie aus.
    let nr = 0; const arme = []; for (let i = 0; i < 4; i++) for (const q of [0.55, 0.9]) { const c = C.colliderC(x, z, 0.09, y + 0.95, y + 1.16); c.noTop = true; c.w = i * TAU / 4; c.q = r * q; arme.push(c); }
    const hinter = v => -v / teilung * TAU + nr * TAU / 4 + 0.34, an = v => { for (const c of arme) { const a = ry - v / teilung * TAU + c.w; c.schiebe(Math.sin(a) * c.q, Math.cos(a) * c.q); } };
    return { dreh: m, an: g, stelle: v => { m.rotation.y = -v / teilung * TAU; an(v); }, greife(px, pz, v) { const w = Math.atan2(px, pz) + v / teilung * TAU; nr = Math.floor(((w % TAU) + TAU) % TAU / (TAU / 4)); for (const c of arme) c.on = false; }, los() { for (const c of arme) c.on = true; }, steh: v => [Math.sin(hinter(v)) * (r - 0.35), Math.cos(hinter(v)) * (r - 0.35)], hit: [r * 2, 0.5, r * 2], hitPos: [0, 1.06, 0], blick: v => hinter(v) + Math.PI / 2, label: 'Balken anpacken', gewicht: 0.7, achse: 'ws', klang: 'ratchet' };
  },
  // Rollregal auf Schienen: fährt entlang x, die Figur geht mit. inhalt(kit) füllt die Fächer (Ursprung unten Mitte, Vorderseite +z)
  regal(C, { pos: [x, y, z] = [0, 0, 0], ry = 0, teilung = 0.2, b = 1.5, h = 2.1, t: tiefe = 0.5, min = 0, max = 10, inhalt }) {
    const k = C.bau, a0 = min * teilung - b / 2 - 0.1, a1 = max * teilung + b / 2 + 0.1; k.at(x, y, z, 0, ry); for (const q of [-1, 1]) k.box(a1 - a0, 0.035, 0.05, I, { x: (a0 + a1) / 2, y: 0.018, z: q * tiefe * 0.32, tint: 1.3 }); for (const e of [a0, a1]) k.box(0.07, 0.16, tiefe, D, { x: e, y: 0.08 });
    const u = new Kit(); for (const q of [-1, 1]) { u.box(0.06, h - 0.16, tiefe, D, { x: q * (b / 2 - 0.03), y: 0.16 + (h - 0.16) / 2, seed: q }); for (const r of [-1, 1]) u.at(q * (b / 2 - 0.22), 0.1, r * tiefe * 0.32, 0, 0, 0).at(q * (b / 2 - 0.22), 0.1, r * tiefe * 0.32, Math.PI / 2, 0, 0).lathe([[0.001, -0.03], [0.07, -0.03], [0.07, 0.03], [0.001, 0.03]], 10, I, { weich: false, tint: 1.3 }).at(); } u.box(b - 0.1, h - 0.2, 0.03, D, { y: 0.18 + (h - 0.2) / 2, z: -tiefe / 2 + 0.02 }).box(b + 0.06, 0.07, tiefe + 0.05, W, { y: h }); const n = 4; for (let i = 0; i < n; i++) u.box(b - 0.1, 0.045, tiefe - 0.03, W, { y: 0.2 + i * (h - 0.24) / n, seed: i }); u.box(0.035, 0.34, 0.035, B, { x: b / 2 + 0.035, y: 1.1, z: tiefe / 2 - 0.05 }); if (inhalt) inhalt(u);
    else for (let i = 0; i < n; i++) { let p = -b / 2 + 0.1, j = 0; while (p < b / 2 - 0.16) { const w = 0.045 + ((i * 7 + j * 13) % 5) * 0.012, q = 0.24 + ((i * 5 + j * 11) % 7) * 0.02; u.box(w, q, 0.24, [MAT.cloth, MAT.slate, MAT.trunk, MAT.ivy, MAT.hay][(i * 3 + j * 7) % 5], { x: p + w / 2, y: 0.225 + i * (h - 0.24) / n + q / 2, z: 0.04, tint: 0.8 + ((j * 5) % 4) * 0.12 }); p += w + 0.006 + (j % 6 === 5 ? 0.09 : 0); j++; } }
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; C.root.add(g); const m = C.netz(u, { an: g }), c = C.collider(-b / 2, -tiefe / 2, b / 2, tiefe / 2, y, y + h, { x, z, ry }), cs = Math.cos(ry), sn = Math.sin(ry); // fährt mit der Figur zusammen, die Kollision auch
    return { dreh: m, an: m, stelle: v => { m.position.x = v * teilung; c.schiebe(v * teilung * cs, -v * teilung * sn); }, naehen: [0.75, 0.58, 0.42], steh: (v, n = 0.75) => [v * teilung + b * 0.28, tiefe / 2 + n], hit: [b + 0.1, h - 0.1, tiefe], hitPos: [0, h / 2 + 0.05, 0.02], label: 'Regal anpacken', gewicht: 0.75, achse: 'ad', klang: 'wood', c };
  },
};
// gedrehtes Rechteck → umschließendes Rechteck im Rätsel (genau bei Vierteldrehungen)
export function ecken(x, z, ry, x0, z0, x1, z1) { const c = Math.cos(ry), s = Math.sin(ry), X = [], Z = []; for (const a of [x0, x1]) for (const b of [z0, z1]) { X.push(x + a * c + b * s); Z.push(z - a * s + b * c); } return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; }

// ---------------------------------------------------------------- Beispiele
export const DEMOS = {
  // Winde hebt ein Fallgitter Raste für Raste, der Zeiger muss auf 5 stehen
  winde(ctx) {
    const k = ctx.bau, gk = new Kit(); k.at(0, 0, -3); for (const q of [-1, 1]) k.box(0.6, 3.4, 0.6, S, { x: q * 1.3, y: 1.7, seed: q + 2 }); k.box(3.4, 0.5, 0.7, S, { y: 3.6, seed: 9 }); for (let i = -4; i <= 4; i++) gk.box(0.06, 2.6, 0.05, I, { x: i * 0.22, y: 1.35 }).box(0.06, 0.12, 0.05, I, { x: i * 0.22, y: 0, topX: 0.03 }); for (let i = 0; i < 6; i++) gk.box(1.98, 0.05, 0.07, I, { y: 0.35 + i * 0.44 }); const gitter = ctx.netz(gk, { z: -3, y: 0.05, schatten: false }), c = ctx.collider(-1, -3.15, 1, -2.85, 0, 2.6); ctx.collider(-1.6, -3.3, -1, -2.7, 0, 4); ctx.collider(1, -3.3, 1.6, -2.7, 0, 4);
    const S0 = ctx.schilder([{ text: '0', w: 0.5, h: 0.36, x: 0, y: 3.6, z: -2.64, bg: '#2a2119' }]), g = ctx.griff({ name: 'winde', form: 'winde', pos: [1.9, 0, -1.2], min: 0, max: 9, stelle: v => { gitter.position.y = 0.05 + Math.max(0, v) * 0.24; c.on = v < 6; }, onRaste: n => S0.setze(0, String(n)), hinweis: n => `Raste ${n.wert}` });
    const h = ctx.hebel({ pos: [-1.9, 0, -1.4], pruefe: () => ({ ok: g.wert === 5, msg: 'Der Bolzen findet sein Loch nicht. Zähl die Rasten.' }) }); return { wo: 'Die Winde am Gitter steht falsch.', setSolved: s => g.setze(9, s), testSolve: () => { g.setze(5); return new Promise(r => setTimeout(() => { h.ziehe(); setTimeout(r, 2200); }, 900)); } };
  },
  rad(ctx) { ctx.bau.box(0.13, 3, 0.13, MAT.woodDark, { y: 1.5, z: -1.05, seed: 4 }).box(0.8, 0.56, 0.06, MAT.wood, { y: 2.82, z: -0.955, seed: 5 }); const S0 = ctx.schilder([{ text: '0', w: 0.6, h: 0.4, x: 0, y: 2.82, z: -0.918, bg: '#2a2119' }]), g = ctx.griff({ name: 'rad', form: 'rad', pos: [0, 0, -0.4], teilung: 16, onRaste: n => S0.setze(0, ((n % 16 + 16) % 16).toString(16).toUpperCase()), hinweis: x => `Stunde ${((x.wert % 16 + 16) % 16).toString(16).toUpperCase()}` }); const h = ctx.hebel({ pos: [2, 0, 0], pruefe: () => ({ ok: ((g.wert % 16) + 16) % 16 === 11, msg: 'Die Uhr schlägt nicht. Welche Hexziffer hat den Wert elf?' }) }); return { wo: 'Das große Rad steht auf der falschen Stunde.', testSolve: () => { g.setze(11); return new Promise(r => setTimeout(() => { h.ziehe(); setTimeout(r, 2200); }, 1200)); } }; },
  goepel(ctx) { const k = new Kit(); k.box(0.7, 0.5, 0.7, S, { y: 0.25, seed: 3 }); const last = ctx.netz(k, { x: 3 }), f = ctx.fleck(0.6), g = ctx.griff({ name: 'goepel', form: 'goepel', min: 0, max: 32, stelle: v => { last.position.y = Math.max(0, v) * 0.06; f.setze(3, 0, 0, Math.max(0, 1 - v * 0.03)); } }); return { wo: 'Der Göpel steht still.', update() { if (g.wert === 32 && Math.abs(g.v - 32) < 0.05) ctx.solve(); }, testSolve: () => { g.setze(32); return new Promise(r => setTimeout(r, 2500)); } }; },
  regal(ctx) { const g = [0, 1].map(i => ctx.griff({ name: 'regal' + i, form: 'regal', pos: [-1.6, 0, -1.2 - i * 1.3], min: 0, max: 14, wert: i * 5 })), h = ctx.hebel({ pos: [3.4, 0, -1.2], pruefe: () => ({ ok: g[0].wert === 9 && g[1].wert === 2, msg: 'Die Gassen passen nicht zum Plan.' }) }); return { wo: 'Die Regale versperren den Weg.', testSolve: () => { g[0].setze(9); g[1].setze(2); return new Promise(r => setTimeout(() => { h.ziehe(); setTimeout(r, 2200); }, 1200)); } }; },
};
