// knobel-rech-zahlenmauer: Zahlenkarten unten in die Mauer legen, bis die Spitze passt.
import { knobelAufgabe, legung, mauerBrett, zweiMauernBrett } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke, reihe, reihenfolgen } from "./suche";

const NEUN = [1, 2, 3, 4, 5, 6, 7, 8, 9];
/** alle Steine, Reihe für Reihe von unten */
export const mauer = (unten: readonly number[]): number[][] => (unten.length < 2 ? [[...unten]] : [[...unten], ...mauer(unten.slice(1).map((z, i) => unten[i] + z))]);
const spitze = (unten: readonly number[]) => mauer(unten).at(-1)![0];
const auswahl = (n: number, ab = 0): number[][] => (n === 0 ? [[]] : NEUN.slice(ab).flatMap((z) => auswahl(n - 1, z).map((rest) => [z, ...rest])));

// ---------------------------------------------------------------------------
// Stufe 1: zwei Mauern, gleiche Spitzen

/** sechs Karten mit ungerader Summe: Unten liegt dann nie gleich viel */
export const SECHS = auswahl(6).filter((k) => k.reduce((a, b) => a + b, 0) % 2 === 1).map((k) => k.join(""));
/** alle Paare von Mauern mit gleicher Spitze; gespiegelt oder links und rechts vertauscht zählt nur einmal */
export const zweiMauern = merke((karten: string): [number[], number[]][] =>
  reihenfolgen([...karten].map(Number)).filter((k) => k[0] < k[2] && k[3] < k[5] && k[0] + k[1] + k[2] < k[3] + k[4] + k[5] && k[0] + 2 * k[1] + k[2] === k[3] + 2 * k[4] + k[5])
    .map((k): [number[], number[]] => [k.slice(0, 3), k.slice(3)]));

/** Tipp zur Mitte. Gehen auch andere Paare, sagt er „könnten“. */
const mittenTipp = (paare: readonly (readonly [number, number])[]) => {
  const sagt = ([a, b]: readonly [number, number]) => `die ${Math.min(a, b)} und die ${Math.max(a, b)}`, mehrere = new Set(paare.map(sagt)).size > 1;
  return (a: number, b: number) => (mehrere ? `In der Mitte könnten ${sagt([a, b])} liegen.` : `In der Mitte liegen ${sagt([a, b])}.`);
};

function zwei(rng: Rng): Draft {
  const karten = pick(rng, SECHS), loesungen = zweiMauern(karten), [links, rechts] = loesungen[0], brett = zweiMauernBrett({ zahlen: [...karten].map(Number) });
  const inMitte = mittenTipp(loesungen.map(([a, b]) => [a[1], b[1]] as const)), tipp = ([a, b]: number[][]) => inMitte(a[1], b[1]), rechne = ([a, b, c]: number[]) => `${a} + 2 · ${b} + ${c} = ${a + 2 * b + c}`;
  const summe = (plaetze: number[]) => ({ m: "summe", plaetze });
  return knobelAufgabe({
    ...brett,
    frage: "Jeder Stein ist die Summe der zwei Steine darunter. Verteile die sechs Karten auf die unteren Steine der zwei Mauern. Beide Spitzen sollen gleich sein.",
    loesung: legung(brett.brett, [...links, ...rechts]),
    tipps: [
      "Tausche in einer Mauer zwei Karten. Bei welchem Tausch ändert sich die Spitze, bei welchem nicht?",
      "Die Karte in der Mitte steckt zweimal in der Spitze. Womit kann die Mauer aufholen, die unten weniger hat?",
      tipp([links, rechts]),
    ],
    // auch gespiegelt und vertauscht, damit der Tipp zu dem passt, was schon liegt
    tippJeLoesung: loesungen.flatMap((l) => [l, [l[1], l[0]]]).flatMap(([a, b]) => [a, [a[2], a[1], a[0]]].flatMap((x) => [[x, b], [x, [b[2], b[1], b[0]]]])).map((l) => ({ loesung: legung(brett.brett, l.flat()), tipp: tipp(l) })),
    weg: [
      { titel: "Die Mitte", text: "Die mittlere Karte zählt doppelt. Wer unten weniger hat, braucht also eine größere Karte in der Mitte." },
      { titel: "Vergleichen", text: "So sind beide Spitzen gleich.", rechnung: [rechne(links), rechne(rechts)] },
    ],
    ueberraschungen: [{ text: "Die Karten unten ergeben zusammen {1} und {2}, also nicht gleich viel. Trotzdem sind beide Spitzen {3}.", werte: [summe([0, 1, 2]), summe([3, 4, 5]), { m: "summe", plaetze: [0, 1, 1, 2] }] }],
  });
}

// ---------------------------------------------------------------------------
// Stufe 2: fünf Steine, eine Zielspitze

/** Karten und Spitze mit genau vier Lösungen: nicht die kleinste, nicht die größte Spitze, und der Größe nach hingelegt geht es nicht */
export const FUENF = merke((): [string, number, number[][]][] => auswahl(5).flatMap((karten) => {
  const alle = new Map<number, number[][]>();
  for (const unten of reihenfolgen(karten)) alle.set(spitze(unten), [...(alle.get(spitze(unten)) ?? []), unten]);
  const enden = [Math.min(...alle.keys()), Math.max(...alle.keys()), spitze(karten)];
  return [...alle].filter(([s, l]) => l.length === 4 && !enden.includes(s)).map(([s, l]): [string, number, number[][]] => [karten.join(""), s, l]);
}));

function eine(rng: Rng): Draft {
  const [karten, ziel, [unten]] = pick(rng, FUENF()), [a, b, m, c, e] = unten, brett = mauerBrett({ zahlen: [...karten].map(Number), steine: 5, ziel });
  return knobelAufgabe({
    ...brett,
    frage: `Jeder Stein ist die Summe der zwei Steine darunter. Lege die fünf Karten unten so hin, dass an der Spitze ${ziel} steht.`,
    loesung: legung(brett.brett, unten),
    tipps: [
      "Nicht jeder Platz ist gleich wichtig. Finde heraus, welcher am meisten ausmacht.",
      "Entscheide zuerst, welche Karte ganz in die Mitte kommt. Bessere dann mit den Nachbarn und zuletzt am Rand nach.",
      `Ganz in der Mitte liegt die ${m}.`,
    ],
    weg: [
      { titel: "Die Plätze", text: "Die Mitte zählt sechsmal, ihre Nachbarn viermal, der Rand einmal." },
      { titel: "Rechnen", text: `Unten liegen ${reihe(unten)}.`, rechnung: [`${a} + 4 · ${b} + 6 · ${m} + 4 · ${c} + ${e} = ${ziel}`] },
    ],
    ueberraschung: "Deine mittlere Karte steckt sechsmal in der Spitze, die Karten am Rand nur einmal.",
  });
}

// ---------------------------------------------------------------------------
// Stufe 3: keine Zahl doppelt

/** erst 11 Spitzen ohne feste Karte, dann feste Karte (Platz ab 0, Zahl) und Spitze. Mit fester Karte bleiben 1 bis 6 Lösungen. */
export const VERSCHIEDEN = (
  "-:26 -:27 -:28 -:30 -:29 -:22 -:24 -:23 -:20 -:21 -:25 21:21 32:27 39:30 37:21 12:25 13:23 15:26 22:25 09:27 36:29 13:24 13:26 26:29 32:21 32:29 " +
  "26:26 26:27 39:29 01:22 21:20 23:28 09:22 12:27 37:27 34:27 26:30 03:29 25:27 09:24 05:23 32:20 23:22 15:30 11:28 37:30 11:26 37:25 04:28 14:25 14:28"
).split(" ").map((a): { fest: [number, number] | null; ziel: number } => { const [fest, ziel] = a.split(":"); return { fest: fest === "-" ? null : [Number(fest[0]), Number(fest[1])], ziel: Number(ziel) }; });
/** untere Reihen aus Karten 1 bis 9, bei denen alle zehn Steine verschieden sind, nach Spitze */
const ALLE_VERSCHIEDEN = merke(() => auswahl(4).flatMap((k) => reihenfolgen(k)).filter((unten) => new Set(mauer(unten).flat()).size === 10));
export const verschiedene = merke((ziel: number, platz: number | null, zahl: number | null): number[][] => ALLE_VERSCHIEDEN().filter((u) => spitze(u) === ziel && (platz === null || u[platz] === zahl)));

function verschieden(rng: Rng): Draft {
  const { fest, ziel } = pick(rng, VERSCHIEDEN), loesungen = verschiedene(ziel, fest?.[0] ?? null, fest?.[1] ?? null), brett = mauerBrett({ zahlen: NEUN, steine: 4, ziel, verschieden: true, fest });
  const inMitte = mittenTipp(loesungen.map((u) => [u[1], u[2]] as const)), tipp = (u: number[]) => inMitte(u[1], u[2]), unten = loesungen[0], [, zweite, dritte] = mauer(unten), mitte = fest !== null && (fest[0] === 1 || fest[0] === 2);
  return knobelAufgabe({
    ...brett,
    frage: `Jeder Stein ist die Summe der zwei Steine darunter. An der Spitze soll ${ziel} stehen, und in der ganzen Mauer darf keine Zahl zweimal vorkommen.${fest ? ` Die ${fest[1]} liegt schon fest.` : ""}`,
    loesung: legung(brett.brett, unten),
    tipps: [
      `Die Spitze ist ziemlich klein. Welche ${mitte ? "Karte darf dann noch" : "Karten dürfen dann"} in die Mitte?`,
      `Lege in die Mitte ${mitte ? "eine kleine Karte dazu" : "zwei kleine Karten"}. Achtung: Ihre Summe und die Steine darüber dürfen nirgends sonst stehen.`,
      tipp(unten),
    ],
    ...(loesungen.length > 1 ? { tippJeLoesung: loesungen.map((u) => ({ loesung: legung(brett.brett, u), tipp: tipp(u) })) } : {}),
    weg: [
      { titel: "Die Mitte", text: `In die Mitte ${mitte ? "gehört noch eine kleine Karte" : "kommen kleine Karten"}, sonst wird die Spitze zu groß. Hier liegen unten ${reihe(unten)}.` },
      { titel: "Nachsehen", text: `In der 2. Reihe stehen ${reihe(zweite)}, darüber ${reihe(dritte)}, an der Spitze ${ziel}. Alle zehn Zahlen sind verschieden.` },
    ],
    ueberraschung: "Die kleinste Spitze, die mit lauter verschiedenen Zahlen geht, ist 20.",
  });
}

export const zahlenmauer = raetselBlock("knobel-rech-zahlenmauer", (level: Level, rng: Rng) => (level === 1 ? zwei(rng) : level === 2 ? eine(rng) : verschieden(rng)));
