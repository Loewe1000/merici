// knobel-stichprobe-reicht: Die zittrige Waage. Jede Wägung darf alle Gegenstände zugleich messen. Liegen je zwei gleich oft auf gleichen und auf
// verschiedenen Seiten, heben sie sich beim Mitteln weg.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { DING, formelText, grenzeText, ROEMISCH, schaetzungen, type Seite, sigmaText, zeileVon, type ZitterwaageBrett } from "@schule/luecken/src/content/knobel/art-zitterwaage";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// Je Wägung alle Gegenstände: l links, r rechts, o weg, große Buchstaben sind vorgegeben. Stufe 1 am Ende: < jedes genauer als 1 g, = höchstens 0,87 g.
// Der Generator vertauscht Gegenstände, Wägungen und Seiten.
const LISTE = [
  eintraege(`OLLrrlrlr< lLrrrrRLO< LLLrrlrlo< rrrOLRrll= OLRrrRrll< LLLrlOrrl= rrrROLrlr< rRlrlrORR< rrrrloLLR= rrlLRLOrr< rrlLOLrlL= LRORrrrrl< rrRrllORL< OrrrrlLRO= rrlRLROrr= rrrorlRLL= rrlRRRrlo< rrlrllLOL=
    rrrrolLRL= RrlrllLOL< rrrOLRrll< RRLrrrrlo= RRLrrrrlo< rrrLROrrl< rrlrloLLL= rrrLLRrlo< rrlrloLLL< rrrrlrROL< rrrrlrLOR< OLLrrlrlr=`),
  eintraege(`rrrrLrRRllrR rrRRrllRrlrL LrrrrrLrLRrl rrrRlLRRlrlr RrLLrrLrlrrr RrRrrlLrRrlr LrrLrlRrLrrr RrrLrrrlRrRl LrRrrLrrRrlr rLRrrrrRllrR LrrLlRrrrlrL rRrrLrRrlrlL rrrrlRlLrrLL rrRRLrrrlLrr rrLrRrRlLrlr
    LrrRrRrrlrLr rrrRrlRLrlRr rLrrrrlrRRRl LRrrrrLRlrrl rRrrrlRlRLrr rrRrLrlrRllR rLRLRrrrrrrl rrrRrlrLLrLr rrrrrLLRrlRl rrrrlrRRlLRr rrrRrlrLRrlL rrRRRLrlrrll LrRrrRrrllRl rrrrRlRLrLrr rrRrrllRRrLr`),
  eintraege(`rRrrlRlRrLlrrRll LrrrlLRLlrLlrrrl rRRLrllLrrLrrlrr RLrrrRRlrrlrrlLl LrrRLRllrrrlrRlr LrrrrrrlRrlRLRll rrLrLrrrlRlllLLr rrLrRrrlrlLllrLL rrrrLrrlrrlLLrLR RrrrrllrRRllRlRl RrrrRrlLrllRrLrl rRrLrRlrrlLlrlrR
    rrrrrLRlLRrlrrLl rrrLrllLrlRRllRl LLrrrrrrRLrLrllr rrrLrlRrlrRrllRL rRrrLrRllLrRrlrl RrrRrLLrrrlllrLr rrrRrlRLRrllrllR rLrlrrLLRLlrrrrr rLrrRrrlrrlRlRRr rrLRrRrlrlLllRll rrrLRrlrLrRrlRll rrLrlrrRllLrrLRr
    RRrrRRllrlrlrllR rRrrrLrlrRlLrllR rLrrrrrLrlllLLRl rrrLLRLlrrlRrlll rrrrrrlLrLLRlRlr LLLrRrlrrlrrLrrr`),
];
const SEITE: Record<string, Seite> = { l: 1, r: -1, o: 0 };

function erzeuge(level: Level, rng: Rng): Draft {
  const n = level === 3 ? 4 : 3, m = level === 1 ? 3 : 4, s = pick(rng, LISTE[level - 1]), knapp = s.endsWith("="), spalten = shuffle(rng, [0, 1, 2, 3].slice(0, n)), reihen = shuffle(rng, [0, 1, 2, 3].slice(0, m)), um = spalten.map(() => coin(rng)), kipp = reihen.map(() => coin(rng));
  const feld = reihen.flatMap((w, i) => spalten.map((g, j) => { const c = s[w * n + g], x = SEITE[c.toLowerCase()]; return { fest: c < "a", x: (x && um[j] !== kipp[i] ? -x : x) as Seite }; })), lage = feld.map((f) => f.x);
  const brett: ZitterwaageBrett = { art: "zitterwaage", gegenstaende: n, waegungen: m, fest: feld.flatMap((f, k) => (f.fest ? [[Math.floor(k / n), k % n, f.x] as [number, number, Seite]] : [])), grenze: level > 1 ? [1, 4] : knapp ? [3, 4] : [1, 1], ...(level === 1 && !knapp ? { echt: true as const } : {}) };
  const seite = (w: number, x: Seite) => zeileVon(brett, lage, w).flatMap((y, g) => (y === x ? [DING[g]] : [])).join(", ") || "nichts", legen = (w: number) => `links ${seite(w, 1)} und rechts ${seite(w, -1)}`;
  // Tipp 3 nennt die Wägung, in der am meisten offen ist
  const offen = (w: number) => feld.slice(w * n, w * n + n).filter((f) => !f.fest).length, tippW = reihen.reduce((a, _, w) => (offen(w) > offen(a) ? w : a), 0), formeln = schaetzungen(brett, lage).map((x) => x!);
  return knobelAufgabe({
    frage: level === 1 ? `Du darfst dreimal wiegen, und die Waage zittert. Lege so auf, dass du jedes der drei Gewichte ${knapp ? "auf höchstens 0,87 g genau kennst" : "genauer kennst, als wenn du jeden Gegenstand einzeln wiegst"}.`
      : `Du darfst viermal wiegen, und die Waage zittert. Lege so auf, dass du alle ${n === 3 ? "drei" : "vier"} Gewichte auf 0,5 g genau kennst.`,
    regelzeile: level === 1 ? "Liegt A links und B rechts, zeigt die Waage A\u00a0−\u00a0B, jedes Mal mit Standardabweichung 1 g." : "A links, B rechts: Anzeige A\u00a0−\u00a0B mit Standardabweichung 1 g. Erlaubt sind noch 0,5 g.",
    brett, regeln: [{ r: "zitterwaage.genau" }], loesung: { art: "zitterwaage", lage }, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      ["Eine Wägung darf mehr als einen Gegenstand benutzen. Was erfährst du aus der Summe und der Differenz von zwei Gewichten zusammen?", "Nutze jede Wägung für alle Gegenstände zugleich. Leere Plätze verschenken Information.", "Jeder Gegenstand muss bei jeder Wägung auf der Waage liegen, links oder rechts."][level - 1],
      ["Das Mittel aus zwei Anzeigen ist auf 0,71 g genau. Lass jedes Gewicht in vielen Wägungen stecken und die anderen sich wegheben.",
        "Je zwei Gegenstände sollen gleich oft auf derselben und auf verschiedenen Seiten liegen. Dann heben sie sich beim Mitteln weg.", "Je zwei Gegenstände liegen in zwei Wägungen auf derselben Seite und in zwei auf verschiedenen. Das gilt für jedes Paar."][level - 1],
      `Bei einer Lösung liegt in Wägung ${ROEMISCH[tippW]} ${legen(tippW)}.`,
    ],
    weg: [
      { titel: "Auflegen", text: "Eine Lösung ist:", rechnung: reihen.map((_, w) => `${ROEMISCH[w]}: ${legen(w)}`) },
      { titel: "Ausrechnen", text: `Mit den Anzeigen ${ROEMISCH.slice(0, m).join(", ")} gilt dann:`, rechnung: formeln.map((f, g) => `$${DING[g]} = ${formelText(f).replace(/[IV]+/g, (r) => `\\text{${r}}`).replace(/−/g, "-").replace(/·/g, "\\cdot")}$`) },
      { titel: "Genauigkeit", text: "Die Varianzen der Anzeigen addieren sich, Faktoren und Teiler gehen quadratisch ein. Die Standardabweichungen sind:", rechnung: formeln.map((f, g) => `${DING[g]}: ${sigmaText(f.varianz)} g`) },
      { titel: "Vergleich", text: `Gesucht ${level === 1 && !knapp ? "ist" : "sind"} überall ${grenzeText(brett)}. Das ist erfüllt.` },
    ],
    ueberraschung: ["Drei Wägungen, drei Gewichte, und trotzdem ist jedes genauer als beim Einzelnwiegen.", "Für dieselbe Genauigkeit bräuchtest du beim Einzelnwiegen zwölf Wägungen statt vier.", "Beim Einzelnwiegen wären es 16 Wägungen statt vier. So plant man auch Messungen, bei denen jede einzelne teuer ist."][level - 1],
  });
}
export const zittrigeWaage = raetselBlock("knobel-stichprobe-reicht", erzeuge);
