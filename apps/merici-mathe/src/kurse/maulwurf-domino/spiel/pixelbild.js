// Bilder aus kleinen Dominosteinen: höchstens 23 Spalten und 11 Zeilen, Zeilen von oben nach unten.
// "." leer, "w" gold (Zeichen, um die es geht), "z" hell (Ziffern)
const GROSS = {
    0: ["1111", "1011", "1011", "1011", "1011", "1011", "1111"], 1: ["0110", "1110", "0110", "0110", "0110", "0110", "1111"],
    2: ["1111", "0011", "0011", "1111", "1100", "1100", "1111"], 3: ["1111", "0011", "0011", "0111", "0011", "0011", "1111"],
    4: ["1011", "1011", "1011", "1111", "0011", "0011", "0011"], 5: ["1111", "1100", "1100", "1111", "0011", "0011", "1111"],
    6: ["1111", "1100", "1100", "1111", "1011", "1011", "1111"], 7: ["1111", "0011", "0011", "0110", "0110", "0110", "0110"],
    8: ["1111", "1011", "1011", "1111", "1011", "1011", "1111"], 9: ["1111", "1011", "1011", "1111", "0011", "0011", "1111"],
    "−": ["000", "000", "000", "111", "000", "000", "000"], "+": ["000", "000", "010", "111", "010", "000", "000"],
    "=": ["000", "000", "111", "000", "111", "000", "000"], "·": ["0", "0", "0", "1", "0", "0", "0"],
    "(": ["01", "10", "10", "10", "10", "10", "01"], ")": ["10", "01", "01", "01", "01", "01", "10"],
    ",": ["00", "00", "00", "00", "00", "01", "10"], x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  },
  KLEIN = {
    0: ["111", "101", "101", "101", "111"], 1: ["010", "110", "010", "010", "111"], 2: ["111", "001", "111", "100", "111"],
    3: ["111", "001", "111", "001", "111"], 4: ["101", "101", "111", "001", "001"], 5: ["111", "100", "111", "001", "111"],
    6: ["111", "100", "111", "101", "111"], 7: ["111", "001", "010", "010", "010"], 8: ["111", "101", "111", "101", "111"],
    9: ["111", "101", "111", "001", "111"], "−": ["00", "00", "11", "00", "00"], x: ["000", "101", "010", "101", "000"],
  };
const leer = (b) => ".".repeat(Math.max(0, b)),
  breite = (bild) => bild[0].length;
/** Zeichenreihe, 7 Zeilen hoch, klein: 5 Zeilen. art: Farbe */
export function zeichenBild(text, art = "z", klein = false) {
  const F = klein ? KLEIN : GROSS;
  return neben(...[...String(text)].map((c) => {
    if (!F[c]) throw new Error(`pixelbild: kein ${klein ? "kleines" : "großes"} „${c}“`);
    return F[c].map((z) => z.replace(/1/g, art).replace(/0/g, "."));
  }));
}
/** Bilder nebeneinander mit einer Spalte Abstand. hoch: Das nächste Bild sitzt oben, sonst in der Mitte */
export const neben = (...bilder) => bilder.reduce((a, b) => fuege(a, b, "mitte"));
export const hochzahl = (basis, zahl) => fuege(basis, zahl, "oben");
function fuege(a, b, wie) {
  const h = wie === "oben" ? Math.max(a.length, Math.min(11, a.length + b.length - 2)) : Math.max(a.length, b.length),
    auf = (bild, oben) => Array.from({ length: h }, (_, i) => bild[i - oben] ?? leer(breite(bild))),
    x = auf(a, wie === "oben" ? h - a.length : (h - a.length) >> 1),
    y = auf(b, wie === "oben" ? 0 : (h - b.length) >> 1);
  return x.map((z, i) => z + "." + y[i]);
}
/** Bruch mit kleinen Ziffern und goldenem Strich, 11 Zeilen */
export function bruchBild(z, n) {
  const a = zeichenBild(z, "z", true),
    b = zeichenBild(n, "z", true),
    w = Math.max(breite(a), breite(b)) + 2,
    mitte = (q) => q.map((s) => leer((w - s.length) >> 1) + s + leer(w - s.length - ((w - s.length) >> 1)));
  return [...mitte(a), "w".repeat(w), ...mitte(b)];
}
/** Wurzel mit Strich über der Zahl, 9 Zeilen */
export function wurzelBild(zahl) {
  const z = zeichenBild(zahl),
    HAKEN = ["", ".....w", ".....w", ".....w", "ww..ww", ".ww.ww", "..www", "..www", "...w"];
  return HAKEN.map((h, i) => {
    if (!i) return leer(5) + "w".repeat(3 + breite(z));
    return h.padEnd(7, ".") + (z[i - 2] ?? leer(breite(z))) + ".";
  });
}
