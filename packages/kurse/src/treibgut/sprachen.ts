/** Treibgut: dieselben Sprachen wie in den anderen Kursen. Text steht in Python oder JavaScript, Blöcke werden als Python gespeichert. */
import { fromCode, toCode } from "../course/code.ts";
import type { Task } from "../course/engine.ts";
import { FREIE_AUFGABE } from "./aufgabe.ts";

export type Sprache = "blocks" | "python" | "javascript";
export type Textsprache = Exclude<Sprache, "blocks">;
export const SPRACHEN: readonly { id: Sprache; label: string }[] = [{ id: "blocks", label: "Blöcke" }, { id: "python", label: "Python" }, { id: "javascript", label: "JavaScript" }];
export const spracheName = (s: Sprache): string => SPRACHEN.find((x) => x.id === s)!.label;

/** In welcher Textsprache ein Programm gespeichert ist */
export const textsprache = (s: Sprache | undefined): Textsprache => (s === "javascript" ? "javascript" : "python");
/** Übersetzt einen Programmtext. Wirft bei einem Fehler im Text. */
export function uebersetze(code: string, von: Textsprache, nach: Textsprache, task: Task = FREIE_AUFGABE): string {
  return von === nach || !code.trim() ? code : toCode(fromCode(code, von, task), nach);
}
/** Tun beide Texte dasselbe? (Kommentare und Leerzeilen zählen nicht) */
export function gleichesProgramm(a: string, vonA: Textsprache, b: string, vonB: Textsprache): boolean {
  if (vonA === vonB && a === b) return true;
  try { return toCode(fromCode(a, vonA, FREIE_AUFGABE), "python") === toCode(fromCode(b, vonB, FREIE_AUFGABE), "python"); } catch { return false; }
}
