// Lehrkraft: Dialog „Neue Challenge“. Oben die Grundangaben (Art, Klasse und Teams, Thema, Zeitraum), darunter „So läuft es“: die Regeln als
// Sätze mit den aktuellen Werten (Zählart, Tagesziel, Höchstmenge, Zeitfenster, Teams, Extras). Kopfzeile mit Zusammenfassung statt Vorschau.
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Dialog, formatClassName, todayIso } from "../common";
import { Select } from "../Select";
import { Segment, Toggle } from "../controls";
import { CapField, capValue, type CapForm } from "./CapSetting";
import { errorMessage } from "@app/src/api";
import { challengeApi } from "./api-challenge";
import type { ClassInfo } from "@app/src/shared/api-types";
import { DEFAULT_CLASS_CHALLENGE_PREFS, DEFAULT_GOAL_PER_KID, MIN_TEAM_SIZE, type ClassChallengePrefs, type ScoreTopic, type ScoreUnit, type TeamMode } from "../../shared/challenge-types";
import { TopicPicker } from "./TopicPicker";
import { FormLine, Pair, Sub } from "./FormLine";
import { SecretFields, secretFormOf, secretSettings } from "./SecretSetting";
import { AddChips, RuleError, RuleIssue, RuleList, RuleSentence, RuleSummary, RuleUndo, useRuleState, type AddChip } from "./RuleList";
import {
  GOAL_COUNTS_TEXT, TEAM_DEFAULTS, TEAM_OF_DAY_TEXT, WHY, addDays, capSentence, clampInt, countSentence, dayCountOf, goalSentence, joinParts, rangeShort, secretSentence,
  slackWhy, suggestedDays, teamModeSentence, togetherSentence, unitWordOf, windowSentence,
} from "./ruleForm";
import { href, navigate } from "@app/src/ui/router";
import "./teacher-challenge.css";

export { addDays, shortDate } from "./ruleForm";

/** Zählart und Teambildung: je ein Segment (auch in den anderen Challenge-Dialogen und den Klasseneinstellungen) */
export const UNIT_OPTIONS: { value: ScoreUnit; label: string }[] = [{ value: "points", label: "Punkte" }, { value: "tasks", label: "Aufgaben" }];
export const TEAM_MODE_OPTIONS: { value: TeamMode; label: string }[] = [
  { value: "balanced", label: "Zufällig, ausgewogen" },
  { value: "random", label: "Ganz zufällig" },
  { value: "self", label: "Kinder wählen selbst" },
];

/** Art der Challenge und Spielraum bei „Alle zusammen“ (auch im Bearbeiten-Dialog) */
export type ChallengeMode = "compete" | "together";
export const MODE_OPTIONS: { value: ChallengeMode; label: string }[] = [{ value: "compete", label: "Gegeneinander" }, { value: "together", label: "Alle zusammen" }];
export const SLACK_OPTIONS: { value: number; label: string }[] = [{ value: 0, label: "Kein Ausgleich" }, { value: 25, label: "Ausgleich erlaubt" }];

/** Erklärung zur Teambildung (Zeile „Warum?“ im Satz „Teams“) */
export const teamModeWhy = (mode: TeamMode) => (mode === "balanced" ? WHY.teamsBalanced : mode === "random" ? WHY.teamsRandom : WHY.teamsSelf);

/** Vorschlag: 3 bis 5 Kinder je Team, 2 bis 6 Teams; höchstens so viele, dass jedes Team mindestens 3 Kinder hat */
const maxTeams = (students: number) => Math.min(6, Math.floor(students / MIN_TEAM_SIZE));
const suggestTeams = (students: number) => Math.max(2, Math.min(maxTeams(students), Math.round(students / 4)));
const tag = (standard: boolean) => (standard ? "Standard" : "angepasst");

export function NewChallengeDialog({ classes, onClose }: { classes: ClassInfo[]; onClose: () => void }) {
  const usable = useMemo(() => classes.filter((item) => item.canAssign && item.access !== "none"), [classes]);
  const [classId, setClassId] = useState(usable[0]?.id ?? "");
  const classInfo = usable.find((item) => item.id === classId);
  const [teamCount, setTeamCount] = useState(3);
  const [countTouched, setCountTouched] = useState(false);
  const [startsOn, setStartsOn] = useState(todayIso());
  const [endsOn, setEndsOn] = useState(addDays(todayIso(), 6));
  const [unit, setUnit] = useState<ScoreUnit>(TEAM_DEFAULTS.unit);
  const [goal, setGoal] = useState(String(DEFAULT_GOAL_PER_KID.points));
  const [capForm, setCapForm] = useState<CapForm>({ text: "", off: false });
  const [topics, setTopics] = useState<ScoreTopic[]>([]);
  const [fromHour, setFromHour] = useState(String(TEAM_DEFAULTS.fromHour));
  const [toHour, setToHour] = useState(String(TEAM_DEFAULTS.toHour));
  const [secretForm, setSecretForm] = useState(() => secretFormOf(undefined, TEAM_DEFAULTS.toHour));
  const [scoring, setScoring] = useState({ goalCounts: false, teamOfDay: false });
  const [weightSteps, setWeightSteps] = useState(TEAM_DEFAULTS.weightSteps);   // „Mehr Schritte, mehr Punkte“: neue Challenges standardmäßig an
  const [mode, setMode] = useState<ChallengeMode>("compete");
  const [slack, setSlack] = useState(TEAM_DEFAULTS.slack);
  const [needed, setNeeded] = useState("");   // leer = Vorschlag: gut die Hälfte der Tage (halbe Tageszahl abgerundet plus 1)
  const [prefs, setPrefs] = useState<ClassChallengePrefs | null>(null);
  const [teamMode, setTeamMode] = useState<TeamMode>(DEFAULT_CLASS_CHALLENGE_PREFS.teamMode);
  const [busy, setBusy] = useState(false);
  const rules = useRuleState();

  // Vorschlag für die Teamzahl aus der Klassengröße
  useEffect(() => { if (classInfo && !countTouched) setTeamCount(suggestTeams(classInfo.studentCount)); }, [classInfo, countTouched]);
  // Teams zufällig oder selbst: aus der Klasseneinstellung vorbelegen
  useEffect(() => {
    if (!classId) return;
    let live = true;
    setPrefs(null);
    challengeApi.prefs(classId).then((value) => { if (live) { setPrefs(value); setTeamMode(value.teamMode); } }).catch(() => { if (live) setPrefs(DEFAULT_CLASS_CHALLENGE_PREFS); });
    return () => { live = false; };
  }, [classId]);

  const off = prefs !== null && !prefs.enabled;
  const kids = classInfo?.studentCount ?? 0;
  const limit = maxTeams(kids);
  const goalNumber = clampInt(goal, 1, 1000, DEFAULT_GOAL_PER_KID[unit]);
  const together = mode === "together";
  const dayCount = dayCountOf(startsOn, endsOn);
  const neededNumber = clampInt(needed, 1, Math.max(1, dayCount), suggestedDays(dayCount));
  const chooseUnit = (next: ScoreUnit) => { setUnit(next); setGoal(String(DEFAULT_GOAL_PER_KID[next])); };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!classId) { rules.fail("base", "Bitte wähle eine Klasse."); return; }
    if (endsOn < startsOn) { rules.fail("base", "Das Ende liegt vor dem Anfang."); return; }
    const from = clampInt(fromHour, 0, 23, 7);
    const to = clampInt(toHour, 1, 24, 20);
    if (to <= from) { rules.fail("window", "Das Zeitfenster endet vor seinem Anfang."); return; }
    if (kids > 0 && teamCount > limit) { rules.fail("base", `Für ${teamCount} Teams brauchst du mindestens ${teamCount * MIN_TEAM_SIZE} Kinder, die Klasse hat ${kids}.`); return; }
    const secret = together ? { settings: null } : secretSettings(secretForm, from, to);
    if (secret.error) { rules.fail("secret", secret.error); return; }
    setBusy(true);
    rules.clear();
    try {
      // Challenges sind standardmäßig aus: Anlegen schaltet sie für die Klasse ein
      if (off) await challengeApi.setPrefs(classId, { enabled: true, teamMode });
      const created = await challengeApi.create({
        classId, teamMode, teamCount, startsOn, endsOn,
        settings: { unit, goalPerKid: goalNumber, fromHour: from, toHour: to, ...(capValue(capForm, goalNumber * 2) !== undefined ? { capPerKidDay: capValue(capForm, goalNumber * 2) } : {}), ...(unit === "points" ? { weightSteps } : {}), ...(topics.length ? { topics } : {}), ...(together
          ? { mode: "together" as const, togetherSlack: slack, togetherDays: neededNumber }
          : { ...(secret.settings ?? {}), ...(scoring.goalCounts ? { goalCounts: true } : {}), ...(scoring.teamOfDay ? { teamOfDay: true } : {}) }) },
      });
      navigate(href.teacherChallenge(created.challenge.id));
    } catch (err) {
      rules.fail(null, errorMessage(err));
      setBusy(false);
    }
  }

  const teamLo = kids > 0 ? Math.floor(kids / teamCount) : 0;
  const teamHi = kids > 0 ? Math.ceil(kids / teamCount) : 0;
  const range = (lo: number, hi: number) => (lo === hi ? String(lo) : `${lo} bis ${hi}`);
  const unitWord = unitWordOf(unit);
  const dailyAll = goalNumber * kids;
  const totalGoal = neededNumber * dailyAll;
  const from = clampInt(fromHour, 0, 23, 7);
  const to = clampInt(toHour, 1, 24, 20);
  const capShown = capValue(capForm, goalNumber * 2) ?? goalNumber * 2;

  const chips: AddChip[] = [
    ...(!together && !secretForm.on ? [{ id: "secret", label: "Geheime Phase", onAdd: () => { setSecretForm({ ...secretForm, on: true }); rules.setOpen("secret"); } }] : []),
    ...(!together && !scoring.goalCounts ? [{ id: "goalCounts", label: "Wertung mit Tagesziel", onAdd: () => { setScoring({ ...scoring, goalCounts: true }); rules.setOpen("goalCounts"); } }] : []),
    ...(!together && !scoring.teamOfDay ? [{ id: "teamOfDay", label: "Team des Tages", onAdd: () => { setScoring({ ...scoring, teamOfDay: true }); rules.setOpen("teamOfDay"); } }] : []),
    ...(capForm.off ? [{ id: "cap", label: "Höchstmenge", onAdd: () => { setCapForm({ text: "", off: false }); rules.setOpen("cap"); } }] : []),
  ];

  return (
    <Dialog title="Neue Challenge" onClose={onClose} className="tch-dialog">
      <form className="form tch-form" onSubmit={submit}>
        {usable.length === 0 ? <p>Du hast keine Klasse, in der du Challenges anlegen kannst.</p> : (
          <>
            <RuleSummary
              line={joinParts([classInfo ? formatClassName(classInfo.name) : "Klasse", together ? "Alle zusammen" : "Gegeneinander", rangeShort(startsOn, endsOn) || "Zeitraum prüfen"])}
              notes={[joinParts([`${teamCount} Teams${kids > 0 ? ` à ${range(teamLo, teamHi)} Kinder` : ""}`, kids > 0 && (together ? `Tagesziel der Klasse ${dailyAll} ${unitWord}` : `Teamziel pro Tag ${range(goalNumber * teamLo, goalNumber * teamHi)} ${unitWord}`)])]}
            />
            <div className="rl-base">
              {off && <p className="tch-note">Challenges sind für diese Klasse noch aus. Mit „Anlegen“ schaltest du sie ein.</p>}
              <FormLine label="Art">
                <Segment<ChallengeMode> wide size="sm" aria-label="Art der Challenge" value={mode} onChange={setMode} options={MODE_OPTIONS} />
                <span className="muted tch-hint">{together ? "Alle Teams arbeiten gemeinsam an einem Ziel. Es gibt keine Sieger." : "Die Teams treten gegeneinander an. Wer sein Tagesziel zuerst schafft, gewinnt den Tag."}</span>
              </FormLine>
              <FormLine label="Für wen">
                <Pair>
                  <Sub caption="Klasse">
                    <Select wide aria-label="Klasse" value={classId} onChange={(value) => { setClassId(value); setCountTouched(false); }} options={usable.map((item) => ({ value: item.id, label: formatClassName(item.name) }))} />
                  </Sub>
                  <Sub caption="Anzahl Teams">
                    <Segment<number> size="sm" wide aria-label="Anzahl Teams" value={teamCount} onChange={(n) => { setTeamCount(n); setCountTouched(true); }} options={[2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n), disabled: kids > 0 && n > limit }))} />
                  </Sub>
                </Pair>
                {kids > 0 && limit >= 2 && <span className="muted tch-hint">Bei {kids} Kindern und mindestens {MIN_TEAM_SIZE} je Team sind höchstens {limit} Teams möglich.</span>}
                {kids > 0 && limit < 2 && <span className="tch-note">Für Teams braucht die Klasse mindestens {2 * MIN_TEAM_SIZE} Kinder, sie hat {kids}.</span>}
              </FormLine>
              <TopicPicker value={topics} onChange={setTopics} classGrade={classInfo?.grade ?? null} />
              <FormLine label="Zeitraum">
                <Pair>
                  <Sub as="label" caption="Von"><input type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} required /></Sub>
                  <Sub as="label" caption="Bis"><input type="date" value={endsOn} min={startsOn} onChange={(event) => setEndsOn(event.target.value)} required /></Sub>
                </Pair>
              </FormLine>
              {rules.error?.rule === "base" && <RuleError message={rules.error.message} />}
            </div>

            <RuleList label="So läuft es" open={rules.open} onOpenChange={rules.setOpen} after={<AddChips items={chips} />}>
              <RuleSentence id="count" text={countSentence(unit, weightSteps)} status={tag(unit === TEAM_DEFAULTS.unit && weightSteps === TEAM_DEFAULTS.weightSteps)} why={unit === "points" ? `${WHY.countPoints} ${WHY.weightSteps}` : WHY.countTasks}>
                <Sub caption="Was zählt">
                  <Segment<ScoreUnit> size="sm" wide aria-label="Was zählt" value={unit} onChange={chooseUnit} options={UNIT_OPTIONS} />
                </Sub>
                {unit === "points" && <Toggle checked={weightSteps} onChange={setWeightSteps} label="Mehr Schritte, mehr Punkte" />}
              </RuleSentence>
              <RuleSentence id="goal" text={goalSentence(goalNumber, unit)} status={tag(goalNumber === DEFAULT_GOAL_PER_KID[unit])} why={together ? WHY.goalTogether : WHY.goal} error={rules.of("goal")}>
                <Sub as="label" caption={`Tagesziel je Kind (${unitWord})`}>
                  <input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={1000} value={goal} onChange={(event) => setGoal(event.target.value)} />
                </Sub>
              </RuleSentence>
              {together && (
                <RuleSentence id="together" text={togetherSentence(neededNumber, dayCount, kids > 0 ? totalGoal : null, slack, unit)} status={tag(slack === TEAM_DEFAULTS.slack && needed === "")} why={`${slackWhy(slack, "Team")} ${WHY.togetherTeam}`} error={rules.of("together")}>
                  <Pair>
                    <Sub caption="Ausgleich je Team">
                      <Segment<number> size="sm" wide aria-label="Ausgleich je Team" value={slack} onChange={setSlack} options={SLACK_OPTIONS} />
                    </Sub>
                    <Sub as="label" caption="Gesamtziel: Tagesziel an … Tagen">
                      <span className="tch-together-days">
                        <input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={Math.max(1, dayCount)} value={needed === "" ? String(neededNumber) : needed} onChange={(event) => setNeeded(event.target.value)} />
                        <span>von {dayCount} Tagen</span>
                      </span>
                      {kids > 0 && <span className="tch-together-live" role="status">Tagesziel an {neededNumber} von {dayCount} Tagen, das sind {totalGoal} {unitWord}</span>}
                    </Sub>
                  </Pair>
                </RuleSentence>
              )}
              {!capForm.off && (
                <RuleSentence id="cap" text={capSentence(capShown, unit)} status={tag(capForm.text.trim() === "")} why={WHY.cap} removeLabel="Höchstmenge entfernen" onRemove={() => rules.removeRule("Höchstmenge entfernen", () => setCapForm({ ...capForm, off: true }), () => setCapForm(capForm))}>
                  <CapField form={capForm} onChange={setCapForm} unitWord={unitWord} standard={goalNumber * 2} />
                </RuleSentence>
              )}
              <RuleSentence id="window" text={windowSentence(from, to)} status={tag(from === TEAM_DEFAULTS.fromHour && to === TEAM_DEFAULTS.toHour)} why={WHY.window} error={rules.of("window")}>
                <Pair>
                  <Sub as="label" caption="Ab (Uhr)"><input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={0} max={23} value={fromHour} onChange={(event) => setFromHour(event.target.value)} /></Sub>
                  <Sub as="label" caption="Bis (Uhr)"><input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={24} value={toHour} onChange={(event) => setToHour(event.target.value)} /></Sub>
                </Pair>
              </RuleSentence>
              <RuleSentence id="teams" text={teamModeSentence(teamMode)} status={tag(teamMode === (prefs?.teamMode ?? DEFAULT_CLASS_CHALLENGE_PREFS.teamMode))} why={teamModeWhy(teamMode)}>
                <Segment<TeamMode> wide size="sm" aria-label="Teambildung" value={teamMode} onChange={setTeamMode} options={TEAM_MODE_OPTIONS} />
              </RuleSentence>
              {!together && secretForm.on && (
                <RuleSentence id="secret" text={secretSentence(secretForm.from, secretForm.days === "every", secretForm.reveal)} status="angepasst" why={WHY.secretTeam} error={rules.of("secret")} removeLabel="Geheime Phase entfernen" onRemove={() => rules.removeRule("Geheime Phase entfernen", () => setSecretForm({ ...secretForm, on: false }), () => setSecretForm({ ...secretForm, on: true }))}>
                  <SecretFields form={secretForm} onChange={setSecretForm} fromHour={from} toHour={to} />
                </RuleSentence>
              )}
              {!together && scoring.goalCounts && (
                <RuleSentence id="goalCounts" text={GOAL_COUNTS_TEXT} status="angepasst" why={WHY.goalCounts} removeLabel="Wertung mit Tagesziel entfernen" onRemove={() => rules.removeRule("Wertung mit Tagesziel entfernen", () => setScoring({ ...scoring, goalCounts: false }), () => setScoring({ ...scoring, goalCounts: true }))} />
              )}
              {!together && scoring.teamOfDay && (
                <RuleSentence id="teamOfDay" text={TEAM_OF_DAY_TEXT} status="angepasst" why={WHY.teamOfDay} removeLabel="Team des Tages entfernen" onRemove={() => rules.removeRule("Team des Tages entfernen", () => setScoring({ ...scoring, teamOfDay: false }), () => setScoring({ ...scoring, teamOfDay: true }))} />
              )}
            </RuleList>
          </>
        )}
        {rules.undo && <RuleUndo label={rules.undo.label} onRestore={rules.restoreRule} />}
        <RuleIssue error={rules.error} onOpen={rules.setOpen} />
        {rules.error?.rule === null && <RuleError message={rules.error.message} />}
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
          <button type="submit" className="button primary" disabled={busy || !classId}>{busy ? "Wird angelegt …" : "Anlegen"}</button>
        </div>
      </form>
    </Dialog>
  );
}
