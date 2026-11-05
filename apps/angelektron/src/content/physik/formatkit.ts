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

/** „2,5“ / „0,0035“ / „1200“: deutsche Schreibweise auf gültige Ziffern gerundet, nie in Exponentenform */
export function zahlText(n: number, stellen = 4): string {
  const r = Number(n.toPrecision(stellen));
  const plain = String(r);
  return (/e/i.test(plain) ? r.toLocaleString("de-DE", { maximumSignificantDigits: stellen, useGrouping: false }) : plain).replace(".", ",");
}
/** Zahl für eine Bedingung (Punkt, nie Exponentenform) */
export const punktZahl = (n: number) => (/e/i.test(String(n)) ? n.toFixed(12).replace(/0+$/, "").replace(/\.$/, "") : String(n));
/** auf gültige Ziffern gerundet (Zahl) */
export const rund = (n: number, stellen = 4) => Number(n.toPrecision(stellen));

/** Größe gesetzt: zg(2.5, "m/s") → $2{,}5\,\mathsf{\frac{m}{s}}$ */
export const zg = (n: number, unit: string, symbol?: string, stellen = 4) => groesseMath(zahlText(n, stellen), unit, symbol);

/** Zahlenlücke mit Komma und Vorzeichen nach Bedarf */
export const zahlGap = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => ({
  gap: "number", answer,
  ...(Number.isInteger(answer) ? {} : { decimal: true }),
  ...(answer < 0 ? { signed: true } : {}),
  ...extra,
});

/** Auswahlantwort: eine richtige und mehrere falsche, falsche optional mit Grund; gemischt */
export type Falsch = string | { text: string; grund: string };
export function wahl(rng: Rng, richtig: string, falsche: Falsch[]): Extract<Content, { t: "choice" }> {
  const alle = [{ text: richtig, grund: "", ok: true }, ...falsche.map((f) => (typeof f === "string" ? { text: f, grund: "", ok: false } : { text: f.text, grund: f.grund, ok: false }))];
  const m = shuffled(rng, alle);
  const mistakes = m.flatMap((a, option) => (a.grund ? [{ option, message: a.grund }] : []));
  return { t: "choice", options: m.map((a) => a.text), answer: [m.findIndex((a) => a.ok)], ...(mistakes.length ? { mistakes } : {}) };
}

/** Auswahl im Text (Dropdown): richtige Option an beliebiger Stelle */
export function selectGap(rng: Rng, richtig: string, falsche: string[]): SelectGap {
  const m = shuffled(rng, [richtig, ...falsche]);
  return { gap: "select", options: m, answer: m.indexOf(richtig) };
}

/** Zuordnung links → rechts: rechts gemischt, answer[i] = Index von rechts[i] */
export function zuordnen(rng: Rng, paare: { links: string; rechts: string }[], extraRechts: string[] = []): Extract<Content, { t: "match" }> {
  const rechts = shuffled(rng, [...paare.map((p) => p.rechts), ...extraRechts]);
  return { t: "match", left: paare.map((p) => p.links), right: rechts, answer: paare.map((p) => rechts.indexOf(p.rechts)) };
}

/** Reihenfolge: items gemischt, answer = Indizes von items in Zielreihenfolge (items in Zielreihenfolge übergeben) */
export function ordnen(rng: Rng, inReihenfolge: string[], direction: string): Extract<Content, { t: "sort" }> {
  const idx = shuffled(rng, inReihenfolge.map((_, i) => i));
  return { t: "sort", items: idx.map((i) => inReihenfolge[i]), answer: inReihenfolge.map((_, k) => idx.indexOf(k)), direction };
}

/** Tabelle mit Kopfzeile aus Texten; Zellen sind Inline-Listen (Text und/oder Lücken) */
export const tabelle = (head: string[], rows: Inline[][][], rowHeads = false): Content => ({ t: "table", head: head.map((h) => [h]), rows, ...(rowHeads ? { rowHeads } : {}) });
