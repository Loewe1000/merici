// Vorgegebene Kurve der Tangenten-Bahnen: Funktion, Ableitung und beide Terme als Formelsatz.
// Angabe: { a: [Zähler, Nenner], d, e } für a · (x − d)² + e oder { k: [c0, c1, c2, c3] } für ein Polynom, dazu von = linkes Ende.
import { bruch, hoch, MINUS, plus, v, zahl } from "./satz.js";

const wert = (c) => (Array.isArray(c) ? c[0] / c[1] : c);
const ggt = (a, b) => (b ? ggt(b, a % b) : Math.abs(a));
const mal = (c, n) => {
  const [z, m] = Array.isArray(c) ? c : [c, 1];
  const g = ggt(z * n, m) || 1;
  return m / g === 1 ? (z * n) / g : [(z * n) / g, m / g];
};
const betrag = (c) => (Array.isArray(c) ? bruch(Math.abs(c[0]), c[1]) : zahl(Math.abs(c)));
const op = (z) => `<span class="op">${z}</span>`;
/** Glied mit Vorzeichen; das erste Glied ohne Pluszeichen, der Faktor 1 bleibt weg */
const glied = (c, x, erstes) => {
  const w = wert(c);
  const zeichen = erstes ? (w < 0 ? MINUS : "") : op(w < 0 ? MINUS : "+");
  return zeichen + (x && Math.abs(w) === 1 ? "" : betrag(c)) + x;
};
function summe(k) {
  const t = k.map((c, i) => [c, i]).filter(([c]) => wert(c) !== 0).reverse();
  return t.map(([c, i], j) => glied(c, i === 0 ? "" : v("x") + (i > 1 ? hoch(i) : ""), j === 0)).join("") || "0";
}

/** { f, s } = Funktion und Steigung, text und ab = Terme von f und f′ */
export function baueKurve({ a, d = 0, e = 0, k, von }) {
  if (k) {
    const c = k.map(wert), s = k.map((q, i) => mal(q, i)).slice(1);
    return { von, f: (x) => c.reduce((h, q, i) => h + q * x ** i, 0), s: (x) => s.reduce((h, q, i) => h + wert(q) * x ** i, 0), text: summe(k), ab: summe(s) };
  }
  const klammer = d === 0 ? v("x") : `(${v("x")}${plus(-d)})`;
  return {
    von, f: (x) => wert(a) * (x - d) ** 2 + e, s: (x) => 2 * wert(a) * (x - d),
    text: glied(a, klammer + hoch(2), true) + (e ? plus(e) : ""), ab: glied(mal(a, 2), klammer, true),
  };
}
