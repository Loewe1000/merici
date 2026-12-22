// Stille Prüfung eines Schritts für die Testansicht (ui/ExamTask.tsx): bewertet die Eingaben, zeigt dem Kind aber nichts davon.
// Gleiche Prüf-Logik wie der Übungsablauf (checkStep, reorderGuard, evaluateStep), nur ohne Rückfragen, Marken und Versuche.
import { type GapInput, type GapVerdict, type NumberGap, type Step } from "../content/types";
import { chainOptionalGaps, checkStep, collectGaps } from "../content/check";
import { mistakeCode } from "../content/mistakeCode";
import { type CheckLog } from "@app/src/shared/api-types";
import { evaluateStep } from "./evaluateStep";
import { inputEmpty } from "./inputEmpty";
import { padPlan } from "./padPlan";
import { reorderGuard } from "./tafel";

export interface ExamStepState {
  /** Urteile je Lücke, roh (leere Felder bleiben „empty“, es wird nichts umgedeutet) */
  verdicts: GapVerdict[];
  /** mindestens ein Antwortfeld ist belegt */
  touched: boolean;
  /** Schritt ist ausgefüllt (egal ob richtig): der nächste darf erscheinen */
  filled: boolean;
}

/** Felder, die eine Antwort sind (nicht Notiz/optional/leer zu lassen); wie useGapFocus.answerFields */
function answerFieldsOf(step: Step, gaps: ReturnType<typeof collectGaps>): number[] {
  const padGaps = padPlan(step, gaps).order;
  const optional = chainOptionalGaps(step);
  const counts = (index: number) => {
    const gap = gaps[index] as NumberGap;
    return !("gap" in gap && gap.gap === "number" && (gap.free || gap.optional || gap.blank)) && !optional.has(index);
  };
  return gaps.map((_, index) => index).filter((index) => !padGaps.includes(index) || counts(index));
}

export function examStepState(step: Step, inputs: readonly GapInput[]): ExamStepState {
  const gaps = collectGaps(step);
  const fields = answerFieldsOf(step, gaps);
  const blankish = gaps.some((gap) => "gap" in gap && gap.gap === "number" && !!gap.blank);
  const verdicts = reorderGuard(step, gaps, inputs, checkStep(step, inputs));
  const given = (index: number) => {
    const empty = inputEmpty(inputs[index]);
    // Arten ohne „leer“ (Sortieren, Zuordnen, Tabellen): belegt, sobald die Prüfung nicht „leer“ sagt
    return empty === false || (empty === null && verdicts[index]?.status !== "empty");
  };
  const touched = fields.some(given);
  // dieselbe Rückfrage-Logik wie „Prüfen“, aber nur als Ja/Nein: „ask“ = noch nicht ausgefüllt
  const filled = evaluateStep(step, gaps, inputs, fields, blankish, false).kind === "verdicts";
  return { verdicts, touched, filled };
}

/** Protokoll der stillen Prüfung (Form wie im Übungsablauf; leere Felder bleiben „empty“ ohne Fehlercode) */
export function examCheckLog(verdicts: readonly GapVerdict[], inputs: readonly GapInput[], at: string): CheckLog {
  return {
    inputs: inputs.map((input) => structuredClone(input)),
    status: verdicts.map((verdict) => verdict.status),
    at,
    codes: verdicts.map((verdict) => (verdict.status === "error" || verdict.status === "remark" ? mistakeCode(verdict) : null)),
    targeted: verdicts.map((verdict) => verdict.status === "error" && !!(verdict as { message?: string }).message),
  };
}
