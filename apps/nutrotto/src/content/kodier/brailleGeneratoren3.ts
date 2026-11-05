/**
 * Welle 3, Brailleschrift:
 *  - zc2-braille-nummern-zuordnen (Z): Zellen den Punktnummern zuordnen
 *  - kodier-luecken-braille-muster (B, ZC3): wie viele Muster eine Zelle hat (6 oder 8 Punkte, manchmal Nutrottos Punktschrift mit 3 bis 10)
 *  - zc1-braille-namen-schreiben (E, mehrere Zellen): Namensschilder für Nutrottos Stofftiere und Roboter
 * Der Lückentext rechnet selbst (n Punkte, 2 hoch n); die Rückmeldungen stehen in brailleHilfe3.ts.
 */
import type { AufgabeB, AufgabeE, AufgabeZ } from "./aufgaben";
import { BRAILLE, BUCHSTABEN, punktNummern } from "./codes";
import type { Katalogeintrag } from "./katalog";
import { BRAILLE_MUSTER, BRAILLE_NUMMERN_ZUORDNEN } from "./brailleHilfe3";
import { zufall } from "./zufall";

// ---------------------------------------------------------------------------------------------------------------------
// Welche Punkte sind das? (Z)

const nummernText = (b: string) => `Punkte ${punktNummern(BRAILLE[b]).join(" ")}`;

const ZETTEL_RAHMEN: readonly string[] = [
  "Nutrotto hat fünf Zellen abgelesen. Die Zettel mit den Punktnummern sind durcheinander.",
  "Nutrotto liest Schilder in Brailleschrift. Die Zettel liegen durcheinander.",
  "Nutrotto soll Zellen und Zettel wieder zusammenlegen.",
];

function zc2BrailleNummernZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const gruppe = z.pick([BUCHSTABEN.slice(0, 10), BUCHSTABEN.slice(10, 20)]);
  const auswahl = z.auswahl(gruppe, 5);
  const links = auswahl.map((b, i) => ({ id: `z${i}`, anzeige: { art: "braille" as const, folge: [BRAILLE[b]], nummern: false } }));
  const rechts = z.mischen(auswahl.map((b, i) => ({ id: `n${i}`, anzeige: { art: "text" as const, text: nummernText(b) } })));
  z.pick(auswahl);
  return {
    id: BRAILLE_NUMMERN_ZUORDNEN,
    seed,
    format: "Z",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Welche Punkte sind das?",
    auftrag: `${z.pick(ZETTEL_RAHMEN)} Ordne jede Zelle dem Zettel mit ihren erhöhten Punkten zu.`,
    regel: { titel: "So sind die Punkte nummeriert:", schritte: ["Links von oben nach unten: 1, 2, 3.", "Rechts von oben nach unten: 4, 5, 6.", "Auf dem Zettel stehen die Nummern der erhöhten Punkte."] },
    tipps: [
      "Schau dir bei jeder Zelle an, wie viele Punkte erhöht sind. Das schließt schon einige Zettel aus.",
      "Links stehen von oben nach unten die Punkte 1, 2, 3. Rechts stehen von oben nach unten die Punkte 4, 5, 6.",
      "Fang mit der Zelle an, die die wenigsten erhöhten Punkte hat.",
    ],
    erklaerung: "Links zählen die Punkte 1, 2, 3 von oben nach unten, rechts 4, 5, 6. Die Anzahl der erhöhten Punkte schließt schon Zettel aus.",
    links,
    rechts,
    loesung: Object.fromEntries(auswahl.map((b, i) => [`z${i}`, rechts.find((r) => r.anzeige.text === nummernText(b))!.id])),
    hinweis: "Zähle bei jeder Zelle erst die erhöhten Punkte in der linken Spalte von oben nach unten, dann in der rechten.",
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Wie viele Muster hat eine Zelle? (B)

/** Wortliste (ohne die Lösung doppelt zu führen): Lösung n, 2, 2 hoch n, 2 hoch n minus 1 plus Fehlvorstellungen */
function zc3BrailleMuster(seed: number): AufgabeB {
  const z = zufall(seed);
  // Die Hälfte der Aufgaben hat die echte 6-Punkt-Zelle, ein Viertel die 8-Punkt-Zelle der Computer, der Rest Nutrottos
  // eigene Punktschrift mit 3, 4, 5, 7 oder 10 Punkten (damit sich 2 hoch n nicht auswendig merken lässt)
  const r = z.next();
  const art: "braille" | "computer" | "eigen" = r < 0.5 ? "braille" : r < 0.75 ? "computer" : "eigen";
  const n = art === "braille" ? 6 : art === "computer" ? 8 : z.pick([3, 4, 5, 7, 10]);
  const alle = 2 ** n;
  const loesung = [n, 2, alle, alle - 1].map(String);
  // n mal n, n mal 2, 2 hoch (n-1), eins zu viel und die Punktzahl einer anderen Zelle
  const ablenker = [n * n, 2 * n, alle / 2, alle + 1, n === 6 ? 8 : 6];
  const wortliste = z.mischen([...new Set([...loesung, ...ablenker.map(String)])]);
  const produkt = Array.from({ length: n }, () => "2").join(" · ");
  const rahmen =
    art === "computer"
      ? "Computer benutzen eine Braille-Zelle mit 8 Punkten, so viele wie ein Byte Bits hat."
      : art === "eigen"
        ? `Nutrotto erfindet eine eigene Punktschrift. Jede Zelle hat ${n} Punkte.`
        : "Nutrotto fragt sich, wie viele Zeichen in eine Braille-Zelle passen.";
  return {
    id: BRAILLE_MUSTER,
    seed,
    format: "B",
    station: "Zeichencodes",
    kompetenz: "ZC3",
    titel: "Wie viele Muster hat eine Zelle?",
    auftrag: `${rahmen} Vervollständige den Text.`,
    tipps: [
      "Wie viele Möglichkeiten hat ein einzelner Punkt?",
      "Bei zwei Punkten gibt es 2 · 2 = 4 Muster. Mit jedem weiteren Punkt wird die Zahl der Muster verdoppelt.",
      `Verdopple die Zahl 1 so oft, wie die Zelle Punkte hat. Das Muster ganz ohne erhöhten Punkt ist das Leerzeichen.`,
    ],
    erklaerung: `Jeder neue Punkt verdoppelt die Zahl der Muster: ${Array.from({ length: n }, (_, i) => 2 ** (i + 1)).join(", ")}.`,
    teile: [
      art === "eigen" ? "Eine Zelle von Nutrottos Punktschrift hat " : "Eine Braille-Zelle hat ",
      { luecke: 0 },
      " Punkte. Jeder Punkt ist erhöht oder flach, das sind ",
      { luecke: 1 },
      ` Möglichkeiten. Wenn man alle Punkte zusammen betrachtet, gibt es ${produkt} = `,
      { luecke: 2 },
      " verschiedene Muster. Das Muster ohne erhöhten Punkt ist ein Leerzeichen. Als Zeichen mit mindestens einem erhöhten Punkt bleiben ",
      { luecke: 3 },
      " übrig.",
    ],
    wortliste,
    loesung,
    // Die gezeichnete Zelle hat 6 Punkte; für die 8-Punkt-Zelle der Computer gibt es kein Bild, dann die Form als Text.
    buehne:
      art === "computer"
        ? { art: "text", text: "Computer-Braille: 2 Spalten mit je 4 Punkten" }
        : art === "eigen"
          ? { art: "text", text: `Nutrottos Zelle: ${n} Punkte` }
          : { art: "braille", folge: [[1, 1, 1, 1, 1, 1] as const] },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Namensschilder (E, mehrere Zellen)

/** Feste Liste kurzer Namen für Nutrottos Stofftiere und Roboter (keine Namen aus der Klasse). Viele mit doppeltem Buchstaben. */
const SCHILD_NAMEN = [
  "LAMA", "KOALA", "PANDA", "ZEBRA", "TIGER", "BIBER", "ESEL", "ENTE", "EULE", "HASE", "MAUS", "FUCHS", "ROBOT", "DODO", "KIWI", "YAK",
  "OKAPI", "WOLF", "VOGEL", "LUCHS", "DACHS", "TUKAN", "BOBO", "KIKI", "TOTO",
].filter((w, i, alle) => w.length >= 3 && w.length <= 5 && alle.indexOf(w) === i);

const SCHILD_RAHMEN: readonly ((name: string) => string)[] = [
  (n) => `Nutrotto stanzt Namensschilder für seine Stofftiere. Stelle den Namen ${n} ein, von links nach rechts.`,
  (n) => `Für Nutrottos Roboterregal fehlt ein Schild in Brailleschrift: ${n}. Stelle es ein.`,
  (n) => `Nutrotto schreibt den Namen ${n} in Brailleschrift.`,
];

function zc1BrailleNamenSchreiben(seed: number): AufgabeE {
  const z = zufall(seed);
  const wort = z.pick(SCHILD_NAMEN);
  const buchstaben = wort.split("");
  const doppelt = buchstaben.find((b, i) => buchstaben.indexOf(b) !== i);
  return {
    id: "zc1-braille-namen-schreiben",
    seed,
    format: "E",
    station: "Zeichencodes",
    kompetenz: "ZC1",
    titel: "Namensschilder in Brailleschrift",
    auftrag: z.pick(SCHILD_RAHMEN)(wort),
    tipps: [
      "Schreibe den Namen Buchstabe für Buchstabe. Jede Zelle ist ein Buchstabe.",
      "Suche jeden Buchstaben in der Braille-Tafel und hebe die passenden Punkte an. Mit den Zeichen-Knöpfen kannst du zurückgehen.",
      doppelt ? `Der Buchstabe ${doppelt} kommt mehrmals vor. Seine Zellen sehen gleich aus, du musst nur einmal nachschlagen.` : "Stelle zuerst die Zelle für den ersten Buchstaben ein, dann die für den zweiten, und so weiter.",
    ],
    erklaerung: "Jeder Buchstabe ist eine Zelle. In echter Brailleschrift steht vor einem großen Anfangsbuchstaben noch ein eigenes Zeichen.",
    geraet: "braille",
    wort,
    zielZellen: buchstaben.map((b) => BRAILLE[b]),
    tafel: "braille",
    tafelOffen: true,
  };
}

export const BRAILLE3_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: BRAILLE_NUMMERN_ZUORDNEN, format: "Z", kompetenz: "ZC2", station: "Zeichencodes", titel: "Welche Punkte sind das?", generator: zc2BrailleNummernZuordnen, reihenfolge: -1 },
  { id: BRAILLE_MUSTER, format: "B", kompetenz: "ZC3", station: "Zeichencodes", titel: "Wie viele Muster hat eine Zelle?", generator: zc3BrailleMuster },
  { id: "zc1-braille-namen-schreiben", format: "E", kompetenz: "ZC1", station: "Zeichencodes", titel: "Namensschilder in Brailleschrift", generator: zc1BrailleNamenSchreiben, reihenfolge: 2.5 },
];
