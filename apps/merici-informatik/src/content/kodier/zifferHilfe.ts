/**
 * Morse-Ziffern lesen: genauere Rückmeldung als die allgemeine Zahlprüfung. Sie ersetzt nur Fehlercode und Hinweis einer
 * falschen Antwort und verrät weder die Stellenzahl noch die Lösung.
 */
import type { AufgabeT, Pruefung } from "./aufgaben";
import { MORSE_ZIFFERN } from "./tafeln";

const ohneNullen = (text: string): string => text.replace(/^0+(?=.)/, "");

/** Die Ziffer, deren Morsefolge die gespiegelte Folge (Punkte und Striche getauscht) ist: 3 und 8, 1 und 6 … */
export function morseGegenstueck(ziffer: string): string | undefined {
  const code = MORSE_ZIFFERN.find(([z]) => z === ziffer)?.[1];
  if (!code) return undefined;
  const gespiegelt = [...code].map((c) => (c === "." ? "-" : ".")).join("");
  return MORSE_ZIFFERN.find(([, c]) => c === gespiegelt)?.[0];
}

export function pruefeMorseZiffern(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const soll = ohneNullen(String(a.erwartet[0] ?? ""));
  const ist = ohneNullen(String(eingabe ?? "").replace(/\s+/g, "").replace(/[.,;]+$/, ""));
  if (!/^\d+$/.test(ist) || ist.length !== soll.length) return basis;
  const i = [...ist].findIndex((d, k) => d !== soll[k]);
  if (i < 0) return basis;
  if (morseGegenstueck(soll[i]) === ist[i])
    return { richtig: false, fehlercode: "ziffer-vertauscht", hinweis: `Bei der ${i + 1}. Gruppe sind Punkte und Striche vertauscht. Womit beginnt die Folge?` };
  return { richtig: false, fehlercode: "ziffer-falsch", hinweis: `Die ${i + 1}. Ziffer passt noch nicht. Zähle die Punkte und Striche der ${i + 1}. Gruppe.` };
}
