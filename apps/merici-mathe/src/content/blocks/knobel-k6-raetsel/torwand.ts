// knobel-wunderbruch: An der Torwand. Eine Serie aus Treffern und Fehlschüssen planen, bei der jede gesuchte Quote einmal auf der Tafel steht.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { schildOrte, type TorwandBrett } from "@schule/luecken/src/content/knobel/art-torwand";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** Schilder (je Zähler und Nenner) : eine Serie (1 = Treffer) : in Stufe 3 die verbotene Quote */
const SERIEN: Record<Level, string[]> = {
  1: "121435:0001101111 123425:1110001000 121527:1000001 121537:1000011 122516:0100000111 122517:1000000111 123556:1011111000 123567:1011111000 124547:1011100 124557:1011101 121627:0100001 125657:1011110 132337:1010001 132347:0011110 131435:1000111101 131447:0010111 133425:1101000001 132516:1000001110 133537:0011100 131627:1000001 231435:0001111110 233425:1101001000 233437:1101000 232547:1010011 233556:0111111000 235657:1101110 141535:0100011111 141537:0001011 142535:1000111101 142516:1000001101 142527:1000100 143537:1000110111 143547:0001111110 141627:0100001 342535:1101001000 342545:1101100000 342537:1110000010 342547:1101010000 343556:1111100100 343557:1101011 344547:1101100 345657:1101110 152516:0010001011 152517:0010000111 152537:1000011100 151627:0010001 251617:0001000111 251627:0000011110 354556:0111111000 354547:0111100110 354567:1111011000 355657:1011110010 355667:1110111000 455657:0111110".split(" "),
  2: "12133425:1110000001 12132516:0100001011 12231435:1000111110 12233556:1011110010 12141535:0010011111 12142516:1000001011 12342545:0111100000 12343556:0111110010 12152516:1000001101 12354556:0111110001 13231434:100011111111 13231435:0010111110 13233425:1101000001 13143425:100011111111 13141535:0010011111 13342535:1110000001 13342545:101110000000 23143435:101100000000 23141535:100001111111 23142535:0001111110 23342545:1011100000 1213231434:100011111111 1213231435:0010111110 1213233425:1101000001 1213143425:010011111111 1213141535:1000011111 1213142516:1000001101 1213342535:1101000001 1213342545:111010000000 1213152516:0100001101 1223143435:101100000000 1223141535:001001111111 1223142535:0010111110 1223342545:1011100000 1223343556:0111110001 1223354556:0111111000 1214152516:0100001011 1234354556:1011110010 1323143425:100011111111 1323143435:101100000000 1323141535:100001111111 1323142535:1000111110 1323342535:1011000001 1323342545:101110000000".split(" "),
  3: "12354556:111011000100:23 13231415:010001111111:25 12141525:000100111011:13 354556:11110100010:34 12342535:1110001000:23 12133425:1110000001:23 2516:0000101110:14 1215:00001011110:13 132516:00001011011:14 14152516:00010011101:13 354556:11110100010:23 123445:1110110000:23 343556:11101100011:23 12142535:0001111011:13 12233425:1011100000:35 142516:000100111010:13 123545:1111000011:34 12131525:00001111000:14 121435:1000011111:25 12233556:111110001000:34 12344556:11101100000:23 121415:0001001111:13 233556:11111000101:34 234556:111101001:34 2516:0000101110:13 3556:1111100010:34 124556:11110100000:34 152516:00001011010:14 343545:111011000101:23 231435:00011111100:13 12133445:011110000000:35 1316:000001110:14 121316:000010110111:14 121516:00001011111:14 13152516:0000101101:14 23354556:1111010010:34".split(" "),
};
const ZAHL = ["", "ein", "zwei", "drei", "vier", "fünf", "sechs"];
const reihe = (z: readonly (number | string)[], wort: string): string => (z.length < 2 ? String(z[0] ?? "") : `${z.slice(0, -1).join(", ")} ${wort} ${z.at(-1)}`);

function erzeuge(level: Level, rng: Rng): Draft {
  const [s, serie, tabu] = pick(rng, SERIEN[level]).split(":"), schilder = s.match(/../g)!.map((q) => `${q[0]}/${q[1]}`), treffer = [...serie].map(Number), n = treffer.length;
  const brett: TorwandBrett = { art: "torwand", schuesse: n, schilder, ...(tabu ? { verboten: `${tabu[0]}/${tabu[1]}` } : {}) };
  const nenner = (q: string) => Number(q.split("/")[1]), vielfache = (k: number) => Array.from({ length: Math.floor(n / k) }, (_, i) => (i + 1) * k);
  const orte = schildOrte(brett, treffer), folge = schilder.map((schild, i) => ({ schild, nach: orte[i] + 1 })).sort((a, b) => a.nach - b.nach), bis = (k: number) => treffer.slice(0, k).reduce((a, b) => a + b, 0), am = bis(n);
  const schwer = [...schilder].sort((a, b) => nenner(b) - nenner(a))[0], wann = vielfache(nenner(schwer)), verboten = brett.verboten ? vielfache(nenner(brett.verboten)) : [];
  const nach = (k: number, wie = "nach") => `${wie} ${k} ${k === 1 ? "Schuss" : "Schüssen"}`, mal = (k: number) => `${k} Treffer${k === 1 ? "" : "n"}`;
  return knobelAufgabe({
    frage: `Schieß ${n}-mal auf die Torwand. Die Tafel zeigt nach jedem Schuss den Anteil der Treffer, immer gekürzt. ${
      level === 1 ? "Jedes der drei Schilder soll einmal darauf gestanden haben."
        : level === 2 ? `Alle ${ZAHL[schilder.length]} Schilder sollen einmal darauf gestanden haben.`
          : `${schilder.length === 2 ? "Beide" : `Alle ${ZAHL[schilder.length]}`} Schilder sollen einmal darauf stehen, ${brett.verboten} aber nie.`}`,
    regelzeile: "Die Reihenfolge der Schilder ist egal. 2 Treffer nach 4 Schüssen zeigt die Tafel als 1/2.",
    brett, formeln: true, ablauf: { dauer: Math.min(3.8, 0.34 * n), wann: "geloest" }, loesung: { art: "torwand", treffer },
    regeln: [{ r: "torwand.schilder" }, ...(level === 3 ? [{ r: "torwand.verboten" }] : [])],
    tipps: [
      level === 3 ? `${brett.verboten} droht nur nach ${reihe(verboten, "und")} Schüssen. Wie viele Treffer dürfen es dann nicht sein?`
        : wann.length === 1 ? `Das Schild ${schwer} kann nur nach genau ${wann[0]} Schüssen erscheinen.` : `Das Schild ${schwer} kann nur nach ${reihe(wann, "oder")} Schüssen erscheinen.`,
      level === 3 ? "Schreib zu jedem Schild auf, wann es erscheinen kann. Fang lieber einmal hoch und einmal niedrig an."
        : "Schreib zu jedem Schild auf, wann es erscheinen kann und mit wie vielen Treffern. Die Treffer werden nie weniger.",
      `Bei einer Lösung sind es am Ende ${am} Treffer. Zuerst erscheint ${folge[0].schild}.`,
    ],
    weg: [
      { titel: "Wann kann ein Schild erscheinen?", text: [...schilder].sort((a, b) => nenner(b) - nenner(a)).map((q) => `${q} steht nur nach ${reihe(vielfache(nenner(q)), "oder")} Schüssen da.`).join(" ") },
      ...(level === 3 ? [{ titel: "Das verbotene Schild umgehen", text: `${verboten.map((k) => `${nach(k, "Nach")} sind es ${bis(k)} Treffer, ${brett.verboten} wären ${(k / nenner(brett.verboten!)) * Number(brett.verboten!.split("/")[0])}.`).join(" ")}` }] : []),
      { titel: "Eine Reihenfolge, die aufgeht", text: `Die Treffer werden nie weniger. ${folge.map(({ schild, nach: k }) => `${schild} mit ${mal(bis(k))} ${nach(k)}`).join(", dann ")}.` },
    ],
    ueberraschung: level === 3 ? `An ${brett.verboten} kann die Quote vorbeigehen, ohne dort zu stehen. An 1/2 geht das nie.`
      : `Auf der Tafel sehen 1 von 2 und ${n < 10 ? "3 von 6" : "5 von 10"} genau gleich aus.`,
  });
}

export const torwand = raetselBlock("knobel-wunderbruch", erzeuge);
