// knobel-geo-rechtecke: Kästchen färben, bis genau so viele Rechtecke darin stecken wie verlangt.
import { alleRechtecke, knobelAufgabe, rechtecke, type Zelle } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, raetselBlock } from "../util-knobel5";
import { bilder, gleich, reiheOben, stellen, vollsteZeile, ziehe } from "./felder";
import { reihe } from "./suche";

/** Bild: o Stein, # gefärbt in einer Lösung. Zahl der Kästchen und der Rechtecke ergeben sich daraus. In Stufe 3 geht es mit weniger Kästchen nicht. */
export const FIGUREN: Record<Level, string[]> = {
  1: bilder(`.o.o/.###/.#../.#.. ..o./###./.##o/.... .o../##../#.../##.o ..#./o.##/o.#./..#. o#../..../####/...o ..o./###./o.#./..#. .o.o/.#../.##./.##. ..../.o##/.o##/.#.. ##../##../o.../#o..
    ..#./..##/.##o/.o.. ..../##o./##o#/.... ###./#.o./#.o./.... ..../####/.o../.o#. ..##/..o#/..##/...o ..../o.#./...o/#### ####/...o/#.../o... #.../..../.##o/o##. o#../.##./o##./....
    .##o/.##./..#o/.... o.../.#../o#../.### ...o/.o../####/.#.. .##./.##./..oo/.#.. o..o/##.#/##../.... ####/..../..#./o..o ..../.##./o##./o#.. ...o/o.../.##./###. o.##/..##/.#.o/....
    .##./##oo/.#../.... ..o./.#../###o/..#. #..o/o.../..../#### ..o#/##../##../.o.. ..../..#o/o.#./.### .#o./.#o./.#../##.. .#.#/o#../o#../.#.. ..##/o.##/...#/..o. o.o./...#/####/....
    .o##/..#o/..##/.... ..#./o###/..o#/.... ...#/o..#/...#/.o## .##./.o##/..#./o...`),
  2: bilder(`##o./##../#..o/##.. ####/.###/..../o.o. ..../.oo./##.#/#### #.../#oo./##../##.. ###./##o./.#o./.... .#../###./##.o/#.o. ...o/..##/o###/..## .o#o/..#./.##./.##. .###/..##/..o#/o...
    .o../..../o.##/#### #.o./####/.##./o... .o../...#/o###/.### o.o./####/..##/.... .###/o###/..#./..o. .###/.o##/.o.#/.... o##./####/.#o./.... .#o./###./###./..o. ..o./o##./####/..#.
    ###./##../#o.o/#... ##../##oo/.#../.##. ..o./####/##o./.... .##./####/..o#/.o.. ..../o##./####/.#o. ..../.#o./.##o/.### .#../##.o/##../##.o ##.o/##../##../.#.o .o../..o./#.##/####
    .#../.###/.###/o..o .##./..#o/.o#./.##. .o../#.../####/.#o. o###/.##./.o#./..#. ...o/..o./#.#./#### ...#/o..#/.o##/.### .o../##.o/###./.#.. .o#./###o/###./....
    ..o./.#../####/.o.# ####/##../..../.oo. .##./o##./..#o/.##. #.oo/###./###./....`),
  3: bilder(`###./###o/##../.o.. ##.o/###./###./...o ..../o##o/###./###. .###/.###/.o##/...o .###/####/oo##/.... ####/.###/o.o#/.... o.../###o/.##./###. .###/o###/.#o./.##. ##o./##../##.o/###.
    ..../##o./###./###o #.../#.o./###o/#### ###./o##./###./..o. ..o./###o/####/##.. .###/.o##/o.##/..## ###./###./#o#./.o#. ..../.###/o###/.##o .###/####/#o.o/.... ##../##o./###./#o#.
    ..o./###o/.###/.##. ####/####/o..o/...# ..../.o##/.o##/#### ..o./.###/.###/.##o ###o/.###/o##./.... .##./o###/.###/..o. o###/.o##/..##/..## .#o./###./###o/.##. .##./.##o/o##./##..
    .o../###./###./##o. ###o/###./o##./.#.. ####/o###/..o#/.... ###./##o./###./...o ##../###./##o./.#o. ..o./.o.#/####/.### ##../###o/###o/.... ..##/.##./o##o/.##. ..##/#o##/..##/..o#
    .##./o.##/.o##/..## ###./###./o##o/.... ..#./.###/o###/.#.o .##./###o/##.o/##..`),
};

/** So viele Rechtecke gehen mit 5, 6 oder 7 Kästchen höchstens, trotz der Steine in FIGUREN (alle Färbungen durchgezählt) */
const MEISTE: Record<number, number> = { 5: 12, 6: 18, 7: 22 };
const KAESTCHEN = { m: "kaestchen" }, RECHTECKE = { m: "rechtecke" };
const DARIN = { r: "soll", wert: RECHTECKE, satz: "Darin {steckt|stecken} {ist} {Rechteck|Rechtecke}. Gesucht sind {soll}." };

/** Kästchen einzeln anlegen, immer das nächste mit dem größten Zuwachs: wie viele Rechtecke kommen jeweils dazu? */
function zuwachs(block: Zelle[], rest: Zelle[]): number[] {
  let da = block, offen = rest;
  const dazu: number[] = [];
  while (offen.length) {
    const beste = offen.map((z) => ({ z, n: rechtecke([...da, z]) - rechtecke(da) })).reduce((a, b) => (b.n > a.n ? b : a));
    dazu.push(beste.n); da = [...da, beste.z]; offen = offen.filter((z) => !gleich(z, beste.z));
  }
  return dazu;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const bild = ziehe(rng, FIGUREN[level]), figur = stellen(bild, "#"), n = figur.length, ziel = rechtecke(figur);
  const [bx, by, b, h] = alleRechtecke(figur).at(-1)!;
  const imBlock = ([x, y]: Zelle) => x >= bx && x < bx + b && y >= by && y < by + h;
  const block = figur.filter(imBlock), darin = rechtecke(block), dazu = zuwachs(block, figur.filter((z) => !imBlock(z)));
  const blockName = h === 1 ? `eine Reihe aus ${b} Kästchen` : b === 1 ? `eine Spalte aus ${h} Kästchen` : `ein voller Block aus ${h} Reihen mit je ${b} Kästchen`;
  const { zeile, spalten } = vollsteZeile(figur);
  return knobelAufgabe({
    frage: level === 3 ? `Färbe höchstens ${fmt(n)} Kästchen. Darin sollen genau ${fmt(ziel)} Rechtecke stecken.` : `Färbe genau ${fmt(n)} Kästchen. Darin sollen genau ${fmt(ziel)} Rechtecke stecken.`,
    regelzeile: "Ein einzelnes Kästchen ist auch ein Rechteck. Quadrate zählen mit.",
    brett: { art: "faerben", spalten: 4, zeilen: 4, farben: 1, frei: stellen(bild, "o"), freiBild: "stein", zeigt: "rechtecke" },
    regeln: level === 3
      ? [{ ...DARIN, ziel }, { r: "hoechstens", wert: KAESTCHEN, ziel: n, satz: "Die Zahl der Rechtecke stimmt. Du hast {ist} Kästchen gefärbt, erlaubt sind höchstens {soll}." }]
      : [{ r: "soll", wert: KAESTCHEN, ziel: n, satz: "Du hast {ist} Kästchen gefärbt. Es sollen genau {soll} sein." }, { ...DARIN, ziel }],
    anzeige: [{ name: "Kästchen", wert: KAESTCHEN, ziel: level === 3 ? `bis ${n}` : n }, { name: "Rechtecke", wert: RECHTECKE, ziel }],
    loesung: { art: "faerben", farben: bild.flatMap((z) => [...z].map((c) => (c === "#" ? 1 : 0))) },
    tipps: [
      level === 1 ? "Färbe zwei Kästchen nebeneinander. Das sind schon 3 Rechtecke, zwei kleine und ein großes."
        : level === 2 ? "Welches Kästchen bringt am wenigsten? Nimm es weg und schau, um wie viel die Zahl sinkt."
          : "Wie viele Rechtecke stecken in 2 Reihen mit je 3 Kästchen? Und in 2 Reihen mit je 4?",
      level === 1 ? "Kästchen, die sich berühren, bringen mehr. Vergleiche eine Reihe aus 4 mit einem Quadrat aus 4."
        : level === 2 ? "Zwei gleich lange Reihen direkt übereinander bringen viel. Ändere danach immer nur ein Kästchen."
          : "Baue einen vollen Block. Verlängere dann mit den übrigen Kästchen Reihen oder Spalten.",
      level === 3 ? `In einer Lösung steckt ${blockName}. Oben links beginnt er in der ${reiheOben(by)} beim ${bx + 1}. Kästchen.`
        : `In einer Lösung sind in der ${reiheOben(zeile)} ${level === 2 ? "genau " : ""}die Kästchen ${reihe(level === 2 ? spalten.map((x) => x + 1) : spalten.slice(0, 3).map((x) => x + 1))} gefärbt.`,
    ],
    weg: [
      { titel: "Ein Block", text: `In dieser Lösung steckt ${blockName}. Darin sind ${fmt(darin)} Rechtecke.` },
      { titel: "Kästchen dazu", text: "Jedes weitere Kästchen ist selbst ein Rechteck. Dazu kommen alle größeren, die es mit gefärbten Nachbarn bildet.", rechnung: [`${[darin, ...dazu].join(" + ")} = ${ziel}`] },
      { titel: "Vergleichen", text: "Kästchen in langen, vollen Reihen bringen viele neue Rechtecke. Einzelne Kästchen bringen nur eines." },
    ],
    ueberraschung: level < 3 ? `Mehr als ${MEISTE[n]} Rechtecke gehen mit ${fmt(n)} Kästchen hier nicht.`
      : "Ein volles Quadrat aus 3 mal 3 Kästchen enthält 36 Rechtecke.",
  });
}

export const versteckteRechtecke = raetselBlock("knobel-geo-rechtecke", erzeuge);
