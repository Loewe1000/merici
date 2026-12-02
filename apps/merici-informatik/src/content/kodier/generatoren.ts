/**
 * Generatoren der Beispielaufgaben, je Format eine (docs/KODIERWELT.md, Abschnitt 5). Jeder Generator macht aus einem
 * Seed eine vollständige Aufgabe samt Lösung und Tipps. Dieselbe Zahl liefert immer dieselbe Aufgabe.
 * Tipps sind gestuft: 1 Richtung, 2 Vorgehen, 3 fast die Lösung. Auftrag und Tipps verraten nie das Ergebnis.
 */
import type {
  Aufgabe,
  AufgabeB,
  AufgabeE,
  AufgabeF,
  AufgabeR,
  AufgabeS,
  AufgabeT,
  AufgabeZ,
  Anzeige,
  Format,
} from "./aufgaben";
import { jg10TeilschritteOrdnen } from "./kapitel/jg10-1-algorithmen-vertiefen";
import { codierTracetabelle } from "./kapitel/codier-3-textprogrammierung";
import { WINKER, morseWort } from "./codes";
import { WINKER_REIHEN_TIPP } from "./winkerHilfe";
import { zufall } from "./zufall";
import { STELLENWERTE, divisionsZeilen, restZiffern, zuBasis, type DivisionsZeile } from "./zahlen";

/**
 * Für Z: Fünf Wörter mit gleicher Länge und gleichem Anfangsbuchstaben. So helfen weder Zählen noch der erste
 * Buchstabe; man muss die Morsefolge wirklich Schritt für Schritt lesen. Alle Wörter haben vier Buchstaben.
 */
const MORSE_GRUPPEN: Readonly<Record<string, readonly string[]>> = {
  B: ["BAUM", "BERG", "BILD", "BLUT", "BOOT", "BROT", "BAND", "BANK", "BART", "BEIL", "BEIN", "BETT"],
  F: ["FALL", "FARM", "FELD", "FELS", "FEST", "FILM", "FLUG", "FUND", "FUNK", "FUSS"],
  G: ["GABE", "GANG", "GANS", "GAST", "GELD", "GIFT", "GLAS", "GLUT", "GOLD", "GOLF", "GRAD", "GRAS", "GRAU"],
  H: ["HAUS", "HAUT", "HALS", "HAND", "HERR", "HERZ", "HEIM", "HEMD", "HOLZ", "HUND"],
  K: ["KAMM", "KAUF", "KERN", "KIND", "KINO", "KLEE", "KOCH", "KOPF", "KORN", "KURS", "KURZ", "KUSS"],
  L: ["LAMM", "LAND", "LAUF", "LAUT", "LEIM", "LIED", "LOCH", "LOHN", "LUFT", "LUST"],
  M: ["MEER", "MOND", "MAUS", "MARK", "MARS", "MAST", "MANN", "MEHL", "MINE", "MIST"],
  R: ["RAND", "RANG", "RAUM", "REIF", "REIS", "RIND", "RING", "ROCK", "ROHR", "ROSE", "RUHE", "RUND"],
  S: ["SAND", "SEIL", "SALZ", "SAFT", "SIEG", "SITZ", "SOFA", "SOHN", "STAB", "STAR", "STOP"],
  T: ["TIER", "TURM", "TAXI", "TEAM", "TEST", "TEXT", "TANZ", "TANK", "TEIG"],
  W: ["WALD", "WAND", "WIND", "WORT", "WOLF", "WURM", "WELT", "WERK", "WEIN", "WAHL"],
};
const WOERTER_WINKER = [
  "WEG", "ZOO", "HUT", "BAD", "TOR", "MUT", "SEE", "ROT", "GAS", "EIS", "OHR", "ARM", "TAG", "KUH", "VOR", "ZUG",
  "WIND", "ZEIT", "WELT", "YOGA", "TAXI", "HAUS", "VASE", "LUFT", "KOCH", "WAND", "BOOT", "NUSS", "JAHR", "QUIZ",
  "TEXT", "HEXE", "PFAD", "CODE", "BYTE", "ZAHL", "JUNI", "FUCHS", "WACHS", "VOGEL",
  "PAAR", "PILZ", "POST", "PUMA", "PIXEL", "PANDA", "QUARK",
];

const BASIS_NAME: Readonly<Record<number, string>> = { 2: "Binärsystem", 16: "Hexadezimalsystem" };

/** Z · ZC2: Morsefolgen den Wörtern zuordnen (mit immer sichtbarer Tafel). Alle Wörter sind gleich lang und beginnen gleich. */
export function erzeugeZ(seed: number): AufgabeZ {
  const z = zufall(seed);
  const buchstabe = z.pick(Object.keys(MORSE_GRUPPEN));
  const woerter = z.auswahl(MORSE_GRUPPEN[buchstabe], 5);
  const links = woerter.map((w, i) => ({ id: `m${i}`, anzeige: { art: "morse" as const, code: morseWort(w) } }));
  const rechtsReihe = z.mischen(woerter.map((w, i) => ({ id: `w${i}`, anzeige: { art: "text" as const, text: w } })));
  const loesung = Object.fromEntries(woerter.map((_, i) => [`m${i}`, `w${i}`]));
  return {
    id: "zc2-morse-zuordnen",
    seed,
    format: "Z",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Wer funkt da?",
    auftrag: `Nutrotto empfängt fünf Funksprüche. Jeder ist ein Wort mit vier Buchstaben, alle beginnen mit ${buchstabe}. Ordne jede Morsefolge dem richtigen Wort zu.`,
    tipps: [
      "Lies jede Folge Buchstabe für Buchstabe. Ein größerer Abstand trennt zwei Buchstaben.",
      "Suche den zweiten, dritten und vierten Buchstaben in der Tafel. Der erste Buchstabe ist bei allen Wörtern gleich.",
      "Fang mit der kürzesten Folge an. Sie hat die wenigsten Zeichen, darum passen nur wenige Wörter. Streiche, was du zugeordnet hast.",
    ],
    erklaerung: "Alle Wörter haben vier Buchstaben und beginnen gleich. Darum musst du jede Gruppe wirklich lesen.",
    links,
    rechts: rechtsReihe,
    loesung,
    tafel: "morse",
    tafelOffen: true,
  };
}

/** E · BI2: Zahl mit der Schalterreihe einstellen (dezimal nach binär). */
export function erzeugeE(seed: number): AufgabeE {
  const z = zufall(seed);
  const ziel = z.int(20, 250);
  const bin = zuBasis(ziel, 2, 8);
  const gewichte = STELLENWERTE.filter((_, i) => bin[i] === "1");
  const groesster = gewichte[0];
  return {
    id: "bi2-schalter-einstellen",
    seed,
    format: "E",
    station: "Schalterreihe",
    kompetenz: "BI2",
    titel: "Die Zahl einschalten",
    auftrag: `Nutrottos Lichterkette soll die Zahl ${ziel} zeigen. Stelle sie mit den Schaltern ein.`,
    regel: { titel: "So funktionieren die Schalter:", schritte: ["Jeder Schalter ist ein Bit: aus ist 0, an ist 1.", "Eine leuchtende Lampe zählt mit ihrem Stellenwert."] },
    tipps: [
      "Fang links bei der größten Lampe an: Passt ihr Stellenwert noch in die Zahl?",
      "Wenn ein Stellenwert passt, schalte ihn ein und ziehe ihn von der Zahl ab. Mit dem Rest machst du weiter. Unter den Lampen steht jetzt, was gerade leuchtet.",
      `${groesster} passt in ${ziel}. Was bleibt übrig, wenn du ${groesster} abziehst? Schalte dann den größten Stellenwert ein, der noch in den Rest passt.`,
    ],
    erklaerung: "Wie jede Binärzahl besteht das Muster nur aus 0 und 1. Nur die eingeschalteten Schalter zählen mit ihrem Stellenwert.",
    geraet: "schalter",
    stellen: 8,
    ziel,
    start: new Array(8).fill(0),
  };
}

/** T · ZC2: Winkerfiguren lesen und das Wort tippen. */
export function erzeugeT(seed: number): AufgabeT {
  const z = zufall(seed);
  const wort = z.pick(WOERTER_WINKER);
  return {
    id: "zc2-winker-lesen",
    seed,
    format: "T",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Nutrotto winkt",
    auftrag: "Nutrotto winkt dir von weitem ein Wort zu, Figur für Figur von links nach rechts. Lies jede Figur mit der Tafel und tippe das Wort.",
    tipps: [
      "Lies die Figuren einzeln, von 1 an. Schau erst auf den Arm links im Bild, dann auf den Arm rechts im Bild.",
      WINKER_REIHEN_TIPP,
      "Suche auf der Tafel zuerst alle Figuren, bei denen der Arm links im Bild genauso steht. Dann entscheidet der Arm rechts im Bild.",
    ],
    erklaerung: "Lies jede Figur einzeln mit der Tafel. Achte darauf, welcher Arm links und welcher rechts im Bild ist.",
    reiz: [{ art: "winker", folge: wort.split("").map((b) => WINKER[b]) }],
    eingabe: { label: "Das Wort", platzhalter: "", art: "text" },
    erwartet: [wort],
    tafel: "winker",
    tafelOffen: true,
  };
}

/**
 * F · BI2: Eine Stelle der Rechnung ist falsch: eine Zeile der Divisionsmethode oder das Ergebnis darunter.
 * Im Binärsystem gibt es vier Fehlerarten, gleichmäßig verteilt: ein falscher Rest, ein falscher Quotient (die Zeilen
 * darunter rechnen mit ihm stimmig weiter, gesucht ist die erste Zeile mit misslungener Probe), das Ergebnis von oben
 * nach unten gelesen und das Ergebnis ohne den letzten Rest (die führende 1 fehlt). Im Hexadezimalsystem bleibt es bei
 * falschem Rest und falsch gelesenem Ergebnis. Die Tabelle hat immer genauso viele Zeilen wie die richtige.
 */
export function erzeugeF(seed: number, basis = 2): AufgabeF {
  const z = zufall(seed);
  const zahl = basis === 2 ? z.int(30, 125) : z.int(30, 255);
  const richtigeZeilen = divisionsZeilen(zahl, basis);
  const richtig = restZiffern(richtigeZeilen);
  const umgekehrt = [...richtig].reverse().join("");
  const anzahl = richtigeZeilen.length;
  const bitLaenge = (n: number): number => (n > 0 ? zuBasis(n, 2).length : 0);
  type Art = "rest-falsch" | "quotient-falsch" | "reste-falsch-gelesen" | "letzter-rest-vergessen";
  let fehlerCode: Art;
  let fehlerIndex = 0;
  let falscherQuotient = 0;
  if (basis === 2) {
    const reihe: Art[] = ["reste-falsch-gelesen", "letzter-rest-vergessen", "quotient-falsch", "rest-falsch"];
    fehlerCode = reihe[Math.abs(seed) % 4];
    if (fehlerCode === "reste-falsch-gelesen" && umgekehrt === richtig) fehlerCode = "rest-falsch";
    if (fehlerCode === "quotient-falsch") {
      // Zeile mit einem anderen Quotienten gleicher Bitlänge suchen, damit die Zeilenzahl gleich bleibt
      let gefunden = false;
      for (const i of z.mischen(Array.from({ length: anzahl - 1 }, (_, k) => k))) {
        const q = richtigeZeilen[i].quotient;
        const kandidaten = [q + 1, q - 1].filter((k) => k >= 1 && bitLaenge(k) === bitLaenge(q));
        if (kandidaten.length) {
          fehlerIndex = i;
          falscherQuotient = z.pick(kandidaten);
          gefunden = true;
          break;
        }
      }
      if (!gefunden) fehlerCode = "rest-falsch";
    }
  } else {
    fehlerCode = seed % 3 === 0 && umgekehrt !== richtig ? "reste-falsch-gelesen" : "rest-falsch";
  }
  if (fehlerCode === "reste-falsch-gelesen" || fehlerCode === "letzter-rest-vergessen") fehlerIndex = anzahl;
  if (fehlerCode === "rest-falsch") fehlerIndex = z.int(0, anzahl - 1);
  const bauen = (): DivisionsZeile[] => {
    const zeilen: DivisionsZeile[] = [];
    let dividend = zahl;
    for (let i = 0; dividend > 0 || i === 0; i++) {
      const richtigerQuotient = Math.floor(dividend / basis);
      let quotient = richtigerQuotient;
      let rest = dividend % basis;
      if (i === fehlerIndex && fehlerCode === "rest-falsch") {
        const anders = z.int(0, basis - 2);
        rest = anders >= rest ? anders + 1 : anders;
      }
      if (i === fehlerIndex && fehlerCode === "quotient-falsch") quotient = falscherQuotient;
      zeilen.push({ dividend, divisor: basis, quotient, rest });
      // Bei falschem Rest rechnen die Folgezeilen mit der richtigen Kette weiter (genau eine gezeigte Stelle ist falsch);
      // bei falschem Quotienten rechnen sie mit ihm weiter (die Probe geht nur in dieser einen Zeile nicht auf).
      dividend = quotient;
      if (zeilen.length > 12) break;
    }
    return zeilen;
  };
  let zeilen = bauen();
  if (zeilen.length !== anzahl) zeilen = bauen();
  const richtigeZeile = richtigeZeilen[Math.min(fehlerIndex, anzahl - 1)];
  // Das Ergebnis passt immer zur gezeigten Tabelle (aus den gezeigten Resten gebildet), außer bei den beiden Lesefehlern:
  // sonst bliebe es mehrdeutig, weil zwei Stellen nicht zusammenpassen.
  const ergebnis =
    fehlerCode === "reste-falsch-gelesen" ? umgekehrt : fehlerCode === "letzter-rest-vergessen" ? richtig.slice(1) : restZiffern(zeilen);
  const system = BASIS_NAME[basis] ?? `System zur Basis ${basis}`;
  // Nur der Grund: Falsch und richtig zeigt das Lösungsbild schon
  const erklaerung =
    fehlerCode === "reste-falsch-gelesen"
      ? "Die Reste werden von unten nach oben gelesen, nicht von oben nach unten."
      : fehlerCode === "letzter-rest-vergessen"
        ? "Auch der letzte Rest ist eine Stelle. Er steht ganz vorn im Ergebnis."
        : fehlerCode === "quotient-falsch"
          ? `Die Probe zeigt es: Quotient · ${basis} + Rest muss den Dividenden ergeben. Die Zeilen darunter rechnen mit dem falschen Quotienten stimmig weiter.`
          : `Die Probe zeigt es: Quotient · ${basis} + Rest ergibt hier nicht den Dividenden. Das Ergebnis passt zu den gezeigten Resten.`;
  return {
    id: basis === 2 ? "bi2-fehler-finden" : `hx2-fehler-finden-${basis}`,
    seed,
    format: "F",
    art: "division",
    station: basis === 2 ? "Schalterreihe" : "Hexpult",
    kompetenz: basis === 2 ? "BI2" : "HX2",
    titel: "Wo steckt der Fehler?",
    auftrag: `Nutrotto hat ${zahl} mit der Divisionsmethode ins ${system} umgerechnet und sich einmal vertan. Welche Stelle ist falsch?`,
    regel: { titel: "So suchst du den Fehler:", schritte: ["Genau eine Stelle ist falsch: eine Zeile oder das Ergebnis darunter."] },
    tipps: [
      "Prüfe die Zeilen nacheinander von oben. Rechne jede Division nach.",
      `Mache bei jeder Zeile die Probe: Quotient mal ${basis} plus Rest muss den Dividenden ergeben. Suche die erste Zeile, in der das nicht aufgeht.`,
      "Geht in jeder Zeile die Probe auf, liegt der Fehler im Ergebnis. Lies die Reste von unten nach oben und vergleiche Stelle für Stelle: Stimmen die Reihenfolge und die Zahl der Stellen?",
    ],
    erklaerung,
    zahl,
    basis,
    zeilen,
    fehlerIndex,
    fehlerCode,
    richtigeZeile,
    ergebnis,
  };
}

export const FARBEN: readonly { name: string; rgb: readonly [number, number, number] }[] = [
  { name: "Rot", rgb: [255, 0, 0] },
  { name: "Dunkelrot", rgb: [140, 9, 20] },
  { name: "Orange", rgb: [250, 178, 96] },
  { name: "Gelb", rgb: [255, 255, 0] },
  { name: "Olivgrün", rgb: [110, 120, 10] },
  { name: "Grün", rgb: [0, 255, 0] },
  { name: "Hellgrün", rgb: [140, 220, 100] },
  { name: "Dunkelgrün", rgb: [20, 110, 50] },
  { name: "Mint", rgb: [150, 255, 200] },
  { name: "Türkis", rgb: [40, 200, 190] },
  { name: "Cyan", rgb: [0, 255, 255] },
  { name: "Hellblau", rgb: [130, 190, 240] },
  { name: "Blau", rgb: [0, 0, 255] },
  { name: "Dunkelblau", rgb: [20, 40, 140] },
  { name: "Lila", rgb: [140, 60, 180] },
  { name: "Magenta", rgb: [255, 0, 255] },
  { name: "Rosa", rgb: [245, 160, 200] },
  { name: "Braun", rgb: [120, 70, 30] },
  { name: "Schwarz", rgb: [0, 0, 0] },
  { name: "Dunkelgrau", rgb: [64, 64, 64] },
  { name: "Grau", rgb: [128, 128, 128] },
  { name: "Hellgrau", rgb: [200, 200, 200] },
  { name: "Weiß", rgb: [255, 255, 255] },
];
export type FarbEintrag = (typeof FARBEN)[number];
export const farbAbstand = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const abstand = farbAbstand;
/** Index der größten Grundfarbe, oder −1 bei Gleichstand (Grau). */
const hauptkanal = (rgb: readonly number[]) => {
  const groesster = Math.max(...rgb);
  const kanaele = rgb.flatMap((w, i) => (w === groesster ? [i] : []));
  return kanaele.length === 1 ? kanaele[0] : -1;
};
const KANAL_NAMEN = ["Rot", "Grün", "Blau"] as const;

/**
 * Falsche Farben zu einer Zielfarbe: Alle Karten sind paarweise deutlich verschieden (mindestens 120, nur wenn das nicht
 * reicht 80), und mindestens eine hat denselben größten Kanal wie die Zielfarbe, damit „größter Wert“ allein nicht reicht.
 * Gleich für Auswahl nach Zahlen (RG1) und nach Hex-Code (RG3).
 */
export function ablenkerFarben(z: ReturnType<typeof zufall>, ziel: FarbEintrag, anzahl = 3): FarbEintrag[] {
  const weit = FARBEN.filter((f) => f !== ziel && abstand(f.rgb, ziel.rgb) >= 120);
  const gleicherKanal = weit.filter((f) => hauptkanal(ziel.rgb) >= 0 && hauptkanal(f.rgb) === hauptkanal(ziel.rgb));
  const falsche: FarbEintrag[] = [];
  const nimm = (f: FarbEintrag, mindest: number) => {
    if (falsche.length < anzahl && !falsche.includes(f) && falsche.every((g) => abstand(g.rgb, f.rgb) >= mindest)) falsche.push(f);
  };
  if (gleicherKanal.length) nimm(z.pick(gleicherKanal), 120);
  for (const f of z.mischen(weit)) nimm(f, 120);
  for (const f of z.mischen(weit)) nimm(f, 80);
  return falsche;
}

/** Mehrere Farben, die paarweise weit auseinander liegen (Zuordnung ohne Verwechslung Gelb/Orange/Rosa). */
export function farbenMitAbstand(z: ReturnType<typeof zufall>, anzahl: number, mindest = 110): FarbEintrag[] {
  for (let versuch = 0; versuch < 60; versuch++) {
    const wahl: FarbEintrag[] = [];
    for (const f of z.mischen(FARBEN)) if (wahl.length < anzahl && wahl.every((g) => abstand(g.rgb, f.rgb) >= mindest)) wahl.push(f);
    if (wahl.length === anzahl) return wahl;
  }
  return z.auswahl(FARBEN, anzahl);
}

/** Sind alle drei Werte gleich (Grauton, Schwarz, Weiß)? */
export const istGrauwert = (rgb: readonly number[]) => rgb[0] === rgb[1] && rgb[1] === rgb[2];

/**
 * S · RG1: Zu drei Zahlen die passende Farbe wählen. Die falschen Farben sind deutlich anders; mindestens eine hat
 * denselben größten Kanal wie die richtige, damit „größter Wert“ allein nicht reicht (auch die Mischung zählt).
 */
export function erzeugeS(seed: number): AufgabeS {
  const z = zufall(seed);
  const ziel = z.pick(FARBEN);
  const falsche = ablenkerFarben(z, ziel);
  const optionen = z
    .mischen([ziel, ...falsche])
    .map((f, i) => ({ id: `o${i}`, anzeige: { art: "farbe" as const, rgb: f.rgb, name: f.name }, text: f.name, istZiel: f === ziel }));
  const [r, g, b] = ziel.rgb;
  const gleich = istGrauwert(ziel.rgb);
  const partner = falsche.find((f) => !gleich && hauptkanal(f.rgb) === hauptkanal(ziel.rgb));
  const kanal = hauptkanal(ziel.rgb);
  const andere = [0, 1, 2].filter((i) => i !== kanal);
  const partnerSatz =
    partner && kanal >= 0
      ? ` ${ziel.name} und ${partner.name} leuchten beide vor allem in ${KANAL_NAMEN[kanal]}. Den Unterschied machen ${KANAL_NAMEN[andere[0]]} und ${KANAL_NAMEN[andere[1]]}.`
      : "";
  const grauErklaerung =
    r === 255
      ? "Alle drei Lampen leuchten voll, das Licht mischt sich zu Weiß."
      : r === 0
        ? "Alle drei Lampen sind aus, es bleibt dunkel. Das ist Schwarz."
        : "Alle drei Lampen leuchten gleich stark, deshalb überwiegt keine Farbe. Große gleiche Werte ergeben ein helles Grau, kleine ein dunkles.";
  return {
    id: "rg1-farbe-waehlen",
    seed,
    format: "S",
    station: "Farbmischer",
    kompetenz: "RG1",
    titel: "Welche Farbe ist das?",
    auftrag: `Eine Lampe leuchtet mit Rot ${r}, Grün ${g} und Blau ${b}. Welche Farbe siehst du? Wähle ohne zu rechnen.`,
    tipps: [
      "Vergleiche die drei Werte: Welche Grundfarben leuchten stark, welche schwach?",
      "Rot und Grün ergeben Gelb, Rot und Blau ergeben Magenta, Grün und Blau ergeben Cyan. Mit kleineren Werten wird die Mischung gedeckter, zum Beispiel Lila oder Türkis.",
      gleich
        ? "Vergleiche die drei Zahlen miteinander: Was fällt dir auf?"
        : "Werden alle drei Werte kleiner, wird die Farbe dunkler, zum Beispiel Gelb zu Braun. Sind alle drei groß, wird sie hell.",
    ],
    erklaerung: gleich ? grauErklaerung : partnerSatz ? partnerSatz.trim() : "Nicht ein Wert allein bestimmt die Farbe, sondern alle drei zusammen.",
    reiz: { art: "text", text: `${r}, ${g}, ${b}` },
    optionen: optionen.map(({ id, anzeige, text }) => ({ id, anzeige, text })),
    richtig: optionen.find((o) => o.istZiel)!.id,
  };
}

/** R · HX2: Dezimalzahl mit der Divisionsmethode ins Hexadezimalsystem, Ergebnis mit zwei Stellen. */
export function erzeugeR(
  seed: number,
  huelleWunsch?: "voll" | "halb" | "leer",
  quotientWunsch?: "stellen" | "eingabe",
): AufgabeR {
  // Seed je Übung gemischt (sonst ziehen alle Hex-Übungen bei gleichem Seed dieselbe Zahl)
  const z = zufall((seed ^ 0x68783264) >>> 0);
  // Jede sechste Zahl hat nur eine Hex-Ziffer (7 = 07): Die führende Null ist sonst nur selten zu sehen.
  const zahl = z.int(0, 5) === 0 ? z.int(5, 15) : z.int(16, 255);
  // Ohne Vorgabe wechselt die Hilfe mit dem Seed: meist mit −/+ für den Quotienten, öfter selbst tippen, ab und zu auch die Dividenden.
  const stufe = z.int(0, 5);
  const huelle = huelleWunsch ?? (stufe === 5 ? "halb" : "voll");
  const quotientModus = quotientWunsch ?? (stufe >= 3 ? "eingabe" : "stellen");
  return {
    id: "hx2-division-hex",
    seed,
    format: "R",
    art: "division",
    station: "Hexpult",
    kompetenz: "HX2",
    titel: "Durch 16 teilen",
    auftrag: `Nutrotto will die Zahl ${zahl} als Hex-Code speichern. Schreibe ihn mit zwei Stellen, wie einen Farbwert.`,
    regel: {
      titel: "So geht die Divisionsmethode:",
      schritte: [
        "Teile immer wieder durch 16.",
        quotientModus === "stellen"
          ? "Den Quotienten stellst du mit − und + ein."
          : huelle === "halb"
            ? "In jeder Zeile trägst du Dividend, Quotient und Rest selbst ein. Der Dividend ist der Quotient der Zeile darüber."
            : "In jeder Zeile trägst du Quotient und Rest selbst ein.",
      ],
    },
    tipps: [
      "Teile erst die Zahl durch 16. Der Rest ist die letzte Hex-Ziffer.",
      quotientModus === "stellen"
        ? "Stelle den Quotienten mit − und + ein. Die Probe darunter zeigt dir, wie viel du schon verteilt hast."
        : "Der Quotient sagt, wie oft die 16 ganz in die Zahl passt. Die Probe unter der Zeile zeigt dir 16 mal deinen Quotienten. Der Rest ist das, was bis zur Zahl noch fehlt.",
      "In den Zeilen darfst du Reste als Zahl oder als Buchstabe schreiben (10 ist A, 11 ist B, 12 ist C, 13 ist D, 14 ist E, 15 ist F). Im Ergebnis schreibst du ab 10 Buchstaben und liest die Reste von unten nach oben.",
    ],
    erklaerung: `Die Reste von unten nach oben gelesen ergeben den Code. Reste ab 10 schreibst du als Buchstabe.${
      zahl < 16 ? " Die Zahl ist kleiner als 16, deshalb gibt es nur eine Zeile. Der Code hat trotzdem zwei Stellen, vorne steht eine 0." : ""
    }`,
    zahl,
    basis: 16,
    huelle,
    quotientModus,
    tafel: "hex",
  };
}

type Luecke = { luecke: number };
export interface Vorlage {
  name: string;
  kompetenz: string;
  titel: string;
  teile: readonly (string | Luecke)[];
  loesung: readonly string[];
  wortliste: readonly string[];
  erklaerung: string;
  tipps: readonly [string, string, string];
  buehne: Anzeige;
}
export const LUECKEN: readonly Vorlage[] = [
  {
    name: "rgb-weiss",
    kompetenz: "RG1",
    titel: "Das RGB-Modell in Worten",
    teile: [
      "Das RGB-Modell beschreibt jede Farbe mit ",
      { luecke: 0 },
      " Zahlen. Jede Zahl geht von ",
      { luecke: 1 },
      " bis ",
      { luecke: 2 },
      ". Sind alle drei Zahlen ",
      { luecke: 3 },
      ", leuchtet die Farbe weiß.",
    ],
    loesung: ["drei", "0", "255", "255"],
    wortliste: ["zwei", "drei", "vier", "0", "1", "100", "255", "256"],
    erklaerung: "Rot, Grün und Blau haben je einen Wert von 0 (aus) bis 255 (voll). Bei 255, 255, 255 leuchten alle drei Lampen voll: Das Licht mischt sich zu Weiß.",
    tipps: [
      "Denk an die drei Lampen: Rot, Grün und Blau. Wie viele Zahlen brauchst du dafür?",
      "Jede Lampe kann dunkel, mittel oder hell leuchten. Welche Zahl gehört zu „aus“, welche zu „ganz hell“?",
      "Was passiert, wenn alle drei Lampen so hell leuchten, wie es geht?",
    ],
    buehne: { art: "farbe", rgb: [255, 255, 255], name: "Weiß" },
  },
  {
    name: "weiss-warum",
    kompetenz: "RG1",
    titel: "Warum Weiß?",
    teile: [
      "Bei 255, 255, 255 leuchten alle drei Lampen ",
      { luecke: 0 },
      ". Das Licht der drei Grundfarben ",
      { luecke: 1 },
      " sich, und das Auge sieht Weiß.",
    ],
    loesung: ["voll", "mischt"],
    wortliste: ["voll", "halb", "gar nicht", "mischt", "löscht aus", "trennt"],
    erklaerung: "Rot, Grün und Blau sind Licht, nicht Farbe aus dem Malkasten: Licht addiert sich. Alle drei Lampen voll ergeben Weiß, alle drei aus ergeben Schwarz.",
    tipps: [
      "Wie hell leuchtet eine Lampe bei dem Wert 255?",
      "Licht wird addiert: Was passiert, wenn mehrere Lichter zusammenkommen?",
      "Denk an drei Taschenlampen, die auf dieselbe Wand leuchten.",
    ],
    buehne: { art: "farbe", rgb: [255, 255, 255], name: "Weiß" },
  },
  {
    name: "hex-bloecke",
    kompetenz: "RG3",
    titel: "Der Hex-Farbcode in Worten",
    teile: [
      "Ein Hex-Farbcode wie #CC3366 hat ",
      { luecke: 0 },
      " Zweierblöcke. Der erste Block ist der Anteil von ",
      { luecke: 1 },
      ", der zweite von ",
      { luecke: 2 },
      " und der dritte von ",
      { luecke: 3 },
      ".",
    ],
    loesung: ["drei", "Rot", "Grün", "Blau"],
    wortliste: ["zwei", "drei", "vier", "Rot", "Grün", "Blau", "Helligkeit"],
    erklaerung: "Der Code ist dieselbe Information wie die drei RGB-Zahlen, nur im Hexadezimalsystem und in der Reihenfolge Rot, Grün, Blau.",
    tipps: [
      "Zähle die Zeichen nach dem Doppelkreuz und teile sie in Paare.",
      "Die Reihenfolge ist dieselbe wie bei den RGB-Zahlen.",
      "Wie heißen die drei Farben im Namen „RGB“, von links nach rechts?",
    ],
    buehne: { art: "farbe", rgb: [204, 51, 102], name: "#CC3366" },
  },
  {
    name: "grauton",
    kompetenz: "RG2",
    titel: "Grautöne in Worten",
    teile: [
      "Die Farbe 200, 200, 200 ist ein ",
      { luecke: 0 },
      ", weil alle drei Werte ",
      { luecke: 1 },
      " sind. Je größer die gleichen Werte sind, desto ",
      { luecke: 2 },
      " ist das Grau.",
    ],
    loesung: ["Grauton", "gleich", "heller"],
    wortliste: ["Grauton", "Rotton", "gleich", "verschieden", "heller", "dunkler"],
    erklaerung: "Leuchten alle drei Lampen gleich stark, überwiegt keine Farbe: Es entsteht ein neutrales Grau. Je mehr Licht, desto heller.",
    tipps: [
      "Vergleiche die drei Zahlen der Farbe miteinander.",
      "Was passiert mit einer Lampe, wenn ihr Wert größer wird: Leuchtet sie stärker oder schwächer?",
      "Eine Farbe ohne Bunt-Anteil nennt man in diesem Zusammenhang …?",
    ],
    buehne: { art: "farbe", rgb: [200, 200, 200] },
  },
  {
    name: "ein-byte",
    kompetenz: "RG1",
    titel: "Ein Byte pro Farbwert",
    teile: [
      "Ein Farbwert belegt ein Byte, das sind ",
      { luecke: 0 },
      " Bit. Damit gibt es ",
      { luecke: 1 },
      " verschiedene Werte, nämlich die Zahlen von 0 bis 255.",
    ],
    loesung: ["8", "256"],
    wortliste: ["4", "8", "16", "255", "256", "1000"],
    erklaerung: "Ein Byte hat 8 Bit, das sind 2 hoch 8, also 256 Möglichkeiten. Gezählt von 0 reicht das bis 255.",
    tipps: [
      "Ein Byte ist eine feste Menge Bit. Wie viele Schalter hatte die Schalterreihe?",
      "Jedes Bit hat zwei Möglichkeiten. Wie viele Werte ergeben sich bei acht Bit insgesamt?",
      "Die Zahlen von 0 bis 255 sind nicht 255 Werte, sondern ein Wert mehr: die 0 zählt mit.",
    ],
    buehne: { art: "text", text: "1 Byte pro Farbwert" },
  },
  {
    name: "hex-zwei-stellen",
    kompetenz: "HX2",
    titel: "Zwei Hex-Ziffern pro Byte",
    teile: [
      "Ein Byte hat ",
      { luecke: 0 },
      " Bit. Vier Bit ergeben eine Hex-Ziffer, deshalb braucht ein Byte genau ",
      { luecke: 1 },
      " Hex-Ziffern. Ein Farbwert wird deshalb mit einem Hex-Code aus ",
      { luecke: 2 },
      " Zweierblöcken geschrieben.",
    ],
    loesung: ["8", "zwei", "drei"],
    wortliste: ["4", "8", "16", "eine", "zwei", "drei"],
    erklaerung: "8 Bit = 2 · 4 Bit. Jede Vierergruppe ist eine Hex-Ziffer, also hat ein Byte zwei Hex-Ziffern und ein RGB-Farbwert drei davon.",
    tipps: [
      "Wie viele Bit hat ein Byte?",
      "Wie viele Bit passen in eine Hex-Ziffer?",
      "Teile die 8 Bit in Vierergruppen.",
    ],
    buehne: { art: "text", text: "1 Byte = 8 Bit" },
  },
];

/** B · Eine bestimmte Lückentext-Vorlage (für den Katalog nach Themen). */
export function erzeugeBVorlage(name: string, seed: number): AufgabeB {
  const v = LUECKEN.find((eintrag) => eintrag.name === name);
  if (!v) throw new Error(`Unbekannte Lückentext-Vorlage: ${name}`);
  const z = zufall(seed);
  return {
    id: `kodier-luecken-${v.name}`,
    seed,
    format: "B",
    station: v.kompetenz.startsWith("HX") ? "Hexpult" : v.kompetenz.startsWith("BI") ? "Schalterreihe" : "Farbmischer",
    kompetenz: v.kompetenz,
    titel: v.titel,
    auftrag: "Vervollständige den Text. Tippe eine Lücke an und wähle dann das passende Wort aus der Liste.",
    tipps: v.tipps,
    erklaerung: v.erklaerung,
    teile: v.teile,
    wortliste: z.mischen(v.wortliste),
    loesung: v.loesung,
    buehne: v.buehne,
  };
}

/** B · RG1 bis RG3: Lückentext mit fester Wortliste, Vorlagen mit eigener Kennung und eigener Kompetenz. */
export function erzeugeB(seed: number): AufgabeB {
  return erzeugeBVorlage(LUECKEN[seed % LUECKEN.length].name, seed);
}

/** Die Beispiele für die Übersicht: je Format eine Aufgabe. */
export const BEISPIEL_GENERATOREN: Readonly<Record<Exclude<Format, "P">, (seed: number) => Aufgabe>> = {
  O: jg10TeilschritteOrdnen,
  K: codierTracetabelle,
  Z: erzeugeZ,
  E: erzeugeE,
  T: erzeugeT,
  F: erzeugeF,
  S: erzeugeS,
  R: (seed) => erzeugeR(seed),
  B: erzeugeB,
};

export const erzeuge = (format: Exclude<Format, "P">, seed: number): Aufgabe => BEISPIEL_GENERATOREN[format](seed);
