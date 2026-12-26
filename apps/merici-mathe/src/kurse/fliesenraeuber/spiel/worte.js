// Formeln und Sätze. Farbe je Sorte: t0 Quadrat, t1 Streifen, t2 Einer
import { formel, hoch, MINUS, op, v as kursiv } from "../../spielwerk/satz.js";
import { amEnde, knapp, kosten } from "./regeln.js";

const x = kursiv("x"),
  ZEICHEN = [x + hoch("2"), x, ""],
  WORT = [["Quadrat", "Quadrate"], ["Streifen", "Streifen"], ["Einer", "Einer"]],
  ZAHL = ["kein", "ein", "zwei", "drei", "vier"];
const glied = (n, s) => `<span class="t${s}">${n === 1 && s < 2 ? "" : n}${ZEICHEN[s]}</span>`;
const plus = (teile) => teile.join(op("+"));
/** [2, 9, 10] → 2x² + 9x + 10. Was fehlt, steht nicht da */
export const term = (v) => plus(v.flatMap((n, s) => (n ? [glied(n, s)] : []))) || "0";
export const produkt = ({ a, b, c }) =>
  a ? `(${a > 1 ? a : ""}${x}${op("+")}${b})(${x}${op("+")}${c})` : `${b}${op("·")}(${x}${op("+")}${c})`;
export const seite = (a, n) => (a ? `${a > 1 ? a : ""}${x}${op("+")}${n}` : String(n));
/** Teilflächen links oben, rechts oben, links unten, rechts unten: { html, x, z, s } mit Mitte in Einern */
export function flaechen({ a, b, c }, X) {
  const alle = [
    a && { html: glied(a, 0), x: (a * X) / 2, z: X / 2 },
    { html: glied(b, 1), x: a * X + b / 2, z: X / 2 },
    a && { html: glied(a * c, 1), x: (a * X) / 2, z: X + c / 2 },
    { html: glied(b * c, 2), x: a * X + b / 2, z: X + c / 2 },
  ];
  return alle.filter(Boolean);
}
/** (x + 2)(x + 5) = x² + 5x + 2x + 10 = x² + 7x + 10 */
export function rechnung(z) {
  const { a, b, c } = z,
    ganz = term(kosten(z)),
    einzeln = a ? op("=") + plus([glied(a, 0), glied(a * c, 1), glied(b, 1), glied(b * c, 2)]) : "";
  return rahmen([produkt(z), einzeln, op("=") + ganz]);
}
/** (x + 5)(x + 5) = x² + 10x + 25, für die Zeile mit den fehlenden Fliesen */
export const kurzeRechnung = (z) => rahmen([produkt(z), op("=") + term(kosten(z))]);
/** Umbruch nur vor einem Gleichheitszeichen */
const rahmen = (teile) => `<span class="mathe rechnung">${teile.filter(Boolean).map((t) => `<span class="eng">${t}</span>`).join("<wbr>")}</span>`;
const menge = (n, s) => `${n} ${WORT[s][n === 1 ? 0 : 1]}`;
export const und = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " und " + l.at(-1));
export const mathe = formel;
const minusZug = (z) => op(MINUS) + produkt(z);
/** Vorrat mit dem, was gerade abgeht: 4x² + 18x + 29 − (x + 2)(x + 5) oder − (x² + 7x + 10) */
export const termMinus = (v, z, ausgerechnet) =>
  `${term(v)}<span class="eng ab">${ausgerechnet ? `${op(MINUS)}(${term(kosten(z))})` : minusZug(z)}</span>`;

/** Es fehlen 2 Streifen und 3 Einer. */
export const fehlSatz = (f) => {
  const l = f.flatMap((n, s) => (n ? [[n, s]] : []));
  return `Es ${l.length === 1 && l[0][0] === 1 ? "fehlt" : "fehlen"} ${und(l.map(([n, s]) => menge(n, s)))}.`;
};
/** Warum im Vorrat v kein Rechteck mehr geht */
export function schlussGrund(v, spiel) {
  if (v.every((n) => !n)) return "Der Boden ist ganz leer.";
  const s = knapp(v, spiel),
    leer = s.filter((i) => !v[i]);
  if (leer.length) return `Ohne ${und(leer.map((i) => WORT[i][i ? 1 : 0]))} geht kein Rechteck mehr.`;
  return `${menge(v[1], 1)} ${v[1] === 1 ? "reicht" : "reichen"} für kein Rechteck mehr.`;
}
/** Welche Sorte ein Schlusszug leer räumt */
function geleert(vor, nach, spiel) {
  const s = knapp(nach, spiel)[0];
  if (nach[s]) return `ihr nur ${menge(nach[s], s)} gelassen`;
  return vor[s] === 1 ? `${s === 1 || s === 2 ? "den letzten" : "das letzte"} ${WORT[s][0]} genommen` : `alle ${menge(vor[s], s)} genommen`;
}
export function rueckblickSatz(e, spiel) {
  const lag = `Hier lagen ${formel(term(e.vor))}.`;
  if (e.sofort || amEnde(e.nach, spiel)) return `${lag} Mit ${formel(produkt(e.z))} hättest du ${geleert(e.vor, e.nach, spiel)} und gewonnen.`;
  return `${lag} Nach ${formel(produkt(e.z))} wären ${formel(term(e.nach))} geblieben. Davon kann sie keine Sorte auf einmal leer räumen.`;
}
const zahlwort = (n) => ZAHL[n] ?? String(n);

/** Einmalige Erklärung vor einem Level */
export const KARTEN = {
  zwei: () =>
    `Jetzt sind beide Seiten länger als ${formel(x)}. ` +
    `Jedes Rechteck braucht ein Quadrat ${formel(ZEICHEN[0])}, dazu Streifen auf beiden Seiten und Einer in der Ecke.`,
  allein: (l) =>
    "Heute kommt die Räuberin nicht. " +
    `Räum den Boden allein leer: ${zahlwort(l.allein)} Rechtecke, und keine Fliese darf übrig bleiben.`,
  doppelt: () =>
    `Eine Seite fängt jetzt mit ${formel("2" + x)} an. ` +
    `Jedes Rechteck braucht darum 2 Quadrate, und es kommt darauf an, welche Zahl neben ${formel("2" + x)} steht.`,
  wahl: () =>
    `Jetzt entscheidest du: Die erste Seite fängt mit ${formel(x)} oder mit ${formel("2" + x)} an. ` +
    `Tippe dafür unten auf das erste ${formel(x)}.`,
  dunkel: () => "Das Licht ist aus. Nach ihrem Zug steht oben nur, welches Rechteck sie genommen hat. Rechne selbst aus, was noch liegt.",
};
