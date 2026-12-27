// knobel-trig-aussagen: Das Schneckenhaus. Rechtwinklige Dreiecke rund um einen Punkt, jedes mit einem Faktor aus cos oder tan; die Faktoren müssen passen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type DreieckCode, DREIECKE, type Laenge, zielText } from "@schule/luecken/src/content/knobel/art-schneckenhaus";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";

const SORTEN = Object.keys(DREIECKE) as DreieckCode[];
/** je Zeichen: wie oft es die Karte gibt, in der Reihenfolge 30+ 30- 45+ 45- 60+ 60- 90+ 90- 90= */
const liste = (text: string) => text.trim().split(/\s+/);
/** 10 Karten, genau zwei Lösungen, keine aus vier rechten Winkeln, eine davon ohne lauter Gegenstücke */
const KRANZ = liste(`002122111 011121211 011211022 012111211 012121012 012211021 020022121 021121111 022110211 022111012 022120111 022220020 101112121 101202121 101211121 101222101 102012211 110022202 110112202
  110121211 110122120 110122210 110211121 110221111 111012121 111021211 111022012 111022102 111102121 111112021 111112120 111112201 111120211 111121210 111122011 111201121 111210022
  111210211 111211210 111212101 111220111 112011022 112021012 112021102 112021120 112102111 112111201 112111210 112121011 112201201 112211020 112220011 120112120 120121021 120220120
  121011121 121021021 121102111 121111210 121112011 121201111 121210111 122011102 122011111 122011120 122012011 201012211 201121111 201202111 201211102 210102211 210112012 210112111
  210201211 210211111 210211120 210211210 211011022 211011202 211011211 211021012 211102210 211110211 211111201 211112011 211120012 212011102 212012110 212110111 212111011 212211100
  220011022 220012111 221020120 221111011 221111101`);
/** 11 Karten, 2 bis 4 Lösungen; hinten das Ziel: 2 doppelt, h halb, 3 dreimal, d ein Drittel, 4 viermal, v ein Viertel */
const SCHNECKE = liste(`2202102112 0012312112 1102221202 3021111112 1030012222 1220102212 0013311112 1221011122 2120121112 0121321102 2011310122 2201111122 1021102132 2022102112 1320102112 1031202112 020022212h
  101132012h 111210311h 110211131h 101211221h 111201122h 100032122h 112301012h 120020222h 111022121h 201212201h 023101211h 212211011h 120212102h 100012133h 113202110h 0122212103 1121012123
  1113201023 1102202123 0111121223 2211212003 1122201023 0132201113 1112212013 1032102113 1111012133 1121202113 1211111123 1123012013 1112102213 0102213113 221101121d 112102112d 220012121d
  201212111d 211013111d 122001122d 111211220d 110220131d 211211111d 101122121d 101122112d 111012221d 211122011d 202011122d 211201112d 200023112d 1121201214 2200122114 2001122214 1100212224
  2022112104 1311102114 1011222114 1121211114 2211301104 1311101124 1113211014 3101211114 1211101134 2122101114 2021111124 2110112214 130112111v 021112112v 111012131v 212112002v 220011122v
  112301021v 012111032v 220111220v 012013022v 221211011v 011203112v 211013210v 220201211v 210202220v 101322101v 112111022v`);
/** 12 oder 13 Karten, alle in zwei Kränze, eine oder zwei Aufteilungen */
const ZWEI = liste(`002421111 004212111 011143011 011331012 011331120 012431011 013122012 013122120 014410120 020241021 022032021 022220130 023132020 023320021 024011022 031130031 034021030 101134101 101322102
  101322210 103113102 103113210 104213101 110232003 110232111 110420112 111332002 111332110 112023003 112023111 113123002 113123110 114002112 120242011 120430120 122033011 123100122 123100230
  124012120 124200013 124200121 130031022 130031130 131131021 132010023 132010131 133110022 133110130 140041030 142020031 200223201 200411202 200411310 202202310 203302201 210233101 210421210
  211300212 211300320 212024101 212400103 212400211 214003102 214003210 220210113 220210221 221310220 222001113 222001221 223101220 230032012 230220013 230220121 232011013 232011121 301103301
  310013202 310201203 310201311 311113201 311301202 311301310 320023102 320211103 320211211 322002103 322002211 340010014 410202301 430001104`);
const ZIEL: Record<string, Laenge> = { "2": [2, 0], h: [-2, 0], "3": [0, 2], d: [0, -2], "4": [4, 0], v: [-4, 0] };
const NOCHMAL: Record<string, string> = { "2": "viermal", h: "ein Viertel", "3": "neunmal", d: "ein Neuntel", "4": "16-mal", v: "ein Sechzehntel" };
const ZERLEGT: Record<string, string> = { "2": "2 ist zum Beispiel √2 · √2 oder 1 : cos(60°).", h: "1/2 ist zum Beispiel cos(45°) · cos(45°) oder cos(60°).", "3": "3 ist zum Beispiel √3 · √3.", d: "1/3 ist zum Beispiel 1/√3 · 1/√3.", "4": "4 ist zum Beispiel 2 · 2 oder 2 · √2 · √2.", v: "1/4 ist zum Beispiel 1/2 · 1/2 oder 1/2 · cos(45°) · cos(45°)." };
const MAL = ["", "einmal", "zweimal", "dreimal", "viermal", "fünfmal", "sechsmal", "siebenmal", "achtmal"];

/** alle Auswahlen (Anzahl je Sorte) mit 360° und dem gesuchten Faktor */
function auswahlen(da: number[], [zwei, drei]: Laenge): number[][] {
  const out: number[][] = [];
  const weiter = (i: number, grad: number, p: number, q: number, wahl: number[]) => {
    if (grad > 360) return;
    if (i === 9) { if (grad === 360 && p === zwei && q === drei) out.push(wahl); return; }
    const d = DREIECKE[SORTEN[i]];
    for (let n = 0; n <= da[i]; n++) weiter(i + 1, grad + n * d.grad, p + n * d.zwei, q + n * d.drei, [...wahl, n]);
  };
  weiter(0, 0, 0, 0, []);
  return out;
}
const winkel = (wahl: number[]) => { const g = [30, 45, 60, 90].map((w) => [w, wahl.reduce((s, n, i) => s + (DREIECKE[SORTEN[i]].grad === w ? n : 0), 0)]).filter(([, n]) => n).map(([w, n]) => `${MAL[n]}\u00a0${w}°`); return g.length > 1 ? `${g.slice(0, -1).join(", ")} und ${g[g.length - 1]}` : g[0]; };
const winkelSumme = (wahl: number[]) => `${wahl.flatMap((n, i) => Array.from({ length: n }, () => `${DREIECKE[SORTEN[i]].grad}°`)).join(" + ")} = 360°`;
/** „√3/2 · 2 · 1/√3 = 1“, Faktoren 1 weggelassen */
const produkt = (wahl: number[], ziel: string) => `${wahl.flatMap((n, i) => Array.from({ length: SORTEN[i] === "90=" ? 0 : n }, () => DREIECKE[SORTEN[i]].faktor)).join(" · ") || "1"} = ${ziel}`;

function erzeuge(level: Level, rng: Rng): Draft {
  const text = pick(rng, level === 1 ? KRANZ : level === 2 ? SCHNECKE : ZWEI), da = [...text.slice(0, 9)].map(Number), art = text[9] ?? "", ziel = ZIEL[art] ?? ([0, 0] as Laenge), karten = da.flatMap((n, i) => Array<DreieckCode>(n).fill(SORTEN[i]));
  const erste = da.map((_, i) => da.slice(0, i).reduce((a, b) => a + b, 0)), gefunden = auswahlen(da, ziel), rest = (w: number[]) => w.map((n, i) => da[i] - n);
  // zwei Kränze: jede Aufteilung nur einmal
  const alle = level === 3 ? gefunden.filter((w) => w.join() < rest(w).join()) : gefunden, wahl = pick(rng, alle);
  const nummern = (w: number[], ab = w.map(() => 0)) => w.flatMap((n, i) => Array.from({ length: n }, (_, k) => erste[i] + ab[i] + k));
  const stand = (w: number[]) => ({ art: "schneckenhaus" as const, faecher: level === 3 ? [nummern(w), nummern(rest(w), w)] : [nummern(w)] });
  const loesung = { art: "schneckenhaus" as const, faecher: stand(wahl).faecher.map((f) => shuffle(rng, f)) }, ort = level === 3 ? "im einen Kranz" : "im Kranz";
  const drei = tippDrei(alle, wahl, stand, (w) => `Es liegen ${ort} die Winkel ${winkel(w)}.`, (w) => `Bei einer Lösung liegen ${ort} die Winkel ${winkel(w)}.`);
  const benutzt = SORTEN.filter((c, i) => wahl[i] && c !== "90=");
  return knobelAufgabe({
    frage: level === 1 ? "Lege Dreiecke rund um den Punkt, bis sich der Kranz genau schließt." : level === 2 ? `Lege ein Schneckenhaus: Nach genau einer Runde soll die letzte Seite ${zielText(ziel)} sein wie die erste.` : "Lege aus allen Dreiecken zwei Kränze, die sich beide genau schließen.",
    regelzeile: level === 3 ? "Alle Karten müssen liegen." : "Jede Karte darf einmal vorkommen. Es müssen nicht alle liegen.",
    brett: { art: "schneckenhaus", karten, kraenze: level === 3 ? 2 : 1, ...(level === 2 ? { ziel } : {}) }, regeln: [{ r: "schneckenhaus.schliesst" }], loesung, formeln: true, ablauf: { dauer: 3 },
    tipps: [
      level === 1 ? "Welche Dreiecke machen die nächste Seite länger, welche kürzer?" : level === 2 ? "Welches einzelne Dreieck kommt deinem Ziel am nächsten?" : "Welche Karten kommen nur einmal vor? Was muss mit ihnen in denselben Kranz?",
      level === 1 ? "Schreib zu jedem Dreieck, mit welcher Zahl sich die Seite vervielfacht. Welche Zahlen heben sich weg?" : level === 2 ? `Zerlege dein Ziel in Faktoren. ${ZERLEGT[art]}` : "Bau nur einen Kranz sorgfältig. Achte darauf, dass √2 und √3 für sich aufgehen.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Faktoren bestimmen", text: "Jedes Dreieck vervielfacht die Seite mit einer festen Zahl", rechnung: benutzt.map((c) => `${DREIECKE[c].grad}°, ${c.endsWith("+") ? "länger" : "kürzer"}: ${DREIECKE[c].rechnung} = ${DREIECKE[c].faktor}`) },
      { titel: level === 2 ? "Das Ziel" : "Faktoren, die sich wegheben", text: level === 2 ? "Diese Karten ergeben zusammen das Ziel" : level === 3 ? "Für einen Kranz passen zusammen" : "Diese Karten ergeben zusammen 1", rechnung: [produkt(wahl, level === 2 ? ({ "2": "2", h: "1/2", "3": "3", d: "1/3", "4": "4", v: "1/4" })[art]! : "1")] },
      { titel: "Eine ganze Runde", text: wahl[8] ? "Rechte Winkel mit zwei gleichen Seiten ändern die Länge nicht. So kommen 360° zusammen" : "Die Winkel ergeben genau 360°", rechnung: [winkelSumme(wahl)] },
      ...(level === 3 ? [{ titel: "Der andere Kranz", text: "Der Rest passt dann von selbst", rechnung: [produkt(rest(wahl), "1"), winkelSumme(rest(wahl))] }] : []),
    ],
    ueberraschung: level === 1 ? "Die Reihenfolge ist egal. Auch gemischt schließt sich dieser Kranz genau." : level === 2 ? `Noch eine Runde mit denselben Karten, und die Seite ist ${NOCHMAL[art]} so lang wie am Anfang.` : "Wer einen Kranz schließt, hat den anderen geschenkt bekommen. Was übrig bleibt, passt von selbst.",
  });
}
export const schneckenhaus = raetselBlock("knobel-trig-aussagen", erzeuge);
