// Hilfen für die Ansicht des Kindes (Karte „Mein Team“, Team-Seite, Teamwahl). Keine Einzelwerte: nur Verhältnis zum Tagesziel.
import { useEffect, useState } from "react";
import { teamColor } from "./teamIcons";
import type { ChallengeDay, ChallengeStanding, ChallengeTeam, KidCountStatus, StudentChallengeView } from "../../shared/challenge-types";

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

/** Zahl neben dem Balken: gerundet, aber vor dem Erreichen höchstens Ziel minus 1 (sonst stünde „50 / 50“ ohne Haken) */
export const shownOfGoal = (n: number | undefined, goal: number) => (( n ?? 0) >= goal ? shown(n) : Math.min(shown(n), Math.max(0, Math.ceil(goal) - 1)));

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

export { dayGoalReached, goalCountsOn, goalsReachedOf, leaders, rankTeams, scoreOf, scorePoints, teamOfDayOf } from "../../shared/challenge-score";

export const winsText = (count: number) => (count === 1 ? "Tagessiege: 1" : `Tagessiege: ${count}`);

/** Erklärsätze für die Kinder (Team-Seite) und die Lehrkraft */
export const GOAL_COUNTS_RULE = "Ziel zählt mit: Ein Tagessieg bringt 2 Wertungspunkte. Wer das Tagesziel schafft, ohne zu gewinnen, bekommt 1 Wertungspunkt. Am Ende gewinnt das Team mit den meisten Wertungspunkten.";
export const TEAM_OF_DAY_RULE = "Team des Tages: Das Team, das einen Tag gewinnt, trägt am nächsten Tag einen Stern. Dafür gibt es keine Punkte.";

/** „Mehr Schritte, mehr Punkte“ (nur Zählart Punkte): Erklärsatz für die Lehrkraft (Hinweis am Schalter) und die Kinder (Team-Seite) */
export const WEIGHT_STEPS_HINT = "Eine Aufgabe mit 2 Schritten zählt 1,5 mal so viel, mit 3 oder mehr Schritten doppelt so viel. Der 2. Versuch zählt weiter halb.";
export const WEIGHT_STEPS_RULE = `Mehr Schritte, mehr Punkte: ${WEIGHT_STEPS_HINT}`;

/** „1 Punkt“, „12 Aufgaben“ */
export const countText = (n: number, unit: ChallengeStanding["challenge"]["settings"]["unit"] | undefined) => {
  const r = Math.round(n);
  return unit === "tasks" ? `${r} ${r === 1 ? "Aufgabe" : "Aufgaben"}` : `${r} ${r === 1 ? "Punkt" : "Punkte"}`;
};

const sumOf = (values: Record<string, number | undefined>) => Object.values(values).reduce<number>((sum, value) => sum + (value ?? 0), 0);

/** Summe aller Teams über den Zeitraum (Team-Leistung der ganzen Klasse); ohne `total` aus den Tagen gerechnet */
export function classTotal(standing: ChallengeStanding): number {
  const fromTotal = sumOf(standing.total ?? {});
  if (fromTotal > 0) return Math.round(fromTotal);
  return Math.round([...standing.days, standing.today].reduce((sum, day) => sum + sumOf(day.points), 0));
}

/** Punkte bzw. Aufgaben eines Teams über den Zeitraum */
export function teamTotal(standing: ChallengeStanding, teamId: string): number {
  const fromTotal = standing.total?.[teamId] ?? 0;
  if (fromTotal > 0) return Math.round(fromTotal);
  return Math.round([...standing.days, standing.today].reduce((sum, day) => sum + (day.points[teamId] ?? 0), 0));
}

/** Weniger Bewegung gewünscht? */
export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * true genau beim ersten Anzeigen je Gerät (für das einmalige Konfetti); `key` null = nie. Gemerkt im Browser (localStorage, ohne Zugriff
 * erscheint es eben jedes Mal). Bei reduzierter Bewegung immer false.
 */
export function useShowOnce(key: string | null): [boolean, () => void] {
  const [show, setShow] = useState(() => {
    if (!key || prefersReducedMotion()) return false;
    try { return window.localStorage.getItem(key) === null; } catch { return true; }
  });
  useEffect(() => {
    if (!show || !key) return;
    try { window.localStorage.setItem(key, "1"); } catch { /* ohne Speicher: erscheint beim nächsten Mal wieder */ }
  }, [show, key]);
  return [show, () => setShow(false)];
}

/** Ersetzt die Ansicht einer Challenge in der Liste */
export const replaceView = (list: StudentChallengeView[], next: StudentChallengeView) =>
  list.map((view) => (view.standing.challenge.id === next.standing.challenge.id ? next : view));

/** Mitglieder eines Teams als Namen (unbekannte IDs fallen weg) */
export const memberNames = (team: ChallengeTeam, names: Record<string, string>) =>
  team.members.map((member) => names[member]).filter((name): name is string => !!name);

// ---------------------------------------------------------------------------
// Wann zählt Üben? Zeitfenster [fromHour, toHour) und Tage startsOn bis endsOn, Ortszeit Europe/Berlin. Der Client rechnet selbst
// (die Fensterdaten stehen in der home-cards-Antwort); `useMinuteClock` lässt die Zeile ohne Neuladen wechseln.

const berlinParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });

/** Tag (YYYY-MM-DD) und Stunde (0 bis 23) in Berlin */
export function berlinNow(now: Date): { day: string; hour: number } {
  const parts = Object.fromEntries(berlinParts.formatToParts(now).map((part) => [part.type, part.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

/** Neue Uhrzeit jede Minute (ohne Abruf beim Server) */
export function useMinuteClock(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export interface CountWindow { fromHour: number; toHour: number; startsOn: string; endsOn: string }

/** Kurze Zeile: wann Üben für die Challenge zählt. `inWindow` = jetzt zählt es (für eine ruhigere Gestaltung außerhalb). */
export function countingLine(now: Date, rule: CountWindow): { text: string; inWindow: boolean } {
  const { day, hour } = berlinNow(now);
  const allDay = rule.fromHour <= 0 && rule.toHour >= 24;
  const from = `${rule.fromHour} Uhr`;
  if (day > rule.endsOn) return { text: "Die Challenge ist vorbei", inWindow: false };
  if (day < rule.startsOn) return { text: `Zählt ab ${dayLabel(rule.startsOn)}, ${from}`, inWindow: false };
  if (hour < rule.fromHour) return { text: `Zählt heute ab ${from}`, inWindow: false };
  if (hour < rule.toHour) return { text: allDay ? "Üben zählt gerade, den ganzen Tag" : `Üben zählt gerade, noch bis ${rule.toHour >= 24 ? "Mitternacht" : `${rule.toHour} Uhr`}`, inWindow: true };
  return day < rule.endsOn ? { text: `Zählt wieder morgen ab ${from}`, inWindow: false } : { text: "Die Challenge ist vorbei", inWindow: false };
}

/**
 * Status für „Zählt Üben gerade?“: Zeitfenster (Client) plus persönliche Gründe vom Server (`count`).
 * `on` = Üben zählt jetzt (Pille mit Akzent), `title` = Pillentext, `reason` = kurzer Grund bzw. „noch bis 20 Uhr“ (kann leer sein),
 * `detail` = höchstens eine kleine Zeile (Rest heute, andere Übung nehmen, Thema).
 */
export function countHint(now: Date, rule: CountWindow, count?: KidCountStatus): { on: boolean; over?: boolean; title: string; reason: string; detail?: string } {
  const { day, hour } = berlinNow(now);
  const allDay = rule.fromHour <= 0 && rule.toHour >= 24;
  const from = `${rule.fromHour} Uhr`;
  const off = "Gerade zählt es nicht";
  const things = count?.unit === "tasks" ? "Aufgaben" : "Punkte";
  const lastDay = day >= rule.endsOn;
  if (day > rule.endsOn || (day >= rule.endsOn && hour >= rule.toHour)) return { on: false, over: true, title: "Die Challenge ist vorbei", reason: "" };
  const details: string[] = [];
  let on = false;
  let title = off;
  let reason: string;
  if (day < rule.startsOn) reason = `Startet ${dayLabel(rule.startsOn)}.`;
  else if (hour < rule.fromHour) reason = `Heute ab ${from}.`;
  else if (hour >= rule.toHour) reason = `Es ist nach ${rule.toHour >= 24 ? "Mitternacht" : `${rule.toHour} Uhr`}. Morgen ab ${from} wieder.`;
  else if (count?.dayCapReached) reason = lastDay ? "Du hast heute das Maximum." : "Du hast heute das Maximum. Morgen zählt es wieder.";
  else {
    on = true;
    title = "Jetzt zählt's";
    reason = allDay ? "den ganzen Tag" : `noch bis ${rule.toHour >= 24 ? "Mitternacht" : `${rule.toHour} Uhr`}`;
    if (count?.leftToday !== undefined) details.push(`Heute noch ${Math.round(count.leftToday)} ${things} möglich.`);
    if (count && count.fullBlocks > 0) details.push(count.fullBlocks === 1 ? "Bei einer Übung zählt heute nichts mehr. Nimm eine andere." : `Bei ${count.fullBlocks} Übungen zählt heute nichts mehr. Nimm andere.`);
  }
  if (count?.topicText) details.push(count.topicText);
  return { on, title, reason, ...(details.length ? { detail: details.join(" ") } : {}) };
}
