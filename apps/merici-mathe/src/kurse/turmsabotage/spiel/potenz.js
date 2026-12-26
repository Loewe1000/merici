// Potenzen mit den Karten des Spiels: Wert, Vergleich, Schreibweise als reine Daten. Ohne DOM.
// Eine Karte ist ein Text: "4", "0", "-3", "1/2", "1/3".

export const zahlVon = (k) => {
  const [z, n = 1] = k.split("/").map(Number);
  return z / n;
};
export const istMinus = (k) => k[0] === "-";
export const istBruch = (k) => k.includes("/");
export const GRUND = 0;
export const HOCH = 1;

const werte = new Map();
/**
 * Wert der Potenz: { w (Zahl), z, n (gekürzter Bruch, wenn genau), ungefaehr }.
 * Nicht festgelegt (0 unten, Wurzel aus einer negativen Zahl): null. Das Spiel lässt solche Potenzen gar nicht erst entstehen.
 */
export function potenz(grund, hoch) {
  const s = grund + "^" + hoch;
  if (!werte.has(s)) werte.set(s, rechne(grund, hoch));
  return werte.get(s);
}
function rechne(grund, hoch) {
  const [z, n = 1] = grund.split("/").map(Number);
  if (z === 0) return null;
  if (istBruch(hoch)) {
    if (z < 0) return null;
    const grad = +hoch.split("/")[1],
      wurzel = (x) => {
        const g = Math.round(x ** (1 / grad));
        return g ** grad === x ? g : null;
      },
      [a, b] = [wurzel(z), wurzel(n)];
    return a && b ? { w: a / b, z: a, n: b, ungefaehr: false } : { w: (z / n) ** (1 / grad), ungefaehr: true };
  }
  const e = +hoch,
    m = Math.abs(e);
  let [a, b] = [z ** m, n ** m];
  if (e < 0) [a, b] = [b, a];
  if (b < 0) [a, b] = [-a, -b];
  return { w: a / b, z: a, n: b, ungefaehr: false };
}
/** 1: a ist größer, −1: b ist größer, 0: gleich */
export function vergleiche(a, b) {
  const d = a.w - b.w;
  return Math.abs(d) <= 1e-9 * Math.max(Math.abs(a.w), Math.abs(b.w)) ? 0 : Math.sign(d);
}
