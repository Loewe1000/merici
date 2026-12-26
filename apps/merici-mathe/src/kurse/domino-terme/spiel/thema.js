// Thema „Terme“ (Klasse 8). Terme mit x bis x²: "2(x+3)", "x+6+x", "5−(x−2)", "(x+2)(x+3)", "(x−3)²", "x(x+6)+9".
// Wert ist die ausmultiplizierte und zusammengefasste Fassung. Verglichen werden die Polynome selbst, nicht Werte zum Einsetzen.
import { lies } from "../../maulwurf-domino/spiel/formel.js";
import { hochzahl, neben, zeichenBild } from "../../maulwurf-domino/spiel/pixelbild.js";
import { satzHtml } from "../../maulwurf-domino/spiel/schrift.js";

// ---------- Polynome: [Zahl, vor x, vor x²] ----------
const plus = (a, b) => [0, 1, 2].map((i) => a[i] + b[i]),
  mal = (a, b) => {
    const c = [0, 0, 0, 0, 0];
    a.forEach((x, i) => b.forEach((y, j) => (c[i + j] += x * y)));
    if (c[3] || c[4]) throw new Error("höher als x²");
    return c.slice(0, 3);
  },
  fach = (k, a) => a.map((x) => k * x + 0);
/** Glieder einer Klammer als Polynome mit ihrem Vorzeichen */
const glieder = (k) => (k.art === "folge" && /^[+−]$/.test(k.teile.at(-1).zeichen)
  ? k.teile.map(({ zeichen, t }) => fach(zeichen.endsWith("−") ? -1 : 1, rechne(t))) : [rechne(k)]);
const summe = (l) => l.reduce(plus, [0, 0, 0]);
/**
 * Baum aus formel.js → Polynom. fehler: „klammer“ (der Faktor oder das Minus gilt nur für das erste Glied: 2(x+3) = 2x+3, 5−(x−2) = 5−x−2),
 * „minus“ (nur das Vorzeichen gilt nur für das erste Glied: −2(x−3) = −2x−6),
 * „quadrat“ (jedes Glied für sich: (x+3)² = x²+9, (x+2)(x+3) = x²+6)
 */
function rechne(k, fehler) {
  switch (k.art) {
    case "zahl":
      return [+k.text, 0, 0];
    case "variable":
      return [0, 1, 0];
    case "klammer":
      return rechne(k.t, fehler);
    case "hoch": {
      const g = glieder(k.basis.art === "klammer" ? k.basis.t : k.basis);
      if (k.zahl.text !== "2") throw new Error("nur hoch 2");
      if (fehler === "quadrat") return summe(g.map((a) => fach(a.some((x) => x < 0) ? -1 : 1, mal(a, a))));
      return mal(summe(g), summe(g));
    }
    case "folge":
      return summe(/^[+−]$/.test(k.teile.at(-1).zeichen) || k.teile[0].zeichen
        ? k.teile.map(({ zeichen, t }) => glied(zeichen.endsWith("−") ? -1 : 1, t, fehler)) : [glied(1, k, fehler)]);
    default:
      throw new Error("kein Term mit x: " + k.art);
  }
}
/** Ein Glied mit Vorzeichen: Zahl, Produkt, Klammer mit oder ohne Faktor davor */
function glied(vz, k, fehler) {
  const faktoren = k.art === "folge" ? k.teile.map((q) => q.t) : [k],
    klammern = faktoren.filter((f) => f.art === "klammer").map((f) => glieder(f.t)),
    davor = faktoren.filter((f) => f.art !== "klammer").map((f) => rechne(f, fehler)).reduce(mal, [1, 0, 0]);
  if (klammern.length === 1 && (fehler === "klammer" || fehler === "minus")) {
    const [erstes, ...rest] = klammern[0];
    return plus(mal(fach(vz, davor), erstes), fehler === "minus" ? mal(davor, summe(rest)) : summe(rest));
  }
  if (klammern.length === 2 && fehler === "quadrat") {
    const [a, b] = klammern;
    return fach(vz, plus(mal(a[0], b[0]), mal(a.at(-1), b.at(-1))));
  }
  return fach(vz, klammern.map(summe).reduce(mal, davor));
}
/** Feste Reihenfolge x², x, Zahl. Nur bei zwei Gliedern steht das positive vorn: 7−x, 9−x² */
function schreib(p) {
  const g = [["x²", p[2]], ["x", p[1]], ["", p[0]]].filter((q) => q[1]);
  if (g.length === 2 && g[0][1] < 0 && g[1][1] > 0) g.reverse();
  return g.map(([x, n], i) => (n < 0 ? "−" : i ? "+" : "") + (x && Math.abs(n) === 1 ? "" : Math.abs(n)) + x).join("") || "0";
}
const wert = (text) => schreib(rechne(lies(text)));
const falsch = (fehler) => (text) => schreib(rechne(lies(text), fehler)),
  klammer = falsch("klammer"),
  quadrat = falsch("quadrat");

// ---------- Umformungen ----------
const gegen = { "+": "−", "−": "+" };
const GLIED = "([^()+−]+)([+−])([^()+−]+)"; // zwei Glieder in einer Klammer
/** [Muster, Zwischenschritt für den langen Weg]. Der Zwischenschritt zeigt genau die eine Regel, um die es geht */
const SCHRITTE = [
  // (x+3)² = x²+2·3x+9 und (3−x)² = 9−6x+x²
  ["^\\(x([+−])(\\d+)\\)²$", (z, b) => `x²${z}2·${b === "1" ? "" : b}x+${b * b}`],
  ["^\\((\\d+)−x\\)²$", (a) => `${a * a}−${2 * a}x+x²`],
  // (x+3)(x−3) = x²−3²
  ["^\\(x\\+(\\d+)\\)\\(x−\\1\\)$", (a) => `x²−${a}²`],
  // (x+3)·2 = x·2+3·2
  [`^\\(${GLIED}\\)·(\\d+)$`, (a, z, b, k) => `${a}·${k}${z}${b}·${k}`],
  // (x+2)(x+3) = x²+3x+2x+6
  [`^\\(x([+−])(\\d+)\\)\\(x([+−])(\\d+)\\)$`,
    (z, a, y, b) => `x²${y}${b === "1" ? "" : b}x${z}${a === "1" ? "" : a}x${z === y ? "+" : "−"}${a * b}`],
  // −2(x−3) = −2x+2·3
  [`^−(\\d*)\\(${GLIED}\\)$`, (k, a, z, b) => (k ? `−${k}${a === "x" ? "" : "·"}${a}${gegen[z]}${k}·${b}` : `−${a}${gegen[z]}${b}`)],
  // 2(x+3) = 2·x+2·3 und 2(3−x) = 2·3−2·x. 3(2x+4) und x(x+6)+9 gehen danach direkt, sonst wird der Satz beim falschen Anlegen zu lang
  ["^(\\d+)\\((x|\\d+)([+−])(x|\\d+)\\)$", (k, a, z, b) => `${k}·${a}${z}${k}·${b}`],
  // 5−(x−2) = 5−x+2
  [`^(\\d*x?)−\\(${GLIED}\\)$`, (v, a, z, b) => `${v}−${a}${gegen[z]}${b}`],
  // 3x+6−x = 3x−x+6
  ["^(\\d*x)([+−]\\d+)([+−]\\d*x)$", (a, z, b) => `${a}${b}${z}`],
].map(([m, f]) => [new RegExp(m), f]);
function kette(text, kurz) {
  const ende = wert(text),
    [m, f] = SCHRITTE.map(([m, f]) => [m.exec(text), f]).find((q) => q[0]) ?? [];
  return [...new Set([text, ...(m && !kurz ? [f(...m.slice(1))] : []), ende])];
}
/** Schritt für den Tipp, wo die Kette keinen zeigt: 3(2x+4) = 3·2x+3·4. Leer: Das Kind sieht nur den Term */
const ANSATZ = [
  ["^(\\d+)\\((\\d+x)([+−])(\\d+)\\)$", (k, a, z, b) => [`${k}·${a}${z}${k}·${b}`]],
  ["^x\\(x([+−])(\\d+)\\)([+−]\\d+)?$", (z, b, c = "") => [`x·x${z}x·${b}${c}`]],
  ["^\\((\\d+)\\+x\\)²$", (a) => [`${a * a}+${2 * a}x+x²`]],
  ["^x²([+−])(\\d+)²$", (z, b) => [`x²${z}${b}·${b}`]],
  ["^x·x[+−]\\d+$", () => []],
].map(([m, f]) => [new RegExp(m), f]);
function ansatz(text) {
  const [m, f] = ANSATZ.map(([m, f]) => [m.exec(text), f]).find((q) => q[0]) ?? [];
  return m && f(...m.slice(1));
}

export const THEMA = {
  wert,
  kette,
  ansatz,
  irrtuemer: {
    /** „klammer“ und „quadrat“ zusammen */
    typisch: (t) => (klammer(t) === wert(t) ? quadrat(t) : klammer(t)),
    klammer,
    minus: falsch("minus"),
    quadrat,
  },
  karten: {
    ausklammern: { text: "Neu sind andere Zahlen vor der Klammer. 3(2x + 4) und 6(x + 2) sind gleich, denn beides ist 6x + 12:", zeige: "3(2x+4)" },
    minus: { text: "Neu ist das Minus vor der Klammer. Es dreht jedes Vorzeichen in der Klammer um:", zeige: "5−(x−2)" },
    klammern: { text: "Neu sind zwei Klammern. Multipliziere jedes Glied der ersten mit jedem Glied der zweiten:", zeige: "(x+2)(x+3)" },
    quadrat: { text: "Neu sind die 1. und die 2. binomische Formel. Vergiss das mittlere Glied nicht:", zeige: "(x+3)²" },
    dritte: { text: "Neu ist die 3. binomische Formel. Die mittleren Glieder von x² − 3x + 3x − 9 heben sich auf:", zeige: "(x+3)(x−3)" },
  },
  tracht: { weste: 0x7a58a6, tief: 0x573d7c, fliege: 0xe0a53a },
  passend: "was für jedes x gleich ist",
  einfuehrung: { level: "termdomino-1", grund: () => satzHtml("Egal, welche Zahl du für x einsetzt, es gilt:") },
  /** x², 2x², 3x² … */
  bild: (nr) => {
    const quadrat = hochzahl(zeichenBild("x", "w"), zeichenBild(2, "w", true));
    return nr > 1 ? neben(zeichenBild(nr), quadrat) : quadrat;
  },
};
