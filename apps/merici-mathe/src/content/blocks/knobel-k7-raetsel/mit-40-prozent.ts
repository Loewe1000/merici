// knobel-proz-zeitung: Mit 40 % gewinnen. Ein Feld mit Pizza und Nudeln so in Bezirke teilen, dass die Minderheit die meisten Bezirke gewinnt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { gewinnt, ordne, type BezirkeBrett } from "@schule/luecken/src/content/knobel/art-bezirke";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** Feld (R = Pizza, b = Nudeln) und Bezirke einer Lösung, beide zeilenweise mit 5 Spalten */
const FELDER: Record<Level, string> = {
  1: "bRbRRbRRbbbRbbb:ABBCCADBCEADDEE bRRbRRbbRbbbRbb:AABCCADBCEDDBEE bRRRRbbRbbbbbbR:ABCCDABBCDAEEED bbRbRbRRbRbbbbR:ABCCCABBDDAEEED bbbbRbbRRbRRbbR:ABBBCAADDCEEEDC bbbRRbbbbRbRbRR:ABCCCABBDDAEEED RRRbRRbRbbbbbbb:ABCCCABBDDAEEED bbRRRbbRbRbRbbb:ABBBCADDCCADEEE RbRbbRRbbRbbbRb:ABBCCABDCEADDEE bbRbbbbbbRRRRRb:AABCCDABCEDDBEE RbbRbRbRRRbbbbb:ABCDDABCCDABEEE RRbRRbRbRbbbbbb:AABBBACCCDEEEDD bbbRbbRRbbbRbRR:ABCCDABCDDABEEE RbbRbbRRbbbbRRb:AABCDEABCDEEBCD RbbRbbbRbbRbbRR:ABCCDABCDDABEEE RbbbbbbRbbRRbRR:ABBCCABDECADDEE bbbRRbRbRbRbbRb:AABCCADBECDDBEE RbRbRbRbbRbbbbR:AABBBCADDECCDEE bbRbbbbRbRRRbRb:ABBCCAABCDEEEDD bbbRbbRbRbbbRRR:ABBCCADBCEADDEE RbRRbRbbbRRbbbb:AAABBCCDEBCDDEE bbbbbbbRRbbRRRR:AABBBACCCDEEEDD RRbbbbbbbRbRbRR:AAABCDDBBCDEEEC RbRbRbbRRRbbbbb:AAABCDDBBCDEEEC bRbbbRbRRbbbRRb:AABCCADBBCDDEEE bbRbbRbbbbbRRRR:AABCCDABCEDDBEE bRbbbbbRRRbRRbb:ABCCCABBDDAEEED RbRRbRbbbbRbRbb:ABBBCAADDCEEEDC bRRbbbRbbbRbbRR:AAABBCCDEBCDDEE bRRbbRbbbbRbRbR:ABBBCADDCCADEEE",
  2: "bRRRbbRbbRRbbRbbbbbbbbRRR:AAAAABCCCCBBDCDBBDDDEEEEE bRbbRbRbbbRRbbbRRRbRbbRbb:ABBBBABCCCAACCDADDDDEEEEE bRRRRRRbbbbbbbbbbRRRRbbbb:AAAABCCABBCDDBBCDEEECDDEE bRRbRRbbRbbRbbbbbRbRbRbbR:AAAABCCDABCEDDBCEEDBCEEDB bRbbRbRbRRbbbbbRRbbbRbbRR:AAAABCCABBCDDBBCCDDDEEEEE bRRbbRRbbRbbbRbbbbRRbRbRb:ABBBBABCCDAACDDACCEDEEEED bbRRRbbbRbRbbRbbRbRRbbbRb:AAAABCCCABDCCBBDDDDBEEEEE RbbbbRRRbbbbbbRRbRbRbbbRR:AAAAABBCCCBDDDCBDEDCBEEEE bbbbbRbbRRRbbbRbbRRRbRbRb:AAABBCDAABCDDDBCDEEBCCEEE bbbbbRRbRRRRbbbRbRbbbbbRR:AAABBCDABECDABECDDBECCDEE bbbRbRRRbRRbbbRbbbbbRbbRR:AAABBCCAABCCDBBCDDDDEEEEE RRbbbRbRbbbRbbbbRRbRbbRbR:AAABBCDAABCDDBBCDDEECCEEE bbRbbbbRbRbbRRRbRbbbRbbRR:AAABCDDABCDDABCDEBBCEEEEC RRbRbRbbbbRbRRbbbbbRbRbRb:AAABBCDABBCDAEBCDDEECCDEE RbbRbbRbbbbRRRbRbbRbbbRRb:AAABCADBBCADBBCDDDECEEEEC bRbRbbRbbRbbRbRbRbRR:ABBBBACCDBAACDDACCDD bbbRRRbbRbbRbbRRRbbR:AAABBCCABBCCABDCDDDD RRRbbbbRbRbbRRbbRbbR:AAAABCCDABCCDBBCDDDB bRbRRRbbbRbbbRRRbbRb:AABBBACCBBACCDDACDDD bRRbbRRbRbbRRbbbbbRR:AAABBCCAABCCDBBCDDDD RbbbbRbRRRRbbbRbRbRb:ABBBBABCCCAACCDADDDD RbRbRRbbRbbbRRbRbbRb:AABBBACCBBACDDDACCDD bbRRRbRbRbbRRRbbRbbb:AAAAABBBBCDDDBCDDCCC bRbRbRbbRbbRRbbRbRRb:AAAABCDDABCCDBBCCDDB RRbRbbbRRbRRbRbbbbbR:AAAAABBBCCBBDCCDDDDC bRRbbbbbbRRRbRRRbRbb:AAABBACBBDACBDDCCCDD bbRRbRRbbRRbbbRbbbRR:ABBBBAACDBAACDDCCCDD RRbbbRbbRbbRbRRbRbbR:AAAABCDDABCCDBBCCDDB bRbbRbRRRRbbbbbRRbbR:AAABBCCAABCDDDBCCDDB RbRRbRRbbbbbbRRbRRbb:AAAAABBCCCBCCDDBBDDD",
  3: "RbRbbRbRRbbbRRbRbbbRbbbbb:AABBBACBBDACDDDACCCDEEEEE bbbRbbRbRbRbRRRbbbRbbbbbR:AAABBACABBCCCDBCEDDDEEEED RbRbbbbRRbRbbbbbbbRRRbbRb:ABBCCADBBCADBCCADDEEADEEE RbRbbbRbbRRbbbbbRbRRbbbbR:AAABCADBBCADBBCEDDDCEEEEC RbbRRbRbbbbbbbbRRRbbRbbRb:AAAAABBCCCBCCDDBBEDDEEEED bRbRbRbbbbbbRbbbbRbbbRRRR:AAAABACCBBCCDBBCEDDDEEEED RbbbbRbbRbbRRRRbRbbbbbbRb:ABBBBACCCBACCDDAAEEDEEEDD bRRbbRbRRbbbRbbbbRRRbbbbb:AAABBACCCBACCBBDDEEEDDDEE RbbRRbbbRbbbRRRbRbbbbRbbb:AAAABCCDABCDDBBCDEBECDEEE RRRRbRbbbbbbRbbRbbRbRbbbb:ABBBBACCCBAAACCDDDDEDEEEE RRbRbbRbRbbbbRbbbRRbbbbbR:AAAAABCCCCBBBCDBEDDDEEEED RbRbbbbRbbbRbbRbRbRRbRbbb:AAABBCCABBCDABECDDEECDDEE bbbRRbRRbbbbRbbRRRRbbbbbb:AAABBACDBEACDBECCDBECDDEE bbRbbRbRRbRbbbbbbbRbbbRRR:AAABBACDDBACDBBCCDDECEEEE RbRbbRbRbRbRbRbRbbRbbbbbb:AAAABCCABBCCDBECDDBEDDEEE bRRbbRbbbRRbRbbbRbRbRRRRb:ABBBBACCCBAAACCDDDEEDDEEE RRRRbRRbRRbRRbbRbbbbbbbbR:ABBBBACBDDACCCDAACEDEEEED bRbbRRbbbbRRbbbRbbbRRRRRR:AAABCADBBCADBBCDDEECDEEEC bbbRRbRbbRRbRRRRRbbbRbbbR:ABCCCABCDCABBDDABEEDAEEED bRbbbRRRRbRRbRbRbRbRbbbbR:AAABBABBBCADDCCDDDECEEEEC RRbRbRbRbbbRRRbRbbbRbRbbR:AAAAABCCCDBCCDDBEEEDBBEED RRbbRRbbRRbRbRRRbbRbbbRbb:AAABBCCAABCCDEBCDDEBDDEEE bbbbRRRbRbbRRRbbbRRbRRbbR:AAAABCCABBCCDBBCDDDDEEEEE RRRbbbbRRRbbRRbRbbRbRbbRb:AAAAABCCCCBBDDCEBBDDEEEED bRbRRRbRbRbbRbbRbbRbRbRRb:ABBCCADBBCADBCCADDEEADEEE RbbRbRRbRRRbbbbRRRbbRbbbR:AAAABABBBBCDDDDCEEEDCCCEE bRRbRbbbbRRbRRRbRRbbbRRbb:AAAAABBBBCDBECCDDECCDDEEE RRbbRRRRbRbbbbbbRbRRbbRbR:AAAAABBBBCDDBCCDEECCDDEEE RRbRRbbbbRbRbbRRRbRbbbbRR:AAAABCCCABCDCBBDDDEBDEEEE RbbRbbbRRRRbRbRbRbRbbbbRR:ABCCCABBBCAABDCEAEDDEEEDD",
};

function erzeuge(level: Level, rng: Rng): Draft {
  const [feld, muster] = pick(rng, FELDER[level].split(" ")).split(":"), groesse = level === 1 ? 3 : 5, anzahl = feld.length / groesse;
  const gebiet = ordne([...muster].map((c) => c.charCodeAt(0) - 64)), felder = Array.from({ length: anzahl }, (_, k) => gebiet.flatMap((g, i) => (g === k + 1 ? [i] : [])));
  const grund: BezirkeBrett = { art: "bezirke", spalten: 5, zeilen: feld.length / 5, feld, groesse, siege: 0 }, siegt = felder.filter((f) => gewinnt(grund, f)), pizza = (f: number[]) => f.filter((i) => feld[i] === "R").length;
  const siege = siegt.length, rot = [...feld].filter((z) => z === "R").length, noetig = Math.ceil((groesse + 1) / 2), prozent = (a: number, b: number) => Math.round((100 * a) / b);
  const nudeln = felder.find((f) => pizza(f) === 0), tipp = level === 3 ? nudeln! : siegt[Math.floor(siege / 2)];
  const uebrig = rot - siege * noetig;
  return knobelAufgabe({
    frage: `Nur ${prozent(rot, feld.length)} % wollen Pizza. Teile das Feld in ${anzahl} Bezirke zu je ${groesse} Feldern, sodass Pizza in ${prozent(siege, anzahl)} % der Bezirke gewinnt.`,
    regelzeile: "Jeder Bezirk hängt zusammen. Es gewinnt, was dort öfter vorkommt.",
    brett: { ...grund, siege, tipp }, formeln: true, ablauf: { dauer: 2.4 }, loesung: { art: "bezirke", gebiet }, regeln: [{ r: "bezirke.siege" }],
    tipps: [
      level === 1 ? "Wie viele Bezirke sind 60 % von 5?" : level === 2 ? "Wie viele Pizzastücke braucht ein Bezirk mindestens zum Gewinnen?" : "Zähle, wie viele Pizzastücke für die Siege nötig sind.",
      level === 1 ? "In einem Bezirk reichen 2 Pizzastücke. Ein drittes wäre verschenkt." : level === 2 ? "Sammle zuerst Bezirke, in denen Pizza verliert. Sie brauchen viele Nudeln." : "Verlorene Bezirke bestehen nur aus Nudeln. Suche dafür zuerst Platz.",
      level === 3 ? "Der gepunktete Bezirk aus lauter Nudeln gehört zu einer Lösung." : "Der gepunktete Bezirk gehört zu einer Lösung.",
    ],
    weg: [
      { titel: "Siege zählen", text: `${prozent(siege, anzahl)} % von ${anzahl} Bezirken sind ${siege}. Zum Gewinnen reichen ${noetig} von ${groesse} Feldern.` },
      { titel: "Pizza einteilen", text: `Für ${siege} Siege braucht Pizza mindestens so viele Stücke:`, rechnung: [`${siege} · ${noetig} = ${siege * noetig}`] },
      { titel: "Nichts verschenken", text: `Es gibt ${rot} Pizzastücke. ${uebrig === 0 ? "Alle werden für die Siege gebraucht, die verlorenen Bezirke bestehen also nur aus Nudeln." : `Höchstens ${uebrig === 1 ? "eins darf" : `${uebrig} dürfen`} übrig sein.`} In dieser Lösung liegen in den Bezirken ${felder.map(pizza).join(", ")} Pizzastücke.` },
    ],
    ueberraschung: level === 3 ? "Schon ein Pizzastück weniger, und es ginge nicht mehr." : `Nudeln haben ${100 - prozent(rot, feld.length)} % der Felder und verlieren trotzdem.`,
  });
}

export const mitVierzigProzent = raetselBlock("knobel-proz-zeitung", erzeuge);
