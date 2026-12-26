// Formelsatz ohne Bibliothek: Variablen kursiv, Ziffern gerade, echte Brüche, schmale Lücke in großen Zahlen. Schrift: „Mathe“ (Fira Math).
export const MINUS = "−";
const LUECKE = "\u202f";
export const v = (b) => `<i class="v">${b}</i>`;
export const op = (z) => `<span class="op">${z}</span>`;
export const bruch = (z, n) => `<span class="br"><span>${z}</span><span>${n}</span></span>`;
export const hoch = (t) => `<sup>${t}</sup>`;
/** 45000 → 45 000, 0.85 → 0,85. Reiner Text, geht auch auf einer Leinwand. Dreierpäckchen erst ab fünf Stellen. */
export function zahl(w) {
  const [ganz, rest] = String(Math.abs(Math.round(w * 1e6) / 1e6)).split("."),
    g = ganz.length > 4 ? ganz.replace(/\B(?=(\d{3})+$)/g, LUECKE) : ganz;
  return (w < 0 ? MINUS : "") + g + (rest ? "," + rest : "");
}
/** Zahl mit Einheit, bricht nicht um: mit(4, "m²") */
export const mit = (w, einheit) => `<span class="eng">${typeof w === "number" ? zahl(w) : w}${LUECKE}${einheit}</span>`;
/** Formel im Fließtext in der Matheschrift */
export const formel = (html) => `<span class="mathe eng">${html}</span>`;
