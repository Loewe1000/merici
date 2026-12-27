// Knobelaufgabe „Der Münzdieb“ (knobel-k11-kennwerte): Goldstücke stehlen, ohne dass der Alarm es an zwei Kennwerten merkt. Beide bleiben nur gleich, wenn
// auch die Beute diese Kennwerte hat. In Stufe 3 sucht man besser den kleinsten Rest, der beide trägt. Die Liste nennt die Gewichte, gespiegelt und
// verschoben entstehen daraus weitere Rätsel. Lösungen und Texte rechnet der Code aus.
import { type KnobelRaetsel, knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { kennwerte, komma2, mittelGleich, mittelVon, type MuenzdiebBrett, type MuenzdiebStand, zweiterGleich, zweiterVon } from "@schule/luecken/src/content/knobel/art-muenzdieb";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, randInt } from "../util-knobel5";
import { reihung, zahlwort, ziffer } from "../knobel-k10-raetsel/fassungen";
import { auswahlen, teilTipp } from "../knobel-k10-raetsel/teil-tipp";

/** je Zeichen ein Gewicht (Ziffer oder Buchstabe, a = 10); in Stufe 2 steht davor, wie viele Stücke weg sollen */
const LISTE = [
  "123445acd 2667aabef 345899abd 236778aef 467bddefg 124699beg 12334589a 1239abefg 26899cdfg 123789abc 245667def 13489abce 123456abc 3459abcde 235669cdg 45788abcg 3479aabde 1249aabcd 123456def 7899abefg 2346678bg 2459abcdf 455667cde 134557bde 2567aabeg 1457aadfg 34589aabc 5667aabbf",
  "4233679aaeg 42456abcdde 3456778bdef 433479abcfg 411224899cc 41467789cce 4334689aade 3144accddfg 3112457adde 323367788bf 414679cefgg 3135889affg 4344567bcdf 4235566aabc 411247accfg 43667acdeef 312346acdef 32335678bcd 3567abcdffg 33446789cde 3234789accd 3455789adef 31236789bbc 3557799bbdd 42446688aac 312479bbefg 4688aacceeg 4133557799b",
  "5668aabbeghi 6789bbccddff 2488cdefghhi 234559abdefh 1369bcddefhi 13445679adhh 569bbcddeghh 357788bcdefh 77899beefghh 5667899bdffg 366789aeghii 123589abdefh 12234667adeg 67aadeefgghi 57bbdeeffghi 14668abceffi 2599abcddffi 35789abbcdeh 1355789abehi 12356689acgi 3345578befgh 5679dffghhii 123567bbefgh 344569acceef 1335566abdfi 24688bdefghi 22344677acde 23456aceffgi",
];
/** Summen aller Teilmengen über ihre Bitmuster: für Stufe 3 die kleinsten Reste mit denselben Kennwerten */
function kleinsteReste(stuecke: number[]): number[][] {
  const n = stuecke.length, ganz = kennwerte(stuecke), summe = new Int32Array(1 << n), quadrat = new Int32Array(1 << n), zahl = new Uint8Array(1 << n);
  let beste = n, gut: number[] = [];
  for (let m = 1; m < 1 << n; m++) {
    const hoch = 31 - Math.clz32(m), rest = m ^ (1 << hoch), g = stuecke[hoch];
    summe[m] = summe[rest] + g; quadrat[m] = quadrat[rest] + g * g; zahl[m] = zahl[rest] + 1;
    const k = { n: zahl[m], summe: summe[m], median2: 0, varianzN2: zahl[m] * quadrat[m] - summe[m] ** 2 };
    if (k.n > beste || !mittelGleich(ganz, k) || !zweiterGleich("varianz", ganz, k)) continue;
    if (k.n < beste) { beste = k.n; gut = []; }
    gut.push(m);
  }
  return gut.map((m) => stuecke.map((_, i) => i).filter((i) => (m >> i) & 1));
}
const mitZeichen = (x: number): string => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : "0");

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, LISTE[level - 1].split(" ")), roh = [...(level === 2 ? eintrag.slice(1) : eintrag)].map(ziffer), nimm = level === 1 ? 3 : level === 2 ? Number(eintrag[0]) : undefined;
  const [kl, gr] = [roh[0], roh[roh.length - 1]], neu = coin(rng) ? roh.map((g) => kl + gr - g).reverse() : roh, um = randInt(rng, 1 - kl, (level === 3 ? 18 : 16) - gr);
  const stuecke = neu.map((g) => g + um), alt = kennwerte(stuecke), m = mittelVon(alt), zweiter = level === 1 ? "median" as const : "varianz" as const, z = zweiterVon(zweiter, alt), alleNr = stuecke.map((_, i) => i);
  const brett: MuenzdiebBrett = { art: "muenzdieb", stuecke, zweiter, ...(nimm ? { nimm } : {}) };
  const ohne = (l: number[]) => alleNr.filter((i) => !l.includes(i)), werte = (l: number[]) => l.map((i) => stuecke[i]);
  const mittig = nimm ? auswahlen(stuecke.length, nimm).filter((l) => mittelGleich(alt, kennwerte(werte(l)))) : [];
  const alle = nimm ? mittig.filter((l) => zweiterGleich(zweiter, alt, kennwerte(werte(ohne(l))))) : kleinsteReste(stuecke).map(ohne);
  const eigen = pick(rng, alle), beute = werte(eigen), rest = werte(ohne(eigen)), nBeute = eigen.length, nRest = rest.length;
  const stand = (l: number[]): MuenzdiebStand => ({ art: "muenzdieb", weg: alleNr.map((i) => (l.includes(i) ? 1 : 0)) });
  const { tipp, mehr } = teilTipp(rng, alle, eigen, stand, (l) => (level === 3 ? werte(ohne(l)).map((g) => `bleiben ${zahlwort(nRest)} Stücke liegen, eins davon wiegt ${g} g`) : werte(l).map((g) => `gehört ein Stück mit ${g} g zur Beute`)));
  const abstand = (l: number[]) => l.map((g) => mitZeichen(g - m)).join(", "), quadrate = (l: number[]) => `${l.map((g) => (g - m) ** 2).join(" + ")} = ${l.reduce((a, g) => a + (g - m) ** 2, 0)}`;
  const mitte = [rest[(nRest - 1) >> 1], rest[nRest >> 1]], still = "Der Alarm bleibt still, wenn Mittelwert und";
  const Zahl = (n: number) => zahlwort(n)[0].toUpperCase() + zahlwort(n).slice(1);
  return knobelAufgabe({
    frage: level === 1 ? `Stiehl genau drei Goldstücke. ${still} Median danach dieselben sind wie vorher.` : `Stiehl ${nimm ? `genau ${zahlwort(nimm)}` : "so viele"} Goldstücke${nimm ? "" : " wie möglich"}. ${still} Varianz danach dieselben sind wie vorher.`,
    regelzeile: level === 1 ? "Median bei sechs Stücken: Mittelwert der beiden mittleren." : "Varianz: Mittelwert der quadrierten Abstände zum Mittelwert.",
    brett, regeln: [{ r: "muenzdieb.still" }, ...(nimm ? [] : [{ r: "muenzdieb.beste", beste: nBeute, weiter: true }])] satisfies KnobelRaetsel["regeln"], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3 },
    tipps: [
      ["Schau auf die Abstände zum Mittelwert. Was passiert, wenn du ein zu leichtes und ein zu schweres Stück nimmst?", "Schreib an jedes Stück seinen Abstand zum Mittelwert. Welche Abstände heben sich gegenseitig auf?", "Wie wenige Stücke könnten allein schon denselben Mittelwert und dieselbe Varianz haben?"][level - 1],
      [`Die drei Stücke müssen zusammen dreimal den Mittelwert wiegen, also ${3 * m} g. Welche Dreiergruppe lässt auch den Median in Ruhe?`, `Die ${zahlwort(nBeute)} Abstände der Beute ergeben zusammen 0, und ihre Quadrate ergeben zusammen:\n${nBeute} · ${komma2(z)} = ${nBeute * z}`, `Suche den Rest, nicht die Beute. Seine Abstände zu ${m} ergeben zusammen 0, ihre Quadrate sind im Mittel ${komma2(z)}.`][level - 1],
      tipp,
    ], ...mehr,
    weg: [
      [
        { titel: "Die Beute", text: `Der Mittelwert bleibt gleich, wenn die Beute selbst den Mittelwert ${m} g hat. Drei Stücke wiegen dann zusammen:\n3 · ${m} = ${3 * m}` },
        { titel: "Was bleibt", text: `Es gibt ${mittig.length} solche Dreiergruppen. Nicht alle lassen den Median bei ${komma2(z)} g.` },
        { titel: "Eine Beute, die passt", text: `Diese drei Stücke gehen:\n${beute.join(" + ")} = ${3 * m}` },
        { titel: "Der Rest", text: `Übrig bleiben:\n${rest.join(", ")}\nIn der Mitte stehen ${mitte[0]} und ${mitte[1]}, der Median ist wieder ${komma2(z)}.` },
      ],
      [
        { titel: "Abstände", text: `Das sind die Abstände zum Mittelwert ${m}:\n${abstand(stuecke)}` },
        { titel: "Die Beute", text: `Die Beute muss selbst den Mittelwert ${m} und die Varianz ${komma2(z)} haben. Sonst verschiebt sich der Rest.` },
        { titel: "Summe der Quadrate", text: `Die Abstände der Beute ergeben zusammen 0, ihre Quadrate ergeben zusammen:\n${nBeute} · ${komma2(z)} = ${nBeute * z}` },
        { titel: "Eine Beute, die passt", text: `Es passen ${reihung(beute)}. Das sind die Abstände:\n${abstand(beute)}\nUnd das die Quadrate:\n${quadrate(beute)}` },
      ],
      [
        { titel: "Der Rest", text: "Suche den Rest, nicht die Beute. Er muss ganz klein sein und selbst beide Kennwerte haben." },
        { titel: "Abstände", text: `Das sind die Abstände zum Mittelwert ${m}:\n${abstand(stuecke)}` },
        { titel: "Summe der Quadrate", text: `Mit weniger als ${zahlwort(nRest)} Stücken geht es hier nicht. Bei ${zahlwort(nRest)} Stücken ergeben die Quadrate der Abstände zusammen:\n${nRest} · ${komma2(z)} = ${nRest * z}` },
        { titel: "Was liegen bleibt", text: `Es bleiben ${reihung(rest)} liegen. Das sind die Abstände:\n${abstand(rest)}\nUnd das die Quadrate:\n${quadrate(rest)}` },
        { titel: "Die Beute", text: `Die anderen ${zahlwort(nBeute)} Stücke sind die Beute.` },
      ],
    ][level - 1],
    ueberraschung: ["Ein Drittel der Stücke ist weg, und beide Kennwerte zeigen dasselbe wie vorher.", "Auch die Standardabweichung ist dieselbe wie vorher, denn sie ist die Wurzel aus der Varianz.", `${Zahl(nBeute)} von zwölf Stücken sind weg, und die Kennwerte merken nichts. Zwei Kennwerte allein beschreiben Daten eben nur grob.`][level - 1],
  });
}

export const muenzdieb = raetselBlock("knobel-k11-kennwerte", erzeuge);
