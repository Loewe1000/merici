// Klang der Burg: alles wird beim Start berechnet (keine Tondateien). Einzelklänge und Schleifen entstehen als Wellenform
// in einfachem JavaScript (BANK), der Raum (Hall, Richtung, Umgebung, Musik) über WebAudio (Klangwerk).
//
// createAudio() -> A:  unlock() nach der ersten Nutzergeste · play(name, { pos: Vector3|[x,y,z], vol, rate, delay }) · setVolume(0…1) · toggleMute() · mood(name|null) feste Musikstimmung
//   update(dt, t, { camera, zone, area, dawn, danger, fireDist, player, mode })
// Neue Klänge: Eintrag in BANK ergänzen: name: { n: Varianten, vol, wet: Hallanteil, make(r, sr) -> Float32Array }
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hz = m => 440 * 2 ** ((m - 69) / 12);
const rng = seed => { let s = (seed * 48271 + 11) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

// ================================================================= Baukasten für Wellenformen
// Durchstimmbares Filter (Zustandsvariablen-Filter): f = Filterfrequenz, Rückgabe je nach Art
function filter(kind, sr) { let a = 0, b = 0; return (x, f, q = 0.7) => { const g = Math.tan(Math.PI * Math.min(f, sr * 0.45) / sr), k = 1 / q, h = 1 / (1 + g * (g + k)), v3 = x - b, v1 = h * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return kind === 'lp' ? v2 : kind === 'bp' ? v1 * k : x - k * v1 - v2; }; }
class Wave {
  constructor(dur, r, sr) { this.sr = sr; this.r = r; this.d = new Float32Array(Math.ceil(dur * sr)); }
  // gefilterter Rauschstoß: att Anstieg, dec Ausklang (Zeitkonstante), f0→f1 Filterfahrt
  noise({ t = 0, dur, kind = 'bp', f0, f1 = f0, q = 0.8, a = 1, att = 0.001, dec = 0.05, grain = 0 }) {
    const { d, sr, r } = this, F = filter(kind, sr), len = dur || dec * 6 + att, n = Math.floor(len * sr), o = Math.floor(t * sr); let g = 1, gn = 0;
    for (let i = 0; i < n && o + i < d.length; i++) { const s = i / sr, k = s / len; if (grain && --gn < 0) { gn = sr * grain * (0.4 + r()); g = r() ** 2 * 1.8; } d[o + i] += F(r() * 2 - 1, f0 * (f1 / f0) ** k, q) * Math.min(1, s / att) * Math.exp(-Math.max(0, s - att) / dec) * a * g; }
    return this;
  }
  // angeschlagener Körper: Liste [Frequenzverhältnis, Stärke, Ausklang in s]
  modes(base, list, { t = 0, a = 1, att = 0.0008, det = 0.004 } = {}) {
    const { d, sr, r } = this, o = Math.floor(t * sr);
    for (const [ra, am, dec] of list) { const f = base * ra * (1 + (r() - 0.5) * det); if (f > sr * 0.45) continue; const w = TAU * f / sr, c = 2 * Math.cos(w), ph = r() * 0.6; let y1 = Math.sin(ph - w), y2 = Math.sin(ph - 2 * w); const n = Math.min(d.length - o, Math.floor(dec * 7 * sr)), k = Math.exp(-1 / (dec * sr)), up = att * sr; let e = am * a; for (let i = 0; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; d[o + i] += y * e * (i < up ? i / up : 1); e *= k; } }
    return this;
  }
  // gleitender Ton
  tone({ t = 0, dur = 0.3, f0, f1 = f0, a = 1, att = 0.01, dec = 0.1, shape = Math.sin }) { const { d, sr } = this, o = Math.floor(t * sr), n = Math.floor(dur * sr); let p = 0; for (let i = 0; i < n && o + i < d.length; i++) { const s = i / sr; p += TAU * f0 * (f1 / f0) ** (i / n) / sr; d[o + i] += shape(p) * a * Math.min(1, s / att) * Math.exp(-Math.max(0, s - att) / dec) * Math.min(1, (n - i) / (0.004 * sr)); } return this; }
  // eigene Formel
  each(fn) { const { d, sr } = this; for (let i = 0; i < d.length; i++) d[i] = fn(i / sr, d[i], i); return this; }
  // Gleichanteil weg, auf Spitze bringen, weiches Ende
  done(peak = 0.9, tail = 0.02) { const { d, sr } = this; let x1 = 0, y1 = 0, m = 1e-6; const R = 1 - TAU * 18 / sr; for (let i = 0; i < d.length; i++) { const y = d[i] - x1 + R * y1; x1 = d[i]; y1 = y; d[i] = y; if (Math.abs(y) > m) m = Math.abs(y); } const e = Math.floor(tail * sr), g = peak / m; for (let i = 0; i < d.length; i++) d[i] *= g * Math.min(1, (d.length - 1 - i) / e); return d; }
  // nahtlose Schleife: das Ende wird in den Anfang geblendet
  loop(peak, x = 1) { const { sr } = this, n = Math.floor(x * sr), L = this.d.length - n, o = new Float32Array(L); for (let i = 0; i < L; i++) { const k = i / n; o[i] = i < n ? this.d[i] * Math.sqrt(k) + this.d[L + i] * Math.sqrt(1 - k) : this.d[i]; } let m = 1e-6; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i = 0; i < L; i++) o[i] *= peak / m; return o; }
}
const WOOD = [[1, 1, 0.045], [1.83, 0.7, 0.032], [2.71, 0.45, 0.024], [4.1, 0.25, 0.014], [5.9, 0.12, 0.009]], IRON = [[1, 0.6, 0.5], [1.52, 0.8, 0.38], [2.31, 1, 0.3], [3.17, 0.7, 0.22], [4.44, 0.55, 0.15], [5.83, 0.4, 0.1], [7.9, 0.25, 0.07]], SMALL = [[1, 1, 0.09], [1.47, 0.8, 0.07], [2.09, 0.7, 0.05], [2.96, 0.45, 0.035], [4.2, 0.3, 0.02]], BELL = [[0.5, 0.25, 2.6], [1, 1, 2.0], [2, 0.5, 1.2], [3.01, 0.28, 0.8], [4.17, 0.2, 0.5], [5.43, 0.12, 0.3], [6.8, 0.07, 0.18]];
const scaleDec = (l, k) => l.map(([a, b, c]) => [a, b, c * k]);
const W = (dur, r, sr) => new Wave(dur, r, sr);

// ================================================================= Klänge
const step = (lo, grit, fr, o = {}) => (r, sr) => { const w = W(0.3, r, sr), g = 0.045 + r() * 0.02; w.noise({ kind: 'lp', f0: lo * (0.9 + r() * 0.2), f1: lo * 0.6, a: 1.1, att: 0.003, dec: 0.022, q: 1.1 }); w.noise({ t: 0.004, f0: fr * (0.8 + r() * 0.4), f1: fr * 0.7, a: grit, att: o.att || 0.004, dec: o.dec || 0.03, q: 0.6, grain: o.grain || 0 }); w.noise({ t: g, f0: fr * 1.3, f1: fr * 0.8, a: grit * 0.55, att: 0.008, dec: (o.dec || 0.03) * 0.9, q: 0.7, grain: o.grain || 0 }); o.more && o.more(w, r); return w.done(0.85); };
export const BANK = {
  // Schritte
  step_stone: { n: 6, vol: 0.34, wet: 0.5, make: step(190, 0.26, 1500, { dec: 0.017, more: (w, r) => w.modes(430 + r() * 120, WOOD, { a: 0.16 }) }) },
  step_wood: { n: 6, vol: 0.36, wet: 0.35, make: step(170, 0.16, 1500, { more: (w, r) => w.modes(92 + r() * 22, WOOD, { a: 0.8 }).modes(205 + r() * 30, WOOD, { a: 0.3, t: 0.05 }) }) },
  step_grass: { n: 6, vol: 0.24, wet: 0.05, make: step(130, 0.6, 2100, { att: 0.02, dec: 0.045, grain: 0.004 }) },
  step_sand: { n: 6, vol: 0.27, wet: 0.08, make: step(120, 0.7, 1100, { att: 0.03, dec: 0.06, grain: 0.0025 }) },
  step_rock: { n: 6, vol: 0.32, wet: 0.7, make: step(220, 0.4, 1500, { dec: 0.028, grain: 0.006, more: (w, r) => { for (let i = 0; i < 3; i++) w.modes(1500 + r() * 2200, SMALL, { t: 0.05 + r() * 0.12, a: 0.08 * r() }); } }) },
  jump: { n: 2, vol: 0.2, wet: 0.2, make: (r, sr) => W(0.3, r, sr).noise({ f0: 500, f1: 1400, a: 0.8, att: 0.04, dec: 0.05, q: 0.5 }).noise({ kind: 'lp', f0: 160, a: 0.7, dec: 0.03, att: 0.004 }).done(0.8) },
  land: { n: 3, vol: 0.55, wet: 0.4, make: (r, sr) => W(0.45, r, sr).tone({ f0: 95, f1: 42, dur: 0.22, a: 1.1, att: 0.003, dec: 0.06 }).noise({ kind: 'lp', f0: 420, f1: 160, a: 1, dec: 0.045, att: 0.002 }).noise({ t: 0.03, f0: 2200, a: 0.25, dec: 0.05, grain: 0.004 }).done(0.9) },
  // Mechanik
  drum: { n: 5, vol: 0.4, wet: 0.25, make: (r, sr) => W(0.22, r, sr).modes(310 + r() * 40, WOOD, { a: 0.9 }).modes(1350 + r() * 160, SMALL, { a: 0.18, t: 0.004 }).noise({ f0: 3000, a: 0.35, dec: 0.006 }).noise({ kind: 'lp', f0: 260, a: 0.7, dec: 0.02 }).done(0.85) },
  dial: { n: 4, vol: 0.34, wet: 0.2, make: (r, sr) => W(0.14, r, sr).modes(1850 + r() * 200, SMALL, { a: 0.5 }).modes(520, WOOD, { a: 0.6 }).noise({ f0: 5200, a: 0.5, dec: 0.003 }).done(0.8) },
  ratchet: { n: 4, vol: 0.36, wet: 0.25, make: (r, sr) => { const w = W(0.2, r, sr); for (const t of [0, 0.045]) w.modes(980 + r() * 160, SMALL, { t, a: t ? 0.55 : 0.8 }).noise({ t, f0: 3600, a: 0.6, dec: 0.004 }).noise({ t, kind: 'lp', f0: 380, a: 0.6, dec: 0.012 }); return w.done(0.85); } },
  crank: { n: 3, vol: 0.36, wet: 0.25, make: (r, sr) => { const w = W(0.42, r, sr); for (let i = 0; i < 4; i++) w.modes(740 + r() * 90, SMALL, { t: i * 0.085, a: 0.6 }).noise({ t: i * 0.085, f0: 2800, a: 0.45, dec: 0.005 }); return w.noise({ f0: 480, dur: 0.4, a: 0.25, att: 0.05, dec: 0.3, q: 4 }).done(0.8); } },
  lever: { n: 2, vol: 0.62, wet: 0.45, make: (r, sr) => W(1, r, sr).noise({ f0: 700, f1: 1100, dur: 0.24, a: 0.22, att: 0.06, dec: 0.2, q: 5 }).modes(142, IRON, { t: 0.2, a: 0.3 }).modes(118, WOOD, { t: 0.2, a: 1 }).noise({ t: 0.2, kind: 'lp', f0: 700, f1: 140, a: 1.1, dec: 0.045 }).modes(610, SMALL, { t: 0.235, a: 0.35 }).done(0.92) },
  tick: { n: 3, vol: 0.2, wet: 0.1, make: (r, sr) => W(0.07, r, sr).modes(2300 + r() * 200, SMALL, { a: 0.5 }).noise({ f0: 4500, a: 0.5, dec: 0.003 }).done(0.7) },
  click: { n: 3, vol: 0.34, wet: 0.2, make: (r, sr) => W(0.12, r, sr).modes(890, WOOD, { a: 0.8 }).modes(2100, SMALL, { a: 0.25 }).noise({ f0: 3200, a: 0.5, dec: 0.004 }).done(0.8) },
  stone: { n: 4, vol: 0.5, wet: 0.45, make: (r, sr) => W(0.6, r, sr).noise({ f0: 420, f1: 300, dur: 0.38, a: 0.9, att: 0.05, dec: 0.18, q: 0.9, grain: 0.005 }).noise({ f0: 1700, dur: 0.36, a: 0.25, att: 0.06, dec: 0.15, grain: 0.003 }).modes(175, WOOD, { t: 0.33, a: 0.6 }).noise({ t: 0.33, kind: 'lp', f0: 330, a: 0.8, dec: 0.03 }).done(0.88) },
  metal: { n: 4, vol: 0.4, wet: 0.45, make: (r, sr) => W(1.1, r, sr).modes(430 + r() * 90, scaleDec(IRON, 0.55), { a: 0.6 }).noise({ f0: 4000, a: 0.5, dec: 0.004 }).noise({ kind: 'lp', f0: 400, a: 0.5, dec: 0.02 }).done(0.85) },
  wood: { n: 4, vol: 0.5, wet: 0.35, make: (r, sr) => W(0.35, r, sr).modes(165 + r() * 30, WOOD, { a: 1.1 }).modes(420, WOOD, { a: 0.35 }).noise({ kind: 'lp', f0: 900, f1: 200, a: 0.8, dec: 0.014 }).done(0.88) },
  paper: { n: 4, vol: 0.32, wet: 0.1, make: (r, sr) => W(0.55, r, sr).noise({ f0: 2600, f1: 4200, dur: 0.3, a: 0.8, att: 0.05, dec: 0.12, q: 0.5, grain: 0.0035 }).noise({ t: 0.16, f0: 5200, f1: 2800, dur: 0.32, a: 0.7, att: 0.04, dec: 0.09, q: 0.6, grain: 0.002 }).noise({ f0: 700, dur: 0.3, a: 0.2, att: 0.05, dec: 0.1, grain: 0.01 }).done(0.7) },
  key: { n: 3, vol: 0.32, wet: 0.3, make: (r, sr) => { const w = W(0.9, r, sr); for (let i = 0; i < 6; i++) w.modes(2300 + r() * 1900, SMALL, { t: r() * 0.34, a: 0.35 + r() * 0.5, det: 0.05 }); return w.done(0.75); } },
  coin: { n: 4, vol: 0.32, wet: 0.35, make: (r, sr) => W(0.9, r, sr).modes(3150 + r() * 400, [[1, 1, 0.32], [1.41, 0.7, 0.24], [2.03, 0.4, 0.12]], { a: 0.7 }).modes(3300, [[1, 1, 0.25], [1.41, 0.6, 0.2]], { t: 0.075, a: 0.45 }).noise({ f0: 6500, a: 0.3, dec: 0.004 }).done(0.75) },
  chain: { n: 3, vol: 0.5, wet: 0.5, make: (r, sr) => { const w = W(1.5, r, sr); let t = 0; while (t < 0.95) { w.modes(620 + r() * 1500, scaleDec(SMALL, 1.5), { t, a: (0.3 + r() * 0.7) * (1 - t * 0.6), det: 0.08 }).noise({ t, f0: 2500 + r() * 2500, a: 0.35, dec: 0.005 }); t += 0.018 + r() * 0.07; } return w.noise({ t: 0.05, kind: 'lp', f0: 300, a: 0.6, dec: 0.1, att: 0.02 }).modes(96, IRON, { t: 0.98, a: 0.5 }).noise({ t: 0.98, kind: 'lp', f0: 500, a: 0.9, dec: 0.05 }).done(0.9); } },
  gate: { n: 1, vol: 0.75, wet: 0.65, make: (r, sr) => { const w = W(3.4, r, sr); for (let t = 0; t < 1.5; t += 0.105 + r() * 0.02) w.modes(230 + r() * 60, scaleDec(SMALL, 2), { t, a: 0.35, det: 0.05 }).noise({ t, f0: 1500, a: 0.3, dec: 0.01 }); w.noise({ kind: 'lp', f0: 130, f1: 190, dur: 1.65, a: 1.7, att: 0.12, dec: 2.5, grain: 0.02 }).noise({ f0: 820, f1: 1050, dur: 1.5, a: 0.16, att: 0.3, dec: 2, q: 9 }); return w.modes(62, scaleDec(IRON, 1.5), { t: 1.6, a: 0.75 }).noise({ t: 1.6, kind: 'lp', f0: 600, f1: 90, a: 1.9, dec: 0.11 }).modes(171, IRON, { t: 1.62, a: 0.3 }).done(0.95, 0.3); } },
  // Rückmeldungen
  chime: { n: 1, vol: 0.4, wet: 0.7, make: (r, sr) => W(3, r, sr).modes(hz(81), scaleDec(BELL, 0.6), { a: 0.6 }).modes(hz(86), scaleDec(BELL, 0.6), { t: 0.11, a: 0.5 }).done(0.7, 0.4) },
  fail: { n: 2, vol: 0.55, wet: 0.4, make: (r, sr) => W(0.9, r, sr).modes(104, WOOD, { a: 1.2 }).noise({ kind: 'lp', f0: 420, f1: 120, a: 1, dec: 0.05 }).modes(88, scaleDec(WOOD, 1.8), { t: 0.17, a: 1 }).noise({ t: 0.17, kind: 'lp', f0: 260, a: 0.8, dec: 0.06 }).modes(233, IRON, { t: 0.01, a: 0.07 }).done(0.88) },
  jam: { n: 2, vol: 0.5, wet: 0.35, make: (r, sr) => { const w = W(0.7, r, sr); for (let i = 0; i < 5; i++) w.modes(260 + r() * 50, scaleDec(SMALL, 1.6), { t: i * 0.055 + r() * 0.012, a: 0.7 - i * 0.09 }).noise({ t: i * 0.055, kind: 'lp', f0: 700, a: 0.5, dec: 0.012 }); return w.done(0.85); } },
  solve: { n: 1, vol: 0.62, wet: 0.7, make: (r, sr) => { const w = W(4, r, sr).modes(98, WOOD, { a: 1.4 }).noise({ kind: 'lp', f0: 800, f1: 110, a: 1.3, dec: 0.06 }).modes(310, IRON, { a: 0.14 }); [62, 69, 74, 77].forEach((m, i) => w.modes(hz(m), scaleDec(BELL, 0.9), { t: 0.2 + i * 0.13, a: 0.34 + (i === 3 ? 0.14 : 0), att: 0.003 })); return w.done(0.85, 0.6); } },
  crest: { n: 1, vol: 0.75, wet: 0.8, make: (r, sr) => { const w = W(6.5, r, sr); [38, 50, 57].forEach((m, i) => w.tone({ f0: hz(m), dur: 6, a: 0.34 - i * 0.06, att: 0.9, dec: 2.2, shape: p => Math.sin(p) + 0.4 * Math.sin(2 * p) + 0.2 * Math.sin(3 * p) + 0.1 * Math.sin(4 * p) })); [62, 66, 69, 74, 78, 81].forEach((m, i) => w.modes(hz(m), BELL, { t: 0.15 + i * 0.16, a: 0.26, att: 0.003 })); return w.noise({ f0: 900, f1: 6000, dur: 1.2, a: 0.12, att: 0.9, dec: 0.3 }).done(0.85, 0.8); } },
  seal: { n: 1, vol: 0.5, wet: 0.8, make: (r, sr) => { const w = W(4, r, sr); [74, 81, 78, 86].forEach((m, i) => w.modes(hz(m), scaleDec(BELL, 0.8), { t: i * 0.17, a: 0.4, att: 0.002 })); return w.modes(310, WOOD, { a: 0.4 }).done(0.75, 0.6); } },
  magic: { n: 2, vol: 0.45, wet: 0.8, make: (r, sr) => { const w = W(2.6, r, sr); for (let i = 0; i < 16; i++) w.modes(hz([62, 65, 69, 72, 74, 77, 81][i % 7] + 12 * (i > 8 ? 2 : 1)), [[1, 1, 0.5], [2.32, 0.3, 0.3], [4.25, 0.12, 0.15]], { t: i * 0.05 + r() * 0.04, a: 0.16 + r() * 0.1, att: 0.004 }); return w.noise({ f0: 1200, f1: 7000, dur: 1.5, a: 0.35, att: 0.5, dec: 0.4, q: 1.5 }).done(0.75, 0.5); } },
  hit: { n: 2, vol: 0.7, wet: 0.6, make: (r, sr) => W(1.8, r, sr).tone({ f0: 74, f1: 31, dur: 1.2, a: 1.2, att: 0.004, dec: 0.3 }).noise({ f0: 2600, f1: 260, dur: 0.9, a: 1, att: 0.02, dec: 0.2, q: 1.4 }).tone({ f0: 311, f1: 196, dur: 1.4, a: 0.16, att: 0.05, dec: 0.4 }).tone({ f0: 330, f1: 185, dur: 1.4, a: 0.16, att: 0.05, dec: 0.4 }).done(0.9, 0.3) },
  focus: { n: 1, vol: 0.3, wet: 0.3, make: (r, sr) => W(0.5, r, sr).noise({ f0: 350, f1: 1500, dur: 0.4, a: 0.8, att: 0.14, dec: 0.1, q: 0.8 }).modes(520, WOOD, { t: 0.24, a: 0.25 }).done(0.6) },
  blur: { n: 1, vol: 0.26, wet: 0.3, make: (r, sr) => W(0.45, r, sr).noise({ f0: 1400, f1: 300, dur: 0.38, a: 0.8, att: 0.06, dec: 0.1, q: 0.8 }).done(0.6) },
  fire: { n: 2, vol: 0.6, wet: 0.35, make: (r, sr) => W(1.8, r, sr).noise({ kind: 'lp', f0: 180, f1: 1300, dur: 1.2, a: 1.3, att: 0.16, dec: 0.35, q: 0.9 }).noise({ t: 0.1, f0: 2600, dur: 1.5, a: 0.4, att: 0.1, dec: 0.4, grain: 0.004 }).done(0.88, 0.2) },
  ghost_on: { n: 1, vol: 0.36, wet: 0.6, make: (r, sr) => W(1.4, r, sr).noise({ f0: 500, f1: 3200, dur: 0.6, a: 0.5, att: 0.18, dec: 0.16, q: 2 }).tone({ f0: 392, f1: 587, dur: 1.2, a: 0.25, att: 0.12, dec: 0.35 }).tone({ f0: 1174, f1: 1180, dur: 1.2, a: 0.1, att: 0.2, dec: 0.3 }).done(0.65, 0.2) },
  ghost_off: { n: 1, vol: 0.3, wet: 0.5, make: (r, sr) => W(0.9, r, sr).noise({ f0: 2400, f1: 420, dur: 0.5, a: 0.5, att: 0.03, dec: 0.14, q: 2 }).tone({ f0: 587, f1: 330, dur: 0.8, a: 0.2, att: 0.03, dec: 0.2 }).done(0.6, 0.1) },
  organ: { n: 1, vol: 0.5, wet: 0.7, make: (r, sr) => W(2.2, r, sr).noise({ f0: 1900, dur: 0.12, a: 0.3, att: 0.01, dec: 0.03 }).each((s, v) => { const e = Math.min(1, s / 0.05) * (s > 1.4 ? Math.exp(-(s - 1.4) / 0.16) : 1), p = TAU * 261.63 * s, vib = 1 + 0.03 * Math.sin(TAU * 5 * s); let y = 0; for (const [h, a] of [[0.5, 0.5], [1, 1], [2, 0.6], [3, 0.3], [4, 0.34], [6, 0.14], [8, 0.12]]) y += a * Math.sin(p * h + h); return v + y * e * vib * 0.3; }).done(0.7, 0.2) },
  // Lebewesen und Wetter
  caw: { n: 4, vol: 0.5, wet: 0.5, make: (r, sr) => { const k = r() > 0.5 ? 2 : 1, w = W(0.38 * k + 0.12, r, sr), F = [filter('bp', sr), filter('bp', sr), filter('bp', sr), filter('lp', sr)], base = 330 + r() * 70; let ph = 0, jit = 0; return w.each(s => { const u = s % 0.38, i = Math.floor(s / 0.38); if (i >= k || u > 0.3) return 0; const e = Math.min(1, u / 0.022) * Math.min(1, (0.3 - u) / 0.07) * (1 - 0.35 * u / 0.3), f = base * (1 + 0.18 * Math.sin(Math.PI * Math.min(1, u / 0.2)) - 0.35 * (u / 0.3) ** 2); jit += (r() - 0.5) * 0.5 - jit * 0.1; ph += (f * (1 + jit * 0.06)) / sr; const p = ph % 1, src = (p < 0.32 ? 1 - p / 0.16 : -0.25 * (1 - p)) * (0.55 + 0.45 * Math.sign(Math.sin(TAU * f * 0.25 * u))) + (r() - 0.5) * 0.7; return F[3](F[0](src, 1050, 4) * 1.2 + F[1](src, 1850, 5) + F[2](src, 3000, 5) * 0.45, 5200) * e; }).done(0.8); } },
  murmur: { n: 4, vol: 0.32, wet: 0.35, make: (r, sr) => { const w = W(0.5, r, sr), n = 2 + (r() * 2 | 0), A = filter('bp', sr), B = filter('bp', sr); let ph = 0; return w.each(s => { const u = s % 0.13, i = Math.floor(s / 0.13); if (i >= n || u > 0.09) return 0; const e = Math.sin(Math.PI * u / 0.09), f = 210 + 40 * i - 300 * u; ph += f / sr; const src = (ph % 1 < 0.3 ? 1 : -0.4) + (r() - 0.5) * 0.8; return (A(src, 800 + 250 * i, 5) + B(src, 1700, 6) * 0.6) * e; }).done(0.7); } }, // leises Glucksen, wenn Kolk spricht
  wing: { n: 5, vol: 0.34, wet: 0.15, make: (r, sr) => W(0.26, r, sr).noise({ f0: 420, f1: 900, dur: 0.2, a: 1, att: 0.05, dec: 0.045, q: 0.6 }).noise({ kind: 'lp', f0: 220, dur: 0.18, a: 0.7, att: 0.04, dec: 0.04 }).noise({ t: 0.05, f0: 3200, dur: 0.12, a: 0.16, att: 0.02, dec: 0.03, grain: 0.004 }).done(0.8) },
  whisper: { n: 5, vol: 0.55, wet: 0.7, make: (r, sr) => { const D = 2.6, w = W(D, r, sr), F = [filter('bp', sr), filter('bp', sr), filter('hp', sr)], syl = []; for (let t = 0.05; t < D - 0.45;) { const L = 0.1 + r() * 0.14; syl.push([t, L, 500 + r() * 500, 1300 + r() * 1300, r() > 0.62 ? 1 : 0]); t += L + 0.01 + (r() > 0.8 ? 0.16 : r() * 0.04); } let j = 0, f1 = 700, f2 = 1700; return w.each(s => { while (j < syl.length - 1 && s > syl[j][0] + syl[j][1]) j++; const [t0, L, a, b, sib] = syl[j], u = (s - t0) / L, e = u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 0.7 : 0; f1 += (a - f1) * 0.0012; f2 += (b - f2) * 0.0012; const n = r() * 2 - 1; return ((F[0](n, f1, 3) + F[1](n, f2, 5) * 0.9) * e + F[2](n, 5200, 0.8) * (sib && u > 0.55 && u < 1 ? 0.13 : 0.005)) * Math.min(1, s / 0.3) * Math.min(1, (D - s) / 0.5); }).done(0.75, 0.2); } },
  vanish: { n: 2, vol: 0.55, wet: 0.8, make: (r, sr) => W(2.4, r, sr).noise({ f0: 700, f1: 5200, dur: 1.8, a: 0.9, att: 0.35, dec: 0.45, q: 1.6 }).tone({ f0: 220, f1: 660, dur: 1.6, a: 0.18, att: 0.3, dec: 0.5 }).tone({ f0: 233, f1: 698, dur: 1.6, a: 0.16, att: 0.3, dec: 0.5 }).done(0.75, 0.4) },
  thunder: { n: 2, vol: 0.8, wet: 0.4, make: (r, sr) => { const w = W(6.5, r, sr), A = filter('lp', sr), B = filter('lp', sr); const hits = Array.from({ length: 9 }, (_, i) => [0.05 + i * 0.42 * (0.6 + r() * 0.8), 0.35 + r() * 0.65, 0.25 + r() * 0.5]); return w.each(s => { let e = 0; for (const [t, a, d] of hits) if (s > t) e += a * Math.min(1, (s - t) / 0.04) * Math.exp(-(s - t) / d); return A(B(r() * 2 - 1, 210 * Math.exp(-s / 5) + 55, 0.7), 170, 0.8) * e * Math.exp(-s / 3.2); }).done(0.95, 0.8); } },
  owl: { n: 2, vol: 0.34, wet: 0.7, make: (r, sr) => { const w = W(3.2, r, sr); for (const [t, L, f] of [[0, 0.62, 410], [1.15, 0.16, 385], [1.38, 1.2, 415]]) w.tone({ t, dur: L, f0: f * 0.94, f1: f, a: 0.6, att: 0.07, dec: L * 0.7, shape: p => Math.sin(p + 0.02 * Math.sin(p * 0.033)) + 0.13 * Math.sin(2 * p) }); return w.done(0.6, 0.2); } }, // Waldkauz
  drop: { n: 6, vol: 0.34, wet: 1, make: (r, sr) => { const f = 900 + r() * 1100, w = W(0.4, r, sr); return w.tone({ f0: f, f1: f * 1.7, dur: 0.07, a: 1, att: 0.002, dec: 0.02 }).tone({ t: 0.05, f0: f * 0.7, f1: f * 1.25, dur: 0.1, a: 0.5, att: 0.003, dec: 0.03 }).done(0.7); } },
  splash: { n: 2, vol: 0.5, wet: 0.5, make: (r, sr) => W(1.1, r, sr).noise({ f0: 900, f1: 2600, dur: 0.8, a: 1, att: 0.02, dec: 0.16, q: 0.5, grain: 0.004 }).noise({ kind: 'lp', f0: 380, a: 0.8, dec: 0.08 }).done(0.8, 0.2) },
};
const ZWEITNAMEN = { unfocus: 'blur', unlock: 'key', celesta: 'chime' }; for (const [a, b] of Object.entries(ZWEITNAMEN)) BANK[a] = BANK[b];
BANK.bell = { n: 1, vol: 0.6, wet: 0.85, make: (r, sr) => W(5, r, sr).modes(hz(62), BELL, { a: 0.6, att: 0.002 }).modes(hz(50), BELL, { a: 0.35, att: 0.004 }).done(0.7, 0.4) }; // tiefe Glocke: Kahn, Mobile, Schatzkiste

// Schleifen der Umgebung (eigene, niedrigere Abtastrate spart Speicher)
const LOOPS = {
  wind: { sr: 22050, make: (r, sr) => { const A = filter('bp', sr), B = filter('lp', sr), C = filter('bp', sr); return W(15, r, sr).each(s => { const g = 0.55 + 0.25 * Math.sin(TAU * s / 14) + 0.2 * Math.sin(TAU * s / 4.67 + 1), n = r() * 2 - 1; return B(n, 260 + 240 * g, 0.7) * 1.5 * g + A(n, 480 + 420 * g, 3.5) * 0.45 * g * g + C(n, 1500 + 500 * g, 6) * 0.07 * g ** 3; }).loop(0.7); } },
  sea: { sr: 22050, make: (r, sr) => { const A = filter('lp', sr), B = filter('hp', sr); return W(17, r, sr).each(s => { const wave = p => { const u = ((s / 8 + p) % 1); return u < 0.42 ? Math.sin(u / 0.42 * Math.PI / 2) ** 3 : Math.exp(-(u - 0.42) * 7); }, a = wave(0), b = wave(0.47) * 0.6, e = 0.12 + a + b, n = r() * 2 - 1; return A(n, 350 + 1500 * Math.min(1.2, a + b), 0.6) * e + B(n, 2600, 0.6) * 0.18 * a * a; }).loop(0.7); } },
  fire: { sr: 32000, make: (r, sr) => { const w = W(8, r, sr), A = filter('lp', sr); w.each(s => A(r() * 2 - 1, 190 + 60 * Math.sin(s * 3), 0.7) * 1.1 * (0.8 + 0.2 * Math.sin(s * 7.1))); for (let t = 0; t < 7.9; t += r() ** 2 * 0.22 + 0.008) w.noise({ t, f0: 1300 + r() * 4200, a: 0.25 + r() ** 5 * 2.6, dec: 0.002 + r() * 0.006, q: 1.8 }); return w.loop(0.75); } },
  crickets: { sr: 32000, make: (r, sr) => { const w = W(9, r, sr); for (const [f, per, a, o] of [[4300, 0.62, 0.5, 0.1], [4720, 0.83, 0.3, 0.4], [3950, 1.07, 0.2, 0.7]]) for (let t = o; t < 8.7; t += per * (0.96 + r() * 0.08)) for (let i = 0; i < 4; i++) w.tone({ t: t + i * 0.034, f0: f, f1: f * 0.985, dur: 0.024, a: a * (0.6 + 0.4 * Math.sin((i + 1) / 5 * Math.PI)), att: 0.007, dec: 0.05 }); return w.loop(0.4, 0.4); } },
  tension: { sr: 22050, make: (r, sr) => { const F = filter('lp', sr), w = W(9, r, sr), ph = [0, 0.3, 0.6, 0.1], fr = [36.71, 73.42, 77.78, 110.0]; w.each(s => { let y = 0; fr.forEach((f, i) => { ph[i] += f * (1 + 0.004 * Math.sin(TAU * (0.6 + i * 0.13) * s)) / sr; y += (2 * (ph[i] % 1) - 1) * [0.6, 0.5, 0.36, 0.2][i] * (0.62 + 0.38 * Math.sin(TAU * (6.3 + i * 0.4) * s)); }); return F(y, 420 + 160 * Math.sin(TAU * s / 8), 0.8); }); for (let t = 0; t < 8.9; t += 1) for (const o of [0, 0.27]) w.tone({ t: t + o, f0: 62, f1: 40, dur: 0.2, a: o ? 0.8 : 1.3, att: 0.006, dec: 0.05 }); return w.loop(0.8); } },
};
// Instrumente der Musik: [Grundton (MIDI), Dauer, Stereo-Wellenform]
const INSTR = {
  cello: { notes: [36, 43, 50, 57, 64], sr: 32000, make: (m, r, sr) => bowed(m, r, sr, 9.5, [[230, 1.6], [480, 1.1], [1150, 0.6], [2400, 0.25]], 1.1, 0.02) },
  choir: { notes: [48, 55, 62], sr: 32000, make: (m, r, sr) => bowed(m, r, sr, 11, [[430, 2.2], [820, 1.3], [2700, 0.16]], 1.6, 0.05) },
  bell: { notes: [62, 69, 76, 83], sr: 32000, make: (m, r, sr) => two(4.5, r, sr, w => w.modes(hz(m), BELL, { a: 0.5, att: 0.002 }).noise({ f0: 2500, a: 0.05, dec: 0.004 })) },
  glass: { notes: [64, 71, 78], sr: 32000, make: (m, r, sr) => two(6.5, r, sr, w => w.modes(hz(m), [[1, 1, 2.6], [2.32, 0.22, 1.3], [4.25, 0.1, 0.6], [1.004, 0.6, 2.4]], { a: 0.5, att: 0.03 })) },
  celesta: { notes: [60, 69, 78], sr: 32000, make: (m, r, sr) => two(2.2, r, sr, w => w.modes(hz(m), [[1, 1, 0.6], [4, 0.3, 0.16], [2, 0.12, 0.3]], { a: 0.5 }).modes(700, WOOD, { a: 0.05 })) },
  harp: { notes: [45, 52, 59, 66, 73], sr: 32000, make: (m, r, sr) => two(3.6, r, sr, w => { const L = sr / hz(m) - 0.4, n = Math.floor(L), fr = L - n, z = new Float32Array(n), g = 0.9985 ** (220 / hz(m) + 0.4); let lp = 0, i = 0, pa = 0, py = 0; for (let k = 0; k < n; k++) { lp += ((r() * 2 - 1) - lp) * 0.5; z[k] = lp; } w.each(() => { const a = z[i], y = a * (1 - fr) + pa * fr; pa = a; z[i] = (y * 0.6 + py * 0.4) * g; py = y; i = (i + 1) % n; return y; }); }) },
};
function two(dur, r, sr, build) { return [0, 1].map(() => { const w = W(dur, r, sr); build(w); return w.done(0.7, 0.3); }); }
// Gestrichener oder gesungener Ton: Obertöne mit Formanten, drei leicht verstimmte Stimmen, Vibrato, langsamer Ansatz
function bowed(m, r, sr, dur, formants, att, breath) {
  const f = hz(m), N = 2048, tab = new Float32Array(N + 1); let mx = 0;
  for (let h = 1; h * f < 6500 && h < 48; h++) { let g = 0.18; for (const [c, a] of formants) g += a * Math.exp(-(((h * f - c) / (c * 0.38)) ** 2)); const a = g / h ** 1.05, p = r() * TAU; for (let i = 0; i <= N; i++) tab[i] += a * Math.sin(TAU * h * i / N + p); }
  for (const v of tab) mx = Math.max(mx, Math.abs(v)); const v3 = [0, 1, 2].map(i => ({ d: 2 ** ((i - 1) * 0.055 / 12 + (r() - 0.5) * 0.02 / 12), p: r(), v: 4.7 + r() * 0.9, q: r() * 6, pan: 0.5 + (i - 1) * 0.32 }));
  const L = new Float32Array(dur * sr | 0), R = new Float32Array(L.length), F = filter('bp', sr);
  for (let i = 0; i < L.length; i++) { const s = i / sr, e = (Math.min(1, s / att) ** 1.4) * Math.min(1, (dur - s) / (dur * 0.38)) ** 1.6 * (0.9 + 0.1 * Math.sin(s * 1.7)), vib = 0.0042 * Math.min(1, Math.max(0, s - 0.7)); let l = 0, q = 0; for (const o of v3) { o.p += f * o.d * (1 + vib * Math.sin(TAU * o.v * s + o.q)) / sr; const x = (o.p % 1) * N, k = x | 0, y = (tab[k] + (tab[k + 1] - tab[k]) * (x - k)) / mx; l += y * (1 - o.pan); q += y * o.pan; } const n = F(r() * 2 - 1, 1900, 0.8) * breath; L[i] = (l + n) * e * 0.42; R[i] = (q + n) * e * 0.42; }
  return [L, R];
}

// ================================================================= Musik
// Je Stimmung: Schlagdauer, Schläge je Akkord, Akkorde [Bass, Oberstimmen, Melodie [[Schlag, Ton], …]]
const MUSIC = {
  vorburg: { beat: 1, n: 8, pad: 'cello', lead: 'bell', ch: [[38, [57, 62, 65], [[0, 74], [1.5, 77], [3, 76], [4, 69]]], [34, [58, 62, 65], [[0, 70], [2, 74], [3.5, 72]]], [43, [58, 62, 67], [[0, 79], [1, 77], [2, 74], [4.5, 70]]], [33, [57, 61, 64], [[0, 73], [2, 76], [4, 69]]]] },
  burghof: { beat: 0.52, n: 12, pad: 'cello', lead: 'bell', arp: 'harp', pat: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1], ch: [[38, [50, 57, 62, 65], [[0, 77], [2, 76], [3, 74], [6, 69]]], [36, [48, 55, 60, 64], [[0, 76], [3, 72], [6, 67]]], [34, [50, 53, 58, 65], [[0, 74], [2, 72], [3, 70], [6, 65]]], [33, [49, 52, 57, 64], [[0, 73], [3, 76], [6, 69]]]] },
  turm: { beat: 0.42, n: 16, pad: 'cello', lead: 'bell', arp: 'celesta', pat: [0, 2, 1, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2], ch: [[45, [69, 72, 76, 81], [[0, 88], [6, 84]]], [41, [69, 72, 77, 81], [[4, 84]]], [38, [69, 74, 77, 81], [[0, 86], [6, 81]]], [40, [68, 71, 76, 80], [[4, 83], [8, 80]]]] },
  gruft: { beat: 1.25, n: 8, pad: 'choir', lead: 'bell', ch: [[36, [51, 55, 60], [[0, 67], [5, 63]]], [32, [51, 56, 60], [[3, 68]]], [41, [53, 56, 60], [[0, 65], [4, 63], [5, 60]]], [31, [50, 55, 59], [[2, 62]]]] },
  hoehle: { beat: 1.1, n: 8, pad: 'cello', lead: 'glass', ch: [[40, [55, 59, 64], [[0, 83], [2.5, 79], [5, 76]]], [36, [55, 59, 64], [[1, 79], [4, 84]]], [45, [57, 60, 64], [[0, 81], [3, 76], [5.5, 72]]], [35, [54, 59, 64], [[2, 78], [5, 71]]]] },
  morgen: { beat: 0.62, n: 12, pad: 'cello', lead: 'bell', arp: 'harp', pat: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1], ch: [[38, [50, 57, 62, 66], [[0, 78], [2, 81], [4, 86], [8, 83]]], [43, [50, 55, 59, 67], [[0, 83], [3, 79], [6, 74]]], [35, [50, 54, 59, 66], [[0, 78], [3, 74], [6, 71]]], [33, [52, 57, 61, 64], [[0, 76], [3, 73], [6, 81]]]] },
};

// ================================================================= Vorrat
// Der Vorrat entsteht in einem Hintergrundfaden (diese Datei lädt sich dort selbst), damit das Spiel nicht ruckelt. Kennungen: '!name|Variante', '~Schleife', 'Instrument|Ton'
const RAW = new Map();
export function compute(id) {
  if (id[0] === '~') { const n = id.slice(1), L = LOOPS[n]; return { sr: L.sr, chs: [L.make(rng(n.length * 13 + 5), L.sr)] }; }
  const [n, k] = id.replace('!', '').split('|'); if (id[0] === '!') return { sr: 44100, chs: [BANK[n].make(rng(n.length * 31 + n.charCodeAt(0) * 7 + k * 101 + 3), 44100)] };
  const I = INSTR[n]; return { sr: I.sr, chs: I.make(I.notes[k], rng(k * 17 + n.length * 5 + 2), I.sr) };
}
export const ALL = () => [...Object.keys(LOOPS).map(n => '~' + n), ...Object.keys(BANK).filter(n => !ZWEITNAMEN[n]).flatMap(n => Array.from({ length: BANK[n].n }, (_, i) => `!${n}|${i}`)), ...Object.entries(INSTR).flatMap(([n, I]) => I.notes.map((_, i) => `${n}|${i}`))];
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { for (const id of ALL()) { const w = compute(id); self.postMessage({ id, ...w }, w.chs.map(c => c.buffer)); } self.postMessage({ fertig: true }); self.close(); }
function prepare() {
  const slow = async () => { for (const id of ALL()) { if (!RAW.has(id)) RAW.set(id, compute(id)); await new Promise(r => setTimeout(r, 30)); } };
  try { const w = new Worker(new URL(import.meta.url), { type: 'module' }); w.onmessage = e => { if (!e.data.fertig) RAW.set(e.data.id, e.data); }; w.onerror = () => { w.terminate(); slow(); }; } catch (e) { slow(); }
}

// ================================================================= Raum und Mischung (läuft auch im OfflineAudioContext, siehe Klangprüfung)
export class Klangwerk {
  constructor(ctx, { sync = false } = {}) {
    this.ctx = ctx; this.buf = new Map(); this.last = {}; this.voices = 0; this.sync = sync; this.zone = 'out'; this.key = null; this.idx = 0; this.next = 0; this.round = 0; this.forced = null; this.tick = 0; this.r = rng(77);
    const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; to && n.connect(to); return n; };
    // Ausgang: Begrenzer, dann weiche Kennlinie als letzte Sicherung
    const clip = ctx.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i - 512) / 512 * 1.6; cv[i] = Math.abs(x) < 0.7 ? x : Math.sign(x) * (0.7 + 0.25 * Math.tanh((Math.abs(x) - 0.7) / 0.25)); } clip.curve = cv; clip.connect(ctx.destination);
    const post = g(0.62 / 1.6, clip), lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.22; lim.connect(post);
    this.master = g(0, lim); this.sfx = g(1, this.master); this.amb = g(0.9, this.master); this.mus = g(0, this.master);
    this.rooms = {}; for (const [n, dur, damp, lv] of [['room', 1.1, 2600, 0.7], ['hall', 3.4, 1500, 0.85]]) { const c = ctx.createConvolver(); c.buffer = this.impulse(dur, damp, n === 'hall' ? 0.028 : 0.009); c.connect(g(lv, this.master)); this.rooms[n] = { in: g(0, c), c }; }
    this.wet = g(1); this.wet.connect(this.rooms.room.in); this.wet.connect(this.rooms.hall.in);
    this.mus.connect(this.musWet = g(0.35, this.wet));
    this.air = ctx.createBiquadFilter(); this.air.type = 'lowpass'; this.air.frequency.value = 6000; this.air.connect(this.amb); // Mauern dämpfen Wind und Meer
    this.loops = {};
  }
  impulse(dur, damp, pre) { const sr = this.ctx.sampleRate, n = dur * sr | 0, b = this.ctx.createBuffer(2, n, sr), r = rng(5 + dur * 10 | 0); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), F = filter('lp', sr); let e2 = 0; for (let i = 0; i < n; i++) { const s = i / sr - pre; if (s < 0) continue; d[i] = F(r() * 2 - 1, damp * Math.exp(-s / dur * 1.6) + 260, 0.6) * Math.exp(-s / dur * 6.2); } for (let k = 0; k < 7; k++) { const i = (pre + r() * 0.05 * dur) * sr | 0; if (i < n) d[i] += (r() - 0.5) * 0.5 / (1 + k * 0.4); } for (let i = 0; i < n; i++) e2 += d[i] * d[i]; const k = 1 / Math.sqrt(e2); for (let i = 0; i < n; i++) d[i] *= k; } return b; }
  toBuffer(id, must = true) { let b = this.buf.get(id); if (b) return b; const w = RAW.get(id) || (must ? compute(id) : null); if (!w) return null; b = this.ctx.createBuffer(w.chs.length, w.chs[0].length, w.sr); w.chs.forEach((c, i) => b.copyToChannel(c, i)); this.buf.set(id, b); RAW.delete(id); return b; }
  get(name) { return this.toBuffer(`!${name}|${this.r() * BANK[name].n | 0}`); }
  note(inst, m) { const I = INSTR[inst]; let k = 0; I.notes.forEach((n, i) => { if (Math.abs(n - m) < Math.abs(I.notes[k] - m)) k = i; }); const b = this.toBuffer(`${inst}|${k}`, this.sync); return b && { b, rate: 2 ** ((m - I.notes[k]) / 12) }; }
  prepareAll() { for (const n of Object.keys(LOOPS)) this.startLoop(n); }
  startLoop(n) { const b = this.toBuffer('~' + n, this.sync); if (!b || this.loops[n]) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); let out = this.air; if (n === 'tension') out = this.master; if (n === 'fire') out = this.amb; if (n === 'sea') { const p = c.createStereoPanner(); p.connect(this.air); this.seaPan = p; out = p; } g.connect(out); if (n === 'fire') { const w = c.createGain(); w.gain.value = 0.25; g.connect(w); w.connect(this.wet); } s.start(c.currentTime, this.r() * 3); this.loops[n] = g; }

  play(name, { pos, vol = 1, rate = 1, delay = 0 } = {}) {
    const e = BANK[name], c = this.ctx; if (!e) { console.warn('Klang fehlt:', name); return; } const now = c.currentTime + delay; if (this.voices > 34 || (!pos && now - (this.last[name] ?? -9) < 0.022)) return; this.last[name] = now;
    const b = this.get(name), s = c.createBufferSource(), g = c.createGain(), w = c.createGain(); s.buffer = b; s.playbackRate.value = rate * (name === 'organ' ? 1 : 0.965 + this.r() * 0.07); g.gain.value = e.vol * vol; let out = g;
    if (pos) { const p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 2.5; p.rolloffFactor = 1.1; p.maxDistance = 90; const [x, y, z] = pos.isVector3 ? [pos.x, pos.y, pos.z] : pos; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); g.connect(p); out = p; }
    s.connect(g); out.connect(this.sfx); w.gain.value = e.wet; out.connect(w); w.connect(this.wet); this.voices++; s.onended = () => { this.voices--; g.disconnect(); w.disconnect(); if (out !== g) out.disconnect(); }; s.start(now); return s;
  }
  tone(inst, m, t, vol, pan = 0) { const n = this.note(inst, m); if (!n) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = n.b; s.playbackRate.value = n.rate; g.gain.value = vol; p.pan.value = pan; s.connect(g); g.connect(p); p.connect(this.mus); s.start(t); s.onended = () => { g.disconnect(); p.disconnect(); }; }
  // nächster Akkord; nach drei Durchgängen schweigt die Musik eine Weile
  chord(t) { const M = MUSIC[this.key], i = this.idx % M.ch.length, [bass, up, mel] = M.ch[i], q = this.r, calm = this.quiet; if (this.idx && i === 0) this.round++;
    if (this.round >= 3 && this.key !== 'morgen') { this.round = 0; this.idx = 0; return 38 + q() * 26; }
    this.tone(M.pad, bass, t, 0.5); const v = M.arp ? up.slice(1) : up; v.forEach((m, k) => this.tone(M.pad, m, t + 0.12 * k, 0.2, (k - 1) * 0.45));
    if (M.arp && (this.round > 0 || i > 1 || this.key === 'morgen')) M.pat.forEach((k, j) => { if (q() > (calm ? 0.45 : 0.12)) this.tone(M.arp, up[k], t + j * M.beat + q() * 0.015, (M.arp === 'harp' ? 0.24 : 0.12) * (j % 4 ? 0.75 : 1), Math.sin(j) * 0.4); });
    if (!calm || q() > 0.6) for (const [b, m] of mel) if (q() > 0.14) this.tone(M.lead, m - (M.lead === 'glass' ? 0 : 0), t + b * M.beat, (M.lead === 'glass' ? 0.2 : 0.17) * (0.75 + q() * 0.35), 0.25);
    this.idx++; return M.beat * M.n; }

  update(dt, i) {
    const c = this.ctx, t = c.currentTime, L = c.listener, cam = i.camera; if (cam) { const e = cam.matrixWorld.elements, p = [e[12], e[13], e[14]], f = [-e[8], -e[9], -e[10]], u = [e[4], e[5], e[6]]; if (L.positionX) { L.positionX.value = p[0]; L.positionY.value = p[1]; L.positionZ.value = p[2]; L.forwardX.value = f[0]; L.forwardY.value = f[1]; L.forwardZ.value = f[2]; L.upX.value = u[0]; L.upY.value = u[1]; L.upZ.value = u[2]; } else { L.setPosition(...p); L.setOrientation(...f, ...u); } this.pos = p; this.right = [e[0], e[2]]; }
    this.quiet = i.mode === 'focus' || i.mode === 'modal';
    // Musik
    const area = this.forced || (i.dawn >= 0.95 ? 'morgen' : i.area || 'vorburg'); if (area !== this.key && MUSIC[area]) { const first = !this.key; this.key = area; this.idx = 0; this.round = 0; this.next = Math.min(this.next, t + (first ? 1.5 : 2.2)); if (first) this.next = t + 1.5; } if (this.next < t - 1) this.next = t + 0.2; if (t + 0.35 > this.next) this.next = Math.max(this.next, t + 0.05) + this.chord(Math.max(this.next, t + 0.05));
    if ((this.tick -= dt) > 0) return; this.tick = 0.12;
    const set = (p, v, k = 0.5) => p.setTargetAtTime(v, t, k), z = i.zone || 'out', D = clamp(i.danger || 0, 0, 1), P = this.pos || [0, 0, 0], menu = i.mode === 'menu';
    set(this.mus.gain, (menu ? 0.4 : this.quiet ? 0.36 : 0.52) * (1 - 0.65 * D), 0.7); set(this.air.frequency, { out: 7000, indoor: 520, cave: 1500, dark: 190 }[z], 0.6);
    set(this.rooms.room.in.gain, { out: 0.05, indoor: 0.42, cave: 0.1, dark: 0.12 }[z], 0.4); set(this.rooms.hall.in.gain, { out: 0.07, indoor: 0.06, cave: 0.5, dark: 0.5 }[z], 0.4);
    for (const n in LOOPS) if (!this.loops[n]) this.startLoop(n);
    const g = (n, v, k) => this.loops[n] && set(this.loops[n].gain, v, k), beach = Math.hypot(P[0] + 96, (P[2] - 74) * 1.0), sea = 0.42 * clamp(1 - beach / 62, 0, 1) ** 1.4 + (z === 'out' && P[2] > 25 ? 0.05 * clamp((P[2] - 25) / 30, 0, 1) : 0), night = 1 - clamp(((i.dawn || 0) - 0.5) * 2, 0, 1);
    g('wind', { out: 0.2 + 0.05 * clamp(P[1] / 10, 0, 1), indoor: 0.3, cave: 0.16, dark: 0.12 }[z], 0.8); g('sea', sea, 0.8); g('crickets', z === 'out' ? 0.045 * night * (P[2] > 13 || P[0] > 12 ? 1.4 : 0.6) : 0, 1.2); g('fire', 0.34 * clamp(1 - ((i.fireDist ?? 99) - 0.8) / 7.5, 0, 1) ** 1.7, 0.35); g('tension', 0.3 * D ** 1.3, 0.5);
    if (this.seaPan && this.right) { const dx = -96 - P[0], dz = 78 - P[2], l = Math.hypot(dx, dz) || 1; set(this.seaPan.pan, clamp((dx * this.right[0] + dz * this.right[1]) / l, -1, 1) * 0.8, 0.2); }
    // Einzelne Naturlaute: Kauz draußen, Tropfen unter Tage
    if (menu) return; this.nat = (this.nat ?? 6) - 0.12; if (this.nat < 0) { const a = this.r() * TAU, d = 5 + this.r() * 12, at = [P[0] + Math.cos(a) * d, P[1] + 2, P[2] + Math.sin(a) * d]; if (z === 'out') { if (night > 0.2) this.play('owl', { pos: [P[0] + Math.cos(a) * 26, P[1] + 9, P[2] + Math.sin(a) * 26], vol: 3.2, rate: 0.94 + this.r() * 0.12 }); this.nat = 28 + this.r() * 40; } else if (z === 'indoor') this.nat = 6; else { this.play('drop', { pos: at, vol: 0.7 + this.r() * 0.7, rate: 0.75 + this.r() * 0.5 }); this.nat = 0.8 + this.r() * 4.5; } }
  }
}

// stumm: ohne eigene Wahl bleibt der Ton aus (Tablets im Unterricht). Wer ihn einschaltet, behält ihn beim nächsten Start
export function createAudio({ stumm = false } = {}) {
  const load = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* kein Speicher */ } };
  let volume = clamp(parseFloat(load('cryptocastle3d-vol', '0.7')) || 0, 0, 1), K = null, ctx = null;
  const level = () => { if (K) K.master.gain.setTargetAtTime(A.muted ? 0 : 1.25 * volume ** 1.6, ctx.currentTime, 0.08); };
  const A = {
    muted: load('cryptocastle3d-mute', stumm ? '1' : '0') === '1', get volume() { return volume; }, get ready() { return !!K; }, get werk() { return K; },
    // Browser erlauben Ton erst nach einem Klick oder Tastendruck
    unlock() { if (ctx) { if (ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) ctx.resume().catch(() => {}); return; } if (A.muted) return; /* stumm braucht kein Klangwerk */ const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { ctx = new AC({ latencyHint: 'interactive' }); K = new Klangwerk(ctx); level(); ctx.resume().catch(() => {}); document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {})); } catch (e) { console.warn('Kein Ton:', e.message); ctx = K = null; } },
    play(name, o) { if (!K) return; if (A.muted) return; K.play(name, o); },
    setVolume(v) { volume = clamp(+v || 0, 0, 1); keep('cryptocastle3d-vol', volume); if (volume > 0) { A.muted = false; keep('cryptocastle3d-mute', '0'); } level(); },
    toggleMute() { A.muted = !A.muted; keep('cryptocastle3d-mute', A.muted ? '1' : '0'); if (!A.muted) { if (!volume) A.setVolume(0.7); A.unlock(); } level(); return A.muted; },
    mood(name) { if (K) K.forced = name || null; },
    update(dt, t, info) { if (K && ctx.state === 'running') K.update(dt, info); },
  };
  prepare(); return A;
}
