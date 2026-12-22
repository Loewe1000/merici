/**
 * Weitere Aufgabentypen der Codierwerkstatt für die noch offenen Kompetenzen aus docs/KODIERWELT.md.
 * Bewusst ohne Programmieren: Die Kartenformate üben das Codieren und Decodieren, nicht das Schreiben von Programmen.
 * Jeder Generator ist rein (Seed → Aufgabe) und wird in der Aufgabenansicht mit denselben Ansichten und Prüfregeln gezeigt.
 */
import type { Aufgabe, AufgabeB, AufgabeE, AufgabeF, AufgabeR, AufgabeS, AufgabeT, AufgabeZ, Format } from "./aufgaben";
import { nachbarZellen } from "./brailleHilfe";
import { BRAILLE, BUCHSTABEN, MORSE, WINKER, morseWort, punktNummern, type BraillePunkte } from "./codes";
import { FARBEN, ablenkerFarben, erzeugeF, farbenMitAbstand } from "./generatoren";
import { winkerReihe } from "./winkerHilfe";
import { aehnlicheWoerter, baueCodebuch, ck2Art, ck2Tipps, ck2Verfahren, codebuchText, nummerVon, wortHaelfte } from "./unbekannteHilfen";
import { zufall, type Zufall } from "./zufall";
import { MEHRZEICHEN_EINTRAEGE } from "./mehrzeichenGeneratoren";
import { BILD_GENERATOREN } from "./bildGeneratoren";
import { BILD_GENERATOREN_2 } from "./bildGeneratoren2";
import { BILD_GENERATOREN_3 } from "./bildGeneratoren3";
import { ZIFFERN, divisionsZeilen, restZiffern, zuBasis, type DivisionsZeile } from "./zahlen";

export interface WeitererGenerator {
  id: string;
  format: Extract<Format, "Z" | "E" | "T" | "F" | "S" | "R" | "B">;
  kompetenz: string;
  station: string;
  titel: string;
  generator: (seed: number) => Aufgabe;
  /** Platz innerhalb der Kompetenz (siehe Katalogeintrag.reihenfolge) */
  reihenfolge?: number;
}

/**
 * Wörter für Morsecode, Braille und die Codeknacker-Aufgaben: bekannte Wörter aus der Welt von Kindern, 3 bis 6 Buchstaben,
 * ohne Umlaute und ß (die Tafeln kennen nur A bis Z). Je Länge mindestens vier Wörter, damit es gleich lange Ablenker gibt.
 */
export const CODE_WOERTER = [
  // 3 Buchstaben
  "HUT", "BAD", "TOR", "SEE", "ROT", "EIS", "ARM", "TAG", "OHR", "KUH", "ZOO", "BUS", "ZUG", "RAD", "OMA", "OPA", "TEE", "UHR", "MUT",
  // 4 Buchstaben
  "HAUS", "WALD", "SAND", "MEER", "ROSE", "TIER", "BROT", "WIND", "WELT", "ZEIT", "BAUM", "BALL", "BUCH", "HUND", "MAUS", "MOND",
  "LAND", "HAND", "FUSS", "KOPF", "NASE", "AUTO", "BOOT", "ENTE", "BETT", "SOFA", "EULE", "WOLF", "TANZ",
  // 5 Buchstaben
  "FUCHS", "KATZE", "FLUSS", "WOLKE", "BLATT", "TISCH", "NACHT", "STERN", "SONNE", "BIRNE", "APFEL", "PFERD", "SCHAF", "SCHUH",
  "LAMPE", "BLUME", "TIGER", "ZEBRA", "KUGEL", "STUHL", "MILCH", "FEDER", "PIRAT", "ROBOT",
  // 6 Buchstaben
  "FROSCH", "SCHULE", "TASCHE", "GARTEN", "BANANE", "KINDER", "WINTER", "SOMMER", "HIMMEL", "KUCHEN", "WASSER", "LEHRER", "DRACHE", "SCHATZ",
];

/** Morse: Kurz und lang als Wörter („kurz, lang“), für Tipps und Erklärungen. */
const morseKurzLang = (code: string) => [...code].map((c) => (c === "." ? "kurz" : "lang")).join(", ");

function morseAbstand(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/**
 * Buchstaben, die beim Morsen leicht verwechselt werden: ein Zeichen mehr oder weniger (E/I, S/H, T/M) oder dieselben
 * Zeichen in anderer Reihenfolge (A/N). Das sind die Lesefehler, die wirklich vorkommen.
 */
const MORSE_AEHNLICH: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  BUCHSTABEN.map((x) => {
    const gleichLang = (y: string) => MORSE[y].length === MORSE[x].length;
    const nah = BUCHSTABEN.filter((y) => y !== x && (morseAbstand(MORSE[x], MORSE[y]) === 1 || (gleichLang(y) && morseAbstand(MORSE[x], MORSE[y]) === 2 && [...MORSE[x]].filter((c) => c === ".").length === [...MORSE[y]].filter((c) => c === ".").length)));
    return [x, nah.length ? nah : BUCHSTABEN.filter((y) => y !== x && gleichLang(y))];
  }),
);

/** Die Stellenwerte, an denen in einer Bitfolge eine 1 steht. */
const gewichte = (bin: string): number[] =>
  [...bin].flatMap((b, i) => (b === "1" ? [2 ** (bin.length - 1 - i)] : []));

const DECIMAL = (n: number) => String(n);

/** „128, 32 und 4“ aus einer Liste von Zahlen */
const aufzaehlung = (zahlen: readonly number[]): string =>
  zahlen.length <= 1 ? zahlen.join("") : `${zahlen.slice(0, -1).join(", ")} und ${zahlen[zahlen.length - 1]}`;

/** Wie viele Einsen eine Zahl im Binärsystem hat */
const einsenVon = (n: number): number => zuBasis(n, 2).replace(/0/g, "").length;

/** Der Satz zu einer Bitreihe (Stellentafel und Summe zeigt das Lösungsbild); bei lauter Nullen die leere Summe in Worten. */
const bitreiheErklaert = (bin: string, _zahl: number): string => {
  const aktiv = gewichte(bin);
  if (!aktiv.length) return "Kein Schalter ist an, also ist die Zahl 0.";
  // Nur eine Eins: Der Stellenwert allein ist schon die Zahl
  return aktiv.length === 1 ? "Nur eine Eins: Ihr Stellenwert ist schon die Zahl." : "Eine 1 zählt mit ihrem Stellenwert, eine 0 zählt nicht.";
};

/**
 * Ein Paar für den Größenvergleich mit Falle: Die längere Zahl hat wenige Einsen, die kürzere hat mehr (z. B. 100001
 * gegen 11111). Wer nur Einsen zählt, entscheidet falsch.
 */
function fallenPaar(z: Zufall, laenge: number): { lang: number; kurz: number } {
  const lang = 2 ** (laenge - 1) + (z.int(0, 2) === 0 ? 0 : 2 ** z.int(0, laenge - 3));
  const kurz = 2 ** (laenge - 1) - 1 - (z.int(0, 1) === 0 ? 0 : 2 ** z.int(0, laenge - 3));
  return { lang, kurz };
}

/**
 * Vier verschiedene Binärzahlen (ohne führende Nullen) für den Größenvergleich, immer mit einer Falle für „mehr Einsen
 * ist größer“. In der Hälfte der Aufgaben unterscheiden sich die Längen (die längste hat die wenigsten Einsen), in der
 * anderen Hälfte sind alle gleich lang und beginnen gleich (erst weiter hinten entscheidet sich, welche größer ist).
 */
function vierBinaerzahlen(z: Zufall): { werte: number[]; modus: "laenge" | "gleich"; laenge: number; vorn: string } {
  const modus = z.next() < 0.5 ? "laenge" : "gleich";
  const laenge = z.int(5, 7);
  for (let versuch = 0; versuch < 200; versuch++) {
    if (modus === "laenge") {
      const { lang, kurz } = fallenPaar(z, laenge);
      const f1 = z.int(2 ** (laenge - 2), 2 ** (laenge - 1) - 1);
      const f2 = z.int(2 ** (laenge - 3), 2 ** (laenge - 2) - 1);
      const menge = new Set([lang, kurz, f1, f2]);
      if (menge.size === 4 && einsenVon(kurz) > einsenVon(lang)) return { werte: [...menge], modus, laenge, vorn: "" };
    } else {
      const vornLaenge = z.int(2, laenge - 3);
      const vorn = "1" + Array.from({ length: vornLaenge - 1 }, () => z.int(0, 1)).join("");
      const restLaenge = laenge - vornLaenge;
      const reste = z.auswahl(Array.from({ length: 2 ** restLaenge }, (_, i) => i), 4);
      const werte = reste.map((r) => parseInt(vorn, 2) * 2 ** restLaenge + r);
      const groesster = Math.max(...werte);
      if (werte.some((w) => einsenVon(w) > einsenVon(groesster))) return { werte, modus, laenge, vorn };
    }
  }
  // Rückfall (kommt praktisch nicht vor): feste Beispielzahlen mit Falle
  return { werte: [32, 31, 24, 12], modus: "laenge", laenge: 6, vorn: "" };
}

/** BI1 · T: Eine Bitreihe lesen und die Dezimalzahl tippen. */
function bi1Lesen(seed: number): AufgabeT {
  const z = zufall(seed);
  const zahl = z.int(0, 255);
  const bin = zuBasis(zahl, 2, 8);
  const aktiv = gewichte(bin);
  return {
    id: "bi1-bitreihe-lesen",
    seed,
    format: "T",
    station: "Schalterreihe",
    kompetenz: "BI1",
    titel: "Die Bitreihe lesen",
    auftrag:
      "Nutrottos Lichterkette zeigt eine Bitreihe. Welche Dezimalzahl steckt darin? Stellenwerte vergessen? Öffne den Tipp.",
    tipps: [
      "Jede Stelle hat einen Stellenwert: ganz rechts 1, dann 2, 4, 8, 16, 32, 64 und ganz links 128. Sie stehen jetzt über den Lampen.",
      "Nur die Stellen mit einer 1 zählen. Die Nullen tragen nichts bei.",
      aktiv.length
        ? `Die ${aktiv.length === 1 ? "Eins steht" : "Einsen stehen"} bei ${aufzaehlung(aktiv)}. ${aktiv.length === 1 ? "Das ist schon die Zahl." : "Addiere diese Zahlen."}`
        : "In dieser Reihe gibt es keine Eins. Welche Zahl zeigt sie dann?",
    ],
    erklaerung: bitreiheErklaert(bin, zahl),
    reiz: [{ art: "bits", bits: bin.split("").map(Number) }],
    eingabe: { label: "Die Zahl", platzhalter: "", art: "zahl" },
    erwartet: [DECIMAL(zahl)],
    hinweis: "Addiere die Stellenwerte der Einsen.",
  };
}

/** BI1 · S: Zu einer Bitreihe die richtige Dezimalzahl wählen. Die Ablenker sind typische Fehler. */
function bi1Waehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const zahl = z.int(0, 255);
  const bin = zuBasis(zahl, 2, 8);
  const aktiv = gewichte(bin);
  // Typische Fehler: Reihe von rechts nach links gelesen, Nullen statt Einsen gezählt, ein Stellenwert vergessen oder zu viel
  const gespiegelt = parseInt([...bin].reverse().join(""), 2);
  const vertauscht = 255 - zahl;
  const stellen = z.mischen([0, 1, 2, 3, 4, 5, 6, 7]);
  type Ablenker = "gespiegelt" | "nullen" | "gekippt";
  const quellen = z.mischen<readonly [number, Ablenker]>([
    [gespiegelt, "gespiegelt"],
    [vertauscht, "nullen"],
    [(zahl ^ (1 << stellen[0])) & 0xff, "gekippt"],
    [(zahl ^ (1 << stellen[1])) & 0xff, "gekippt"],
  ]);
  const kandidaten = new Map<number, Ablenker | undefined>([[zahl, undefined]]);
  for (const [w, art] of [...quellen, ...stellen.slice(2).map((s) => [(zahl ^ (1 << s)) & 0xff, "gekippt"] as const)]) {
    if (kandidaten.size >= 4) break;
    if (!kandidaten.has(w)) kandidaten.set(w, art);
  }
  let schritt = 1;
  while (kandidaten.size < 4) {
    kandidaten.set((zahl + schritt * 37) & 0xff, undefined);
    schritt++;
  }
  // Jeder Ablenker kennt seinen Denkfehler: Die Rückmeldung sagt, welcher es wahrscheinlich war (ohne die Zahl zu verraten).
  const ABLENKER_HINWEIS: Record<Ablenker, { fehlercode: string; hinweis: string }> = {
    gespiegelt: { fehlercode: "bitreihe-gespiegelt", hinweis: "Du hast die Reihe von rechts nach links gelesen. Der größte Stellenwert steht links, der kleinste rechts." },
    nullen: { fehlercode: "nullen-gezaehlt", hinweis: "Du hast die Stellenwerte der Nullen addiert. Nur die Einsen zählen, die Nullen tragen nichts bei." },
    gekippt: { fehlercode: "stellenwert-verrutscht", hinweis: "Fast: Ein Stellenwert fehlt oder ist zu viel. Gehe die Reihe Stelle für Stelle durch und prüfe jede Eins." },
  };
  const optionen = z.mischen([...kandidaten.keys()]).map((wert, i) => {
    const text = DECIMAL(wert);
    const art = kandidaten.get(wert);
    return { id: `o${i}`, anzeige: { art: "text" as const, text }, text, ...(art ? ABLENKER_HINWEIS[art] : {}) };
  });
  return {
    id: "bi1-bitreihe-auswaehlen",
    seed,
    format: "S",
    station: "Schalterreihe",
    kompetenz: "BI1",
    titel: "Welche Zahl gehört zur Bitreihe?",
    auftrag:
      "Nutrottos Lichterkette zeigt eine Bitreihe. Vier Zahlen stehen zur Wahl, eine gehört dazu. Wähle sie. Die Stellenwerte kennst du? Sonst öffne den Tipp.",
    tipps: [
      "Jede Stelle hat einen Stellenwert: ganz rechts 1, dann 2, 4, 8, 16, 32, 64 und ganz links 128. Sie stehen jetzt über den Lampen. Links steht der größte.",
      "Nur die Stellen mit einer 1 zählen. Zähle nicht, wie viele Einsen es sind, sondern welche Stellenwerte sie haben.",
      aktiv.length
        ? `Die ${aktiv.length === 1 ? "Eins steht" : "Einsen stehen"} bei ${aufzaehlung(aktiv)}. ${aktiv.length === 1 ? "Das ist schon die Zahl." : "Addiere diese Zahlen und suche das Ergebnis."}`
        : "In dieser Reihe gibt es keine Eins. Welche Zahl zeigt sie dann?",
    ],
    erklaerung: bitreiheErklaert(bin, zahl),
    reiz: { art: "bits", bits: bin.split("").map(Number) },
    optionen,
    richtig: optionen.find((o) => o.text === DECIMAL(zahl))!.id,
    hinweis: "Addiere die Stellenwerte der Einsen. Links steht der größte Stellenwert, die Reihe wird von links gelesen.",
  };
}

/** BI3 · T: Rechts eine 0 anhängen. Die alte Zahl steht schon da, die neue Reihe wird gezeigt: Das Kind entdeckt das Verdoppeln. */
function bi3Null(seed: number): AufgabeT {
  const z = zufall(seed);
  const laenge = z.int(4, 7);
  const zahl = z.int(2 ** (laenge - 1), 2 ** laenge - 1);
  const bin = zuBasis(zahl, 2);
  const neu = zahl * 2;
  const neuBin = zuBasis(neu, 2);
  return {
    id: "bi3-null-anhaengen",
    seed,
    format: "T",
    station: "Schalterreihe",
    kompetenz: "BI3",
    titel: "Eine Null anhängen",
    auftrag: `Nutrotto hat die Bitreihe ${bin}. Sie zeigt die Zahl ${zahl}. Dann hängt er rechts eine 0 an. Welche Dezimalzahl zeigt die neue Bitreihe? Tippe die Zahl.`,
    tipps: [
      "Vergleiche die alte und die neue Reihe: Wohin sind die Einsen gerutscht?",
      "Jede Eins steht jetzt eine Stelle weiter links und ist damit doppelt so viel wert wie vorher.",
      `Wenn jede Stelle doppelt so viel wert ist, ist auch die ganze Zahl doppelt so groß. Was ist das Doppelte von ${zahl}?`,
    ],
    erklaerung: "Eine 0 rechts schiebt jede Eins eine Stelle nach links. Jede Stelle ist doppelt so viel wert, die Zahl wird verdoppelt.",
    reiz: [
      { art: "bits", bits: bin.split("").map(Number) },
      { art: "bits", bits: neuBin.split("").map(Number) },
    ],
    eingabe: { label: "Die neue Zahl", platzhalter: "Dezimalzahl", art: "zahl" },
    erwartet: [DECIMAL(neu)],
    hinweis: "Rechts eine 0 anhängen verdoppelt die Zahl.",
  };
}

/** Seed je Übung mischen: Sonst ziehen alle Hex-Übungen bei gleichem Seed dieselbe Zahl (z. B. überall A0). */
const seedFuer = (seed: number, id: string): number => {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (seed ^ h) >>> 0;
};

/** HX1 · T: Ein Hex-Byte als acht Bit schreiben. */
function hx1Byte(seed: number): AufgabeT {
  const z = zufall(seedFuer(seed, "hx1-hex-byte"));
  const byte = z.int(0, 255);
  const hex = zuBasis(byte, 16, 2);
  const bin = zuBasis(byte, 2, 8);
  const links = parseInt(hex[0], 16);
  const rechts = parseInt(hex[1], 16);
  // Rechenbeispiel im Tipp 3: eine andere Ziffer als die der Aufgabe, damit der Tipp nichts verrät
  const beispielWert = [7, 9, 11, 13, 6].find((w) => w !== links && w !== rechts)!;
  const beispiel = ZIFFERN[beispielWert];
  const beispielSumme = [8, 4, 2, 1].filter((_g, i) => zuBasis(beispielWert, 2, 4)[i] === "1").join(" + ");
  return {
    id: "hx1-hex-byte",
    seed,
    format: "T",
    station: "Hexpult",
    kompetenz: "HX1",
    titel: "Hex-Ziffern als Bitmuster",
    auftrag: "Nutrotto liest im Speicher dieses Hex-Byte. Wandle es in acht Bit um. Ein Leerzeichen zwischen den beiden Viererblöcken ist erlaubt.",
    tipps: [
      "Jede Hex-Ziffer ist ein Viererblock aus vier Bit. Die linke Ziffer ergibt den linken Block, die rechte den rechten.",
      "Mach aus jeder Ziffer erst eine Zahl von 0 bis 15 (A ist 10, B ist 11 und so weiter). Zerlege sie dann in 8, 4, 2 und 1.",
      `Zum Beispiel hat die Ziffer ${beispiel} den Wert ${beispielWert}. Es gilt ${beispielWert} = ${beispielSumme}, also steht sie als ${zuBasis(beispielWert, 2, 4)}. Eine Stelle ohne Beitrag bekommt eine 0.`,
    ],
    erklaerung: "Jede Hex-Ziffer wird zu genau vier Bit. Bei Buchstaben rechnest du erst mit ihrem Wert (A ist 10 bis F ist 15).",
    reiz: [{ art: "text", text: hex }],
    eingabe: { label: "Bitmuster", platzhalter: "acht Bit", art: "bits" },
    erwartet: [bin],
    tafel: "hex",
    hinweis: "Wandle jede Hex-Ziffer in vier Bit um.",
  };
}

/** RG2 · S: Unter vier Farben den Grauton erkennen (Farbfläche und Zahlen stehen auf jeder Karte). */
function rg2Grau(seed: number): AufgabeS {
  const z = zufall(seed);
  const wert = z.next() < 0.2 ? z.pick([0, 255]) : z.int(25, 230);
  const richtigText = `${wert}, ${wert}, ${wert}`;
  const falsche = new Set<string>();
  for (let versuch = 0; falsche.size < 3 && versuch < 300; versuch++) {
    const rgb = [wert, wert, wert];
    const kanal = z.int(0, 2);
    const delta = z.pick([-80, -60, -40, -25, -12, 12, 25, 40, 60, 80]);
    rgb[kanal] = Math.max(0, Math.min(255, wert + delta));
    if (z.next() < 0.35) rgb[(kanal + 1) % 3] = Math.max(0, Math.min(255, wert - delta));
    if (rgb[0] === rgb[1] && rgb[1] === rgb[2]) continue;
    const text = rgb.join(", ");
    if (text !== richtigText) falsche.add(text);
  }
  const texte = z.mischen([richtigText, ...falsche]);
  const optionen = texte.map((text, i) => ({
    id: `o${i}`,
    anzeige: { art: "farbe" as const, rgb: text.split(", ").map(Number) as unknown as [number, number, number], zeigeZahlen: true },
    text,
  }));
  const extrem = wert === 0 ? " Alle Lampen aus ist Schwarz." : wert === 255 ? " Alle Lampen voll ist Weiß." : "";
  return {
    id: "rg2-grauton-waehlen",
    seed,
    format: "S",
    station: "Farbmischer",
    kompetenz: "RG2",
    titel: "Welcher Wert ist ein Grauton?",
    auftrag: "Vier Farben stehen zur Wahl, jede mit ihren drei Zahlen. Genau eine ist ein Grauton ohne Farbstich. Wähle sie.",
    tipps: [
      "Ein Grauton hat keinen Bunt-Anteil.",
      "Vergleiche bei jeder Karte die drei Zahlen.",
      "Ein Grauton entsteht, wenn Rot, Grün und Blau gleich stark leuchten.",
    ],
    erklaerung: `Bei einem Grauton leuchten alle drei Lampen gleich stark, keine Farbe überwiegt.${extrem}`,
    reiz: { art: "text", text: "Vier Farben" },
    ohneBuehne: true,
    optionen,
    richtig: optionen.find((o) => o.text === richtigText)!.id,
    hinweis: "Vergleiche die drei Zahlen jeder Karte: Bei einem Grauton sind alle drei gleich groß.",
  };
}

/** RG3 · S: Zu einem Hex-Code die passende Farbe wählen (jede Karte zeigt Farbe, Namen und Zahlen). */
function rg3HexFarbe(seed: number): AufgabeS {
  const z = zufall(seed);
  const ziel = z.pick(FARBEN);
  const andere = ablenkerFarben(z, ziel);
  const optionen = z.mischen([ziel, ...andere]).map((f, i) => ({
    id: `o${i}`,
    anzeige: { art: "farbe" as const, rgb: f.rgb, name: f.name, zeigeZahlen: true },
    text: f.name,
  }));
  const hex = `#${ziel.rgb.map((w) => zuBasis(w, 16, 2)).join("")}`;
  return {
    id: "rg3-hex-farbe-waehlen",
    seed,
    format: "S",
    station: "Farbmischer",
    kompetenz: "RG3",
    titel: "Welche Farbe gehört zum Hex-Code?",
    auftrag: "Ein Hex-Code beschreibt eine Farbe. Rechne die drei Zweierblöcke in Zahlen um und wähle die Karte mit diesen Zahlen.",
    tipps: [
      "Teile den Code nach dem Doppelkreuz in drei Zweierblöcke.",
      "Der erste Block gehört zu Rot, der zweite zu Grün, der dritte zu Blau.",
      "Rechne jeden Zweierblock als Hex-Zahl und suche die Karte, auf der alle drei Zahlen stehen.",
    ],
    erklaerung: "Die Blöcke gehören der Reihe nach zu Rot, Grün und Blau. Rechne jeden Block einzeln um.",
    reiz: { art: "text", text: hex },
    optionen,
    richtig: optionen.find((o) => o.text === ziel.name)!.id,
    tafel: "hex",
    hinweis: "Lies den Hex-Code in drei Zweierblöcken: Rot, Grün, Blau.",
  };
}

/** ZC1 · E: Einen Buchstaben mit den Winkerarmen senden. */
function zc1Winker(seed: number): AufgabeE {
  const z = zufall(seed);
  const buchstabe = z.pick(BUCHSTABEN);
  const [links, rechts] = WINKER[buchstabe];
  return {
    id: "zc1-winker-senden",
    seed,
    format: "E",
    station: "Zeichencodes",
    kompetenz: "ZC1",
    titel: "Mit den Armen senden",
    auftrag: `Nutrotto winkt seinem Freund auf dem Nachbarberg ein ${buchstabe} zu. Stelle seine Arme ein, die Tafel hilft dir.`,
    tipps: [
      "Suche den Buchstaben auf der Tafel. Du siehst Nutrotto von vorn: Der Arm links im Bild ist sein rechter Arm.",
      "Stelle zuerst den Arm links im Bild ein, dann den Arm rechts im Bild. Frage dich bei jedem Arm: Gerade, schräg oder waagerecht? Nach oben, unten oder über den Körper?",
      winkerReihe(buchstabe),
    ],
    erklaerung: "Du siehst Nutrotto von vorn: Der Arm links im Bild ist sein rechter Arm. Stelle erst den einen Arm ein, dann den anderen.",
    geraet: "winker",
    buchstabe,
    zielPaar: [links, rechts],
    tafel: "winker",
    tafelOffen: true,
  };
}

/** BI1 · E: Ein vorgegebenes Bitmuster auf der Schalterreihe einstellen. */
function bi1Schalter(seed: number): AufgabeE {
  const z = zufall(seed);
  const zahl = z.int(0, 255);
  const bin = zuBasis(zahl, 2, 8);
  const aktiv = gewichte(bin);
  return {
    id: "bi1-bitmuster-einstellen",
    seed,
    format: "E",
    station: "Schalterreihe",
    kompetenz: "BI1",
    titel: "Das Bitmuster einstellen",
    auftrag:
      "Nutrottos Lichterkette soll das Zielmuster zeigen. Stelle die Schalter ein und tippe die Dezimalzahl dazu. Stellenwerte vergessen? Öffne den Tipp.",
    tipps: [
      "1 heißt: Schalter an. 0 heißt: Schalter aus. Die Stellenwerte stehen jetzt über den Lampen.",
      "Lies das Muster von links nach rechts, genau wie die Schalter. Addiere dann die Stellenwerte der Einsen.",
      aktiv.length
        ? `Die ${aktiv.length === 1 ? "Eins steht" : "Einsen stehen"} bei ${aufzaehlung(aktiv)}. ${aktiv.length === 1 ? "Das ist schon die Zahl." : "Addiere diese Zahlen."}`
        : "In diesem Muster gibt es keine Eins. Welche Zahl ist das?",
    ],
    erklaerung: "Nur die Schalter mit einer 1 sind an und zählen mit ihrem Stellenwert. Eine 0 trägt nichts bei.",
    geraet: "schalter",
    stellen: 8,
    ziel: zahl,
    zielBits: bin,
    start: new Array(8).fill(0),
    zahlAbfrage: true,
  };
}

/** HX1 · E: Eine Hex-Ziffer mit vier Schaltern einstellen. */
function hx1Schalter(seed: number): AufgabeE {
  const z = zufall(seedFuer(seed, "hx1-hexziffer-einstellen"));
  // Die Buchstaben A bis F tragen die neue Einsicht: Drei von vier Aufgaben fragen nach einem Buchstaben.
  const wert = z.int(0, 3) > 0 ? z.int(10, 15) : z.int(0, 9);
  const hex = ZIFFERN[wert];
  return {
    id: "hx1-hexziffer-einstellen",
    seed,
    format: "E",
    station: "Hexpult",
    kompetenz: "HX1",
    titel: "Eine Hex-Ziffer einstellen",
    auftrag: `Nutrotto will die Hex-Ziffer ${hex} speichern. Stelle die vier Schalter so, dass sie ${hex} ergeben.`,
    tipps: [
      "Eine Hex-Ziffer entspricht vier Bit. Zuerst brauchst du ihren Wert als Zahl von 0 bis 15.",
      "Die Buchstaben zählen nach der 9 weiter: A ist 10, B ist 11, C ist 12, D ist 13, E ist 14, F ist 15.",
      "Die vier Stellenwerte sind 8, 4, 2 und 1. Beginne links: Passt die 8 in den Wert? Wenn ja, ziehe sie ab und frage mit dem Rest weiter.",
    ],
    erklaerung:
      wert > 9
        ? "Nach der 9 geht es mit Buchstaben weiter: A ist 10 bis F ist 15."
        : "Bis zur 9 sieht die Hex-Ziffer aus wie die Dezimalziffer. Erst danach kommen Buchstaben, A ist 10 bis F ist 15.",
    geraet: "schalter",
    stellen: 4,
    ziel: wert,
    zielText: hex,
    start: new Array(4).fill(0),
    tafel: "hex",
  };
}

/**
 * RG3: Die Farbe für eine Hex-Umrechnung. Mal eine benannte Farbe, öfter eine beliebige, sonst lernen die Kinder 23 Codes
 * auswendig. Bei den beliebigen kommen kleine Werte (führende Null) und 0 oder 255 (00, FF) mit vor.
 */
function hexFarbe(z: Zufall): { rgb: [number, number, number]; name?: string } {
  if (z.next() < 0.35) {
    const f = z.pick(FARBEN);
    return { rgb: [f.rgb[0], f.rgb[1], f.rgb[2]], name: f.name };
  }
  const kanal = () => {
    const r = z.next();
    return r < 0.12 ? z.int(0, 15) : r < 0.2 ? z.pick([0, 255]) : z.int(16, 254);
  };
  return { rgb: [kanal(), kanal(), kanal()] };
}

/** RG1 · E: Eine Zielfarbe mit dem Farbmischer einstellen (Zielfarben aus einem Raster, Start in Grau). */
function rg1Farbe(seed: number): AufgabeE {
  const z = zufall(seed);
  const STUFEN = [0, 64, 128, 192, 255];
  const START: [number, number, number] = [128, 128, 128];
  const toleranz = 30;
  let rgb: [number, number, number];
  do {
    rgb = [z.pick(STUFEN), z.pick(STUFEN), z.pick(STUFEN)];
  } while (rgb.every((w, i) => Math.abs(w - START[i]) <= toleranz));
  const bekannt = FARBEN.find((f) => f.rgb.every((w, i) => w === rgb[i]));
  return {
    id: "rg1-farbe-einstellen",
    seed,
    format: "E",
    station: "Farbmischer",
    kompetenz: "RG1",
    titel: "Die Zielfarbe mischen",
    auftrag: "Nutrottos Laterne soll in der Zielfarbe leuchten. Stelle die drei Regler so ein, dass deine Mischung zur Zielfarbe passt.",
    regel: { titel: "Gut zu wissen:", schritte: ["Kleine Abweichungen sind erlaubt."] },
    tipps: [
      "Vergleiche die Zielfarbe mit deiner Mischung.",
      "Ganz links ist eine Lampe aus, ganz rechts leuchtet sie voll. Die Zielfarbe nutzt meist Werte wie aus, ein bisschen, halb, viel oder voll.",
      "Verändere immer nur einen Regler und schau, was sich ändert.",
    ],
    erklaerung: "Jeder Regler ist eine Lampe: ganz links aus (0), ganz rechts voll (255).",
    geraet: "farbe",
    zielRgb: rgb,
    ...(bekannt ? { zielName: bekannt.name } : {}),
    zielVerdeckt: true,
    toleranz,
    start: START,
  };
}

/** RG3 · E: Eine Farbe aus einem Hex-Code mischen (Zahlen in die Felder, der Mischer zeigt den eigenen Hex-Code). */
function rg3Farbe(seed: number): AufgabeE {
  const z = zufall(seed);
  // Manche Kanäle klein (0 bis 15): Dort steht im Hex-Code eine führende Null.
  const kanal = () => (z.next() < 0.2 ? z.int(0, 15) : z.int(0, 255));
  const rgb: [number, number, number] = [kanal(), kanal(), kanal()];
  const hex = `#${rgb.map((w) => zuBasis(w, 16, 2)).join("")}`;
  return {
    id: "rg3-hexfarbe-einstellen",
    seed,
    format: "E",
    station: "Farbmischer",
    kompetenz: "RG3",
    titel: "Die Farbe zum Hex-Code",
    auftrag: "Rechne den Hex-Code in drei Zahlen um und stelle die Farbe ein.",
    regel: { titel: "So geht es:", schritte: ["Der Hex-Code deiner Mischung muss genau zum Ziel passen."] },
    tipps: [
      "Teile den Code in drei Zweierblöcke.",
      "Der erste Block ist Rot, der zweite Grün, der dritte Blau.",
      "Rechne jeden Zweierblock als Hex-Zahl und tippe sie ins Zahlfeld. Vergleiche dann den Code unter deiner Fläche mit dem Ziel.",
    ],
    erklaerung: "Rechne die Zweierblöcke einzeln um: erst Rot, dann Grün, dann Blau.",
    geraet: "farbe",
    zielRgb: rgb,
    zielText: hex,
    tafel: "hex",
  };
}

/** BI1 · R: Eine Stellenwerttabelle zu einer Bitreihe ausfüllen. */
function bi1Stellen(seed: number): AufgabeR {
  const z = zufall(seed);
  const zahl = z.int(0, 255);
  const bin = zuBasis(zahl, 2, 8);
  const aktiv = gewichte(bin);
  return {
    id: "bi1-stellenwerte",
    seed,
    format: "R",
    art: "stellen",
    station: "Schalterreihe",
    kompetenz: "BI1",
    titel: "Die Stellenwerttabelle",
    auftrag:
      "Nutrottos Lichterkette zeigt eine Bitreihe. Trage zu jeder Stelle den Beitrag ein und addiere sie. Welche Zahl kommt heraus?",
    regel: { titel: "So bestimmst du den Beitrag:", schritte: ["Ist das Bit 0, ist der Beitrag 0.", "Ist das Bit 1, ist der Beitrag der Stellenwert.", "Addiere alle Beiträge."] },
    tipps: [
      "Die Stellenwerte stehen schon in der Tabelle. Schau für jede Zeile nur auf das Bit.",
      "Bit 0 heißt: Beitrag 0. Bit 1 heißt: Der Beitrag ist der Stellenwert der Zeile. Mit den Knöpfen kannst du den Beitrag eintragen.",
      aktiv.length
        ? `Die ${aktiv.length === 1 ? "Eins steht" : "Einsen stehen"} bei ${aufzaehlung(aktiv)}. Die Summe der Beiträge ist die gesuchte Zahl.`
        : "In dieser Reihe gibt es keine Eins, alle Beiträge sind 0. Welche Summe ergibt das?",
    ],
    erklaerung: aktiv.length
      ? "Eine 0 trägt nichts bei, eine 1 trägt ihren Stellenwert bei. Die Summe ist die Zahl."
      : "Eine 0 trägt nichts bei. Sind alle Bits 0, ist die Summe 0.",
    zahl,
    basis: 2,
    stellen: 8,
    modus: "lesen",
    summe: true,
  };
}

/** HX1 · R: Ein Hex-Byte in zwei Viererblöcke zerlegen. */
function hx1Nibbles(seed: number): AufgabeR {
  const z = zufall(seedFuer(seed, "hx1-viererbloecke"));
  const wert = z.int(0, 255);
  return {
    id: "hx1-viererbloecke",
    seed,
    format: "R",
    art: "stellen",
    station: "Hexpult",
    kompetenz: "HX1",
    titel: "Zwei Viererblöcke",
    auftrag: "Nutrotto liest ein Hex-Byte im Speicher. Trage zu jeder Hex-Ziffer ihren Viererblock aus vier Bit ein. Über jedem Feld stehen die vier Stellenwerte.",
    tipps: [
      "Jede Hex-Ziffer entspricht genau vier Bit. Die linke Ziffer ergibt den oberen Block, die rechte den unteren.",
      "Mach die Ziffer zuerst zu einer Zahl von 0 bis 15 (A ist 10, B ist 11, C ist 12, D ist 13, E ist 14, F ist 15). Unter dem Feld siehst du, welche Zahl dein Block ergibt.",
      "Zerlege die Zahl in 8, 4, 2 und 1. Jede Stelle, die gebraucht wird, ist 1, die anderen sind 0. Ein Viererblock hat immer vier Bit, vorne steht also bei Bedarf eine 0.",
    ],
    erklaerung: "Jede Hex-Ziffer ist ein Viererblock aus vier Bit. Fehlende Stellen vorn füllst du mit 0 auf.",
    zahl: wert,
    basis: 16,
    stellen: 2,
    modus: "schreiben",
    tafel: "hex",
  };
}

/** RG3 · R: Drei RGB-Werte durch 16 teilen und als Hex-Code zusammensetzen. */
function rg3Farben(seed: number): AufgabeR {
  const z = zufall(seed);
  const ziel = hexFarbe(z);
  const kleine = ziel.rgb.some((w) => w < 16);
  return {
    id: "rg3-rgb-in-hex",
    seed,
    format: "R",
    art: "farben",
    station: "Farbmischer",
    kompetenz: "RG3",
    titel: "RGB in Hex",
    auftrag: "Rechne jeden der drei Farbwerte mit der Divisionsmethode durch 16. Setze die drei Restketten zum Hex-Code zusammen. Schreibe den Code mit # davor.",
    tipps: [
      "Jeder Kanal wird für sich durch 16 geteilt.",
      "Lies bei jedem Kanal die Reste von unten nach oben. Jeder Kanal gibt genau zwei Zeichen.",
      "Die Reihenfolge ist Rot, Grün, Blau.",
    ],
    erklaerung: `Jeder Kanal gibt genau zwei Zeichen, die Reste liest du von unten nach oben.${kleine ? " Ein Wert unter 16 braucht vorne eine 0." : ""}`,
    rgb: ziel.rgb,
    tafel: "hex",
  };
}

/** CK1 · Z: Codierte Wörter und ihre Bedeutung paaren. */
function ck1Zuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  // Je zwei Wörter sind gleich lang: Die Länge allein verrät die Zuordnung nicht.
  const l1 = z.pick([3, 4]);
  const l2 = z.pick([3, 4]);
  const mitLaenge = (l: number) => CODE_WOERTER.filter((w) => w.length === l);
  const woerter = z.mischen(l1 === l2 ? z.auswahl(mitLaenge(l1), 4) : [...z.auswahl(mitLaenge(l1), 2), ...z.auswahl(mitLaenge(l2), 2)]);
  const buch = baueCodebuch(woerter.join(""), z, { ordnung: "code" });
  const codeVon = (wort: string) => [...wort].map((b) => buch.mapping.get(b)!).join("");
  const links = woerter.map((wort, i) => ({ id: `c${i}`, anzeige: { art: "text" as const, text: codeVon(wort) } }));
  const rechts = z.mischen(woerter.map((wort, i) => ({ id: `w${i}`, anzeige: { art: "text" as const, text: wort } })));
  return {
    id: "ck1-codebuch-zuordnen",
    seed,
    format: "Z",
    station: "Codeknacker",
    kompetenz: "CK1",
    titel: "Codierte Wörter",
    auftrag: "Vier Wörter wurden mit diesem Codebuch codiert. Ordne jedem Code das Wort zu, das darin steckt.",
    tipps: [
      "Suche jedes Zeichen des Codes in der Zeile „Code“ des Codebuchs. Darunter steht der Klartext-Buchstabe.",
      "Die Reihenfolge bleibt gleich: Das erste Code-Zeichen gehört zum ersten Buchstaben des Wortes.",
      "Zähle die Zeichen eines Codes. Nur Wörter mit gleich vielen Buchstaben kommen in Frage. Dann entscheiden die ersten Zeichen.",
    ],
    erklaerung: "Die Länge eines Codes verrät die Länge des Wortes. Bei gleich langen Wörtern entscheiden die ersten Buchstaben.",
    links,
    rechts,
    loesung: Object.fromEntries(woerter.map((_, i) => [`c${i}`, `w${i}`])),
    hilfeText: codebuchText(buch.eintraege),
  };
}

/** BI2 · R: Eine Dezimalzahl mit der Divisionsmethode ins Binärsystem. */
function bi2Division(seed: number): AufgabeR {
  const z = zufall(seed);
  const zahl = z.int(20, 250);
  return {
    id: "bi2-division-binaer",
    seed,
    format: "R",
    art: "division",
    station: "Schalterreihe",
    kompetenz: "BI2",
    titel: "Durch 2 teilen",
    auftrag: `Nutrotto will die Zahl ${zahl} als Binärzahl schreiben. Wandle sie mit der Divisionsmethode um.`,
    regel: { titel: "So geht die Divisionsmethode:", schritte: ["Teile immer wieder durch 2, bis 0 herauskommt.", "Vorn darfst du Nullen auffüllen, bis es acht Stellen sind, du musst es aber nicht."] },
    tipps: [
      "Teile die Zahl durch 2. Der Rest ist das rechte Bit.",
      "Teile den Quotienten wieder durch 2, bis er 0 ist. Jede Zeile liefert einen Rest.",
      "Lies die Reste von unten nach oben. Der erste Rest steht ganz rechts, der letzte ganz links.",
    ],
    erklaerung: "Der erste Rest ist das Bit ganz rechts, der letzte Rest das Bit ganz links. Darum liest du die Reste von unten nach oben.",
    zahl,
    basis: 2,
    huelle: "voll",
    quotientModus: "eingabe",
  };
}

/** Abwandlungen einer Morsefolge, Buchstabe für Buchstabe: ein Zeichen kippen, einen ähnlichen Buchstaben einsetzen, zwei Nachbarn tauschen. */
type MorseAbwandlung = "kipp" | "aehnlich" | "tausch";

function morseAbwandeln(codes: readonly string[], wort: string, stelle: number, art: MorseAbwandlung, z: ReturnType<typeof zufall>): string[] | null {
  const neu = [...codes];
  if (art === "kipp") {
    const zeichen = [...neu[stelle]];
    const k = z.int(0, zeichen.length - 1);
    zeichen[k] = zeichen[k] === "." ? "-" : ".";
    neu[stelle] = zeichen.join("");
  } else if (art === "aehnlich") {
    neu[stelle] = MORSE[z.pick(MORSE_AEHNLICH[wort[stelle]])];
  } else {
    if (stelle >= neu.length - 1 || neu[stelle] === neu[stelle + 1]) return null;
    [neu[stelle], neu[stelle + 1]] = [neu[stelle + 1], neu[stelle]];
  }
  return neu.join(" ") === codes.join(" ") ? null : neu;
}

/** ZC1 · S: Den richtigen Morse-Code zu einem Wort wählen. */
function zc1MorseWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const wort = z.pick(CODE_WOERTER);
  const codes = [...wort].map((b) => MORSE[b]);
  const richtig = codes.join(" ");
  const n = codes.length;
  // Die Ablenker weichen nicht alle an einer anderen Stelle um ein Zeichen ab: einer baut auf einem anderen Ablenker auf,
  // einer tauscht zwei Buchstaben, einer nimmt einen ähnlichen Buchstaben. Mehrheit und Vergleichen der Optionen helfen nicht.
  const falsche: string[] = [];
  const nimm = (code: string[] | null) => {
    const text = code?.join(" ");
    if (text && text !== richtig && !falsche.includes(text)) {
      falsche.push(text);
      return code;
    }
    return null;
  };
  const arten: MorseAbwandlung[] = ["kipp", "aehnlich"];
  const erste = z.int(0, n - 1);
  const d1 = nimm(morseAbwandeln(codes, wort, erste, z.pick(arten), z));
  const zweite = (erste + z.int(1, n - 1)) % n;
  nimm(morseAbwandeln(d1 ?? codes, wort, zweite, z.pick(arten), z));
  const nachbarn = z.mischen(Array.from({ length: n - 1 }, (_, i) => i));
  for (const i of nachbarn) if (nimm(morseAbwandeln(codes, wort, i, "tausch", z))) break;
  for (let versuch = 0; falsche.length < 3 && versuch < 60; versuch++) {
    nimm(morseAbwandeln(codes, wort, z.int(0, n - 1), versuch < 30 ? z.pick(arten) : "kipp", z));
  }
  const optionen = z.mischen([richtig, ...falsche.slice(0, 3)]).map((code, i) => {
    // Rückmeldung für diese Folge: der erste Buchstabe, der nicht zum Wort passt
    const gruppen = code.split(" ");
    const stelle = gruppen.findIndex((g, k) => g !== codes[k]);
    return {
      id: `o${i}`,
      anzeige: { art: "morse" as const, code },
      text: code,
      ...(code !== richtig && stelle >= 0
        ? {
            fehlercode: "morse-folge-falsch",
            hinweis: `Bei deiner Folge passt der ${stelle + 1}. Buchstabe (${wort[stelle]}) nicht. Schlage ihn in der Tafel nach.`,
          }
        : {}),
    };
  });
  return {
    id: "zc1-morse-waehlen",
    seed,
    format: "S",
    station: "Zeichencodes",
    kompetenz: "ZC1",
    titel: "Welcher Morse-Code passt?",
    auftrag: `Nutrotto soll das Wort ${wort} funken. Vier Morsefolgen stehen zur Wahl. Welche ist richtig?`,
    tipps: [
      "Suche jeden Buchstaben des Wortes in der Morse-Tafel.",
      "Die Folgen sehen ähnlich aus. Prüfe sie Buchstabe für Buchstabe und streiche jede Folge, bei der ein Buchstabe nicht passt.",
      `${wort[0]} ist ${morseKurzLang(MORSE[wort[0]])}. Welche Folgen beginnen so?`,
    ],
    erklaerung: "Jeder Buchstabe hat seine eigene Gruppe aus Punkten und Strichen. Die Leerzeichen trennen die Buchstaben.",
    reiz: { art: "text", text: wort },
    optionen,
    richtig: optionen.find((o) => o.text === richtig)!.id,
    tafel: "morse",
    tafelOffen: true,
    hinweis: "Vergleiche jede Folge Buchstabe für Buchstabe mit der Tafel. Schon ein einziges Zeichen kann falsch sein.",
  };
}

/** ZC2 · S: Zu einer Morsefolge das richtige Wort wählen. */
function zc2MorseWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const wort = z.pick(CODE_WOERTER);
  const code = morseWort(wort);
  // Ablenker: gleich lang, möglichst viele gleiche Buchstaben an derselben Stelle und eine ähnlich lange Morsefolge.
  // So reicht weder die Länge der Folge noch der erste Buchstabe, um die Antwort zu finden.
  const bewertet = z
    .mischen(CODE_WOERTER.filter((w) => w !== wort && w.length === wort.length))
    .map((w) => ({
      w,
      punkte: [...w].filter((b, i) => b === wort[i]).length * 2 - Math.min(3, Math.abs(morseWort(w).length - code.length)),
    }))
    .sort((a, b) => b.punkte - a.punkte);
  // Mindestens zwei Ablenker beginnen wie das richtige Wort (soweit es solche gibt), damit der erste Buchstabe nicht reicht
  const gleichAnfang = bewertet.filter((x) => x.w[0] === wort[0]).map((x) => x.w);
  const vorn = z.auswahl(gleichAnfang.slice(0, 4), Math.min(2, gleichAnfang.length));
  const rest = z.auswahl(bewertet.map((x) => x.w).filter((w) => !vorn.includes(w)).slice(0, 5), 3 - vorn.length);
  const falsche = [...vorn, ...rest];
  const gruppen = code.split(" ");
  const optionen = z.mischen([wort, ...falsche]).map((text, i) => {
    // Rückmeldung für dieses Wort: die erste Gruppe der Folge, die nicht zu seinem Buchstaben passt
    const stelle = [...text].findIndex((b, k) => MORSE[b] !== gruppen[k]);
    return {
      id: `o${i}`,
      anzeige: { art: "text" as const, text },
      text,
      ...(text !== wort && stelle >= 0
        ? {
            fehlercode: "morse-wort-falsch",
            hinweis: `Bei ${text} passt der ${stelle + 1}. Buchstabe (${text[stelle]}) nicht zur ${stelle + 1}. Gruppe. Lies sie noch einmal mit der Tafel.`,
          }
        : {}),
    };
  });
  return {
    id: "zc2-morse-wort-waehlen",
    seed,
    format: "S",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Welches Wort ist das?",
    auftrag: "Nutrotto hat diese Morsefolge empfangen. Vier Wörter stehen zur Wahl. Welches Wort wurde gefunkt?",
    tipps: [
      "Lies die Folge Buchstabe für Buchstabe mit der Tafel. Ein größerer Abstand trennt zwei Buchstaben.",
      "Die Wörter sind gleich lang und sehen sich ähnlich. Lies darum alle Buchstaben, nicht nur den ersten.",
      "Streiche ein Wort, sobald ein Buchstabe nicht zur Folge passt.",
    ],
    erklaerung: "Die Leerzeichen zeigen, wo eine Gruppe endet. Lies jede Gruppe einzeln mit der Morsetafel.",
    reiz: { art: "morse", code },
    optionen,
    richtig: optionen.find((o) => o.text === wort)!.id,
    tafel: "morse",
    tafelOffen: true,
    hinweis: "Lies die Folge von links nach rechts und vergleiche jeden Buchstaben mit den Wörtern.",
  };
}

/**
 * Wörter für die Brailleschrift: 3 bis 5 Buchstaben, ohne Umlaute (die Tafel kennt nur A bis Z). In der deutschen Vollschrift
 * haben au, eu, ei, ie, ch, sch und st eigene Zeichen; Wörter damit fallen weg, damit "ein Buchstabe, eine Zelle" stimmt.
 */
const BRAILLE_WOERTER = CODE_WOERTER.filter((w) => w.length >= 3 && w.length <= 5 && !/AU|EU|EI|IE|CH|SCH|ST/.test(w));

const BRAILLE_NOTIZ =
  "Hier hat jeder Buchstabe eine eigene Zelle. In echter Brailleschrift gibt es für Gruppen wie sch oder ei eigene Zeichen.";

const brailleFolge = (wort: string): BraillePunkte[] => [...wort].map((b) => BRAILLE[b]);
const punktText = (p: BraillePunkte) => punktNummern(p).join("");
const brailleSchluessel = (folge: readonly BraillePunkte[]) => folge.map(punktText).join(" ");

/** Dieselbe Zelle mit genau einem umgeschalteten Punkt; nie eine leere Zelle. */
function zelleMitFehler(zelle: BraillePunkte, z: ReturnType<typeof zufall>): BraillePunkte {
  const moegliche = [0, 1, 2, 3, 4, 5].filter((i) => zelle.filter((_, k) => k !== i).some(Boolean) || !zelle[i]);
  const i = z.pick(moegliche);
  return zelle.map((p, k) => (k === i ? 1 - p : p)) as unknown as BraillePunkte;
}

/** Zelle an `stelle` durch einen Nachbarbuchstaben ersetzen (genau ein Punkt anders); null, wenn es keinen gibt. */
function ersetzeDurchNachbar(folge: readonly BraillePunkte[], stelle: number, z: ReturnType<typeof zufall>): BraillePunkte[] | null {
  const nachbarn = nachbarZellen(folge[stelle]);
  if (!nachbarn.length) return null;
  const neu = z.pick(nachbarn);
  return folge.map((zelle, i) => (i === stelle ? neu : zelle));
}

/** Zwei benachbarte, verschiedene Zellen vertauschen; null, wenn alle gleich sind. */
function vertauscheZwei(folge: readonly BraillePunkte[], z: ReturnType<typeof zufall>): BraillePunkte[] | null {
  const moegliche = folge.flatMap((zelle, i) => (i + 1 < folge.length && punktText(zelle) !== punktText(folge[i + 1]) ? [i] : []));
  if (!moegliche.length) return null;
  const i = z.pick(moegliche);
  return folge.map((zelle, k) => (k === i ? folge[i + 1] : k === i + 1 ? folge[i] : zelle));
}

/**
 * Drei Ablenker mit ähnlichem Muster: zwei Reihen, in denen eine Zelle zu einem Nachbarbuchstaben wird (an verschiedenen
 * Stellen), und eine Reihe mit vertauschten Zellen. Fehlt eine Art, springt ein einzelner umgeschalteter Punkt ein.
 */
function braillAblenker(richtig: BraillePunkte[], z: ReturnType<typeof zufall>): BraillePunkte[][] {
  const bekannt = new Set([brailleSchluessel(richtig)]);
  const ablenker: BraillePunkte[][] = [];
  const nimm = (folge: BraillePunkte[] | null) => {
    if (!folge) return;
    const schluessel = brailleSchluessel(folge);
    if (bekannt.has(schluessel) || ablenker.length >= 3) return;
    bekannt.add(schluessel);
    ablenker.push(folge);
  };
  const stellen = z.mischen(richtig.map((_, i) => i));
  nimm(ersetzeDurchNachbar(richtig, stellen[0], z));
  nimm(ersetzeDurchNachbar(richtig, stellen[1 % stellen.length], z));
  nimm(vertauscheZwei(richtig, z));
  let versuche = 0;
  while (ablenker.length < 3 && versuche++ < 200) {
    const stelle = z.int(0, richtig.length - 1);
    nimm(richtig.map((zelle, i) => (i === stelle ? zelleMitFehler(zelle, z) : zelle)));
  }
  return ablenker;
}

const BRAILLE_E_RAHMEN = [
  "Nutrotto beschriftet ein Schild in Brailleschrift.",
  "Nutrotto stanzt Punkte in ein Blatt für einen blinden Freund.",
  "Nutrotto baut einen Aufzugknopf mit Brailleschrift.",
];

/** ZC1 · E: Eine Braille-Zelle für einen Buchstaben einstellen. */
function zc1BrailleEinstellen(seed: number): AufgabeE {
  const z = zufall(seed);
  const buchstabe = z.pick(BUCHSTABEN);
  const punkte = BRAILLE[buchstabe];
  return {
    id: "zc1-braille-einstellen",
    seed,
    format: "E",
    station: "Zeichencodes",
    kompetenz: "ZC1",
    titel: "Die Braille-Zelle einstellen",
    auftrag: `${z.pick(BRAILLE_E_RAHMEN)} Hebe die Punkte der Zelle so an, dass sie den Buchstaben ${buchstabe} zeigt. Die Tafel hilft dir.`,
    tipps: [
      "Suche zuerst den Buchstaben in der Braille-Tafel.",
      "Sieh dir an, welche Punkte dort groß sind. Nur diese Punkte sind erhöht.",
      "Tippe jeden erhöhten Punkt an. Alle anderen Punkte bleiben klein. Mit den Tasten 1 bis 6 geht es auch.",
    ],
    erklaerung: "Die Punkte sind von oben nach unten nummeriert: links 1, 2, 3 und rechts 4, 5, 6.",
    geraet: "braille",
    buchstabe,
    zielPunkte: punkte,
    tafel: "braille",
    tafelOffen: true,
  };
}

const BRAILLE_T_RAHMEN = [
  "Nutrotto fährt mit dem Finger über ein Wort in Brailleschrift.",
  "Am Aufzug klebt ein Schild in Brailleschrift.",
  "Auf einer Speisekarte steht ein Wort in Brailleschrift.",
];

/** ZC2 · T: Ein Wort aus einer Reihe von Braille-Zellen lesen. */
function zc2BrailleLesen(seed: number): AufgabeT {
  const z = zufall(seed);
  const wort = z.pick(BRAILLE_WOERTER);
  return {
    id: "zc2-braille-lesen",
    seed,
    format: "T",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Das Braille-Wort lesen",
    auftrag: `${z.pick(BRAILLE_T_RAHMEN)} Lies die Zellen von links nach rechts und tippe das Wort.`,
    tipps: [
      "Jede Zelle ist ein Buchstabe. Schau dir die erhöhten Punkte der ersten Zelle an.",
      "Suche das Punktmuster in der Braille-Tafel und lies den Buchstaben daneben ab.",
      "Mache das mit jeder Zelle von links nach rechts. Die Buchstaben ergeben zusammen das Wort.",
    ],
    erklaerung: BRAILLE_NOTIZ,
    reiz: [{ art: "braille", folge: brailleFolge(wort) }],
    eingabe: { label: "Das Wort", platzhalter: "", art: "text" },
    erwartet: [wort],
    tafel: "braille",
    tafelOffen: true,
    hinweis: "Schlage die Zellen, bei denen du unsicher bist, noch einmal in der Tafel nach.",
  };
}

/** ZC1 · S: Die richtige Braille-Reihe zu einem Wort wählen. Die falschen Reihen unterscheiden sich um einen Punkt. */
function zc1BrailleWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const wort = z.pick(BRAILLE_WOERTER);
  const richtig = brailleFolge(wort);
  const folgen: BraillePunkte[][] = [richtig, ...braillAblenker(richtig, z)];
  const optionen = z.mischen(folgen).map((folge, i) => ({
    id: `o${i}`,
    anzeige: { art: "braille" as const, folge },
    text: `Braille ${brailleSchluessel(folge)}`,
  }));
  return {
    id: "zc1-braille-waehlen",
    seed,
    format: "S",
    station: "Zeichencodes",
    kompetenz: "ZC1",
    titel: "Welche Braille-Reihe passt?",
    auftrag: `Nutrotto sucht das Schild mit dem Wort ${wort}. Vier Reihen aus Braille-Zellen stehen zur Wahl. Wähle die richtige.`,
    tipps: [
      "Suche jeden Buchstaben des Wortes in der Braille-Tafel.",
      "Die Reihen sehen sich ähnlich. Vergleiche zuerst die Reihen untereinander: Wo unterscheiden sie sich?",
      "Schlage nur die Zellen nach, in denen sich die Reihen unterscheiden. Passt der Buchstabe aus dem Wort?",
    ],
    erklaerung: "Bei den falschen Reihen passt eine Zelle zu einem anderen Buchstaben, oder zwei Zellen sind vertauscht.",
    reiz: { art: "text", text: wort },
    optionen,
    richtig: optionen.find((o) => o.text === `Braille ${brailleSchluessel(richtig)}`)!.id,
    tafel: "braille",
    tafelOffen: true,
    hinweis: "Vergleiche die Zellen der Reihe Punkt für Punkt mit der Tafel.",
  };
}

/** ZC2 · F: In einer Reihe aus Braille-Zellen stimmt genau eine Zelle nicht zum Wort. */
function zc2BrailleFehler(seed: number): AufgabeF {
  const z = zufall(seed);
  const wort = z.pick(BRAILLE_WOERTER);
  const richtig = brailleFolge(wort);
  const index = z.int(0, richtig.length - 1);
  // Der Fehler ist meist ein Nachbarbuchstabe (genau ein Punkt anders): so entsteht der typische Lesefehler
  const nachbarn = nachbarZellen(richtig[index]);
  const falsch = nachbarn.length ? z.pick(nachbarn) : zelleMitFehler(richtig[index], z);
  const punkte = richtig.map((zelle, i) => (i === index ? falsch : zelle));
  return {
    id: "zc2-braille-fehler",
    seed,
    format: "F",
    art: "sequenz",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Eine Zelle stimmt nicht",
    auftrag: `Nutrotto hat das Wort ${wort} in Brailleschrift gestanzt, aber eine Zelle ist falsch. Welche?`,
    tipps: [
      "Suche jeden Buchstaben des Wortes in der Braille-Tafel.",
      "Vergleiche die Zellen von links nach rechts mit dem Muster aus der Tafel.",
      "Bei einer Zelle sitzt ein Punkt zu viel oder es fehlt einer. Zähle die erhöhten Punkte nach.",
    ],
    erklaerung: `Bei Stelle ${index + 1} sitzt ein Punkt falsch${
      BUCHSTABEN.some((b) => punktText(BRAILLE[b]) === punktText(falsch)) ? `. Die Zelle zeigt ${BUCHSTABEN.find((b) => punktText(BRAILLE[b]) === punktText(falsch))} statt ${wort[index]}` : ""
    }. Zähle die erhöhten Punkte nach.`,
    tokens: punkte.map(punktText),
    richtig: richtig.map(punktText),
    punkte,
    fehlerIndex: index,
    fehlerCode: "braillezelle-falsch",
    reiz: { art: "text", text: wort },
    tafel: "braille",
    tafelOffen: true,
  };
}

/** BI2 · T: Eine Dezimalzahl als Binärzahl tippen. */
function bi2Schreiben(seed: number): AufgabeT {
  const z = zufall(seed);
  const zahl = z.int(20, 250);
  const bin8 = zuBasis(zahl, 2, 8);
  return {
    id: "bi2-binaer-schreiben",
    seed,
    format: "T",
    station: "Schalterreihe",
    kompetenz: "BI2",
    titel: "Als Binärzahl schreiben",
    auftrag: `Nutrotto braucht die Zahl ${zahl} als Binärzahl. Schreibe sie auf. Vorn darfst du Nullen auffüllen, bis es acht Stellen sind, du musst es aber nicht.`,
    tipps: [
      "Teile die Zahl immer wieder durch 2, bis 0 herauskommt.",
      "Schreibe jeden Rest auf. Der erste Rest ist die Stelle ganz rechts, der letzte Rest die Stelle ganz links.",
      `${zahl} : 2 = ${Math.floor(zahl / 2)} Rest ${zahl % 2}. Dieser erste Rest ist die Stelle ganz rechts. Teile ${Math.floor(zahl / 2)} dann weiter durch 2.`,
    ],
    erklaerung: "Mit der Divisionsmethode: Immer wieder durch 2 teilen. Die Reste von unten nach oben gelesen sind die Bits.",
    reiz: [{ art: "text", text: String(zahl) }],
    eingabe: { label: "Binärzahl", platzhalter: "Nullen und Einsen", art: "bits" },
    erwartet: [bin8],
    hinweis: "Teile durch 2 und lies die Reste von unten nach oben.",
  };
}

/** BI3 · S: Die größte von vier Binärzahlen wählen (verschieden lang oder gleich lang, immer mit Falle „mehr Einsen“). */
function bi3Groesste(seed: number): AufgabeS {
  const z = zufall(seed);
  const { werte: liste, modus, vorn } = vierBinaerzahlen(z);
  const groesster = Math.max(...liste);
  const siegerText = zuBasis(groesster, 2);
  const meisteEinsen = liste.find((w) => einsenVon(w) > einsenVon(groesster))!;
  // Jede falsche Wahl bekommt einen Hinweis auf ihren wahrscheinlichen Denkfehler (ohne die richtige Zahl zu nennen).
  const optionen = z.mischen(liste).map((wert, i) => {
    const text = zuBasis(wert, 2);
    const grund =
      wert === groesster
        ? undefined
        : wert === meisteEinsen
          ? { fehlercode: "mehr-einsen-gewaehlt", hinweis: "Du hast die Zahl mit den meisten Einsen gewählt. Die Zahl der Einsen entscheidet nicht. Erst zählt die Länge, dann der Vergleich von links." }
          : modus === "laenge"
            ? { fehlercode: "laenge-uebersehen", hinweis: "Eine andere Zahl hat mehr Stellen. Ohne führende Nullen ist die längste Zahl die größte." }
            : { fehlercode: "stelle-uebersehen", hinweis: "Vergleiche von links. An der ersten Stelle, an der sich die Zahlen unterscheiden, hat eine andere Zahl eine 1 und diese Zahl eine 0." };
    return { id: `o${i}`, anzeige: { art: "text" as const, text }, text, ...grund };
  });
  return {
    id: "bi3-groesste-waehlen",
    seed,
    format: "S",
    station: "Schalterreihe",
    kompetenz: "BI3",
    titel: "Welche Binärzahl ist am größten?",
    auftrag: "Nutrotto hat vier Binärzahlen aufgeschrieben. Eine ist die größte. Wähle sie. Rechne die Zahlen nicht in Dezimalzahlen um.",
    tipps: [
      "Zähle zuerst die Stellen jeder Zahl. Mehr Einsen heißt nicht, dass eine Zahl größer ist.",
      "Hat eine Zahl mehr Stellen als eine andere, ist sie größer (ohne führende Nullen). Sind Zahlen gleich lang, vergleiche von links Stelle für Stelle.",
      modus === "laenge"
        ? `Die längste Zahl hat ${siegerText.length} Stellen. Eine kürzere Zahl kann mehr Einsen haben und trotzdem kleiner sein.`
        : `Bei allen Zahlen steht vorn ${vorn}. Vergleiche ab der nächsten Stelle und achte auf die erste Stelle, die sich unterscheidet.`,
    ],
    erklaerung:
      modus === "laenge"
        ? "Die längste Zahl ist die größte. Mehr Einsen machen eine Zahl nicht größer."
        : `Alle Zahlen beginnen mit ${vorn}. Die erste Stelle, an der sie sich unterscheiden, entscheidet. Mehr Einsen machen eine Zahl nicht größer.`,
    reiz: { art: "text", text: "Vier Bitreihen" },
    ohneBuehne: true,
    optionen,
    richtig: optionen.find((o) => o.text === siegerText)!.id,
    hinweis: "Erst zählt die Länge, dann vergleichst du von links. Die Anzahl der Einsen entscheidet nicht.",
  };
}

/** BI3 · Z: Binärzahlen den Größenrängen zuordnen. */
function bi3Ordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const { werte: liste, modus, vorn } = vierBinaerzahlen(z);
  const sortiert = [...liste].sort((a, b) => b - a);
  const rang = ["größte", "zweitgrößte", "drittgrößte", "kleinste"];
  const links = z.mischen(liste).map((wert, i) => ({ id: `b${i}`, anzeige: { art: "text" as const, text: zuBasis(wert, 2) }, wert }));
  const rechts = z.mischen(sortiert.map((_, i) => ({ id: `r${i}`, anzeige: { art: "text" as const, text: rang[i] } })));
  const rangVonWert = new Map(sortiert.map((wert, i) => [wert, `r${i}`]));
  return {
    id: "bi3-binaerzahlen-ordnen",
    seed,
    format: "Z",
    station: "Schalterreihe",
    kompetenz: "BI3",
    titel: "Ordne nach Größe",
    auftrag: "Nutrotto hat vier Binärzahlen aufgeschrieben. Ordne jeder Zahl ihren Rang zu: von der größten bis zur kleinsten. Rechne die Zahlen nicht in Dezimalzahlen um.",
    tipps: [
      "Zähle zuerst die Stellen jeder Zahl. Mehr Einsen heißt nicht, dass eine Zahl größer ist.",
      "Hat eine Zahl mehr Stellen als eine andere, ist sie größer (ohne führende Nullen). Sind Zahlen gleich lang, vergleiche von links Stelle für Stelle.",
      modus === "laenge"
        ? "Sortiere zuerst nach der Länge. Nur bei gleich langen Zahlen musst du von links vergleichen."
        : `Bei allen Zahlen steht vorn ${vorn}. Vergleiche ab der nächsten Stelle und achte auf die erste Stelle, die sich unterscheidet.`,
    ],
    erklaerung:
      modus === "laenge" ? "Erst entscheidet die Länge, bei gleicher Länge der Vergleich von links." : `Alle sind gleich lang und beginnen mit ${vorn}. Die erste Stelle, an der sie sich unterscheiden, entscheidet.`,
    links: links.map(({ id, anzeige }) => ({ id, anzeige })),
    rechts,
    loesung: Object.fromEntries(links.map(({ id, wert }) => [id, rangVonWert.get(wert)!])),
    hinweis: "Vergleiche zuerst die Länge der Zahlen, bei gleicher Länge dann von links Stelle für Stelle.",
  };
}

/** RG1 · Z: RGB-Tripel und Farben paaren (die vier Farben liegen weit auseinander). */
function rg1Zuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const farben = farbenMitAbstand(z, 4);
  const links = farben.map((f, i) => ({ id: `f${i}`, anzeige: { art: "text" as const, text: f.rgb.join(", ") } }));
  const rechts = z.mischen(
    farben.map((f, i) => ({ id: `c${i}`, anzeige: { art: "farbe" as const, rgb: f.rgb, name: f.name } })),
  );
  return {
    id: "rg1-rgb-zuordnen",
    seed,
    format: "Z",
    station: "Farbmischer",
    kompetenz: "RG1",
    titel: "RGB-Werte und Farben",
    auftrag: "Vier RGB-Tripel und vier Farben. Ordne jedem Tripel die passende Farbe zu.",
    tipps: [
      "Vergleiche die drei Werte: Welche Grundfarben leuchten stark?",
      "Rot und Grün ergeben Gelb, Rot und Blau ergeben Magenta, Grün und Blau ergeben Cyan. Mit kleineren Werten wird die Mischung gedeckter, zum Beispiel Lila oder Türkis.",
      "Große gleiche Werte machen die Farbe hell; kleine Werte machen sie dunkel.",
    ],
    erklaerung: "Sieh zuerst, welche Lampe am stärksten leuchtet, und dann, wie hell die Mischung insgesamt ist.",
    links,
    rechts,
    loesung: Object.fromEntries(farben.map((_, i) => [`f${i}`, `c${i}`])),
    hinweis: "Sieh dir bei jedem Tripel an, welche Lampe am stärksten leuchtet und wie hell die Mischung insgesamt ist.",
  };
}

/** Schreibweisen eines Farbnamens, die als richtig gelten: Umlaute als ue/u, Weiß als weiss, bei Hell und Dunkel auch die Kurzform. */
function farbnamenVarianten(name: string, liste: readonly string[] = []): string[] {
  const kurz = name.replace(/^(Hell|Dunkel)(?=.)/, "");
  const kurzForm = kurz.charAt(0).toUpperCase() + kurz.slice(1);
  const formen = new Set<string>();
  // Die Kurzform gilt nur, wenn sie in der gezeigten Liste nicht selbst eine andere Farbe ist (Blau neben Dunkelblau).
  const kurzErlaubt = kurz !== name && !liste.includes(kurzForm);
  for (const n of kurzErlaubt ? [name, kurzForm] : [name]) {
    formen.add(n);
    formen.add(n.replace(/ü/g, "ue"));
    formen.add(n.replace(/ü/g, "u"));
  }
  return [...formen];
}

/** RG1 · T: Aus einem RGB-Tripel den Farbnamen tippen. */
function rg1FarbeNennen(seed: number): AufgabeT {
  const z = zufall(seed);
  const ziel = z.pick(FARBEN);
  const kurz = ziel.name.replace(/^(Hell|Dunkel)(?=.)/, "");
  const kurzAnzeige = kurz.charAt(0).toUpperCase() + kurz.slice(1);
  // Nur acht Namen stehen zur Wahl, damit die Liste nicht erschlägt (die gesuchte ist immer dabei).
  const gezeigt = new Set([ziel, ...z.auswahl(FARBEN.filter((f) => f !== ziel), 7)]);
  const namen = FARBEN.filter((f) => gezeigt.has(f)).map((f) => f.name);
  const kurzGilt = kurz !== ziel.name && !namen.includes(kurzAnzeige);
  return {
    id: "rg1-farbe-nennen",
    seed,
    format: "T",
    station: "Farbmischer",
    kompetenz: "RG1",
    titel: "Wie heißt die Farbe?",
    auftrag: "Ein Farbfeld und seine drei RGB-Werte sind zu sehen. Tippe den passenden Namen aus der Liste. Groß- und Kleinschreibung ist egal.",
    tipps: [
      "Vergleiche die drei Werte: Welche Grundfarben leuchten stark?",
      "Rot und Grün ergeben Gelb, Rot und Blau ergeben Magenta, Grün und Blau ergeben Cyan. Mit kleineren Werten wird die Mischung gedeckter, zum Beispiel Lila oder Türkis.",
      "Große gleiche Werte machen die Farbe hell; kleine Werte machen sie dunkel.",
    ],
    erklaerung: `Der größte Wert gibt die Hauptfarbe, die anderen beiden färben sie um.${kurzGilt ? ` Auch die Kurzform ${kurzAnzeige} zählt.` : ""}`,
    reiz: [
      { art: "farbe", rgb: ziel.rgb },
      { art: "text", text: `Namen: ${namen.join(", ")}` },
    ],
    eingabe: { label: "Farbname", platzhalter: "z. B. Rot", art: "text" },
    erwartet: farbnamenVarianten(ziel.name, namen),
    hinweis: "Vergleiche die drei Werte und die Farbnamen in der Liste.",
  };
}

/** RG2 · Z: Vier Farben nach ihrer Lichtsumme (Rot + Grün + Blau) in eine Reihenfolge bringen. */
function rg2Helligkeit(seed: number): AufgabeZ {
  const z = zufall(seed);
  const summe = (f: (typeof FARBEN)[number]) => f.rgb[0] + f.rgb[1] + f.rgb[2];
  // So wirkt die Farbe auf das Auge: Grün zählt viel, Blau wenig (übliche Gewichte der Helligkeit).
  const wirkung = (f: (typeof FARBEN)[number]) => 0.299 * f.rgb[0] + 0.587 * f.rgb[1] + 0.114 * f.rgb[2];
  let liste: (typeof FARBEN)[number][] = [];
  for (let versuch = 0; versuch < 200; versuch++) {
    const wahl = z.auswahl(FARBEN, 4);
    const s = wahl.map(summe).sort((a, b) => a - b);
    if (s.every((w, i) => i === 0 || w - s[i - 1] >= 40) || versuch === 199) {
      liste = wahl;
      break;
    }
  }
  const sortiert = [...liste].sort((a, b) => summe(a) - summe(b));
  const rang = ["kleinste Lichtsumme", "zweitkleinste Lichtsumme", "zweitgrößte Lichtsumme", "größte Lichtsumme"];
  const links = liste.map((f, i) => ({ id: `f${i}`, anzeige: { art: "farbe" as const, rgb: f.rgb, name: f.name, zeigeZahlen: true } }));
  const rechts = z.mischen(sortiert.map((_, i) => ({ id: `r${i}`, anzeige: { art: "text" as const, text: rang[i] } })));
  const rangVonFarbe = new Map(sortiert.map((f, i) => [f.name, `r${i}`]));
  // Ein Paar, bei dem die Reihenfolge der Summe nicht zur Wirkung auf das Auge passt, macht den Unterschied sichtbar.
  let beispiel = "";
  for (const a of sortiert)
    for (const b of sortiert)
      if (!beispiel && summe(a) < summe(b) && wirkung(a) > wirkung(b) + 8)
        beispiel = ` Zum Beispiel wirkt ${a.name} heller als ${b.name}, obwohl ${b.name} die größere Lichtsumme hat.`;
  return {
    id: "rg2-helligkeit-ordnen",
    seed,
    format: "Z",
    station: "Farbmischer",
    kompetenz: "RG2",
    titel: "Lichtsumme vergleichen",
    auftrag: "Ordne die vier Farben nach ihrer Lichtsumme, von der kleinsten bis zur größten.",
    regel: { titel: "So geht es:", schritte: ["Die Lichtsumme ist Rot + Grün + Blau.", "Sie sagt, wie viel Licht die drei Lampen zusammen liefern.", "Rechne sie für jede Farbe aus und vergleiche."] },
    tipps: [
      "Die Lichtsumme ist die Summe der drei Werte: Rot + Grün + Blau.",
      "Rechne zuerst bei allen vier Farben die Summe aus. Schreibe sie dir auf.",
      "Suche die größte und die kleinste Summe. Danach sind die beiden in der Mitte leicht.",
    ],
    erklaerung: `Lichtsummen: ${sortiert.map((f) => `${f.name} ${summe(f)}`).join(", ")}\nDie Lichtsumme ist nur eine Faustregel: Unser Auge sieht Grün viel heller als Blau.${beispiel}`,
    links,
    rechts,
    loesung: Object.fromEntries(liste.map((f, i) => [`f${i}`, rangVonFarbe.get(f.name)!])),
    hinweis: "Addiere bei jeder Farbe Rot + Grün + Blau und vergleiche die vier Summen.",
  };
}

/** RG2 · T: Den fehlenden Wert eines Grautons ergänzen. */
function rg2FehlenderWert(seed: number): AufgabeT {
  const z = zufall(seed);
  const wert = z.next() < 0.15 ? z.pick([0, 255]) : z.int(20, 235);
  const fehlt = z.pick(["Rot", "Grün", "Blau"]);
  const text = ["Rot", "Grün", "Blau"].map((name) => `${name} ${name === fehlt ? "?" : wert}`).join(", ");
  const extrem = wert === 0 ? " Alle Lampen aus ist Schwarz." : wert === 255 ? " Alle Lampen voll ist Weiß." : "";
  return {
    id: "rg2-fehlender-wert",
    seed,
    format: "T",
    station: "Farbmischer",
    kompetenz: "RG2",
    titel: "Der fehlende Grauwert",
    auftrag: "Das Farbfeld zeigt einen Grauton. Einer der drei Werte fehlt. Welcher Wert muss es sein? Tippe ihn.",
    tipps: [
      "Ein Grauton hat keinen Bunt-Anteil.",
      "Bei einem Grauton leuchten die drei Lampen gleich stark.",
      "Sieh dir die beiden Werte an, die du kennst. Was sagt das über den dritten?",
    ],
    erklaerung: `Bei einem Grauton sind alle drei Werte gleich.${extrem}`,
    reiz: [
      { art: "farbe", rgb: [wert, wert, wert], name: "Der Grauton" },
      { art: "text", text },
    ],
    eingabe: { label: "Der fehlende Wert", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(wert)],
    hinweis: "Bei einem Grauton sind alle drei Werte gleich groß.",
  };
}

/** Alle Schreibweisen einer RGB-Antwort: Trennzeichen Komma, Semikolon, Schrägstrich, Strich oder Leerzeichen (Leerzeichen entfallen beim Prüfen). */
function rgbSchreibweisen(rgb: readonly number[]): string[] {
  const trenner = [",", ";", "/", "-", ""];
  const formen: string[] = [];
  for (const t1 of trenner) for (const t2 of trenner) formen.push(`${rgb[0]}${t1}${rgb[1]}${t2}${rgb[2]}`);
  return formen;
}

/** RG3 · T: Ein Hex-Code als RGB-Werte tippen. */
function rg3RgbWerte(seed: number): AufgabeT {
  const z = zufall(seed);
  const ziel = hexFarbe(z);
  const [r, g, b] = ziel.rgb;
  const hex = `#${ziel.rgb.map((w) => zuBasis(w, 16, 2)).join("")}`;
  return {
    id: "rg3-hex-als-rgb",
    seed,
    format: "T",
    station: "Farbmischer",
    kompetenz: "RG3",
    titel: "Der Hex-Code als Zahlen",
    auftrag: "Lies den Hex-Code und trage die drei RGB-Werte in die Felder ein: erst Rot, dann Grün, dann Blau.",
    tipps: [
      "Teile den Code in drei Zweierblöcke.",
      "Rechne jeden Block als Hex-Zahl.",
      "Die Reihenfolge ist Rot, Grün, Blau.",
    ],
    erklaerung: "Jeder Zweierblock ist eine Hex-Zahl. Die Blöcke stehen der Reihe nach für Rot, Grün und Blau.",
    reiz: [{ art: "text", text: hex }],
    eingabe: { label: "Rot, Grün, Blau", platzhalter: "0 bis 255", art: "rgb" },
    erwartet: [`${r}, ${g}, ${b}`, ...rgbSchreibweisen(ziel.rgb)],
    tafel: "hex",
    hinweis: "Lies jeden Zweierblock als Hex-Zahl.",
  };
}

/** HX2 · T: Eine Dezimalzahl als Hex-Code schreiben. */
function hx2HexSchreiben(seed: number): AufgabeT {
  const z = zufall(seedFuer(seed, "hx2-hex-schreiben"));
  const zahl = z.int(5, 255);
  const hex = zuBasis(zahl, 16, 2);
  // Rechenbeispiel im Tipp 3 mit einer anderen Zahl (Quotient und Rest über 9, damit die Buchstaben vorkommen)
  const beispiel = zahl === 171 ? 186 : 171;
  return {
    id: "hx2-hex-schreiben",
    seed,
    format: "T",
    station: "Hexpult",
    kompetenz: "HX2",
    titel: "Als Hex-Code schreiben",
    auftrag: "Nutrotto soll diese Zahl als Hex-Code speichern. Schreibe den Hex-Code mit zwei Stellen.",
    tipps: [
      "Teile die Zahl durch 16. Der Quotient ist die linke Ziffer, der Rest die rechte.",
      "Jede Stelle des Hex-Codes ist nur ein Zeichen. Ist der Quotient oder der Rest größer als 9, schreibst du einen Buchstaben (10 ist A, 11 ist B, 12 ist C, 13 ist D, 14 ist E, 15 ist F).",
      `Zum Beispiel gilt ${beispiel} : 16 = ${Math.floor(beispiel / 16)} Rest ${beispiel % 16}. ${Math.floor(beispiel / 16)} ist ${ZIFFERN[Math.floor(beispiel / 16)]} und ${beispiel % 16} ist ${ZIFFERN[beispiel % 16]}, also ${zuBasis(beispiel, 16, 2)}. Ist die Zahl kleiner als 16, bekommt der Hex-Code vorne eine 0.`,
    ],
    erklaerung: "Quotient und Rest sind je eine Ziffer. Ab 10 schreibst du sie als Buchstabe, und bei einer Zahl unter 16 steht vorn eine 0.",
    reiz: [{ art: "text", text: String(zahl) }],
    eingabe: { label: "Hex-Code", platzhalter: "zwei Stellen", art: "hex" },
    erwartet: [hex],
    tafel: "hex",
    hinweis: "Mache die Probe. Linke Ziffer · 16 + rechte Ziffer muss die Zahl ergeben.",
  };
}

/** CK1/CK2 · S: Rückmeldung für ein falsches Wort: die erste Stelle, an der es nicht zum decodierten Wort passt (ohne den Buchstaben zu verraten). */
function ckAblenkerHinweis(wort: string, gewaehlt: string, weiter: (stelle: number) => string): { fehlercode?: string; hinweis?: string } {
  const stelle = [...gewaehlt].findIndex((b, i) => b !== wort[i]);
  if (gewaehlt === wort || stelle < 0) return {};
  return {
    fehlercode: "wort-passt-nicht",
    hinweis: `Bei ${gewaehlt} passt der ${stelle + 1}. Buchstabe (${gewaehlt[stelle]}) nicht zum Code. ${weiter(stelle)}`,
  };
}

/** CK1 · S: Das Wort wählen, das im Code steckt. */
function ck1Waehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const wort = z.pick(CODE_WOERTER);
  const buch = baueCodebuch(wort, z, { extra: 2, ordnung: "code" });
  const falsche = aehnlicheWoerter(wort, CODE_WOERTER, 4, z);
  const optionen = z.mischen([wort, ...falsche]).map((text, i) => ({
    id: `o${i}`,
    anzeige: { art: "text" as const, text },
    text,
    ...ckAblenkerHinweis(wort, text, (stelle) => `Decodiere das ${stelle + 1}. Zeichen des Codes noch einmal.`),
  }));
  return {
    id: "ck1-codebuch-waehlen",
    seed,
    format: "S",
    station: "Codeknacker",
    kompetenz: "CK1",
    titel: "Welches Wort steckt im Code?",
    auftrag: "Ein Wort wurde mit diesem Codebuch codiert. Decodiere den Code und wähle das Wort aus den fünf Möglichkeiten.",
    tipps: [
      "Suche jedes Zeichen des Codes in der Zeile „Code“ des Codebuchs. Darunter steht der Klartext-Buchstabe.",
      "Die Reihenfolge bleibt gleich. Alle Wörter sind gleich lang und fangen oft gleich an: Decodiere mindestens zwei Zeichen.",
      "Streiche ein Wort, sobald ein decodierter Buchstabe nicht zu ihm passt. Am Ende darf nur ein Wort übrig bleiben.",
    ],
    erklaerung: "Streiche jedes Wort, bei dem schon ein decodierter Buchstabe nicht passt. Dann musst du nicht jedes Zeichen prüfen.",
    reiz: { art: "text", text: codebuchText(buch.eintraege, buch.code) },
    optionen,
    richtig: optionen.find((o) => o.text === wort)!.id,
    hinweis: "Suche jedes Zeichen des Codes in der Zeile „Code“ des Codebuchs.",
  };
}

/** CK2 · S: Das Wort wählen, das zum Zahlen-Code gehört. */
function ck2Waehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const wort = z.pick(CODE_WOERTER);
  const v = ck2Verfahren(wort, ck2Art(z));
  const falsche = aehnlicheWoerter(wort, CODE_WOERTER, 4, z);
  const optionen = z.mischen([wort, ...falsche]).map((text, i) => ({
    id: `o${i}`,
    anzeige: { art: "text" as const, text },
    text,
    ...ckAblenkerHinweis(wort, text, () => "Decodiere diese Stelle noch einmal."),
  }));
  return {
    id: "ck2-zahlen-waehlen",
    seed,
    format: "S",
    station: "Codeknacker",
    kompetenz: "CK2",
    titel: "Welches Wort gehört zu den Zahlen?",
    auftrag: "Decodiere den Code und wähle das passende Wort aus den fünf Möglichkeiten.",
    regel: v.regel,
    tipps: [
      ck2Tipps(v)[0],
      ck2Tipps(v)[1],
      "Übersetze eine Zahl nach der anderen. Streiche ein Wort, sobald ein Buchstabe nicht zu ihm passt. Am Ende darf nur ein Wort übrig bleiben.",
    ],
    erklaerung: ck2LesenSatz(v),
    reiz: { art: "text", text: `Code: ${v.code}` },
    optionen,
    richtig: optionen.find((o) => o.text === wort)!.id,
    hinweis: "Zähle jede Zahl im Alphabet nach.",
  };
}

/** HX1 · Z: Vier Hex-Bytes ihren Bitmustern zuordnen. */
function hx1Zuordnen(seed: number): AufgabeZ {
  const z = zufall(seedFuer(seed, "hx1-hex-zuordnen"));
  // Gezielte Verwechslungen: ein Paar mit vertauschten Viererblöcken (4C und C4), eines mit gleicher linker und eines
  // mit gleicher rechter Ziffer. So muss man beide Blöcke lesen, nicht nur den Anfang.
  const [a, b, c, d] = z.auswahl(Array.from({ length: 16 }, (_, i) => i), 4);
  const werte = z.mischen([a * 16 + b, b * 16 + a, a * 16 + c, d * 16 + b]);
  const links = werte.map((wert, i) => ({ id: `h${i}`, anzeige: { art: "text" as const, text: zuBasis(wert, 16, 2) } }));
  // Mit einer Lücke zwischen den Viererblöcken: Die Blockgrenze zu finden ist nicht die Aufgabe.
  const rechts = z.mischen(
    werte.map((wert, i) => ({
      id: `b${i}`,
      anzeige: { art: "text" as const, text: `${zuBasis(wert, 2, 8).slice(0, 4)} ${zuBasis(wert, 2, 8).slice(4)}` },
    })),
  );
  const loesung = Object.fromEntries(werte.map((_, i) => [`h${i}`, `b${i}`]));
  return {
    id: "hx1-hex-zuordnen",
    seed,
    format: "Z",
    station: "Hexpult",
    kompetenz: "HX1",
    titel: "Hex-Byte und Bitmuster",
    auftrag: "Nutrotto hat vier Hex-Bytes und vier Bitmuster durcheinandergebracht. Ordne jedes Byte seinem Bitmuster zu. Achte auf beide Hälften.",
    tipps: [
      "Teile jedes Hex-Byte in zwei Ziffern.",
      "Wandle jede Hex-Ziffer in vier Bit um. Die linke Ziffer ergibt die ersten vier Bit, die rechte die letzten vier. Zwei Bytes mit denselben Ziffern in anderer Reihenfolge haben verschiedene Bitmuster.",
      `Das Byte ${links[0].anzeige.art === "text" ? links[0].anzeige.text : ""} beginnt mit der Ziffer ${links[0].anzeige.art === "text" ? links[0].anzeige.text[0] : ""}; suche zuerst ihren Viererblock.`,
    ],
    erklaerung: "Zwei Bytes können dieselben Ziffern haben und trotzdem verschieden sein. Die linke Ziffer ergibt immer die ersten vier Bit.",
    links,
    rechts,
    loesung,
    tafel: "hex",
  };
}

/** RG3 · Z: Hex-Farbcodes den Farben zuordnen. */
function rg3Zuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const farben = z.auswahl(FARBEN, 4);
  const links = farben.map((f, i) => ({
    id: `h${i}`,
    anzeige: { art: "text" as const, text: `#${f.rgb.map((w) => zuBasis(w, 16, 2)).join("")}` },
  }));
  const rechts = z.mischen(
    farben.map((f, i) => ({
      id: `f${i}`,
      anzeige: { art: "farbe" as const, rgb: f.rgb, name: f.name },
    })),
  );
  const loesung = Object.fromEntries(farben.map((_, i) => [`h${i}`, `f${i}`]));
  return {
    id: "rg3-hex-zuordnen",
    seed,
    format: "Z",
    station: "Farbmischer",
    kompetenz: "RG3",
    titel: "Hex-Codes und Farben",
    auftrag: "Vier Hex-Farbcodes und vier Farben. Ordne jedem Code die passende Farbe zu.",
    tipps: [
      "Teile jeden Code nach dem Doppelkreuz in drei Zweierblöcke.",
      "Der erste Block gehört zu Rot, der zweite zu Grün, der dritte zu Blau.",
      "Suche zuerst nach einem Code mit einem sehr kleinen oder sehr großen Rot-Anteil; dann bleiben weniger Möglichkeiten.",
    ],
    erklaerung: "Setze jeden Block in eine Zahl um, der Reihe nach Rot, Grün, Blau. Sehr kleine oder sehr große Blöcke erkennst du sofort.",
    links,
    rechts,
    loesung,
    tafel: "hex",
  };
}

/** ZC1 · T: Ein Wort in Morse schreiben. Die Tafel bleibt sichtbar. */
function zc1Morse(seed: number): AufgabeT {
  const z = zufall(seed);
  const wort = z.pick(CODE_WOERTER);
  const code = morseWort(wort);
  return {
    id: "zc1-morse-schreiben",
    seed,
    format: "T",
    station: "Zeichencodes",
    kompetenz: "ZC1",
    titel: "Ein Wort funken",
    auftrag: `Nutrotto will das Wort ${wort} funken. Baue die Morsefolge mit den Tasten.`,
    tipps: [
      "Suche jeden Buchstaben in der Morse-Tafel.",
      "Tippe die Zeichen eines Buchstabens (kurz oder lang), dann „Buchstabe fertig“. Mit ⌫ löschst du das letzte Zeichen.",
      `${wort[0]} ist ${morseKurzLang(MORSE[wort[0]])}. Tippe das zuerst.`,
    ],
    erklaerung: "Jeder Buchstabe hat seine eigene Gruppe aus Punkten und Strichen. Die Leerzeichen trennen die Buchstaben.",
    reiz: [{ art: "text", text: wort }],
    eingabe: { label: "Morsezeichen", platzhalter: "z. B. ... --- ...", art: "morse" },
    erwartet: [code],
    tafel: "morse",
    tafelOffen: true,
    hinweis: "Vergleiche deine Gruppen mit der Morse-Tafel.",
  };
}

function falschesMorse(code: string, z: ReturnType<typeof zufall>) {
  const zeichen = code.split("");
  const stelle = z.int(0, zeichen.length - 1);
  zeichen[stelle] = zeichen[stelle] === "." ? "-" : ".";
  return zeichen.join("");
}

/** CK1 · T: Mit einem fremden Codebuch decodieren. */
function ck1Codebuch(seed: number): AufgabeT {
  const z = zufall(seed);
  const wort = z.pick(CODE_WOERTER);
  // Das Codebuch steht nach dem Klartext sortiert (wie ein Wörterbuch): Das Code-Zeichen muss man in der Zeile „Code“ suchen.
  const buch = baueCodebuch(wort, z, { extra: 2, ordnung: "klar" });
  return {
    id: "ck1-codebuch-lesen",
    seed,
    format: "T",
    station: "Codeknacker",
    kompetenz: "CK1",
    titel: "Das fremde Codebuch",
    auftrag: "Ein Bote hat ein Wort mit diesem Codebuch codiert. Decodiere den Code und tippe das Wort.",
    tipps: [
      "Suche jedes Zeichen des Codes in der Zeile „Code“ des Codebuchs. Darunter steht der Klartext-Buchstabe.",
      `Das erste Code-Zeichen ist ${buch.code[0]}. Suche es in der Zeile „Code“. Der Buchstabe darunter ist der erste Buchstabe des Wortes.`,
      `Das Wort hat ${wort.length} Buchstaben und beginnt mit ${wort[0]}. Decodiere die übrigen Zeichen von links nach rechts.`,
    ],
    erklaerung: "Zum Decodieren suchst du das Zeichen in der Zeile Code und liest darunter den Buchstaben ab. Beim Codieren ist es umgekehrt.",
    reiz: [{ art: "text", text: codebuchText(buch.eintraege, buch.code) }],
    eingabe: { label: "Das Wort", platzhalter: "", art: "text" },
    erwartet: [wort],
    hinweis: "Suche jedes Zeichen des Codes in der Zeile „Code“ des Codebuchs.",
  };
}

/** Der Satz unter dem Lösungsbild beim Lesen eines Zahlen-Codes: nur die Einsicht, nicht die Zuordnung. */
function ck2LesenSatz(v: ReturnType<typeof ck2Verfahren>): string {
  return v.art === "paare"
    ? "Lies den Code in Päckchen mit zwei Ziffern. Jede Zahl ist die Nummer eines Buchstabens im Alphabet."
    : "Die Striche trennen die Nummern. Jede Zahl ist die Nummer eines Buchstabens im Alphabet.";
}

/** CK2 · T: Ein beschriebenes Verfahren ohne Tabelle anwenden. */
function ck2Alphabet(seed: number): AufgabeT {
  const z = zufall(seed);
  const wort = z.pick(CODE_WOERTER);
  const v = ck2Verfahren(wort, ck2Art(z));
  return {
    id: "ck2-alphabetzahlen",
    seed,
    format: "T",
    station: "Codeknacker",
    kompetenz: "CK2",
    titel: "Zahlen statt Buchstaben",
    auftrag: "Decodiere den Code und tippe das Wort.",
    regel: v.regel,
    tipps: ck2Tipps(v),
    erklaerung: ck2LesenSatz(v),
    reiz: [{ art: "text", text: `Code: ${v.code}` }],
    eingabe: { label: "Das Wort", platzhalter: "", art: "text" },
    erwartet: [wort],
    hinweis: "Zähle jede Zahl im Alphabet nach.",
  };
}

/** ZC1 · F: In einem Morsezeichen ist genau ein Buchstabe falsch gefunkt. */
function zc1MorseFehler(seed: number): AufgabeF {
  const z = zufall(seed);
  const wort = z.pick(CODE_WOERTER);
  const richtig = [...wort].map((b) => MORSE[b]);
  const index = z.int(0, richtig.length - 1);
  const tokens = [...richtig];
  tokens[index] = falschesMorse(richtig[index], z);
  const gemeint = BUCHSTABEN.find((b) => MORSE[b] === tokens[index]);
  return {
    id: "zc1-morse-fehler",
    seed,
    format: "F",
    art: "sequenz",
    station: "Zeichencodes",
    kompetenz: "ZC1",
    titel: "Eine Gruppe verrutscht",
    auftrag: `Nutrotto hat das Wort ${wort} gefunkt, aber eine Gruppe ist verrutscht. Über jeder Gruppe steht der Buchstabe, der gemeint ist. Tippe die falsche Gruppe an.`,
    tipps: [
      "Schlage jeden Buchstaben in der Morse-Tafel nach und vergleiche die Gruppe darunter.",
      "Zähle Punkte und Striche genau. Ein Punkt kann zum Strich geworden sein, oder ein Strich zum Punkt.",
      "Genau eine Gruppe weicht in einem Zeichen von der Tafel ab. Prüfe von links nach rechts.",
    ],
    erklaerung: gemeint
      ? `Die gefunkte Gruppe gehört zum Buchstaben ${gemeint}, nicht zu ${wort[index]}.`
      : `Die gefunkte Gruppe gibt es im Morsecode nicht.`,
    tokens,
    richtig,
    fehlerIndex: index,
    fehlerCode: "morsezeichen-falsch",
    reiz: { art: "text", text: wort },
    tafel: "morse",
    tafelOffen: true,
  };
}

/** ZC2 · F: Ein Funker hat eine Morsefolge mit einem typischen Lesefehler aufgeschrieben. */
function zc2MorseFehler(seed: number): AufgabeF {
  const z = zufall(seed);
  const wort = z.pick(CODE_WOERTER);
  const richtig = [...wort];
  const index = z.int(0, richtig.length - 1);
  const tokens = [...richtig];
  // Ein Buchstabe, der leicht mit dem echten verwechselt wird (ein Zeichen mehr oder weniger, kurz und lang vertauscht)
  tokens[index] = z.pick(MORSE_AEHNLICH[wort[index]]);
  const gruppen = morseWort(wort).split(" ");
  return {
    id: "zc2-morse-lesefehler",
    seed,
    format: "F",
    art: "sequenz",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Der Lesefehler",
    auftrag: `Nutrotto hat eine Morsefolge empfangen und als ${tokens.join("")} aufgeschrieben. Welcher Buchstabe passt nicht zu seiner Gruppe?`,
    regel: { titel: "So geht es:", schritte: ["Über jedem Buchstaben steht die empfangene Gruppe."] },
    tipps: [
      "Lies jede Gruppe mit der Morse-Tafel.",
      "Vergleiche den Buchstaben aus der Tafel mit dem aufgeschriebenen. Zähle Punkte und Striche genau.",
      "Typische Lesefehler: ein Punkt zu viel oder zu wenig, oder lang und kurz vertauscht. Prüfe jede Gruppe von links nach rechts.",
    ],
    erklaerung: `Die Gruppe ${gruppen[index]} bedeutet ${wort[index]}, nicht ${tokens[index]}.\n${tokens[index]} hätte die Gruppe ${MORSE[tokens[index]]}`,
    tokens,
    richtig,
    fehlerIndex: index,
    fehlerCode: "lesezeichen-falsch",
    reiz: { art: "morse", code: morseWort(wort) },
    tafel: "morse",
    tafelOffen: true,
  };
}

/** CK1 · F: Ein Codebuch wurde einmal falsch angewandt. */
function ck1Fehler(seed: number): AufgabeF {
  const z = zufall(seed);
  // Mindestens fünf Stellen: Bei drei Stellen wäre Raten mit zwei Versuchen zu lohnend.
  const wort = z.pick(CODE_WOERTER.filter((w) => w.length >= 5));
  const buch = baueCodebuch(wort, z, { extra: 2, ordnung: "code" });
  const richtig = [...wort];
  const index = z.int(0, richtig.length - 1);
  const tokens = [...richtig];
  // Der falsche Buchstabe steht selbst im Codebuch: Er fällt nicht schon dadurch auf, dass er dort fehlt.
  tokens[index] = z.pick([...buch.mapping.keys()].filter((x) => x !== wort[index]));
  return {
    id: "ck1-codebuch-fehler",
    seed,
    format: "F",
    art: "sequenz",
    station: "Codeknacker",
    kompetenz: "CK1",
    titel: "Ein Zeichen falsch decodiert",
    auftrag: "Ein Bote hat den Code mit dem Codebuch decodiert. Genau ein Buchstabe ist falsch. Tippe ihn an.",
    tipps: [
      "Über jedem Buchstaben steht sein Code-Zeichen. Suche es in der Zeile „Code“ des Codebuchs. Darunter steht der richtige Klartext-Buchstabe.",
      "Vergleiche Stelle für Stelle: Der Klartext-Buchstabe aus dem Codebuch muss mit dem Buchstaben unter dem Code-Zeichen übereinstimmen.",
      `Der Fehler liegt ${wortHaelfte(index, richtig.length)} des Wortes.`,
    ],
    erklaerung: `Stelle ${index + 1}: Das Code-Zeichen ${buch.code[index]} steht im Codebuch für ${wort[index]}, nicht für ${tokens[index]}.`,
    tokens,
    richtig,
    fehlerIndex: index,
    fehlerCode: "codebuch-falsch",
    reiz: { art: "text", text: codebuchText(buch.eintraege) },
    oben: [...buch.code],
  };
}

/** CK2 · F: Ein beschriebenes Verfahren wurde einmal falsch angewandt. */
function ck2Fehler(seed: number): AufgabeF {
  const z = zufall(seed);
  const wort = z.pick(CODE_WOERTER.filter((w) => w.length >= 5));
  const v = ck2Verfahren(wort, ck2Art(z));
  const richtig = [...wort];
  const index = z.int(0, richtig.length - 1);
  const tokens = [...richtig];
  // Oft um einen Buchstaben verzählt (der typische Zählfehler), sonst ein beliebiger anderer Buchstabe.
  const nummer = nummerVon(wort[index]);
  const nachbarn = [nummer - 1, nummer + 1].filter((n) => n >= 1 && n <= 26).map((n) => String.fromCharCode(64 + n));
  tokens[index] = z.next() < 0.5 ? z.pick(nachbarn) : z.pick("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").filter((x) => x !== wort[index]));
  return {
    id: "ck2-verfahren-fehler",
    seed,
    format: "F",
    art: "sequenz",
    station: "Codeknacker",
    kompetenz: "CK2",
    titel: "Ein Zeichen falsch umgesetzt",
    auftrag: "Der Code wurde decodiert, aber genau ein Buchstabe ist falsch. Tippe ihn an.",
    regel: v.regel,
    tipps: [
      "Über jedem Buchstaben steht seine Zahl. Zähle im Alphabet nach: A=1, B=2, C=3 …",
      "Stützpunkte zum Zählen: A=1, E=5, J=10, O=15, T=20, Z=26. Prüfe Zahl für Zahl, ob der Buchstabe dazu passt.",
      `Der Fehler liegt ${wortHaelfte(index, richtig.length)} des Wortes.`,
    ],
    erklaerung: `Stelle ${index + 1}: Die Zahl ${v.stuecke[index]} ist die Nummer von ${wort[index]} im Alphabet, nicht von ${tokens[index]}.`,
    tokens,
    richtig,
    fehlerIndex: index,
    fehlerCode: "verfahren-falsch",
    oben: v.stuecke,
  };
}

/** HX2 · F: Eine Divisionsrechnung zur Basis 16 mit einer falschen Stelle. */
function hx2Fehler(seed: number): AufgabeF {
  const basis: AufgabeF = {
    ...erzeugeF(seedFuer(seed, "hx2-division-fehler"), 16),
    seed,
    id: "hx2-division-fehler",
    station: "Hexpult",
    kompetenz: "HX2",
    titel: "Wo steckt der Hex-Fehler?",
  };
  const mitHinweis: AufgabeF = {
    ...basis,
    auftrag: `Nutrotto hat ${basis.zahl} mit der Divisionsmethode ins Hexadezimalsystem umgerechnet und sich einmal vertan. Welche Stelle ist falsch?`,
    regel: {
      titel: "So suchst du den Fehler:",
      schritte: ["Genau eine Zeile oder das Ergebnis darunter ist falsch.", "Reste ab 10 stehen in den Zeilen als Zahl, im Ergebnis als Buchstabe."],
    },
    tafel: "hex",
  };
  const zahl = basis.zahl!;
  const richtigeZeilen = divisionsZeilen(zahl, 16);
  const richtig = restZiffern(richtigeZeilen);
  const art = Math.abs(seed) % 4;
  // Variante 1: Das Ergebnis aus den Resten als Dezimalzahlen hintereinander („102“ statt „A2“), alle Zeilen stimmen.
  if (art === 0 && /[A-F]/.test(richtig)) {
    const dezimal = [...richtigeZeilen].reverse().map((r) => String(r.rest)).join("");
    // ohne richtigeZeile: Alle Zeilen stimmen (ein undefined-Feld ginge beim Speichern verloren)
    const { richtigeZeile: _ohne, ...ohneZeile } = mitHinweis;
    return {
      ...ohneZeile,
      zeilen: richtigeZeilen,
      fehlerIndex: richtigeZeilen.length,
      fehlerCode: "ergebnis-dezimal",
      ergebnis: dezimal,
      erklaerung: "Jede Stelle eines Hex-Codes ist ein einziges Zeichen. Reste ab 10 stehen im Ergebnis als Buchstabe.",
    };
  }
  // Variante 2: Ein falscher Quotient in der ersten Zeile; die Zeile darunter rechnet stimmig mit ihm weiter.
  if (art === 1 && richtigeZeilen.length === 2) {
    const [erste] = richtigeZeilen;
    const q = zufall(seed).pick([erste.quotient + 1, erste.quotient - 1].filter((k) => k >= 1 && k <= 15));
    const zeilen: DivisionsZeile[] = [
      { dividend: zahl, divisor: 16, quotient: q, rest: erste.rest },
      { dividend: q, divisor: 16, quotient: 0, rest: q },
    ];
    return {
      ...mitHinweis,
      zeilen,
      fehlerIndex: 0,
      fehlerCode: "quotient-falsch",
      richtigeZeile: erste,
      ergebnis: restZiffern(zeilen),
      erklaerung: "Die Probe zeigt es: Quotient · 16 + Rest muss den Dividenden ergeben. Die Zeile darunter rechnet mit dem falschen Quotienten stimmig weiter.",
    };
  }
  return mitHinweis;
}

/** Die erste Welle weiterer Aufgabentypen, bewusst ohne Programmieren. */
/**
 * BI3 · B: Zwei wechselnde Binärzahlen vergleichen. Die richtigen Wörter hängen von den Zahlen ab (mal ist die längere
 * Zahl vorn, mal die kürzere, mal sind beide gleich lang) und die kürzere Zahl hat oft mehr Einsen.
 */
function bi3Luecken(seed: number): AufgabeB {
  const z = zufall(seed);
  if (z.int(0, 3) === 0) {
    // gleich lange Zahlen: Die erste Stelle, in der sie sich unterscheiden, entscheidet
    const laenge = z.int(5, 7);
    const vornLaenge = z.int(2, laenge - 2);
    const vorn = "1" + Array.from({ length: vornLaenge - 1 }, () => z.int(0, 1)).join("");
    const rest = laenge - vornLaenge - 1;
    const hinten = () => Array.from({ length: rest }, () => z.int(0, 1)).join("");
    const mitEins = `${vorn}1${hinten()}`;
    const mitNull = `${vorn}0${hinten()}`;
    const ersteIstMitEins = z.int(0, 1) === 0;
    const a = ersteIstMitEins ? mitEins : mitNull;
    const b = ersteIstMitEins ? mitNull : mitEins;
    return {
      id: "kodier-luecken-bi3-laenge",
      seed,
      format: "B",
      station: "Schalterreihe",
      kompetenz: "BI3",
      titel: "Zwei Binärzahlen vergleichen",
      auftrag: "Vervollständige den Text. Tippe eine Lücke an und wähle dann das passende Wort aus der Liste.",
      tipps: [
        "Zähle zuerst die Stellen der beiden Zahlen.",
        "Sind beide Zahlen gleich lang, vergleichst du Stelle für Stelle, und zwar mit der größten Stelle zuerst.",
        `Beide Zahlen beginnen mit ${vorn}. Sieh dir an, was danach in der ersten Stelle steht, in der sie sich unterscheiden.`,
      ],
      erklaerung: "Es kommt nur auf die erste Stelle an, die anders ist. Alles, was danach kommt, ändert nichts mehr.",
      teile: [
        `${a} und ${b} haben `,
        { luecke: 0 },
        " Stellen. Dann vergleiche ich von ",
        { luecke: 1 },
        " aus Stelle für Stelle. Die erste Stelle, in der sie sich unterscheiden, entscheidet. Bei ",
        a,
        " steht dort eine ",
        { luecke: 2 },
        ", deshalb ist ",
        a,
        " ",
        { luecke: 3 },
        ".",
      ],
      wortliste: z.mischen(["gleich viele", "verschieden viele", "links", "rechts", "0", "1", "größer", "kleiner"]),
      loesung: ["gleich viele", "links", ersteIstMitEins ? "1" : "0", ersteIstMitEins ? "größer" : "kleiner"],
      buehne: { art: "text", text: `${a}  oder  ${b}?` },
    };
  }
  // verschieden lang: Die längere Zahl hat wenige Einsen, die kürzere mehr
  const { lang, kurz } = fallenPaar(z, z.int(5, 7));
  const binLang = zuBasis(lang, 2);
  const binKurz = zuBasis(kurz, 2);
  const langZuerst = z.int(0, 1) === 0;
  const x = langZuerst ? binLang : binKurz;
  const y = langZuerst ? binKurz : binLang;
  return {
    id: "kodier-luecken-bi3-laenge",
    seed,
    format: "B",
    station: "Schalterreihe",
    kompetenz: "BI3",
    titel: "Zwei Binärzahlen vergleichen",
    auftrag: "Vervollständige den Text. Tippe eine Lücke an und wähle dann das passende Wort aus der Liste.",
    tipps: [
      "Zähle zuerst die Stellen der beiden Zahlen.",
      "Eine Binärzahl ohne führende Nullen beginnt mit einer 1. Wer mehr Stellen hat, hat eine größere vorderste Stelle.",
      `${binLang} hat ${binLang.length} Stellen, ${binKurz} hat ${binKurz.length} Stellen. Welche Zahl hat mehr Stellen, und was heißt das für die Größe?`,
    ],
    erklaerung: "Die vorderste 1 der längeren Zahl wiegt mehr als alle kleineren Stellen zusammen. Mehr Einsen machen eine Zahl nicht größer.",
    teile: [
      "Eine Binärzahl ohne führende Nullen ist ",
      { luecke: 0 },
      ", wenn sie mehr Stellen hat. ",
      x,
      " hat ",
      { luecke: 1 },
      " Stellen als ",
      y,
      ", deshalb ist ",
      x,
      " ",
      { luecke: 2 },
      ` als ${y}.`,
    ],
    wortliste: z.mischen(["größer", "kleiner", "mehr", "weniger"]),
    loesung: langZuerst ? ["größer", "mehr", "größer"] : ["größer", "weniger", "kleiner"],
    buehne: { art: "text", text: `${x}  oder  ${y}?` },
  };
}

/** HX1 · B: Ein wechselndes Byte in seine zwei Hex-Ziffern zerlegen (Bits nach Hex). */
function hx2Luecken(seed: number): AufgabeB {
  const z = zufall(seedFuer(seed, "kodier-luecken-hex-zwei-stellen"));
  const byte = z.int(0, 255);
  const bin = zuBasis(byte, 2, 8);
  const hex = zuBasis(byte, 16, 2);
  // Ablenker: die Nachbarn der beiden richtigen Ziffern (9 und B zu A), dann Zufall bis sechs Zeichen
  const nachbarn = [...hex].flatMap((x) => [ZIFFERN.indexOf(x) - 1, ZIFFERN.indexOf(x) + 1].filter((i) => i >= 0 && i <= 15).map((i) => ZIFFERN[i]));
  const gewaehlt = z.auswahl([...new Set(nachbarn)].filter((x) => x !== hex[0] && x !== hex[1]), 3);
  const rest = z.auswahl(ZIFFERN.split("").filter((x) => x !== hex[0] && x !== hex[1] && !gewaehlt.includes(x)), 4);
  const andere = [...gewaehlt, ...rest].slice(0, 4);
  // Beispielblock im Tipp 3: nie einer der beiden Blöcke der Aufgabe
  const beispielWert = [11, 13, 7, 14].find((w) => w !== parseInt(bin.slice(0, 4), 2) && w !== parseInt(bin.slice(4), 2))!;
  const beispielSumme = [8, 4, 2, 1].filter((_g, i) => zuBasis(beispielWert, 2, 4)[i] === "1").join(" + ");
  return {
    id: "kodier-luecken-hex-zwei-stellen",
    seed,
    format: "B",
    station: "Hexpult",
    kompetenz: "HX1",
    titel: "Zwei Hex-Ziffern pro Byte",
    auftrag: "Nutrotto zeigt dir ein Byte aus acht Bit. Tippe eine Lücke an und wähle dann die passende Hex-Ziffer aus der Liste. Du darfst eine Ziffer auch zweimal wählen.",
    tipps: [
      "Teile das Byte in zwei Viererblöcke. Jeder Viererblock ist eine Hex-Ziffer.",
      "Rechne jeden Block einzeln aus. Zähle die Stellenwerte 8, 4, 2 und 1 seiner Einsen zusammen und suche die Zahl in der Hex-Tafel.",
      `Zum Beispiel ergibt der Block ${zuBasis(beispielWert, 2, 4)} die Zahl ${beispielSumme} = ${beispielWert}, und ${beispielWert} ist in Hex die Ziffer ${ZIFFERN[beispielWert]}. Der linke Block ergibt die linke Ziffer, der rechte die rechte.`,
    ],
    erklaerung: "Jeder Viererblock ist eine Hex-Ziffer. Blöcke mit dem Wert 10 bis 15 heißen A bis F.",
    teile: [
      "Das Byte ",
      `${bin.slice(0, 4)} ${bin.slice(4)}`,
      " hat zwei Viererblöcke. Der linke Block ergibt die Hex-Ziffer ",
      { luecke: 0 },
      ", der rechte die Hex-Ziffer ",
      { luecke: 1 },
      ".",
    ],
    wortliste: z.mischen([...new Set([hex[0], hex[1], ...andere])]),
    loesung: [hex[0], hex[1]],
    buehne: { art: "text", text: `${bin.slice(0, 4)} ${bin.slice(4)}` },
  };
}

/** Ein Satz über das RGB-Modell: Text und Lücken ({ wort } = Lösung), dazu Ablenker für die Wortliste */
interface RgbSatz {
  teile: readonly (string | { wort: string })[];
  ablenker: readonly string[];
}

/** Mischfarben aus zwei Lampen und Farben aus einer Lampe für die wechselnden Sätze */
const RGB_MISCHUNG: readonly { satz: string; farbe: string }[] = [
  { satz: "Leuchten Rot und Grün voll, entsteht ", farbe: "Gelb" },
  { satz: "Leuchten Grün und Blau voll, entsteht ", farbe: "Cyan" },
  { satz: "Leuchten Rot und Blau voll, entsteht ", farbe: "Magenta" },
];
const RGB_EINZELN: readonly { zahlen: string; farbe: string }[] = [
  { zahlen: "(255, 0, 0)", farbe: "Rot" },
  { zahlen: "(0, 255, 0)", farbe: "Grün" },
  { zahlen: "(0, 0, 255)", farbe: "Blau" },
  { zahlen: "(255, 255, 0)", farbe: "Gelb" },
  { zahlen: "(0, 255, 255)", farbe: "Cyan" },
  { zahlen: "(255, 0, 255)", farbe: "Magenta" },
];

/** RG1 · B: Das RGB-Modell in Worten. Drei oder vier Sätze aus einem Vorrat (Anzahl, Wertebereich, Weiß, Schwarz, Grau, Mischfarbe, Reihenfolge, Farbe aus Zahlen). */
function rg1Luecken(seed: number): AufgabeB {
  const z = zufall(seed);
  const mischung = z.pick(RGB_MISCHUNG);
  const einzeln = z.pick(RGB_EINZELN.filter((e) => e.farbe !== mischung.farbe));
  const vorrat: readonly RgbSatz[] = [
    { teile: ["Das RGB-Modell beschreibt jede Farbe mit ", { wort: "drei" }, " Zahlen."], ablenker: ["zwei", "vier"] },
    { teile: ["Jede Zahl geht von ", { wort: "0" }, " bis ", { wort: "255" }, "."], ablenker: ["1", "100", "256"] },
    { teile: ["Sind alle drei Zahlen ", { wort: "255" }, ", leuchtet die Farbe weiß."], ablenker: ["0"] },
    { teile: ["Sind alle drei Zahlen ", { wort: "0" }, ", ist die Farbe schwarz."], ablenker: ["255"] },
    { teile: ["Sind alle drei Zahlen gleich, aber weder 0 noch 255, entsteht ", { wort: "Grau" }, "."], ablenker: ["Weiß", "Braun"] },
    { teile: [mischung.satz, { wort: mischung.farbe }, "."], ablenker: ["Braun", "Weiß"] },
    { teile: ["Die erste Zahl gehört zur ", { wort: "roten" }, " Lampe, die letzte zur ", { wort: "blauen" }, " Lampe."], ablenker: ["grünen"] },
    { teile: [`Die Zahlen ${einzeln.zahlen} ergeben `, { wort: einzeln.farbe }, "."], ablenker: ["Weiß", "Schwarz"] },
  ];
  // Drei oder vier Sätze in der Reihenfolge des Vorrats
  const anzahl = z.int(3, 4);
  const nummern = z.auswahl(vorrat.map((_, i) => i), anzahl).sort((x, y) => x - y);
  const saetze = nummern.map((i) => vorrat[i]);
  const teile: (string | { luecke: number })[] = [];
  const loesung: string[] = [];
  saetze.forEach((satz, i) => {
    for (const t of satz.teile) {
      if (typeof t === "string") teile.push(i > 0 && t === satz.teile[0] ? ` ${t}` : t);
      else {
        teile.push({ luecke: loesung.length });
        loesung.push(t.wort);
      }
    }
  });
  const woerter = [...new Set([...loesung, ...saetze.flatMap((satz) => satz.ablenker)])];
  return {
    id: "kodier-luecken-rgb-weiss",
    seed,
    format: "B",
    station: "Farbmischer",
    kompetenz: "RG1",
    titel: "Das RGB-Modell in Worten",
    auftrag: "Vervollständige den Text über das RGB-Modell. Tippe eine Lücke an und wähle das passende Wort. Ein Wort darfst du mehrmals verwenden.",
    tipps: [
      "Denk an die drei Lampen: Rot, Grün und Blau. Jede Lampe hat eine Zahl.",
      "Die Zahl 0 heißt aus, die Zahl 255 heißt voll an.",
      "Zwei Lampen voll an mischen sich zu einer neuen Farbe. Alle drei voll an mischen sich zu Weiß.",
    ],
    erklaerung:
      "Jeder Wert passt in ein Byte. Ein Byte hat 256 Stufen von 0 bis 255, darum ist 255 der größte Wert.",
    teile,
    wortliste: z.mischen(woerter),
    loesung,
    buehne: { art: "text", text: "Drei Lampen: Rot, Grün, Blau" },
  };
}

/** RG2 · B: Einen wechselnden Grauton beschreiben. */
function rg2Luecken(seed: number): AufgabeB {
  const z = zufall(seed);
  const wert = z.int(40, 220);
  return {
    id: "kodier-luecken-grauton",
    seed,
    format: "B",
    station: "Farbmischer",
    kompetenz: "RG2",
    titel: "Grautöne in Worten",
    auftrag: "Vervollständige den Text. Tippe eine Lücke an und wähle dann das passende Wort.",
    tipps: [
      "Vergleiche die drei Zahlen.",
      "Ein Grauton hat keinen Bunt-Anteil.",
      "Bei 0, 0, 0 ist alles aus, bei 255, 255, 255 leuchtet alles voll. Dazwischen liegen die Grautöne.",
    ],
    erklaerung: "Bei gleichen Werten überwiegt keine Farbe. 0, 0, 0 ist Schwarz, 255, 255, 255 ist Weiß, dazwischen liegen die Grautöne.",
    teile: [
      "Die Farbe ",
      `${wert}, ${wert}, ${wert}`,
      " ist ein ",
      { luecke: 0 },
      ", weil alle drei Werte ",
      { luecke: 1 },
      " sind. Je größer die gleichen Werte, desto ",
      { luecke: 2 },
      " ist das Grau.",
    ],
    wortliste: z.mischen(["Grauton", "Rotton", "Blauton", "gleich", "verschieden", "heller", "dunkler"]),
    loesung: ["Grauton", "gleich", "heller"],
    buehne: { art: "farbe", rgb: [wert, wert, wert], name: "Der Grauton" },
  };
}

/** RG3 · B: Einen wechselnden Hex-Code in seine drei Blöcke zerlegen. */
function rg3Luecken(seed: number): AufgabeB {
  const z = zufall(seed);
  const ziel = hexFarbe(z);
  const bloecke = ziel.rgb.map((w) => zuBasis(w, 16, 2));
  const hex = `#${bloecke.join("")}`;
  const [r, g, b] = ziel.rgb;
  const richtige = new Set(ziel.rgb.map(String));
  // Typische Denkfehler als falsche Wörter: Hex-Zahl wie Dezimalzahl lesen (mal 10), Ziffern nur addieren,
  // Ziffern vertauschen, nur die linke Ziffer zählen.
  const denkfehler = (block: string): string[] => {
    const [ziffer1, ziffer2] = [...block].map((c) => parseInt(c, 16));
    return [ziffer1 * 10 + ziffer2, ziffer1 + ziffer2, ziffer2 * 16 + ziffer1, ziffer1 * 16].map(String);
  };
  const falsche: string[] = [];
  for (const block of bloecke) {
    const kandidat = z.mischen(denkfehler(block)).find((w) => !richtige.has(w) && !falsche.includes(w));
    if (kandidat) falsche.push(kandidat);
  }
  for (const zusatz of [16, -16, 32, -32, 1, -1, 10, -10]) {
    for (const wert of ziel.rgb) {
      const w = String(wert + zusatz);
      if (falsche.length < 3 && wert + zusatz >= 0 && wert + zusatz <= 255 && !richtige.has(w) && !falsche.includes(w)) falsche.push(w);
    }
  }
  // Ein Rechenbeispiel, das nie ein Block des Aufgabencodes ist
  const beispiele: [string, string][] = [
    ["3F", "3 · 16 + 15 = 63"],
    ["A2", "10 · 16 + 2 = 162"],
    ["1B", "1 · 16 + 11 = 27"],
    ["D4", "13 · 16 + 4 = 212"],
  ];
  const beispiel = beispiele.find(([block]) => !bloecke.includes(block))!;
  return {
    id: "kodier-luecken-hex-bloecke",
    seed,
    format: "B",
    station: "Farbmischer",
    kompetenz: "RG3",
    titel: "Der Hex-Farbcode in Worten",
    auftrag: "Vervollständige die Umrechnung. Tippe eine Lücke an und wähle die passende Zahl. Eine Zahl darfst du mehrmals verwenden.",
    tipps: [
      "Jeder Zweierblock ist eine Hex-Zahl. A=10, B=11, C=12, D=13, E=14, F=15.",
      "Der erste Block gehört zu Rot, der zweite zu Grün, der dritte zu Blau.",
      `Rechne jeden Block einzeln aus. Ein Beispiel: ${beispiel[0]} bedeutet ${beispiel[1]}.`,
    ],
    erklaerung: "Jeder Block ist eine zweistellige Hex-Zahl: linke Ziffer mal 16, plus die rechte Ziffer.",
    teile: [
      "Der Hex-Code ",
      hex,
      " hat drei Zweierblöcke. Der erste Block ",
      bloecke[0],
      " gehört zu Rot und bedeutet ",
      { luecke: 0 },
      ". Der zweite Block ",
      bloecke[1],
      " gehört zu Grün und bedeutet ",
      { luecke: 1 },
      ". Der dritte Block ",
      bloecke[2],
      " gehört zu Blau und bedeutet ",
      { luecke: 2 },
      ".",
    ],
    wortliste: z.mischen([...new Set([String(r), String(g), String(b), ...falsche])]),
    loesung: [String(r), String(g), String(b)],
    buehne: { art: "text", text: `Hex-Code ${hex}` },
  };
}


export const WEITERE_GENERATOREN: readonly WeitererGenerator[] = [
  ...BILD_GENERATOREN,
  ...BILD_GENERATOREN_2,
  ...BILD_GENERATOREN_3,
  { id: "kodier-luecken-bi3-laenge", format: "B", kompetenz: "BI3", station: "Schalterreihe", titel: "Zwei Binärzahlen vergleichen", generator: bi3Luecken },
  { id: "kodier-luecken-hex-zwei-stellen", format: "B", kompetenz: "HX1", station: "Hexpult", titel: "Zwei Hex-Ziffern pro Byte", generator: hx2Luecken },
  { id: "kodier-luecken-rgb-weiss", format: "B", kompetenz: "RG1", station: "Farbmischer", titel: "Das RGB-Modell in Worten", generator: rg1Luecken },
  { id: "kodier-luecken-grauton", format: "B", kompetenz: "RG2", station: "Farbmischer", titel: "Grautöne in Worten", generator: rg2Luecken },
  { id: "kodier-luecken-hex-bloecke", format: "B", kompetenz: "RG3", station: "Farbmischer", titel: "Der Hex-Farbcode in Worten", generator: rg3Luecken },

  { id: "bi1-bitreihe-lesen", format: "T", kompetenz: "BI1", station: "Schalterreihe", titel: "Die Bitreihe lesen", generator: bi1Lesen },
  { id: "bi1-bitreihe-auswaehlen", format: "S", kompetenz: "BI1", station: "Schalterreihe", titel: "Welche Zahl gehört zur Bitreihe?", generator: bi1Waehlen },
  { id: "bi3-null-anhaengen", format: "T", kompetenz: "BI3", station: "Schalterreihe", titel: "Eine Null anhängen", generator: bi3Null },
  { id: "hx1-hex-byte", format: "T", kompetenz: "HX1", station: "Hexpult", titel: "Hex-Ziffern als Bitmuster", generator: hx1Byte },
  { id: "rg2-grauton-waehlen", format: "S", kompetenz: "RG2", station: "Farbmischer", titel: "Welcher Wert ist ein Grauton?", generator: rg2Grau },
  { id: "rg3-hex-farbe-waehlen", format: "S", kompetenz: "RG3", station: "Farbmischer", titel: "Welche Farbe gehört zum Hex-Code?", generator: rg3HexFarbe },
  { id: "bi1-stellenwerte", format: "R", kompetenz: "BI1", station: "Schalterreihe", titel: "Die Stellenwerttabelle", generator: bi1Stellen },
  { id: "hx1-viererbloecke", format: "R", kompetenz: "HX1", station: "Hexpult", titel: "Zwei Viererblöcke", generator: hx1Nibbles },
  { id: "rg3-rgb-in-hex", format: "R", kompetenz: "RG3", station: "Farbmischer", titel: "RGB in Hex", generator: rg3Farben },
  { id: "hx1-hex-zuordnen", format: "Z", kompetenz: "HX1", station: "Hexpult", titel: "Hex-Byte und Bitmuster", generator: hx1Zuordnen },
  { id: "rg3-hex-zuordnen", format: "Z", kompetenz: "RG3", station: "Farbmischer", titel: "Hex-Codes und Farben", generator: rg3Zuordnen },
  { id: "zc1-winker-senden", format: "E", kompetenz: "ZC1", station: "Zeichencodes", titel: "Mit den Armen senden", generator: zc1Winker },
  ...MEHRZEICHEN_EINTRAEGE,
  { id: "bi1-bitmuster-einstellen", format: "E", kompetenz: "BI1", station: "Schalterreihe", titel: "Das Bitmuster einstellen", generator: bi1Schalter, reihenfolge: 5.5 },
  { id: "hx1-hexziffer-einstellen", format: "E", kompetenz: "HX1", station: "Hexpult", titel: "Eine Hex-Ziffer einstellen", generator: hx1Schalter, reihenfolge: -1 },
  { id: "rg1-farbe-einstellen", format: "E", kompetenz: "RG1", station: "Farbmischer", titel: "Die Zielfarbe mischen", generator: rg1Farbe },
  { id: "rg3-hexfarbe-einstellen", format: "E", kompetenz: "RG3", station: "Farbmischer", titel: "Die Farbe zum Hex-Code", generator: rg3Farbe },
  { id: "zc1-morse-schreiben", format: "T", kompetenz: "ZC1", station: "Zeichencodes", titel: "Ein Wort funken", generator: zc1Morse },
  { id: "ck1-codebuch-lesen", format: "T", kompetenz: "CK1", station: "Codeknacker", titel: "Das fremde Codebuch", generator: ck1Codebuch },
  { id: "zc1-morse-fehler", format: "F", kompetenz: "ZC1", station: "Zeichencodes", titel: "Eine Gruppe verrutscht", generator: zc1MorseFehler },
  { id: "zc2-morse-lesefehler", format: "F", kompetenz: "ZC2", station: "Zeichencodes", titel: "Der Lesefehler", generator: zc2MorseFehler },
  { id: "hx2-division-fehler", format: "F", kompetenz: "HX2", station: "Hexpult", titel: "Wo steckt der Hex-Fehler?", generator: hx2Fehler },
  { id: "ck1-codebuch-fehler", format: "F", kompetenz: "CK1", station: "Codeknacker", titel: "Ein Zeichen falsch decodiert", generator: ck1Fehler },
  { id: "ck2-verfahren-fehler", format: "F", kompetenz: "CK2", station: "Codeknacker", titel: "Ein Zeichen falsch umgesetzt", generator: ck2Fehler },
  { id: "zc1-morse-waehlen", format: "S", kompetenz: "ZC1", station: "Zeichencodes", titel: "Welcher Morse-Code passt?", generator: zc1MorseWaehlen },
  { id: "zc2-morse-wort-waehlen", format: "S", kompetenz: "ZC2", station: "Zeichencodes", titel: "Welches Wort ist das?", generator: zc2MorseWaehlen },
  { id: "zc1-braille-einstellen", format: "E", kompetenz: "ZC1", station: "Zeichencodes", titel: "Die Braille-Zelle einstellen", generator: zc1BrailleEinstellen },
  { id: "zc2-braille-lesen", format: "T", kompetenz: "ZC2", station: "Zeichencodes", titel: "Das Braille-Wort lesen", generator: zc2BrailleLesen },
  { id: "zc1-braille-waehlen", format: "S", kompetenz: "ZC1", station: "Zeichencodes", titel: "Welche Braille-Reihe passt?", generator: zc1BrailleWaehlen },
  { id: "zc2-braille-fehler", format: "F", kompetenz: "ZC2", station: "Zeichencodes", titel: "Eine Zelle stimmt nicht", generator: zc2BrailleFehler },
  { id: "bi2-binaer-schreiben", format: "T", kompetenz: "BI2", station: "Schalterreihe", titel: "Als Binärzahl schreiben", generator: bi2Schreiben },
  { id: "bi3-groesste-waehlen", format: "S", kompetenz: "BI3", station: "Schalterreihe", titel: "Welche Binärzahl ist am größten?", generator: bi3Groesste },
  { id: "bi3-binaerzahlen-ordnen", format: "Z", kompetenz: "BI3", station: "Schalterreihe", titel: "Ordne nach Größe", generator: bi3Ordnen },
  { id: "rg1-rgb-zuordnen", format: "Z", kompetenz: "RG1", station: "Farbmischer", titel: "RGB-Werte und Farben", generator: rg1Zuordnen },
  { id: "rg1-farbe-nennen", format: "T", kompetenz: "RG1", station: "Farbmischer", titel: "Wie heißt die Farbe?", generator: rg1FarbeNennen },
  { id: "rg2-helligkeit-ordnen", format: "Z", kompetenz: "RG2", station: "Farbmischer", titel: "Lichtsumme vergleichen", generator: rg2Helligkeit },
  { id: "rg2-fehlender-wert", format: "T", kompetenz: "RG2", station: "Farbmischer", titel: "Der fehlende Grauwert", generator: rg2FehlenderWert },
  { id: "rg3-hex-als-rgb", format: "T", kompetenz: "RG3", station: "Farbmischer", titel: "Der Hex-Code als Zahlen", generator: rg3RgbWerte },
  { id: "hx2-hex-schreiben", format: "T", kompetenz: "HX2", station: "Hexpult", titel: "Als Hex-Code schreiben", generator: hx2HexSchreiben },
  { id: "ck1-codebuch-zuordnen", format: "Z", kompetenz: "CK1", station: "Codeknacker", titel: "Codierte Wörter", generator: ck1Zuordnen },
  { id: "bi2-division-binaer", format: "R", kompetenz: "BI2", station: "Schalterreihe", titel: "Durch 2 teilen", generator: bi2Division },
  { id: "ck1-codebuch-waehlen", format: "S", kompetenz: "CK1", station: "Codeknacker", titel: "Welches Wort steckt im Code?", generator: ck1Waehlen },
  { id: "ck2-zahlen-waehlen", format: "S", kompetenz: "CK2", station: "Codeknacker", titel: "Welches Wort gehört zu den Zahlen?", generator: ck2Waehlen },
  { id: "ck2-alphabetzahlen", format: "T", kompetenz: "CK2", station: "Codeknacker", titel: "Zahlen statt Buchstaben", generator: ck2Alphabet },
];
