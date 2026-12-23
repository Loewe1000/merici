// Tragen: Dinge und Plätze. E nimmt und legt ab, Kleines kommt in die Tasche (fünf Fächer, Q wechselt), Großes trägt man in beiden Händen (eins, dann langsamer).
// Abgelegt wird nur auf Plätzen, deshalb geht nichts verloren. Gespeichert wird allein die Zuordnung Ding → Platz.
//
// ctx.platz({ name, pos: [x, y, z], ry, rx, an, nimmt, hit: [b, h, t], hitY, label, umriss, fleck, fest, aus, darf, onSetze, onNimm, onLiegt }) → Platz
//   pos      Punkt, auf dem das Ding steht (sein Ursprung = Standfläche) · an: bewegliches Elternteil (Object3D im Rätsel), das Ding fährt dann mit
//   nimmt    Art (Text), Liste von Arten oder Funktion(ding). Nur nach der Art prüfen, nie nach „richtig“.
//   hit      Größe der unsichtbaren Klickfläche um den Platz · label  „Stein ins Fach legen“ (Text oder Funktion(ding))
//   umriss   Netz, das beim Zielen aufleuchtet; ohne Angabe zeigt der goldene Umriss, wo das Ding zu stehen käme
//   fest()   true: das Ding darauf lässt sich gerade nicht nehmen · aus() true: der Platz ist gerade gar nicht da (Deckel zu) · fleck: Halbmesser des Schattens (0 = keiner)
//   werkzeug(inHand, darauf) → Text oder null, onWerkzeug(inHand, darauf, platz): E benutzt das getragene Ding am liegenden, z. B. Schlüssel am Schloss
//   darf(ding) → true oder ein Satz, warum es hier gerade nicht hin darf („Der Schlüssel liegt noch in der Truhe.“). Erst beim Drücken geprüft, nie nach „richtig“.
//   onSetze(ding, platz), onNimm(ding, platz) sofort · onLiegt(ding, platz) sobald es aufgesetzt hat
//   fluechtig  true: Das Ding hängt hier nur für eine Probe. Nach dem Laden liegt es wieder zu Hause.
//   Platz: { name, ding (oder null), id, sperre (Feld: true = nimmt nichts an) }
//
// ctx.ding({ name, kit | obj, platz, art, gross, gewicht, klang, was, label, zeichen, farbe, rund, hand, bleibt, daten, onNimm }) → Ding
//   kit/obj  Form mit dem Ursprung in der Mitte der Standfläche · platz: Anfangsplatz (Platz oder Name)
//   was      Wenfall mit Artikel: „den Stein A“. Beschriftungen lassen ihn weg („Stein A nehmen“), titel(ding) liefert die Kurzform · gewicht 0 (Feder) … 1 (Truhe): Tempo, Klang, Laufen
//   zeichen, farbe, rund   Bild im Taschenfach · hand { s, x, y, z, rx, ry, rz, faust: [x, y, z] }: Lage in der Hand, faust = Handschuh neben dem Ursprung · bleibt: bleibt nach dem Lösen in der Tasche
//   Ding: { name, art, daten, wo: 'platz' | 'tasche' | 'hand', platz, setze(platz, still), nachHause(still), sperre (true: nicht nehmbar) }
//
// ctx.satz({ name, kit, dinge: [{ name, platz, zeichen, tint, … }], text: { w, h, x, y, z, rx, ry, fg }, …gemeinsame Angaben }) → [Ding, …]
//   Viele gleiche Stücke (Buchstabensteine, Figuren) mit eigener Aufschrift. Alle Sätze eines Rätsels zusammen: zwei Zeichenaufrufe (Formen, Aufschriften), egal wie viele.
//   beiwerk: { kit, lage(ding) → Matrix4 }   ein bewegliches Teil an jedem Stück (Bügel eines Schlosses). Nach einer Änderung ding.frisch() rufen.
//
// R.tragen: tasche (5 × Ding | null), wahl, hand (großes Ding | null), jetzt (was E ablegen würde), nimm(ding), setze(platz), dinge, plaetze
import * as THREE from 'three';
import { Kit, BAKED, surf } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { Sammel, Schriftbild, maleZelle } from './sammel.js';

export const FAECHER = 5;
// „den Stein A“ → „Stein A“ für Beschriftungen und Tasche
export const titel = d => d.o.titel || d.was.replace(/^(den|die|das|dem|einen|eine|ein) /, '');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), EINS = V(1, 1, 1), EINHEIT = new THREE.Matrix4(), WEG = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -999, 0);
const KLANG = { stein: 'stone', holz: 'wood', metall: 'metal', papier: 'paper', glas: 'chime' };

// Schriftbild für viele kleine Aufschriften: Zellen in einem Bild, je Instanz (oder Ecke) wählt aZelle = [u0, v0, Breite, Höhe] den Ausschnitt
export function zeichenAtlas(texte, { px = 96, fg = '#f0dfb4', bg = null, schrift = 'Cinzel, Georgia, serif', seite = 1, rand = null } = {}) {
  const T = [...new Set(texte.map(String))], n = Math.max(1, T.length), w = Math.round(px * seite), sp = Math.max(1, Math.min(n, Math.floor(1024 / w))), zl = Math.ceil(n / sp), c = document.createElement('canvas'); c.width = sp * w; c.height = zl * px; const x = c.getContext('2d');
  T.forEach((s, i) => maleZelle(x, s, i % sp * w, Math.floor(i / sp) * px, w, px, { fg, bg, schrift, rand }));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aZelle;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = aZelle.xy + uv * aZelle.zw;'); }; mat.customProgramCacheKey = () => 'cc-zelle';
  return { mat, zelle: s => { const i = Math.max(0, T.indexOf(String(s))); return [(i % sp) / sp, 1 - (Math.floor(i / sp) + 1) / zl, 1 / sp, 1 / zl]; } };
}

export function createTragen(R) {
  const { host } = R, { camera, player: P, E, toast } = host, ruhig = R.ruhig, dinge = new Map(), plaetze = new Map(), sammlungen = [];
  const T = { dinge, plaetze, tasche: Array(FAECHER).fill(null), wahl: 0, hand: null, get jetzt() { return T.hand || T.tasche[T.wahl]; } };
  // Hände: Tragelage vor der Kamera. Alles ist verkleinert und nah am Auge, so schneidet es nie in Wände.
  const hand = new THREE.Group(), NAH = 0.36; hand.scale.setScalar(NAH); hand.userData.dyn = true; hand.name = 'haende'; camera.add(hand); const faeuste = handschuhe(); hand.add(faeuste); let zeigt = null, wippe = 0, wv = 0, letztYaw = null, lag = 0;
  const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p1 = V(), p2 = V(), s1 = V(), s2 = V(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), fluege = new Set();

  // ------------------------------------------------------------ Lage in der Welt
  const ruhe = (d, p, out) => { p.an.updateWorldMatrix(true, false); return out.compose(p.pos, q1.setFromEuler(e1.set(p.rx, p.ry, 0, 'YXZ')), EINS).premultiply(p.an.matrixWorld); };
  function lege(d, m) { // Netz(e) des Dings an eine Weltlage bringen
    if (d.satz) { const { S, k, t, b, tm, beiLage } = d.satz; S.K.lage(k, m); if (t >= 0) S.T.lage(t, m && m2.multiplyMatrices(m, tm)); if (b >= 0) S.K.lage(b, m && m2.multiplyMatrices(m, beiLage(d))); d.lage.copy(m || WEG); return; }
    d.lage.copy(m); d.obj.visible = true; if (d.obj.parent !== d.C.scene) d.C.scene.add(d.obj); m.decompose(d.obj.position, d.obj.quaternion, d.obj.scale);
  }
  const verberge = d => { if (d.satz) lege(d, null); else { d.obj.removeFromParent(); d.obj.visible = false; } if (d.fleck) d.fleck.weg(); };
  const setzeFleck = (d, p, k = 1) => { const r = p.fleck ?? d.o.fleck; if (r === 0) { d.fleck?.weg(); return; } d.fleck ||= R.fleck(1); p1.setFromMatrixPosition(d.lage); d.fleck.setze(p1.x, p1.y, p1.z, k * (r || d.radius * 1.25)); };
  // Handfassung: Einzelstücke wandern selbst in die Hand, Stücke eines Satzes bekommen dort eine Kopie
  function inHand(d) { if (d.obj) return d.obj; if (!d.kopie) { const g = (d.kopie = new THREE.Group()), s = d.satz, a = (d.kopieS = new Sammel()); a.teil(s.geo, { tint: s.tint }); if (s.b >= 0) a.teil(s.beiGeo, { m: s.beiLage(d) }); a.bau(); g.add(a.netz); if (s.t >= 0) { const b = new THREE.Mesh(s.tgeo, s.S.B.mat); b.applyMatrix4(s.tm); g.add(b); } g.traverse(o => { o.raycast = () => {}; }); } return d.kopie; }
  function geister(d, m) { // Netze ohne eigenes Bild, nur für den goldenen Umriss
    if (!d.geist) { d.geist = []; const G = (g, l, t) => { const x = new THREE.Mesh(g, BAKED); x.l = l; x.t = t; x.matrixAutoUpdate = false; d.geist.push(x); }; if (d.satz) G(d.satz.geo, EINHEIT); else { const inv = new THREE.Matrix4(); d.obj.updateWorldMatrix(true, true); inv.copy(d.obj.matrixWorld).invert(); d.obj.traverse(o => { if (!o.isMesh || o.material.visible === false || o.userData.noOutline) return; const l = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), S = o.userData.sammel; if (S) for (const t of S.T) G(t.geo, l, t); else G(o.geometry, l); }); } }
    for (const x of d.geist) { x.matrixWorld.multiplyMatrices(m, x.l); if (x.t) x.matrixWorld.multiply(x.t.m); x.matrix.copy(x.matrixWorld); } return d.geist;
  }

  // ------------------------------------------------------------ Bewegung: Bogen, Aufsetzen, kleines Nachgeben
  function fliege(d, p, still, ab) { // ab: Weltlage, von der aus es losfliegt (sonst aus der Hand)
    d.wo = 'platz'; d.platz = p; p.ding = d; if (still) { fluege.delete(d); d.flug = null; lege(d, ruhe(d, p, m1)); setzeFleck(d, p); return; }
    const von = new THREE.Matrix4(), o = inHand(d); camera.updateWorldMatrix(true, false); if (ab) von.copy(ab); else if (o.parent) { o.updateWorldMatrix(true, false); von.copy(o.matrixWorld); } else von.compose(camera.localToWorld(V(0.12, -0.3, -0.5)), camera.quaternion, V(NAH, NAH, NAH)); if (d.kopie) d.kopie.removeFromParent();
    ruhe(d, p, m1); const weg = p1.setFromMatrixPosition(von).distanceTo(p2.setFromMatrixPosition(m1)); d.flug = { von, p, t: 0, dur: ruhig ? 0.12 : 0.2 + weg * 0.07 + d.gewicht * 0.16, hoch: ruhig ? 0 : 0.05 + 0.1 * d.gewicht, liegt: false }; fluege.add(d);
  }
  function fluegeWeiter(dt) {
    for (const d of fluege) { const f = d.flug; if (!f) { fluege.delete(d); continue; } f.t += dt; ruhe(d, f.p, m1); const k = Math.min(1, f.t / f.dur);
      if (k < 1) { const e = k * k * (3 - 2 * k), r = 1 - Math.pow(1 - k, 3); f.von.decompose(p1, q1, s1); m1.decompose(p2, q2, s2); p1.lerp(p2, e); p1.y += Math.sin(k * Math.PI) * f.hoch + (1 - k) * k * 0.1; q1.slerp(q2, r); s1.lerp(s2, Math.min(1, r * 1.15)); lege(d, m2x.compose(p1, q1, s1)); if (k > 0.5) setzeFleck(d, f.p, (k - 0.5) * 2); continue; }
      if (!f.liegt) { f.liegt = true; f.t = f.dur; const v = 0.35 + 0.65 * d.gewicht; host.audio.play(d.klang, { pos: p1.setFromMatrixPosition(m1), vol: v, rate: 1.25 - 0.45 * d.gewicht }); if (d.gewicht > 0.6) { P.kick = Math.max(P.kick, 0.3); host.fx && host.fx.burst && host.fx.burst('dust', p1, { scale: 0.5 }); } if (d.gross) E.shadowDirty = Math.max(E.shadowDirty, 2); f.p.o.onLiegt && f.p.o.onLiegt(d, f.p); }
      const n = (f.t - f.dur) / 0.26; if (n >= 1 || ruhig || !d.flug) { lege(d, m1); setzeFleck(d, f.p); fluege.delete(d); d.flug = null; continue; } // kippelt kurz nach
      const a = Math.exp(-n * 4) * Math.cos(n * 14) * (1 - n) * (0.07 - 0.045 * d.gewicht); m1.multiply(m2.makeRotationFromEuler(e1.set(a, 0, a * 0.6))); lege(d, m1); setzeFleck(d, f.p); }
  }
  const m2x = new THREE.Matrix4();

  // ------------------------------------------------------------ Nehmen und Ablegen
  const loese = d => { const p = d.platz; if (p) { p.ding = null; d.platz = null; } d.flug = null; fluege.delete(d); return p; };
  // Ein großes Stück aus einem anderen Rätsel soll niemanden festhalten: Kolk bringt es heim. → true, wenn die Hände danach frei sind
  T.handFrei = it => { const g = T.hand; if (!g || g.it === it) return !g; g.nachHause(); host.audio.play('wing'); toast(`Kolk trägt ${g.was} zurück. Du hast die Hände frei.`, { dur: 4600 }); return true; };
  T.nimm = (d, still) => {
    if (T.hand) T.handFrei(d.it); if (T.hand) { toast(d.gross ? 'Du hast schon beide Hände voll.' : 'Du brauchst eine freie Hand. Lege zuerst das große Stück ab.'); host.audio.play('tick'); return false; }
    let i = 0; if (!d.gross) { i = T.tasche[T.wahl] ? T.tasche.indexOf(null) : T.wahl; if (i < 0) { toast('Deine Tasche ist voll. Lege zuerst etwas ab.'); host.audio.play('tick'); return false; } }
    const von = d.lage.clone(), p = loese(d); if (d.gross) { T.hand = d; d.wo = 'hand'; } else { T.tasche[i] = d; T.wahl = i; d.wo = 'tasche'; }
    verberge(d); if (!still) { host.audio.play(d.klang, { vol: 0.3 + 0.4 * d.gewicht, rate: 1.35 - 0.4 * d.gewicht }); wv -= 0.6 + d.gewicht; d.griffT = { t: 0, von }; } if (d.gross) E.shadowDirty = Math.max(E.shadowDirty, 2);
    if (p && p.o.onNimm) p.o.onNimm(d, p); d.o.onNimm && d.o.onNimm(d); d.C.merke(); zeige(); return true;
  };
  T.setze = (p, d = T.jetzt, still) => {
    if (!d || p.ding || p.sperre || !p.nimmt(d)) return false; ausHand(d); fliege(d, p, still); if (!still) wv += 0.8 + d.gewicht; if (p.o.onSetze) p.o.onSetze(d, p); d.C.merke(); p.C.merke(); zeige(); return true;
  };
  const ausHand = d => { if (T.hand === d) T.hand = null; const i = T.tasche.indexOf(d); if (i >= 0) { T.tasche[i] = null; if (i === T.wahl) for (let k = 1; k < FAECHER; k++) if (T.tasche[(i + k) % FAECHER]) { T.wahl = (i + k) % FAECHER; break; } } };
  const freierPlatz = d => { if (d.heim && !d.heim.ding) return d.heim; for (const p of plaetze.values()) if (p.C === d.C && !p.ding && p.nimmt(d)) return p; return null; };
  function heim(d, still = true) { const ab = d.wo === 'platz' && d.platz ? d.lage.clone() : null; loese(d); ausHand(d); const p = freierPlatz(d); if (p) fliege(d, p, still, ab); else { d.wo = 'platz'; verberge(d); if (d.kopie) d.kopie.removeFromParent(); console.warn('kein freier Platz für', d.id); } zeige(); }
  // alles an den Anfangsplatz, sichtbar im Flug (raum.js, ctx.zurueck)
  T.anfang = it => { const L = [...dinge.values()].filter(d => d.it === it), von = new Map(L.map(d => [d, d.wo === 'platz' && d.platz ? d.lage.clone() : null])), da = new Map(L.map(d => [d, d.platz])); for (const d of L) if (d.platz !== d.heim || d.wo !== 'platz') { loese(d); ausHand(d); }
    for (const d of L) { if (!d.heim || (d.platz === d.heim && d.wo === 'platz')) continue; if (d.heim.ding) heim(d.heim.ding); const p = da.get(d); fliege(d, d.heim, false, von.get(d)); if (p && p !== d.heim && p.o.onNimm) p.o.onNimm(d, p); if (d.heim.o.onSetze) d.heim.o.onSetze(d, d.heim); } zeige(); };

  // ------------------------------------------------------------ Bausteine
  T.platz = (C, it, o) => {
    const p = { o, C, id: `${it.id}/${o.name}`, name: o.name, pos: V(...o.pos), ry: o.ry || 0, rx: o.rx || 0, an: o.an || C.root, ding: null, sperre: false, fleck: o.fleck, daten: o.daten, beweglich: !!o.an }; const n = o.nimmt; p.nimmt = typeof n === 'function' ? n : Array.isArray(n) ? d => n.includes(d.art) : n ? d => d.art === n : () => true;
    if (plaetze.has(p.id)) console.warn('Platz doppelt:', p.id); plaetze.set(p.id, p); const h = o.hit || [0.4, 0.4, 0.4], fest = () => p.sperre || (o.fest && o.fest());
    const name = d => { const l = typeof o.label === 'function' ? o.label(d) : o.label; return l || `${titel(d)} ablegen`; };
    p.ziel = C.kasten(h, [p.pos.x, p.pos.y + (o.hitY ?? h[1] / 2), p.pos.z], {
      label: () => { if (o.aus && o.aus()) return null; const j = T.jetzt; if (p.ding && !p.ding.flug && j && o.werkzeug) { const w = o.werkzeug(j, p.ding); if (w) return w; } if (p.ding) return fest() || p.ding.flug || p.ding.gross ? null : nehmen(p.ding); /* Großes hat eigene Klickflächen (Deckel, Schloss) */ return j && !p.sperre && p.nimmt(j) ? name(j) : null; },
      use: () => { if (p.ding && !p.ding.flug && T.jetzt && o.werkzeug && o.werkzeug(T.jetzt, p.ding)) return o.onWerkzeug(T.jetzt, p.ding, p); if (p.ding) { if (!fest() && !p.ding.flug && !p.ding.sperre) T.nimm(p.ding); } else { const w = o.darf && T.jetzt ? o.darf(T.jetzt) : true; if (w === true) T.setze(p); else { if (typeof w === 'string') toast(w); host.audio.play('tick'); } } },
      umriss: () => (p.ding ? geister(p.ding, p.ding.lage) : o.umriss ? [].concat(o.umriss) : T.jetzt ? geister(T.jetzt, ruhe(T.jetzt, p, m1)) : []) }, { an: p.an, ry: p.ry });
    return p;
  };
  const nehmen = d => (d.sperre ? null : typeof d.o.label === 'function' ? d.o.label(d) : d.o.label || `${titel(d)} nehmen`), frei = d => d && d.wo === 'platz' && !d.flug && !d.sperre && d.platz && !d.platz.sperre && !(d.platz.o.fest && d.platz.o.fest()) && !(d.platz.o.aus && d.platz.o.aus()) && !(T.jetzt && d.platz.o.werkzeug && d.platz.o.werkzeug(T.jetzt, d));
  function neu(C, it, o) {
    const d = { o, C, it, id: `${it.id}/${o.name}`, name: o.name, art: o.art || 'ding', gross: !!o.gross, gewicht: o.gewicht ?? (o.gross ? 0.75 : 0.25), klang: KLANG[o.klang] || o.klang || 'stone', was: o.was || o.name, daten: o.daten || {}, wo: 'platz', platz: null, sperre: false, lage: new THREE.Matrix4(), radius: 0.2 }; if (dinge.has(d.id)) console.warn('Ding doppelt:', d.id); dinge.set(d.id, d);
    const h = typeof o.platz === 'string' ? plaetze.get(`${it.id}/${o.platz}`) : o.platz; d.heim = h || null; if (!h) console.warn('Ding ohne Anfangsplatz:', d.id);
    d.setze = (p, still) => { const z = typeof p === 'string' ? plaetze.get(`${it.id}/${p}`) : p; loese(d); ausHand(d); if (z.ding && z.ding !== d) heim(z.ding); fliege(d, z, still); if (z.o.onSetze) z.o.onSetze(d, z); C.merke(); zeige(); }; d.frisch = () => { if (d.kopieS && d.satz.b >= 0) d.kopieS.lage(1, d.satz.beiLage(d)); if (d.wo === 'platz' && !d.flug && d.platz) lege(d, ruhe(d, d.platz, m1)); }; d.nachHause = (still = false) => { heim(d, still); C.merke(); }; return d;
  }
  T.ding = (C, it, o) => {
    const d = neu(C, it, o), g = new THREE.Group(); g.userData.dyn = true; if (o.obj) g.add(o.obj); else { const m = new THREE.Mesh(o.kit.isBufferGeometry ? o.kit : o.kit.geometry(), BAKED); m.castShadow = !!o.gross; m.receiveShadow = true; g.add(m); } d.obj = g; const b = new THREE.Box3().setFromObject(g), s = b.getSize(V()); d.mass = s; d.radius = Math.max(s.x, s.z) / 2; d.hoch = b.max.y;
    C.ziel(g, { label: () => (frei(d) ? nehmen(d) : null), use: () => { if (frei(d)) T.nimm(d); }, umriss: () => geister(d, d.lage) }); if (d.heim && !d.heim.ding) fliege(d, d.heim, true); else verberge(d); return d;
  };
  // Je Rätsel eine Sammlung: K alle Formen, T alle Aufschriften (je ein Netz in Weltkoordinaten), B ihr gemeinsames Schriftbild
  function sammlung(C, it) {
    if (it.sammlung) return it.sammlung; const B = new Schriftbild(), S = (it.sammlung = { it, B, K: new Sammel({ name: it.id + ':dinge' }), T: new Sammel({ name: it.id + ':schrift', material: B.mat }), wer: [], dinge: [] }); sammlungen.push(S);
    S.T.netz.raycast = () => {}; S.T.netz.userData.noOutline = true; for (const q of [S.K, S.T]) { q.netz.visible = false; C.scene.add(q.netz); } const am = h => h && S.wer[S.K.von(h)];
    S.bau = () => { if (S.dinge.some(d => d.satz.t >= 0)) { B.bau(); for (const d of S.dinge) if (d.satz.t >= 0) { const [a, b, w, h] = B.uv(d.satz.zelle); d.satz.tgeo.attributes.uv.copyArray([a, b + h, a + w, b + h, a, b, a + w, b]).needsUpdate = true; } S.T.bau(); } S.K.bau(); };
    C.ziel(S.K.netz, { label: h => { const d = am(h); return frei(d) ? nehmen(d) : null; }, use: h => { const d = am(h); if (frei(d)) T.nimm(d); }, umriss: h => { const d = am(h); return d ? geister(d, d.lage) : []; } }); return S;
  }
  T.fertig = it => it.sammlung && it.sammlung.bau();
  T.satz = (C, it, o) => {
    const { dinge: L, kit, text: t, beiwerk, name = 'satz', ...gemein } = o, geo = kit.isBufferGeometry ? kit : kit.geometry(), beiGeo = beiwerk && (beiwerk.kit.isBufferGeometry ? beiwerk.kit : beiwerk.kit.geometry()), S = sammlung(C, it); geo.computeBoundingBox(); const s = geo.boundingBox.getSize(V()), tm = t && new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(t.rx || 0, t.ry || 0, t.rz || 0, 'YXZ')).setPosition(t.x || 0, t.y || 0, t.z || 0);
    const out = L.map(x => { const d = neu(C, it, { ...gemein, ...x }), tint = x.tint !== undefined ? new THREE.Color(x.tint) : null, q = (d.satz = { S, geo, beiGeo, tm, tint, k: S.K.teil(geo, { tint }), b: -1, t: -1, beiLage: beiwerk && beiwerk.lage }); S.wer[q.k] = d; if (beiwerk) { q.b = S.K.teil(beiGeo); S.wer[q.b] = d; } if (t) { q.tgeo = new THREE.PlaneGeometry(t.w, t.h); q.zelle = S.B.zelle(x.zeichen ?? x.name, { px: t.px, seite: t.w / t.h, fg: t.fg, bg: t.bg, schrift: t.schrift, rand: t.rand }); q.t = S.T.teil(q.tgeo); } S.dinge.push(d); d.mass = s; d.radius = Math.max(s.x, s.z) / 2; d.hoch = geo.boundingBox.max.y; return d; });
    for (const d of out) if (d.heim && !d.heim.ding) fliege(d, d.heim, true); else verberge(d); if (it.fertig) S.bau(); return out;
  };

  // ------------------------------------------------------------ Spielstand
  // Während einer Fahrt (it.vorher) gilt für die Dinge des Rätsels der Stand vor der Abfahrt.
  T.vonVorn = it => { for (const d of dinge.values()) if (d.it === it) delete offen[d.id]; }; // gespeicherte Lagen einer alten Fassung gelten nicht mehr
  T.save = () => { const o = { ...offen }; for (const d of dinge.values()) { if (!d.it.gestartet) continue; delete o[d.id]; if (d.it.vorher) { if (d.it.vorher[d.id] !== undefined) o[d.id] = d.it.vorher[d.id]; continue; } if (d.wo === 'hand') o[d.id] = 'H'; else if (d.wo === 'tasche') o[d.id] = 'T' + T.tasche.indexOf(d); else if (d.platz && d.platz !== d.heim) o[d.id] = d.platz.id; } o._wahl = T.wahl; return o; };
  const offen = { ...(host.state.raum && host.state.raum._dinge) }; // Einträge von Rätseln, die (noch) nicht gebaut sind, bleiben erhalten
  T.lade = it => {
    const L = [...dinge.values()].filter(d => d.it === it && offen[d.id] !== undefined); for (const d of L) loese(d);
    for (const d of L) { const z = offen[d.id]; delete offen[d.id]; if (z === 'H' && d.gross && !T.hand) { T.hand = d; d.wo = 'hand'; verberge(d); continue; } if (/^T\d$/.test(z) && !d.gross) { const i = T.tasche[+z[1]] ? T.tasche.indexOf(null) : +z[1]; if (i >= 0) { T.tasche[i] = d; d.wo = 'tasche'; verberge(d); continue; } } const p = plaetze.get(z); if (p && !p.ding && !p.o.fluechtig) { fliege(d, p, true); p.o.onSetze && p.o.onSetze(d, p); } else d.verirrt = true; }
    for (const d of L) if (d.verirrt) { d.verirrt = false; heim(d); } if (T.tasche[offen._wahl]) T.wahl = offen._wahl; zeige();
  };
  // gelöst: was noch in der Hand oder Tasche steckt, kommt zurück; unbenutzt: alles an den Anfangsplatz
  T.vergiss = it => { if (it.sammlung) { it.sammlung.K.netz.removeFromParent(); it.sammlung.T.netz.removeFromParent(); sammlungen.splice(sammlungen.indexOf(it.sammlung), 1); } for (const d of dinge.values()) if (d.it === it) { if (d.obj) d.obj.removeFromParent(); if (d.fleck) d.fleck.weg(); } for (const M of [dinge, plaetze]) for (const [k, x] of M) if (x.C.id === it.id) M.delete(k); };
  T.raeume = (it, still, alles) => { for (const d of dinge.values()) if (d.it === it && !d.o.bleibt && (d.wo !== 'platz' || (alles && d.platz !== d.heim))) heim(d); };

  // ------------------------------------------------------------ Bild: Fächer und Hände
  const leiste = R.hud.lastChild; let bildschluessel = '';
  function zeige() {
    const L = T.tasche, an = L.some(Boolean) || T.hand, j = T.jetzt, key = L.map(d => (d ? d.id : '-')).join() + T.wahl + (T.hand ? T.hand.id + fern : ''); if (key === bildschluessel) return; bildschluessel = key; leiste.classList.toggle('an', !!an); leiste.textContent = ''; if (!an) return;
    if (!T.hand) L.forEach((d, i) => { const f = document.createElement('div'); f.className = 'fach' + (d ? ' voll' : '') + (d && i === T.wahl ? ' gewaehlt' : ''); if (d) f.onclick = () => { T.wahl = i; host.audio.play('tick'); zeige(); R.merke(); }; if (d) { const b = document.createElement('i'), z = String(d.o.zeichen ?? d.name.slice(0, 2)), c = new THREE.Color(d.o.farbe ?? 0xb9a888); b.textContent = z; b.style.background = '#' + c.getHexString(); b.className = (z.length > 2 ? 'lang ' : '') + (d.o.rund ? 'rund ' : '') + (c.r * 0.3 + c.g * 0.6 + c.b * 0.1 < 0.16 ? 'hell' : ''); f.append(b); } leiste.append(f); });
    const n = document.createElement('span'); n.className = 'name'; n.textContent = j ? (T.hand ? `In beiden Händen: ${titel(j)}${fern ? ` (gehört zur Station ${fern})` : ''}` : titel(j)) : ''; leiste.append(n);
  }
  // Wer mit einem großen Stück weit weg ist, liest unten, wohin es gehört
  let fern = '', fernT = 0; const pruefeFern = () => { const g = T.hand, o = g && g.it.root.position, s = o && Math.hypot(o.x - P.x, o.z - P.z) > 24 && host.B && host.B.steps.find(s => s.done.includes(g.it.id)), n = s ? s.name : ''; if (n !== fern) { fern = n; zeige(); } };
  T.update = dt => {
    if ((fernT -= dt) <= 0) { fernT = 0.5; pruefeFern(); } fluegeWeiter(dt); haende(dt); for (const p of plaetze.values()) if (p.beweglich && p.ding && !p.ding.flug) { if (!inSzene(p.an)) { if (!p.ding.weg) { p.ding.weg = true; verberge(p.ding); } continue; } ruhe(p.ding, p, m1); if (p.ding.weg || !m1.equals(p.ding.lage)) { p.ding.weg = false; lege(p.ding, m1); setzeFleck(p.ding, p); } }
    const cam = camera.position; for (const S of sammlungen) { const nah = S.it.nah || S.dinge.some(d => d.wo === 'platz' && p1.setFromMatrixPosition(d.lage).distanceTo(cam) < 50); for (const q of [S.K, S.T]) { q.netz.visible = nah && !q.leer && !(q === S.T && S.it.zustand === 'unbenutzt'); if (q.alt && q.gebaut) q.huelle(); } }
  };
  const inSzene = o => { while (o.parent) o = o.parent; return o === host.scene; };
  function haende(dt) { // was die Hände zeigen
    const j = R.haelt ? null : T.jetzt; if (zeigt !== j) { if (zeigt) { const o = inHand(zeigt); if (o.parent === hand) o.removeFromParent(); } zeigt = j; if (j) { const o = inHand(j), h = j.o.hand || {}, gr = Math.max(j.mass.x, j.mass.y, j.mass.z), s = h.s ?? (j.gross ? Math.min(1, 0.95 / Math.max(j.mass.x, j.mass.z * 0.9)) : Math.min(1.4, 0.24 / gr)); o.visible = true; hand.add(o); j.hs = s; o.scale.setScalar(s); if (j.gross) o.position.set(h.x ?? 0, (h.y ?? -0.98) + 0, h.z ?? -1.25); else o.position.set(h.x ?? 0.62, (h.y ?? -0.6) - j.hoch * s * 0.5, h.z ?? -1.0); o.rotation.set(h.rx ?? (j.gross ? 0.16 : 0.35), h.ry ?? (j.gross ? 0 : -0.45), h.rz ?? 0); j.ho = o.position.clone(); faeuste.visible = true; faeuste.stelle(j, s); } else faeuste.visible = false; }
    P.traeg = T.hand ? 1 - 0.38 * T.hand.gewicht : 1; if (!zeigt) return; const o = inHand(zeigt);
    if (zeigt.griffT) { const a = zeigt.griffT; a.t += dt; const k = Math.min(1, a.t / (ruhig ? 0.08 : 0.24 + 0.14 * zeigt.gewicht)), e = 1 - Math.pow(1 - k, 3); if (k >= 1) zeigt.griffT = null; hand.updateWorldMatrix(true, false); m1.copy(hand.matrixWorld).invert().multiply(a.von).decompose(p1, q1, s1); o.position.lerpVectors(p1, zeigt.ho, e); o.scale.setScalar(s1.x + (zeigt.hs - s1.x) * e); } else o.position.copy(zeigt.ho);
    e1.setFromQuaternion(camera.quaternion, 'YXZ'); const yr = letztYaw === null ? 0 : THREE.MathUtils.clamp(Math.atan2(Math.sin(e1.y - letztYaw), Math.cos(e1.y - letztYaw)) / Math.max(dt, 1e-3), -5, 5); letztYaw = e1.y; const g = zeigt.gewicht, ph = P.bob / 1.65 * Math.PI, w = Math.min(1, P.speed / 4) * (ruhig ? 0.2 : 1);
    const h = Math.min(dt, 0.04) / 2; for (let i = 0; i < 2; i++) { wv += (-wippe * (90 - 45 * g) - wv * (9 - 3 * g)) * h; wippe += wv * h; } lag += (yr * (0.012 + 0.03 * g) - lag) * Math.min(1, dt * (9 - 4 * g));
    hand.position.set((lag + Math.sin(ph) * 0.012 * w * (1 + g)) * NAH, (THREE.MathUtils.clamp(wippe, -0.2, 0.2) * 0.8 - Math.abs(Math.sin(ph)) * 0.02 * w * (1 + g) - Math.max(0, e1.x) * 0.1) * NAH, 0); hand.rotation.set(e1.x < 0 ? -e1.x * 0.12 : 0, 0, lag * 0.6);
  }
  return T;

  // Zwei Lederhandschuhe, ein Netz je Hand: bei Großem greifen beide seitlich zu, Kleines liegt in der rechten Hand
  function handschuhe() {
    const g = new THREE.Group(), L = surf('stoff', 0x4d3626), mach = s => { const k = new Kit(); k.at(0, 0, 0).box(0.1, 0.15, 0.16, L, { topX: 0.042, topZ: 0.07, seed: s }); for (let i = 0; i < 4; i++) k.at(-s * 0.055, 0.055 - i * 0.038, -0.095, 0, -s * 0.5).box(0.036, 0.034, 0.12, L, { seed: s * 7 + i, tint: 1.1 }); k.at(-s * 0.05, 0.1, -0.01, -0.35, -s * 0.6).box(0.036, 0.04, 0.12, L, { tint: 1.15, seed: 5 }); k.at(s * 0.035, -0.03, 0.2, 0.15, s * 0.2).lathe([[0.062, -0.09], [0.07, 0], [0.085, 0.1]].map(q => q), 7, MAT.woodDark, { weich: true }); k.at(s * 0.05, -0.05, 0.34, 0.1, s * 0.2).box(0.13, 0.13, 0.3, MAT.slate, { seed: 9 }); const m = new THREE.Mesh(k.geometry(), BAKED); m.raycast = () => {}; m.userData.dyn = m.userData.noOutline = true; g.add(m); return m; }, li = mach(-1), re = mach(1);
    g.visible = false; g.stelle = (d, s) => { const p = d.ho, b = d.mass.x * s / 2, h = d.hoch * s; li.visible = d.gross; if (d.gross) { const y = p.y + h * 0.42, z = p.z + d.mass.z * s * 0.18; li.position.set(p.x - b - 0.03, y, z); re.position.set(p.x + b + 0.03, y, z); li.rotation.set(0.1, 0, 0); re.rotation.set(0.1, 0, 0); re.scale.setScalar(1.15); li.scale.setScalar(1.15); } else { const [fx, fy, fz] = (d.o.hand && d.o.hand.faust) || [0.075, -0.05, 0.075]; re.position.set(p.x + fx, p.y + fy, p.z + fz); re.rotation.set(0.35, 0.25, 0.75); re.scale.setScalar(1); } }; return g;
  }
}

// ---------------------------------------------------------------- Beispiele
export const DEMOS = {
  // Buchstabensteine aus Schalen in ein Bord mit fünf Fächern legen (ein Satz, zwei Zeichenaufrufe), Hebel prüft das Wort
  steine(ctx) {
    const k = ctx.bau, W = 'IVLES', S = MAT.merlon, H = MAT.woodDark; k.at(0, 0, 0).box(2.9, 0.78, 0.6, H, { y: 0.39, seed: 2 }).box(3.05, 0.08, 0.72, MAT.wood, { y: 0.82 }); ctx.collider(-1.5, -0.35, 1.5, 0.35, 0, 0.9);
    const vorrat = [...'SELVIEAN'].map((c, i) => { const x = -1.26 + i * 0.36; k.at(x, 0.86, 0.1).lathe([[0.1, 0], [0.155, 0.03], [0.14, 0.03], [0.09, 0.012], [0.001, 0.012]], 12, MAT.gold, { tint: 0.7 }); return ctx.platz({ name: 'schale' + i, pos: [x, 0.875, 0.1], nimmt: 'stein', hit: [0.34, 0.34, 0.4], label: d => `${titel(d)} in die Schale legen` }); });
    k.at(0, 0, -2.6).box(2.5, 1.0, 0.34, S, { y: 0.5, seed: 1 }).box(2.7, 0.1, 0.5, S, { y: 1.05, seed: 6 }); for (let i = 0; i < 6; i++) k.box(0.05, 0.42, 0.34, H, { x: -1.125 + i * 0.45, y: 1.31, seed: i }); k.box(2.35, 0.05, 0.4, H, { y: 1.545 }).box(2.35, 0.42, 0.04, H, { y: 1.31, z: -0.15 }); ctx.collider(-1.35, -2.86, 1.35, -2.34, 0, 1.6);
    const fach = [...W].map((c, i) => ctx.platz({ name: 'fach' + i, pos: [-0.9 + i * 0.45, 1.1, -2.58], nimmt: 'stein', hit: [0.42, 0.44, 0.42], label: d => `${titel(d)} ins Fach legen` })); ctx.schilder([..."12345"].map((t, i) => ({ text: t, w: 0.2, h: 0.2, x: -0.9 + i * 0.45, y: 0.86, z: -2.426 })));
    const st = new Kit(); st.box(0.23, 0.25, 0.13, S, { y: 0.125, topX: 0.095, topZ: 0.05, seed: 3 });
    ctx.satz({ name: 'steine', kit: st, art: 'stein', klang: 'stein', gewicht: 0.3, farbe: 0xa9a59a, text: { w: 0.17, h: 0.17, y: 0.125, z: 0.0655, rx: -0.06, fg: '#2b1c10' }, dinge: [...'SELVIEAN'].map((c, i) => ({ name: c + i, zeichen: c, was: `den Stein ${c}`, platz: vorrat[i], daten: { c } })) });
    const h = ctx.hebel({ pos: [1.8, 0, -2.3], pruefe: () => { const w = fach.map(p => (p.ding ? p.ding.daten.c : '·')).join(''); return { ok: w === W, msg: w.includes('·') ? 'Ein Fach ist noch leer. Der Riegel rührt sich nicht.' : 'Das Wort öffnet nichts. Rechne die Verschiebung noch einmal nach.' }; } });
    return { wo: 'Am Bord fehlen noch Steine.', testSolve: () => { [...W].forEach((c, i) => { if (fach[i].ding && fach[i].ding.daten.c === c) return; const d = [...ctx.R.tragen.dinge.values()].find(x => x.it.id === ctx.id && x.daten.c === c && !fach.slice(0, i).includes(x.platz)); d.setze(fach[i]); }); return new Promise(r => setTimeout(() => { h.ziehe(); setTimeout(r, 2200); }, 700)); } };
  },
  // Großes trägt man in beiden Händen: drei Fässer und Kisten auf drei Podeste
  grosses(ctx) {
    const k = ctx.bau, orte = [[-2, 1], [0, 1], [2, 1], [-2, -2], [0, -2], [2, -2]].map(([x, z], i) => { k.at(x, 0, z).box(1, 0.24, 1, MAT.merlon, { y: 0.12, topX: 0.46, topZ: 0.46, seed: i * 3 }); ctx.collider(x - 0.5, z - 0.5, x + 0.5, z + 0.5, 0, 0.24); return ctx.platz({ name: 'p' + i, pos: [x, 0.24, z], nimmt: 'last', hit: [1, 0.9, 1], label: 'Hier abstellen' }); });
    const fass = new Kit(); fass.lathe([[0.001, 0], [0.24, 0], [0.31, 0.2], [0.32, 0.33], [0.31, 0.46], [0.24, 0.66], [0.21, 0.66], [0.2, 0.63], [0.001, 0.63]], 14, MAT.wood); for (const y of [0.11, 0.5]) fass.lathe([[y < 0.3 ? 0.285 : 0.305, y], [y < 0.3 ? 0.312 : 0.284, y + 0.07]], 14, MAT.iron, { tint: 1.3 });
    const kiste = new Kit(); kiste.box(0.62, 0.46, 0.5, MAT.wood, { y: 0.24 }); for (const x of [-0.29, 0.29]) for (const z of [-0.23, 0.23]) kiste.box(0.07, 0.48, 0.07, MAT.woodDark, { x, y: 0.24, z }); kiste.box(0.66, 0.06, 0.54, MAT.woodDark, { y: 0.46 });
    ctx.ding({ name: 'fass', kit: fass, platz: orte[0], art: 'last', gross: true, gewicht: 0.9, klang: 'holz', was: 'das Fass' }); ctx.ding({ name: 'kiste', kit: kiste, platz: orte[1], art: 'last', gross: true, gewicht: 0.6, klang: 'holz', was: 'die Kiste' });
    const key = new Kit(); key.box(0.018, 0.018, 0.16, MAT.gold, { y: 0.012, z: 0.02 }).box(0.05, 0.016, 0.018, MAT.gold, { x: 0.03, y: 0.012, z: 0.08 }).box(0.04, 0.016, 0.018, MAT.gold, { x: 0.025, y: 0.012, z: 0.05 }).at(0, 0.012, -0.09).lathe([[0.025, -0.008], [0.05, -0.008], [0.05, 0.008], [0.025, 0.008], [0.025, -0.008]], 10, MAT.gold);
    k.at(3.6, 0, -0.5).box(0.8, 0.9, 0.6, MAT.woodDark, { y: 0.45 }).box(0.9, 0.06, 0.7, MAT.wood, { y: 0.93 }); ctx.collider(3.15, -0.85, 4.05, -0.15, 0, 0.96); const tisch = ctx.platz({ name: 'tisch', pos: [3.6, 0.96, -0.5], nimmt: 'schluessel', hit: [0.6, 0.3, 0.5] }); ctx.ding({ name: 'schluessel', kit: key, platz: tisch, art: 'schluessel', gewicht: 0.1, klang: 'metall', was: 'den Schlüssel', zeichen: '⚷', farbe: 0xd8a83c });
    const fertig = () => orte[4].ding && orte[5].ding, h = ctx.hebel({ pos: [3.4, 0, -2.2], pruefe: () => ({ ok: !!fertig(), msg: 'Die Waage bleibt schief. Auf den hinteren Podesten rechts fehlt noch Last.' }) });
    return { wo: 'Zwei Lasten müssen nach hinten.', testSolve: () => { ['fass', 'kiste'].forEach((n, i) => ctx.R.tragen.dinge.get(`${ctx.id}/${n}`).setze(orte[4 + i])); return new Promise(r => setTimeout(() => { h.ziehe(); setTimeout(r, 2200); }, 900)); } };
  },
};
