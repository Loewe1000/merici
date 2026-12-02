/**
 * Generatoren für CK3 „ASCII mit Hex“ (Plan Weitere Kodierungen, Posten P04): Die ASCII-Tabelle in Hex statt dezimal.
 * - ck3-hex-wort-lesen (T): Hex-Bytes mit der Tafel in ein Wort oder zwei Wörter dekodieren.
 * - ck3-hex-satzzeichen-waehlen (S): Leerzeichen (20) und Satzzeichen (21, 2C, 2E, 3F) in einer Nachricht finden.
 * - ck3-hex-gross-klein (T, Hex-Antwort): Der kleine Buchstabe liegt 20 hex (32 dezimal) hinter dem großen.
 * - ck3-hexdump-lesen (S): Einen Hex-Dump lesen, Bytes zählen (5 Buchstaben sind 6 Bytes, denn 0A steht am Ende).
 * - ck3-hex-text-schreiben (T, Hex-Antwort): Text in Hex-Bytes kodieren, mit 20 und 0A.
 * Alles ist Kodierung, die Tafel ist öffentlich: Jeder kann sie lesen, es ist kein Schlüssel nötig. Nur ASCII 0x20 bis 0x7E und
 * der Zeilenumbruch 0A (LF), keine Umlaute. Die Rückmeldung der Eintippübungen steht in asciiHexHilfe.ts, die der Auswahlübungen
 * an den Optionen. Die Tafel dazu heißt `asciiHex` (tafeln.ts).
 */
import type { AufgabeS, AufgabeT } from "./aufgaben";
import { bytesVon, hexByte, ZEILENUMBRUCH } from "./asciiHexHilfe";
import type { Katalogeintrag } from "./katalog";
import { CODE_WOERTER } from "./weitereGeneratoren";
import { zufall, type Zufall } from "./zufall";

/** Seed je Übung mischen: Sonst ziehen alle Hex-Übungen bei gleichem Seed dasselbe Wort. */
const seedFuer = (seed: number, id: string): number => {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (seed ^ h) >>> 0;
};

const ersterGross = (w: string): string => w[0] + w.slice(1).toLowerCase();
/** Die bekannten Wörter in der Schreibweise „Hund“ (nur A bis Z, ohne Umlaute und Namen) */
const NOMEN: readonly string[] = CODE_WOERTER.filter((w) => w !== "FUSS").map(ersterGross); // „Fuss“ wäre falsch geschrieben (ß gibt es in ASCII nicht)
const NOMEN_KURZ: readonly string[] = NOMEN.filter((w) => w.length <= 4);
const NOMEN_LANG: readonly string[] = NOMEN.filter((w) => w.length >= 4);

/** Feste Sätze für die Satzzeichen (ohne Umlaute, ß und Namen) */
const SAETZE: readonly string[] = [
  "Hallo Welt!", "Guten Tag!", "Gute Nacht!", "Gut gemacht!", "Super Idee!", "Achtung Stufe!", "Alles klar?",
  "Wer ist da?", "Was ist das?", "Wo ist Oma?", "Wo ist Opa?", "Wie bitte?", "Es ist kalt.", "Wir sind da.",
];

/** Zwei verschiedene Wörter aus der Liste */
const zweiWoerter = (z: Zufall, liste: readonly string[]): [string, string] => {
  const [a, b] = z.auswahl(liste, 2);
  return [a, b];
};

const bytesZeile = (text: string): string => `Bytes: ${bytesVon(text).join(" ")}`;

const tafelHex = { tafel: "asciiHex", tafelOffen: true } as const;

/** CK3 · T: Hex-Bytes mit der Tafel in ein Wort oder zwei Wörter dekodieren (Leerzeichen 20). */
export function ck3HexWortLesen(seed: number): AufgabeT {
  const id = "ck3-hex-wort-lesen";
  const z = zufall(seedFuer(seed, id));
  const zwei = z.next() >= 0.6;
  const text = zwei ? zweiWoerter(z, NOMEN_KURZ).join(" ") : z.pick(NOMEN);
  const bytes = bytesVon(text);
  const n = bytes.length;
  return {
    id,
    seed,
    format: "T",
    station: "Codeknacker",
    kompetenz: "CK3",
    titel: "Hex-Bytes mit der Tafel lesen",
    auftrag: `Nutrotto hat dir Hex-Bytes geschickt. Lies sie mit der Tafel und tippe ${zwei ? "beide Wörter" : "das Wort"}.`,
    regel: {
      titel: "So liest du die Bytes:",
      schritte: [
        "Jedes Byte besteht aus zwei Hex-Ziffern und steht für ein Zeichen.",
        "Suche das Byte in der Tafel. Über dem Byte steht das Zeichen.",
        ...(zwei ? ["20 ist das Leerzeichen. Tippe es zwischen den Wörtern ein."] : []),
      ],
    },
    tipps: [
      "Suche jedes Byte in der Tafel. Über dem Byte steht das Zeichen.",
      `Das erste Byte ist ${bytes[0]}. Die linke Ziffer sagt, wo du suchst: 4 und 5 sind große Buchstaben, 6 und 7 kleine.`,
      zwei ? `Es sind ${n} Bytes, also ${n} Zeichen. 20 ist das Leerzeichen und zählt mit.` : `Es sind ${n} Bytes, also hat die Nachricht ${n} Zeichen.`,
    ],
    erklaerung:
      "Jedes Zeichen hat genau ein Byte, in Hex mit zwei Ziffern geschrieben: 48 ist das große H, 61 das kleine a. Jeder kann die Tafel lesen, es ist kein Schlüssel nötig.",
    reiz: [{ art: "text", text: bytesZeile(text) }],
    eingabe: { label: zwei ? "Die Wörter" : "Das Wort", platzhalter: "", art: "text" },
    erwartet: [text],
    ...tafelHex,
    hinweis: "Suche jedes Byte in der Hex-Tafel.",
  };
}

/** Vier Optionen aus der richtigen Nachricht und drei Ablenkern mit eigener Rückmeldung; Ids o0 bis o3 nach dem Mischen */
function optionenAus(z: Zufall, richtig: string, falsche: readonly { text: string; fehlercode: string; hinweis: string }[]): { optionen: AufgabeS["optionen"]; richtigId: string } {
  const alle = z.mischen([{ text: richtig, fehlercode: "", hinweis: "" }, ...falsche]);
  const optionen = alle.map((o, i) => ({
    id: `o${i}`,
    anzeige: { art: "text" as const, text: o.text },
    text: o.text,
    ...(o.text !== richtig ? { fehlercode: o.fehlercode, hinweis: o.hinweis } : {}),
  }));
  return { optionen, richtigId: optionen.find((o) => o.text === richtig)!.id };
}

/** CK3 · S: Aus Bytes eine Nachricht mit Leerzeichen und Satzzeichen lesen; die Ablenker lassen etwas weg oder verwechseln ein Zeichen. */
export function ck3HexSatzzeichenWaehlen(seed: number): AufgabeS {
  const id = "ck3-hex-satzzeichen-waehlen";
  const z = zufall(seedFuer(seed, id));
  const r = z.next();
  let richtig: string;
  let verwechselt: string;
  let ohneLeer: string;
  let ohneZeichen: string;
  if (r < 0.3) {
    // „Hund und Maus.“
    const [a, b] = zweiWoerter(z, NOMEN_KURZ);
    richtig = `${a} und ${b}.`;
    verwechselt = `${a} und ${b}!`;
    ohneLeer = `${a}und${b}.`;
    ohneZeichen = `${a} und ${b}`;
  } else if (r < 0.6) {
    // „Hut, Bus, Zug“
    const [a, b, c] = z.auswahl(NOMEN_KURZ, 3);
    richtig = `${a}, ${b}, ${c}`;
    verwechselt = z.next() < 0.5 ? `${a}. ${b}, ${c}` : `${a}, ${b}. ${c}`;
    ohneLeer = `${a},${b},${c}`;
    ohneZeichen = `${a} ${b} ${c}`;
  } else {
    // ein fester Satz: Das Endzeichen wechselt zwischen !, ? und .
    richtig = z.pick(SAETZE);
    const ende = richtig[richtig.length - 1];
    const stamm = richtig.slice(0, -1);
    verwechselt = stamm + z.pick([...".!?"].filter((c) => c !== ende));
    ohneLeer = richtig.replace(/ /g, "");
    ohneZeichen = stamm;
  }
  const { optionen, richtigId } = optionenAus(z, richtig, [
    {
      text: verwechselt,
      fehlercode: "satzzeichen-verwechselt",
      hinweis: "Ein Satzzeichen stimmt nicht. Suche das Byte noch einmal in der ersten Tabelle der Tafel.",
    },
    { text: ohneLeer, fehlercode: "ascii-leerzeichen-vergessen", hinweis: "In den Bytes steht 20. Das ist ein Leerzeichen und gehört zur Nachricht." },
    { text: ohneZeichen, fehlercode: "satzzeichen-vergessen", hinweis: "Es gibt Bytes, die kein Buchstabe sind. Sieh dir jedes Byte in der Tafel an." },
  ]);
  const bytes = bytesVon(richtig);
  // Das letzte Byte, das kein Buchstabe ist (Punkt, Ausrufezeichen, Fragezeichen oder Komma): Es steht in der ersten Tabelle der Tafel
  let letztes = bytes.length - 1;
  while (letztes > 0 && /^[A-Za-z]$/.test(richtig[letztes])) letztes--;
  return {
    id,
    seed,
    format: "S",
    station: "Codeknacker",
    kompetenz: "CK3",
    titel: "Satzzeichen und Leerzeichen in Hex finden",
    auftrag: "Nutrotto hat eine Nachricht als Bytes geschickt. Lies sie mit der Tafel. Welche Nachricht ist es?",
    regel: {
      titel: "So liest du die Nachricht:",
      schritte: [
        "Jedes Byte ist ein Zeichen: Buchstabe, Leerzeichen oder Satzzeichen.",
        "Das Leerzeichen und die Satzzeichen stehen in der ersten Tabelle der Tafel.",
      ],
    },
    tipps: [
      "Suche jedes Byte in der Tafel. Auch Leerzeichen und Satzzeichen haben ein Byte.",
      `Das Byte ${bytes[letztes]} steht in der ersten Tabelle der Tafel. Suche es dort.`,
      `Die Nachricht hat ${bytes.length} Bytes, also ${bytes.length} Zeichen. Zähle die Leerzeichen mit.`,
    ],
    erklaerung:
      "Das Leerzeichen und die Satzzeichen sind Zeichen wie die Buchstaben und haben ein eigenes Byte: 20 ist das Leerzeichen, 21 das Ausrufezeichen, 2E der Punkt.",
    reiz: { art: "text", text: bytesZeile(richtig) },
    optionen,
    richtig: richtigId,
    ...tafelHex,
    hinweis: "Suche jedes Byte in der Tafel, auch Leerzeichen und Satzzeichen.",
  };
}

const LATEIN = "BCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/** CK3 · T: Groß und klein in Hex. Der Unterschied ist 20 hex (32 dezimal), nur die linke Ziffer ändert sich. */
export function ck3HexGrossKlein(seed: number): AufgabeT {
  const id = "ck3-hex-gross-klein";
  const z = zufall(seedFuer(seed, id));
  const r = z.next();
  const basis = {
    id,
    seed,
    format: "T" as const,
    station: "Codeknacker",
    kompetenz: "CK3",
    titel: "Groß und klein in Hex umwandeln",
    erklaerung:
      "Große und kleine Buchstaben unterscheiden sich um 32 dezimal, in Hex um 20. Im Bitmuster ist es genau ein Bit: A ist 01000001 und a ist 01100001, nur das Bit mit dem Stellenwert 32 ist anders.",
    tafel: "asciiHex" as const,
    tafelOffen: false,
    hinweis: "Der Unterschied zwischen groß und klein ist 20 in Hex.",
  };
  const regel = {
    titel: "So geht es:",
    schritte: [
      "Das große A hat das Byte 41, das kleine a das Byte 61. Der Unterschied ist immer 20 in Hex. Das sind 32 dezimal.",
      "Bei groß nach klein addierst du 20, bei klein nach groß ziehst du 20 ab. Nur die linke Ziffer ändert sich: 4 wird 6, 5 wird 7.",
    ],
  };
  if (r < 0.8) {
    // Ein Byte: groß nach klein oder klein nach groß (das A steht schon in der Regel)
    const buchstabe = z.pick(LATEIN);
    const zuKlein = r < 0.4;
    const gross = hexByte(buchstabe);
    const klein = hexByte(buchstabe.toLowerCase());
    // Beispiel für Tipp 3: ein anderer Buchstabe als der der Aufgabe
    const bsp = ["M", "T", "D"].find((b) => b !== buchstabe) ?? "M";
    const [bspGross, bspKlein] = [hexByte(bsp), hexByte(bsp.toLowerCase())];
    return {
      ...basis,
      auftrag: zuKlein
        ? `Das große ${buchstabe} hat das Byte ${gross}. Welches Byte hat das kleine ${buchstabe.toLowerCase()}?`
        : `Das kleine ${buchstabe.toLowerCase()} hat das Byte ${klein}. Welches Byte hat das große ${buchstabe}?`,
      regel,
      tipps: [
        "Ist der Buchstabe groß oder klein? Große Buchstaben haben links eine 4 oder 5, kleine eine 6 oder 7.",
        "Der Unterschied ist 20 in Hex. Die linke Ziffer ändert sich um 2, die rechte bleibt.",
        zuKlein ? `Zum Beispiel wird aus ${bspGross} ein ${bspKlein}.` : `Zum Beispiel wird aus ${bspKlein} ein ${bspGross}.`,
      ],
      reiz: [{ art: "text", text: zuKlein ? `Zeichen ${buchstabe}, Byte ${gross}` : `Zeichen ${buchstabe.toLowerCase()}, Byte ${klein}` }],
      eingabe: { label: "Das Byte", platzhalter: "z. B. 3A", art: "hex" },
      erwartet: [zuKlein ? klein : gross],
    };
  }
  // Ein ganzes Wort: nur das erste Byte (der große Anfangsbuchstabe) ändert sich
  const wort = z.pick(NOMEN);
  const bytes = bytesVon(wort);
  const klein = bytesVon(wort.toLowerCase());
  return {
    ...basis,
    auftrag: `Nutrotto speichert „${wort}“. Schreibe die Bytes des Wortes, wenn es ganz klein geschrieben wird.`,
    regel,
    tipps: [
      "Welche Buchstaben im Wort sind groß? Große Buchstaben haben links eine 4 oder 5, kleine eine 6 oder 7.",
      "Der Unterschied ist 20 in Hex. Die linke Ziffer ändert sich um 2, die rechte bleibt.",
      "Prüfe jedes Byte: Welches gehört zu einem großen Buchstaben? Nur dieses ändert sich.",
    ],
    reiz: [{ art: "text", text: `Bytes: ${bytes.join(" ")}` }],
    eingabe: { label: "Die Bytes", platzhalter: "z. B. 48 61", art: "hex" },
    erwartet: [klein.join(" ")],
  };
}

/** Ein Hex-Dump: die Bytes in Zeilen zu `proZeile`, dazu die erste Zeile „Hex-Dump“ */
const dumpText = (bytes: readonly string[], proZeile: number): string => {
  const zeilen: string[] = [];
  for (let i = 0; i < bytes.length; i += proZeile) zeilen.push(bytes.slice(i, i + proZeile).join(" "));
  return `Hex-Dump\n${zeilen.join("\n")}`;
};

/** CK3 · S: Einen Hex-Dump lesen: Text und Zahl der Bytes (auch 20 und das 0A am Ende zählen). */
export function ck3HexdumpLesen(seed: number): AufgabeS {
  const id = "ck3-hexdump-lesen";
  const z = zufall(seedFuer(seed, id));
  const zwei = z.next() >= 0.6;
  const text = zwei ? zweiWoerter(z, NOMEN_KURZ).join(" ") : z.pick(NOMEN_LANG);
  const bytes = [...bytesVon(text), ZEILENUMBRUCH];
  const n = bytes.length;
  // Mindestens zwei Zeilen: Die Zeilenlänge ist 4 oder 6, aber kürzer als die Datei
  const proZeile = z.pick([4, 6].filter((p) => n > p));
  const zeilenZahl = Math.ceil(n / proZeile);
  const buchstaben = [...text].filter((c) => c !== " ").length;
  const falschText = text[0].toLowerCase() + text.slice(1);
  const option = (t: string, anzahl: number): string => `„${t}“ mit ${anzahl} Bytes`;
  const richtig = option(text, n);
  const { optionen, richtigId } = optionenAus(z, richtig, [
    {
      text: option(text, buchstaben),
      fehlercode: "nur-buchstaben-gezaehlt",
      hinweis: zwei
        ? "Du hast nur die Buchstaben gezählt. Auch 20 (Leerzeichen) und 0A (Zeilenumbruch) sind Bytes."
        : "Du hast nur die Buchstaben gezählt. Auch 0A (Zeilenumbruch) ist ein Byte.",
    },
    {
      text: option(text, 2 * n),
      fehlercode: "ziffern-statt-bytes-gezaehlt",
      hinweis: "Ein Byte besteht aus zwei Hex-Ziffern: 6C ist ein Byte. Zähle die Paare, nicht die Ziffern.",
    },
    {
      text: option(falschText, n),
      fehlercode: "gross-klein",
      hinweis: "Die Bytes 41 bis 5A sind große Buchstaben, 61 bis 7A kleine. Sieh dir das erste Byte noch einmal an.",
    },
  ]);
  return {
    id,
    seed,
    format: "S",
    station: "Codeknacker",
    kompetenz: "CK3",
    titel: "Einen Hex-Dump lesen und die Bytes zählen",
    auftrag: "Eine Textdatei zeigt ihre Bytes in Zeilen. Welcher Text steht darin und wie viele Bytes hat die Datei?",
    regel: {
      titel: "So liest du einen Hex-Dump:",
      schritte: [
        "Ein Dump zeigt die Bytes einer Datei. Jedes Paar aus zwei Hex-Ziffern ist ein Byte.",
        "Lies die Zeilen von oben nach unten, jede Zeile von links nach rechts.",
        "0A am Ende ist der Zeilenumbruch. Er ist kein Buchstabe, aber ein Byte.",
      ],
    },
    tipps: [
      "Jedes Paar aus zwei Ziffern ist ein Byte. Lies die Zeilen von oben nach unten.",
      zwei
        ? "Nicht jedes Byte ist ein Buchstabe: 20 ist das Leerzeichen und 0A der Zeilenumbruch. Beide stehen in der Tafel."
        : "Nicht jedes Byte ist ein Buchstabe: 0A am Ende ist der Zeilenumbruch. Er steht in der Tafel.",
      `Die Datei hat ${zeilenZahl} Zeilen. Eine volle Zeile hat ${proZeile} Bytes.`,
    ],
    erklaerung:
      "Ein Hex-Dump zeigt die Bytes einer Datei. Auch das Leerzeichen (20) und der Zeilenumbruch am Ende (0A) sind Bytes. Darum braucht ein Wort mit 5 Buchstaben 6 Bytes.",
    reiz: { art: "text", text: dumpText(bytes, proZeile) },
    optionen,
    richtig: richtigId,
    ...tafelHex,
    hinweis: "Zähle jedes Paar aus zwei Hex-Ziffern, auch 20 und 0A.",
  };
}

/** CK3 · T: Text in Hex-Bytes schreiben (Kodieren): jedes Zeichen ein Byte, Leerzeichen 20, Zeilenumbruch 0A am Ende der Zeile. */
export function ck3HexTextSchreiben(seed: number): AufgabeT {
  const id = "ck3-hex-text-schreiben";
  const z = zufall(seedFuer(seed, id));
  const r = z.next();
  const art = r < 0.4 ? 0 : r < 0.8 ? 1 : 2;
  const text = art === 2 ? zweiWoerter(z, NOMEN_KURZ).join(" ") : z.pick(NOMEN);
  const mitUmbruch = art > 0;
  const bytes = [...bytesVon(text), ...(mitUmbruch ? [ZEILENUMBRUCH] : [])];
  const zeichen = text.length;
  const hatLeer = art === 2;
  return {
    id,
    seed,
    format: "T",
    station: "Codeknacker",
    kompetenz: "CK3",
    titel: "Text in Hex-Bytes schreiben",
    auftrag:
      art === 0
        ? `Schreibe „${text}“ als Hex-Bytes. Setze zwischen die Bytes ein Leerzeichen.`
        : `Nutrotto speichert „${text}“ als Zeile in einer Datei. Schreibe alle Bytes der Zeile mit Leerzeichen dazwischen.`,
    regel: {
      titel: "So schreibst du die Bytes:",
      schritte: [
        "Jedes Zeichen hat genau ein Byte aus zwei Hex-Ziffern.",
        "Suche jedes Zeichen in der Tafel und schreibe sein Byte auf.",
        ...(hatLeer ? ["Das Leerzeichen hat das Byte 20."] : []),
        ...(mitUmbruch ? ["Am Ende einer Zeile steht der Zeilenumbruch. Er hat das Byte 0A."] : []),
      ],
    },
    tipps: [
      "Suche jedes Zeichen in der Tafel. Das Byte steht unter dem Zeichen.",
      `Das erste Zeichen ist ${text[0]}. Sein Byte steht in der Tafel bei den Großbuchstaben, es beginnt mit 4 oder 5.`,
      art === 0
        ? `Das Wort hat ${zeichen} Buchstaben, also ${zeichen} Bytes.`
        : art === 1
          ? `Das Wort hat ${zeichen} Buchstaben, also ${zeichen} Bytes für die Buchstaben und 1 Byte für den Zeilenumbruch.`
          : `Die Zeile hat ${zeichen} Zeichen mit dem Leerzeichen, dazu kommt 1 Byte für den Zeilenumbruch.`,
    ],
    erklaerung:
      "Jedes Zeichen bekommt sein Byte, auch das Leerzeichen (20) und der Zeilenumbruch am Ende einer Zeile (0A). Darum hat eine Zeile mit 5 Buchstaben 6 Bytes.",
    reiz: [{ art: "text", text: `${mitUmbruch ? "Zeile" : "Wort"}: ${text}` }],
    eingabe: { label: "Die Bytes", platzhalter: "z. B. 4A 6F", art: "hex" },
    erwartet: [bytes.join(" ")],
    ...tafelHex,
    hinweis: "Suche jedes Zeichen in der Tafel und schreibe sein Byte auf.",
  };
}

export const ASCII_HEX_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "ck3-hex-wort-lesen", format: "T", kompetenz: "CK3", station: "Codeknacker", titel: "Hex-Bytes mit der Tafel lesen", generator: ck3HexWortLesen, reihenfolge: 5.1 },
  { id: "ck3-hex-satzzeichen-waehlen", format: "S", kompetenz: "CK3", station: "Codeknacker", titel: "Satzzeichen und Leerzeichen in Hex finden", generator: ck3HexSatzzeichenWaehlen, reihenfolge: 5.2 },
  { id: "ck3-hex-gross-klein", format: "T", kompetenz: "CK3", station: "Codeknacker", titel: "Groß und klein in Hex umwandeln", generator: ck3HexGrossKlein, reihenfolge: 5.3 },
  { id: "ck3-hexdump-lesen", format: "S", kompetenz: "CK3", station: "Codeknacker", titel: "Einen Hex-Dump lesen und die Bytes zählen", generator: ck3HexdumpLesen, reihenfolge: 5.4 },
  { id: "ck3-hex-text-schreiben", format: "T", kompetenz: "CK3", station: "Codeknacker", titel: "Text in Hex-Bytes schreiben", generator: ck3HexTextSchreiben, reihenfolge: 5.5 },
];
