/**
 * Mehrzeichen-Einstellen (Format E, ein Wort Zeichen für Zeichen): der gemeinsame Baustein für Winker, Morse und Braille.
 *
 * Eine Aufgabe trägt `wort` (ein Zeichen je Buchstabe) und genau eine Ziel-Liste gleicher Länge:
 *   Winker  `zielPaare`  (je Zeichen ein Armpaar)        Antwort `folge`: number[][] (je Zeichen [links, rechts])
 *   Braille `zielZellen` (je Zeichen sechs Punkte)       Antwort `folge`: number[][] (je Zeichen sechs 0/1)
 *   Morse   `zielCodes`  (je Zeichen ".-" usw.)          Antwort `folge`: string[]   (je Zeichen der Code)
 * Geprüft wird Zeichen für Zeichen; die Rückmeldung nennt das erste falsche Zeichen. Die genauen Hinweise zu diesem
 * einen Zeichen kommen aus den Einzel-Hilfen (winkerHilfe, brailleHilfe); der Fehlercode ist je Gerät einer.
 * Die Oberfläche (Zeichenleiste in ui/content/kodierfeld.tsx) hält pro Zeichen eine Eingabe und springt frei zwischen den Zeichen.
 */
import type { AufgabeE, Pruefung } from "./aufgaben";
import type { BraillePunkte, Winkerpaar } from "./codes";
import { pruefeBrailleE } from "./brailleHilfe";
import { normalisiere, pruefeE } from "./pruefen";
import { winkerSendeRueckmeldung } from "./winkerHilfe";

/** Eine Eingabe je Zeichen: Arm-/Punktwerte oder ein Morse-Text. */
export type ZeichenEingabe = readonly number[] | string;

/** Die Fehlercodes des Bausteins (TAGS in zusammenfassung.ts). */
export const MEHRZEICHEN_CODES = { winker: "winker-wort-falsch", braille: "braille-zellen-falsch", morse: "morse-satz-falsch" } as const;

/** Ist die Aufgabe eine Mehrzeichen-Aufgabe? */
export const istMehrzeichen = (a: AufgabeE): boolean => !!(a.zielPaare || a.zielZellen || a.zielCodes);

/** Zahl der Zeichen. */
export const zeichenAnzahl = (a: AufgabeE): number => a.zielPaare?.length ?? a.zielZellen?.length ?? a.zielCodes?.length ?? 0;

/** Die Beschriftung je Zeichen (die Buchstaben des Worts) für Leiste und Rückmeldung. */
export const zeichenNamen = (a: AufgabeE): string[] => {
  const n = zeichenAnzahl(a);
  const buchstaben = [...(a.wort ?? "")];
  // Ein Leerzeichen im Wort (Morse-Satz) ist ein eigenes Zeichen, die Wortgrenze; die Leiste zeigt es als ␣
  return Array.from({ length: n }, (_, i) => (buchstaben[i] === " " ? WORTGRENZE_NAME : buchstaben[i] ?? String(i + 1)));
};

/** Beschriftung der Wortgrenze in der Zeichenleiste und im Lösungsweg */
export const WORTGRENZE_NAME = "␣";
/** Das Morse-Ziel der Wortgrenze (die große Lücke) */
export const WORTGRENZE_CODE = "/";

/** Die Ruhestellung eines Zeichens, bevor es berührt wurde. */
export function leereEingabe(a: AufgabeE): ZeichenEingabe {
  if (a.zielPaare) return [0, 0];
  if (a.zielZellen) return [0, 0, 0, 0, 0, 0];
  return "";
}

/** Die Einzelaufgabe zu Zeichen i (für die vorhandenen Einzel-Hilfen). */
function einzelAufgabe(a: AufgabeE, i: number): AufgabeE {
  const { zielPaare, zielZellen, zielCodes, wort, ...rest } = a;
  void zielPaare; void zielZellen; void zielCodes; void wort;
  const buchstabe = (a.wort ?? "")[i];
  return {
    ...rest,
    ...(buchstabe ? { buchstabe } : {}),
    ...(a.zielPaare ? { zielPaar: a.zielPaare[i] } : {}),
    ...(a.zielZellen ? { zielPunkte: a.zielZellen[i] } : {}),
    ...(a.zielCodes ? { wort: buchstabe ?? "", zielCode: a.zielCodes[i] } : {}),
  };
}

const gleichZahlen = (x: readonly number[] | undefined, y: readonly number[]): boolean =>
  !!x && x.length === y.length && y.every((w, k) => Number(x[k]) === w);

/** Stimmt Zeichen i? */
export function zeichenStimmt(a: AufgabeE, folge: readonly ZeichenEingabe[], i: number): boolean {
  const e = folge[i];
  if (e === undefined) return false;
  if (a.zielPaare) return Array.isArray(e) && gleichZahlen(e, a.zielPaare[i]);
  if (a.zielZellen) return Array.isArray(e) && gleichZahlen(e, a.zielZellen[i]);
  if (a.zielCodes) return typeof e === "string" && normalisiere(e) === normalisiere(a.zielCodes[i]);
  return false;
}

const nummern = (liste: readonly number[]): string => {
  if (liste.length === 1) return `Das ${liste[0]}. Zeichen stimmt`;
  if (liste.length === 2) return `Das ${liste[0]}. und das ${liste[1]}. Zeichen stimmen`;
  return `Die Zeichen ${liste.slice(0, -1).join(", ")} und ${liste[liste.length - 1]} stimmen`;
};

/**
 * Prüft die ganze Folge. Richtig, wenn jedes Zeichen stimmt. Sonst: Fehlercode des Geräts und ein Hinweis, der die
 * falschen Zeichen nennt (nur Nummern) und zum ersten falschen Zeichen die Einzel-Rückmeldung des Geräts anhängt.
 */
export function pruefeMehrzeichen(a: AufgabeE, folge: readonly ZeichenEingabe[]): Pruefung {
  const n = zeichenAnzahl(a);
  const falsch: number[] = [];
  for (let i = 0; i < n; i++) if (!zeichenStimmt(a, folge, i)) falsch.push(i + 1);
  if (!falsch.length) return { richtig: true };
  const geraet = a.zielPaare ? "winker" : a.zielZellen ? "braille" : "morse";
  const kopf = falsch.length === n && n > 1 ? "Noch kein Zeichen stimmt." : `${nummern(falsch)} noch nicht.`;
  // Morse-Satz: Stimmen alle Buchstaben und nur die Wortgrenze nicht, hat das einen eigenen Fehlercode
  const nurWortgrenze = geraet === "morse" && falsch.every((nr) => a.zielCodes?.[nr - 1] === WORTGRENZE_CODE);
  const fehlercode = nurWortgrenze ? "wortgrenze-fehlt" : MEHRZEICHEN_CODES[geraet];
  return { richtig: false, fehlercode, hinweis: `${kopf} ${einzelHinweis(a, folge, falsch[0] - 1)}`.trim() };
}

/** Der Hinweis des Geräts zu einem einzelnen falschen Zeichen (ohne Lösung). */
function einzelHinweis(a: AufgabeE, folge: readonly ZeichenEingabe[], i: number): string {
  const einzel = einzelAufgabe(a, i);
  const e = folge[i];
  const wo = `Sieh dir das ${i + 1}. Zeichen an.`;
  if (a.zielPaare) {
    const paar = Array.isArray(e) ? e.map(Number) : [0, 0];
    const p = winkerSendeRueckmeldung(pruefeE(einzel, paar), einzel, paar);
    return p.hinweis ? `${wo} ${p.hinweis}` : wo;
  }
  if (a.zielZellen) {
    const punkte = (Array.isArray(e) ? e.map(Number) : [0, 0, 0, 0, 0, 0]) as (0 | 1)[];
    const p = pruefeBrailleE(einzel, punkte);
    return p.hinweis ? `${wo} ${p.hinweis}` : wo;
  }
  const soll = a.zielCodes?.[i] ?? "";
  if (soll === WORTGRENZE_CODE) return `${wo} Zwischen zwei Wörtern kommt die große Lücke. Drücke dort „Wortgrenze“.`;
  const ist = typeof e === "string" ? e.trim() : "";
  if (!ist) return `${wo} Dieses Zeichen ist noch leer.`;
  if (ist === WORTGRENZE_CODE) return `${wo} Hier steht ein Buchstabe, keine Wortgrenze. Die Wortgrenze gehört zwischen zwei Wörter.`;
  if (ist.length !== soll.length) return `${wo} Der Buchstabe hat ${soll.length} Zeichen, du hast ${ist.length} getippt. Vergleiche es mit der Morse-Tafel.`;
  return `${wo} Vergleiche es mit der Morse-Tafel.`;
}

/** Die Ziel-Zeichen als Anzeige-Daten für Lösungsweg und Rückschau (je Zeichen Beschriftung und Ziel). */
export function mehrzeichenZiele(a: AufgabeE): { name: string; paar?: Winkerpaar; zelle?: BraillePunkte; code?: string }[] {
  const namen = zeichenNamen(a);
  return namen.map((name, i) => ({
    name,
    ...(a.zielPaare ? { paar: a.zielPaare[i] } : {}),
    ...(a.zielZellen ? { zelle: a.zielZellen[i] } : {}),
    ...(a.zielCodes ? { code: a.zielCodes[i] } : {}),
  }));
}
