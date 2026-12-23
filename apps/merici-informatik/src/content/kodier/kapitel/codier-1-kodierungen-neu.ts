/**
 * Einführungsphase, Kapitel 1 Kodierungen, neue Unterkapitel (codier-1-11 Lauflängenkodierung, codier-1-12 Huffman-Kodierung,
 * codier-1-13 Strichcodes und QR-Codes, codier-1-14 Hamming-Code, codier-1-15 Komponenten eines Informatiksystems). Die
 * zehn ursprünglichen Unterkapitel bleiben unberührt. Hilfen und ein Beispiel: hilfen.ts.
 *
 * Aufbau jedes Unterkapitels: zuerst eine Erarbeitung (Info-Kasten und eine leichte Frage), danach geführt vor frei.
 * Was sich berechnen lässt (Lauflängen, Huffman-Bäume und -Codes, Prüfziffern, Paritätsbits, Fehlerstellen, Speicherzugriffe),
 * berechnen die Generatoren selbst; nichts davon steht fest im Text. Regel dieses Kapitels: Kodierung, keine Verschlüsselung.
 * Personennamen gibt es hier nicht.
 */
import type { Anzeige, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, GraphKante, GraphKnoten, KZelle } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";
import { codierEan8Block, codierEan8Dekodieren, codierEan8Tippfehler, EAN_BLOCK_ID, EAN_DEKODIEREN_ID, EAN_TIPPFEHLER_ID } from "./codier-1-ean8";

const ORT_LAUF = "codier-1-11";
const ORT_HUFF = "codier-1-12";
const ORT_EAN = "codier-1-13";
const ORT_HAM = "codier-1-14";
const ORT_VN = "codier-1-15";

// ---------------------------------------------------------------------------------------------------------------------
// Gemeinsame Hilfen

const text = (t: string): Anzeige => ({ art: "text", text: t });

type Opt = { text: string; richtig: true } | { text: string; richtig?: false; hinweis: string; fehlercode: string };
const ok = (t: string): Opt => ({ text: t, richtig: true });
const nein = (t: string, hinweis: string, fehlercode: string): Opt => ({ text: t, hinweis, fehlercode });

/** Optionen mischen, ids vergeben; mehrere richtige Optionen ergeben eine Mehrfachauswahl */
function waehlen(z: Zufall, liste: readonly Opt[]): Pick<AufgabeS, "optionen" | "richtig" | "richtigMehrere"> {
  const gemischt = z.mischen(liste);
  const optionen = gemischt.map((o, i) => ({ id: `o${i}`, anzeige: text(o.text), text: o.text, ...(o.richtig ? {} : { hinweis: o.hinweis, fehlercode: o.fehlercode }) }));
  const ids = optionen.filter((_, i) => gemischt[i].richtig).map((o) => o.id);
  return { optionen, richtig: ids[0], ...(ids.length > 1 ? { richtigMehrere: ids } : {}) };
}

/** Karten für die Reihenfolge: gemischt (nie schon richtig), ids nach der Anfangsreihenfolge; die Texte müssen verschieden sein */
function kartenOrdnen(z: Zufall, richtig: readonly string[]): { karten: AufgabeO["karten"]; loesung: string[] } {
  let gemischt = z.mischen(richtig);
  while (gemischt.every((t, i) => t === richtig[i])) gemischt = z.mischen(richtig);
  const karten = gemischt.map((t, i) => ({ id: `k${i}`, anzeige: text(t) }));
  return { karten, loesung: richtig.map((t) => karten.find((k) => k.anzeige.art === "text" && k.anzeige.text === t)!.id) };
}

const zahlEingabe = (label: string) => ({ label, platzhalter: "Zahl", art: "zahl" as const });
const ziffern = (z: Zufall, n: number): number[] => Array.from({ length: n }, () => z.int(0, 9));
const summe = (liste: readonly number[]): number => liste.reduce((s, x) => s + x, 0);
const gruppen = (liste: readonly (string | number)[], je: number): string => {
  const teile: string[] = [];
  for (let i = 0; i < liste.length; i += je) teile.push(liste.slice(i, i + je).join(""));
  return teile.join(" ");
};

// =====================================================================================================================
// codier-1-11 · Lauflängenkodierung

export const LAUF_ERARBEITUNG_ID = "codier-lauf-erarbeitung";
export const LAUF_BAUSTEINE_ID = "codier-lauf-bausteine";
export const LAUF_KODIEREN_ID = "codier-lauf-kodieren";
export const LAUF_DEKODIEREN_ID = "codier-lauf-dekodieren";
export const LAUF_PIXELZEILEN_ID = "codier-lauf-pixelzeilen";
export const LAUF_ERSPARNIS_ID = "codier-lauf-ersparnis";
export const LAUF_LOHNT_ID = "codier-lauf-lohnt";

const BUCHSTABEN = ["A", "B", "C", "D", "E", "F", "G", "H", "K", "L", "M", "N", "R", "S", "T", "W", "X", "Z"] as const;

interface Lauf {
  z: string;
  n: number;
}

/** Läufe mit lauter verschiedenen Zeichen; `mitEins`: mindestens ein Lauf der Länge 1 */
function laeufe(z: Zufall, anzahl: number, min: number, max: number, mitEins = false): Lauf[] {
  const liste = z.auswahl(BUCHSTABEN, anzahl).map((c) => ({ z: c, n: z.int(min, max) }));
  if (mitEins) liste[z.int(0, anzahl - 1)].n = 1;
  return liste;
}
const lauflaenge = (l: readonly Lauf[]): string => l.map((x) => `${x.n}${x.z}`).join("");
const klartext = (l: readonly Lauf[]): string => l.map((x) => x.z.repeat(x.n)).join("");
/** Die Läufe eines beliebigen Textes */
function laeufeVon(t: string): Lauf[] {
  const liste: Lauf[] = [];
  for (const c of t) {
    const letzter = liste[liste.length - 1];
    if (letzter && letzter.z === c) letzter.n++;
    else liste.push({ z: c, n: 1 });
  }
  return liste;
}

const LAUF_INFO = {
  titel: "Lauflängenkodierung",
  absaetze: [
    "Viele gleiche Zeichen hintereinander heißen ein Lauf. Statt jedes Zeichen einzeln zu schreiben, notierst du die Länge des Laufs und danach das Zeichen.",
    "Aus AAAAB wird 4A1B. Ein einzelnes Zeichen ist auch ein Lauf und bekommt die Zahl 1.",
  ],
  anzeige: {
    art: "tabelle",
    kopf: ["Text", "Kodierung"],
    zeilen: [
      ["AAAAAAB", "6A1B"],
      ["WWWSSSSW", "3W4S1W"],
    ],
  } as Anzeige,
};

/** S, Erarbeitung: Welche Lauflängenkodierung gehört zu dem Text? */
export function codierLaufErarbeitung(seed: number): AufgabeS {
  const z = zufall(seed);
  const l = laeufe(z, 3, 1, 6, true);
  // mindestens ein Lauf mit zwei oder mehr Zeichen, an dem sich verzählen lässt
  if (l.every((x) => x.n < 2)) l[(l.findIndex((x) => x.n === 1) + 1) % 3].n = z.int(2, 6);
  const richtig = lauflaenge(l);
  const falsch = z.pick(l.filter((x) => x.n >= 2));
  const verzaehlt = l.map((x) => (x === falsch ? { ...x, n: x.n + (z.next() < 0.5 ? 1 : -1) } : x));
  const hinten = l.map((x) => `${x.z}${x.n}`).join("");
  const ohneEins = l.map((x) => (x.n === 1 ? x.z : `${x.n}${x.z}`)).join("");
  return {
    id: LAUF_ERARBEITUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_LAUF),
    titel: "Text als Läufe schreiben",
    auftrag: "Nutrotto kodiert den Text mit der Lauflängenkodierung. Welche Kodierung ist richtig?",
    info: LAUF_INFO,
    tipps: [
      "Suche im Text die Stellen, an denen sich das Zeichen ändert. Zwischen zwei Änderungen liegt ein Lauf.",
      "Zähle jeden Lauf einzeln. Schreibe erst die Zahl und dann das Zeichen.",
      "Ein einzelnes Zeichen ist ein Lauf der Länge 1. Prüfe, ob bei dir jeder Lauf eine Zahl hat.",
    ],
    erklaerung: `Der Text besteht aus ${l.length} Läufen:\n${l.map((x) => `${x.n} mal ${x.z}`).join(", ")}\nDie Kodierung schreibt zuerst die Länge, dann das Zeichen: ${richtig}.`,
    reiz: text(klartext(l)),
    ...waehlen(z, [
      ok(richtig),
      nein(lauflaenge(verzaehlt), "Zähle die Läufe noch einmal. Mindestens ein Lauf ist nicht so lang, wie die Zahl behauptet.", "lauf-falsch-gezaehlt"),
      nein(hinten, "In diesem Kapitel steht die Zahl vor dem Zeichen: 4A heißt vier A, nicht A mit der Zahl 4.", "lauf-zahl-hinten"),
      nein(ohneEins, "Auch ein einzelnes Zeichen ist ein Lauf. Es bekommt die Zahl 1, sonst lässt sich der Code nicht eindeutig lesen.", "lauf-eins-vergessen"),
    ]),
  };
}

/** O: Bausteine so ordnen, dass der Text entsteht */
export function codierLaufBausteine(seed: number): AufgabeO {
  const z = zufall(seed);
  const l = laeufe(z, z.int(3, 4), 1, 5);
  const { karten, loesung } = kartenOrdnen(z, l.map((x) => `${x.n}${x.z}`));
  return {
    id: LAUF_BAUSTEINE_ID,
    seed,
    format: "O",
    ...kopf(ORT_LAUF),
    titel: "Bausteine der Kodierung",
    auftrag: `Nutrotto kodiert den Text ${klartext(l)} mit der Lauflängenkodierung. Die Bausteine des Codes liegen durcheinander. Bringe sie in die richtige Reihenfolge.`,
    tipps: [
      "Lies den Text von links nach rechts. Welches Zeichen kommt zuerst, welches danach?",
      "Jeder Baustein steht für einen Lauf: Die Zahl sagt, wie oft das Zeichen kommt.",
      "Lege den Baustein zuerst, dessen Zeichen am Anfang des Textes steht, und gehe dann Lauf für Lauf weiter.",
    ],
    erklaerung: `Die Läufe stehen im Text in dieser Reihenfolge:\n${l.map((x) => `${x.n}${x.z} für ${x.z.repeat(x.n)}`).join(", dann ")}\nZusammen ergibt das ${lauflaenge(l)}.`,
    karten,
    loesung,
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Vergleiche den Anfang deines Codes mit dem Anfang des Textes.",
  };
}

/** T: Text kodieren */
export function codierLaufKodieren(seed: number): AufgabeT {
  const z = zufall(seed);
  const l = laeufe(z, z.int(3, 5), 1, 7, true);
  const code = lauflaenge(l);
  return {
    id: LAUF_KODIEREN_ID,
    seed,
    format: "T",
    ...kopf(ORT_LAUF),
    titel: "Text kodieren",
    auftrag: "Kodiere den Text mit der Lauflängenkodierung. Schreibe zuerst die Zahl, dann das Zeichen.",
    tipps: [
      "Gehe den Text von links nach rechts und suche die Stellen, an denen sich das Zeichen ändert.",
      "Zähle jeden Lauf einzeln. Schreibe erst die Zahl, dann das Zeichen, und schreibe alles ohne Leerzeichen hintereinander.",
      "Ein einzelnes Zeichen ist auch ein Lauf. Es bekommt die Zahl 1.",
    ],
    erklaerung: `Die Läufe sind:\n${l.map((x) => `${x.n} mal ${x.z}`).join(", ")}\nDie Kodierung ist ${code}.`,
    reiz: [text(klartext(l))],
    eingabe: { label: "Kodierung", platzhalter: "z. B. 3A2B", art: "text" },
    erwartet: [code],
    hinweis: "Prüfe jeden Lauf: erst die Zahl, dann das Zeichen. Auch ein einzelnes Zeichen bekommt die Zahl 1.",
  };
}

/** T: Code dekodieren */
export function codierLaufDekodieren(seed: number): AufgabeT {
  const z = zufall(seed);
  const l = laeufe(z, z.int(3, 4), 1, 6, true);
  const code = lauflaenge(l);
  return {
    id: LAUF_DEKODIEREN_ID,
    seed,
    format: "T",
    ...kopf(ORT_LAUF),
    titel: "Code dekodieren",
    auftrag: "Dekodiere die Lauflängenkodierung. Schreibe den ganzen Text ohne Leerzeichen.",
    tipps: [
      "Teile den Code in Bausteine aus einer Zahl und einem Buchstaben.",
      "Schreibe jeden Buchstaben so oft hintereinander, wie die Zahl davor sagt.",
      "Setze die Bausteine in der Reihenfolge des Codes hintereinander. Zähle am Ende nach, ob die Zahlen zur Länge des Textes passen.",
    ],
    erklaerung: `Der Code besteht aus den Bausteinen:\n${l.map((x) => `${x.n}${x.z} ergibt ${x.z.repeat(x.n)}`).join(", ")}\nZusammen entsteht der Text ${klartext(l)}.`,
    reiz: [text(code)],
    eingabe: { label: "Text", platzhalter: "Text", art: "text" },
    erwartet: [klartext(l)],
    hinweis: "Jede Zahl sagt, wie oft das Zeichen dahinter vorkommt. Auch die 1 zählt als ein Zeichen.",
  };
}

/** K: Pixelzeilen kodieren */
export function codierLaufPixelzeilen(seed: number): AufgabeK {
  const z = zufall(seed);
  const BREITE = 8;
  const zeilen: { pixel: string; code: string }[] = [];
  const gesehen = new Set<string>();
  while (zeilen.length < 4) {
    const k = z.int(2, 4);
    // k Läufe aus insgesamt 8 Pixeln: k - 1 Schnittstellen zwischen den Pixeln
    const schnitte = z.auswahl(Array.from({ length: BREITE - 1 }, (_, i) => i + 1), k - 1).sort((a, b) => a - b);
    const laengen = [...schnitte, BREITE].map((s, i) => s - (i === 0 ? 0 : schnitte[i - 1]));
    const start = z.next() < 0.5 ? "W" : "S";
    const farbe = (i: number) => (i % 2 === 0 ? start : start === "W" ? "S" : "W");
    const pixel = laengen.map((n, i) => (farbe(i) === "W" ? "□" : "■").repeat(n)).join("");
    if (gesehen.has(pixel)) continue;
    gesehen.add(pixel);
    zeilen.push({ pixel: [...pixel].join(" "), code: laengen.map((n, i) => `${n}${farbe(i)}`).join("") });
  }
  return {
    id: LAUF_PIXELZEILEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_LAUF),
    titel: "Pixelzeilen kodieren",
    auftrag: "Kodiere jede Pixelzeile mit der Lauflängenkodierung. □ steht für W (weiß), ■ für S (schwarz).",
    tipps: [
      "Gehe eine Zeile von links nach rechts durch. Ein Lauf endet, wo die Farbe wechselt.",
      "Zähle die Pixel eines Laufs und schreibe die Zahl vor den Buchstaben, zum Beispiel 3W.",
      `Eine Zeile hat ${BREITE} Pixel. Die Zahlen deiner Kodierung müssen zusammen ${BREITE} ergeben.`,
    ],
    erklaerung: zeilen.map((r, i) => `Zeile ${i + 1} hat die Kodierung ${r.code}.`).join("\n"),
    kopf: ["Zeile", "Pixel", "Kodierung"],
    zeilen: zeilen.map((r, i): KZelle[] => [String(i + 1), r.pixel, { erwartet: [r.code], platzhalter: "Zahl und W/S" }]),
    hinweis: `Die Zahlen einer Zeile ergeben zusammen ${BREITE}. Schreibe erst die Zahl, dann W oder S.`,
  };
}

/** T: Wie viele Zeichen spart die Kodierung? */
export function codierLaufErsparnis(seed: number): AufgabeT {
  const z = zufall(seed);
  const l = laeufe(z, z.int(3, 4), 3, 14);
  const code = lauflaenge(l);
  const laenge = summe(l.map((x) => x.n));
  const antwort = laenge - code.length;
  return {
    id: LAUF_ERSPARNIS_ID,
    seed,
    format: "T",
    ...kopf(ORT_LAUF),
    titel: "Wie viel spart die Kodierung?",
    auftrag: "Ein Text wurde mit der Lauflängenkodierung zu diesem Code. Wie viele Zeichen spart die Kodierung gegenüber dem Text?",
    tipps: [
      "Die Zahlen im Code sagen, wie lang jeder Lauf im Text war. Was folgt daraus für die Länge des Textes?",
      "Der Code hat auch eine Länge. Beim Zählen gehören die Ziffern dazu.",
      "Die Ersparnis vergleicht zwei Längen: die des Textes und die des Codes.",
    ],
    erklaerung: `Länge des Textes:\n${l.map((x) => x.n).join(" + ")} = ${laenge}\nDer Code ${code} hat ${code.length} Zeichen.\nErsparnis:\n${laenge} - ${code.length} = ${antwort}`,
    reiz: [text(code)],
    eingabe: zahlEingabe("Ersparnis"),
    erwartet: [String(antwort)],
    hinweis: "Vergleiche die Länge des Textes mit der Länge des Codes. Im Code zählen auch die Ziffern als Zeichen.",
  };
}

/** S: Bei welchem Text lohnt sich die Lauflängenkodierung nicht? */
export function codierLaufLohnt(seed: number): AufgabeS {
  const z = zufall(seed);
  let schlecht: string;
  let gut: string[];
  for (;;) {
    schlecht = z.auswahl(BUCHSTABEN, z.int(6, 8)).join("");
    gut = Array.from({ length: 3 }, () => klartext(laeufe(z, z.int(2, 3), 3, 5)));
    if (new Set([schlecht, ...gut]).size === 4) break;
  }
  const kodiert = (t: string): string => lauflaenge(laeufeVon(t));
  return {
    id: LAUF_LOHNT_ID,
    seed,
    format: "S",
    ...kopf(ORT_LAUF),
    titel: "Wann lohnt sich die Lauflänge nicht?",
    auftrag: "Welcher Text wird durch die Lauflängenkodierung länger statt kürzer?",
    tipps: [
      "Die Kodierung spart nur etwas, wenn viele gleiche Zeichen hintereinander stehen.",
      "Kodiere die vier Texte im Kopf und vergleiche jeweils die Länge von Text und Code.",
      "Ein Lauf der Länge 1 braucht zwei Zeichen im Code, also mehr als im Text.",
    ],
    erklaerung: `${schlecht} hat lauter einzelne Zeichen. Jedes Zeichen braucht im Code eine Zahl mehr:\n${schlecht.length} Zeichen werden zu ${kodiert(schlecht).length} Zeichen.\nBei den anderen Texten stehen mindestens drei gleiche Zeichen hintereinander, dort wird der Code kürzer.`,
    reiz: text("Vier Texte"),
    ohneBuehne: true,
    ...waehlen(z, [
      ok(schlecht),
      ...gut.map((t) => nein(t, `Der Text ${t} hat ${t.length} Zeichen, sein Code ${kodiert(t)} nur ${kodiert(t).length}. Hier spart die Kodierung etwas.`, "lauf-lohnt-doch")),
    ]),
  };
}

// =====================================================================================================================
// codier-1-12 · Huffman-Kodierung

export const HUFF_ERARBEITUNG_ID = "codier-huff-erarbeitung";
export const HUFF_HAEUFIGKEIT_ID = "codier-huff-haeufigkeit";
export const HUFF_BAUM_BAUEN_ID = "codier-huff-baum-bauen";
export const HUFF_CODES_ABLESEN_ID = "codier-huff-codes-ablesen";
export const HUFF_TABELLE_NUTZEN_ID = "codier-huff-tabelle-nutzen";
export const HUFF_PRAEFIX_ID = "codier-huff-praefix";
export const HUFF_ERSPARNIS_ID = "codier-huff-ersparnis";

interface HKnoten {
  gewicht: number;
  zeichen?: string;
  links?: HKnoten;
  rechts?: HKnoten;
  /** So heißt der Knoten in den Aufgaben: das Zeichen mit seinem Gewicht oder „Knoten“ mit seinem Gewicht */
  name: string;
}
interface HSchritt {
  a: HKnoten;
  b: HKnoten;
  neu: HKnoten;
}
interface Haeufig {
  z: string;
  n: number;
}
interface HuffmanErgebnis {
  haeufig: Haeufig[];
  wurzel: HKnoten;
  schritte: HSchritt[];
  codes: Record<string, string>;
}

/**
 * Huffman-Baum: immer die zwei kleinsten Gewichte verbinden, das kleinere links (0), das größere rechts (1). Gibt es dabei
 * gleiche Gewichte, ist der Baum nicht eindeutig; dann ist das Ergebnis null (der Generator würfelt neu).
 */
function huffman(haeufig: readonly Haeufig[]): HuffmanErgebnis | null {
  let liste: HKnoten[] = haeufig.map((h) => ({ gewicht: h.n, zeichen: h.z, name: `${h.z} (${h.n})` }));
  const schritte: HSchritt[] = [];
  while (liste.length > 1) {
    liste = [...liste].sort((x, y) => x.gewicht - y.gewicht);
    if (liste[0].gewicht === liste[1].gewicht) return null;
    if (liste.length > 2 && liste[1].gewicht === liste[2].gewicht) return null;
    const [a, b, ...rest] = liste;
    const gewicht = a.gewicht + b.gewicht;
    const neu: HKnoten = { gewicht, links: a, rechts: b, name: `Knoten ${gewicht}` };
    schritte.push({ a, b, neu });
    liste = [...rest, neu];
  }
  const codes: Record<string, string> = {};
  const lesen = (k: HKnoten, weg: string) => {
    if (k.zeichen !== undefined) codes[k.zeichen] = weg;
    else {
      lesen(k.links!, `${weg}0`);
      lesen(k.rechts!, `${weg}1`);
    }
  };
  lesen(liste[0], "");
  return { haeufig: [...haeufig], wurzel: liste[0], schritte, codes };
}

const HUFF_ZEICHEN = ["A", "D", "E", "I", "L", "M", "N", "R", "S", "T"] as const;

/** Ein eindeutiger Huffman-Baum für n Zeichen mit zufälligen Häufigkeiten; `nur` kann Ergebnisse ablehnen (z. B. ohne Ersparnis) */
function zufallHuffman(z: Zufall, n: number, nur?: (h: HuffmanErgebnis) => boolean): HuffmanErgebnis {
  for (;;) {
    const zeichen = z.auswahl(HUFF_ZEICHEN, n).sort();
    const h = huffman(zeichen.map((c) => ({ z: c, n: z.int(1, 12) })));
    if (h && (!nur || nur(h))) return h;
  }
}

/** Der Baum als Graph: Blätter als Rechtecke, innere Knoten mit ihrem Gewicht, an den Linien 0 und 1 */
function baumAnzeige(wurzel: HKnoten, mitGewicht: boolean): Anzeige {
  const knoten: GraphKnoten[] = [];
  const kanten: GraphKante[] = [];
  let blatt = 0;
  let nr = 0;
  const gehe = (k: HKnoten, tiefe: number): { id: string; x: number } => {
    if (k.zeichen !== undefined) {
      const id = `b${k.zeichen}`;
      const x = 60 + blatt++ * 100;
      knoten.push({ id, x, y: 40 + tiefe * 85, text: mitGewicht ? `${k.zeichen} (${k.gewicht})` : k.zeichen, form: "rechteck" });
      return { id, x };
    }
    const l = gehe(k.links!, tiefe + 1);
    const r = gehe(k.rechts!, tiefe + 1);
    const id = `n${nr++}`;
    const x = (l.x + r.x) / 2;
    knoten.push({ id, x, y: 40 + tiefe * 85, text: String(k.gewicht), form: "kreis" });
    kanten.push({ von: id, nach: l.id, text: "0" }, { von: id, nach: r.id, text: "1" });
    return { id, x };
  };
  gehe(wurzel, 0);
  return { art: "graph", knoten, kanten };
}

const codeTabelle = (codes: Readonly<Record<string, string>>): Anzeige => ({
  art: "tabelle",
  kopf: ["Zeichen", "Code"],
  zeilen: Object.keys(codes)
    .sort()
    .map((c) => [c, codes[c]]),
});

/** S, Erarbeitung: Welches Zeichen bekommt den kürzesten Code? */
export function codierHuffErarbeitung(seed: number): AufgabeS {
  const z = zufall(seed);
  const zeichen = z.auswahl(HUFF_ZEICHEN, 4).sort();
  // Das häufigste Zeichen ist häufiger als die beiden seltensten zusammen: Dann hat genau dieses Zeichen den kürzesten Code.
  let zahlen: number[];
  let sortiert: number[];
  do {
    zahlen = z.auswahl(Array.from({ length: 14 }, (_, i) => i + 1), 4);
    sortiert = [...zahlen].sort((a, b) => b - a);
  } while (sortiert[0] <= sortiert[2] + sortiert[3]);
  const liste = zeichen.map((c, i) => ({ c, n: zahlen[i] }));
  const nach = [...liste].sort((a, b) => b.n - a.n);
  const ziel = nach[0];
  const gegenteil = nach[nach.length - 1];
  return {
    id: HUFF_ERARBEITUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_HUFF),
    titel: "Wer bekommt den kürzesten Code?",
    auftrag: `Ein Text enthält diese Zeichen in dieser Häufigkeit. Welches Zeichen bekommt bei der Huffman-Kodierung den kürzesten Code?`,
    info: {
      titel: "Huffman-Kodierung",
      absaetze: [
        "Bei der Huffman-Kodierung bekommen häufige Zeichen kurze Codes und seltene Zeichen lange Codes. So braucht der ganze Text weniger Bits.",
        "Kein Code darf der Anfang eines anderen Codes sein. Dann lässt sich eine Bitfolge eindeutig zurücklesen.",
        "Die Tabelle zeigt ein anderes Beispiel mit anderen Zeichen, nicht den Text der Aufgabe.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Zeichen", "Häufigkeit", "Code"],
        zeilen: [
          ["E", "8", "1"],
          ["N", "4", "01"],
          ["R", "2", "001"],
          ["S", "1", "000"],
        ],
      },
    },
    tipps: [
      "Sieh dir die Häufigkeit jedes Zeichens an. Welche Zahl ist die größte, welche die kleinste?",
      "Häufige Zeichen bekommen kurze Codes, seltene Zeichen lange Codes.",
      "Du suchst den kürzesten Code. Gehe die Zeilen deiner Tabelle durch und halte fest, welches Zeichen dazu passt.",
    ],
    erklaerung: `${ziel.c} kommt ${ziel.n}-mal vor, ${gegenteil.c} nur ${gegenteil.n}-mal. Häufige Zeichen bekommen kurze, seltene lange Codes. Deshalb bekommt ${ziel.c} den kürzesten Code.`,
    reiz: { art: "tabelle", kopf: ["Zeichen", "Häufigkeit"], zeilen: liste.map((x) => [x.c, String(x.n)]) },
    ...waehlen(z, [
      ok(ziel.c),
      nein(gegenteil.c, `${gegenteil.c} kommt ${gegenteil.n}-mal vor und ist damit das seltenste Zeichen. Je häufiger ein Zeichen ist, desto kürzer ist sein Code.`, "huff-haeufigkeit-vertauscht"),
      ...liste
        .filter((x) => x.c !== ziel.c && x.c !== gegenteil.c)
        .map((x) => nein(x.c, `${x.c} kommt ${x.n}-mal vor. Vergleiche mit den anderen Häufigkeiten: Es gibt ein Zeichen, das noch häufiger ist.`, "huff-haeufigkeit-ignoriert")),
    ]),
  };
}

/** K: Zeichen in einem Text zählen */
export function codierHuffHaeufigkeit(seed: number): AufgabeK {
  const z = zufall(seed);
  const n = z.int(4, 5);
  const zeichen = z.auswahl(HUFF_ZEICHEN, n).sort();
  const zahlen = z.auswahl([1, 2, 3, 4, 5, 6, 7, 8], n);
  const folge = z.mischen(zeichen.flatMap((c, i) => Array<string>(zahlen[i]).fill(c)));
  return {
    id: HUFF_HAEUFIGKEIT_ID,
    seed,
    format: "K",
    ...kopf(ORT_HUFF),
    titel: "Häufigkeiten zählen",
    auftrag: "Zähle, wie oft jedes Zeichen im Text vorkommt. Die Leerzeichen zwischen den Zeichen zählen nicht.",
    tipps: [
      "Nimm dir ein Zeichen vor und gehe den Text einmal von vorn bis hinten durch.",
      "Streiche jedes gezählte Zeichen im Kopf durch, damit du keines doppelt zählst.",
      `Alle Häufigkeiten zusammen müssen die Länge des Textes ergeben. Der Text hat ${folge.length} Zeichen.`,
    ],
    erklaerung: `${zeichen.map((c, i) => `${c} kommt ${zahlen[i]}-mal vor`).join(", ")}.\nKontrolle:\n${zahlen.join(" + ")} = ${folge.length}`,
    reiz: text(folge.join(" ")),
    kopf: ["Zeichen", "Häufigkeit"],
    zeilen: zeichen.map((c, i): KZelle[] => [c, { erwartet: [String(zahlen[i])], platzhalter: "Zahl" }]),
    hinweis: "Zähle das Zeichen noch einmal im ganzen Text. Alle Zahlen zusammen ergeben die Länge des Textes.",
  };
}

/** O: Die Schritte beim Bau des Huffman-Baums */
export function codierHuffBaumBauen(seed: number): AufgabeO {
  const z = zufall(seed);
  const h = zufallHuffman(z, z.int(4, 5));
  const schritte = h.schritte.map((s) => `Verbinde ${s.a.name} und ${s.b.name} zu Knoten ${s.neu.gewicht}`);
  const { karten, loesung } = kartenOrdnen(z, schritte);
  return {
    id: HUFF_BAUM_BAUEN_ID,
    seed,
    format: "O",
    ...kopf(ORT_HUFF),
    titel: "Den Huffman-Baum bauen",
    auftrag: `Häufigkeiten: ${h.haeufig.map((x) => `${x.z} ${x.n}`).join(", ")}. Bringe die Schritte in die Reihenfolge, in der der Huffman-Baum entsteht.`,
    tipps: [
      "Am Anfang stehen nur die einzelnen Zeichen mit ihren Häufigkeiten.",
      "In jedem Schritt nimmst du die beiden kleinsten Gewichte und verbindest sie zu einem neuen Knoten.",
      "Das Gewicht des neuen Knotens ist die Summe der beiden. Danach zählt der neue Knoten wie ein einzelnes Zeichen.",
    ],
    erklaerung: h.schritte.map((s, i) => `${i + 1}. Die kleinsten Gewichte sind ${s.a.gewicht} und ${s.b.gewicht}, zusammen ${s.neu.gewicht}.`).join("\n"),
    karten,
    loesung,
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Welche beiden Gewichte sind in diesem Schritt die kleinsten? Die Knoten aus früheren Schritten zählen mit.",
  };
}

/** K: Codes im Baum ablesen */
export function codierHuffCodesAblesen(seed: number): AufgabeK {
  const z = zufall(seed);
  const h = zufallHuffman(z, z.int(4, 5));
  const zeichen = Object.keys(h.codes).sort();
  return {
    id: HUFF_CODES_ABLESEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_HUFF),
    titel: "Codes im Baum ablesen",
    auftrag: "Lies den Code jedes Zeichens im Huffman-Baum ab.",
    regel: { titel: "So liest du einen Code ab", schritte: ["Starte oben an der Wurzel.", "Gehe Linie für Linie bis zum Zeichen und notiere dabei jede 0 und jede 1.", "Die Folge der Zahlen ist der Code des Zeichens."] },
    tipps: [
      "Die Wurzel ist der oberste Knoten. Von dort führen Linien nach unten.",
      "Schreibe die Zahlen an den Linien in der Reihenfolge auf, in der du sie durchläufst.",
      "Häufige Zeichen liegen nah an der Wurzel und haben kurze Codes. Prüfe, ob dein Code dazu passt.",
    ],
    erklaerung: zeichen.map((c) => `${c} hat den Code ${h.codes[c]}.`).join("\n"),
    reiz: baumAnzeige(h.wurzel, true),
    kopf: ["Zeichen", "Code"],
    zeilen: zeichen.map((c): KZelle[] => [c, { erwartet: [h.codes[c]], platzhalter: "Bits" }]),
    hinweis: "Starte an der Wurzel und lies die Zahlen an den Linien von oben nach unten.",
  };
}

/** T: Mit der Codetabelle kodieren oder dekodieren */
export function codierHuffTabelleNutzen(seed: number): AufgabeT {
  const z = zufall(seed);
  const h = zufallHuffman(z, z.int(4, 5));
  const zeichen = Object.keys(h.codes).sort();
  const wort = Array.from({ length: z.int(4, 5) }, () => z.pick(zeichen)).join("");
  const bits = [...wort].map((c) => h.codes[c]).join("");
  const dekodieren = z.next() < 0.5;
  const tafel = codeTabelle(h.codes);
  const nachweis = [...wort].map((c) => `${c} = ${h.codes[c]}`).join(", ");
  return dekodieren
    ? {
        id: HUFF_TABELLE_NUTZEN_ID,
        seed,
        format: "T",
        ...kopf(ORT_HUFF),
        titel: "Bitfolge dekodieren",
        auftrag: "Dekodiere die Bitfolge mit der Codetabelle. Schreibe das Wort ohne Leerzeichen.",
        tipps: [
          "Lies die Bitfolge von links. Du suchst den ersten Code der Tabelle, der am Anfang steht.",
          "Kein Code ist der Anfang eines anderen. Sobald ein Code passt, ist das Zeichen sicher.",
          "Streiche die gelesenen Bits durch und mache mit dem Rest weiter, bis keine Bits mehr übrig sind.",
        ],
        erklaerung: `Die Bitfolge zerfällt in diese Codes:\n${nachweis}\nDas Wort lautet ${wort}.`,
        reiz: [tafel, { art: "bitstrom", bits }],
        eingabe: { label: "Wort", platzhalter: "Wort", art: "text" },
        erwartet: [wort],
        hinweis: "Beginne links und suche zuerst den Code, der genau am Anfang der Bitfolge steht.",
      }
    : {
        id: HUFF_TABELLE_NUTZEN_ID,
        seed,
        format: "T",
        ...kopf(ORT_HUFF),
        titel: "Wort kodieren",
        auftrag: "Kodiere das Wort mit der Codetabelle. Schreibe alle Bits ohne Leerzeichen hintereinander.",
        tipps: [
          "Schlage jedes Zeichen des Wortes einzeln in der Tabelle nach.",
          "Schreibe die Codes in der Reihenfolge der Zeichen hintereinander, ohne Lücke.",
          "Die Codes haben verschiedene Längen. Zähle am Ende nach, ob du kein Zeichen vergessen hast.",
        ],
        erklaerung: `Die Codes der Zeichen:\n${nachweis}\nHintereinander ergibt das ${bits}.`,
        reiz: [tafel, text(wort)],
        eingabe: { label: "Bitfolge", platzhalter: "Bits", art: "bits", genaueLaenge: true },
        erwartet: [bits],
        hinweis: "Schlage jedes Zeichen noch einmal in der Tabelle nach und setze die Codes in der Reihenfolge des Wortes zusammen.",
      };
}

/** Ein zufälliger präfixfreier Code für die Zeichen (jede Aufteilung in zwei Gruppen ist ein Zweig) */
function zufallPraefixCode(z: Zufall, zeichen: readonly string[]): Record<string, string> {
  const codes: Record<string, string> = {};
  const teile = (gruppe: readonly string[], weg: string) => {
    if (gruppe.length === 1) {
      codes[gruppe[0]] = weg || "0";
      return;
    }
    const m = z.mischen(gruppe);
    const schnitt = z.int(1, m.length - 1);
    teile(m.slice(0, schnitt), `${weg}0`);
    teile(m.slice(schnitt), `${weg}1`);
  };
  teile(zeichen, "");
  return codes;
}

/** Findet ein Paar, bei dem ein Code der Anfang eines anderen ist */
function praefixPaar(codes: Readonly<Record<string, string>>): [string, string] | null {
  const z = Object.keys(codes);
  for (const a of z) for (const b of z) if (a !== b && codes[b].startsWith(codes[a])) return [a, b];
  return null;
}
const codeText = (codes: Readonly<Record<string, string>>): string =>
  Object.keys(codes)
    .sort()
    .map((c) => `${c} = ${codes[c]}`)
    .join(", ");

/** S: Welcher Code ist präfixfrei? */
export function codierHuffPraefix(seed: number): AufgabeS {
  const z = zufall(seed);
  const zeichen = z.auswahl(HUFF_ZEICHEN, 4).sort();
  const gut = zufallPraefixCode(z, zeichen);
  const schlecht: Record<string, string>[] = [];
  const gesehen = new Set([codeText(gut)]);
  while (schlecht.length < 3) {
    const k = { ...gut };
    const [a, b] = z.auswahl(zeichen, 2);
    // das Zeichen a bekommt eine Verlängerung des Codes von b
    k[a] = `${k[b]}${z.int(0, 1)}`;
    if (!praefixPaar(k) || gesehen.has(codeText(k))) continue;
    gesehen.add(codeText(k));
    schlecht.push(k);
  }
  return {
    id: HUFF_PRAEFIX_ID,
    seed,
    format: "S",
    ...kopf(ORT_HUFF),
    titel: "Welcher Code ist eindeutig lesbar?",
    auftrag: "Vier Zeichen sollen Codes bekommen. Bei welcher Tabelle ist kein Code der Anfang eines anderen Codes?",
    tipps: [
      "Nimm jeden Code einzeln und prüfe, ob ein anderer Code mit denselben Bits beginnt.",
      "Beginnt ein Code mit allen Bits eines anderen Codes, ist die Bitfolge nicht mehr eindeutig lesbar.",
      "Gehe die Tabellen nacheinander durch. In genau einer gibt es keinen solchen Fall.",
    ],
    erklaerung: `In der richtigen Tabelle ist kein Code der Anfang eines anderen:\n${codeText(gut)}\nSo hört jeder Code an einer sicheren Stelle auf.`,
    reiz: text("Vier Codetabellen"),
    ohneBuehne: true,
    ...waehlen(z, [
      ok(codeText(gut)),
      ...schlecht.map((k) => {
        const [a, b] = praefixPaar(k)!;
        return nein(codeText(k), `Der Code ${k[a]} von ${a} ist der Anfang des Codes ${k[b]} von ${b}. Dann ist die Bitfolge nicht eindeutig lesbar.`, "huff-praefix");
      }),
    ]),
  };
}

/** T: Wie viele Bits spart der Huffman-Code? */
export function codierHuffErsparnis(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = z.int(4, 5);
  const fest = n === 4 ? 2 : 3;
  const bitsMit = (x: HuffmanErgebnis) => summe(x.haeufig.map((f) => f.n * x.codes[f.z].length));
  const gesamtVon = (x: HuffmanErgebnis) => summe(x.haeufig.map((f) => f.n));
  const h = zufallHuffman(z, n, (x) => fest * gesamtVon(x) - bitsMit(x) > 0);
  const gesamt = gesamtVon(h);
  const bitsHuffman = bitsMit(h);
  const antwort = fest * gesamt - bitsHuffman;
  return {
    id: HUFF_ERSPARNIS_ID,
    seed,
    format: "T",
    ...kopf(ORT_HUFF),
    titel: "Wie viele Bits spart Huffman?",
    auftrag: `Mit fester Länge bräuchte jedes Zeichen ${fest} Bits. Wie viele Bits spart der Huffman-Code für den ganzen Text?`,
    regel: {
      titel: "So gehst du vor",
      schritte: [
        "Rechne für jedes Zeichen: Häufigkeit mal Länge seines Codes.",
        "Addiere die Ergebnisse. Das sind die Bits mit Huffman.",
        `Rechne die Bits mit fester Länge: Zahl aller Zeichen mal ${fest}.`,
        "Ziehe die Bits mit Huffman davon ab.",
      ],
    },
    tipps: [
      "Die Tabelle zeigt für jedes Zeichen die Häufigkeit und den Code. Die Länge des Codes ist die Zahl seiner Bits.",
      "Ein Zeichen, das 5-mal vorkommt und einen Code der Länge 2 hat, braucht zusammen 10 Bits.",
      "Die Zahl aller Zeichen im Text ist die Summe aller Häufigkeiten.",
    ],
    erklaerung: `Bits mit Huffman:\n${h.haeufig.map((f) => `${f.n} mal ${h.codes[f.z].length}`).join(" + ")} = ${bitsHuffman}\nBits mit fester Länge:\n${gesamt} mal ${fest} = ${fest * gesamt}\nErsparnis:\n${fest * gesamt} - ${bitsHuffman} = ${antwort}`,
    reiz: [
      {
        art: "tabelle",
        kopf: ["Zeichen", "Häufigkeit", "Code"],
        zeilen: h.haeufig.map((f) => [f.z, String(f.n), h.codes[f.z]]),
      },
    ],
    eingabe: zahlEingabe("Ersparnis in Bits"),
    erwartet: [String(antwort)],
    hinweis: "Rechne je Zeichen Häufigkeit mal Codelänge, addiere und vergleiche mit der festen Länge.",
  };
}

// =====================================================================================================================
// codier-1-13 · Strichcodes und QR-Codes

export const EAN_ERARBEITUNG_ID = "codier-ean-erarbeitung";
export const EAN_TABELLE_ID = "codier-ean8-tabelle";
export const EAN_BERECHNEN_ID = "codier-ean8-berechnen";
export const EAN_LESEFEHLER_ID = "codier-ean8-lesefehler";
export const EAN_KENNNUMMER_ID = "codier-kennnummer-pruefziffer";
export const EAN_MUSTER_ID = "codier-ean8-muster";
export const CODE_ZUORDNEN_ID = "codier-code-zuordnen";

const EAN8_GEWICHT = [3, 1, 3, 1, 3, 1, 3] as const;
/** Prüfziffer der EAN-8: Ergänzung der Summe bis zum nächsten Vielfachen von 10 */
const ean8Pz = (d: readonly number[]): number => (10 - (summe(d.slice(0, 7).map((x, i) => x * EAN8_GEWICHT[i])) % 10)) % 10;
/** Prüfziffer der EAN-13 und ISBN-13: Gewichte 1 und 3 im Wechsel */
const ean13Pz = (d: readonly number[]): number => (10 - (summe(d.slice(0, 12).map((x, i) => x * (i % 2 === 0 ? 1 : 3))) % 10)) % 10;
const AUSWEIS_GEWICHT = [7, 3, 1] as const;
/** Prüfziffer einer Ausweisnummer: Gewichte 7, 3, 1 im Wechsel, der Rest der Summe geteilt durch 10 */
const ausweisPz = (d: readonly number[]): number => summe(d.map((x, i) => x * AUSWEIS_GEWICHT[i % 3])) % 10;
const ean8Gueltig = (n: readonly number[]): boolean => ean8Pz(n) === n[7];

const EAN8_REGEL = {
  titel: "So berechnest du die Prüfziffer der EAN-8",
  schritte: [
    "Multipliziere die sieben Ziffern von links der Reihe nach mit 3, 1, 3, 1, 3, 1, 3.",
    "Addiere alle Produkte.",
    "Die Prüfziffer ergänzt die Summe bis zum nächsten Vielfachen von 10. Ist die Summe schon ein Vielfaches von 10, ist die Prüfziffer 0.",
  ],
};

/** S, Erarbeitung: Wofür ist die letzte Ziffer da? */
export function codierEanErarbeitung(seed: number): AufgabeS {
  const z = zufall(seed);
  const d = ziffern(z, 7);
  const nummer = [...d, ean8Pz(d)];
  return {
    id: EAN_ERARBEITUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_EAN),
    titel: "Wofür ist die letzte Ziffer?",
    auftrag: "Auf der Verpackung steht diese EAN-8. Wofür ist die letzte Ziffer da?",
    info: {
      titel: "Strichcodes und Prüfziffern",
      absaetze: [
        "Ein Strichcode (1D-Code) besteht aus dunklen Strichen und hellen Lücken. Der Scanner liest sie in einer Richtung und macht daraus Ziffern. Die EAN-8 hat acht Ziffern.",
        "Die letzte Ziffer ist die Prüfziffer. Sie wird aus den sieben Ziffern davor berechnet. Rechnet der Scanner nach und es passt nicht, hat er sich verlesen.",
      ],
      anzeige: { art: "tabelle", kopf: ["Datenziffern", "Prüfziffer"], zeilen: [["4 0 1 2 3 4 5", "5"]] },
    },
    tipps: [
      "Die Prüfziffer steht immer am Ende der Nummer.",
      "Sie wird aus den anderen Ziffern berechnet. Überlege, was der Scanner damit machen kann.",
      "Die Prüfziffer sagt nichts über den Artikel selbst, sie dient nur der Kontrolle.",
    ],
    erklaerung: `Die letzte Ziffer ${nummer[7]} ist die Prüfziffer. Der Scanner berechnet sie aus den ersten sieben Ziffern noch einmal. Stimmt sie nicht, hat er die Nummer falsch gelesen.`,
    reiz: text(nummer.join(" ")),
    ...waehlen(z, [
      ok("Sie hilft dem Scanner, Lesefehler zu erkennen."),
      nein("Sie gibt den Preis des Artikels an.", "Der Preis steht nicht im Strichcode, sondern in der Kasse. Der Code nennt nur die Artikelnummer.", "ean-preis"),
      nein("Sie sagt, wie viele Ziffern der Code hat.", "Die Länge ist durch den Codetyp festgelegt: Eine EAN-8 hat immer acht Ziffern.", "ean-anzahl"),
      nein("Sie ist die erste Ziffer der Artikelnummer.", "Die Prüfziffer steht am Ende und wird aus den Ziffern davor berechnet. Sie gehört nicht zur Artikelnummer.", "ean-pz-stelle"),
    ]),
  };
}

/** K: Prüfziffer Schritt für Schritt */
export function codierEan8Tabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const d = ziffern(z, 7);
  const produkte = d.map((x, i) => x * EAN8_GEWICHT[i]);
  const s = summe(produkte);
  const pz = ean8Pz(d);
  return {
    id: EAN_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_EAN),
    titel: "Prüfziffer Schritt für Schritt",
    auftrag: "Berechne die Prüfziffer dieser EAN-8. Fülle die weißen Zellen der Reihe nach aus.",
    regel: EAN8_REGEL,
    tipps: [
      "Multipliziere in jeder Zeile die Ziffer mit ihrem Gewicht und trage das Produkt ein.",
      "Addiere alle sieben Produkte und trage die Summe ein.",
      "Welche Zahl fehlt der Summe bis zum nächsten Vielfachen von 10? Das ist die Prüfziffer.",
    ],
    erklaerung: `Die Produkte addiert:\n${produkte.join(" + ")} = ${s}\nBis zum nächsten Vielfachen von 10 fehlen ${pz}. Die Prüfziffer ist ${pz}.`,
    kopf: ["Stelle", "Ziffer", "Gewicht", "Ergebnis"],
    zeilen: [
      ...d.map((x, i): KZelle[] => [String(i + 1), String(x), String(EAN8_GEWICHT[i]), { erwartet: [String(produkte[i])], platzhalter: "Produkt" }]),
      ["Summe", "", "", { erwartet: [String(s)], platzhalter: "Summe" }],
      ["Prüfziffer", "", "", { erwartet: [String(pz)], platzhalter: "0 bis 9" }],
    ],
    hinweis: "Rechne in jeder Zeile Ziffer mal Gewicht. Die Prüfziffer ist die Ergänzung der Summe bis zum nächsten Vielfachen von 10.",
  };
}

/** T: Prüfziffer der EAN-8 berechnen */
export function codierEan8Berechnen(seed: number): AufgabeT {
  const z = zufall(seed);
  const d = ziffern(z, 7);
  const produkte = d.map((x, i) => x * EAN8_GEWICHT[i]);
  const s = summe(produkte);
  const pz = ean8Pz(d);
  return {
    id: EAN_BERECHNEN_ID,
    seed,
    format: "T",
    ...kopf(ORT_EAN),
    titel: "Prüfziffer der EAN-8",
    auftrag: "Die Kasse hat sieben Ziffern einer EAN-8 gelesen. Berechne die Prüfziffer.",
    regel: EAN8_REGEL,
    tipps: [
      "Schreibe unter jede Ziffer ihr Gewicht: 3, 1, 3, 1, 3, 1, 3.",
      "Multipliziere zuerst jede Ziffer mit ihrem Gewicht. Die erste, dritte, fünfte und siebte Ziffer zählen dreifach.",
      "Addiere alle Produkte und frage dich: Wie viel fehlt bis zum nächsten Vielfachen von 10?",
    ],
    erklaerung: `Die Produkte:\n${d.map((x, i) => `${x} mal ${EAN8_GEWICHT[i]} = ${produkte[i]}`).join(", ")}\nSumme:\n${produkte.join(" + ")} = ${s}\nBis zum nächsten Vielfachen von 10 fehlen ${pz}.`,
    reiz: [text(`${d.join(" ")} ?`)],
    eingabe: zahlEingabe("Prüfziffer"),
    erwartet: [String(pz)],
    hinweis: "Rechne Ziffer mal Gewicht (3, 1, 3, 1, 3, 1, 3), addiere und ergänze bis zum nächsten Vielfachen von 10.",
  };
}

/** Aus einer gültigen EAN-8 wird durch einen Tippfehler oder Zahlendreher eine ungültige */
function lesefehler(z: Zufall, n: readonly number[]): number[] {
  for (;;) {
    const k = [...n];
    if (z.next() < 0.5) {
      const i = z.int(0, 7);
      k[i] = (k[i] + z.int(1, 9)) % 10;
    } else {
      const i = z.int(0, 6);
      [k[i], k[i + 1]] = [k[i + 1], k[i]];
    }
    if (!ean8Gueltig(k)) return k;
  }
}

/** S, mehrere richtig: Welche Nummern sind Lesefehler? */
export function codierEan8Lesefehler(seed: number): AufgabeS {
  const z = zufall(seed);
  const anzahlFalsch = z.int(2, 3);
  for (;;) {
    const gueltig = Array.from({ length: 5 }, () => {
      const d = ziffern(z, 7);
      return [...d, ean8Pz(d)];
    });
    const nummern = gueltig.map((n, i) => (i < anzahlFalsch ? lesefehler(z, n) : n));
    const texte = nummern.map((n) => gruppen(n, 4));
    if (new Set(texte).size !== 5) continue;
    const liste: Opt[] = nummern.map((n, i) =>
      i < anzahlFalsch
        ? ok(texte[i])
        : nein(
            texte[i],
            `Hier passt die Prüfziffer: Die Summe der Produkte ist ${summe(n.slice(0, 7).map((x, k) => x * EAN8_GEWICHT[k]))}, bis zum nächsten Vielfachen von 10 fehlen ${n[7]}. Diese Nummer ist in Ordnung.`,
            "ean-gueltig-gewaehlt",
          ),
    );
    return {
      id: EAN_LESEFEHLER_ID,
      seed,
      format: "S",
      ...kopf(ORT_EAN),
      titel: "Lesefehler finden",
      auftrag: "Der Scanner hat fünf EAN-8-Nummern gelesen. Bei welchen stimmt die Prüfziffer nicht? Wähle alle aus.",
      regel: EAN8_REGEL,
      tipps: [
        "Berechne für jede Nummer aus den ersten sieben Ziffern die Prüfziffer und vergleiche sie mit der letzten Ziffer.",
        "Stimmen die beiden Ziffern nicht überein, wurde die Nummer falsch gelesen.",
        "Rechne jede der fünf Nummern einzeln durch und halte fest, bei welchen die beiden Ziffern nicht übereinstimmen.",
      ],
      erklaerung: nummern.map((n, i) => `${texte[i]}: berechnete Prüfziffer ${ean8Pz(n)}, gelesen ${n[7]}, ${ean8Gueltig(n) ? "stimmt" : "Lesefehler"}.`).join("\n"),
      reiz: text("Fünf gelesene Nummern"),
      ohneBuehne: true,
      ...waehlen(z, liste),
    };
  }
}

/** T: Prüfziffer von EAN-13, ISBN-13 oder einer ausgedachten Ausweisnummer */
export function codierKennnummerPruefziffer(seed: number): AufgabeT {
  const z = zufall(seed);
  const art = z.pick(["ean", "isbn", "ausweis"] as const);
  if (art === "ausweis") {
    const d = ziffern(z, 9);
    const produkte = d.map((x, i) => x * AUSWEIS_GEWICHT[i % 3]);
    const s = summe(produkte);
    const pz = ausweisPz(d);
    return {
      id: EAN_KENNNUMMER_ID,
      seed,
      format: "T",
      ...kopf(ORT_EAN),
      titel: "Prüfziffer einer Ausweisnummer",
      auftrag: "Eine ausgedachte Ausweisnummer hat neun Ziffern und eine Prüfziffer. Berechne die Prüfziffer.",
      regel: {
        titel: "So berechnest du die Prüfziffer",
        schritte: [
          "Multipliziere die Ziffern von links der Reihe nach mit 7, 3, 1, 7, 3, 1, 7, 3, 1.",
          "Addiere alle Produkte.",
          "Die Prüfziffer ist die letzte Ziffer der Summe, also der Rest bei der Division durch 10.",
        ],
      },
      tipps: [
        "Die Gewichte 7, 3, 1 wiederholen sich. Schreibe sie unter die neun Ziffern.",
        "Multipliziere jede Ziffer mit ihrem Gewicht und addiere die Produkte.",
        "Hier ist die Prüfziffer nicht die Ergänzung, sondern die letzte Ziffer der Summe selbst.",
      ],
      erklaerung: `Die Produkte addiert:\n${produkte.join(" + ")} = ${s}\nDie letzte Ziffer der Summe ist ${pz}. Das ist die Prüfziffer.`,
      reiz: [text(`${gruppen(d, 3)} ?`)],
      eingabe: zahlEingabe("Prüfziffer"),
      erwartet: [String(pz)],
      hinweis: "Rechne Ziffer mal Gewicht (7, 3, 1 im Wechsel) und nimm die letzte Ziffer der Summe.",
    };
  }
  const praefix = art === "isbn" ? z.pick([[9, 7, 8], [9, 7, 9]]) : [4, z.int(0, 4), z.int(0, 9)];
  const d = [...praefix, ...ziffern(z, 9)];
  const produkte = d.map((x, i) => x * (i % 2 === 0 ? 1 : 3));
  const s = summe(produkte);
  const pz = ean13Pz(d);
  const name = art === "isbn" ? "ISBN-13 eines Buches" : "EAN-13 eines Produkts";
  return {
    id: EAN_KENNNUMMER_ID,
    seed,
    format: "T",
    ...kopf(ORT_EAN),
    titel: art === "isbn" ? "Prüfziffer einer ISBN-13" : "Prüfziffer einer EAN-13",
    auftrag: `Von der ${name} fehlt die letzte Ziffer. Berechne die Prüfziffer.`,
    regel: {
      titel: "So berechnest du die Prüfziffer",
      schritte: [
        "Multipliziere die zwölf Ziffern von links der Reihe nach mit 1, 3, 1, 3 und so weiter.",
        "Addiere alle Produkte.",
        "Die Prüfziffer ergänzt die Summe bis zum nächsten Vielfachen von 10. Ist die Summe schon ein Vielfaches, ist die Prüfziffer 0.",
      ],
    },
    tipps: [
      "Hier wechseln die Gewichte zwischen 1 und 3 und beginnen mit 1. Schreibe sie unter die zwölf Ziffern.",
      "Multipliziere jede Ziffer mit ihrem Gewicht und addiere alle zwölf Produkte.",
      "Wie viel fehlt der Summe bis zum nächsten Vielfachen von 10?",
    ],
    erklaerung: `Die Produkte addiert:\n${produkte.join(" + ")} = ${s}\nBis zum nächsten Vielfachen von 10 fehlen ${pz}. Die Prüfziffer ist ${pz}.`,
    reiz: [text(`${gruppen(d, 3)} ?`)],
    eingabe: zahlEingabe("Prüfziffer"),
    erwartet: [String(pz)],
    hinweis: "Rechne Ziffer mal Gewicht (1, 3, 1, 3 und so weiter), addiere und ergänze bis zum nächsten Vielfachen von 10.",
  };
}

const L_CODE = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"] as const;
const R_CODE = L_CODE.map((c) => [...c].map((b) => (b === "0" ? "1" : "0")).join(""));

/** T: Striche einer Hälfte der EAN-8 lesen */
export function codierEan8Muster(seed: number): AufgabeT {
  const z = zufall(seed);
  const links = z.next() < 0.5;
  const d = ziffern(z, 4);
  const tafel = links ? L_CODE : R_CODE;
  const muster = d.map((x) => tafel[x]);
  const spalte = links ? "links (L)" : "rechts (R)";
  return {
    id: EAN_MUSTER_ID,
    seed,
    format: "T",
    ...kopf(ORT_EAN),
    titel: "Striche als Ziffern lesen",
    auftrag: `Das ist die ${links ? "linke" : "rechte"} Hälfte einer EAN-8. Jede Ziffer besteht aus 7 Modulen. Welche vier Ziffern stehen darin?`,
    regel: {
      titel: "So liest du die Module",
      schritte: ["Eine 1 ist ein dunkles Modul, eine 0 ein helles.", `Suche jede Gruppe aus 7 Modulen in der Spalte ${spalte} der Tabelle.`, "Schreibe die vier Ziffern nebeneinander."],
    },
    tipps: [
      "Die Bitfolge ist in vier Gruppen zu je 7 Modulen geteilt. Jede Gruppe ist genau eine Ziffer.",
      `Nimm die erste Gruppe und suche sie in der Spalte ${spalte}. Die Ziffer steht in derselben Zeile.`,
      "Gehe so Gruppe für Gruppe vor. Die linke und die rechte Hälfte benutzen verschiedene Spalten der Tabelle.",
    ],
    erklaerung: `Die Gruppen ergeben nacheinander:\n${muster.map((m, i) => `${m} ist die Ziffer ${d[i]}`).join(", ")}\nDie Ziffern sind ${d.join("")}.`,
    reiz: [
      { art: "tabelle", kopf: ["Ziffer", "links (L)", "rechts (R)"], zeilen: L_CODE.map((c, i) => [String(i), c, R_CODE[i]]) },
      { art: "bitstrom", bits: muster.join(" ") },
    ],
    eingabe: { label: "Ziffern", platzhalter: "4 Ziffern", art: "text" },
    erwartet: [d.join("")],
    hinweis: `Suche jede Gruppe aus 7 Modulen in der Spalte ${spalte} der Tabelle.`,
  };
}

interface Begriff {
  name: string;
  texte: readonly string[];
}
const CODE_BEGRIFFE: readonly Begriff[] = [
  {
    name: "1D-Code (Strichcode)",
    texte: ["Besteht aus Strichen und Lücken, die in einer Richtung gelesen werden.", "Die Ziffern stehen als Striche nebeneinander, wie bei der EAN-8."],
  },
  {
    name: "2D-Code (QR-Code)",
    texte: ["Speichert Daten in einem Quadrat aus hellen und dunklen Punkten.", "Trägt Daten in Zeilen und Spalten, nicht nur in einer Reihe."],
  },
  {
    name: "Positionsmarken",
    texte: ["Drei große Quadrate in drei der vier Ecken zeigen dem Scanner, wo oben ist und wie der Code gedreht ist.", "Helfen dem Scanner, die Lage und die Drehung des QR-Codes zu finden."],
  },
  {
    name: "Fehlerkorrektur",
    texte: ["Zusätzliche Daten, mit denen der Scanner beschädigte Stellen reparieren kann.", "Der Code bleibt lesbar, auch wenn ein Teil verschmutzt oder verdeckt ist."],
  },
  {
    name: "Prüfziffer",
    texte: ["Eine berechnete Ziffer, mit der der Scanner prüft, ob die Nummer richtig gelesen wurde.", "Wird aus den anderen Ziffern berechnet. Sie erkennt Fehler, repariert sie aber nicht."],
  },
];

/** Z: Begriffe zu 1D-Codes, QR-Codes, Prüfziffer und Fehlerkorrektur */
export function codierCodeZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const gewaehlt = z.auswahl(CODE_BEGRIFFE, 4).map((b, i) => ({ name: b.name, text: z.pick(b.texte), nr: i }));
  const rechts = z.mischen(gewaehlt.map((g) => ({ id: `r${g.nr}`, anzeige: text(g.text) })));
  return {
    id: CODE_ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_EAN),
    titel: "Strichcode, QR-Code und Prüfziffer",
    auftrag: "Ordne jedem Begriff seine Beschreibung zu.",
    tipps: [
      "Lies zuerst alle Beschreibungen. Welche Wörter verraten, worum es geht?",
      "Ein Strichcode wird in einer Richtung gelesen, ein QR-Code in zwei Richtungen, also als Fläche.",
      `Du ordnest ${gewaehlt.map((g) => g.name).join(", ")} zu. Beginne mit dem Begriff, bei dem du dir am sichersten bist. Dann bleiben weniger Beschreibungen übrig.`,
    ],
    erklaerung: gewaehlt.map((g) => `${g.name}: ${g.text}`).join("\n"),
    links: gewaehlt.map((g) => ({ id: `l${g.nr}`, anzeige: text(g.name) })),
    rechts,
    loesung: Object.fromEntries(gewaehlt.map((g) => [`l${g.nr}`, `r${g.nr}`])),
    hinweis: "Suche in jeder Beschreibung das Wort, das nur zu einem Begriff passt, zum Beispiel ein Verb oder eine Form.",
  };
}

// =====================================================================================================================
// codier-1-14 · Hamming-Code

export const HAM_PRUEFGRUPPEN_ID = "codier-ham-pruefgruppen";
export const HAM_TABELLE_ID = "codier-ham-paritaet-tabelle";
export const HAM_BYTE_ID = "codier-ham-byte-kodieren";
export const HAM_FEHLERSTELLE_ID = "codier-ham-fehlerstelle";
export const HAM_KORRIGIEREN_ID = "codier-ham-korrigieren";
export const HAM_SCHRITTE_ID = "codier-ham-schritte";
export const HAM_AUSSAGEN_ID = "codier-ham-aussagen";

/** Positionen 1 bis 7: Paritätsbits an 1, 2 und 4, Datenbits an 3, 5, 6 und 7 */
const HAM_GRUPPEN: Readonly<Record<number, readonly number[]>> = { 1: [1, 3, 5, 7], 2: [2, 3, 6, 7], 4: [4, 5, 6, 7] };

/** Das Codewort aus vier Datenbits, gerade Parität */
function hammingKodiere(d: readonly number[]): number[] {
  const w = [0, 0, d[0], 0, d[1], d[2], d[3]];
  for (const p of [1, 2, 4]) w[p - 1] = summe(HAM_GRUPPEN[p].filter((pos) => pos !== p).map((pos) => w[pos - 1])) % 2;
  return w;
}
/** Prüfergebnisse c1, c2, c4 (1: ungerade Zahl von Einsen) und die Fehlerposition (0: kein Fehler) */
function hammingPruefen(w: readonly number[]): { c: Record<number, number>; pos: number } {
  const c: Record<number, number> = {};
  for (const p of [1, 2, 4]) c[p] = summe(HAM_GRUPPEN[p].map((pos) => w[pos - 1])) % 2;
  return { c, pos: c[1] + 2 * c[2] + 4 * c[4] };
}
const bitsVon = (z: Zufall, n: number): number[] => Array.from({ length: n }, () => z.int(0, 1));
const kippe = (w: readonly number[], pos: number): number[] => w.map((b, i) => (i === pos - 1 ? 1 - b : b));
const POSITIONEN = ["1", "2", "3", "4", "5", "6", "7"];

const HAM_REGEL = {
  titel: "So findest du den Fehler",
  schritte: [
    "Zähle die Einsen an den Positionen 1, 3, 5, 7. Ist ihre Zahl ungerade, ist c1 = 1, sonst c1 = 0.",
    "Zähle die Einsen an den Positionen 2, 3, 6, 7 und bestimme c2 genauso.",
    "Zähle die Einsen an den Positionen 4, 5, 6, 7 und bestimme c4 genauso.",
    "Lies c4, c2, c1 als Binärzahl. Das ist die Position des gekippten Bits.",
  ],
};

/** Empfangenes Wort mit genau einem gekippten Bit */
function gestoert(z: Zufall): { daten: number[]; wort: number[]; pos: number; empfangen: number[] } {
  const daten = bitsVon(z, 4);
  const wort = hammingKodiere(daten);
  const pos = z.int(1, 7);
  return { daten, wort, pos, empfangen: kippe(wort, pos) };
}
const wortTabelle = (w: readonly number[]): Anzeige => ({ art: "tabelle", kopf: POSITIONEN, zeilen: [w.map(String)] });

/** S, Erarbeitung: Welche Positionen prüft ein Paritätsbit? */
export function codierHamPruefgruppen(seed: number): AufgabeS {
  const z = zufall(seed);
  const p = z.pick([1, 2, 4]);
  const richtig = HAM_GRUPPEN[p];
  const alsText = (liste: readonly number[]) => liste.join(", ");
  const falsch: number[][] = [];
  while (falsch.length < 3) {
    const k = z.auswahl([1, 2, 3, 4, 5, 6, 7], 4).sort((a, b) => a - b);
    if (alsText(k) === alsText(richtig) || falsch.some((f) => alsText(f) === alsText(k))) continue;
    falsch.push(k);
  }
  return {
    id: HAM_PRUEFGRUPPEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_HAM),
    titel: "Wen prüft ein Paritätsbit?",
    auftrag: `Im Hamming-Code (7,4) steht ein Paritätsbit an der Position ${p}. Welche Positionen gehören zu seiner Gruppe?`,
    info: {
      titel: "Hamming-Code (7,4)",
      absaetze: [
        "Eine Prüfziffer zeigt nur, dass ein Fehler passiert ist. Der Hamming-Code zeigt auch, wo er steckt, und du kannst ihn korrigieren.",
        "Ein Codewort hat sieben Stellen: vier Datenbits d1 bis d4 und drei Paritätsbits p1, p2, p4 an den Positionen 1, 2 und 4. Jedes Paritätsbit sorgt dafür, dass die Zahl der Einsen in seiner Gruppe gerade ist (gerade Parität).",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Position", "1", "2", "3", "4", "5", "6", "7"],
        zeilen: [
          ["Bit", "p1", "p2", "d1", "p4", "d2", "d3", "d4"],
          ["p1 prüft", "x", "", "x", "", "x", "", "x"],
          ["p2 prüft", "", "x", "x", "", "", "x", "x"],
          ["p4 prüft", "", "", "", "x", "x", "x", "x"],
        ],
      },
    },
    tipps: [
      "Die Tabelle im Kasten zeigt für jedes Paritätsbit, welche Positionen es prüft.",
      "Ein Paritätsbit prüft sich selbst und drei weitere Positionen, insgesamt vier.",
      "Schreibe die Positionen 1 bis 7 binär. p1 achtet auf die Einerstelle, p2 auf die Zweierstelle, p4 auf die Viererstelle.",
    ],
    erklaerung: `p${p} prüft die Positionen ${alsText(richtig)}. Das sind alle Positionen, deren Binärzahl an der Stelle mit dem Wert ${p} eine 1 hat.`,
    reiz: text(`p${p}`),
    ohneBuehne: true,
    ...waehlen(z, [
      ok(alsText(richtig)),
      ...falsch.map((f) => nein(alsText(f), `Schau in die Tabelle im Kasten: In der Zeile „p${p} prüft“ stehen andere Positionen.`, "ham-pruefmenge")),
    ]),
  };
}

/** K: Paritätsbits zweier Datenwörter berechnen */
export function codierHamParitaetTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const a = bitsVon(z, 4);
  let b = bitsVon(z, 4);
  while (b.join("") === a.join("")) b = bitsVon(z, 4);
  const wa = hammingKodiere(a);
  const wb = hammingKodiere(b);
  const rollen = ["1 (p1)", "2 (p2)", "3 (d1)", "4 (p4)", "5 (d2)", "6 (d3)", "7 (d4)"];
  const zeilen = rollen.map((r, i): KZelle[] => {
    const frei = i === 0 || i === 1 || i === 3;
    return frei
      ? [r, { erwartet: [String(wa[i])], platzhalter: "0 oder 1" }, { erwartet: [String(wb[i])], platzhalter: "0 oder 1" }]
      : [r, String(wa[i]), String(wb[i])];
  });
  return {
    id: HAM_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_HAM),
    titel: "Paritätsbits berechnen",
    auftrag: "Berechne die Paritätsbits p1, p2 und p4 für beide Datenwörter (gerade Parität). Die Datenbits stehen schon in der Tabelle.",
    regel: {
      titel: "So berechnest du ein Paritätsbit",
      schritte: [
        "p1 macht die Zahl der Einsen an den Positionen 1, 3, 5, 7 gerade.",
        "p2 macht die Zahl der Einsen an den Positionen 2, 3, 6, 7 gerade.",
        "p4 macht die Zahl der Einsen an den Positionen 4, 5, 6, 7 gerade.",
      ],
    },
    tipps: [
      "Beginne mit p1 und zähle die Einsen an den Positionen 3, 5 und 7. Das Paritätsbit selbst ist noch offen.",
      "Ist die Zahl der Einsen ungerade, muss das Paritätsbit 1 sein, damit sie gerade wird. Ist sie gerade, ist es 0.",
      "p2 nutzt die Positionen 3, 6 und 7, p4 nutzt die Positionen 5, 6 und 7.",
    ],
    erklaerung: `Wort A:\np1 = ${wa[0]}, p2 = ${wa[1]}, p4 = ${wa[3]}, das Codewort ist ${wa.join("")}.\nWort B:\np1 = ${wb[0]}, p2 = ${wb[1]}, p4 = ${wb[3]}, das Codewort ist ${wb.join("")}.`,
    kopf: ["Position", "Wort A", "Wort B"],
    zeilen,
    hinweis: "Zähle die Einsen der Datenbits in der Gruppe. Ist die Zahl ungerade, ergänzt das Paritätsbit sie mit einer 1 zu einer geraden Zahl.",
  };
}

/** T: Ein Byte in zwei Hamming-Wörtern kodieren */
export function codierHamByteKodieren(seed: number): AufgabeT {
  const z = zufall(seed);
  const a = bitsVon(z, 4);
  let b = bitsVon(z, 4);
  while (b.join("") === a.join("")) b = bitsVon(z, 4);
  const wa = hammingKodiere(a);
  const wb = hammingKodiere(b);
  const antwort = `${wa.join("")}${wb.join("")}`;
  return {
    id: HAM_BYTE_ID,
    seed,
    format: "T",
    ...kopf(ORT_HAM),
    titel: "Ein Byte mit Hamming kodieren",
    auftrag: "Nutrotto sendet ein Byte. Kodiere beide Hälften mit dem Hamming-Code (7,4) und schreibe die zwei Codewörter hintereinander (14 Bits).",
    regel: {
      titel: "So kodierst du ein Datenwort",
      schritte: [
        "Setze die Datenbits d1 bis d4 auf die Positionen 3, 5, 6, 7.",
        "p1 macht die Einsen an den Positionen 1, 3, 5, 7 gerade, p2 die an 2, 3, 6, 7, p4 die an 4, 5, 6, 7.",
        "Schreibe die sieben Stellen von Position 1 bis 7 hintereinander.",
      ],
    },
    tipps: [
      "Teile das Byte in zwei Hälften zu je 4 Bits. Jede Hälfte wird einzeln kodiert.",
      "Schreibe für jede Hälfte sieben Stellen auf und trage zuerst die Datenbits an den Positionen 3, 5, 6, 7 ein.",
      "Berechne dann p1, p2 und p4. Am Ende stehen zwei Wörter mit je 7 Bits hintereinander.",
    ],
    erklaerung: `Erste Hälfte ${a.join("")}: Das Codewort ist ${wa.join("")}.\nZweite Hälfte ${b.join("")}: Das Codewort ist ${wb.join("")}.\nZusammen sind das 14 Bits: ${antwort}.`,
    reiz: [{ art: "bitstrom", bits: `${a.join("")} ${b.join("")}` }],
    eingabe: { label: "14 Bits", platzhalter: "Bits", art: "bits", genaueLaenge: true },
    erwartet: [antwort],
    hinweis: "Prüfe die Datenbits an den Positionen 3, 5, 6, 7 und danach jedes Paritätsbit einzeln.",
  };
}

/** T: Fehlerposition finden */
export function codierHamFehlerstelle(seed: number): AufgabeT {
  const z = zufall(seed);
  const g = gestoert(z);
  const { c, pos } = hammingPruefen(g.empfangen);
  return {
    id: HAM_FEHLERSTELLE_ID,
    seed,
    format: "T",
    ...kopf(ORT_HAM),
    titel: "Die Fehlerstelle finden",
    auftrag: "Beim Empfangen ist in diesem Hamming-Wort genau ein Bit gekippt. An welcher Position (1 bis 7) steht der Fehler?",
    regel: HAM_REGEL,
    tipps: [
      "Prüfe die drei Gruppen einzeln. Jede Gruppe sagt dir ein Stück der Antwort.",
      "Eine Gruppe mit ungerader Zahl von Einsen ergibt eine 1, eine mit gerader Zahl eine 0.",
      "Die drei Ergebnisse c4, c2 und c1 bilden eine Binärzahl. Rechne sie in eine Dezimalzahl um.",
    ],
    erklaerung: `Prüfung:\nc1 = ${c[1]}, c2 = ${c[2]}, c4 = ${c[4]}\nAls Binärzahl c4 c2 c1 gelesen ist das ${c[4]}${c[2]}${c[1]}, also Position ${pos}. Dort wurde das Bit gekippt.`,
    reiz: [wortTabelle(g.empfangen)],
    eingabe: zahlEingabe("Position"),
    erwartet: [String(pos)],
    hinweis: "Zähle in jeder der drei Gruppen die Einsen. Ungerade ergibt 1, gerade ergibt 0. Lies c4 c2 c1 als Binärzahl.",
  };
}

/** T: Fehler korrigieren, korrigiertes Wort oder Datenbits angeben */
export function codierHamKorrigieren(seed: number): AufgabeT {
  const z = zufall(seed);
  const g = gestoert(z);
  const { c, pos } = hammingPruefen(g.empfangen);
  const nurDaten = z.next() < 0.5;
  const antwort = nurDaten ? g.daten.join("") : g.wort.join("");
  return {
    id: HAM_KORRIGIEREN_ID,
    seed,
    format: "T",
    ...kopf(ORT_HAM),
    titel: nurDaten ? "Fehler korrigieren und Daten lesen" : "Fehler korrigieren",
    auftrag: `In diesem Hamming-Wort ist genau ein Bit gekippt. Korrigiere es und schreibe ${nurDaten ? "die vier Datenbits d1 bis d4" : "das richtige Wort mit 7 Bits"}.`,
    regel: HAM_REGEL,
    tipps: [
      "Finde zuerst die Fehlerposition mit den drei Prüfungen c1, c2 und c4.",
      "Kippe das Bit an dieser Position: Aus 0 wird 1 und aus 1 wird 0.",
      nurDaten ? "Die Datenbits stehen im korrigierten Wort an den Positionen 3, 5, 6 und 7." : "Schreibe das ganze korrigierte Wort mit allen sieben Stellen auf.",
    ],
    erklaerung: `Prüfung:\nc1 = ${c[1]}, c2 = ${c[2]}, c4 = ${c[4]}\nDer Fehler steht an Position ${pos}. Das korrigierte Wort ist ${g.wort.join("")}${nurDaten ? `, die Datenbits sind ${g.daten.join("")}` : ""}.`,
    reiz: [wortTabelle(g.empfangen)],
    eingabe: { label: nurDaten ? "Datenbits" : "Wort", platzhalter: "Bits", art: "bits", genaueLaenge: true },
    erwartet: [antwort],
    hinweis: "Finde zuerst die Fehlerposition und kippe nur dieses eine Bit.",
  };
}

/** O: Die Schritte beim Korrigieren in der richtigen Reihenfolge, mit den Zahlen eines Beispiels */
export function codierHamSchritte(seed: number): AufgabeO {
  const z = zufall(seed);
  const pos = z.int(1, 7);
  const c1 = pos % 2;
  const c2 = Math.floor(pos / 2) % 2;
  const c4 = Math.floor(pos / 4);
  const richtig = [
    z.pick(["Zähle die Einsen in den Gruppen von p1, p2 und p4", "Prüfe die drei Gruppen: Wie viele Einsen stehen in jeder?"]),
    `Notiere die Ergebnisse c1 = ${c1}, c2 = ${c2} und c4 = ${c4}`,
    `Lies c4 c2 c1 = ${c4}${c2}${c1} als Binärzahl, das ist Position ${pos}`,
    z.pick([`Kippe das Bit an Position ${pos}`, `Drehe das Bit an Position ${pos} um`]),
    z.pick(["Lies die Datenbits an den Positionen 3, 5, 6 und 7 ab", "Entnimm die Datenbits den Positionen 3, 5, 6 und 7"]),
  ];
  const { karten, loesung } = kartenOrdnen(z, richtig);
  return {
    id: HAM_SCHRITTE_ID,
    seed,
    format: "O",
    ...kopf(ORT_HAM),
    titel: "Schritte beim Korrigieren",
    auftrag: "Ein Hamming-Wort kommt an. Bringe die Schritte in die Reihenfolge, in der du es prüfst, korrigierst und liest.",
    tipps: [
      "Frage dich bei jeder Karte: Was weiß ich dafür schon, und was fehlt mir noch?",
      "Eine Karte nennt Ergebnisse, eine andere macht daraus eine Position. Welche braucht die andere?",
      "Eine Karte hängt davon ab, ob das Wort schon stimmt. Welche ist das?",
    ],
    erklaerung: richtig.map((t, i) => `${i + 1}. ${t}`).join("\n"),
    karten,
    loesung,
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Was musst du wissen, bevor du den nächsten Schritt machen kannst?",
  };
}

const HAM_WAHR: readonly string[] = [
  "Eine Prüfziffer kann zeigen, dass ein Fehler passiert ist, aber nicht, wo er liegt.",
  "Mit dem Hamming-Code (7,4) lässt sich ein gekipptes Bit finden und korrigieren.",
  "Der Hamming-Code (7,4) braucht zu 4 Datenbits noch 3 Paritätsbits.",
  "Bei der EAN-8 erkennt der Scanner einen Lesefehler, kann ihn aber nicht berichtigen.",
  "Fehlerkorrektur braucht mehr zusätzliche Bits als reines Fehlererkennen.",
];
const HAM_FALSCH: readonly { text: string; hinweis: string; code: string }[] = [
  { text: "Eine Prüfziffer kann ein gekipptes Bit an seiner Stelle reparieren.", hinweis: "Eine Prüfziffer zeigt nur, dass etwas nicht stimmt. Wo der Fehler liegt, sagt sie nicht.", code: "ham-erkennen-korrigieren" },
  { text: "Der Hamming-Code (7,4) kann beliebig viele gekippte Bits korrigieren.", hinweis: "Der Hamming-Code (7,4) korrigiert ein gekipptes Bit. Bei zwei Fehlern findet er die falsche Stelle.", code: "ham-ein-bit" },
  { text: "Die Paritätsbits des Hamming-Codes stehen immer am Ende des Wortes.", hinweis: "Die Paritätsbits stehen an den Positionen 1, 2 und 4. Nur so zeigt die Prüfung direkt die Fehlerposition.", code: "ham-paritaet-stelle" },
  { text: "Bei gerader Parität ist die Zahl der Einsen in einer Gruppe immer ungerade.", hinweis: "Gerade Parität heißt, dass die Zahl der Einsen in der Gruppe gerade ist. Das Paritätsbit ergänzt sie dazu.", code: "ham-paritaet-gerade" },
  { text: "Ein QR-Code braucht keine zusätzlichen Daten, um beschädigt lesbar zu bleiben.", hinweis: "Ein QR-Code enthält zusätzliche Daten zur Fehlerkorrektur. Deshalb ist er auch mit Schmutz oder Kratzern lesbar.", code: "ham-qr-korrektur" },
];

/** S, mehrere richtig: Prüfziffer und Hamming-Code vergleichen */
export function codierHamAussagen(seed: number): AufgabeS {
  const z = zufall(seed);
  const anzahl = z.int(2, 3);
  const wahr = z.auswahl(HAM_WAHR, anzahl);
  const falsch = z.auswahl(HAM_FALSCH, 5 - anzahl);
  return {
    id: HAM_AUSSAGEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_HAM),
    titel: "Erkennen oder korrigieren?",
    auftrag: "Welche Aussagen über Prüfziffern, Hamming-Code und Fehlerkorrektur stimmen? Wähle alle aus.",
    tipps: [
      "Prüfe jede Aussage einzeln. Frage dich: Wird ein Fehler nur erkannt oder auch behoben?",
      "Prüfe bei jeder Aussage, ob sie einem Verfahren mehr zutraut, als es kann.",
      "Wenn du unsicher bist, denke dir ein Wort mit einem gekippten Bit und dann eins mit zwei gekippten Bits.",
    ],
    erklaerung: `Diese Aussagen stimmen:\n${wahr.join("\n")}`,
    reiz: text("Aussagen zu Fehlern in Daten"),
    ohneBuehne: true,
    ...waehlen(z, [...wahr.map(ok), ...falsch.map((f) => nein(f.text, f.hinweis, f.code))]),
  };
}

// =====================================================================================================================
// codier-1-15 · Komponenten eines Informatiksystems

export const VN_ERARBEITUNG_ID = "codier-vn-erarbeitung";
export const VN_ZUORDNEN_ID = "codier-vn-zuordnen";
export const VN_BEFEHLSZYKLUS_ID = "codier-vn-befehlszyklus";
export const VN_BUS_ID = "codier-vn-bus";
export const VN_GERAETE_ID = "codier-vn-geraete";
export const VN_AUSSAGEN_ID = "codier-vn-aussagen";
export const VN_SPEICHERZUGRIFFE_ID = "codier-vn-speicherzugriffe";

interface Komponente {
  name: string;
  /** Ein Satz zur Aufgabe, für Hinweise */
  kurz: string;
  beschr: readonly string[];
}
const KOMPONENTEN: readonly Komponente[] = [
  {
    name: "Rechenwerk",
    kurz: "Es rechnet und vergleicht.",
    beschr: ["Führt Rechnungen wie Addieren und Vergleichen aus.", "Hier wird gerechnet: Es verarbeitet die Zahlen eines Befehls.", "Bildet zusammen mit dem Steuerwerk die CPU und erledigt die Rechenarbeit.", "Addiert, subtrahiert und vergleicht Zahlen, wenn ein Befehl es verlangt.", "Der Teil der CPU, der aus Zahlen neue Zahlen macht."],
  },
  {
    name: "Steuerwerk",
    kurz: "Es holt Befehle und steuert den Ablauf.",
    beschr: [
      "Holt den nächsten Befehl und sagt den anderen Teilen, was sie tun sollen.",
      "Steuert den Ablauf des Programms Schritt für Schritt.",
      "Erkennt, was ein Befehl bedeutet, und schaltet die passenden Teile ein.",
      "Der Teil der CPU, der entscheidet, welcher Befehl als Nächstes dran ist.",
      "Gibt den anderen Komponenten den Takt und die Anweisungen vor.",
    ],
  },
  {
    name: "Speicher",
    kurz: "Er enthält Programme und Daten.",
    beschr: ["Hier liegen die Programme und die Daten, mit denen die CPU arbeitet.", "Enthält Befehle und Zahlen, jedes an einer eigenen Adresse.", "Die CPU liest daraus Befehle und schreibt Ergebnisse hinein.", "Der Ort, an dem ein laufendes Programm und seine Zahlen abgelegt sind.", "Jede Zelle hat eine Adresse, über die die CPU sie findet."],
  },
  {
    name: "Bus",
    kurz: "Er verbindet die Teile und überträgt Daten.",
    beschr: [
      "Verbindungsleitungen, über die die Teile des Rechners Daten austauschen.",
      "Überträgt Adressen, Daten und Steuersignale zwischen CPU, Speicher und Geräten.",
      "Die gemeinsamen Leitungen zwischen den Komponenten.",
      "Der Weg, auf dem Daten von einer Komponente zur anderen laufen.",
      "Besteht aus Adressleitungen, Datenleitungen und Steuerleitungen.",
    ],
  },
  {
    name: "Ein- und Ausgabe",
    kurz: "Sie verbindet den Rechner mit der Außenwelt.",
    beschr: [
      "Verbindet den Rechner mit Tastatur, Bildschirm und anderen Geräten.",
      "Hier kommen Daten in den Rechner hinein und Ergebnisse heraus.",
      "Über sie spricht der Rechner mit der Außenwelt, zum Beispiel mit Maus und Monitor.",
      "Hier schließt du Tastatur, Drucker oder Lautsprecher an.",
      "Nimmt Eingaben des Menschen auf und gibt Ergebnisse zurück an ihn.",
    ],
  },
];

const vnGeraet = (id: string, t: string, x: number, y: number, hervor = false): GraphKnoten => ({ id, x, y, text: t, form: "rechteck", ...(hervor ? { hervor: true } : {}) });
const VN_SKIZZE: Anzeige = {
  art: "graph",
  knoten: [
    vnGeraet("cpu", "CPU", 200, 40, true),
    vnGeraet("rw", "Rechenwerk", 90, 120),
    vnGeraet("sw", "Steuerwerk", 310, 120),
    vnGeraet("bus", "Bus", 200, 210),
    vnGeraet("sp", "Speicher", 70, 300),
    vnGeraet("ea", "Ein- und Ausgabe", 330, 300),
  ],
  kanten: [
    { von: "cpu", nach: "rw" },
    { von: "cpu", nach: "sw" },
    { von: "cpu", nach: "bus" },
    { von: "bus", nach: "sp" },
    { von: "bus", nach: "ea" },
  ],
};

/** S, Erarbeitung: Welche Komponente passt zur Beschreibung? */
export function codierVnErarbeitung(seed: number): AufgabeS {
  const z = zufall(seed);
  const gesucht = z.pick(KOMPONENTEN);
  const beschreibung = z.pick(gesucht.beschr);
  const andere = z.auswahl(KOMPONENTEN.filter((k) => k !== gesucht), 3);
  return {
    id: VN_ERARBEITUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_VN),
    titel: "Welche Komponente ist gemeint?",
    auftrag: "Der Von-Neumann-Rechner besteht aus mehreren Komponenten. Welche passt zu dieser Beschreibung?",
    info: {
      titel: "Der Von-Neumann-Rechner",
      absaetze: [
        "Die CPU (der Prozessor) besteht aus dem Rechenwerk, das rechnet und vergleicht, und dem Steuerwerk, das Befehle holt und den Ablauf steuert.",
        "Im Speicher liegen die Programme und die Daten. Über den Bus tauschen CPU, Speicher und Ein- und Ausgabe ihre Daten aus. Die Ein- und Ausgabe verbindet den Rechner mit Geräten wie Tastatur und Bildschirm.",
      ],
      anzeige: VN_SKIZZE,
    },
    tipps: [
      "Sieh dir die Skizze im Kasten an. Welche Komponenten gibt es, und wie hängen sie zusammen?",
      "Achte in der Beschreibung auf das wichtigste Verb. Was tut die gesuchte Komponente?",
      "Vergleiche das Verb mit der Aufgabe jeder Komponente im Kasten. Streiche die, deren Aufgabe nicht passt.",
    ],
    erklaerung: `${gesucht.name}: ${gesucht.kurz} Das passt zur Beschreibung.`,
    reiz: text(beschreibung),
    ...waehlen(z, [
      ok(gesucht.name),
      ...andere.map((k) => nein(k.name, `${k.name}: ${k.kurz} Die Beschreibung meint eine andere Komponente.`, "vn-komponente-verwechselt")),
    ]),
  };
}

/** Z: Komponenten ihren Aufgaben zuordnen */
export function codierVnZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const gewaehlt = z.auswahl(KOMPONENTEN, 4).map((k, i) => ({ name: k.name, text: z.pick(k.beschr), nr: i }));
  const rechts = z.mischen(gewaehlt.map((g) => ({ id: `r${g.nr}`, anzeige: text(g.text) })));
  return {
    id: VN_ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_VN),
    titel: "Wer macht was im Rechner?",
    auftrag: "Ordne jeder Komponente des Von-Neumann-Rechners ihre Aufgabe zu.",
    tipps: [
      "Lies zuerst alle Aufgaben. Welches Verb steht jeweils im Mittelpunkt?",
      gewaehlt.some((g) => g.name === "Rechenwerk") && gewaehlt.some((g) => g.name === "Steuerwerk")
        ? "Rechenwerk und Steuerwerk gehören beide zur CPU, haben aber verschiedene Aufgaben. Achte darauf, was jeweils getan wird."
        : "Lies jede Beschreibung bis zum Ende. Ein einzelnes Wort kann täuschen.",
      `Du ordnest ${gewaehlt.map((g) => g.name).join(", ")} zu. Beginne mit der Komponente, deren Aufgabe du sicher kennst, und streiche die Beschreibung ab.`,
    ],
    erklaerung: gewaehlt.map((g) => `${g.name}: ${g.text}`).join("\n"),
    links: gewaehlt.map((g) => ({ id: `l${g.nr}`, anzeige: text(g.name) })),
    rechts,
    loesung: Object.fromEntries(gewaehlt.map((g) => [`l${g.nr}`, `r${g.nr}`])),
    hinweis: "Welches Verb beschreibt, was die Komponente tut?",
  };
}

const RECHEN_BEFEHLE = [
  { befehl: "ADDIERE", zeichen: "+", rechne: (a: number, b: number) => a + b },
  { befehl: "SUBTRAHIERE", zeichen: "-", rechne: (a: number, b: number) => a - b },
  { befehl: "MULTIPLIZIERE", zeichen: "mal", rechne: (a: number, b: number) => a * b },
] as const;

/** O: Der Weg eines Befehls durch den Rechner */
export function codierVnBefehlszyklus(seed: number): AufgabeO {
  const z = zufall(seed);
  const r = z.pick(RECHEN_BEFEHLE);
  const b = z.int(2, 9);
  const a = r.befehl === "SUBTRAHIERE" ? z.int(b + 1, 20) : z.int(2, 9);
  const adresse = z.int(10, 99);
  const ergebnis = r.rechne(a, b);
  const schritte = [
    `Das Steuerwerk holt den Befehl „${r.befehl} ${adresse}“ über den Bus aus dem Speicher`,
    "Das Steuerwerk erkennt, was der Befehl bedeutet",
    `Die Zahl ${b} wird aus der Speicherzelle ${adresse} über den Bus geholt`,
    `Das Rechenwerk rechnet ${a} ${r.zeichen} ${b} und behält das Ergebnis ${ergebnis}`,
  ];
  const { karten, loesung } = kartenOrdnen(z, schritte);
  return {
    id: VN_BEFEHLSZYKLUS_ID,
    seed,
    format: "O",
    ...kopf(ORT_VN),
    titel: "Der Weg eines Befehls",
    auftrag: `Die CPU führt „${r.befehl} ${adresse}“ aus. In der Speicherzelle mit der Adresse ${adresse} steht ${b}, im Rechenwerk schon ${a}. Ordne die Schritte.`,
    tipps: [
      "Am Anfang liegt der Befehl noch im Speicher. Was muss zuerst passieren?",
      "Die CPU muss den Befehl erst verstehen, bevor das Rechenwerk etwas tun kann.",
      "Das Rechenwerk braucht beide Zahlen, bevor es rechnen kann.",
    ],
    erklaerung: schritte.map((t, i) => `${i + 1}. ${t}`).join("\n"),
    karten,
    loesung,
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Welcher Schritt braucht das Ergebnis des vorigen Schrittes?",
  };
}

/** S: Was läuft über welchen Bus? */
export function codierVnBus(seed: number): AufgabeS {
  const z = zufall(seed);
  const adresse = z.int(10, 99);
  const wert = z.int(100, 999);
  const bus = z.pick(["Adressbus", "Datenbus", "Steuerbus"] as const);
  const inhalt: Record<string, string> = {
    Adressbus: `Die Adresse ${adresse}`,
    Datenbus: `Der Wert ${wert}`,
    Steuerbus: "Das Signal „lesen“",
  };
  const kurz: Record<string, string> = {
    Adressbus: "Er überträgt, welche Speicherzelle gemeint ist.",
    Datenbus: "Er überträgt die Daten selbst.",
    Steuerbus: "Er überträgt Steuersignale wie lesen und schreiben.",
  };
  const andere = ["Adressbus", "Datenbus", "Steuerbus"].filter((name) => name !== bus);
  const verwechslung: Record<string, { text: string; hinweis: string }> = {
    Adressbus: { text: `Der Wert ${adresse}`, hinweis: `${adresse} ist die Adresse der Speicherzelle, nicht ihr Inhalt. Der Inhalt ist ${wert}.` },
    Datenbus: { text: `Die Adresse ${wert}`, hinweis: `${wert} ist der Wert, der in der Zelle steht. Die Adresse der Zelle ist ${adresse}.` },
    Steuerbus: { text: "Das Signal „schreiben“", hinweis: "Hier wird gelesen, nicht geschrieben. Das passende Signal ist „lesen“." },
  };
  return {
    id: VN_BUS_ID,
    seed,
    format: "S",
    ...kopf(ORT_VN),
    titel: `Was läuft über den ${bus}?`,
    auftrag: `Die CPU liest den Wert ${wert} aus der Speicherzelle mit der Adresse ${adresse}. Was wird dabei über den ${bus} übertragen?`,
    regel: {
      titel: "Die drei Busse",
      schritte: ["Der Adressbus überträgt, welche Speicherzelle gemeint ist.", "Der Datenbus überträgt die Daten selbst.", "Der Steuerbus überträgt Signale wie lesen und schreiben."],
    },
    tipps: [
      "Überlege, welche Aufgabe der genannte Bus hat. Lies dazu den Kasten mit den drei Bussen.",
      "Beim Lesen schickt die CPU erst die Adresse, dann kommt der Wert zurück. Dazu braucht es ein Signal.",
      "Wähle die Option, die zur Aufgabe genau dieses Busses passt, nicht zu den anderen beiden.",
    ],
    erklaerung: `${bus}: ${kurz[bus]}\nBeim Lesen überträgt der Adressbus die Adresse ${adresse}, der Datenbus den Wert ${wert} und der Steuerbus das Signal „lesen“.`,
    reiz: text(`Lesen an Adresse ${adresse}`),
    ...waehlen(z, [
      ok(inhalt[bus]),
      ...andere.map((name) => nein(inhalt[name], `${inhalt[name]} läuft über den ${name}. ${kurz[name]}`, "vn-bus-verwechselt")),
      nein(verwechslung[bus].text, verwechslung[bus].hinweis, "vn-bus-verwechselt"),
    ]),
  };
}

interface Bauteil {
  name: string;
  erwartet: readonly string[];
}
const EA = ["E/A", "EA", "Ein-/Ausgabe", "Ein- und Ausgabe", "Eingabe/Ausgabe", "Ein/Ausgabe", "Ein und Ausgabe", "Eingabe und Ausgabe", "Ein-Ausgabe", "Ein-/Ausgabewerk", "Ein- und Ausgabewerk"];
const EINGABE = [...EA, "Eingabe", "Eingabewerk"];
const AUSGABE = [...EA, "Ausgabe", "Ausgabewerk"];
const SPEICHER = ["Speicher", "Arbeitsspeicher", "Hauptspeicher", "Speicherwerk"];
const BAUTEILE: readonly Bauteil[] = [
  { name: "Tastatur", erwartet: EINGABE },
  { name: "Monitor", erwartet: AUSGABE },
  { name: "Maus", erwartet: EINGABE },
  { name: "Lautsprecher", erwartet: AUSGABE },
  { name: "Arbeitsspeicher (RAM)", erwartet: SPEICHER },
  { name: "Der Teil der CPU, der Zahlen addiert", erwartet: ["Rechenwerk", "ALU"] },
  { name: "Der Teil der CPU, der Befehle holt und den Ablauf steuert", erwartet: ["Steuerwerk", "Leitwerk"] },
  { name: "Die Leitungen zwischen CPU und Speicher", erwartet: ["Bus", "Bussystem"] },
  { name: "Der Speicher für die Programme und ihre Daten", erwartet: SPEICHER },
  { name: "Drucker", erwartet: AUSGABE },
];

/** K: Bauteile einer Komponente zuordnen */
export function codierVnGeraete(seed: number): AufgabeK {
  const z = zufall(seed);
  const gew = z.auswahl(BAUTEILE, 5);
  return {
    id: VN_GERAETE_ID,
    seed,
    format: "K",
    ...kopf(ORT_VN),
    titel: "Bauteile den Komponenten zuordnen",
    auftrag: "Zu welcher Komponente des Von-Neumann-Rechners gehört jedes Bauteil? Tippe den Namen in die weiße Zelle.",
    tipps: [
      "Die fünf Komponenten sind Rechenwerk, Steuerwerk, Speicher, Bus und Ein- und Ausgabe.",
      "Geräte, mit denen du etwas eingibst oder ausgibst, gehören zur Ein- und Ausgabe. Kurz geht auch E/A.",
      "Frage bei jedem Bauteil: Rechnet es, steuert es, speichert es, überträgt es oder verbindet es mit der Außenwelt?",
    ],
    erklaerung: gew.map((b) => `${b.name}: ${b.erwartet[0]}`).join("\n"),
    kopf: ["Bauteil", "Komponente"],
    zeilen: gew.map((b): KZelle[] => [b.name, { erwartet: b.erwartet, platzhalter: "Komponente" }]),
    hinweis: "Frage dich, was das Bauteil tut: rechnen, steuern, speichern, übertragen oder mit der Außenwelt verbinden.",
  };
}

const VN_WAHR: readonly string[] = [
  "Programme und Daten liegen im selben Speicher.",
  "Das Steuerwerk holt die Befehle und steuert den Ablauf.",
  "Das Rechenwerk führt Rechnungen und Vergleiche aus.",
  "Über den Bus tauschen die Komponenten Daten aus.",
  "Rechenwerk und Steuerwerk bilden zusammen die CPU.",
];
const VN_FALSCH: readonly { text: string; hinweis: string }[] = [
  { text: "Das Steuerwerk führt alle Rechnungen aus.", hinweis: "Gerechnet wird im Rechenwerk. Das Steuerwerk holt Befehle und steuert den Ablauf." },
  { text: "Der Bus speichert die Programme dauerhaft.", hinweis: "Der Bus überträgt nur. Programme und Daten liegen im Speicher." },
  { text: "Der Speicher führt die Befehle selbst aus.", hinweis: "Der Speicher enthält Befehle und Daten. Ausgeführt werden sie von der CPU." },
  { text: "Die Ein- und Ausgabe ist ein Teil der CPU.", hinweis: "Die CPU besteht aus Rechenwerk und Steuerwerk. Die Ein- und Ausgabe ist eine eigene Komponente." },
  { text: "Programme und Daten liegen in getrennten Speichern, die nie zusammen genutzt werden.", hinweis: "Beim Von-Neumann-Rechner teilen sich Programme und Daten einen gemeinsamen Speicher." },
];

/** S, mehrere richtig: Merkmale des Von-Neumann-Rechners */
export function codierVnAussagen(seed: number): AufgabeS {
  const z = zufall(seed);
  const anzahl = z.int(2, 3);
  const wahr = z.auswahl(VN_WAHR, anzahl);
  const falsch = z.auswahl(VN_FALSCH, 5 - anzahl);
  return {
    id: VN_AUSSAGEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_VN),
    titel: "Aussagen zum Von-Neumann-Rechner",
    auftrag: "Welche Aussagen über den Aufbau des Von-Neumann-Rechners stimmen? Wähle alle aus.",
    tipps: [
      "Prüfe jede Aussage einzeln. Welche Komponente wird genannt, und was tut sie?",
      "Das Rechenwerk rechnet, das Steuerwerk steuert, der Speicher speichert, der Bus überträgt.",
      "Beim Von-Neumann-Rechner liegen Programme und Daten im selben Speicher.",
    ],
    erklaerung: `Diese Aussagen stimmen:\n${wahr.join("\n")}`,
    reiz: text("Aussagen zum Rechneraufbau"),
    ohneBuehne: true,
    ...waehlen(z, [...wahr.map(ok), ...falsch.map((f) => nein(f.text, f.hinweis, "vn-aussage-falsch"))]),
  };
}

/** T: Speicherzugriffe eines kleinen Programms zählen */
export function codierVnSpeicherzugriffe(seed: number): AufgabeT {
  const z = zufall(seed);
  const MIT = ["LADE", "ADDIERE", "SUBTRAHIERE", "SPEICHERE"] as const;
  const n = z.int(5, 7);
  const zeilen: { text: string; mit: boolean }[] = [{ text: `LADE ${z.int(10, 99)}`, mit: true }];
  for (let i = 1; i < n - 1; i++) {
    if (z.next() < 0.7) zeilen.push({ text: `${z.pick(MIT)} ${z.int(10, 99)}`, mit: true });
    else zeilen.push({ text: "VERDOPPLE", mit: false });
  }
  zeilen.push({ text: "ENDE", mit: false });
  const mitAdresse = zeilen.filter((x) => x.mit).length;
  const antwort = zeilen.length + mitAdresse;
  return {
    id: VN_SPEICHERZUGRIFFE_ID,
    seed,
    format: "T",
    ...kopf(ORT_VN),
    titel: "Speicherzugriffe zählen",
    auftrag: "Die CPU führt dieses kleine Programm aus. Wie oft greift sie insgesamt auf den Speicher zu?",
    regel: {
      titel: "Wann die CPU auf den Speicher zugreift",
      schritte: [
        "Jeder Befehl wird einmal aus dem Speicher geholt: 1 Zugriff.",
        "LADE, ADDIERE, SUBTRAHIERE und SPEICHERE greifen zusätzlich auf die angegebene Adresse zu: 1 weiterer Zugriff.",
        "VERDOPPLE und ENDE rechnen nur in der CPU: kein weiterer Zugriff.",
      ],
    },
    tipps: [
      "Zähle zuerst, wie viele Befehle das Programm hat. Jeder wird aus dem Speicher geholt.",
      "Zähle dann die Befehle, die eine Adresse haben. Jeder davon braucht einen weiteren Zugriff.",
      "Addiere die beiden Zahlen. VERDOPPLE und ENDE haben keine Adresse und zählen nur beim Holen.",
    ],
    erklaerung: `Das Programm hat ${zeilen.length} Befehle, jeder wird einmal geholt. ${mitAdresse} Befehle greifen zusätzlich auf eine Adresse zu.\nZusammen:\n${zeilen.length} + ${mitAdresse} = ${antwort}`,
    reiz: [{ art: "code", sprache: "pseudocode", text: zeilen.map((x) => x.text).join("\n") }],
    eingabe: zahlEingabe("Zugriffe"),
    erwartet: [String(antwort)],
    hinweis: "Jeder Befehl wird einmal geholt. Befehle mit Adresse greifen noch ein zweites Mal zu.",
  };
}

// =====================================================================================================================
// Katalog

export const CODIER_1_NEU_EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag(ORT_LAUF, { id: LAUF_ERARBEITUNG_ID, format: "S", titel: "Text als Läufe schreiben", generator: codierLaufErarbeitung }),
  eintrag(ORT_LAUF, { id: LAUF_BAUSTEINE_ID, format: "O", titel: "Bausteine der Kodierung", generator: codierLaufBausteine }),
  eintrag(ORT_LAUF, { id: LAUF_KODIEREN_ID, format: "T", titel: "Text kodieren", generator: codierLaufKodieren }),
  eintrag(ORT_LAUF, { id: LAUF_DEKODIEREN_ID, format: "T", titel: "Code dekodieren", generator: codierLaufDekodieren }),
  eintrag(ORT_LAUF, { id: LAUF_PIXELZEILEN_ID, format: "K", titel: "Pixelzeilen kodieren", generator: codierLaufPixelzeilen }),
  eintrag(ORT_LAUF, { id: LAUF_ERSPARNIS_ID, format: "T", titel: "Wie viel spart die Kodierung?", generator: codierLaufErsparnis }),
  eintrag(ORT_LAUF, { id: LAUF_LOHNT_ID, format: "S", titel: "Wann lohnt sich die Lauflänge nicht?", generator: codierLaufLohnt }),

  eintrag(ORT_HUFF, { id: HUFF_ERARBEITUNG_ID, format: "S", titel: "Häufig heißt kurz", generator: codierHuffErarbeitung }),
  eintrag(ORT_HUFF, { id: HUFF_HAEUFIGKEIT_ID, format: "K", titel: "Häufigkeiten zählen", generator: codierHuffHaeufigkeit }),
  eintrag(ORT_HUFF, { id: HUFF_BAUM_BAUEN_ID, format: "O", titel: "Den Huffman-Baum bauen", generator: codierHuffBaumBauen }),
  eintrag(ORT_HUFF, { id: HUFF_CODES_ABLESEN_ID, format: "K", titel: "Codes im Baum ablesen", generator: codierHuffCodesAblesen }),
  eintrag(ORT_HUFF, { id: HUFF_TABELLE_NUTZEN_ID, format: "T", titel: "Mit der Codetabelle arbeiten", generator: codierHuffTabelleNutzen }),
  eintrag(ORT_HUFF, { id: HUFF_PRAEFIX_ID, format: "S", titel: "Welcher Code ist eindeutig lesbar?", generator: codierHuffPraefix }),
  eintrag(ORT_HUFF, { id: HUFF_ERSPARNIS_ID, format: "T", titel: "Wie viele Bits spart Huffman?", generator: codierHuffErsparnis }),

  eintrag(ORT_EAN, { id: EAN_ERARBEITUNG_ID, format: "S", titel: "Wofür ist die letzte Ziffer?", generator: codierEanErarbeitung }),
  eintrag(ORT_EAN, { id: EAN_TABELLE_ID, format: "K", titel: "Prüfziffer Schritt für Schritt", generator: codierEan8Tabelle }),
  eintrag(ORT_EAN, { id: EAN_BERECHNEN_ID, format: "T", titel: "Prüfziffer der EAN-8", generator: codierEan8Berechnen }),
  eintrag(ORT_EAN, { id: EAN_LESEFEHLER_ID, format: "S", titel: "Lesefehler finden", generator: codierEan8Lesefehler }),
  eintrag(ORT_EAN, { id: EAN_KENNNUMMER_ID, format: "T", titel: "Prüfziffer von Kennnummern", generator: codierKennnummerPruefziffer }),
  eintrag(ORT_EAN, { id: EAN_MUSTER_ID, format: "T", titel: "Striche als Ziffern lesen", generator: codierEan8Muster }),
  // Ergänzung P06 (codier-1-ean8.ts): Striche als Bild, ganzer Strichcode, unbemerkte Tippfehler
  eintrag(ORT_EAN, { id: EAN_BLOCK_ID, format: "S", titel: "Strichcode-Block lesen und schreiben", generator: codierEan8Block }),
  eintrag(ORT_EAN, { id: EAN_DEKODIEREN_ID, format: "T", titel: "Einen EAN-8-Strichcode dekodieren", generator: codierEan8Dekodieren }),
  eintrag(ORT_EAN, { id: EAN_TIPPFEHLER_ID, format: "S", titel: "Welcher Tippfehler fällt nicht auf?", generator: codierEan8Tippfehler }),
  eintrag(ORT_EAN, { id: CODE_ZUORDNEN_ID, format: "Z", titel: "Strichcode, QR-Code und Prüfziffer", generator: codierCodeZuordnen }),

  eintrag(ORT_HAM, { id: HAM_PRUEFGRUPPEN_ID, format: "S", titel: "Wen prüft ein Paritätsbit?", generator: codierHamPruefgruppen }),
  eintrag(ORT_HAM, { id: HAM_TABELLE_ID, format: "K", titel: "Paritätsbits berechnen", generator: codierHamParitaetTabelle }),
  eintrag(ORT_HAM, { id: HAM_BYTE_ID, format: "T", titel: "Ein Byte mit Hamming kodieren", generator: codierHamByteKodieren }),
  eintrag(ORT_HAM, { id: HAM_FEHLERSTELLE_ID, format: "T", titel: "Die Fehlerstelle finden", generator: codierHamFehlerstelle }),
  eintrag(ORT_HAM, { id: HAM_KORRIGIEREN_ID, format: "T", titel: "Fehler korrigieren", generator: codierHamKorrigieren }),
  eintrag(ORT_HAM, { id: HAM_SCHRITTE_ID, format: "O", titel: "Schritte beim Korrigieren", generator: codierHamSchritte }),
  eintrag(ORT_HAM, { id: HAM_AUSSAGEN_ID, format: "S", titel: "Erkennen oder korrigieren?", generator: codierHamAussagen }),

  eintrag(ORT_VN, { id: VN_ERARBEITUNG_ID, format: "S", titel: "Welche Komponente ist gemeint?", generator: codierVnErarbeitung }),
  eintrag(ORT_VN, { id: VN_ZUORDNEN_ID, format: "Z", titel: "Wer macht was im Rechner?", generator: codierVnZuordnen }),
  eintrag(ORT_VN, { id: VN_BEFEHLSZYKLUS_ID, format: "O", titel: "Der Weg eines Befehls", generator: codierVnBefehlszyklus }),
  eintrag(ORT_VN, { id: VN_BUS_ID, format: "S", titel: "Was läuft über welchen Bus?", generator: codierVnBus }),
  eintrag(ORT_VN, { id: VN_GERAETE_ID, format: "K", titel: "Bauteile den Komponenten zuordnen", generator: codierVnGeraete }),
  eintrag(ORT_VN, { id: VN_AUSSAGEN_ID, format: "S", titel: "Aussagen zum Von-Neumann-Rechner", generator: codierVnAussagen }),
  eintrag(ORT_VN, { id: VN_SPEICHERZUGRIFFE_ID, format: "T", titel: "Speicherzugriffe zählen", generator: codierVnSpeicherzugriffe }),
];
