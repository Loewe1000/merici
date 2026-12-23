// Gemeinsame Helfer für die Knobelaufgaben der Klasse 8 (Streifzug „Knobeln und Spielen“, siehe docs/plan-knobeln/KLASSE-7-8.md).
// Offene Antworten werden über Bedingungen geprüft (accept, distinct), Begründungen sind Auswahlfragen mit eigener
// Rückmeldung je falscher Option.

import type { BlockDef, Content, Level, Rng, Step } from "../types";

export {
  coin, type Draft, fmt, fmtS, mk, par, pick, r3, randInt, retry, sample, sgap, shuffle, step, table, text, ugap,
} from "./util-f7-k3a";
export { choiceM, selectM } from "./util-f7-k3b";

import type { Draft } from "./util-f7-k3a";

export const ALL: Level[] = [1, 2, 3];

export const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });

/** Formel (TeX-Teilmenge) ohne Lücken */
export const tex = (src: string): Content => ({ t: "math", tex: src });

/** Schritt mit erstem und zweitem Tipp */
export const st = (instruction: string, content: Content[], hint: string, hintRetry: string, explanation: string): Step =>
  ({ instruction, content, hint, hintRetry, explanation });

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/** Zahl für Antwort-Texte der Termfelder: Punkt als Dezimalzeichen */
export const dot = (v: number) => String(Math.round(v * 1e6) / 1e6);

/** Anteil in Worten: 2 → „die Hälfte“, 3 → „ein Drittel“ */
export const FRAC_WORD: Record<number, string> = { 2: "Hälfte", 3: "Drittel", 4: "Viertel", 5: "Fünftel", 6: "Sechstel", 8: "Achtel", 10: "Zehntel" };
export const fracName = (d: number) => (d === 2 ? "die Hälfte" : `ein ${FRAC_WORD[d]}`);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const NAMES_K8 = ["Lena", "Ben", "Mia", "Tim", "Hanna", "Ole", "Emma", "Finn", "Aylin", "Jonas", "Nele", "Paul", "Ida", "Luca", "Greta", "Milan"];

import { choiceM as choiceMessages } from "./util-f7-k3b";

/**
 * Auswahl mit Rückmeldung je falscher Option (Meldungen in der Reihenfolge der Ablenker); Reihenfolge der Optionen wird gemischt.
 */
export function choose(rng: Rng, right: string, wrongs: string[], msgs: string[]): Content {
  // Die richtige Option darf nicht allein die längste oder kürzeste sein: Ablenker sind inhaltlich gleichwertig und unterschiedlich lang.
  const map = new Map(wrongs.map((x, i) => [x, i]));
  return choiceMessages(rng, right, wrongs, (o) => msgs[map.get(o) ?? -1] ?? "Prüfe die Aussage noch einmal an den Zahlen der Aufgabe.", wrongs.length + 1);
}

/**
 * Auswahl mit neuem Wortlaut, deren Fingerabdruck wie bei der früheren Fassung bleibt (keyAs): `right` und `wrongs` sind die
 * früheren Texte. Nur für reine Umformulierungen.
 */
export const keyedChoice = (node: Content, right: string, wrongs: string[]): Content =>
  ({ ...node, keyAs: [{ t: "choice", options: [right, ...wrongs], answer: [0] } as Content] });

import type { SelectGap } from "../types";
import { shuffle } from "./util-f7-k3a";

/** Auswahl im Text mit gemischter Reihenfolge; msg liefert die Rückmeldung je falscher Option */
export function selectMix(rng: Rng, options: string[], right: number, msg: (option: string) => string): SelectGap {
  const order = shuffle(rng, options.map((_, i) => i));
  const opts = order.map((i) => options[i]);
  const ans = order.indexOf(right);
  return { gap: "select", options: opts, answer: ans, mistakes: opts.flatMap((o, i) => (i === ans ? [] : [{ option: i, message: msg(o) }])) };
}
