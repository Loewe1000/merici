// Prüfung eines Schritts vor dem Eintragen: leere Felder nachfragen oder Befunde je Lücke (rein).
import { type AnyGap, checkStep } from "../content/check";
import { type Content, type EqChain, type GapInput, type GapVerdict, type Step } from "../content/types";
import { solsetParts } from "../content/formats";
import { chainIsEval } from "./chain";
import { inputEmpty } from "./inputEmpty";
import { digitHole, reorderGuard } from "./tafel";
import { lueckenNodes } from "../registry";

/** Ergebnis der Prüfung eines Schritts: Rückfrage zu leeren Feldern (nichts wird gezählt) oder die Befunde je Lücke */
export type Evaluation =
  | { kind: "ask"; text: string; empty: { count: number; blankish: boolean } }
  | { kind: "verdicts"; verdicts: GapVerdict[] };

/**
 * Prüfung eines Schritts, noch ohne etwas einzutragen. answerFields = Felder, die eine Antwort sind (nicht Notiz/optional);
 * blankish = Aufgabe hat Felder, die leer bleiben müssen; force = „Trotzdem prüfen“.
 */
export function evaluateStep(step: Step, gaps: readonly AnyGap[], inputs: readonly GapInput[], answerFields: readonly number[], blankish: boolean, force: boolean): Evaluation {
  let verdicts = reorderGuard(step, gaps, inputs, checkStep(step, inputs));
  // Leere Felder zählen als Antwort „leer“. Nachgefragt wird nur, wenn gar nichts eingetragen ist bzw. (Tafeln mit
  // Feldern, die leer bleiben) ein leeres Feld rechts von einer Ziffer liegt – beides verrät nichts über die Lösung.
  const emptyFields = answerFields.filter((index) => inputEmpty(inputs[index]) === true);
  const incomplete = verdicts.some((verdict) => verdict.status === "empty");
  if (!force && emptyFields.length > 0) {
    const pointish = emptyFields.every((index) => { const input = inputs[index]; return input?.kind === "curve" || input?.kind === "unitpoint" || input?.kind === "hist" || input?.kind === "boxplot" || input?.kind === "point" || input?.kind === "gridpoint" || input?.kind === "bar" || input?.kind === "angle" || !!lueckenNodes().pointish?.(input); });
    let text: string | null = null;
    if (blankish) {
      if (emptyFields.length === answerFields.length || digitHole(step, gaps, inputs)) text = "Zwischen oder hinter deinen Ziffern ist ein Feld leer.";
    } else if (incomplete) {
      // Lösungsmengen-Feld ganz leer: auf „L = { }“ hinweisen statt „Felder leer“ (verrät nichts, der Knopf ist immer da)
      const emptySolset = step.content.some((node) => node.t === "solset" && !node.noEmpty && solsetParts(node).fields.every((gap) => { const index = gaps.indexOf(gap); return index >= 0 && inputEmpty(inputs[index]) === true; }));
      const emptyChain = emptyFields.some((index) => inputs[index]?.kind === "eqchain");
      const termChain = emptyFields.some((index) => (gaps[index] as Content).t === "eqchain" && chainIsEval(gaps[index] as EqChain));
      text = emptySolset ? "Trag Lösungen ein oder wähle „L = { }“." : emptyChain ? (termChain ? "Schreib die erste Zeile." : "Fang mit der ersten Umformung an.") : lueckenNodes().emptyHint?.(emptyFields.map((index) => inputs[index]), emptyFields.map((index) => gaps[index])) ?? (pointish ? "Setz erst einen Punkt." : null) ?? `Noch ${emptyFields.length} ${emptyFields.length === 1 ? "Feld" : "Felder"} leer.`;
    }
    if (text) {
      return { kind: "ask", text, empty: { count: emptyFields.length, blankish } };
    }
  }
  // Teilweise ausgefüllt (Kette mit freiem Platz, unbeschriftete Pfeile): sagen, was fehlt, nie als Fehlversuch zählen
  if (!force) {
    const partial = answerFields.filter((index) => inputEmpty(inputs[index]) !== true && lueckenNodes().incomplete?.(gaps[index], inputs[index]));
    if (partial.length > 0) return { kind: "ask", text: lueckenNodes().incomplete!(gaps[partial[0]], inputs[partial[0]])!, empty: { count: partial.length, blankish: false } };
  }
  // Zuordnung, Sortieren und Tabellen ohne vollständige Belegung („leer“ hat dort keine Textform): nicht als Fehlversuch zählen,
  // sondern sagen, was fehlt – sonst reagiert „Prüfen“ nur mit einer Fehlerkarte zu einer halb ausgefüllten Antwort
  if (!force) {
    const open = answerFields.filter((index) => verdicts[index]?.status === "empty" && inputEmpty(inputs[index]) === null);
    if (open.length > 0) {
      const kinds = new Set(open.map((index) => inputs[index]?.kind));
      const text = kinds.size === 1 && kinds.has("sort") ? "Ordne zuerst alle Kärtchen ein." : "Fülle zuerst jede Zeile aus.";
      return { kind: "ask", text, empty: { count: open.length, blankish: false } };
    }
  }
  // leer gelassene Pflichtfelder gelten als Antwort (falsch) – ohne Meldung
  // (mit eigener Meldung, wo die Aufgabe eine hat – z. B. die fehlende Null bis zur Zielspalte)
  verdicts = verdicts.map((verdict) => (verdict.status === "empty" ? { ...verdict, status: "error" } : verdict));
  return { kind: "verdicts", verdicts };
}
