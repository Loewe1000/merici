// knobel-aehn-din: Eine Dreiecksfamilie. Ein Blatt Papier in Dreiecke zerschneiden, die alle dieselbe Form haben, aber lauter verschiedene Größen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type AehnlichBrett, flaeche2, type Schnitt, teileVon } from "@schule/luecken/src/content/knobel/art-aehnlich";
import type { Level, Rng } from "../../types";
import { reihe } from "../knobel-k5-raetsel/suche";
import { ort, punkte } from "../knobel-k7-raetsel/gitterpunkte";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { spiegelung } from "./fassungen";

/** Ecken des Blatts, nach der Lücke die Schnitte in einer möglichen Reihenfolge (je zwei Punkte). Jedes gibt es auch gespiegelt. */
const RAETSEL: Record<Level, string> = {
  1: `
    0040514222 40424022, 0020427655 00424255, 0020642402 20242002, 0080722201 00228022, 0090833302 00339033, 0030963603 30363003, 00505202 40524002, 02207557 20467546,
    00604121 10411021, 00315366 31111153, 00504111 00315031, 00425377 42555355, 01307467 30121274, 00605212 50525012, 00205355 00313155, 00506212 50525012,
    01308556 30563012, 00905242 40524042, 00509242 40425042, 00807212 00628062, 00107634 00212134, 00401302 00222202, 00935311 31533111, 00205184 00622062,
    00709221 50925021, 00104404 10020244, 00908313 00639063, 00907222 10721022, 00804301 00228022, 01108145 10238123, 00864602 00248624, 00906402 00339033,
    00602402 20242002, 008434 42444234, 00109606 10030396, 00802604 00444404, 00903603 30363003`,
  2: `
    0021875634 213432563234, 0093745433 933383748354, 0043652301 001243234312, 0063551503 630353555315, 0030524333 303352323243, 0010416333 006310214121,
    0050321201 103210121001, 0030521201 100110123012, 0010765634 002121347634, 0040431302 401300222202, 0040626455 404462444464, 0040736444 404462646244,
    0220407346 404602422042, 00405133 303340313151, 0040731302 401300222202, 0060935311 009331533111, 00104303 100101212103, 00305184 006220512062,
    0080862604 802600444404, 00607144 404440626062, 00206404 310400222022, 00805404 800442544244, 00208606 200202424206`,
  3: `
    02205335 0242323542333353, 005072746555 5055725454745465, 003074563603 3003303674343456, 004062645505 0055404462444464, 00404303 1043100101212103,
    03307447 2141414703432143, 00704333 3052303352323243, 00405155 4022225240425142, 00407333 3033403131515133, 0010652503 1001012121252103, 0030743401 1001101230343012,
    0070816333 6033606370616181, 0060717355 5055605151715173, 0060827333 6033606382626273, 0070341403 3034300312341214, 0030741403 3034300312341214,
    0050723603 3003303650323272, 0070731302 4073401300222202, 00407355 4044734353555344, 00606404 6024003322242204, 00703401 1001101230343012, 0020973704 3137310400222022,
    00601504 0033330313151304, 00607177 6033337351715173, 00704303 1043100101212103, 00808606 6082600642824286, 00801706 0044440404262606`,
};

function erzeuge(level: Level, rng: Rng): Draft {
  const [b, s] = pick(rng, RAETSEL[level].trim().split(/,\s+/)).split(" "), roh = punkte(b), um = spiegelung(rng, Math.max(...roh.map((p) => p[0])), Math.max(...roh.map((p) => p[1])));
  const blatt = roh.map(um), enden = punkte(s).map(um), schnitte = Array.from({ length: enden.length / 2 }, (_, i) => [...enden[2 * i], ...enden[2 * i + 1]] as Schnitt), teile = level + 2;
  const brett: AehnlichBrett = { art: "aehnlich", blatt, teile, ...(level === 3 ? { halb: true } : {}) }, inhalte = teileVon(brett, schnitte)!.map((t) => flaeche2(t) / 2).sort((x, y) => x - y), mal = inhalte.at(-1)! / inhalte[0];
  return knobelAufgabe({
    frage: level === 3 ? "Zerschneide das Blatt in fünf halbe Quadrate, jedes in einer anderen Größe." : `Zerschneide das Blatt in ${level === 1 ? "drei" : "vier"} Dreiecke, die alle ähnlich, aber alle verschieden groß sind.`,
    regelzeile: level === 3 ? "Ein halbes Quadrat entsteht, wenn man ein Quadrat von Ecke zu Ecke durchschneidet. Schnitte gehen von Gitterpunkt zu Gitterpunkt." : "Schnitte gehen von Gitterpunkt zu Gitterpunkt.",
    brett, regeln: [{ r: "aehnlich.familie" }], loesung: { art: "aehnlich", schnitte }, formeln: true, ablauf: { dauer: 3, wann: "geloest" },
    tipps: [
      ["Welche Winkel haben die Ecken des Blatts? Welche davon könnten zu einem Dreieck gehören?", "Eine Ecke mit einem großen Winkel gehört meistens zu mehreren Dreiecken. Welche ist es hier?", "Wo hat das Blatt Ecken mit 45° oder 90°? Dort könnte ein ganzes Dreieck sitzen."][level - 1],
      ["Such ein Dreieck, das an einer Ecke schon fast da ist. Die anderen müssen dieselben Winkel bekommen.", "Vergleiche immer das Verhältnis der Seiten. Bei ähnlichen Dreiecken ist es gleich.", "Such zuerst das größte halbe Quadrat. Die lange Seite des nächsten passt oft an eine kurze Seite des vorigen."][level - 1],
      `Ein guter erster Schnitt geht von ${ort(enden[0])} nach ${ort(enden[1])}.`,
    ],
    weg: [
      ["An einer Ecke beginnen", "Form suchen", "Mit dem größten beginnen"].map((titel, i) => ({ titel, text: ["Eine Ecke wählen, die ganz in einem Dreieck liegt, und dieses Dreieck abtrennen.", "An einer spitzen Ecke ablesen, welche Form die Dreiecke haben könnten.", "Das größte halbe Quadrat liegt mit einer Seite am Rand."][i] }))[level - 1],
      { titel: "Dieselben Winkel", text: "Den Rest so teilen, dass dieselben Winkel noch einmal entstehen. Gleich große Dreiecke fallen weg." },
      { titel: "So passt es", text: `Schnitte ${reihe(schnitte.map(([x, y, u, v]) => `von ${ort([x, y])} nach ${ort([u, v])}`))}.` },
    ],
    ueberraschung: level === 2 && inhalte.every(Number.isInteger) ? `Alle vier haben dieselben Winkel. Ihre Flächen sind ${reihe(inhalte.map(fmt))} Kästchen groß.`
      : level === 1 && inhalte[0] + inhalte[1] === inhalte[2] ? "Das größte Dreieck ist genauso groß wie die beiden anderen zusammen."
      : `Das größte Dreieck hat genau ${fmt(mal)}-\u2060mal so viel Fläche wie das kleinste.`,
  });
}

export const dreiecksfamilie = raetselBlock("knobel-aehn-din", erzeuge);
