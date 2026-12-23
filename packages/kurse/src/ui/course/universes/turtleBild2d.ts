import { HALF, mergeSegments, type TurtleSeg } from "../../../course/universes/turtle";
import { LOOK_COLORS, pageLook } from "../gardenAssets/nutrottoLook";
import { FARBE, istDunkel, zufall } from "../welt";
import { maleLatte } from "./turtleLatte";
import { farbeVon, SCHEIN } from "./turtleLinien";
import { KOPF, LAENGE, laufFeld, LATTE, rahmen, schwenk, strichbreite, umriss, wunsch, ZAUN_ABSTAND, type Rahmen } from "./turtlePlan";

/** Ein Bild des 2D-Rückfalls (ohne WebGL): derselbe Sandplatz wie in 3D, von genau oben gezeichnet. */
export interface Bild2d {
  lines: TurtleSeg[];
  pose: { x: number; y: number; heading: number };
  pen: boolean;
  colour: string;
  cheer?: boolean;
}
type G = CanvasRenderingContext2D;
const KONTUR = "#2b2218";

/** Wellige Kante: verschiebt einen Punkt der Uferlinie um wenige dp */
const welle = (t: number) => Math.sin(t * 0.045) * 4 + Math.sin(t * 0.11 + 2) * 2.2;

/** Ufer in px: Wiese links und unten, Fluss oben und rechts, dazwischen der Sand */
function ufer(g: G, r: Rahmen, b: number, h: number, feld: { x: number; y: number; b: number; h: number }): void {
  const dunkel = istDunkel();
  const { s } = r;
  const [links, rechts, oben, unten] = [feld.x, feld.x + feld.b, feld.y, feld.y + feld.h];
  g.fillStyle = dunkel ? "#5d7f4a" : FARBE.gras;
  g.fillRect(0, 0, b, h);
  // Fluss mit nassem Sand und Schaumkante
  const strand = (versatz: number) => {
    const ecke = 46 * s;
    const [ru, ro] = [rechts + (6 + versatz) * s, oben - (6 + versatz) * s];
    g.beginPath();
    g.moveTo(-10, -10);
    g.lineTo(-10, ro);
    for (let x = 0; x < ru - ecke; x += 6 * s) g.lineTo(x, ro - welle(x / s) * s);
    g.quadraticCurveTo(ru, ro, ru + welle(0) * s, ro + ecke);
    for (let y = ro + ecke; y < h + 10; y += 6 * s) g.lineTo(ru + welle((y - ro - ecke) / s) * s, y);
    g.lineTo(b + 10, h + 10);
    g.lineTo(b + 10, -10);
    g.closePath();
  };
  g.fillStyle = dunkel ? "#c9a179" : "#f0dcae";
  g.fillRect(links - 4 * s, oben - 30 * s, b, unten - oben + 34 * s + LATTE.unten * s);
  for (const [v, f] of [[-9, dunkel ? "#94683f" : "#cfa86f"], [2, FARBE.schaum], [5.5, dunkel ? "#3f8094" : FARBE.wasserHell], [30, dunkel ? "#2b667c" : FARBE.wasserTief]] as const) { strand(v); g.fillStyle = f; g.fill(); }
  // Steine und Halme an der Wiesenkante
  const stein = (x: number, y: number, k: number) => {
    g.fillStyle = [FARBE.stein, FARBE.steinHell, "#c9b99c", FARBE.steinDunkel][k % 4];
    g.strokeStyle = "rgba(60,50,40,.35)";
    g.lineWidth = s;
    g.beginPath();
    g.ellipse(x, y, (7 + zufall(k) * 3) * s, (5 + zufall(k * 3) * 2) * s, zufall(k * 5) * 3, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  };
  let k = 0;
  for (let y = oben + 40 * s; y < h; y += (18 + zufall(k) * 12) * s) stein(links - (LATTE.links + 10) * s, y, k++);
  for (let x = links - LATTE.links * s; x < rechts - 8 * s; x += (18 + zufall(k) * 14) * s) stein(x, unten + (LATTE.unten + 11) * s, k++);
}

function schildkroete(g: G, k: number, pinsel: { x: number; y: number }, bild: Bild2d): void {
  g.lineJoin = g.lineCap = "round";
  g.lineWidth = 0.55;
  g.strokeStyle = KONTUR;
  const rund = (x: number, y: number, rx: number, ry: number, f: string, w = 0, rand = true) => { g.beginPath(); g.ellipse(x, y, rx, ry, w, 0, Math.PI * 2); g.fillStyle = f; g.fill(); if (rand) g.stroke(); };
  g.scale(k, k);
  for (const s of [-1, 1]) { rund(s * 9, -3.4, 4.6, 1.9, "#8ccb5e", s * 0.55); rund(s * 5.4, 7, 2.9, 1.5, "#8ccb5e", s * 0.95); }
  rund(0, 8.4, 1, 1.6, "#8ccb5e");
  rund(0, -9.6, 2.5, 3.2, "#8ccb5e");
  for (const s of [-1, 1]) { rund(s * 1.5, -10.5, 0.95, 1.05, FARBE.weiss, 0, false); rund(s * 1.6, -10.9, 0.55, 0.6, KONTUR, 0, false); }
  rund(0, 0, 7.4, 7.4, FARBE.creme);
  rund(0, 0, 6.5, 6.5, FARBE.petrolDunkel, 0, false);
  for (let i = -1; i < 6; i++) {
    const [x, y] = i < 0 ? [0, 0] : [Math.sin((i * Math.PI) / 3) * 4.3, -Math.cos((i * Math.PI) / 3) * 4.3];
    for (const [r, f] of [[1.95, "#37a99a"], [1.05, i % 2 ? FARBE.gelb : "#8fdcb4"]] as const) { g.beginPath(); for (let e = 0; e < 6; e++) g.lineTo(x + Math.sin((e * Math.PI) / 3) * r, y - Math.cos((e * Math.PI) / 3) * r); g.closePath(); g.fillStyle = f; g.fill(); }
  }
  // Pinsel: von der Spitze zur rechten Pfote, gehoben kürzer im Bild und mit Abstand zum Ring im Sand
  const [hx, hy] = [2.6, -1.6];
  const l = Math.hypot(hx - pinsel.x, hy - pinsel.y) || 1;
  const [ux, uy] = [(hx - pinsel.x) / l, (hy - pinsel.y) / l];
  const ab = bild.pen ? 0 : 3.4;
  const strecke = (von: number, bis: number, dick: number, f: string) => { g.beginPath(); g.moveTo(pinsel.x + ux * von, pinsel.y + uy * von); g.lineTo(pinsel.x + ux * bis, pinsel.y + uy * bis); g.lineWidth = dick; g.strokeStyle = f; g.stroke(); };
  const lang = l + 1.6;
  strecke(ab, ab + lang, 1.7, KONTUR);
  strecke(ab + 3, ab + lang, 1.1, FARBE.segel);
  strecke(ab + 2.6, ab + 3.6, 1.3, FARBE.messing);
  strecke(ab + 0.3, ab + 2.2, 1.3, farbeVon(bild.colour));
  // Reiter: Körper, Schal, Kopf mit Ohren und Schnauze
  const look = pageLook();
  const c = LOOK_COLORS[look];
  g.lineWidth = 0.45;
  g.strokeStyle = KONTUR;
  const arm = (x: number, y: number, tx: number, ty: number) => { for (const [d, f] of [[1.7, KONTUR], [1.1, c.fur]] as const) { g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.lineWidth = d; g.strokeStyle = f; g.stroke(); } g.lineWidth = 0.45; g.strokeStyle = KONTUR; rund(tx, ty, 0.75, 0.75, c.furDark); };
  if (bild.cheer) { arm(-1.6, 0.4, -4.6, -4.2); arm(1.6, 0.4, 4.6, -4.2); } else { arm(-1.6, 0.4, -2.9, -2.2); arm(1.6, 0.4, hx, hy); }
  g.beginPath(); g.moveTo(0, 2.6); g.quadraticCurveTo(1.6, 4.6, 0.4, 6.4); g.lineWidth = 0.8; g.strokeStyle = c.furDark; g.stroke();
  g.lineWidth = 0.45; g.strokeStyle = KONTUR;
  rund(0, 1, 2.3, 2.6, c.fur);
  rund(0, -0.7, 2.1, 1.1, c.scarf);
  for (const s of [-1, 1]) rund(s * 1.7, -1.4, 0.7, 0.7, c.furDark);
  if (look === "nutrina") { rund(-1.8, -1.5, 0.9, 0.9, "#d4524a"); rund(-1.8, -1.5, 0.35, 0.35, FARBE.gelb, 0, false); }
  rund(0, -1.9, 1.95, 1.8, c.fur);
  rund(0, -3.2, 1.05, 0.8, c.muzzle);
  rund(0, -3.8, 0.35, 0.25, KONTUR, 0, false);
  if (bild.cheer) for (let i = 0; i < 7; i++) {
    const w = (i / 7) * Math.PI * 2;
    g.beginPath();
    for (let e = 0; e < 10; e++) { const [a, r] = [(e * Math.PI) / 5, e % 2 ? 0.6 : 1.4]; g.lineTo(Math.cos(w) * 11.5 + Math.sin(a) * r, Math.sin(w) * 11.5 - Math.cos(a) * r); }
    g.closePath();
    g.fillStyle = FARBE.gelb;
    g.fill();
    g.stroke();
  }
}

/** Zeichnet Ufer, Raster, Zielfigur, eigene Linien und die Schildkröte. `oben`: Platz für die Leiste in px. */
export function male(canvas: HTMLCanvasElement, bild: Bild2d, ziel: TurtleSeg[], bunt: boolean, zaun: number | undefined, oben: number): void {
  const [b, h] = [canvas.clientWidth, canvas.clientHeight];
  const g = canvas.getContext("2d");
  if (!b || !h || !g) return;
  const dichte = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(b * dichte) || canvas.height !== Math.round(h * dichte)) { canvas.width = Math.round(b * dichte); canvas.height = Math.round(h * dichte); }
  g.setTransform(dichte, 0, 0, dichte, 0, 0);
  const { pose, lines } = bild;
  const r = rahmen(wunsch(umriss(ziel, { x: pose.x, y: pose.y, lines }, zaun)), b, h, oben, 1, zaun !== undefined);
  const { s, proSchritt: p, sand } = r;
  const [X, Y] = [(x: number) => b / 2 + (x - r.mx) * p, (y: number) => (h + oben) / 2 - (y - r.my) * p];
  const feld = { x: X(sand.minX), y: Y(sand.maxY), b: (sand.maxX - sand.minX) * p, h: (sand.maxY - sand.minY) * p };
  ufer(g, r, b, h, feld);
  // Raster alle 50 Schritte, dazwischen fein alle 10; Achsen kräftiger
  const linie = (x1: number, y1: number, x2: number, y2: number) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  g.save();
  g.beginPath();
  g.rect(feld.x, feld.y, feld.b, feld.h);
  g.clip();
  for (let v = -HALF; v <= HALF; v += 10) {
    if (v % 50 && 10 * p < 12) continue;
    g.strokeStyle = v === 0 ? "rgba(255,248,226,.9)" : v % 50 ? "rgba(138,99,53,.13)" : "rgba(138,99,53,.38)";
    g.lineWidth = (v === 0 ? 2.6 : 1.2) * s;
    linie(X(v), Y(-HALF), X(v), Y(HALF));
    linie(X(-HALF), Y(v), X(HALF), Y(v));
  }
  g.restore();
  for (const hoch of [false, true]) {
    g.save();
    g.translate(feld.x - LATTE.links * s, hoch ? feld.y - KOPF.hoch * s : feld.y + feld.h);
    g.scale(s, s);
    maleLatte(g, { hoch, von: hoch ? sand.minY : sand.minX - LATTE.links * r.dp, bis: hoch ? sand.maxY + KOPF.hoch * r.dp : sand.maxX + KOPF.quer * r.dp, dp: r.dp, proSchritt: p, s });
    g.strokeStyle = FARBE.holzDunkel;
    g.lineWidth = 1.4;
    g.strokeRect(0, 0, hoch ? LATTE.links : feld.b / s + LATTE.links + KOPF.quer, hoch ? feld.h / s + KOPF.hoch : LATTE.unten);
    g.restore();
  }
  if (zaun !== undefined) {
    // Grenze als Linie im Sand, der Zaun steht etwas außerhalb
    for (const [d, f] of [[4.4, FARBE.creme], [1.8, FARBE.rot]] as const) { g.lineWidth = d * s; g.strokeStyle = f; g.strokeRect(X(-zaun), Y(zaun), 2 * zaun * p, 2 * zaun * p); }
    const aussen = zaun + ZAUN_ABSTAND * r.dp;
    g.strokeStyle = FARBE.holz;
    g.lineWidth = 4 * s;
    g.strokeRect(X(-aussen), Y(aussen), 2 * aussen * p, 2 * aussen * p);
    const n = Math.max(4, Math.round((2 * aussen) / (34 * r.dp)));
    g.fillStyle = FARBE.rot;
    for (let i = 0; i <= n; i++) { const v = -aussen + (2 * aussen * i) / n; for (const [x, y] of [[v, aussen], [v, -aussen], [aussen, v], [-aussen, v]]) g.fillRect(X(x) - 3.4 * s, Y(y) - 3.4 * s, 6.8 * s, 6.8 * s); }
  }
  g.lineCap = g.lineJoin = "round";
  const dick = strichbreite(ziel, r.dp) * p;
  const eigene = (deckt = 1) => {
    // Dunkler Rand, darüber die Farbe: klar vom Sand abgehoben
    for (const l of lines) for (const [d, f, a] of [[1, "#241a12", 0.55], [0.72, farbeVon(l.colour), 1]] as const) { g.globalAlpha = a * deckt; g.lineWidth = d * dick; g.strokeStyle = f; linie(X(l.x1), Y(l.y1), X(l.x2), Y(l.y2)); }
    g.globalAlpha = 1;
  };
  const spur = () => {
    for (const l of mergeSegments(ziel, bunt)) for (const [d, f] of [[5.4, FARBE.segel], [2.8, bunt ? farbeVon(l.colour) : istDunkel() ? "#5b2c10" : "#8a4f24"]] as const) {
      const lang = Math.hypot(l.x2 - l.x1, l.y2 - l.y1) * p;
      const n = Math.max(1, Math.round((lang + 6 * s) / (15 * s)));
      const strich = (lang + 6 * s) / n - 6 * s;
      if (n === 1 && lang < 15 * s) { g.setLineDash([lang * 0.5, lang]); g.lineDashOffset = -lang * 0.25; }
      else { g.setLineDash([Math.max(1, strich - 2.6 * s), 8.6 * s]); g.lineDashOffset = -1.3 * s; }
      g.lineWidth = d * s;
      g.strokeStyle = f;
      linie(X(l.x1), Y(l.y1), X(l.x2), Y(l.y2));
    }
    g.setLineDash([]);
  };
  spur();
  eigene();
  const k = (LAENGE * s) / 23.4;
  const winkel = schwenk(pose.x, pose.y, pose.heading, LAENGE * r.dp, laufFeld(pose.x, pose.y, r.dp, zaun, { minX: r.mx - r.breite / 2, maxX: r.mx + r.breite / 2, minY: r.my - r.hoehe / 2, maxY: r.my + r.hoehe / 2 }));
  const weit = Math.cos(winkel) < 0 ? 10.4 : 11.6 + 2.8 * Math.cos(winkel);
  const pinsel = { x: Math.sin(winkel) * weit, y: -Math.cos(winkel) * weit };
  if (!bild.pen) for (const [rad, f] of [[6.2, FARBE.segel], [4.4, farbeVon(bild.colour)]] as const) { g.beginPath(); g.arc(X(pose.x), Y(pose.y), rad * s, 0, Math.PI * 2); g.lineWidth = 2 * s; g.strokeStyle = f; g.stroke(); }
  g.save();
  g.translate(X(pose.x), Y(pose.y));
  g.rotate((pose.heading * Math.PI) / 180);
  g.translate(-pinsel.x * k, -pinsel.y * k);
  schildkroete(g, k, pinsel, bild);
  g.restore();
  // Verdeckte Linien scheinen durch den Panzer, der Reiter in der Mitte bleibt frei.
  g.save();
  const w = (pose.heading * Math.PI) / 180;
  g.beginPath();
  const [px, py] = [X(pose.x) - (pinsel.x * Math.cos(w) - pinsel.y * Math.sin(w)) * k, Y(pose.y) - (pinsel.x * Math.sin(w) + pinsel.y * Math.cos(w)) * k];
  for (const rad of [7.4, 3.9]) { g.moveTo(px + rad * k, py); g.arc(px, py, rad * k, 0, Math.PI * 2); }
  g.clip("evenodd");
  g.globalAlpha = SCHEIN;
  spur();
  eigene(SCHEIN);
  g.restore();
}
