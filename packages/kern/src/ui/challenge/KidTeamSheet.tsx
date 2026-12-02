// Team-Seite als Dialog: Mitglieder des eigenen Teams (Namen), Tage im Überblick, Regeln, bei „forming“ Namen würfeln.
import { useState } from "react";
import { Check, Dices, Lock, Sparkles, Star, Trophy } from "lucide-react";
import { Dialog } from "../common";
import type { StudentChallengeView } from "../../shared/challenge-types";
import { challengeApi } from "./api-challenge";
import { errorMessage } from "@app/src/api";
import { challengeUi } from "@app/src/ui/challenge.app";
import { TeamIcon } from "./teamIcons";
import { KidCountHint } from "./KidCountHint";
import { KidEndspurt, KidSecret, KidTeamOfDay } from "./KidFestive";
import { KidTogetherBody, KidTogetherResult } from "./KidTogether";
import { togetherOfStanding } from "./teamTogether";
import { togetherRules } from "./togetherUtil";
import { secretAhead, secretNow, secretRule } from "./secretPhase";
import { endspurt, timeLeft } from "./challengeLive";
import { classTotal, colorClass, countText, dayGoalReached, dayLabel, GOAL_COUNTS_RULE, WEIGHT_STEPS_RULE, goalCountsOn, goalsReachedOf, leaders, memberNames, scorePoints, scoreOf, teamById, teamOfDayOf, TEAM_OF_DAY_RULE, teamTotal, useMinuteClock, winsText } from "./kidChallengeUtil";

export function KidTeamSheet({ view, onChange, onClose }: { view: StudentChallengeView; onChange(next: StudentChallengeView): void; onClose(): void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { standing } = view;
  const { challenge, today, days } = standing;
  const mine = teamById(standing, view.myTeam);
  const names = mine ? memberNames(mine, view.names) : [];
  // Tage mit Sieger, dazu heute (auch ohne Sieger); ohne Tage vor dem Start
  const clock = useMinuteClock();
  const spurt = challenge.state === "running" ? endspurt(clock, { fromHour: challenge.settings.fromHour, toHour: challenge.settings.toHour, startsOn: challenge.startsOn, endsOn: challenge.endsOn }) : null;
  const ended = challenge.state === "ended";
  const total = ended ? classTotal(standing) : 0;
  const mineTotal = ended && mine ? teamTotal(standing, mine.id) : 0;
  const winners = ended ? leaders(standing) : [];
  const secret = challenge.state === "running" ? secretNow(view.secret, today.date, clock) : null;
  const ahead = !secret ? secretAhead(challenge, today.date) : null;
  const rule = secretRule(challenge);
  const withScore = goalCountsOn(standing);
  const tod = teamOfDayOf(standing, clock);
  const together = togetherOfStanding(standing);
  const rows = [...days, today].filter((day) => day.winner || day.date === today.date || day.date === secret?.day);

  const reroll = async () => {
    if (!mine || busy) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await challengeApi.reroll(challenge.id, mine.id));
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog title={mine ? mine.name : challenge.title} subtitle={mine ? challenge.title : undefined} onClose={onClose}
      actions={<button type="button" className="button primary" onClick={onClose} data-autofocus>Schließen</button>}>
      <div className="kid-sheet">
        {secret && (
          <section className="kid-sheet-sec">
            <KidSecret text={secret.line} />
            {secret.frozen && <p className="kid-note">Ihr seht den Stand von {secret.sinceText}. Gezählt wird weiter, auch bei den anderen Teams.</p>}
          </section>
        )}
        {tod && (
          <section className="kid-sheet-sec">
            <KidTeamOfDay text={tod.id === mine?.id ? "Dein Team ist Team des Tages. Der Stern gilt bis zum Ende von heute." : `Team des Tages: ${tod.name}`} />
          </section>
        )}
        {spurt?.active && <KidEndspurt left={spurt.left} toHour={challenge.settings.toHour} />}
        {together && ended && <section className="kid-sheet-sec kid-result"><h3 className="kid-h">Das Ergebnis</h3><KidTogetherResult standing={standing} together={together} myTeam={view.myTeam} /></section>}
        {!together && ended && (total > 0 || winners.length > 0) && (
          <section className="kid-sheet-sec kid-result">
            <h3 className="kid-h">Das Ergebnis</h3>
            {total > 0 && <p className="kid-result-main"><Sparkles size={24} aria-hidden="true" /> Eure Klasse hat {countText(total, challenge.settings.unit)} geschafft.</p>}
            {winners.length > 0 && <p className="kid-end-line"><Trophy size={22} className="kid-cup" aria-hidden="true" /> {winners.map((team) => team.name).join(" und ")} {winners.length > 1 ? "haben" : "hat"} gewonnen. Glückwunsch!</p>}
            {mine && mineTotal > 0 && <p className="kid-end-line">Dein Team hat {countText(mineTotal, challenge.settings.unit)} geschafft. {winsText(standing.wins[mine.id] ?? 0)}.</p>}
            {withScore && mine && <p className="kid-end-line">Wochenwertung deines Teams: {scorePoints(scoreOf(standing, mine.id))}.</p>}
          </section>
        )}
        {mine && (
          <section className="kid-sheet-sec">
            <div className="kid-sheet-hero">
              <span className={`kid-badge big ${colorClass(mine)}`}><TeamIcon icon={mine.icon} size={52} /></span>
              {challenge.state === "forming" && (
                <button type="button" className="button secondary" onClick={reroll} disabled={busy}>
                  <Dices size={20} aria-hidden="true" /> Neuen Namen würfeln
                </button>
              )}
            </div>
            {error && <p className="kid-error" role="alert">{error}</p>}
            {withScore && challenge.state === "running" && <p className="kid-score">Wochenwertung: {scorePoints(scoreOf(standing, mine.id))} ({winsText(standing.wins[mine.id] ?? 0)}, Ziel geschafft an {goalsReachedOf(standing, mine.id)} {goalsReachedOf(standing, mine.id) === 1 ? "Tag" : "Tagen"})</p>}
            <h3 className="kid-h">Dein Team</h3>
            {names.length > 0
              ? <ul className="kid-members">{names.map((name) => <li key={name}>{name}</li>)}</ul>
              : <p className="kid-note">Hier erscheinen bald die Namen.</p>}
          </section>
        )}

        {together && challenge.state !== "forming" && (
          <section className="kid-sheet-sec">
            <h3 className="kid-h">Der Stand</h3>
            <KidTogetherBody standing={standing} together={together} myTeam={view.myTeam} counting={timeLeft(clock, { fromHour: challenge.settings.fromHour, toHour: challenge.settings.toHour, startsOn: challenge.startsOn, endsOn: challenge.endsOn }).phase === "counting"} />
          </section>
        )}
        {!together && challenge.state !== "forming" && (
          <section className="kid-sheet-sec">
            <h3 className="kid-h">Die Tage</h3>
            <ul className="kid-days">
              {rows.map((day) => {
                const winner = challenge.teams.find((team) => team.id === day.winner);
                const hidden = !!secret && day.date === secret.day;
                // „Ziel zählt mit“: Stern für den Tagessieg, Haken, wenn das eigene Team das Ziel geschafft hat, ohne zu gewinnen
                const goalOnly = withScore && !hidden && !!mine && day.winner !== mine.id && dayGoalReached(day, mine.id);
                return (
                  <li key={day.date} className="kid-day">
                    <span className="kid-day-date">{dayLabel(day.date)}{day.date === today.date ? " (heute)" : ""}</span>
                    {!winner && secret && day.date === secret.day
                      ? <span className="kid-day-secret"><Lock size={16} aria-hidden="true" /> {secret.frozen ? "Geheim" : "Wird aufgelöst"}</span>
                      : <span className="kid-day-marks">
                        {winner
                          ? <span className={`kid-day-win ${colorClass(winner)}`}>{withScore ? <Star size={16} className="kid-day-star" aria-hidden="true" /> : <Trophy size={16} className="kid-cup" aria-hidden="true" />}<TeamIcon icon={winner.icon} size={22} /> {winner.name}{withScore && <span className="visually-hidden"> (Tagessieg)</span>}</span>
                          : <span className="kid-note">{challenge.state === "running" && day.date === today.date ? "Noch offen" : "Kein Sieger"}</span>}
                        {goalOnly && <span className="kid-day-goal"><Check size={16} aria-hidden="true" /> Dein Team: Ziel geschafft</span>}
                      </span>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="kid-sheet-sec">
          <h3 className="kid-h">So geht's</h3>
          {together ? togetherRules(together, challenge.settings.unit === "tasks" ? "Aufgaben" : "Punkte").map((text) => <p key={text} className="kid-rules">{text}</p>) : <p className="kid-rules">{challengeUi.rule}</p>}
          {challenge.settings.weightSteps && challenge.settings.unit !== "tasks" && <p className="kid-rules">{WEIGHT_STEPS_RULE}</p>}
          {challenge.settings.goalCounts && <p className="kid-rules">{GOAL_COUNTS_RULE}</p>}
          {challenge.settings.teamOfDay && <p className="kid-rules">{TEAM_OF_DAY_RULE}</p>}
          {ahead && <KidSecret text={ahead} quiet />}
          {rule && <p className="kid-rules">{rule}</p>}
          {challenge.state === "running" && <KidCountHint rule={{ fromHour: challenge.settings.fromHour, toHour: challenge.settings.toHour, startsOn: challenge.startsOn, endsOn: challenge.endsOn }} count={view.count} />}
          {challenge.state !== "running" && (challenge.settings.topicsLabel ?? challenge.settings.topic?.label) && <p className="kid-rules">Es zählen Aufgaben aus {challenge.settings.topicsLabel ?? challenge.settings.topic?.label}.</p>}
        </section>
      </div>
    </Dialog>
  );
}
