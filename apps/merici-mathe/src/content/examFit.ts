// Eignung einer Aufgabe für den Test (rein): Im Test gibt es keine Rückmeldung, ein späterer Schritt darf also nicht verraten,
// was ein früherer als Antwort verlangt (z. B. „Mache die Probe: Setze x = 17 ein“, wenn x in Schritt 1 gesucht war).
// Vorsichtig gebaut: lieber eine Warnung zu wenig. Gezählt werden nur Zahlen mit mindestens zwei Ziffern, keine Zehnerpotenzen,
// die im Text späterer Schritte stehen, aber weder in der Einleitung noch in einem früheren Schritttext (dort gegeben).
import { collectGaps, solutionInput, type Step, type Task } from "./index";

/** alle Texte eines Schritts außer den Lücken selbst (dort steht die Lösung) und den Hilfen */
function collectStrings(node: unknown, out: string[]) {
  if (typeof node === "string") { out.push(node); return; }
  if (Array.isArray(node)) { node.forEach((item) => collectStrings(item, out)); return; }
  if (node && typeof node === "object") {
    const object = node as Record<string, unknown>;
    if ("gap" in object || object.t === "choice" || object.t === "eqchain" || object.t === "sort" || object.t === "match") return;
    for (const [key, value] of Object.entries(object)) {
      if (key === "explanation" || key === "worked" || key === "hint" || key === "hints" || key === "solution") continue;
      collectStrings(value, out);
    }
  }
}

const numbersIn = (texts: readonly string[]) => new Set((texts.join(" ").match(/\d+(?:[.,]\d+)?/g) ?? []).map((value) => value.replace(".", ",")));

/** Zahlen im Text des Schritts: mit allem Inhalt (bekannt, also zu Recht ausgenommen) bzw. nur in der Aufgabenstellung (verräterisch) */
function stepNumbers(step: Step): Set<string> {
  const texts: string[] = [];
  collectStrings(step.instruction, texts);
  collectStrings(step.content, texts);
  return numbersIn(texts);
}
const instructionNumbers = (step: Step) => numbersIn([step.instruction]);

/** Zehnerpotenz (10, 100, 0,1 …): kommt zu oft von selbst vor */
const isPowerOfTen = (text: string) => /^10*$/.test(text.replace(/\D/g, "").replace(/^0+/, ""));

/** Verrät ein späterer Schritt die Antwort eines früheren? */
export function laterStepGivesAway(task: Pick<Task, "intro" | "steps">): boolean {
  if (task.steps.length < 2) return false;
  const introTexts: string[] = [];
  collectStrings(task.intro, introTexts);
  const known = numbersIn(introTexts);
  const perStep = task.steps.map(stepNumbers);
  // Nur die Aufgabenstellung späterer Schritte zählt: In Tabellen und Formeln stehen Zahlen aus vielen Gründen (zu viele Fehlalarme)
  const asked = task.steps.map(instructionNumbers);
  for (let at = 0; at < task.steps.length - 1; at++) {
    perStep[at].forEach((value) => known.add(value));
    const answers = collectGaps(task.steps[at]).flatMap((gap) => {
      if ("gap" in gap && gap.gap === "number" && (gap.free || gap.optional || gap.blank)) return [];
      const input = solutionInput(gap);
      return input.kind === "number" ? [input.text.replace(".", ",")] : [];
    });
    for (const answer of answers) {
      if (answer.replace(/\D/g, "").length < 2 || isPowerOfTen(answer) || known.has(answer)) continue;
      for (let later = at + 1; later < task.steps.length; later++) if (asked[later].has(answer)) return true;
    }
  }
  return false;
}
