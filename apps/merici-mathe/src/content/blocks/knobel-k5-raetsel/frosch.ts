// knobel-dezimal-dazwischen: Der Frosch. Drei Steine aus Ziffernkarten, beide Sprünge gleich weit.
import { froschBrett, froschLegung, knobelAufgabe } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { reihenfolgen } from "./suche-c";

/** Karten und Mitte; je genau zwei Lösungen (die Ziffern hinter dem Komma lassen sich tauschen) */
const MIT_MITTE = "13678:4,9 12678:4,5 12678:4,9 13468:7,2 12468:7,3 35689:7,1 23679:8,4 24579:6,1 24689:7,3 23569:4,7 12567:3,4 23678:5,9 12689:5,4 34689:7,2 14568:3,7 35789:6,1 12456:3,8 24569:3,7 24589:7,3 12569:3,4 24589:7,6 13468:2,7 14689:7,5 13578:6,2 15689:3,7 13579:2,6 23489:6,1 24678:5,1 13569:4,8 13458:6,2".split(" ");
/** sechs Karten mit 4 bis 12 Lösungen */
const SECHS = "123456 123459 123468 123567 123579 123678 123789 124569 124578 124689 134568 134679 135678 135789 145689 156789 234567 234579 234678 234789 235689 245679 246789 345678 345789 456789".split(" ");
/** sieben Karten, die Mitte mit zwei Stellen nach dem Komma, 2 bis 10 Lösungen */
const SIEBEN = "1234569 1234578 1235679 1245678 1245789 1345689 1356789 2345679 3456789".split(" ");

type Steine = [string, string, string];
const h = (zahl: string): number => { const [ganz, nach] = zahl.split(","); return Number(ganz + nach.padEnd(2, "0")); };
const passt = ([a, b, c]: Steine): boolean => h(a) < h(b) && h(b) < h(c) && h(a) + h(c) === 2 * h(b);
const minus = (a: string, b: string): string => `${a} − ${b} = ${fmt((h(a) - h(b)) / 100)}`;
const summe = (l: Steine): string => fmt((h(l[0]) + h(l[2])) / 100);
const REGEL = "Der Frosch springt vom linken über den mittleren zum rechten Stein.";

function mitMitte(rng: Rng): Draft {
  const [karten, mitte] = pick(rng, MIT_MITTE).split(":"), form: Steine = ["_,_", mitte, "_,_"], ziffern = [...karten];
  const loesungen = reihenfolgen(ziffern, 4).map(([a, b, c, d]): Steine => [`${a},${b}`, mitte, `${c},${d}`]).filter(passt);
  const l = loesungen[0], uebrig = ziffern.find((z) => !(l[0] + l[2]).includes(z)), b = froschBrett({ ziffern: ziffern.map(Number), steine: form });
  return knobelAufgabe({
    ...b, regelzeile: REGEL, frage: "Lege den linken und den rechten Stein, sodass beide Sprünge gleich weit sind. Eine Karte bleibt übrig.", loesung: froschLegung(b.brett, form, l),
    tipps: [
      "Der Frosch springt zu kurz oder zu weit. Welchen Stein musst du verschieben?",
      "Wird die linke Zahl um 0,1 größer, muss die rechte um 0,1 kleiner werden. Links und rechts zusammen sind also immer gleich viel.",
      `Die Karte ${uebrig} bleibt übrig.`,
    ],
    weg: [
      { titel: "Links und rechts zusammen", text: "Der linke Stein liegt so weit unter der Mitte wie der rechte darüber. Zusammen sind sie doppelt so viel wie die Mitte.", rechnung: [`2 · ${mitte} = ${summe(l)}`] },
      { titel: "Passende Karten suchen", text: `Gesucht sind zwei Zahlen, die zusammen ${summe(l)} ergeben. Fang mit den Ziffern hinter dem Komma an.`, rechnung: [`${l[0]} + ${l[2]} = ${summe(l)}`] },
      { titel: "Sprünge vergleichen", text: "Beide Sprünge sind gleich weit.", rechnung: [minus(l[1], l[0]), minus(l[2], l[1])] },
    ],
    ueberraschung: "Tausche die Ziffern hinter dem Komma, links gegen rechts. Es stimmt immer noch.", weiterspielen: true,
  });
}

function alleSteine(level: 2 | 3, rng: Rng): Draft {
  const ziffern = [...pick(rng, level === 2 ? SECHS : SIEBEN)], form: Steine = level === 2 ? ["_,_", "_,_", "_,_"] : ["_,_", "_,__", "_,_"];
  const loesungen = reihenfolgen(ziffern, ziffern.length).map((z): Steine => (level === 2 ? [`${z[0]},${z[1]}`, `${z[2]},${z[3]}`, `${z[4]},${z[5]}`] : [`${z[0]},${z[1]}`, `${z[2]},${z[3]}${z[4]}`, `${z[5]},${z[6]}`])).filter(passt);
  const l = loesungen[0], b = froschBrett({ ziffern: ziffern.map(Number), steine: form }), tipp = (s: Steine) => `In einer Lösung ist der mittlere Stein ${s[1]}.`;
  return knobelAufgabe({
    ...b, regelzeile: REGEL, frage: `Lege aus allen ${level === 2 ? "sechs" : "sieben"} Karten drei Steine, von links nach rechts. Beide Sprünge sollen gleich weit sein.`, loesung: froschLegung(b.brett, form, l),
    tipps: level === 2
      ? ["Lege erst die Einer. Die mittlere Zahl braucht ungefähr den mittleren Einer.", "Halte den mittleren Stein fest und verschiebe nur die äußeren. Wird die linke Zahl um 0,1 größer, muss die rechte um 0,1 kleiner werden.", tipp(l)]
      : ["Die Mitte hat eine Stelle mehr als die anderen. Wann passiert das? Probiere es mit 1,2 und 1,5.", "Die mittlere Zahl liegt zwischen zwei Zehnteln. Damit steht ihre letzte Ziffer fest.", tipp(l)],
    tippJeLoesung: loesungen.map((s) => ({ loesung: froschLegung(b.brett, form, s), tipp: tipp(s) })),
    weg: [
      level === 2
        ? { titel: "Die Mitte festhalten", text: `Lege den mittleren Stein, zum Beispiel ${l[1]}. Links und rechts zusammen müssen dann doppelt so viel sein.`, rechnung: [`2 · ${l[1]} = ${summe(l)}`] }
        : { titel: "Die letzte Ziffer der Mitte", text: "Links und rechts haben nur eine Stelle nach dem Komma. Die Mitte liegt genau zwischen zwei Zehnteln, also endet sie auf 5." },
      { titel: "Die äußeren Steine", text: level === 2 ? "Suche dafür zwei Zahlen aus den übrigen vier Karten." : "Verteile die übrigen sechs Karten. Die Hälfte von links und rechts zusammen ist die Mitte.", rechnung: [`${l[0]} + ${l[2]} = ${summe(l)}`, ...(level === 3 ? [`${summe(l)} : 2 = ${l[1]}`] : [])] },
      { titel: "Sprünge vergleichen", text: "Beide Sprünge sind gleich weit.", rechnung: [minus(l[1], l[0]), minus(l[2], l[1])] },
    ],
    ...(level === 2 ? { ueberraschung: `Mit diesen sechs Karten gibt es ${loesungen.length} Lösungen. Findest du noch eine?`, weiterspielen: true } : { ueberraschung: "Die 5 muss hier immer ganz ans Ende. Eine Hälfte von 0,1 ist 0,05." }),
  });
}

export const frosch = raetselBlock("knobel-dezimal-dazwischen", (level: Level, rng: Rng) => (level === 1 ? mitMitte(rng) : alleSteine(level, rng)));
