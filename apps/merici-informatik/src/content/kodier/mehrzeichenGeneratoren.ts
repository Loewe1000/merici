/**
 * Generatoren, die den Baustein „Mehrzeichen-Einstellen“ (mehrzeichen.ts) benutzen: ein Wort Zeichen für Zeichen einstellen.
 * Neue Geräte (Morse-Satz, Braille mehrere Zellen) bauen ihre Aufgabe genauso: `wort`, die Ziel-Liste (`zielCodes` oder
 * `zielZellen`) und der Rest wie bei jeder E-Aufgabe; Prüfung, Oberfläche und Lösungsweg kommen vom Baustein.
 */
import type { AufgabeE } from "./aufgaben";
import { WINKER } from "./codes";
import { winkerReihe } from "./winkerHilfe";
import { zufall } from "./zufall";
import type { Katalogeintrag } from "./katalog";

const WOERTER_2 = ["AM", "AN", "DA", "ER", "ES", "IM", "JA", "SO", "WO", "ZU", "UM", "OB", "AB", "IN", "OH", "EI"];
const WOERTER_3 = [
  "WEG", "HUT", "BAD", "TOR", "MUT", "ROT", "GAS", "EIS", "OHR", "ARM", "TAG", "KUH", "VOR", "ZUG", "BUS", "SAG", "NEU", "RAD", "TON", "ZEH",
];
const WOERTER_4 = [
  "WIND", "ZEIT", "WELT", "TAXI", "HAUS", "VASE", "LUFT", "KOCH", "WAND", "JAHR", "QUIZ", "TEXT", "HEXE", "PFAD", "CODE", "BYTE", "ZAHL", "JUNI", "POST", "PUMA",
];

const WINKER_WORT_RAHMEN: readonly ((wort: string) => string)[] = [
  (w) => `Nutrotto steht auf dem Gipfel und will seinem Freund das Wort ${w} zuwinken.`,
  (w) => `Nutrotto winkt vom Berg zur Hütte hinüber und sendet das Wort ${w}.`,
  (w) => `Nutrotto signalisiert über das Tal das Wort ${w}.`,
];

/** ZC1 · E: Ein Wort mit den Winkerarmen senden, Zeichen für Zeichen (2 bis 4 Buchstaben, nie derselbe Buchstabe zweimal hintereinander). */
export function zc1WinkerWort(seed: number): AufgabeE {
  const z = zufall(seed);
  const art = z.int(0, 7);
  const wort = z.pick(art === 0 ? WOERTER_2 : art <= 5 ? WOERTER_3 : WOERTER_4);
  const rahmen = z.pick(WINKER_WORT_RAHMEN);
  const buchstaben = wort.split("");
  return {
    id: "zc1-winker-wort-senden",
    seed,
    format: "E",
    station: "Zeichencodes",
    kompetenz: "ZC1",
    titel: "Ein Wort winken",
    auftrag: `${rahmen(wort)} Stelle seine Arme ein.`,
    tipps: [
      "Winke ein Zeichen nach dem anderen. Suche jeden Buchstaben auf der Tafel.",
      "Stelle bei jedem Zeichen zuerst den Arm links im Bild ein, dann den Arm rechts im Bild. Mit den Zeichen-Knöpfen kannst du zurückgehen.",
      winkerReihe(buchstaben[0]),
    ],
    erklaerung: "Jedes Zeichen hat seine eigene Figur. Die Reihenfolge der Figuren ist die Reihenfolge der Buchstaben.",
    geraet: "winker",
    wort,
    zielPaare: buchstaben.map((b) => WINKER[b]),
    tafel: "winker",
    tafelOffen: true,
  };
}

export const MEHRZEICHEN_EINTRAEGE: readonly (Omit<Katalogeintrag, "format"> & { format: "E" })[] = [
  { id: "zc1-winker-wort-senden", format: "E", kompetenz: "ZC1", station: "Zeichencodes", titel: "Ein Wort winken", generator: zc1WinkerWort, reihenfolge: 2.5 },
];
