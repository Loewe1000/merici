// Rahmen für alle Raumrätsel. Ein Rätsel steht in der Welt, bedient wird es im Sitz (sitz.js): Kamera fest, Zeiger frei. Im Gehen nur hingehen, aufheben, hintragen.
//
//   const R = createRaum({ scene, camera, E, api, audio, fx, state, save, player: P, toast, say });     api: solve(id), isSolved(id), istFrei(id), unbenutzt?(id), focus(id), sieg?(id), zustand?(id), istDran?(id, teil), melde?(id, name, wert), nenne?(id, name, obj), versuch?(id, sig), vergiss?(id)
//   R.add(id, make, { x, y, z, ry, modul, maxDist })   y ohne Angabe: Boden an der Stelle. make(ctx) baut ab Ursprung (0 | 0 | 0) = Boden, Meter, Vorderseite +z.
//   R.targets      lebendige Liste der Netze in der Nähe, userData.interact = { label(hit), use(hit), … }. main.js prüft sie zusammen mit den eigenen.
//   R.umriss(h)    h = { it, obj, hit }: Netze für post.outline (auch bei InstancedMesh: dort eine Einzelkopie an derselben Stelle)
//   R.has(id) · R.wo(id) · R.zustand(id) · R.update(dt, t) · R.key(e) → true = verbraucht · R.wheel(dy) → true = verbraucht · R.haelt (Laufen gesperrt, die Figur steht am Gerät)
//   R.lass() lässt das Angepackte los (main.js: Mausklick, während R.haelt)
//   R.sitz (sitz.js) · R.setWartet(id, true | false, still)
//   R.setSolved(id, still) · R.setUnbenutzt(id) · R.testSolve(id) → Promise · R.hud (Element: Tasche und Griffzeile, einmal in #hud einhängen)
//
// make(ctx) → { group?, wo, update?(dt, t, nah), setSolved?(still), setUnbenutzt?(), setWartet?(an, still), testSolve(), save?(), load?(d), zurueck?(), vormachen?(teil), v? }
//   setWartet  Station ist noch nicht dran (true: verdecken, Plane, Tür zu, Licht aus) oder jetzt dran (false: aufdecken). Ziele sind so lange von selbst aus. Kommt nach load() und bei jeder Änderung
//   v          Fassung des Aufbaus (neu: v: 6). Ein Spielstand mit anderer Fassung wird für eine ungelöste Station verworfen
//   group   eigener Inhalt (wird an ctx.root gehängt); man kann auch gleich nach ctx.root bauen und group weglassen
//   wo      Satz, den eine Tür zeigt, solange das Rätsel offen ist: „Unter der Eiche steht noch das Rad.“ (oder Funktion)
//   save/load nur für Eigenes. Dinge, Griffe, Raster und Marken speichern sich selbst. Nach einer Änderung ctx.merke() rufen.
//
// ctx.
//   id, root, scene, camera, E, P, api, fx, toast, say, ruhig (true: weniger Bewegung), zustand ('aktiv' | 'wartet' | 'geloest' | 'unbenutzt'), B (Spielplan)
//   sitz({ … })            die Station im Raum, siehe sitz.js
//   melde(name, wert)      Teilschritt 'melde:<name>': bei jeder Änderung UND am Ende von load(), auch zurück auf false; mit zaehler eine Zahl
//   nenne(name, obj)       obj (Object3D, [x, y, z] der Welt oder Funktion) unter 'ding:<name>' für ziel und schimmer auffindbar machen
//   istDran(teil?)         ist dieser Teilschritt erreicht ('=teil': genau dieser)?
//   bau                    Kit für alles Unbewegliche (Koordinaten des Rätsels). Wird nach make mit der Burg verschmolzen: kostet keinen eigenen Zeichenaufruf. Versperrt den Blick: durch Tisch und Mauer lässt sich nichts anwählen, Klickflächen müssen also davor oder darüber hinausragen.
//   netz(kit, { an, schatten, x, y, z })   bewegliches Bauteil aus einem Kit, ein Zeichenaufruf
//   ziel(obj, { label, use(hit), teil?, laufen?, im?, zieh?, dreh?(n), hold?(dt, hit), umriss?(hit), immer? })   anvisierbar machen, bis das Rätsel gelöst ist (immer: auch danach). teil: erst ab diesem Teilschritt (Liste: ab einem davon).
//                          Hat das Rätsel einen Sitz, gilt das Ziel nur im Sitz (im: 'name' nur in diesem). laufen: true gilt nur im Gehen, laufen: 'auch' überall. zieh: siehe sitz.js. label: Text, Funktion(hit) oder null (dann geht der Blick hindurch). hold läuft, solange E gedrückt bleibt.
//   kasten([b, h, t], [x, y, z], ziel, { an, ry, umriss })   unsichtbare, großzügige Klickfläche; umriss = Objekt, das dabei aufleuchtet
//   hebel({ pos, ry, art: 'boden' | 'wand', label, pruefe, onZug })   pruefe() → { ok, msg } oder Promise darauf. Dazu sig. ok löst das Rätsel, sonst Ruck, Klang und msg. onZug statt pruefe: nur ein Hebel.
//   pruefung({ ok, msg, sig })  dieselbe Regel ohne Hebel → true/false. msg: Satz oder Funktion(sig), passend zu dieser falschen Eingabe. sig: die Eingabe als Text ('2-5-3'), jede neue zählt als sinnvoller Versuch
//   solve()                gewonnen: wird sofort dauerhaft gespeichert (api.sieg), die Station gilt nach raetsel.solveDelay Sekunden als gelöst. Immer im Augenblick des Sieges rufen und nur das Schauspiel verzögern.
//   collider(x0, z0, x1, z1, y0, y1) → c, c.schiebe(dx, dz), c.on · colliderC(x, z, r, y0, y1) · boden(x0, z0, x1, z1, h | (x, z) → h)      alles in Koordinaten des Rätsels, auch schräg gestellt
//                          collider(…, { x, z, ry }): das Rechteck liegt um (x | z) gedreht. Was sich mit schiebe bewegt, schiebt auch eine stehende Figur beiseite.
//   klang(name, [x, y, z], { vol, rate, delay }) · nach(s, fn) · fahre(s, fn(k 0…1), fertig) · welt([x, y, z]) → Vector3 · lokal(Vector3)
//   schilder([{ text, w, h, x, y, z, ry, rx, fg, bg }])   alle Beschriftungen in einem Zeichenaufruf; unbenutzt = unsichtbar. Liefert { setze(i, text) }
//   fleck(r) → { setze(x, y, z, k), weg() }   weicher Schatten am Boden für Bewegliches (Koordinaten des Rätsels, alle zusammen ein Zeichenaufruf)
//   zurueck()              alles auf Anfang: Dinge fliegen heim, Schlösser, Deckel, Griffe, Raster und Marken stehen wie zu Beginn. Eigenes stellt load() mit dem Stand kurz nach make, oder das Rätsel liefert zurueck().
//   glocke({ pos, ry })    Glöckchen am Pfosten, das zurueck() auslöst (zweimal läuten). Gehört an jedes Rätsel, in dem man sich festfahren kann, etwa durch Schlösser ohne Schlüssel.
//   unterwegs(true/false)  solange etwas von selbst abläuft: gespeichert bleibt der Stand davor (die Bahn ruft es selbst)
//   load() · store(d) · merke()                                     teil(name, { save, load }) meldet eigene Bausteine beim Spielstand an
//   ding, satz, platz (tragen.js) · griff (griff.js) · raster (raster.js) · bahn (bahn.js) · zuordnung (zuordnung.js)
import * as THREE from 'three';
import { I as EINGABE, sag } from '../game/eingabe.js';
import { Kit, BAKED } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { createTragen } from './tragen.js';
import { createGriffe } from './griff.js';
import { raster } from './raster.js';
import { bahn } from './bahn.js';
import { zuordnung } from './zuordnung.js';
import { createSitze } from './sitz.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UNSICHTBAR = new THREE.MeshBasicMaterial({ visible: false });
export const weich = k => k * k * (3 - 2 * k);

export function createRaum(host) {
  const { scene, camera, E, api, audio, state, player: P, toast } = host, ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = new Map(), daten = (state.raum ||= {}), tasten = {}; let gestartet = false, schmutzig = 0, halten = null, zielX = 1e9, zielZ = 1e9, zielNeu = true;
  const R = { targets: [], items, host, ruhig, tasten, get haelt() { return !!R.griffe.aktiv || R.griffe.nachlauf > 0; }, neueZiele() { zielNeu = true; } };

  // ------------------------------------------------------------ Anzeige: Tasche und Griffzeile
  const hud = document.createElement('div'); hud.id = 'raumhud'; hud.innerHTML = '<div class="tasche" aria-label="Tasche"></div>'; R.hud = hud;
  if (!document.getElementById('raumcss')) { const s = document.createElement('style'); s.id = 'raumcss'; document.head.append(s); s.textContent = `
    #raumhud { pointer-events:none; color:var(--text, #f3e8cf); } #raumhud .tasche { display:none; align-items:center; gap:.5rem; justify-content:center; min-height:4.4rem; box-sizing:border-box; padding:.4rem .8rem; border-radius:.5rem; background:rgba(8,10,16,.8); } #raumhud .tasche.an { display:flex; }
    #raumhud .fach { box-sizing:border-box; min-width:3.2rem; padding:0 .3rem; flex:none; height:3.2rem; border:1px solid rgba(232,192,104,.3); border-radius:.5rem; display:flex; align-items:center; justify-content:center; } #raumhud .fach.voll { border-color:rgba(232,192,104,.6); } #raumhud .fach.gewaehlt { border:.15rem solid var(--gold, #e8c068); background:rgba(58,46,26,.9); }
    #raumhud .fach i { font-style:normal; min-width:2.2rem; height:2.2rem; padding:0 .2rem; box-sizing:border-box; border-radius:.45rem; display:flex; align-items:center; justify-content:center; font:700 1.25rem/1 Cinzel, Georgia, serif; color:#23160a; box-shadow:inset 0 2px 0 rgba(255,255,255,.35), inset 0 -4px 0 rgba(0,0,0,.28), 0 1px 3px #000; } #raumhud .fach i.lang { font:700 1rem/1 var(--lese, Georgia), Georgia, serif; padding:0 .4rem; } #raumhud .fach i.rund { border-radius:50%; } #raumhud .fach i.hell { color:#fff4d8; text-shadow:0 1px 2px #000; }
    #raumhud .name { font:600 1.15rem/1.2 var(--lese, Georgia), Georgia, serif; padding:0 .4rem; max-width:22rem; min-width:9rem; } @container (max-width:46rem) { #raumhud .fach:not(.voll) { display:none; } } @container (max-width:41rem) { #raumhud .name { display:none; } } @container (max-width:31rem) { #raumhud .tasche { gap:.15rem; padding:.4rem; } #raumhud .fach { padding:0 .1rem; } #raumhud .fach i.lang { padding:0 .2rem; } }`; }
  // ------------------------------------------------------------ Schattenflecken: ein Instanznetz für alle Rätsel
  const FN = 160, fleckTex = (() => { const N = 64, d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const x = (i % N + 0.5) / N * 2 - 1, y = (Math.floor(i / N) + 0.5) / N * 2 - 1, r = Math.min(1, Math.hypot(x, y)); d[i * 4 + 3] = 255 * Math.pow(1 - r, 1.5) * 0.85; } const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const flecken = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: fleckTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), FN), M4 = new THREE.Matrix4(), weg = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -999, 0); let fn = 0; const frei = [];
  flecken.frustumCulled = false; flecken.renderOrder = 1; flecken.raycast = () => {}; flecken.userData.dyn = flecken.userData.noAO = true; flecken.name = 'raumflecken'; for (let i = 0; i < FN; i++) flecken.setMatrixAt(i, weg); flecken.count = 0; flecken.visible = false; scene.add(flecken);
  const neuerFleck = (r, matrix) => { const i = frei.pop() ?? (fn < FN ? fn++ : -1), v = V(); flecken.count = fn; flecken.visible = true;
    const set = m => { if (i < 0) return; flecken.setMatrixAt(i, m); flecken.instanceMatrix.needsUpdate = true; };
    return { setze(x, y, z, k = 1) { v.set(x, y, z); if (matrix) v.applyMatrix4(matrix()); if (k <= 0.01) return set(weg); set(M4.makeScale(r * k, 1, r * k).setPosition(v.x, v.y + 0.012, v.z)); }, weg() { set(weg); } }; };
  R.fleck = r => neuerFleck(r);

  // ------------------------------------------------------------ Kontext eines Rätsels
  function kontext(id, platz, it) {
    const root = it.root, inv = new THREE.Matrix4(), rot = platz.ry || 0; root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
    const welt = a => V(...(a.isVector3 ? a.toArray() : a)).applyMatrix4(root.matrixWorld);
    const fertig = c => { it.koerper.push(c); P.resetNear(); return c; }, OY = root.position.y;
    const C = {
      id, root, scene, camera, E, P, api, fx: host.fx, toast, say: host.say, audio, ruhig, R, platzierung: platz, B: host.B || api.B || null, bau: new Kit(), get zustand() { return it.zustand; }, welt, lokal: v => v.clone().applyMatrix4(inv),
      netz(kit, { an = root, schatten = false, x = 0, y = 0, z = 0 } = {}) { const m = new THREE.Mesh(kit.geometry(), BAKED); m.position.set(x, y, z); m.castShadow = schatten; m.receiveShadow = true; m.userData.dyn = true; an.add(m); return m; },
      ziel(obj, d) {
        const daten = { raum: true, eintrag: it, ding: d, label: h => (!R.haelt && (it.zustand === 'aktiv' || (d.immer && it.zustand === 'geloest')) && hier(it, d) && (!d.teil || !api.istDran || it.zustand !== 'aktiv' || [].concat(d.teil).some(t => api.istDran(id, t))) ? (typeof d.label === 'function' ? d.label(h) : d.label) : null), use: h => { d.use && d.use(h); if (d.hold && !EINGABE.finger) halten = daten; /* ein Tipp endet mit dem Loslassen */ }, hold: d.hold, zieh: d.zieh, dreh: d.dreh, sitz: d.sitz, umriss: d.umriss }; const L = []; if (d.immer) it.immer = true;
        obj.traverse(o => { if (o.isMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.userData.interact = daten; it.ziele.add(o); L.push(o); } }); zielNeu = true;
        return { daten, netze: L, weg() { for (const o of L) { if (o.userData.interact === daten) delete o.userData.interact; it.ziele.delete(o); } zielNeu = true; } };
      },
      kasten([b, h, t], [x, y, z], d, { an = root, ry = 0, umriss } = {}) { const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), UNSICHTBAR); m.position.set(x, y, z); m.rotation.y = ry; an.add(m); const z0 = C.ziel(m, { ...d, umriss: d.umriss || (umriss ? () => (Array.isArray(umriss) ? umriss : [umriss]) : () => []) }); z0.netz = m; return z0; },
      collider(x0, z0, x1, z1, y0 = -0.5, y1 = 3, lage) {
        const lr = lage ? lage.ry || 0 : 0, lc = Math.cos(lr), ls = Math.sin(lr), ort = (x, z, dx = 0, dz = 0) => welt(lage ? [lage.x + x * lc + z * ls + dx, 0, lage.z - x * ls + z * lc + dz] : [x + dx, 0, z + dz]);
        if (Math.abs(Math.sin((rot + lr) * 2)) < 1e-3) { const c = E.collider(0, 0, 0, 0, OY + y0, OY + y1), set = (dx, dz) => { const a = ort(x0, z0, dx, dz), b = ort(x1, z1, dx, dz); c.x0 = Math.min(a.x, b.x); c.x1 = Math.max(a.x, b.x); c.z0 = Math.min(a.z, b.z); c.z1 = Math.max(a.z, b.z); }; set(0, 0); c.schiebe = (dx, dz) => { c.mobil = true; set(dx, dz); }; return fertig(c); }
        const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0), r = Math.min(w, d) / 2, L = Math.max(w, d) - 2 * r, n = Math.max(1, Math.ceil(L / (r * 1.1)) + 1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, list = []; // schräg stehend: eine Reihe Kreise
        for (let i = 0; i < n; i++) { const s = n > 1 ? (i / (n - 1) - 0.5) * L : 0, l = [cx + (w >= d ? s : 0), cz + (w >= d ? 0 : s)], p = ort(...l), c = E.colliderC(p.x, p.z, r, OY + y0, OY + y1); c.l = l; list.push(fertig(c)); }
        return { teile: list, set on(v) { list.forEach(c => (c.on = v)); }, get on() { return list[0].on; }, schiebe(dx, dz) { for (const c of list) { const p = ort(...c.l, dx, dz); c.mobil = true; c.cx = p.x; c.cz = p.z; } } };
      },
      colliderC(x, z, r, y0 = -0.5, y1 = 3) { const p = welt([x, 0, z]), c = E.colliderC(p.x, p.z, r, OY + y0, OY + y1); c.schiebe = (dx, dz) => { const q = welt([x + dx, 0, z + dz]); c.mobil = true; c.cx = q.x; c.cz = q.z; }; return fertig(c); },
      boden(x0, z0, x1, z1, h) { // schräg gestellt: umschließendes Rechteck anmelden und in der Höhe zurückrechnen, ob der Punkt wirklich darauf liegt
        const K = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => welt([x, 0, z])), X = K.map(p => p.x), Z = K.map(p => p.z), a = [Math.min(x0, x1) - 1e-4, Math.max(x0, x1) + 1e-4, Math.min(z0, z1) - 1e-4, Math.max(z0, z1) + 1e-4], c = Math.cos(rot), s = Math.sin(rot), px = root.position.x, pz = root.position.z, fest = typeof h !== 'function';
        E.surface(Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z), fest && Math.abs(Math.sin(rot * 2)) < 1e-3 ? OY + h : (x, z) => { const u = (x - px) * c - (z - pz) * s, w = (x - px) * s + (z - pz) * c; return u < a[0] || u > a[1] || w < a[2] || w > a[3] ? -Infinity : OY + (fest ? h : h(u, w)); }); },
      klang(name, pos, o = {}) { audio.play(name, { ...o, pos: pos ? welt(pos) : undefined }); },
      nach(s, fn) { const a = { t: s, fn }; it.uhren.push(a); return () => { a.fn = null; }; },
      fahre(s, fn, ende) { const a = { t: 0, s: Math.max(1e-3, s), fahrt: fn, fn: ende }; fn(0); it.uhren.push(a); return () => { a.fahrt = a.fn = null; a.t = 1e9; }; },
      fleck: r => neuerFleck(r, () => root.matrixWorld),
      schilder: L => schilder(C, it, L),
      hebel: o => hebel(C, it, o), glocke: o => glocke(C, it, o), zurueck: () => zurueck(it), unterwegs: an => unterwegs(it, an),
      sitz: o => R.sitz.neu(C, it, o), melde: (name, wert = true) => api.melde && api.melde(id, name, wert), nenne: (name, obj) => api.nenne && api.nenne(id, name, typeof obj === 'function' ? () => (it.unterwegs ? null : obj()) : obj) /* solange etwas fährt, schimmert nichts: Der Umriss käme nicht mit */, istDran: teil => (api.istDran ? api.istDran(id, teil) : it.zustand === 'aktiv'),
      pruefung({ ok, msg, sig } = {}) {
        if (it.zustand !== 'aktiv') return false; if (ok) { C.solve(); return true; }
        it.fails++; audio.play('fail'); api.versuch && api.versuch(id, sig ?? 'versuch' + it.fails); const satz = typeof msg === 'function' ? msg(sig) : msg; if (satz) toast(satz, { bad: true }); host.ruck && host.ruck(); return false;
      },
      solve() { if (it.zustand !== 'aktiv' || it.loest) return; it.loest = true; api.sieg && api.sieg(id); audio.play('solve'); it.uhren.push({ t: it.raetsel.solveDelay ?? 0.7, immer: true, fn: () => { it.loest = false; api.solve(id); if (it.zustand === 'aktiv') R.setSolved(id, false); } }); },
      load: () => daten[id] && daten[id].p, store(d) { it.eigen = d; C.merke(); }, merke() { if (it.laedt) return; it.neu = true; schmutzig ||= 0.4; }, teil(name, t) { it.teile[name] = t; if (it.fertig) { const d = daten[id]; d && d.t && d.t[name] !== undefined && t.load(d.t[name]); } },
    };
    C.ding = o => R.tragen.ding(C, it, o); C.satz = o => R.tragen.satz(C, it, o); C.platz = o => R.tragen.platz(C, it, o); C.griff = o => R.griffe.griff(C, it, o); C.raster = o => raster(C, o); C.bahn = o => bahn(C, o); C.zuordnung = o => zuordnung(C, o);
    return C;
  }

  // ------------------------------------------------------------ Verwaltung
  R.tragen = createTragen(R); R.griffe = createGriffe(R); R.sitz = createSitze(R);
  const hier = (it, d) => { const s = R.sitz.offen; if (d.sitz) return !s; return s ? s.it === it && d.laufen !== true && (!d.im || d.im === s.name) : !!d.laufen || !it.sitze || !it.sitze.some(x => x.o.klick); };
  R.add = (id, make, platz = {}) => {
    const root = new THREE.Group(); root.name = 'raum:' + id; root.userData.dyn = true; root.position.set(platz.x || 0, platz.y ?? E.floorAt(platz.x || 0, platz.z || 0, 1), platz.z || 0); if (!Number.isFinite(root.position.y)) root.position.y = 0; root.rotation.y = platz.ry || 0; scene.add(root); root.updateMatrixWorld(true);
    const it = { id, platz, root, zustand: 'aktiv', ziele: new Set(), koerper: [], uhren: [], teile: {}, schrift: [], hebel: [], fails: 0, nah: true }; items.set(id, it); it.ctx = kontext(id, platz, it);
    try { it.raetsel = make(it.ctx) || {}; } catch (e) { console.error(`Raumrätsel ${id} ließ sich nicht aufbauen:`, e); items.delete(id); R.tragen.vergiss(it); R.griffe.vergiss(it); for (const c of it.koerper) c.on = false; root.removeFromParent(); for (const o of it.ziele) delete o.userData.interact; return null; } // ein kaputtes Rätsel gilt als nicht gebaut, das Spiel läuft weiter
    const g = it.raetsel.group; if (g && g !== root && !g.parent) root.add(g); const bau = it.ctx.bau;
    if (bau.count) { const m = new THREE.Mesh(bau.geometry(), BAKED); m.castShadow = m.receiveShadow = true; m.userData.kit = true; m.applyMatrix4(root.matrixWorld); scene.add(m); m.updateMatrixWorld(true); if (!E._dressed) E.staticMeshes.push(m); it.bauNetz = m; }
    R.tragen.fertig(it); it.anfang = JSON.parse(JSON.stringify(stand(it))); it.fertig = true; if (gestartet) starte(it); return it;
  };
  const stand = it => { const t = {}; for (const [n, x] of Object.entries(it.teile)) t[n] = x.save(); return { p: it.raetsel.save ? it.raetsel.save() : it.eigen, t, ...(it.raetsel.v ? { v: it.raetsel.v } : {}) }; };
  // Ein Fehler in einem Rätsel soll nie das ganze Spiel anhalten: melden (jede Stelle einmal), weitermachen
  const gemeldet = new Set(), sicher = (wo, fn) => { try { return fn(); } catch (e) { const k = wo + e.message; if (!gemeldet.has(k)) { gemeldet.add(k); console.error(`Raumrätsel, ${wo}:`, e); } } };
  function zurueck(it) { if (it.zustand !== 'aktiv' || it.unterwegs) return false; if (R.griffe.aktiv && R.griffe.aktiv.it === it) R.griffe.lass(); halten = null; for (const [n, t] of Object.entries(it.teile)) if (it.anfang.t[n] !== undefined) sicher(it.id, () => t.load(it.anfang.t[n])); R.tragen.anfang(it); if (it.raetsel.zurueck) it.raetsel.zurueck(); else if (it.raetsel.load && it.anfang.p !== undefined) it.raetsel.load(JSON.parse(JSON.stringify(it.anfang.p))); E.shadowDirty = 3; it.ctx.merke(); return true; }
  // Während einer Fahrt gilt im Spielstand der Stand vor der Abfahrt. Zählt mit, damit sich Aufrufe schachteln lassen.
  function unterwegs(it, an) { if (an) { if (!it.unterwegs) { if (it.gestartet) { R.sichere(); const o = daten._dinge; it.vorher = {}; for (const d of R.tragen.dinge.values()) if (d.it === it && o[d.id] !== undefined) it.vorher[d.id] = o[d.id]; host.save(); } it.unterwegs = 0; } it.unterwegs++; } else if (it.unterwegs && !--it.unterwegs) { it.vorher = null; it.ctx.merke(); } }
  function starte(it) { // Spielstand einsetzen, dann den Zustand herstellen
    const v = it.raetsel.v, alt = v && (daten[it.id] || {}).v !== v; if (alt) { if (daten[it.id] && api.vergiss) api.vergiss(it.id); delete daten[it.id]; R.tragen.vonVorn(it); } // Stand einer anderen Fassung
    const d = daten[it.id]; it.laedt = true; try { if (d) { it.eigen = d.p; for (const [n, t] of Object.entries(it.teile)) if (d.t && d.t[n] !== undefined) t.load(d.t[n]); if (d.p !== undefined && it.raetsel.load) it.raetsel.load(d.p); } } catch (e) { console.warn('Spielstand von', it.id, 'nicht lesbar:', e); }
    it.gestartet = true; sicher(it.id, () => R.tragen.lade(it)); const z = it.wunsch || (api.isSolved(it.id) ? 'geloest' : api.unbenutzt && api.unbenutzt(it.id) ? 'unbenutzt' : api.zustand && api.zustand(it.id) === 'wartet' ? 'wartet' : 'aktiv'); sicher(it.id, () => { if (z === 'geloest') geloest(it, true); else if (z === 'unbenutzt') unbenutzt(it); else if (z === 'wartet') wartet(it, true, true); }); it.laedt = false; zielNeu = true;
  }
  R.start = () => { if (gestartet) return; gestartet = true; for (const it of items.values()) starte(it); };
  const beruhige = it => { if (R.griffe.aktiv && R.griffe.aktiv.it === it) R.griffe.lass(); if (halten && halten.eintrag === it) halten = null; for (const h of it.hebel) h.ende(it.zustand === 'geloest'); };
  function geloest(it, still) { if (it.zustand === 'geloest') return; it.zustand = 'geloest'; beruhige(it); it.raetsel.setSolved && it.raetsel.setSolved(!!still); R.tragen.raeume(it, still); E.shadowDirty = 3; zielNeu = true; if (!still) it.ctx.merke(); }
  function wartet(it, an, still) { if (it.zustand !== (an ? 'aktiv' : 'wartet')) return; it.zustand = an ? 'wartet' : 'aktiv'; if (an) beruhige(it); else for (const h of it.hebel) h.bereit && h.bereit(); it.raetsel.setWartet && it.raetsel.setWartet(an, !!still); E.shadowDirty = 3; zielNeu = true; }
  function unbenutzt(it) { if (it.zustand !== 'aktiv' && it.zustand !== 'wartet') return; it.zustand = 'unbenutzt'; beruhige(it); it.schrift.forEach(o => (o.visible = false)); R.tragen.raeume(it, true, true); it.raetsel.setUnbenutzt && it.raetsel.setUnbenutzt(); zielNeu = true; }
  R.has = id => items.has(id); R.wo = id => { const it = items.get(id), w = it && it.raetsel.wo; return typeof w === 'function' ? w() : w || null; }; R.zustand = id => items.get(id)?.zustand ?? null;
  R.stufe = id => { const f = items.get(id)?.raetsel.stufe; return f ? f() : null; }; // Zwischenstand für den Aufgabentext (SCHRITTE_… stufen)
  R.setSolved = (id, still = false) => { const it = items.get(id); if (!it) return; if (!it.gestartet) it.wunsch = 'geloest'; else geloest(it, still); };
  R.setUnbenutzt = id => { const it = items.get(id); if (!it) return; if (!it.gestartet) it.wunsch = 'unbenutzt'; else unbenutzt(it); };
  R.setWartet = (id, an, still = false) => { const it = items.get(id); if (it && it.gestartet) sicher(id, () => wartet(it, an, still)); }; // vor dem Start fragt starte() selbst
  R.testSolve = async id => { const it = items.get(id); R.start(); if (!it || it.zustand !== 'aktiv') return; it.test = true; try { await it.raetsel.testSolve(); } finally { it.test = false; } };
  R.umriss = h => { if (!h || !h.it || !h.it.raum) return []; const L = h.it.umriss ? h.it.umriss(h.hit || {}) : [h.obj]; return (L || []).filter(Boolean); };
  R.sichere = () => { for (const it of items.values()) if (it.neu && !it.unterwegs) { it.neu = false; sicher(it.id, () => { daten[it.id] = JSON.parse(JSON.stringify(stand(it))); }); } daten._dinge = R.tragen.save(); schmutzig = 0; };
  R.merke = () => { schmutzig ||= 0.4; };

  // ------------------------------------------------------------ Eingaben. Das Loslassen von Tasten verfolgt R selbst, main.js muss nur R.key(e) bei keydown fragen.
  addEventListener('keyup', e => { delete tasten[e.code]; if (e.code === 'KeyE') halten = null; }, true); addEventListener('mouseup', e => { if (e.button === 0) halten = null; }, true); addEventListener('blur', () => { for (const k in tasten) delete tasten[k]; halten = null; });
  addEventListener('beforeunload', () => { if (schmutzig) R.sichere(); }, true);
  R.key = e => { const c = e.code; if (R.griffe.aktiv) return R.griffe.key(e, tasten); if (e.repeat) return false; tasten[c] = true; return false; };
  R.lass = nachlauf => R.griffe.lass(nachlauf);
  let modus = 0; addEventListener('wheel', e => { modus = e.deltaMode; }, { capture: true, passive: true }); // Firefox zählt in Zeilen
  R.wheel = dy => { if (R.griffe.aktiv) return R.griffe.wheel(dy, modus); return false; };
  const strahl = new THREE.Raycaster(), mitte = new THREE.Vector2(); strahl.far = 3.4;
  function gehalten(dt) { if (!halten) return; if (R.haelt || halten.eintrag.zustand !== 'aktiv') { halten = null; return; } strahl.setFromCamera(host.sitz?.punkt ? host.sitz.punkt() : mitte, camera); strahl.far = R.sitz.offen ? 60 : 3.4; const h = strahl.intersectObjects(R.targets, false).find(x => x.object.userData.interact === halten); if (h) halten.hold(dt, h); }

  const nahe = (o, p) => { const s = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); return tv.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(p) < 9 + s.radius; };
  R.update = (dt, t) => {
    R.start(); const p = camera.position;
    if (zielNeu || Math.abs(p.x - zielX) + Math.abs(p.z - zielZ) > 1.5) { zielNeu = false; zielX = p.x; zielZ = p.z; R.targets.length = 0; for (const it of items.values()) if (it.zustand === 'aktiv' || it.immer) { for (const o of it.ziele) if (o.isInstancedMesh || o.userData.sammel || nahe(o, p)) R.targets.push(o); if (it.bauNetz && nahe(it.bauNetz, p)) R.targets.push(it.bauNetz); } /* Tische, Mauern und Böcke des Rätsels: ohne Aktion, sie versperren nur die Sicht */ }
    for (const it of items.values()) {
      const d = Math.hypot(it.root.position.x - p.x, it.root.position.z - p.z), r = it.platz.radius || 8, vis = d < (it.platz.maxDist || 55) + r; if (it.root.visible !== vis) it.root.visible = vis; it.nah = it.test || d < 24 + r; // weiter weg ruht das Rätsel
      if (it.uhren.length) { const L = it.uhren; it.uhren = []; for (const a of L) sicher(it.id, () => { if (a.s) { a.t += dt; const k = Math.min(1, a.t / a.s); if (a.fahrt) a.fahrt(k); if (k < 1) it.uhren.push(a); else a.fn && a.fn(); } else if ((a.t -= dt) > 0) it.uhren.push(a); else a.fn && a.fn(); }); }
      if (it.nah) { for (const h of it.hebel) sicher(it.id, () => h.update(dt)); if (it.raetsel.update) sicher(it.id, () => it.raetsel.update(dt, t, d < 10)); }
    }
    sicher('Sitz', () => R.sitz.update(dt, t)); sicher('Griffe', () => R.griffe.update(dt, t, tasten)); sicher('Halten', () => gehalten(dt)); sicher('Tragen', () => R.tragen.update(dt, t));
    if (schmutzig && (schmutzig -= dt) <= 0) { R.sichere(); host.save(); }
  };
  const tv = V(); return R;
}

// ---------------------------------------------------------------- Prüfhebel zum Umlegen. Stand- oder Wandhebel; der Sockel steckt in ctx.bau, der Arm ist ein Zeichenaufruf.
function hebel(C, it, { pos = [0, 0, 0], ry = 0, art = 'boden', label = 'Hebel umlegen', pruefe, onZug, s = 1, kollision = true } = {}) {
  const [x, y, z] = pos, k = C.bau, I = MAT.iron, W = MAT.woodDark, piv = new THREE.Group(), A = new Kit(), wand = art === 'wand', L = (wand ? 0.42 : 0.86) * s, hy = wand ? 0 : 0.34 * s;
  if (wand) { k.at(x, y, z, 0, ry).box(0.24, 0.56, 0.05, W, { z: 0.025, seed: x + 1 }); for (const q of [-0.21, 0.21]) k.box(0.27, 0.05, 0.02, I, { y: q, z: 0.06, topX: 0.125 }); for (const q of [-0.05, 0.05]) k.box(0.022, 0.3, 0.05, I, { x: q, z: 0.075 }); }
  else { // Steinsockel, zwei Eisenwangen mit Bogen, darin die Achse
    k.at(x, y, z, 0, ry).box(0.62 * s, 0.13 * s, 0.86 * s, MAT.merlon, { y: 0.065 * s, topX: 0.28 * s, topZ: 0.4 * s, seed: x + z }); for (const q of [-1, 1]) { k.box(0.035 * s, 0.3 * s, 0.34 * s, I, { x: q * 0.085 * s, y: 0.26 * s, topZ: 0.07 * s }); for (let i = 0; i < 9; i++) { const a = -1.12 + i * 0.28, m = k.m.clone(); k.m.multiply(M_.makeRotationX(a).setPosition(q * 0.085 * s, (0.3 + Math.cos(a) * 0.2) * s, Math.sin(a) * 0.3 * s)); k.nm.setFromMatrix4(k.m); k.box(0.034 * s, 0.035 * s, 0.1 * s, I, { tint: i % 2 ? 1.5 : 1.25 }); k.m.copy(m); k.nm.setFromMatrix4(m); } }
    k.at(x, y + hy, z, 0, ry, Math.PI / 2, 'YXZ').lathe([[0.03 * s, -0.13 * s], [0.03 * s, 0.13 * s]], 8, I, { tint: 1.4 }); if (kollision) C.colliderC(x, z, 0.36 * s, y - 0.2, y + 1.1); }
  A.box(0.045 * s, L, 0.026 * s, I, { y: L / 2, topX: 0.015 * s, tint: 1.15 }); A.lathe([[0.05 * s, -0.045], [0.06 * s, 0], [0.05 * s, 0.045]], 8, I, {}); A.at(0, L - 0.02, 0).lathe([[0.001, -0.1 * s], [0.022 * s, -0.1 * s], [0.031 * s, 0], [0.024 * s, 0.1 * s], [0.034 * s, 0.13 * s], [0.02 * s, 0.17 * s], [0.001, 0.175 * s]], 9, surfRot);
  piv.position.set(x, y + hy, z); piv.rotation.order = 'YXZ'; piv.rotation.y = ry; if (wand) piv.position.add(V(0, 0, 0.075).applyAxisAngle(V(0, 1, 0), ry)); C.root.add(piv); const arm = C.netz(A, { an: piv }); if (wand) arm.castShadow = false;
  const auf = wand ? 0.75 : -0.62, ab = wand ? 2.35 : 0.72; let a = auf, zu = auf, v = 0, phase = 'ruhe', warte = 0; piv.rotation.x = a;
  const ziehe = () => { if (phase !== 'ruhe') return; phase = 'runter'; zu = ab; C.klang('lever', [x, y + 0.8, z]); C.P.kick = Math.max(C.P.kick, 0.25); };
  const unten = async () => { phase = 'pruefe'; C.klang('metal', [x, y + 0.6, z], { vol: 0.7, rate: 0.8 }); if (onZug) { onZug(); if (!pruefe) { warte = 0.35; phase = 'warte'; return; } } let r; try { r = await pruefe(); } catch (e) { console.error(e); r = { ok: false }; } if (it.zustand !== 'aktiv') return; if (!C.pruefung(r)) { warte = 0.25; phase = 'warte'; } else phase = 'fest'; };
  const H = { arm: piv, ziehe, get ruht() { return phase === 'ruhe'; }, bereit() { phase = 'ruhe'; zu = auf; }, ende(g) { phase = 'fest'; if (g && pruefe) { zu = a = ab; piv.rotation.x = ab; } },
    update(dt) { if (phase === 'warte' && (warte -= dt) <= 0) { phase = 'ruhe'; zu = auf; C.klang('ratchet', [x, y + 0.6, z], { vol: 0.6 }); }
      if (Math.abs(a - zu) > 1e-3 || Math.abs(v) > 1e-2) { const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { v += (-(a - zu) * (phase === 'runter' ? 130 : 70) - v * (C.ruhig ? 20 : 11)) * h; a += v * h; if (a > ab && ab > auf) { a = ab; if (v > 0) v *= -0.18; } } piv.rotation.x = a; }
      if (phase === 'runter' && Math.abs(a - ab) < 0.05) { E_schatten(C); unten(); } } };
  const mitte = wand ? [x, y + 0.05, z] : [x, y + 0.72 * s, z], g = [wand ? 0.42 : 0.62 * s, wand ? 0.95 : 1.35 * s, wand ? 0.5 : 1.05 * s]; H.ziel = C.kasten(g, mitte, { label: () => (phase === 'ruhe' ? label : null), use: ziehe }, { ry, umriss: arm }); it.hebel.push(H); return H;
}
// ---------------------------------------------------------------- Glöckchen: alles auf Anfang. Pfosten in ctx.bau, die Glocke ist ein Zeichenaufruf.
function glocke(C, it, { pos: [x, y, z] = [0, 0, 0], ry = 0 } = {}) {
  const k = C.bau, D = MAT.woodDark, I = MAT.iron, q = new Kit(), piv = new THREE.Group(); k.at(x, y, z, 0, ry).box(0.3, 0.1, 0.3, MAT.merlon, { y: 0.05, topX: 0.12, topZ: 0.12, seed: x + 2 }).box(0.09, 1.5, 0.09, D, { y: 0.8, seed: 3 }).box(0.36, 0.07, 0.07, D, { x: 0.14, y: 1.5, seed: 5 }).box(0.03, 0.09, 0.03, I, { x: 0.27, y: 1.44 }); C.colliderC(x, z, 0.14, y, y + 1.6);
  q.lathe([[0.1, -0.24], [0.105, -0.225], [0.075, -0.17], [0.062, -0.1], [0.045, -0.05], [0.001, -0.035]], 14, MAT.gold, { tint: 0.95 }).lathe([[0.001, -0.262], [0.02, -0.25], [0.02, -0.225], [0.001, -0.21]], 8, I, {}).box(0.02, 0.05, 0.02, I, { y: -0.02, tint: 1.4 }).box(0.007, 0.16, 0.007, MAT.hay, { y: -0.33 }).box(0.022, 0.03, 0.022, MAT.cloth, { y: -0.42, tint: 1.3 });
  piv.position.set(x + 0.27 * Math.cos(ry), y + 1.41, z - 0.27 * Math.sin(ry)); piv.rotation.order = 'YXZ'; piv.rotation.y = ry; C.root.add(piv); const m = C.netz(q, { an: piv }), o = [piv.position.x, piv.position.y - 0.2, piv.position.z]; let a = 0, v = 0, scharf = 0;
  C.kasten([0.34, 0.6, 0.34], [piv.position.x, piv.position.y - 0.2, piv.position.z], { label: () => (it.unterwegs ? null : scharf > 0 ? 'Noch einmal läuten: alles auf Anfang' : 'Glocke läuten'), use() { v += C.ruhig ? 1 : 5; C.klang('chime', o, { vol: 0.7 }); if (scharf > 0) { scharf = 0; C.zurueck(); C.toast('Alles steht wieder an seinem Anfangsplatz.'); } else { scharf = 4; C.toast('Läute noch einmal, dann kommt alles an seinen Anfangsplatz zurück.'); } } }, { ry, umriss: m });
  it.hebel.push({ ende() {}, update(dt) { scharf -= dt; if (Math.abs(a) + Math.abs(v) < 1e-3) return; const h = Math.min(dt, 0.05) / 4; for (let i = 0; i < 4; i++) { v += (-a * 60 - v * 1.6) * h; a += v * h; } piv.rotation.x = a; } });
}
const E_schatten = C => { C.E.shadowDirty = Math.max(C.E.shadowDirty, 1); };
const surfRot = MAT.cloth, M_ = new THREE.Matrix4();

// ---------------------------------------------------------------- Beschriftungen: ein Bild, ein Netz, ein Zeichenaufruf für alle Schilder eines Rätsels
export function schilder(C, it, L) {
  const px = 220, pad = 6, R0 = []; let X = 0, Y = 0, zh = 0, W = 1024; for (const s of L) { const w = Math.min(W, Math.ceil(s.w * px * (s.fein || 1))), h = Math.ceil(s.h * px * (s.fein || 1)); if (X + w > W) { X = 0; Y += zh + pad; zh = 0; } R0.push([X, Y, w, h]); X += w + pad; zh = Math.max(zh, h); }
  const H = THREE.MathUtils.ceilPowerOfTwo(Y + zh), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const male = (i, text) => { text = sag(text); const s = L[i], [a, b, w, h] = R0[i]; s.text = text; x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.clearRect(a, b, w, h); if (s.bg) { x.fillStyle = s.bg; x.fillRect(a, b, w, h); for (let j = 0; j < w * h / 700; j++) { x.fillStyle = `rgba(${j % 2 ? '0,0,0' : '255,240,210'},.05)`; x.fillRect(a + (j * 37.7) % w, b + (j * 53.3) % h, 14, 2); } x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 5; x.strokeRect(a + 2, b + 2, w - 4, h - 4); }
    const T = String(text).split('\n'); let f = h * 0.72 / T.length; const font = () => (x.font = `${s.gewicht || 700} ${f}px ${s.schrift || 'Cinzel, Georgia, serif'}`); font(); const m = Math.max(...T.map(l => x.measureText(l).width)); if (m > w * 0.9) { f *= w * 0.9 / m; font(); } x.fillStyle = s.fg || '#f0dfb4'; x.textAlign = 'center'; x.textBaseline = 'middle'; T.forEach((l, j) => x.fillText(l, a + w / 2, b + h / 2 + (j - (T.length - 1) / 2) * f * 1.12 + f * 0.05)); x.restore(); tex.needsUpdate = true; };
  const p = [], u = [], n = [], ix = [], M = new THREE.Matrix4(), N = V(), v = V(); L.forEach((s, i) => { const [a, b, w, h] = R0[i]; M.makeRotationFromEuler(new THREE.Euler(s.rx || 0, s.ry || 0, 0, 'YXZ')).setPosition(s.x || 0, s.y || 0, s.z || 0); N.set(0, 0, 1).transformDirection(M); const o = p.length / 3; for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(q * s.w / 2, r * s.h / 2, 0).applyMatrix4(M); p.push(v.x, v.y, v.z); n.push(N.x, N.y, N.z); u.push((a + (q + 1) / 2 * w) / W, 1 - (b + (1 - r) / 2 * h) / H); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); male(i, s.text); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.userData.dyn = m.userData.noOutline = true; m.receiveShadow = true; m.raycast = () => {}; C.root.add(m); if (it) { it.schrift.push(m); if (it.zustand === 'unbenutzt') m.visible = false; } return { netz: m, setze: (i, t) => { if (L[i].text !== t) male(i, t); } };
}

export const DEMOS = {
  // drei Zustände, Hebel mit Klemmen, Schilder, eigener Spielstand: Lampenbrett, bei dem genau die Zweierpotenzen von 5 leuchten sollen
  hebel(ctx) {
    const an = [0, 0, 0], k = ctx.bau, lampen = []; k.at(0, 0, 0).box(1.7, 0.86, 0.5, MAT.merlon, { y: 0.43, seed: 4 }).box(1.86, 0.1, 0.62, MAT.woodDark, { y: 0.91 }); ctx.collider(-0.9, -0.3, 0.9, 0.3, 0, 1);
    for (let i = 0; i < 3; i++) { const q = new Kit(); q.lathe([[0.001, 0], [0.13, 0], [0.15, 0.05], [0.11, 0.09], [0.001, 0.1]], 12, MAT.gold); const m = ctx.netz(q, { x: -0.55 + i * 0.55, y: 0.96 }); lampen.push(m); ctx.ziel(m, { label: () => (an[i] ? 'Knopf lösen' : 'Knopf drücken'), use: () => { an[i] ^= 1; zeig(); ctx.klang('click', [m.position.x, 1, 0]); ctx.merke(); } }); }
    const zeig = () => lampen.forEach((m, i) => { m.position.y = an[i] ? 0.915 : 0.96; S.setze(i, an[i] ? '1' : '0'); });
    const S = ctx.schilder([4, 2, 1].map((w, i) => ({ text: '0', w: 0.3, h: 0.3, x: -0.55 + i * 0.55, y: 0.6, z: 0.262, bg: '#2a2119' })).concat([{ text: 'Stelle die 5 ein', w: 1.5, h: 0.2, x: 0, y: 0.25, z: 0.262, bg: '#3a2c1d' }]));
    const h = ctx.hebel({ pos: [1.55, 0, 0.1], pruefe: () => ({ ok: an.join('') === '101', msg: 'Die Bolzen greifen nicht. Rechne die Stellenwerte zusammen.' }) });
    return { wo: 'Am Brett im Hof sind drei Knöpfe zu stellen.', save: () => an, load(d) { d.forEach((v, i) => (an[i] = v)); zeig(); }, setSolved() { an.splice(0, 3, 1, 0, 1); zeig(); }, testSolve: () => { an.splice(0, 3, 1, 0, 1); zeig(); h.ziehe(); return new Promise(r => setTimeout(r, 2200)); } };
  },
};
