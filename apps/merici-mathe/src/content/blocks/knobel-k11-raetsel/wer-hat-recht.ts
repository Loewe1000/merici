// knobel-k11-aussagen: Wer hat recht? Eine von mehreren Behauptungen über Graphen stimmt immer, ein einziger Graph soll alle anderen widerlegen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import type { GegenbeispielBrett, GegenbeispielStand } from "@schule/luecken/src/content/knobel/art-gegenbeispiel";
import type { Level, Rng } from "../../types";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { type Draft, fmt, pick, raetselBlock, shuffle } from "../util-knobel5";

/** Nummern der falschen Behauptungen, zuerst die, zu der es am wenigsten Graphen gibt; dann eine Lösung, Höhen + 3 */
const RAETSEL: Record<Level, string> = {
  1: `
    f2:345453, 5f:435453, e3:231213, f6:435453, 52:354543, 5a:235453, e6:431213, 5e:312132, fb:323545, 03:232434, 73:342323, f3:343545, fa:345453,
    e1:431213, 0f:343545, 76:343423, 5b:312134, eb:312134, 18:532343, 12:132324, ea:343121, 06:434232, 0e:323121, 28:134323, 51:431213, 56:231213,
    53:435453, f2:235453, e3:312132, f6:354543`,
  2: `
    736:3432323, 51e:2312134, 513:4121323, f6a:3435453, 516:3231214, 5be:3231213, 123:1323234, e3a:2312132, 056:3435453, e1b:4312134, 016:2323435,
    03e:3121323, e13:4323121, 013:2323435, 03b:3232434, 06e:3121323, 05e:3231213, 56a:3545343, f6b:3254534, 0af:3545343, 5bf:3254534, f2a:3545342,
    f3b:5453423, 523:3435452, f36:3435453, e6a:3412132, 0bf:5453434, 5af:3435453, f3a:3545343, e36:3121323`,
  3: `
    526e:3121230, 015f:3121546, 015e:3121324, 015b:3121324, f13b:3243546, f136:6453434, 756f:3545323, 52ae:2312130, 035b:3231213, 0bef:3121545,
    e26f:0213545, 05bf:3121545, 035a:3435453, 512f:2354536, 013f:6453232, e2af:0215453, 0123:5343231, 516f:6345453, e123:4323120, 02ae:3423120,
    e23a:0213243, e126:0213234, 023e:3423120, 05ae:3545121, 05ef:3545121, 512e:0312134, 035e:3121323, f126:6453432, 0235:2435453, 025e:3545120`,
};
/** Nummer → Behauptung und was gegen sie hilft bzw. (ab 16) warum sie immer stimmt; die Nummern kennt art-gegenbeispiel.ts */
const SAETZE: Record<number, [string, string]> = {
  0: ["Jeder Hochpunkt liegt höher als jeder Tiefpunkt.", "ein Tiefpunkt, der mindestens so hoch liegt wie ein Hochpunkt"],
  1: ["Der höchste Hochpunkt ist die höchste Stelle.", "ein Hochpunkt und dazu ein Rand, der noch höher liegt"],
  2: ["Der tiefste Tiefpunkt ist die tiefste Stelle.", "ein Tiefpunkt und dazu ein Rand, der noch tiefer liegt"],
  3: ["An jeder Nullstelle wechselt f(x) das Vorzeichen.", "ein Hoch- oder Tiefpunkt genau auf der x-Achse"],
  5: ["Zwischen benachbarten Nullstellen liegt nur ein Extrempunkt.", "eine Delle zwischen zwei Nullstellen, die nicht bis zur x-Achse reicht"],
  6: ["Zwischen zwei Extrempunkten liegt immer eine Nullstelle.", "ein Hochpunkt und ein Tiefpunkt nebeneinander auf derselben Seite der x-Achse"],
  7: ["Steigt der Graph am Anfang und am Ende, endet er höher als am Start.", "ein Anstieg am Anfang und am Ende mit einem tiefen Fall dazwischen"],
  8: ["Drei Nullstellen gibt es nur mit mindestens drei Extrempunkten.", "ein Graph mit genau drei Nullstellen und höchstens zwei Extrempunkten"],
  10: ["Es gibt nie mehr Hochpunkte als Tiefpunkte.", "ein Graph mit mehr Hochpunkten als Tiefpunkten"],
  11: ["Es gibt nie mehr Tiefpunkte als Hochpunkte.", "ein Graph mit mehr Tiefpunkten als Hochpunkten"],
  14: ["Kein Hochpunkt liegt unter der x-Achse.", "ein Hochpunkt unter der x-Achse"],
  15: ["Kein Tiefpunkt liegt über der x-Achse.", "ein Tiefpunkt über der x-Achse"],
  16: ["Zwischen zwei Hochpunkten liegt immer ein Tiefpunkt.", "Wer vom ersten Gipfel zum zweiten will, muss dazwischen erst hinunter und dann wieder hinauf."],
  17: ["Zwischen zwei Nullstellen liegt immer ein Extrempunkt.", "Wer die x-Achse verlässt und zu ihr zurückkommt, muss dazwischen umkehren."],
  18: ["Ohne Extrempunkt gibt es höchstens eine Nullstelle.", "Ohne Extrempunkt steigt der Graph immer oder fällt immer, also trifft er die x-Achse höchstens einmal."],
  19: ["Hoch- und Tiefpunkte unterscheiden sich in der Anzahl höchstens um 1.", "Hoch- und Tiefpunkte wechseln sich immer ab."],
  20: ["Bei nur drei Extrempunkten liegt jeder Hochpunkt über jedem Tiefpunkt.", "Bei drei Extrempunkten liegt jeder Hochpunkt direkt neben jedem Tiefpunkt, und von zwei Nachbarn ist der Hochpunkt immer der höhere."],
  21: ["Vier Nullstellen gibt es nur mit mindestens drei Extrempunkten.", "Zwischen je zwei Nullstellen muss der Graph umkehren, das macht bei vier Nullstellen drei Extrempunkte."],
  22: ["Jeder Hochpunkt liegt höher als die Tiefpunkte direkt daneben.", "Auf dem Weg vom Tiefpunkt zum nächsten Hochpunkt geht es nur bergauf."],
  23: ["Es gibt höchstens eine Nullstelle mehr als Extrempunkte.", "Zwischen je zwei Nullstellen muss der Graph umkehren."],
  25: ["Steigt f am Anfang und am Ende, gibt es gleich viele Hoch- und Tiefpunkte.", "Hoch- und Tiefpunkte wechseln sich ab, und nach dem Anstieg am Anfang kommt zuerst ein Hochpunkt, vor dem am Ende zuletzt ein Tiefpunkt."],
};
const WAHR = Object.keys(SAETZE).map(Number).filter((n) => n >= 16), NAMEN = ["Lea", "Ben", "Tom", "Dilan", "Mia"], WORT = ["", "", "beiden", "drei", "vier", "fünf"];
/** so viele Zeichen haben alle Behauptungen zusammen höchstens */
const LANG: Record<Level, number> = { 1: 206, 2: 229, 3: 274 };

function erzeuge(level: Level, rng: Rng): Draft {
  const [nummern, hoehen] = pick(rng, RAETSEL[level].trim().split(/,\s+/)).split(":").map(ziffern), eigen = hoehen.map((h) => h - 3), lang = (l: number[]) => l.reduce((s, n) => s + SAETZE[n][0].length, 0);
  const wahr = pick(rng, WAHR.filter((n) => lang([...nummern, n]) <= LANG[level])), nr = shuffle(rng, [...nummern, wahr]), wer = (n: number) => NAMEN[nr.indexOf(n)], schwer = nummern[0];
  const brett: GegenbeispielBrett = { art: "gegenbeispiel", punkte: eigen.length, hoch: level === 3 ? 3 : 2, saetze: nr.map((n, i) => ({ wer: NAMEN[i], nr: n, text: SAETZE[n][0] })), ...(level === 3 ? { erst: true } : {}) };
  return knobelAufgabe({
    frage: `Von ${WORT[nr.length]} Behauptungen stimmt nur eine immer. Baue einen einzigen Graphen, der die ${WORT[nummern.length]} anderen widerlegt.`,
    regelzeile: "Hoch- und Tiefpunkte gibt es nur im Innern, nicht am Rand. Nachbarpunkte liegen nie gleich hoch.",
    brett, regeln: [{ r: "gegenbeispiel.alle" }], loesung: { art: "gegenbeispiel", hoehen: eigen } satisfies GegenbeispielStand, formeln: true, ablauf: { dauer: 0.8 },
    tipps: [
      "Suche zu jeder Behauptung einzeln ein Gegenbeispiel. Bei einer klappt es nie.",
      `Fang mit der Behauptung von ${wer(schwer)} an, denn dafür gibt es am wenigsten Graphen. Halte dieses Stück fest und baue den Rest daran.`,
      `${wer(wahr)} hat recht. Gegen ${wer(schwer)} hilft ${SAETZE[schwer][1]}.`,
    ],
    weg: [
      { titel: `${wer(wahr)} hat recht`, text: SAETZE[wahr][1] },
      { titel: "Gegen die anderen", text: nr.filter((n) => n !== wahr).map((n) => `Gegen ${wer(n)} hilft ${SAETZE[n][1]}.`).join("\n") },
      { titel: "Alles in einem Graphen", text: "Zum Beispiel mit diesen Höhen, von links nach rechts:", rechnung: [`$${eigen.map((h) => fmt(h)).join("; ")}$`] },
    ],
    ueberraschung: level === 1 ? `Ein einziges Gegenbeispiel reicht, um eine Behauptung zu widerlegen. Dass die von ${wer(wahr)} immer stimmt, zeigt kein Beispiel, da braucht es einen Grund.`
      : level === 2 ? `${wer(wahr)} hat immer recht, und dafür gibt es einen Grund. ${SAETZE[wahr][1]}`
        : `Ein einziger Graph hat vier Behauptungen widerlegt. Gegen ${wer(wahr)} hilft keiner. ${SAETZE[wahr][1]}`,
  });
}

export const werHatRecht = raetselBlock("knobel-k11-aussagen", erzeuge);
