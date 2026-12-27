// knobel-zuf-fair: Wer wäscht ab? Züge aus einem Beutel so auf Kinder verteilen, dass jedes genau so oft die erste rote Kugel zieht wie verlangt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type AbwaschBrett, lagen, zugZahl } from "@schule/luecken/src/content/knobel/art-abwasch";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";

/** Rote, weiße Kugeln, Verhältnis der Fälle; dann fester Zug, Zug in Tipp 3 (beide ab 0) und eine Lösung. + = es gibt weitere Lösungen */
const RAETSEL: Record<Level, string> = {
  1: `2611-10TLLTTLL+ 2711-40TLTLLTLT+ 3511-01LTTLTL 3611-30LTTLTLL 3711-50LTTLTLLT+ 2412-30TTLLT 2512-40TTLTLL+ 2712-01LTTTLTTT+ 2812-80TTLTLTTLL+ 3612-30TTLLTLT 3712-40TTLTLLLT
    2613-01LTTTTTT 2713-30TTTLLTTT+ 3513-01TTLTLL 3613-40TLTTTTT 3713-20TTLTTLLT 2611-01LTLTTLT+ 2711-70TLTLLTLT+ 3511-10TLLTLT 3611-01TLLTLTT 3711-20TLTLLLTL+ 2412-40TLTTL
    2512-40LTTTTL+ 2712-20TTLTTLLL+ 2812-70TTLTTLLTL+ 3612-20TTLLTLT 3712-01TTLTLLLT+ 2613-40TLTTTTL+ 2713-40TTTTLLLT+ 3513-10TTLTLL`,
  2: `24111-10ALTTL+ 25111-10LTAATL+ 27111-10TLALATAT+ 36111-40LTAATAT+ 24122-10TALAT 28122-10ALATTTTAL+ 26112-50AALTTLA+ 27112-20ATLAALTA+ 36112-50ATLALAA+ 25133-20ATTLAA+
    26133-20TATLAAA+ 24111-10ATLLT+ 25111-30LATTAL+ 27111-20ATLLATTL+ 36111-60TLAALAL+ 24122-01ATLTA 28122-01LTATAATAT+ 26112-01AALTTLA+ 27112-01LATAATAL+ 36112-01ALTATAA+
    25133-50ATTLAA 26133-30TAALTTA+ 24111-20ATLLT+ 25111-30LTAATL+ 27111-01LATTLAAT+ 36111-01LTAATAT+ 24122-30TALAT 28122-50AATTTLLLA+ 26112-60LAATTAA+ 27112-60ALATTALA+`,
  3: `2711-60TLTLLTLT+ 3511-50TLLTLT 3711-30LTTLTLLT 2512-01TTLTLL 2712-10TTTLLTLL+ 3712-70TTLLTTLL 3513-40TTLTLL 25111-50ATLLTA+ 28111-70TALALTLTA+ 28122-10TTAAALLLT+
    2711-10LTTLTLLT+ 3511-01LTTLTL 3711-30TLLTLTTL 2512-10TTLTLL 2712-70TTTLLTLL+ 3712-50TTLLTTLL 3513-10TTLTLL 25111-40TLAALT+ 28111-10ATLLATTLA+ 28122-60ATATLTLAL+
    2711-01LLTTTTLL+ 3511-30LTTLTL 3711-60TLLTLTTL 2512-30TTLTLL 2712-60TTLTTLLL+ 3712-70TTLTLLLT 3513-30TTLTLL 25111-30TALLAT+ 28111-70ALTLTATAL+ 28122-20AATTTLLLA+`,
};

const NAMEN = ["Lea", "Tim", "Mia"], TEIL = ["", "", "halb", "ein Drittel"];

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, RAETSEL[level].split(/\s+/)), [vorn, hinten] = eintrag.replace("+", "").split("-"), [rot, weiss, ...teil] = ziffern(vorn), [fest, tipp] = ziffern(hinten.slice(0, 2)), wer = [...hinten.slice(2)].map((k) => "LTA".indexOf(k)), namen = NAMEN.slice(0, teil.length), zwei = teil.length === 2, mehrere = eintrag.endsWith("+");
  const brett: AbwaschBrett = { art: "abwasch", rot, weiss, namen, fest: [fest, wer[fest]], teil, ...(level === 3 ? { gleichOft: true as const } : {}) }, alle = lagen(brett), gewichte = Array.from({ length: zugZahl(brett) }, (_, i) => alle.filter((l) => l[0] === i).length), summe = teil.reduce((a, b) => a + b, 0), [x, y, z] = teil;
  const auftrag = z > y ? "Mia hat gekleckert. Verteile die Züge so, dass sie doppelt so oft abwäscht wie Lea und doppelt so oft wie Tim." : y > x ? `Lea hat gekocht. Verteile die Züge so, dass sie nur ${TEIL[y]} so oft abwäscht wie Tim${zwei ? "" : ` und nur ${TEIL[y]} so oft wie Mia`}.` : `Verteile die Züge so, dass ${zwei ? "beide" : "alle drei"} gleich oft abwaschen.`;
  const name = namen[wer[tipp]], achter = level === 3 && zwei && x === y && wer.length === 8;
  return knobelAufgabe({
    frage: `Wer die erste rote Kugel zieht, muss abwaschen. ${auftrag}${level === 3 ? ` ${zwei ? "Beide" : "Alle"} ziehen gleich viele Male.` : ""}`,
    regelzeile: "Es wird nacheinander gezogen, keine Kugel kommt zurück.", brett, loesung: { art: "abwasch", zuege: wer.map((k) => k + 1) }, regeln: [{ r: "abwasch.gerecht" }], formeln: true, ablauf: { dauer: 3.8 },
    tipps: [
      ["Gib Lea nur einen einzigen Zug und prüfe. Dann gib ihr einen anderen. Sind alle Züge gleich gefährlich?", "Welcher Zug ist der gefährlichste? Wer ihn bekommt, darf sonst nicht mehr viel ziehen.", "Wer einen sehr gefährlichen Zug bekommt, braucht zum Ausgleich harmlose. Wo liegen die?"][level - 1],
      ["Finde heraus, zu wie vielen Lämpchen jeder Zug gehört. Dann verteile die Zahlen.", "Schreibe an jeden Zug, zu wie vielen Lämpchen er gehört. Wie viele Lämpchen stehen jedem Kind zu?", "Schreibe an jeden Zug, zu wie vielen Lämpchen er gehört. Tausche dann zwei Züge gegeneinander, so bleibt die Zahl der Züge gleich."][level - 1],
      mehrere ? `Bei einer Lösung ${tipp ? "bekommt" : "zieht"} ${name} ${tipp ? `Zug ${tipp + 1}` : `als ${name === "Tim" ? "Erster" : "Erste"}`}.` : `${name} bekommt Zug ${tipp + 1}.`,
    ],
    weg: [
      { titel: "Lagen zählen", text: `Die ${rot} roten Kugeln können auf ${alle.length} Arten liegen, alle gleich wahrscheinlich. Kommt die erste rote im 1. Zug, liegt der Rest auf den ${rot + weiss - 1} Plätzen dahinter, das sind ${gewichte[0]} Lagen. Im 2. Zug sind es nur noch ${gewichte[1]}.` },
      { titel: "Züge vergleichen", text: `Der Reihe nach gehören zu den Zügen ${gewichte.join(", ")} Lagen.` },
      { titel: "Aufteilen", text: `Jedem Kind stehen zu: ${namen.map((k, i) => `${k} ${(alle.length * teil[i]) / summe}`).join(", ")}.` },
      { titel: "Eine Lösung", text: `${namen.map((k, i) => `${k} bekommt ${wer.filter((w) => w === i).length > 1 ? "die Züge" : "nur Zug"} ${wer.flatMap((w, j) => (w === i ? [j + 1] : [])).join(", ").replace(/, (?=[^,]*$)/, " und ")}`).join(", ")}.`, rechnung: namen.map((_, i) => { const g = gewichte.filter((__, j) => wer[j] === i); return g.length > 1 ? `${g.join(" + ")} = ${g.reduce((a, b) => a + b, 0)}` : String(g[0]); }) },
    ],
    ueberraschung: level === 1 ? "Mit nur einer roten Kugel wäre es egal, wer wann zieht. Dann ist jeder Zug gleich gefährlich." : level === 2 ? `Der erste Zug ist der gefährlichste: In ${gewichte[0]} von ${alle.length} Fällen ist sofort Schluss.` : achter ? "Die Reihenfolge Lea, Tim, Tim, Lea, Tim, Lea, Lea, Tim ist gerecht, bei 2 und auch bei 3 roten Kugeln." : "Gleich oft ziehen und gleich oft abwaschen sind zwei verschiedene Dinge.",
  });
}

export const abwasch = raetselBlock("knobel-zuf-fair", erzeuge);
