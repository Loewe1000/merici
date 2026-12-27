// knobel-groesser-kleiner: Zwei Knöpfe. Mit „+ 1“ und „Kehrwert“ von einer Zahl zu einer anderen kommen.
import { bruchLesen, bruchText, knobelAufgabe, type Bruch } from "@schule/luecken/src/content/knobel";
import { rechenSchritt, type KettenBrett } from "@schule/luecken/src/content/knobel/art-kette";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke } from "../knobel-k5-raetsel/suche";

/** gesuchte Zahlen, Start ist 1 */
const KURZ = `2/3 4/3 5/2 2/5 3/4 5/4 5/3 7/3 7/2 2/7 3/7 3/5 4/5 6/5 7/5 7/4 9/4 8/3 10/3 9/2`.split(/\s+/);
const LANG = `3/8 4/7 5/7 8/5 3/11 4/11 5/12 5/9 5/8 7/10 7/9 11/8 11/7 12/7 13/5 3/14 4/15 5/17 5/14 5/13 7/17 7/16 6/11 7/12 7/11 9/13 8/11 10/13 9/11 14/11 15/11
  17/12 14/9 13/8 17/10 16/9 19/8 18/7 19/7 18/5`.split(/\s+/);
/** Start>Ziel */
const DREI = `2/5>5/4 7/4>4/5 7/6>11/6 7/5>4/3 10/7>5/4 3/5>4/3 5/4>5/3 6/5>9/5 5/3>3/4 3/7>4/5 4/3>7/5 5/3>5/4 4/3>3/5 5/7>8/5 6/5>3/7 5/4>7/4 8/5>2/7 9/5>7/6
  2/5>3/4 5/4>3/7 2/7>4/3 2/5>4/3 13/7>8/7 10/7>11/7 8/5>5/7 7/5>8/5 8/7>13/7 4/3>2/5 7/4>6/5 11/6>6/7 5/3>4/3 6/7>11/6 4/7>5/4 4/5>3/7 8/5>9/7 8/7>11/6
  2/7>8/5 3/4>2/5 6/5>7/4 11/6>8/7 3/7>5/4 11/7>10/7 3/7>6/5 5/4>2/5 5/4>4/7 9/5>5/6 7/4>5/4 9/7>8/5 4/3>5/3 9/7>12/7 4/3>2/7 12/7>9/7 11/6>7/6 8/5>7/5
  7/6>9/5 4/5>7/4 3/4>5/3 9/5>6/5 5/6>9/5 5/4>10/7`.split(/\s+/);

/** kürzeste Knopffolge vom Start zum Ziel (Nummern der Knöpfe) */
const kuerzeste = merke((start: string, ziel: string, knoepfe: string): number[] => {
  const schritte = knoepfe.split("|"), da = new Set([start]);
  let stand: { zahl: Bruch; weg: number[] }[] = [{ zahl: bruchLesen(start)!, weg: [] }];
  while (stand.length) {
    const weiter: typeof stand = [];
    for (const s of stand) for (let k = 0; k < schritte.length; k++) {
      const zahl = rechenSchritt(s.zahl, schritte[k]), text = zahl && bruchText(zahl);
      if (!zahl || !text || da.has(text) || zahl[0] > 60 || zahl[1] > 60) continue;
      if (text === ziel) return [...s.weg, k];
      da.add(text);
      weiter.push({ zahl, weg: [...s.weg, k] });
    }
    stand = weiter;
  }
  throw new Error(`Kein Weg von ${start} nach ${ziel}`);
});

function erzeuge(level: Level, rng: Rng): Draft {
  const [start, ziel] = level === 3 ? pick(rng, DREI).split(">") : ["1", pick(rng, level === 1 ? KURZ : LANG)];
  const schritte = level === 3 ? ["+ 1", "− 1", "Kehrwert"] : ["+ 1", "Kehrwert"], weg = kuerzeste(start, ziel, schritte.join("|"));
  const lauf = weg.reduce<Bruch[]>((l, k) => [...l, rechenSchritt(l[l.length - 1], schritte[k])!], [bruchLesen(start)!]), zahl = (i: number) => bruchText(lauf[i]), n = weg.length;
  const [z, nenner] = bruchLesen(start)!, brett: KettenBrett = { art: "kette", plaetze: level === 1 ? 6 : 10, start: { zahl: [z, nenner] }, schritte };
  const alle = lauf.map((b) => bruchText(b)).join(" → "), kleiner = (i: number) => lauf[i][0] < lauf[i][1];
  // ab hier kommen nur noch „+ 1“ und „Kehrwert“: Dort treffen sich der Weg vom Start und der Weg vom Ziel
  const treff = weg.lastIndexOf(1) + 1;
  const ruecke = (i: number) => `${zahl(i)} ist ${kleiner(i) ? "kleiner" : "größer"} als 1. Davor stand ${zahl(i - 1)} da.`;
  return knobelAufgabe({
    frage: level === 3 ? `Starte bei ${start} und lande genau auf ${ziel}.` : `Starte bei 1. Drücke die beiden Knöpfe so, dass am Ende genau ${ziel} dasteht.`,
    brett, loesung: { art: "kette", schritte: weg }, formeln: true,
    regeln: [{ r: "kette.ziel", ziel }],
    regelzeile: level === 3 ? "Der Knopf „− 1“ geht nur, wenn die Zahl größer als 1 ist." : "Du darfst jeden Knopf so oft drücken, wie Platz ist.",
    anzeige: [{ name: "Zahl am Ende", wert: { m: "kette.ende" }, ziel }],
    ablauf: { dauer: 2.6, wann: "geloest" },
    tipps: level === 1
      ? ["Drück ein paarmal und schreib auf, welche Zahlen vorkommen.", "Geh vom Ziel zurück: Welche Zahl stand vor dem letzten Knopf?", `Auf dem kürzesten Weg ist der letzte Knopf „${schritte[weg[n - 1]]}“. Davor steht ${zahl(n - 1)} da.`]
      : level === 2
        ? ["Welcher Knopf macht Zahlen unter 1, welcher nie?", "Fang beim Ziel an. Ist die Zahl kleiner als 1, war der letzte Knopf der Kehrwert.", `Auf dem kürzesten Weg sind die letzten drei Knöpfe „${weg.slice(-3).map((k) => schritte[k]).join("“, „")}“.`]
        : [`Wie kommst du von ${start} zu einer einfacheren Zahl?`, "Such erst einen Weg vom Start zur 1. Such dann einen von der 1 zum Ziel.", `Ein kurzer Weg beginnt mit den Knöpfen „${weg.slice(0, 3).map((k) => schritte[k]).join("“, „")}“.`],
    weg: level === 3
      ? [
        { titel: "Vom Start abwärts", text: `Einfacher wird es, wenn Zähler und Nenner kleiner werden:\n${lauf.slice(0, treff + 1).map((b) => bruchText(b)).join(" → ")}` },
        { titel: "Vom Ziel rückwärts", text: `Vor ${ziel} stand ${zahl(n - 1)} da, davor ${zahl(n - 2)}. So kommst du zurück bis ${zahl(treff)}.` },
        { titel: "Beide Wege treffen sich", text: `Alle Zahlen der Reihe nach:\n${alle}` },
      ]
      : [
        { titel: "Vom Ziel zurück", text: `${ruecke(n)} ${ruecke(n - 1)}` },
        { titel: "Jeder Schritt ist erzwungen", text: "Unter 1 führt nur der Kehrwert, über 1 kommt man mit + 1. So geht es weiter, bis 1 dasteht." },
        { titel: "Alles vorwärts drücken", text: `Dann stehen diese Zahlen da:\n${alle}` },
      ],
    ueberraschung: level === 3 ? "Mit diesen drei Knöpfen kommst du von jedem positiven Bruch zu jedem anderen." : "Mit diesen zwei Knöpfen erreichst du von 1 aus jeden positiven Bruch.",
  });
}

export const zweiKnoepfe = raetselBlock("knobel-groesser-kleiner", erzeuge);
