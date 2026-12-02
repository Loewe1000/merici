// Lehrkraft: Dialog „Klasse gegen Klasse bearbeiten“ (nur Ersteller:in). Solange nicht alle Klassen zugestimmt haben, ist alles änderbar;
// danach nur Enddatum und Zeitfenster, der Rest steht als gesperrter Satz mit Grund da. Gleiche Satzliste wie beim Anlegen. Änderungen gelten ab heute.
// Abschnitt „Klassen“ (in beiden Zuständen): Klassen hinzufügen (höchstens 4 insgesamt) und Klassen ohne Zustimmung entfernen.
import { useEffect, useState, type FormEvent } from "react";
import { Dialog, formatClassName, todayIso } from "../common";
import { errorMessage } from "@app/src/api";
import { duelApi } from "./api-duel";
import type { ScoreTopic, ScoreUnit } from "../../shared/challenge-types";
import type { Duel, DuelClassOption, DuelKind, NewDuelSettings } from "../../shared/duel-types";
import { challengeUi } from "@app/src/ui/challenge.app";
import { TopicPicker, allTopicsText, topicsSummary } from "./TopicPicker";
import { SLACK_OPTIONS, UNIT_OPTIONS } from "./NewChallengeDialog";
import { Segment, Toggle } from "../controls";
import { FormLine, Pair, Sub } from "./FormLine";
import { DuelClassPicker } from "./DuelClassPicker";
import { SecretFields, secretFormOf, secretSettings } from "./SecretSetting";
import { DEFAULT_REVEAL_HOUR } from "./secretPhase";
import { DUEL_KIND_TEXT, duelTitle } from "./TeacherDuels";
import { LockedField, AddChips, RuleError, RuleIssue, RuleList, RuleSentence, RuleSummary, RuleUndo, useRuleState, type AddChip } from "./RuleList";
import {
  DAY_WINS_TEXT, DEFAULT_DUEL_CAP, WHY, capOf, capSentence, clampInt, countSentence, dayCountOf, denominatorSentence, goalSentence, joinParts, masterySentence, neededOf,
  rangeShort, secretSentence, slackWhy, suggestedDays, togetherSentence, unitWordOf, windowSentence,
} from "./ruleForm";
import "./teacher-duel.css";

const TOPICS = challengeUi.duelTopics;
const topicsFrom = (s?: { topic?: ScoreTopic; topics?: ScoreTopic[] }): ScoreTopic[] => (s?.topics?.length ? s.topics : s?.topic ? [s.topic] : []);
/** Beim Bearbeiten: geändert gegenüber dem gespeicherten Stand, sonst unverändert */
const tag = (changed: boolean) => (changed ? "geändert" : undefined);

export function EditDuelDialog({ duel, classGrade, onSaved, onClose }: { duel: Duel; classGrade: number | null; onSaved(next: Awaited<ReturnType<typeof duelApi.update>>): void; onClose(): void }) {
  const full = duel.state === "invited";
  const today = todayIso();
  const practice = duel.settings.practice;
  const togetherCfg = duel.settings.together;
  const counting = practice ?? togetherCfg;
  const mastery = duel.settings.mastery;
  const [title, setTitle] = useState(duel.title);
  const [kind, setKind] = useState<DuelKind>(duel.kind);
  const [unit, setUnit] = useState<ScoreUnit>(counting?.unit ?? "points");
  // Höchstmenge: leer = unbegrenzt (ältere Duelle ohne Feld bleiben so, solange nichts eingetragen wird)
  const [cap, setCap] = useState(counting?.capPerKidDay !== undefined ? String(counting.capPerKidDay) : "");
  const [capOn, setCapOn] = useState(counting?.capPerKidDay !== undefined);   // Satz „Höchstens …“ da; aus = Chip „+ Höchstmenge“
  const [capTouched, setCapTouched] = useState(false);
  const [activeOnly, setActiveOnly] = useState(!!practice?.activeOnly);
  const [dayWins, setDayWins] = useState(!!practice?.dayWins);
  // ältere Duelle ohne Feld bleiben ohne „Mehr Schritte, mehr Punkte“, solange nichts gewählt wird
  const [weightSteps, setWeightSteps] = useState(counting?.weightSteps === true);
  const [goalPerKid, setGoalPerKid] = useState(String(togetherCfg?.goalPerKid ?? 15));
  const [slack, setSlack] = useState(togetherCfg?.slack ?? 25);
  const [needed, setNeeded] = useState(togetherCfg ? String(togetherCfg.days) : "");
  const [secretForm, setSecretForm] = useState(() => secretFormOf(practice, practice?.toHour ?? 20));
  const [goal, setGoal] = useState(String(mastery?.goalPercent ?? 80));
  const [topics, setTopics] = useState<ScoreTopic[]>(topicsFrom(counting ?? mastery));
  const [startsOn, setStartsOn] = useState(duel.startsOn);
  const [endsOn, setEndsOn] = useState(duel.endsOn);
  const [fromHour, setFromHour] = useState(String(counting?.fromHour ?? 7));
  const [toHour, setToHour] = useState(String(counting?.toHour ?? 20));
  const [options, setOptions] = useState<DuelClassOption[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const rules = useRuleState();

  useEffect(() => {
    let live = true;
    duelApi.classes().then((list) => { if (live) setOptions(list); }).catch(() => { if (live) setOptions([]); });
    return () => { live = false; };
  }, []);
  // Klassen: die jetzigen (dabei und eingeladen) ohne die zum Entfernen markierten, dazu die neu gewählten
  const current = [...duel.classes, ...(duel.invited ?? [])];
  const keptIds = [...current.filter((entry) => !removed.includes(entry.classId)).map((entry) => entry.classId), ...added];
  const maxAdd = Math.max(0, 4 - (keptIds.length - added.length));
  const optionOf = (classId: string) => options?.find((item) => item.classId === classId);
  const toggleAdded = (classId: string) => setAdded((list) => (list.includes(classId) ? list.filter((entry) => entry !== classId) : list.length >= maxAdd ? list : [...list, classId]));
  const toggleRemoved = (classId: string) => {
    const next = removed.includes(classId) ? removed.filter((entry) => entry !== classId) : [...removed, classId];
    setRemoved(next);
    setAdded((list) => list.slice(0, Math.max(0, 4 - (current.length - next.length))));   // wer eine Klasse behält, hat weniger Platz für neue
  };
  // „Wer ist zuerst sicher“ braucht ein Thema, das zu allen Klassen passt: gleicher Jahrgang bei allen
  const known = keptIds.map((id) => optionOf(id)?.grade ?? null).filter((grade): grade is number => grade !== null);
  const mixedGrades = !!TOPICS?.gradeOfBook && new Set(known).size > 1;
  const commonGrade = !!TOPICS?.gradeOfBook && known.length > 0 && !mixedGrades ? known[0]! : null;
  const addedOptions = added.map(optionOf).filter((item): item is DuelClassOption => !!item);
  const removedNames = current.filter((entry) => removed.includes(entry.classId)).map((entry) => entry.name);

  const isPractice = kind !== "mastery";   // zählt Punkte oder Aufgaben (practice und together)
  const isTogether = kind === "together";
  const from = clampInt(fromHour, 0, 23, 7);
  const to = clampInt(toHour, 1, 24, 20);
  const minEnd = full ? startsOn : [startsOn, today].sort().pop()!;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (endsOn < minEnd) { rules.fail("base", endsOn < startsOn ? "Das Ende liegt vor dem Anfang." : "Das Ende darf nicht vor heute liegen."); return; }
    if (isPractice && to <= from) { rules.fail("window", "Das Zeitfenster endet vor seinem Anfang."); return; }
    const capNumber = capOf(cap);
    if (full && isPractice && capNumber !== null && !(capNumber >= 1 && capNumber <= 10000)) { rules.fail("cap", "Die Höchstmenge je Kind und Tag liegt zwischen 1 und 10000. Leer lassen heißt unbegrenzt."); return; }
    const secret = full && kind === "practice" ? secretSettings(secretForm, from, to) : { settings: null };
    if (secret.error) { rules.fail("secret", secret.error); return; }
    const goalNumber = Math.round(Number(goalPerKid));
    if (full && isTogether && !(goalNumber >= 1 && goalNumber <= 1000)) { rules.fail("goal", "Das Tagesziel je Kind liegt zwischen 1 und 1000."); return; }
    if (full && kind === "mastery" && topics.length === 0) { rules.fail("base", "Bitte wähle ein Thema."); return; }
    if (full && kind === "mastery" && mixedGrades) { rules.fail("base", "Die Klassen sind aus verschiedenen Jahrgängen. „Wer ist zuerst sicher“ geht nur, wenn alle denselben Jahrgang haben."); return; }
    setBusy(true);
    rules.clear();
    const classChange = { ...(added.length ? { addClassIds: added } : {}), ...(removed.length ? { removeClassIds: removed } : {}) };
    try {
      const next = full
        ? await duelApi.update(duel.id, {
          ...classChange, ...(title.trim() !== duel.title ? { title: title.trim() } : {}), kind, startsOn, endsOn,
          settings: kind === "mastery"
            ? { mastery: { topics, goalPercent: clampInt(goal, 1, 100, 80) } }
            : kind === "together"
              ? {
                together: {
                  fromHour: from, toHour: to, capPerBlock: counting?.capPerBlock ?? 10, unit, goalPerKid: goalNumber, capPerKidDay: capNumber, slack, days: neededOf(needed, days),
                  ...(unit === "points" ? { weightSteps } : {}), ...(topics.length ? { topics } : {}),
                } as NewDuelSettings["together"],
              }
              : {
              practice: {
                fromHour: from, toHour: to, capPerBlock: counting?.capPerBlock ?? 10, unit, capPerKidDay: capNumber, ...(activeOnly ? { activeOnly: true } : {}), ...(dayWins ? { dayWins: true } : {}), ...(unit === "points" ? { weightSteps } : {}),
                ...(secret.settings ? { secretFromHour: secret.settings.secretFromHour, revealHour: secret.settings.revealHour } : {}), ...(topics.length ? { topics } : {}),
              } as NewDuelSettings["practice"],
            },
        })
        : await duelApi.update(duel.id, { ...classChange, endsOn, ...(isPractice ? { settings: { [kind]: { fromHour: from, toHour: to } } as NewDuelSettings } : {}) });
      onSaved(next);
      onClose();
    } catch (err) {
      rules.fail(null, errorMessage(err));
      setBusy(false);
    }
  }

  const chooseUnit = (next: ScoreUnit) => { setUnit(next); if (!capTouched && cap === String(DEFAULT_DUEL_CAP[unit])) setCap(String(DEFAULT_DUEL_CAP[next])); };
  const unitWord = unitWordOf(unit);
  const lockNote = "Nach der Zustimmung aller Klassen fest.";
  const lock = (text: string) => (full ? null : <span className="muted tch-hint">{text}</span>);
  const days = dayCountOf(startsOn, endsOn);
  const LOCKED = "ab Zustimmung fest";
  const TIP = "Alle Klassen haben zugestimmt, diese Regel ist fest.";
  const lockedFlag = full ? undefined : LOCKED;
  const capNumber = capOf(cap);
  const capSentenceText = capSentence(capNumber !== null && Number.isFinite(capNumber) ? capNumber : null, unit);
  const neededNow = Math.min(neededOf(needed, days), Math.max(1, days));
  const goalNow = Math.round(Number(goalPerKid));
  const percentNow = clampInt(goal, 1, 100, 80);
  // gespeicherter Stand (für „geändert“)
  const savedTogetherDays = togetherCfg ? togetherCfg.days : suggestedDays(days);

  const chips: AddChip[] = !full ? [] : [
    ...(kind === "practice" && !dayWins ? [{ id: "dayWins", label: "Tageswertung", onAdd: () => { setDayWins(true); rules.setOpen("dayWins"); } }] : []),
    ...(kind === "practice" && !secretForm.on ? [{ id: "secret", label: "Geheime Phase", onAdd: () => { setSecretForm({ ...secretForm, on: true }); rules.setOpen("secret"); } }] : []),
    ...(isPractice && !capOn ? [{ id: "cap", label: "Höchstmenge", onAdd: () => { setCap(String(DEFAULT_DUEL_CAP[unit])); setCapTouched(false); setCapOn(true); rules.setOpen("cap"); } }] : []),
  ];
  const changeNotes = [
    ...(isTogether ? ["Das Gesamtziel wird bei einem kürzeren Zeitraum angepasst."] : []),
    ...(addedOptions.filter((item) => item.own).length > 0 ? [`Sofort dabei: ${addedOptions.filter((item) => item.own).map((item) => formatClassName(item.name)).join(", ")}`] : []),
    ...(addedOptions.filter((item) => !item.own).length > 0 ? [`Eingeladen: ${addedOptions.filter((item) => !item.own).map((item) => `${formatClassName(item.name)} (${item.teacher})`).join(", ")}`] : []),
    ...(addedOptions.length > 0 ? [isPractice ? "Neue Klassen zählen rückwirkend ab Beginn." : "Neue Klassen starten mit ihrem Stand bei der Zustimmung."] : []),
    ...(removedNames.length > 0 ? [`Entfernt: ${removedNames.join(", ")}`] : []),
    full ? "Die anderen Lehrkräfte sehen, dass du etwas geändert hast." : "Die anderen Lehrkräfte sehen, dass du etwas geändert hast. Gilt ab heute, abgeschlossene Tage bleiben.",
  ];

  return (
    <Dialog title="Klasse gegen Klasse bearbeiten" onClose={onClose} className="tch-dialog">
      <form className="form tch-form" onSubmit={submit}>
        <RuleSummary line={joinParts([duelTitle(duel), DUEL_KIND_TEXT[kind], rangeShort(startsOn, endsOn) || "Zeitraum prüfen"])} />
        <div className="rl-base">
          <FormLine label="Titel">
            <div className={"tch-single" + (full ? "" : " tch-locked")}>
              <input aria-label="Titel" value={title} maxLength={120} disabled={!full} onChange={(event) => setTitle(event.target.value)} required />
            </div>
            {lock(lockNote)}
          </FormLine>
          <FormLine label="Art">
            <span className={full ? "" : "tch-locked"}><Segment<DuelKind> size="sm" wide aria-label="Art" value={kind} disabled={!full} onChange={(next) => { setKind(next); rules.setOpen(null); }} options={(TOPICS ? (["practice", "together", "mastery"] as const) : (["practice", "together"] as const)).map((value) => ({ value, label: DUEL_KIND_TEXT[value], disabled: value === "mastery" && mixedGrades }))} /></span>
            {lock(lockNote)}
            {mixedGrades && <span className="tch-note">Die Klassen sind aus verschiedenen Jahrgängen. „Wer ist zuerst sicher“ geht nur, wenn alle denselben Jahrgang haben.</span>}
          </FormLine>
          {full
            ? <TopicPicker key={kind + String(commonGrade)} initial={topicsFrom(kind === "mastery" ? mastery : counting)} value={topics} onChange={setTopics} classGrade={classGrade} onlyGrade={kind === "mastery" ? commonGrade : null} required={kind === "mastery"} />
            : (
              <FormLine label="Thema">
                <LockedField text={topicsSummary(topics, allTopicsText())} />
                {lock(lockNote)}
              </FormLine>
            )}
          <FormLine label="Zeitraum">
            <Pair>
              <Sub as="label" caption="Von">
                <span className={full ? "" : "tch-locked"}><input type="date" value={startsOn} disabled={!full} onChange={(event) => setStartsOn(event.target.value)} required /></span>
                {lock("Der Beginn ist fest.")}
              </Sub>
              <Sub as="label" caption="Bis"><input type="date" value={endsOn} min={minEnd} onChange={(event) => setEndsOn(event.target.value)} required /></Sub>
            </Pair>
          </FormLine>
          <FormLine label="Klassen">
            <ul className="td-wait-list">
              {current.map((entry) => {
                const gone = removed.includes(entry.classId);
                const canRemove = !entry.acceptedAt && (gone || keptIds.length > 2);
                return (
                  <li key={entry.classId} className={"td-wait" + (gone ? " td-gone" : "")}>
                    <strong>{entry.name}</strong><span className="muted">{entry.teacher}</span>
                    <span className={"td-tag" + (entry.acceptedAt ? " own" : "")}>{gone ? "wird entfernt" : entry.acceptedAt ? "dabei" : "eingeladen"}</span>
                    {!entry.acceptedAt && <button type="button" className="button secondary td-class-button" disabled={!canRemove} onClick={() => toggleRemoved(entry.classId)}>{gone ? "Doch behalten" : "Entfernen"}</button>}
                  </li>
                );
              })}
            </ul>
            <span className="muted tch-hint">Entfernen geht nur, solange eine Klasse noch nicht zugestimmt hat. Es bleiben mindestens zwei Klassen.</span>
            {maxAdd > 0 ? (
              <>
                <span><button type="button" className="button secondary td-class-button" aria-expanded={adding} onClick={() => setAdding((on) => !on)}>{adding ? "Auswahl schließen" : "Klasse hinzufügen"}</button></span>
                {adding && <DuelClassPicker label="Neue Klasse" options={options} grade={optionOf(duel.classes[0]?.classId ?? "")?.grade ?? classGrade} exclude={current.filter((entry) => !removed.includes(entry.classId)).map((entry) => entry.classId)} chosen={added} max={maxAdd} onToggle={toggleAdded} />}
              </>
            ) : <span className="muted tch-hint">Mehr als 4 Klassen gehen nicht.</span>}
          </FormLine>
          {rules.error?.rule === "base" && <RuleError message={rules.error.message} />}
        </div>

        <RuleList label="So läuft es" open={rules.open} onOpenChange={rules.setOpen} after={<AddChips items={chips} />}>
          {kind === "mastery" && (
            <RuleSentence id="mastery" text={masterySentence(percentNow)} locked={lockedFlag} lockTip={TIP} status={tag(percentNow !== (mastery?.goalPercent ?? 80))} why={WHY.mastery}>
              <Sub as="label" caption="Ziel (Prozent)"><input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={100} value={goal} onChange={(event) => setGoal(event.target.value)} /></Sub>
            </RuleSentence>
          )}
          {isPractice && (
            <RuleSentence id="count" text={countSentence(unit, weightSteps)} locked={lockedFlag} lockTip={TIP} status={tag(unit !== (counting?.unit ?? "points") || weightSteps !== (counting?.weightSteps === true))} why={unit === "points" ? `${WHY.countPoints} ${WHY.weightSteps}` : WHY.countTasks}>
              <Sub caption="Was zählt">
                <Segment<ScoreUnit> size="sm" wide aria-label="Was zählt" value={unit} onChange={chooseUnit} options={UNIT_OPTIONS} />
              </Sub>
              {unit === "points" && <Toggle checked={weightSteps} onChange={setWeightSteps} label="Mehr Schritte, mehr Punkte" />}
            </RuleSentence>
          )}
          {isTogether && (
            <>
              <RuleSentence id="goal" text={Number.isFinite(goalNow) && goalNow >= 1 ? goalSentence(goalNow, unit) : "Tagesziel je Kind: bitte eine Zahl eintragen."} locked={lockedFlag} lockTip={TIP} status={tag(goalNow !== (togetherCfg?.goalPerKid ?? 15))} why={WHY.goalTogether} error={rules.of("goal")}>
                <Sub as="label" caption={`Tagesziel je Kind (${unitWord})`}>
                  <input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={1000} value={goalPerKid} onChange={(event) => setGoalPerKid(event.target.value)} />
                </Sub>
              </RuleSentence>
              <RuleSentence id="together" text={togetherSentence(neededNow, days, null, slack, unit)} locked={lockedFlag} lockTip={TIP} status={tag(slack !== (togetherCfg?.slack ?? 25) || neededNow !== savedTogetherDays)} why={`${slackWhy(slack, "Klasse")} ${WHY.togetherDuel}`}>
                <Pair>
                  <Sub caption="Ausgleich je Klasse">
                    <Segment<number> size="sm" wide aria-label="Ausgleich je Klasse" value={slack} onChange={setSlack} options={SLACK_OPTIONS} />
                  </Sub>
                  <Sub as="label" caption="Gesamtziel: Tagesziel an … Tagen">
                    <span className="tch-together-days"><input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={Math.max(1, days)} value={needed === "" ? String(neededOf("", days)) : needed} onChange={(event) => setNeeded(event.target.value)} /><span>von {days} Tagen</span></span>
                  </Sub>
                </Pair>
              </RuleSentence>
            </>
          )}
          {isPractice && (capOn || !full) && (
            <RuleSentence
              id="cap"
              text={capSentenceText}
              locked={lockedFlag} lockTip={TIP}
              status={tag(cap !== (counting?.capPerKidDay !== undefined ? String(counting.capPerKidDay) : ""))}
              why={WHY.capDuel}
              error={rules.of("cap")}
              removeLabel="Höchstmenge entfernen"
              onRemove={() => { const was = cap; rules.removeRule("Höchstmenge entfernen", () => { setCap(""); setCapTouched(true); setCapOn(false); }, () => { setCap(was); setCapOn(true); }); }}
            >
              <Sub as="label" caption={`Höchstmenge je Kind und Tag (${unitWord})`}>
                <input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={10000} placeholder="unbegrenzt" value={cap} onChange={(event) => { setCap(event.target.value); setCapTouched(true); }} />
                <span className="muted tch-hint">Leer lassen: unbegrenzt.</span>
              </Sub>
            </RuleSentence>
          )}
          {kind === "practice" && (
            <RuleSentence id="denominator" text={denominatorSentence(activeOnly, unit)} locked={lockedFlag} lockTip={TIP} status={tag(activeOnly !== !!practice?.activeOnly)} why={WHY.denominator}>
              <Toggle checked={activeOnly} onChange={setActiveOnly} label="Nur Kinder, die mitmachen" />
            </RuleSentence>
          )}
          {kind === "practice" && dayWins && (
            <RuleSentence id="dayWins" text={DAY_WINS_TEXT} locked={lockedFlag} lockTip={TIP} status={tag(!practice?.dayWins)} why={WHY.dayWins} removeLabel="Tageswertung entfernen" onRemove={() => rules.removeRule("Tageswertung entfernen", () => setDayWins(false), () => setDayWins(true))} />
          )}
          {isPractice && (
            <RuleSentence id="window" text={windowSentence(from, to)} status={tag(from !== (counting?.fromHour ?? 7) || to !== (counting?.toHour ?? 20))} why={WHY.window} error={rules.of("window")}>
              <Pair>
                <Sub as="label" caption="Zeitfenster ab (Uhr)"><input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={0} max={23} value={fromHour} onChange={(event) => setFromHour(event.target.value)} /></Sub>
                <Sub as="label" caption="Zeitfenster bis (Uhr)"><input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={24} value={toHour} onChange={(event) => setToHour(event.target.value)} /></Sub>
              </Pair>
            </RuleSentence>
          )}
          {kind === "practice" && full && secretForm.on && (
            <RuleSentence id="secret" text={secretSentence(secretForm.from, false, secretForm.reveal)} status={tag(practice?.secretFromHour === undefined || secretForm.from !== String(practice.secretFromHour) || secretForm.reveal !== String(practice.revealHour ?? DEFAULT_REVEAL_HOUR))} why={WHY.secretDuel} error={rules.of("secret")} removeLabel="Geheime Phase entfernen" onRemove={() => rules.removeRule("Geheime Phase entfernen", () => setSecretForm({ ...secretForm, on: false }), () => setSecretForm({ ...secretForm, on: true }))}>
              <SecretFields form={secretForm} onChange={setSecretForm} fromHour={from} toHour={to} onlyLast revealHint="Am nächsten Morgen wird automatisch aufgelöst. Du kannst vorher auflösen, mit Siegerehrung am Beamer." />
            </RuleSentence>
          )}
          {kind === "practice" && !full && practice?.secretFromHour !== undefined && (
            <RuleSentence id="secret" text={secretSentence(practice.secretFromHour, false, practice.revealHour ?? DEFAULT_REVEAL_HOUR)} locked={LOCKED} lockTip={TIP} />
          )}
        </RuleList>
        <section className="rl-notes" aria-label="Das ändert sich">
          <h3 className="rl-title">Das ändert sich</h3>
          <ul>{changeNotes.map((note) => <li key={note}>{note}</li>)}</ul>
        </section>
        {rules.undo && <RuleUndo label={rules.undo.label} onRestore={rules.restoreRule} />}
        <RuleIssue error={rules.error} onOpen={rules.setOpen} />
        {rules.error?.rule === null && <RuleError message={rules.error.message} />}
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
          <button type="submit" className="button primary" disabled={busy}>{busy ? "Wird gespeichert …" : "Speichern"}</button>
        </div>
      </form>
    </Dialog>
  );
}
