// Terme, Gleichungen und Sätze: alles, was im Kängurutreffen geschrieben steht.
import { bruch, formel, MINUS, op, v, zahl } from "../../spielwerk/satz.js";
import { gleich, treffen, umformung } from "./regeln.js";

export const NAME = { rot: "Rot", blau: "Blau", gruen: "Grün", lila: "Lila", emu: "der Emu" };
const X = v("x");
/** 3 · x + 2, x + 10, −2 · x + 30, 4 */
export function term({ m, b }) {
  const a = m === 0 ? "" : (m < 0 ? MINUS : "") + (Math.abs(m) === 1 ? X : Math.abs(m) + op("·") + X);
  if (!a) return zahl(b);
  return b === 0 ? a : a + op(b < 0 ? MINUS : "+") + zahl(Math.abs(b));
}
/** Dezimalzahl, wenn sie kurz ist, sonst Bruch */
export function wert(z, n) {
  const w = z / n;
  if (Math.abs(w * 100 - Math.round(w * 100)) < 1e-9) return zahl(w);
  const g = (a, b) => (b ? g(b, a % b) : Math.abs(a)),
    t = g(z, n);
  return (w < 0 ? MINUS : "") + bruch(Math.abs(z / t), Math.abs(n / t));
}
/** Lösung von a = p gesetzt */
export const loesung = (a, p) => wert(p.b - a.b, a.m - p.m);
const TU = { x: (w) => (w < 0 ? "+" : MINUS) + op("") + term({ m: Math.abs(w), b: 0 }), zahl: (w) => (w < 0 ? "+"
  : MINUS) + op("") + zahl(Math.abs(w)), teile: (w) => ":" + op("") + (w < 0 ? `(${zahl(w)})` : w) };

/** Gleichung Rot = Partner, Zeile für Zeile, Gleichheitszeichen untereinander */
export function gleichung(a, p) {
  const u = umformung(a, p),
    letzte = u.zeilen.length - 1;
  const seite = (s, i) => (i === letzte && !u.falsch && s.m === 0 ? loesung(a, p) : term(s));
  return u.zeilen
    .map((z, i) => `<div class="z${i === letzte ? " letzte" : ""}" style="--i:${i}"><span class="l">${seite(z.links, i)}</span><span` +
      ` class="g">${u.falsch && i === letzte ? "≠" : "="}</span>` +
      `<span class="r">${seite(z.rechts, i)}</span><span class="t">${z.tu ? TU[z.tu.art](z.tu.wert) : ""}</span></div>`)
    .join("");
}
export const viele = (n, eins, mehr) => (n === 1 ? `1 ${eins}` : `${n} ${mehr}`);
const nach = (x) => `nach ${viele(x, "Sprung", "Sprüngen")}`;
const gross = (t) => t[0].toUpperCase() + t.slice(1);

/** Warum hat es mit p nicht geklappt? Immer aus der Gleichung gerechnet */
export function grund(l, a, p) {
  const t = treffen(l, a, p),
    n = NAME[p.art];
  if (t.art === "nie")
    return `Rot und ${n} springen beide gleich weit. Der Abstand bleibt immer ${t.abstand}.`;
  if (t.art === "auseinander") return `${p.b > a.b ? n : "Rot"} startet weiter vorn und springt auch weiter. Der Abstand wird immer größer.`;
  if (t.art === "dahinter") {
    const g = gleich(a, p);
    return Number.isInteger(g.x) && g.feld > l.ende
      ? `Rot und ${n} wären erst auf Feld ${g.feld} zusammen. Der Weg endet bei ${l.ende}.`
      : `Der Weg ist zu Ende, bevor Rot und ${n} auf gleicher Höhe sind.`;
  }
  if (t.art === "luft")
    return t.davor === 0
      ? `Rot und ${n} sind schon beim ersten Sprung in der Luft aneinander vorbei.`
      : `Zwischen Sprung ${t.davor} und ${t.davor + 1} sind Rot und ${n} in der Luft aneinander vorbei.`;
  if (t.art === "anderswo") return `Rot und ${n} sind ${nach(t.x)} beide auf Feld ${t.feld}. Das Wasserloch liegt auf Feld ${p.von} bis ${p.bis}.`;
  return "";
}
export const emuGrund = (t) => `${gross(nach(t.x))} stehen Rot und der Emu beide auf Feld ${t.feld}. Der Emu pickt, der Lauf ist vorbei.`;
/** Terme in Leveltexten setzen, Lücken nicht umbrechen */
export const gesetzt = (text) => text.replace(/−?\d+ · x \+ \d+/g, (x) => formel(x.replace("x", X).replace(" · ", op("·")).replace(" + ",
  op("+")))).replace(/Feld (\d+)( bis \d+)?/g, (x) => `<span class="eng">${x}</span>`)
  .replace(/\bx\b(?![^<]*>)(?!<)/g, X);
