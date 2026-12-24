// Rahmen für alle Apparate (Schlösser, Maschinen, Bühnen) in der Burg.
//
// Ein Apparat ist ein Objekt mit:
//   group      THREE.Group. Lokal: Mitte des Apparats im Ursprung, Vorderseite zeigt nach +z, Einheit Meter.
//   size       [Breite, Höhe] des sichtbaren Bereichs in Metern (bestimmt den Kameraabstand)
//   title      Überschrift in der Nahansicht;  help  kurze Bedienhilfe (ein Satz)
//   parts      bedienbare Teile, Reihenfolge = Tastaturreihenfolge:
//              { obj, label?, onClick(ev)?, onDrag(ev)?, onRelease(ev)?, step(±1)?, halten?: gedrückt halten wiederholt step(1), press()?, enabled()? }
//              ev = { local: Vector3 (Punkt auf der Ebene des Teils, in Apparat-Koordinaten), start: Vector3, dx, dy (Pixel seit letztem Ereignis), part }
//              step: Mausrad und Pfeil hoch/runter;  press: Eingabetaste (Standard: onClick)
//   view?      { dist?, x?, y?, pitch? } Feinabstimmung der Kamera (pitch > 0: Kamera schaut von oben herab)
//   update(dt, t, { focused, near })?   onFocus()?  onBlur()?  onChar(zeichen)? (liefert { sel } = dieses Teil ist danach gewählt, -1 = keins; hex: true lässt auch B, C und F tippen, A, D und E sind Steuertasten)   setSolved(sofort)?
//   frage?  { text, format } oder Funktion: gilt, wenn der Teilschritt (SCHRITTE_) keine hat          knoepfe?() → [{ text, haupt?, aus?: false | 'Grund', tu }], höchstens 3. Fehlt es, zieht der Knopf „Prüfen“ den einen Hebel (parts mit hebel: true)
//   setWartet?(an, still)  Station noch nicht dran: verdecken (true) oder aufdecken (false)          vormachen?(teil)
//   zeigt? Zettel, deren Text auf dem Apparat steht (gelten als gelesen);  meldungUnten? Meldungen unter statt über den Apparat
//   testSolve()   stellt die Lösung über dieselben Wege wie die Spielenden ein (für automatische Tests); darf ein Promise liefern
import * as THREE from 'three';
import { ECKEN, richtung, umriss, weiter, istTaste, nummeriere } from '../game/wahl.js';
import { I, istFinger, sag } from '../game/eingabe.js';

const ZITTER = 12, FANG = 22; // Finger: so weit darf ein Tipp wackeln, so weit daneben darf er liegen (Pixel)

const V = () => new THREE.Vector3();
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches; // kein Wackeln, kurze Kamerafahrten
const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export class MechManager {
  // host: { camera, scene, dom (Leinwand), audio:{play(name,opts)}, toast(text), solve(lockId), zustand(lockId)?, melde/nenne/versuch/vergiss(id, …)?, leise()? (Fehlermeldung weg), sieg(lockId)? (sofort beim Gewinnen, vor der Schlussszene: dauerhaft merken), isSolved(lockId), load(id), save(id,daten), onFocus(id), onBlur(id) }
  constructor(host) {
    this.host = host; this.items = new Map(); this.active = null; this.sel = -1; this.tween = 0; this.leaving = false; this.hover = null; this.drag = null; this.panelPx = 0; this.rand = { oben: 0, unten: 0 }; this._off = '';
    this.home = { p: V(), q: new THREE.Quaternion() }; this.goal = { p: V(), q: new THREE.Quaternion() };
    this.lamp = new THREE.PointLight(0xffe2b8, 0, 6, 1.2); host.scene.add(this.lamp); // eigenes Licht für die Nahansicht (immer in der Szene, damit Shader nicht neu übersetzt werden)
    this.ray = new THREE.Raycaster(); this.ndc = new THREE.Vector2(9, 9); this.plane = new THREE.Plane(); this.tmp = V();
    const d = host.dom;
    d.addEventListener('pointermove', e => (istFinger(e) ? this._fhin(e) : this._move(e))); d.addEventListener('pointerdown', e => (istFinger(e) ? this._fan(e) : this._down(e))); addEventListener('pointerup', e => (istFinger(e) ? this._fab(e) : this._up(e))); addEventListener('pointercancel', e => (istFinger(e) ? this._fweg(e) : this._release())); d.addEventListener('pointerleave', e => { if (!this.drag && !istFinger(e)) this.hover = null; }); // auf einem Knopf ist kein Teil mehr gemeint
    d.addEventListener('wheel', e => { if (!this.active) return; e.preventDefault(); this._wheel(e); }, { passive: false });
    d.addEventListener('contextmenu', e => { if (this.active) { e.preventDefault(); this.blur(); } });
  }
  // Kontext, den eine Apparat-Fabrik bekommt
  ctx(id) {
    const h = this.host;
    let v = 0;
    return { id, audio: h.audio, camera: h.camera, toast: h.toast, B: h.B || null, isSolved: (l = id) => h.isSolved(l),
      // load(6): nur ein Stand dieser Fassung, ein älterer wird verworfen; save schreibt die Fassung dann mit
      load: (fassung = 0) => { v = fassung; const d = h.load(id); if (!v || !d || d.v === v) return d; h.vergiss && h.vergiss(id); return undefined; }, save: data => h.save(id, v ? { ...data, v } : data),
      // melde(name, wert): Teilschritt 'melde:<name>', bei jeder Änderung und nach load() · nenne(name, obj): Teil unter 'ding:<name>' auffindbar machen · istDran(teil?) · lies(zettel): groß zeigen
      melde: (name, wert = true) => h.melde && h.melde(id, name, wert), nenne: (name, obj) => h.nenne && h.nenne(id, name, obj), istDran: teil => (h.istDran ? h.istDran(id, teil) : true), lies: doc => h.lies && h.lies(doc),
      solve: (l = id) => this._solve(id, l), fail: msg => this.fail(id, msg),
      // Lösungsszene: fx('dust', x, y, z, { scale }) in Apparat-Koordinaten, ruck(Stärke) schüttelt die Nahansicht
      fx: (art, x, y, z, o) => { const it = this.items.get(id); if (it && h.fx) h.fx.burst(art, it.mech.group.localToWorld(V().set(x, y, z)), o); }, ruck: (k = 0.3) => { if (!ruhig && this.active && !this.leaving) this.shake = k; },
      // check(ok, msg, sig) beim Prüfen: ok → gelöst, sonst Ruck, Klang und msg: Satz oder Funktion(sig), passend zu dieser falschen Eingabe. sig = Eingabe als Text, jede neue zählt als sinnvoller Versuch. Liefert true/false
      leise: () => this.host.leise && this.host.leise(), // eine alte Fehlermeldung soll nicht über einem Teilerfolg stehen
      check: (ok, msg, sig) => { const it = this.items.get(id); if (!it || it.solved || it.wartet) return false; if (ok) { this._solve(id, it.lock); return true; } h.versuch && h.versuch(id, sig ?? 'versuch' + (it.fails || 0)); this.fail(id, typeof msg === 'function' ? msg(sig) : msg); return false; } };
  }
  // Apparat in die Welt setzen. place: { x, y, z, ry, rx, s, parent, lock (Schloss-ID, Standard id), free (bleibt nach dem Lösen benutzbar), maxDist }
  add(id, mech, place = {}) {
    const g = mech.group; g.position.set(place.x || 0, place.y || 0, place.z || 0); g.rotation.set(place.rx || 0, place.ry || 0, 0, 'YXZ'); g.scale.setScalar(place.s || 1); (place.parent || this.host.scene).add(g);
    const it = { id, mech, place, lock: place.lock || id }; this.items.set(id, it);
    if (this.host.isSolved(it.lock)) this.markSolved(it.lock, true);
    return it;
  }
  has(id) { return this.items.has(id); }
  usable(id) { const it = this.items.get(id); return !!it && !it.wartet && (!it.solved || it.place.free); }
  setWartet(lock, an, still = false) { for (const it of this.items.values()) if (it.lock === lock && !it.solved && !!it.wartet !== an) { it.wartet = an; it.mech.setWartet && it.mech.setWartet(an, still); } }
  // Knöpfe der Nahansicht: eigene oder „Prüfen“ für den einen Hebel
  knoepfe() { const it = this.active; if (!it || this.leaving) return []; const m = it.mech; if (m.knoepfe) return nummeriere((m.knoepfe() || []).slice(0, 3), !m.onChar); const h = (m.parts || []).filter(p => p.hebel), k = I.finger && (m.parts || []).find(p => p.halten && this._an(p)); return h.length === 1 && !it.solved ? [...(k ? [[-1, 'Kurbel zurück'], [1, 'Kurbel drehen']].map(([d, text]) => ({ text, halten: true, tu: () => this._live() && k.step(d) })) : []), { text: 'Prüfen', haupt: true, aus: h[0].enabled && !h[0].enabled() ? 'Das geht hier noch nicht.' : false, tu: () => this._live() && h[0].onClick({ part: h[0], key: true }) }] : []; }
  markSolved(lock, instant) { for (const it of this.items.values()) if (it.lock === lock && (!it.solved || !it.shown)) { it.solved = it.shown = true; it.mech.setSolved && it.mech.setSolved(instant); if (it.place.gone) { it.hidden = true; if (instant) it.mech.group.visible = false; else it.fade = 1; } } }

  focus(id) {
    const it = this.items.get(id); if (!it || this.active || !this.usable(id)) return false;
    const cam = this.host.camera; this.active = it; this.leaving = false; this._lh = undefined; this.tween = 0; this.sel = -1; this.tast = false; this.hover = null; this.drag = null;
    this.home.p.copy(cam.position); this.home.q.copy(cam.quaternion); this._aim(it);
    it.mech.onFocus && it.mech.onFocus(); this.host.onFocus && this.host.onFocus(id, it.mech); this.host.audio.play('focus');
    return true;
  }
  _aim(it) {
    const cam = this.host.camera, m = it.mech, v = m.view || {}, g = m.group; g.updateWorldMatrix(true, false);
    const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), W = Math.max(320, innerWidth - this.panelPx), H = Math.max(200, innerHeight - this.rand.oben - this.rand.unten), s = g.getWorldScale(this.tmp).x;
    const eng = this.rand.oben ? 0.92 : 0.8, need = Math.max(m.size[1] / 2 / (th * (H / innerHeight)) / eng, m.size[0] / 2 / (th * (W / innerHeight)) / eng), d = Math.max(v.dist || 0.35, this.rand.oben || !v.dist ? need : 0), pitch = v.pitch || 0; // oben und unten Platz für Titel und Hilfe
    const target = g.localToWorld(V().set(v.x || 0, v.y || 0, 0));
    this.goal.p.copy(g.localToWorld(V().set(v.x || 0, (v.y || 0) + Math.sin(pitch) * d, Math.cos(pitch) * d)));
    const up = V().set(0, 1, 0); if (Math.abs(this.goal.p.y - target.y) > 0.97 * d * s) up.copy(V().set(0, 1, 0).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())));
    const mm = new THREE.Matrix4().lookAt(this.goal.p, target, up); this.goal.q.setFromRotationMatrix(mm); this.dist = d * s;
  }
  blur() { if (!this.active || this.leaving) return; this._release(); this.leaving = true; this.tween = 0; this.from = { p: this.host.camera.position.clone(), q: this.host.camera.quaternion.clone() }; this.active.mech.onBlur && this.active.mech.onBlur(); this.host.audio.play('unfocus'); this.host.onLeave && this.host.onLeave(this.active.id); }
  // Breite der Zettel-Leiste rechts (Pixel); der Apparat rückt nach links
  setPanel(px) { this.panelPx = px; if (this.active && !this.leaving) this._aim(this.active); }
  // Freizuhaltende Ränder in Pixeln: Frageleiste oben, Zettelbrett rechts, Knöpfe unten
  setRand({ oben = 0, rechts = this.panelPx, unten = 0 } = {}) { this.rand = { oben, unten }; this.setPanel(rechts); }
  _solve(id, lock) {
    const it = this.items.get(id); if (!it || it.solved) return; it.solved = it.lock === lock || it.solved; this.locked = true; this.host.sieg && this.host.sieg(lock); this.host.audio.play('solve');
    const wait = it.mech.solveDelay ?? 900;
    setTimeout(() => { this.locked = false; if (this.active === it) { this.pending = lock; this.blur(); } else this.host.solve(lock); }, wait);
  }
  fail(id, msg) { const it = this.items.get(id); this.host.audio.play('fail'); this.shake = ruhig ? 0 : 0.35; if (msg) this.host.toast(msg, { bad: true }); if (it) it.fails = (it.fails || 0) + 1; }

  // ---- Zeiger ----
  _setNdc(e) { this.ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); } // der Seitenversatz steckt schon in der Projektionsmatrix
  los() { this._release(); }
  _live() { return this.active && !this.leaving && this.tween >= 1 && !this.locked; }
  _pick() {
    const ps = this.active.mech.parts || []; this.ray.setFromCamera(this.ndc, this.host.camera); this.ray.near = 0; this.ray.far = 20; let best = null, bd = 1e9;
    ps.forEach((p, i) => { if (p.enabled && !p.enabled()) return; if (!p.obj.visible) return; const h = this.ray.intersectObject(p.obj, true).find(x => x.object.visible !== false); if (h && h.distance < bd) { bd = h.distance; best = { part: p, i, point: h.point }; } });
    return best;
  }
  _local(part, point) { // Zeigerpunkt auf der zur Vorderseite parallelen Ebene durch das Teil, in Apparat-Koordinaten
    const g = this.active.mech.group, n = this.tmp.set(0, 0, 1).transformDirection(g.matrixWorld).clone(); const o = point || part.obj.getWorldPosition(V()); this.plane.setFromNormalAndCoplanarPoint(n, o);
    this.ray.setFromCamera(this.ndc, this.host.camera); const r = V(); if (!this.ray.ray.intersectPlane(this.plane, r)) return null; return g.worldToLocal(r);
  }
  _move(e) {
    if (!this.active) return; this._setNdc(e); if (!this._live()) return;
    if (this.drag) { const d = this.drag; d.moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y); const ev = { local: this._local(d.part, d.point), start: d.start, dx: e.clientX - d.x, dy: e.clientY - d.y, part: d.part }; d.x = e.clientX; d.y = e.clientY; if (d.moved > 4 && d.part.onDrag && ev.local) { d.dragging = true; d.part.onDrag(ev); } return; }
    const h = this._pick(); this.hover = h ? h.part : null; if (h) this.sel = h.i; this.tast = false; this.host.dom.style.cursor = h ? (h.part.onDrag ? 'grab' : 'pointer') : 'default';
  }
  _down(e) { if (!this._live() || e.button !== 0) return; this._setNdc(e); const h = this._pick(); if (!h) return; this.host.leise?.(); this.sel = h.i; this.drag = { part: h.part, point: h.point, start: this._local(h.part, h.point), x: e.clientX, y: e.clientY, moved: 0 }; if (h.part.onDrag) this.host.dom.style.cursor = 'grabbing'; }
  _up(e) { const d = this.drag; if (!d) return; this.drag = null; this.host.dom.style.cursor = 'default'; if (!this.active) return; const ev = { local: this._local(d.part, d.point), start: d.start, dx: 0, dy: 0, part: d.part, button: e.button }; if (d.dragging) d.part.onRelease && d.part.onRelease(ev); else if (d.moved <= 4 || !d.part.onDrag) d.part.onClick && d.part.onClick(ev); }
  // ---- Finger ---- Wo nichts zu ziehen ist (kein onDrag, oder gleitet: true), sucht der Finger: Er darf über die Teile gleiten, das Teil unter ihm leuchtet, Loslassen klickt es an. Daneben loslassen tut nichts. Gezogen wird erst nach ZITTER Pixeln.
  // part.gleitet: true = am Finger suchen statt ziehen · part.wo(local): Name der Stelle unter dem Finger, wenn das Teil viele Stellen hat (Zeile, Spalte)
  _nah() { // trifft der Finger nichts, gilt das nächste Teil im Umkreis von FANG Pixeln
    const h = this._pick(); if (h) return h; const x = (this.ndc.x + 1) / 2 * innerWidth, y = (1 - this.ndc.y) / 2 * innerHeight, L = []; (this.active.mech.parts || []).forEach((p, i) => { if (!this._an(p)) return; const r = this._flaeche(p); if (!r) return; const d = Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3])); if (d <= FANG) L.push([d, i, r]); });
    for (const [, i, r] of L.sort((a, b) => a[0] - b[0]).slice(0, 4)) { const alt = this.ndc.clone(), m = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], k = [Math.max(r[0], Math.min(r[2], x)), Math.max(r[1], Math.min(r[3], y))]; for (const f of [0.15, 0.5, 1]) { this.ndc.set((k[0] + (m[0] - k[0]) * f) / innerWidth * 2 - 1, 1 - (k[1] + (m[1] - k[1]) * f) / innerHeight * 2); const g = this._pick(); if (g && g.i === i) { this.ndc.copy(alt); return g; } } this.ndc.copy(alt); } return null;
  }
  _ffolge(h) { this.hover = h ? h.part : null; if (h) this.sel = h.i; this.tast = false; }
  _fan(e) { if (this.f || !this._live()) return; this._setNdc(e); try { this.host.dom.setPointerCapture(e.pointerId); } catch (x) { /* Finger schon weg */ } const h = this._nah(); this.host.leise?.(); this._ffolge(h); this.f = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, seit: performance.now(), h, gleitet: false }; if (h && ((h.part.onDrag && !h.part.gleitet) || h.part.halten)) this.drag = { part: h.part, point: h.point, start: this._local(h.part, h.point), x: e.clientX, y: e.clientY, moved: 0 }; }
  _fhin(e) {
    const f = this.f; if (!f || f.id !== e.pointerId) return; f.x = e.clientX; f.y = e.clientY; if (!f.gleitet && Math.hypot(f.x - f.x0, f.y - f.y0) < ZITTER) return; f.gleitet = true; if (!this._live()) return; this._setNdc(e); const d = this.drag;
    if (d) { d.moved = 99; if (!d.part.onDrag) return; const ev = { local: this._local(d.part, d.point), start: d.start, dx: e.clientX - d.x, dy: e.clientY - d.y, part: d.part }; d.x = e.clientX; d.y = e.clientY; if (ev.local) { d.dragging = true; d.part.onDrag(ev); } return; }
    f.h = this._nah(); this._ffolge(f.h);
  }
  _fab(e) {
    const f = this.f, d = this.drag; if (!f || f.id !== e.pointerId) return; this.f = null; this.drag = null; if (!this.active) return; this._setNdc(e); if (!this._live() && !d?.dragging) return; const p = d ? d.part : f.h && f.h.part; if (!p) return; const ev = { local: this._local(p, d ? d.point : f.h.point), start: null, dx: 0, dy: 0, part: p, button: 0 }; ev.start = d ? d.start : ev.local;
    if (d?.dragging) p.onRelease && p.onRelease(ev); else if (!(d && d.moved) && this._an(p)) p.onClick && p.onClick(ev);
  }
  _fweg(e) { if (this.f && this.f.id === e.pointerId) this._release(); }
  finger() { const f = this.f, p = f && (this.drag?.part || f.h?.part); if (!p || !this._an(p) || !this.active || (this.drag?.dragging && !p.wo)) return null; const l = p.wo && this._local(p, this.drag?.point || f.h?.point); return { x: f.x, y: f.y, seit: f.seit, gleitet: f.gleitet, r: this._flaeche(p), name: (l && p.wo(l)) || p.label || '', klein: !!p.wo }; } // für lupe.js
  _release() { this.f = null; if (this.drag) { const d = this.drag; this.drag = null; if (d.dragging && d.part.onRelease) d.part.onRelease({ local: this._local(d.part, d.point), start: d.start, dx: 0, dy: 0, part: d.part }); } this.host.dom.style.cursor = 'default'; this.hover = null; }
  _wheel(e) { if (!this._live()) return; const now = performance.now(); if (now - (this._wt || 0) < 70) return; this._wt = now; this._setNdc(e); const h = this._pick(); if (h && h.part.step) this.host.leise?.(), h.part.step(e.deltaY < 0 ? 1 : -1); }
  // ---- Tastatur ---- A und D wählen ein Teil, W und S verstellen es, E bestätigt (oder klickt ein Teil an, das man nicht verstellen kann), Eingabetaste prüft immer, Q geht weg. Ziffern darf man tippen.
  // part.tasten: false = nur mit der Maus · part.stelle: Objekt für den Rahmen, wenn das Teil aus mehreren besteht · part.unten: Rahmen nach unten verlängern (Anzeige unter dem Teil) · part.schnell: Schritt, wenn W oder S gehalten wird · mech.folge: true = A und D gehen in der Reihenfolge von parts
  // mech.feld: true = viele gleiche Teile über- und nebeneinander: W und S gehen dann nach oben und unten, E klickt
  _an(p) { return !!p && p.obj.visible && (!p.enabled || p.enabled()); }
  _stellt(p) { return !!p && !!p.step && !this.active.mech.feld; }
  _flaeche(p) { // Ausdehnung des Teils einmal messen: Eine Walze soll beim Drehen nicht wackeln
    const o = p.stelle || p.obj; o.updateWorldMatrix(true, false); const c = o.getWorldPosition(V()); if (!p.mass) { const b = new THREE.Box3().setFromObject(o); if (b.isEmpty()) return null; p.mass = [b.getCenter(V()).sub(c), b.getSize(V()).multiplyScalar(0.5)]; if (p.unten) { p.mass[0].y -= p.unten / 2; p.mass[1].y += p.unten / 2; } } c.add(p.mass[0]); return umriss(ECKEN.map(e => e.clone().multiply(p.mass[1]).add(c)), this.host.camera); }
  _wahl() { const ps = this.active.mech.parts || []; if (!this._an(ps[this.sel])) { this.sel = -1; this.tast = false; } if (this.sel < 0) { const i = ps.findIndex(p => this._an(p) && this._stellt(p)); if (i >= 0) this.sel = i; } return ps[this.sel] || null; }
  get klickt() { if (!this._live()) return false; const p = this._wahl(); return !!p && !this._stellt(p) && (this.tast || this.hover === p); } // E klickt gerade ein Teil an, statt zu bestätigen
  rahmen() { if (!this._live() || this.active.solved || this.drag?.dragging) return null; const p = this._wahl(); return p && (this.tast || this._stellt(p)) ? { r: this._flaeche(p), stellt: this._stellt(p), klickt: this.tast && !this._stellt(p) } : null; }
  key(e) { // liefert true, wenn die Taste verbraucht wurde
    if (!this.active) return false; const c = e.code; if (c === 'Escape' || c === 'KeyQ') { if (!e.repeat) this.blur(); return true; }
    if (!this._live()) return true; const m = this.active.mech, ps = m.parts || [], d = richtung(c), leise = () => this.host.leise?.(), p = this._wahl(); // wer etwas tut, braucht die alte Fehlermeldung nicht mehr
    if (d && d[1] && this._stellt(p)) { leise(); this.tast = true; p.step(d[1] * (e.repeat && p.schnell ? p.schnell : 1)); return true; }
    if (d) { const L = [], N = [], b = this.knoepfe().find(q => q.haupt); ps.forEach((q, i) => { if (!this._an(q) || q.tasten === false || (b && ((q.hebel && !m.knoepfe) || q.label === b.text))) return; /* den Hauptknopf drückt E sowieso */ const r = this._flaeche(q); if (r) { L.push(r); N.push(i); } }); const j = this.tast || this._stellt(p) ? N.indexOf(this.sel) : -1, i = m.folge && d[0] && j >= 0 ? (j + d[0] + N.length) % N.length : weiter(L, j, ...d); if (i >= 0) { this.sel = N[i]; this.hover = ps[N[i]]; this.tast = true; this.host.audio.play('tick'); } return true; }
    if (['KeyE', 'Space', 'Enter'].includes(c)) { if (e.repeat) return true; leise(); if (c !== 'Enter' && this.klickt) { (p.press || p.onClick || (() => {})).call(p, { part: p, key: true }); return true; } const b = this.knoepfe().find(q => q.haupt); if (b) { if (!b.aus) b.tu(); } else if (p?.onClick) p.onClick({ part: p, key: true }); return true; }
    const b = this.knoepfe().find(q => istTaste(q, c)); if (b) { if (!e.repeat && !b.aus) b.tu(); return true; }
    if ((/^\d$/.test(e.key) || (m.hex && /^[bcf]$/i.test(e.key))) && m.onChar) { const r = m.onChar(e.key.toUpperCase(), this.sel); if (r) { leise(); if (r.sel !== undefined) this.sel = r.sel; else if (p?.step) { let i = this.sel + 1; if (!ps[i]?.step || !this._an(ps[i])) { i = this.sel; while (ps[i - 1]?.step && this._an(ps[i - 1])) i--; } this.sel = i; } /* der Rahmen wandert mit zur nächsten Stelle */ this.hover = ps[this.sel] || null; return true; } }
    return false;
  }
  highlight() { if (!this.active || this.leaving) return []; const p = this.hover || (this.rahmen() && this._wahl()); return this._an(p) ? [p.umriss || p.obj] : []; }

  update(dt, t) {
    const zug = this.drag; if (zug?.part.halten && !zug.dragging && (zug.t = (zug.t || 0) + dt) > 0.45) { zug.t -= 0.16; zug.moved = 5; zug.part.step(1); } // wer dreht, klickt nicht mehr
    const cam = this.host.camera, cp = this.active ? this.home.p : cam.position;
    if (this.active) {
      const it = this.active; if (this.hover !== this._lh) { this._lh = this.hover; it.mech.onHover && it.mech.onHover(this.hover); } this.tween = Math.min(1, this.tween + dt / (ruhig ? 0.12 : this.leaving ? 0.38 : 0.6)); const k = ease(this.tween);
      if (!this.leaving) { this._aim(it); cam.position.lerpVectors(this.home.p, this.goal.p, k); cam.quaternion.slerpQuaternions(this.home.q, this.goal.q, k); }
      else { cam.position.lerpVectors(this.from.p, this.home.p, k); cam.quaternion.slerpQuaternions(this.from.q, this.home.q, k); }
      if (this.shake > 0) { this.shake -= dt; const a = this.shake * 0.03 * this.dist; cam.position.x += Math.sin(t * 70) * a; cam.position.y += Math.cos(t * 83) * a; }
      const e = this.leaving ? 1 - k : k, ox = e * this.panelPx / 2, oy = e * (this.rand.unten - this.rand.oben) / 2, off = Math.round(ox) + '|' + Math.round(oy); if (off !== this._off) { this._off = off; if (off !== '0|0') cam.setViewOffset(innerWidth, innerHeight, ox, oy, innerWidth, innerHeight); else cam.clearViewOffset(); }
      this.lamp.position.copy(cam.position); this.lamp.position.y += 0.25 * this.dist; this.lamp.distance = this.dist * 4 + 1.5; this.lamp.intensity = (this.leaving ? 1 - k : k) * (it.mech.lamp ?? 1) * 3.2 * Math.max(0.5, this.dist * this.dist);
      if (this.leaving && this.tween >= 1) { this.active = null; this.leaving = false; this.lamp.intensity = 0; cam.clearViewOffset(); this._off = ''; cam.position.copy(this.home.p); cam.quaternion.copy(this.home.q); this.host.onBlur && this.host.onBlur(it.id); if (this.pending) { const l = this.pending; this.pending = null; this.host.solve(l); } }
    }
    for (const it of this.items.values()) {
      if (it.fade > 0 && this.active !== it) { it.fade -= dt * 1.6; it.s0 ??= it.mech.group.scale.x; it.mech.group.scale.setScalar(Math.max(0.001, it.s0 * it.fade)); if (it.fade <= 0) it.mech.group.visible = false; } if (it.hidden && !(it.fade > 0) && this.active !== it) continue; // place.gone: verschwindet nach dem Lösen
      const g = it.mech.group; if (!it.wp) { it.wp = g.getWorldPosition(V()); } const d = it.wp.distanceTo(cp), act = this.active === it; if (it.place.moving) g.getWorldPosition(it.wp); g.userData.aktiv = act; // gfx/sicht.js verschmilzt nur ruhende Apparate
      const vis = act || d < (it.place.maxDist || 38); if (g.visible !== vis && !it.hidden) g.visible = vis; if (vis && (act || d < 24) && it.mech.update) it.mech.update(dt, t, { focused: act && !this.leaving, near: d < 6, hover: act && !this.leaving ? this.hover : null });
    }
  }
}

// ---------------------------------------------------------------- Hilfen für Apparate
// Beschriftung als Textur (weiße/goldene Schrift auf Grund); liefert { tex, set(text) }
export function textPlate(text, { w = 256, h = 128, font = '700 84px "Cinzel", Georgia, serif', fg = '#f3dfae', bg = null, glow = null, align = 'center', pad = 10 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const p = { tex, canvas: c, ctx: x, text: null, set(s, o = {}) { s = sag(s); const key = s + '|' + (o.fg || '') + '|' + (o.bg || ''); if (key === p.text) return; p.text = key; x.clearRect(0, 0, w, h); if (o.bg || bg) { x.fillStyle = o.bg || bg; x.fillRect(0, 0, w, h); }
    let f = font; x.font = f; const mw = Math.max(...String(s).split('\n').map(l => x.measureText(l).width)); if (mw > w - pad * 2) { f = font.replace(/(\d+(?:\.\d+)?)px/, (_, n) => `${Math.floor(n * (w - pad * 2) / mw)}px`); x.font = f; }
    const size = +f.match(/(\d+(?:\.\d+)?)px/)[1], L = String(s).split('\n'); x.textAlign = align; x.textBaseline = 'middle'; const tx = align === 'center' ? w / 2 : align === 'left' ? pad : w - pad; if (glow || o.glow) { x.shadowColor = o.glow || glow; x.shadowBlur = size * 0.35; }
    x.fillStyle = o.fg || fg; L.forEach((l, i) => x.fillText(l, tx, h / 2 + (i - (L.length - 1) / 2) * size * 1.12 + size * 0.04)); x.shadowBlur = 0; tex.needsUpdate = true; } };
  p.set(text); return p;
}
// Schild mit Text als Mesh (durchsichtiger Grund möglich)
export function textMesh(text, W, H, o = {}) {
  const px = o.px || 320, pl = textPlate(text, { ...o, w: Math.round(W * px), h: Math.round(H * px), font: o.font || `700 ${Math.round(H * px * 0.62)}px "Cinzel", Georgia, serif` });
  const mat = o.lit ? new THREE.MeshStandardMaterial({ map: pl.tex, transparent: !o.bg, roughness: 0.8 }) : new THREE.MeshBasicMaterial({ map: pl.tex, transparent: !o.bg, depthWrite: !!o.bg, toneMapped: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); m.userData.plate = pl; m.setText = (s, oo) => pl.set(s, oo); return m;
}
// weiches Nachziehen eines Werts (Feder ohne Überschwingen)
export const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
// gemeinsame Metalle und Hölzer der Apparate
const std = (color, metalness, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
export const MM = {
  bronze: std(0xb07a3c, 0.75, 0.42), brass: std(0xd6a84c, 0.8, 0.32), iron: std(0x4a4c52, 0.7, 0.55), rust: std(0x7a4a30, 0.35, 0.85), dark: std(0x211c18, 0.2, 0.8), steel: std(0x8d949c, 0.85, 0.35),
  wood: std(0x6e4526, 0, 0.8), woodDark: std(0x3e2716, 0, 0.85), stone: std(0x8a857b, 0, 0.92), stoneDark: std(0x4b4843, 0, 0.95), bone: std(0xe6dcc0, 0, 0.7), velvet: std(0x5c1620, 0, 0.95),
  glow: c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }),
};
// Spiegelungen für Metall: kleine künstliche Umgebung (warm vorne, kalt oben). Einmal beim Start aufrufen.
export function setupMechEnv(renderer) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), add = (c, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(0x0b0c10); add(new THREE.Color(5, 2.8, 1.2), 4, 1.5, 4, 2.2, 3); add(new THREE.Color(3, 1.7, 0.8), -5, 0.5, 3, 1.5, 3); add(new THREE.Color(0.7, 1.0, 1.7), 0, 6, 1, 6, 4); add(new THREE.Color(0.22, 0.16, 0.12), 0, -4, 0, 12, 12); add(new THREE.Color(0.16, 0.15, 0.16), 0, 0, -6, 14, 8);
  const rt = pm.fromScene(s, 0.03); pm.dispose(); for (const m of Object.values(MM)) if (m && m.isMaterial) { m.envMap = rt.texture; m.envMapIntensity = 0.9; m.needsUpdate = true; } MM.env = rt.texture; return rt.texture;
}
