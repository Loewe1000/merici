// Terme setzen: als HTML und auf einer Leinwand, mit denselben Maßen. Alle Maße in Vielfachen der Schriftgröße, y = 0 ist die Grundlinie.
import { op, v } from "../../spielwerk/satz.js";
import { gesprochen as sprich, lies, stuecke } from "./formel.js";
import { sichtbar } from "./thema.js";

const LUFT = 0.14, // vor und nach einem Rechenzeichen
  HAKENBREIT = 0.5,
  RAND = 0.05, // Radikand im Strich
  STRICH = 0.075,
  ZIFFER = 0.7, // Höhe einer Ziffer
  DACH = 0.88, // Strich über einem einfachen Radikanden
  ACHSE = 0.28, // Höhe von Bruchstrich und Minus
  BRUCH = 0.9, // Schrift in Zähler und Nenner, damit ein Bruch die Hälfte eines Steins füllt und lesbar bleibt
  HOCH = 0.7,
  GRUND = 0.36, // Grundlinie unter der Mitte bei einzeiligen Termen
  ZEILE = 0.815; // Grundlinie unter der Oberkante einer Zeile mit Zeilenhöhe 1

// ---------- Maße ----------
let mess = null;
const lager = new Map(),
  schrift = (kursiv) => (kursiv ? "italic " : "") + '100px "Mathe"';
/** { b, oben, tief } eines Zeichens oder einer Zahl. Ohne DOM (Regeltests) geschätzt */
function masse(t, kursiv = false) {
  if (typeof document === "undefined") return { b: 0.56 * t.length, oben: ZIFFER, tief: 0 };
  const key = kursiv + t;
  if (!lager.has(key)) {
    mess ??= document.createElement("canvas").getContext("2d");
    mess.font = schrift(kursiv);
    const m = mess.measureText(t),
      zahl = /^[\d,]+$/.test(t);
    lager.set(key, { b: m.width / 100, oben: zahl ? ZIFFER : m.actualBoundingBoxAscent / 100,
      tief: t.includes(",") ? 0.17 : zahl ? 0 : Math.max(0, m.actualBoundingBoxDescent / 100) });
  }
  return lager.get(key);
}

// ---------- Kästen: { b, oben, tief, texte: [{ t, x, y, s, kursiv }], striche: [{ p: [[x, y], …], w, bogen }], fein } ----------
const text = (t, kursiv) => ({ ...masse(t, kursiv), texte: [{ t, x: 0, y: 0, s: 1, kursiv }], striche: [], fein: 1 }),
  luft = (b) => ({ b, oben: 0, tief: 0, texte: [], striche: [], fein: 1 });
/** Kasten um s verkleinert an (x, y) */
const rueck = (k, x, y, s = 1) => ({
  b: k.b * s,
  oben: k.oben * s - y,
  tief: k.tief * s + y,
  texte: k.texte.map((q) => ({ ...q, x: x + q.x * s, y: y + q.y * s, s: q.s * s })),
  striche: k.striche.map((q) => ({ ...q, p: q.p.map(([a, b]) => [x + a * s, y + b * s]), w: q.w * s })),
  fein: k.fein * s,
});
const lege = (b, ...teile) => ({ b, oben: Math.max(...teile.map((k) => k.oben)), tief: Math.max(...teile.map((k) => k.tief)),
  texte: teile.flatMap((k) => k.texte), striche: teile.flatMap((k) => k.striche), fein: Math.min(...teile.map((k) => k.fein)) });
function neben(...teile) {
  let u = 0;
  return lege(teile.reduce((s, k) => s + k.b, 0), ...teile.map((k) => {
    const q = rueck(k, u, 0);
    u += k.b;
    return q;
  }));
}
const strich = (p, w = STRICH, bogen = false) => ({ ...luft(0), striche: [{ p, w, bogen }] });
function kasten(k) {
  switch (k.art) {
    case "zahl": {
      if (!k.periode) return text(k.text);
      const a = text(k.text),
        p = text(k.periode);
      return lege(a.b + p.b, a, { ...rueck(p, a.b, 0), oben: 0.88 }, strich([[a.b + 0.04, -0.84], [a.b + p.b - 0.04, -0.84]], 0.065));
    }
    case "variable":
      return neben(text(k.name, true), luft(0.03));
    case "prozent":
      return neben(kasten(k.t), text("\u202f%"));
    case "klammer":
      return klammer(kasten(k.t));
    case "bruch":
      return bruch(kasten(k.z), kasten(k.n));
    case "gemischt":
      return neben(kasten(k.g), luft(0.04), bruch(kasten(k.z), kasten(k.n)));
    case "hoch": {
      const a = kasten(k.basis),
        h = kasten(k.zahl),
        y = -Math.max(h.tief > 0.3 ? 0.32 : 0.42, a.oben - 0.32) - h.tief * HOCH;
      return lege(a.b + 0.04 + h.b * HOCH, a, { ...rueck(h, a.b + 0.04, y, HOCH), fein: h.fein }); // Hochzahlen dürfen kleiner sein
    }
    case "wurzel":
      return wurzel(kasten(k.t), k.grad && kasten(k.grad));
    default:
      return neben(...k.teile.flatMap(({ zeichen: z, t }) =>
        [...(!z ? [] : z.startsWith("vz") ? [text(z.slice(2))] : [luft(LUFT), text(z), luft(LUFT)]), kasten(t)]));
  }
}
function klammer(k) {
  if (k.oben < 0.95 && k.tief < 0.3) return neben(text("("), k, text(")"));
  const o = -k.oben - 0.02,
    u = k.tief + 0.02,
    m = (o + u) / 2,
    ganz = k.b + 0.6;
  return { ...lege(ganz, rueck(k, 0.3, 0), strich([[0.25, o], [-0.03, m], [0.25, u]], STRICH, true),
    strich([[ganz - 0.25, o], [ganz + 0.03, m], [ganz - 0.25, u]], STRICH, true)), oben: k.oben + 0.05, tief: k.tief + 0.05 };
}
function bruch(z, n) {
  const b = Math.max(z.b, n.b) * BRUCH + 0.16,
    fuge = 0.145; // Abstand von der Mitte des Strichs
  return lege(b + 0.08, rueck(z, 0.04 + (b - z.b * BRUCH) / 2, -ACHSE - fuge - z.tief * BRUCH, BRUCH),
    rueck(n, 0.04 + (b - n.b * BRUCH) / 2, -ACHSE + fuge + n.oben * BRUCH, BRUCH), strich([[0.04, -ACHSE], [0.04 + b, -ACHSE]]));
}
/** Haken und Strich über dem ganzen Radikanden */
function wurzel(k, grad) {
  const oben = Math.max(DACH, k.oben + 0.16),
    unten = Math.max(0.1, k.tief + 0.04),
    x = grad ? Math.max(0, grad.b * 0.55 - 0.27) : 0,
    ende = x + HAKENBREIT + k.b + 2 * RAND,
    haken = strich([[x + 0.04, unten - 0.42], [x + 0.13, unten - 0.48], [x + 0.27, unten], [x + 0.47, -oben], [ende, -oben]]),
    teile = [rueck(k, x + HAKENBREIT + RAND, 0), { ...haken, oben: oben + STRICH / 2, tief: unten + STRICH / 2 }];
  if (grad) teile.push({ ...rueck(grad, x + 0.27 - grad.b * 0.55, unten - 0.58, 0.55), fein: 1 });
  return lege(ende, ...teile);
}

const fertig = new Map();
function setze(t) {
  const s = sichtbar(t);
  if (!fertig.has(s)) fertig.set(s, { ...kasten(lies(s)), html: zeile(lies(s)) });
  return fertig.get(s);
}
/** Breite in Vielfachen der Schriftgröße */
export const breit = (t) => setze(t).b;
/** Brüche und Türme: höher als eine Zeile */
export const istHoch = (t) => setze(t).oben + setze(t).tief > 1.25;
/** kleinste Schrift im Term als Anteil der Schriftgröße, Hochzahlen zählen nicht */
export const feinste = (t) => setze(t).fein;
/** größte Schrift, mit der der Term in ein Feld passt und rundherum Luft bleibt. Hohe Terme dürfen die Höhe fast ausfüllen */
export function groesse(t, b, h, anteil = 0.56) {
  const k = setze(t);
  return Math.min((h * anteil) / k.fein, (b * 0.86) / k.b, (h * 0.9) / (k.oben + k.tief));
}

// ---------- HTML ----------
const HAKEN = '<svg viewBox="0 0 50 112" preserveAspectRatio="none" aria-hidden="true"><path d="M4 66L13 60L27 104L47 3.6H50"/></svg>';
/** Einzeiliger Term als gewöhnlicher Text oder null, wenn etwas über- oder untereinander steht */
function zeile(k) {
  switch (k.art) {
    case "zahl":
      return k.periode ? null : k.text;
    case "variable":
      return v(k.name);
    case "prozent":
      return zeile(k.t) && zeile(k.t) + "\u202f%";
    case "klammer":
      return zeile(k.t) && `(${zeile(k.t)})`;
    case "wurzel": {
      const t = !k.grad && !JSON.stringify(k.t).includes('"wurzel"') && zeile(k.t);
      return t ? `<span class="wz">${HAKEN}<span class="rad">${t}</span></span>` : null;
    }
    case "folge": {
      const teile = k.teile.map(({ zeichen: z, t }) => [!z ? "" : z.startsWith("vz") ? z.slice(2) : op(z), zeile(t)]);
      return teile.every((q) => q[1]) ? teile.flat().join("") : null;
    }
    default:
      return null;
  }
}
const zahl = (x) => +x.toFixed(3);
const pfad = ({ p, bogen }, f = 1) => {
  const [a, ...rest] = p.map((q) => q.map((x) => zahl(x * f)).join(" "));
  return `M${a}${bogen ? "Q" : "L"}${rest.join(bogen ? " " : "L")}`;
};
/** Term in einem Kasten, jedes Stück an seinem Platz wie auf der Leinwand */
function kastenHtml(k) {
  const teile = k.texte.map((q) => `<span style="left:${zahl(q.x / q.s)}em;top:${zahl((k.oben + q.y) / q.s - ZEILE)}em;font-size:${zahl(q.s)}em` +
      `${q.kursiv ? ";font-style:italic" : ""}">${q.t}</span>`).join(""),
    linien = k.striche.map((q) => `<path d="${pfad(q, 100)}" stroke-width="${zahl(q.w * 100)}"/>`).join(""),
    H = k.oben + k.tief;
  return `<span class="kasten" style="width:${zahl(k.b)}em;height:${zahl(H)}em;vertical-align:${zahl(-k.tief)}em">${teile}` +
    `<svg viewBox="0 ${zahl(-k.oben * 100)} ${zahl(k.b * 100)} ${zahl(H * 100)}" aria-hidden="true">${linien}</svg></span>`;
}
const roh = (t) => setze(t).html ?? kastenHtml(setze(t)),
  huelle = (klasse, sagt, html) => `<span class="mathe${klasse}" role="img" aria-label="${sagt}">${html}</span>`;
/** Vorlesetext: „Wurzel aus 2 plus Wurzel aus 8“ */
export const gesprochen = (t) => sprich(sichtbar(t));
/** Term als HTML in der Matheschrift */
export const term = (t) => huelle(setze(t).html ? " eng" : " eng frei", gesprochen(t), roh(t));
/**
 * Umformung in einer Zeile, bricht nur vor „=“ um. Was in der Schreibweise der Klasse gleich aussieht, steht nur einmal da.
 * danach: Satzzeichen, das nicht allein in die nächste Zeile rutschen darf
 */
export function kettenHtml(liste, danach = "") {
  const l = liste.filter((t, i) => !i || sichtbar(t) !== sichtbar(liste[i - 1]));
  return huelle("", l.map(gesprochen).join(" gleich "),
    l.map((t, i) => `<span class="eng">${i ? op("=") : ""}${roh(t)}${i === l.length - 1 ? danach : ""}</span>`).join("<wbr>"));
}
/**
 * Satz mit gesetzten Rechnungen, zum Beispiel aus level.js: „√2 + √8 = 3√2“, „3/4“, „2³“, „x + 2“. Einfache Zahlen bleiben Text.
 * Eine Rechnung nach dem Doppelpunkt steht in der nächsten Zeile.
 */
export const satzHtml = (satz) =>
  stuecke(satz).map((x, i, alle) => {
    const zeichen = (n) => /^[.,;?!]/.exec(alle[n]?.text ?? "")?.[0] ?? "";
    return x.formel ? kettenHtml(x.formel.split(" = "), zeichen(i + 1)) : i ? x.text.slice(zeichen(i).length) : x.text;
  }).join("").replace(/: (?=\d|<span class="mathe)/g, ":<br>");

// ---------- Leinwand ----------
/** Term mittig um (x, y) auf die Leinwand. kraft: Strichstärke, um die kleine helle Schrift kräftiger wird */
export function male(g, t, x, y, px, farbe, kraft = 0) {
  const k = setze(t);
  g.save();
  g.translate(x - (k.b * px) / 2, y);
  g.scale(px, px);
  g.textBaseline = "alphabetic";
  g.textAlign = "left";
  g.fillStyle = g.strokeStyle = farbe;
  g.lineJoin = "round";
  const grund = k.html ? GRUND : (k.oben - k.tief) / 2;
  const schreibe = (q, a, b) => {
    g.fillText(q.t, a, b);
    if (!kraft) return;
    g.lineWidth = kraft / q.s;
    g.strokeText(q.t, a, b);
  };
  for (const q of k.texte) {
    g.font = `${q.kursiv ? "italic " : ""}1px "Mathe"`;
    if (q.s === 1) schreibe(q, q.x, grund + q.y);
    else {
      g.save();
      g.translate(q.x, grund + q.y);
      g.scale(q.s, q.s);
      schreibe(q, 0, 0);
      g.restore();
    }
  }
  for (const { p, w, bogen } of k.striche) {
    g.lineWidth = w + kraft;
    g.beginPath();
    g.moveTo(p[0][0], grund + p[0][1]);
    if (bogen) g.quadraticCurveTo(p[1][0], grund + p[1][1], p[2][0], grund + p[2][1]);
    else for (const [a, b] of p.slice(1)) g.lineTo(a, grund + b);
    g.stroke();
  }
  g.restore();
}
