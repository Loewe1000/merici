/**
 * Farbkodierung, Welle 4 (P3): „Der Hex-Detektiv“ (RG3, S).
 * Ein Hex-Farbcode ist gültig, wenn nach der Raute genau sechs Zeichen stehen und jedes eine Hex-Ziffer (0 bis 9, A bis F) ist.
 * Dann ist jeder Zweierblock eine Zahl von 00 bis FF. Jede Aufgabe entsteht rein aus einem Seed.
 * Je Antwort steht eine eigene Rückmeldung; die Fehlercodes stehen in zusammenfassung.ts (TAGS).
 */
import type { AufgabeS } from "./aufgaben";
import type { WeitererGenerator } from "./weitereGeneratoren";
import { zufall, type Zufall } from "./zufall";
import { ZIFFERN } from "./zahlen";

const ID = "rg3-hex-detektiv";
const STATION = "Farbmischer";

const seedFuer = (seed: number, id: string): number => {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (seed ^ h) >>> 0;
};

/** Buchstaben nach F, die in keinem Hex-Code vorkommen (O fehlt, damit es nicht mit der Null verwechselt wird) */
const BUCHSTABEN_NACH_F = "GHJKMPQRSTXYZ";

type Fehler = "zeichen" | "kurz" | "lang" | "farbwert";

const FEHLERCODE: Record<Exclude<Fehler, "farbwert">, string> = {
  zeichen: "hexcode-buchstabe-ueber-f",
  kurz: "hexcode-zu-kurz",
  lang: "hexcode-zu-lang",
};

const hexZeichen = (z: Zufall): string => ZIFFERN[z.int(0, 15)];

/** Sechs Hex-Ziffern; mindestens ein Buchstabe und mindestens eine Ziffer, kein Grau */
function gueltigerCode(z: Zufall, kind: "normal" | "nullVorn" | "doppelt" = "normal"): string {
  for (;;) {
    let s: string;
    if (kind === "doppelt") {
      // Doppelziffer-Falle: jeder Block hat zwei gleiche Ziffern, aber die Blöcke sind verschieden (nicht Grau)
      s = [0, 1, 2].map(() => ZIFFERN[z.int(0, 15)].repeat(2)).join("");
    } else {
      s = Array.from({ length: 6 }, () => hexZeichen(z)).join("");
      if (kind === "nullVorn") s = "0" + s.slice(1);
    }
    const bloecke = [s.slice(0, 2), s.slice(2, 4), s.slice(4, 6)];
    const grau = bloecke[0] === bloecke[1] && bloecke[1] === bloecke[2];
    if (!/[A-F]/.test(s) || !/[0-9]/.test(s) || grau) continue;
    if (kind === "doppelt" && !bloecke.every((b) => b[0] === b[1])) continue;
    if (kind === "doppelt" && new Set(bloecke).size < 3) continue;
    return s;
  }
}

/** Aus einem gültigen Code einen ungültigen machen */
function kaputt(z: Zufall, gut: string, art: Fehler): string {
  if (art === "zeichen") {
    const i = z.int(0, 5);
    // Mit Wahrscheinlichkeit 1/3 gleich zwei kaputte Stellen nebeneinander, wie bei „GG00FF“
    const doppelt = z.next() < 0.33 && i < 5;
    const b = () => BUCHSTABEN_NACH_F[z.int(0, BUCHSTABEN_NACH_F.length - 1)];
    const ersatz = doppelt ? b() + b() : b();
    return gut.slice(0, i) + ersatz + gut.slice(i + ersatz.length);
  }
  if (art === "kurz") {
    const i = z.int(1, 5);
    return gut.slice(0, i) + gut.slice(i + 1);
  }
  const i = z.int(1, 5);
  return gut.slice(0, i) + gut[i] + gut.slice(i);
}

function kaputtHinweis(art: Fehler, code: string): string {
  if (art === "zeichen") {
    const falsch = [...code.slice(1)].filter((c) => !ZIFFERN.includes(c));
    const einzeln = [...new Set(falsch)].join(" und ");
    return `In ${code} steckt das Zeichen ${einzeln}. Hex-Ziffern gehen nur von 0 bis F, danach kommt nichts mehr. Darum ist der Code ungültig.`;
  }
  const n = code.length - 1;
  if (art === "kurz") return `${code} hat nur ${n} Zeichen nach der Raute. Ein Farbcode braucht genau sechs, je zwei für Rot, Grün und Blau. Darum ist er ungültig.`;
  return `${code} hat ${n} Zeichen nach der Raute. Ein Farbcode braucht genau sechs, je zwei für Rot, Grün und Blau. Darum ist er ungültig.`;
}

const GUELTIG_HINWEIS = (code: string): string => `${code} ist gültig: sechs Zeichen, alle zwischen 0 und F. Suche einen Code, der eine Regel verletzt.`;
const NULL_HINWEIS = (code: string): string => `${code} ist gültig. Die 0 vorn ist eine Ziffer wie jede andere.`;
const DOPPELT_HINWEIS = (code: string): string =>
  `${code} ist gültig. Gleiche Ziffern in einem Block sind erlaubt. Erst wenn alle drei Blöcke gleich sind, wird die Farbe grau.`;

const KAPUTT_ERKLAERT: Record<Fehler, string> = {
  zeichen: "Hex-Ziffern gehen nur bis F. Ein anderer Buchstabe kommt in keinem Hex-Code vor.",
  kurz: "Ein Farbcode hat genau sechs Zeichen nach der Raute. Hier fehlt eines.",
  lang: "Ein Farbcode hat genau sechs Zeichen nach der Raute. Hier ist eines zu viel.",
  farbwert: "Ein Farbwert geht nur von 0 bis 255. Das ist in Hex 00 bis FF. 256 und mehr gibt es nicht.",
};

interface Option {
  text: string;
  hinweis: string;
  fehlercode: string;
}

const RAHMEN_UNGUELTIG: readonly string[] = [
  "Nutrotto stickt Cappys nach Bestellung. Eine Bestellung ist kaputt und ergibt keine Farbe. Welche?",
  "Nutrotto liest Farbcodes für seine Lampe vor. Ein Code ist kein gültiger Farbcode. Welcher?",
  "Cappy sortiert Farbzettel. Ein Zettel hat einen Code, den es nicht gibt. Welcher?",
];
const RAHMEN_GUELTIG: readonly string[] = [
  "Nutrotto stickt Cappys nach Bestellung. Nur eine Bestellung ist ein gültiger Farbcode. Welche?",
  "Cappy hat Farbzettel durcheinandergebracht. Nur ein Code ist ein echter Farbcode. Welcher?",
  "Nutrotto prüft vier Zettel für seine Lampe. Welcher Code ist gültig?",
];

function rg3HexDetektiv(seed: number): AufgabeS {
  const z = zufall(seedFuer(seed, ID));
  const modus = z.pick(["ungueltig", "ungueltig", "gueltig"] as const);
  let optionen: Option[];
  let richtigText: string;
  let auftrag: string;
  let erklaerung: string;
  let tipps: [string, string, string];

  if (modus === "ungueltig") {
    const art = z.pick(["zeichen", "kurz", "lang"] as const);
    const gut = gueltigerCode(z);
    const schlecht = "#" + kaputt(z, gut, art);
    const nullVorn = "#" + gueltigerCode(z, "nullVorn");
    const doppelt = "#" + gueltigerCode(z, "doppelt");
    let normal: string;
    do normal = "#" + gueltigerCode(z);
    while (normal === "#" + gut);
    // Der Ablenker mit dem Buchstaben nach F gehört nur zu „zeichen“; sonst ist die Länge der Fehler
    optionen = [
      { text: nullVorn, fehlercode: "hexcode-gueltig-gewaehlt", hinweis: NULL_HINWEIS(nullVorn) },
      { text: doppelt, fehlercode: "hexcode-gueltig-gewaehlt", hinweis: DOPPELT_HINWEIS(doppelt) },
      { text: normal, fehlercode: "hexcode-gueltig-gewaehlt", hinweis: GUELTIG_HINWEIS(normal) },
      { text: schlecht, fehlercode: "", hinweis: "" },
    ];
    richtigText = schlecht;
    auftrag = z.pick(RAHMEN_UNGUELTIG);
    erklaerung = KAPUTT_ERKLAERT[art];
    tipps = [
      "Ein Hex-Code hat sechs Zeichen nach der Raute.",
      "Erlaubt sind nur die Zeichen 0 bis 9 und A bis F.",
      "Zähle bei jeder Option die Zeichen und prüfe jedes einzelne.",
    ];
  } else {
    const gut = "#" + gueltigerCode(z);
    const gutPlus = new Set<string>([gut]);
    const bauen = (art: Fehler): string => {
      for (;;) {
        const basis = gueltigerCode(z);
        const t = "#" + kaputt(z, basis, art);
        if (!gutPlus.has(t)) {
          gutPlus.add(t);
          return t;
        }
      }
    };
    const arten = ["zeichen", "kurz", "lang"] as const;
    optionen = arten.map((art) => {
      const text = bauen(art);
      return { text, fehlercode: FEHLERCODE[art], hinweis: kaputtHinweis(art, text) };
    });
    optionen.push({ text: gut, fehlercode: "", hinweis: "" });
    richtigText = gut;
    auftrag = z.pick(RAHMEN_GUELTIG);
    erklaerung = "Gültig sind genau sechs Zeichen nach der Raute, jedes von 0 bis F. Die anderen drei verletzen je eine Regel.";
    tipps = [
      "Ein Hex-Code hat sechs Zeichen nach der Raute.",
      "Erlaubt sind nur die Zeichen 0 bis 9 und A bis F.",
      "Zähle bei jeder Option die Zeichen und prüfe jedes einzelne.",
    ];
  }

  const bunt = z.mischen(optionen).map((o, i) => ({
    id: `o${i}`,
    anzeige: { art: "text" as const, text: o.text },
    text: o.text,
    ...(o.text === richtigText ? {} : { hinweis: o.hinweis, fehlercode: o.fehlercode }),
  }));
  return {
    id: ID,
    seed,
    format: "S",
    station: STATION,
    kompetenz: "RG3",
    titel: "Der Hex-Detektiv",
    auftrag,
    tipps,
    erklaerung,
    reiz: { art: "text", text: modus === "gueltig" ? "Welcher Code ist gültig?" : "Welcher Code ist ungültig?" },
    ohneBuehne: true,
    optionen: bunt,
    richtig: bunt.find((o) => o.text === richtigText)!.id,
    tafel: "hex",
    hinweis: "Prüfe jede Antwort Regel für Regel: sechs Zeichen nach der Raute, nur 0 bis 9 und A bis F.",
  };
}

export const FARB4_EINTRAEGE: readonly WeitererGenerator[] = [
  { id: ID, format: "S", kompetenz: "RG3", station: STATION, titel: "Der Hex-Detektiv", generator: rg3HexDetektiv, reihenfolge: 5.5 },
];
