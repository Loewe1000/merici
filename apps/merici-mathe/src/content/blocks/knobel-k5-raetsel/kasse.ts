// knobel-zahl-runden-raetsel: Einkäufe so auf Tüten verteilen, dass eine Kasse, die jede Tüte rundet, möglichst wenig verlangt.
import { knobelAufgabe, legung, tuetenBrett } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke, reihe } from "./suche";

const PLAETZE = 4;
/** Preise je Aufgabe. Geprüft: bei allen gibt es nur wenige Packungen mit dem kleinsten Betrag (1 bis 3, 1 bis 4, 1 bis 8). */
const lies = (text: string) => text.split("; ").map((a) => a.split(" ").map(Number));
export const PREISE: Record<Level, number[][]> = {
  1: lies(
    "4 5 16 17 19; 2 6 15 18 19; 3 4 13 14 18; 5 13 15 18 19; 3 4 13 15 16; 6 9 14 15 16; 5 6 7 14 18; 6 11 13 14 17; 3 7 10 14 17; 2 4 7 11 16; " +
    "2 13 14 15 17; 2 4 7 8 19; 5 7 13 17 19; 2 4 6 14 16; 4 6 11 14 16; 2 4 7 12 16; 7 11 12 14 16; 4 5 9 11 12; 2 4 6 7 12; 4 6 7 11 13; " +
    "4 11 12 16 18; 7 8 13 14 19; 3 6 9 14 18; 4 7 9 13 17; 3 5 8 9 15; 2 4 10 12 13; 3 4 8 11 15; 4 8 9 13 16; 4 9 10 12 15; 3 4 17 18 19; " +
    "3 5 11 13 18; 3 7 9 15 16; 3 10 14 16 18; 2 5 11 13 19; 2 5 10 14 19; 7 8 14 15 17; 2 7 12 14 16; 3 4 6 11 17; 4 6 7 8 16; 6 12 15 18 19",
  ),
  2: lies(
    "4 11 14 15 17 26 28; 3 9 12 15 17 22 27; 2 8 13 14 15 16 27; 4 11 13 14 19 27 28; 3 4 6 8 12 20 22; 3 6 14 15 16 23 28; 2 3 15 16 19 21 28; " +
    "3 6 12 13 21 23 26; 3 7 9 15 25 26 29; 4 6 14 15 18 19 20; 4 5 12 16 17 23 28; 4 5 11 13 16 22 24; 3 9 14 16 21 22 29; 3 8 11 17 24 26 27; " +
    "4 5 6 9 13 22 26; 2 5 8 18 22 24 26; 4 6 11 14 21 23 26; 2 3 6 9 13 25 26; 3 4 11 12 14 16 25; 4 6 8 12 21 25 28; 3 4 8 11 13 19 27; " +
    "2 5 6 9 12 16 24; 4 9 12 13 14 16 18; 5 9 16 17 21 22 24; 5 9 13 14 18 23 24; 5 6 14 18 23 24 26; 2 6 7 14 15 18 22; 4 6 7 15 16 19 27; " +
    "2 6 7 15 19 22 23; 4 6 11 14 18 25 28; 3 11 13 14 17 18 28; 2 4 5 6 12 23 24; 2 7 8 11 14 25 27; 2 4 9 22 24 27 28; 3 9 11 19 23 24 26; " +
    "3 5 6 11 19 24 27; 4 9 16 18 22 23 24; 5 7 8 18 23 24 29; 2 4 5 7 12 27 28; 6 7 12 17 18 21 23",
  ),
  // erst 20 Aufgaben, bei denen es umsonst geht, dann 20 für 100 €
  3: lies(
    "9 10 16 18 21 23 42 43; 12 13 14 16 18 22 42 44; 7 8 13 19 23 28 43 44; 9 11 12 15 23 27 41 42; 8 9 12 13 21 32 43 44; 10 12 14 15 21 24 41 43; " +
    "7 8 17 19 20 24 43 44; 8 12 13 17 20 24 42 44; 10 12 14 17 18 25 40 44; 11 14 15 17 18 23 42 43; 11 12 13 14 21 23 43 44; 7 9 16 18 22 26 43 44; " +
    "9 10 11 17 21 30 41 42; 9 12 15 17 21 23 42 44; 10 12 13 18 20 22 42 44; 8 10 11 16 24 26 42 44; 10 13 15 17 19 24 41 44; 7 8 9 13 29 30 43 44; " +
    "7 8 13 17 22 28 43 44; 7 11 12 13 21 30 43 44; 18 24 28 31 40 43 45 57; 14 19 29 35 45 49 50 51; 15 28 34 36 37 39 44 45; 13 22 27 32 39 46 51 55; " +
    "12 17 23 31 43 49 52 54; 23 25 31 34 41 42 43 46; 14 16 31 41 44 46 48 49; 14 15 18 35 44 45 56 57; 17 21 32 33 35 39 47 53; 15 16 21 30 44 48 54 56; " +
    "19 25 27 28 37 44 47 50; 13 15 16 40 42 49 52 54; 18 23 27 37 38 40 46 50; 19 22 29 31 41 42 46 54; 17 27 28 39 41 42 46 48; 12 26 29 31 35 46 47 54; " +
    "17 22 25 28 34 47 51 54; 19 20 28 30 39 45 52 56; 12 21 22 37 40 41 49 57; 15 20 21 36 39 45 48 56",
  ),
};
const summe = (preise: readonly number[]) => preise.reduce((a, b) => a + b, 0);

/** kleinster Betrag an der Kasse und alle Packungen dazu (ohne leere Tüten) */
export const besteKasse = merke((einkauf: string, tueten: number, auf: 10 | 100): { betrag: number; packungen: number[][][] } => {
  const preise = einkauf.split(" ").map(Number);
  let betrag = Infinity, packungen: number[][][] = [];
  const packe = (i: number, da: number[][]) => {
    if (i === preise.length) {
      const p = summe(da.map((t) => Math.floor((summe(t) + auf / 2) / auf) * auf));
      if (p < betrag) { betrag = p; packungen = []; }
      if (p === betrag) packungen.push(da);
      return;
    }
    da.forEach((t, k) => { if (t.length < PLAETZE) packe(i + 1, da.map((q, j) => (j === k ? [...q, preise[i]] : q))); });
    if (da.length < tueten) packe(i + 1, [...da, [preise[i]]]);
  };
  packe(0, []);
  return { betrag, packungen };
});

const ZAHLWORT: Record<number, string> = { 3: "drei", 4: "vier", 5: "fünf", 7: "sieben", 8: "acht" };
const euro = (n: number) => `${n} €`;

function erzeuge(level: Level, rng: Rng): Draft {
  const preise = pick(rng, PREISE[level]), tueten = level === 1 ? 3 : 4, auf = level === 3 ? 100 : 10;
  const { betrag, packungen } = besteKasse(preise.join(" "), tueten, auf), alles = summe(preise), geschenkt = alles - betrag;
  const brett = tuetenBrett({ preise, tueten, auf, ziel: betrag, plaetze: PLAETZE });
  const lage = (packung: number[][]) => legung(brett.brett, Array.from({ length: tueten }, (_, t) => Array.from({ length: PLAETZE }, (_, i) => packung[t]?.[i] ?? null)).flat());
  /** eine kleine Tüte mit mindestens zwei Sachen */
  const tipp = (packung: number[][]) => {
    const voll = packung.filter((t) => t.length > 1).sort((a, b) => a.length - b.length || summe(b) - summe(a));
    return `In ${packungen.length > 1 ? "eine Tüte könnten" : "eine Tüte gehören"} genau diese${packungen.length > 1 ? " kommen" : ""}: ${reihe((voll.find((t) => summe(t) < 50) ?? voll[0]).map(euro))}.`;
  };
  const packung = packungen[0], kosten = packung.map(summe).sort((a, b) => a - b), kasse = kosten.map((k) => Math.floor((k + auf / 2) / auf) * auf);
  const was = level === 3 ? `Diese Kasse rundet den Preis jeder Tüte auf Hunderter. Packe die acht Sachen so in die vier Tüten, dass du ${betrag === 0 ? "gar nichts bezahlst" : `nur ${euro(betrag)} bezahlst`}.`
    : `Die Kasse rundet den Preis jeder Tüte auf Zehner. Packe die ${ZAHLWORT[preise.length]} Sachen so in die ${ZAHLWORT[tueten]} Tüten, dass du zusammen nur ${euro(betrag)} bezahlst.`;
  const tipps: [string, string] = level === 1
    ? ["Pack irgendetwas in eine Tüte und schau, was die Kasse daraus macht. Wann schenkt sie dir etwas, wann nimmt sie dir etwas weg?", "Endet der Preis einer Tüte auf 4, schenkt dir die Kasse 4 €. Mehr geht nicht. Suche Sachen, die zusammen auf 4 oder 3 enden."]
    : level === 2
      ? [`Zusammen kosten die Sachen ${euro(alles)}, du sollst ${euro(betrag)} bezahlen. Wie viel muss dir jede Tüte ungefähr schenken?`, `Achte nur auf die letzten Ziffern. ${geschenkt === 16 ? "Alle vier" : geschenkt === 15 ? "Fast alle" : "Mindestens zwei"} Tüten müssen auf 4 enden.`]
      : betrag === 0
        ? ["Wie viel darf in einer Tüte sein, die nichts kostet?", "In jede Tüte dürfen höchstens 49 €. Bring zuerst die teuren Sachen unter. Die übrigen Tüten müssen dann fast voll werden."]
        : ["Wie viel darf in einer Tüte sein, die nichts kostet? Und wie viel in einer, die 100 € kostet?", "In drei Tüten dürfen höchstens 49 €, in die vierte bis zu 149 €. Mach zuerst die drei kleinen möglichst voll."];
  return knobelAufgabe({
    ...brett,
    frage: was,
    loesung: lage(packung),
    tipps: [...tipps, tipp(packung)],
    ...(packungen.length > 1 ? { tippJeLoesung: packungen.map((p) => ({ loesung: lage(p), tipp: tipp(p) })) } : {}),
    weg: [
      { titel: "Knapp unter der Grenze", text: level === 3 ? "Bis 49 € wird eine Tüte zu 0 €. Ab 50 € kostet sie schon 100 €. Darum soll möglichst viel hinein, aber nie zu viel." : "Bis zur 4 am Ende rundet die Kasse ab, ab der 5 rundet sie auf. Am meisten schenkt sie dir bei einer 4." },
      {
        titel: "Packen",
        text: `Die Tüten kosten ${reihe(kosten.map(euro))}. ${level < 3 ? "Die Kasse rundet, und du bezahlst:" : betrag === 0 ? "Alle liegen unter 50 €." : `${kosten.filter((k) => k < 50).length === 3 ? "Drei" : "Einige"} werden zu 0 €, ${kosten.filter((k) => k < 50).length === 3 ? "eine" : "der Rest"} wird zu 100 €.`}`,
        ...(level < 3 ? { rechnung: [`${kasse.join(" + ")} = ${betrag}`] } : {}),
      },
    ],
    ueberraschung: level === 3
      ? `Waren für ${euro(alles)}, und du bezahlst ${betrag === 0 ? "nichts" : `nur ${euro(betrag)}`}. Echte Kassen runden deshalb höchstens ganz am Schluss.`
      : `Die Kasse hat dir ${euro(geschenkt)} geschenkt. ${geschenkt === 4 * tueten ? `Mehr geht mit ${ZAHLWORT[tueten]} Tüten nie.` : `Mit ${ZAHLWORT[tueten]} Tüten sind höchstens ${euro(4 * tueten)} möglich.`}`,
  });
}

export const kasse = raetselBlock("knobel-zahl-runden-raetsel", erzeuge);
