// Maus, Mausfang und Klicks. Einzige Stelle, die entscheidet, wohin gezeigt wird.
//   const Z = createZeiger({ dom, controls, camera, lage(), tempo() })
//     lage() → 'laufen' | 'station' | 'griff' | ''      station und griff: Zeiger frei · '' : Menü oder Fenster, das Bild bekommt keine Klicks
//   Z.art      'fang' (Browser fängt die Maus) | 'frei' (Zeigerbetrieb: linke Taste halten und ziehen schaut um, kurzer Klick ist die Tat am Zeiger)
//   Z.punkt()  Vector2 von −1 bis 1: Bildmitte beim Laufen mit Fang, sonst der Mausort
//   Z.fange()  Maus fangen (nach einem Klick), schlägt es zweimal fehl, gilt für diese Sitzung der Zeigerbetrieb       Z.frei() Maus freigeben
// Finger (und Stift) gehen einen eigenen Weg, siehe unten. Welche Art gilt, sagt jedes Ereignis selbst (eingabe.js):
//   Im Gehen: links unten das Laufkreuz (Z.lauf), jeder andere Finger schaut um, kurzer Tipp = Klick am Tippunkt. Z.punkt() ist sonst die Bildmitte, darauf bezieht sich der Tatknopf
//   An der Station: Ziehen an einer Walze ist 'zug'. Wo nichts zu ziehen ist, darf der Finger gleiten, geklickt wird beim Loslassen. 'druck' { x, y }: Finger liegt auf · Z.liegt: { seit, zug } solange
//   Z.los()   alle Finger gelten als abgehoben, ohne Klick (Drehen, Fensterwechsel)
//   Z.on('klick' | 'zug' | 'rad' | 'taste' | 'schwebt' | 'weg' | 'art', fn)
//     klick { x, y, taste } · zug { phase: 'an' | 'zieht' | 'ab', dx, dy, x, y } nur an der Station · rad { dy } · taste (KeyboardEvent, liefert true = verbraucht) · weg { art: 'verloren' (Esc, Fensterwechsel) | 'gewollt' (Z.frei) | 'verweigert' } · art: Zeigerbetrieb hat begonnen
// Zum Testen: ?maus=frei
import * as THREE from 'three';
import { I, istFinger } from './eingabe.js';
import { createLaufkreuz } from './laufkreuz.js';

const KURZ = 6, KNAPP = 300, ZITTER = 12, TIPP = 450, RAND = 24 /* ab hier gehört ein Wisch Safari */, SCHAU = 1.5 /* Finger wischen kürzer als Mäuse */, MITTE = new THREE.Vector2(0, 0);
export function createZeiger({ dom, controls, camera, lage = () => 'laufen', tempo = () => 1 }) {
  const ort = new THREE.Vector2(0, 0), hoerer = {}, sage = (n, e) => { for (const f of hoerer[n] || []) if (f(e) === true) return true; return false; }, e3 = new THREE.Euler(0, 0, 0, 'YXZ'); let art = 'fang', fehl = 0, druck = null, gewollt = false;
  try { if (new URLSearchParams(location.search).get('maus') === 'frei' || sessionStorage.getItem('cryptocastle3d-maus') === 'frei') art = 'frei'; } catch (e) { /* kein Speicher */ }
  const Z = {
    get art() { return art; }, get gefangen() { return controls.isLocked; }, get zieht() { return !!druck && druck.zug; }, lauf: null, get liegt() { return F.fest; },
    punkt: () => (lage() === 'laufen' && (I.finger ? !tippt : art === 'fang') ? MITTE : ort),
    on(n, f) { (hoerer[n] ||= []).push(f); },
    fange() { if (I.finger || art === 'frei' || controls.isLocked) return; const mitKlick = navigator.userActivation ? navigator.userActivation.isActive : true, nein = () => { if (controls.isLocked || !mitKlick) return sage('weg', { art: 'verweigert' }); if (++fehl >= 2) zeigerbetrieb(); else sage('weg', { art: 'verweigert' }); }; try { const p = document.body.requestPointerLock(); if (p && p.catch) p.catch(nein); } catch (e) { nein(); } },
    frei() { if (document.pointerLockElement) { gewollt = true; document.exitPointerLock(); } },
    schau(dx, dy) { const k = 0.0022 * tempo(); e3.setFromQuaternion(camera.quaternion); e3.y -= dx * k; e3.x = Math.max(-1.45, Math.min(1.45, e3.x - dy * k)); e3.z = 0; camera.quaternion.setFromEuler(e3); },
  };
  function zeigerbetrieb() { art = 'frei'; try { sessionStorage.setItem('cryptocastle3d-maus', 'frei'); } catch (e) { /* */ } sage('art'); }
  if (!document.body.requestPointerLock) art = 'frei';
  controls.addEventListener('lock', () => { fehl = 0; }); controls.addEventListener('unlock', () => { const g = gewollt; gewollt = false; sage('weg', { art: g ? 'gewollt' : 'verloren' }); });
  const setze = e => ort.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  dom.addEventListener('pointerdown', e => {
    if (istFinger(e)) return fingerAn(e);
    const l = lage(); if (!l) return; if (l === 'laufen' && art === 'fang') return; setze(e); if (e.button !== 0) return; // mit Fang kommt der Klick über mousedown am Fenster
    druck = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), l, zug: false }; try { dom.setPointerCapture(e.pointerId); } catch (x) { /* Zeiger schon weg */ }
  });
  addEventListener('mousedown', e => { if (e.button === 0 && lage() === 'laufen' && art === 'fang' && controls.isLocked) sage('klick', { x: 0, y: 0 }); });
  dom.addEventListener('pointermove', e => {
    if (istFinger(e)) return fingerHin(e);
    setze(e); if (!druck) { sage('schwebt', ort); return; } const dx = e.clientX - druck.x, dy = e.clientY - druck.y; if (!druck.zug && Math.hypot(e.clientX - druck.x0, e.clientY - druck.y0) < KURZ) return;
    if (!druck.zug) { druck.zug = true; if (druck.l !== 'laufen') sage('zug', { phase: 'an', dx: 0, dy: 0, x: (druck.x0 / innerWidth) * 2 - 1, y: 1 - (druck.y0 / innerHeight) * 2 }); } druck.x = e.clientX; druck.y = e.clientY;
    if (druck.l === 'laufen') Z.schau(dx, dy); else sage('zug', { phase: 'zieht', dx, dy, x: ort.x, y: ort.y });
  });
  dom.addEventListener('pointerleave', e => { if (!druck && !istFinger(e)) ort.set(9, 9); }); // Maus auf einem Knopf: Im Bild ist dann nichts gemeint, kein Umriss bleibt stehen
  const los = e => { if (istFinger(e)) return fingerAb(e); const d = druck; if (!d) return; druck = null; setze(e); if (d.zug) { if (d.l !== 'laufen') sage('zug', { phase: 'ab', dx: 0, dy: 0, x: ort.x, y: ort.y }); return; } if (e.type === 'pointerup' && lage() === d.l && (d.l !== 'laufen' || performance.now() - d.t < KNAPP)) sage('klick', { x: ort.x, y: ort.y }); };
  addEventListener('pointerup', los); addEventListener('pointercancel', los); addEventListener('blur', () => { druck = null; Z.los(); });
  // ------------------------------------------------------------ Finger. Jeder behält seine Aufgabe, bis er abhebt
  const kreuz = createLaufkreuz(), F = { kreuz: null, blick: null, fest: null }; let tippt = false; Z.kreuz = kreuz;
  const tipp = (x, y) => { ort.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2); tippt = true; try { sage('klick', { x: ort.x, y: ort.y }); } finally { tippt = false; } };
  function fingerAn(e) {
    const l = lage(); if (!l) return; const f = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, seit: performance.now(), l, zug: false }; try { dom.setPointerCapture(e.pointerId); } catch (x) { /* Finger schon weg */ }
    if (l === 'station') { if (F.fest) return; F.fest = f; setze(e); sage('druck', { x: ort.x, y: ort.y }); return; }
    const unten = f.y > innerHeight - RAND / 2; // Wisch vom unteren Rand: Home oder Dock, nicht laufen und nicht umsehen
    if (!F.kreuz && f.x >= RAND && f.x < innerWidth * 0.36 && f.y > innerHeight * 0.3 && !unten) { F.kreuz = f; kreuz.an(f.x, f.y); } else if (!F.blick && !unten) F.blick = f;
  }
  function fingerHin(e) {
    const f = [F.kreuz, F.blick, F.fest].find(q => q && q.id === e.pointerId); if (!f) return; if (f === F.fest) setze(e); if (!f.zug && Math.hypot(e.clientX - f.x0, e.clientY - f.y0) < ZITTER) return; const dx = e.clientX - f.x, dy = e.clientY - f.y;
    if (!f.zug) { f.zug = true; if (f === F.fest) { ort.set((f.x0 / innerWidth) * 2 - 1, 1 - (f.y0 / innerHeight) * 2); /* gemeint ist, wo der Finger aufsaß */ f.zieht = sage('zug', { phase: 'an', dx: 0, dy: 0, x: ort.x, y: ort.y }); setze(e); } else if (f === F.blick) { f.x = e.clientX; f.y = e.clientY; return; } } f.x = e.clientX; f.y = e.clientY;
    if (f === F.kreuz) { const v = kreuz.hin(f.x, f.y); Z.lauf = v.w > 0 ? v : null; } else if (f === F.blick) Z.schau(dx * SCHAU, dy * SCHAU); else if (f.zieht) sage('zug', { phase: 'zieht', dx, dy, x: ort.x, y: ort.y });
  }
  function fingerAb(e) {
    const f = [F.kreuz, F.blick, F.fest].find(q => q && q.id === e.pointerId), gut = e.type === 'pointerup'; if (!f) return;
    if (f === F.kreuz) { F.kreuz = null; Z.lauf = null; kreuz.ab(); } else if (f === F.blick) F.blick = null; else { F.fest = null; if (gut) setze(e); if (f.zieht) { sage('zug', { phase: 'ab', dx: 0, dy: 0, x: ort.x, y: ort.y }); return; } if (gut && lage() === 'station') tipp(e.clientX, e.clientY); return; }
    if (gut && !f.zug && lage() === f.l && performance.now() - f.seit < TIPP) tipp(e.clientX, e.clientY);
  }
  Z.los = () => { if (F.fest?.zieht) sage('zug', { phase: 'ab', dx: 0, dy: 0, x: ort.x, y: ort.y }); if (F.kreuz) kreuz.ab(); F.kreuz = F.blick = F.fest = null; Z.lauf = null; };
  for (const n of ['touchstart', 'touchend']) dom.addEventListener(n, e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // keine nachgeahmte Maus, kein Doppeltipp-Zoom
  addEventListener('visibilitychange', () => { if (document.hidden) Z.los(); });
  addEventListener('wheel', e => { if (lage()) sage('rad', { dy: e.deltaY, modus: e.deltaMode, ziel: e.target }); }, { passive: true });
  addEventListener('keydown', e => { if (sage('taste', e)) e.preventDefault(); });
  return Z;
}
