// Gleichungen und Umformungszeilen als HTML.
import { bruch, formel, op, v, zahl } from "../../spielwerk/satz.js";

const X = v("x"),
  betrag = (k) => (Math.abs(k) === 1 ? "" : zahl(Math.abs(k)));
/** 5x − 3 */
function summe({ k = 0, n = 0 }) {
  if (!k) return zahl(n);
  const erst = (k < 0 ? "−" : "") + betrag(k) + X;
  return n ? erst + op(n < 0 ? "−" : "+") + zahl(Math.abs(n)) : erst;
}
/** so, wie die Karten liegen: 2(x + 3), 5x + (−3) */
function roh({ k, n, klammer }) {
  const fest = n < 0 ? `(${zahl(n)})` : zahl(n);
  if (!k) return zahl(n);
  return klammer ? `${zahl(k)}(${X}${op("+")}${fest})` : zahl(k) + X + op("+") + fest;
}
const befehl = ({ art, k, n }) =>
  art === ":" ? ": " + (n < 0 ? `(${zahl(n)})` : zahl(n))
    : (k || n) < 0 ? "− " + (k ? betrag(k) + X : zahl(-n)) : "+ " + (k ? betrag(k) + X : zahl(n));
const wert = ([z, n]) => (n === 1 ? zahl(z) : (z < 0 ? "−" : "") + bruch(zahl(Math.abs(z)), n));
/** Lösung im Fließtext: x = 7/3 */
export const loesung = (x) => formel(X + op("=") + wert([x.z, x.n]));
export const zahlSatz = (x) => formel(wert([x.z, x.n]));

/** Zeilen als Raster: links, Gleichheitszeichen, rechts, Befehl hinter dem Strich */
export function rechnungHtml(zeilen) {
  return zeilen
    .map((z, i) => {
      const s = i === 0 && !z.um && !z.ende ? roh : summe,
        rechts = z.r.bruch ? wert(z.r.bruch) : s(z.r),
        art = z.ende?.art,
        um = z.um ? `<span class="um">${befehl(z.um)}</span>`
          : art && art !== "zahl" ? `<span class="wort">${art === "keine" ? "falsch" : "immer wahr"}</span>` : "<span></span>";
      return `<div class="z${z.ende ? " letzte" : ""}" style="--i:${i}">`
        + `<span class="l">${s(z.l)}</span><span class="g">=</span><span class="r">${rechts}</span>${um}</div>`;
    })
    .join("");
}
/** Aussage der letzten Zeile ohne x: 3 = 7 */
export const aussage = (z) => formel(zahl(z.l.n ?? 0) + op("=") + zahl(z.r.n ?? 0));
/** Text mit {Formel}: x wird kursiv gesetzt */
export const gesetzt = (t) => t.replace(/(−?\d*)x(?![a-zäöüß])/g, (_, k) => k + X);
