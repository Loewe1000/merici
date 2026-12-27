// knobel-kong-streichholz: Die zersägte Stange. Stücke absägen, sodass genau die verlangte Zahl von Dreiecken möglich ist.
import { knobelAufgabe, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import { dreier } from "@schule/luecken/src/content/knobel/form-saege";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** Stücke einer Lösung, dahinter Stufe 1 „:3“ = Länge im dritten Tipp (das erste Stück ist fest), sonst „:2l“ = 2 Dreiecke, Tipp zum längsten (k = kürzesten); * = mehrere Lösungen */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [stuecke, dazu] = e.split(":"); return { stuecke: stuecke.split(",").map(Number), zahl: parseInt(dazu, 10), lang: dazu.includes("l"), mehrere: dazu.endsWith("*") }; });
const KEINS = liste(`2,1,1,3,7:3* 4,1,1,2,8:2* 2,1,1,3,9:3* 11,1,2,3,8:3* 2,1,1,3,11:3* 3,1,1,2,12:2* 6,1,1,2,12:2* 2,1,1,3,8:3* 3,1,1,2,6:2 4,1,1,2,6:2 3,1,1,2,11:2* 2,1,1,3,5:3 2,1,1,3,10:3*
  6,1,1,2,11:2* 10,1,2,3,7:3* 7,1,1,2,13:2* 8,1,2,3,5:3 2,1,1,3,6:3 5,1,1,2,7:2 4,1,1,2,10:2* 8,1,1,2,14:2* 4,1,1,2,14:2* 5,1,1,2,14:2* 8,1,1,2,13:2* 4,1,1,2,13:2* 4,1,1,2,11:2*
  9,1,2,3,6:3 6,1,1,2,8:2 5,1,1,2,8:2 9,1,1,2,13:2*`);
const VIER = liste(`2,4,5,7:2l* 2,4,6,7:2l* 2,3,5,6:2k 2,6,7,9:2l* 3,4,7,9:2k* 2,4,5,6:3l 3,4,5,8:2l* 3,4,6,7:3k* 2,5,6,8:2k* 4,5,7,10:3k* 3,4,5,7:3k 4,6,8,11:3l* 3,5,7,8:3k* 4,5,6,9:3k* 4,5,8,10:3l*
  4,5,7,9:3k* 3,4,6,8:3k 4,7,8,11:3k* 4,5,8,11:3l* 3,5,6,8:3l 2,3,4,6:2k 3,4,6,9:2l* 3,5,7,10:2k* 3,8,9,11:3l* 4,7,9,12:3l* 5,6,9,13:3k* 5,7,9,13:3l*`);
const FUENF = liste(`2,3,4,6,8:4k* 2,3,4,5,9:3k* 2,3,4,5,7:5l 1,4,5,7,8:4l* 2,3,4,6,7:5k 1,3,4,6,8:3k 2,3,5,6,7:6k 2,3,4,8,9:4k* 2,4,5,7,8:6l* 2,4,6,7,9:5k* 2,4,5,6,7:7l 3,4,5,7,10:5l* 3,4,5,6,9:6l*
  2,5,6,7,10:6l* 2,4,5,6,8:6k 3,4,5,6,7:9l 2,5,6,7,9:6l* 3,4,5,6,8:8l 2,4,5,6,9:5l 3,4,6,7,10:5k* 3,4,5,7,8:7l 3,4,5,7,9:6k 3,4,6,7,8:8l 2,5,6,7,8:7l`);

const WORT = ["kein", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn"], summe = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);

function erzeuge(level: Level, rng: Rng): Draft {
  const { stuecke, zahl, lang, mehrere } = pick(rng, level === 1 ? KEINS : level === 2 ? VIER : FUENF), laenge = summe(stuecke), n = stuecke.length, max = laenge - n + 1, sortiert = [...stuecke].sort((a, b) => a - b);
  const brett: ZahlenBrett = {
    art: "zahlen", form: "saege", vorrat: { summe: laenge, name: "cm" }, start: stuecke.map((s, i) => (level === 1 && !i ? String(s) : "1")),
    felder: stuecke.map((s, i) => ({ name: `s${i + 1}`, titel: `Stück ${i + 1}`, einheit: "cm", stell: "stufen", stellen: 2, von: 1, bis: max, ...(level === 1 && !i ? { fest: String(s) } : {}) })),
  };
  const basis = { brett, loesung: { art: "zahlen" as const, texte: stuecke.map(String) }, formeln: true }, bei = mehrere ? "Bei einer Lösung ist" : "";
  const probe = { titel: mehrere ? "Eine Lösung" : "Die Lösung", text: "Diese Stücke ergeben zusammen die ganze Stange:", rechnung: [`${sortiert.join(" + ")} = ${laenge}`] };
  if (level === 1) return knobelAufgabe({
    ...basis, ablauf: { dauer: 3.2 }, regeln: [{ r: "saege.dreiecke", zahl: 0 }],
    frage: `Säge die Stange (${laenge} cm) in fünf Stücke, sodass aus keinen drei davon ein Dreieck wird. Ein Stück ist schon ${stuecke[0]} cm lang.`,
    tipps: ["Wann reichen zwei Stücke nicht bis zum dritten? Probiere es mit den beiden kürzesten.", "Baue von klein nach groß. Jedes Stück muss mindestens so lang sein wie die zwei davor zusammen.", mehrere ? `Bei einer Lösung ist ein weiteres Stück ${zahl} cm lang.` : `Ein weiteres Stück ist ${zahl} cm lang.`],
    weg: [
      { titel: "Klein anfangen", text: `Man beginnt mit den zwei kürzesten Stücken: ${sortiert[0]} cm und ${sortiert[1]} cm.` },
      { titel: "Immer lang genug", text: "Jedes weitere Stück ist mindestens so lang wie die zwei davor zusammen:", rechnung: sortiert.slice(2).map((s, i) => { const zwei = sortiert[i] + sortiert[i + 1]; return `${sortiert[i]} + ${sortiert[i + 1]} = ${zwei}${s > zwei ? ` < ${s}` : ""}`; }) },
      probe,
    ],
    ueberraschung: "Sind zwei Stücke zusammen genau so lang wie das dritte, liegt alles platt auf dem Tisch. Das ist kein Dreieck.",
  });
  const auswahl = dreier(stuecke), nein = auswahl.filter((d) => !d.geht), welches = lang ? "längste" : "kürzeste";
  return knobelAufgabe({
    ...basis, ablauf: { dauer: level === 2 ? 2.4 : 3.8 }, regeln: [{ r: "saege.verschieden" }, { r: "saege.dreiecke", zahl }],
    frage: `Säge die Stange (${laenge} cm) in ${WORT[n]} verschieden lange Stücke. Daraus sollen sich genau ${WORT[zahl]} verschiedene Dreiecke legen lassen.`,
    regelzeile: "Jedes Dreieck besteht aus genau drei Stücken.",
    tipps: level === 2
      ? ["Welche drei Stücke ergeben bei dir kein Dreieck? Woran liegt es?", "Das längste Stück entscheidet am meisten. Ist es kürzer, klappen mehr Dreiecke, ist es länger, weniger.", `${bei || "Das"} ${bei ? "das " : ""}${welches} Stück ${bei ? "" : "ist "}${lang ? sortiert.at(-1) : sortiert[0]} cm lang.`]
      : ["Aus fünf Stücken kann man zehnmal drei auswählen. Welche Auswahlen klappen bei dir nicht?", "Ein Stück von 1 cm passt hier in kein Dreieck. Jedes andere kurze Stück braucht zwei fast gleich lange Partner.", `${bei || "Das"} ${bei ? "das " : ""}${welches} Stück ${bei ? "" : "ist "}${lang ? sortiert.at(-1) : sortiert[0]} cm lang.`],
    weg: [
      { titel: "Auswahlen zählen", text: `Aus ${WORT[n]} Stücken kann man ${level === 2 ? "viermal" : "zehnmal"} drei auswählen. Ein Dreieck wird daraus, wenn die zwei kürzeren zusammen länger sind als das dritte.` },
      { titel: "Zentimeter verschieben", text: "Gibt man einen Zentimeter von einem Stück zum anderen, kippen nur die Auswahlen, die knapp an der Grenze liegen." },
      probe,
      { titel: "Probe", text: nein.length ? `${nein.length === 1 ? "Nur diese Auswahl reicht" : "Diese Auswahlen reichen"} nicht für ein Dreieck, die anderen ${WORT[zahl]} schon:` : "Bei jeder Auswahl sind die zwei kürzeren zusammen länger als das dritte Stück.", rechnung: nein.map(({ seiten: [a, b, c] }) => `${a} + ${b} = ${a + b}${c > a + b ? ` < ${c}` : ""}`) },
    ],
    ueberraschung: level === 2 ? "Drei Stücke legen ein Dreieck ganz fest. Aus denselben dreien gibt es kein zweites." : "Dass aus fünf verschieden langen Stücken alle zehn Dreiecke gehen, klappt erst ab 30 cm.",
  });
}

export const stange = raetselBlock("knobel-kong-streichholz", erzeuge);
