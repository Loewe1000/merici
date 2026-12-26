// Das Aussehen der Halle: ein Industrieplakat der sechziger Jahre, hell gedruckt.
//
// Was Bedeutung hat, ist kräftig: das Band, die vier Rechenarten, das violette x.
// Alles andere — Boden, Fabrik im Hintergrund, die blasse Sonne — bleibt zart,
// damit der Weg das Auffälligste auf dem Bild ist.

import { liesMaschine, maschinenText } from "./band.js";
import { BREITE, TIEFE, punktAuf } from "./netz.js";
import { schreibe } from "./flaeche.js";

const TINTE = "#12343d";
const WEISS = "#ffffff";
const X = "#6a35a3";
const GRUND = { himmel: "#a6dcd2", sonne: "#fbeec2", fern: "#93d0c5", nah: "#7fc3b7", platte: "#eef8f3", muster: "#e0f1ea", schatten: "#8bcabf" };
const BAND = { rand: TINTE, mitte: "#2d7580", steg: "#4b939c" };
const FARBE = { "+": ["#3b8edb", "#2467a8"], "-": ["#ffc53a", "#e39a10"], "*": ["#ef5a43", "#bf3826"], ":": ["#6bb343", "#46862a"] };
const S = { schrift: '700 {px}px "Jost", sans-serif', farbe: TINTE, xFarbe: X };

const kreis = (g, x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const viertel = (g, x, y, r, w, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, w, w + Math.PI / 2); g.fill(); };
const kasten = (g, x, y, b, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, b, h, r); g.fill(); };
const form = (g, d, f) => { g.fillStyle = f; g.fill(new Path2D(d)); };
const weich = (t) => t * t * (3 - 2 * t);

// Das Muster einer Maschine zeigt ihr Rechenzeichen noch einmal groß, hinter dem
// Schild: So unterscheiden sich die vier auch ohne Farbe.
const MUSTER = {
  "+": (g, f) => { for (let i = 0; i < 4; i++) viertel(g, i % 3 ? 47 : -47, i < 2 ? -47 : 47, 35, (i * Math.PI) / 2, f); },
  "-": (g, f) => { g.fillStyle = f; g.fillRect(-47, -47, 94, 23); g.fillRect(-47, 24, 94, 23); },
  "*": (g, f) => { for (const x of [-33, 33]) for (const y of [-33, 33]) kreis(g, x, y, 11, f); },
  ":": (g, f) => { g.fillStyle = f; g.fillRect(0, -47, 47, 94); },
};

/** Fabriken am Horizont, Ton in Ton. Der Verlauf hängt nur vom Ort ab. */
function fabriken(g, x0, x1, y, h, f, versatz) {
  const b = h * 2.6;
  for (let i = Math.floor((x0 - versatz) / b); i * b + versatz < x1; i++) {
    const x = i * b + versatz;
    const art = ((i % 3) + 3) % 3;
    g.fillStyle = f;
    if (art === 0) { // Sheddach
      g.fillRect(x, y - h * 0.45, h * 1.8, h * 0.45);
      for (let k = 0; k < 3; k++) form(g, `M${x + k * h * 0.6} ${y - h * 0.44}L${x + (k + 1) * h * 0.6} ${y - h * 0.8}V${y - h * 0.44}Z`, f);
      g.fillRect(x + h * 1.95, y - h * 1.15, h * 0.17, h * 1.15);
      g.fillRect(x + h * 2.22, y - h * 0.95, h * 0.17, h * 0.95);
    } else if (art === 1) { // Tanks
      for (const [k, r] of [[0.45, 0.42], [1.4, 0.42]]) { g.beginPath(); g.arc(x + h * k, y - h * 0.4, h * r, Math.PI, 0); g.fill(); g.fillRect(x + h * (k - r), y - h * 0.41, h * 2 * r, h * 0.41); }
      g.fillRect(x + h * 1.98, y - h * 0.62, h * 0.5, h * 0.62);
    } else { // Halle mit Turm
      g.beginPath(); g.arc(x + h * 0.9, y, h * 0.75, Math.PI, 0); g.fill();
      g.fillRect(x + h * 1.75, y - h * 0.95, h * 0.42, h * 0.95);
      form(g, `M${x + h * 1.7} ${y - h * 0.94}L${x + h * 1.96} ${y - h * 1.2}L${x + h * 2.22} ${y - h * 0.94}Z`, f);
    }
  }
}

export const stil = {
  boden(g, { x0, y0, x1, y1, level }) {
    g.fillStyle = GRUND.himmel;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    const [l, o, b, h] = [-50, -50, BREITE * 100, TIEFE * 100];
    kreis(g, x1 - 150, Math.min(o + 40, y0 + 330), 330, GRUND.sonne);
    const hoch = Math.max(90, Math.min(260, (y1 - (o + h)) * 0.95));
    fabriken(g, x0, x1, y1, hoch, GRUND.fern, 60);
    fabriken(g, x0, x1, y1, hoch * 0.62, GRUND.nah, -140);

    // Der Hallenboden mit der Rampe, auf der die Pakete warten.
    const rampe = [-150, level.tor[1] * 100 - 222, 130, 276, 18];
    kasten(g, rampe[0] + 10, rampe[1] + 12, rampe[2], rampe[3], 18, GRUND.schatten);
    kasten(g, l - 6, o + 6, b + 24, h + 18, 26, GRUND.schatten);
    kasten(g, ...rampe, GRUND.platte);
    kasten(g, l - 12, o - 12, b + 24, h + 24, 26, GRUND.platte);
    for (let c = 0; c < BREITE; c++) for (let r = 0; r < TIEFE; r++) {
      const [x, y] = [c * 100 - 50, r * 100 - 50];
      const w = (c + r) % 2 ? 0 : 2;
      viertel(g, x + (w ? 97 : 3), y + (w ? 97 : 3), 94, (w * Math.PI) / 2, GRUND.muster);
    }
  },
  band(g, p, { bruecke }) {
    g.lineCap = "butt";
    g.lineJoin = "round";
    if (bruecke) { g.strokeStyle = GRUND.platte; g.lineWidth = 94; g.stroke(p); } // hebt die Brücke vom Band darunter ab
    g.strokeStyle = BAND.rand;
    g.lineWidth = 78;
    g.stroke(p);
    g.strokeStyle = BAND.mitte;
    g.lineWidth = 64;
    g.stroke(p);
  },
  /** Winkel zeigen die Richtung, auch wenn das Band steht. */
  lauf(g, p, { t }) {
    g.strokeStyle = BAND.steg;
    g.lineWidth = 9;
    g.lineCap = "butt";
    g.lineJoin = "miter";
    g.beginPath();
    for (let s = Math.ceil((p.von - t) * 3) / 3 + t; s < p.bis - 0.06; s += 1 / 3) {
      if (s < p.von + 0.1) continue;
      const q = punktAuf(p.weg, s);
      const [x, y] = [q.c * 100, q.r * 100];
      g.moveTo(x - q.dc * 7 - q.dr * 31, y - q.dr * 7 + q.dc * 31);
      g.lineTo(x + q.dc * 9, y + q.dr * 9);
      g.lineTo(x - q.dc * 7 + q.dr * 31, y - q.dr * 7 - q.dc * 31);
    }
    g.stroke();
  },
  spitze(g) {
    kreis(g, 0, 0, 25, WEISS);
    form(g, "M14 0L-8 -14V14Z", TINTE);
  },
  maschine(g, op, { arbeit }) {
    const { art } = liesMaschine(op);
    const [hell, dunkel] = FARBE[art];
    kasten(g, -47, -40, 94, 95, 16, TINTE);
    // Beim Rechnen dreht sich die Platte, die Schrift bleibt gerade.
    g.save();
    if (arbeit !== null) g.rotate(weich(arbeit) * Math.PI);
    g.beginPath(); g.roundRect(-47, -47, 94, 94, 16); g.clip();
    g.fillStyle = hell;
    g.fillRect(-47, -47, 94, 94);
    MUSTER[art](g, dunkel);
    g.restore();
    kreis(g, 0, 0, 37, WEISS);
    schreibe(g, maschinenText(op), 0, 0, 41, { ...S, weit: 64 });
  },
  summe(g, _, { arbeit }) {
    kreis(g, 0, 8, 47, TINTE);
    kreis(g, 0, 0, 47, FARBE["+"][0]);
    g.save();
    if (arbeit !== null) g.rotate(weich(arbeit) * Math.PI * 2);
    for (const w of [0, Math.PI]) viertel(g, 0, 0, 47, w, FARBE["+"][1]);
    g.restore();
    kreis(g, 0, 0, 33, WEISS);
    g.fillStyle = TINTE;
    g.fillRect(-19, -5, 38, 10);
    g.fillRect(-5, -19, 10, 38);
  },
  kopierer(g, _, { arbeit }) {
    const d = arbeit === null ? 9 : 9 + Math.sin(arbeit * Math.PI) * 8;
    kasten(g, -41, -34, 82, 82, 14, TINTE);
    kasten(g, -41, -41, 82, 82, 14, "#5d7f88");
    for (const q of [-d, d]) { kasten(g, q - 21, q - 21, 42, 42, 7, TINTE); kasten(g, q - 16, q - 16, 32, 32, 4, WEISS); }
  },
  /** Rahmen um ein Teil, von dem ein Tipp spricht; Farbe wie die Tippkarte. `k` blendet ihn ein. */
  rahmen(g, { k, dach }) {
    g.globalAlpha = k;
    g.beginPath();
    if (dach) g.roundRect(-157, -152, 216, 221, 26); else g.roundRect(-60, -60, 120, 128, 28);
    g.lineJoin = "round";
    g.strokeStyle = WEISS;
    g.lineWidth = 19;
    g.stroke();
    g.strokeStyle = "#9d74d1";
    g.lineWidth = 11;
    g.stroke();
  },
  tor(g) {
    form(g, "M-47 55V0A47 47 0 0 1 47 0V55Z", TINTE);
    form(g, "M-47 47V0A47 47 0 0 1 47 0V47Z", X);
    form(g, "M-33 47V2A33 33 0 0 1 33 2V47Z", WEISS);
    schreibe(g, "x", 0, 5, 58, S);
  },
  dach(g, text) {
    kasten(g, -145, -137, 192, 194, 14, TINTE);
    kasten(g, -145, -100, 192, 147, 14, X);
    for (const x of [-145, -81, -17]) form(g, `M${x} -88L${x + 64} -140V-88Z`, X);
    for (const x of [-145, -81, -17]) form(g, `M${x + 38} -92V-107L${x + 54} -120V-92Z`, "#cdb6ea");
    kasten(g, -137, -80, 176, 76, 10, WEISS);
    schreibe(g, text, -49, -42, 47, { ...S, weit: 160 });
    for (let i = 0; i < 5; i++) kasten(g, -131 + i * 34, 12, 22, 20, 3, "#cdb6ea");
  },
  ausgang(g, x, y, { name }) {
    g.save();
    g.translate(x, y);
    kasten(g, -47, -47, 94, 94, 16, TINTE);
    if (name) schreibe(g, name, 0, 1, 64, { ...S, farbe: WEISS });
    else form(g, "M-10 -29H10V1H30L0 32L-30 1H-10Z", WEISS);
    g.restore();
  },
  paket(g, x, y, text) {
    kasten(g, x - 35, y - 31, 70, 66, 12, TINTE);
    kasten(g, x - 30, y - 26, 60, 56, 8, "#e8b87a");
    kasten(g, x - 30, y - 26, 60, 48, 8, WEISS);
    schreibe(g, text, x, y - 2, 42, { ...S, weit: 55 });
  },
};
export const schriften = ['700 40px "Jost"', '500 40px "Jost"'];
