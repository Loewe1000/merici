/**
 * Hexadezimal-Übungen aus Welle 3 (P2):
 * - hx1-byte-schalter (E): Ein Byte in zwei Viererblöcken so einstellen, dass ein vorgegebenes Hex-Byte entsteht.
 *   Datenmodell wie die Schalterreihe (`ziel`, `stellen` 8), dazu `anzeige: "viererbloecke"`: Die Oberfläche zeigt dann
 *   `HexBloecke` statt der Schalterreihe. `zielBits` bleibt ungesetzt (es würde das Ziel verraten).
 * - hx3-rechenfehler (F, art „sequenz“): Die Rechnung Hex nach dezimal in vier Schritten (Ziffernwert, links, rechts,
 *   Summe), genau ein Schritt ist falsch, die folgenden rechnen mit dem Gezeigten weiter.
 * Kein ASCII. Die Rückmeldungen stehen in hexRechenHilfe.ts.
 */
import type { AufgabeE, AufgabeF } from "./aufgaben";
import type { Katalogeintrag } from "./katalog";
import { zufall, type Zufall } from "./zufall";
import { ZIFFERN, zuBasis } from "./zahlen";

/** Seed je Übung mischen: Sonst ziehen alle Hex-Übungen bei gleichem Seed dieselbe Zahl. */
const seedFuer = (seed: number, id: string): number => {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (seed ^ h) >>> 0;
};

/** Ein Hex-Byte (17 bis 254) aus zwei Ziffernwerten; in 75 % mindestens eine Buchstabenziffer. */
function byteFuerSchalter(z: Zufall): number {
  for (;;) {
    const mitBuchstabe = z.next() < 0.75;
    let l: number;
    let r: number;
    if (mitBuchstabe) {
      // der Buchstabe steht links, rechts oder auf beiden Seiten
      const k = z.next();
      l = k < 0.4 ? z.int(10, 15) : k < 0.8 ? z.int(0, 9) : z.int(10, 15);
      r = k < 0.4 ? z.int(0, 15) : z.int(10, 15);
    } else {
      l = z.int(0, 9);
      r = z.int(0, 9);
    }
    const wert = l * 16 + r;
    if (wert >= 17 && wert <= 254) return wert;
  }
}

/** HX1 · E: Das Hex-Byte mit zwei Viererblöcken einstellen. */
function hx1ByteSchalter(seed: number): AufgabeE {
  const z = zufall(seedFuer(seed, "hx1-byte-schalter"));
  const wert = byteFuerSchalter(z);
  const hex = zuBasis(wert, 16, 2);
  const [l, r] = [wert >> 4, wert & 15];
  // Tipp 2 nennt den Wert einer Ziffer (die Buchstabenziffer, sonst die rechte), nie eine Bitfolge
  const tippWert = l > 9 ? l : r > 9 ? r : r === 0 ? l : r;
  const tippZeichen = ZIFFERN[tippWert];
  return {
    id: "hx1-byte-schalter",
    seed,
    format: "E",
    station: "Hexpult",
    kompetenz: "HX1",
    titel: "Das Byte mit Viererblöcken einstellen",
    auftrag: `Nutrotto soll das Hex-Byte ${hex} speichern. Stelle in den beiden Blöcken die Bits so ein, dass ${hex} herauskommt. Tippe ein Bit an, um es umzuschalten.`,
    tipps: [
      `Jede Ziffer ist ein eigener Viererblock. ${hex[0]} gehört in den linken, ${hex[1]} in den rechten.`,
      `Die Ziffer ${tippZeichen} hat den Wert ${tippWert}. Schalte Bits mit den Stellenwerten 8, 4, 2 und 1 so, dass sie zusammen ${tippWert} ergeben.`,
      "Unter den Blöcken siehst du jetzt, welche Hex-Ziffer deine Bits ergeben.",
    ],
    erklaerung: "In jedem Viererblock gelten die Stellenwerte 8, 4, 2 und 1. Der rechte Block fängt also wieder bei 8 an.",
    geraet: "schalter",
    anzeige: "viererbloecke",
    stellen: 8,
    ziel: wert,
    zielText: hex,
    start: new Array(8).fill(0),
    tafel: "hex",
  };
}

type Art = "ziffernwert-falsch" | "gewicht-falsch" | "malrechnung-falsch" | "summe-falsch" | "quersumme";
const ARTEN: readonly Art[] = ["ziffernwert-falsch", "gewicht-falsch", "malrechnung-falsch", "summe-falsch", "quersumme"];

/** Die vier Schritte der Rechnung. Beschriftung über jedem Schritt. */
export const RECHENFEHLER_OBEN = ["Ziffer", "links", "rechts", "Summe"] as const;

/**
 * Die Schritte „Ziffernwert“, „links“, „rechts“, „Summe“ für ein Byte mit genau einer Buchstabenziffer.
 * `buchstabeLinks`: Die Buchstabenziffer steht links (sonst rechts). Die Werte können von den echten abweichen,
 * dann rechnen die Folgeschritte mit dem Gezeigten weiter.
 */
function schritte(p: { buchstabe: string; wertGezeigt: number; zahlZiffer: number; buchstabeLinks: boolean; links16?: boolean; rechts1?: boolean; produktLinks?: number; summe?: number; quersumme?: boolean }): string[] {
  const links = p.buchstabeLinks ? p.wertGezeigt : p.zahlZiffer;
  const rechts = p.buchstabeLinks ? p.zahlZiffer : p.wertGezeigt;
  const gewichtLinks = p.links16 === false ? 1 : 16;
  const gewichtRechts = p.rechts1 === false ? 16 : 1;
  const beitragLinks = p.produktLinks ?? links * gewichtLinks;
  const beitragRechts = rechts * gewichtRechts;
  const s0 = `${p.buchstabe} ist ${p.wertGezeigt}`;
  const s1 = `${links} · ${gewichtLinks} = ${beitragLinks}`;
  const s2 = `${rechts} · ${gewichtRechts} = ${beitragRechts}`;
  const s3 = p.quersumme ? `${links} + ${rechts} = ${links + rechts}` : `${beitragLinks} + ${beitragRechts} = ${p.summe ?? beitragLinks + beitragRechts}`;
  return [s0, s1, s2, s3];
}

/** HX3 · F: In der Rechnung Hex nach dezimal steckt genau ein falscher Schritt. */
function hx3Rechenfehler(seed: number): AufgabeF {
  const z = zufall(seedFuer(seed, "hx3-rechenfehler"));
  const art = ARTEN[z.int(0, ARTEN.length - 1)];
  // Genau eine Buchstabenziffer, die andere ist eine Ziffer 1 bis 9: Die Ziffern sind nie gleich, kein Palindrom
  const buchstabeLinks = z.next() < 0.5;
  const wert = z.int(10, 15);
  const zahlZiffer = z.int(1, 9);
  const buchstabe = ZIFFERN[wert];
  const links = buchstabeLinks ? wert : zahlZiffer;
  const rechts = buchstabeLinks ? zahlZiffer : wert;
  const byte = links * 16 + rechts;
  const hex = zuBasis(byte, 16, 2);
  const grund = { buchstabe, wertGezeigt: wert, zahlZiffer, buchstabeLinks };
  const richtig = schritte(grund);
  let tokens: string[];
  let fehlerIndex: number;
  let satz: string;
  switch (art) {
    case "ziffernwert-falsch": {
      // um eins daneben oder die Stelle im Alphabet (A = 1)
      const alphabet = buchstabe.charCodeAt(0) - 64;
      const falsch = z.pick([wert - 1, wert + 1, alphabet].filter((w) => w !== wert && w >= 0));
      tokens = schritte({ ...grund, wertGezeigt: falsch });
      fehlerIndex = 0;
      satz = `${buchstabe} hat den Wert ${wert}, nicht ${falsch}. Die Schritte danach rechnen mit der falschen ${falsch} weiter, deshalb stimmen sie in sich.`;
      break;
    }
    case "gewicht-falsch": {
      // die linke Ziffer nur mal 1 oder die rechte mal 16
      const linksFalsch = z.next() < 0.5;
      tokens = schritte(linksFalsch ? { ...grund, links16: false } : { ...grund, rechts1: false });
      fehlerIndex = linksFalsch ? 1 : 2;
      satz = linksFalsch
        ? `Die linke Ziffer steht an der 16er-Stelle. Sie wird mit 16 multipliziert, nicht mit 1.`
        : `Die rechte Ziffer steht an der 1er-Stelle. Sie wird mit 1 multipliziert, nicht mit 16.`;
      break;
    }
    case "malrechnung-falsch": {
      const echt = links * 16;
      const kandidaten = [echt + 10, echt - 10, echt + 20, echt - 20, links * 10 + 6, echt + 6, echt - 6].filter((p, i, alle) => p > 0 && p !== echt && alle.indexOf(p) === i);
      const falsch = z.pick(kandidaten);
      tokens = schritte({ ...grund, produktLinks: falsch });
      fehlerIndex = 1;
      satz = `${links} · 16 ist ${echt}, nicht ${falsch}. Der Schritt danach rechnet mit der falschen ${falsch} weiter, deshalb stimmt er in sich.`;
      break;
    }
    case "summe-falsch": {
      const echt = links * 16 + rechts;
      const falsch = z.pick([echt + 10, echt - 10, echt + 20, echt - 20, echt + 1, echt - 1].filter((p) => p > 0 && p !== echt));
      tokens = schritte({ ...grund, summe: falsch });
      fehlerIndex = 3;
      satz = `${links * 16} + ${rechts} ist ${echt}, nicht ${falsch}.`;
      break;
    }
    default: {
      tokens = schritte({ ...grund, quersumme: true });
      fehlerIndex = 3;
      satz = `Die Summe addiert die Beiträge ${links * 16} und ${rechts}, nicht die Ziffernwerte ${links} und ${rechts}.`;
    }
  }
  return {
    id: "hx3-rechenfehler",
    seed,
    format: "F",
    art: "sequenz",
    station: "Hexpult",
    kompetenz: "HX3",
    titel: "Wo steckt der Rechenfehler?",
    auftrag: `Nutrotto hat das Hex-Byte ${hex} in eine Zahl umgerechnet und sich einmal vertan. Welcher Schritt ist falsch?`,
    regel: { titel: "So suchst du den Fehler:", schritte: ["Genau ein Schritt ist falsch.", "Jeder Schritt rechnet mit dem weiter, was in den Schritten davor steht."] },
    tipps: [
      "Prüfe jeden Schritt für sich. Die Schritte rechnen mit dem weiter, was davor steht.",
      "Schau in der Tafel nach, ob der Wert der Ziffer stimmt. Rechne dann die Malaufgaben nach.",
      "Die linke Ziffer steht an der 16er-Stelle, die rechte an der 1er-Stelle. Die Summe addiert die beiden Beiträge.",
    ],
    erklaerung: satz,
    zahl: byte,
    basis: 16,
    tokens,
    richtig,
    fehlerIndex,
    fehlerCode: art,
    reiz: { art: "text", text: hex },
    oben: [...RECHENFEHLER_OBEN],
    tafel: "hex",
  };
}

export const HEX2_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "hx1-byte-schalter", format: "E", kompetenz: "HX1", station: "Hexpult", titel: "Das Byte mit Viererblöcken einstellen", generator: hx1ByteSchalter, reihenfolge: 1.5 },
  { id: "hx3-rechenfehler", format: "F", kompetenz: "HX3", station: "Hexpult", titel: "Wo steckt der Rechenfehler?", generator: hx3Rechenfehler },
];
