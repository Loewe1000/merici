// Ablauf einer Aufgabe: Prüfen, Weiter zum nächsten Schritt, Ergebnis an den Rahmen melden, Tipp öffnen.
import { useEffect, useRef, useState } from "react";
import { type Content, type EqChain, type GapInput } from "../content/types";
import { collectGaps, stepStatus } from "../content/check";
import { mistakeCode } from "@app/src/content";
import { nextLine, remarkNext } from "../content/lines";
import { type ChainInput, chainDraft, chainSubmit } from "../content/eqchain";
import { nextShownStep } from "../content/steps";
import { type GapMark } from "../ui/content/gaps";
import { hitsOf } from "../ui/worked";
import { nextPraise } from "@schule/kern/src/ui/kit/praise";
import { useGapFocus } from "./useGapFocus";
import { useRoundState } from "./useRoundState";
import { pickCardGap, pickWhy } from "../logic/cardDetail";
import { chainIsEval } from "../logic/chain";
import { listMistakes } from "../logic/collectMistakes";
import { evaluateStep } from "../logic/evaluateStep";
import { firstField, padPlan } from "../logic/padPlan";
import { newRun, taskOutcome, type StepRun } from "../logic/stepRun";
import { lueckenResolve, type ResolveJob, type ResolveOutcome } from "../registry";
import { isOpenVerdict, okResult, settleResolve } from "../logic/resolve";

export function useStepRunner(s: ReturnType<typeof useRoundState> & ReturnType<typeof useGapFocus>) {
  const { embed, autoHint, task, stepIdx, setStepIdx, runs, setRuns, step, run, gaps, padGaps, active, setActive, hintLevel, setHintLevel, recordedRef, revealCard, revealActive, praiseRef, narrow, setPadHidden, foldAt, logRef, taskKey, stepLog, editing, conditionInputs, nextShown, isLastStep, activeChain, chainInput, updateRun, setInput, blankish, nextPending, goNext, answerFields, fillOn } = s;
  /** Hauptknopf/Enter: Enter während der Eingabe erst zum nächsten leeren Feld, dann „Prüfen“ */
  /** Termwert-Kette mit Entwurf (getippt, noch nicht eingetragen); -1 = keine */
  const evalDraft = gaps.findIndex((gap, index) => (gap as Content).t === "eqchain" && chainIsEval(gap as EqChain) && run.inputs[index]?.kind === "eqchain" && chainDraft(run.inputs[index] as ChainInput));
  const checkAfterSubmit = useRef(false);
  // Auflösung vor dem Prüfen (optionaler Haken, nur Physik-Freitext): läuft höchstens eine; veraltete Antworten werden verworfen
  const [resolving, setResolving] = useState(false);
  const resolvingRef = useRef(false);
  const resolveSeq = useRef(0);
  const latestRun = useRef(run);
  latestRun.current = run;
  useEffect(() => { resolveSeq.current += 1; resolvingRef.current = false; setResolving(false); return () => { resolveSeq.current += 1; }; }, [taskKey, stepIdx]);
  useEffect(() => {
    if (!checkAfterSubmit.current) return;
    checkAfterSubmit.current = false;
    check();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.inputs]);
  const primary = (fromKeyboard = false) => {
    // offene Leer-Zeile: „Prüfen“ führt zum ersten leeren Feld und verbraucht nie einen Versuch; nur wo leere Felder erlaubt sind (blankish),
    // wirkt es wie „Trotzdem prüfen“ (nie ein toter Knopf)
    if (editing && run.feedback?.empty) { if (blankish) check(true); else fillOn(); }
    // Umformungskette mit Entwurf: Enter/Hauptknopf formt um (geprüft wird erst die fertige Kette)
    else if (editing && activeChain && chainInput && chainDraft(chainInput)) {
      const next = chainSubmit(activeChain, chainInput);
      setInput(active!, next);
      // Termwert-Kette: „Prüfen“ trägt einen offenen Entwurf zuerst als Zeile ein (Enter nur das) und prüft dann gleich
      if (chainIsEval(activeChain) && !fromKeyboard && next.steps.length > chainInput.steps.length) checkAfterSubmit.current = true;
    }
    // Entwurf in einer Termwert-Kette, die gerade nicht aktiv ist (Feld verlassen): ebenso eintragen und prüfen
    else if (editing && evalDraft >= 0) {
      const gap = gaps[evalDraft] as EqChain, input = run.inputs[evalDraft] as ChainInput;
      const next = chainSubmit(gap, input);
      setInput(evalDraft, next);
      if (!fromKeyboard && next.steps.length > input.steps.length) checkAfterSubmit.current = true;
    }
    else if (editing && fromKeyboard && nextPending !== null) goNext();
    else advance();
  };

  /**
   * Nach einem Fehlversuch ist „Prüfen“ erst nach einer Änderung wieder wirksam: dieselbe Eingabe noch einmal zu prüfen
   * würde als 2. Versuch zählen und die Lösung öffnen, ohne dass das Kind etwas überlegt hat.
   */
  const unchanged = editing && run.errors === 1 && !!run.failed && JSON.stringify(run.inputs) === JSON.stringify(run.failed.inputs);

  function check(force = false) {
    if (!editing || resolvingRef.current) return;
    if (unchanged) {
      updateRun((item) => ({ ...item, feedback: { tone: "info", text: "Ändere zuerst etwas, dann prüfe noch einmal." } }));
      return;
    }
    // Haken des Fachs vor dem Prüfen (fehlt in Mathe): sofortiges Ergebnis oder asynchroner Auftrag
    const resolved = lueckenResolve()?.(step, gaps, run.inputs, force) ?? null;
    if (resolved && "run" in resolved) { startResolve(resolved, force); return; }
    if (resolved?.hint !== undefined) { applyHint(resolved); return; }
    finishCheck(force, resolved ? resolved.inputs : run.inputs);
  }

  /** nur ein Hinweis (kein Versuch): die Eingaben bleiben, die Rückmeldung steht in der Leiste */
  function applyHint(outcome: ResolveOutcome) {
    updateRun((item) => ({ ...item, inputs: outcome.inputs, feedback: { tone: "info", text: outcome.hint! } }));
  }

  function startResolve(job: ResolveJob, force: boolean) {
    const seq = ++resolveSeq.current;
    resolvingRef.current = true;
    setResolving(true);
    updateRun((item) => ({ ...item, feedback: { tone: "info", text: job.busy } }));
    settleResolve(job, JSON.stringify(run.inputs), () => resolveSeq.current === seq, () => latestRun.current).then((settled) => {
      if (settled.kind === "gone") return;
      resolvingRef.current = false;
      setResolving(false);
      if (settled.kind === "stale") updateRun((item) => (item.feedback?.text === job.busy ? { ...item, feedback: null } : item));
      else if (settled.kind === "hint") applyHint(settled.outcome);
      else finishCheck(force, settled.outcome.inputs);
    });
  }

  function finishCheck(force: boolean, inputs: GapInput[]) {
    const evaluation = evaluateStep(step, gaps, inputs, answerFields, blankish, force);
    if (evaluation.kind === "ask") {
      updateRun((item) => ({ ...item, feedback: { tone: "info", text: evaluation.text, empty: evaluation.empty } }));
      return;
    }
    const verdicts = evaluation.verdicts;
    const status = stepStatus(verdicts);
    stepLog(stepIdx).checks.push({
      inputs: inputs.map((input) => structuredClone(input)),
      status: verdicts.map((verdict) => verdict.status),
      at: new Date().toISOString(),
      codes: verdicts.map((verdict) => (verdict.status === "error" || verdict.status === "remark" ? mistakeCode(verdict) : null)),
      // je Lücke: falsch MIT gezielter Meldung (sonst nur „Deine … stimmt noch nicht.“) – für die Fehler-Auswertung der Admins
      targeted: verdicts.map((verdict) => verdict.status === "error" && !!verdict.message),
    });
    // Stimmt, aber noch nicht fertig (z. B. „fasse noch zusammen“): Zeile stehen lassen, darunter neu – fertige Seiten übernommen
    const line = status === "remark" ? nextLine(step, gaps, verdicts, inputs, run.lines?.length ?? 0) : null;
    if (line) {
      const log = stepLog(stepIdx);
      log.checks[log.checks.length - 1].newLine = true;
      updateRun((item) => ({
        ...item, inputs: line.inputs, marks: gaps.map(() => null), showWhy: false, failed: undefined, cardGap: null,
        lines: [...(item.lines ?? []), { row: line.row, inputs: item.inputs.map((input) => structuredClone(input)), open: line.open }],
        feedback: { tone: "remark", text: line.note, at: line.at, next: line.next },
      }));
      revealActive.current = true;
      setActive(line.at);
      setPadHidden(false);
      return;
    }
    const marks: GapMark[] = verdicts.map((verdict) => (verdict.status === "error" ? "error" : verdict.status === "remark" ? "remark" : verdict.status === "ok" && verdict.confirmed ? "ok" : null));
    if (status === "remark") {
      const message = verdicts.find((verdict) => verdict.status === "remark");
      // Anmerkung am Feld (bevorzugt am aktiven, sonst am ersten angemerkten Feld)
      const at = active !== null && verdicts[active]?.status === "remark" ? active : verdicts.findIndex((verdict) => verdict.status === "remark");
      const shown = verdicts[at] ?? message;
      updateRun((item) => ({ ...item, marks, showWhy: false, failed: undefined, cardGap: null, feedback: { tone: "remark", text: shown && "message" in shown && shown.message ? shown.message : "Schau noch einmal genau hin.", why: pickWhy(verdicts, "remark", active), at, next: shown && shown.status === "remark" ? shown.next ?? remarkNext(shown.message, shown.code) : undefined } }));
      return;
    }
    const attempt = { inputs: inputs.map((input) => structuredClone(input)), verdicts };
    let finished: StepRun;
    // Urteil steht aus (nur Freitext, Physik): weder Fehler noch richtig – kein Lob, zählt wie „im zweiten Versuch gelöst“
    const isOpen = (status as string) === "open";
    if (status === "ok" || isOpen) {
      let praise = "Selbst verbessert.";
      // Auswahl ohne Wertung (choice.free: Vorhersage, Vermutung): neutral („Notiert.“, Info-Zeichen), weder „Richtig“ noch Haken
      const unrated = gaps.length > 0 && gaps.every((gap) => "t" in gap && gap.t === "choice" && !!(gap as { free?: boolean }).free);
      if (unrated) praise = "Notiert.";
      else if (run.errors === 0 && !isOpen) praise = nextPraise(praiseRef);
      // richtig, aber mit Hinweis (z. B. genauer als verlangt: „Runde auf Zehntel.“)
      // … der Hinweis steht am Feld, das Lob unten
      const noteAt = verdicts.findIndex((verdict) => verdict.status === "ok" && !!verdict.note);
      const note = noteAt >= 0 ? verdicts[noteAt] : undefined;
      const openText = (verdicts.find(isOpenVerdict) as { message?: string } | undefined)?.message ?? "Noch offen.";
      finished = { ...run, inputs, marks: gaps.map(() => null), failed: undefined, cardGap: null, mode: "done", result: okResult(run.errors, isOpen),
        feedback: isOpen ? { tone: "info", text: openText } : { tone: unrated ? "info" : "good", text: praise, ...(note && note.status === "ok" && note.note ? { note: note.note, at: noteAt } : {}) } };
    } else if (run.errors === 0) {
      const primaryGap = pickCardGap(verdicts, padGaps);
      updateRun((item) => ({ ...item, inputs, marks, errors: 1, showWhy: false, feedback: null, failed: attempt, tries: [attempt], cardGap: primaryGap ?? null, padFolded: narrow && padGaps.length > 0 }));
      if (primaryGap !== undefined && padGaps.includes(primaryGap)) { revealActive.current = true; setActive(primaryGap); }
      if (narrow && padGaps.length) foldAt.current = Date.now();
      revealCard.current = true;
      return;
    } else {
      // Nach dem 2. Fehlversuch bleibt die 2. Eingabe markiert stehen, darunter ihre Rückmeldung und der Umschalter
      // „1. Versuch · 2. Versuch · So geht’s“ (der Lösungsweg erscheint erst auf Wunsch). Kein Ziffernblock.
      finished = { ...run, inputs, marks: gaps.map(() => null), errors: 2, mode: "solution", result: "failed", feedback: null, showWay: false, showWhy: false, failed: undefined, cardGap: null, hits: hitsOf(gaps, inputs, verdicts), tries: [...(run.tries ?? []), attempt], view: (run.tries?.length ?? 0) };
      // Statistik wie bisher: der Schritt gilt als „Lösung angezeigt“ (Auswertung unverändert), auch wenn sie erst über „So geht’s“ aufgeklappt wird
      revealCard.current = true;
      stepLog(stepIdx).solutionShown = true;
    }

    // Letzter Schritt → Aufgabe fertig → Ergebnis eintragen (und ggf. fragen, ob schwerer/leichter)
    // letzter Schritt? – mit dem gerade abgeschlossenen Lauf (nach dem 2. Fehlversuch gilt die Musterlösung)
    const lastNow = nextShownStep(task, stepIdx, (index) => conditionInputs(index === stepIdx ? finished : runs[index], index)) < 0;
    if (lastNow && recordedRef.current !== taskKey) {
      recordedRef.current = taskKey;
      const all = runs.map((item, index) => (index === stepIdx ? finished : item));
      const outcome = taskOutcome(all);
      // Protokoll, Zähler, Vorschläge und ähnliche Aufgabe gehören dem Rahmen – hier nur das Ergebnis
      const { alt, ...logged } = task;
      const example = logRef.current.key === taskKey ? logRef.current.example : undefined;
      embed.result(outcome, {
        steps: task.steps.map((_, index) => stepLog(index)),
        ...(example ? { example } : {}),
        // ohne die anderen Fassungen (Task.alt): protokolliert wird nur, was das Kind gesehen hat (verfahren bleibt)
        ...(alt ? { task: logged } : {}),
      }, listMistakes(all), { fixedSteps: all.filter((item) => item.result === "second").length });
    }
    updateRun(() => finished);
  }

  function advance() {
    if (editing) { check(); return; }
    if (!isLastStep) {
      const next = task.steps[nextShown];
      const nextGaps = collectGaps(next);
      // übersprungene bedingte Schritte dazwischen: als erledigt eintragen (Index der Läufe = Index der Schritte)
      const skipped = task.steps.slice(stepIdx + 1, nextShown).map((item): StepRun => ({ ...newRun(item), mode: "done", result: "first", skipped: true }));
      setRuns((list) => [...list, ...skipped, newRun(next)]);
      setStepIdx(nextShown);
      setActive(firstField(padPlan(next, nextGaps).order, nextGaps));
      setHintLevel(autoHint ? 1 : 0);
      setPadHidden(false);
      return;
    }
    // weiter, ähnliche Aufgabe und Stufenfrage macht der Rahmen
    embed.host.advance();
  }

  const openHint = (level: 1 | 2 | 3) => {
    const log = stepLog(stepIdx);
    log.hintOpened = true;
    log.hintLevel = Math.max(log.hintLevel ?? 0, level) as 1 | 2 | 3;
    setHintLevel(level);
  };
  // „Mit Tipp“: Tipp gleich offen (auch im Protokoll)
  useEffect(() => {
    if (autoHint && editing && hintLevel >= 1) { const log = stepLog(stepIdx); log.hintOpened = true; log.hintLevel = Math.max(log.hintLevel ?? 0, 1) as 1 | 2 | 3; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskKey, stepIdx]);
  useEffect(() => { if (autoHint) setHintLevel(1); /* erste Aufgabe */ }, [autoHint]);
  // Hauptknopf gesperrt: nach einem Fehlversuch ohne Änderung, und solange eine Auflösung läuft
  return { evalDraft, checkAfterSubmit, primary, check, advance, openHint, unchanged: unchanged || resolving } as const;
}
