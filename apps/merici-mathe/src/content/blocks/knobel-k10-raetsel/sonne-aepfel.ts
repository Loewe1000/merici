// knobel-pot-fermi: Eine Sonne voller Äpfel. Dinge vom Atom bis zur Sonne in Sätze setzen, in denen überall dieselbe Zahl fehlt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { DINGE, FAKTOR, type GroessenBrett, type GroessenStand, hinten, MITTE, type SatzArt, zehn } from "@schule/luecken/src/content/knobel/art-groessen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { ziffer } from "./fassungen";
import { teilTipp } from "./teil-tipp";

/** je Ding ein Zeichen (0 bis j): Hochzahl der Breite + 10 */
const LISTE = [`4bcdfj 347bfg 3689ei 45cdfg 037cfg 0348bh 34679h 05befh 357aej 356ahi 568bdg 089agj 459cfg 0679bh 389bef 069acf 45cdhi 378gij 03dhij 569abj 04679f 07acdf 59cgij 57dfgi 367dei 0456ad 6acfhj 5acdgh
  89bcde 0acdhi 45789f 38adhj 45aceg 678fgj 04689g 379dfi 03478j 367abd 459bgh 56abcg 0456ch bcefij 39bdeg 0589gi 367abg 34569a 0abcef 3abehj 347cfi 568abg 3568ef 0456be 6789ce 45efgi 0358af 349cdg
  3468ab 35adeh 389abc 0479ci 04bcfi 49bchj 056dgh 03abfj 37cdej 59cdef 4789gj 89defj 4679gh 47efgj 039deg 045bei 78aefi 039abg 357bfg 468bcj`, `3458abej 0367bfhj 034569dh 4569abdj 347aefhi 3489afhi 378aefhi 56789bfj 456dehij 3acdefhj 3679efgh 367cghij 679adefj 4689egij 03459dei 35679chj 03bdeghj 08abdfhj 59defgij 356cefgh 05abefhi 359adghi
  0368abfi 036acdgh 346bdfhi 0468abhj 4678bcgj 0356789h 05789abf 78beghij 034bcfhj 479dehij 358befgj 059acehi 08abcgij 3cdeghij 0457bdfi 0579bcdi 3569adej 3569bdgh 589acdeh 05678dgh 5678cefj 67adefgh
  37abcdhi 0389chij 368cghij 358bghij 35789adh 035bdhij 0357bhij 49bcefgj 0befghij 569acdgj 3568degh 04578adg 038adfhj 0456begj 34678ahi 457aefgj 57acghij 03489cij 346abcde 069deghi 056cdfgj 3459degj
  0389befi 09bcdeij 0367bdfg 0678degh 346abefg 3568abei 567afgij 037bcefi 346cdegh 689dfghi 458bfgij 36abdeij 0467ehij 0578dghi`, `67abdefhj 568adfgij 057abcefg 05adefghi 4569bdegi 79abcdegj 45abcehij 379bdegij 34569cefj 3468efghj 456789bfg 3456acdfh 049abehij 359cdeghi 036abcdfj 34568cdhi 4569acdfh 067bdefgj 05689acgj 03456cehi
  3489acdgh 0369cegij 34679abfh 045689cfj 35689fhij 0569abcfi 034568dei 034cdehij 0358aghij 0357acdfi 04568bghj 346789dgj 58acdefgh 3689abfgh 0345bcdef 3679abcef 3467bcfhi 0458efhij 34568bfgi 478cdehij
  35678abfg 035689bfg 678acfghj 038acdfhj 379bcefgh 4678bdfgi 45abcegij 04678dfhi 045acfgij 4569cdeij 4678afghj 357acdefg 0459dfgij 03467bfhi 03678acdh 04689abhi 34789afgh 03568abei 046dfghij 06789bdhj
  036acdegi 347acdeij 04678bgij 035abfhij 3678defgh 03457dghi 057abcdef 045bdefgi 03456bghi 3679acfhi 0367cefgh 03678bghi 09acefhij 034689bcg 057adfgij 03468abfj 07adefhij 03467cdhi 0578abegi 0479bdfgi`];
const ZAHLWORT: Record<number, string> = { 6: "1 Million", 12: "1 Billion", 18: "1 Trillion", 24: "1 Quadrillion", 30: "1 Quintillion", 36: "1 Sextillion", 42: "1 Septillion", 48: "1 Oktillion", 54: "1 Nonillion" }, SATZ: Record<SatzArt, string> = { reihe: "Reihe", boden: "Boden", raum: "Raum" };

type Paar = [klein: number, gross: number];
/** alle Belegungen mit überall derselben Zahl: Hochzahl und je Satz ein Paar von Dingen */
function belegungen(h: readonly number[], saetze: readonly SatzArt[]): { n: number; paare: Paar[] }[] {
  const paare = h.flatMap((_, i) => h.slice(i + 1).map((_, j): Paar => [i, i + 1 + j])), zahlen = [...new Set(paare.map(([a, b]) => 3 * (h[b] - h[a])))];
  const baue = (n: number, rest: readonly SatzArt[], da: Paar[]): Paar[][] => (!rest.length ? [da] : paare.filter((p) => FAKTOR[rest[0]] * (h[p[1]] - h[p[0]]) === n && !da.flat().some((x) => p.includes(x))).flatMap((p) => baue(n, rest.slice(1), [...da, p])));
  return zahlen.flatMap((n) => baue(n, saetze, []).map((p) => ({ n, paare: p })));
}

function erzeuge(level: Level, rng: Rng): Draft {
  const h = [...pick(rng, LISTE[level - 1].split(/\s+/))].map((z) => ziffer(z) - 10), saetze: SatzArt[] = level === 1 ? ["boden", "raum"] : ["reihe", "boden", "raum"], jede = belegungen(h, saetze), ziel = Math.max(...jede.map((l) => l.n)), alle = level === 3 ? jede.filter((l) => l.n === ziel) : jede, eigen = pick(rng, alle);
  const stand = (l: { paare: Paar[] }): GroessenStand => ({ art: "groessen", plaetze: l.paare.flat() }), d = (i: number) => DINGE[h[i]], satz = ([a, b]: Paar, art: SatzArt) => `${d(a).mehrzahl} ${MITTE[art]} ${hinten(art, d(b))}`;
  const kurz = ([a, b]: Paar, art: SatzArt) => (art === "reihe" ? `sind ${d(a).mehrzahl} nebeneinander so breit wie ${d(b).wer}` : `${art === "boden" ? "bedecken" : "füllen"} ${d(a).mehrzahl} ${art === "boden" ? "die Grundfläche " : ""}${hinten(art, d(b))}`);
  const { tipp, mehr } = teilTipp(rng, alle, eigen, stand, (l) => l.paare.map((p, i) => kurz(p, saetze[i])).reverse(), level === 3 ? `Es geht bis ${zehn(ziel)}. ` : "");
  return knobelAufgabe({
    frage: ["Setze in jeden Satz zwei Dinge ein, sodass in beiden Sätzen dieselbe Zahl fehlt.", "Setze in jeden Satz zwei Dinge ein, sodass in allen drei Sätzen dieselbe Zahl fehlt.", "Setze in jeden Satz zwei Dinge ein, sodass in allen drei Sätzen dieselbe Zahl fehlt. Sie soll so groß wie möglich sein."][level - 1],
    regelzeile: "Rechne jedes Ding als Würfel mit dieser Breite. Jedes kommt nur einmal vor.",
    brett: { art: "groessen", dinge: h, saetze, ...(level === 3 ? { einheiten: true as const } : {}) } satisfies GroessenBrett, loesung: stand(eigen), formeln: true, ablauf: { dauer: 2.4 },
    regeln: [{ r: "groessen.gleich" }, ...(level === 3 ? [{ r: "groessen.groesste", ziel, weiter: true as const }] : [])],
    tipps: [
      "Ein Würfel ist zehnmal so breit wie ein anderer. Wie viele kleine passen in eine Reihe, wie viele auf den Boden, wie viele hinein?",
      ["Vergleiche die Hochzahlen. Am Boden zählt ihr Unterschied doppelt, im Raum dreifach. Welche Unterschiede ergeben dann dasselbe?", "Vergleiche die Hochzahlen. Am Boden zählt ihr Unterschied doppelt, im Raum dreifach. Welche Zahl geht für alle drei Sätze?", "Schreib alle Größen als Zehnerpotenz in Metern. Am Boden zählt der Unterschied der Hochzahlen doppelt, im Raum dreifach."][level - 1],
      tipp,
    ], ...mehr,
    weg: [
      { titel: "Welche Zahl geht", text: "Am Boden wird das Verhältnis der Breiten hoch 2 genommen, im Raum hoch 3. Die Hochzahl der gesuchten Zahl muss also durch 2 und durch 3 teilbar sein." },
      ...eigen.paare.map(([a, b], i) => { const art = saetze[i], v = h[b] - h[a], f = FAKTOR[art]; return { titel: SATZ[art], text: `${ZAHLWORT[eigen.n] ?? zehn(eigen.n)} ${satz([a, b], art)}`, rechnung: [`${zehn(h[b])} : ${zehn(h[a])} = ${zehn(v)}`, ...(f > 1 ? [`(${zehn(v)})${f === 2 ? "²" : "³"} = ${zehn(eigen.n)}`] : [])] }; }),
    ],
    ueberraschung: ["Zwei Sätze, dieselbe Zahl, aber ganz verschiedene Größenunterschiede. Im Raum wächst die Anzahl am schnellsten.", "Gemeinsam geht es nur, wenn sich die Hochzahl durch 2 und durch 3 teilen lässt. Mit einer Milliarde könnte es nie klappen.", "Die Sonne wäre mit 10³⁰ Äpfeln voll. Das ist eine 1 mit 30 Nullen."][level - 1],
  });
}

export const potFermi = raetselBlock("knobel-pot-fermi", erzeuge);
