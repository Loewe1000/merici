// knobel-lgs-sonderfall: Geheime Preise. Kassenbons aussuchen, aus denen der Preis für ein Eis folgt, in Stufe 3 aber kein anderer.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { bestimmt, bonName, bonSumme, type BonsBrett, euro } from "@schule/luecken/src/content/knobel/art-bons";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke, reihe } from "../knobel-k5-raetsel/suche";
import { tippDrei } from "./tippdrei";

/** Preise in Cent (Eis, Waffel, Saft, in Stufe 2 und 3 auch Keks), dann je Bon die Anzahlen, zuletzt die Bons der Musterlösung */
const LISTEN = [`130 80 60 022 102 043 311 124 413 423 AD | 150 70 70 232 222 440 023 314 413 044 BG | 180 60 60 113 224 021 031 242 104 143 CE | 140 150 150 024 432
  202 044 410 412 331 AF | 130 80 80 330 403 133 422 032 341 331 CD | 200 160 90 132 211 302 231 322 323 012 BE | 200 120 80 144 122 223 230 412 241 231
  AB | 180 130 120 340 014 304 233 412 331 422 DG | 180 140 130 011 224 333 402 330 143 231 AC | 180 110 80 014 013 121 212 324 411 301 DE | 140 120 80
  104 120 012 013 141 411 322 FG | 160 140 60 432 120 211 022 013 242 402 CD | 120 140 80 222 311 321 314 213 141 031 AB | 140 60 90 341 313 222 142 201
  130 221 DG | 180 120 110 141 224 214 022 140 233 101 DF | 140 160 140 203 124 111 234 123 032 144 CG | 140 60 60 042 110 122 234 041 223 411 CG | 130
  80 70 422 202 133 321 134 114 024 AC | 140 160 130 012 333 411 243 101 421 242 BC | 160 130 110 233 402 034 120 212 322 014 AF | 120 160 130 431 332
  311 043 210 124 322 CG | 200 160 110 024 103 141 242 212 333 413 AE | 110 80 160 324 203 420 112 313 232 142 AD | 200 80 110 221 322 243 413 142 240
  431 AE | 180 90 150 133 113 134 422 130 141 032 AD | 190 80 60 211 224 220 212 243 231 214 BD | 120 90 120 142 122 404 120 333 012 243 BE | 150 110
  150 403 413 034 122 310 044 221 DF | 180 80 110 201 123 011 242 021 233 240 CF | 180 160 140 214 044 420 023 432 201 111 BG`, `150 120 150 150 0311 1220 1012 1121 2200 2101 3201 ABG | 130 120 130 130 2020 3103 3120 0302 2211 1131 2110 CDE | 180 130 160 120 1132 0232 2031 2032
  1202 3130 3210 ACE | 170 90 150 110 1221 2112 0120 2101 0103 1123 3210 ACD | 110 60 120 140 2011 2120 1131 2220 3103 1211 0101 ABC | 160 60 150 70
  1131 1110 3103 2113 1033 1122 3130 ADF | 120 60 160 80 3120 2110 2203 0031 0112 1132 3202 DFG | 160 150 70 130 0301 2012 1121 0133 1210 1211 2131 ACF
  | 190 150 90 90 1302 3022 0313 2230 2013 2120 1132 ABC | 140 110 120 160 3103 1230 3121 1112 2201 0012 1220 ACD | 120 80 70 130 0132 3001 2202 1031
  0111 1120 1311 ACD | 180 70 140 150 1022 1330 1312 2203 2230 3130 1301 ACG | 170 90 130 160 0031 3201 2121 2211 1330 0111 1103 ACD | 160 150 140 160
  2032 1102 0122 1202 3220 1230 0212 ACG | 190 120 140 120 2012 0112 2221 1230 2121 3030 2301 ADE | 140 160 110 140 2302 1012 0112 0311 1320 2122 3003
  ADE | 130 70 60 130 1101 0310 0321 2221 2211 2210 2311 ACE | 110 90 130 60 1211 1113 1132 0220 2203 0212 2311 BFG | 150 160 150 80 0302 1022 3112 0310
  3220 2032 1231 BEG | 110 70 150 110 1103 2021 0321 2023 2212 3211 0302 ACE | 170 160 120 90 1100 1012 1213 3202 2023 0322 1120 DFG | 170 70 160 140
  3103 2221 3301 0021 1312 2310 2022 CEG | 160 110 140 130 0121 2031 2113 0133 1012 1210 1320 ADE | 160 150 80 110 2131 3120 2130 0301 1103 2011 0331
  ABF | 150 150 110 140 3120 1301 0022 2112 0232 1001 2130 ADE | 170 130 80 130 1212 2110 0032 3211 2101 1301 2122 ACG | 130 130 140 120 1312 3102 3012
  2221 3011 1130 0211 ADF | 200 110 150 140 3110 0312 1213 1123 1300 1001 0321 ABG | 120 160 110 160 2311 1122 0320 2102 3121 3110 1231 EFG | 140 60 160
  130 0102 3111 0011 2101 1123 3130 1010 CDE`, `180 150 90 120 1321 0232 2222 2201 3001 2021 2302 0222 CDFH | 130 60 150 80 1221 2310 1022 1011 0213 3211 2112 1302 CDEG | 180 90 60 150 0330 0101
  3020 1110 1331 3211 3101 1031 ABDFG | 140 70 70 60 2021 2101 1010 0103 3202 1011 3022 0112 BEFGH | 130 140 80 80 1231 3121 1021 1201 2312 1210 2110
  2132 ABGH | 110 120 60 110 1231 2122 0312 2321 3220 1303 1213 0202 CDEFH | 170 120 90 60 2121 1022 0032 1031 2330 0012 3302 3011 ABEH | 130 160 150 80
  3122 2111 0222 1210 0012 2130 2222 2002 BCDEG | 120 60 160 120 3111 0231 2213 0213 3211 3113 2222 3012 ABCDG | 140 60 110 80 0222 1132 3202 1110 1220
  0120 0110 3211 CDEGH | 140 130 130 150 2310 0303 3202 2311 2130 2112 1132 1213 BCFH | 170 80 80 160 1210 0110 3202 2211 2302 3131 0202 0321 BCDGH |
  200 70 60 130 2231 0111 1033 2132 0122 2033 3301 0121 ACDFH | 160 160 70 160 2013 1003 0121 3201 2111 2222 1312 1213 DEFG | 150 80 60 90 1033 3012
  2100 3013 2220 3011 1330 1022 AEFGH | 170 90 70 90 0032 1201 2121 3021 2110 3201 0222 0231 BDFG | 120 110 90 140 3102 2010 2122 2120 1010 2100 0120
  0222 ADGH | 130 90 160 90 0313 0202 2213 2012 2101 1022 2303 1212 BCEFG | 160 80 120 160 3111 1133 3032 1312 2111 3131 3201 1222 ADEGH | 110 140 150
  150 0120 3102 3122 1231 0111 2202 3010 1111 ABDEH | 110 150 130 70 2312 2321 0220 3202 3001 3110 3131 2010 ABCDF | 160 90 60 120 2102 2231 1123 3210
  1020 3120 1102 1231 ABFGH | 200 140 80 80 1213 2213 1330 2120 2202 0201 0111 1102 ABDGH | 190 110 110 60 1212 2122 0123 1312 2220 0211 2211 3022 DEFG
  | 160 120 140 80 1021 1023 2132 1312 3013 0311 0132 2012 ACDG | 170 120 80 120 2120 0330 2123 3120 1222 0231 3221 3113 ADEF | 160 140 60 80 0132 3110
  3022 2301 2121 1132 1222 1322 ABCEF | 200 80 110 60 2121 2030 1202 2022 2202 2012 3112 1322 CDEG | 150 130 130 120 3121 0231 0011 0331 3101 2011 1231
  3001 ABCFG | 190 90 110 140 2131 2213 0312 0130 1031 1201 2222 0201 CFGH`].map((l, i) => l.split("|").map((e) => { const t = e.trim().split(/\s+/), n = i ? 4 : 3; return { preise: t.slice(0, n).map(Number), bons: t.slice(n, -1).map((b) => [...b].map(Number)), muster: [...t.at(-1)!].map((b) => b.charCodeAt(0) - 65) }; }));

const mengen = (n: number, k: number, ab = 0): number[][] => (k === 0 ? [[]] : Array.from({ length: n - ab }, (_, i) => ab + i).flatMap((i) => mengen(n, k - 1, i + 1).map((r) => [i, ...r])));
/** alle Auswahlen aus k Bons, die den Eispreis festlegen */
const auswahlen = merke((bons: string, k: number): number[][] => { const b = bons.split(" ").map((z) => [...z].map(Number)); return mengen(b.length, k).filter((m) => bestimmt(m.map((i) => b[i]), 0)); });
/** wie oft jeder Bon genommen wird, damit sich alles außer Eis weghebt: möglichst wenige Bons, kleine Zahlen, positiv zuerst */
const kombination = merke((bons: string): number[] => {
  const b = bons.split(" ").map((z) => [...z].map(Number)), n = b.length;
  for (let k = 1; k <= Math.min(4, n); k++) for (let bis = 1; bis <= 8; bis++) for (const m of mengen(n, k)) {
    const mal: number[] = [];
    const such = (): number[] | null => {
      if (mal.length < k) { for (let c = bis; c >= -bis; c--) if (c) { mal.push(c); const f = such(); if (f) return f; mal.pop(); } return null; }
      const summe = b[0].map((_, s) => m.reduce((a, i, j) => a + mal[j] * b[i][s], 0));
      return summe[0] > 0 && summe.slice(1).every((w) => w === 0) ? b.map((_, i) => mal[m.indexOf(i)] ?? 0) : null;
    };
    const f = such();
    if (f) return f;
  }
  throw new Error("Bons: keine Rechnung gefunden");
});
/** „Säfte und Waffeln zusammen doppelt so oft wie Kekse“: die Regel der hängenden Bons für Waffeln, Säfte und Kekse */
function regel(bons: readonly (readonly number[])[]): string {
  for (const [sache, x, y, a, b] of [["Waffeln", "Kekse", "Säfte", 3, 2], ["Säfte", "Kekse", "Waffeln", 3, 1], ["Kekse", "Säfte", "Waffeln", 2, 1]] as const) {
    const c = 6 - a - b;
    if (bons.every((z) => z[c] === z[a] + z[b])) return `genauso viele ${sache} wie ${x} und ${y} zusammen`;
    if (bons.every((z) => 2 * z[c] === z[a] + z[b])) return `${x} und ${y} zusammen doppelt so oft wie ${sache}`;
  }
  throw new Error("Bons: keine einfache Regel");
}

function erzeuge(level: Level, rng: Rng): Draft {
  const { preise, bons, muster } = pick(rng, LISTEN[level - 1]), brett: BonsBrett = { art: "bons", bons, preise, ...(level < 3 ? { genau: level === 1 ? 2 : 3 } : {}) }, zeilen = muster.map((i) => bons[i]);
  const k = kombination(zeilen.map((z) => z.join("")).join(" ")).map((c, i) => ({ c, i: muster[i] })).filter(({ c }) => c).sort((a, b) => Number(b.c > 0) - Number(a.c > 0) || a.i - b.i), n = k.reduce((s, { c, i }) => s + c * bons[i][0], 0);
  const mal = (vorzeichen: number) => k.filter(({ c }) => c * vorzeichen > 0).map(({ c, i }) => `${Math.abs(c) > 1 ? `${Math.abs(c)}-mal ` : ""}Bon ${bonName(i)}`).join(" und ");
  const summe = (was: (i: number) => string) => k.map(({ c, i }, j) => `${j ? (c > 0 ? " + " : " − ") : c < 0 ? "−" : ""}${Math.abs(c) > 1 ? `${Math.abs(c)} · ` : ""}${was(i)}`).join(""), namen = muster.map(bonName), satz = level === 3 ? regel(zeilen) : "";
  const rechnung = [
    { titel: "Bons verrechnen", text: `Nimm ${mal(1)}${k.some(({ c }) => c < 0) ? `. Zieh ${mal(-1)} ab` : ""}. Alles außer Eis hebt sich weg. Übrig ${n === 1 ? "bleibt 1 Eis" : `bleiben ${n} Eis`}`, rechnung: [`${summe((i) => euro(bonSumme(brett, i)))} = ${euro(n * preise[0])}`] },
    { titel: "Der Eispreis", text: n === 1 ? `Das ist schon der Preis. Ein Eis kostet ${euro(preise[0])} €.` : `Ein Eis kostet ${euro(preise[0])} €`, ...(n === 1 ? {} : { rechnung: [`${euro(n * preise[0])} : ${n} = ${euro(preise[0])}`] }) },
  ];
  const basis = { brett, loesung: { art: "bons" as const, bons: muster }, regelzeile: "Auf allen Bons gelten dieselben Preise, und auch krumme Preise sind möglich.", formeln: true, ablauf: { dauer: 3 } };
  if (level === 3) return knobelAufgabe({
    ...basis, frage: "Häng möglichst viele Bons auf. Man soll ausrechnen können, was ein Eis kostet, aber alle anderen Preise sollen geheim bleiben.",
    regeln: [{ r: "bons.eis" }, { r: "bons.nurEis" }, { r: "bestes", wert: { m: "bons.anzahl" }, ziel: muster.length, richtung: "gross", satz: "Das stimmt mit {ist} Bons. Es geht noch mit mehr." }],
    anzeige: [{ name: "Bons an der Leine", wert: { m: "bons.anzahl" }, bisher: "gross" }],
    tipps: ["Das Eis darf auf jedem Bon verschieden oft stehen. Schau nur auf die anderen drei Sachen.", "Suche eine Regel, nach der die anderen drei Sachen zusammenhängen. Alle Bons mit derselben Regel dürfen hängen.", `Auf den passenden Bons stehen ${satz}.`],
    weg: [{ titel: "Die Regel", text: `Auf den Bons ${reihe(namen)} stehen ${satz}.` }, ...rechnung, { titel: "Die anderen Preise", text: "Für die anderen drei Preise fehlt immer eine Angabe." }],
    ueberraschung: "Noch ein Bon dazu, und ein zweiter Preis wäre verraten.",
  });
  const zeige = level === 1 ? 1 : 2, tipp = tippDrei(auswahlen(bons.map((z) => z.join("")).join(" "), muster.length), muster, (m) => ({ art: "bons", bons: m }), (m) => `Du brauchst ${m.slice(0, zeige).map((i) => `Bon ${bonName(i)}`).join(" und ")}.`, (m) => `Bei einer Lösung ${zeige === 1 ? "ist" : "sind"} ${m.slice(0, zeige).map((i) => `Bon ${bonName(i)}`).join(" und ")} dabei.`);
  return knobelAufgabe({
    ...basis, ...tipp.mehr, frage: `Such ${level === 1 ? "zwei" : "drei"} Bons aus, mit denen man ausrechnen kann, was ein Eis kostet.`, regeln: [{ r: "bons.eis" }],
    tipps: level === 1 ? ["Vergleiche, was außer Eis auf den Bons steht. Das Eis darf verschieden oft vorkommen.", "Stell dir einen Bon doppelt oder dreifach vor. Welcher andere hat dann genauso viele Waffeln und Säfte?", tipp.tipp]
      : ["Das Eis darf auf jedem Bon verschieden oft stehen. Schau nur auf die anderen drei Sachen.", "Lege zwei Bons in Gedanken zusammen oder nimm einen doppelt. Suche dazu einen dritten, der bis auf das Eis passt.", tipp.tipp],
    weg: rechnung,
    ueberraschung: level === 1 ? "Was eine Waffel und ein Saft einzeln kosten, verraten diese zwei Bons nicht." : "Drei Bons für vier unbekannte Preise, und einen davon verraten sie trotzdem.",
  });
}

export const bons = raetselBlock("knobel-lgs-sonderfall", erzeuge);
