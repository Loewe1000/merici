// Fehlerkarte: Inhalt zu einer falschen Lücke, welche Lücke die Karte bekommt, welche Felder dazugehören; Tipp-Bild.
import { type AnyGap } from "../content/check";
import { type Content, type GapInput, type GapVerdict, type Step, type TermGap } from "../content/types";
import { mistakeCode } from "../content/mistakeCode";
import { type GapMark } from "../ui/content/gaps";
import { hitPrefix, ownText, repeats } from "../ui/worked";
import { type CardDetail } from "@schule/kern/src/ui/kit/FeedbackCard";

export function pickWhy(verdicts: readonly GapVerdict[], status: "error" | "remark", active: number | null): string | undefined {
  const whyOf = (verdict: GapVerdict | undefined) => (verdict && verdict.status === status && "why" in verdict && verdict.why ? verdict.why : undefined);
  // gehört das bevorzugte Feld selbst zu den Fehlern, nur SEIN why – sonst passte die Erklärung nicht zur Meldung
  const own = active !== null ? verdicts[active] : undefined;
  if (own && own.status === status) return whyOf(own);
  return verdicts.map(whyOf).find(Boolean);
}

/** Fehlerart eines Verdikts (nur Fehler) */
export const codeOf = (verdict: GapVerdict | undefined): string | null => (verdict && verdict.status === "error" ? mistakeCode(verdict) : null);

/** Bild für „Noch ein Tipp“: hintShow des Schritts, sonst das erste Bild zu einem erwarteten Fehler (beide ohne Lösung) */
export function hintPicture(step: Step, gaps: readonly AnyGap[]): Content[] | null {
  if (step.hintShow?.length) return step.hintShow;
  for (const gap of gaps) {
    const mistakes = (gap as { mistakes?: { nextShow?: Content[] }[] }).mistakes;
    const found = Array.isArray(mistakes) ? mistakes.find((mistake) => mistake.nextShow?.length) : undefined;
    if (found?.nextShow) return found.nextShow;
  }
  return null;
}

/**
 * Inhalt der Fehlerkarte zu einer falschen Lücke (null = kein Fehler). Was schon dasteht, wird nicht wiederholt
 * (why = message, rule steckt im why, next = rule). Unbekannter Fehler: nur „Deine 10 stimmt noch nicht.“ – der Tipp S1
 * wird hier nie als „So kommst du weiter“ wiederholt.
 */
export function cardDetail(step: Step, gaps: readonly AnyGap[], inputs: readonly GapInput[], verdicts: readonly GapVerdict[], index: number): CardDetail | null {
  const gap = gaps[index];
  const verdict = verdicts[index];
  if (!gap || !verdict || verdict.status !== "error") return null;
  const own = ownText(gap, inputs[index]);
  const input = inputs[index];
  // Feld, das leer bleiben muss: vor dem 2. Versuch nicht verraten, DASS es leer bleibt – nur, dass hier etwas nicht
  // passt. Ausnahme: eine führende 0 – dafür liefert der Inhalt eine eigene Regel („keine 0 davor“).
  const leadingZero = input?.kind === "number" && input.text.trim() === "0";
  if ("gap" in gap && gap.gap === "number" && gap.blank && !gap.blankMistake?.open && !(leadingZero && verdict.message)) {
    return { message: "In dieser Spalte stimmt etwas nicht.", own };
  }
  // Zahl/Term: „Deine 10 …“, Auswahl: „Deine Wahl „größer“ …“, Sortieren/Zuordnen: „Deine Reihenfolge …“ (nicht „Deine größer“)
  const prefix = hitPrefix(gap, input);
  const message = verdict.message || (prefix ? `${prefix} stimmt noch nicht.` : own ? `Deine ${own} stimmt noch nicht.` : "Das stimmt noch nicht.");
  // „So kommst du weiter“: nur ein eigener nächster Handgriff, nie der Tipp des Schritts – S1 und S3 bleiben getrennt
  const next = verdict.next && !repeats(verdict.next, message, step.hint) ? verdict.next : undefined;
  // „Warum?“ nur mit Neuem (nicht dasselbe wie Satz, „So kommst du weiter“ oder Tipp)
  const why = verdict.why && !repeats(verdict.why, message, next, step.hint) ? verdict.why : undefined;
  const rule = verdict.rule && !repeats(verdict.rule, message, why, next, step.hint) ? verdict.rule : undefined;
  // Mehrfachauswahl: die gewählten Optionen neutral zeigen (welche davon falsch ist, verrät die Karte nicht)
  const neutral = "t" in gap && gap.t === "choice" && !!gap.multiple;
  // Term wie im Eingabefeld setzen (Wurzelzeichen, gestapelter Bruch) statt über die Formelerkennung des Satzes
  const ownTerm = (input?.kind === "term" || input?.kind === "equation") && "gap" in gap && (gap.gap === "term" || gap.gap === "equation")
    ? { text: input.text, exp: !!(gap as TermGap).exp, stack: !!(gap as TermGap).fraction } : undefined;
  return { message, why, tag: why || rule ? verdict.tag : undefined, rule, next, nextShow: verdict.nextShow, own, ownTerm, neutral };
}

/** Felder, die zur Fehlerkarte gehören: gleicher Code; Felder ohne Befund (neutral) gehören zur größten Gruppe */
export function cardGroup(verdicts: readonly GapVerdict[], marks: readonly GapMark[], cardGap: number): number[] {
  const errorFields = marks.flatMap((mark, index) => (mark === "error" ? [index] : []));
  const code = codeOf(verdicts[cardGap]);
  if (!code) return errorFields.filter((index) => index === cardGap || !codeOf(verdicts[index]));
  const same = errorFields.filter((index) => codeOf(verdicts[index]) === code);
  const uncoded = errorFields.filter((index) => !codeOf(verdicts[index]));
  return same.length >= 2 || uncoded.length ? [...new Set([cardGap, ...same, ...uncoded])] : [cardGap];
}

/** Wie viele Felder der Gruppe denselben Fehler haben wie das Kartenfeld: gleiche Fehlerart UND gleiche Meldung (nicht nur zufällig in der Gruppe) */
export function sameFaultCount(verdicts: readonly GapVerdict[], group: readonly number[], cardGap: number): number {
  const code = codeOf(verdicts[cardGap]);
  if (!code) return 0;
  const own = verdicts[cardGap];
  const message = own?.status === "error" ? own.message ?? "" : "";
  return group.filter((index) => {
    const verdict = verdicts[index];
    return codeOf(verdict) === code && (verdict?.status === "error" ? verdict.message ?? "" : "") === message;
  }).length;
}

/** Lücke, zu der die (eine) Fehlerkarte gehört: das erste falsche Feld in Eingabe-Reihenfolge, bevorzugt mit gezielter Meldung und häufigster Fehlerart */
export function pickCardGap(verdicts: readonly GapVerdict[], padGaps: readonly number[]): number | undefined {
  const errorIndices = verdicts.flatMap((verdict, index) => (verdict.status === "error" ? [index] : []));
  const ordered = [...padGaps.filter((index) => errorIndices.includes(index)), ...errorIndices.filter((index) => !padGaps.includes(index))];
  const hasMessage = (index: number) => { const verdict = verdicts[index]; return verdict?.status === "error" && !!verdict.message; };
  // gleiche Fehler zuerst: die häufigste Fehlerart bekommt die Karte (ein Denkfehler statt vieler Einzelfehler)
  const counts = new Map<string, number>();
  for (const index of ordered) { const code = codeOf(verdicts[index]); if (code) counts.set(code, (counts.get(code) ?? 0) + 1); }
  const top = [...counts].sort((a, b) => b[1] - a[1])[0];
  return (top && top[1] >= 2 ? ordered.find((index) => codeOf(verdicts[index]) === top[0]) : undefined) ?? ordered.find(hasMessage) ?? ordered[0];
}
