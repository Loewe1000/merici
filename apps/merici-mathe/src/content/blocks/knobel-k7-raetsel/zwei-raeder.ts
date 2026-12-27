// knobel-zufall-summe: Zwei Räder. Zwei Glücksräder beschriften, sodass die Summen so oft vorkommen wie gewünscht.
import { knobelAufgabe, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import { summenZaehlen } from "@schule/luecken/src/content/knobel/form-gluecksraeder";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „7,1,4,10|5,6,7:r7“: linkes und rechtes Rad einer Lösung, in Stufe 1 ist je Rad die erste Zahl fest; hinter dem Doppelpunkt der dritte Tipp, * = mehrere Lösungen. Stufe 3: zuerst die zwei Vorlageräder */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [raeder, tipp] = e.split(":"); return { raeder: raeder.split("|").map((r) => r.split(",").map(Number)), tipp }; });
const GLEICH = liste(`7,1,4,10|5,6,7:r7 7,1,3,5|12,3,4,11:l1 4,3,7,8|12,2,4,10:l8 5,4,6|10,1,4,7:l6 2,3,4,5|6,2,10,14:r14 7,4,5,6|2,6,10:r10 4,4,6,6|6,2,3,7:r7 2,2,3,3|3,1,5:r5 9,1,5,13|1,2,3,4:r4
  4,5,10,11|3,1,5:r5 8,4,6|2,3,8,9:r9 5,1,3|6,7,12,13:r13 4,3,5,6|5,1,1,5:l6 4,2,6,8|11,3,4,12:r12 4,4,7,7|5,3,4:l7 4,6,8|3,2,2,3:l8 4,8,12|6,3,4,5:l12 6,5,7|4,1,7:r7
  2,3,4,5|6,2,10:r10 2,6,10|7,4,5,6:l10 4,3,5|4,7,10:r10 2,3,4|1,1,4,4:r4 2,5,8|5,6,7:r7 4,3,3,4|3,5,7:r7 6,1,2,5|2,2,4,4:r4 11,5,7,9|3,2,2,3:l5 6,2,4|3,2,8,9:r9 5,5,8,8|2,1,3:r3
  3,1,5|4,3,9,10:r10 7,1,2,8|10,6,8:l8`);
const LEER = liste(`1,3,5,5|1,3,6,7:6,7 1,2,4,4|1,3,4,7:4,7 1,2,6,7|1,4,6,7:6,7 1,2,4,5|1,2,5,5:4,5 1,3,3,5|1,3,4,7:4,7 1,1,3,6|1,2,2,7:3,6 1,2,2,4|1,2,2,6:2,4 1,2,4,4|1,2,5,7:5,7 1,2,5,7|1,5,7,7:5,7
  1,1,6,7|1,2,3,5:3,5 1,2,4,4|1,4,6,6:4,4 1,1,3,7|1,4,5,7:5,7 1,2,2,5|1,3,6,7:6,7 1,1,4,5|1,2,4,5:4,5 1,1,3,5|1,2,4,7:4,7 1,2,3,5|1,2,5,5:3,5 1,1,3,4|1,1,5,7:3,4
  1,2,4,7|1,2,6,7:4,7 1,4,5,7|1,4,6,7:5,7 1,2,4,5|1,6,7,7:4,5 1,3,3,6|1,3,7,7:3,6 1,2,7,7|1,3,4,7:4,7 1,2,6,7|1,5,5,6:6,7 1,2,2,5|1,3,3,6:2,5 1,1,4,7|1,3,3,4:4,7
  1,2,2,6|1,3,6,7:6,7 1,2,2,4|1,4,6,7:6,7 1,2,3,4|1,5,7,7:3,4 1,4,5,5|1,5,7,7:5,5 1,1,2,6|1,3,5,5:2,6`);
const VORLAGE = liste(`1,2,5,6|1,3,4,6|1,2,3,4|1,4,5,8:3,4* 1,2,3,4|1,2,6,7|1,2,2,3|1,3,6,8:6,8 1,2,3,4|1,3,4,6|1,2,4,5|1,3,3,5:4,5 1,2,3,4|1,2,5,6|1,2,2,3|1,3,5,7:5,7 1,2,3,5|1,4,6,7|1,2,3,4|1,5,5,8:3,4
  1,2,4,7|1,3,4,5|1,2,3,4|1,4,4,8:3,4 1,3,4,6|1,3,4,6|1,3,3,5|1,4,4,7:3,5 1,2,3,4|1,2,7,8|1,2,2,3|1,3,7,9:7,9 1,2,3,4|1,3,6,8|1,2,6,7|1,3,3,5:6,7
  1,2,3,4|1,2,3,4|1,2,2,3|1,3,3,5:2,3 1,2,5,6|1,2,5,6|1,2,2,3|1,5,5,9:2,3 1,2,4,5|1,3,4,6|1,2,3,4|1,4,4,7:3,4 1,2,4,5|1,2,5,6|1,2,2,3|1,4,5,8:5,8
  1,2,4,5|1,2,4,5|1,2,2,3|1,4,4,7:2,3 1,2,3,4|1,3,5,7|1,2,5,6|1,3,3,5:5,6 1,2,3,4|1,2,4,5|1,2,2,3|1,3,4,6:4,6 1,2,4,5|1,2,6,7|1,2,2,3|1,4,6,9:6,9
  1,1,3,3|1,3,5,7|1,1,5,5|1,3,3,5:3,5 1,1,2,2|1,2,3,4|1,1,3,3|1,2,2,3:2,3 1,1,2,2|1,3,5,7|1,1,3,3|1,2,5,6:5,6* 1,1,5,5|1,2,4,5|1,1,2,2|1,4,5,8:5,8*
  1,1,4,4|1,4,5,8|1,1,5,5|1,4,4,7:4,7 1,1,6,6|1,2,3,4|1,1,2,2|1,3,6,8:6,8* 1,1,6,6|1,2,5,6|1,1,5,5|1,2,6,7:6,7* 1,1,3,3|1,2,4,5|1,1,2,2|1,3,4,6:4,6*
  1,1,2,2|1,4,6,9|1,1,4,4|1,2,6,7:6,7* 1,1,2,2|1,2,6,7|1,1,6,6|1,2,2,3:2,3 1,1,2,2|1,2,7,8|1,1,7,7|1,2,2,3:2,3 1,1,5,5|1,2,5,6|1,1,2,2|1,5,5,9:5,9
  1,1,3,3|1,2,7,8|1,1,2,2|1,3,7,9:7,9*`);

const OBEN = "Beide Räder werden gedreht, die Zahlen werden addiert.";

function erzeuge(level: Level, rng: Rng): Draft {
  const e = pick(rng, level === 1 ? GLEICH : level === 2 ? LEER : VORLAGE), [links, rechts] = e.raeder.slice(-2), faelle = links.length * rechts.length, zahlen = [...links, ...rechts];
  const saeulen = [...summenZaehlen(links, rechts)].sort((a, b) => a[0] - b[0]), von = saeulen[0], bis = saeulen.at(-1)!, je = von[1];
  const brett: ZahlenBrett = {
    art: "zahlen", form: "gluecksraeder", gluecksraeder: { links: links.length, saeulen, ...(level === 1 ? { linie: je } : {}), ...(level === 3 ? { vorlage: [e.raeder[0], e.raeder[1]] } : {}) },
    felder: zahlen.map((z, i) => { const l = i < links.length, k = l ? i : i - links.length; return { name: `${l ? "l" : "r"}${k + 1}`, titel: `${l ? "Linkes" : "Rechtes"} Rad, Feld ${k + 1}`, stellen: 2, von: 1, bis: 20, ...(level === 1 && !k ? { fest: String(z) } : {}) }; }),
  };
  const basis = { brett, loesung: { art: "zahlen" as const, texte: zahlen.map(String) }, formeln: true, ablauf: { dauer: 2.6, wann: "geloest" as const } }, mehrere = e.tipp.endsWith("*");
  const [a, b] = e.tipp.replace("*", "").split(","), auf = a === b ? `Auf einem Rad stehen zwei Felder mit der ${a}` : "", ordne = (r: number[]) => [...r].sort((x, y) => x - y).join(", ");
  const beide = { titel: level === 2 ? "Die Räder" : "Eine Lösung", text: `Auf dem einen Rad stehen ${ordne(links)}, auf dem anderen ${ordne(rechts)}.` }, einsen = (n: number) => (n === 1 ? "eine 1" : `${["", "", "zwei", "drei", "vier"][n]} Einsen`);
  if (level === 1) {
    const min = [Math.min(...links), Math.min(...rechts)], max = [Math.max(...links), Math.max(...rechts)];
    return knobelAufgabe({
      ...basis, regeln: [{ r: "gluecksraeder.saeulen" }],
      frage: `${OBEN} Beschrifte die leeren Felder so, dass jede Summe von ${von[0]} bis ${bis[0]} gleich wahrscheinlich ist.`,
      tipps: ["Wie viele Paare aus zwei Feldern gibt es? Wie oft darf jede Summe also vorkommen?", "Lass ein Rad eine kleine Gruppe von Summen erzeugen. Jede Zahl auf dem anderen Rad schiebt diese Gruppe weiter.", `Bei einer Lösung steht auf dem ${a[0] === "l" ? "linken" : "rechten"} Rad die Zahl ${a.slice(1)}.`],
      weg: [
        { titel: "Wie oft jede Summe?", text: `Es gibt ${faelle} Paare und ${saeulen.length} Summen. So oft kommt jede vor:`, rechnung: [`${faelle} : ${saeulen.length} = ${je}`] },
        { titel: "Die Ränder", text: "Die kleinste Summe entsteht aus den kleinsten Zahlen, die größte aus den größten.", rechnung: [`${min.join(" + ")} = ${von[0]}`, `${max.join(" + ")} = ${bis[0]}`] },
        { titel: "Gruppen schieben", text: "Ein Rad liefert eine Gruppe von Summen. Die Zahlen auf dem anderen Rad schieben sie so weiter, dass alle Lücken gefüllt sind." },
        beide,
      ],
      ueberraschung: "Zwei kleine Räder ersetzen hier ein großes, auf dem jede Summe gleich oft steht.",
    });
  }
  const tipp3 = auf ? `${auf}.` : `${mehrere ? "Bei einer Lösung stehen auf einem Rad" : "Auf einem Rad stehen"} die Zahlen ${a} und ${b}.`;
  if (level === 2) return knobelAufgabe({
    ...basis, regeln: [{ r: "gluecksraeder.saeulen" }], frage: `${OBEN} Beschrifte sie so, dass deine Säulen genau die grauen treffen.`,
    tipps: ["Wie entsteht die kleinste Summe? Und wie die größte?", "Fang außen an und arbeite dich nach innen. Die äußeren Säulen haben nur eine Möglichkeit.", tipp3],
    weg: [
      { titel: "Ganz links", text: `Die Summe 2 entsteht nur aus 1 und 1. Ihre Säule hat die Höhe ${von[1]}, also steht ${links.filter((x) => x === 1).length === 1 && rechts.filter((x) => x === 1).length === 1 ? "auf jedem Rad genau eine 1" : `auf den Rädern ${einsen(links.filter((x) => x === 1).length)} und ${einsen(rechts.filter((x) => x === 1).length)}`}.` },
      { titel: "Ganz rechts", text: "Die größte Summe entsteht aus den beiden größten Zahlen.", rechnung: [`${Math.max(...links)} + ${Math.max(...rechts)} = ${bis[0]}`] },
      { titel: "Nach innen", text: "Von beiden Rändern geht man zur nächsten Säule und probiert, welche Zahl sie erklärt. Passt eine Säule nicht, geht man einen Schritt zurück." },
      beide,
    ],
    ueberraschung: "Zu diesen Säulen gehört nur ein einziges Paar von Rädern.",
  });
  return knobelAufgabe({
    ...basis, regeln: [{ r: "gluecksraeder.anders" }, { r: "gluecksraeder.saeulen" }],
    frage: "Die grauen Säulen gehören zu den Rädern oben. Beschrifte deine Räder mit anderen Zahlen, sodass trotzdem dieselben Säulen entstehen.",
    tipps: ["Beide Räder brauchen eine 1. Welche Zahlen kannst du danach noch frei wählen?", "Mache ein Rad kleiner und das andere größer. Die größten Zahlen ergeben zusammen immer noch die größte Summe.", tipp3],
    weg: [
      { titel: "Die kleinste Summe", text: "Die Summe 2 entsteht nur aus 1 und 1. Auf beiden Rädern steht also wieder eine 1." },
      { titel: "Die größte Summe", text: `In der Vorlage ist es ${Math.max(...e.raeder[0])} und ${Math.max(...e.raeder[1])}. Man teilt sie anders auf:`, rechnung: [`${Math.max(...links)} + ${Math.max(...rechts)} = ${bis[0]}`] },
      { titel: "Nach innen", text: "Von beiden Rändern geht man Säule für Säule weiter. Passt eine nicht, teilt man die größte Summe noch einmal anders auf." },
      beide,
    ],
    ueberraschung: "Das klappt sogar bei zwei normalen Würfeln: mit 1, 2, 2, 3, 3, 4 und 1, 3, 4, 5, 6, 8.",
  });
}

export const zweiRaeder = raetselBlock("knobel-zufall-summe", erzeuge);
