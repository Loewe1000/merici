/**
 * Welle 1: Ziffern mit neuen Tafeln lesen. Morse-Ziffern (fünf Zeichen je Ziffer) und Braille-Zahlen
 * (Zahlzeichen, dann A bis J als 1 bis 9 und 0). Die Tafeln stehen in tafeln.ts; die Rückmeldungen für falsche
 * Antworten in zifferHilfe.ts (Morse) und brailleHilfe.ts (Braille).
 */
import type { AufgabeT } from "./aufgaben";
import { MORSE } from "./codes";
import { brailleZahl } from "./tafeln";
import type { Katalogeintrag } from "./katalog";
import { zufall, type Zufall } from "./zufall";

/** Eine Zahl mit `stellen ` Ziffern, erste Ziffer 1 bis 9 (eine führende Null würde der Zahl-Prüfer abschneiden). */
function zufallsZahl(z: Zufall, stellen: number): string {
  return String(z.int(1, 9)) + Array.from({ length: stellen - 1 }, () => String(z.int(0, 9))).join("");
}

/** Mindestens eine 0 hinter der ersten Stelle erzwingen (die Null ist die überraschende Regel bei Braille). */
function mitNull(z: Zufall, zahl: string): string {
  const stelle = z.int(1, zahl.length - 1);
  return zahl.slice(0, stelle) + "0" + zahl.slice(stelle + 1);
}

/** „3 Punkte, dann 2 Striche“: die Folge in Läufen beschrieben (für den dritten Tipp) */
function laeufe(code: string): string {
  const teile: string[] = [];
  for (const m of code.match(/\.+|-+/g) ?? []) {
    const art = m[0] === "." ? (m.length === 1 ? "Punkt" : "Punkte") : m.length === 1 ? "Strich" : "Striche";
    teile.push(`${m.length} ${art}`);
  }
  return teile.join(", dann ");
}

const MORSE_RAHMEN: Readonly<Record<number, { auftrag: readonly string[]; label: string }>> = {
  2: {
    label: "Funkkanal",
    auftrag: [
      "Nutrotto hört im Funk, auf welchem Kanal es weitergeht.",
      "Über Funk kommt die Nummer des Kanals, auf dem Nutrotto antworten soll.",
    ],
  },
  3: {
    label: "Zimmernummer",
    auftrag: [
      "Nutrotto hört die Zimmernummer im Funk.",
      "Im Funk wird die Nummer des Zimmers durchgegeben, in dem Nutrotto übernachtet.",
    ],
  },
  4: {
    label: "Hausnummer",
    auftrag: [
      "Nutrotto hört die Hausnummer im Funk.",
      "Über Funk kommt die Nummer des Hauses, zu dem Nutrotto fahren soll.",
    ],
  },
};

/** ZC2 · T: Eine Zahl aus Morse-Ziffern lesen (2 bis 4 Ziffern, Rahmen wechselt mit der Länge). */
export function zc2MorseZiffernLesen(seed: number): AufgabeT {
  const z = zufall(seed);
  const stellen = z.pick([2, 3, 3, 4, 4]);
  const zahl = zufallsZahl(z, stellen);
  const rahmen = MORSE_RAHMEN[stellen];
  const gruppen = [...zahl].map((d) => MORSE[d]);
  return {
    id: "zc2-morse-ziffern-lesen",
    seed,
    format: "T",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Die Nummer im Funk",
    auftrag: `${z.pick(rahmen.auftrag)} Jede Gruppe ist eine Ziffer. Welche Nummer ist es?`,
    tipps: [
      "Suche jede Gruppe in der Ziffern-Tafel. Jede Gruppe hat fünf Zeichen.",
      "Schau, wie die Ziffern 1 bis 5 anfangen und wie die Ziffern 6 bis 0 anfangen. Das hilft dir beim Suchen.",
      `Die erste Ziffer hat ${laeufe(gruppen[0])}.`,
    ],
    erklaerung: "Alle Ziffern haben fünf Zeichen. Darum erkennst du, wo eine Ziffer endet.",
    reiz: [{ art: "morse", code: gruppen.join(" ") }],
    eingabe: { label: rahmen.label, platzhalter: "", art: "zahl" },
    erwartet: [zahl],
    tafel: "morse-ziffern",
    tafelOffen: true,
  };
}

const BRAILLE_RAHMEN: readonly { auftrag: string; label: string }[] = [
  { auftrag: "Am Aufzug steht ein Schild in Brailleschrift. Sie zeigt den Raum von Nutrottos Freundin.", label: "Raumnummer" },
  { auftrag: "An der Haustür klebt ein Schild in Brailleschrift. Es zeigt die Hausnummer.", label: "Hausnummer" },
  { auftrag: "Im Hotel steht an der Tür ein Schild in Brailleschrift. Es zeigt die Zimmernummer.", label: "Zimmernummer" },
  { auftrag: "An der Haltestelle zeigt ein Schild in Brailleschrift die Nummer des Busses.", label: "Busnummer" },
];


/** ZC2 · T: Eine Zahl in Brailleschrift lesen. Die erste Zelle ist das Zahlzeichen, danach zählen A bis J als 1 bis 9 und 0. */
export function zc2BrailleZahlenLesen(seed: number): AufgabeT {
  const z = zufall(seed);
  const stellen = z.int(0, 2) === 2 ? 3 : 2;
  let zahl = zufallsZahl(z, stellen);
  if (z.int(0, 2) === 0) zahl = mitNull(z, zahl);
  const rahmen = z.pick(BRAILLE_RAHMEN);
  return {
    id: "zc2-braille-zahlen-lesen",
    seed,
    format: "T",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Die Zahl am Schild",
    auftrag: `${rahmen.auftrag} Welche Nummer ist es?`,
    regel: { titel: "So liest du die Zahl:", schritte: ["Die erste Zelle ist das Zahlzeichen. Sie sagt: Jetzt kommen Ziffern.", "Danach sind A bis I die Ziffern 1 bis 9.", "J ist die 0."] },
    tipps: [
      "Die erste Zelle liest du nicht als Ziffer. Sie sagt nur, dass jetzt Ziffern folgen.",
      "Suche jede weitere Zelle in der Tafel und lies die Ziffer ab, die darüber steht.",
      "Die Ziffer 0 hat dasselbe Muster wie der Buchstabe J.",
    ],
    erklaerung: "Die erste Zelle (3456) sagt nur: Jetzt kommen Ziffern. Danach haben A bis I das Muster der Ziffern 1 bis 9 und J das der 0.",
    reiz: [{ art: "braille", folge: brailleZahl(zahl) }],
    eingabe: { label: rahmen.label, platzhalter: "", art: "zahl" },
    erwartet: [zahl],
    tafel: "brailleZahl",
    tafelOffen: true,
  };
}

export const ZIFFER_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "zc2-morse-ziffern-lesen", format: "T", kompetenz: "ZC2", station: "Zeichencodes", titel: "Die Nummer im Funk", generator: zc2MorseZiffernLesen, reihenfolge: 5.2 },
  { id: "zc2-braille-zahlen-lesen", format: "T", kompetenz: "ZC2", station: "Zeichencodes", titel: "Die Zahl am Schild", generator: zc2BrailleZahlenLesen, reihenfolge: 5.5 },
];
