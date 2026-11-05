/**
 * Welle 2, Morse-Sätze: eine Nachricht aus mehreren Wörtern decodieren (zc2-morse-satz-lesen, T) und mit Punkt- und
 * Strichtaste funken (zc1-morse-satz-funken, E, Baustein Mehrzeichen-Einstellen).
 *
 * Die Wortgrenze ist die große Lücke. Sie wird als „/“ geschrieben (so zeigt sie MorseAnzeige als Lücke).
 * Beim Funken ist das Leerzeichen des Spruchs ein eigenes Zeichen der Zeichenleiste (Ziel „/“): Das Kind setzt die
 * Wortgrenze selbst, geprüft wird sie wie jedes andere Zeichen (mehrzeichen.ts).
 */
import type { AufgabeE, AufgabeT } from "./aufgaben";
import { MORSE } from "./codes";
import type { Katalogeintrag } from "./katalog";
import { zufall } from "./zufall";

/** Kurze Sprüche aus zwei Wörtern, zusammen höchstens 8 Buchstaben (fürs Funken: höchstens 9 Zeichen in der Leiste). */
export const SPRUECHE_KURZ: readonly string[] = [
  "BIN HIER", "ALLES GUT", "TOR AUF", "TOR ZU", "LICHT AN", "LICHT AUS", "KOMM HER", "GEH WEG", "BLEIB DA", "HALT STOP",
  "ES REGNET", "HIER OBEN", "ICH WARTE", "RUF MICH", "GUTEN TAG", "BIS BALD", "SEHR GUT", "KOMM MIT", "HILF MIR", "ICH SEHE",
  "WIR ESSEN", "ICH KOMME",
];
/** Zwei Wörter, bis 10 Buchstaben */
export const SPRUECHE_LANG: readonly string[] = [
  "ALLES KLAR", "GUTE NACHT", "DANKE SEHR", "NICHT HIER", "WASSER HER", "HILFE HIER", "WARTE HIER", "BIS MORGEN", "BITTE KOMM",
];
/** Drei Wörter, bis 10 Buchstaben */
export const SPRUECHE_DREI: readonly string[] = [
  "ICH BIN DA", "WIR SIND DA", "BOOT AN LAND", "WO BIST DU", "ES IST GUT", "DU BIST DRAN", "WAS IST DAS", "JA ICH KOMME", "ER IST DA", "SIE IST DA",
];

/** Alle Sprüche, aus denen Aufgaben entstehen (für Tests). */
export const FUNKSPRUECHE: readonly string[] = [...new Set([...SPRUECHE_KURZ, ...SPRUECHE_LANG, ...SPRUECHE_DREI])];

/** Der Platzhalter im Eingabefeld ist nie ein Spruch der Aufgaben. */
export const SATZ_PLATZHALTER = "z. B. WIR KOMMEN";

const ZAHLWORT: Readonly<Record<number, string>> = { 2: "zwei", 3: "drei" };

/** Die Morsefolge eines Spruchs: Buchstaben durch Leerzeichen, Wörter durch „ / “. */
export function satzCode(spruch: string): string {
  return spruch
    .split(" ")
    .map((w) => [...w].map((b) => MORSE[b]).join(" "))
    .join(" / ");
}

/** „B ist lang, kurz, kurz, kurz.“ (für den dritten Tipp beim Funken) */
function reihe(buchstabe: string): string {
  const teile = [...MORSE[buchstabe]].map((z) => (z === "." ? "kurz" : "lang"));
  return `${buchstabe} ist ${teile.join(", ")}.`;
}

const LESEN_RAHMEN: readonly ((n: string) => string)[] = [
  (n) => `Nutrotto hört im Funk eine Nachricht aus ${n} Wörtern.`,
  (n) => `Vom Nachbarberg kommt eine Funknachricht mit ${n} Wörtern.`,
  (n) => `Im Funkgerät knackt es, und eine Nachricht aus ${n} Wörtern kommt an.`,
];

/** ZC2 · T: Eine Nachricht mit Wortgrenzen decodieren (zwei oder drei Wörter, bis 10 Buchstaben). */
export function zc2MorseSatzLesen(seed: number): AufgabeT {
  const z = zufall(seed);
  const art = z.int(0, 7);
  const spruch = z.pick(art <= 3 ? SPRUECHE_KURZ : art <= 5 ? SPRUECHE_LANG : SPRUECHE_DREI);
  const woerter = spruch.split(" ");
  const gruppen = woerter.map((w) => [...w].map((b) => MORSE[b]).join(" "));
  return {
    id: "zc2-morse-satz-lesen",
    seed,
    format: "T",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Die Nachricht vom Berg",
    auftrag: `${z.pick(LESEN_RAHMEN)(ZAHLWORT[woerter.length])} Die große Lücke zeigt, wo ein Wort endet. Was steht in der Nachricht?`,
    tipps: [
      "Lies zuerst Wort für Wort. Die große Lücke trennt die Wörter.",
      "Decodiere das erste Wort Buchstabe für Buchstabe und schreibe es auf. Dann kommt das zweite Wort.",
      woerter.length === 2
        ? `Das erste Wort hat ${woerter[0].length} Buchstaben, das zweite ${woerter[1].length}.`
        : `Das erste Wort hat ${woerter[0].length} Buchstaben.`,
    ],
    erklaerung: "Die kleine Lücke trennt Buchstaben, die große Lücke trennt Wörter.",
    reiz: [{ art: "morse", code: gruppen.join(" / ") }],
    eingabe: { label: "Nachricht", platzhalter: SATZ_PLATZHALTER, art: "text" },
    erwartet: [spruch],
    tafel: "morse",
    tafelOffen: true,
  };
}

const FUNK_RAHMEN: readonly ((s: string) => string)[] = [
  (s) => `Nutrotto soll dem Freund auf dem Nachbarberg „${s}“ funken.`,
  (s) => `Vom Gipfel aus funkt Nutrotto den Spruch „${s}“ ins Tal.`,
  (s) => `Nutrotto sendet dem Leuchtturm den Funkspruch „${s}“.`,
];

/** ZC1 · E: Einen Spruch aus zwei Wörtern funken. Die Wortgrenze ist ein eigenes Zeichen der Leiste. */
export function zc1MorseSatzFunken(seed: number): AufgabeE {
  const z = zufall(seed);
  const spruch = z.pick(SPRUECHE_KURZ);
  const zeichen = [...spruch];
  const ziele = zeichen.map((b) => (b === " " ? "/" : MORSE[b]));
  return {
    id: "zc1-morse-satz-funken",
    seed,
    format: "E",
    station: "Zeichencodes",
    kompetenz: "ZC1",
    titel: "Ein Funkspruch",
    auftrag: `${z.pick(FUNK_RAHMEN)(spruch)} Tippe die Zeichen ein.`,
    regel: { titel: "So geht es:", schritte: ["Tippe für jeden Buchstaben seine Punkte und Striche.", "Beim Zeichen ␣ setzt du die Wortgrenze, die große Lücke."] },
    tipps: [
      "Suche jeden Buchstaben in der Morse-Tafel. Mit den Zeichen-Knöpfen kannst du auch zurückgehen.",
      "Beim Zeichen ␣ drückst du „Wortgrenze“. Das ist die große Lücke zwischen zwei Wörtern. Mit ⌫ löschst du das letzte Zeichen.",
      reihe(zeichen[0]),
    ],
    erklaerung: "Die kleine Lücke trennt Buchstaben, die große trennt Wörter. Die große Lücke schreibst du als Wortgrenze.",
    geraet: "morse",
    wort: spruch,
    zielCodes: ziele,
    tafel: "morse",
    tafelOffen: true,
  };
}

export const MORSE_SATZ_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "zc2-morse-satz-lesen", format: "T", kompetenz: "ZC2", station: "Zeichencodes", titel: "Die Nachricht vom Berg", generator: zc2MorseSatzLesen, reihenfolge: 5.1 },
  { id: "zc1-morse-satz-funken", format: "E", kompetenz: "ZC1", station: "Zeichencodes", titel: "Ein Funkspruch", generator: zc1MorseSatzFunken, reihenfolge: 5.5 },
];
