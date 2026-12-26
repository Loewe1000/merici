// knobel-anteil-faerben: Die Flagge. Kästchen rot färben, bis jedes Bruchschild wieder an eine Reihe passt.
import { anteilText, knobelAufgabe, reiheBild, type FaerbenBrett } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";

/** rote Kästchen je Zeile / je Spalte : Zahl der Flaggen, die dazu passen (4 × 4, danach 6 breit und 4 hoch) */
const FLAGGEN: Record<Level, string[]> = {
  1: "1124/1124:144 1134/1224:144 1224/1134:144 1334/1334:144 1134/1233:288 1224/1224:288 1233/1134:288 1334/2234:288 2234/1334:288 1234/1234:576 1124/1223:720 1223/1124:720 1224/1233:720 1233/1224:720 2234/2234:720 2334/2334:720 1123/1123:1872 1233/1233:1872 1223/1223:3456".split(" "),
  2: "1355/122234:10080 1335/112224:12960 1256/122333:4320 1126/111124:360 1336/122224:2160 1245/111234:8640 1226/112223:8640 1336/122233:12960 2445/112344:10800 1255/112333:4320 1346/112334:4320 1145/111233:4320 2345/111344:4320 1336/112333:5040 1446/222234:2160 2445/122244:8640 1136/111233:1440 1356/122334:4320 2556/233334:3240 1456/222334:4320 1226/111134:360 1356/123333:2880 2236/112333:8640 3356/223334:12960 2246/122234:10080 1246/122233:15840 2455/122344:10800 3455/133334:12240 1356/222234:2880 1455/222234:4320".split(" "),
  3: "3456/233334:15840 1256/122234:2880 1246/122224:2880 1356/123333:2880 2356/222334:15840 1236/122223:15840 1335/111234:10080 1136/111233:1440 3356/133334:2160 1156/122233:1440 3455/222344:19440 1336/112234:4320 1156/122224:360 2246/122333:12960 3356/223334:12960 1235/111224:15840 1146/112224:720 1335/112224:12960 3346/123334:17280 2356/123334:8640 2246/122234:10080 2256/222234:3240 1446/222234:2160 1236/112233:17280 1226/111224:1440 1246/112234:4320 1355/112334:4320 2355/122244:5040 1345/122224:15840 1135/111124:1440".split(" "),
};

/** Eine Flagge zu den Zahlen: volle Zeilen zuerst, jede nimmt die Spalten, denen am meisten fehlt */
function male(zeilen: readonly number[], spalten: readonly number[]): number[][] {
  const fehlt = [...spalten];
  return [...zeilen].sort((a, b) => b - a).map((n) => {
    const nimmt = fehlt.map((f, x) => ({ f, x })).sort((a, b) => b.f - a.f || b.x - a.x).slice(0, n).map((q) => q.x);
    nimmt.forEach((x) => { fehlt[x]--; });
    return fehlt.map((_, x) => (nimmt.includes(x) ? 1 : 0));
  });
}

/** Größe eines Schilds, damit die Schilder auf dem Haufen geordnet liegen */
const wert = (schild: string): number => { const [z, n] = schild.split("/").map(Number); return schild === "ganz" ? 1 : z / n; };

function erzeuge(level: Level, rng: Rng): Draft {
  const [bild, anzahl] = pick(rng, FLAGGEN[level]).split(":"), [zeilen, spalten] = bild.split("/").map((s) => [...s].map(Number)), breit = spalten.length, hoch = zeilen.length;
  const schilder = { zeilen: zeilen.map((n) => anteilText(n, breit)), spalten: spalten.map((n) => anteilText(n, hoch)) }, flagge = male(zeilen, spalten);
  const alle = [...schilder.zeilen, ...schilder.spalten].sort((a, b) => wert(a) - wert(b)), rot = zeilen.reduce((a, b) => a + b, 0), plus = (z: readonly number[]) => z.join(" + ");
  const brett: FaerbenBrett = { art: "faerben", spalten: breit, zeilen: hoch, farben: 1, palette: ["rot"], reihen: { zeigt: "anteil" }, schilder: level === 3 ? { alle } : schilder };
  const schieben = "Schieb ein rotes Kästchen in seiner Zeile zur Seite. Die Zeile stimmt weiter, nur zwei Spalten ändern sich.";
  const halbe = schilder.zeilen.includes("1/2") && schilder.spalten.includes("1/2");
  return knobelAufgabe({
    frage: level === 3
      ? "Die vier Zeilenschilder und sechs Spaltenschilder liegen durcheinander auf einem Haufen. Färbe Kästchen rot, bis jedes Schild wieder an eine Reihe passt."
      : "Von jeder Zeile und jeder Spalte ist ein Schild abgefallen. Färbe Kästchen rot, bis jedes Schild wieder an eine Reihe passt.",
    regelzeile: "Auf dem Schild steht, welcher Teil der Reihe rot ist.",
    brett, regeln: [{ r: "schilder" }], loesung: { art: "faerben", farben: flagge.flat() },
    tipps: level === 3
      ? [
        "Manche Schilder passen nur an Zeilen, manche nur an Spalten. Welche passen an beide?",
        "Zähl die roten Kästchen aller Zeilen zusammen und dann die aller Spalten. Es muss dieselbe Zahl herauskommen.",
        `An die Zeilen gehören ${schilder.zeilen.slice(0, -1).join(", ")} und ${schilder.zeilen[3]}.`,
      ]
      : [
        level === 1 ? "Mach erst nur die Zeilen richtig. Welche Schilder fehlen dann noch?" : "1/2 heißt nicht überall gleich viele Kästchen. Wie viele sind es in einer Zeile, wie viele in einer Spalte?",
        schieben,
        `In einer Lösung sehen zwei Zeilen so aus:\n${reiheBild(flagge[0])}\n${reiheBild(flagge[1])}`,
      ],
    weg: [
      level === 3
        ? { titel: "Zeilen und Spalten trennen", text: "Eine Zeile hat 6 Kästchen, eine Spalte 4. Nur an Zeilen passen Sechstel und Drittel, nur an Spalten Viertel. 1/2 und ganz passen an beide." }
        : { titel: "Erst die Zeilen", text: `Male vier Zeilen mit ${[...zeilen].reverse().slice(0, -1).join(", ")} und ${zeilen[0]} roten Kästchen. Alle Zeilenschilder hängen.` },
      ...(level === 3 ? [{ titel: "Dieselben Kästchen", text: "Zeilen und Spalten zählen dieselben roten Kästchen. Nur bei einer Aufteilung kommt beide Male dieselbe Zahl heraus.", rechnung: [`${plus(zeilen)} = ${rot}`, `${plus(spalten)} = ${rot}`] }] : []),
      { titel: "Dann schieben", text: `Schieb Rot innerhalb der Zeilen, bis auch die Spalten ${[...spalten].slice(0, -1).join(", ")} und ${spalten[breit - 1]} rote Kästchen haben. Die Zeilen bleiben dabei richtig.` },
    ],
    ueberraschung: level === 3 ? "Zeilen und Spalten zählen dieselben Kästchen. Das hat dir verraten, welche Schilder zusammengehören."
      : level === 2 && halbe ? "1/2 waren in der Zeile 3 Kästchen und in der Spalte nur 2. Derselbe Bruch, ein anderes Ganzes."
        : `Vertausche ganze Zeilen oder ganze Spalten: Es stimmt immer noch. Darum gibt es ${fmt(Number(anzahl))} verschiedene Flaggen.`,
  });
}

export const flagge = raetselBlock("knobel-anteil-faerben", erzeuge);
