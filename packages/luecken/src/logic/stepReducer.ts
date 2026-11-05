// Reine Fortschreibungen eines Schrittlaufs durch Eingaben (Zustand -> neuer Zustand).
import { type GapInput } from "@app/src/content";
import { type Edit } from "../ui/content/caret";
import { type StepRun } from "./stepRun";

/** Eingabe eines Felds ändern: Markierung weg, Rückmeldung zur alten Eingabe fällt weg, Kette: abgelehnte Zeile zählt als Fehlversuch */
export function withInput(item: StepRun, index: number, input: GapInput): StepRun {
  const inputs = [...item.inputs];
  const old = inputs[index];
  inputs[index] = input;
  const marks = [...item.marks];
  marks[index] = null;
  // Umformungskette: die erste abgelehnte Zeile (Stufe 3) zählt als Fehlversuch – richtig fertig heißt dann „selbst verbessert“
  const slipped = input.kind === "eqchain" && (input.slips ?? 0) > (old?.kind === "eqchain" ? old.slips ?? 0 : 0);
  // Auswahl geändert: die Rückmeldung zur alten Wahl verschwindet (sie würde sonst zur neuen Wahl gelesen)
  const picked = input.kind === "choice" || input.kind === "select";
  const staleRemark = picked && item.feedback?.tone === "remark" && (item.feedback.at === undefined || item.feedback.at === index);
  const feedback = item.feedback?.tone === "info" || staleRemark ? null : item.feedback;
  const stale = picked && item.mode === "edit" && item.failed ? { failed: undefined, cardGap: null, showWhy: false } : {};
  return { ...item, inputs, marks, errors: slipped ? Math.max(item.errors, 1) : item.errors, feedback, ...stale };
}

/** Text eines Felds (Zahl, Term, Gleichung, Intervall, Teilfeld der Kette) ersetzen; Art ohne Text: unverändert */
export function withText(item: StepRun, index: number, edit: Edit, sub?: string): StepRun {
  const inputs = [...item.inputs];
  const old = inputs[index];
  if (!old) return item;
  if (old.kind === "eqchain") inputs[index] = { ...old, ...(sub === "line" ? { line: edit.text } : { op: edit.text }), note: null };
  else if (old.kind === "number" || old.kind === "term" || old.kind === "equation" || old.kind === "interval") inputs[index] = { ...old, text: edit.text };
  else return item;
  const marks = [...item.marks];
  marks[index] = null;
  return { ...item, inputs, marks, feedback: item.feedback?.tone === "info" ? null : item.feedback };
}
