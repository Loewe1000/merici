// knobel-fl-pick: Nägel fangen. Ein Dreieck auf dem Nagelbrett mit verlangter Größe und verlangter Zahl eingeschlossener Nägel.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { doppelt, naegelVon, type NaegelBrett } from "@schule/luecken/src/content/knobel/art-naegel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { ort, type P, punkte } from "../knobel-k7-raetsel/gitterpunkte";
import { gespiegelt } from "./spiegeln";

/** Graues Dreieck, fester Nagel, die zwei Ecken einer Lösung (die erste steht in Tipp 3), verlangte Zahl der Nägel innen (Stufe 2: die größte mögliche) */
const RAETSEL: Record<Level, string> = {
  1: `1117418331458 0105356100025 1521458625275 0541456624625 1353579452565 0106439726849 134146a252655 032753a202204 065155a050747 1015459413257 1015419545624 061036a052948
    1141459232502 121752a353777 1116519726849 1442476212255 1630467212256 0714478424422 1145518242463 0144517727444 1117418020336 1016418020534 1246528642463 1753579451556
    010647a555616 0530456717236 1551559313214 0521459150546 1731477313404 010647a202204`,
  2: `1140469442568 1216468423255 0207466204759 043744a041a25 0316438221235 0620518413269 0107336412268 155056a33155b 0151558110239 0545506604739 014247a736949 1350556503729
    105056972573b 044754a221337 1140459312247 0432379514267 0006348133758 173157851337b 071043942246b 1641469514267 101541a322347 121745a524367 010743720024b 111741a153958
    1541476715538 0512457514165 1724577615175 013741651381b 013037762237a 1317466201035`,
  3: `022034a707254 103453a505234 1532446402723 051746a636443 113053a460643 041746a000224 1655577531353 1634478343473 1723376121253 033244a131433 0220336323273 002341a000224
    0425429252563 022634a060643 132033a545632 1241438121432 1527446705753 0317246103733 0231336101232 021722a101234 0231337010322 1725569626343 015052a101234 124654a101234
    0715466705753 1544467717352 1140426606242 134244a343612`,
};

/** So misst man das graue Dreieck: mit Grundseite und Höhe oder mit einem Rechteck außen herum */
function messen(d: readonly P[]): { text: string; rechnung: string[] } {
  const A = doppelt(d) / 2;
  for (let i = 0; i < 3; i++) for (const e of [0, 1] as const) {
    const a = d[i], b = d[(i + 1) % 3], c = d[(i + 2) % 3];
    if (a[e] === b[e]) { const g = Math.abs(a[1 - e] - b[1 - e]), h = Math.abs(c[e] - a[e]); return { text: `Das graue Dreieck hat die Grundseite ${g} und die Höhe ${h}. Das sind ${fmt(A)} Kästchen.`, rechnung: [`${g} · ${h} : 2 = ${fmt(A)}`] }; }
  }
  const x = d.map((p) => p[0]), y = d.map((p) => p[1]), b = Math.max(...x) - Math.min(...x), h = Math.max(...y) - Math.min(...y);
  return { text: `Um das graue Dreieck passt ein Rechteck aus ${b} mal ${h} Kästchen. Was außen übersteht, sind zusammen ${fmt(b * h - A)} Kästchen.`, rechnung: [`${b * h} − ${fmt(b * h - A)} = ${fmt(A)}`] };
}

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, RAETSEL[level].split(/\s+/)), [g1, g2, g3, fest, a, b] = punkte(eintrag.slice(0, 12)).map(gespiegelt(rng)), soll = parseInt(eintrag[12], 36), grau = [g1, g2, g3], mal = level === 3 ? 2 : 1, A = (mal * doppelt(grau)) / 2;
  const brett: NaegelBrett = { art: "naegel", xMax: 10, yMax: 7, grau, fest, mal }, g = naegelVon(brett, grau), innenGrau = g.innen.length, randGrau = g.rand.length, randDein = naegelVon(brett, [a, b, fest]).rand.length, innen = { m: "naegel.innen" };
  return knobelAufgabe({
    frage: [`Spanne am Nagel mit dem Ring ein Dreieck, das genauso groß ist wie das graue. Es soll aber genau ${soll} Nägel einschließen.`, "Spanne am Nagel mit dem Ring ein Dreieck, das genauso groß ist wie das graue. Schließe dabei so viele Nägel ein, wie du kannst.", `Spanne am Nagel mit dem Ring ein Dreieck, das doppelt so groß ist wie das graue. Es soll aber genauso viele Nägel einschließen, nämlich ${soll}.`][level - 1],
    regelzeile: "Nägel unter dem Band zählen nicht.", brett, loesung: { art: "naegel", ecken: [a, b] }, formeln: true, ablauf: { dauer: 2.4, wann: "geloest" },
    anzeige: level === 2 ? [{ name: "Innen", wert: innen }, { name: "Beim Prüfen", wert: innen, erst: "geprueft", bisher: "gross" }] : [{ name: "Innen", wert: innen, ziel: soll }],
    regeln: [{ r: "naegel.groesse" }, level === 2 ? { r: "bestes", wert: innen, ziel: soll, richtung: "gross", satz: "Dein Dreieck schließt {ist} {Nagel|Nägel} ein. Es geht noch mehr." } : { r: "soll", wert: innen, ziel: soll, satz: "Die Größe stimmt. Dein Dreieck schließt {ist} {Nagel|Nägel} ein, gesucht sind {soll}." }],
    tipps: [
      ["Achte erst nur auf die Größe. Welche Grundseite und welche Höhe hat das graue Dreieck?", "Vergleiche zwei gleich große Dreiecke. Wo liegen die Nägel, die nicht mitzählen?", "Doppelt so groß bringt fast immer mehr Nägel. Wo könnten die überzähligen verschwinden?"][level - 1],
      ["Halte zwei Ecken fest und schiebe die dritte parallel zur Seite gegenüber. Was bleibt gleich, was ändert sich?", "Jeder Nagel unter dem Band fehlt innen. Lege die Seiten so schräg, dass sie zwischen den Nägeln durchlaufen.", "Verstecke Nägel unter dem Band. Auf welchen Geraden liegen viele Nägel dicht hintereinander?"][level - 1],
      `Bei einer ${level === 2 ? "der besten Lösungen" : "Lösung"} sitzt eine Ecke bei ${ort(a)}.`,
    ],
    weg: [
      { titel: "Grau ausmessen", ...messen(grau) },
      { titel: "Erst die Größe", text: `Am Ring ein Dreieck mit ${fmt(A)} Kästchen spannen. Schiebt man dann eine Ecke parallel zur Seite gegenüber, bleibt die Größe gleich, und die Zahl der Nägel innen ändert sich.` },
      { titel: "Dann die Nägel", text: level === 3 ? "Lange, flache Dreiecke haben viele Nägel unter dem Band und wenige innen." : level === 2 ? "Am meisten stecken innen, wenn das Band außer den Ecken fast keinen Nagel trifft." : `Mehr Nägel unter dem Band heißt weniger innen. So schiebt man weiter, bis ${soll} leuchten.` },
      { titel: "Eine Lösung", text: `Mit den Ecken ${ort(a)}, ${ort(b)} und ${ort(fest)} sind es ${fmt(A)} Kästchen und innen ${soll} Nägel.` },
    ],
    ueberraschung: [`Das graue Band berührt ${randGrau} Nägel, deins ${randDein}. Zwei ${randDein < randGrau ? "weniger" : "mehr"} am Rand sind immer einer ${randDein < randGrau ? "mehr" : "weniger"} innen.`, `Im grauen Dreieck ${innenGrau === 1 ? "steckt 1 Nagel" : `stecken ${innenGrau} Nägel`}, in deinem ${soll}, bei gleicher Größe.`, `Doppelt so groß und genauso viele Nägel: Dafür berührt dein Band ${randDein} Nägel, das graue nur ${randGrau}.`][level - 1],
  });
}

export const naegelFangen = raetselBlock("knobel-fl-pick", erzeuge);
