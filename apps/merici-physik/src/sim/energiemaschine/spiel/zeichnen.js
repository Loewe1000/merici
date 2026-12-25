import {zeichneFederMechanik} from './federzeichnung.js';
import {LAMPEN_GELENK} from './geometrie.js';
import {FLUSS_FARBE,zeichneFluss} from './fluss.js';
// Flache Neon-Vektorgrafik für die Bühne. Alle Geräte werden um ihren Mittelpunkt gezeichnet.
// g: Gerätezustand { typ, x, y, aktiv, seit, winkel, spann, schwung, wackel, fest }
import { ENERGIE, GERAETE, BUEHNE } from './daten.js';
import {glockenAusklang} from './glocke.js';

const TAU = Math.PI * 2;
export const FARBE = {
  wand: '#0b1530', linie: 'rgba(120,160,255,0.10)', rahmen: '#8fb4ff', dunkel: '#101c3c',
  metall: '#2a3a66', hell: '#c9d6ff', text: '#e8eeff', aus: '#3a4a7a',
};

export function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

/** Neon-Strich: breiter, durchscheinender Schein plus feine Linie. */
export function neon(ctx, farbe, lw = 3, glow = 1) {
  ctx.save();
  ctx.strokeStyle = farbe; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (glow > 0) {
    ctx.globalAlpha = 0.18 * glow; ctx.lineWidth = lw + 12; ctx.stroke();
    ctx.globalAlpha = 0.45 * glow; ctx.lineWidth = lw + 4; ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.lineWidth = lw; ctx.stroke();
  ctx.restore();
}

function puls(t, f = 1.5) { return 0.5 + 0.5 * Math.sin(t * TAU * f); }

// ───────────────────────── Rückwand und Boden ─────────────────────────
export function zeichneWand(ctx,t,sicht={x0:0,y0:0,x1:BUEHNE.w,y1:BUEHNE.h}) {
  const {h,raster}=BUEHNE,{x0,y0,x1,y1}=sicht,obenEnde=y1;
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0d1a3d');g.addColorStop(1,'#070e24');
  ctx.fillStyle=g;ctx.fillRect(x0,y0,x1-x0,y1-y0);
  const netz=(abstand,farbe)=>{
    if(y0>=obenEnde)return;ctx.strokeStyle=farbe;ctx.lineWidth=1;ctx.beginPath();
    for(let x=Math.ceil(x0/abstand)*abstand;x<=x1;x+=abstand){ctx.moveTo(x,y0);ctx.lineTo(x,obenEnde);}
    for(let y=Math.ceil(y0/abstand)*abstand;y<=obenEnde;y+=abstand){ctx.moveTo(x0,y);ctx.lineTo(x1,y);}ctx.stroke();
  };
  netz(raster,FARBE.linie);netz(raster*5,'rgba(120,160,255,0.18)');
}

// ───────────────────────── Geräte ─────────────────────────
function koerper(ctx, x, y, w, h, r, farbe, aktiv, glow) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = FARBE.dunkel; ctx.fill();
  neon(ctx, aktiv ? farbe : FARBE.rahmen, 3, aktiv ? glow : 0);
}

function blitz(ctx, x, y, s, farbe) {
  ctx.beginPath();
  ctx.moveTo(x + 2 * s, y - 10 * s); ctx.lineTo(x - 5 * s, y + 1 * s); ctx.lineTo(x, y + 1 * s);
  ctx.lineTo(x - 2 * s, y + 10 * s); ctx.lineTo(x + 5 * s, y - 1 * s); ctx.lineTo(x, y - 1 * s); ctx.closePath();
  ctx.fillStyle = farbe; ctx.fill();
}

function schloss(ctx, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = 0.55;
  rr(ctx, -6, -3, 12, 10, 2); ctx.fillStyle = FARBE.hell; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -4, 4, Math.PI, 0); ctx.strokeStyle = FARBE.hell; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

const Z = {};

Z.batterie = (ctx, g, t) => {
  const f = ENERGIE.elektrisch.farbe;
  koerper(ctx, -32, -46, 64, 92, 10, f, g.aktiv, 0.6 + 0.4 * puls(t));
  // Füllstand
  ctx.fillStyle = g.aktiv ? 'rgba(255,224,102,0.35)' : 'rgba(143,180,255,0.18)';
  rr(ctx, -24, -20, 48, 58, 6); ctx.fill();
  blitz(ctx, 0, 0, 2.2, g.aktiv ? f : FARBE.hell);
  // Anschluss
};

function rad(ctx, r, n, winkel, farbe, aktiv, t, schaufel = true) {
  ctx.save(); ctx.rotate(winkel);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = FARBE.dunkel; ctx.fill();
  neon(ctx, aktiv ? farbe : FARBE.rahmen, 3, aktiv ? 0.8 : 0);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    if (schaufel) { ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); ctx.quadraticCurveTo(Math.cos(a + 0.5) * r * 0.6, Math.sin(a + 0.5) * r * 0.6, Math.cos(a + 0.25) * (r - 4), Math.sin(a + 0.25) * (r - 4)); }
    else { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4)); }
  }
  ctx.strokeStyle = aktiv ? farbe : FARBE.hell; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fillStyle = FARBE.metall; ctx.fill(); ctx.strokeStyle = aktiv ? farbe : FARBE.hell; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

Z.luft = (ctx) => {
  ctx.strokeStyle = ENERGIE.bewegung.farbe; ctx.lineWidth = 3;
  for (const x of [-20, 0, 20]) {
    ctx.beginPath(); ctx.moveTo(x, 37); ctx.bezierCurveTo(x-18, 12, x+18, -12, x, -35);
    ctx.moveTo(x-7, -25); ctx.lineTo(x, -35); ctx.lineTo(x+7, -25); ctx.stroke();
  }
};

// Drei geschwungene Wege der aufsteigenden Luft.
export function aufwindPfade(a,b){return [-1,0,1].map(i=>Array.from({length:25},(_,j)=>{const u=j/24;return [a[0]+i*15+Math.sin(u*Math.PI*2)*8,a[1]+(b[1]-a[1])*u];}));}
export function zeichneAufwind(ctx,a,b,t,werkstatt,energie=1){for(const ps of aufwindPfade(a,b))zeichneFluss(ctx,ps,t,2.5,energie);}

Z.generator = (ctx, g, t) => {
  const f = ENERGIE.elektrisch.farbe;
  koerper(ctx, -50, -36, 102, 72, 16, f, g.aktiv, 0.5 + 0.5 * puls(t, 2));
  // Riemenscheibe vorn auf der Welle (Achse zeigt zum Betrachter)
  ctx.save(); ctx.translate(-22, 0); rad(ctx, 14, 4, g.winkel, ENERGIE.bewegung.farbe, g.aktiv, t, false); ctx.restore();
  blitz(ctx, 24, 0, 2.2, g.aktiv ? f : FARBE.hell);
  if (g.aktiv) { // Funken
    ctx.strokeStyle = f; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const a = t * 9 + i * 2.1; const x = 24 + Math.cos(a) * 14, y = Math.sin(a * 1.3) * 14; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a * 2) * 6, y + Math.sin(a * 2) * 6); ctx.stroke(); }
  }
};

Z.motor = (ctx, g, t) => {
  const f = ENERGIE.bewegung.farbe;
  koerper(ctx, -46, -32, 92, 64, 12, f, g.aktiv, 0.6 + 0.4 * puls(t, 2));
  // Kühlrippen links, Riemenscheibe vorn rechts auf der Welle
  ctx.strokeStyle = g.aktiv ? f : FARBE.rahmen; ctx.lineWidth = 2; ctx.beginPath();
  for (let x = -34; x <= 4; x += 9) { ctx.moveTo(x, -24); ctx.lineTo(x, 24); }
  ctx.stroke();
  ctx.save(); ctx.translate(24, 0); rad(ctx, 12, 4, g.winkel, f, g.aktiv, t, false); ctx.restore();
  // Stromanschluss links
};

Z.lampe = (ctx, g, t) => {
  const f = ENERGIE.strahlung.farbe;
  rr(ctx, -24, 47, 48, 7, 2);ctx.fillStyle=FARBE.metall;ctx.fill();ctx.strokeStyle=FARBE.rahmen;ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,47);ctx.lineTo(...LAMPEN_GELENK);ctx.lineWidth=4;ctx.stroke();
  ctx.save();const [px,py]=LAMPEN_GELENK;ctx.translate(g.spiegel?-px:px,py);ctx.rotate(g.drehung||0);ctx.scale(g.spiegel?-1:1,1);ctx.translate(-px,-py);
  ctx.beginPath();ctx.moveTo(-19,-41);ctx.lineTo(26,-51);ctx.lineTo(26,-9);ctx.lineTo(-19,-19);ctx.closePath();
  ctx.fillStyle=g.aktiv?'#f1ca58':FARBE.dunkel;ctx.fill();neon(ctx,g.aktiv?f:FARBE.rahmen,3,g.aktiv?.7:0);
  ctx.beginPath();ctx.arc(...LAMPEN_GELENK,7,0,TAU);ctx.fillStyle=FARBE.metall;ctx.fill();ctx.stroke();ctx.restore();
};

Z.solarzelle = (ctx, g, t) => {
  const f = ENERGIE.elektrisch.farbe;
  rr(ctx, -20, 40, 40, 10, 3); ctx.fillStyle = FARBE.metall; ctx.fill(); ctx.strokeStyle = FARBE.rahmen; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(0, 0); ctx.strokeStyle = FARBE.rahmen; ctx.lineWidth = 4; ctx.stroke();
  ctx.save(); ctx.translate(-1.5, -13);
  rr(ctx, -39.5, -31, 79, 62, 6); ctx.fillStyle = g.aktiv ? '#20356e' : '#182a58'; ctx.fill();
  neon(ctx, g.aktiv ? ENERGIE.strahlung.farbe : FARBE.rahmen, 3, g.aktiv ? 0.8 : 0);
  ctx.strokeStyle = g.aktiv ? 'rgba(255,224,102,0.7)' : 'rgba(143,180,255,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let x = -20; x < 39; x += 20) { ctx.moveTo(x, -30); ctx.lineTo(x, 30); }
  for (let y = -10; y < 30; y += 20) { ctx.moveTo(-39, y); ctx.lineTo(39, y); }
  ctx.stroke(); ctx.restore();
};

Z.feder = (ctx, g, t) => {
  const f = ENERGIE.spann.farbe;
  const spann = g.spann ?? 0; // 0 = entspannt, 1 = ganz gespannt
  rr(ctx, -62, 17, 148, 8, 3); ctx.fillStyle = FARBE.metall; ctx.fill(); ctx.strokeStyle = FARBE.rahmen; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(59,17); ctx.lineTo(59,3); ctx.moveTo(54,3); ctx.lineTo(86,3); ctx.stroke();
  // Kurbelblock links, Riemenscheibe vorn darauf
  rr(ctx, -62, -18, 24, 36, 4); ctx.fillStyle = FARBE.metall; ctx.fill(); ctx.strokeStyle = FARBE.rahmen; ctx.lineWidth = 2; ctx.stroke();
  zeichneFederMechanik(ctx,g,{draht:spann>.05||g.aktiv?f:FARBE.rahmen,seil:'#d9ae79',schieber:FARBE.metall});
  ctx.save(); ctx.translate(-50, 0); rad(ctx, 12, 4, g.winkel, ENERGIE.bewegung.farbe, g.aktiv, t, false); ctx.restore();
};

Z.glocke = (ctx, g, t) => {
  const f = ENERGIE.schall.farbe;
  // Galgen
  ctx.beginPath(); ctx.moveTo(-40, 110); ctx.lineTo(-40, -110); ctx.lineTo(40, -110); ctx.lineTo(40, 110);
  ctx.strokeStyle = FARBE.rahmen; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
  rr(ctx, -52, 106, 104, 8, 3); ctx.fillStyle = FARBE.metall; ctx.fill();
  // Glocke, schwingt um den Aufhängepunkt
  ctx.save(); ctx.translate(0, -104); ctx.rotate(g.schwung ?? 0);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 40); ctx.strokeStyle = FARBE.hell; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, 40); ctx.quadraticCurveTo(-30, 40, -34, 96); ctx.lineTo(34, 96); ctx.quadraticCurveTo(30, 40, 6, 40); ctx.closePath();
  ctx.fillStyle = g.aktiv ? '#3a2350' : FARBE.dunkel; ctx.fill();
  neon(ctx, g.aktiv ? f : FARBE.rahmen, 3, g.aktiv ? 1 : 0);
  ctx.beginPath(); ctx.arc(0, 100, 7, 0, TAU); ctx.fillStyle = FARBE.hell; ctx.fill();
  ctx.restore();
  if (g.aktiv) { // Schallringe
    const s = ((t - g.seit) % 0.8) / 0.8;
    for (let i = 0; i < 3; i++) { const p = (s + i / 3) % 1; ctx.beginPath(); ctx.arc(0, -30, 40 + p * 70, -0.9, 0.9); ctx.strokeStyle = f; ctx.globalAlpha = (1 - p)*glockenAusklang(g,t); ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.arc(0, -30, 40 + p * 70, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
};

Z.pumpe = (ctx, g, t) => {
  const f = ENERGIE.hoehe.farbe;
  rr(ctx, -40, 34, 80, 10, 3); ctx.fillStyle = FARBE.metall; ctx.fill(); ctx.strokeStyle = FARBE.rahmen; ctx.lineWidth = 2; ctx.stroke();
  // Rohr nach oben
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -52); ctx.strokeStyle = FARBE.metall; ctx.lineWidth = 14; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -52); neon(ctx, g.aktiv ? f : FARBE.rahmen, 2, 0);
  rr(ctx, -12, -58, 24, 8, 3); ctx.fillStyle = FARBE.metall; ctx.fill(); ctx.strokeStyle = FARBE.rahmen; ctx.lineWidth = 2; ctx.stroke();
  // Schneckengehäuse
  ctx.beginPath(); ctx.arc(0, 4, 30, 0, TAU); ctx.fillStyle = FARBE.dunkel; ctx.fill();
  neon(ctx, g.aktiv ? f : FARBE.rahmen, 3, g.aktiv ? 0.8 : 0);
  ctx.save(); ctx.translate(0, 4); rad(ctx, 12, 4, g.winkel, ENERGIE.bewegung.farbe, g.aktiv, t, false); ctx.restore();
};

Z.wasserrad = (ctx, g, t) => {
  const f = ENERGIE.bewegung.farbe;
  rr(ctx, -10, 44, 20, 8, 3); ctx.fillStyle = FARBE.metall; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-30, 52); ctx.lineTo(0, 0); ctx.lineTo(30, 52); ctx.strokeStyle = FARBE.rahmen; ctx.lineWidth = 3; ctx.stroke();
  rad(ctx, 44, 8, g.winkel, g.aktiv ? f : FARBE.rahmen, g.aktiv, t, false);
  // Schaufeln außen
  ctx.save(); ctx.rotate(g.winkel);
  ctx.strokeStyle = g.aktiv ? f : FARBE.hell; ctx.lineWidth = 3; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ctx.moveTo(Math.cos(a) * 44, Math.sin(a) * 44); ctx.lineTo(Math.cos(a + 0.35) * 32, Math.sin(a + 0.35) * 32); }
  ctx.stroke(); ctx.restore();
  rad(ctx, 14, 4, g.winkel, f, g.aktiv, t, false); // Riemenscheibe auf der Nabe
};


Z.kerze = (ctx, g, t) => {
  const f = ENERGIE.thermisch.farbe;
  // Halter
  rr(ctx, -30, 36, 60, 10, 4); ctx.fillStyle = FARBE.metall; ctx.fill(); ctx.strokeStyle = FARBE.rahmen; ctx.lineWidth = 2; ctx.stroke();
  rr(ctx, -16, 24, 32, 14, 3); ctx.fillStyle = FARBE.dunkel; ctx.fill(); ctx.strokeStyle = FARBE.rahmen; ctx.stroke();
  // Kerze
  rr(ctx, -12, -34, 24, 60, 4); ctx.fillStyle = '#1b2a55'; ctx.fill(); neon(ctx, g.aktiv ? '#ffd9a0' : FARBE.rahmen, 2.5, 0);
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, -42); ctx.strokeStyle = FARBE.hell; ctx.lineWidth = 2; ctx.stroke();
  if (g.aktiv) { // Flamme
    const w = 1 + 0.15 * Math.sin(t * 23), h = 1 + 0.2 * Math.sin(t * 17 + 1);
    ctx.save(); ctx.translate(0, -44); ctx.scale(w, h);
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(10, -6, 0, 6); ctx.quadraticCurveTo(-10, -6, 0, -22); ctx.closePath();
    ctx.fillStyle = ENERGIE.strahlung.farbe; ctx.globalAlpha = 0.9; ctx.fill(); neon(ctx, f, 2, 1);
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(4, -4, 0, 3); ctx.quadraticCurveTo(-4, -4, 0, -12); ctx.fillStyle = '#fff6d0'; ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1;
  }
};

Z.ventilator = (ctx, g, t) => {
  const f = ENERGIE.bewegung.farbe;
  rr(ctx, -30, 52, 60, 10, 3); ctx.fillStyle = FARBE.metall; ctx.fill(); ctx.strokeStyle = FARBE.rahmen; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(0, 22); ctx.strokeStyle = FARBE.rahmen; ctx.lineWidth = 5; ctx.stroke();
  ctx.save();ctx.translate(0,-22);ctx.rotate(g.drehung||0);ctx.scale(g.spiegel?-1:1,1);ctx.translate(0,22);
  // Käfig
  ctx.beginPath(); ctx.arc(0, -20, 40, 0, TAU); ctx.fillStyle = FARBE.dunkel; ctx.fill(); neon(ctx, g.aktiv ? f : FARBE.rahmen, 2.5, g.aktiv ? 0.5 : 0);
  ctx.strokeStyle = 'rgba(143,180,255,0.5)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let r = 10; r < 40; r += 10) ctx.arc(0, -20, r, 0, TAU); ctx.stroke();
  // Flügel
  ctx.save(); ctx.translate(0, -20); ctx.rotate(g.winkel * 1.6); ctx.fillStyle = g.aktiv ? f : FARBE.hell; ctx.globalAlpha = 0.85;
  for (let i = 0; i < 3; i++) { ctx.rotate(TAU / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(22, -14, 30, 6); ctx.quadraticCurveTo(14, 12, 0, 0); ctx.fill(); }
  ctx.restore(); ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(0, -20, 6, 0, TAU); ctx.fillStyle = FARBE.metall; ctx.fill(); ctx.strokeStyle = FARBE.hell; ctx.lineWidth = 2; ctx.stroke();ctx.restore();
};

Z.windrad = (ctx, g, t) => {
  const f = ENERGIE.bewegung.farbe;
  rr(ctx, -20, 50, 40, 8, 3); ctx.fillStyle = FARBE.metall; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 50); ctx.lineTo(0, -12); ctx.strokeStyle = FARBE.rahmen; ctx.lineWidth = 4; ctx.stroke();
  ctx.save(); ctx.translate(0, -12); ctx.rotate(g.winkel);
  const farben = ['#ff5c7a', '#ffe066', '#8cff6a', '#4dd8ff'];
  for (let i = 0; i < 4; i++) { ctx.rotate(TAU / 4); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(30, -30, 40, 0); ctx.quadraticCurveTo(24, 8, 0, 0); ctx.fillStyle = farben[i]; ctx.globalAlpha = g.aktiv ? 0.95 : 0.6; ctx.fill(); }
  ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fillStyle = FARBE.metall; ctx.fill(); ctx.strokeStyle = FARBE.hell; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.translate(0, -12); rad(ctx, 11, 4, g.winkel, f, g.aktiv, t, false); ctx.restore();
};

Z.lautsprecher = (ctx, g, t) => {
  const f = ENERGIE.schall.farbe;
  koerper(ctx, -34, -52, 68, 104, 10, f, g.aktiv, 0.7);
  const wumm = g.aktiv ? 1 + 0.08 * Math.sin(t * 40) : 1;
  ctx.beginPath(); ctx.arc(0, 14, 22 * wumm, 0, TAU); ctx.fillStyle = FARBE.wand; ctx.fill(); ctx.strokeStyle = g.aktiv ? f : FARBE.rahmen; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 14, 8, 0, TAU); ctx.strokeStyle = FARBE.hell; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -26, 10, 0, TAU); ctx.fillStyle = FARBE.wand; ctx.fill(); ctx.strokeStyle = g.aktiv ? f : FARBE.rahmen; ctx.lineWidth = 2; ctx.stroke();
  if (g.aktiv) { const s = ((t - g.seit) % 0.7) / 0.7; for (let i = 0; i < 3; i++) { const p = (s + i / 3) % 1; ctx.beginPath(); ctx.arc(34, 14, 20 + p * 60, -0.8, 0.8); ctx.strokeStyle = f; ctx.globalAlpha = (1 - p)*glockenAusklang(g,t); ctx.lineWidth = 3; ctx.stroke(); } ctx.globalAlpha = 1; }
};

/** Zeichnet ein Gerät an seiner Position (mit Wackeln bei Blockade und Schloss bei festen Teilen). */
export function zeichneGeraet(ctx, g, t) {
  ctx.save();
  let dx = 0, dy = 0;
  if (g.wackel && t < g.wackel) { const s = (g.wackel - t) * 6; dx = Math.sin(t * 60) * s; dy = Math.cos(t * 47) * s * 0.5; }
  ctx.translate(g.x + dx, g.y + dy);
  Z[g.typ](ctx, g, t);
  if (g.fest) { const [w, h] = GERAETE[g.typ].box; schloss(ctx, w / 2 - 6, -h / 2 + 8); }
  ctx.restore();
}

/** Geisterbild (Tipp) */
export function zeichneGeist(ctx, typ, x, y, t) {
  ctx.save(); ctx.globalAlpha = 0.25 + 0.15 * puls(t, 1); ctx.translate(x, y);
  Z[typ](ctx, { typ, x: 0, y: 0, aktiv: false, winkel: 0 }, t);
  ctx.restore();
}

/** Beschriftung unter dem Gerät */
export function zeichneName(ctx, g, farbe = 'rgba(232,238,255,0.85)', halo = null) {
  const [, h] = GERAETE[g.typ].box;
  ctx.save(); ctx.font = '600 15px system-ui, -apple-system, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  if (halo) { ctx.strokeStyle = halo; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeText(GERAETE[g.typ].name, g.x, g.y + h / 2 + 4); }
  ctx.fillStyle = farbe;
  ctx.fillText(GERAETE[g.typ].name, g.x, g.y + h / 2 + 4);
  ctx.restore();
}

/** Anschlusspunkte (kleine Kreise), nur während des Verschiebens. */
export function zeichneAnschluss(ctx, x, y, farbe) {
  ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fillStyle = FLUSS_FARBE; ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1;
}

export function zeichneLeitungsanschluss(ctx, anschluss, art, werkstatt) {
  const {p,n}=anschluss;
  ctx.save();ctx.translate(...p);ctx.rotate(Math.atan2(n[1],n[0]));
  ctx.strokeStyle=werkstatt?'#293a40':FARBE.rahmen;ctx.lineWidth=2;
  ctx.fillStyle=werkstatt?'#b9c4c6':FARBE.metall;

    ctx.beginPath();ctx.arc(0,0,5,0,TAU);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,2,0,TAU);ctx.fillStyle=FLUSS_FARBE;ctx.fill();
  ctx.restore();
}

// ───────────────────────── Übertragungswege ─────────────────────────
/** Die Verzögerung bleibt im Ablauf; die Anzeige verwendet vom Beginn an dieselben Striche. */
export function zeichneKabel(ctx,pfad,{fluss=false,puls=null,t=0,grund=FARBE.aus,energie=1}={}){
 ctx.save();ctx.beginPath();pfad.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=grund;ctx.lineWidth=5;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();ctx.restore();
 if(fluss||puls!==null)zeichneFluss(ctx,pfad,t,3,energie);
}

/** Riemen zwischen zwei Riemenscheiben (Mittelpunkte a, b mit Radien ra, rb): zwei Außentangenten. */
export function zeichneRiemen(ctx, a, ra, b, rb, { fluss = false, t = 0, grund = FARBE.aus, energie=1 } = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); if (d < 1) return;
  const th = Math.atan2(dy, dx), be = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d)));
  const strecken=[];ctx.beginPath();
  for (const s of [1, -1]) {
    const w = th + s * be;
    strecken.push([[a[0]+Math.cos(w)*ra,a[1]+Math.sin(w)*ra],[b[0]+Math.cos(w)*rb,b[1]+Math.sin(w)*rb]]);
    ctx.moveTo(a[0] + Math.cos(w) * ra, a[1] + Math.sin(w) * ra);
    ctx.lineTo(b[0] + Math.cos(w) * rb, b[1] + Math.sin(w) * rb);
  }
  ctx.strokeStyle = grund; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
  if(fluss)for(const p of strecken)zeichneFluss(ctx,p,t,3,energie);
}

/** Seil von der Winde zum Gewicht (Gewicht steigt mit hub). */
export function zeichneSeil(ctx, von, bis, { fluss = false,t=0,energie=1 } = {}) {
  ctx.beginPath(); ctx.moveTo(von[0], von[1]); ctx.lineTo(bis[0], bis[1]);
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
  if(fluss)zeichneFluss(ctx,[von,bis],t,3,energie);
}

/** Lichtstrahl von der Lampe nach rechts bis x1 (Anteil 0..1 = wächst). */
// Wandernde Luftteilchen entlang der Strecke: x in Strömungsrichtung, y quer dazu.
export function luftTeilchen(laenge,t,energie=1){
  const anzahl=Math.max(14,Math.min(70,Math.ceil(laenge/9*(.2+.8*Math.sqrt(energie))))),out=[];
  for(let i=0;i<anzahl;i++) {
    const u=((t*125/laenge+i*.61803398875)%1+1)%1,seed=Math.sin(i*127.1+17)*43758.5453,spur=(seed-Math.floor(seed))*2-1;
    out.push({i,x:u*laenge,y:spur*(10+u*15)+Math.sin(t*2+i)*3,alpha:Math.min(1,u/.07,(1-u)/.14)*(.45+(i%3)*.12)});
  }
  return out;
}
/** Luftströmung: wandernde Punkte und kurze Spuren statt eines Lichtstrahls. */
export function zeichneLuftstrom(ctx, von, bis, anteil=1, t=0, werkstatt=true, energie=1) {
  const dx=bis[0]-von[0],dy=bis[1]-von[1],laenge=Math.hypot(dx,dy);
  if(laenge<1||anteil<=0||energie<=0)return;
  ctx.save();ctx.translate(...von);ctx.rotate(Math.atan2(dy,dx));
  ctx.fillStyle=ctx.strokeStyle=FLUSS_FARBE;
  ctx.lineWidth=1.5;ctx.lineCap='round';
  for(const {x,y,alpha}of luftTeilchen(laenge,t,energie)) {
    if(x>anteil*laenge)continue;
    ctx.globalAlpha=alpha*.45;ctx.beginPath();ctx.moveTo(Math.max(0,x-8),y);ctx.lineTo(x,y);ctx.stroke();
    ctx.globalAlpha=alpha;ctx.lineWidth=2.5*(.2+.8*Math.sqrt(energie));ctx.beginPath();ctx.moveTo(x-6,y);ctx.lineTo(x+2,y);ctx.stroke();
  }
  ctx.restore();
}

/** Kugel */
export function zeichneKugel(ctx, k) {
  ctx.save();ctx.translate(k.x,k.y);
  ctx.beginPath(); ctx.arc(0,0,12,0,TAU); ctx.fillStyle='#1b2a55';ctx.fill();ctx.strokeStyle='#293e46';ctx.lineWidth=2;ctx.stroke();
  // Der farbige Glaseinschluss dreht mit der Kugel; der Lichtreflex bleibt oben.
  ctx.save();ctx.rotate(k.winkel||0);ctx.beginPath();ctx.arc(0,0,10,0,TAU);ctx.clip();
  ctx.beginPath();ctx.moveTo(-9,-10);ctx.bezierCurveTo(12,-5,-12,5,9,10);ctx.strokeStyle='#fff0b5';ctx.lineWidth=4;ctx.lineCap='round';ctx.stroke();
  ctx.restore();
  ctx.beginPath();ctx.arc(-4,-5,2,0,TAU);ctx.fillStyle='#fff';ctx.fill();ctx.restore();
}

// ───────────────────────── Partikel (Dampf, Wasser, verpuffende Energie) ─────────────────────────
export function zeichnePartikel(ctx, liste, t) {
  for (const p of liste) {
    const a = 1 - (t - p.seit) / p.dauer; if (a <= 0) continue;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU);
    ctx.fillStyle = p.farbe; ctx.globalAlpha = a * p.alpha; ctx.fill();
  }
  ctx.globalAlpha = 1;
}
