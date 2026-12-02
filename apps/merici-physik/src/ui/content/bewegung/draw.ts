// aus dem Bewegungslabor (gleicher Autor): Zeichnen der Szenen auf eine Canvas-2D-Fläche. Logische Fläche 1200 × 700;
// Weltkoordinaten in Kästchen (sim.ansicht: Ursprung mx/my in Pixeln, k Pixel je Kästchen). Das Physikmodell steht in
// src/content/physik/sims. Gezeichnet wird hier nur: Hintergrund, Boden, Zollstock, Szene, Objekt, Stellen-Plaketten, Wärmebild.
import { KONTEN } from "../../../content/physik/konten";
import type { Rahmen, Sim, Waerme } from "../../../content/physik/sims/basis";
import type { SceneId } from "../../../content/physik/sims";
import { aufziehautoObjekt, aufziehautoSzene, bogenObjekt, bogenSzene, fahrradObjekt, fahrradSzene, } from "./draw-neu";

export type Ctx = CanvasRenderingContext2D;

export const TAU = Math.PI * 2;
export const BREITE = 1200;
export const HOEHE = 700;
export const F = {
  linie: "#263e3b",
  petrol: "#236759",
  tuerkis: "#4aa89a",
  tuerkisHell: "#a9d8cf",
  koralle: "#e8806a",
  korallHell: "#f4b5a3",
  gelb: "#f2c64b",
  creme: "#efece3",
  punkt: "#d8d3c5",
  stahl: "#b9c3c0",
  stahlDunkel: "#6f7d7a",
  holz: "#dcb582",
  holzDunkel: "#a98250",
  haut: "#f0c9a4",
  haar: "#7a4a2a",
  boden: "#e3dccb",
  bodenDunkel: "#cfc5ad",
  weiss: "#fffefa",
};
/** Sichtfenster in Logik-Pixeln (wird vor jedem Zeichnen gesetzt) und Zollstock an/aus */
export const OPT = { lineal: true, bahn: true, legende: true, x0: 0, y0: 0, x1: BREITE, y1: HOEHE };

export function rund(ctx2: Ctx, x: any, y: any, w: any, h: any, r: any) {
  ctx2.beginPath();
  if (ctx2.roundRect) ctx2.roundRect(x, y, w, h, r);
  else ctx2.rect(x, y, w, h);
}
export function hintergrund(ctx2: Ctx, ansicht = { mx: 0, my: 0, k: 28 }) {
  const { x0, y0, x1, y1 } = OPT, { mx, my, k } = ansicht;
  ctx2.fillStyle = F.creme;
  ctx2.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx2.fillStyle = F.punkt;
  const sx = mx + Math.floor((x0 - mx) / k) * k, sy = my - Math.ceil((my - y0) / k) * k;
  const r = Math.max(1.6, k / 22);
  ctx2.beginPath();
  for (let y = sy; y < y1; y += k) for (let x = sx; x < x1; x += k) {
    ctx2.moveTo(x + r, y);
    ctx2.arc(x, y, r, 0, TAU);
  }
  ctx2.fill();
}
export function boden(ctx2: Ctx, y: any) {
  const { x0, x1 } = OPT, unten = Math.max(HOEHE, OPT.y1);
  ctx2.fillStyle = F.boden;
  ctx2.fillRect(x0, y, x1 - x0, unten - y);
  ctx2.strokeStyle = F.bodenDunkel;
  ctx2.lineWidth = 2;
  const tief = Math.min(unten, HOEHE + 40) - y;
  for (let x = -40 + Math.floor((x0 + 40) / 90) * 90; x < x1; x += 90) {
    ctx2.beginPath();
    ctx2.moveTo(x, y + tief);
    ctx2.lineTo(x + 40 * tief / (HOEHE - y || 1), y);
    ctx2.stroke();
  }
  ctx2.beginPath();
  ctx2.moveTo(x0, y);
  ctx2.lineTo(x1, y);
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
}
export function lineal(ctx2: Ctx, x: any, y0: any, k: any, n: any) {
  if (!OPT.lineal) return;
  // Zahlen und Beschriftung bleiben auch verkleinert (Handy) lesbar: auf dem Bildschirm mindestens etwa 10 bzw. 9 px
  const pixel = Math.hypot(ctx2.getTransform().a, ctx2.getTransform().b) || 1;
  const zahl = Math.min(34, Math.max(17, 10 / pixel));
  const w = Math.max(36, zahl * 1.5);
  const schrift = Math.min(22, Math.max(15, 9 / pixel));
  for (let i = 0; i < n; i++) {
    ctx2.fillStyle = i % 2 ? "#f6dc84" : F.gelb;
    ctx2.fillRect(x, y0 - (i + 1) * k, w, k);
  }
  ctx2.strokeStyle = F.linie;
  ctx2.lineWidth = 2.5;
  ctx2.strokeRect(x, y0 - n * k, w, n * k);
  ctx2.fillStyle = F.linie;
  ctx2.font = `700 ${zahl}px system-ui, -apple-system, sans-serif`;
  ctx2.textAlign = "center";
  ctx2.textBaseline = "middle";
  for (let i = 0; i <= n; i++) {
    ctx2.beginPath();
    ctx2.moveTo(x, y0 - i * k);
    ctx2.lineTo(x + 10, y0 - i * k);
    ctx2.lineWidth = 2;
    ctx2.stroke();
    if (i % 2 === 0) ctx2.fillText(String(i), x + w / 2 + 5, y0 - i * k + (i === 0 ? -zahl * 0.65 : i === n ? zahl * 0.7 : 0));
  }
  ctx2.save();
  ctx2.translate(x - 14 - (schrift - 15) * 0.5, y0 - n * k / 2);
  ctx2.rotate(-Math.PI / 2);
  ctx2.font = `600 ${schrift}px system-ui, -apple-system, sans-serif`;
  ctx2.fillStyle = "#5f685d";
  ctx2.fillText("H\xF6he in K\xE4stchen", 0, 0);
  ctx2.restore();
}
export function kugel(ctx2: Ctx, x: any, y: any, r: any, farbe: any) {
  ctx2.beginPath();
  ctx2.arc(x, y, r, 0, TAU);
  ctx2.fillStyle = farbe;
  ctx2.fill();
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  ctx2.beginPath();
  ctx2.arc(x - r * 0.35, y - r * 0.35, r * 0.22, 0, TAU);
  ctx2.fillStyle = "#ffffffcc";
  ctx2.fill();
}
function schiene(ctx2: Ctx, pfad: any, mx: any, my: any, k: any) {
  ctx2.beginPath();
  pfad.p.forEach((p: number[], i: number) => (i ? ctx2.lineTo : ctx2.moveTo).call(ctx2, mx + p[0] * k, my - p[1] * k));
  ctx2.lineCap = "round";
  ctx2.lineJoin = "round";
  ctx2.lineWidth = 11;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  ctx2.lineWidth = 5;
  ctx2.strokeStyle = F.koralle;
  ctx2.stroke();
}
function wagen(ctx2: Ctx, L: any) {
  const h = L * 0.42;
  for (const x of [-L * 0.3, L * 0.3]) {
    ctx2.beginPath();
    ctx2.arc(x, -h * 0.12, h * 0.2, 0, TAU);
    ctx2.fillStyle = F.linie;
    ctx2.fill();
    ctx2.beginPath();
    ctx2.arc(x, -h * 0.12, h * 0.07, 0, TAU);
    ctx2.fillStyle = F.stahl;
    ctx2.fill();
  }
  ctx2.beginPath();
  ctx2.moveTo(-L / 2, -h * 0.25);
  ctx2.lineTo(L / 2, -h * 0.25);
  ctx2.quadraticCurveTo(L / 2 + h * 0.2, -h * 0.75, L * 0.32, -h * 0.95);
  ctx2.lineTo(L * 0.08, -h * 0.95);
  ctx2.lineTo(-L * 0.02, -h * 0.62);
  ctx2.lineTo(-L * 0.3, -h * 0.62);
  ctx2.lineTo(-L * 0.42, -h * 1.1);
  ctx2.lineTo(-L / 2, -h * 1.1);
  ctx2.closePath();
  ctx2.fillStyle = F.koralle;
  ctx2.fill();
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  ctx2.fillStyle = F.gelb;
  ctx2.fillRect(-L / 2 + 3, -h * 0.5, L - 10, h * 0.13);
  ctx2.beginPath();
  ctx2.moveTo(-L * 0.28, -h * 0.62);
  ctx2.quadraticCurveTo(-L * 0.12, -h * 1.15, L * 0.05, -h * 0.95);
  ctx2.lineWidth = 4;
  ctx2.strokeStyle = F.stahlDunkel;
  ctx2.stroke();
}
function figur(ctx2: Ctx, { hoehe: H, blick = 1, brett = false, knie = 0.2, arme = "seite" }: { hoehe: number; blick?: number; brett?: boolean; knie?: number; arme?: string }) {
  ctx2.save();
  ctx2.scale(blick < 0 ? -1 : 1, 1);
  const o = F.linie, lw = Math.max(2, H * 0.022);
  let fuss = 0;
  if (brett) {
    fuss = -H * 0.09;
    for (const x of [-H * 0.19, H * 0.19]) {
      ctx2.beginPath();
      ctx2.arc(x, -H * 0.035, H * 0.035, 0, TAU);
      ctx2.fillStyle = F.gelb;
      ctx2.fill();
      ctx2.lineWidth = lw;
      ctx2.strokeStyle = o;
      ctx2.stroke();
    }
    rund(ctx2, -H * 0.3, -H * 0.095, H * 0.6, H * 0.04, H * 0.02);
    ctx2.fillStyle = "#3d4a47";
    ctx2.fill();
    ctx2.lineWidth = lw;
    ctx2.strokeStyle = o;
    ctx2.stroke();
  }
  const huefte = fuss - H * (0.47 - 0.1 * knie);
  const kx = H * (0.06 + 0.1 * knie), ky = (fuss + huefte) / 2;
  const glied = (pts: number[][], farbe: string, breite: number) => {
    ctx2.beginPath();
    pts.forEach(([x, y]: number[], i: number) => i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y));
    ctx2.lineCap = "round";
    ctx2.lineJoin = "round";
    ctx2.lineWidth = breite + 2 * lw;
    ctx2.strokeStyle = o;
    ctx2.stroke();
    ctx2.lineWidth = breite;
    ctx2.strokeStyle = farbe;
    ctx2.stroke();
  };
  const bein = H * 0.085;
  const fx = brett ? H * 0.13 : H * 0.03;
  glied([[-fx, fuss], [-fx + kx, ky], [0, huefte]], F.petrol, bein);
  glied([[fx, fuss], [fx + kx, ky], [0, huefte]], F.tuerkis, bein);
  for (const x of [-fx, fx]) {
    rund(ctx2, x - H * 0.04, fuss - H * 0.035, H * 0.11, H * 0.04, H * 0.015);
    ctx2.fillStyle = "#ffffff";
    ctx2.fill();
    ctx2.lineWidth = lw;
    ctx2.strokeStyle = o;
    ctx2.stroke();
  }
  const schulter = huefte - H * 0.32;
  rund(ctx2, -H * 0.1, schulter, H * 0.2, huefte - schulter + H * 0.03, H * 0.06);
  ctx2.fillStyle = F.koralle;
  ctx2.fill();
  ctx2.lineWidth = lw;
  ctx2.strokeStyle = o;
  ctx2.stroke();
  const kopfY = schulter - H * 0.1, kr = H * 0.085;
  ctx2.beginPath();
  ctx2.moveTo(-kr * 0.7, kopfY - kr * 0.2);
  ctx2.quadraticCurveTo(-kr * 2.1, kopfY + kr * 0.1, -kr * 1.6, kopfY + kr * 1.5);
  ctx2.quadraticCurveTo(-kr * 1.2, kopfY + kr * 0.6, -kr * 0.6, kopfY + kr * 0.5);
  ctx2.closePath();
  ctx2.fillStyle = F.haar;
  ctx2.fill();
  ctx2.lineWidth = lw;
  ctx2.strokeStyle = o;
  ctx2.stroke();
  const sx = 0, sy = schulter + H * 0.04;
  if (arme === "vorn") {
    glied([[sx, sy], [H * 0.24, sy - H * 0.04]], F.haut, H * 0.05);
  } else {
    glied([[sx, sy], [-H * 0.17, sy + H * 0.17]], F.haut, H * 0.05);
    glied([[sx, sy], [H * 0.2, sy + H * 0.13]], F.haut, H * 0.05);
  }
  ctx2.beginPath();
  ctx2.arc(0, kopfY, kr, 0, TAU);
  ctx2.fillStyle = F.haut;
  ctx2.fill();
  ctx2.lineWidth = lw;
  ctx2.strokeStyle = o;
  ctx2.stroke();
  if (brett) {
    ctx2.beginPath();
    ctx2.arc(0, kopfY - kr * 0.05, kr * 1.12, Math.PI * 1.02, Math.PI * 1.98);
    ctx2.closePath();
    ctx2.fillStyle = F.tuerkis;
    ctx2.fill();
    ctx2.lineWidth = lw;
    ctx2.strokeStyle = o;
    ctx2.stroke();
  } else {
    ctx2.beginPath();
    ctx2.arc(0, kopfY - kr * 0.1, kr * 1.02, Math.PI * 1.05, Math.PI * 1.95);
    ctx2.closePath();
    ctx2.fillStyle = F.haar;
    ctx2.fill();
    ctx2.lineWidth = lw;
    ctx2.strokeStyle = o;
    ctx2.stroke();
  }
  ctx2.beginPath();
  ctx2.arc(kr * 0.45, kopfY + kr * 0.05, kr * 0.11, 0, TAU);
  ctx2.fillStyle = o;
  ctx2.fill();
  ctx2.restore();
}
/** Plaketten bleiben auch auf kleinen Bildschirmen groß genug: mindestens etwa 30 px Durchmesser auf dem Bildschirm */
function plakette(ctx2: Ctx, x: any, y: any, text: any, aktiv = false) {
  const r = aktiv ? 27 : 24;
  const pixel = Math.hypot(ctx2.getTransform().a, ctx2.getTransform().b) || 1;
  const f = Math.min(2.2, Math.max(1, 15 / (r * pixel)));
  ctx2.save();
  ctx2.translate(x, y);
  ctx2.scale(f, f);
  x = 0;
  y = 0;
  ctx2.shadowColor = "rgba(0,0,0,0.25)";
  ctx2.shadowBlur = 6;
  ctx2.shadowOffsetY = 2;
  ctx2.beginPath();
  ctx2.arc(x, y, r, 0, TAU);
  ctx2.fillStyle = aktiv ? "#ffd23f" : F.petrol;
  ctx2.fill();
  ctx2.shadowColor = "transparent";
  ctx2.shadowBlur = 0;
  ctx2.shadowOffsetY = 0;
  ctx2.beginPath();
  ctx2.arc(x, y, r, 0, TAU);
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = "#fff";
  ctx2.stroke();
  ctx2.lineWidth = 1.5;
  ctx2.strokeStyle = aktiv ? "#263e3b" : F.petrol;
  ctx2.beginPath();
  ctx2.arc(x, y, r + 2, 0, TAU);
  ctx2.stroke();
  ctx2.fillStyle = aktiv ? "#263e3b" : "#fff";
  ctx2.font = `800 ${text.length > 1 ? 19 : aktiv ? 25 : 23}px system-ui, -apple-system, sans-serif`;
  ctx2.textAlign = "center";
  ctx2.textBaseline = "middle";
  ctx2.fillText(text, x, y + 1);
  ctx2.restore();
}
function haltepunkt(ctx2: Ctx, px: any, py: any, bx: any, by: any, aktiv: any) {
  ctx2.save();
  ctx2.beginPath();
  ctx2.moveTo(px, py);
  ctx2.lineTo(bx, by);
  ctx2.lineWidth = 2.5;
  ctx2.strokeStyle = aktiv ? "#263e3b" : F.petrol;
  ctx2.setLineDash([5, 4]);
  ctx2.stroke();
  ctx2.setLineDash([]);
  ctx2.beginPath();
  ctx2.arc(px, py, aktiv ? 9 : 7.5, 0, TAU);
  ctx2.fillStyle = aktiv ? "#ffd23f" : F.petrol;
  ctx2.fill();
  ctx2.lineWidth = 2.5;
  ctx2.strokeStyle = "#fff";
  ctx2.stroke();
  ctx2.restore();
}
/** Ort der Stellen-Plaketten in Szenenkoordinaten (dieselben wie beim Zeichnen; die Oberfläche legt darüber Antippflächen) */
export function markenOrte(sim: any): { x: number; y: number }[] {
  const { mx, my, k } = sim.ansicht;
  if (sim.plaetze) {
    const x = mx + (sim.plaetzeX ?? 2.6) * k;
    const out: { x: number; y: number }[] = [];
    for (const [i, h, spalte] of sim.plaetze) out[i] = { x: x + spalte * 50, y: my - h * k - (h === 0 ? 32 : 0) };
    return out;
  }
  return sim.marken.map((m: any, i: number) => {
    const p = sim.markenPunkt(i);
    const l = Math.hypot(p.nx, p.ny) || 1;
    if (m.ort) return { x: mx + (p.x + m.ort[0]) * k, y: my - (p.y + m.ort[1]) * k };
    const a = m.versatz ?? (sim.id === "kugelbahn" ? 0.75 : sim.id === "pendel" ? 1.25 : sim.id === "achterbahn" ? 1.05 : -1);
    return { x: mx + (p.x + p.nx / l * a) * k, y: my - (p.y + p.ny / l * a) * k };
  });
}
export function zeichneMarken(ctx2: Ctx, sim: any, aktiv = -1) {
  const { mx, my, k } = sim.ansicht;
  if (sim.plaetze) {
    const n = sim.marken.length;
    const orte = markenOrte(sim);
    for (const [i, h] of sim.plaetze) {
      const mitte = h > 0 && h < sim.skala * 0.6 && h > 1;
      const pfeil = mitte ? i < n / 2 ? "\u2193" : "\u2191" : "";
      plakette(ctx2, orte[i].x, orte[i].y, sim.marken[i].name + pfeil, aktiv === i);
    }
    return;
  }
  const orte = markenOrte(sim);
  sim.marken.forEach((m: any, i: number) => {
    const p = sim.markenPunkt(i);
    const px = mx + p.x * k, py = my - p.y * k;
    haltepunkt(ctx2, px, py, orte[i].x, orte[i].y, aktiv === i);
    plakette(ctx2, orte[i].x, orte[i].y, m.name, aktiv === i);
  });
}

export function waermeAnsicht(ctx2: Ctx, sim: any) {
  ctx2.save();
  const { x0, y0, x1, y1 } = OPT;
  ctx2.globalCompositeOperation = "saturation";
  ctx2.fillStyle = "#808080";
  ctx2.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx2.globalCompositeOperation = "multiply";
  ctx2.fillStyle = "#2b3477";
  ctx2.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx2.restore();
  zeichneWaermeGitter(ctx2, sim.waerme, sim.waermeSkala);
  if (sim.id === "flummi") flummiWaerme(ctx2, sim);
  // Die Legende zeichnet auf dem Handy die Oberfläche selbst (im Bild wäre sie bei 1:4 nur ~4 px groß)
  if (!OPT.legende) return;
  const x = Math.min(BREITE, OPT.x1) - 250, y = Math.max(0, OPT.y0) + 24;
  const gr = ctx2.createLinearGradient(x, 0, x + 150, 0);
  ([[0, "#2b3477"], [0.25, "#5c1e96"], [0.5, "#be1e6e"], [0.7, "#f05028"], [0.85, "#ffaf14"], [1, "#fffad2"]] as [number, string][]).forEach(([o, c]) => gr.addColorStop(o, c));
  ctx2.fillStyle = "#0d1236dd";
  rund(ctx2, x - 14, y - 12, 240, 92, 10);
  ctx2.fill();
  ctx2.fillStyle = "#e8ecff";
  ctx2.font = "700 16px system-ui, -apple-system, sans-serif";
  ctx2.textBaseline = "top";
  ctx2.textAlign = "left";
  ctx2.fillText("W\xE4rmebild", x, y - 2);
  ctx2.fillStyle = gr;
  ctx2.fillRect(x, y + 20, 212, 12);
  ctx2.fillStyle = "#e8ecff";
  ctx2.font = "600 14px system-ui, -apple-system, sans-serif";
  ctx2.fillText("kalt", x, y + 36);
  ctx2.textAlign = "right";
  ctx2.fillText("warm", x + 212, y + 36);
  ctx2.textAlign = "left";
  ctx2.font = "500 12.5px system-ui, -apple-system, sans-serif";
  ctx2.fillStyle = "#c8cff5";
  ctx2.fillText("zeigt, wo es warm wird", x, y + 56);
}

function skateparkSzene(ctx2: Ctx, sim: any) {
  const { mx, my, k } = sim.ansicht;
  hintergrund(ctx2, sim.ansicht);
  boden(ctx2, my + 0.5 * k);
  lineal(ctx2, mx - 10.2 * k, my, k, 10);
  ctx2.beginPath();
  ctx2.moveTo(mx - 9.4 * k, my + 0.5 * k);
  ctx2.lineTo(mx - 9.4 * k, my - sim.form(7.55) * k);
  for (const p of sim.pfad.p) ctx2.lineTo(mx + p[0] * k, my - p[1] * k);
  ctx2.lineTo(mx + 9.4 * k, my - sim.form(7.55) * k);
  ctx2.lineTo(mx + 9.4 * k, my + 0.5 * k);
  ctx2.closePath();
  ctx2.fillStyle = F.holz;
  ctx2.fill();
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  ctx2.strokeStyle = F.holzDunkel;
  ctx2.lineWidth = 2;
  for (const x of [-8.6, -6.2, -3.6, 3.6, 6.2, 8.6]) {
    const y = Math.min(sim.form(Math.min(7.55, Math.abs(x))), 9.4);
    ctx2.beginPath();
    ctx2.moveTo(mx + x * k, my - y * k + 6);
    ctx2.lineTo(mx + x * k, my + 0.5 * k - 3);
    ctx2.stroke();
  }
  ctx2.beginPath();
  sim.pfad.p.forEach((p: number[], i: number) => (i ? ctx2.lineTo : ctx2.moveTo).call(ctx2, mx + p[0] * k, my - p[1] * k));
  ctx2.lineWidth = 9;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  ctx2.lineWidth = 4;
  ctx2.strokeStyle = "#8fa09c";
  ctx2.stroke();
  for (const s of [-1, 1]) {
    ctx2.beginPath();
    ctx2.arc(mx + s * 7.55 * k, my - sim.form(7.55) * k, 6, 0, TAU);
    ctx2.fillStyle = F.stahl;
    ctx2.fill();
    ctx2.lineWidth = 2.5;
    ctx2.strokeStyle = F.linie;
    ctx2.stroke();
  }
}

function skateparkObjekt(ctx2: Ctx, sim: any, alpha = 1) {
  const { mx, my, k } = sim.ansicht;
  const p = sim.objektPunkt();
  ctx2.save();
  ctx2.globalAlpha = alpha;
  ctx2.translate(mx + p.x * k, my - p.y * k);
  ctx2.rotate(-Math.atan2(p.ty, p.tx));
  figur(ctx2, { hoehe: 1.75 * k, blick: sim.richtung, brett: true, knie: 0.35, arme: "seite" });
  ctx2.restore();
}

function pendelSzene(ctx2: Ctx, sim: any) {
  const { mx, my, k } = sim.ansicht;
  hintergrund(ctx2, sim.ansicht);
  boden(ctx2, my + 1.3 * k);
  lineal(ctx2, mx - 12.2 * k, my, k, 10);
  const py = my - sim.L * k;
  ctx2.fillStyle = F.holz;
  ctx2.strokeStyle = F.linie;
  ctx2.lineWidth = 3;
  rund(ctx2, mx - 7 * k, py - 30, 14 * k, 26, 6);
  ctx2.fill();
  ctx2.stroke();
  for (const x of [-6.2, 6.2]) {
    ctx2.beginPath();
    ctx2.moveTo(mx + x * k, py - 30);
    ctx2.lineTo(mx + x * k, py - 70);
    ctx2.lineWidth = 6;
    ctx2.stroke();
    ctx2.lineWidth = 3;
  }
  ctx2.beginPath();
  ctx2.arc(mx, py + 2, 7, 0, TAU);
  ctx2.fillStyle = F.stahl;
  ctx2.fill();
  ctx2.stroke();
  if (OPT.lineal && OPT.bahn) {
    ctx2.save();
    ctx2.setLineDash([4, 8]);
    ctx2.strokeStyle = "#b9b2a0";
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    ctx2.arc(mx, py, sim.L * k, Math.PI / 2 - sim.winkel - 0.08, Math.PI / 2 + sim.winkel + 0.08);
    ctx2.stroke();
    ctx2.restore();
  }
}

function pendelObjekt(ctx2: Ctx, sim: any, alpha = 1) {
  const { mx, my, k } = sim.ansicht;
  const p = sim.objektPunkt();
  const bx = mx + p.x * k, by = my - p.y * k;
  ctx2.save();
  ctx2.globalAlpha = alpha;
  ctx2.beginPath();
  ctx2.moveTo(mx, my - sim.L * k);
  ctx2.lineTo(bx, by);
  ctx2.strokeStyle = F.linie;
  ctx2.lineWidth = 2;
  ctx2.stroke();
  kugel(ctx2, bx, by, 0.6 * k, F.stahl);
  ctx2.restore();
}

function achterbahnSzene(ctx2: Ctx, sim: any) {
  const { mx, my, k } = sim.ansicht;
  hintergrund(ctx2, sim.ansicht);
  boden(ctx2, my + 0.4 * k);
  lineal(ctx2, mx - 1.6 * k, my, k, 10);
  ctx2.strokeStyle = "#7d9893";
  ctx2.lineWidth = 4;
  const stuetze = (x: number, y: number) => {
    if (y < 0.3) return;
    ctx2.beginPath();
    ctx2.moveTo(mx + x * k, my - y * k + 8);
    ctx2.lineTo(mx + x * k, my + 0.4 * k);
    ctx2.stroke();
  };
  for (let x = 0.4; x < sim.L1 - 1; x += 1.4) stuetze(x, sim.huegel(x));
  for (let x = sim.xE0 + 1.5; x <= sim.xE0 + sim.LE; x += 1.4) stuetze(x, sim.endhuegel(x));
  schiene(ctx2, sim.pfad, mx, my, k);
}

function achterbahnObjekt(ctx2: Ctx, sim: any, alpha = 1) {
  const { mx, my, k } = sim.ansicht;
  ctx2.save();
  ctx2.globalAlpha = alpha;
  if (sim.phase === "absturz" || sim.phase === "liegt") {
    ctx2.translate(mx + sim.pos.x * k, my - sim.pos.y * k);
    ctx2.rotate(-sim.drehung);
  } else {
    const p = sim.objektPunkt();
    ctx2.translate(mx + p.x * k, my - p.y * k);
    ctx2.rotate(-Math.atan2(p.ty, p.tx));
  }
  wagen(ctx2, 1.5 * k);
  ctx2.restore();
}

function flummiSzene(ctx2: Ctx, sim: any) {
  const { mx, my, k } = sim.ansicht;
  hintergrund(ctx2, sim.ansicht);
  boden(ctx2, my);
  lineal(ctx2, mx - 3.4 * k, my, k, 10);
  if (OPT.lineal && OPT.bahn) {
    ctx2.save();
    ctx2.setLineDash([4, 8]);
    ctx2.strokeStyle = "#b9b2a0";
    ctx2.lineWidth = 2;
    for (const h of [4, 8]) {
      ctx2.beginPath();
      ctx2.moveTo(mx - 3.4 * k + 36, my - h * k);
      ctx2.lineTo(mx + 0.6 * k, my - h * k);
      ctx2.stroke();
    }
    ctx2.restore();
  }
  ctx2.fillStyle = F.holz;
  ctx2.strokeStyle = F.linie;
  ctx2.lineWidth = 3;
  for (const x of [0.95, 3.95]) {
    rund(ctx2, mx + x * k, my - 8 * k, 0.28 * k, 8 * k, 3);
    ctx2.fill();
    ctx2.stroke();
  }
  rund(ctx2, mx + 0.3 * k, my - 8 * k, 4.2 * k, 0.32 * k, 4);
  ctx2.fill();
  ctx2.stroke();
  rund(ctx2, mx + 0.95 * k, my - 3 * k, 3.28 * k, 0.28 * k, 3);
  ctx2.fill();
  ctx2.stroke();
}

function flummiWaerme(ctx2: Ctx, sim: any) {
  const w = sim.ballWaerme ?? 0;
  if (w < 0.02) return;
  const { mx, my, k } = sim.ansicht;
  const t = 1 - Math.exp(-w / 1.5);
  const r = 0.45 * k, q = sim.einsinken() * 0.38;
  ctx2.save();
  ctx2.translate(mx, my - sim.y * k);
  ctx2.scale(1 + q, 1 - q);
  ctx2.translate(0, -r);
  const g = ctx2.createRadialGradient(0, 0, 2, 0, 0, 0.6 * k);
  g.addColorStop(0, `rgba(255,170,30,${0.9 * t})`);
  g.addColorStop(0.6, `rgba(220,40,90,${0.7 * t})`);
  g.addColorStop(1, "rgba(90,30,150,0)");
  ctx2.fillStyle = g;
  ctx2.beginPath();
  ctx2.arc(0, 0, 0.6 * k, 0, TAU);
  ctx2.fill();
  ctx2.restore();
}

function flummiObjekt(ctx2: Ctx, sim: any, alpha = 1) {
  const { mx, my, k } = sim.ansicht;
  const r = 0.45 * k, q = sim.einsinken() * 0.38;
  ctx2.save();
  ctx2.globalAlpha = alpha;
  ctx2.translate(mx, my - sim.y * k);
  ctx2.scale(1 + q, 1 - q);
  ctx2.translate(0, -r);
  ctx2.beginPath();
  ctx2.arc(0, 0, r, 0, TAU);
  ctx2.fillStyle = F.koralle;
  ctx2.fill();
  ctx2.save();
  ctx2.clip();
  ctx2.beginPath();
  ctx2.moveTo(-r, -r * 0.15);
  ctx2.bezierCurveTo(-r * 0.3, r * 0.4, r * 0.3, -r * 0.6, r, r * 0.1);
  ctx2.lineWidth = r * 0.32;
  ctx2.strokeStyle = F.gelb;
  ctx2.stroke();
  ctx2.restore();
  ctx2.beginPath();
  ctx2.arc(0, 0, r, 0, TAU);
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  ctx2.beginPath();
  ctx2.arc(-r * 0.35, -r * 0.35, r * 0.16, 0, TAU);
  ctx2.fillStyle = "#ffffffaa";
  ctx2.fill();
  ctx2.restore();
}

function trampolinSzene(ctx2: Ctx, sim: any) {
  const { mx, my, k } = sim.ansicht;
  hintergrund(ctx2, sim.ansicht);
  boden(ctx2, my + 1.9 * k);
  lineal(ctx2, mx - 5.6 * k, my, k, 10);
  if (OPT.lineal && OPT.bahn) {
    ctx2.save();
    ctx2.setLineDash([4, 8]);
    ctx2.strokeStyle = "#b9b2a0";
    ctx2.lineWidth = 2;
    for (const h of [4, 8]) {
      ctx2.beginPath();
      ctx2.moveTo(mx - 5.6 * k, my - h * k);
      ctx2.lineTo(mx + 3.4 * k, my - h * k);
      ctx2.stroke();
    }
    ctx2.restore();
  }
}

function trampolinObjekt(ctx2: Ctx, sim: any, alpha = 1) {
  const { mx, my, k } = sim.ansicht;
  const d = sim.einsinken() * 0.4 * k;
  ctx2.save();
  ctx2.globalAlpha = alpha;
  ctx2.strokeStyle = F.linie;
  ctx2.lineWidth = 3;
  for (const x of [-3.6, 3.6]) {
    ctx2.beginPath();
    ctx2.moveTo(mx + x * k, my);
    ctx2.lineTo(mx + x * k * 0.85, my + 1.9 * k);
    ctx2.lineWidth = 7;
    ctx2.strokeStyle = F.linie;
    ctx2.stroke();
    ctx2.lineWidth = 3.5;
    ctx2.strokeStyle = "#7d9893";
    ctx2.stroke();
  }
  rund(ctx2, mx - 3.9 * k, my - 7, 7.8 * k, 14, 7);
  ctx2.fillStyle = F.tuerkis;
  ctx2.fill();
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  const links = mx - 3 * k, rechts = mx + 3 * k;
  ctx2.beginPath();
  ctx2.moveTo(links, my);
  ctx2.quadraticCurveTo(mx, my + 2 * d, rechts, my);
  ctx2.lineWidth = 7;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  for (const [x0, x1] of [[mx - 3.75 * k, links], [rechts, mx + 3.75 * k]]) {
    ctx2.beginPath();
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n;
      const y = my + (i % 2 ? -4 : 4) * (i > 0 && i < n ? 1 : 0);
      i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
    }
    ctx2.lineWidth = 2;
    ctx2.strokeStyle = F.stahlDunkel;
    ctx2.stroke();
  }
  ctx2.translate(mx, my - sim.y * k + d);
  figur(ctx2, { hoehe: 1.95 * k, blick: 1, brett: false, knie: sim.einsinken() * 0.9, arme: "vorn" });
  ctx2.restore();
}

function federpendelSzene(ctx2: Ctx, sim: any) {
  const { mx, my, k } = sim.ansicht;
  hintergrund(ctx2, sim.ansicht);
  boden(ctx2, my + 0.9 * k);
  lineal(ctx2, mx - 3.2 * k, my, k, 10);
  if (OPT.lineal && OPT.bahn) {
    ctx2.save();
    ctx2.setLineDash([4, 8]);
    ctx2.strokeStyle = "#b9b2a0";
    ctx2.lineWidth = 2;
    for (const h of [4, 8]) {
      ctx2.beginPath();
      ctx2.moveTo(mx - 3.2 * k, my - h * k);
      ctx2.lineTo(mx + 2.2 * k, my - h * k);
      ctx2.stroke();
    }
    ctx2.restore();
  }
  const ay = my - sim.anker * k;
  ctx2.fillStyle = F.holz;
  ctx2.strokeStyle = F.linie;
  ctx2.lineWidth = 3;
  rund(ctx2, mx - 2.2 * k, ay - 26, 4.4 * k, 22, 5);
  ctx2.fill();
  ctx2.stroke();
  ctx2.beginPath();
  ctx2.arc(mx, ay, 6, 0, TAU);
  ctx2.fillStyle = F.stahl;
  ctx2.fill();
  ctx2.stroke();
}

function federpendelObjekt(ctx2: Ctx, sim: any, alpha = 1) {
  const { mx, my, k } = sim.ansicht;
  ctx2.save();
  ctx2.globalAlpha = alpha;
  const ay = my - sim.anker * k, oben = my - (sim.y + sim.masse) * k;
  const n = 12, b = 0.4 * k, y0 = ay + 8, y1 = oben - 6, steig = (y1 - y0) / n;
  ctx2.lineCap = "round";
  ctx2.beginPath();
  ctx2.moveTo(mx, ay);
  ctx2.lineTo(mx, y0);
  ctx2.moveTo(mx, y1);
  ctx2.lineTo(mx, oben);
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  const windung = (vorn: boolean) => {
    ctx2.beginPath();
    for (let i = 0; i < n; i++) {
      const ya = y0 + i * steig, ym = ya + steig / 2, yb = ya + steig;
      if (vorn) {
        ctx2.moveTo(mx - b, ym);
        ctx2.quadraticCurveTo(mx, ym + steig * 0.9 + 4, mx + b, yb);
      } else {
        ctx2.moveTo(mx + b, ya);
        ctx2.quadraticCurveTo(mx, ya - 4, mx - b, ym);
      }
    }
  };
  windung(false);
  ctx2.lineWidth = 4;
  ctx2.strokeStyle = "#7b8a87";
  ctx2.stroke();
  windung(true);
  ctx2.lineWidth = 6;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = F.stahl;
  ctx2.stroke();
  const w = 1.3 * k, h = sim.masse * k, unten = my - sim.y * k;
  ctx2.beginPath();
  ctx2.arc(mx, oben + 2, 7, Math.PI, 0);
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  ctx2.beginPath();
  ctx2.moveTo(mx - w * 0.3, oben + 4);
  ctx2.lineTo(mx + w * 0.3, oben + 4);
  ctx2.lineTo(mx + w / 2, unten);
  ctx2.lineTo(mx - w / 2, unten);
  ctx2.closePath();
  ctx2.fillStyle = F.koralle;
  ctx2.fill();
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  ctx2.fillStyle = F.gelb;
  ctx2.fillRect(mx - w * 0.36, oben + h * 0.45, w * 0.72, h * 0.14);
  ctx2.restore();
}

function kugelbahnSzene(ctx2: Ctx, sim: any) {
  const { mx, my, k } = sim.ansicht;
  const X = (x: number) => mx + x * k, Y = (y: number) => my - y * k;
  const r = sim.r;
  const stahl = "#aeb8b5", stahlDunkel = "#5d6a67", holz = "#d9a466", holzDunkel = "#a8743c", holzHell = "#e8bf86";
  hintergrund(ctx2, sim.ansicht);
  boden(ctx2, Y(-1.75));
  lineal(ctx2, X(-4.1), my, k, 9);
  if (OPT.lineal && OPT.bahn) {
    ctx2.save();
    ctx2.setLineDash([4, 8]);
    ctx2.strokeStyle = "#b9b2a0";
    ctx2.lineWidth = 2;
    for (const [h, bis] of [[sim.hA, -0.3], [sim.D?.y ?? 8.4, (sim.D?.x ?? 4) - 0.3]]) {
      ctx2.beginPath();
      ctx2.moveTo(X(-4.1) + 36, Y(h));
      ctx2.lineTo(X(bis), Y(h));
      ctx2.stroke();
    }
    ctx2.restore();
  }
  const stab = (x: number, yU: number, yO: number, hinten = false) => {
    ctx2.beginPath();
    ctx2.moveTo(X(x), Y(yU));
    ctx2.lineTo(X(x), Y(yO));
    ctx2.lineCap = "round";
    ctx2.lineWidth = 5;
    ctx2.strokeStyle = hinten ? "#8d9996" : stahlDunkel;
    ctx2.stroke();
    ctx2.lineWidth = 2.5;
    ctx2.strokeStyle = hinten ? "#c9d0ce" : stahl;
    ctx2.stroke();
  };
  const sockelOben = -0.3, schaleUnten = 5.5;
  const zug = (dx: number, dy: number) => {
    ctx2.beginPath();
    let erst = true;
    for (let s = 0; s <= sim.pfad.L; s += 0.04) {
      const p = sim.pfad.at(s);
      const x = X(p.x - p.nx * (r + 0.03) + dx), y = Y(p.y - p.ny * (r + 0.03) + dy);
      if (erst) {
        ctx2.moveTo(x, y);
        erst = false;
      } else ctx2.lineTo(x, y);
    }
  };
  const sStart = sim.pfad.naechstes(0, schaleUnten - 0.1);
  ctx2.save();
  ctx2.beginPath();
  ctx2.rect(0, Y(schaleUnten - 0.05), BREITE, HOEHE);
  ctx2.clip();
  zug(0.13, 0.1);
  ctx2.lineWidth = 4;
  ctx2.strokeStyle = "#8d9996";
  ctx2.stroke();
  ctx2.lineWidth = 2;
  ctx2.strokeStyle = "#d3d9d7";
  ctx2.stroke();
  ctx2.lineCap = "round";
  for (let s = sStart + 0.5; s < sim.pfad.L - 0.2; s += 0.9) {
    const p = sim.pfad.at(s);
    const x = X(p.x - p.nx * (r + 0.03)), y = Y(p.y - p.ny * (r + 0.03));
    ctx2.beginPath();
    ctx2.moveTo(x, y);
    ctx2.lineTo(x + 0.13 * k, y - 0.1 * k);
    ctx2.lineWidth = 2;
    ctx2.strokeStyle = stahlDunkel;
    ctx2.stroke();
  }
  zug(0, 0);
  ctx2.lineWidth = 5;
  ctx2.strokeStyle = stahlDunkel;
  ctx2.stroke();
  ctx2.lineWidth = 2.5;
  ctx2.strokeStyle = stahl;
  ctx2.stroke();
  ctx2.restore();
  const lip = sim.pfad.at(sim.pfad.L);
  const lx = lip.x - lip.nx * (r + 0.03), ly = lip.y - lip.ny * (r + 0.03);
  ctx2.beginPath();
  ctx2.moveTo(X(lx), Y(ly));
  ctx2.quadraticCurveTo(X(lx - 0.15), Y(ly + 0.25), X(lx + 0.15), Y(ly + 0.3));
  ctx2.lineWidth = 5;
  ctx2.strokeStyle = stahlDunkel;
  ctx2.stroke();
  ctx2.lineWidth = 2.5;
  ctx2.strokeStyle = stahl;
  ctx2.stroke();
  stab(sim.xArc + sim.R + 0.25, sockelOben, ly + 0.2);
  for (const x of [2, 3.6, sim.xArc + 0.6]) {
    const s = sim.pfad.naechstes(x, x < sim.xFlach ? 0.3 : 0);
    const p = sim.pfad.at(s);
    stab(p.x, sockelOben, p.y - r - 0.05);
  }
  stab(-1.75, sockelOben, schaleUnten);
  stab(1.75, sockelOben, schaleUnten);
  const innen = (x: number) => sim.trichter(x) - r, aussen = 2.35, randY = sim.hRim - r + 0.12;
  ctx2.beginPath();
  ctx2.moveTo(X(-aussen), Y(schaleUnten));
  ctx2.lineTo(X(-aussen), Y(randY - 0.05));
  ctx2.quadraticCurveTo(X(-aussen), Y(randY + 0.04), X(-aussen + 0.12), Y(randY + 0.04));
  ctx2.lineTo(X(-sim.rim - 0.08), Y(randY + 0.04));
  for (let x = -sim.rim; x <= -r - 0.06; x += 0.05) ctx2.lineTo(X(x), Y(innen(x)));
  ctx2.lineTo(X(-r - 0.06), Y(schaleUnten));
  ctx2.closePath();
  ctx2.moveTo(X(r + 0.06), Y(schaleUnten));
  for (let x = r + 0.06; x <= sim.rim; x += 0.05) ctx2.lineTo(X(x), Y(innen(x)));
  ctx2.lineTo(X(sim.rim + 0.08), Y(randY + 0.04));
  ctx2.lineTo(X(aussen - 0.12), Y(randY + 0.04));
  ctx2.quadraticCurveTo(X(aussen), Y(randY + 0.04), X(aussen), Y(randY - 0.05));
  ctx2.lineTo(X(aussen), Y(schaleUnten));
  ctx2.closePath();
  const gr = ctx2.createLinearGradient(0, Y(randY), 0, Y(schaleUnten));
  gr.addColorStop(0, holzHell);
  gr.addColorStop(1, holz);
  ctx2.fillStyle = gr;
  ctx2.fill();
  ctx2.lineWidth = 2.5;
  ctx2.strokeStyle = F.linie;
  ctx2.lineJoin = "round";
  ctx2.stroke();
  ctx2.strokeStyle = holzDunkel;
  ctx2.lineWidth = 1.3;
  for (const dy of [0.18, 0.36]) {
    ctx2.beginPath();
    ctx2.moveTo(X(-aussen + 0.1), Y(schaleUnten + dy));
    ctx2.bezierCurveTo(X(-1.4), Y(schaleUnten + dy + 0.05), X(-0.9), Y(schaleUnten + dy - 0.04), X(-r - 0.12), Y(schaleUnten + dy + 0.02));
    ctx2.stroke();
  }
  const offen = sim.optionen.sockel;
  const xEnde = sim.xArc + sim.R + 0.8;
  rund(ctx2, X(-2.8), Y(sockelOben), (xEnde + 2.8) * k, 1.35 * k, 6);
  ctx2.fillStyle = offen ? "#d9a46666" : holz;
  ctx2.fill();
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  ctx2.beginPath();
  ctx2.moveTo(X(-2.8), Y(-1.4));
  ctx2.lineTo(X(xEnde), Y(-1.4));
  ctx2.lineWidth = 2;
  ctx2.strokeStyle = holzDunkel;
  ctx2.stroke();
  if (!offen) {
    ctx2.strokeStyle = holzDunkel;
    ctx2.lineWidth = 1.2;
    for (const dy of [0.45, 0.8]) {
      ctx2.beginPath();
      ctx2.moveTo(X(-2.5), Y(sockelOben - dy));
      ctx2.bezierCurveTo(X(0), Y(sockelOben - dy + 0.06), X(3), Y(sockelOben - dy - 0.08), X(xEnde - 0.3), Y(sockelOben - dy));
      ctx2.stroke();
    }
  }
  if (offen) kugelbahnInnenleben(ctx2, sim);
}

function kugelbahnInnenleben(ctx2: Ctx, sim: any) {
  const { mx, my, k } = sim.ansicht;
  const X = (x: number) => mx + x * k, Y = (y: number) => my - y * k;
  const aktiv = sim.zeit - sim.puls < 0.18 && sim.puls >= 0;
  const leer = sim.batt <= 0;
  rund(ctx2, X(-1.6), Y(-0.55), 2.4 * k, 0.75 * k, 8);
  ctx2.fillStyle = "#3b4744";
  ctx2.fill();
  ctx2.lineWidth = 2.5;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  const anteil = Math.min(1, sim.batt / sim.kapazitaet);
  rund(ctx2, X(-1.45), Y(-0.67), 2.1 * k * anteil, 0.5 * k, 5);
  ctx2.fillStyle = leer ? "#7c8582" : KONTEN.C.farbe;
  ctx2.fill();
  ctx2.fillStyle = F.linie;
  rund(ctx2, X(0.8), Y(-0.75), 0.12 * k, 0.35 * k, 2);
  ctx2.fill();
  ctx2.fillStyle = "#fff";
  ctx2.font = `600 ${0.26 * k}px system-ui, sans-serif`;
  ctx2.textAlign = "center";
  ctx2.textBaseline = "middle";
  ctx2.fillText("Batterie", X(-0.4), Y(-0.92));
  ctx2.fillStyle = aktiv ? F.gelb : "#c98b4f";
  rund(ctx2, X(sim.xB - 0.45), Y(-0.45), 0.9 * k, 0.9 * k, 6);
  ctx2.fill();
  ctx2.lineWidth = 2.5;
  ctx2.strokeStyle = F.linie;
  ctx2.stroke();
  ctx2.strokeStyle = "#8a5a2b";
  ctx2.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const x = X(sim.xB - 0.35 + i * 0.175);
    ctx2.beginPath();
    ctx2.moveTo(x, Y(-0.5));
    ctx2.lineTo(x, Y(-1.3));
    ctx2.stroke();
  }
  ctx2.beginPath();
  ctx2.moveTo(X(0.92), Y(-0.92));
  ctx2.bezierCurveTo(X(1.6), Y(-1.4), X(2.2), Y(-1.4), X(sim.xB - 0.45), Y(-0.9));
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = aktiv ? F.gelb : "#9a741b";
  ctx2.stroke();
  if (aktiv) {
    ctx2.strokeStyle = F.gelb;
    ctx2.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + (i - 1.5) * 0.45;
      ctx2.beginPath();
      ctx2.moveTo(X(sim.xB) + Math.cos(a) * 0.55 * k, Y(-0.85) + Math.sin(a) * 0.55 * k);
      ctx2.lineTo(X(sim.xB) + Math.cos(a) * 0.8 * k, Y(-0.85) + Math.sin(a) * 0.8 * k);
      ctx2.stroke();
    }
  }
}

function kugelbahnObjekt(ctx2: Ctx, sim: any, alpha = 1) {
  const { mx, my, k } = sim.ansicht;
  ctx2.save();
  ctx2.globalAlpha = alpha;
  kugel(ctx2, mx + sim.pos.x * k, my - sim.pos.y * k, sim.r * k, F.stahl);
  ctx2.restore();
}

// ---------------------------------------------------------------------------
// Wärmebild-Gitter und Gesamtbild

const heatCanvas = new WeakMap<Waerme, HTMLCanvasElement>();

/** Farbverlauf violett → rot → orange → gelb-weiß aus dem Wärmegitter */
function zeichneWaermeGitter(ctx2: Ctx, waerme: Waerme, skala = 0.6) {
  if (typeof document === "undefined") return;
  let c = heatCanvas.get(waerme);
  if (!c) { c = Object.assign(document.createElement("canvas"), { width: waerme.w, height: waerme.h }); heatCanvas.set(waerme, c); }
  const g = c.getContext("2d")!, bild = g.createImageData(waerme.w, waerme.h), d = bild.data;
  const stufen = [[0, 70, 30, 150], [0.12, 92, 30, 150], [0.3, 190, 30, 110], [0.5, 240, 80, 40], [0.72, 255, 175, 20], [1, 255, 250, 210]];
  for (let i = 0; i < waerme.f.length; i++) {
    const t = 1 - Math.exp(-waerme.f[i] * skala);
    let j = 1;
    while (j < stufen.length - 1 && t > stufen[j][0]) j++;
    const [t0, r0, g0, b0] = stufen[j - 1], [t1, r1, g1, b1] = stufen[j], u = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
    d[4 * i] = r0 + (r1 - r0) * u;
    d[4 * i + 1] = g0 + (g1 - g0) * u;
    d[4 * i + 2] = b0 + (b1 - b0) * u;
    d[4 * i + 3] = 205 * Math.min(1, t * 4) ** 0.7;
  }
  g.putImageData(bild, 0, 0);
  ctx2.save();
  ctx2.imageSmoothingEnabled = true;
  ctx2.drawImage(c, 0, 0, BREITE, HOEHE);
  ctx2.restore();
}

const SZENE: Record<SceneId, (ctx2: Ctx, sim: any) => void> = {
  skatepark: skateparkSzene, pendel: pendelSzene, achterbahn: achterbahnSzene, flummi: flummiSzene,
  trampolin: trampolinSzene, federpendel: federpendelSzene, kugelbahn: kugelbahnSzene,
  bogen: bogenSzene, aufziehauto: aufziehautoSzene, fahrrad: fahrradSzene,
};
const OBJEKT: Record<SceneId, (ctx2: Ctx, sim: any, alpha?: number) => void> = {
  skatepark: skateparkObjekt, pendel: pendelObjekt, achterbahn: achterbahnObjekt, flummi: flummiObjekt,
  trampolin: trampolinObjekt, federpendel: federpendelObjekt, kugelbahn: kugelbahnObjekt,
  bogen: bogenObjekt, aufziehauto: aufziehautoObjekt, fahrrad: fahrradObjekt,
};

/** Sichtfenster der Szene in Logik-Pixeln (Standard: die ganze Fläche 1200 × 700) */
export function sichtRahmen(sim: Sim): Rahmen {
  return sim.rahmen ?? { x0: 0, y0: 0, x1: BREITE, y1: HOEHE };
}

/**
 * Szene zeichnen: Hintergrund, Boden, Zollstock, Szene, Stellen und das bewegte Objekt (bzw. Wärmebild). Der Aufrufer legt die
 * Abbildung (Logik-Pixel → Bildschirm) vorher fest; das Sichtfenster `rahmen` wird für Hintergrund und Boden gebraucht.
 */
export function zeichneSzene(ctx2: Ctx, sim: Sim, { marken = true, aktiv = -1, waermebild = false, lineal: mitLineal = true, bahn = true, legende = true, rahmen = sichtRahmen(sim) }: { marken?: boolean; aktiv?: number; waermebild?: boolean; lineal?: boolean; bahn?: boolean; legende?: boolean; rahmen?: Rahmen } = {}) {
  Object.assign(OPT, { lineal: mitLineal, bahn, legende, ...rahmen });
  const id = sim.id as SceneId;
  SZENE[id](ctx2, sim);
  if (waermebild) {
    OBJEKT[id](ctx2, sim);
    waermeAnsicht(ctx2, sim);
    if (marken) zeichneMarken(ctx2, sim, aktiv);
    return;
  }
  if (marken) zeichneMarken(ctx2, sim, aktiv);
  OBJEKT[id](ctx2, sim);
}
