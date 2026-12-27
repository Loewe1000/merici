// knobel-koerper-pyramiden: Die Gummihaut. Über Punkte am Würfel spannt sich eine Haut, sie soll genau einen bestimmten Teil des Würfels einschließen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { allePunkte, anteil, type HautBrett, huelle, type Punkt3, pyramiden, volumen } from "@schule/luecken/src/content/knobel/art-haut";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";

/** feste Punkte : gesuchter Teil in 48steln : eine Lösung, zuerst der Platz für Tipp 3. 3 bis 43 Lösungen; jeder Eintrag steht für alle Drehungen und Spiegelungen des Würfels */
const LISTEN = [`020.001:8:022.200 012.020:8:000.200 100.202:8:002.020 022.010:8:002.200 001.022:8:020.200 122.020:8:000.200 120.000:8:002.200 021.000:8:002.200 002.120:8:000.200
  012.200:8:000.020 222.100:8:001.020 020.102:8:000.200 221.002:8:000.020 220.012:8:000.020 201.020:8:000.002 201.022:8:000.002 101.011:4:000.220 101.110:4:000.022
  121.211:4:000.022 220.101:8:000.022 100.102:8:020.220 021.121:4:000.002 201.101:4:020.022 112.212:4:000.020 011.001:4:200.202 112.122:4:000.200 212.211:4:000.020
  121.120:4:000.200 112.102:4:000.200 120.110:4:002.202`, `202.210:16:000.002.020 012.020:16:200.000.202 100.220:16:022.002.020 010.222:16:002.000.200 020.212:16:002.000.022 002.221:16:020.000.022 102.120:16:000.022.200
  021.201:16:000.002.220 100.120:16:022.000.202 201.221:16:000.002.020 101.222:16:022.000.220 110.222:16:022.000.202 002.222:18:021.000.210 002.200:18:212.000.021
  100.220:18:202.001.022 100.202:18:220.001.022 000.002:18:122.020.201 200.220:18:021.000.102 002.210:18:000.020.122 022.210:18:000.020.102 000.022:20:202.001.220
  002.200:20:020.000.122 002.222:20:020.000.201 002.020:20:200.000.122 002.202:20:000.021.220 002.022:20:000.120.202 200.220:20:000.012.202 000.002:20:020.122.200
  000.222:20:002.020.201 022.200:20:000.102.220 002.220:20:000.021.202 020.202:20:000.012.220`, `210.121.211:12:001.010.012 112.212.101:12:001.021.210 112.001.101:12:010.021.210 112.211.102:12:001.021.100 210.012:12:001.021.212 201.021:12:001.120.122
  120.021:12:001.100.212 122.221:12:001.010.201 001.100:12:012.120.212 102.012:12:010.100.221 221.212:12:001.021.100 100.201:12:001.120.122 010.021:12:001.210.212
  010.100:12:012.102.221 122.021:12:001.102.210 210.120:12:001.012.212 021.221.110:16:001.012.201 211.102.100:16:001.120.122 120.100.211:16:001.102.122
  021.112.001:16:010.201.221 201.021.112:16:001.010.221 100.011.122:16:102.120.201 211.010.110:12:012.102.122 112.101.122:12:010.012.210 021.121.211:12:001.100.102
  011.021.101:12:010.210.212 121.101.201:12:010.012.210 101.102.110:12:001.021.221 121.101.122:12:010.012.210 211.011.221:12:021.100.102`].map((t) => t.split(/\s+/));
const ZAHL = ["", "", "zwei", "drei", "vier", "fünf", "sechs"];

/** eine der 48 Lagen des Würfels: Achsen vertauschen und spiegeln */
function lage(rng: Rng): (p: string) => Punkt3 {
  const achse = shuffle(rng, [0, 1, 2]), dreh = [rng() < 0.5, rng() < 0.5, rng() < 0.5];
  return (p) => achse.map((a, i) => (dreh[i] ? 2 - Number(p[a]) : Number(p[a]))) as Punkt3;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [f, teile, m] = pick(rng, LISTEN[level - 1]).split(":"), zu = lage(rng), fest = f.split(".").map(zu), muster = m.split(".").map(zu), soll = Number(teile), n = fest.length + muster.length, wie = anteil(soll);
  const brett: HautBrett = { art: "haut", punkte: n, fest, soll, tipp: muster[0], ...(level === 3 ? { ohneEcken: true as const } : {}) }, loesung = { art: "haut" as const, punkte: muster };
  const p = allePunkte(brett, loesung), einzeln = pyramiden(p, huelle(p)).map((v) => volumen(v.map((i) => p[i])));
  return knobelAufgabe({
    frage: `Setze noch ${ZAHL[muster.length]} Punkte. Die Haut, die sich über alle ${ZAHL[n]} Punkte spannt, soll genau ${wie} des Würfels einschließen.`,
    regelzeile: `Jeder Punkt muss eine Ecke der Haut sein.${level === 3 ? " Die acht Ecken des Würfels sind gesperrt." : ""}`,
    brett, loesung, regeln: [{ r: "haut.ecken" }, { r: "haut.anteil" }], formeln: true, ablauf: { dauer: 3, wann: "geloest" },
    tipps: [
      ["Suche dir drei Punkte auf einer Seite des Würfels. Wie groß ist das Dreieck, wie hoch liegt der vierte Punkt?", "Zerlege die Haut in Gedanken in zwei Pyramiden. Wie groß darf jede sein?", "Suche eine Ebene, in der möglichst viele Kanten- und Seitenmitten liegen. Dort ist Platz für eine Grundfläche."][level - 1],
      ["Eine halbe Seite als Grundfläche und die ganze Höhe geben genau 1/6. Halbe Grundfläche oder halbe Höhe geben die Hälfte davon.", "Vier Punkte in einer Ebene geben eine große Grundfläche. Der fünfte ist dann die Spitze.", "Wähle vier Punkte in einer Ebene. Die übrigen sind Spitzen, jede gehört zu einer eigenen Pyramide."][level - 1],
      "Bei einer Lösung sitzt auf dem markierten Platz ein Punkt.",
    ],
    weg: level === 1 ? [
      { titel: "Pyramide", text: "Die Kante des Würfels ist 1. Der Anteil einer Pyramide ist dann", rechnung: ["1/3 · Grundfläche · Höhe"] },
      { titel: "Was gebraucht wird", text: `Für ${wie} muss Grundfläche mal Höhe so groß sein`, rechnung: [`3 · ${wie} = ${anteil(soll * 3)}`] },
      { titel: "Suchen", text: "Mit den festen Punkten eine Grundfläche legen und den letzten Punkt in der passenden Höhe setzen. Eine Lösung siehst du oben." },
    ] : [
      { titel: "Zerlegen", text: "Jede Haut lässt sich in Dreieckspyramiden mit derselben Spitze schneiden. Für jede gilt", rechnung: ["1/3 · Grundfläche · Höhe"] },
      { titel: "Diese Lösung", text: "So groß sind die Teile", rechnung: [`${einzeln.map(anteil).join(" + ")} = ${wie}`] },
      { titel: "Passt es nicht", text: "Dann verschiebt man eine Spitze oder eine Ecke der Grundfläche und vergleicht wieder." },
    ],
    ueberraschung: ["Verschiebst du die Spitze parallel zur Grundfläche, bleibt der Inhalt gleich.", "Mehr als die Hälfte des Würfels schafft eine Haut über fünf Punkten nie.", "Die Haut über die sechs Seitenmitten schließt genau 1/6 des Würfels ein."][level - 1],
  });
}
export const koerperPyramiden = raetselBlock("knobel-koerper-pyramiden", erzeuge);
