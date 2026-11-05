// Hilfen für die Ansicht des Kindes (Karte „Mein Team“, Team-Seite, Teamwahl). Keine Einzelwerte: nur Verhältnis zum Tagesziel.
import { teamColor } from "./teamIcons";
import type { ChallengeDay, ChallengeStanding, ChallengeTeam, StudentChallengeView } from "../../shared/challenge-types";

export const teamById = (standing: ChallengeStanding, id: string | null): ChallengeTeam | null =>
  id ? standing.challenge.teams.find((team) => team.id === id) ?? null : null;

/** Farbklasse eines Teams (Farbe 0 bis 5), gesetzt in kid-challenge.css */
export const colorClass = (team: ChallengeTeam) => { teamColor(team.color); /* legt --team-0 bis 5 an */ return `kid-c${((team.color % 6) + 6) % 6}`; };

/** Tagesziel eines Teams (Ziel je Kind mal Teamgröße; ältere Challenges: festes Ziel) */
export const goalOf = (standing: ChallengeStanding, teamId: string): number =>
  Math.max(1, standing.goals?.[teamId] ?? standing.challenge.settings.dailyGoal ?? 1);

/** „Punkte“ oder „Aufgaben“ */
export const unitText = (unit: ChallengeStanding["challenge"]["settings"]["unit"] | undefined) => (unit === "tasks" ? "Aufgaben" : "Punkte");

/** Gerundete Anzeige (zweite Versuche zählen halb, angezeigt werden ganze Zahlen) */
export const shown = (n: number | undefined) => Math.round(n ?? 0);

/**
 * Balkenbreite und Ziellinie in Prozent der Skala. Die Teams haben je nach Größe verschiedene Ziele, deshalb zeigt jeder Balken
 * den Anteil am Ziel seines Teams; die Ziellinie liegt bei allen gleich, die Skala reicht etwas darüber hinaus.
 */
export function barScale(day: ChallengeDay, goals: Record<string, number>) {
  const ratios = Object.entries(day.points).map(([id, points]) => (points ?? 0) / Math.max(1, goals[id] ?? 1));
  const scale = Math.max(1.25, ...ratios);
  return { goalAt: (1 / scale) * 100, width: (teamId: string) => Math.min(100, (((day.points[teamId] ?? 0) / Math.max(1, goals[teamId] ?? 1)) / scale) * 100) };
}

/** „Mo., 3.11.“ */
export function dayLabel(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" });
}

/** Teams mit den meisten Tagessiegen (nur wer mindestens einen hat) */
export function leaders(standing: ChallengeStanding): ChallengeTeam[] {
  const best = Math.max(0, ...standing.challenge.teams.map((team) => standing.wins[team.id] ?? 0));
  return best === 0 ? [] : standing.challenge.teams.filter((team) => (standing.wins[team.id] ?? 0) === best);
}

export const winsText = (count: number) => (count === 1 ? "Tagessiege: 1" : `Tagessiege: ${count}`);

/** Ersetzt die Ansicht einer Challenge in der Liste */
export const replaceView = (list: StudentChallengeView[], next: StudentChallengeView) =>
  list.map((view) => (view.standing.challenge.id === next.standing.challenge.id ? next : view));

/** Mitglieder eines Teams als Namen (unbekannte IDs fallen weg) */
export const memberNames = (team: ChallengeTeam, names: Record<string, string>) =>
  team.members.map((member) => names[member]).filter((name): name is string => !!name);
