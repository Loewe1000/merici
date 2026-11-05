// Team-Seite als Dialog: Mitglieder des eigenen Teams (Namen), Tage im Überblick, Regeln, bei „forming“ Namen würfeln.
import { useState } from "react";
import { Dices, Trophy } from "lucide-react";
import { Dialog } from "../common";
import type { StudentChallengeView } from "../../shared/challenge-types";
import { challengeApi } from "./api-challenge";
import { errorMessage } from "@app/src/api";
import { challengeUi } from "@app/src/ui/challenge.app";
import { TeamIcon } from "./teamIcons";
import { colorClass, dayLabel, memberNames, teamById } from "./kidChallengeUtil";

export function KidTeamSheet({ view, onChange, onClose }: { view: StudentChallengeView; onChange(next: StudentChallengeView): void; onClose(): void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { standing } = view;
  const { challenge, today, days } = standing;
  const mine = teamById(standing, view.myTeam);
  const names = mine ? memberNames(mine, view.names) : [];
  // Tage mit Sieger, dazu heute (auch ohne Sieger); ohne Tage vor dem Start
  const rows = [...days, today].filter((day) => day.winner || day.date === today.date);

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
            <h3 className="kid-h">Dein Team</h3>
            {names.length > 0
              ? <ul className="kid-members">{names.map((name) => <li key={name}>{name}</li>)}</ul>
              : <p className="kid-note">Hier erscheinen bald die Namen.</p>}
          </section>
        )}

        {challenge.state !== "forming" && (
          <section className="kid-sheet-sec">
            <h3 className="kid-h">Die Tage</h3>
            <ul className="kid-days">
              {rows.map((day) => {
                const winner = challenge.teams.find((team) => team.id === day.winner);
                return (
                  <li key={day.date} className="kid-day">
                    <span className="kid-day-date">{dayLabel(day.date)}{day.date === today.date ? " (heute)" : ""}</span>
                    {winner
                      ? <span className={`kid-day-win ${colorClass(winner)}`}><Trophy size={16} className="kid-cup" aria-hidden="true" /><TeamIcon icon={winner.icon} size={22} /> {winner.name}</span>
                      : <span className="kid-note">{challenge.state === "running" && day.date === today.date ? "Noch offen" : "Kein Sieger"}</span>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="kid-sheet-sec">
          <h3 className="kid-h">So geht's</h3>
          <p className="kid-rules">{challengeUi.rule}</p>
          {(challenge.settings.topicsLabel ?? challenge.settings.topic?.label) && <p className="kid-rules">Es zählen Aufgaben aus {challenge.settings.topicsLabel ?? challenge.settings.topic?.label}.</p>}
        </section>
      </div>
    </Dialog>
  );
}
