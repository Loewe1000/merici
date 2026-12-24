// Gemeinsame Bausteine für Apparate: Walzen, Prüfhebel, Kurbel, Knopf, Rahmen – und das einfache Walzenschloss.
import * as THREE from 'three';
import { MM, textMesh, damp } from './core.js';

// Tippen über mehrere Walzen: Wohin kommt das nächste Zeichen? Zügig getippt wandert es weiter, nach einer Pause beginnt es bei der gewählten Walze, sonst bei start.
export const reihum = (n, pause = 2500) => { let i = 0, t = -1e9, zuletzt = null; return (wahl, start = 0) => { const jetzt = performance.now(), da = wahl >= 0 && wahl < n; i = wahl === zuletzt && jetzt - t < pause ? (i + 1) % n : da ? wahl : start; t = jetzt; zuletzt = wahl; return i; }; };
export const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], DIGITS = [...'0123456789'], HEX = [...'0123456789ABCDEF'];
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const cyl = (r, l, m, n = 24, r2 = r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, l, n), m); o.castShadow = o.receiveShadow = true; return o; };
export { box, cyl };

// Zeichenatlas je Zeichenvorrat und Stil (ein Canvas für alle Walzen)
const ATL = {};
function atlas(chars, style) {
  const key = style + chars.join('|'); if (ATL[key]) return ATL[key]; const S = 96, cols = 8, rows = Math.ceil(chars.length / cols), c = document.createElement('canvas'); c.width = cols * S; c.height = rows * S; const x = c.getContext('2d');
  const st = { bone: ['#b9a87f', '#1c0d03'], iron: ['#3b3d43', '#f1dba4'], stone: ['#8b867c', '#1f1a14'], rust: ['#6e4a34', '#ffe6b8'] }[style] || ['#d9c9a0', '#2a1607'];
  chars.forEach((ch, i) => { const X = (i % cols) * S, Y = Math.floor(i / cols) * S; x.fillStyle = st[0]; x.fillRect(X, Y, S, S); for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(${k % 2 ? '0,0,0' : '255,255,255'},.045)`; x.fillRect(X + ((k * 37) % S), Y + ((k * 53) % S), 9, 5); }
    x.fillStyle = st[1]; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = 72; x.font = `700 ${f}px Cinzel, Georgia, serif`; while (x.measureText(ch).width > S - 14 && f > 20) { f -= 4; x.font = `700 ${f}px Cinzel, Georgia, serif`; } x.fillText(ch, X + S / 2, Y + S / 2 + 4); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.fest = true; const mat = new THREE.MeshStandardMaterial({ map: t, roughness: style === 'iron' ? 0.62 : 0.95, metalness: style === 'iron' ? 0.35 : 0 });
  return (ATL[key] = { mat, uv: i => { const X = i % cols, Y = Math.floor(i / cols); return [X / cols, 1 - (Y + 1) / rows, (X + 1) / cols, 1 - Y / rows]; } });
}

// Walze: drehbar per Ziehen (hoch/runter), Klick auf obere/untere Hälfte, Mausrad, Pfeiltasten. Achse waagerecht, Vorderseite +z.
// drum({ chars, r = 0.16, w = 0.17, start = 0, style: 'bone'|'iron'|'stone'|'rust', label, audio, onChange }) -> { group, part, char, index, set(i|zeichen, sofort), update(dt), enabled }
const F = 12;
export function drum({ chars = DIGITS, r = 0.16, w = 0.17, start = 0, style = 'bone', label = 'Walze', audio, onChange }) {
  const at = atlas(chars, style), n = chars.length, g = new THREE.Group(), rot = new THREE.Group(); g.add(rot); const h = r * Math.tan(Math.PI / F), pos = [], nor = [], uv = [], idx = [];
  for (let k = 0; k < F; k++) { const a0 = -(k * 2 * Math.PI) / F, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a0), v = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q); for (const [x, y] of [[-w / 2, -h], [w / 2, -h], [w / 2, h], [-w / 2, h]]) { pos.push(...v(x, y, r).toArray()); nor.push(...v(0, 0, 1).toArray()); uv.push(0, 0); } const b = k * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, at.mat); m.castShadow = true; rot.add(m); for (const s of [-1, 1]) { const c = cyl(r * 1.06, 0.012, MM.brass, 24); c.rotation.z = Math.PI / 2; c.position.x = s * (w / 2 + 0.006); rot.add(c); }
  const mod = (a, b) => ((a % b) + b) % b; let want = start, cur = start, drawn = null, acc = 0;
  const fill = base => { const u = geo.attributes.uv; for (let k = 0; k < F; k++) { let off = mod(k - base, F); if (off > F / 2) off -= F; const c = at.uv(mod(base + off, n)); u.setXY(k * 4, c[0], c[1]); u.setXY(k * 4 + 1, c[2], c[1]); u.setXY(k * 4 + 2, c[2], c[3]); u.setXY(k * 4 + 3, c[0], c[3]); } u.needsUpdate = true; drawn = base; };
  const D = { group: g, enabled: true, get index() { return mod(want, n); }, get char() { return chars[mod(want, n)]; },
    set(v, instant) { const i = typeof v === 'number' ? v : chars.indexOf(v); if (i < 0) return; let d = mod(i - want, n); if (d > n / 2) d -= n; want += d; if (instant) cur = want; onChange && onChange(D); },
    step(d) { want += d; audio && audio.play('drum'); onChange && onChange(D); },
    update(dt) { cur = damp(cur, want, 16, dt); if (Math.abs(cur - want) < 0.002) cur = want; const b = Math.round(cur); if (b !== drawn) fill(b); rot.rotation.x = (cur * 2 * Math.PI) / F; } };
  // Fläche k liegt vorne, wenn rot.x = k·30°; beim Weiterzählen dreht die Walze nach unten
  D.part = { obj: g, label, walze: true, zeigt: () => D.char, enabled: () => D.enabled, step: d => D.step(d), onClick: e => { if (e.key) D.step(1); else { const o = g.parent.worldToLocal(g.getWorldPosition(new THREE.Vector3())); const root = rootOf(g); const c = root.worldToLocal(g.getWorldPosition(new THREE.Vector3())); D.step(e.local && e.local.y < c.y ? -1 : 1); } },
    onDrag: e => { acc += e.dy; while (acc > 26) { acc -= 26; D.step(1); } while (acc < -26) { acc += 26; D.step(-1); } }, onRelease: () => { acc = 0; } };
  fill(start); rot.rotation.x = (cur * 2 * Math.PI) / F; return D;
}
function rootOf(o) { while (o.parent && !o.userData.mechRoot) o = o.parent; return o; }

// Prüfhebel: Klick, Eingabetaste oder nach unten ziehen. lever({ label, onPull, s }) -> { group, part, update }
export function lever({ label = 'Hebel ziehen', onPull, s = 1, audio } = {}) {
  const g = new THREE.Group(), piv = new THREE.Group(); g.scale.setScalar(s); g.add(box(0.13, 0.34, 0.05, MM.iron, 0, 0, 0), box(0.035, 0.24, 0.02, MM.dark, 0, 0, 0.028)); for (const y of [-0.14, 0.14]) for (const x of [-0.045, 0.045]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), MM.brass); b.position.set(x, y, 0.027); g.add(b); }
  piv.position.z = 0.03; g.add(piv); const arm = cyl(0.013, 0.17, MM.steel, 12); arm.rotation.x = Math.PI / 2; arm.position.z = 0.085; const kn = new THREE.Mesh(new THREE.SphereGeometry(0.034, 20, 14), new THREE.MeshStandardMaterial({ color: 0xa3261c, roughness: 0.35, metalness: 0.1 })); kn.position.z = 0.18; kn.castShadow = true; piv.add(arm, kn);
  let a = 0, v = 0, fired = false; const up = -0.7, dn = 0.7; piv.rotation.x = up;
  const L = { group: g, pull() { if (v > 0) return; v = 1; fired = false; audio && audio.play('lever'); }, update(dt) { if (v > 0) { a += dt * (fired ? -1.7 : 4.2); if (a >= 1 && !fired) { a = 1; fired = true; onPull && onPull(); } if (a <= 0) { a = 0; v = 0; } piv.rotation.x = up + (dn - up) * (a * a * (3 - 2 * a)); } } };
  L.part = { obj: g, label, hebel: true, onClick: () => L.pull(), onDrag: e => { if (e.dy > 5) L.pull(); } }; return L;
}

// Kurbel: ziehen im Kreis, Klick, gedrückt halten, Mausrad, Pfeiltasten. crank({ onTurn(vierteldrehungen ±), label }) -> { group, part, update }
export function crank({ label = 'Kurbel drehen', onTurn, audio, r = 0.13 } = {}) {
  const g = new THREE.Group(), rot = new THREE.Group(); g.add(rot); const hub = cyl(0.035, 0.07, MM.brass); hub.rotation.x = Math.PI / 2; hub.position.z = 0.03; const arm = box(r, 0.03, 0.018, MM.iron, r / 2, 0, 0.065), grip = cyl(0.02, 0.1, MM.wood, 14); grip.rotation.x = Math.PI / 2; grip.position.set(r, 0, 0.12); rot.add(hub, arm, grip);
  let want = 0, cur = 0, q = 0, la = null; const turn = d => { want -= d; const nq = Math.round(-want / (Math.PI / 2)); if (nq !== q) { const s = Math.sign(nq - q); while (q !== nq) { q += s; audio && audio.play('ratchet'); onTurn && onTurn(s); } } };
  const C = { group: g, update(dt) { cur = damp(cur, want, 14, dt); rot.rotation.z = cur; } };
  C.part = { obj: g, label, halten: true, step: d => turn(d * Math.PI / 2), onClick: () => turn(Math.PI / 2), onDrag: e => { const c = rootOf(g).worldToLocal(g.getWorldPosition(new THREE.Vector3())); if (!e.local) return; const an = Math.atan2(e.local.y - c.y, e.local.x - c.x); if (la !== null) { let d = la - an; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) < 1) turn(d); } la = an; }, onRelease: () => { la = null; } }; return C;
}

// Rahmen: Holz-/Eisenkasten mit Beschlägen, Vorderfläche bei z = 0, Tiefe nach hinten. style: 'holz' | 'eisen' | 'stein' | 'rost'
export function frame(w, h, { d = 0.16, style = 'holz', rim = 0.05 } = {}) {
  const g = new THREE.Group(), base = { holz: MM.woodDark, eisen: MM.dark, stein: MM.stoneDark, rost: MM.dark }[style], edge = { holz: MM.wood, eisen: MM.iron, stein: MM.stone, rost: MM.rust }[style], met = style === 'rost' ? MM.rust : style === 'eisen' ? MM.steel : MM.brass;
  g.add(box(w, h, 0.03, base, 0, 0, -d + 0.015)); for (const s of [-1, 1]) { g.add(box(rim, h + rim * 2, d + 0.03, edge, s * (w / 2 + rim / 2), 0, -d / 2 + 0.015), box(w, rim, d + 0.03, edge, 0, s * (h / 2 + rim / 2), -d / 2 + 0.015)); for (const t of [-1, 1]) { const c = box(rim * 1.9, rim * 1.9, 0.02, met, s * (w / 2 + rim / 2), t * (h / 2 + rim / 2), 0.04); const b = new THREE.Mesh(new THREE.SphereGeometry(rim * 0.28, 10, 8), met); b.position.set(c.position.x, c.position.y, 0.05); g.add(c, b); } }
  return g;
}

// Einfaches Walzenschloss: drumLock(ctx, { title, help, code: '894' | ['V','W'], chars | [chars je Walze], style, drumStyle, wrong })
export function drumLock(ctx, o) {
  const code = [...o.code], n = code.length, W = 0.2, w = n * W + 0.42, h = 0.44, g = new THREE.Group(); g.userData.mechRoot = true; g.add(frame(w, h, { style: o.style || 'holz' }));
  const sv = ctx.load() || {}, ds = code.map((c, i) => { const chars = Array.isArray(o.chars && o.chars[0]) ? o.chars[i] : o.chars || DIGITS; const d = drum({ chars, style: o.drumStyle || 'bone', label: `Walze ${i + 1}`, audio: ctx.audio, start: sv.v ? sv.v[i] : 0, onChange: () => ctx.save({ v: ds.map(x => x.index) }) }); d.group.position.set(-w / 2 + 0.14 + i * W, 0, -0.06); g.add(d.group); return d; });
  for (const s of [-1, 1]) { const tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 4), MM.brass); tip.rotation.z = s > 0 ? Math.PI / 2 : -Math.PI / 2; tip.position.set(s > 0 ? -w / 2 + 0.14 + (n - 1) * W + 0.115 : -w / 2 + 0.025, 0, 0.1); g.add(tip); }
  const L = lever({ audio: ctx.audio, onPull: () => ctx.check(ds.every((d, i) => d.char === code[i]), o.wrong || 'Die Bolzen greifen nicht. Die Walzen springen nicht auf.') }); L.group.position.set(w / 2 - 0.1, 0, 0.01); g.add(L.group);
  return { group: g, size: [w + 0.1, h + 0.1], title: o.title, help: o.help || 'Zieh an den Walzen oder klick sie an. Zieh dann den Hebel.', parts: [...ds.map(d => d.part), L.part], drums: ds, lever: L, update(dt) { ds.forEach(d => d.update(dt)); L.update(dt); },
    onChar(ch, sel) { const da = sel < n && sel >= 0; ds[da ? sel : 0].set(ch); return da || { sel: 1 % n }; }, setSolved(i) { ds.forEach((d, k) => { d.set(code[k], i); d.enabled = false; }); }, testSolve() { ds.forEach((d, k) => d.set(code[k])); return new Promise(r => setTimeout(() => { L.pull(); setTimeout(r, 600); }, 200)); } };
}
export const DEMOS = {
  zahlen: ctx => drumLock(ctx, { title: 'Walzenschloss', code: '894', style: 'rost', drumStyle: 'rust' }), buchstaben: ctx => drumLock(ctx, { title: 'Buchstabenschloss', code: 'GULLI', chars: LETTERS }), hex: ctx => drumLock(ctx, { title: 'Hex-Schloss', code: '9B85', chars: HEX, style: 'eisen', drumStyle: 'iron' }),
  teile: ctx => { const g = new THREE.Group(); g.userData.mechRoot = true; g.add(frame(0.9, 0.5, { style: 'stein' })); let n = 0; const T = textMesh('0', 0.3, 0.14); T.position.set(0, 0.12, 0.02); const c = crank({ audio: ctx.audio, onTurn: d => T.setText(String((n += d))) }); c.group.position.set(-0.22, -0.05, 0); const l = lever({ onPull: () => ctx.check(n === 4, 'Noch nicht.') }); l.group.position.set(0.28, 0, 0); g.add(T, c.group, l.group); return { group: g, size: [1, 0.6], title: 'Teile', help: 'Kurbel auf 4', parts: [c.part, l.part], update(dt) { c.update(dt); l.update(dt); }, testSolve() { for (let i = 0; i < 4; i++) c.part.step(1); l.pull(); } }; },
};
