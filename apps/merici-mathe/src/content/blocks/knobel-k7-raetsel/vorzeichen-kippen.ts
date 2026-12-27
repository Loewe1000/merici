// knobel-rat-muster: Vorzeichen kippen. In jeder Zeile und Spalte sollen das Vorzeichen des Produkts und das der Summe passen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { kippLoesungen, reihenAus, type KippenBrett } from "@schule/luecken/src/content/knobel/art-kippen";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";

/** Zahlen zeilenweise, Basis 36: Stufe 1 drei mal drei, Stufe 2 drei Zeilen zu vier, Stufe 3 vier mal vier */
const ZAHLEN: Record<Level, string> = {
  1: "529478631 875924136 341295876 179468352 738412596 793641258 258471369 149732568 739415826 752346198 872435619 621594387 679485132 213974568 183479625 485679132 165974832 286349715 457263918 476289531 329485761 736485219 512469783 245167983 856397421 791563428 138572649 318964257 479215368 829475613",
  2: "69cb5248371a 67514c32ab98 13678c45b9a2 93a785cb6412 67b398c5241a 94782531abc6 6b9a3751284c 9567348b1a2c 8715ab4c6329 b1c258a96734 21983ac5467b 6874c31ab529 5b432c7681a9 17cb538694a2 43c6b128759a 28ca39617b54 68b9a74235c1 41abc5783269 673ab945c821 1c43729b85a6 5678c21a943b 586a39b12c47 75681a2943cb 54cb1983726a 6c9435a2187b 654c1397ba28 381c7694b25a a5b91c368472 769cb23581a4 b917846253ca",
  3: "74221e7371253793 11j4672844146181 29275g1188127443 9i95266348h39912 c919173896j37999 295817i39159k893 34432j8173963917 3j1598353458d196 43644528865512e7 25342i2482537683 d299823894k16357 195233716316c955 11657727k271c383 28j27872471b6639 9581967j25913226 k192656919899635 j52959922623499c 626889619d17c113 76751b616869b192 798513361ch22188 5e835513k6416657 f97d211466233119 34831d115444952b 885963755g35937f 335565724k86697d j316265574c65582 62123354256783bh 22197f1982551652 182474225616g152 6318i2668d584516",
};

function erzeuge(level: Level, rng: Rng): Draft {
  const zahlen = [...pick(rng, ZAHLEN[level].split(" "))].map((z) => parseInt(z, 36)), spalten = level === 1 ? 3 : 4, plus = level === 2;
  const brett: KippenBrett = { art: "kippen", spalten, zeilen: zahlen.length / spalten, zahlen, produkt: plus ? 1 : -1, summe: plus ? -1 : 1 };
  const alle = kippLoesungen(brett), loesungen = level === 3 ? alle.filter((m) => m.filter(Boolean).length === 6) : alle, minus = loesungen[0];
  const zeile = (m: number[], y: number) => zahlen.slice(y * spalten, (y + 1) * spalten).map((z, x) => ({ z, m: m[y * spalten + x] === 1 })), ys = Array.from({ length: brett.zeilen }, (_, y) => y);
  const vorn = loesungen.length > 1 ? "Bei einer Lösung " : "", satz = (rest: string, verb: string) => (vorn ? `${vorn}${verb} ${rest}` : `${rest.split(" ").slice(0, 3).join(" ")} ${verb} ${rest.split(" ").slice(3).join(" ")}`);
  const tipp3 = (m: number[]): string => {
    if (level === 1) return satz(`in Zeile 1 die ${zeile(m, 0).find((q) => q.m)!.z} negativ.`, "wird").replace(/^in/, "In");
    if (level === 2) return satz(`in Zeile ${ys.find((y) => zeile(m, y).every((q) => q.m))! + 1} alle vier Zahlen negativ.`, "werden").replace(/^in/, "In");
    const y = ys.find((k) => zeile(m, k).filter((q) => q.m).length === 3)!;
    return satz(`in Zeile ${y + 1} nur die ${zeile(m, y).find((q) => !q.m)!.z} positiv.`, "bleibt").replace(/^in/, "In");
  };
  const rechnung = ys.map((y) => `${zeile(minus, y).map((q, x) => (x ? (q.m ? " − " : " + ") : q.m ? "−" : "") + q.z).join("")} = ${fmt(reihenAus(brett, minus)[y].summe)}`);
  const vier = level === 3 ? alle.filter((m) => m.filter(Boolean).length === 4).length : 0;
  return knobelAufgabe({
    frage: `${level === 3 ? "Drehe bei genau sechs Zahlen das Vorzeichen um." : "Tippe Zahlen an, um ihr Vorzeichen umzudrehen."} In jeder Zeile und jeder Spalte soll das Produkt ${plus ? "positiv" : "negativ"} sein, die Summe aber ${plus ? "kleiner" : "größer"} als 0.`,
    brett, formeln: true, ablauf: { dauer: 1.8 }, loesung: { art: "kippen", minus },
    regeln: [...(level === 3 ? [{ r: "kippen.anzahl", ziel: 6 }] : []), { r: "kippen.reihen" }],
    ...(level === 3 ? { anzeige: [{ name: "Minuszeichen", wert: { m: "kippen.anzahl" }, ziel: 6 }] } : {}),
    tipps: [
      level === 1 ? "Schau nur auf eine Zeile. Wie viele Minuszeichen machen ihr Produkt negativ?" : level === 2 ? "Schau auf eine Spalte. Wann ist ihr Produkt positiv und ihre Summe trotzdem negativ?" : "Wie viele Minuszeichen darf eine Zeile haben? Verteile sechs auf vier Zeilen.",
      level === 1 ? "Drei Minuszeichen in einer Zeile machen auch die Summe negativ. Darum braucht jede Zeile und jede Spalte genau eins."
        : level === 2 ? "Jede Spalte braucht genau zwei Minuszeichen, zusammen sind das acht. In einer Zeile dürfen es nur zwei oder vier sein."
          : "Eine Zeile und eine Spalte brauchen drei Minuszeichen. Ihre vierte Zahl muss so groß sein, dass die Summe über 0 bleibt.",
      tipp3(minus),
    ],
    ...(loesungen.length > 1 ? { tippJeLoesung: loesungen.map((m) => ({ loesung: { art: "kippen" as const, minus: m }, tipp: tipp3(m) })) } : {}),
    weg: [
      { titel: "Minuszeichen zählen", text: level === 1 ? "Ein negatives Produkt braucht ein oder drei Minuszeichen. Bei dreien ist auch die Summe negativ, also hat jede Zeile und jede Spalte genau eins."
        : level === 2 ? "Jede Spalte braucht zwei Minuszeichen, zusammen acht. Eine Zeile darf zwei oder vier haben, also hat eine vier." : "Jede Zeile hat ein oder drei Minuszeichen. Sechs geht nur als 3 + 1 + 1 + 1, bei den Spalten genauso." },
      { titel: "Summen nachrechnen", text: "So sind die Summen der Zeilen, von oben nach unten:", rechnung },
    ],
    ueberraschung: level === 1 ? "Es geht nur mit genau drei Minuszeichen, eins in jeder Zeile und in jeder Spalte."
      : level === 2 ? "Eine Zeile ist ganz negativ. Anders lassen sich acht Minuszeichen nicht auf drei Zeilen verteilen."
        : `Mit nur vier Minuszeichen hätte dieses Feld ${vier} Lösungen. Mit sechs ${loesungen.length === 1 ? "gibt es nur eine" : `sind es ${loesungen.length}`}.`,
  });
}

export const vorzeichenKippen = raetselBlock("knobel-rat-muster", erzeuge);
