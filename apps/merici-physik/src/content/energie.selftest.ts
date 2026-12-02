// Fachsprache-Prüfung für alle Aufgaben des Kapitels „Energie“ (docs/physik/MATERIAL-ENERGIE-7.md, Abschnitt 2.3): Wörter, die im
// Unterricht nicht vorkommen, stehen in keinem erzeugten Text; „Reibung“ steht nur in Erklärungen (Tipp, Lösungsweg, Rückmeldung)
// und im Wissenskasten, nie in der Aufgabenstellung (dort heißt es „wie in echt“). Aufgerufen von taskcheck.ts für jede Aufgabe.
import { FORBIDDEN } from "./blocks/energie-45-util";
import type { Task } from "./types";

/** Übungen des Kapitels „Energie“, Abschnitte 4 und 5 (hier gilt: in Aufgaben nie „Reibung“) */
const OWN = new Set(["abknickende-pfeile", "erwuenscht-oder-umgebung", "wo-ist-die-energie", "konten-zeichnen", "konten-lesen", "energieerhaltung"]);

/** Übungen, die verbotene Wörter ausdrücklich nennen (eigene Prüfung in physiksprache.selftest.ts) */
const QUOTING = new Set<string>();

/** Schlüssel, deren Texte Erklärungen sind (dort darf „Reibung“ stehen) */
const EXPLAIN_KEYS = new Set(["hint", "explanation", "worked", "mistakes", "why", "message", "rule", "next", "short", "tag", "nextShow", "hintShow", "calc", "title"]);

/** Sprechblase im Klassenchat („Wer hat recht?“): Alltagswörter und Wörter, die im Unterricht nicht vorkommen, sind dort ausdrücklich erlaubt, sonst nirgends */
export const isBubble = (node: unknown): boolean => !!node && typeof node === "object" && (node as { t?: unknown }).t === "text" && (node as { bubble?: unknown }).bubble === true;

function collect(node: unknown, out: string[], skip: Set<string>) {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) node.forEach((item) => collect(item, out, skip));
  else if (isBubble(node)) return;
  else if (node && typeof node === "object") for (const [key, value] of Object.entries(node)) if (!skip.has(key)) collect(value, out, skip);
}

/** Probleme der Fachsprache einer Aufgabe (leer = in Ordnung) */
export function energieSprachProblems(task: Pick<Task, "blockId" | "intro" | "steps">): string[] {
  const bad: string[] = [];
  if (QUOTING.has(task.blockId)) return bad;
  const all: string[] = [];
  collect([task.intro, task.steps], all, new Set());
  for (const text of all) {
    const hit = FORBIDDEN.exec(text);
    if (hit) bad.push(`Fachsprache: „${hit[0]}“ kommt im Unterricht nicht vor (in „${text.slice(0, 60)}“)`);
  }
  if (OWN.has(task.blockId)) {
    const prompt: string[] = [];
    collect(task.intro, prompt, EXPLAIN_KEYS);
    for (const step of task.steps) { prompt.push(step.instruction); collect(step.content, prompt, EXPLAIN_KEYS); }
    for (const text of prompt) if (/Reibung/i.test(text)) bad.push(`Fachsprache: „Reibung“ nur in Erklärungen, in Aufgaben „wie in echt“ (in „${text.slice(0, 60)}“)`);
  }
  return bad;
}
