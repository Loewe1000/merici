// Lehrkraft: Dialog „Klasse gegen Klasse“. Oben die Grundangaben (eigene Klasse, Gegner, Art, Thema, Zeitraum), darunter „So läuft es“:
// die Regeln der gewählten Art als Sätze mit den aktuellen Werten. Kopfzeile mit Zusammenfassung statt Vorschau.
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Dialog, formatClassName, todayIso } from "../common";
import { Select } from "../Select";
import { Segment, Toggle } from "../controls";
import { SLACK_OPTIONS, UNIT_OPTIONS } from "./NewChallengeDialog";
import { errorMessage } from "@app/src/api";
import { duelApi } from "./api-duel";
import type { ClassInfo } from "@app/src/shared/api-types";
import { DEFAULT_CHALLENGE_SETTINGS, DEFAULT_GOAL_PER_KID, type ScoreTopic, type ScoreUnit } from "../../shared/challenge-types";
import { TopicPicker } from "./TopicPicker";
import type { DuelClassOption, DuelKind, NewDuelSettings } from "../../shared/duel-types";
import { href, navigate } from "@app/src/ui/router";
import { challengeUi } from "@app/src/ui/challenge.app";
import { FormLine, Pair, Sub } from "./FormLine";
import { DuelClassPicker } from "./DuelClassPicker";
import { SecretFields, secretFormOf, secretSettings } from "./SecretSetting";
import { DUEL_KIND_TEXT } from "./TeacherDuels";
import { AddChips, RuleError, RuleIssue, RuleList, RuleSentence, RuleSummary, RuleUndo, useRuleState, type AddChip } from "./RuleList";
import {
  DAY_WINS_TEXT, DEFAULT_DUEL_CAP, DUEL_DEFAULTS, WHY, addDays, capOf, capSentence, clampInt, countSentence, dayCountOf, denominatorSentence, goalSentence, joinParts, masterySentence,
  neededOf, rangeShort, secretSentence, slackWhy, togetherSentence, unitWordOf, windowSentence,
} from "./ruleForm";
import "./teacher-duel.css";

export { DEFAULT_DUEL_CAP, capOf, neededOf } from "./ruleForm";

const TOPICS = challengeUi.duelTopics;
const tag = (standard: boolean) => (standard ? "Standard" : "angepasst");

export function TeacherDuelDialog({ classes, onClose }: { classes: ClassInfo[]; onClose: () => void }) {
  const usable = useMemo(() => classes.filter((item) => item.canAssign && item.access !== "none"), [classes]);
  const [classId, setClassId] = useState(usable[0]?.id ?? "");
  const own = usable.find((item) => item.id === classId);
  const [options, setOptions] = useState<DuelClassOption[] | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [kind, setKind] = useState<DuelKind>("practice");
  const [topics, setTopics] = useState<ScoreTopic[]>([]);
  const [unit, setUnit] = useState<ScoreUnit>(DUEL_DEFAULTS.unit);
  const [cap, setCap] = useState(String(DEFAULT_DUEL_CAP.points));
  const [capOn, setCapOn] = useState(true);   // Satz „Höchstens …“ da; aus = Chip „+ Höchstmenge“ (Feld leer = unbegrenzt)
  const [capTouched, setCapTouched] = useState(false);
  const [activeOnly, setActiveOnly] = useState(DUEL_DEFAULTS.activeOnly);
  const [dayWins, setDayWins] = useState(DUEL_DEFAULTS.dayWins);
  const [weightSteps, setWeightSteps] = useState(DUEL_DEFAULTS.weightSteps);   // „Mehr Schritte, mehr Punkte“: neue Duelle standardmäßig an
  const [goalPerKid, setGoalPerKid] = useState(String(DEFAULT_GOAL_PER_KID.points));
  const [goalTouched, setGoalTouched] = useState(false);
  const [slack, setSlack] = useState(DUEL_DEFAULTS.slack);
  const [needed, setNeeded] = useState("");   // leer = Vorschlag
  const [secretForm, setSecretForm] = useState(() => secretFormOf(undefined, DEFAULT_CHALLENGE_SETTINGS.toHour));
  const [goal, setGoal] = useState(String(DUEL_DEFAULTS.goalPercent));
  const [fromHourText, setFromHour] = useState(String(DEFAULT_CHALLENGE_SETTINGS.fromHour));
  const [toHourText, setToHour] = useState(String(DEFAULT_CHALLENGE_SETTINGS.toHour));
  const [startsOn, setStartsOn] = useState(todayIso());
  const [endsOn, setEndsOn] = useState(addDays(todayIso(), 6));
  const [busy, setBusy] = useState(false);
  const rules = useRuleState();

  useEffect(() => {
    let live = true;
    duelApi.classes().then((list) => { if (live) setOptions(list); }).catch((err) => { if (live) { setOptions([]); rules.fail(null, errorMessage(err)); } });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setChosen([]); }, [classId]);

  // „Wer ist zuerst sicher“ braucht ein Thema, das zu allen Klassen passt: gleicher Jahrgang bei allen (Klassen ohne Jahrgang zählen nicht)
  const classGrades = [own?.grade ?? null, ...chosen.map((id) => options?.find((item) => item.classId === id)?.grade ?? null)].filter((grade): grade is number => grade !== null);
  const mixedGrades = !!TOPICS?.gradeOfBook && new Set(classGrades).size > 1;
  const commonGrade = !!TOPICS?.gradeOfBook && classGrades.length > 0 && !mixedGrades ? classGrades[0]! : null;
  useEffect(() => { if (mixedGrades && kind === "mastery") setKind("practice"); }, [mixedGrades, kind]);

  const chooseUnit = (next: ScoreUnit) => { setUnit(next); if (!capTouched) setCap(String(DEFAULT_DUEL_CAP[next])); if (!goalTouched) setGoalPerKid(String(DEFAULT_GOAL_PER_KID[next])); };
  const counts = kind !== "mastery";
  const toggle = (id: string) => setChosen((list) => (list.includes(id) ? list.filter((entry) => entry !== id) : list.length >= 3 ? list : [...list, id]));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!classId) { rules.fail("base", "Bitte wähle eine Klasse."); return; }
    if (chosen.length < 1) { rules.fail("base", "Wähle mindestens eine Gegnerklasse."); return; }
    if (endsOn < startsOn) { rules.fail("base", "Das Ende liegt vor dem Anfang."); return; }
    if (kind === "mastery" && topics.length === 0) { rules.fail("base", "Bitte wähle ein Thema."); return; }
    const percent = Math.min(100, Math.max(1, Math.round(Number(goal)) || 80));
    const capNumber = capOf(cap);
    if (counts && capNumber !== null && !(capNumber >= 1 && capNumber <= 10000)) { rules.fail("cap", "Die Höchstmenge je Kind und Tag liegt zwischen 1 und 10000. Leer lassen heißt unbegrenzt."); return; }
    const goalNumber = Math.round(Number(goalPerKid));
    if (kind === "together" && !(goalNumber >= 1 && goalNumber <= 1000)) { rules.fail("goal", "Das Tagesziel je Kind liegt zwischen 1 und 1000."); return; }
    const fromHour = clampInt(fromHourText, 0, 23, DEFAULT_CHALLENGE_SETTINGS.fromHour);
    const toHour = clampInt(toHourText, 1, 24, DEFAULT_CHALLENGE_SETTINGS.toHour);
    if (counts && toHour <= fromHour) { rules.fail("window", "Das Zeitfenster endet vor seinem Anfang."); return; }
    const secret = kind === "practice" ? secretSettings(secretForm, fromHour, toHour) : { settings: null };
    if (secret.error) { rules.fail("secret", secret.error); return; }
    setBusy(true);
    rules.clear();
    try {
      const { capPerBlock } = DEFAULT_CHALLENGE_SETTINGS;
      const created = await duelApi.create({
        kind, classId, opponentIds: chosen, startsOn, endsOn,
        settings: kind === "mastery" ? { mastery: { topics, goalPercent: percent } } : kind === "together" ? {
          together: {
            fromHour, toHour, capPerBlock, unit, goalPerKid: goalNumber, capPerKidDay: capNumber, slack, days: neededOf(needed, days),
            ...(unit === "points" ? { weightSteps } : {}), ...(topics.length ? { topics } : {}),
          } as NewDuelSettings["together"],
        } : {
          // capPerKidDay null = ausdrücklich unbegrenzt (der Server nimmt sonst den Standard)
          practice: {
            fromHour, toHour, capPerBlock, unit, capPerKidDay: capNumber, ...(activeOnly ? { activeOnly: true } : {}), ...(dayWins ? { dayWins: true } : {}), ...(unit === "points" ? { weightSteps } : {}),
            ...(secret.settings ? { secretFromHour: secret.settings.secretFromHour, revealHour: secret.settings.revealHour } : {}), ...(topics.length ? { topics } : {}),
          } as NewDuelSettings["practice"],
        },
      });
      navigate(href.teacherDuel(created.duel.id));
    } catch (err) {
      rules.fail(null, errorMessage(err));
      setBusy(false);
    }
  }

  const opponents = chosen.map((id) => options?.find((item) => item.classId === id)).filter((item): item is DuelClassOption => !!item);
  const waiting = opponents.filter((item) => !item.own);
  const days = dayCountOf(startsOn, endsOn);
  const unitWord = unitWordOf(unit);
  const capNumber = capOf(cap);
  const neededNow = neededOf(needed, days);
  const goalNow = Math.round(Number(goalPerKid));
  const percentNow = Math.min(100, Math.max(1, Math.round(Number(goal)) || 80));
  const fromNow = clampInt(fromHourText, 0, 23, DEFAULT_CHALLENGE_SETTINGS.fromHour);
  const toNow = clampInt(toHourText, 1, 24, DEFAULT_CHALLENGE_SETTINGS.toHour);

  const chips: AddChip[] = [
    ...(kind === "practice" && !dayWins ? [{ id: "dayWins", label: "Tageswertung", onAdd: () => { setDayWins(true); rules.setOpen("dayWins"); } }] : []),
    ...(kind === "practice" && !secretForm.on ? [{ id: "secret", label: "Geheime Phase", onAdd: () => { setSecretForm({ ...secretForm, on: true }); rules.setOpen("secret"); } }] : []),
    ...(counts && !capOn ? [{ id: "cap", label: "Höchstmenge", onAdd: () => { setCap(String(DEFAULT_DUEL_CAP[unit])); setCapTouched(false); setCapOn(true); rules.setOpen("cap"); } }] : []),
  ];

  return (
    <Dialog title="Klasse gegen Klasse" onClose={onClose} className="tch-dialog">
      <form className="form tch-form" onSubmit={submit}>
        {usable.length === 0 ? <p>Du hast keine Klasse, mit der du einladen kannst.</p> : (
          <>
            <RuleSummary
              line={joinParts([`${own ? formatClassName(own.name) : "Klasse"} ${opponents.length > 0 ? `gegen ${opponents.map((item) => formatClassName(item.name)).join(", ")}` : "(noch kein Gegner gewählt)"}`, DUEL_KIND_TEXT[kind], rangeShort(startsOn, endsOn) || "Zeitraum prüfen"])}
              notes={waiting.length > 0 ? [`Zustimmen müssen: ${waiting.map((item) => item.teacher).join(", ")}`] : []}
            />
            <div className="rl-base">
              <FormLine label="Deine Klasse">
                <div className="tch-single">
                  <Select wide aria-label="Deine Klasse" value={classId} onChange={setClassId} options={usable.map((item) => ({ value: item.id, label: formatClassName(item.name) }))} />
                </div>
              </FormLine>

              <DuelClassPicker label="Gegner" options={options} grade={own?.grade ?? null} exclude={[classId]} chosen={chosen} max={3} onToggle={toggle} />

              <FormLine label="Art">
                <Segment<DuelKind> size="sm" wide aria-label="Art" value={kind} onChange={(next) => { setKind(next); rules.setOpen(null); }} options={(TOPICS ? (["practice", "together", "mastery"] as const) : (["practice", "together"] as const)).map((value) => ({ value, label: DUEL_KIND_TEXT[value], disabled: value === "mastery" && mixedGrades }))} />
                <span className="muted tch-hint">{kind === "practice" ? (unit === "points" ? challengeUi.duelPracticeHint : `Gewonnen hat die Klasse mit den meisten ${unitWord} je Kind.`) : kind === "together" ? "Alle Klassen arbeiten gemeinsam an einem Ziel. Es gibt keine Sieger." : "Prozent der Übungen, die neu sicher sind. Wer das Ziel zuerst erreicht, gewinnt."}</span>
                {mixedGrades && <span className="tch-note">Die Klassen sind aus verschiedenen Jahrgängen. „Wer ist zuerst sicher“ geht nur, wenn alle denselben Jahrgang haben.</span>}
              </FormLine>

              <TopicPicker key={kind + String(commonGrade)} value={topics} onChange={setTopics} classGrade={own?.grade ?? null} onlyGrade={kind === "mastery" ? commonGrade : null} required={kind === "mastery"} />

              <FormLine label="Zeitraum">
                <Pair>
                  <Sub as="label" caption="Von"><input type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} required /></Sub>
                  <Sub as="label" caption="Bis"><input type="date" value={endsOn} min={startsOn} onChange={(event) => setEndsOn(event.target.value)} required /></Sub>
                </Pair>
              </FormLine>
              {rules.error?.rule === "base" && <RuleError message={rules.error.message} />}
            </div>

            <RuleList label="So läuft es" open={rules.open} onOpenChange={rules.setOpen} after={<AddChips items={chips} />}>
              {kind === "mastery" && (
                <RuleSentence id="mastery" text={masterySentence(percentNow)} status={tag(percentNow === DUEL_DEFAULTS.goalPercent)} why={WHY.mastery}>
                  <Sub as="label" caption="Ziel (Prozent)"><input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={100} value={goal} onChange={(event) => setGoal(event.target.value)} /></Sub>
                </RuleSentence>
              )}
              {counts && (
                <RuleSentence id="count" text={countSentence(unit, weightSteps)} status={tag(unit === DUEL_DEFAULTS.unit && weightSteps === DUEL_DEFAULTS.weightSteps)} why={unit === "points" ? `${WHY.countPoints} ${WHY.weightSteps}` : WHY.countTasks}>
                  <Sub caption="Was zählt">
                    <Segment<ScoreUnit> size="sm" wide aria-label="Was zählt" value={unit} onChange={chooseUnit} options={UNIT_OPTIONS} />
                  </Sub>
                  {unit === "points" && <Toggle checked={weightSteps} onChange={setWeightSteps} label="Mehr Schritte, mehr Punkte" />}
                </RuleSentence>
              )}
              {kind === "together" && (
                <>
                  <RuleSentence id="goal" text={Number.isFinite(goalNow) && goalNow >= 1 ? goalSentence(goalNow, unit) : "Tagesziel je Kind: bitte eine Zahl eintragen."} status={tag(!goalTouched)} why={WHY.goalTogether} error={rules.of("goal")}>
                    <Sub as="label" caption={`Tagesziel je Kind (${unitWord})`}>
                      <input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={1000} value={goalPerKid} onChange={(event) => { setGoalPerKid(event.target.value); setGoalTouched(true); }} />
                    </Sub>
                  </RuleSentence>
                  <RuleSentence id="together" text={togetherSentence(neededNow, days, null, slack, unit)} status={tag(slack === DUEL_DEFAULTS.slack && needed === "")} why={`${slackWhy(slack, "Klasse")} ${WHY.togetherDuel}`}>
                    <Pair>
                      <Sub caption="Ausgleich je Klasse">
                        <Segment<number> size="sm" wide aria-label="Ausgleich je Klasse" value={slack} onChange={setSlack} options={SLACK_OPTIONS} />
                      </Sub>
                      <Sub as="label" caption="Gesamtziel: Tagesziel an … Tagen">
                        <span className="tch-together-days">
                          <input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={Math.max(1, days)} value={needed === "" ? String(neededNow) : needed} onChange={(event) => setNeeded(event.target.value)} />
                          <span>von {days} Tagen</span>
                        </span>
                      </Sub>
                    </Pair>
                  </RuleSentence>
                </>
              )}
              {counts && capOn && (
                <RuleSentence
                  id="cap"
                  text={capSentence(capNumber !== null && Number.isFinite(capNumber) ? capNumber : null, unit)}
                  status={tag(cap === String(DEFAULT_DUEL_CAP[unit]))}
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
              {counts && (
                <RuleSentence id="window" text={windowSentence(fromNow, toNow)} status={tag(fromNow === DEFAULT_CHALLENGE_SETTINGS.fromHour && toNow === DEFAULT_CHALLENGE_SETTINGS.toHour)} why={WHY.window} error={rules.of("window")}>
                  <Pair>
                    <Sub as="label" caption="Ab (Uhr)"><input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={0} max={23} value={fromHourText} onChange={(event) => setFromHour(event.target.value)} /></Sub>
                    <Sub as="label" caption="Bis (Uhr)"><input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={24} value={toHourText} onChange={(event) => setToHour(event.target.value)} /></Sub>
                  </Pair>
                </RuleSentence>
              )}
              {kind === "practice" && (
                <RuleSentence id="denominator" text={denominatorSentence(activeOnly, unit)} status={tag(activeOnly === DUEL_DEFAULTS.activeOnly)} why={WHY.denominator}>
                  <Toggle checked={activeOnly} onChange={setActiveOnly} label="Nur Kinder, die mitmachen" />
                </RuleSentence>
              )}
              {kind === "practice" && dayWins && (
                <RuleSentence id="dayWins" text={DAY_WINS_TEXT} status="angepasst" why={WHY.dayWins} removeLabel="Tageswertung entfernen" onRemove={() => rules.removeRule("Tageswertung entfernen", () => setDayWins(false), () => setDayWins(true))} />
              )}
              {kind === "practice" && secretForm.on && (
                <RuleSentence id="secret" text={secretSentence(secretForm.from, false, secretForm.reveal)} status="angepasst" why={WHY.secretDuel} error={rules.of("secret")} removeLabel="Geheime Phase entfernen" onRemove={() => rules.removeRule("Geheime Phase entfernen", () => setSecretForm({ ...secretForm, on: false }), () => setSecretForm({ ...secretForm, on: true }))}>
                  <SecretFields form={secretForm} onChange={setSecretForm} fromHour={fromNow} toHour={toNow} onlyLast revealHint="Am nächsten Morgen wird automatisch aufgelöst. Du kannst vorher auflösen, mit Siegerehrung am Beamer." />
                </RuleSentence>
              )}
            </RuleList>
          </>
        )}
        {rules.undo && <RuleUndo label={rules.undo.label} onRestore={rules.restoreRule} />}
        <RuleIssue error={rules.error} onOpen={rules.setOpen} />
        {rules.error?.rule === null && <RuleError message={rules.error.message} />}
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
          {(!classId || chosen.length === 0) && <p className="rl-blocked" id="duel-blocked">{!classId ? "Wähle zuerst eine Klasse." : "Wähle zuerst eine Gegnerklasse."}</p>}
          <button type="submit" className="button primary" aria-describedby={!classId || chosen.length === 0 ? "duel-blocked" : undefined} disabled={busy || !classId || chosen.length === 0}>{busy ? "Wird angelegt …" : chosen.some((id) => !options?.find((item) => item.classId === id)?.own) ? "Einladen" : "Anlegen"}</button>
        </div>
      </form>
    </Dialog>
  );
}
