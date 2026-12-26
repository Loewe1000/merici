// Rechnen mit den Zeilen der Schiefertafel, ohne DOM. Zeile: { a, b, c } für a·x + b·y = c, form "x" oder "y" = umgestellt,
// her = woher sie kommt,
// frage: true = die rechte Seite muss das Kind noch ausrechnen. Beim Einsetzen und Gleichsetzen bleibt eine
// Gleichung mit einer Variable: { eine: "x", l: [Zahl, Vorfaktor], r: [Zahl, Vorfaktor] }.
import { formel, MINUS, op, v, zahl } from "../../spielwerk/satz.js";

export const ROEMISCH = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII",
  "XIX", "XX"];
const VAR = { x: `<b class="rot">${v("x")}</b>`, y: `<b class="blau">${v("y")}</b>` },
  andere = { x: "y", y: "x" },
  teil = (z, n) => (n === "x" ? z.a : z.b);

/** Vorfaktor und Variable, ohne Vorzeichen */
const mal = (k, n) => (Math.abs(k) === 1 ? "" : zahl(Math.abs(k))) + VAR[n];
/** Summe aus [Zahl, Variable oder ""], Nullen fallen weg */
export function summe(teile) {
  const da = teile.filter(([k]) => k !== 0);
  if (!da.length) return "0";
  return da.map(([k, n], i) => (k < 0 ? (i ? op(MINUS) : MINUS) : i ? op("+") : "") + (n ? mal(k, n) : zahl(Math.abs(k)))).join("");
}
const gleich = op("=");
/** Zeile als Formel */
export function schreibe(z) {
  if (z.eine) return formel(summe([[z.l[0], ""], [z.l[1], z.eine]]) + gleich + summe([[z.r[0], ""], [z.r[1], z.eine]]));
  if (z.form) {
    const n = z.form, k = teil(z, n), m = andere[n];
    return formel(VAR[n] + gleich + summe([[z.c / k, ""], [-teil(z, m) / k, m]]));
  }
  return formel(summe([[z.a, "x"], [z.b, "y"]]) + gleich + (z.frage ? "?" : zahl(z.c)));
}
/** Einzelne x und y im Fließtext kursiv in der Matheschrift */
export const kursiv = (html) => html.replace(/(^|\s)([xy])(?=[\s,.:?]|$)/g, (_, davor, n) => davor + formel(v(n)));
export const term = (a, b) => summe([[a, "x"], [b, "y"]]);
/** Nach dieser Variable lässt sich die Zeile ohne Brüche umstellen */
export function umstellbar(z, n) {
  const k = !z.eine && teil(z, n);
  return !!k && !!teil(z, andere[n]) && z.c % k === 0 && teil(z, andere[n]) % k === 0;
}
export const gleiche = (p, q) => (p.eine || q.eine ? p.eine === q.eine && p.l?.join() === q.l?.join() && p.r?.join() === q.r?.join() : p.a === q.a
  && p.b === q.b && p.c === q.c);
export const vielfach = (z, k) => ({ a: z.a * k, b: z.b * k, c: z.c * k, her: { art: "mal", k, von: [z.nr] } });
/** obere minus untere, so herum, dass möglichst kein Minus vorn steht */
export function minus(p, q) {
  const d = (m, n) => ({ a: m.a - n.a, b: m.b - n.b, c: m.c - n.c, her: { art: "minus", von: [m.nr, n.nr], c: [m.c, n.c] } }),
    eins = d(q, p), zwei = d(p, q),
    note = (z) => (z.a < 0) + (z.b < 0) + (z.c < 0) * 0.5;
  return note(zwei) < note(eins) ? zwei : eins;
}
/**
 * Zeile p auf Zeile q gezogen: { zeile, art: "minus" | "ein" | "gleich", worte (Rechnung dazu) } oder { nichts: true } bei 0 = 0, { nein:
 * true } wenn eine nur eine Variable hat
 */
export function verbinde(p, q) {
  if (p.eine || q.eine) return { nein: true };
  if (p.a * q.b === q.a * p.b && p.a * q.c === q.a * p.c && p.b * q.c === q.b * p.c) return { nichts: true };
  if (!p.form && !q.form) return { art: "minus", zeile: minus(p, q) };
  const [u, z] = p.form ? [p, q] : [q, p], // u ist umgestellt
    n = u.form, m = andere[n], k = teil(u, n), c = u.c / k, s = -teil(u, m) / k; // n = c + s·m
  if (z.form === n) {
    const k2 = teil(z, n);
    return { art: "gleich", zeile: { eine: m, l: [c, s], r: [z.c / k2, -teil(z, m) / k2], her: { art: "gleich", von: [u.nr, z.nr] } } };
  }
  const f = teil(z, n), g = teil(z, m), klammer = `(${summe([[c, ""], [s, m]])})`,
    eins = (f < 0 ? MINUS : "") + (Math.abs(f) === 1 ? "" : zahl(Math.abs(f)) + op("·")) + klammer,
    zwei = g ? op(g < 0 ? MINUS : "+") + mal(g, m) : "";
  return {
    art: "ein",
    worte: formel(eins + zwei + gleich + zahl(z.c)),
    zeile: { eine: m, l: [f * c, f * s + g], r: [z.c, 0], her: { art: "ein", von: [u.nr, z.nr] } },
  };
}
/** Woher die Zeile kommt, kurz: „II − I“, „2 · I“, „I in II“ */
export function herkunft(z) {
  const { art, von, k } = z.her, n = von?.map((i) => ROEMISCH[i]);
  if (art === "minus") return n[0] + " " + MINUS + " " + n[1];
  if (art === "mal") return k + " · " + n[0];
  if (art === "ein") return n[0] + " in " + n[1];
  if (art === "gleich") return n[0] + " = " + n[1];
  return "";
}
/** Lösung einer Gleichung mit einer Variable */
export const loesung = (z) => (z.eine ? (z.r[0] - z.l[0]) / (z.l[1] - z.r[1]) : z.a === 0 ? z.c / z.b : z.b === 0 ? z.c / z.a : null);
