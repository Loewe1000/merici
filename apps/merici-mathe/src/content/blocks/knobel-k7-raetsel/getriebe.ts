// knobel-zuo-karten: Das Getriebe. Zahnräder aufstecken, bis sich die Fahne bei einer Kurbeldrehung genau richtig oft dreht.
import { bruchText, bruchrechnen, knobelAufgabe, kommaText, legung } from "@schule/luecken/src/content/knobel";
import { drehungen, getriebeBrett } from "@schule/luecken/src/content/knobel/bild-getriebe";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke, reihe } from "../knobel-k5-raetsel/suche";

/** „Zähne der Räder, Ziel: Musterlösung von der Kurbel zur Fahne“ */
const LISTEN = [`12 15 16 24 36 2: 24 15 12 | 10 18 20 24 40 4: 40 18 10 | 8 18 20 40 45 2: 40 8 20 | 8 24 30 36 45 3: 24 30 8 | 10 12 15 16 48 3: 48 10 16
  | 8 20 36 40 48 5: 40 20 8 | 12 18 32 36 40 2: 36 12 18 | 8 12 24 30 45 2: 24 8 12 | 8 15 20 40 45 5: 40 15 8 | 8 12 16 40 48 2: 16 12 8
  | 15 16 18 36 45 2: 36 15 18 | 8 24 40 45 48 5: 40 24 8 | 8 10 20 24 36 3: 24 10 8 | 16 32 40 45 48 2: 32 40 16 | 16 18 36 40 45 2: 36 16 18
  | 8 10 12 24 32 2: 24 8 12 | 10 12 24 30 48 3: 30 12 10 | 12 24 32 36 40 3: 36 24 12 | 8 10 15 30 32 4: 32 10 8 | 8 18 32 36 40 5: 40 18 8
  | 10 20 32 40 45 4: 40 20 10 | 8 24 32 40 45 5: 40 24 8 | 12 20 24 45 48 4: 48 20 12 | 8 18 20 24 40 3: 24 18 8 | 10 16 30 32 48 2: 32 10 16
  | 10 15 20 24 45 3: 45 10 15 | 12 16 20 45 48 3: 48 12 16 | 8 20 24 32 45 3: 24 20 8 | 8 10 16 18 40 5: 40 10 8 | 10 12 24 36 40 4: 40 12 10`, `18 20 24 30 36 45 3: 24 18 45 20 | 8 10 24 32 40 48 8: 32 8 48 24 | 8 12 16 18 32 48 8: 16 8 48 12 | 10 15 16 24 32 40 3: 15 10 32 16
  | 10 16 20 36 40 45 9: 36 10 40 16 | 12 16 24 32 36 40 5: 24 12 40 16 | 10 18 24 30 40 45 6: 24 10 45 18 | 8 12 16 20 24 48 5: 20 8 24 12
  | 10 12 15 18 32 45 8: 32 10 45 18 | 8 16 20 24 32 36 6: 24 8 32 16 | 15 24 30 36 40 45 4: 36 15 40 24 | 8 10 12 30 32 36 12: 30 8 32 10
  | 10 18 20 24 45 48 6: 24 10 45 18 | 8 16 18 24 30 48 4: 16 8 48 24 | 10 12 16 30 36 48 9: 30 10 36 12 | 12 16 18 30 32 36 5: 30 12 32 16
  | 8 15 18 36 40 48 12: 36 8 40 15 | 12 18 20 24 40 48 3: 18 12 40 20 | 12 15 16 24 30 40 4: 24 12 30 15 | 10 16 18 24 32 48 4: 24 16 48 18
  | 18 20 30 40 45 48 4: 30 18 48 20 | 8 20 30 36 45 48 3: 20 8 36 30 | 8 10 15 20 24 40 6: 20 8 24 10 | 16 20 30 32 36 45 3: 30 16 32 20
  | 8 10 12 16 30 45 6: 16 8 30 10 | 8 18 20 24 32 48 8: 24 8 48 18 | 12 20 24 30 40 45 5: 30 12 40 20 | 8 10 20 32 40 45 9: 32 8 45 20
  | 8 10 18 30 40 48 2: 10 8 48 30 | 8 10 16 24 32 45 9: 16 8 45 10`, `10 16 18 20 32 40 45 10: 20 10 32 16 45 18 | 8 12 18 30 36 45 48 12: 30 8 36 12 48 45 | 12 15 16 20 32 40 48 5: 15 12 32 16 40 20
  | 8 10 15 20 32 40 45 6: 10 8 32 15 45 20 | 8 12 16 30 32 36 45 9: 16 8 36 12 45 30 | 8 15 18 20 32 36 45 6: 15 8 32 18 36 20
  | 12 16 20 30 36 45 48 6: 20 12 36 16 48 30 | 10 12 16 30 40 45 48 2: 12 10 30 16 40 45 | 8 12 16 18 36 40 48 10: 12 8 40 16 48 18
  | 8 10 18 20 24 30 45 9: 20 8 24 10 45 30 | 10 16 24 32 36 40 48 9: 24 10 40 16 48 32 | 8 10 12 18 20 32 48 8: 10 8 32 12 48 20
  | 8 15 16 32 36 45 48 9: 16 8 45 15 48 32 | 10 12 15 18 24 36 40 6: 15 10 24 12 36 18 | 8 12 20 24 32 36 45 10: 20 8 32 12 36 24
  | 12 15 18 30 32 45 48 5: 15 12 45 18 48 30 | 12 15 18 20 32 36 40 5: 15 12 36 18 40 20 | 8 10 12 15 16 40 48 12: 12 8 40 15 48 16
  | 10 12 15 16 24 32 36 6: 15 10 24 12 32 16 | 12 16 18 32 36 45 48 5: 16 12 45 18 48 32 | 10 12 15 18 20 32 45 9: 15 10 32 12 45 20
  | 8 12 15 16 24 32 48 5: 15 8 16 12 48 24 | 10 15 16 20 30 40 48 12: 20 10 30 15 48 16 | 8 15 16 18 20 45 48 4: 8 15 45 16 48 18
  | 10 12 18 24 30 36 48 12: 24 10 30 12 36 18 | 8 10 16 24 32 36 45 12: 16 8 32 10 45 24 | 8 16 20 30 32 45 48 8: 20 8 32 16 48 30
  | 8 16 18 20 30 32 36 3: 18 8 20 16 32 30 | 15 16 18 24 36 40 45 10: 24 15 40 16 45 18 | 10 18 20 24 36 40 48 8: 20 10 36 18 48 24`].map((l) => l.split("|").map((s) => s.split(":").map((t) => t.trim().split(" ").map(Number))));
const PLAETZE = [3, 4, 6];

/** Mengen treibender und getriebener Räder, die genau das Ziel ergeben; bei drei Rädern nur Kurbel und Fahne */
const wege = merke((text: string, plaetze: number, ziel: number): { treibt: number[]; folgt: number[] }[] => {
  const karten = text.split(" ").map(Number), je = plaetze === 3 ? 1 : plaetze / 2, mal = (l: readonly number[]) => l.reduce((a, b) => a * b, 1);
  const mengen = (l: number[], n: number): number[][] => (n === 0 ? [[]] : l.flatMap((k, i) => mengen(l.slice(i + 1), n - 1).map((r) => [k, ...r])));
  return mengen(karten, je).flatMap((treibt) => mengen(karten.filter((k) => !treibt.includes(k)), je).filter((folgt) => mal(treibt) === ziel * mal(folgt)).map((folgt) => ({ treibt, folgt })));
});
/** abwechselnd treibend und getrieben; bei drei Rädern irgendeins dazwischen */
const belegung = (w: { treibt: number[]; folgt: number[] }, plaetze: number, karten: readonly number[]): number[] =>
  plaetze === 3 ? [w.treibt[0], karten.find((k) => k !== w.treibt[0] && k !== w.folgt[0])!, w.folgt[0]] : w.treibt.flatMap((k, i) => [k, w.folgt[i]]);

function erzeuge(level: Level, rng: Rng): Draft {
  const [kopf, muster] = pick(rng, LISTEN[level - 1]), karten = kopf.slice(0, -1), ziel = kopf[kopf.length - 1], plaetze = PLAETZE[level - 1], brett = getriebeBrett(karten, plaetze), alle = wege(karten.join(" "), plaetze, ziel), einer = alle.length === 1;
  const teile = Array.from({ length: plaetze / 2 }, (_, i) => bruchrechnen.bruch(muster[2 * i], muster[2 * i + 1])), uebrig = (w: readonly number[]) => karten.find((k) => !w.includes(k))!, zahl = (b: (typeof teile)[number]) => kommaText(b);
  const verrat = (w: { treibt: number[]; folgt: number[] }) => level === 1 ? (einer ? `An der Kurbel steckt das Rad mit ${w.treibt[0]} Zähnen.` : `Bei einer Lösung steckt an der Kurbel das Rad mit ${w.treibt[0]} Zähnen.`)
    : level === 2 ? `Bei einer Lösung treiben die Räder mit ${w.treibt[0]} und ${w.treibt[1]} Zähnen.` : `Bei einer Lösung bleibt das Rad mit ${uebrig([...w.treibt, ...w.folgt])} Zähnen übrig.`;
  const eigen = level === 1 ? { treibt: [muster[0]], folgt: [muster[2]] } : { treibt: muster.filter((_, i) => i % 2 === 0), folgt: muster.filter((_, i) => i % 2) };
  // eine Belegung je Weg: getriebene Räder so, dass möglichst viele Plätze zum Versuch passen könnten, reicht die erste
  const tipps3 = [...new Map(alle.map((w) => [verrat(w), w])).values()];
  return knobelAufgabe({
    frage: `${level === 1 ? "Stecke drei Räder auf die Achsen." : level === 2 ? "Stecke vier der sechs Räder auf." : "Stecke sechs der sieben Räder auf."} Bei einer Kurbeldrehung soll sich die Fahne genau ${ziel}-mal drehen.`,
    regelzeile: `Auf jeder Karte steht, wie viele Zähne das Rad hat.${level === 1 ? "" : " Räder auf derselben Achse drehen sich gemeinsam."}`,
    brett, regeln: [{ r: "getriebe.fahne", ziel }], loesung: legung(brett, muster), formeln: true, ablauf: { dauer: 3.6 },
    tipps: [
      level === 1 ? "Dreht sich ein großes Rad einmal, dreht sich ein kleines öfter." : level === 2 ? "Achte auf die Doppelachse. Ihre beiden Räder drehen sich gleich oft." : "Schau, welche Räder treiben und welche getrieben werden.",
      level === 1 ? "Tausche nur das mittlere Rad aus. Was ändert sich?" : level === 2 ? "Die beiden Übersetzungen werden malgenommen. Auch Brüche helfen dabei." : "Suche Räder, bei denen sich viel kürzen lässt. Was fehlt dann noch?",
      verrat(eigen),
    ],
    ...(tipps3.length > 1 ? { tippJeLoesung: tipps3.map((w) => ({ loesung: legung(brett, belegung(w, plaetze, karten)), tipp: verrat(w) })) } : {}),
    weg: level === 1 ? [
      { titel: "Zahn für Zahn", text: `Bei einer Drehung schiebt das erste Rad ${muster[0]} Zähne weiter. Das mittlere gibt genau ${muster[0]} Zähne weiter, egal wie groß es ist.` },
      { titel: "Das letzte Rad", text: `Es hat ${muster[2]} Zähne. So oft dreht es sich:`, rechnung: [`${muster[0]} : ${muster[2]} = ${ziel}`] },
    ] : level === 2 ? [
      { titel: "Wer treibt wen?", text: `${muster[0]} treibt ${muster[1]}. Auf derselben Achse sitzt ${muster[2]} und treibt ${muster[3]}.` },
      { titel: "Zusammen", text: "Die treibenden Räder werden malgenommen und durch die getriebenen geteilt:", rechnung: [`(${muster[0]} · ${muster[2]}) : (${muster[1]} · ${muster[3]})`, `${muster[0] * muster[2]} : ${muster[1] * muster[3]} = ${ziel}`] },
    ] : [
      { titel: "Ein Rad bleibt übrig", text: `Das Rad mit ${uebrig(muster)} Zähnen bleibt übrig.` },
      { titel: "Drei Übersetzungen", text: `Es treiben ${reihe(eigen.treibt.map((k, i) => `${k} auf ${eigen.folgt[i]}`))}:`, rechnung: teile.map((b, i) => `${eigen.treibt[i]} : ${eigen.folgt[i]} = ${zahl(b)}`) },
      { titel: "Zusammen", text: "Alle drei werden malgenommen:", rechnung: [`${teile.map(zahl).join(" · ")} = ${bruchText(drehungen(muster)!)}`] },
    ],
    ueberraschung: level === 1 ? "Das mittlere Rad ändert nur die Richtung, nicht die Zahl der Drehungen." : level === 2 ? "Mit nur zwei dieser Räder geht das gar nicht." : "Die drei treibenden Räder darfst du beliebig untereinander tauschen.",
  });
}
export const getriebe = raetselBlock("knobel-zuo-karten", erzeuge);
