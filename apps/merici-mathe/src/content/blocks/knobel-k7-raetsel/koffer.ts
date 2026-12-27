// knobel-gl-waagen: Zwei auf der Waage. Aus den Zetteln für je zwei Koffer auf jeden einzelnen Koffer schließen.
import { knobelAufgabe, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import { paarsummen } from "@schule/luecken/src/content/knobel/form-koffer";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „9,14,15,18|10,13,14,19“: Koffer aller Lösungen; Stufe 3 „6,13,14|13|9,10,10,17“: Idas feste Koffer, ihr vierter und Toms Koffer bei einer Lösung */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => e.split("|").map((l) => l.split(",").map(Number)));
const DREI = liste(`8,15,19 9,16,19 6,14,18 7,15,19 9,11,15 10,12,14 10,14,19 11,16,19 7,14,15 10,11,17 12,13,19 8,14,17 9,13,16 14,17,18 11,15,16 12,17,19 13,14,18 10,17,19 14,15,18 8,12,19 15,16,19
  7,14,16 12,14,19 7,13,18 16,17,19 8,13,14 8,14,15 11,15,19 9,13,18 10,14,16`);
const VIER = liste(`9,14,15,18|10,13,14,19 13,15,17,19 7,17,18,19 7,13,14,18|8,12,13,19 14,15,18,19 7,13,17,18 12,15,17,18|13,14,16,19 9,14,15,19 9,13,14,18 8,12,13,18 11,14,15,19 11,14,15,18
  8,12,13,15|9,11,12,16 13,15,17,18 8,12,14,17 11,14,17,19 9,13,18,19 12,16,18,19 9,12,13,16 9,13,15,18 10,13,17,18|11,12,16,19 7,14,15,16|10,11,12,19 8,12,15,17|9,11,14,18
  10,13,15,16|11,12,14,17 7,13,15,16 11,13,15,18 11,12,14,18 10,16,18,19 11,13,16,17 10,13,15,18`);
const TAUSCH = liste(`6,13,14|13|9,10,10,17 7,12,13|14|9,10,11,16 7,11,13|13|9,9,11,15 6,11,12|13|8,9,10,15 10,12,17|11|8,13,14,15 10,13,15|14|11,12,13,16 7,12,17|14|8,11,13,18 11,14,17|12|10,13,15,16
  8,9,15|12|7,10,13,14 12,15,17|12|11,13,16,16 11,15,16|14|12,13,14,17 9,12,17|12|8,13,13,16 8,9,14|17|7,10,15,16 7,11,14|14|9,9,12,16 8,11,12|17|7,12,13,16 9,13,16|14|10,12,13,17
  6,14,15|13|9,10,11,18 7,10,11|12|8,9,10,13 11,16,17|14|12,13,15,18 10,13,16|15|11,12,14,17 10,11,14|17|9,12,15,16 6,10,16|16|8,8,14,18 8,13,15|14|10,11,12,17 6,10,11|11|8,8,9,13
  9,13,15|15|11,11,13,17 11,12,16|13|10,13,14,15 12,15,16|15|13,14,14,17 11,13,16|12|10,13,14,15 8,13,17|14|9,12,13,18 9,10,14|11|8,11,12,13`);

const summe = (l: readonly number[]) => l.reduce((a, b) => a + b, 0), KG = { einheit: "kg", stellen: 2, stell: "beides" as const, von: 6, bis: 19 };
const WAAGE = (n: string) => `Von ${n} Koffern stand jedes Paar einmal auf der Waage, die Zettel zeigen das Gewicht. Stelle ein, wie schwer jeder Koffer ist.`;
const REGEL = "Jeder Koffer wiegt 6 bis 19 kg. Die Reihenfolge ist egal.";

function erzeuge(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const [ida, [vierter], tom] = pick(rng, TAUSCH), alle = [...ida, vierter].sort((a, b) => a - b), d = tom[0] - alle[0], um = Math.abs(d), [rauf, runter] = d > 0 ? ["schwerer", "leichter"] : ["leichter", "schwerer"];
    const brett: ZahlenBrett = { art: "zahlen", form: "koffer", koffer: { reihen: ["Ida", "Tom"] }, felder: [...ida.map((w, i) => ({ name: `i${i + 1}`, titel: "Ida", einheit: "kg", fest: String(w) })), { name: "i4", titel: "Ida", ...KG }, ...tom.map((_, i) => ({ name: `t${i + 1}`, titel: "Tom", ...KG }))] };
    return knobelAufgabe({
      brett, loesung: { art: "zahlen", texte: [...ida, vierter, ...tom].map(String) }, formeln: true, ablauf: { dauer: 2.6, wann: "geloest" }, regeln: [{ r: "koffer.gleicheZettel" }],
      frage: "Ida und Tom wiegen von ihren vier Koffern jedes Paar. Stelle die Gewichte so ein, dass beide dieselben sechs Zettel bekommen.",
      regelzeile: "Ida und Tom dürfen nicht dieselben vier Gewichte haben. Jeder Koffer wiegt 6 bis 19 kg.",
      tipps: ["Gib Tom zuerst dieselben Koffer wie Ida und mach dann einen schwerer. Was musst du an den anderen ändern?", "Der leichteste und der schwerste Koffer ändern sich in die eine Richtung, die zwei mittleren in die andere. Alle vier ändern sich um gleich viel.", `Bei einer Lösung wiegt Idas vierter Koffer ${vierter} kg.`],
      weg: [
        { titel: "Gleich anfangen", text: "Tom beginnt mit denselben Koffern wie Ida. Seine Zettel bleiben nur gleich, wenn zwei Koffer schwerer und zwei leichter werden, alle um gleich viel." },
        { titel: "Idas Koffer", text: `Ida hat zum Beispiel ${alle.join(", ")}.` },
        { titel: "Toms Koffer", text: `Der leichteste und der schwerste werden um ${um} kg ${rauf}, die zwei mittleren um ${um} kg ${runter}: ${tom.join(", ")}.` },
        { titel: "Die Zettel", text: `Beide bekommen ${paarsummen(tom).join(", ")}.` },
      ],
      ueberraschungen: [{ text: "Idas leichtester und Toms schwerster Koffer wiegen zusammen {1} kg. Idas schwerster und Toms leichtester auch.", werte: [{ m: "koffer.zwei", von: [0, 0], plus: [1, -1] }] }],
    });
  }
  const loesungen = pick(rng, level === 1 ? DREI : VIER), koffer = loesungen[0], zettel = paarsummen(koffer), ganz = summe(zettel), mal = koffer.length - 1, zwei = loesungen.length > 1;
  const brett: ZahlenBrett = { art: "zahlen", form: "koffer", koffer: { zettel }, felder: koffer.map((_, i) => ({ name: `k${i + 1}`, titel: "Koffer", ...KG })) };
  return knobelAufgabe({
    brett, loesung: { art: "zahlen", texte: koffer.map(String) }, formeln: true, ablauf: { dauer: 2.6, wann: "geloest" }, regeln: [{ r: "koffer.zettel" }], frage: WAAGE(level === 1 ? "drei" : "vier"), regelzeile: REGEL,
    tipps: level === 1
      ? ["Wie oft steckt jeder Koffer in allen drei Zetteln zusammen?", "Zähle die drei Zettel zusammen und halbiere. So viel wiegen alle drei Koffer zusammen.", `Der leichteste Koffer wiegt ${koffer[0]} kg.`]
      : ["Welche zwei Koffer gehören zum kleinsten Zettel? Und welche zum größten?", "Der zweitkleinste Zettel gehört zum leichtesten und zum drittleichtesten Koffer. Probiere dann ein Gewicht für den leichtesten.", zwei ? `Bei einer Lösung wiegt der leichteste Koffer ${koffer[0]} kg.` : `Der leichteste Koffer wiegt ${koffer[0]} kg.`],
    weg: level === 1
      ? [
        { titel: "Alle Zettel zusammen", text: "In der Summe steckt jeder Koffer zweimal.", rechnung: [`${zettel.join(" + ")} = ${ganz}`] },
        { titel: "Alle Koffer zusammen", text: "Die Hälfte davon wiegen alle drei Koffer.", rechnung: [`${ganz} : 2 = ${ganz / 2}`] },
        { titel: "Ein Koffer", text: "Zieht man einen Zettel ab, bleibt der dritte Koffer.", rechnung: [...zettel].reverse().map((z) => `${ganz / 2} − ${z} = ${ganz / 2 - z}`) },
      ]
      : [
        { titel: "Von den Rändern her", text: "Der kleinste Zettel gehört zu den zwei leichtesten Koffern, der zweitkleinste zum leichtesten und drittleichtesten. Der größte gehört zu den zwei schwersten." },
        { titel: "Den leichtesten probieren", text: `Mit dem leichtesten Koffer stehen die anderen fest. Sind es zum Beispiel ${koffer[0]} kg, dann ist der zweite so schwer:`, rechnung: [`${zettel[0]} − ${koffer[0]} = ${koffer[1]}`] },
        { titel: "Alle vier", text: `Zu allen sechs Zetteln passen ${koffer.join(", ")}.${zwei ? ` Auch ${loesungen[1].join(", ")} passen.` : ""}` },
      ],
    ueberraschung: zwei ? "Es gibt noch eine zweite Lösung mit anderen Koffern. Dieselben Zettel passen auch zu ihr." : `Alle Zettel zusammen ergeben ${ganz} kg. Das sind genau ${mal}-mal alle Koffer, denn jeder stand ${mal}-mal auf der Waage.`,
  });
}

export const koffer = raetselBlock("knobel-gl-waagen", erzeuge);
