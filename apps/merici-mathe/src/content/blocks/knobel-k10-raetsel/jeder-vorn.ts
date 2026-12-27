// knobel-exp-ueberholt: Jeder mal vorn. Kanäle aus Start und Wachstum bauen, deren Führung zur richtigen Zeit wechselt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { abos, aboText, type Kanal, NAMEN, type RennenBrett, type RennenStand, verlauf, type Wuchs, wuchsText } from "@schule/luecken/src/content/knobel/art-rennen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { reihung } from "./fassungen";
import { auswahlen, reihenfolgen, teilTipp } from "./teil-tipp";

/** Starts, dann Wachstum je Woche („p60“ = +60 %, „30“ = +30), in Stufe 3 dazu der Streifen */
const LISTE = [`80.100.200.500|p10.p60.p80.30 10.120.200.600|p10.p30.50.100 60.80.400.600|p10.p80.20.80 10.80.150.600|p10.p25.p60.20 40.120.400.600|p50.p60.20.50 50.60.80.150|p10.p40.p100.20
  10.20.30.250|p25.p30.p100.40 20.40.60.600|p10.p40.20.150 60.80.500.600|p10.p50.p80.30 100.120.200.600|p50.p80.p100.50 20.40.80.600|p30.p40.30.60 300.400.500.600|p30.p50.p80.150
  80.100.150.500|p30.p80.40.60 60.80.300.600|p20.p30.p50.60 80.100.300.600|p30.p40.p100.50 10.50.300.400|p40.p60.20.40 20.40.80.600|p25.p40.p50.120 80.150.250.600|p40.p60.p100.80
  10.20.50.200|p25.p50.20.60 150.200.300.400|p50.p100.60.100 20.40.120.250|p20.p30.30.150 20.30.400.500|p10.p30.p80.40 100.150.200.400|p10.p20.p80.80 30.80.100.400|p10.p100.50.100
  30.60.80.600|p10.p40.p50.30 80.100.300.400|p40.p50.p100.40 20.30.250.400|p25.p50.p60.80 20.60.200.600|p50.p60.p80.150 10.40.200.300|p50.p60.p80.40 10.120.300.600|p25.p80.p100.100
  80.100.300.600|p30.p80.50.150 60.100.300.500|p10.p20.p30.20 20.40.120.500|p20.p30.60.150 250.300.500.600|p10.p60.p100.30 60.120.150.500|p40.p50.p100.20 80.250.300.600|p25.p50.p60.60
  10.40.120.300|p20.p30.p60.80 30.150.250.500|p25.p80.p100.150 20.50.150.250|p10.p25.p30.80 40.100.150.600|p25.p30.p50.150 80.100.150.400|p10.p80.40.120 30.50.120.500|p10.p40.20.100
  10.30.80.120|p20.p30.50.100 50.200.300.400|p30.p40.80.150 10.20.150.300|p30.p60.p80.40 10.30.120.500|p10.p100.20.50 50.80.120.300|p10.p25.p80.50 10.100.400.600|p20.p30.p80.60
  20.40.50.300|p10.p20.p80.60 20.250.500.600|p10.p40.50.150 120.250.300.600|p40.p50.p60.40 40.50.100.400|p20.p100.60.80 100.120.150.500|p20.p50.p100.60 20.50.80.120|p20.p25.p30.40
  30.40.80.400|p10.p30.p80.60 20.60.250.600|p10.p40.p50.80 40.60.80.600|p10.p25.p50.150 40.80.100.400|p20.p25.p30.50 10.50.120.500|p20.p25.p50.100 30.40.60.120|p20.p25.p40.150
  50.60.80.400|p40.p80.p100.40 50.150.400.500|p30.p100.100.120 10.40.80.120|p30.p80.p100.60 60.200.500.600|p10.p25.p60.60 10.30.120.600|p10.p40.p60.100 80.100.200.400|p10.p20.p100.120
  20.60.80.150|p10.p100.20.30 150.250.400.600|p10.p20.20.60 20.100.300.400|p10.p30.p80.40 60.80.100.200|p25.p30.p60.60 60.80.250.400|p20.p40.40.60 120.250.400.600|p20.p40.40.50
  40.80.150.500|p25.p30.30.150 20.150.400.600|p10.p40.p60.60 10.30.150.200|p10.p40.40.120 20.150.300.400|p50.p60.p80.50 20.50.80.600|p25.p30.p100.120 50.120.400.600|p10.p25.p80.40
  10.60.200.500|p80.p100.120.150 10.20.200.400|p20.p40.p100.20`, `80.200.250.300.400|p10.p40.60.120.150 50.250.300.500.600|p50.p100.50.60.120 10.20.30.40.300|p40.p80.p100.20.120 20.300.400.500.600|p30.p50.p60.40.60 10.60.80.100.120|p60.p80.60.80.100
  10.20.60.80.400|p20.p60.p80.50.100 30.120.150.300.400|p30.p40.p80.20.60 30.60.100.300.500|p30.p80.40.80.120 10.20.30.60.400|p20.p50.p100.20.100 20.60.150.200.500|p20.p30.p60.40.150
  40.60.200.250.300|p80.p100.20.50.150 10.20.50.60.200|p25.p50.p60.20.40 20.30.40.100.600|p10.p30.p40.20.40 50.80.120.200.250|p25.p60.p80.40.100 10.60.100.120.600|p50.p100.20.30.80
  40.80.100.150.600|p10.p30.p40.20.80 10.20.60.80.600|p25.p30.p100.60.80 40.60.80.250.300|p40.p80.p100.50.60 20.40.150.250.600|p20.p30.p80.20.150 50.100.120.500.600|p80.p100.60.80.150
  20.40.50.80.120|p50.p100.80.120.150 30.50.80.250.400|p25.p80.20.60.100 30.100.120.300.400|p10.p100.40.100.150 10.20.40.60.80|p10.p40.20.40.120 10.50.60.100.400|p25.p40.100.120.150
  20.50.80.250.500|p50.p80.40.80.100 20.150.200.300.500|p20.p60.40.100.150 60.100.150.250.400|p80.p100.20.80.100 30.80.150.200.300|p10.p40.20.50.100 40.60.250.400.500|p10.p50.20.60.100
  50.100.120.150.400|p10.p20.p60.50.60 10.80.150.300.600|p30.p80.20.30.100 10.60.150.200.300|p20.p40.p50.80.120 10.40.120.150.250|p10.p80.p100.50.120 50.120.150.200.600|p50.p60.p100.40.150
  40.60.80.250.500|p25.p80.p100.30.150 30.50.200.300.400|p30.p40.30.80.100 40.60.150.200.300|p20.p100.30.80.120 20.30.60.80.100|p20.p40.p80.30.60 30.100.200.250.500|p30.p80.20.30.150
  30.60.250.400.600|p80.p100.20.30.80 30.60.300.400.600|p25.p80.40.50.100 10.40.60.80.120|p10.p20.p100.40.50 30.40.50.250.500|p25.p60.20.80.120 20.80.120.150.300|p25.p40.40.60.100
  10.80.120.250.300|p10.p80.30.80.120 30.120.200.300.500|p30.p40.p60.30.120 20.100.150.200.250|p25.p50.p60.20.50 20.60.80.100.400|p10.p25.p80.80.120 20.50.60.120.400|p60.p80.20.30.50
  10.20.80.300.400|p10.p50.p100.30.100 20.50.60.120.250|p20.p80.p100.60.100 30.60.80.120.500|p10.p20.p50.100.120 40.60.80.150.250|p20.p50.20.60.80 20.40.60.100.250|p10.p30.p50.60.80
  50.80.100.150.600|p60.p80.60.100.150 20.50.80.200.300|p10.p40.50.100.120 30.100.150.200.300|p30.p50.p100.30.100 10.40.250.500.600|p20.p50.20.40.50 50.60.80.120.250|p20.p50.40.80.100
  60.100.120.250.300|p10.p50.p80.120.150 30.50.300.500.600|p25.p40.p50.20.80 20.50.250.300.500|p50.p80.p100.30.120 30.40.60.100.500|p10.p40.p60.20.50 10.150.250.300.600|p10.p100.40.100.120
  20.40.100.150.200|p30.p80.p100.30.60 40.80.100.120.400|p10.p40.p80.80.120 60.100.120.250.600|p25.p60.p80.80.150 10.40.80.120.200|p25.p80.30.50.60 60.250.400.500.600|p25.p50.p60.30.150
  10.20.40.60.600|p10.p25.p100.50.60 30.120.250.300.600|p50.p80.p100.20.60 30.60.80.100.400|p30.p40.p60.50.100 40.50.100.400.500|p50.p80.40.80.120 50.120.150.250.600|p25.p100.20.100.120
  20.150.250.400.500|p25.p30.p100.50.150 20.40.150.400.500|p40.p50.60.100.150 30.80.100.150.500|p20.p50.p80.80.120 10.40.60.100.120|p25.p50.30.80.150 20.30.80.100.120|p30.p60.20.30.60`, `50.120.150.200.600|p10.p80.60.100.150|CCAABBBBBBB 10.60.80.400.500|p10.p30.20.80.100|AAAAACCCCCB 10.30.50.120.200|p10.p60.p80.20.150|BBAAAAACCCC 30.50.200.400.500|p25.p30.p50.50.150|BBBBBBBCAAA
  20.40.60.80.400|p25.p40.p50.40.60|CAAAAABBBBB 30.60.100.250.600|p50.p100.50.120.150|CCCBBBBBAAA 20.40.50.120.600|p50.p60.50.60.150|BCCCCCCCCAA 20.40.100.200.300|p60.p80.30.40.120|ABBBBBBCCCC
  10.50.100.120.300|p40.p60.30.60.80|BBBAAAAAACC 10.40.120.200.250|p40.p50.p60.30.120|BBAAAAAAACC 10.80.100.150.300|p10.p25.p100.80.150|BBBBACCCCCC 40.60.80.120.150|p10.p40.40.80.150|BBBCCCAAAAA
  10.50.60.250.400|p50.p100.20.60.100|BAAABBBCCCC 30.40.50.80.150|p20.p80.p100.100.120|BAABBBBBBBC 10.20.40.80.100|p20.p50.p80.60.100|CBBBCCCCCAA 10.40.120.150.300|p10.p30.p80.100.150|BBCCCCCBAAA
  10.40.60.400.500|p30.p80.100.120.150|CBAACCCCCCC 50.60.80.120.300|p25.p30.p50.60.80|AACCCCABBBB 10.30.40.100.120|p20.p40.p80.100.150|ABBBBACCCCC 50.150.200.250.300|p20.p30.60.120.150|CBBBAACCCCC
  60.100.120.150.200|p30.p50.20.40.80|CBBBBCCAAAA 20.30.40.50.60|p25.p40.p100.20.30|BBAAAABBBBC 30.100.200.250.300|p10.p25.60.120.150|BBBCAACCCCC 50.80.100.400.600|p30.p60.50.60.80|ACBBBBBAAAA
  20.30.40.250.300|p10.p25.p30.20.120|AAABBAAACCC 10.40.100.300.400|p30.p80.50.80.100|BBAAAAABCCC 30.60.80.120.300|p50.p80.40.60.120|ACCCAAAABBB 10.40.60.80.120|p25.p40.30.80.100|CBAAAAACCCC
  30.50.80.100.120|p60.p80.40.80.120|CAAAACCCCBB 10.40.60.100.600|p40.p60.p100.40.100|ACCCCCABBBB 30.40.50.80.120|p80.p100.60.80.150|BAABBCCCCCC 10.40.100.120.150|p10.p30.p40.60.100|CBAAAAAAAAA
  20.60.250.400.600|p20.p80.50.80.150|CCCAABBBBBB 10.50.200.400.500|p10.p60.p100.50.150|BCCCAAAAAAA 20.60.100.120.250|p30.p50.p80.80.120|CCCCCCBAAAA 20.50.150.250.600|p10.p80.50.100.120|CCAAABBBBBB
  10.40.200.250.400|p30.p100.40.100.120|CCBBBAAAAAA 30.120.200.250.500|p20.p50.p60.50.150|BBBBCCCCCAA 50.100.300.500.600|p10.p100.30.40.150|BBBBACCCCCC 10.60.100.400.600|p10.p40.50.80.150|AAAAABBBBBC
  50.80.250.500.600|p60.p80.30.40.100|AABCCCCCCCC 20.50.100.120.300|p50.p100.40.120.150|CCAABBBBBBB 50.100.150.200.600|p10.p40.20.120.150|BACCCCCCCCC 20.40.200.400.500|p10.p50.p100.40.100|AACCBBBBBBB
  60.80.250.300.600|p20.p25.p60.30.60|BBBCCCAAAAA 50.80.100.250.600|p25.p80.30.60.120|AAAABCCCCCC 10.50.60.250.300|p30.p100.20.60.150|ABBBBCCCCCC 10.20.80.150.250|p25.p100.20.60.80|BBBBBCAAAAA
  10.30.80.500.600|p50.p60.20.100.150|CCCCCCCAABB 20.40.150.250.300|p50.p80.20.120.150|BBBBCCAAAAA 10.150.250.300.600|p60.p100.20.120.150|CBBBAAAAAAA 10.40.50.60.150|p25.p100.40.80.100|CCCCACBBBBB
  20.40.60.500.600|p60.p80.20.30.150|ABBBBBAAAAC 10.30.40.80.120|p30.p40.p50.50.120|ACCCCCCCCAB 20.40.50.80.100|p30.p40.40.80.150|CAAAAAAACCB 10.20.40.60.200|p10.p30.p40.40.100|AABBBBBBBAC
  20.50.60.200.500|p25.p40.40.50.80|ABBBBBBBBAC 10.20.60.80.100|p60.p100.20.30.150|ACCCCAABBBB 10.60.80.100.600|p10.p60.60.80.100|ACBBCCCCCCC 20.60.200.250.300|p30.p60.p80.60.120|BBCCBBBBAAA
  60.80.120.150.300|p25.p30.p60.120.150|CCCBBCCAAAA 30.60.80.120.400|p60.p100.50.80.150|BAABBCCCCCC 10.20.30.80.300|p50.p80.20.40.120|ACCCCCAABBB 10.20.60.150.300|p40.p60.50.60.80|CBBBBBBCCAA
  40.50.80.150.600|p50.p60.p80.50.120|ACCCCABBBBB 20.50.60.80.500|p20.p30.p50.80.150|CAAAAAAAACB 40.50.60.200.400|p20.p50.p60.100.150|CAAAAACBBBB 20.30.40.50.300|p30.p50.p100.20.60|BBCCBAAAAAA
  20.100.150.500.600|p20.p25.p60.30.80|BBAAAAABBCC 30.40.50.60.80|p10.p60.p80.80.150|CBBBCCAAAAA 10.20.40.60.400|p40.p60.p80.50.80|BAAAAAABCCC 10.20.200.250.300|p30.p60.p100.30.120|BBCCBBBBAAA
  10.40.60.150.250|p25.p40.p80.120.150|BBCCCBAAAAA 20.40.50.60.100|p20.p50.p60.100.120|BCCCCCBAAAA 20.30.40.60.200|p50.p60.p80.30.60|BBABCCCCCCC 10.30.40.50.500|p25.p60.20.60.150|BBAABBBCCCC
  10.20.100.120.300|p20.p40.p60.100.150|AAABBBBBBAC 20.30.100.150.600|p25.p30.p60.40.80|AABBBBBACCC 10.30.60.100.120|p60.p80.p100.120.150|BCCCCBAAAAA 30.80.120.150.200|p10.p25.p60.100.150|ABCBBBBBBBB`];

/** Wochen als Text: „in Woche 3“, „in den Wochen 0 bis 2 und 5“ */
function wochen(l: number[]): string {
  const bloecke: number[][] = [];
  for (const w of l) if (bloecke.at(-1)?.at(-1) === w - 1) bloecke.at(-1)!.push(w); else bloecke.push([w]);
  return `in ${l.length === 1 ? "Woche" : "den Wochen"} ${reihung(bloecke.flatMap((b) => (b.length > 2 ? [`${b[0]} bis ${b.at(-1)}`] : b.map(String))))}`;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [startText, wuchsListe, roh] = pick(rng, LISTE[level - 1].split(/\s+/)).split("|"), starts = startText.split(".").map(Number), wuchs = wuchsListe.split(".").map((w): Wuchs => (w[0] === "p" ? { prozent: Number(w.slice(1)) } : { plus: Number(w) }));
  // welcher Kanal A, B oder C heißt, ist frei
  const namen = shuffle(rng, ["A", "B", "C"]), streifen = roh?.replace(/[ABC]/g, (z) => namen[NAMEN.indexOf(z)]), n = level === 2 ? 4 : 3, ns = starts.length;
  const brett: RennenBrett = { art: "rennen", kanaele: n, starts, wuchs, ...(streifen ? { streifen } : {}) }, kanal = ([s, w]: number[]): Kanal => ({ start: starts[s], wuchs: wuchs[w] });
  // jede Zusammenstellung einmal; ohne Streifen ist egal, wer welcher Kanal ist
  const alle = auswahlen(ns, n).flatMap((s) => auswahlen(wuchs.length, n).flatMap((w) => reihenfolgen(w).map((r) => s.map((x, i) => [x, r[i]])))).flatMap((l) => {
    const v = verlauf(l.map(kanal));
    if (!streifen) return l.every((_, i) => v.includes(i)) ? [l] : [];
    // auf dem Streifen steht, wie die Kanäle heißen müssen
    const ist: Record<string, number> = {};
    return v.every((i, wo) => { const z = streifen[wo]; if (i < 0 || (ist[z] !== undefined && ist[z] !== i)) return false; ist[z] = i; return true; }) && new Set(Object.values(ist)).size === n ? [["A", "B", "C"].map((z) => l[ist[z]])] : [];
  });
  const eigen = pick(rng, alle), stand = (l: number[][]): RennenStand => ({ art: "rennen", plaetze: l.flatMap(([s, w]) => [s, ns + w]) }), liste = eigen.map(kanal), v = verlauf(liste);
  const { tipp, mehr } = teilTipp(rng, alle, eigen, stand, (l) => l.map(kanal).map((k) => `gehören Start ${k.start} und ${wuchsText(k.wuchs)} zusammen`));
  const wendepunkte = v.flatMap((i, w) => (w === 0 || w === 10 || i !== v[w - 1] ? [w] : [])), zurueck = v.filter((i, w) => i !== v[w - 1]).some((i, w, l) => l.indexOf(i) < w);
  return knobelAufgabe({
    frage: level === 3 ? "Baue drei Kanäle, jeden aus einem Start und einem Wachstum. In jeder Woche soll genau der Kanal vorn liegen, der auf dem Streifen steht." : `Baue ${level === 1 ? "drei" : "vier"} Kanäle, jeden aus einem Start und einem Wachstum. Jeder soll irgendwann allein vorn liegen.`,
    regelzeile: level === 3 ? "Je zwei Karten bleiben übrig." : "Gezählt wird von Woche 0 bis Woche 10. Ein Start und ein Wachstum bleiben übrig.",
    brett, regeln: [{ r: level === 3 ? "rennen.streifen" : "rennen.jeder" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    tipps: [
      level === 3 ? "Wer in Woche 0 vorn liegt, verrät etwas über die Starts. Wer in Woche 10 vorn liegt, verrät etwas über das Wachstum." : "Wer liegt in Woche 0 vorn, und wer in Woche 10? Beides lässt sich fast ohne Rechnen sagen.",
      ["Der Kanal in der Mitte ist der schwierige. Er muss den Ersten überholen, bevor der Letzte beide überholt.", "Suche zuerst den Kanal für den Anfang und den für das Ende. Die zwei dazwischen brauchen Wochen, in denen beide noch nicht oder nicht mehr stark sind.", "Schau auf die Stellen, an denen der Streifen wechselt. Rechne nur diese Wochen aus."][level - 1],
      tipp,
    ], ...mehr,
    weg: [
      { titel: "Start und Wachstum", text: "Ein großer Start hilft am Anfang, ein großer Prozentsatz am Ende. Wer beides hat, liegt immer vorn und verdirbt alles." },
      ...liste.map((k, i) => ({ titel: `Kanal ${NAMEN[i]}`, text: `${k.start} Abos und ${wuchsText(k.wuchs)} je Woche. Er liegt ${wochen(v.flatMap((x, w) => (x === i ? [w] : [])))} vorn.` })),
      { titel: "Wochen, auf die es ankommt", text: "So viele Abos haben die Kanäle dann", rechnung: wendepunkte.map((w) => `Woche ${w}: ${liste.map((k, i) => `${NAMEN[i]} ${aboText(abos(k.start, k.wuchs, w))}`).join(", ")}`) },
    ],
    ueberraschung: ["Am Anfang zählt der Start, am Ende nur noch der Prozentsatz. Auf lange Sicht holt jeder Prozentsatz jedes feste Plus ein.", "Mit +10 % je Woche dauert es gut sieben Wochen, bis sich die Abos verdoppeln. Mit +100 % dauert es eine einzige.", zurueck ? "Ein Kanal war schon vorn, fiel zurück und kam wieder. Das schafft nur, wer in Prozent wächst." : "Zwei Kanäle mit Prozent überholen einander höchstens einmal, zwei mit festem Plus auch. Nur gemischt geht es zweimal."][level - 1],
  });
}

export const expUeberholt = raetselBlock("knobel-exp-ueberholt", erzeuge);
