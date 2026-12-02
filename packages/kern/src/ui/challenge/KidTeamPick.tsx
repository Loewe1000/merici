// Teamwahl (teamMode self, Zustand forming; laufend nur für Kinder ohne Team): Teams als Karten mit Bild, Name und Mitgliedern. Ein Tipp tritt bei bzw. wechselt.
import { useState } from "react";
import { Check } from "lucide-react";
import type { StudentChallengeView } from "../../shared/challenge-types";
import { challengeApi } from "./api-challenge";
import { errorMessage } from "@app/src/api";
import { TeamIcon } from "./teamIcons";
import { colorClass, memberNames } from "./kidChallengeUtil";

export function KidTeamPick({ view, onChange }: { view: StudentChallengeView; onChange(next: StudentChallengeView): void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { challenge } = view.standing;

  const choose = async (teamId: string) => {
    if (busy || teamId === view.myTeam) return;
    setBusy(teamId);
    setError(null);
    try {
      onChange(await challengeApi.join(challenge.id, teamId));
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="kid-pick">
      <div className="kid-pick-grid">
        {challenge.teams.map((team) => {
          const mine = team.id === view.myTeam;
          const names = memberNames(team, view.names);
          return (
            <button key={team.id} type="button" className={`kid-pick-card ${colorClass(team)}${mine ? " mine" : ""}`}
              onClick={() => choose(team.id)} disabled={busy !== null} aria-pressed={mine}>
              <span className="kid-badge"><TeamIcon icon={team.icon} size={34} /></span>
              <span className="kid-pick-name">{team.name}</span>
              <span className="kid-pick-members">{mine && names.length > 0 ? names.join(", ") : team.size === 0 ? "Noch niemand" : team.size === 1 ? "1 Kind" : `${team.size} Kinder`}</span>
              {mine && <span className="kid-pick-mine"><Check size={18} strokeWidth={3} aria-hidden="true" /> Dein Team</span>}
            </button>
          );
        })}
      </div>
      {error && <p className="kid-error" role="alert">{error}</p>}
    </div>
  );
}
