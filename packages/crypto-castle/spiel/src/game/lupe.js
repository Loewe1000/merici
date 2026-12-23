// Was der Finger verdeckt, steht groß darüber: Name des gewählten Teils, bei kleinen Teilen dazu ein vergrößerter Ausschnitt des Bilds. Nur für Finger.
//   const L = createLupe(leinwand)   L.zeige(f | null)  gleich nach dem Zeichnen aufrufen, nur dann steht das Bild noch in der Leinwand
//     f: { x, y: Finger in Pixeln, seit: Zeitpunkt des Aufsetzens, r: Rechteck des Teils [x0, y0, x1, y1] oder null, name, gleitet: hat sich bewegt, klein?: Lupe erzwingen }
// Hebt der Finger ab, bleibt der Name noch kurz am Teil stehen.
import { sag } from './eingabe.js';
const D = 9.6 /* rem */, WEIT = 2, KLEIN = 44, WARTE = 140, BLEIBT = 2200;
export function createLupe(leinwand) {
  const el = document.createElement('div'), c = document.createElement('canvas'), b = document.createElement('b'); el.id = 'lupe'; el.setAttribute('aria-hidden', 'true'); el.hidden = true; el.append(c, b); document.body.append(el); const x = c.getContext('2d'); let alt = '', letzt = null, bis = 0;
  const name = t => { t = sag(String(t || '').replace(/<[^>]+>/g, '')); if (t !== alt) { alt = t; b.textContent = t; } b.hidden = !t; };
  const setze = (px, py, unten) => { const w = el.offsetWidth / 2 + 6, h = el.offsetHeight; px = Math.max(w, Math.min(innerWidth - w, px)); el.style.transform = `translate(${px.toFixed(1)}px,${Math.max(6, unten ? py : py - h).toFixed(1)}px) translate(-50%,0)`; };
  return { zeige(f) {
    const t = performance.now(); if (!f) { if (letzt && t < bis && letzt.r) { if (!c.hidden) { c.hidden = true; } name(letzt.name); setze((letzt.r[0] + letzt.r[2]) / 2, letzt.r[1] - 10); return; } if (!el.hidden) { el.hidden = true; } letzt = null; return; }
    if (!f.name || (!f.gleitet && t - f.seit < WARTE)) { letzt = f.name ? f : null; bis = t + BLEIBT; el.hidden = !(f.name && el.hidden === false && t - f.seit > WARTE); return; }
    letzt = f; bis = t + BLEIBT; el.hidden = false; name(f.name); const klein = f.klein || !f.r || Math.min(f.r[2] - f.r[0], f.r[3] - f.r[1]) < KLEIN; c.hidden = !klein;
    if (klein) { const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), g = D * rem, dpr = Math.min(2, devicePixelRatio), n = Math.round(g * dpr); if (c.width !== n) { c.width = c.height = n; } const q = leinwand.width / innerWidth, s = g / WEIT; x.drawImage(leinwand, (f.x - s / 2) * q, (f.y - s / 2) * q, s * q, s * q, 0, 0, n, n); x.strokeStyle = 'rgba(255,240,200,.85)'; x.lineWidth = 1.5 * dpr; const m = n / 2, k = 7 * dpr; x.beginPath(); x.moveTo(m - k, m); x.lineTo(m + k, m); x.moveTo(m, m - k); x.lineTo(m, m + k); x.stroke(); }
    const h = el.offsetHeight; if (f.y - 46 - h > 4) setze(f.x, f.y - 46); else setze(f.x + (f.x > innerWidth / 2 ? -1 : 1) * (el.offsetWidth / 2 + 56), Math.max(6, f.y - h / 2), true);
  }, weg() { letzt = null; el.hidden = true; } };
}
