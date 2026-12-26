// knobel-teil-fehlende-ziffer: Die Abreißzahl. Jedes Anfangsstück der Zahl ist durch seine Länge teilbar.
import { abreissBrett, knobelAufgabe, legung } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { reihenfolgen } from "./suche-c";

/** Kartensätze mit wenigen Lösungen (Stufe 1 und 2: 2 bis 6, Stufe 3: 1 bis 4) */
const KARTEN: Record<Level, string[]> = {
  1: "45678 36789 12345 02679 45689 23467 23578 13678 01259 12367 12347 01469 01467 35678 34567 12569 12456 15689 01257 02457 01478 01456 13467 46789 12458 01249 14568 01369 12469 12789".split(" "),
  2: "0124589 2345678 2356789 0123568 0124578 1245678 0245789 0245689 0125689 3456789 1235689 0234679 1345678 0256789 0235678 1345689 0234569 1245789 0345689 1234568 0123458 0123469 0124789 1234578 0234589 0234789 0234568 1456789 1245689 2345689".split(" "),
  3: "01234578 01234689 01234789 01235678 01245789 01246789 01256789 01345678 01345679 01345689 01456789 02345789 02346789 02356789 03456789 12345678 12345679 12345689 12345789 12356789 12456789 13456789 23456789".split(" "),
};
const PLAETZE: Record<Level, number> = { 1: 4, 2: 6, 3: 7 };
const FRAGE: Record<Level, string> = {
  1: "Lege vier der fünf Karten zu einer Zahl. Die ersten zwei Ziffern sollen durch 2 teilbar sein, die ersten drei durch 3 und alle vier durch 4.",
  2: "Lege sechs der sieben Karten zu einer Zahl. Die ersten zwei Ziffern sollen durch 2 teilbar sein, die ersten drei durch 3 und so weiter, bis alle sechs durch 6.",
  3: "Lege sieben der acht Karten zu einer Zahl. Die ersten zwei Ziffern sollen durch 2 teilbar sein, die ersten drei durch 3 und so weiter, bis alle sieben durch 7.",
};
const TIPPS: Record<Level, [string, string]> = {
  1: ["Welche Karten können auf Platz 2 liegen? Und welche auf Platz 4?", "Leg auf Platz 2 und 4 gerade Ziffern. Probiere dann vorn und auf Platz 3 die übrigen Karten."],
  2: ["Auf einen der sechs Plätze passen nur ganz wenige Karten. Auf welchen?", "Leg zuerst Platz 5 fest, dort geht nur 0 oder 5. Auf Platz 2, 4 und 6 gehören gerade Ziffern."],
  3: ["Für Platz 5 hast du kaum eine Wahl. Was heißt das für Platz 2, 4 und 6?", "Such erst die ersten sechs Ziffern. Passt am Ende die 7 nicht, tausch zum Beispiel die erste und die dritte Ziffer."],
};
const WEG: Record<Level, string> = {
  1: "Auf Platz 2 und auf Platz 4 passt nur eine gerade Ziffer. Dort hast du die kleinste Auswahl.",
  2: "Auf Platz 5 geht nur 0 oder 5. Auf Platz 2, 4 und 6 passt nur eine gerade Ziffer.",
  3: "Auf Platz 5 geht nur 0 oder 5. Auf Platz 2, 4 und 6 passt nur eine gerade Ziffer. Liegt die 0 auf einem davon, bleibt für Platz 5 die 5.",
};
const SATZ: Record<Level, string> = {
  1: "Auf Platz 2 und 4 liegt in jeder Lösung eine gerade Ziffer.",
  2: "Auf Platz 5 kann nur 0 oder 5 liegen. Dieser Platz war von Anfang an fast entschieden.",
  3: "Es geht sogar mit allen neun Karten von 1 bis 9. Dafür gibt es auf der ganzen Welt nur eine einzige Zahl.",
};

function erzeuge(level: Level, rng: Rng): Draft {
  const ziffern = [...pick(rng, KARTEN[level])], n = PLAETZE[level];
  const loesungen = reihenfolgen(ziffern, n, (z) => z[0] !== "0" && Number(z.join("")) % z.length === 0).map((z) => z.join("")).sort();
  const muster = loesungen[0], b = abreissBrett({ ziffern: ziffern.map(Number), plaetze: n });
  const tipp = (zahl: string) => `${loesungen.length > 1 ? "In einer Lösung beginnt die Zahl" : "Die Zahl beginnt"} mit ${zahl.slice(0, level + 1)}.`;
  return knobelAufgabe({
    ...b, frage: FRAGE[level], loesung: legung(b.brett, [...muster]),
    tipps: [...TIPPS[level], tipp(muster)],
    tippJeLoesung: loesungen.map((zahl) => ({ loesung: legung(b.brett, [...zahl]), tipp: tipp(zahl) })),
    weg: [
      { titel: "Enge Plätze zuerst", text: WEG[level] },
      { titel: "Von links bauen", text: "Lege Karte für Karte. Geht ein Streifen nicht auf, probiere an dieser Stelle eine andere Karte." },
      { titel: "Nachrechnen", text: `${loesungen.length > 1 ? "Zum Beispiel geht es mit" : "Es geht nur mit"} ${fmt(Number(muster))}.`, rechnung: Array.from({ length: n - 1 }, (_, i) => { const zahl = Number(muster.slice(0, i + 2)); return `${fmt(zahl)} : ${i + 2} = ${fmt(zahl / (i + 2))}`; }) },
    ],
    ueberraschung: SATZ[level],
  });
}

export const abreisszahl = raetselBlock("knobel-teil-fehlende-ziffer", erzeuge);
