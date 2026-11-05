// Selbsttest für Formeln (von selftest.ts aufgerufen): jede Formel einer Aufgabe mit throwOnError setzen, Lücken-Nummern
// prüfen, keine Fehlerstelle (\err) in Aufgaben – sie würde die Lösung verraten.

import { collectGaps, type AnyGap } from "@app/src/content/check";
import { renderMath } from "./math";
import type { Content, MathContent, Task } from "@app/src/content/types";

const DOLLAR = /\$([^$\n]+)\$/g;

/**
 * Verschlucktes „\;“ (in einem normalen Template-String wird aus `\;` ein einfaches „;“): „;\Rightarrow“, „, ;“ oder ein
 * „;“ direkt vor einem Abstands-/Pfeilbefehl. Ein Semikolon als Trenner („L = \{1; 2\}“) bleibt erlaubt.
 */
export const SWALLOWED_SPACE = /(?<!\\);\s*\\(Rightarrow|Leftrightarrow|Leftarrow|quad|qquad|text|;|,)|,\s*;(?!\s*\d)|(?<!\\);\s*$/;

function render(where: string, tex: string, fail: (where: string, message: string) => void) {
  if (SWALLOWED_SPACE.test(tex)) fail(where, `verschlucktes „\\;“ (Template-String ohne String.raw?): „${tex.slice(0, 80)}“`);
  try {
    const html = renderMath(tex, { throwOnError: true });
    if (/<merror|color:#b22222/.test(html)) fail(where, `Formel mit unbekanntem Befehl: ${tex.slice(0, 80)}`);
    if (/data-slot/.test(html) && /\\slot/.test(tex) === false) fail(where, "data-slot ohne \\slot");
  } catch (error) {
    fail(where, `Formel lässt sich nicht setzen (${(error as Error).message.slice(0, 80)}): ${tex.slice(0, 80)}`);
  }
}

function checkNode(where: string, node: MathContent, inTask: boolean, fail: (where: string, message: string) => void) {
  render(where, node.tex, fail);
  const indices = [...node.tex.matchAll(/\\slot\{(\d+)\}/g)].map((match) => Number(match[1]));
  const count = node.slots?.length ?? 0;
  if (indices.length !== count || indices.some((value, i) => value !== i)) {
    fail(where, `\\slot-Nummern ${JSON.stringify(indices)} passen nicht zu ${count} Lücke(n) (0, 1, 2 … aufsteigend, je einmal)`);
  }
  if (inTask && /\\err\b/.test(node.tex)) fail(where, "\\err (Fehlerstelle) in einer Aufgabe – nur in Lösungswegen erlaubt (sonst \\mk + mark)");
}

/** alle Texte (ohne Lösungswege) eines Knotens */
function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => strings(item, out));
  else if (value && typeof value === "object") for (const [key, item] of Object.entries(value)) if (key !== "tex") strings(item, out);
  return out;
}

function checkTexts(where: string, texts: readonly string[], fail: (where: string, message: string) => void) {
  for (const text of texts) {
    if (!text.includes("$")) continue;
    for (const match of text.matchAll(DOLLAR)) render(where, match[1], fail);
    if ((text.match(/\$/g)?.length ?? 0) % 2) fail(where, `ungerade Zahl von $ in „${text.slice(0, 60)}“ – $ begrenzt eine Formel; Geld als „5 €“ schreiben`);
  }
}

const mathNodes = (content: readonly Content[] | undefined) => (content ?? []).filter((node): node is MathContent => node.t === "math");

/** prüft alle Formeln einer Aufgabe */
export function checkTaskMath(where: string, task: Task, fail: (where: string, message: string) => void) {
  const marks = new Set<string>();
  const collectMarks = (tex: string) => { for (const match of tex.matchAll(/\\mk\{([^}]*)\}/g)) marks.add(match[1]); };
  for (const node of mathNodes(task.intro)) { checkNode(`${where} Einleitung`, node, true, fail); collectMarks(node.tex); }
  checkTexts(`${where} Einleitung`, strings(task.intro), fail);
  task.steps.forEach((step, index) => {
    const at = `${where} Schritt ${index + 1}`;
    for (const node of mathNodes(step.content)) { checkNode(at, node, true, fail); collectMarks(node.tex); }
    checkTexts(at, [step.instruction, step.hint, step.explanation, ...strings(step.content), ...strings(step.hintShow)], fail);
    for (const line of step.worked ?? []) {
      if (line.math) render(`${at} Lösungsweg`, line.math, fail);
      if (line.math && /\\slot/.test(line.math)) fail(`${at} Lösungsweg`, "Lücke (\\slot) im Lösungsweg");
      checkTexts(`${at} Lösungsweg`, [line.text, line.title ?? "", ...(line.calc ?? [])], fail);
      for (const node of mathNodes(line.show)) checkNode(`${at} Lösungsweg`, node, false, fail);
    }
    // mark verweist auf eine vorhandene Stelle
    for (const gap of collectGaps(step) as AnyGap[]) {
      for (const mistake of (gap as { mistakes?: { mark?: string }[] }).mistakes ?? []) {
        if (mistake.mark && !marks.has(mistake.mark)) fail(at, `mark „${mistake.mark}“ ohne \\mk{${mistake.mark}}{…} in Einleitung/Schritt`);
      }
    }
  });
}
