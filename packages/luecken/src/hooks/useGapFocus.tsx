// Welches Feld ist dran: nächstes leeres Feld, Pfeile/Tab, „Trag zuerst etwas ein“, „Weiter eintragen“.
import { useMemo, useState } from "react";
import { type EquationGap, type IntervalGap, type NumberGap, type TermGap } from "../content/types";
import { chainOptionalGaps } from "../content/check";
import { chainEmpty } from "../content/eqchain";
import { useRoundState } from "./useRoundState";
import { inputEmpty } from "../logic/inputEmpty";
import { leadingEmpty } from "../logic/tafel";
import { lueckenNodes } from "../registry";


export function useGapFocus(s: ReturnType<typeof useRoundState>) {
  const { stepIdx, step, run, gaps, plan, padGaps, active, setActive, revealActive, setPadHidden, taskKey, editing, updateRun } = s;
  // Enter springt zum nächsten leeren Tastatur-Feld, im letzten Feld wird geprüft. Nur leer/gefüllt zählt, nie die
  // Lösung: Notizfelder und das Ganze eines Bruchs (optional) zählen nicht; ein mit Enter/→ leer verlassenes Feld gilt als
  // bewusst übersprungen.
  const [skipped, setSkipped] = useState<{ key: string; items: number[] }>({ key: "", items: [] });
  const stepKey = taskKey + ":" + stepIdx;
  const skippedNow = skipped.key === stepKey ? skipped.items : [];
  const isEmptyInput = (index: number) => {
    const input = run.inputs[index];
    return !input || ((input.kind === "number" || input.kind === "term" || input.kind === "equation" || input.kind === "interval") && input.text.trim() === "") || (input.kind === "eqchain" && chainEmpty(input));
  };
  // freie Zwischenzeile im Dreisatz: darf leer bleiben (direkt gerechnet) – „Prüfen“ prüft dann sofort
  const chainOptional = useMemo(() => chainOptionalGaps(step), [step]);
  const countsAsField = (index: number) => {
    const gap = gaps[index] as NumberGap | TermGap | EquationGap | IntervalGap;
    return !(gap.gap === "number" && (gap.free || gap.optional || gap.blank)) && !chainOptional.has(index);
  };
  /** Aufgabe hat Felder, die leer bleiben müssen → leere Felder dürfen „trotzdem“ geprüft werden (verrät nicht, welche) */
  const blankish = gaps.some((gap) => "gap" in gap && gap.gap === "number" && !!gap.blank);
  const leading = blankish ? leadingEmpty(step, gaps, run.inputs) : new Set<number>();
  const pending = padGaps.filter((index) => countsAsField(index) && isEmptyInput(index) && !skippedNow.includes(index) && !leading.has(index));
  const nextPending = (() => {
    const others = pending.filter((index) => index !== active);
    if (!others.length) return null;
    const position = active === null ? -1 : padGaps.indexOf(active);
    return [...padGaps.slice(position + 1), ...padGaps.slice(0, position + 1)].find((index) => others.includes(index)) ?? null;
  })();
  const goNext = () => {
    if (nextPending === null) return;
    if (active !== null && isEmptyInput(active)) setSkipped({ key: stepKey, items: [...skippedNow, active] });
    revealActive.current = true;
    setActive(nextPending);
  };
  /** nichts eingetragen bzw. kein Punkt gesetzt → „Prüfen“ noch aus (nur bei Eingaben, die „leer“ sein können) */
  const answerFields = gaps.map((_, index) => index).filter((index) => !padGaps.includes(index) || countsAsField(index));
  const nothingYet = editing && answerFields.length > 0 && answerFields.every((index) => inputEmpty(run.inputs[index]) === true);

  const move = (direction: 1 | -1, rowWise = false) => {
    if (!padGaps.length) return;
    const position = active === null ? -1 : padGaps.indexOf(active);
    // Pfeiltasten in einer Notizzeile der Division: ins Feld daneben
    const nav = rowWise && active !== null ? plan.rowNav.get(active) : undefined;
    const next = (direction === 1 ? nav?.right ?? nav?.next : nav?.left ?? nav?.prev) ?? padGaps[(position + direction + padGaps.length) % padGaps.length];
    revealActive.current = true;
    setActive(next);
    setPadHidden(false);
  };

  /** „Trag zuerst etwas ein“ ist antippbar: Fokus ins erste leere Feld, das Feld leuchtet kurz auf */
  const nudgeEmpty = () => {
    const first = padGaps.find((index) => countsAsField(index) && isEmptyInput(index));
    if (first !== undefined) { revealActive.current = true; setActive(first); setPadHidden(false); }
    window.setTimeout(() => {
      const field = document.querySelector<HTMLElement>(".step-box.current .is-active");
      if (!field) return;
      field.classList.add("nudge");
      window.setTimeout(() => field.classList.remove("nudge"), 1300);
    }, 60);
  };

  /** „Weiter eintragen“: zum ersten leeren Feld */
  const fillOn = () => {
    // erst die leeren Tastatur-Felder, sonst das erste leere Feld ohne Tastatur (Auswahl, Wortspeicher, Kette): nie ein Prüfen, das nichts tut
    const first = padGaps.find((index) => countsAsField(index) && isEmptyInput(index)) ?? answerFields.find((index) => !padGaps.includes(index) && inputEmpty(run.inputs[index]) === true);
    // Rückfall: nichts ist ganz leer, aber ein Feld ist unvollständig (z. B. Zahl ohne Einheit): dorthin, samt Fokus
    const halb = first !== undefined ? undefined : answerFields.find((index) => !!lueckenNodes().incomplete?.(gaps[index], run.inputs[index]));
    updateRun((item) => ({ ...item, feedback: null }));
    if (halb !== undefined) {
      window.setTimeout(() => {
        const field = document.querySelector<HTMLElement>(`.step-box.current [data-gap="${halb}"]`);
        if (!field) return;
        // Zahlfeld der Einheitenauswahl (öffnet die Einheiten) oder Schreibfeld (öffnet die Tastatur)
        const eingabe = field.querySelector<HTMLElement>("input.ew-zahl, math-field");
        if (eingabe) eingabe.focus();
        else field.scrollIntoView({ block: "nearest" });
        field.classList.add("nudge");
        window.setTimeout(() => field.classList.remove("nudge"), 1300);
      }, 60);
    }
    if (first !== undefined) {
      revealActive.current = true; setActive(first); setPadHidden(false);
      window.setTimeout(() => {
        const field = document.querySelector<HTMLElement>(`.step-box.current [data-gap="${first}"]`);
        if (!field) return;
        field.classList.add("nudge");
        window.setTimeout(() => field.classList.remove("nudge"), 1300);
      }, 60);
    }
  };
  return { skipped, setSkipped, stepKey, skippedNow, isEmptyInput, chainOptional, countsAsField, blankish, leading, pending, nextPending, goNext, answerFields, nothingYet, move, nudgeEmpty, fillOn } as const;
}
