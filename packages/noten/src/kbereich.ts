/**
 * Tastenbereiche für Klaviatur-Aufgaben (reine Logik, MIDI-Nummern). Ränder sind immer weiße Tasten.
 */
import { istSchwarz } from "./tonhoehe.ts";

export interface TastenBereich {
  von: number;
  bis: number;
}

const weissAbwaerts = (m: number) => {
  while (istSchwarz(m)) m--;
  return m;
};
const weissAufwaerts = (m: number) => {
  while (istSchwarz(m)) m++;
  return m;
};

/**
 * Bereich um einen Start: beginnt `versatz` Halbtöne unter `start` (dann auf der nächsten weißen Taste abwärts) und endet auf der
 * größten weißen Taste, die höchstens `start + maxSpanne` ist und mindestens `mindestEnde`; null, wenn es keine gibt.
 */
export function kBereich(start: number, mindestEnde: number, maxSpanne: number, versatz: number): TastenBereich | null {
  const bis = weissAbwaerts(start + maxSpanne);
  if (bis < mindestEnde) return null;
  return { von: weissAbwaerts(start - versatz), bis };
}

/**
 * Bereich für Ziele unterhalb des Starts: beginnt auf der nächsten weißen Taste höchstens zwölf Halbtöne unter `start - versatz`
 * und endet auf der kleinsten weißen Taste, die mindestens `start + 2` ist.
 */
export function kBereichAbwaerts(start: number, versatz: number): TastenBereich {
  return { von: weissAbwaerts(start - versatz - 12), bis: weissAufwaerts(start + 2) };
}

/**
 * Proben für eine K-Aufgabe: (1) die Tonhöhenklasse des Ziels kommt im Bereich genau einmal vor, (2) beide Ränder sind weiße Tasten,
 * (3) das Ziel liegt nie auf einer Randtaste (außer `randErlaubt`, wenn der Grundton beschriftet ist). Liefert die Namen der
 * verletzten Proben (leer = gut).
 */
export function pruefeKBereich(b: TastenBereich, ziel: number, randErlaubt = false): string[] {
  const fehler: string[] = [];
  let anzahl = 0;
  for (let m = b.von; m <= b.bis; m++) if (((m - ziel) % 12 + 12) % 12 === 0) anzahl++;
  if (anzahl !== 1) fehler.push("zielklasse-nicht-einmal");
  if (istSchwarz(b.von) || istSchwarz(b.bis)) fehler.push("rand-schwarz");
  if (!randErlaubt && (ziel === b.von || ziel === b.bis)) fehler.push("ziel-am-rand");
  if (ziel < b.von || ziel > b.bis) fehler.push("ziel-ausserhalb");
  return fehler;
}
