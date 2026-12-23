import { HALF } from "../../../course/universes/turtle";
import { FARBE } from "../welt";
import { KOPF, LATTE, zahl, zahlenschritt } from "./turtlePlan";

/** Ausschnitt einer Messlatte: `hoch` = y-Achse links, sonst x-Achse unten; `von` bis `bis` in Schritten, am Ende der Kopf mit dem Namen */
export interface LattenTeil { hoch: boolean; von: number; bis: number; dp: number; proSchritt: number; s: number }

/** Länge der Teilstriche mit Zahl in dp */
const STRICH = 6;

/**
 * Malt eine Messlatte aus Holz (3D als Bild, 2D direkt), Einheit dp, Ursprung links oben. Hier stehen alle Zahlen der Achsen, nie
 * zwischen den Linien der Zeichnung.
 */
export function maleLatte(g: CanvasRenderingContext2D, { hoch, von, bis, dp, proSchritt, s }: LattenTeil): void {
  const breit = hoch ? LATTE.links : LATTE.unten;
  const lang = (bis - von) / dp;
  const [b, h] = hoch ? [breit, lang] : [lang, breit];
  g.fillStyle = "#f0cd97";
  g.fillRect(0, 0, b, h);
  g.lineWidth = 0.8;
  g.strokeStyle = "rgba(151,98,58,.2)";
  for (let i = 1; i < 4; i++) { g.beginPath(); for (let t = 0; t <= lang; t += 12) { const q = (breit * i) / 4 + Math.sin(t * 0.03 + i * 2) * 1.4; if (hoch) g.lineTo(q, t); else g.lineTo(t, q); } g.stroke(); }
  const ort = (v: number) => (hoch ? (bis - v) / dp : (v - von) / dp);
  const strich = (v: number, l: number, dicke: number, ton: string) => { const t = ort(v); g.fillStyle = ton; if (hoch) g.fillRect(b - l, t - dicke / 2, l, dicke); else g.fillRect(t - dicke / 2, 0, dicke, l); };
  const kopf = hoch ? KOPF.hoch : KOPF.quer;
  // Kopf: dunkleres Endstück nur für den Namen der Achse, so bleibt für jede Zahl Platz
  g.fillStyle = "#dcae70";
  if (hoch) g.fillRect(0, 0, b, kopf); else g.fillRect(lang - kopf, 0, kopf, h);
  const sandAb = hoch ? von : von + LATTE.links * dp;
  if (10 * proSchritt >= 6 * s) for (let v = Math.max(-HALF, Math.ceil(sandAb / 10) * 10); v <= Math.min(HALF, bis - kopf * dp); v += 10) strich(v, 3.4, 1, "#a9794a");
  const takt = zahlenschritt(proSchritt, s);
  // Auf dem Handy ist 1 dp kleiner als 1 px: Die Zahlen bleiben trotzdem lesbar.
  const schrift = (gross: number) => void (g.font = `800 ${gross}px "DM Sans Variable", system-ui, sans-serif`);
  const gross = Math.max(13.5, 11 / s);
  schrift(gross);
  // Links bleibt neben der breitesten Zahl auf beiden Seiten Luft: zur Brettkante und zum Teilstrich.
  if (hoch) schrift(gross * Math.min(1, (b - STRICH - 6) / g.measureText(zahl(-HALF)).width));
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (let v = -HALF; v <= HALF; v += 50) {
    const t = ort(v);
    if (t < (hoch ? kopf + 4 : LATTE.links) || t > lang - (hoch ? 4 : kopf + 4)) continue;
    // Reicht der Platz vor dem Kopf nicht für die ganze Zahl, bleibt nur der Strich.
    const passt = hoch || t + g.measureText(zahl(v)).width / 2 + 2 <= lang - kopf;
    if (v % takt || !passt) { strich(v, 4.6, 1.2, "#8a5d34"); continue; }
    strich(v, STRICH, v === 0 ? 2.6 : 1.7, v === 0 ? FARBE.rotDunkel : FARBE.tinte);
    g.fillStyle = v === 0 ? FARBE.rotDunkel : FARBE.tinte;
    g.fillText(zahl(v), hoch ? (b - STRICH) / 2 : t, hoch ? Math.min(lang - 8, Math.max(kopf + 8, t)) + 0.8 : breit / 2 + 3.4);
  }
  // Name der Achse mit Pfeil am Ende: x nach rechts, y nach oben
  g.fillStyle = g.strokeStyle = FARBE.petrolDunkel;
  g.font = 'italic 800 14px "DM Sans Variable", system-ui, sans-serif';
  const [x, y] = hoch ? [b / 2 - 5, kopf / 2 + 1] : [lang - 19, breit / 2 + 1];
  g.fillText(hoch ? "y" : "x", x, y);
  g.lineWidth = 2;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  if (hoch) { g.moveTo(x + 11, y + 6); g.lineTo(x + 11, y - 6); g.moveTo(x + 7.5, y - 2.5); g.lineTo(x + 11, y - 6.5); g.lineTo(x + 14.5, y - 2.5); }
  else { g.moveTo(x + 7, y + 1); g.lineTo(x + 15, y + 1); g.moveTo(x + 11.5, y - 2.5); g.lineTo(x + 15.5, y + 1); g.lineTo(x + 11.5, y + 4.5); }
  g.stroke();
}
