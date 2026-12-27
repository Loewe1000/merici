// knobel-proz-prozentwert: Zwei Zettel. Ein gemeinsames Stück, das für jeden Zettel ein anderer Prozentsatz ist.
import { knobelAufgabe, type Anzeige } from "@schule/luecken/src/content/knobel";
import { zaehle, type Zettel } from "@schule/luecken/src/content/knobel/art-zettel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { ziffern } from "./gitterpunkte";

/** Zettel A und B einer Lösung, je linke Spalte, untere Zeile, Breite, Höhe; Stufe 1 davor die Größe des Tischs (sonst 10 mal 8) */
const RAETSEL: Record<Level, string> = {
  1: `a8.0088.6048 77.0047.2057 77.0047.1067 a5.0085.6045 88.0048.3058 88.0058.2068 77.0047.3047 88.0058.3058 96.0066.3066 a5.0085.2085 86.0482.0085
    96.0086.4056 a6.0046.2086 a7.03a4.00a6 86.0046.3056 98.0296.0095 85.0055.4045 76.0066.3046 97.0394.0095 76.0056.3046 76.0472.0075 86.0056.2066
    97.0087.4057 a6.02a4.00a5 96.0492.0095 98.0088.4058 95.0194.0094 a6.01a5.00a5 85.0382.0084 a7.03a4.00a5`,
  2: `0256.4226 0058.4454 0058.4444 0058.4424 03a5.0252 02a6.0034 0345.0044 0355.4345 0256.4038 0157.4147 0058.4048 0345.0124 0355.4325 0157.4127 0058.4028
    0395.0036 03a5.0154 0028.1424 0345.3325 0038.2226 0147.3127 0048.3028 0266.3563 0058.3345 0068.4246 0256.3035 0058.3454 0256.0025 0395.0135 0038.1553
    0048.2454 0058.3355 0038.0642 0266.0134 0068.3444 0335.0026 0345.0144 0355.3345 0256.3038 0226.0018`,
  3: `0058.2454 02a6.0025 0256.3045 0058.3454 02a6.0045 0395.0234 02a6.0028 0048.2454 0068.3454 0068.3444 0088.4454 0058.3246 0256.0035 03a5.0155 02a6.0065
    0058.2444 0058.3048 02a6.0048 0058.1454 0256.0055 0266.3256 0167.3157 0068.3058 0068.3048 0048.0454 0088.4058 0325.0224 0345.0244 0256.0038 0058.2048
    02a6.0068 0088.02a6`,
};

function erzeuge(level: Level, rng: Rng): Draft {
  const teile = pick(rng, RAETSEL[level].split(/\s+/)).split(".").map(ziffern), [spalten, zeilen] = level === 1 ? teile[0] : [10, 8], zettel = teile.slice(-2) as [Zettel, Zettel], { a, b, gemeinsam: g, bedeckt } = zaehle(zettel), tisch = spalten * zeilen;
  const pa = (100 * g) / a, pb = (100 * g) / b, u = a / g, v = b / g, s = bedeckt / g, stueck = `Ihr gemeinsames Stück soll ${pa} % von A und ${pb} % von B sein`, prozent = (100 * bedeckt) / tisch;
  const zahl = (name: string, was: string, ziel?: number): Anzeige => ({ name, wert: { m: "zettel.zahl", was }, ...(ziel === undefined ? {} : { ziel }) });
  // das kleinste gemeinsame Stück, bei dem beide Zettel ganze Zahlen bekommen: Probierwert für den Weg
  const ganz = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
  let probe = 1; while (!ganz(probe * u) || !ganz(probe * v)) probe++;
  const [ta, tb, ts] = [u, v, s].map((x) => Math.round(probe * x));
  const mal = bedeckt / ts;
  return knobelAufgabe({
    frage: level === 1 ? `Bedecke den ganzen Tisch mit zwei Zetteln. ${stueck}.` : `Ziehe zwei Zettel. ${stueck}, ${level === 2 ? `bedecken sollen sie zusammen ${bedeckt} Kästchen` : `zusammen sollen sie ${prozent} % des Tisches bedecken`}.`,
    brett: { art: "zettel", spalten, zeilen, start: [[0, zeilen - 3, 3, 3], [spalten - 3, 0, 3, 3]] }, loesung: { art: "zettel", zettel }, formeln: true, ablauf: { dauer: 3.4 },
    regeln: [{ r: "zettel.prozente", a: pa, b: pb, bedeckt, sagt: ["tisch", "zahl", "prozent"][level - 1] }],
    anzeige: [zahl("A", "a"), zahl("B", "b"), zahl("Stück", "gemeinsam"), ...(level > 1 ? [zahl("bedeckt", "bedeckt")] : [])],
    tipps: level === 1 ? ["Welcher Zettel ist größer, oder sind beide gleich groß?", "Lass beide Zettel von Rand zu Rand reichen. Verschiebe dann nur noch eine Kante.", `Das gemeinsame Stück hat ${g} Kästchen.`]
      : level === 2 ? ["Schreib auf, wie oft das gemeinsame Stück in jeden Zettel passt.", "Probiere für das gemeinsame Stück eine Zahl. Daraus folgen beide Zettel.", `Das gemeinsame Stück hat ${g} Kästchen.`]
        : ["Drei Prozentsätze, drei Grundwerte. Den Tisch kannst du sofort ausrechnen.", "Das gemeinsame Stück muss für beide Zettel aufgehen. Probiere passende Zahlen.", `Zettel A hat ${a} Kästchen, Zettel B hat ${b}.`],
    weg: level < 3 ? [
      probe === 1
        ? { titel: "Wie oft passt das Stück hinein?", text: `Das gemeinsame Stück ist ${pa} % von A und ${pb} % von B. ${ta === tb ? `Beide Zettel sind also ${ta}-mal so groß wie das Stück.` : `A ist also ${ta}-mal, B ${tb}-mal so groß wie das Stück.`}` }
        : { titel: "In gleiche Teile zerlegen", text: `Das gemeinsame Stück ist ${pa} % von A und ${pb} % von B. Zerlegt man es in ${probe} gleiche Teile, dann ${ta === tb ? `haben beide Zettel ${ta} solche Teile` : `hat A ${ta} solche Teile und B ${tb}`}.` },
      { titel: "Beide zusammen", text: `Das gemeinsame Stück zählt nur einmal. ${level === 1 ? "Der Tisch hat" : "Die bedeckte Fläche hat"} so viele ${probe === 1 ? "Stücke" : "Teile"}:`, rechnung: [`${ta} + ${tb} − ${probe} = ${ts}`] },
      { titel: "Das gemeinsame Stück", text: probe === 1 ? `Es geht um ${bedeckt} Kästchen:` : `Es geht um ${bedeckt} Kästchen. So viele hat ein Teil, und so viele das gemeinsame Stück:`, rechnung: [`${bedeckt} : ${ts} = ${bedeckt / ts}`, ...(probe === 1 ? [] : [`${probe} · ${bedeckt / ts} = ${g}`])] },
      { titel: "Die Zettel", text: `A hat ${a} Kästchen, B hat ${b}. Zum Beispiel A mit ${zettel[0][2]} mal ${zettel[0][3]} und B mit ${zettel[1][2]} mal ${zettel[1][3]} Kästchen.` },
    ] : [
      { titel: "Der Tisch", text: `Der Tisch hat ${tisch} Kästchen. ${prozent} % davon sind bedeckt:`, rechnung: [`${tisch} · ${fmt(prozent / 100)} = ${bedeckt}`] },
      { titel: "Probieren", text: `Bei ${probe} gemeinsamen Kästchen hätte A ${ta} und B ${tb}. Bedeckt wären dann ${ts}.` },
      { titel: "Passend machen", text: `${mal === 1 ? "Das passt schon." : `Es muss ${fmt(mal)}-mal so viel sein.`} Also gemeinsam ${g}, A ${a} und B ${b}. Zum Beispiel A mit ${zettel[0][2]} mal ${zettel[0][3]} und B mit ${zettel[1][2]} mal ${zettel[1][3]} Kästchen.` },
    ],
    ...(level === 1 && pa !== pb ? { ueberraschung: "Dasselbe Stück ist für den kleinen Zettel viel und für den großen wenig." } : {}),
  });
}

export const zweiZettel = raetselBlock("knobel-proz-prozentwert", erzeuge);
