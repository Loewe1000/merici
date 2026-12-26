// knobel-flaeche-gleicher-umfang: ein Grundstück zwischen Rot und Blau aufteilen und dabei auf die Zäune achten.
import { knobelAufgabe, umfang, type Zelle } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, raetselBlock } from "../util-knobel5";
import { beruehrt, bilder, reiheOben, stellen, vollsteZeile, ziehe } from "./felder";
import { reihe } from "./suche";

/** Bild: R Rot, . Blau, _ gehört nicht zum Grundstück. In Stufe 2 geht es mit weniger roten Feldern nicht. */
export const GRUNDSTUECKE: Record<Level, string[]> = {
  1: bilder(`..../..../R.RR/RRRR .._./R.../R..R/RRRR ..._/..../R.RR/RRRR ..__/..../R..R/RRRR ..._/..._/..RR/RRRR ..._/...R/..RR/_RRR ...__/...../R..RR/RRRRR ...._/...._/..RRR/RRRRR
    ...__/...__/.R..R/RRRRR ...._/....R/..RRR/_RRRR ...._/...._/_R.RR/_RRRR ...__/...RR/...RR/__RRR`),
  2: bilder(`..../..../R..R/RRRR .._R/...R/...R/.RRR ..._/..../R..R/RRRR ..._/...R/...R/_RRR ...../...../R...R/RRRRR .._RR/....R/....R/..RRR ...._/...../R...R/RRRRR ...__/...__/....R/RRRRR
    ...._/....R/....R/_RRRR ...._/...._/_R..R/_RRRR ...__/...RR/....R/__RRR ...../...../....R/R...R/RRRRR .._RR/....R/....R/....R/..RRR ...._/...../....R/R...R/RRRRR
    ...__/...__/....R/....R/RRRRR ...._/....R/....R/....R/_RRRR ...._/...._/....R/_R..R/_RRRR ...__/...RR/....R/....R/__RRR ....../....../R....R/RRRRRR ..._RR/.....R/.....R/..RRRR
    ....._/....../R....R/RRRRRR ....__/....__/.....R/RRRRRR ....._/.....R/.....R/_RRRRR ....._/....._/_R...R/_RRRRR ....__/....RR/.....R/__RRRR`),
  3: bilder(`...R/...R/...R/RRRR ....R/....R/....R/RRRRR ....R/....R/R...R/RRRRR ...._/....R/R...R/RRRRR ...._/R...R/R...R/RRRRR ...__/....R/R...R/RRRRR ...._/R..._/R...R/RRRRR ...._/....R/RR..R/_RRRR
    ....R/....R/....R/....R/RRRRR ....R/....R/....R/R...R/RRRRR ....R/....R/R...R/R...R/RRRRR ....R/R...R/R...R/R...R/RRRRR .._.R/....R/....R/R..RR/RRRRR .._RR/....R/....R/...RR/RRRRR
    ...._/....R/....R/R...R/RRRRR ...._/....R/R...R/R...R/RRRRR ...._/R...R/R...R/R...R/RRRRR ...__/....R/....R/R...R/RRRRR ...__/....R/R...R/R...R/RRRRR ...__/...RR/R...R/R...R/RRRRR
    ...._/...._/R...R/R...R/RRRRR ...._/R..._/R...R/R...R/RRRRR ...R_/...R_/...RR/R...R/RRRRR ...__/...__/...RR/R...R/RRRRR ...__/...__/R..RR/R...R/RRRRR ...._/....R/....R/RR..R/_RRRR
    ...._/....R/R...R/RR..R/_RRRR ...._/R...R/R...R/RR..R/_RRRR ...._/...._/RR..R/_R..R/_RRRR ...R_/...R_/...RR/_R..R/_RRRR ...__/....R/....R/RRR.R/__RRR ...__/....R/R...R/RRR.R/__RRR
    .....R/.....R/.....R/RRRRRR .....R/.....R/R....R/RRRRRR .....R/R....R/R....R/RRRRRR ..._.R/.....R/R....R/RRRRRR ..._RR/.....R/....RR/RRRRRR ....._/.....R/R....R/RRRRRR
    ....._/R....R/R....R/RRRRRR ....R_/....RR/R....R/RRRRRR ....__/.....R/R....R/RRRRRR ....__/....RR/R....R/RRRRRR ....._/R...._/R....R/RRRRRR ....R_/....R_/....RR/RRRRRR
    ....__/....__/R...RR/RRRRRR ....._/.....R/RR...R/_RRRRR ....._/R....R/RR...R/_RRRRR ....R_/....R_/_...RR/_RRRRR ....__/.....R/RRR..R/__RRRR`),
};

const FELDER = (farbe: 0 | 1) => ({ m: "kaestchen", farbe }), ZAUN = (farbe: 0 | 1) => ({ m: "umfang", farbe });

function erzeuge(level: Level, rng: Rng): Draft {
  const bild = ziehe(rng, GRUNDSTUECKE[level]), rot = stellen(bild, "R"), blau = stellen(bild, "."), alle = [...rot, ...blau], r = rot.length;
  const mehr = umfang(rot) - umfang(blau), aussen = umfang(alle), rotAussen = (aussen + mehr) / 2, blauAussen = aussen - rotAussen;
  // Seiten eines roten Feldes am Außenrand
  const seiten = (z: Zelle) => 4 - alle.filter((q) => beruehrt(z, q)).length, zahl = (s: number) => rot.filter((z) => seiten(z) === s).length;
  const summanden = [3, 2, 1].filter((s) => zahl(s) > 0).map((s) => `${zahl(s)} · ${s}`);
  const { zeile, spalten } = vollsteZeile(rot), felder = (n: number, eins: string, mehrere: string) => `${n === 1 ? "ein" : fmt(n)} ${n === 1 ? eins : mehrere}`;
  // Tipp 3 zählt nur Felder, die zum Grundstück gehören
  const inReihe = alle.filter((z) => z[1] === zeile).map((z) => z[0]).sort((a, b) => a - b);
  const tipp3 = spalten.length === inReihe.length ? `In einer Lösung ist die ${reiheOben(zeile)} ganz rot.`
    : `In einer Lösung sind in der ${reiheOben(zeile)} ${spalten.length === 1 ? "das Feld" : "die Felder"} ${reihe(spalten.map((x) => inReihe.indexOf(x) + 1))} von links rot.`;
  const arten = [[3, "Feld mit 3 m", "Felder mit je 3 m"], [2, "Feld mit 2 m", "Felder mit je 2 m"], [1, "Feld mit 1 m", "Felder mit je 1 m"]] as const;
  return knobelAufgabe({
    frage: `Gib Rot genau ${fmt(r)} Felder, Blau bekommt den Rest. ${mehr ? `Rot soll trotzdem ${fmt(mehr)} m mehr Zaun brauchen als Blau.` : "Beide sollen gleich viel Zaun brauchen."}`,
    regelzeile: "Jedes Grundstück hängt zusammen und hat ringsum Zaun. Der Zaun dazwischen zählt bei beiden. Eine Feldseite ist 1 m lang.",
    brett: { art: "faerben", spalten: bild[0].length, zeilen: bild.length, farben: 1, palette: ["rot", "blau"], grund: true, rand: "zaun", ...(bild.join("").includes("_") ? { frei: stellen(bild, "_") } : {}) },
    regeln: [{ r: "soll", wert: FELDER(1), ziel: r, satz: "Rot hat {ist} {Feld|Felder}. Es sollen {soll} sein." }, { r: "beideZusammen" }, { r: "zaunUnterschied", mehr }],
    anzeige: [{ name: "Rot, Felder", wert: FELDER(1), ziel: r }, { name: "Rot, Zaun", wert: ZAUN(1), einheit: "m" }, { name: "Blau, Zaun", wert: ZAUN(0), einheit: "m" }],
    loesung: { art: "faerben", farben: bild.flatMap((z) => [...z].map((c) => (c === "R" ? 1 : 0))) },
    tipps: [
      level === 1 ? "Vergleiche die beiden. Wer hat mehr vom Außenrand?" : level === 2 ? "Der Zaun zwischen den beiden zählt bei Rot und bei Blau. Wer hat davon mehr?" : "Der gemeinsame Zaun kann es nicht sein. Woher kommt der Unterschied?",
      level === 1 ? "Ecken des Grundstücks sind wertvoll. Eine Ecke bringt gleich 2 m Außenrand."
        : level === 2 ? "Rot braucht genau die Hälfte vom Außenrand und hat wenig Felder. Welche Felder bringen am meisten Außenrand?"
          : `Vom Außenrand braucht Rot ${fmt(rotAussen)} m und Blau ${fmt(blauAussen)} m.`,
      tipp3,
    ],
    weg: [
      { titel: "Nur der Außenrand zählt", text: "Der Zaun zwischen den beiden zählt bei Rot und bei Blau gleich. Für den Unterschied ist er egal." },
      { titel: "Außenrand teilen", text: mehr ? `Außen herum sind es ${fmt(aussen)} m. Rot braucht davon ${fmt(mehr)} m mehr als Blau, also ${fmt(rotAussen)} m. Für Blau bleiben ${fmt(blauAussen)} m.` : `Außen herum sind es ${fmt(aussen)} m. Jeder braucht davon die Hälfte, also ${fmt(rotAussen)} m.` },
      { titel: "Felder wählen", text: `Rot nimmt hier ${reihe(arten.filter(([s]) => zahl(s) > 0).map(([s, eins, mehrere]) => felder(zahl(s), eins, mehrere)))} Außenrand.`, rechnung: [`${summanden.join(" + ")} = ${rotAussen}`] },
    ],
    ...(level === 3 ? { ueberraschungen: [{ text: "Blau hat {1} Felder und braucht {2} m Zaun. Rot hat nur {3} Felder und braucht {4} m.", werte: [FELDER(0), ZAUN(0), FELDER(1), ZAUN(1)] }] }
      : { ueberraschung: level === 1 ? "Rot hat weniger Platz als Blau und braucht trotzdem genauso viel Zaun." : "Mit weniger roten Feldern geht es auf diesem Grundstück nicht." }),
  });
}

export const zweiNachbarn = raetselBlock("knobel-flaeche-gleicher-umfang", erzeuge);
