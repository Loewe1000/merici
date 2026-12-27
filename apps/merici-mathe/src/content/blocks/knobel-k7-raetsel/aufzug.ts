// knobel-rat-aufzug: Der Aufzug. Mit wenigen Knöpfen in jedem Stockwerk genau einmal halten.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { aufzugLauf, aufzugLoesungen, fahrtText, stockText, stockwerke, type AufzugBrett } from "@schule/luecken/src/content/knobel/art-aufzug";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { reihe } from "../knobel-k5-raetsel/suche";

/** „unterstes oberstes: Knöpfe“ bzw. in Stufe 3 „unterstes oberstes letzter Halt“ */
const KNOEPFE = [`-2 4: 3 -1 | -7 0: 1 -3 | -1 6: 2 -1 | -5 2: 1 -4 | -2 6: 5 -1 | -3 5: 4 -1 | -7 1: 1 -2 | -6 2: 1 -5 | -6 1: 1 -2 | -1 7: 2 -1 | -1 6: 3 -1
  | -2 6: 3 -2 | -2 5: 3 -1 | -5 2: 1 -3 | -4 2: 1 -3 | -8 0: 1 -3 | -6 1: 1 -3 | -8 0: 1 -2 | -5 3: 1 -4 | -2 5: 4 -1 | -6 2: 2 -3`, `-3 5: 5 -1 -6 | -1 7: 4 1 -3 | -4 4: 5 1 -4 | -6 2: 1 -3 -5 | -7 1: 3 -2 -4 | -2 6: 5 2 -1 | -6 2: 2 1 -5 | -1 7: 4 3 -5 | -7 1: 1 -2 -4
  | -4 4: 2 1 -4 | -4 4: 6 -1 -2 | -1 7: 2 1 -3 | -3 5: 5 -1 -2 | -2 6: 5 4 -1 | -1 7: 4 2 -1 | -1 7: 5 2 -3 | -3 5: 4 3 -1 | -4 4: 3 -2 -4
  | -4 4: 2 -1 -5 | -5 3: 4 -1 -2 | -3 5: 4 -1 -2 | -7 1: 5 -3 -4 | -6 2: 4 -1 -5 | -2 6: 2 1 -4 | -1 7: 2 1 -4 | -5 3: 2 1 -5 | -4 4: 5 -1 -2
  | -4 4: 4 -1 -2 | -4 4: 4 2 -3 | -6 2: 3 1 -6 | -5 3: 5 -1 -2 | -5 3: 2 1 -4 | -2 6: 4 2 -5 | -3 5: 2 -1 -5 | -6 2: 5 -2 -4 | -1 7: 4 -1 -5
  | -3 5: 2 1 -5 | -2 6: 6 -1 -3 | -2 6: 4 3 -2 | -6 2: 2 -3 -4 | -7 1: 5 1 -4 | -2 6: 5 -1 -2 | -6 2: 2 1 -6 | -4 4: 2 1 -6 | -3 5: 4 2 -3 | -4 4: 2 1 -5
  | -4 4: 5 1 -2 | -2 6: 5 1 -4 | -2 6: 2 1 -6 | -6 2: 4 -1 -2 | -2 6: 4 2 -1 | -4 4: 4 -1 -5 | -5 3: 1 -3 -4 | -1 7: 6 3 -1 | -2 6: 2 1 -5
  | -4 4: 5 -1 -6 | -3 5: 4 2 -1 | -6 2: 1 -2 -4 | -5 3: 1 -2 -4 | -7 1: 4 -2 -3`].map((l) => l.split("|").map((s) => s.split(":").map((t) => t.trim().split(" ").map(Number))));
const LAENGEN = `-4 4 -4 | -4 4 2 | -4 3 -2 | -3 3 -1 | -1 6 4 | -1 7 2 | -4 2 -1 | -1 5 1 | -4 4 4 | -4 4 -2 | -5 2 -2 | -5 1 -3 | -3 3 -3 | -3 4 4 | -1 6 2 | -4 2 -3
  | -2 5 4 | -2 4 -1 | -2 4 1 | -3 4 2 | -2 6 2 | -1 5 3 | -7 1 -2 | -6 2 -2 | -3 3 3 | -2 5 2 | -4 2 1 | -3 3 1 | -6 1 -2 | -5 2 -4 | -3 5 -2 | -2 4 3
  | -5 1 -1 | -4 3 2 | -4 3 -4 | -3 4 -2 | -5 3 2 | -6 1 -4`.split("|").map((s) => s.trim().split(" ").map(Number));

function brettVon(level: Level, rng: Rng): AufzugBrett {
  if (level < 3) { const [[von, bis], knoepfe] = pick(rng, KNOEPFE[level - 1]); return { art: "aufzug", von, bis, knoepfe }; }
  const [von, bis, ende] = pick(rng, LAENGEN);
  return { art: "aufzug", von, bis, ende, einmal: true, knoepfe: Array.from({ length: bis - von }, (_, i) => i + 1).flatMap((l) => [l, -l]) };
}

function erzeuge(level: Level, rng: Rng): Draft {
  const brett = brettVon(level, rng), alle = aufzugLoesungen(brett), muster = alle[0], { von, bis, ende } = brett, n = stockwerke(brett), halte = aufzugLauf(brett, muster).halte, lang = n - 1, vorn = level === 3 ? 2 : 3;
  const verrat = (f: readonly number[]) => `${alle.length > 1 ? "Bei einer Lösung sind die" : "Die"} ersten ${vorn === 2 ? "zwei" : "drei"} Fahrten${alle.length > 1 ? "" : " sind"} ${reihe(f.slice(0, vorn).map(fahrtText))}.`, stand = (fahrten: number[]) => ({ art: "aufzug" as const, fahrten });
  return knobelAufgabe({
    frage: level === 3 ? `Halte in jedem Stockwerk von ${stockText(von)} bis ${bis} genau einmal, zuletzt in ${stockText(ende!)}. Jede Fahrtlänge von 1 bis ${lang} kommt genau einmal vor.` : `Der Aufzug hat nur die Knöpfe ${reihe(brett.knoepfe.map(fahrtText))}. Halte in jedem Stockwerk von ${stockText(von)} bis ${bis} genau einmal.`,
    regelzeile: "Der Aufzug steht am Anfang in 0. Das zählt schon als Halt.",
    brett, regeln: [{ r: "aufzug.alle" }], loesung: stand(muster), formeln: true, ablauf: { dauer: 3.8, wann: "geloest" },
    tipps: [
      level === 3 ? `Zwischen welchen zwei Stockwerken ist eine Fahrt der Länge ${lang} möglich?` : "In manche Stockwerke kommst du nur von einer einzigen Stelle aus. Welche sind das?",
      level === 3 ? `Für die Länge ${lang} gibt es einen Platz, für ${lang - 1} nur zwei. Fang mit den langen Fahrten an.` : `Rechne von ${[von, bis].filter((s) => s !== 0).map(stockText).join(" und von ")} aus rückwärts. Von wo kommst du dorthin, und wohin geht es dann weiter?`,
      verrat(muster),
    ],
    ...(alle.length > 1 ? { tippJeLoesung: alle.map((f) => ({ loesung: stand(f), tipp: verrat(f) })) } : {}),
    weg: [
      { titel: level === 3 ? "Die langen Fahrten" : "Die Enden", text: level === 3 ? `Die Länge ${lang} geht nur zwischen ${stockText(von)} und ${bis}. Danach sind auch die nächsten langen Fahrten fast festgelegt.` : `Ganz oben und ganz unten ${level === 1 ? "bleibt jeweils nur ein Knopf übrig" : "gibt es nur wenige Knöpfe"}. Von dort aus sind viele Fahrten festgelegt.` },
      { titel: "Die Fahrten", text: `Der Aufzug fährt ${reihe(muster.map(fahrtText))}.` },
      { titel: "Die Halte", text: `Er hält in ${reihe(halte.map(stockText))}.` },
    ],
    ueberraschung: level === 3 ? `Der Aufzug ist ${(lang * n) / 2} Stockwerke weit gefahren und steht am Ende nur ${Math.abs(ende!)} ${Math.abs(ende!) === 1 ? "Stockwerk" : "Stockwerke"} von 0 entfernt.`
      : alle.length === 1 ? "Diese Reihenfolge ist die einzige, die klappt." : `Es gibt ${["", "", "zwei", "drei", "vier"][alle.length] ?? alle.length} Reihenfolgen, die klappen. Eine davon hast du gefunden.`,
  });
}
export const aufzug = raetselBlock("knobel-rat-aufzug", erzeuge);
