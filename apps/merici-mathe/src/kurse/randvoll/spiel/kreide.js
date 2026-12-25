// Rechnungen auf Leinwand: echte Brüche in der Matheschrift, für Krüge, Kellen und den Schnitt durch einen geplatzten Krug.
import { alsBruch, alsDezimal, hauptnenner, summe } from "./regeln.js";

const SCHRIFT = '"Mathe", "Latin Modern Math", serif';
const setze = (c, gr) => (c.font = `${gr}px ${SCHRIFT}`);
const KOMMA = 1.32; // Dezimalzahlen stehen einzeilig, darum größer als die Zahlen im Bruch
const gross = (t, gr) => (typeof t === "string" && t.includes(",") ? gr * KOMMA : gr);

/** Teile einer Formel: { z, n } Bruch, "text" Zahl oder Zeichen */
function masse(c, t, gr) {
  setze(c, gross(t, gr));
  if (typeof t === "string") return "+=".includes(t) ? c.measureText(t).width + gr * 0.36 : c.measureText(t).width;
  return Math.max(c.measureText(t.z).width, c.measureText(t.n).width) + gr * 0.22;
}
export const breite = (c, teile, gr) => teile.reduce((b, t) => b + masse(c, t, gr), 0);
export const HOCH = 2.02; // Höhe eines Bruchs in Schriftgrößen
/** Formel mit der Mitte bei x, y. fett: zusätzliche Strichstärke in Schriftgrößen */
export function formel(c, teile, x, y, gr, farbe, fett = 0.03) {
  setze(c, gr);
  c.fillStyle = c.strokeStyle = farbe;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.lineJoin = "round";
  let l = x - breite(c, teile, gr) / 2;
  const schreib = (t, tx, ty) => {
    c.lineWidth = gr * fett;
    if (fett) c.strokeText(t, tx, ty);
    c.fillText(t, tx, ty);
  };
  for (const t of teile) {
    const b = masse(c, t, gr),
      m = l + b / 2;
    setze(c, gross(t, gr));
    if (typeof t === "string") schreib(t, m, y + gross(t, gr) * 0.33);
    else {
      schreib(t.z, m, y - gr * 0.19);
      schreib(t.n, m, y + gr * 0.87);
      c.fillRect(l + gr * 0.05, y - gr * 0.035, b - gr * 0.1, gr * 0.07);
    }
    l += b;
  }
}
/** Kelle, wie sie dasteht: Bruch oder Dezimalzahl */
export const teil = (k) => (k.dezimal ? k.text : { z: String(k.z), n: String(k.n) });
export const bruchTeil = (b) => ({ z: String(b.z), n: String(b.n) });
/** Schon zusammengezählte Kellen: nur Dezimalzahlen bleiben Dezimalzahl, sonst Bruch mit Hauptnenner */
export function gruppe(kellen) {
  if (kellen.length === 1) return teil(kellen[0]);
  return kellen.every((k) => k.dezimal) ? alsDezimal(summe(kellen)) : bruchTeil(alsBruch(summe(kellen), hauptnenner(kellen)));
}
const mitPlus = (l) => l.flatMap((t, i) => (i ? ["+", t] : [t]));

let staub = null;
/** Kreide ist nie ganz deckend: feine Lücken */
function kreidig(c, b, h) {
  if (!staub) {
    staub = document.createElement("canvas");
    staub.width = staub.height = 256;
    const s = staub.getContext("2d");
    for (let i = 0; i < 2600; i++) {
      s.fillStyle = `rgba(0,0,0,${0.1 + Math.random() * 0.4})`;
      s.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.4, 1 + Math.random() * 1.2);
    }
  }
  c.save();
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = c.createPattern(staub, "repeat");
  c.fillRect(0, 0, b, h);
  c.restore();
}

/**
 * Krug beschriften. was: { teile (Kellen oder zusammengefasste Brüche), summe: Teil oder null, voll }, fort: 0 bis 1, so viel ist schon geschrieben.
 * klein: am Handy steht nur das Ergebnis groß auf dem Krug, die Rechnung dazu im Bedienfeld
 */
export function maleKrug(c, b, h, { teile, summe, voll }, fort = 1, klein = false) {
  c.clearRect(0, 0, b, h);
  if (!teile.length) return;
  const KREIDE = "#fbf6e6", GELB = "#ffd873", R = b * 0.94;
  c.save();
  c.beginPath();
  c.rect(0, 0, b, h);
  c.clip();
  if (summe && klein) {
    c.save();
    c.beginPath();
    c.rect(0, 0, b * fort, h);
    c.clip();
    const gr = h * 0.31;
    formel(c, summe, b / 2, h * 0.5, Math.min(gr, (gr * R) / breite(c, summe, gr)), voll ? GELB : KREIDE, 0.04);
    c.restore();
  } else if (summe) {
    const oben = mitPlus(teile);
    const g1 = Math.min(h * 0.2, (h * 0.2 * R) / breite(c, oben, h * 0.2));
    formel(c, oben, b / 2, h * 0.225, g1, KREIDE);
    c.save();
    c.beginPath();
    c.rect(0, h * 0.44, b * fort, h); // das Ergebnis wird von links nach rechts geschrieben
    c.clip();
    const unten = ["=", ...summe];
    const g2 = Math.min(h * 0.235, (h * 0.235 * R) / breite(c, unten, h * 0.235));
    formel(c, unten, b / 2 - g2 * 0.2, h * 0.715, g2, voll ? GELB : KREIDE, 0.04);
    c.restore();
  } else {
    // ohne Ergebnis: eine große Zahl oder bis zu zwei Zeilen
    const zeilen = teile.length <= 3 ? [teile] : [teile.slice(0, Math.ceil(teile.length / 2)), teile.slice(Math.ceil(teile.length / 2))];
    const g = Math.min(...zeilen.map((z) => {
      const gr = h * (teile.length === 1 ? 0.31 : teile.length === 2 ? (klein ? 0.3 : 0.26) : zeilen.length === 1 ? 0.25 : 0.2);
      return Math.min(gr, (gr * R) / breite(c, [...mitPlus(z), ...(zeilen.length > 1 ? ["+"] : [])], gr));
    }));
    zeilen.forEach((z, i) => {
      const f = mitPlus(z);
      if (i < zeilen.length - 1) f.push("+");
      formel(c, f, b / 2, h * (zeilen.length === 1 ? 0.5 : i ? 0.75 : 0.26), g, KREIDE);
    });
  }
  c.restore();
  kreidig(c, b, h);
}
