// Zahlen, Rechnungen und Sätze als HTML.
import { bruch as satzBruch, mit, op, zahl } from "../../spielwerk/satz.js";
import { bogen, lies, stellen, wert } from "./regeln.js";

/** Größe als Zahl: [3, 2] → 1 1/2 (bruch) oder 1,5 */
export function zahlHtml(h, bruch) {
  const [z, n] = h;
  if (n === 1 || (!bruch && stellen(h) !== null)) return zahl(wert(h));
  const g = Math.floor(z / n);
  return (g || "") + satzBruch(z - g * n, n);
}
export const meter = (h, bruch) => mit(zahlHtml(typeof h === "string" ? lies(h) : h, bruch), "m");
/** Zahl eines Bogens, so wie sie im Level steht: 3/4 bleibt ein Bruch, 0.1 wird 0,1 */
const bogenZahl = (b) => (b.schreib.includes("/") ? satzBruch(...b.schreib.split("/")) : zahl(wert(b.zahl)));
export function bogenHtml(text) {
  const b = bogen(text);
  return `<span class="mathe eng bz">${op(b.durch ? ":" : "·")}${bogenZahl(b)}</span>`;
}
export const bogenWort = (text) => (bogen(text).durch ? "geteilt durch " : "mal ") + bogen(text).schreib.replace(".", ",");
export function rechnungHtml(vorher, text, nachher, bruch) {
  const links = `<span class="mathe eng">${meter(vorher, bruch)}${bogenHtml(text)}</span>`;
  return nachher ? `${links} <span class="mathe eng">${op("=")}<b>${meter(nachher, bruch)}</b></span>` : links;
}

/** Schild an einer Station */
export function grenzeHtml([art, a, b], bruch) {
  const m = (t) => `<span class="mathe">${meter(t, bruch)}</span>`;
  if (art === "mauer") return `ab ${m(a)}`;
  if (art === "loch") return `bis ${m(a)}`;
  if (art === "teich") return `<span class="mathe">${zahlHtml(lies(a), bruch)}</span> bis ${m(b)}`;
  return `genau ${m(a)}`;
}
/** kurzer zweiter Satz, wenn vorher schon die Kirsche verpasst war */
export function auchHtml([art, a], h, grund, bruch) {
  const wo =
    art === "loch" ? "Am Loch" : art === "teich" ? "Am Teich" : wert(lies(a)) < 0.9 ? "Am Zaun" : wert(lies(a)) < 30 ? "An der Mauer" : "Am Berg";
  return `${wo} ist er mit <span class="mathe">${meter(h, bruch)}</span> zu ${grund === "klein" ? "klein" : "groß"}.`;
}
const ueber = (a) => (wert(lies(a)) < 0.9 ? "Über den Zaun" : wert(lies(a)) < 30 ? "Über die Mauer" : "Über den Berg");
/** Warum geht es hier nicht weiter? wer: "" oder "kleine"/"große" */
export function grundHtml([art, a, b], h, grund, wer, bruch) {
  const m = (t) => `<span class="mathe">${meter(t, bruch)}</span>`,
    er = wer ? `Der ${wer} Wichtel` : "Der Wichtel",
    ist = `${er} ist ${m(h)} groß.`;
  if (art === "mauer") return `${ist} ${ueber(a)} kommt er erst ab ${m(a)}.`;
  if (art === "loch") return `${ist} Durch das Loch passt er nur bis ${m(a)}.`;
  if (art === "teich")
    return grund === "klein" ? `${ist} Bis zum ersten Blatt springt er erst ab ${m(a)}.` : `${ist} Die Blätter tragen ihn nur bis ${m(b)}.`;
  return `Die Kirsche hing in ${m(a)} Höhe. ${er} war ${m(h)} groß, also zu ${grund === "klein" ? "klein" : "groß"}.`;
}
