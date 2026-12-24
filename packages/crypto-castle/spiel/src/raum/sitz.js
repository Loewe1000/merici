// Sitz: eine Station im Raum. Klick auf die Station, die Kamera fährt auf einen festen Blick, der Zeiger wird frei, die Frage steht oben, höchstens drei Knöpfe unten.
//   const s = ctx.sitz({ name, klick: [[b, h, t], [x, y, z]], label, kamera: [x, y, z], blick: [x, y, z], fov?, huelle?, frage?, knoepfe?, zettel?, hinein?, hinaus?, nachher? }) → { oeffne(), zu(), offen, ziel }
//     Koordinaten des Rätsels. kamera → blick gibt nur die Richtung vor. Den Abstand rechnet der Rahmen: Die Hülle des Geräts füllt die freie Fläche unter der Frageleiste und links vom Zettelbrett und sitzt mittig, auf jedem Bildschirm
//     huelle   [[b, h, t], [x, y, z]] oder Funktion davon: was ganz zu sehen sein muss. Ohne Angabe der Kasten aus klick. Ändert sie sich, fährt die Kamera weich mit. false: kamera, blick und fov gelten genau so, wie sie dastehen (auch als Ergebnis der Funktion, etwa solange eine Lore fährt)
//     frage    () => ({ text, format }) schlägt die Frage des Teilschritts, { format } allein nur deren zweite Zeile          knoepfe  () => [{ text, haupt?, aus?: false | 'Grund', tu }], höchstens 3, haupt = unten Mitte und Eingabetaste
//     oben     [x, y, z]: wohin im Raum die Bildoberkante zeigt, nötig beim Blick senkrecht nach unten          ohneBaum  [x, z]: Dieser Baum wird nicht gezeichnet (Krone unter der Vogelperspektive)
//     zettel   Zettel für das Brett rechts, zusätzlich zu RELATED               nachher  Sekunden bis zum Verlassen nach dem Lösen (1,8; false = bleibt offen)
//     klick darf fehlen, dann öffnet nur s.oeffne() (etwa aus einem eigenen ctx.ziel)
// Im Sitz sind nur die Ziele dieses Rätsels anklickbar (ctx.ziel, ctx.kasten, ctx.hebel …), der Strahl kommt vom Zeiger.
//   Ein Ziel darf zieh: { an?(hit), zieht(dx, dy, hit), ab?() } haben: am Ding ziehen, dx und dy in Pixeln. Walzen haben stattdessen dreh(n): Mausrad und Ziehen nach oben oder unten drehen um n Felder.
//     hell     Faktor für die Laterne, wenn eine Station im Dunkeln steht (1)
//   Tastatur (S.key): A und D wählen ein Ziel, W und S drehen es (dreh) oder gehen nach oben und unten, E klickt es an oder drückt bei Walzen den Hauptknopf, Eingabetaste drückt immer den Hauptknopf, Q geht weg.
//     Ein Ziel darf zahl(n) haben: Dann stellt eine getippte Ziffer es ein, und die Wahl rückt weiter. tasten: false = mit der Tastatur nicht wählbar
//     tasten   { ad?(±1), ws?(±1), zurueck?() } im Sitz: eigene Bedeutung statt der Wahl eines Ziels          Knöpfe: taste: 'R' = diese Taste drückt ihn
// createSitze(R) nutzt R.host.sitz = { hinein(s), hinaus(s), rand() → { oben, rechts, unten }, punkt() → Vector2, darf(), liest() } aus main.js. liest: Ein Zettel oder Fenster ist offen, so lange bleibt der Sitz. Ohne host.sitz (dev/raum.html) gelten einfache Vorgaben.
import * as THREE from 'three';
import { ECKEN as RAND8, dunkel, istTaste, nummeriere, richtung, umriss, weiter } from '../game/wahl.js';
import { I } from '../game/eingabe.js';

const FANG = 22; // Finger: Wer nichts trifft, meint das nächste Ziel in diesem Umkreis (Pixel)
const DAUER = 0.9, SEITEN = 1.6, FUELL = 0.92, NAH = 0.5, NAHEBENE = 0.06; // SEITEN: Ist die freie Fläche schmaler, wird ein fester Blick (huelle: false) weiter, damit seitlich nichts fehlt · FUELL: so viel der freien Fläche füllt die Hülle · NAH: Abstand zur nächsten Ecke
export function createSitze(R) {
  const { host } = R, { camera, player: P } = host, K = host.sitz || {}, V = a => new THREE.Vector3(...a), ray = new THREE.Raycaster(), M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), p0 = new THREE.Vector3(), ECKEN = [-0.5, 0.5].flatMap(x => [-0.5, 0.5].flatMap(y => [-0.5, 0.5].map(z => [x, y, z]))); let sig = '', soll = null, ist = null, radT = 0;
  const S = { offen: null, hover: null, get blende() { return k; }, get leuchtet() { return I.finger && S.offen && !weg && S.offen.o.leuchtet ? S.offen.o.leuchtet() || [] : []; }, // Ziele, die der Finger jetzt antippen kann (o.leuchtet: () => [Objekte])
    get weite() { return S.offen && soll ? soll.w * k : 0; }, // Abstand zum Gerät
    get heim() { return heim; } }; let k = 0, weg = false, heim = null, basis = { fov: 72 }, von = null, zug = null; ray.far = 60;
  const weich = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const rand = () => ({ oben: 0, rechts: 0, unten: 0, ...(K.rand ? K.rand() : {}) });
  // Kleinster Abstand, aus dem alle Ecken der Hülle in die freie Fläche passen, seitlich und in der Höhe mittig. L: Ecken von blick aus nach rechts, oben und vorn, t: Tangens des halben Blickwinkels
  function passe(L, t, a) { const achse = (i, T) => { const A = Math.max(...L.map(p => p[i] - T * p[2])), B = Math.max(...L.map(p => -p[i] - T * p[2])); return [(A - B) / 2, -(A + B) / 2 / T]; }, x = achse(0, t * a * FUELL), y = achse(1, t * FUELL); return [x[0], y[0], Math.min(x[1], y[1], Math.min(...L.map(p => p[2])) - NAH)]; }
  // Wie weit darf die Kamera von p aus rückwärts, ohne dass etwas zwischen sie und das Gerät gerät? Mauern (E.solids) und alles, woran man sich stößt (E.colliders), auch wenn es nur in die untere Bildhälfte ragt. Je schmaler die freie Fläche, desto weiter will sie zurück
  function zurueck(p, v, r, u, w) {
    const hin = v.clone().negate(), o = new THREE.Vector3(), im = (c, x) => c.on && c.y0 < x.y + 0.1 && c.y1 > x.y - 0.7 && x.x > c.x0 - 0.2 && x.x < c.x1 + 0.2 && x.z > c.z0 - 0.2 && x.z < c.z1 + 0.2, da = host.E.colliders.filter(c => !im(c, p)); let bis = w;
    ray.far = w + 0.4; for (const [a, b] of [[0, 0], [-0.3, 0], [0.3, 0], [0, -0.25], [0, 0.25]]) { ray.set(o.copy(p).addScaledVector(r, a).addScaledVector(u, b), hin); const h = ray.intersectObjects(host.E.solids, false).find(h => sichtbar(h.object)); if (h) bis = Math.min(bis, Math.max(0, h.distance - 0.4)); } ray.far = 60;
    for (let d = 0.1; d < bis; d += 0.1) { o.copy(p).addScaledVector(hin, d); if (da.some(c => im(c, o))) return d - 0.1; } return bis;
  }
  function rechne(s, m, zp, zb, t, a) {
    const o = typeof s.o.huelle === 'function' ? s.o.huelle() : s.o.huelle ?? s.o.klick; if (!o) return { p: zp, t: t * Math.max(1, SEITEN / a), w: zp.distanceTo(zb) }; const r = V([1, 0, 0]).applyQuaternion(q0), u = V([0, 1, 0]).applyQuaternion(q0), v = zb.clone().sub(zp).normalize(), ry = s.o.ry || 0;
    const L = (Array.isArray(o[0][0]) ? o : [o]).flatMap(([g, c]) => ECKEN.map(k => { const x = k[0] * g[0], z = k[2] * g[2]; p0.set(c[0] + x * Math.cos(ry) + z * Math.sin(ry), c[1] + k[1] * g[1], c[2] - x * Math.sin(ry) + z * Math.cos(ry)).applyMatrix4(m).sub(zb); return [p0.dot(r), p0.dot(u), p0.dot(v)]; })), ort = q => zb.clone().addScaledVector(r, q[0]).addScaledVector(u, q[1]).addScaledVector(v, q[2]);
    let q = passe(L, t, a); const frei = zp.distanceTo(zb), w = -q[2] - frei; if (w > 0.05) { const h = zurueck(zp.clone().addScaledVector(r, q[0]).addScaledVector(u, q[1]), v, r, u, w); if (h < w) { const bis = -(frei + h); let lo = t, hi = t * 3; for (let i = 0; i < 14; i++) { const x = (lo + hi) / 2; if (passe(L, x, a)[2] < bis) lo = x; else hi = x; } t = hi; q = passe(L, t, a); } } // eine Wand oder ein Möbel im Rücken: näher heran, dafür ein weiterer Blick
    return { p: ort(q), t, w: -q[2] };
  }
  function stelle(e, dt = 0) { // e = 0 Gehblick … 1 Sitzblick
    const s = S.offen; if (s.o.ohneBaum && !R.ruhig) { dunkel(k); e = +(k >= 0.5); } // Vogelperspektive: durch die Baumkrone hindurch mit einer Blende
    const W = innerWidth, H = innerHeight, r = rand(), fw = Math.max(200, W - r.rechts * e), fh = Math.max(160, H - (r.oben + r.unten) * e), a = fw / fh;
    s.it.root.updateWorldMatrix(true, false); const m = s.it.root.matrixWorld, zk = V(s.o.kamera).applyMatrix4(m), zb = V(s.o.blick).applyMatrix4(m); q0.setFromRotationMatrix(M.lookAt(zk, zb, s.o.oben ? V(s.o.oben).transformDirection(m) : camera.up));
    const lebt = typeof s.o.huelle === 'function', h = lebt && s.o.huelle(), neu = [a.toFixed(3), ...s.o.kamera, ...s.o.blick, h && h.join()].join(); if (neu !== sig) { sig = neu; soll = rechne(s, m, zk, zb, Math.tan(THREE.MathUtils.degToRad(s.o.fov || basis.fov) / 2), a); }
    if (!ist || R.ruhig || e < 1 || !lebt) ist = { p: soll.p.clone(), t: soll.t }; else { const w = 1 - Math.exp(-dt * 4.5); ist.p.lerp(soll.p, w); ist.t += (soll.t - ist.t) * w; } const zp = ist.p, f = THREE.MathUtils.radToDeg(2 * Math.atan(ist.t));
    camera.position.lerpVectors(von.p, zp, e); camera.quaternion.slerpQuaternions(von.q, q0, e); camera.fov = basis.fov + (f - basis.fov) * e; camera.aspect = a; camera.setViewOffset(fw, fh, 0, -r.oben * e, W, H); if (s.o.ohneBaum) host.E.ohneBaum = e >= 0.5 ? s.o.ohneBaum : null; camera.updateProjectionMatrix();
  }
  function frei() { host.E.ohneBaum = null; camera.fov = basis.fov; camera.near = NAHEBENE; camera.aspect = innerWidth / innerHeight; camera.clearViewOffset(); camera.updateProjectionMatrix(); }
  S.oeffne = s => {
    if (S.offen || s.it.zustand !== 'aktiv' && !s.o.immer || (K.darf && !K.darf())) return false; if (R.griffe.aktiv) R.griffe.lass();
    S.offen = s; weg = false; k = 0; wahl = null; tast = false; sucheT = -99; sig = ''; ist = null; S.n = 0; s.ende = 0; basis = { fov: camera.fov }; heim = { p: camera.position.clone(), q: camera.quaternion.clone() }; von = heim; host.audio && host.audio.play('focus'); K.hinein && K.hinein(s); s.o.hinein && s.o.hinein(); if (R.ruhig) k = 1; stelle(weich(k)); R.neueZiele(); return true;
  };
  S.zu = () => { const s = S.offen; if (!s || weg) return; if (zug) { zug.ab && zug.ab(); zug = null; } R.griffe.waehle(null); weg = true; k = R.ruhig ? 0 : k; S.hover = null; host.audio && host.audio.play('unfocus'); s.o.hinaus && s.o.hinaus(); };
  // ------------------------------------------------------------ Zielen mit dem Zeiger
  function ziel() {
    const s = S.offen; if (!s || weg || k < 0.98) return null; ray.setFromCamera(K.punkt ? K.punkt() : p0, camera);
    for (const h of ray.intersectObjects([...s.it.ziele], false)) { const d = h.object.userData.interact; if (!d || d.sitz || !sichtbar(h.object)) continue; const label = d.label(h); if (label) return { it: d, label, obj: h.object, hit: h }; }
    return I.finger ? daneben() : null;
  }
  function daneben() {
    const p = K.punkt ? K.punkt() : p0, x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight, Z = [...S.offen.it.ziele], L = [], voll = new Set(), dazu = (f, d, o, hit) => { if (!f) return; const w = Math.hypot(Math.max(f[0] - x, 0, x - f[2]), Math.max(f[1] - y, 0, y - f[3])); if (w <= FANG) L.push({ w, f, d, o, hit }); };
    for (const o of Z) { const d = o.userData.interact; if (!d || d.sitz || !sichtbar(o)) continue; if (d.ding.zellen) { if (!voll.has(d)) for (const z of d.ding.zellen()) dazu(umriss(z.ecken(), camera), d, o, z.hit); voll.add(d); } else if (!o.isInstancedMesh) { o.updateWorldMatrix(true, false); dazu(flaeche([o]), d, o, null); } }
    for (const q of L.sort((a, b) => a.w - b.w).slice(0, 4)) { let hit = q.hit; if (!hit) { const f = q.f, m = [(f[0] + f[2]) / 2, (f[1] + f[3]) / 2], n = [Math.max(f[0], Math.min(f[2], x)), Math.max(f[1], Math.min(f[3], y))]; for (const k of [0.15, 0.5, 1]) { ray.setFromCamera(pkt.set((n[0] + (m[0] - n[0]) * k) / innerWidth * 2 - 1, 1 - (n[1] + (m[1] - n[1]) * k) / innerHeight * 2), camera); const h = ray.intersectObjects(Z, false).find(h => { const d = h.object.userData.interact; return d && !d.sitz && sichtbar(h.object) && d.label(h); }); if (h && h.object.userData.interact === q.d) { hit = h; break; } } } const label = hit && q.d.label(hit); if (label) return { it: q.d, label, obj: q.o, hit }; }
    return null;
  }
  S.finger = () => { const f = K.liegt?.(), h = S.hover; if (!f || !h || !bereit() || (zug && f.zug)) return null; let r = null; if (h.it.ding?.zellen) { const z = h.it.ding.zellen().find(z => z.hit?.instanceId !== undefined && z.hit.instanceId === h.hit?.instanceId); r = z ? umriss(z.ecken(), camera) : null; } else if (!h.obj.isInstancedMesh) { h.obj.updateWorldMatrix(true, false); r = flaeche([h.obj]); } return { x: f.x, y: f.y, seit: f.seit, gleitet: f.zug, r, name: h.label }; }; // für game/lupe.js
  const sichtbar = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  S.klick = () => { const h = ziel(); S.hover = h; tast = false; if (h) h.it.use(h.hit); else R.griffe.waehle(null); return !!h; };
  const walze = d => { let s = 0; return { zieht(dx, dy) { s += dy; const n = Math.trunc(s / 26); if (n) { s -= n * 26; d(n); } } }; };
  S.zug = e => { if (e.phase === 'an') { const h = ziel(), z = h && (h.it.zieh || (h.it.dreh && walze(h.it.dreh))); zug = z ? { ...z, hit: h.hit, summe: 0 } : null; if (zug && zug.an && zug.an(h.hit) === false) zug = null; } else if (zug && e.phase === 'zieht') zug.zieht(e.dx, e.dy, zug.hit); else if (zug && e.phase === 'ab') { zug.ab && zug.ab(); zug = null; } return !!zug; };
  S.rad = dy => { const d = S.hover?.it.dreh; if (!d || !dy) return R.griffe.radImSitz(dy, S.hover); const t = performance.now(); if (t - radT > 70) { radT = t; d(dy < 0 ? 1 : -1); } return true; }; // ein Wisch auf dem Tastfeld schickt viele kleine Schritte
  S.knoepfe = () => { const s = S.offen; if (!s || weg || (s.it.zustand !== 'aktiv' && !s.o.immer)) return []; const g = R.griffe.knoepfe(); return g ? g.slice(0, 3) : nummeriere((s.o.knoepfe && s.o.knoepfe() || []).slice(0, 3), ![...s.it.ziele].some(o => o.userData.interact?.ding?.zahl)); };
  S.eingabe = () => { const b = S.knoepfe().find(x => x.haupt); if (b && !b.aus) b.tu(); return !!b; };
  // ------------------------------------------------------------ Zielen mit der Tastatur
  let wahl = null, tast = false, sucheT = 0; const maus = new THREE.Vector2(9, 9), pkt = new THREE.Vector2(), STELLEN = [[0, 0], [-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]];
  const eckenVon = o => { const b = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox), c = b.getCenter(new THREE.Vector3()), g = b.getSize(new THREE.Vector3()).multiplyScalar(0.5); return RAND8.map(e => e.clone().multiply(g).add(c).applyMatrix4(o.matrixWorld)); };
  const flaeche = objekte => umriss(objekte.flatMap(eckenVon), camera);
  const rund = q => (q.ecken ? umriss(q.ecken(), camera) : flaeche(q.objekte)); // Felder mit vielen gleichen Stellen nennen sie selbst: ding.zellen() → [{ id, hit: was label und use bekommen, ecken() → Weltpunkte }]
  function liste() { // sichtbare Ziele mit Beschriftung. Zwei Hälften derselben Walze sind ein Ziel, große Flächen und Verdecktes zählen nicht
    const haupt = S.knoepfe().find(b => b.haupt)?.text, L = new Map(), voll = new Set(), Z = [...S.offen.it.ziele], r = rand(), W = innerWidth - r.rechts, H = innerHeight; for (const o of Z) { const d = o.userData.interact; if (!d || d.sitz || d.ding.tasten === false || !sichtbar(o)) continue; if (d.ding.zellen) { if (!voll.has(d)) for (const z of d.ding.zellen()) if (d.label(z.hit)) L.set(o.uuid + z.id, { s: o.uuid + z.id, d, obj: o, hit: z.hit, objekte: [o], ecken: z.ecken }); voll.add(d); continue; } if (o.isInstancedMesh) continue; o.updateWorldMatrix(true, false); const f = flaeche([o]); if (!f || (f[2] - f[0]) * (f[3] - f[1]) > 0.22 * W * H || f[0] > W || f[2] < 0 || (f[1] + f[3]) / 2 < r.oben || (f[1] + f[3]) / 2 > H) continue;
      let hit = null; for (const [u, v] of STELLEN) { const x = (f[0] + f[2]) / 2 + u * (f[2] - f[0]), y = (f[1] + f[3]) / 2 + v * (f[3] - f[1]); ray.setFromCamera(pkt.set(x / innerWidth * 2 - 1, 1 - y / H * 2), camera); const h = ray.intersectObjects(Z, false).find(h => { const q = h.object.userData.interact; return q && !q.sitz && sichtbar(h.object) && q.label(h); }); if (h && h.object.userData.interact === d) { hit = h; break; } } if (!hit || d.label(hit) === haupt) continue; /* den Hauptknopf drückt E sowieso */
      const s = d.dreh && d.umriss?.()?.[0] || d, da = L.get(s); if (da) da.objekte.push(o); else L.set(s, { s, d, obj: o, hit, objekte: [o] }); }
    const l = [...L.values()]; for (const q of l) q.r = rund(q); return l.filter(q => q.r); }
  const gilt = q => !!q && S.offen && S.offen.it.ziele.has(q.obj) && sichtbar(q.obj) && !!q.d.label(q.hit);
  const frage = () => { if (S.n % 12 === 0 && wahl && !gilt(wahl)) { wahl = null; } if (!wahl && !S.offen.o.tasten && S.n - sucheT > 20) { sucheT = S.n; const l = liste().filter(q => q.d.dreh && !q.d.griff); wahl = l[weiter(l.map(q => q.r), -1, 1, 0)] || null; } return wahl; }; // Walzen: die erste ist von Anfang an gewählt
  const bereit = () => S.offen && !weg && k >= 0.98 && S.offen.it.zustand === 'aktiv';
  Object.defineProperties(S, { klickt: { get: () => !!bereit() && (tast ? !!wahl && !wahl.d.dreh : !!S.hover && !S.hover.it.dreh && !S.offen.o.tasten) }, zeigt: { get: () => (tast && wahl ? { it: wahl.d, obj: wahl.obj, hit: wahl.hit, label: wahl.d.label(wahl.hit) || '' } : S.hover) } });
  S.rahmen = () => { if (!bereit() || zug || R.griffe.wahl) return null; const q = frage(); if (!q || !(tast || q.d.dreh)) return null; for (const o of q.objekte) o.updateWorldMatrix(true, false); return { r: rund(q), stellt: !!q.d.dreh, klickt: tast && !q.d.dreh }; };
  S.key = e => {
    const s = S.offen, c = e.code; if (!s) return false; if (c === 'Escape' || c === 'KeyQ') { if (!e.repeat) { if (R.griffe.wahl) R.griffe.waehle(null); else S.zu(); } return true; } if (weg || k < 0.98) return true;
    const T = s.o.tasten, d = richtung(c), g = R.griffe.wahl; if (g) { if (d) { g.schritt(d[0] || d[1]); return true; } if (['KeyE', 'Space', 'Enter'].includes(c)) { if (!e.repeat) R.griffe.waehle(null); return true; } }
    if (d && T) { if (d[0] && T.ad) T.ad(d[0]); if (d[1] && T.ws) T.ws(d[1]); return true; } if (c === 'Backspace' && T?.zurueck) { T.zurueck(); return true; }
    if (d) { const q = frage(); if (d[1] && q?.d.dreh) { tast = true; q.d.dreh(d[1]); return true; } const l = liste(), i = weiter(l.map(x => x.r), tast || q?.d.dreh ? l.findIndex(x => x.s === q?.s) : -1, ...d); if (i >= 0) { wahl = l[i]; tast = true; host.audio && host.audio.play('tick'); } return true; }
    if (['KeyE', 'Space', 'Enter'].includes(c)) { if (e.repeat) return true; if (c !== 'Enter' && S.klickt) { if (!tast) S.klick(); else if (gilt(wahl)) wahl.d.use(wahl.hit); return true; } S.eingabe(); return true; }
    const b = S.knoepfe().find(x => istTaste(x, c)); if (b) { if (!b.aus && (b.halten || !e.repeat)) b.tu(); return true; }
    if (/^\d$/.test(e.key)) { const q = frage(); if (q?.d.ding.zahl) { q.d.ding.zahl(+e.key); const l = liste().filter(x => x.d.ding.zahl), i = weiter(l.map(x => x.r), l.findIndex(x => x.s === q.s), 1, 0); if (i >= 0) wahl = l[i]; tast = true; } return true; }
    return false;
  };
  S.update = (dt, t) => {
    const s = S.offen; if (!s) return; k = Math.max(0, Math.min(1, k + (weg ? -1 : 1) * dt / (R.ruhig ? 0.01 : weg ? 0.5 : DAUER))); S.n++; if (!weg || k > 0) stelle(weich(k), dt);
    if (weg && k <= 0) { S.offen = null; dunkel(0); von = null; frei(); camera.position.copy(heim.p); camera.quaternion.copy(heim.q); R.neueZiele(); P.resetNear && P.resetNear(); K.hinaus && K.hinaus(s); return; }
    if (!weg && !zug && S.n % 2 === 0) { const p = K.punkt?.(); if (p && maus.distanceTo(p) > 0.004) { maus.copy(p); if (S.n > 4) tast = false; } if (I.finger && !K.liegt?.()) { if (S.hover && (!sichtbar(S.hover.obj) || !(S.hover.label = S.hover.it.label(S.hover.hit)))) S.hover = null; } /* abgehoben: Das angetippte Ziel bleibt gewählt */ else S.hover = ziel(); if (!tast && S.hover?.it.dreh && !S.hover.it.griff && S.hover.it !== wahl?.d) { const s = S.hover.it.umriss?.()?.[0] || S.hover.it; if (s !== wahl?.s) wahl = liste().find(q => q.s === s) || wahl; } }
    if (K.liest?.()) return; if (s.it.zustand === 'geloest' && !weg && !s.o.immer) { const n = s.o.nachher ?? 1.8; if (n !== false && (s.ende += dt) >= n) S.zu(); } else if (s.it.zustand !== 'aktiv' && !s.o.immer && !weg) S.zu();
  };
  S.neu = (C, it, o) => {
    const s = { o, it, id: it.id, name: o.name || it.id, titel: o.titel || '', get offen() { return S.offen === s && !weg; }, oeffne: () => S.oeffne(s), zu: () => { if (S.offen === s) S.zu(); } };
    if (o.klick) s.ziel = C.kasten(o.klick[0], o.klick[1], { label: () => (S.offen ? null : typeof o.label === 'function' ? o.label() : o.label || 'Herangehen'), use: () => s.oeffne(), teil: o.teil, sitz: true }, { ry: o.ry || 0, umriss: o.umriss }); (it.sitze ||= []).push(s); return s;
  };
  return S;
}
