// ============================================================================
// Inhalte von Crypto-Castle 3D: Hinweise (Pergamente), Schlösser, Quiz.
// Nach „The Mystery of Crypto-Castle“ von Tobias Fuchs & Dr. Wolfgang Pfeffer
// (CC BY-NC-SA). Hier lassen sich alle Texte und Codes ändern.
// ============================================================================

export const F = {
  title: '"Cinzel", Georgia, serif',
  black: '"UnifrakturMaguntia", "IM Fell English", Georgia, serif',
  body: '"IM Fell English", Georgia, serif',
  hand: '"Caveat", "Comic Sans MS", cursive',
  mono: '"Courier Prime", "Courier New", monospace',
};

export async function loadFonts() {
  const specs = [`48px ${F.black}`, `italic 32px ${F.body}`, `48px ${F.title}`, `32px ${F.body}`, `32px ${F.hand}`, `32px ${F.mono}`, `bold 32px ${F.mono}`];
  try { await Promise.race([Promise.all(specs.map(s => document.fonts.load(s, 'Aa01'))), new Promise(r => setTimeout(r, 4000))]); } catch (e) { /* offline: Systemschrift */ }
}

// ---------------------------------------------------------------- Zeichnen ---
function rng(seed) { let s = (seed * 9301 + 49297) >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

// Aktueller Schreibstil: 'paper' (Tinte), 'stone' (gemeißelt), 'wood' (eingebrannt)
let STYLE = 'paper';
export function parchment(ctx, W, H, seed = 7) {
  STYLE = 'paper'; const r = rng(seed);
  const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, '#dcc48c'); g.addColorStop(0.45, '#d3b678'); g.addColorStop(1, '#c2a062');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Papierfasern
  ctx.lineWidth = 1;
  for (let i = 0; i < 1400; i++) { const x = r() * W, y = r() * H, l = 8 + r() * 46, a = (r() - 0.5) * 0.5; ctx.strokeStyle = r() > 0.5 ? `rgba(95,62,22,${0.03 + r() * 0.05})` : `rgba(255,240,200,${0.03 + r() * 0.05})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
  // Stockflecken und Wasserränder
  for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, rad = 20 + r() * 170; const rg = ctx.createRadialGradient(x, y, 0, x, y, rad); rg.addColorStop(0, `rgba(105,66,22,${0.04 + r() * 0.09})`); rg.addColorStop(1, 'rgba(105,66,22,0)'); ctx.fillStyle = rg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  for (let i = 0; i < 5; i++) { ctx.strokeStyle = `rgba(92,56,18,${0.08 + r() * 0.1})`; ctx.lineWidth = 2 + r() * 7; ctx.beginPath(); ctx.ellipse(r() * W, r() * H, 40 + r() * 150, 30 + r() * 110, r() * 3, 0, 7); ctx.stroke(); }
  for (let i = 0; i < 220; i++) { ctx.fillStyle = `rgba(70,40,12,${0.08 + r() * 0.2})`; ctx.beginPath(); ctx.arc(r() * W, r() * H, 0.6 + r() * 2.4, 0, 7); ctx.fill(); }
  // Knickfalten
  const fold = (x0, y0, x1, y1) => { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(60,35,10,0.22)'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,245,210,0.25)'; ctx.beginPath(); ctx.moveTo(x0 + 3, y0 + 3); ctx.lineTo(x1 + 3, y1 + 3); ctx.stroke(); };
  fold(0, H * (0.42 + r() * 0.16), W, H * (0.42 + r() * 0.16)); if (r() > 0.35) fold(W * (0.44 + r() * 0.12), 0, W * (0.44 + r() * 0.12), H);
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.56);
  v.addColorStop(0, 'rgba(70,36,6,0)'); v.addColorStop(0.75, 'rgba(70,36,6,0.22)'); v.addColorStop(1, 'rgba(40,18,2,0.7)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
// Schrift im Stil des Untergrunds zeichnen
function inkText(ctx, t, x, y) {
  const tief = /^(.*?)([₀-₉]+)(.*)$/.exec(t); // die Schmuckschrift kennt keine Tiefstellung: 55₁₆ stünde sonst als 5516 da
  if (tief) { const [, vor, zahl, nach] = tief, f = ctx.font, px = +/([\d.]+)px/.exec(f)[1]; inkText(ctx, vor, x, y); x += ctx.measureText(vor).width + px * 0.05; ctx.font = f.replace(/[\d.]+px/, `${Math.round(px * 0.55)}px`); const z = [...zahl].map(c => c.charCodeAt(0) - 0x2080).join(''); inkText(ctx, z, x, y + px * 0.2); x += ctx.measureText(z).width; ctx.font = f; return inkText(ctx, nach, x, y); }
  if (STYLE === 'stone') { ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillText(t, x + 1.8, y + 2); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(t, x - 1.2, y - 1.2); ctx.fillStyle = 'rgba(34,35,38,0.95)'; ctx.fillText(t, x, y); ctx.restore(); }
  else if (STYLE === 'wood') { ctx.save(); ctx.shadowColor = 'rgba(15,6,0,0.8)'; ctx.shadowBlur = 4; ctx.fillStyle = 'rgba(24,10,2,0.95)'; ctx.fillText(t, x, y); ctx.restore(); }
  else { ctx.save(); ctx.globalAlpha = 0.28; ctx.shadowColor = 'rgba(45,22,5,0.7)'; ctx.shadowBlur = 3; ctx.fillText(t, x, y); ctx.restore(); ctx.save(); ctx.globalAlpha = 0.9; ctx.fillText(t, x, y); ctx.restore(); }
}
// Nach dem Zeichnen: gerissene (Pergament) bzw. abgeplatzte (Stein, Holz) Ränder
export function finishDoc(ctx, W, H, d, id = '') {
  if (d.transparent || d.material === 'none') return;
  const kind = d.material || 'paper', r = rng(id.length * 131 + (id.charCodeAt(0) || 7) * 17 + (id.charCodeAt(id.length - 1) || 3));
  const amp = W * (kind === 'paper' ? 0.011 : 0.008), step = W / (kind === 'paper' ? 46 : 22), pts = [];
  const edge = (x0, y0, x1, y1, nx, ny) => { const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)); for (let i = 0; i < n; i++) { const t = i / n; let k = amp * (0.25 + r()); if (r() > (kind === 'paper' ? 0.93 : 0.9)) k += amp * (0.6 + r() * 1.2); pts.push([x0 + (x1 - x0) * t + nx * k, y0 + (y1 - y0) * t + ny * k]); } };
  edge(0, 0, W, 0, 0, 1); edge(W, 0, W, H, -1, 0); edge(W, H, 0, H, 0, -1); edge(0, H, 0, 0, 1, 0);
  const path = new Path2D(); pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath();
  ctx.save(); ctx.strokeStyle = kind === 'paper' ? 'rgba(50,24,4,0.6)' : 'rgba(0,0,0,0.5)'; ctx.lineWidth = W * (kind === 'paper' ? 0.014 : 0.009); ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = W * 0.012; ctx.stroke(path); ctx.restore();
  ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = '#000'; ctx.fill(path); ctx.globalCompositeOperation = 'source-over';
}

export function wood(ctx, W, H, seed = 3, dark = false) {
  STYLE = 'wood';
  const r = rng(seed); const n = Math.max(3, Math.round(H / 120));
  for (let i = 0; i < n; i++) {
    const y = (i * H) / n, h = H / n, base = dark ? 70 : 110, v = base + r() * 25;
    ctx.fillStyle = `rgb(${v},${v * 0.66 | 0},${v * 0.38 | 0})`; ctx.fillRect(0, y, W, h);
    ctx.strokeStyle = 'rgba(30,15,5,0.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, y + 1); ctx.lineTo(W, y + 1); ctx.stroke();
    ctx.strokeStyle = 'rgba(40,20,5,0.18)'; ctx.lineWidth = 2;
    for (let k = 0; k < 8; k++) { const yy = y + r() * h; ctx.beginPath(); ctx.moveTo(0, yy); ctx.bezierCurveTo(W * 0.3, yy + (r() - 0.5) * 14, W * 0.7, yy + (r() - 0.5) * 14, W, yy); ctx.stroke(); }
  }
}

export function stoneBg(ctx, W, H, seed = 11) {
  STYLE = 'stone'; const r = rng(seed);
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#96989b'); g.addColorStop(1, '#727478'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 5000; i++) { const v = r() > 0.5 ? 255 : 0; ctx.fillStyle = `rgba(${v},${v},${v},${0.02 + r() * 0.05})`; ctx.fillRect(r() * W, r() * H, 1 + r() * 5, 1 + r() * 5); }
  for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, rad = 40 + r() * 200; const rg = ctx.createRadialGradient(x, y, 0, x, y, rad); const d = r() > 0.5; rg.addColorStop(0, d ? `rgba(30,30,34,${0.08 + r() * 0.1})` : `rgba(230,230,225,${0.05 + r() * 0.07})`); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  // Risse
  for (let i = 0; i < 4; i++) { let x = r() * W, y = r() > 0.5 ? 0 : H * r(); const pts = [[x, y]]; for (let k = 0; k < 9; k++) { x += (r() - 0.5) * W * 0.12; y += r() * H * 0.11; pts.push([x, y]); }
    ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(20,20,22,0.55)'; ctx.beginPath(); pts.forEach(([a, b], k) => (k ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); pts.forEach(([a, b], k) => (k ? ctx.lineTo(a + 2.5, b + 2) : ctx.moveTo(a + 2.5, b + 2))); ctx.stroke(); }
  // Moos an Rändern
  for (let i = 0; i < 22; i++) { const x = r() > 0.5 ? r() * W * 0.14 : W - r() * W * 0.14, y = r() * H, rad = 15 + r() * 60; const rg = ctx.createRadialGradient(x, y, 0, x, y, rad); rg.addColorStop(0, `rgba(58,92,42,${0.25 + r() * 0.25})`); rg.addColorStop(1, 'rgba(58,92,42,0)'); ctx.fillStyle = rg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.58); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

// Fließtext mit Umbruch; dry = true misst nur (gibt die End-Höhe zurück)
export function wrap(ctx, text, x, y, maxW, lineH, align = 'left', dry = false) {
  const paras = String(text).split('\n'); let ln = 0;
  for (const p of paras) {
    if (p.trim() === '') { y += lineH * 0.6; continue; }
    const words = p.split(' '); let line = '';
    const flush = (l) => {
      if (!dry) { const w = ctx.measureText(l).width; const xx = align === 'center' ? x + (maxW - w) / 2 : x; ln++;
        if (STYLE === 'paper') { ctx.save(); ctx.translate(xx, y); ctx.rotate(Math.sin(ln * 12.7 + y) * 0.0035); inkText(ctx, l, 0, 0); ctx.restore(); } else inkText(ctx, l, xx, y); }
      y += lineH;
    };
    for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { flush(line); line = w; } else line = t; }
    if (line) flush(line);
  }
  return y;
}

// Text mit einzelnen markierten Zeichen: [x] wird hervorgehoben gezeichnet.

function title(ctx, W, t, y = 90, size = 50, color = '#3b220d') {
  const font = sz => (STYLE === 'paper' ? `${Math.round(sz * 1.18)}px ${F.black}` : `600 ${sz}px ${F.title}`);
  y += 22; ctx.fillStyle = color; ctx.textBaseline = 'alphabetic'; ctx.font = font(size);
  while (ctx.measureText(t).width > W * 0.84 && size > 20) { size -= 2; ctx.font = font(size); }
  inkText(ctx, t, (W - ctx.measureText(t).width) / 2, y);
  ctx.strokeStyle = STYLE === 'stone' ? 'rgba(20,20,22,0.55)' : 'rgba(59,34,13,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W * 0.22, y + 24); ctx.quadraticCurveTo(W * 0.5, y + 30, W * 0.78, y + 22); ctx.stroke();
}

// Standard-Pergament mit Titel und Fließtext
function textDoc(t, body, o = {}) {
  const material = o.bg === 'stone' ? 'stone' : o.bg === 'wood' ? 'wood' : 'paper';
  return {
    title: t, aspect: o.aspect ?? 1.25, area: o.area, W: o.W, material,
    draw(ctx, W, H) {
      if (material === 'wood') wood(ctx, W, H, 5); else if (material === 'stone') stoneBg(ctx, W, H, t.length + 3); else parchment(ctx, W, H, o.seed ?? t.length);
      const m = W * 0.095, top = 205;
      title(ctx, W, t, 105, o.tsize ?? 48);
      const fam = o.font ?? (material === 'stone' ? F.title : F.body), wt = material === 'stone' ? '600 ' : '';
      let size = Math.max(o.size ?? 34, 46); const avail = H - top - m * 0.9;
      for (; size > 17; size--) { ctx.font = `${wt}${size}px ${fam}`; if (wrap(ctx, body, m, 0, W - 2 * m, size * 1.34, o.align, true) <= avail) break; } // Schrift so groß wie möglich, ohne abzuschneiden
      ctx.fillStyle = '#2e1a08'; ctx.font = `${wt}${size}px ${fam}`; ctx.textBaseline = 'alphabetic';
      const used = wrap(ctx, body, m, 0, W - 2 * m, size * 1.34, o.align, true);
      const y = wrap(ctx, body, m, top + size * 0.4 + Math.max(0, (avail - used) * 0.18), W - 2 * m, size * 1.34, o.align);
      if (o.extra) o.extra(ctx, W, H, y);
    },
  };
}

// Winker-Figur wie auf Signaltafeln: beide Arme gehen von der Schultermitte aus, die Flaggen sitzen am Stab

// --- Freimaurer-Alphabet (Pigpen) -------------------------------------------
export function drawPig(ctx, ch, x, y, s, color = '#2b1606', lw) {
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw ?? s * 0.09; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const i = ch.charCodeAt(0) - 65; const dot = (dx, dy) => { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, s * 0.08, 0, Math.PI * 2); ctx.fill(); };
  ctx.beginPath();
  if (i >= 0 && i < 18) {
    const k = i % 9, r = Math.floor(k / 3), c = k % 3;
    if (r > 0) { ctx.moveTo(x, y); ctx.lineTo(x + s, y); }
    if (r < 2) { ctx.moveTo(x, y + s); ctx.lineTo(x + s, y + s); }
    if (c > 0) { ctx.moveTo(x, y); ctx.lineTo(x, y + s); }
    if (c < 2) { ctx.moveTo(x + s, y); ctx.lineTo(x + s, y + s); }
    ctx.stroke(); if (i >= 9) dot(0.5, 0.5);
  } else if (i >= 18 && i < 26) {
    const k = i - 18, p = k % 4;
    if (p === 0) { ctx.moveTo(x, y); ctx.lineTo(x + s / 2, y + s); ctx.lineTo(x + s, y); }
    if (p === 1) { ctx.moveTo(x, y); ctx.lineTo(x + s, y + s / 2); ctx.lineTo(x, y + s); }
    if (p === 2) { ctx.moveTo(x + s, y); ctx.lineTo(x, y + s / 2); ctx.lineTo(x + s, y + s); }
    if (p === 3) { ctx.moveTo(x, y + s); ctx.lineTo(x + s / 2, y); ctx.lineTo(x + s, y + s); }
    ctx.stroke();
    if (k >= 4) [[0.5, 0.3], [0.32, 0.5], [0.68, 0.5], [0.5, 0.7]].slice(p, p + 1).forEach(([a, b]) => dot(a, b));
  }
  ctx.restore();
}
function pigText(ctx, text, x, y, s, maxW, color) {
  let cx = x, cy = y; const gap = s * 0.35;
  for (const word of text.split(' ')) {
    const ww = word.length * (s + gap);
    if (cx + ww > x + maxW && cx > x) { cx = x; cy += s * 1.7; }
    for (const ch of word) { drawPig(ctx, ch, cx, cy, s, color); cx += s + gap; }
    cx += s * 0.9;
  }
  return cy + s;
}
// Ein Freimaurer-Gitter mit Buchstaben (n = 0..3)
function pigGrid(ctx, n, x, y, s, color, font) {
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = s * 0.03; ctx.lineCap = 'round';
  ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const c = s / 3;
  if (n < 2) {
    ctx.beginPath(); ctx.moveTo(x + c, y); ctx.lineTo(x + c, y + s); ctx.moveTo(x + 2 * c, y); ctx.lineTo(x + 2 * c, y + s);
    ctx.moveTo(x, y + c); ctx.lineTo(x + s, y + c); ctx.moveTo(x, y + 2 * c); ctx.lineTo(x + s, y + 2 * c); ctx.stroke();
    for (let k = 0; k < 9; k++) {
      const L = String.fromCharCode(65 + n * 9 + k), r = Math.floor(k / 3), cc = k % 3;
      ctx.fillText(L, x + cc * c + c * 0.42, y + r * c + c / 2);
      if (n === 1) { ctx.beginPath(); ctx.arc(x + cc * c + c * 0.78, y + r * c + c / 2, s * 0.022, 0, 7); ctx.fill(); }
    }
  } else {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y); ctx.lineTo(x, y + s); ctx.stroke();
    const base = n === 2 ? 18 : 22; const pos = [[0.5, 0.17], [0.17, 0.5], [0.83, 0.5], [0.5, 0.83]];
    pos.forEach(([a, b], k) => { ctx.fillText(String.fromCharCode(65 + base + k), x + a * s, y + b * s); if (n === 3) { ctx.beginPath(); ctx.arc(x + (a + (0.5 - a) * 0.5) * s, y + (b + (0.5 - b) * 0.5) * s, s * 0.022, 0, 7); ctx.fill(); } });
  }
  ctx.restore();
}

function caesarDisk(ctx, cx, cy, R, shift) {
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2f5d8a'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  ctx.fillStyle = '#f3c76a'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.72, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1b3550'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.arc(cx, cy, R * 0.72, 0, 7); ctx.stroke();
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 26;
    ctx.fillStyle = '#fff'; ctx.font = `bold ${R * 0.13}px ${F.mono}`;
    ctx.fillText(String.fromCharCode(65 + i), cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86);
    ctx.fillStyle = '#5a3a10'; ctx.font = `bold ${R * 0.11}px ${F.mono}`;
    ctx.fillText(String.fromCharCode(65 + ((i + shift) % 26)), cx + Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.6);
  }
  ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(cx, cy - R - 8); ctx.lineTo(cx - 12, cy - R - 30); ctx.lineTo(cx + 12, cy - R - 30); ctx.fill();
  ctx.restore();
}

function bust(ctx, x, y, s) { // stilisierte Caesar-Büste (Profil)
  ctx.save(); ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.32, s * 0.4, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - s * 0.3, y + s * 0.2); ctx.lineTo(x - s * 0.45, y + s * 0.95); ctx.lineTo(x + s * 0.45, y + s * 0.95); ctx.lineTo(x + s * 0.18, y + s * 0.3); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + s * 0.28, y - s * 0.1); ctx.lineTo(x + s * 0.43, y + s * 0.05); ctx.lineTo(x + s * 0.3, y + s * 0.1); ctx.fill();
  ctx.strokeStyle = '#3d6b2f'; ctx.lineWidth = s * 0.06; // Lorbeerkranz
  for (let i = 0; i < 7; i++) { const a = Math.PI * 0.95 + i * 0.28; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * s * 0.3, y - s * 0.12 + Math.sin(a) * s * 0.3, s * 0.07, s * 0.03, a + 1.2, 0, 7); ctx.stroke(); }
  ctx.restore();
}

// --- Wappen --------------------------------------------------------------------
export function drawShield(ctx, W, H, emblem, active) {
  ctx.clearRect(0, 0, W, H);
  const p = new Path2D(); p.moveTo(W * 0.1, H * 0.06); p.lineTo(W * 0.9, H * 0.06); p.lineTo(W * 0.9, H * 0.45);
  p.quadraticCurveTo(W * 0.88, H * 0.8, W * 0.5, H * 0.96); p.quadraticCurveTo(W * 0.12, H * 0.8, W * 0.1, H * 0.45); p.closePath();
  const g = ctx.createLinearGradient(0, 0, W, H);
  const [hell, tief, schein] = { eule: ['#d58a12', '#5a3203', 'rgba(255,226,160,0.95)'], tribar: ['#7b3fd6', '#2a0f57', 'rgba(222,196,255,0.95)'], mond: ['#5f86bd', '#1c2f4d', 'rgba(226,240,255,0.95)'] }[emblem] || ['#b0121a', '#4d0408', 'rgba(255,90,80,0.9)']; // Kapitelfarben wie an den Toren
  if (active) { g.addColorStop(0, hell); g.addColorStop(1, tief); } else { g.addColorStop(0, '#6b5238'); g.addColorStop(1, '#3a2a1b'); }
  ctx.fillStyle = g; ctx.fill(p); ctx.lineWidth = W * 0.035; ctx.strokeStyle = active ? '#e8b64a' : '#2a1d10'; ctx.stroke(p);
  const c = active ? schein : '#d9c7a3'; ctx.fillStyle = c; ctx.strokeStyle = c;
  const cx = W / 2, cy = H * 0.45, s = W * 0.32;
  if (emblem === 'eule') {
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.15, s * 0.55, s * 0.75, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - s * 0.55, cy - s * 0.35); ctx.lineTo(cx - s * 1.25, cy - s * 0.65); ctx.lineTo(cx - s * 0.5, cy + s * 0.5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + s * 0.55, cy - s * 0.35); ctx.lineTo(cx + s * 1.25, cy - s * 0.65); ctx.lineTo(cx + s * 0.5, cy + s * 0.5); ctx.fill();
    ctx.fillStyle = active ? tief : '#3a2a1b';
    ctx.beginPath(); ctx.arc(cx - s * 0.22, cy - s * 0.15, s * 0.16, 0, 7); ctx.arc(cx + s * 0.22, cy - s * 0.15, s * 0.16, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - s * 0.08, cy + s * 0.05); ctx.lineTo(cx + s * 0.08, cy + s * 0.05); ctx.lineTo(cx, cy + s * 0.25); ctx.fill();
  } else if (emblem === 'tribar') {
    // drei verschränkte Balken, dieselbe Figur wie an Torgiebel und Banner (world/vorburg.js)
    const u = s * 0.285, e = Math.sqrt(3) / 2, my = cy + s * 0.3; let P = [[-2, -1], [-1, -2], [6, -2], [0, 4], [0, 3], [4, -1]]; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, u * 0.16); ctx.strokeStyle = active ? tief : '#3a2a1b';
    for (const f of active ? ['#f4e8ff', '#c4a3f0', '#9268cf'] : ['#d9c7a3', '#b39c76', '#8c7552']) { ctx.fillStyle = f; ctx.beginPath(); P.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](cx + (a + b / 2 - 1.5) * u, my - (b - 1) * e * u)); ctx.closePath(); ctx.fill(); ctx.stroke(); P = P.map(([a, b]) => [3 - a - b, a]); }
  } else if (emblem === 'mond') {
    ctx.beginPath(); ctx.arc(cx, cy + s * 0.1, s * 0.95, 0, 7); ctx.fill();
    ctx.fillStyle = active ? hell : '#8d7a5c'; ctx.beginPath(); ctx.arc(cx + s * 0.25, cy, s * 0.6, 0, 7); ctx.fill();
  }
}

// ------------------------------------------------------------------- Daten ---
export const SUBST = 'GIQHILM, NZ JXQM XBBI GXIMQIB UP CZGKJAT KILADDM KIBAIQM. NZ QFJIUDQM IUD QHIYUXBUQM UD QRPPIMGUQFJID VIGQFJBZIQQIBZDKID YZ QIUD! DAMUIGI NUG NID FANI QUICID-IUDQ-VUIG-IUDQ. NUI YXJB KIJAIGM YZ NIP WXHHID NIG IZBI. PIJG QFJBZIQQIB XBQ QMIGDI XP JUPPIB, ZDN NIDDAFJ LADDMIQM NZ NUI DXFJGUFJM BIQID. IUD CZFJQMXCI LXDD QIUDID DXPID WIFJQIBD, XCIG DUI QIUDI KIWAJDJIUMID. UPPIG WUINIG VIGGUIM UJD NUI JXIZTUKLIUM. NXGZP KIDZIKM IUD GUIQUKIG QFJBZIQQIBGXZP XBBIUD DUFJM.';
const FREQ = { A: 6.51, B: 1.89, C: 3.06, D: 5.08, E: 17.4, F: 1.66, G: 3.01, H: 4.76, I: 7.55, J: 0.27, K: 1.21, L: 3.44, M: 2.53, N: 9.78, O: 2.51, P: 0.79, Q: 0.02, R: 7.0, S: 7.27, T: 6.15, U: 4.35, V: 0.67, W: 1.89, X: 0.03, Y: 0.04, Z: 1.13 };

// --------------------------------------------------------------- Hinweise ---
export const DOCS = {
  // ======================= VORBURG ==========================================
  intro: null, // hängt von der Auswahl ab, siehe einrichten()

  // ======================= BURGHOF ==========================================
  shaft_scroll: {
    title: 'Pergament an der Kettentür', aspect: 0.62, area: 'Burghof',
    draw(ctx, W, H) {
      parchment(ctx, W, H, 33);
      ctx.fillStyle = '#2e1a08'; ctx.font = `bold 70px ${F.mono}`; ctx.fillText('YMZD NDZWZI', 80, 160); ctx.fillText('ZDIN', 80, 250);
      caesarDisk(ctx, W * 0.74, H * 0.62, H * 0.29, 21);
      bust(ctx, W * 0.3, H * 0.68, 110);
    },
  },
  // Gewölbe
  pig_g1: chalkGrid(0), pig_g2: chalkGrid(1), pig_g3: chalkGrid(2), pig_g4: chalkGrid(3),
  pig_info: {
    title: 'Das Freimaurer-Alphabet', aspect: 0.9, area: 'Burghof',
    draw(ctx, W, H) {
      parchment(ctx, W, H, 44); title(ctx, W, 'Das Freimaurer-Alphabet', 80, 44);
      ctx.fillStyle = '#2e1a08'; ctx.font = `29px ${F.body}`;
      wrap(ctx, 'Eine symbolbasierte Codierung: Man trägt das Alphabet in vier Gitter ein. Jeder Buchstabe wird durch die Linien (und den Punkt) ersetzt, die sein Feld umgeben.', 70, 150, W - 140, 38);
      const s = 200; [0, 1, 2, 3].forEach(n => pigGrid(ctx, n, 50 + n * 240, 300, s, '#2e1a08', `600 40px ${F.body}`));
      ctx.font = `600 34px ${F.body}`; ctx.fillText('Beispiel:  BURGHOF  wird zu', 90, 610);
      pigText(ctx, 'BURGHOF', 200, 660, 60, W - 300);
    },
  },
  freq_info: {
    title: 'Häufigkeitsanalyse', aspect: 1.15, area: 'Burghof',
    draw(ctx, W, H) {
      parchment(ctx, W, H, 61); title(ctx, W, 'Häufigkeitsanalyse', 80, 46);
      ctx.fillStyle = '#2e1a08'; ctx.font = `32px ${F.body}`;
      let y = wrap(ctx, 'Schon der Gelehrte al-Kindi (9. Jh.) erkannte: In jeder Sprache kommen manche Buchstaben viel häufiger vor als andere. Zähle, wie oft jedes Zeichen im Geheimtext vorkommt. Das häufigste Zeichen steht vermutlich für den häufigsten Buchstaben der Sprache, das zweithäufigste für den zweithäufigsten usw.', 70, 172, W - 140, 41);
      const x0 = 80, base = y + 380, bw = (W - 160) / 26;
      ctx.strokeStyle = '#3b220d'; ctx.beginPath(); ctx.moveTo(x0, base); ctx.lineTo(W - 80, base); ctx.stroke();
      Object.entries(FREQ).forEach(([L, v], i) => {
        const h = v * 19; ctx.fillStyle = ['E', 'N', 'I', 'S', 'R'].includes(L) ? '#8a1c0c' : '#4b6e3a'; ctx.fillRect(x0 + i * bw + 4, base - h, bw - 8, h);
        ctx.fillStyle = '#2e1a08'; ctx.font = `bold 25px ${F.mono}`; ctx.textAlign = 'center'; ctx.fillText(L, x0 + i * bw + bw / 2, base + 30);
        if (v > 5) { ctx.font = `bold 17px ${F.mono}`; ctx.fillText(v.toFixed(1).replace('.', ','), x0 + i * bw + bw / 2, base - h - 8); }
        ctx.textAlign = 'left';
      });
      ctx.font = `600 31px ${F.body}`; ctx.fillStyle = '#5a1d0c';
      wrap(ctx, 'Buchstabenhäufigkeit in deutschen Texten (in %). Die fünf häufigsten: E, N, I, S, R.\nDie Werkbank fragt nach den Geheimbuchstaben dieser fünf, in genau dieser Reihenfolge.', 70, base + 90, W - 140, 40);
    },
  },
  perm_info: textDoc('Beliebige Neuzuordnung', 'Bei Caesar wird das ganze Alphabet nur verschoben. Es gibt nur 25 sinnvolle Schlüssel. Ordnet man die Buchstaben dagegen beliebig neu zu (monoalphabetische Substitution), gibt es\n\n26! = 403 291 461 126 605 635 584 000 000\n\nMöglichkeiten. Durchprobieren (Brute-Force) ist selbst für schnelle Computer hoffnungslos.\n\nAber: Jeder Klartextbuchstabe wird immer durch DENSELBEN Geheimbuchstaben ersetzt. Genau das verrät die Häufigkeitsanalyse!', { area: 'Burghof', aspect: 1.1, size: 31 }),
  subst_sign: {
    title: 'Der lange Geheimtext', aspect: 0.66, W: 1600, area: 'Burghof', material: 'stone',
    draw(ctx, W, H) { stoneBg(ctx, W, H, 71); ctx.fillStyle = '#17181b'; ctx.font = `bold 47px ${F.mono}`; wrap(ctx, SUBST, 90, 130, W - 180, 68); },
  },
  owl_frag: fragDoc('eule', 'Eulen-Wappen', '7141', 'Kapitel geschafft!'),

  // ======================= BURGTURM =========================================
  dez_info: textDoc('Das Dezimalsystem', 'Wir rechnen im Zehnersystem (Basis 10) mit den Ziffern 0 bis 9. Jede Stelle ist zehnmal so viel wert wie die Stelle rechts von ihr:\n\n4 7 3  =  4·100 + 7·10 + 3·1\n\nStellenwerte:  … 1000 | 100 | 10 | 1\n\nAndere Zahlensysteme funktionieren genauso, nur mit einer anderen Basis.', { area: 'Burgturm', aspect: 1.0, size: 33 }),
  d2b_info: textDoc('Vom Dezimal- ins Dualsystem', 'Das Dualsystem kennt nur 0 und 1 (Basis 2). Umrechnen mit der Restwert-Methode: Teile immer wieder durch 2 und notiere den Rest. Die Reste von unten nach oben gelesen ergeben die Dualzahl.\n\n13 : 2 = 6  Rest 1\n  6 : 2 = 3  Rest 0\n  3 : 2 = 1  Rest 1\n  1 : 2 = 0  Rest 1\n\n13 (dezimal) = 1101 (dual)', { area: 'Burgturm', aspect: 1.2, size: 32 }),
  b2d_info: textDoc('Vom Dual- ins Dezimalsystem', 'Jede Stelle einer Dualzahl ist eine Zweierpotenz. Addiere die Stellenwerte, an denen eine 1 steht:\n\n128 | 64 | 32 | 16 | 8 | 4 | 2 | 1\n\nBeispiel: 1011 = 8 + 0 + 2 + 1 = 11', { area: 'Burgturm', aspect: 0.9, size: 34 }),
  hex_info: textDoc('Das Hexadezimalsystem', 'Basis 16 mit den Ziffern 0–9 und A, B, C, D, E, F (A = 10 … F = 15).\n\nStellenwerte:  … 4096 | 256 | 16 | 1\n\nJede Hex-Ziffer steht für genau 4 Bit. Deshalb ist Hex eine kompakte Schreibweise für Dualzahlen.', { area: 'Burgturm', aspect: 0.95, size: 33 }),
  d2h_info: textDoc('Dezimal und Hexadezimal', 'Dezimal → Hex: immer wieder durch 16 teilen, Reste von unten nach oben lesen.\n200 : 16 = 12 Rest 8\n 12 : 16 = 0 Rest 12 (= C)\n→ 200 = C8\n\nHex → Dezimal: Stellenwerte addieren.\n2F = 2·16 + 15 = 47', { area: 'Burgturm', aspect: 1.0, size: 33 }),
  bh_info: textDoc('Dual und Hex: der direkte Weg', 'Dual → Hex: Bündle die Dualziffern von rechts in Vierergruppen und ersetze jede Gruppe durch eine Hex-Ziffer.\n1010 1111  →  A F\n\nHex → Dual: Jede Hex-Ziffer wird zu vier Dualziffern.\n3 C  →  0011 1100\n\nTipp:  8 4 2 1 sind die Stellenwerte einer Vierergruppe.', { area: 'Burgturm', aspect: 1.0, size: 33 }),
  delta_val: {
    title: 'In den Tisch geritzt', aspect: 0.5, area: 'Burgturm', material: 'wood',
    draw(ctx, W, H) { wood(ctx, W, H, 12, true); ctx.fillStyle = 'rgba(230,200,150,0.75)'; ctx.font = `bold 150px ${F.body}`; ctx.textAlign = 'center'; ctx.fillText('Δ = 180', W / 2, H * 0.66); ctx.textAlign = 'left'; },
  },
  nabla_val: {
    title: 'Schild an der Wand', aspect: 1.1, area: 'Burgturm', material: 'none',
    draw(ctx, W, H) { drawShield(ctx, W, H, 'none', false); ctx.fillStyle = '#e8d8b0'; ctx.font = `bold 330px ${F.body}`; ctx.textAlign = 'center'; ctx.fillText('∇', W / 2, H * 0.4); ctx.font = `bold 300px ${F.body}`; ctx.fillText('217', W / 2, H * 0.68); ctx.textAlign = 'left'; },
  },
  rgb_info: textDoc('Das RGB-Farbmodell', 'Bildschirme mischen jede Farbe aus Rot, Grün und Blau (additive Farbmischung). Jede Grundfarbe hat eine Stärke von 0 bis 255.\n\nRGB(255, 0, 0) = Rot · RGB(0, 255, 0) = Grün · RGB(0, 0, 255) = Blau\nRot + Grün = Gelb · Rot + Blau = Magenta · Grün + Blau = Cyan · alle drei = Weiß\n\nAls Hex-Code schreibt man die drei Werte zweistellig hexadezimal: #FF8000 = RGB(255, 128, 0).', { area: 'Burgturm', aspect: 0.95, size: 31 }),
  tribar_frag: fragDoc('tribar', 'Tribar-Wappen', '1529', 'Kapitel geschafft!'),

  // ======================= GRUFT ============================================
  gruft_story: textDoc('Anna, Bert und Emil', 'In der Glanzzeit wurde Crypto-Castle von Königin Anna und König Bert regiert. Beide waren viel auf Reisen und tauschten ihre Nachrichten über ihren listigen Boten Emil aus.\n\nEmil wollte selbst über Crypto-Castle herrschen und versuchte den beiden zu schaden, wo er nur konnte …\n\nIn der Gruft lernst du asymmetrische Verfahren kennen: Jede Person hat ein Schlüsselpaar aus öffentlichem und privatem Schlüssel.', { bg: 'stone', area: 'Gruft', aspect: 1.05, size: 32 }),
  moon_frag: fragDoc('mond', 'Mond-Wappen', '2409', 'Kapitel geschafft!'),

  // ======================= HÖHLE ============================================
  cave_sign: null, // hängt von der Auswahl ab, siehe einrichten()
  binary_board: {
    title: 'Treibholz-Planke in der Grotte', aspect: 0.62, area: 'Höhle', material: 'wood',
    draw(ctx, W, H) { wood(ctx, W, H, 17); ctx.shadowColor = 'rgba(10,4,0,0.9)'; ctx.shadowBlur = 5; ctx.fillStyle = '#160a02'; ctx.font = `bold 62px ${F.mono}`; ['101 101 111 001 001', '111 001 111 100 111', '001 011 101 001 001'].forEach((l, i) => ctx.fillText(l, 85, 190 + i * 130)); },
  },
  ean_info: textDoc('Prüfsummen I: die EAN', 'Die EAN (Strichcode auf Produkten) hat 13 Ziffern. Die letzte ist die Prüfziffer: Die ersten zwölf Ziffern werden abwechselnd mit 1 und 3 multipliziert (links mit 1 beginnen) und die Produkte addiert. Die Prüfziffer ist der Abstand dieser Summe zum nächsten Vielfachen von 10 (ist die Summe durch 10 teilbar: 0).\n\nBeispiel  9 780201 37962 4:\n9 + 7·3 + 8 + 0·3 + 2 + 0·3 + 1 + 3·3 + 7 + 9·3 + 6 + 2·3 = 96 → 100 − 96 = 4\n\nIst eine gültige EAN vollständig, ist die Summe aller 13 gewichteten Ziffern durch 10 teilbar.', { area: 'Höhle', aspect: 1.15, size: 30 }),
  isbn_info: textDoc('Prüfsummen II: die ISBN-10', 'Ältere Bücher tragen eine zehnstellige ISBN. Multipliziere die ersten neun Ziffern mit 1, 2, 3, …, 9 und addiere. Der Rest der Summe bei Division durch 11 ist die Prüfziffer. Ist der Rest 10, schreibt man ein X.\n\nBeispiel  0-306-40615-?:\n1·0 + 2·3 + 3·0 + 4·6 + 5·4 + 6·0 + 7·6 + 8·1 + 9·5 = 145\n145 = 13·11 + 2  →  Prüfziffer 2', { area: 'Höhle', aspect: 1.0, size: 31 }),
  treasure_msg: textDoc('Geschafft!', 'Der sagenumwobene Schatz liegt tatsächlich vor dir!\n\nJedes Schloss auf dem Weg hierher hast du aufgemacht, weil du das Verfahren dahinter verstanden hast. Genau so arbeiten Leute, die Codes entwerfen, und auch die, die sie brechen.\n\nSieh dir den Hort in Ruhe an. Draußen wird es gleich hell.', { area: 'Höhle', aspect: 0.95, size: 33 }),
};

function chalkGrid(n) {
  return {
    title: 'Kreidezeichnung an der Wand', aspect: 1, area: 'Burghof', transparent: true, chalk: true,
    draw(ctx, W, H) { ctx.clearRect(0, 0, W, H); ctx.shadowColor = 'rgba(255,255,255,0.4)'; ctx.shadowBlur = 6; pigGrid(ctx, n, W * 0.1, H * 0.1, W * 0.8, 'rgba(245,245,235,0.92)', `bold 120px ${F.hand}`); },
  };
}
let FRAGSATZ = '';
function fragDoc(emblem, name, num, line) {
  return {
    title: `Teil-Fragment: ${name}`, aspect: 0.85, area: 'Fragmente',
    draw(ctx, W, H) {
      parchment(ctx, W, H, num.length * 13); title(ctx, W, line, 80, 40);
      const c = document.createElement('canvas'); c.width = 300; c.height = 340; drawShield(c.getContext('2d'), 300, 340, emblem, true); ctx.drawImage(c, 80, 160, 300, 340);
      ctx.fillStyle = '#3b220d'; ctx.font = `600 40px ${F.title}`; ctx.fillText(name, 430, 260); ctx.font = `30px ${F.body}`; ctx.fillText('Teil-Fragment:', 430, 330);
      ctx.font = `bold 110px ${F.mono}`; ctx.fillStyle = '#7a1a0a'; ctx.fillText(num, 430, 450);
      ctx.font = `italic 28px ${F.body}`; ctx.fillStyle = '#3b220d'; wrap(ctx, 'Dein Notizbuch merkt sich die Zahl. ' + FRAGSATZ, 80, 590, W - 160, 36);
    },
  };
}

// -------------------------------------------------------- Quiz (Geist) ---
// m: Modul der Gruft, aus dem die Frage stammt. quizFuer() wählt daraus immer genau vier.
const K = ['Berts öffentlicher Schlüssel', 'Berts privater Schlüssel', 'Annas öffentlicher Schlüssel', 'Annas privater Schlüssel'];
const FRAGEN = {
  verteilt: { m: 1, q: 'Jeder soll Bert geheime Post schicken können. Was verteilt er dafür?', a: ['Seinen öffentlichen Schlüssel', 'Seinen privaten Schlüssel', 'Beide Schlüssel zusammen', 'Einen gemeinsamen Schlüssel für alle'], ok: 0,
    why: ['Damit kann jeder für Bert verschließen, aber niemand außer Bert öffnen.', 'Dann könnte jeder Berts Post lesen. Den privaten Schlüssel gibt er nie heraus.', 'Sobald der private Schlüssel dabei ist, kann jeder mitlesen.', 'Dann könnte jeder, der den Schlüssel hat, auch die Post aller anderen lesen.'] },
  lesen: { m: 1, q: 'Anna verschlüsselt mit Berts öffentlichem Schlüssel. Wer kann das lesen?', a: ['Nur Bert', 'Anna und Bert', 'Jeder, der Berts öffentlichen Schlüssel hat', 'Nur Anna'], ok: 0,
    why: ['Nur Berts privater Schlüssel öffnet sie, und den hat nur Bert.', 'Auch Anna nicht: Zum Öffnen braucht man Berts privaten Schlüssel. Sie kennt aber ihren eigenen Text.', 'Der öffentliche Schlüssel verschließt nur. Öffnen kann er nicht, was er selbst verschlossen hat.', 'Anna hat verschlossen, aber zum Öffnen fehlt ihr Berts privater Schlüssel.'] },
  paare: { m: 1, q: 'Wie viele Schlüsselpaare brauchen zwanzig Boten, um geheim zu schreiben?', a: ['20', '190', '400', '10'], ok: 0,
    why: ['Eins für jeden. Mit gemeinsamen Schlüsseln wären es 20 · 19 : 2 = 190.', 'So viele gemeinsame Schlüssel bräuchte ein symmetrisches Verfahren. Hier hat jeder nur sein eigenes Paar.', 'Kein Bote braucht für jeden Partner ein neues Paar. Sein öffentlicher Schlüssel gilt für alle.', 'Ein Schlüsselpaar gehört einer Person, nicht zwei Personen gemeinsam.'] },
  hybrid: { m: 1, q: 'Warum verschlüsselt man nur den Schlüssel asymmetrisch, nicht die Fracht?', a: ['Asymmetrische Verfahren sind für große Datenmengen zu langsam', 'Symmetrische Verfahren brauchen gar keinen Schlüssel', 'Asymmetrische Verfahren sind unsicher', 'Dann muss niemand einen Schlüssel geheim halten'], ok: 0,
    why: ['Ein kurzer Schlüssel ist schnell verschlüsselt, vierzig Bücher sind es nicht. Das nennt man Hybridverfahren.', 'Doch, und beide Seiten brauchen denselben. Genau der reist asymmetrisch verschlüsselt mit.', 'Unsicher sind sie nicht, nur langsam. Deshalb schützt man damit bloß den kurzen Schlüssel.', 'Geheim bleiben müssen der gemeinsame Schlüssel und Berts privater Schlüssel.'] },
  mitte: { m: 2, q: 'Wie heißt der Angriff mit einem untergeschobenen öffentlichen Schlüssel?', a: ['Brute-Force-Angriff', 'Häufigkeitsanalyse', 'Prüfsummenfehler', 'Angriff „Man-in-the-Middle“'], ok: 3,
    why: ['Brute-Force heißt, alle Schlüssel durchzuprobieren. Der Angreifer schiebt dabei keine eigenen Schlüssel unter.', 'Die Häufigkeitsanalyse zählt Zeichen im Geheimtext. Sie liest mit, verändert aber keine Nachricht.', 'Das wäre ein Versehen, kein Angriff.', 'Der Angreifer sitzt in der Mitte und gibt sich beiden Seiten als die jeweils andere aus, so wie Emil.'] },
  zertifikat: { m: 2, q: 'Was beweist Zeras Zertifikat für Berts Schlüssel?', a: ['Dass dieser öffentliche Schlüssel wirklich Bert gehört', 'Dass Bert immer die Wahrheit schreibt', 'Dass niemand die Nachricht abfangen kann', 'Dass Zera Berts privaten Schlüssel kennt'], ok: 0,
    why: ['Zera hat Namen und Schlüssel zusammen gesiegelt. Einen Schlüssel von Emil erkennt man so am falschen Namen.', 'Über den Inhalt von Briefen sagt ein Zertifikat nichts.', 'Abfangen geht weiter. Emil kann nur nichts mehr damit anfangen.', 'Den privaten Schlüssel zeigt Bert niemandem, auch Zera nicht.'] },
  nicht: { m: 3, q: 'Was sichert Berts gültige Signatur unter einer Nachricht NICHT?', a: ['Authentizität (sie ist wirklich von Bert)', 'Verbindlichkeit (Bert kann sie nicht abstreiten)', 'Vertraulichkeit (kein anderer kann sie lesen)', 'Integrität (kein Wort wurde verändert)'], ok: 2,
    why: ['Doch, die ist gesichert: Die Signatur passt nur zu Berts öffentlichem Schlüssel. Also kam die Nachricht von Bert.', 'Doch, die ist gesichert: Nur Bert besitzt seinen privaten Schlüssel. Er kann nicht abstreiten, signiert zu haben.', 'Eine Signatur versteckt nichts. Wer die Nachricht abfängt, kann sie lesen.', 'Doch, die ist gesichert: Wäre auch nur ein Wort verändert, passte die Signatur nicht mehr zur Nachricht.'] },
  siegel: { m: 3, q: 'Anna soll sicher sein, dass der Brief von Bert ist. Womit siegelt er?', a: K, ok: 1,
    why: ['Den öffentlichen Schlüssel hat jeder, auch Emil. Er taugt nur zum Prüfen.', 'Nur Bert besitzt ihn. Darum gilt sein Siegel als Unterschrift, und jeder kann es mit Berts öffentlichem Schlüssel prüfen.', 'Annas öffentlichen Schlüssel hat jeder. Damit lässt sich keine Herkunft beweisen.', 'Den privaten Schlüssel von Anna besitzt Bert gar nicht.'] },
};
export const QUIZ = [];
export function quizFuer(mods) { const f = mods.includes(3) ? ['lesen', 'mitte', 'nicht', 'siegel'] : mods.includes(2) ? ['verteilt', 'lesen', 'mitte', 'zertifikat'] : ['verteilt', 'lesen', 'paare', 'hybrid']; return f.map(k => FRAGEN[k]); }
QUIZ.push(...quizFuer([1, 2, 3]));

// ------------------------------------------- Zettel und Module der Auswahl ---
// Zu welchem Modul gehört ein Zettel? 'c1' = Kapitel und Modul, '@chestB' = nur, wenn dieses Schloss heute gelöst wird,
// '%eule' = nur mit diesem Wappen. Zettel aus src/inhalt bringen ihr Feld modul selbst mit. Ohne Eintrag: immer da.
export const ZETTEL = {
  caesar_sign: 's1', caesar_stein: 's1', shaft_scroll: 's3',
  pig_info: 's3', pig_g1: 's3', pig_g2: 's3', pig_g3: 's3', pig_g4: 's3', freq_info: 's2', perm_info: 's2', subst_sign: 's2', owl_frag: '%eule',
  dez_info: 'c1', deep_book: 'c1', d2b_info: 'c1', b2d_info: 'c1', hex_info: 'c2', d2h_info: 'c2', bh_info: 'c2', delta_val: 'c6', nabla_val: 'c6', rgb_info: 'c3', tribar_frag: '%tribar',
  gruft_story: 'a1', keys_info: 'a1', cert_info: 'a2', sig_info: 'a3', hash_info: 'a3', moon_frag: '%mond',
  binary_board: '@chestA', bottle: '@chestB', ascii_table: 'c2 @chestB', ean_info: 'c5 @treasure', isbn_info: 'c5 @treasure', treasure_msg: '@h1' };
export const RELATED = {}; // Zettel je Rätsel, die Einträge trägt main.js aus src/inhalt ein
// → true, wenn der Zettel heute dazugehört. B: Spielplan aus chapters.js
export function zettelDran(id, B) {
  if (DOCS[id]?.nur && !B.locks.includes(DOCS[id].nur)) return false;
  const e = [].concat(DOCS[id]?.modul || ZETTEL[id] || []).join(' ').split(' ').filter(Boolean); if (!e.length) return true;
  return e.some(x => (x[0] === '%' ? B.wappen.includes(x.slice(1)) : x[0] === '@' ? (x === '@h1' ? !!B.w.f : B.locks.includes(x.slice(1))) : B.kap.some(k => k[0] === x[0] && B.w[k].includes(+x[1]))));
}
// Lernblätter (lern: true) hängen nur, solange ihr Kapitel neu gelernt wird (B.neue). Wird es geübt oder ist sein Wappen geschenkt, stehen sie im Notizbuch, sobald ihre Station dran ist
// nachschlagen: true hängt nie, sondern kommt ins Notizbuch, sobald seine Station (NACH_STATION) gelöst ist. Beides stellt E.doc zwar auf, aber unsichtbar (main.js, raeumeAuf)
for (const id of ['ean_info', 'isbn_info']) DOCS[id].lern = true; for (const id of ['dez_info', 'rgb_info', 'b2d_info', 'd2b_info', 'hex_info', 'd2h_info', 'bh_info']) DOCS[id].nachschlagen = true; // an ihrer Stelle hängen lern_dual, lern_hex und lern_rgb
export const nurNachschlagen = (id, B) => { if (DOCS[id]?.nachschlagen) return true; if (!DOCS[id]?.lern) return false; const m = zettelModul(id), k = m && B.kap.find(x => x[0] === m[0]); return !!k && !B.neue.has(k); };
const NACH_STATION = { bahn_notiz: 'ivy', keys_info: 'ivy', mitm_notiz: 'mitm', cert_info: 'cert', hash_info: 'altar', sig_info: 'sig', dez_info: 'iron', d2b_info: 'iron', b2d_info: 'iron', hex_info: 'tz', d2h_info: 'tz', bh_info: 'tz', rgb_info: 'rgb' };
// → true, wenn so ein Blatt schon im Notizbuch liegt. Vorher nicht: Niemand soll dort etwas finden, das er noch nie gesehen hat. offen(id): Schloss gelöst oder heute frei
export function imRegal(id, B, offen) {
  if (!nurNachschlagen(id, B)) return false; const da = s => s.done.every(offen), dran = s => da(s) || (s.nach || []).every(offen), nennt = s => s.done.some(d => (RELATED[d] || []).includes(id));
  if (DOCS[id].nachschlagen) return B.steps.some(s => (s.done.includes(NACH_STATION[id]) ? da(s) : s.kapitel === 'finale' && nennt(s) && dran(s)));
  const L = B.steps.filter(s => s.lern === id || s.blatt === id || (s.phasen || []).some(p => p.lern === id) || nennt(s)), m = zettelModul(id); return (L.length ? L : B.steps.filter(s => m && B.kap.find(k => k[0] === m[0]) === s.kapitel && s.m === +m[1])).some(dran);
}
export const zettelModul = id => ([].concat(DOCS[id]?.modul || ZETTEL[id] || []).join(' ').split(' ').find(x => /^[csa]\d$/.test(x)) || null);
// Ausschnitte für angeheftete Zettel in „klein“: [x, y, Breite, Höhe] als Anteil am Blatt. So bleibt das Wichtige lesbar.
export const PIN = {
  ascii_table: [0.1, 0.17, 0.66, 0.74], b2d_info: [0.06, 0.45, 0.7, 0.22], d2b_info: [0.07, 0.44, 0.62, 0.32], bh_info: [0.06, 0.18, 0.9, 0.49], d2h_info: [0.06, 0.2, 0.86, 0.48], hex_info: [0.06, 0.21, 0.9, 0.25], rgb_info: [0.06, 0.4, 0.9, 0.49], 
  caesar_sign: [0.15, 0.3, 0.72, 0.46], freq_info: [0.05, 0.33, 0.92, 0.5], perm_info: [0.06, 0.65, 0.9, 0.23], pig_info: [0.03, 0.31, 0.94, 0.25], subst_sign: [0.03, 0.06, 0.96, 0.67], 
  keys_info: [0.06, 0.16, 0.92, 0.55], cert_info: [0.06, 0.68, 0.9, 0.23], sig_info: [0.06, 0.15, 0.9, 0.33], hash_info: [0.06, 0.15, 0.9, 0.25], ean_info: [0.06, 0.15, 0.9, 0.39], isbn_info: [0.06, 0.16, 0.9, 0.38],
  owl_frag: [0.07, 0.17, 0.66, 0.42], tribar_frag: [0.07, 0.17, 0.66, 0.42], moon_frag: [0.07, 0.17, 0.66, 0.42], binary_board: [0.05, 0.18, 0.76, 0.6], bottle: [0.04, 0.38, 0.78, 0.25] };
for (const [id, p] of Object.entries(PIN)) if (DOCS[id]) DOCS[id].pin = p;

// Texte, die von der Auswahl abhängen. Vor dem Bau der Welt aufrufen.
export function einrichten(B) {
  const n = B.kap.length, orte = { cod: 'den alten BURGTURM (Norden)', sym: 'den BURGHOF (Westen)', asy: 'die GRUFT (Osten)' }, reihe = B.spiel.map(k => orte[k]), und = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l.at(-1) : l[0]);
  const auftrag = reihe.length ? `Heute geht es in ${und(reihe)}. ${reihe.length === 1 ? 'Dort wartet' : 'In jedem Bereich wartet'} ein Wappen auf dich.` : `${n === 1 ? 'Dein Wappen hast' : 'Deine Wappen hast'} du schon. Heute geht es in die Höhle.`;
  const ziel = B.w.f ? `Mit ${n === 1 ? 'dem Wappen' : n === 2 ? 'beiden Wappen' : 'allen drei Wappen'} öffnest du ${n === 1 ? 'das Portal' : 'die Portale'} der HÖHLE IM BURGFELSEN (Weg links vor dem Burgtor). Dort soll der Schatz liegen.` : `${n === 1 ? 'Hast du das Wappen' : `Hast du ${n === 2 ? 'beide' : 'alle drei'} Wappen`}, ist deine Nacht in der Burg geschafft.`;
  DOCS.intro = textDoc('Brief am Tor', `In dieser Burg ist jedes Schloss mit einem Code gesichert.\n\n${auftrag}\n\n${ziel}\n\nOben links steht immer, was als Nächstes zu tun ist. Leg dir Papier und Stift bereit.`, { area: 'Vorburg', aspect: 1.05, size: 31 });
  DOCS.cave_sign = textDoc('Höhle im Burgfelsen', B.w.f ? (n === 1 ? 'Drei magische Bögen schützen die Höhle. Zwei stehen offen. Einer wartet noch auf sein Wappen.\n\nHast du es? Dann nichts wie hinein.' : `Drei magische Bögen schützen die Höhle. ${n === 2 ? 'Einer steht offen, zwei warten' : 'Alle drei warten'} auf ihr Wappen.\n\nHast du ${n === 2 ? 'beide' : 'alle drei'}? Dann nichts wie hinein. Du bist nur noch wenige Schritte vom Schatz entfernt.`) : 'Drei magische Bögen schützen die Höhle.\n\nHeute bleiben sie zu. Der Schatz kann warten.', { area: 'Höhle', aspect: 0.85, size: 34 });
  FRAGSATZ = B.w.f ? (n === 1 ? 'Damit öffnest du das Portal der Höhle im Burgfelsen.' : `Mit ${n === 2 ? 'beiden' : 'allen drei'} Fragmenten öffnest du die Portale der Höhle im Burgfelsen.`) : 'In einer späteren Stunde öffnet es ein Portal der Höhle im Burgfelsen.';
  QUIZ.splice(0, QUIZ.length, ...quizFuer(B.w.asy)); for (const d of Object.values(DOCS)) if (d) { delete d._url; delete d._tex; }
}
