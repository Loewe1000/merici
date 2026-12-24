// Laufkreuz für den linken Daumen. Es liegt blass unten links und springt dahin, wo der Daumen aufsetzt. Zieht er weiter als der Rand, kommt das Kreuz mit.
//   const L = createLaufkreuz()   L.an(x, y)  Daumen sitzt     L.hin(x, y) → { x, y, w }  Richtung von −1 bis 1 (y: 1 = vorwärts), w: Weite 0 … 1     L.ab()     L.zeige(an)
export function createLaufkreuz() {
  const el = document.createElement('div'), k = document.createElement('i'); el.id = 'kreuz'; el.setAttribute('aria-hidden', 'true'); el.append(k); document.body.append(el); let x0 = 0, y0 = 0, R = 60;
  const lege = (x, y) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }, knopf = (x, y) => { k.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  const L = {
    an(x, y) { R = (el.offsetWidth || 128) * 0.42; x0 = x; y0 = y; el.classList.add('an'); lege(x, y); knopf(0, 0); },
    hin(x, y) { let dx = x - x0, dy = y - y0; const d = Math.hypot(dx, dy); if (d > R) { const q = (d - R) / d; x0 += dx * q; y0 += dy * q; dx = x - x0; dy = y - y0; lege(x0, y0); } knopf(dx, dy); const e = Math.hypot(dx, dy), w = Math.max(0, Math.min(1, (e / R - 0.12) / 0.78)), q = e ? w / e : 0; return { x: dx * q, y: -dy * q, w }; },
    ab() { el.classList.remove('an'); el.style.transform = ''; k.style.transform = ''; }, zeige(an) { if (el.hidden === an) el.hidden = !an; } };
  return L;
}
