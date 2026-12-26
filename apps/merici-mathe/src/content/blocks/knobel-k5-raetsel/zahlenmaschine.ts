// knobel-zahl-kaprekar: die Zahl finden, die eine Zahlenmaschine nicht verändert.
import { einstellung, knobelAufgabe, type Maschine, maschine, maschinenBrett } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, raetselBlock } from "../util-knobel5";
import { merke, zuerst } from "./suche";

/** Stufe 1: mal so viel; Stufe 2 und 3: so viel dazu, ausgewählt sind Zahlen mit genau einer Lösung. Was zuerst kommt, steht vorn. */
export const MASCHINEN: Record<Level, number[]> = {
  1: [7, 4, 2, 3, 5, 6, 8, 9],
  2: [0, 21, 24, 30, 32, 37, 41, 43, 48, 52, 54, 62, 72, 82, 90, 91, 92],
  3: [0, 23, 40, 51, 52, 60, 72, 81, 84, 88, 90, 93],
};
export const maschineVon = (level: Level, zahl: number): Maschine => (level === 1 ? { rechne: "ziffernsumme", mal: zahl } : { rechne: "spanne", dazu: zahl });

/** alle Zahlen (mit Nullen vorn), die unverändert herauskommen; lauter Nullen zählen nicht */
export const bleibt = merke((level: number, zahl: number): string[] => {
  const stellen = level + 1, m = maschineVon(level as Level, zahl);
  return Array.from({ length: 10 ** stellen - 1 }, (_, i) => String(i + 1).padStart(stellen, "0")).filter((x) => maschine(m, x).ergebnis === x);
});

/** Weg vom Ergebnis zum nächsten Ergebnis bis zur Lösung, von der ersten Startzahl aus, bei der das kurz genug klappt */
function kette(m: Maschine, stellen: number, ziel: string): string[] {
  for (let start = Number("1234".slice(0, stellen)); start < 10 ** stellen; start++) {
    const zahlen = [String(start)];
    while (zahlen.length < 7 && zahlen.at(-1) !== ziel) zahlen.push(maschine(m, zahlen.at(-1)!).ergebnis);
    if (zahlen.length > 2 && zahlen.at(-1) === ziel) return zahlen;
  }
  return [];
}

function erzeuge(level: Level, rng: Rng): Draft {
  const zahl = level === 1 ? zuerst(rng, MASCHINEN[1], 2) : zuerst(rng, MASCHINEN[level]);
  const m = maschineVon(level, zahl), stellen = (level + 1) as 2 | 3 | 4, loesungen = bleibt(level, zahl), x = loesungen[0], { rechnung, ergebnis } = maschine(m, x);
  const brett = maschinenBrett({ stellen, maschine: m }), rechne = `${rechnung} = ${ergebnis}`;
  if (level === 1) return knobelAufgabe({
    ...brett,
    frage: `Die Maschine zählt die zwei Ziffern deiner Zahl zusammen und rechnet dann mal ${zahl}. Finde eine Zahl, die genau so wieder herauskommt.`,
    loesung: einstellung(x),
    tipps: [
      "Schau auf deine Ergebnisse. Könnte die 23 jemals herauskommen?",
      `Alles, was herauskommt, gehört zur ${zahl}er-Reihe. Teste nur solche Zahlen.`,
      `${loesungen.length > 1 ? "Eine Lösung hat vorn die" : "Vorn steht die"} ${x[0]}.`,
    ],
    weg: [
      { titel: "Was kommt überhaupt heraus?", text: `Nur Zahlen aus der ${zahl}er-Reihe können herauskommen. Alle anderen musst du nicht testen.` },
      { titel: "Der Reihe nach testen", text: `Bei ${x} kommt wieder ${x} heraus.`, rechnung: [rechne] },
    ],
    ueberraschungen: loesungen.map((l) => ({
      text: `Drehe deine Zahl um. Die ${[...l].reverse().join("")} bleibt bei einer Maschine stehen, die mal ${11 - zahl} rechnet.`,
      wenn: [{ r: "soll", wert: { m: "maschine", maschine: m }, ziel: l }],
    })),
  });
  const weg = kette(m, stellen, x), anzahl = level === 3 ? "vier" : "drei";
  return knobelAufgabe({
    ...brett,
    frage: `Die Maschine legt aus deinen ${anzahl} Ziffern die größte und die kleinste Zahl und zieht sie voneinander ab. ${zahl ? `Dann zählt sie ${zahl} dazu. ` : ""}Finde die Zahl, die genau so wieder herauskommt.`,
    loesung: einstellung(x),
    tipps: level === 2
      ? ["Stelle ganz verschiedene Zahlen ein und vergleiche die Ergebnisse auf dem Zettel. Wie viele verschiedene bekommst du?", "Die gesuchte Zahl muss selbst ein Ergebnis sein. Stelle also ein Ergebnis vom Zettel ein. Und dann?", `Vorn steht die ${x[0]}.`]
      : ["Schau auf den Zettel: Welche Zahlen kommen heraus, welche nie?", "Stelle ein Ergebnis wieder ein, immer weiter. Drehst du dich im Kreis, dann fang mit einer ganz anderen Zahl neu an.", x[0] === x.at(-1) ? `Vorn und hinten steht eine ${x[0]}.` : `Vorn steht die ${x[0]}, hinten die ${x.at(-1)}.`],
    weg: [
      { titel: "Was kommt überhaupt heraus?", text: `Die Maschine kennt nur ${level === 2 ? "zehn" : "55"} verschiedene Ergebnisse. Die gesuchte Zahl ist eines davon.` },
      ...(weg.length ? [{ titel: "Ergebnis wieder einstellen", text: `Stelle jedes Ergebnis wieder als Zahl ein. ${weg[0]} wird zu ${weg[1]}, ${weg.length > 3 ? `dann kommen ${weg.slice(2, -1).join(", ")} und ${weg.at(-1)}` : `dann kommt ${weg.at(-1)}`}.` }] : []),
      { titel: "Prüfen", text: "So bleibt die Zahl gleich.", rechnung: [rechne] },
    ],
    ueberraschung: zahl
      ? (level === 2 ? "Es gibt 1000 Einstellungen, aber die Maschine macht daraus nur 10 verschiedene Zahlen." : "Es gibt 10 000 Einstellungen, aber die Maschine macht daraus nur 55 verschiedene Zahlen.")
      : level === 2
        ? "Fang mit irgendeiner Zahl an und stelle immer wieder das Ergebnis ein. Nach höchstens 6 Schritten steht die 495 da. Nur drei gleiche Ziffern schaffen es nicht."
        : "Die 6174 ist berühmt. Sie heißt Kaprekar-Konstante, nach dem Mathelehrer aus Indien, der sie entdeckt hat. Fast jede vierstellige Zahl landet nach höchstens 7 Schritten bei ihr.",
    ...(zahl ? {} : { weiterspielen: true }),
  });
}

export const zahlenmaschine = raetselBlock("knobel-zahl-kaprekar", erzeuge);
