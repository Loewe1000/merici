// Lehrkraft: Dialog „Challenge bearbeiten“ (Detailseite, auch während die Challenge läuft). Änderbar: Titel, Enddatum, Zeitfenster,
// Tagesziel je Kind. Thema, Zählart und Beginn sind fest. Vor dem Start sind auch die übrigen Regeln änderbar, danach stehen sie als
// gesperrte Sätze mit Grund da. Gleiche Satzliste wie „Neue Challenge“. Änderungen gelten ab heute.
import { useState, type FormEvent } from "react";
import { Dialog, todayIso } from "../common";
import { errorMessage } from "@app/src/api";
import { challengeApi } from "./api-challenge";
import type { ChallengeStanding, UpdateChallenge } from "../../shared/challenge-types";
import { DEFAULT_REVEAL_HOUR } from "./secretPhase";
import { allTopicsText, topicsSummary } from "./TopicPicker";
import { FormLine, Pair, Sub } from "./FormLine";
import { SecretFields, secretFormOf, secretSettings } from "./SecretSetting";
import { SLACK_OPTIONS, UNIT_OPTIONS } from "./NewChallengeDialog";
import { Segment, Toggle } from "../controls";
import { CapField, capValue, type CapForm } from "./CapSetting";
import { LockedField, AddChips, RuleError, RuleIssue, RuleList, RuleSentence, RuleSummary, RuleUndo, useRuleState, type AddChip } from "./RuleList";
import {
  GOAL_COUNTS_TEXT, TEAM_OF_DAY_TEXT, WHY, capSentence, clampInt, countSentence, dayCountOf, goalSentence, joinParts, rangeShort, secretSentence, slackWhy,
  togetherSentence, windowSentence,
} from "./ruleForm";
import "./teacher-challenge.css";

const LOCKED = "ab Start fest";
const TIP = "Die Challenge läuft, diese Regel ist fest.";
/** Beim Bearbeiten: geändert gegenüber dem gespeicherten Stand, sonst unverändert */
const tag = (changed: boolean) => (changed ? "geändert" : undefined);

export function EditChallengeDialog({ standing, onSaved, onClose }: { standing: ChallengeStanding; onSaved(next: ChallengeStanding): void; onClose(): void }) {
  const { challenge } = standing;
  const settings = challenge.settings;
  const forming = challenge.state === "forming";
  const today = todayIso();
  const [title, setTitle] = useState(challenge.title);
  const [endsOn, setEndsOn] = useState(challenge.endsOn);
  const [fromHour, setFromHour] = useState(String(settings.fromHour));
  const [toHour, setToHour] = useState(String(settings.toHour));
  const [goal, setGoal] = useState(String(settings.goalPerKid));
  // Höchstmenge: bisheriger Wert steht im Feld (Standard = doppeltes Ziel bleibt leer und folgt dem Ziel)
  const [capForm, setCapForm] = useState<CapForm>({ off: settings.capPerKidDay === undefined, text: settings.capPerKidDay !== undefined && settings.capPerKidDay !== settings.goalPerKid * 2 ? String(settings.capPerKidDay) : "" });
  const [secretForm, setSecretForm] = useState(() => secretFormOf(settings, settings.toHour));
  const [scoring, setScoring] = useState({ goalCounts: settings.goalCounts === true, teamOfDay: settings.teamOfDay === true });
  const [weightSteps, setWeightSteps] = useState(settings.weightSteps === true);
  const together = settings.mode === "together";
  const [slack, setSlack] = useState(settings.togetherSlack ?? 25);
  const [needed, setNeeded] = useState(String(settings.togetherDays ?? 1));
  const [busy, setBusy] = useState(false);
  const rules = useRuleState();
  const fixedGoal = settings.dailyGoal !== undefined;
  const unitWord = settings.unit === "points" ? "Punkte" : "Aufgaben";
  const minEnd = challenge.startsOn > today ? challenge.startsOn : today;
  const goalNumber = clampInt(goal, 1, 1000, settings.goalPerKid);
  const days = dayCountOf(challenge.startsOn, endsOn);
  const kids = challenge.teams.reduce((sum, team) => sum + team.size, 0);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const from = clampInt(fromHour, 0, 23, settings.fromHour);
    const to = clampInt(toHour, 1, 24, settings.toHour);
    if (!title.trim()) { rules.fail("base", "Der Titel fehlt."); return; }
    if (endsOn < minEnd) { rules.fail("base", endsOn < challenge.startsOn ? "Das Ende liegt vor dem Beginn." : "Das Ende darf nicht vor heute liegen."); return; }
    if (to <= from) { rules.fail("window", "Das Zeitfenster endet vor seinem Anfang."); return; }
    // Geheime Phase nur vor dem Start änderbar; geschickt wird nur, was sich ändert (aus = null)
    const secret = forming && !together ? secretSettings(secretForm, from, to) : { settings: null };
    if (secret.error) { rules.fail("secret", secret.error); return; }
    const was = settings.secretFromHour !== undefined;
    const changed = forming && (was !== secretForm.on || (secretForm.on && (secret.settings?.secretFromHour !== settings.secretFromHour || secret.settings?.secretDays !== (settings.secretDays ?? "every") || secret.settings?.revealHour !== (settings.revealHour ?? DEFAULT_REVEAL_HOUR))));
    const secretPatch: Record<string, unknown> = !changed ? {} : secret.settings ?? { secretFromHour: null, secretDays: null, revealHour: null };
    // Wertung nur vor dem Start änderbar; geschickt wird nur, was sich ändert
    const scoringPatch: { goalCounts?: boolean; teamOfDay?: boolean } = forming && !together
      ? { ...(scoring.goalCounts !== (settings.goalCounts === true) ? { goalCounts: scoring.goalCounts } : {}), ...(scoring.teamOfDay !== (settings.teamOfDay === true) ? { teamOfDay: scoring.teamOfDay } : {}) }
      : {};
    // „Alle zusammen“: Spielraum und Gesamtziel nur vor dem Start änderbar; geschickt wird nur, was sich ändert
    const neededNumber = clampInt(needed, 1, Math.max(1, days), settings.togetherDays ?? 1);
    const togetherPatch: { togetherSlack?: number; togetherDays?: number } = forming && together
      ? { ...(slack !== (settings.togetherSlack ?? 25) ? { togetherSlack: slack } : {}), ...(neededNumber !== settings.togetherDays ? { togetherDays: neededNumber } : {}) }
      : {};
    // Höchstmenge je Kind und Tag (nur vor dem Start): leeres Feld = doppeltes Tagesziel, „ohne Grenze“ = null; nur senden, was sich ändert
    const capWanted = capValue(capForm, goalNumber * 2);
    const capNext = capWanted === undefined ? goalNumber * 2 : capWanted;
    const capPatch: { capPerKidDay?: number | null } = forming && capNext !== (settings.capPerKidDay ?? null) ? { capPerKidDay: capNext } : {};
    // „Mehr Schritte, mehr Punkte“ (nur Zählart Punkte) nur vor dem Start änderbar; geschickt wird nur, was sich ändert
    const weightPatch: { weightSteps?: boolean } = forming && settings.unit === "points" && weightSteps !== (settings.weightSteps === true) ? { weightSteps } : {};
    const patch: NonNullable<UpdateChallenge["settings"]> & typeof scoringPatch & typeof togetherPatch & typeof weightPatch = { fromHour: from, toHour: to, ...(fixedGoal && goalNumber === settings.goalPerKid ? {} : { goalPerKid: goalNumber }), ...capPatch, ...secretPatch, ...scoringPatch, ...togetherPatch, ...weightPatch };
    setBusy(true);
    rules.clear();
    try {
      const next = await challengeApi.update(challenge.id, { title: title.trim(), endsOn, settings: patch });
      onSaved(next);
      onClose();
    } catch (err) {
      rules.fail(null, errorMessage(err));
      setBusy(false);
    }
  }

  const topicText = topicsSummary(settings.topics ?? (settings.topic ? [settings.topic] : []), allTopicsText());
  const from = clampInt(fromHour, 0, 23, settings.fromHour);
  const to = clampInt(toHour, 1, 24, settings.toHour);
  const neededNow = clampInt(needed, 1, Math.max(1, days), 1);
  const capShown = capValue(capForm, goalNumber * 2) ?? goalNumber * 2;
  const secretChanged = secretForm.on !== (settings.secretFromHour !== undefined)
    || (secretForm.on && (secretForm.from !== String(settings.secretFromHour) || secretForm.days !== (settings.secretDays ?? "every") || secretForm.reveal !== String(settings.revealHour ?? DEFAULT_REVEAL_HOUR)));
  const weightNow = forming ? weightSteps : settings.weightSteps === true;

  const chips: AddChip[] = !forming ? [] : [
    ...(!together && !secretForm.on ? [{ id: "secret", label: "Geheime Phase", onAdd: () => { setSecretForm({ ...secretForm, on: true }); rules.setOpen("secret"); } }] : []),
    ...(!together && !scoring.goalCounts ? [{ id: "goalCounts", label: "Wertung mit Tagesziel", onAdd: () => { setScoring({ ...scoring, goalCounts: true }); rules.setOpen("goalCounts"); } }] : []),
    ...(!together && !scoring.teamOfDay ? [{ id: "teamOfDay", label: "Team des Tages", onAdd: () => { setScoring({ ...scoring, teamOfDay: true }); rules.setOpen("teamOfDay"); } }] : []),
    ...(capForm.off ? [{ id: "cap", label: "Höchstmenge", onAdd: () => { setCapForm({ text: "", off: false }); rules.setOpen("cap"); } }] : []),
  ];

  return (
    <Dialog title="Challenge bearbeiten" onClose={onClose} className="tch-dialog">
      <form className="form tch-form" onSubmit={submit}>
        <RuleSummary
          line={joinParts([title.trim() || "Challenge", rangeShort(challenge.startsOn, endsOn) || "Zeitraum prüfen"])}
          notes={[together ? "Gilt ab heute. Abgeschlossene Tage bleiben, wie sie waren." : "Gilt ab heute. Abgeschlossene Tage und ihre Tagessiege bleiben, wie sie waren."]}
        />
        <div className="rl-base">
          <FormLine label="Titel">
            <div className="tch-single">
              <input aria-label="Titel" value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} required />
            </div>
          </FormLine>
          <FormLine label="Thema">
            <LockedField text={topicText} />
            <span className="muted tch-hint">Das Thema ist fest.</span>
          </FormLine>
          <FormLine label="Zeitraum">
            <Pair>
              <Sub caption="Von">
                <span className="tch-locked"><input type="date" aria-label="Von" value={challenge.startsOn} disabled /></span>
                <span className="muted tch-hint">Der Beginn ist fest.</span>
              </Sub>
              <Sub as="label" caption="Bis"><input type="date" value={endsOn} min={minEnd} onChange={(event) => setEndsOn(event.target.value)} required /></Sub>
            </Pair>
          </FormLine>
          {rules.error?.rule === "base" && <RuleError message={rules.error.message} />}
        </div>

        <RuleList
          label="So läuft es"
          open={rules.open}
          onOpenChange={rules.setOpen}
          after={(
            <>
              <AddChips items={chips} />
              <p className="muted tch-hint">{forming ? "Die Teams kannst du bis zum Start noch mischen und tauschen." : (challenge.teamMode === "self" ? "Die Teams sind fest. Wer neu in die Klasse kommt, wählt ein Team selbst." : "Die Teams sind fest. Wer neu in die Klasse kommt, kommt ins kleinste Team.")}</p>
            </>
          )}
        >
          {forming && settings.unit === "points" ? (
            <RuleSentence id="count" text={countSentence(settings.unit, weightSteps)} status={tag(weightSteps !== (settings.weightSteps === true))} why={`${WHY.countPoints} ${WHY.weightSteps}`}>
              <Sub caption="Was zählt">
                <span className="tch-locked"><Segment size="sm" wide aria-label="Was zählt" value={settings.unit} disabled onChange={() => undefined} options={UNIT_OPTIONS} /></span>
                <span className="muted tch-hint">Die Zählart ist fest.</span>
              </Sub>
              <Toggle checked={weightSteps} onChange={setWeightSteps} label="Mehr Schritte, mehr Punkte" />
            </RuleSentence>
          ) : (
            <RuleSentence id="count" text={countSentence(settings.unit, weightNow)} locked={forming ? "Zählart fest" : LOCKED} lockTip={forming ? "Die Zählart lässt sich nicht ändern." : TIP} />
          )}
          <RuleSentence id="goal" text={goalSentence(goalNumber, settings.unit)} status={tag(goalNumber !== settings.goalPerKid)} why={together ? WHY.goalTogether : WHY.goal}>
            <Sub as="label" caption={`Tagesziel je Kind (${unitWord})`}>
              <input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={1000} value={goal} onChange={(event) => setGoal(event.target.value)} />
              <span className="muted tch-hint">Je Team: Ziel mal Zahl der Kinder des Tages.</span>
            </Sub>
          </RuleSentence>
          {together && (forming ? (
            <RuleSentence
              id="together"
              text={togetherSentence(neededNow, days, kids > 0 ? neededNow * goalNumber * kids : null, slack, settings.unit)}
              status={tag(slack !== (settings.togetherSlack ?? 25) || neededNow !== settings.togetherDays)}
              why={`${slackWhy(slack, "Team")} ${WHY.togetherTeam}`}
            >
              <Pair>
                <Sub caption="Ausgleich je Team">
                  <Segment<number> size="sm" wide aria-label="Ausgleich je Team" value={slack} onChange={setSlack} options={SLACK_OPTIONS} />
                </Sub>
                <Sub as="label" caption="Gesamtziel: Tagesziel an … Tagen">
                  <span className="tch-together-days">
                    <input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={Math.max(1, days)} value={needed} onChange={(event) => setNeeded(event.target.value)} />
                    <span>von {days} Tagen</span>
                  </span>
                  {kids > 0 && <span className="tch-together-live" role="status">Tagesziel an {neededNow} von {days} Tagen, das sind {neededNow * goalNumber * kids} {unitWord}</span>}
                </Sub>
              </Pair>
            </RuleSentence>
          ) : (
            <RuleSentence id="together" text={togetherSentence(settings.togetherDays ?? 1, days, null, settings.togetherSlack ?? 25, settings.unit)} locked={LOCKED} lockTip={TIP} />
          ))}
          {forming ? (!capForm.off && (
            <RuleSentence
              id="cap"
              text={capSentence(capShown, settings.unit)}
              status={tag(capShown !== settings.capPerKidDay)}
              why={WHY.cap}
              removeLabel="Höchstmenge entfernen"
              onRemove={() => rules.removeRule("Höchstmenge entfernen", () => setCapForm({ ...capForm, off: true }), () => setCapForm(capForm))}
            >
              <CapField form={capForm} onChange={setCapForm} unitWord={unitWord} standard={goalNumber * 2} />
            </RuleSentence>
          )) : <RuleSentence id="cap" text={capSentence(settings.capPerKidDay ?? null, settings.unit)} locked={LOCKED} lockTip={TIP} />}
          <RuleSentence id="window" text={windowSentence(from, to)} status={tag(from !== settings.fromHour || to !== settings.toHour)} why={WHY.window} error={rules.of("window")}>
            <Pair>
              <Sub as="label" caption="Zeitfenster ab (Uhr)"><input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={0} max={23} value={fromHour} onChange={(event) => setFromHour(event.target.value)} /></Sub>
              <Sub as="label" caption="Zeitfenster bis (Uhr)"><input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={24} value={toHour} onChange={(event) => setToHour(event.target.value)} /></Sub>
            </Pair>
          </RuleSentence>
          {!together && forming && secretForm.on && (
            <RuleSentence id="secret" text={secretSentence(secretForm.from, secretForm.days === "every", secretForm.reveal)} status={tag(secretChanged)} why={WHY.secretTeam} error={rules.of("secret")} removeLabel="Geheime Phase entfernen" onRemove={() => rules.removeRule("Geheime Phase entfernen", () => setSecretForm({ ...secretForm, on: false }), () => setSecretForm({ ...secretForm, on: true }))}>
              <SecretFields form={secretForm} onChange={setSecretForm} fromHour={from} toHour={to} />
            </RuleSentence>
          )}
          {!together && !forming && settings.secretFromHour !== undefined && (
            <RuleSentence id="secret" text={secretSentence(settings.secretFromHour, settings.secretDays !== "last", settings.revealHour ?? DEFAULT_REVEAL_HOUR)} locked={LOCKED} lockTip={TIP} />
          )}
          {!together && forming && scoring.goalCounts && (
            <RuleSentence id="goalCounts" text={GOAL_COUNTS_TEXT} status={tag(!settings.goalCounts)} why={WHY.goalCounts} removeLabel="Wertung mit Tagesziel entfernen" onRemove={() => rules.removeRule("Wertung mit Tagesziel entfernen", () => setScoring({ ...scoring, goalCounts: false }), () => setScoring({ ...scoring, goalCounts: true }))} />
          )}
          {!together && !forming && settings.goalCounts && <RuleSentence id="goalCounts" text={GOAL_COUNTS_TEXT} locked={LOCKED} lockTip={TIP} />}
          {!together && forming && scoring.teamOfDay && (
            <RuleSentence id="teamOfDay" text={TEAM_OF_DAY_TEXT} status={tag(!settings.teamOfDay)} why={WHY.teamOfDay} removeLabel="Team des Tages entfernen" onRemove={() => rules.removeRule("Team des Tages entfernen", () => setScoring({ ...scoring, teamOfDay: false }), () => setScoring({ ...scoring, teamOfDay: true }))} />
          )}
          {!together && !forming && settings.teamOfDay && <RuleSentence id="teamOfDay" text={TEAM_OF_DAY_TEXT} locked={LOCKED} lockTip={TIP} />}
        </RuleList>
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
