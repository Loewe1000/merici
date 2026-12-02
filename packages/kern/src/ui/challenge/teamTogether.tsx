// „Alle zusammen“ mit Teams: Teams einer Challenge als Einheiten für TogetherView (Teamfarbe und Tierbild aus teamIcons.tsx).
import type { ChallengeStanding, ChallengeTeam, TogetherStanding } from "../../shared/challenge-types";
import { TeamIcon, teamColor } from "./teamIcons";
import type { TogetherUnit } from "./TogetherView";

export const teamUnits = (teams: ChallengeTeam[], iconSize = 28): TogetherUnit[] =>
  teams.map((team) => ({ id: team.id, name: team.name, color: teamColor(team.color), icon: <TeamIcon icon={team.icon} size={iconSize} color={team.color} /> }));

/** Gemeinschafts-Challenge? Dann liefert der Server `together` */
export const togetherOfStanding = (standing: ChallengeStanding): TogetherStanding | null =>
  standing.challenge.settings.mode === "together" ? standing.together ?? null : null;
