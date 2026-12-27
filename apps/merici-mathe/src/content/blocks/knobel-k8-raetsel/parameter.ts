// knobel-gl-parameter: Bis zum Horizont. Zahlenkarten so in eine Gleichung legen, dass ihre Lösung möglichst weit rechts liegt.
import { legung, termKarte } from "@schule/luecken/src/content/knobel";
import { horizontBrett } from "@schule/luecken/src/content/knobel/bild-horizont";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { formel, termAufgabe } from "../knobel-k7-raetsel/rechenkarten";

/** Stufe 1 und 2: die vier Karten der besten Gleichung, dann die Karte, die übrig bleibt. Stufe 3: vier Karten oben, vier unten */
const LISTEN = [`9 3 8 13 13 | 3 7 2 12 12 | 13 3 12 9 3 | 6 2 5 7 2 | 6 2 5 8 2 | 6 4 5 14 5 | 8 2 7 14 14 | 12 3 10 15 15 | 10 4 9 14 14 | 4 8 3 14 14 | 6 6 5 11 8 |
  12 8 11 15 15 | 9 5 8 12 12 | 10 5 9 14 14 | 11 5 10 14 14 | 9 3 7 13 13 | 12 3 11 11 4 | 3 7 2 14 14 | 11 3 10 13 13 | 8 4 6 14 6 | 10 3 9 13 13 | 15
  2 14 9 2 | 11 2 10 7 2 | 13 7 12 14 7 | 13 4 12 15 15 | 10 7 9 15 7 | 12 7 11 13 12 | 9 9 8 14 13 | 8 2 6 12 2 | 5 2 4 13 2`, `11 12 10 6 6 | 11 8 10 8 5 | 11 11 9 7 4 | 7 9 5 3 3 | 11 8 10 5 5 | 4 7 3 6 3 | 4 11 3 9 9 | 9 12 8 8 7 | 12 12 9 6 2 | 11 5 10 2 2 | 11 12 10 10 4 |
  11 8 10 6 6 | 12 7 10 2 2 | 6 12 5 9 9 | 12 6 11 3 3 | 11 8 10 3 3 | 5 9 4 9 7 | 10 6 9 6 3 | 9 11 7 9 3 | 7 11 5 5 3 | 9 11 8 11 3 | 8 10 7 3 3 | 9 8
  8 4 3 | 7 10 5 2 2 | 4 10 3 7 7 | 6 8 5 6 4 | 5 11 4 11 3 | 12 12 9 6 3 | 9 12 8 7 7 | 6 5 5 3 2`, `7 2 7 8 11 2 10 12 | 12 4 12 7 4 2 3 13 | 10 7 10 13 3 7 2 15 | 15 7 15 10 13 7 12 14 | 10 6 10 15 13 5 12 15 | 5 3 5 8 8 2 7 15 | 7 10 7 12 6 2 5 12
  | 7 4 7 6 12 4 11 15 | 11 4 11 10 7 4 6 13 | 12 13 12 15 7 4 6 15 | 12 7 12 11 11 5 10 13 | 6 7 6 15 12 2 11 15 | 10 2 10 13 5 2 4 15 | 5 10 5 12 8 8
  7 15 | 6 8 6 10 9 5 8 14 | 7 8 7 10 9 3 8 13 | 5 8 5 10 11 4 10 14 | 11 5 11 7 14 4 13 14 | 8 2 8 10 13 2 12 15 | 6 4 6 12 4 2 3 13 | 15 3 15 7 11 3
  10 12 | 13 2 13 11 9 2 8 14 | 10 5 10 13 8 2 7 13 | 8 2 8 5 12 5 11 14 | 11 9 11 12 4 3 3 14 | 12 3 12 10 10 2 9 13 | 7 6 7 10 3 6 2 13 | 8 6 8 10 3 6
  2 15 | 9 8 9 13 8 4 7 14 | 6 2 6 12 9 2 8 14`].map((l) => l.split("|").map((e) => e.trim().split(/\s+/).map(Number)));

const zeile = ([a, b, c, d]: readonly number[]) => `${a}x + ${b} = ${c}x + ${d}`;
/** letzte Umformungen, wenn links mehr x stehen: „2x = 66“, „x = 33“ */
const schluss = (a: number, c: number, rest: number) => [...(a - c > 1 ? [`${a - c}x = ${rest}`] : []), `x = ${rest / (a - c)}`];

function erzeuge(level: Level, rng: Rng): Draft {
  const zahlen = pick(rng, LISTEN[level - 1]), karten = [...zahlen].sort((a, b) => a - b).map((n) => termKarte(String(n), [n, 1]));
  if (level === 3) {
    const oben = zahlen.slice(0, 4), unten = zahlen.slice(4), [a, b, c, d] = unten, ziel = (d - b) / (a - c), brett = horizontBrett(karten, { bis: 20, zwei: true });
    return termAufgabe({
      frage: "Lege alle acht Karten. Die obere Gleichung soll keine Lösung haben. Die Lösung der unteren soll so weit rechts liegen wie möglich.",
      brett, regeln: [{ r: "horizont.keine", ab: 0 }, { r: "horizont.eine", ab: 4, unten: true }, { r: "horizont.weit", ab: 4, unten: true, ziel, weiter: true }], loesung: legung(brett, zahlen.map(String)), formeln: true, ablauf: { dauer: 2.6 },
      tipps: [`Kümmere dich zuerst um die obere Gleichung. Warum hat ${formel("3x + 1 = 3x + 5")} keine Lösung?`, "Oben brauchst du vor beiden x dieselbe Zahl. Welche Karten dort liegen, entscheidet, was unten noch da ist.", `Oben steht vor beiden x die ${oben[0]}. Unten sind es ${Math.min(a, c)} und ${Math.max(a, c)}.`],
      weg: [
        { titel: "Oben", text: "Oben steht zum Beispiel", rechnung: [zeile(oben)] }, { titel: "Unten", text: "Unten steht", rechnung: [zeile(unten)] },
        { titel: "Auflösen", text: "Bring die x auf eine Seite", rechnung: schluss(a, c, d - b) }, { titel: "Warum so?", text: "Mit anderen Karten für die obere Gleichung liegt die Lösung unten weiter links." },
      ],
      ueberraschung: "Gleiche Zahlen vor x ergeben keine Lösung, fast gleiche eine Lösung weit rechts.",
    });
  }
  const [a, b, c, d] = zahlen, klammer = level === 2, rest = klammer ? d + a * b : d - b, doppelt = zahlen.find((n, i) => zahlen.indexOf(n) !== i)!, brett = horizontBrett(karten, klammer ? { bis: 200, klammer } : { bis: 20 });
  return termAufgabe({
    frage: "Lege vier der fünf Karten in die Gleichung. Ihre Lösung soll so weit rechts auf dem Zahlenstrahl liegen wie möglich.",
    brett, regeln: [{ r: "horizont.eine", ab: 0, ...(klammer ? { klammer } : {}) }, { r: "horizont.weit", ab: 0, ...(klammer ? { klammer } : {}), ziel: rest / (a - c), weiter: true }], loesung: legung(brett, zahlen.slice(0, 4).map(String)), formeln: true, ablauf: { dauer: 2.6 },
    tipps: ["Achte auf die zwei Zahlen vor den x. Wann springt die Fahne weit weg?", klammer ? "Löse die Klammer auf und bring alle x auf eine Seite. Dann siehst du, was groß und was klein sein soll." : "Am Ende teilst du durch den Unterschied der Zahlen vor x. Er soll klein sein, die geteilte Zahl groß.", `Vor den beiden x stehen ${Math.min(a, c)} und ${Math.max(a, c)}.`],
    weg: [
      { titel: "Die beste Gleichung", text: "Diese Gleichung ist die beste", rechnung: [klammer ? `${a} · (x − ${b}) = ${c}x + ${d}` : zeile(zahlen)] },
      ...(klammer ? [{ titel: "Klammer", text: "Löse die Klammer auf", rechnung: [`${a}x − ${a * b} = ${c}x + ${d}`] }] : []),
      { titel: "Auflösen", text: "Bring die x auf eine Seite", rechnung: schluss(a, c, rest) }, { titel: "Warum so?", text: "Weiter rechts liegt mit diesen Karten keine Lösung." },
    ],
    ueberraschung: `Mit ${doppelt} und ${doppelt} vor den x liegt die Lösung nicht noch weiter weg. Dann gibt es gar keine.`,
  });
}

export const parameter = raetselBlock("knobel-gl-parameter", erzeuge);
