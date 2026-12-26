// knobel-teil-zwei-regeln: Zwei Startzahlen, danach ist jede Zahl die Summe der zwei davor. Wo landet die Folge?
import { einstellung, folgenBrett, knobelAufgabe, summenfolge } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock, randInt } from "../util-knobel5";
import { aufzaehlung, zahlwort } from "./suche-c";

/** Schritte rückwärts: „100 − 62 = 38“, bis die zwei Startzahlen dastehen */
const rueckwaerts = (folge: readonly number[]): string[] => folge.slice(2).map((z, i) => `${fmt(z)} − ${fmt(folge[i + 1])} = ${fmt(folge[i])}`).reverse();
const kette = (folge: readonly number[]): string => folge.map(fmt).join(", ");

function fuenfteZahl(rng: Rng): Draft {
  const ziel = randInt(rng, 23, 50), loesungen: [number, number][] = [];
  for (let a = 1; 2 * a + 3 <= ziel; a++) if ((ziel - 2 * a) % 3 === 0) loesungen.push([a, (ziel - 2 * a) / 3]);
  const [a, b] = loesungen[Math.floor(loesungen.length / 2)], tipp = (erste: number) => `Mit ${erste} als erster Zahl geht es.`;
  return knobelAufgabe({
    ...folgenBrett({ stelle: 5, zahl: ziel }), frage: `Stelle die ersten zwei Zahlen so ein, dass die fünfte Zahl genau ${ziel} ist.`, loesung: einstellung(a, b),
    tipps: ["Mach nur die erste Zahl um 1 größer. Um wie viel wächst die fünfte?", "Eins mehr bei der ersten Zahl bringt 2, eins mehr bei der zweiten bringt 3. Damit kannst du den Rest auffüllen.", tipp(a)],
    tippJeLoesung: loesungen.map((l) => ({ loesung: einstellung(...l), tipp: tipp(l[0]) })),
    weg: [
      { titel: "Beobachten", text: "Wird die erste Zahl um 1 größer, wächst die fünfte um 2. Bei der zweiten Zahl sind es 3." },
      { titel: "Auffüllen", text: "Fang mit irgendwelchen Zahlen an. Gleiche dann den Unterschied in Zweier- und Dreierschritten aus." },
      { titel: "Zum Beispiel", text: `Mit ${a} und ${b} entsteht die Folge ${kette(summenfolge(a, b, { stellen: 5 }))}.`, rechnung: [`2 · ${a} + 3 · ${b} = ${ziel}`] },
    ],
    weiterspielen: true,
    ueberraschungen: [
      { text: "Mach die erste Zahl um 3 größer und die zweite um 2 kleiner: Die fünfte Zahl bleibt gleich.", wenn: [{ r: "mindestens", wert: { m: "rechnung", term: "z" }, ziel: 3 }] },
      { text: "Mach die erste Zahl um 3 kleiner und die zweite um 2 größer: Die fünfte Zahl bleibt gleich." },
    ],
  });
}

/** Zahlenpaare, bei denen die kleinere frühestens an Stelle 4 kommt und mindestens eine Zahl dazwischenliegt (1 bis 3 Lösungen) */
const PAARE = "11/32 11/85 13/37 13/61 13/98 14/64 15/42 16/43 16/68 17/44 17/47 17/71 17/77 18/74 18/78 19/51 19/79 19/85 20/51 20/84 20/86 21/54 21/87 21/93 22/56 22/90 23/62 23/95 24/64 25/64 25/67 27/70 27/71 27/72 30/77 31/80 33/86 34/88 36/95 38/99".split(" ");
function zweiZiele(rng: Rng): Draft {
  const [klein, gross] = pick(rng, PAARE).split("/").map(Number), folgen: number[][] = [];
  for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) { const f = summenfolge(a, b, { bis: gross }), i = f.indexOf(gross); if (f.includes(klein) && i > 0) folgen.push(f.slice(0, i + 1)); }
  const folge = folgen[0], bei = folge.indexOf(klein), danach = folge[bei + 1], dazwischen = folge.length - 2 - bei;
  return knobelAufgabe({
    ...folgenBrett({ beide: [klein, gross] }, 9), frage: `Stelle zwei Startzahlen von 1 bis 9 ein. In der Folge sollen die ${klein} und die ${gross} vorkommen.`, loesung: einstellung(folge[0], folge[1]),
    tipps: [
      `Welche Zahlen könnten zwischen der ${klein} und der ${gross} stehen?`,
      folgen.some((f) => f.length - 2 - f.indexOf(klein) === 1)
        ? "Steht nur eine Zahl dazwischen, ist sie der Unterschied der beiden. Zieh von dort rückwärts immer weiter ab."
        : "Mit nur einer Zahl dazwischen klappt es hier nicht. Probiere es mit mehreren und zieh rückwärts immer weiter ab.",
      folgen.length > 1 ? `In einer Lösung kommt nach der ${klein} die ${danach}.` : `Nach der ${klein} kommt die ${danach}.`,
    ],
    weg: [
      dazwischen === 1
        ? { titel: "Eine Zahl dazwischen", text: `Zwischen ${klein} und ${gross} steht eine Zahl. Sie ist der Unterschied.`, rechnung: [`${gross} − ${klein} = ${danach}`] }
        : { titel: "Mehrere Zahlen dazwischen", text: `Mit nur einer Zahl dazwischen kommt man rückwärts nicht zu zwei Zahlen unter 10. Es stehen ${zahlwort(dazwischen)} dazwischen: ${aufzaehlung(folge.slice(bei + 1, -1))}.` },
      { titel: "Rückwärts weiter", text: `Von ${danach} und ${klein} aus kennst du durch Abziehen alle Zahlen davor.`, rechnung: rueckwaerts(folge.slice(0, bei + 2)) },
      { titel: "Vorwärts prüfen", text: `Die Folge ist ${kette(folge)}.` },
    ],
    ...(folgen.length > 1
      ? { ueberraschung: `Es gibt ${zahlwort(folgen.length)} verschiedene Anfänge. ${folgen.length === 2 ? "Die eine Folge steckt in der anderen." : "Die kürzeren Folgen stecken in der längsten."}`, weiterspielen: true }
      : { ueberraschung: "Zwei Nachbarn genügen, dann kennst du die ganze Folge, nach vorn und nach hinten." }),
  });
}

/** längste Folge, die auf ziel endet; null, wenn es zwei gleich lange gibt */
function laengste(ziel: number): number[] | null {
  let beste: number[] = [], doppelt = false;
  for (let davor = 1; davor < ziel; davor++) {
    const folge = [davor, ziel];
    while (folge[1] - folge[0] > 0) folge.unshift(folge[1] - folge[0]);
    if (folge.length === beste.length) doppelt = true;
    if (folge.length > beste.length) { beste = folge; doppelt = false; }
  }
  return doppelt ? null : beste;
}
let ziele: number[][] | null = null;
/** Ziele von 60 bis 200 mit genau einer spätesten Folge (Stelle 8, 9 oder 10) und nicht zu kleinen Startzahlen */
const spaeteZiele = () => (ziele ??= Array.from({ length: 141 }, (_, i) => laengste(60 + i)).filter((f): f is number[] => !!f && f.length >= 8 && f[0] + f[1] >= 7 && f[0] !== f[1]));
function soSpaetWieMoeglich(rng: Rng): Draft {
  const folge = pick(rng, spaeteZiele()), ziel = folge[folge.length - 1], davor = folge[folge.length - 2];
  return knobelAufgabe({
    ...folgenBrett({ spaet: ziel, stelle: folge.length }), frage: `Stelle die ersten zwei Zahlen so ein, dass die Folge genau auf der ${ziel} landet. Sie soll so spät wie möglich kommen.`, loesung: einstellung(folge[0], folge[1]),
    tipps: [
      `Denk vom Ende her. Welche Zahl könnte direkt vor der ${ziel} stehen?`,
      "Wähle eine Zahl davor und zieh rückwärts immer weiter ab. Am weitesten kommst du, wenn sie etwas größer als die Hälfte ist.",
      `Vor der ${ziel} steht die ${davor}.`,
    ],
    weg: [
      { titel: "Vom Ende her", text: `Mit der Zahl vor der ${ziel} steht die ganze Folge fest. Du ziehst immer weiter ab, bis es nicht mehr geht.` },
      { titel: "Am längsten", text: `Mit ${davor} kommst du am weitesten zurück. Mit ${davor - 1} oder ${davor + 1} ist früher Schluss.`, rechnung: rueckwaerts(folge) },
      { titel: "Vorwärts prüfen", text: `Die Folge ist ${kette(folge)}. Die ${ziel} kommt an Stelle ${folge.length}.` },
    ],
    ueberraschung: "Teile die letzte Zahl durch die vorletzte: Es kommt immer etwa 1,6 heraus. Das nennt man den goldenen Schnitt.",
  });
}

export const startzahlen = raetselBlock("knobel-teil-zwei-regeln", (level: Level, rng: Rng) => (level === 1 ? fuenfteZahl(rng) : level === 2 ? zweiZiele(rng) : soSpaetWieMoeglich(rng)));
