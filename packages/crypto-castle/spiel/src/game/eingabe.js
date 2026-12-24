// Womit wird gerade gespielt: Finger oder Maus und Tastatur? Entscheidet jedes Ereignis neu, nicht das Gerät: Ein iPad meldet sich als Mac, und mit Tastatur oder Trackpad gilt dort dasselbe wie am Computer.
//   I.finger            true: zuletzt wurde berührt (oder das Gerät kennt nichts anderes)          I.bei(fn)  bei jedem Wechsel, fn(finger)
//   istFinger(e)        Zeigerereignis von Finger oder Stift?
//   sag(text)           Text für diese Eingabe: „Klick auf“ wird am Finger „Tipp auf“, <kbd>H</kbd> wird „Hilfe“. Wo ein Satz am Finger ganz anders heißt, stehen beide Fassungen da: ⟦mit Maus und Tasten|mit dem Finger⟧
//   wandle(el)          dasselbe für alles, was in el jemals an Text auftaucht (Fenster, Zettelbrett)
// body.finger schaltet in index.html die Anzeige um (.nur-finger, .nur-maus). Zum Testen: ?eingabe=finger
const mq = q => { try { return matchMedia(q).matches; } catch (e) { return false; } }, hoerer = [];
export const istFinger = e => e.pointerType === 'touch' || e.pointerType === 'pen';
export const I = { finger: new URLSearchParams(location.search).get('eingabe') === 'finger' || (navigator.maxTouchPoints > 0 && mq('(pointer: coarse)')), bei(f) { hoerer.push(f); } };
const zeig = () => document.body.classList.toggle('finger', I.finger), setze = f => { if (I.finger === f) return; I.finger = f; zeig(); for (const h of hoerer) h(f); }; zeig();
const imFeld = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '');
addEventListener('pointerdown', e => setze(istFinger(e)), true); addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) setze(false); }, true); addEventListener('wheel', () => setze(false), { capture: true, passive: true });
addEventListener('keydown', e => { if (!imFeld(e) && e.key !== 'Unidentified') setze(false); }, true); // die Bildschirmtastatur schreibt immer in ein Feld

const TASTE = { H: '„Hilfe“', N: '„Notizbuch“', Q: '„Zurück“' }, WAHL = /⟦([^|⟧]*)\|([^⟧]*)⟧/g;
export function sag(text) {
  if (!text) return text; const s = String(text).replace(WAHL, (_, m, f) => (I.finger ? f : m)); if (!I.finger) return s;
  return s.replace(/<kbd>([HNQ])<\/kbd>/g, (_, k) => TASTE[k]).replace(/K[lL]ick/g, 'Tipp').replace(/klick/g, 'tipp');
}
export function wandle(el) {
  const text = n => { const t = sag(n.data); if (t !== n.data) n.data = t; }, alles = n => { if (n.nodeType === 3) return text(n); if (n.nodeType !== 1 || /^(TEXTAREA|SCRIPT|STYLE)$/.test(n.tagName)) return; if (n.tagName === 'KBD' && I.finger && TASTE[n.textContent]) { if (n.parentElement?.tagName === 'BUTTON') n.remove(); else n.replaceWith(TASTE[n.textContent]); return; } for (const k of [...n.childNodes]) alles(k); };
  new MutationObserver(L => { for (const m of L) { if (m.type === 'characterData') text(m.target); else for (const n of m.addedNodes) alles(n); } }).observe(el, { childList: true, subtree: true, characterData: true }); alles(el);
}
