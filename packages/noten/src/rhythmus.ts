/**
 * Notenwerte, Pausen und Taktarten als reine Daten (ohne Oberfläche, auch auf dem Server nutzbar).
 *
 * Ein Notenwert ist der Nenner des Bruchs: 1 = ganze Note, 2 = halbe, 4 = Viertel, 8 = Achtel, 16 = Sechzehntel.
 * Dauern rechnen in Sechzehnteln (ganze Note = 16), damit auch punktierte Achtel ganze Zahlen bleiben.
 */

export type Wert = 1 | 2 | 4 | 8 | 16;

export interface RhythmusElement {
  wert: Wert;
  /** punktiert: anderthalbfache Dauer */
  punkt?: boolean;
  pause?: boolean;
}

export interface Taktart {
  /** Zähler: Zahl der Zählzeiten im Takt */
  z: number;
  /** Nenner: Notenwert einer Zählzeit */
  n: Wert;
}

export const WERTE: readonly Wert[] = [1, 2, 4, 8, 16];

/** Dauer in Sechzehnteln */
export function dauer(e: RhythmusElement): number {
  const grund = 16 / e.wert;
  return e.punkt ? grund * 1.5 : grund;
}

export const taktDauer = (t: Taktart) => t.z * (16 / t.n);

export const summeDauer = (elemente: readonly RhythmusElement[]) => elemente.reduce((s, e) => s + dauer(e), 0);

const NOTE_NAME: Record<Wert, string> = { 1: "ganze Note", 2: "halbe Note", 4: "Viertelnote", 8: "Achtelnote", 16: "Sechzehntelnote" };
const PAUSE_NAME: Record<Wert, string> = { 1: "ganze Pause", 2: "halbe Pause", 4: "Viertelpause", 8: "Achtelpause", 16: "Sechzehntelpause" };

/** Name eines Notenwerts: „Viertelnote“, „punktierte halbe Note“, „Achtelpause“ */
export function wertName(e: RhythmusElement): string {
  const name = (e.pause ? PAUSE_NAME : NOTE_NAME)[e.wert];
  if (!e.punkt) return name;
  // „punktierte Viertelnote“, „punktierte halbe Note“
  return `punktierte ${name}`;
}

/** Name mit unbestimmtem Artikel: „eine Viertelnote“, „eine halbe Pause“ */
export const wertNameMitArtikel = (e: RhythmusElement) => `eine ${wertName(e)}`;

/** Taktart als Text: „3/4-Takt“ */
export const taktName = (t: Taktart) => `${t.z}/${t.n}-Takt`;

/** Gerade Taktarten haben eine gerade Zahl von Zählzeiten (2/4, 4/4, 2/2), ungerade eine ungerade (3/4, 3/8). */
export const istGerade = (t: Taktart) => t.z % 2 === 0;

/**
 * Teilt eine Folge in Takte. Liefert null, wenn ein Element über einen Taktstrich hinausreicht oder der letzte Takt
 * nicht voll ist (für Prüfungen der Generatoren).
 */
export function inTakte(elemente: readonly RhythmusElement[], t: Taktart): RhythmusElement[][] | null {
  const voll = taktDauer(t);
  const takte: RhythmusElement[][] = [];
  let aktuell: RhythmusElement[] = [];
  let rest = voll;
  for (const e of elemente) {
    const d = dauer(e);
    if (d > rest) return null;
    aktuell.push(e);
    rest -= d;
    if (rest === 0) {
      takte.push(aktuell);
      aktuell = [];
      rest = voll;
    }
  }
  return aktuell.length === 0 ? takte : null;
}
