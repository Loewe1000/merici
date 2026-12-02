// Wertung der Team-Challenge ohne Oberfläche (von der Kinder- und Lehrkraft-Ansicht und den Server-Tests genutzt):
// „Ziel zählt mit“ (Wochenwertung, Rangfolge, Gewinner) und „Team des Tages“. Vertrag: challenge-types.ts.
import type { ChallengeDay, ChallengeStanding, ChallengeTeam } from "./challenge-types";

/** „Ziel zählt mit“ ist an (der Server liefert dann die Wochenwertung) */
export const goalCountsOn = (standing: ChallengeStanding): boolean => standing.challenge.settings.goalCounts === true && !!standing.score;

/** Wochenwertung eines Teams (nur mit „Ziel zählt mit“, sonst 0) */
export const scoreOf = (standing: ChallengeStanding, teamId: string): number => standing.score?.[teamId] ?? 0;

/** Tage mit geschafftem Tagesziel (Tagessiege eingeschlossen) */
export const goalsReachedOf = (standing: ChallengeStanding, teamId: string): number => standing.goalsReached?.[teamId] ?? 0;

/** „5 Wertungspunkte“ */
export const scorePoints = (n: number) => `${Math.round(n)} ${Math.round(n) === 1 ? "Wertungspunkt" : "Wertungspunkte"}`;

/** Hat das Team an diesem Tag sein Tagesziel geschafft (Sieger eingeschlossen)? Ohne Tagesziel im Tag: nur der Sieger. */
export const dayGoalReached = (day: ChallengeDay, teamId: string): boolean =>
  day.winner === teamId || (day.goals?.[teamId] !== undefined && (day.points[teamId] ?? 0) >= day.goals[teamId]!);

/**
 * Rangfolge der Teams: ohne „Ziel zählt mit“ nach Tagessiegen (Gleichstand: gleicher Rang, wie bisher), mit nach Wochenwertung,
 * dann Tagessiegen, dann Punkten (bzw. Aufgaben). Gleicher Rang nur bei gleichen Werten in allen genannten Punkten.
 */
export function rankTeams(standing: ChallengeStanding): { id: string; rank: number }[] {
  const withScore = goalCountsOn(standing);
  const keys = (id: string) => (withScore ? [scoreOf(standing, id), standing.wins[id] ?? 0, standing.total?.[id] ?? 0] : [standing.wins[id] ?? 0]);
  const sorted = standing.challenge.teams.map((team) => team.id).sort((a, b) => { const ka = keys(a), kb = keys(b); for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return kb[i]! - ka[i]!; return 0; });
  let rank = 0;
  return sorted.map((id, index) => {
    const prev = sorted[index - 1];
    if (prev === undefined || keys(prev).some((value, i) => value !== keys(id)[i])) rank = index + 1;
    return { id, rank };
  });
}

/** Teams mit den meisten Tagessiegen (nur wer mindestens einen hat); mit „Ziel zählt mit“ nach Wochenwertung, Tagessiegen, Punkten */
export function leaders(standing: ChallengeStanding): ChallengeTeam[] {
  if (goalCountsOn(standing)) {
    const first = rankTeams(standing).filter((entry) => entry.rank === 1).map((entry) => entry.id);
    return first.length > 0 && scoreOf(standing, first[0]!) > 0 ? standing.challenge.teams.filter((team) => first.includes(team.id)) : [];
  }
  const best = Math.max(0, ...standing.challenge.teams.map((team) => standing.wins[team.id] ?? 0));
  return best === 0 ? [] : standing.challenge.teams.filter((team) => (standing.wins[team.id] ?? 0) === best);
}

const berlinDayOf = (now: Date) => now.toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });

/**
 * „Team des Tages“ (nur wenn die Challenge es eingeschaltet hat): der Sieger des letzten aufgelösten Tages, bis Ende des Folgetags.
 * Der Server liefert es schon passend zum Tag; die Uhr hier fängt nur ab, dass die Seite über Mitternacht offen blieb.
 */
export function teamOfDayOf(standing: ChallengeStanding, now: Date = new Date()): ChallengeTeam | null {
  const entry = standing.teamOfDay;
  if (!entry || standing.challenge.settings.teamOfDay !== true || standing.challenge.state === "forming") return null;
  const next = new Date(entry.day + "T12:00:00Z");
  next.setUTCDate(next.getUTCDate() + 1);
  if (berlinDayOf(now) > next.toISOString().slice(0, 10)) return null;
  return standing.challenge.teams.find((team) => team.id === entry.teamId) ?? null;
}
