// Maus, Mausfang und Klicks. Einzige Stelle, die entscheidet, wohin gezeigt wird.
//   const Z = createZeiger({ dom, controls, camera, lage(), tempo() })
//     lage() → 'laufen' | 'station' | 'griff' | ''      station und griff: Zeiger frei · '' : Menü oder Fenster, das Bild bekommt keine Klicks
//   Z.art      'fang' (Browser fängt die Maus) | 'frei' (Zeigerbetrieb: linke Taste halten und ziehen schaut um, kurzer Klick ist die Tat am Zeiger)
//   Z.punkt()  Vector2 von −1 bis 1: Bildmitte beim Laufen mit Fang, sonst der Mausort
//   Z.fange()  Maus fangen (nach einem Klick), schlägt es zweimal fehl, gilt für diese Sitzung der Zeigerbetrieb       Z.frei() Maus freigeben
//   Z.on('klick' | 'zug' | 'rad' | 'taste' | 'schwebt' | 'weg' | 'art', fn)
//     klick { x, y, taste } · zug { phase: 'an' | 'zieht' | 'ab', dx, dy, x, y } nur an der Station · rad { dy } · taste (KeyboardEvent, liefert true = verbraucht) · weg { art: 'verloren' (Esc, Fensterwechsel) | 'gewollt' (Z.frei) | 'verweigert' } · art: Zeigerbetrieb hat begonnen
// Zum Testen: ?maus=frei
import * as THREE from 'three';

const KURZ = 6, KNAPP = 300, MITTE = new THREE.Vector2(0, 0);
export function createZeiger({ dom, controls, camera, lage = () => 'laufen', tempo = () => 1 }) {
  const ort = new THREE.Vector2(0, 0), hoerer = {}, sage = (n, e) => { for (const f of hoerer[n] || []) if (f(e) === true) return true; return false; }, e3 = new THREE.Euler(0, 0, 0, 'YXZ'); let art = 'fang', fehl = 0, druck = null, gewollt = false;
  try { if (new URLSearchParams(location.search).get('maus') === 'frei' || sessionStorage.getItem('cryptocastle3d-maus') === 'frei') art = 'frei'; } catch (e) { /* kein Speicher */ }
  const Z = {
    get art() { return art; }, get gefangen() { return controls.isLocked; }, get zieht() { return !!druck && druck.zug; },
    punkt: () => (art === 'fang' && lage() === 'laufen' ? MITTE : ort),
    on(n, f) { (hoerer[n] ||= []).push(f); },
    fange() { if (art === 'frei' || controls.isLocked) return; const mitKlick = navigator.userActivation ? navigator.userActivation.isActive : true, nein = () => { if (controls.isLocked || !mitKlick) return sage('weg', { art: 'verweigert' }); if (++fehl >= 2) zeigerbetrieb(); else sage('weg', { art: 'verweigert' }); }; try { const p = document.body.requestPointerLock(); if (p && p.catch) p.catch(nein); } catch (e) { nein(); } },
    frei() { if (document.pointerLockElement) { gewollt = true; document.exitPointerLock(); } },
    schau(dx, dy) { const k = 0.0022 * tempo(); e3.setFromQuaternion(camera.quaternion); e3.y -= dx * k; e3.x = Math.max(-1.45, Math.min(1.45, e3.x - dy * k)); e3.z = 0; camera.quaternion.setFromEuler(e3); },
  };
  function zeigerbetrieb() { art = 'frei'; try { sessionStorage.setItem('cryptocastle3d-maus', 'frei'); } catch (e) { /* */ } sage('art'); }
  if (!document.body.requestPointerLock) art = 'frei';
  controls.addEventListener('lock', () => { fehl = 0; }); controls.addEventListener('unlock', () => { const g = gewollt; gewollt = false; sage('weg', { art: g ? 'gewollt' : 'verloren' }); });
  const setze = e => ort.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  dom.addEventListener('pointerdown', e => {
    const l = lage(); if (!l) return; if (l === 'laufen' && art === 'fang') return; setze(e); if (e.button !== 0) return; // mit Fang kommt der Klick über mousedown am Fenster
    druck = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), l, zug: false }; try { dom.setPointerCapture(e.pointerId); } catch (x) { /* Zeiger schon weg */ }
  });
  addEventListener('mousedown', e => { if (e.button === 0 && lage() === 'laufen' && art === 'fang' && controls.isLocked) sage('klick', { x: 0, y: 0 }); });
  dom.addEventListener('pointermove', e => {
    setze(e); if (!druck) { sage('schwebt', ort); return; } const dx = e.clientX - druck.x, dy = e.clientY - druck.y; if (!druck.zug && Math.hypot(e.clientX - druck.x0, e.clientY - druck.y0) < KURZ) return;
    if (!druck.zug) { druck.zug = true; if (druck.l !== 'laufen') sage('zug', { phase: 'an', dx: 0, dy: 0, x: (druck.x0 / innerWidth) * 2 - 1, y: 1 - (druck.y0 / innerHeight) * 2 }); } druck.x = e.clientX; druck.y = e.clientY;
    if (druck.l === 'laufen') Z.schau(dx, dy); else sage('zug', { phase: 'zieht', dx, dy, x: ort.x, y: ort.y });
  });
  dom.addEventListener('pointerleave', () => { if (!druck) ort.set(9, 9); }); // Maus auf einem Knopf: Im Bild ist dann nichts gemeint, kein Umriss bleibt stehen
  const los = e => { const d = druck; if (!d) return; druck = null; setze(e); if (d.zug) { if (d.l !== 'laufen') sage('zug', { phase: 'ab', dx: 0, dy: 0, x: ort.x, y: ort.y }); return; } if (e.type === 'pointerup' && lage() === d.l && (d.l !== 'laufen' || performance.now() - d.t < KNAPP)) sage('klick', { x: ort.x, y: ort.y }); };
  addEventListener('pointerup', los); addEventListener('pointercancel', los); addEventListener('blur', () => { druck = null; });
  addEventListener('wheel', e => { if (lage()) sage('rad', { dy: e.deltaY, modus: e.deltaMode, ziel: e.target }); }, { passive: true });
  addEventListener('keydown', e => { if (sage('taste', e)) e.preventDefault(); });
  return Z;
}
