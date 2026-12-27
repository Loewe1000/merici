// knobel-kons-winkel: Um die Ecke. Spiegel drehen, bis das Licht über alle Spiegel ins Ziel läuft.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { leuchte, richtungsWort, SCHRITTE, type StrahlBrett } from "@schule/luecken/src/content/knobel/art-strahl";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { punkte, ziffern } from "./gitterpunkte";

/** Lampe, Richtung, Ziel, Spiegel (2, 3 oder 5), ihre Stellungen (mal 22,5°), Säulen. + = Tipp 3 gilt nur für eine der Lösungen */
const RAETSEL: Record<Level, string> = {
  1: `13131242077 01103343372 43340343115 0360400406333 4363252415753 0474220405344 34623033031 1463311516324 0470113105153 0360444005732 20110124225
    2470343426150 32221340175 5224154217550 1121013401341 52612105062 00254025222 22151444275 1121012301314 1024303123502 31204023266 51250145436
    5033314443500 2355301315141 1475232305703 3264142317752 24522020037 5125023533611 2020304242642 3021001313623`,
  2: `23540125230555620020 41320142423365501211 432324422317416340 64552423040352621334 246503221311623443 02630033300357316032 203042211215326062
    646336150603534421 545204353524711350 603431333223000003 10151324130717245420 112511454321704164 32624315140540526112 626101161001250342
    622425443630352404 445432311413531254 62301235320707001134 337104211204102444 31320133311354026163 12243133161173322144 41133341252755305113
    411345230507621102 12622115140650500052 345622312213314451 50313234340361300153 40233432151753100263 435241232213113462 247206240607113102
    623004401110216141 323312321301512062`,
  3: `42365336251006003453234315 00262023242315126070411403 5135435453433531073322251330+ 10120154342116110463552344 60310652464422071307456330+
    3456365445412427215235131001 60315334231514057707225545+ 31124056564035326265121001 25614640353002052162451255 0116325452361503704022405124
    15735033353002023461053062 52243351353021102541406414 22114556433536215171010205 6034414240302121045355530425+ 40262450323633073170311165
    1262505331141513077350656463 21225451323634013231601032+ 2124133532252621731340042550 4125345341131207332065135040 50365053555445437707031122+
    00222055553324217371644361 3134425351311202715145000460+ 52220334353213125737032325 1575324442262517555703142111 30262455443325115337651504
    1124414242262512755060652531 22230240302121071756254231 6123555336231405375012110420 42722252402516113573332110 45744345443011104051530330`,
};
const GROESSE: Record<Level, [spalten: number, zeilen: number, spiegel: number]> = { 1: [6, 5, 2], 2: [7, 5, 3], 3: [7, 6, 5] };

const und = (l: string[]) => `${l.slice(0, -1).join(", ")} und ${l.at(-1)}`;

function erzeuge(level: Level, rng: Rng): Draft {
  const roh = pick(rng, RAETSEL[level].split(/\s+/)), eintrag = roh.replace("+", ""), [spalten, zeilen, n] = GROESSE[level], [lampe] = punkte(eintrag.slice(0, 2)), [ziel, ...spiegel] = punkte(eintrag.slice(3, 5 + 2 * n));
  const stellungen = ziffern(eintrag.slice(5 + 2 * n, 5 + 3 * n)), saeulen = punkte(eintrag.slice(5 + 3 * n)), brett: StrahlBrett = { art: "strahl", spalten, zeilen, lampe, richtung: Number(eintrag[2]), ziel, spiegel, saeulen };
  const { weg, folge } = leuchte(brett, stellungen), nr = folge.map((i) => i + 1), nach = SCHRITTE.findIndex(([x, y]) => x === Math.sign(weg[2][0] - weg[1][0]) && y === Math.sign(weg[2][1] - weg[1][1])), alle = stellungen.map((o, i) => `Spiegel ${i + 1} auf ${fmt(o * 22.5)}°`);
  return knobelAufgabe({
    frage: "Drehe die Spiegel so, dass das Licht über alle Spiegel ins Ziel läuft.", regelzeile: "Das Licht läuft waagerecht, senkrecht oder diagonal.",
    brett, loesung: { art: "strahl", stellungen }, regeln: [{ r: "strahl.ziel" }], formeln: true, ablauf: { dauer: [2.2, 3, 3.8][level - 1] },
    tipps: [
      ["Von welchem Spiegel aus kann das Licht gerade ins Ziel laufen?", "Zu welchen Spiegeln kann das Licht vom ersten Spiegel aus gerade weiterlaufen?", "Der kürzeste Weg ins Ziel lässt Spiegel aus. Welcher Spiegel ist am schwersten zu erreichen?"][level - 1],
      ["Halbiere den Winkel zwischen dem Licht, das ankommt, und dem Licht, das weiterläuft. Der Spiegel steht senkrecht zu dieser Linie.", "Plane erst die Reihenfolge vom Ziel rückwärts. Halbiere dann an jedem Spiegel den Winkel zwischen ankommendem und weiterlaufendem Licht.", "Zeichne zwischen den Spiegeln alle geraden und diagonalen Wege ohne Säule. Suche dann einen Weg, der alle Spiegel besucht."][level - 1],
      level === 1 ? `Spiegel ${nr[0]} wirft das Licht ${richtungsWort(nach)}.` : `${roh.endsWith("+") ? "Bei einer Lösung trifft das Licht" : "Das Licht trifft"} zuerst Spiegel ${nr[0]}, dann ${nr[1]}${level === 3 ? `, zuletzt ${nr.at(-1)}` : ""}.`,
    ],
    weg: [
      { titel: "Erst den Weg planen", text: `Das Licht kann nur gerade oder diagonal weiter. ${level === 1 ? `Von der Lampe geht es zuerst zu Spiegel ${nr[0]}, dann zu Spiegel ${nr[1]}.` : `Vom Ziel rückwärts gesucht, findet man den Weg von der Lampe über die Spiegel ${und(nr.map(String))}.`}` },
      { titel: "Winkel halbieren", text: "An jedem Spiegel halbiert man den Winkel zwischen ankommendem und weiterlaufendem Licht. Der Spiegel steht senkrecht zu dieser Linie." },
      { titel: "Stellungen", text: `Gemessen von der Waagerechten gegen den Uhrzeiger steht ${und(alle)}.` },
    ],
    ueberraschung: ["Drehst du einen Spiegel ein Stück weiter, dreht sich das Licht dahinter um das Doppelte.", "Leuchtest du vom Ziel aus zurück, läuft das Licht genau denselben Weg.", "Das Licht darf seinen eigenen Weg auch kreuzen. Es läuft einfach geradeaus weiter."][level - 1],
  });
}

export const umDieEcke = raetselBlock("knobel-kons-winkel", erzeuge);
