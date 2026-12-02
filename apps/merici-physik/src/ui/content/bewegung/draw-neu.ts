// Zeichnen der drei Szenen mit einmaligem Ablauf: Bogenschuss, Aufziehauto, Fahrrad. Gleicher Stil wie
// draw.ts (Punktgitter, Zollstock, Farben F, Plaketten); die Physik und alle Zeichenwerte kommen aus der Tabelle der Szene
// (src/content/physik/sims/neu.ts, sim.kanal("…")).
import { KONTEN } from "../../../content/physik/konten";
import { F, OPT, TAU, boden, hintergrund, lineal, rund, type Ctx } from "./draw";

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** Beschriftung, die auch verkleinert (Handy) lesbar bleibt: mindestens etwa 9 Pixel auf dem Bildschirm */
function etikett(ctx: Ctx, text: string, x: number, y: number, groesse = 17, ausrichtung: CanvasTextAlign = "center") {
  const pixel = Math.hypot(ctx.getTransform().a, ctx.getTransform().b) || 1;
  const px = Math.min(30, Math.max(groesse, 9.5 / pixel));
  ctx.save();
  ctx.font = `700 ${px}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = ausrichtung;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#efece3dd";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = F.linie;
  ctx.fillText(text, x, y);
  ctx.restore();
}
/** gestrichelte Hilfslinie in Höhe h (nur mit Zollstock, nicht im Standbild) */
function hilfslinien(ctx: Ctx, sim: any, hoehen: number[], x0: number, x1: number) {
  if (!(OPT.lineal && OPT.bahn)) return;
  const { my, k } = sim.ansicht;
  ctx.save();
  ctx.setLineDash([4, 8]);
  ctx.strokeStyle = "#b9b2a0";
  ctx.lineWidth = 2;
  for (const h of hoehen) {
    ctx.beginPath();
    ctx.moveTo(x0, my - h * k);
    ctx.lineTo(x1, my - h * k);
    ctx.stroke();
  }
  ctx.restore();
}
function gras(ctx: Ctx, sim: any, x0: number, x1: number) {
  const { my } = sim.ansicht;
  ctx.save();
  ctx.strokeStyle = "#5d9a5a";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let x = Math.ceil(x0 / 41) * 41; x < x1; x += 41) {
    const h = 9 + (x * 7 % 6);
    ctx.beginPath();
    ctx.moveTo(x, my + 1);
    ctx.lineTo(x - 4, my - h);
    ctx.moveTo(x, my + 1);
    ctx.lineTo(x + 5, my - h * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Bogenschuss

export function bogenSzene(ctx: Ctx, sim: any) {
  const { mx, my, k } = sim.ansicht;
  hintergrund(ctx, sim.ansicht);
  boden(ctx, my);
  gras(ctx, sim, OPT.x0, OPT.x1);
  lineal(ctx, mx - 4.4 * k, my, k, 10);
  hilfslinien(ctx, sim, [4, 8], mx - 4.4 * k + 36, mx + 1.6 * k);
  // Ständer: Pfosten und Arm halten den Bogen in Höhe der entspannten Sehne (2 Kästchen)
  ctx.fillStyle = F.holz;
  ctx.strokeStyle = F.linie;
  ctx.lineWidth = 3;
  rund(ctx, mx + 0.45 * k, my - 2.2 * k, 0.32 * k, 2.2 * k, 4);
  ctx.fill();
  ctx.stroke();
  rund(ctx, mx - 0.05 * k, my - 2.18 * k, 0.8 * k, 0.3 * k, 4);
  ctx.fill();
  ctx.stroke();
  rund(ctx, mx - 0.28 * k, my - 2.42 * k, 0.56 * k, 0.5 * k, 6);
  ctx.fillStyle = F.holzDunkel;
  ctx.fill();
  ctx.stroke();
}

export function bogenObjekt(ctx: Ctx, sim: any, alpha = 1) {
  const { mx, my, k } = sim.ansicht;
  const X = (x: number) => mx + x * k, Y = (y: number) => my - y * k;
  const y = sim.kanal("y"), phi = sim.kanal("phi"), dx = sim.kanal("dx"), s = sim.kanal("bogen"), hand = sim.kanal("hand");
  const gespannt = sim.t < sim.tAbschuss - 1e-9;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Hand mit Unterarm (lässt los und zieht sich zurück)
  if (hand > 0.01) {
    ctx.save();
    ctx.globalAlpha = alpha * hand;
    const hx = X(0), hy = Y(0.5);
    ctx.beginPath();
    ctx.moveTo(X(-2.1), Y(0.3));
    ctx.lineTo(hx - 0.25 * k, hy + 0.04 * k);
    ctx.lineWidth = 0.22 * k + 6;
    ctx.strokeStyle = F.linie;
    ctx.stroke();
    ctx.lineWidth = 0.22 * k;
    ctx.strokeStyle = F.haut;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(X(-2.1), Y(0.3));
    ctx.lineTo(X(-1.4), Y(0.39));
    ctx.lineWidth = 0.3 * k;
    ctx.strokeStyle = F.koralle;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx, hy, 0.19 * k, 0, TAU);
    ctx.fillStyle = F.haut;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = F.linie;
    ctx.stroke();
    ctx.restore();
  }
  // Wurfarme (biegen sich beim Spannen zur Hand hin) und Sehne
  const spitze = (sg: number) => ({ x: sg * (1.9 - 0.35 * s), y: 2.0 - 0.6 * s });
  for (const sg of [-1, 1]) {
    const t = spitze(sg);
    ctx.beginPath();
    ctx.moveTo(X(sg * 0.2), Y(2.0));
    ctx.quadraticCurveTo(X(sg * 1.1), Y(2.0 - 0.1 * s), X(t.x), Y(t.y));
    ctx.lineWidth = 11;
    ctx.strokeStyle = F.linie;
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = F.holz;
    ctx.stroke();
  }
  const nock = gespannt || sim.t < sim.tAbschuss + 0.2 ? { x: 0, y: Math.min(2.0, y - 1.0) } : null;
  ctx.beginPath();
  const l = spitze(-1), r = spitze(1);
  ctx.moveTo(X(l.x), Y(l.y));
  if (nock && s > 0.003) ctx.lineTo(X(nock.x), Y(nock.y));
  ctx.lineTo(X(r.x), Y(r.y));
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = F.linie;
  ctx.stroke();
  // Pfeil (Mitte bei (dx, y); phi = Drehung, 0 = Spitze oben)
  ctx.save();
  ctx.translate(X(dx), Y(y));
  ctx.rotate(phi);
  const L = k;
  ctx.beginPath();
  ctx.moveTo(0, 0.78 * L);
  ctx.lineTo(0, -0.8 * L);
  ctx.lineWidth = 8;
  ctx.strokeStyle = F.linie;
  ctx.stroke();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = "#c98b4f";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -1.0 * L);
  ctx.lineTo(-0.12 * L, -0.74 * L);
  ctx.lineTo(0.12 * L, -0.74 * L);
  ctx.closePath();
  ctx.fillStyle = F.stahl;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = F.linie;
  ctx.stroke();
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0.5 * L);
    ctx.lineTo(sg * 0.2 * L, 0.78 * L);
    ctx.lineTo(sg * 0.2 * L, 1.0 * L);
    ctx.lineTo(0, 0.86 * L);
    ctx.closePath();
    ctx.fillStyle = sg < 0 ? F.koralle : F.weiss;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = F.linie;
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Aufziehauto

export function aufziehautoSzene(ctx: Ctx, sim: any) {
  const { mx, my, k } = sim.ansicht;
  hintergrund(ctx, sim.ansicht);
  boden(ctx, my);
  gras(ctx, sim, OPT.x0, OPT.x1);
  // Startlinie
  ctx.save();
  ctx.strokeStyle = F.linie;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(mx - 1.9 * k, my + 4);
  ctx.lineTo(mx - 1.9 * k, my - 0.9 * k);
  ctx.stroke();
  ctx.restore();
}

export function aufziehautoObjekt(ctx: Ctx, sim: any, alpha = 1) {
  const { mx, my, k } = sim.ansicht;
  const x = sim.kanal("x"), rad = sim.kanal("rad"), schluessel = sim.kanal("schluessel");
  const S = sim.kanal("S"), B = sim.kanal("B");
  const U = (u: number) => u * k;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(mx + x * k, my);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // Fahrtwind hinter dem Auto
  if (B > 0.25) {
    ctx.save();
    ctx.strokeStyle = "#9fb0ad";
    ctx.lineWidth = 3;
    ctx.globalAlpha = alpha * clamp(B / 1.5);
    for (const [y, l] of [[0.5, 0.9], [1.0, 1.3], [1.5, 0.8]]) {
      ctx.beginPath();
      ctx.moveTo(U(-1.9), -U(y));
      ctx.lineTo(U(-1.9 - l), -U(y));
      ctx.stroke();
    }
    ctx.restore();
  }
  // Aufziehschlüssel hinten
  ctx.save();
  ctx.translate(U(-1.78), -U(0.95));
  ctx.rotate(-schluessel);
  ctx.fillStyle = F.gelb;
  ctx.strokeStyle = F.linie;
  ctx.lineWidth = 2.5;
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(0, sg * U(0.2), U(0.09), U(0.16), 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  // Karosserie
  ctx.beginPath();
  ctx.moveTo(-U(1.7), -U(0.32));
  ctx.lineTo(U(1.7), -U(0.32));
  ctx.lineTo(U(1.7), -U(0.95));
  ctx.quadraticCurveTo(U(1.6), -U(1.2), U(1.2), -U(1.25));
  ctx.lineTo(U(0.75), -U(1.3));
  ctx.lineTo(U(0.45), -U(1.95));
  ctx.lineTo(-U(0.85), -U(1.95));
  ctx.lineTo(-U(1.2), -U(1.3));
  ctx.lineTo(-U(1.7), -U(1.2));
  ctx.closePath();
  ctx.fillStyle = F.tuerkis;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = F.linie;
  ctx.stroke();
  // Scheiben
  ctx.beginPath();
  ctx.moveTo(U(0.55), -U(1.32));
  ctx.lineTo(U(0.35), -U(1.82));
  ctx.lineTo(-U(0.1), -U(1.82));
  ctx.lineTo(-U(0.1), -U(1.32));
  ctx.closePath();
  ctx.moveTo(-U(0.3), -U(1.32));
  ctx.lineTo(-U(0.3), -U(1.82));
  ctx.lineTo(-U(0.75), -U(1.82));
  ctx.lineTo(-U(1.0), -U(1.32));
  ctx.closePath();
  ctx.fillStyle = "#d8f1ec";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();
  // Scheinwerfer
  ctx.beginPath();
  ctx.arc(U(1.58), -U(0.78), U(0.13), 0, TAU);
  ctx.fillStyle = F.gelb;
  ctx.fill();
  ctx.stroke();
  // Blick auf die Feder (Fenster im Auto): eng aufgewickelt, wenn viel Spannenergie drinsteckt
  const cx = -U(0.2), cy = -U(0.8), R = U(0.46);
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fillStyle = "#3b4744";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = F.linie;
  ctx.stroke();
  const anteil = clamp(S / 8), windungen = 1.2 + 4.3 * anteil, rMax = R * (0.9 - 0.45 * anteil);
  ctx.beginPath();
  const N = 90;
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = u * windungen * TAU + 0.6, r = U(0.05) + (rMax - U(0.05)) * u;
    const px = cx + r * Math.cos(a), py = cy + r * Math.sin(a);
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = KONTEN.S.hell;
  ctx.stroke();
  // Räder
  for (const wx of [-1.05, 1.05]) {
    ctx.save();
    ctx.translate(U(wx), -U(0.42));
    ctx.rotate(rad);
    ctx.beginPath();
    ctx.arc(0, 0, U(0.42), 0, TAU);
    ctx.fillStyle = F.linie;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, U(0.21), 0, TAU);
    ctx.fillStyle = F.stahl;
    ctx.fill();
    ctx.strokeStyle = F.stahlDunkel;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(U(0.19) * Math.cos(i * TAU / 4), U(0.19) * Math.sin(i * TAU / 4));
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Fahrrad bergab

export function fahrradSzene(ctx: Ctx, sim: any) {
  const { mx, my, k } = sim.ansicht;
  const X = (x: number) => mx + x * k, Y = (y: number) => my - y * k;
  hintergrund(ctx, sim.ansicht);
  lineal(ctx, X(-4.3), my, k, 10);
  hilfslinien(ctx, sim, [4, 8], X(-4.3) + 36, X(0));
  // Hügel und Straße
  ctx.beginPath();
  ctx.moveTo(X(-2.6), Y(-1.4));
  ctx.lineTo(X(-2.6), Y(8));
  for (const p of sim.pfad.p) if (p[0] <= 19.5) ctx.lineTo(X(p[0]), Y(p[1]));
  ctx.lineTo(X(19.5), Y(-1.4));
  ctx.closePath();
  ctx.fillStyle = F.boden;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(X(-2.6), Y(8));
  for (const p of sim.pfad.p) if (p[0] <= 19.5) ctx.lineTo(X(p[0]), Y(p[1]));
  ctx.lineWidth = 9;
  ctx.lineJoin = "round";
  ctx.strokeStyle = F.linie;
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#8fa09c";
  ctx.stroke();
  ctx.strokeStyle = F.bodenDunkel;
  ctx.lineWidth = 2;
  for (let x = -2.2; x < 19.5; x += 1.6) {
    const y = x < 0 ? 8 : sim.pfad.at(sim.pfad.naechstes(x, x < 10 ? 8 - 0.9 * x : 0)).y;
    ctx.beginPath();
    ctx.moveTo(X(x), Y(y) + 8);
    ctx.lineTo(X(x - 0.5), Y(-1.4));
    ctx.stroke();
  }
  // Schild vor der Bremsstelle
  const bx = sim.xBremse - 1.9;
  ctx.strokeStyle = F.linie;
  ctx.lineWidth = 3;
  rund(ctx, X(bx), Y(1.9), 0.14 * k, 1.9 * k, 2);
  ctx.fillStyle = F.stahlDunkel;
  ctx.fill();
  ctx.stroke();
  rund(ctx, X(bx - 0.75), Y(2.7), 1.6 * k, 0.75 * k, 6);
  ctx.fillStyle = F.koralle;
  ctx.fill();
  ctx.stroke();
  etikett(ctx, "bremsen", X(bx + 0.05), Y(2.32), 17);
}

export function fahrradObjekt(ctx: Ctx, sim: any, alpha = 1) {
  const { mx, my, k } = sim.ansicht;
  const X = (x: number) => mx + x * k, Y = (y: number) => my - y * k;
  const x = sim.kanal("x"), y = sim.kanal("y"), w = sim.kanal("winkel"), rad = sim.kanal("rad");
  const brems = sim.kanal("bremse");
  const U = (u: number) => u * k * 1.25;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(X(x), Y(y));
  ctx.rotate(-w);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const r = 0.5;
  const rueck = [-0.85, r], vorn = [0.85, r];
  // Räder
  for (const [wx, wy] of [rueck, vorn]) {
    ctx.save();
    ctx.translate(U(wx), -U(wy));
    ctx.beginPath();
    ctx.arc(0, 0, U(r), 0, TAU);
    ctx.lineWidth = 7;
    ctx.strokeStyle = F.linie;
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = F.stahl;
    ctx.stroke();
    ctx.rotate(rad);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = F.stahlDunkel;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(U(r) * Math.cos(i * TAU / 8), U(r) * Math.sin(i * TAU / 8));
      ctx.stroke();
    }
    ctx.restore();
  }
  // Bremse am Vorderrad: Bremsklotz drückt auf die Felge und glüht
  if (brems > 0.02) {
    ctx.save();
    ctx.translate(U(vorn[0]), -U(vorn[1]));
    ctx.beginPath();
    ctx.arc(0, 0, U(r), -Math.PI * 0.62, -Math.PI * 0.38);
    ctx.lineWidth = 9;
    ctx.strokeStyle = `rgba(239,91,76,${0.85 * brems})`;
    ctx.stroke();
    ctx.restore();
  }
  const p = (a: number[]) => [U(a[0]), -U(a[1])];
  const bb = [-0.1, 0.55], sattel = [-0.35, 1.3], lenk = [0.62, 1.32], gabel = [0.68, 1.05];
  const gl = (pts: number[][], breite: number, farbe: string) => {
    ctx.beginPath();
    pts.forEach((a, i) => { const q = p(a); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
    ctx.lineWidth = breite + 4;
    ctx.strokeStyle = F.linie;
    ctx.stroke();
    ctx.lineWidth = breite;
    ctx.strokeStyle = farbe;
    ctx.stroke();
  };
  gl([rueck, bb, gabel, vorn], 4, F.tuerkis);
  gl([bb, sattel, rueck], 4, F.tuerkis);
  gl([sattel, lenk, gabel], 4, F.tuerkis);
  gl([[sattel[0] - 0.22, sattel[1] + 0.08], [sattel[0] + 0.2, sattel[1] + 0.08]], 6, F.linie);
  gl([lenk, [lenk[0] + 0.18, lenk[1] + 0.12]], 4, F.linie);
  // Fahrerin: Hüfte auf dem Sattel, Oberkörper nach vorn, Arm zum Lenker, Beine auf den Pedalen
  const huefte = [-0.3, 1.38], schulter = [0.25, 2.05], kopf = [0.37, 2.38];
  const pedal = [[0.1, 0.5], [-0.3, 0.6]], knie = [[0.45, 1.05], [0.05, 1.05]];
  for (let i = 0; i < 2; i++) gl([huefte, knie[i], pedal[i]], 4.5, i ? F.petrol : F.tuerkis);
  gl([huefte, schulter], 12, F.koralle);
  gl([schulter, [0.5, 1.7], [lenk[0] + 0.08, lenk[1] + 0.12]], 4, F.haut);
  ctx.beginPath();
  ctx.arc(U(kopf[0]), -U(kopf[1]), U(0.22), 0, TAU);
  ctx.fillStyle = F.haut;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = F.linie;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(U(kopf[0]), -U(kopf[1] + 0.04), U(0.25), Math.PI * 1.02, Math.PI * 1.98);
  ctx.closePath();
  ctx.fillStyle = F.gelb;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
