// Texte und Rechnungen
import { MINUS, mit, op, zahl } from "../../spielwerk/satz.js";
export { mit, zahl };
export const LUECKE = "\u202f";

/** „1 t 50 kg“ mit schmaler Lücke vor der Einheit, bricht nicht um */
export const schoen = (t) => `<span class="eng">${t.replace(/(\d) (?=[a-z])/g, "$1" + LUECKE)}</span>`;
/** Der alte Unterschied trägt die Farbe des Zeigers und beim ersten Mal das Wort „vorher“ */
const gekennzeichnet = (art, wort) => (x) => (x.alt ? `<span class="alt${wort ? " wort" : ""}">${art(x)}</span>` : art(x));
/** Rechnung aus regeln.js: erst wie auf den Zetteln, darunter in der kleinen Einheit */
export function rechnungHtml({ plus, minus, unterschied }, klein) {
  const kette = (art) => plus.map(art).join(op("+")) + minus.map((x) => op(MINUS) + art(x)).join(""),
    um = [...plus, ...minus].some((x) => x.text !== `${x.m} ${klein}`),
    allein = plus.length + minus.length === 1,
    erg = mit(unterschied, klein),
    zettel = kette(gekennzeichnet((x) => schoen(x.text), true)),
    kl = kette(gekennzeichnet((x) => mit(x.m, klein), !um));
  const z = !um
    ? [allein ? kl : `${kl} ${op("=")} ${erg}`]
    : allein
      ? [`${zettel} ${op("=")} ${erg}`]
      : [zettel, `${op("=")} ${kl} ${op("=")} ${erg}`];
  return `<span class="mathe rechnung">${z.map((x) => `<span>${x}</span>`).join(" ")}</span>`;
}
