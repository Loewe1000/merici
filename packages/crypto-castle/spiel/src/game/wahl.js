// Tastatur an den Stationen: A und D wählen eine Stelle, W und S verstellen sie, E bestätigt, Q geht weg. Pfeiltasten gehen genauso.
//   richtung(code)          → [dx, dy] oder null. dy: 1 = W (weiter, nach oben), -1 = S
//   weiter(L, i, dx, dy)    L: Rechtecke [x0, y0, x1, y1] in Pixeln, i: gewählt (-1 = nichts) → nächste Nummer. A und D gehen in Leserichtung durch alle Stellen, W und S zur nächsten darüber oder darunter
//   umriss(ecken, camera)   Rechteck um Weltpunkte im Bild, null: hinter der Kamera
//   quader(M, [x, y, z], [bx, by, bz])   acht Ecken eines Quaders (Mitte, halbe Maße) im Raum der Matrix M als Weltpunkte
//   const W = createWahl()  W.zeige(r | null)   goldener Rahmen um die gewählte Stelle. r: { r: [x0, y0, x1, y1], stellt?: W/S-Pfeile zeigen, klickt?: E zeigen }
//   nummeriere(l, ziffern)  Knöpfe einer Station ohne eigene Taste bekommen 1, 2, 3, wo Ziffern Walzen stellen R, T, G
//   dunkel(k)               schwarze Blende, k 0 … 1 … 0: in der Mitte ist das Bild schwarz, dort springt die Kamera in die Vogelperspektive
import * as THREE from 'three';

export function nummeriere(l, ziffern = true) { const frei = (ziffern ? ['1', '2', '3'] : ['R', 'T', 'G']).filter(t => !l.some(b => b.taste === t)); return l.map(b => (b.info || b.haupt || b.taste ? b : { ...b, taste: frei.shift() })); }
export const istTaste = (b, code) => !!b.taste && (code === 'Key' + b.taste || code === 'Digit' + b.taste);
export const quader = (M, c, h) => ECKEN.map(e => new THREE.Vector3(c[0] + e.x * h[0], c[1] + e.y * h[1], c[2] + e.z * h[2]).applyMatrix4(M));
const TASTE = { KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1] };
export const richtung = code => TASTE[code] || null;

const mx = r => (r[0] + r[2]) / 2, my = r => (r[1] + r[3]) / 2;
function lesen(L) { // Zeile für Zeile, links nach rechts
  const l = L.map((r, i) => i).sort((a, b) => my(L[a]) - my(L[b])), Z = []; let y = -1e9;
  for (const i of l) { const h = L[i][3] - L[i][1]; if (my(L[i]) - y > 0.6 * Math.max(h, 12)) { Z.push([]); y = my(L[i]); } Z[Z.length - 1].push(i); }
  return Z.flatMap(z => z.sort((a, b) => mx(L[a]) - mx(L[b])));
}
export function weiter(L, i, dx, dy) {
  if (!L.length) return -1; const O = lesen(L); if (i < 0 || !L[i]) return dx < 0 ? O[O.length - 1] : O[0];
  if (dx) return O[(O.indexOf(i) + dx + O.length) % O.length];
  let best = i, wert = 1e9; for (let j = 0; j < L.length; j++) { const a = (my(L[i]) - my(L[j])) * dy; if (j === i || a < 0.4 * Math.min(L[i][3] - L[i][1], L[j][3] - L[j][1])) continue; const luecke = Math.max(0, L[j][0] - L[i][2], L[i][0] - L[j][2]), w = a + 3 * luecke + 0.3 * Math.abs(mx(L[i]) - mx(L[j])); if (w < wert) { wert = w; best = j; } }
  return best;
}
const v = new THREE.Vector3();
export function umriss(ecken, camera) {
  const r = [1e9, 1e9, -1e9, -1e9]; for (const e of ecken) { v.copy(e).applyMatrix4(camera.matrixWorldInverse); if (v.z > -0.01) return null; v.applyMatrix4(camera.projectionMatrix); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); }
  return r;
}
export const ECKEN = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => new THREE.Vector3(x, y, z))));

let vorhang = null; export function dunkel(k) { const a = Math.max(0, Math.min(1, 1.35 - Math.abs(2 * k - 1) * 1.35)); if (!vorhang) { if (!a) return; vorhang = document.createElement('div'); vorhang.style.cssText = 'position:fixed;inset:0;z-index:5;background:#05060a;pointer-events:none'; document.body.append(vorhang); } vorhang.hidden = !a; vorhang.style.opacity = a.toFixed(3); }
const STIL = `#rahmen { position:fixed; left:0; top:0; z-index:21; pointer-events:none; border:3px solid #ffd257; border-radius:.5rem; box-shadow:0 0 0 1px rgba(20,10,0,.75), 0 0 1.1rem .25rem rgba(255,196,70,.75), inset 0 0 1rem .1rem rgba(255,206,96,.45); animation:rahmen 1.5s ease-in-out infinite; }
#rahmen[hidden] { display:none; } #rahmen kbd { position:absolute; left:50%; translate:-50% 0; font:700 .95rem/1.25 var(--lese); padding:.05rem .45rem; color:#2a1607; background:#ffd257; border:0; border-radius:.3rem; box-shadow:0 1px 5px #000a; white-space:nowrap; } #rahmen .auf { bottom:calc(100% + .3rem); } #rahmen .ab, #rahmen .e { top:calc(100% + .3rem); }
#rahmen:not(.stellt) :is(.auf,.ab), #rahmen:not(.klickt) .e, .finger #rahmen .e { display:none; } @keyframes rahmen { 50% { box-shadow:0 0 0 1px rgba(20,10,0,.75), 0 0 1.7rem .5rem rgba(255,206,96,.95), inset 0 0 1.3rem .2rem rgba(255,216,120,.6); } } @media (prefers-reduced-motion: reduce) { #rahmen { animation:none; } }`;
export function createWahl() {
  const st = document.createElement('style'); st.textContent = STIL; document.head.append(st);
  const el = document.createElement('div'); el.id = 'rahmen'; el.hidden = true; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<kbd class="auf">▲<span class="nur-maus"> W</span></kbd><kbd class="ab"><span class="nur-maus">S </span>▼</kbd><kbd class="e">E</kbd>'; document.body.append(el); let sig = '';
  return { zeige(w) {
    if (!w || !w.r) { if (!el.hidden) { el.hidden = true; sig = ''; } return; } const P = 5, [x0, y0, x1, y1] = w.r, s = [x0, y0, x1, y1].map(q => q.toFixed(1)).join() + !!w.stellt + !!w.klickt; if (s === sig) return; sig = s;
    el.hidden = false; el.classList.toggle('stellt', !!w.stellt); el.classList.toggle('klickt', !!w.klickt); el.style.transform = `translate(${(x0 - P).toFixed(1)}px,${(y0 - P).toFixed(1)}px)`; el.style.width = (x1 - x0 + 2 * P).toFixed(1) + 'px'; el.style.height = (y1 - y0 + 2 * P).toFixed(1) + 'px';
  } };
}
