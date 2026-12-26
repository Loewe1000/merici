// Formelsatz ohne Bibliothek: Variablen kursiv, Ziffern gerade, echte Brüche, hochgestellte Exponenten. Schrift: „Mathe“ (Fira Math).
export const v = (b) => `<i class="v">${b}</i>`;
export const MINUS = "−";
const komma = (w) => String(Math.abs(Math.round(w * 1000) / 1000)).replace(".", ",");
export const bruch = (z, n) => `<span class="br"><span>${z}</span><span>${n}</span></span>`;
/** Betrag einer Zahl; Viertel und Halbe als Bruch, wenn als = "bruch" */
export function betrag(w, als) {
  const a = Math.abs(w);
  if (als !== "bruch" || Number.isInteger(a)) return komma(a);
  const n = Number.isInteger(a * 2) ? 2 : Number.isInteger(a * 4) ? 4 : 0;
  return n ? bruch(a * n, n) : komma(a);
}
export const zahl = (w, als) => (w < 0 ? MINUS : "") + betrag(w, als);
/** mit Vorzeichen als Rechenzeichen: „ + 4“, „ − 3“ */
export const plus = (w, als) => `<span class="op">${w < 0 ? MINUS : "+"}</span>${betrag(w, als)}`;
/** Verschiebung in der Klammer, Form (x − d): bei d = 0 steht „ − 0“ */
export const minus = (d) => `<span class="op">${d < 0 ? "+" : MINUS}</span>${betrag(d)}`;
export const X0 = `${v("x")}<sub>0</sub>`;
export const hoch = (t) => `<sup>${t}</sup>`;
export const NAMEN = ["f", "g", "h"];
export const fx = (n) => `${v(n)}(${v("x")})<span class="op">=</span>`;
const vor = (a, als) => (a === 1 ? "" : a === -1 ? MINUS : zahl(a, als)); // 1 · x² schreibt man x²
const kl = (d) => (d === 0 ? v("x") : `(${v("x")}${plus(-d)})`);

/** Gekürzter Term, wie man ihn ins Heft schreibt (steht nach dem Erfolg da) */
export function heft(t) {
  const { p } = t,
    rest = (w, als) => (w === 0 ? "" : plus(w, als));
  if (t.typ === "gerade") return p.m === 0 ? zahl(p.b) : `${vor(p.m, "bruch")}${v("x")}${rest(p.b)}`;
  if (t.typ === "parabel") return `${vor(p.a)}${kl(p.d)}${hoch("2")}${rest(p.e)}`;
  if (t.typ === "sinus") return `${vor(p.a)}<span class="fn">sin</span>(${v("x")}${rest(-p.d)})${rest(p.e)}`;
  if (t.typ === "exp")
    return `${p.a === 1 ? "" : p.a === -1 ? MINUS : zahl(p.a) + '<span class="op">·</span>'}${zahl(p.b)}${hoch(v("x"))}${rest(p.e)}`;
  if (t.typ === "tangente") {
    const y = t.kurve.f(p.x0);
    return p.m === 0 ? zahl(y) : `${vor(p.m, "bruch")}${kl(p.x0)}${rest(y)}`;
  }
  return "";
}
/** Text aus level.js: *x* wird zur Variablen, *x0* zu x mit Index */
export const satz = (text) => text.replace(/\*(\w)(0?)\*/g, (_, b, i) => (i ? X0 : v(b)));
