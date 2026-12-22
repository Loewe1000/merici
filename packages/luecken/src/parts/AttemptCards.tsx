// Rückmeldungskarten eines Schritts: Fehlerkarte, Karte zu einem früheren Versuch, Anmerkung und Tipp.
import { HintLadder } from "../ui/HintLadder";
import { type ReactNode } from "react";
import { collectGaps } from "../content/check";
import { ContentView } from "../ui/content/ContentView";
import { type GapMark } from "../ui/content/gaps";
import { RichText } from "../ui/content/richText";
import { FeedbackCard } from "@schule/kern/src/ui/kit/FeedbackCard";
import { TwoStepHint } from "@schule/kern/src/ui/kit/TwoStepHint";
import { type Round } from "../hooks/useRound";
import { cardDetail, cardGroup, codeOf, pickCardGap, sameFaultCount } from "../logic/cardDetail";
import { hintChoice } from "../logic/hintChoice";
import { inputEmpty } from "../logic/inputEmpty";
import { padPlan } from "../logic/padPlan";

export function attemptCards(r: Round) {
  const { task, stepIdx, runs, step, run, gaps, padGaps, hintLevel, unchanged, stepRefs, cardRef, stepLog, updateRun, updateRunAt, openHint, picture, cardKept, remarkKept } = r;
  function attemptInfo(index: number, view: number) {
    const item = task.steps[index];
    const itemRun = runs[index];
    const attempt = itemRun?.tries?.[view];
    if (!attempt) return null;
    const itemGaps = index === stepIdx ? gaps : collectGaps(item);
    const picked = itemRun.pick && itemRun.pick.view === view && (attempt.verdicts[itemRun.pick.gap]?.status === "error" || attempt.verdicts[itemRun.pick.gap]?.status === "empty") && cardDetail(item, itemGaps, attempt.inputs, attempt.verdicts, itemRun.pick.gap) ? itemRun.pick.gap : undefined;
    const gap = picked ?? pickCardGap(attempt.verdicts, index === stepIdx ? padGaps : padPlan(item, itemGaps).order);
    const marks: GapMark[] = attempt.verdicts.map((verdict) => (verdict.status === "error" || verdict.status === "empty" ? "error" : null));
    const group = gap !== undefined ? cardGroup(attempt.verdicts, marks, gap) : [];
    return { item, itemRun, itemGaps, attempt, gap, marks, group };
  }
  /** Rückmeldung zu einem Fehlversuch (1./2. Versuch) – dieselbe Logik und Texte wie beim 1. Fehlversuch */
  const attemptCardNode = (index: number, view: number): ReactNode => {
    const info = attemptInfo(index, view);
    if (!info || info.gap === undefined) return null;
    const { item, itemRun, itemGaps, attempt, gap, marks, group } = info;
    const detail = cardDetail(item, itemGaps, attempt.inputs, attempt.verdicts, gap);
    if (!detail) return null;
    const errorFields = marks.flatMap((mark, gi) => (mark === "error" ? [gi] : []));
    const verdict = attempt.verdicts[gap];
    const groupMessage = group.length >= 2 && verdict.status === "error" ? verdict.groupMessage : undefined;
    const code = codeOf(verdict);
    const toggleWhy = () => {
      if (!itemRun.showWhy && index === stepIdx) stepLog(stepIdx).whyOpened = true;
      updateRunAt(index, (r) => ({ ...r, showWhy: !r.showWhy }));
    };
    const count = itemRun.tries?.length ?? 0;
    const refOf = (gi: number) => stepRefs.current[index]?.querySelector(`[data-gap="${gi}"]`) ?? null;
    return (
      <FeedbackCard
        key={view + ":" + (code ?? gap)}
        detail={groupMessage ? { ...detail, message: groupMessage } : detail}
        label={count > 1 ? `${view + 1}. Versuch` : "Deine Eingabe"}
        same={groupMessage || !code ? 0 : sameFaultCount(attempt.verdicts, group, gap)}
        others={errorFields.filter((gi) => !group.includes(gi)).length}
        follow={attempt.verdicts.filter((item) => item.status === "remark").length}
        othersTappable
        open={!!itemRun.showWhy}
        onToggle={toggleWhy}
        anchor={() => refOf(gap)}
        group={() => group.flatMap((gi) => { const element = refOf(gi); return element ? [element] : []; })}
        cardRef={index === stepIdx ? cardRef : undefined}
      />
    );
  };
  /** Fehlerkarte des aktuellen Schritts nach dem 1. Fehlversuch */
  const failedCardNode = (): ReactNode => {
    if (!cardKept) return null;
    const cardGap = run.cardGap!;
    // Feld inzwischen geändert: Karte bleibt, ohne Pfeil und ohne Feldmarkierung, als „zu deiner letzten Eingabe“
    const stale = run.marks[cardGap] !== "error";
    const detail = cardDetail(step, gaps, run.failed!.inputs, run.failed!.verdicts, cardGap);
    if (!detail) return null;
    const verdicts = run.failed!.verdicts;
    const code = codeOf(verdicts[cardGap]);
    const errorFields = run.marks.flatMap((mark, gi) => (mark === "error" ? [gi] : []));
    const group = cardGroup(verdicts, run.marks, cardGap);
    const otherErrors = errorFields.filter((gi) => !group.includes(gi));
    const cardVerdict = verdicts[cardGap];
    const groupMessage = group.length >= 2 && cardVerdict.status === "error" ? cardVerdict.groupMessage : undefined;
    const refOf = (gi: number) => stepRefs.current[stepIdx]?.querySelector(`[data-gap="${gi}"]`) ?? null;
    return (
      <FeedbackCard
        key={code ?? cardGap}
        detail={groupMessage ? { ...detail, message: groupMessage } : detail}
        label={stale ? "Zu deiner letzten Eingabe" : undefined}
        stale={stale}
        same={stale || groupMessage || !code ? 0 : sameFaultCount(verdicts, group, cardGap)}
        others={stale ? 0 : otherErrors.length}
        follow={stale ? 0 : run.marks.filter((mark) => mark === "remark").length}
        othersTappable={otherErrors.some((gi) => padGaps.includes(gi))}
        open={!!run.showWhy}
        onToggle={() => {
          if (!run.showWhy) stepLog(stepIdx).whyOpened = true;
          updateRun((item) => ({ ...item, showWhy: !item.showWhy }));
        }}
        anchor={() => (stale ? null : refOf(cardGap))}
        group={() => (stale ? [] : group.flatMap((gi) => { const element = refOf(gi); return element ? [element] : []; }))}
        cardRef={cardRef}
      />
    );
  };
  /** Anmerkung der letzten Prüfung als Karte (A: im Reiter „Deine Eingabe“; B/C: unter den Feldern, sobald das Feld geändert wurde) */
  const remarkNode = (): ReactNode => {
    const fb = run.feedback;
    if (!remarkKept || !fb) return null;
    const at = fb.at!;
    const stale = !(run.lines?.length && inputEmpty(run.inputs[at]) === true || run.marks[at] === "remark");
    return (
      <FeedbackCard
        key={"remark:" + fb.text + ":" + at}
        detail={{ message: fb.text, why: fb.why }}
        label={stale ? "Zu deiner letzten Eingabe" : "Hinweis"}
        stale={stale}
        remark
        others={0}
        othersTappable={false}
        open={!!run.showWhy}
        onToggle={() => {
          if (!run.showWhy) stepLog(stepIdx).whyOpened = true;
          updateRun((item) => ({ ...item, showWhy: !item.showWhy }));
        }}
        anchor={() => null}
      />
    );
  };
  /** Tipp (Satz, auf Wunsch mit Bild): nach dem 1. Fehler hintRetry, bei gleicher Eingabe S2 */
  const hintBody = (): ReactNode => {
    if (remarkKept) return <TwoStepHint level={0} text={<RichText text={run.feedback?.next ?? ""} formulas />} />;
    if (step.hintMore?.length) return <HintLadder step={step} level={hintLevel} errors={run.errors} onMore={() => openHint(Math.min(hintLevel + 1, 3) as 1 | 2 | 3)} />;
    const choice = hintChoice(step, { errors: run.errors, sameAgain: unchanged, level: hintLevel, hasPicture: !!picture });
    return <TwoStepHint level={choice.level as 0 | 1 | 2} text={<RichText text={choice.text} formulas />} picture={picture ? <ContentView content={picture} /> : null} onMore={() => openHint(2)} />;
  };
  return { attemptInfo, attemptCardNode, failedCardNode, remarkNode, hintBody };
}

export type Attempts = ReturnType<typeof attemptCards>;
