// knobel-dezimal-quadrat: Überall gleich viel. Kreuz, Ring und volles Quadrat aus Kommazahlen. Gerechnet wird in Zehnteln.
import { gleichBrett, knobelAufgabe, legung } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { aufzaehlung, zehntel } from "./suche-c";

const saetze = (text: string): number[][] => text.split("|").map((s) => s.trim().split(/\s+/).map(Number));
/** Stufe 1: mindestens zwei verschiedene gleiche Summen sind möglich, meistens passt die größte Karte nicht in die Mitte */
const KREUZ = saetze("3 6 8 9 11 | 7 9 11 12 14 | 2 4 9 11 13 | 6 8 10 13 15 | 4 9 10 14 15 | 1 4 7 9 12 | 5 6 10 11 12 | 1 2 3 14 15 | 2 4 6 12 14 | 5 6 7 13 14 | 3 5 7 9 13 | 3 5 7 13 15 | 3 4 5 9 10 | 4 6 7 8 9 | 8 9 12 13 14 | 2 4 7 9 14 | 5 8 11 12 15 | 2 6 10 11 15 | 4 6 8 13 15 | 2 6 8 10 12 | 3 5 7 12 14 | 5 6 7 11 12 | 1 2 11 12 13 | 6 9 10 12 13");
/** Stufe 2: mindestens 32 Lösungen mit mindestens drei verschiedenen Summen */
const RING = saetze("1 2 3 4 5 6 7 8 | 2 4 6 7 9 11 13 15 | 2 3 4 10 11 12 13 14 | 6 7 8 10 11 12 13 14 | 1 2 3 6 7 8 9 10 | 3 4 6 7 9 10 12 15 | 3 4 5 6 7 9 10 11 | 3 4 5 9 10 11 12 13 | 4 5 6 7 8 13 14 15 | 1 2 3 9 10 11 12 13 | 6 7 9 10 11 12 13 14 | 2 3 4 5 6 13 14 15 | 5 6 7 9 10 11 12 13 | 1 2 3 4 5 7 8 9 | 2 4 5 6 7 9 11 13 | 1 2 3 4 5 8 9 10 | 1 3 4 6 7 9 10 13 | 2 4 5 6 7 8 9 10 | 2 3 4 8 9 10 11 12 | 1 4 5 7 8 10 11 13 | 6 7 8 9 10 12 13 14 | 1 2 3 4 5 12 13 14 | 5 6 8 9 10 11 12 13 | 6 8 9 10 11 12 13 14 | 4 5 6 7 8 10 11 12 | 5 7 9 10 11 12 13 14 | 5 6 7 8 9 10 12 13 | 1 3 5 7 9 11 13 15 | 7 8 9 11 12 13 14 15");
/** Stufe 3: neun Zahlen Start + i · d + j · e mit i, j von 0 bis 2 */
const QUADRAT = [[1, 3], [1, 4], [1, 5], [2, 5], [1, 6], [2, 7], [2, 6], [3, 10]].flatMap(([d, e]) => [1, 2, 3, 4, 5].map((start) => ({ start, d, e })));

const plus = (z: readonly number[]): string => z.map(zehntel).join(" + ");
const sum = (z: readonly number[]): number => z.reduce((a, b) => a + b, 0);

function kreuz(rng: Rng): Draft {
  const karten = pick(rng, KREUZ), gross = Math.max(...karten);
  // zu jeder Mitte die Aufteilung der vier anderen in zwei gleiche Paare
  const alle = karten.flatMap((mitte) => {
    const [a, b, c, d] = karten.filter((k) => k !== mitte);
    return [[a, b, c, d], [a, c, b, d], [a, d, b, c]].filter(([p, q, r, s]) => p + q === r + s).map(([p, q, r, s]) => ({ mitte, summe: p + q + mitte, waagerecht: [r, s], senkrecht: [p, q] }));
  }).sort((x, y) => y.summe - x.summe);
  const { mitte, summe, waagerecht: [links, rechts], senkrecht: [oben, unten] } = alle[0], beste = summe / 10;
  const { diagonalen: _, ...b } = gleichBrett({ zahlen: karten.map(zehntel), form: "kreuz", beste });
  return knobelAufgabe({
    ...b, regelzeile: "Gleiche Summen bekommen das gleiche Zeichen.", frage: "Lege die fünf Karten ins Kreuz. Waagerecht und senkrecht soll dieselbe Summe herauskommen, und zwar eine möglichst große.", loesung: legung(b.brett, [oben, links, mitte, rechts, unten].map(zehntel)),
    tipps: ["Welche Karte zählt in beiden Reihen mit?", "Die vier Karten außen müssen zwei Paare mit gleicher Summe ergeben. Fang mit großen Karten in der Mitte an.", `In die Mitte gehört die ${zehntel(mitte)}.`],
    weg: [
      { titel: "Die Mitte zählt doppelt", text: `Je größer die Karte in der Mitte, desto größer die Summe.${mitte === gross ? "" : ` Mit der ${zehntel(gross)} in der Mitte gibt es aber keine zwei gleichen Paare.`}` },
      { titel: "Zwei gleiche Paare", text: `Mit der ${zehntel(mitte)} in der Mitte passen die vier anderen zusammen.`, rechnung: [`${plus([links, rechts])} = ${zehntel(links + rechts)}`, `${plus([oben, unten])} = ${zehntel(oben + unten)}`] },
      { titel: "Summe", text: "Beide Reihen ergeben gleich viel.", rechnung: [`${plus([links, mitte, rechts])} = ${zehntel(summe)}`, `${plus([oben, mitte, unten])} = ${zehntel(summe)}`] },
    ],
    ueberraschung: mitte === gross ? "Die Mitte zählt doppelt. Darum gehört die größte Karte dorthin." : `Die größte Karte ${zehntel(gross)} gehört hier nicht in die Mitte. Mit ihr werden die Reihen nie gleich.`,
  });
}

/** alle Ringe: Felder oben links, oben, oben rechts, links, rechts, unten links, unten, unten rechts */
function ringe(karten: readonly number[]): number[][] {
  const out: number[][] = [];
  for (const a of karten) for (const c of karten) for (const f of karten) for (const h of karten) {
    if (new Set([a, c, f, h]).size < 4) continue;
    for (const b of karten) { const s = a + b + c, ring = [a, b, c, s - a - f, s - c - h, f, s - f - h, h]; if (new Set(ring).size === 8 && ring.every((z) => karten.includes(z))) out.push(ring); }
  }
  return out;
}
function ring(rng: Rng): Draft {
  const karten = pick(rng, RING), alle = ringe(karten), [a, b, c, d, e, f, g, h] = alle[0], s = a + b + c;
  const summen = [...new Set(alle.map((r) => r[0] + r[1] + r[2]))].sort((x, y) => x - y).map(zehntel);
  const { diagonalen: _, ...rahmen } = gleichBrett({ zahlen: karten.map(zehntel), form: "ring" });
  return knobelAufgabe({
    ...rahmen, regelzeile: "Gleiche Summen bekommen das gleiche Zeichen.", frage: "Lege alle acht Karten in den Ring. Alle vier Seiten sollen dieselbe Summe haben.", loesung: legung(rahmen.brett, alle[0].map(zehntel)),
    tipps: [
      "Welche Felder gehören zu zwei Seiten gleichzeitig?",
      "Leg zuerst nur die vier Ecken. Zwischen zwei kleinen Ecken muss eine große Karte liegen.",
      `In einer Lösung liegen oben ${aufzaehlung([a, b, c].map(zehntel))}.`,
    ],
    weg: [
      { titel: "Zuerst die Ecken", text: `Jede Ecke zählt bei zwei Seiten mit. Lege in die Ecken zum Beispiel ${aufzaehlung([a, c, h, f].map(zehntel))}.` },
      { titel: "Dazwischen auffüllen", text: `Bei der Summe ${zehntel(s)} fehlen zwischen den Ecken genau die übrigen Karten.`, rechnung: [[a, c, b], [c, h, e], [h, f, g], [f, a, d]].map(([x, y, z]) => `${zehntel(s)} − ${zehntel(x)} − ${zehntel(y)} = ${zehntel(z)}`) },
    ],
    ueberraschung: `Mit diesen Karten gehen die Summen ${aufzaehlung(summen)}. Schaffst du noch eine andere?`, weiterspielen: true,
  });
}

function quadrat(rng: Rng): Draft {
  const { start, d, e } = pick(rng, QUADRAT), z = (i: number, j: number) => start + i * d + j * e;
  const karten = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => z(i, j))).sort((x, y) => x - y), alles = sum(karten), summe = alles / 3;
  // In jeder Zeile und Spalte kommen alle drei i und alle drei j vor. Die Diagonalen stimmen dabei nicht.
  const zeilen = [[z(0, 0), z(1, 1), z(2, 2)], [z(2, 1), z(0, 2), z(1, 0)], [z(1, 2), z(2, 0), z(0, 1)]];
  const { diagonalen, ...b } = gleichBrett({ zahlen: karten.map(zehntel), form: "voll" });
  return knobelAufgabe({
    ...b, regelzeile: "Gleiche Summen bekommen das gleiche Zeichen.", frage: "Lege alle neun Karten. Jede Zeile und jede Spalte soll dieselbe Summe haben.", loesung: legung(b.brett, zeilen.flat().map(zehntel)),
    tipps: [
      "Rechne alle neun Karten zusammen. Wie viel bekommt jede der drei Zeilen?",
      "Mach zuerst nur die drei Zeilen gleich. Tausche danach innerhalb einer Zeile, dann bleibt ihre Summe.",
      `In einer Lösung liegen oben ${aufzaehlung(zeilen[0].map(zehntel))}.`,
    ],
    weg: [
      { titel: "Gerecht verteilen", text: `Alle Karten zusammen ergeben ${zehntel(alles)}. Jede Zeile bekommt ein Drittel davon.`, rechnung: [`${zehntel(alles)} : 3 = ${zehntel(summe)}`] },
      { titel: "Drei Zeilen", text: `Suche drei Gruppen mit der Summe ${zehntel(summe)}.`, rechnung: zeilen.map((r) => `${plus(r)} = ${zehntel(summe)}`) },
      { titel: "In den Zeilen schieben", text: "Tausche nur innerhalb der Zeilen, bis auch alle Spalten stimmen. Die Zeilensummen ändern sich dabei nicht." },
    ],
    weiterspielen: true,
    ueberraschungen: [
      { text: `Auch beide Diagonalen ergeben ${zehntel(summe)}. Das ist ein echtes magisches Quadrat.`, wenn: diagonalen.map((wert) => ({ r: "soll", wert, ziel: summe / 10 })) },
      { text: `Es geht sogar so, dass auch beide Diagonalen ${zehntel(summe)} ergeben. Willst du weiterschieben?` },
    ],
  });
}

export const gleichViel = raetselBlock("knobel-dezimal-quadrat", (level: Level, rng: Rng) => (level === 1 ? kreuz(rng) : level === 2 ? ring(rng) : quadrat(rng)));
