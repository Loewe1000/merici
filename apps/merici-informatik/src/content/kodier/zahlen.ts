/**
 * Zahlensysteme für die Codierwerkstatt: Ziffern, Umrechnen, Divisionsmethode als Zeilenfolge.
 * Alles ohne Zufall und ohne Oberfläche, damit Generatoren, Prüfung und Ansichten dieselben Werte sehen.
 */

export const ZIFFERN = "0123456789ABCDEF";
/** Stellenwerte einer Byte-Schalterreihe, links die größte. */
export const STELLENWERTE = [128, 64, 32, 16, 8, 4, 2, 1] as const;

export const ziffer = (wert: number): string => ZIFFERN[wert] ?? "?";

/** Zahl als Text zur Basis 2 bis 16; `stellen` füllt links mit Nullen auf. */
export function zuBasis(zahl: number, basis: number, stellen = 0): string {
  if (!Number.isInteger(zahl) || zahl < 0) throw new RangeError("Nur ganze Zahlen ab 0");
  let text = "";
  let rest = zahl;
  do {
    text = ziffer(rest % basis) + text;
    rest = Math.floor(rest / basis);
  } while (rest > 0);
  return text.padStart(stellen, "0");
}

/** Text zur Basis 2 bis 16 als Zahl; `NaN`, wenn ein Zeichen nicht passt. Groß- und Kleinschreibung egal. */
export function vonBasis(text: string, basis: number): number {
  const sauber = text.trim().toUpperCase();
  if (!sauber) return NaN;
  let wert = 0;
  for (const zeichen of sauber) {
    const w = ZIFFERN.indexOf(zeichen);
    if (w < 0 || w >= basis) return NaN;
    wert = wert * basis + w;
  }
  return wert;
}

/** Die Bits einer Zahl, links das größte, mit `laenge` Stellen. */
export function bits(zahl: number, laenge = 8): number[] {
  return zuBasis(zahl, 2, laenge).split("").map(Number);
}

export const bitsZuZahl = (liste: readonly number[]): number => liste.reduce((summe, bit) => summe * 2 + bit, 0);

export interface DivisionsZeile {
  dividend: number;
  divisor: number;
  quotient: number;
  rest: number;
}

/** Divisionsmethode: so lange durch die Basis teilen, bis der Quotient 0 ist. Auch 0 hat eine Zeile. */
export function divisionsZeilen(zahl: number, basis: number): DivisionsZeile[] {
  const zeilen: DivisionsZeile[] = [];
  let dividend = zahl;
  do {
    const quotient = Math.floor(dividend / basis);
    zeilen.push({ dividend, divisor: basis, quotient, rest: dividend % basis });
    dividend = quotient;
  } while (dividend > 0);
  return zeilen;
}

/** Die Reste von unten nach oben gelesen, als Ziffern der Basis. */
export const restZiffern = (zeilen: readonly DivisionsZeile[]): string =>
  [...zeilen]
    .reverse()
    .map((z) => ziffer(z.rest))
    .join("");

/** Wie viele Zeilen die Divisionsmethode für diese Zahl braucht. */
export const zeilenAnzahl = (zahl: number, basis: number): number => divisionsZeilen(zahl, basis).length;

/**
 * Ein Rest im Rechenfeld: eine Ziffer 0 bis 9 oder A bis F (Hex-Ziffer) oder eine Zahl von 10 bis 15.
 * Alles andere ist `NaN` (z. B. „1A“ oder „AB“), damit nichts still umgedeutet wird.
 */
export function restWert(text: string): number {
  const t = text.trim().toUpperCase();
  if (/^[0-9A-F]$/.test(t)) return parseInt(t, 16);
  if (/^[0-9]{2}$/.test(t) && Number(t) <= 15) return Number(t);
  return NaN;
}

export type ZeilenStatus = "richtig" | "falsch" | "folgefehler" | "leer";

export interface EingabeZeile {
  dividend: string;
  /** Nur im leeren Gerüst vom Kind getippt; fehlt er, gilt die Basis. */
  divisor?: string;
  quotient: string;
  rest: string;
}

/**
 * Prüft einen eingegebenen Rechenweg Zeile für Zeile. Jede Zeile wird mit ihrem **eigenen** Dividenden geprüft
 * (Quotient und Rest müssen dazu passen). Passt der Dividend nicht zum Quotienten der Zeile darüber, ist die Zeile
 * ein Folgefehler und nicht doppelt „falsch“.
 */
export function pruefeRechenweg(
  zahl: number,
  basis: number,
  zeilen: readonly EingabeZeile[],
): { status: ZeilenStatus[]; fertig: boolean; ergebnis: string } {
  const soll = divisionsZeilen(zahl, basis);
  const status: ZeilenStatus[] = zeilen.map((z, i) => {
    // Eine angefangene Zeile ist noch nicht geprüft: „leer“ heißt hier „noch nicht vollständig“.
    if (!z.dividend.trim() || !z.quotient.trim() || !z.rest.trim() || (z.divisor !== undefined && !z.divisor.trim()))
      return "leer";
    if (z.divisor !== undefined && Number(z.divisor) !== basis) return "falsch";
    const d = Number(z.dividend);
    const q = Number(z.quotient);
    const r = restWert(z.rest);
    if (![d, q, r].every(Number.isInteger)) return "falsch";
    const erwarteterDividend = i === 0 ? zahl : Number(zeilen[i - 1].quotient);
    if (d !== erwarteterDividend) return i === 0 ? "falsch" : "folgefehler";
    return Math.floor(d / basis) === q && d % basis === r ? "richtig" : "falsch";
  });
  const letzte = zeilen[zeilen.length - 1];
  const fertig =
    zeilen.length === soll.length && status.every((s) => s === "richtig") && !!letzte && Number(letzte.quotient) === 0;
  return { status, fertig, ergebnis: restZiffern(soll) };
}
