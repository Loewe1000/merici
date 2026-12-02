// Gemeinsame Hilfen der schlanken Physik-Formate (rechenformate.ts, begriffsformate.ts, kernformate.ts): Schritt bauen, Auswahl mit
// Rückmeldungen, Zahlenlücke, Einheit und Größe gesetzt. Es entstehen nur vorhandene Lückenarten (choice, sort, match, select, table,
// number, groesse); eine eigene Prüfung gibt es hier nicht.
import type { Content, Inline, NumberGap, Rng, SelectGap, Step } from "../types";
import { shuffled } from "../blocks/util-common";
import { einheitTex, groesseMath, symbolMath } from "./formelLatex";

export { groesseMath, symbolMath };

/** Ergebnis jedes Generators: Einleitung (Aufgabentext) und Schritte */
export interface Aufgabe { intro: Content[]; steps: Step[] }

export const step = (instruction: string, content: Content[], hint: string, explanation: string, extra: Partial<Step> = {}): Step => ({ instruction, content, hint, explanation, ...extra });
export const intro = (text: string): Content[] => [{ t: "text", parts: [text] }];

/** Einheit gesetzt (aufrecht, Bruchstrich), mit Dollarzeichen */
export const uMath = (unit: string) => `$${einheitTex(unit)}$`;

/** „2,5“ / „0,0035“ / „1200“ / „10 000“ / „−4 500“: deutsche Schreibweise auf gültige Ziffern gerundet.
 *  Ab fünf Zeichen (das Vorzeichen zählt mit) Tausender-Abstand und typografisches Minus, darunter bleibt es wie bisher,
 *  damit reine Darstellung die Fingerabdrücke nicht ändert. Nie in Exponentenform. */
export function zahlText(n: number, stellen = 4): string {
  const r = Number(n.toPrecision(stellen));
  const plain = (/e/i.test(String(r)) ? r.toLocaleString("de-DE", { maximumSignificantDigits: stellen, useGrouping: false }) : String(r)).replace(".", ",");
  const [ganz = "", bruch] = plain.split(",");
  if (ganz.length < 5) return plain;
  const gruppiert = ganz.replace(/\B(?=(\d{3})+(?!\d))/g, " ").replace(/^-/, "−");
  return bruch === undefined ? gruppiert : `${gruppiert},${bruch}`;
}
/** Zahl für den Formelsatz: wie zahlText, aber Komma als {,} und Tausendertrenner als \,, weil TeX ein gewöhnliches
 *  Leerzeichen in $…$ schluckt. Für Zahlen, die direkt in eine Formel gesetzt werden (statt über zg/groesseMath). */
export const texZahl = (n: number, stellen = 4) => zahlText(n, stellen).replace(",", "{,}").replace(/[ \u00A0\u202F]/g, "\\,");
/** Zahl für eine Bedingung (Punkt, nie Exponentenform) */
export const punktZahl = (n: number) => (/e/i.test(String(n)) ? n.toFixed(12).replace(/0+$/, "").replace(/\.$/, "") : String(n));
/** auf gültige Ziffern gerundet (Zahl) */
export const rund = (n: number, stellen = 4) => Number(n.toPrecision(stellen));

/** Größe gesetzt: zg(2.5, "m/s") → $2{,}5\,\mathsf{\frac{m}{s}}$ */
export const zg = (n: number, unit: string, symbol?: string, stellen = 4) => groesseMath(zahlText(n, stellen), unit, symbol);

/** Typischer Fehlwert einer Zahlenlücke: `frage` ist ein Denkanstoß (kein Ergebnis), `short` die Zeile im Lösungsweg nach dem 2. Versuch */
export interface ZahlFehler { wert: number; frage: string; next?: string; short?: string; tag?: string; near?: number }

/** Zahlenlücke mit Komma und Vorzeichen nach Bedarf; `fehler` (optional) legt je typischem Fehlwert eine gezielte Rückmeldung an */
export const zahlGap = (answer: number, extra: Partial<NumberGap> & { fehler?: ZahlFehler[] } = {}): NumberGap => {
  const { fehler, ...rest } = extra;
  const mistakes = fehler?.map((f) => ({ value: f.wert, message: f.frage, ...(f.next ? { next: f.next } : {}), ...(f.short ? { short: f.short } : {}), ...(f.tag ? { tag: f.tag } : {}), ...(f.near !== undefined ? { near: f.near } : {}) }));
  return {
    gap: "number", answer,
    ...(Number.isInteger(answer) ? {} : { decimal: true }),
    ...(answer < 0 ? { signed: true } : {}),
    ...rest,
    ...(mistakes?.length ? { mistakes: [...mistakes, ...(rest.mistakes ?? [])] } : {}),
  };
};

/** Auswahlantwort: eine richtige und mehrere falsche, falsche optional mit Grund; gemischt */
export type Falsch = string | { text: string; grund: string };
export function wahl(rng: Rng, richtig: string, falsche: Falsch[]): Extract<Content, { t: "choice" }> {
  const alle = [{ text: richtig, grund: "", ok: true }, ...falsche.map((f) => (typeof f === "string" ? { text: f, grund: "", ok: false } : { text: f.text, grund: f.grund, ok: false }))];
  const m = shuffled(rng, alle);
  const mistakes = m.flatMap((a, option) => (a.grund ? [{ option, message: a.grund }] : []));
  return { t: "choice", options: m.map((a) => a.text), answer: [m.findIndex((a) => a.ok)], ...(mistakes.length ? { mistakes } : {}) };
}

/** Auswahl im Text (Dropdown): richtige Option an beliebiger Stelle. Falsche Optionen wie bei wahl() mit oder ohne Grund
 *  ({ text, grund }); der Grund ist die Rückmeldung genau zu dieser Wahl (Denkanstoß als Frage, nie die Lösung). */
export function selectGap(rng: Rng, richtig: string, falsche: Falsch[]): SelectGap {
  const texte = falsche.map((f) => (typeof f === "string" ? f : f.text));
  const m = shuffled(rng, [richtig, ...texte]);
  const mistakes = falsche.flatMap((f) => (typeof f === "string" || !f.grund ? [] : [{ option: m.indexOf(f.text), message: f.grund }]));
  return { gap: "select", options: m, answer: m.indexOf(richtig), ...(mistakes.length ? { mistakes } : {}) };
}

/** Rückmeldung zu einer falschen Paarung: fester Satz oder Satz je gewählter rechter Karte (Text der falsch gewählten Karte) */
export type ZuordnenGrund = string | ((gewaehlt: string) => string);

/** Zuordnung links → rechts: rechts gemischt, answer[i] = Index von rechts[i].
 *  Optional `grund` je Paar: Rückmeldung (Denkanstoß als Frage, nie die Lösung), wenn diese linke Karte einer falschen rechten zugeordnet wird;
 *  ein Satz je gewählter rechter Karte ist möglich (Funktion). `short` ist die Zeile im Lösungsweg nach dem 2. Versuch. */
export function zuordnen(rng: Rng, paare: { links: string; rechts: string; grund?: ZuordnenGrund; short?: ZuordnenGrund }[], extraRechts: string[] = []): Extract<Content, { t: "match" }> {
  const rechts = shuffled(rng, [...paare.map((p) => p.rechts), ...extraRechts]);
  const answer = paare.map((p) => rechts.indexOf(p.rechts));
  const mistakes = paare.flatMap((p, left) => {
    if (!p.grund) return [];
    const grund = p.grund;
    return rechts.map((_, right) => right).filter((right) => right !== answer[left]).map((right) => {
      const gewaehlt = rechts[right]!;
      const short = typeof p.short === "function" ? p.short(gewaehlt) : p.short;
      return { left, right, message: typeof grund === "function" ? grund(gewaehlt) : grund, ...(short ? { short } : {}) };
    });
  });
  return { t: "match", left: paare.map((p) => p.links), right: rechts, answer, ...(mistakes.length ? { mistakes } : {}) };
}

/** Reihenfolge: items gemischt, answer = Indizes von items in Zielreihenfolge (items in Zielreihenfolge übergeben).
 *  `groups` nennt gleichrangige Kärtchen als ZIELpositionen (Indizes in `inReihenfolge`), deren Reihenfolge untereinander
 *  egal ist; sie müssen in der Zielreihenfolge nebeneinander liegen. Die Lückenart `t: "sort"` erwartet Indizes in `items`,
 *  deshalb werden die Gruppen hier auf die Anzeige-Indizes abgebildet. */
export function ordnen(rng: Rng, inReihenfolge: string[], direction: string, groups?: number[][]): Extract<Content, { t: "sort" }> {
  let idx = shuffled(rng, inReihenfolge.map((_, i) => i));
  while (inReihenfolge.length > 1 && idx.every((v, i) => v === i)) {
    idx = shuffled(rng, inReihenfolge.map((_, i) => i));
  }
  const sichtbar = groups?.map((gruppe) => gruppe.map((ziel) => idx.indexOf(ziel))).filter((gruppe) => gruppe.length >= 2);
  return { t: "sort", items: idx.map((i) => inReihenfolge[i]), answer: inReihenfolge.map((_, k) => idx.indexOf(k)), direction, ...(sichtbar?.length ? { groups: sichtbar } : {}) };
}

/** Tabelle mit Kopfzeile aus Texten; Zellen sind Inline-Listen (Text und/oder Lücken) */
export const tabelle = (head: string[], rows: Inline[][][], rowHeads = false): Content => ({ t: "table", head: head.map((h) => [h]), rows, ...(rowHeads ? { rowHeads } : {}) });
