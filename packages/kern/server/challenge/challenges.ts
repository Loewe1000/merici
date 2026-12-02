// Challenges (Teams in der Klasse): Lehrkraft legt eine Challenge an, die Klasse wird in Teams geteilt (zufällig oder die Kinder
// wählen), richtig gelöste Aufgaben zählen für das Team, jeden Tag gewinnt das Team, das das Tagesziel zuerst erreicht.
// Gespeichert wird nur, wer in welchem Team ist; Punkte und Tagessiege werden beim Abruf aus results berechnet.
// Nie Einzelpunkte je Kind – auch nicht für Lehrkräfte. Ablauf und Regeln: packages/kern/docs/CHALLENGES.md, Typen und Endpunkte:
// src/shared/challenge-types.ts. Was zählt, bestimmt das Fach der App (subject.ts, Weiche @app/server/challenge.app.ts).

import crypto from "node:crypto";
import { Hono, type Context } from "hono";
import {
  DEFAULT_CHALLENGE_SETTINGS, DEFAULT_CLASS_CHALLENGE_PREFS, DEFAULT_GOAL_PER_KID, MIN_TEAM_SIZE, teamGoal,
  type Challenge, type ChallengeDay, type ChallengeSecret, type ChallengeSettings, type ChallengeStanding, type ChallengeState, type ChallengeTeam,
  type ClassChallengePrefs, type TogetherStanding, type KidBlockCount, type KidCountStatus, type NewChallenge, type ScoreTopic, type ScoreUnit, type StudentChallengeView, type TeamMode, KidChallengeState,
} from "../../src/shared/challenge-types.ts";
import { randomTeamName, TEAM_ANIMALS } from "../../src/shared/teamNames.ts";
import { togetherOf, TOGETHER_SLACKS } from "../../src/shared/together.ts";
import { shortNames } from "../../src/shared/names.ts";
import { HttpError, readJson } from "../errors.ts";
import { berlinDay } from "../weekgoal.ts";
import { cached, cachedJson, classTag, classTagsOfUser, invalidate, KID_MAX, userTag } from "../cache.ts";
import { practicingNow } from "../live.ts";
import { kidDuelBlockCounts, kidDuelStates, settleDuelsForReading } from "./duels.ts";
import { all, get, newId, nowIso, run, transaction, type ClassRow, type Db, type UserRow } from "@app/server/db.ts";
import { ACCESSIBLE_CLASSES_SQL, effectiveGrade, mayChangeOwn, requireAssignAccess, requireClassAccess } from "@app/server/access.ts";
import type { AppEnv } from "@app/server/api.ts";
import { challengeSubject } from "@app/server/challenge.app.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { berlinHour, collectRounds, countPoints, round1, type CountRule, type PointRound } from "./subject.ts";
import { blockCounts, gainedToday, kidCountStatus } from "./count-status.ts";
import { registerCatalog } from "./catalog-registry.ts";
import { spreadOf, type Spread } from "./spread.ts";
import { itemsOfTopics, resolveTopics, topicsOf, withTopicFields } from "./topics.ts";

const NOT_FOUND = "Diese Challenge gibt es nicht (mehr).";
const DISABLED = "Challenges sind für diese Klasse ausgeschaltet.";
/** Längster Zeitraum einer Challenge in Tagen */
const MAX_DAYS = 60;
const DAY = 24 * 60 * 60 * 1000;
/** So viele Tage nach dem Ende sehen die Kinder das Ergebnis noch */
const RESULT_DAYS = 7;
const DEFAULT_GRADE = 7;
const TEAM_COLORS = 6;
/** Auflösung der geheimen Phase am nächsten Tag um diese Stunde (Standard) */
const DEFAULT_REVEAL_HOUR = 8;
/** „Alle zusammen“: Standard-Spielraum (Prozent) und Standard-Gesamtziel: gut die Hälfte der Tage, aufgerundet */
const DEFAULT_TOGETHER_SLACK = 25;
/** Standard Gesamtziel: gut die Hälfte der Tage (7 → 4, 6 → 4, 5 → 3) */
const defaultTogetherDays = (days: number) => Math.max(1, Math.min(days, Math.floor(days / 2) + 1));

interface ChallengeRow {
  id: string;
  class_id: string;
  teacher_id: string | null;
  title: string;
  team_mode: "random" | "self";
  settings_json: string;
  state: ChallengeState;
  starts_on: string;
  ends_on: string;
  created_at: string;
  ended_at: string | null;
  /** festgeschriebene Tage (JSON `{ days: { Datum: ChallengeDay } }`); fehlt bei Challenges aus der Zeit davor */
  frozen_json?: string | null;
}
interface TeamRow { id: string; challenge_id: string; name: string; icon: string; color: number; sort: number }
interface MemberRow { challenge_id: string; team_id: string; student_id: string; joined_at: string }
interface PrefsRow { class_id: string; enabled: number; team_mode: "random" | "self"; balanced?: number | null }

const addDays = (day: string, n: number) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && addDays(v, 0) === v;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to + "T12:00:00Z") - Date.parse(from + "T12:00:00Z")) / DAY);
const isInt = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

/** Beginn eines Berlin-Tages als ISO-Zeitpunkt (auch bei Sommer- und Winterzeit) */
function berlinDayStart(day: string): string {
  for (const offset of ["+01:00", "+02:00"]) {
    const date = new Date(`${day}T00:00:00${offset}`);
    if (berlinDay(date) === day && berlinDay(new Date(date.getTime() - 1)) !== day) return date.toISOString();
  }
  return `${day}T00:00:00.000Z`;
}

/** Zeitpunkt (ISO) einer vollen Stunde Ortszeit an einem Berlin-Tag (auch bei Sommer- und Winterzeit); 24 = Beginn des nächsten Tages */
function berlinTime(day: string, hour: number): string {
  if (hour >= 24) return berlinDayStart(addDays(day, 1));
  const hh = String(hour).padStart(2, "0");
  for (const offset of ["+01:00", "+02:00"]) {
    const date = new Date(`${day}T${hh}:00:00${offset}`);
    if (berlinDay(date) === day && berlinHour(date) === hour) return date.toISOString();
  }
  return new Date(`${day}T${hh}:00:00+01:00`).toISOString();   // ausgefallene Stunde (Umstellung): die Stunde nach Winterzeit
}

/** gleichmäßig zufällig mischen (Fisher-Yates mit kryptografischer Zufallsquelle) */
function shuffled<T>(list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

// ---------------------------------------------------------------------------
// Zeilen ↔ Typen

const settingsOf = (row: ChallengeRow): ChallengeSettings => {
  const { balanced: _balanced, ...stored } = JSON.parse(row.settings_json) as Partial<ChallengeSettings> & { balanced?: boolean };
  return withTopicFields({ ...DEFAULT_CHALLENGE_SETTINGS, ...stored });
};
/** „ausgewogen“ steht als balanced im settings_json (team_mode erlaubt nur random/self) */
const modeOf = (row: ChallengeRow): TeamMode => (row.team_mode === "random" && (JSON.parse(row.settings_json) as { balanced?: boolean }).balanced === true ? "balanced" : row.team_mode);

const prefsOf = (db: Db, classId: string): ClassChallengePrefs => {
  const row = get<PrefsRow>(db, "SELECT * FROM class_challenge_prefs WHERE class_id = ?", classId);
  // gespeichert wird "random" mit balanced = 1 (die Tabelle erlaubt nur random/self); bestehende "random" bleiben ganz zufällig
  return row ? { enabled: row.enabled === 1, teamMode: row.team_mode === "random" && row.balanced === 1 ? "balanced" : row.team_mode } : { ...DEFAULT_CLASS_CHALLENGE_PREFS };
};

const challengeRow = (db: Db, id: string): ChallengeRow => {
  const row = get<ChallengeRow>(db, "SELECT * FROM challenges WHERE id = ?", id);
  if (!row) throw new HttpError(404, NOT_FOUND);
  return row;
};

const classRow = (db: Db, classId: string): ClassRow => {
  const row = get<ClassRow>(db, "SELECT * FROM classes WHERE id = ?", classId);
  if (!row) throw new HttpError(404, "Diese Klasse gibt es nicht.");
  return row;
};

const gradeOf = (db: Db, classId: string): number => effectiveGrade(classRow(db, classId)) ?? DEFAULT_GRADE;

const classStudents = (db: Db, classId: string) =>
  all<{ id: string; name: string }>(db, "SELECT u.id, u.name FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.class_id = ? AND m.role = 'student' ORDER BY u.name COLLATE NOCASE, u.id", classId);

const teamRows = (db: Db, challengeId: string) => all<TeamRow>(db, "SELECT * FROM challenge_teams WHERE challenge_id = ? ORDER BY sort", challengeId);

/** Mitglieder nur, solange das Kind noch in der Klasse ist: wer die Klasse verlässt, fällt sofort ganz heraus (Team, Größe, Punkte) */
const memberRows = (db: Db, row: ChallengeRow) =>
  all<MemberRow>(
    db,
    `SELECT cm.* FROM challenge_members cm JOIN memberships m ON m.class_id = ? AND m.user_id = cm.student_id AND m.role = 'student'
     WHERE cm.challenge_id = ? ORDER BY cm.joined_at, cm.student_id`,
    row.class_id, row.id,
  );

function toChallenge(db: Db, row: ChallengeRow): Challenge {
  const members = memberRows(db, row);
  const teams: ChallengeTeam[] = teamRows(db, row.id).map((team) => {
    const list = members.filter((m) => m.team_id === team.id).map((m) => m.student_id);
    return { id: team.id, name: team.name, icon: team.icon, color: team.color, members: list, size: list.length };
  });
  return {
    id: row.id, classId: row.class_id, title: row.title, teamMode: modeOf(row), settings: settingsOf(row), state: row.state,
    startsOn: row.starts_on, endsOn: row.ends_on, teams, createdAt: row.created_at,
  };
}

// ---------------------------------------------------------------------------
// Ende nach dem letzten Tag (lazy)

/**
 * Challenges, deren letzter Tag vorbei ist (oder deren Zeitfenster am letzten Tag), gelten als beendet. Kinder, die die Klasse verlassen haben, verlieren ihren Platz im Team
 * (verlassen sie die Klasse über die Oberfläche, geschieht das schon in leave.ts). Neu in die Klasse gekommene Kinder einer laufenden
 * Challenge mit zufälligen oder ausgewogenen Teams kommen ins kleinste Team (bei Gleichstand zufällig), ihre Punkte zählen ab dem Tag
 * ihres Beitritts; bei „Kinder wählen selbst“ wählt das Kind auf seiner Karte. Idempotent; wird beim Lesen und Schreiben aufgerufen.
 */
export function settleChallenges(db: Db, now: Date): void {
  run(db, "UPDATE challenges SET state = 'ended', ended_at = ? WHERE state != 'ended' AND ends_on < ?", now.toISOString(), berlinDay(now));
  // am letzten Tag schon mit dem Ende des Zeitfensters: danach zählt nichts mehr, der Endstand steht fest
  const hour = berlinHour(now);
  for (const row of all<ChallengeRow>(db, "SELECT * FROM challenges WHERE state != 'ended' AND ends_on = ?", berlinDay(now))) {
    if (hour >= settingsOf(row).toHour) run(db, "UPDATE challenges SET state = 'ended', ended_at = ? WHERE id = ? AND state != 'ended'", now.toISOString(), row.id);
  }
  run(
    db,
    `DELETE FROM challenge_members
      WHERE challenge_id IN (SELECT id FROM challenges WHERE state != 'ended')
        AND NOT EXISTS (SELECT 1 FROM challenges ch JOIN memberships m ON m.class_id = ch.class_id AND m.role = 'student'
                         WHERE ch.id = challenge_members.challenge_id AND m.user_id = challenge_members.student_id)`,
  );
  const late = all<{ challenge_id: string; student_id: string; since: string }>(
    db,
    `SELECT ch.id AS challenge_id, m.user_id AS student_id, m.created_at AS since FROM challenges ch
       JOIN memberships m ON m.class_id = ch.class_id AND m.role = 'student'
       LEFT JOIN challenge_members cm ON cm.challenge_id = ch.id AND cm.student_id = m.user_id
      WHERE ch.state = 'running' AND ch.team_mode != 'self' AND cm.student_id IS NULL`,
  );
  if (!late.length) return;
  transaction(db, () => {
    for (const { challenge_id, student_id, since } of late) {
      const sizes = all<{ id: string; n: number }>(
        db,
        "SELECT t.id, COUNT(cm.student_id) AS n FROM challenge_teams t LEFT JOIN challenge_members cm ON cm.team_id = t.id WHERE t.challenge_id = ? GROUP BY t.id",
        challenge_id,
      );
      if (!sizes.length) continue;
      const least = Math.min(...sizes.map((t) => t.n));
      const pick = shuffled(sizes.filter((t) => t.n === least))[0]!;
      run(db, "INSERT OR IGNORE INTO challenge_members (challenge_id, team_id, student_id, joined_at) VALUES (?, ?, ?, ?)", challenge_id, pick.id, student_id, berlinDayStart(berlinDay(since)));
    }
  });
}

/**
 * Wie settleChallenges, aber für reine Lesezugriffe (Startseite, my-challenges, Liste der Lehrkraft): scheitert das Aufräumen
 * (z. B. Datenbank kurz belegt), wird der Fehler protokolliert und mit den gelesenen Zeilen weitergerechnet. Die Anzeige kommt trotzdem.
 */
export function settleChallengesForReading(db: Db, now: Date): void {
  try { settleChallenges(db, now); }
  catch (error) { console.error("[challenges] Aufräumen beim Lesen fehlgeschlagen:", error); }
}

// ---------------------------------------------------------------------------
// Geheime Phase (packages/kern/docs/CHALLENGES.md, „Geheime Phase“)

/** Aufdecken durch die Lehrkraft: ein Schlüssel je Challenge und Tag in der Tabelle meta (keine eigene Spalte, keine neue Schema-Version) */
const revealKey = (challengeId: string, day: string) => `challenge_reveal:${challengeId}:${day}`;
const isRevealed = (db: Db, challengeId: string, day: string) => !!get(db, "SELECT 1 AS x FROM meta WHERE key = ?", revealKey(challengeId, day));

/**
 * Welche Tage sind für Kinder gerade verdeckt? Die Phase eines Tages D läuft von D um secretFromHour bis zum nächsten Tag um revealHour
 * (Ortszeit), außer die Lehrkraft hat vorher aufgedeckt. Bei secretDays "last" gibt es sie nur am letzten Tag (endsOn), auch wenn die
 * Challenge danach schon beendet ist. `secret` beschreibt den frühesten verdeckten Tag (ab dessen Beginn alles verdeckt ist).
 */
function hiddenOf(db: Db, row: ChallengeRow, settings: ChallengeSettings, now: Date): { days: string[]; secret: ChallengeSecret } | null {
  if (settings.secretFromHour === undefined || row.state === "forming") return null;
  const today = berlinDay(now);
  const found: ChallengeSecret[] = [];
  for (const day of [addDays(today, -1), today]) {
    if (day < row.starts_on || day > row.ends_on) continue;
    if ((settings.secretDays ?? "every") === "last" && day !== row.ends_on) continue;
    const since = berlinTime(day, settings.secretFromHour);
    const revealAt = berlinTime(addDays(day, 1), settings.revealHour ?? DEFAULT_REVEAL_HOUR);
    if (now.getTime() < Date.parse(since) || now.getTime() >= Date.parse(revealAt)) continue;
    if (isRevealed(db, row.id, day)) continue;
    found.push({ day, since, revealAt });
  }
  return found.length ? { days: found.map((f) => f.day), secret: found[0]! } : null;
}

/** Kennung der Phase für Zwischenspeicher-Schlüssel: ändert sich, wenn eine Phase beginnt oder aufgelöst wird */
const phaseToken = (db: Db, rows: readonly ChallengeRow[], now: Date): string =>
  rows.map((row) => hiddenOf(db, row, settingsOf(row), now)?.secret.since ?? "").join(",");

/** Aufdecken: der gerade verdeckte Tag (bzw. die Tage) gilt für die Kinder sofort als aufgelöst. Ohne verdeckten Tag passiert nichts. */
export function revealChallenge(db: Db, catalog: BlockCatalog, challengeId: string, now = new Date()): ChallengeStanding {
  const row = challengeRow(db, challengeId);
  const hidden = hiddenOf(db, row, settingsOf(row), now);
  if (hidden) {
    for (const day of hidden.days) {
      run(db, "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", revealKey(row.id, day), now.toISOString());
    }
    invalidate(db, classTag(row.class_id));
  }
  return standingOf(db, catalog, challengeRow(db, challengeId), now, true);
}

/** Stand für die Lehrkraft: vollständige Zahlen, plus `secret`, solange ein Tag für die Kinder verdeckt ist (`now` für Tests) */
export const challengeStanding = (db: Db, catalog: BlockCatalog, challengeId: string, now = new Date()): ChallengeStanding =>
  standingOf(db, catalog, challengeRow(db, challengeId), now, true);

// ---------------------------------------------------------------------------
// Punkte und Tagessiege (aus results)

/**
 * Welche Übungen zählen? Mit Thema nur dessen Übungen. Ohne Thema (Fächer mit Jahrgängen): die Übungen des Klassenjahrgangs und
 * eines Jahrgangs darunter, tiefer liegende nicht (damit Ältere keine Aufgaben der Klasse 5 sammeln). Unbekannter Jahrgang zählt.
 * null = alles zählt.
 */
export function unitFilter(db: Db, catalog: BlockCatalog, classId: string, topics: readonly ScoreTopic[]): ((key: string) => boolean) | null {
  if (topics.length) {
    const keys = new Set(itemsOfTopics(catalog, topics));
    return (key) => keys.has(key);
  }
  const gradeOf = challengeSubject.gradeOfUnit;
  const cls = get<ClassRow>(db, "SELECT * FROM classes WHERE id = ?", classId);
  const grade = cls ? effectiveGrade(cls) : null;
  if (!gradeOf || grade === null) return null;
  return (key) => { const g = gradeOf(catalog, key); return g === null || g === grade || g === grade - 1; };
}

/** Ein Punktegewinn eines Teams (eine Runde) */
interface Gain { team: string; day: string; at: string; points: number }

/**
 * Punkte je Runde nach packages/kern/docs/CHALLENGES.md: was zählt, bestimmen die Punktequellen des Fachs (subject.ts); hier gilt
 * je Kind, Übung und Tag höchstens capPerBlock Einheiten, nur im Zeitfenster [fromHour, toHour) nach Ortszeit Europe/Berlin
 * und nur für aktuelle Mitglieder, die beim Speichern der Runde schon im Team waren (joined_at; bei Neuen der Beginn ihres Beitrittstags).
 */
function gainsOf(db: Db, catalog: BlockCatalog, row: ChallengeRow, settings: ChallengeSettings): Gain[] {
  return countedOf(db, catalog, row, settings).map((p) => ({ team: p.round.team, day: p.day, at: p.round.at, points: p.points }));
}

/** gezählte Runden mit Kind und Team (Grundlage von gainsOf und der Verteilung für die Lehrkraft, challengeSpread) */
function countedOf(db: Db, catalog: BlockCatalog, row: ChallengeRow, settings: ChallengeSettings) {
  const lower = `${addDays(row.starts_on, -1)}T00:00:00.000Z`;
  const upper = `${addDays(row.ends_on, 2)}T00:00:00.000Z`;
  const members = new Map(memberRows(db, row).map((m) => [m.student_id, m]));
  const rounds = collectRounds(challengeSubject.pointSources, db, [...members.keys()], lower, upper)
    .filter((r) => { const m = members.get(r.userId); return !!m && r.at >= m.joined_at; })
    .map((r) => ({ ...r, team: members.get(r.userId)!.team_id }));
  const keep = unitFilter(db, catalog, row.class_id, topicsOf(settings));
  return countPoints(rounds, { startsOn: row.starts_on, endsOn: row.ends_on, ...settings, ...(keep ? { keep } : {}) });
}

/**
 * Verteilung der Punkte je Team (MCP challenge_stand, nur Lehrkraft): je Tag Punkte und Zahl der Kinder mit Punkten, wie breit verteilt.
 * Ohne Kinder, Pseudonyme oder Einzelpunkte (spread.ts); nach der heutigen Regel gerechnet. Vor dem Start: null.
 */
export function challengeSpread(db: Db, catalog: BlockCatalog, challengeId: string, now = new Date()): Spread | null {
  const row = challengeRow(db, challengeId);
  if (row.state === "forming") return null;
  const challenge = toChallenge(db, row);
  const last = [row.ends_on, row.state === "ended" && row.ended_at ? berlinDay(new Date(row.ended_at)) : berlinDay(now)].sort()[0]!;
  const dayList: string[] = [];
  for (let d = row.starts_on; d <= last && dayList.length < MAX_DAYS; d = addDays(d, 1)) dayList.push(d);
  const gains = countedOf(db, catalog, row, challenge.settings).map((p) => ({ unit: p.round.team, userId: p.round.userId, day: p.day, points: p.points }));
  return spreadOf(challenge.teams.map((team) => ({ id: team.id, kids: team.size })), gains, dayList);
}

/** festgeschriebene Tage einer Challenge */
const frozenDays = (row: ChallengeRow): Record<string, ChallengeDay> => {
  if (!row.frozen_json) return {};
  try { return (JSON.parse(row.frozen_json) as { days?: Record<string, ChallengeDay> }).days ?? {}; } catch { return {}; }
};

/**
 * Stand: Punkte und Tagessiege werden aus den Runden berechnet; Teamgröße und Tagesziel richten sich nach den Mitgliedern des jeweiligen
 * Tages (aktuelle Mitglieder, ab ihrem Beitrittstag). Abgeschlossene Tage (vor heute, bei beendeter Challenge alle) werden dabei
 * festgeschrieben (`frozen_json`): spätere Austritte, Beitritte oder Änderungen der Regeln ändern sie nicht mehr.
 * Geheime Phase: `secret` im Ergebnis, solange ein Tag verdeckt ist. Mit `forKids` zählen nur Runden vor dem Beginn der Phase, der
 * Tagessieg der verdeckten Tage ist null, und festgeschriebene Werte ab dem verdeckten Tag werden weder gelesen noch geschrieben.
 */
function standingOf(db: Db, catalog: BlockCatalog, row: ChallengeRow, now: Date, bestEffort = false, persist = true, forKids = false): ChallengeStanding {
  const challenge = toChallenge(db, row);
  const settings = challenge.settings;
  const todayDate = berlinDay(now);
  const together = settings.mode === "together";
  const teamIds = challenge.teams.map((t) => t.id);
  const members = memberRows(db, row).map((m) => ({ team: m.team_id, since: berlinDay(m.joined_at) }));
  /** Teamgröße an einem Tag: Mitglieder, die an dem Tag schon dabei waren (vor dem Start der Challenge zählen alle aktuellen) */
  const sizeOn = (team: string, date: string) => {
    const mine = members.filter((m) => m.team === team);
    return mine.filter((m) => m.since <= date).length || mine.length;
  };
  const goalsOn = (date: string): Record<string, number> => Object.fromEntries(teamIds.map((id) => [id, teamGoal(settings, sizeOn(id, date))]));
  const hidden = hiddenOf(db, row, settings, now);
  const cut = forKids && hidden ? hidden : null;
  const cutAt = cut ? Date.parse(cut.secret.since) : 0;
  const gains = (row.state === "forming" ? [] : gainsOf(db, catalog, row, settings)).filter((g) => !cut || Date.parse(g.at) < cutAt);
  const rangeDays: string[] = [];
  for (let d = row.starts_on; d <= row.ends_on && rangeDays.length <= MAX_DAYS; d = addDays(d, 1)) rangeDays.push(d);

  const dayOf = (date: string): ChallengeDay => {
    const points: Record<string, number> = Object.fromEntries(teamIds.map((id) => [id, 0]));
    const goals = goalsOn(date);
    let winner: string | null = null;
    let wonAt: string | null = null;
    // nach Zeitstempel: das Team, das sein Tagesziel zuerst erreicht, gewinnt (gleicher Zeitstempel: Reihenfolge der Teams)
    const events = gains.filter((g) => g.day === date).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : teamIds.indexOf(a.team) - teamIds.indexOf(b.team)));
    for (const event of events) {
      points[event.team] = (points[event.team] ?? 0) + event.points;
      if (!together && winner === null && points[event.team]! >= goals[event.team]!) { winner = event.team; wonAt = event.at; }
    }
    for (const id of teamIds) points[id] = round1(points[id]!);
    return { date, points, winner, wonAt, goals };
  };

  const stored = frozenDays(row);
  const fresh: Record<string, ChallengeDay> = {};
  const dayMap = new Map<string, ChallengeDay>();
  for (const date of rangeDays) {
    const covered = !!cut && date >= cut.days[0]!;   // ab dem verdeckten Tag nichts Festgeschriebenes lesen oder schreiben
    const day = covered ? dayOf(date) : stored[date] ?? dayOf(date);
    if (cut?.days.includes(date)) { day.winner = null; day.wonAt = null; }
    dayMap.set(date, day);
    if (!covered && !stored[date] && row.state !== "forming" && (date < todayDate || row.state === "ended")) fresh[date] = day;
  }
  // Festschreiben. Nur beim Anzeigen (bestEffort) wird ein Fehler geschluckt und der berechnete Stand trotzdem gezeigt; vor einem
  // Austritt oder einer Regeländerung muss er die Änderung abbrechen, sonst gingen die alten Tagesergebnisse verloren
  if (persist && Object.keys(fresh).length) {
    const write = () => run(db, "UPDATE challenges SET frozen_json = ? WHERE id = ?", JSON.stringify({ days: { ...stored, ...fresh } }), row.id);
    if (!bestEffort) write();
    else {
      try { write(); }
      catch (error) { console.error(`[challenges] Festschreiben fehlgeschlagen (Challenge ${row.id}):`, error); }
    }
  }

  const past = rangeDays.filter((d) => d < todayDate).map((d) => dayMap.get(d)!);
  const today = dayMap.get(todayDate) ?? dayOf(todayDate);
  const wins: Record<string, number> = Object.fromEntries(teamIds.map((id) => [id, 0]));
  const total: Record<string, number> = Object.fromEntries(teamIds.map((id) => [id, 0]));
  for (const day of [...past, ...(rangeDays.includes(todayDate) ? [today] : [])]) {
    if (day.winner) wins[day.winner] = (wins[day.winner] ?? 0) + 1;
    for (const id of teamIds) total[id] = round1((total[id] ?? 0) + (day.points[id] ?? 0));
  }
  // „Ziel zählt mit“: Wochenwertung = Tagessiege mal 2 plus Tage mit geschafftem Tagesziel ohne Sieg; Kinder: verdeckte Tage zählen nicht mit
  const countedDays = [...past, ...(rangeDays.includes(todayDate) ? [today] : [])].filter((day) => !(forKids && hidden?.days.includes(day.date)));
  let scoring: { score: Record<string, number>; goalsReached: Record<string, number> } | null = null;
  if (settings.goalCounts === true) {
    const reached: Record<string, number> = Object.fromEntries(teamIds.map((id) => [id, 0]));
    for (const day of countedDays) {
      const goals = day.goals ?? goalsOn(day.date);
      for (const id of teamIds) if (day.winner === id || (day.points[id] ?? 0) >= (goals[id] ?? Infinity)) reached[id] = reached[id]! + 1;
    }
    const countedWins = (id: string) => countedDays.filter((day) => day.winner === id).length;
    scoring = { goalsReached: reached, score: Object.fromEntries(teamIds.map((id) => [id, countedWins(id) * 2 + (reached[id]! - countedWins(id))])) };
  }
  // „Team des Tages“: Sieger von gestern (gilt bis Ende von heute); ein noch verdeckter Tag der geheimen Phase zählt erst nach der Auflösung
  let teamOfDay: { teamId: string; day: string } | null = null;
  if (settings.teamOfDay === true && row.state !== "forming") {
    const yesterday = addDays(todayDate, -1);
    const winner = hidden?.days.includes(yesterday) ? null : dayMap.get(yesterday)?.winner ?? null;
    if (winner) teamOfDay = { teamId: winner, day: yesterday };
  }
  // „Alle zusammen“: gemeinsamer Stand aus den Teampunkten je Tag (shared/together.ts); Anteil nach der heutigen Teamgröße
  let togetherStanding: TogetherStanding | null = null;
  if (together) {
    const raw: Record<string, Record<string, number>> = {};
    for (const date of rangeDays) if (date <= todayDate) raw[date] = dayMap.get(date)!.points;
    togetherStanding = togetherOf({
      units: challenge.teams.map((t) => ({ id: t.id, kids: t.size })), goalPerKid: settings.goalPerKid, slack: settings.togetherSlack ?? DEFAULT_TOGETHER_SLACK,
      daysNeeded: settings.togetherDays ?? defaultTogetherDays(rangeDays.length), dates: rangeDays, raw, today: todayDate,
    });
  }
  return {
    challenge, today, days: past, wins, total, goals: today.goals ?? goalsOn(todayDate), ...(togetherStanding ? { together: togetherStanding } : {}), ...(scoring ?? {}),
    ...(settings.teamOfDay === true ? { teamOfDay } : {}), ...(hidden ? { secret: hidden.secret } : {}),
  };
}

/**
 * Abgeschlossene Tage aller Challenges einer Klasse festschreiben (vor dem Austritt eines Kindes, vor einer Änderung der Regeln):
 * Aufruf mit dem Stand VOR der Änderung.
 */
export function freezeChallenges(db: Db, catalog: BlockCatalog, classId: string, now: Date): void {
  for (const row of all<ChallengeRow>(db, "SELECT * FROM challenges WHERE class_id = ? AND state != 'forming'", classId)) standingOf(db, catalog, row, now);
}

// ---------------------------------------------------------------------------
// Teams bilden

function takenOf(db: Db, challengeId: string, except?: string) {
  const rows = teamRows(db, challengeId).filter((t) => t.id !== except);
  return { names: rows.map((t) => t.name), icons: rows.map((t) => t.icon) };
}

/** So viele Wochen Fleiß vor dem Anlegen bzw. Neu-Mischen bestimmen die Stärke bei „ausgewogen“ */
const STRENGTH_WEEKS = 6;

/**
 * Stärke je Kind = zählende Punkte der letzten 6 Wochen nach den Regeln der Challenge (Punktequellen des Fachs, Zählart, Deckel,
 * Höchstmenge je Tag, Jahrgangsfilter ohne Thema; ohne Thema-Filter der Challenge). Kinder ohne Punkte fehlen in der Tabelle.
 * Nur im Speicher: wird nie gespeichert oder ausgeliefert.
 */
function strengthOf(db: Db, catalog: BlockCatalog, row: ChallengeRow, kids: string[], now: Date): Map<string, number> {
  const settings = settingsOf(row);
  const today = berlinDay(now);
  const from = addDays(today, -STRENGTH_WEEKS * 7);
  const rounds = collectRounds(challengeSubject.pointSources, db, kids, `${addDays(from, -1)}T00:00:00.000Z`, `${addDays(today, 2)}T00:00:00.000Z`);
  const keep = unitFilter(db, catalog, row.class_id, []);
  const out = new Map<string, number>();
  for (const p of countPoints(rounds, { startsOn: from, endsOn: today, fromHour: 0, toHour: 24, capPerBlock: settings.capPerBlock, unit: settings.unit, ...(settings.weightSteps ? { weightSteps: true } : {}), ...(settings.capPerKidDay !== undefined ? { capPerKidDay: settings.capPerKidDay } : {}), ...(keep ? { keep } : {}) })) {
    out.set(p.round.userId, (out.get(p.round.userId) ?? 0) + p.points);
  }
  return out;
}

/**
 * Kinder auf die Teams verteilen. „random“: gleichmäßig zufällig (Teamgrößen unterscheiden sich um höchstens 1).
 * „balanced“: Kinder nach Stärke in Gruppen von etwa Teamzahl Kindern teilen (stärkste zuerst; Kinder ohne Punkte kommen in die
 * mittlere Gruppe), jede Gruppe mischen und reihum verteilen: jedes Kind kommt in ein Team, das in dieser Gruppe noch am wenigsten
 * hat, bei gleichem Stand zufällig; Teamgrößen bleiben auf ±1.
 */
function dealMembers(db: Db, catalog: BlockCatalog, row: ChallengeRow, teamIds: string[], now: string): void {
  run(db, "DELETE FROM challenge_members WHERE challenge_id = ?", row.id);
  const kids = shuffled(classStudents(db, row.class_id).map((s) => s.id));
  const insert = (kid: string, team: string) => run(db, "INSERT INTO challenge_members (challenge_id, team_id, student_id, joined_at) VALUES (?, ?, ?, ?)", row.id, team, kid, now);
  if (modeOf(row) !== "balanced") {
    const order = shuffled(teamIds);
    kids.forEach((kid, index) => insert(kid, order[index % order.length]!));
    return;
  }
  const strength = strengthOf(db, catalog, row, kids, new Date(now));
  // kids ist schon gemischt: bei gleicher Stärke entscheidet der Zufall (sort ist stabil)
  const withData = kids.filter((k) => strength.has(k)).sort((a, b) => strength.get(b)! - strength.get(a)!);
  const without = kids.filter((k) => !strength.has(k));
  const groupCount = Math.max(1, Math.ceil(kids.length / teamIds.length));
  const groups: string[][] = Array.from({ length: groupCount }, () => []);
  withData.forEach((kid, index) => groups[Math.min(groupCount - 1, Math.floor((index * groupCount) / withData.length))]!.push(kid));
  groups[Math.floor((groupCount - 1) / 2)]!.push(...without);
  const total = new Map(teamIds.map((id) => [id, 0]));
  for (const group of groups) {
    const inGroup = new Map(teamIds.map((id) => [id, 0]));
    for (const kid of shuffled(group)) {
      const least = Math.min(...total.values());
      const open = teamIds.filter((id) => total.get(id)! === least);
      const fewest = Math.min(...open.map((id) => inGroup.get(id)!));
      const pick = shuffled(open.filter((id) => inGroup.get(id)! === fewest))[0]!;
      insert(kid, pick);
      total.set(pick, total.get(pick)! + 1);
      inGroup.set(pick, inGroup.get(pick)! + 1);
    }
  }
}

// ---------------------------------------------------------------------------
// Eingaben prüfen

function parseSettings(raw: unknown, catalog: BlockCatalog): ChallengeSettings {
  if (raw !== undefined && raw !== null && (typeof raw !== "object" || Array.isArray(raw))) throw new HttpError(400, "Die Einstellungen sind ungültig.");
  const input = (raw ?? {}) as Partial<Record<keyof ChallengeSettings, unknown>>;
  const settings: ChallengeSettings = { ...DEFAULT_CHALLENGE_SETTINGS };
  if (input.unit !== undefined) { if (input.unit !== "points" && input.unit !== "tasks") throw new HttpError(400, "Zählart: Punkte oder Aufgaben."); settings.unit = input.unit as ScoreUnit; }
  settings.goalPerKid = DEFAULT_GOAL_PER_KID[settings.unit];
  if (input.goalPerKid !== undefined) { if (!isInt(input.goalPerKid, 1, 1000)) throw new HttpError(400, "Tagesziel je Kind: 1 bis 1000."); settings.goalPerKid = input.goalPerKid; }
  // älteres festes Tagesziel je Team (ersetzt das Ziel je Kind)
  if (input.dailyGoal !== undefined) { if (!isInt(input.dailyGoal, 1, 10_000)) throw new HttpError(400, "Tagesziel: 1 bis 10000 Punkte."); settings.dailyGoal = input.dailyGoal; }
  if (input.capPerKidDay === null) { /* ausdrücklich unbegrenzt */ }
  else if (input.capPerKidDay !== undefined) { if (!isInt(input.capPerKidDay, 1, 10_000)) throw new HttpError(400, "Höchstmenge je Kind und Tag: 1 bis 10000."); settings.capPerKidDay = input.capPerKidDay; }
  else if (settings.dailyGoal === undefined) settings.capPerKidDay = settings.goalPerKid * 2;
  if (input.fromHour !== undefined) { if (!isInt(input.fromHour, 0, 23)) throw new HttpError(400, "Zeitfenster: Beginn zwischen 0 und 23 Uhr."); settings.fromHour = input.fromHour; }
  if (input.toHour !== undefined) { if (!isInt(input.toHour, 1, 24)) throw new HttpError(400, "Zeitfenster: Ende zwischen 1 und 24 Uhr."); settings.toHour = input.toHour; }
  if (input.capPerBlock !== undefined) { if (!isInt(input.capPerBlock, 1, 100)) throw new HttpError(400, "Deckel je Übung: 1 bis 100 Aufgaben."); settings.capPerBlock = input.capPerBlock; }
  if (settings.fromHour >= settings.toHour) throw new HttpError(400, "Das Zeitfenster muss mit dem Beginn vor dem Ende liegen.");
  Object.assign(settings, secretSettings(input, settings.fromHour, settings.toHour));
  Object.assign(settings, flagSettings(input));
  Object.assign(settings, weightStepsSetting(input.weightSteps, settings.unit, true));
  const topics = resolveTopics(catalog, input as { topic?: unknown; topics?: unknown });
  if (topics.length) settings.topics = topics;
  return settings;
}

/**
 * „Mehr Schritte, mehr Punkte“ prüfen: Wahrheitswert (true, false oder null = aus; fehlt = unverändert bzw. beim Anlegen an). Gespeichert wird nur `true`
 * (fehlt = aus, so wie bei älteren Challenges); `fresh` (Anlegen): ohne Angabe an. Nur in der Zählart Punkte, bei Aufgaben bleibt die Einstellung weg.
 */
function weightStepsSetting(value: unknown, unit: ScoreUnit | undefined, fresh: boolean): Pick<ChallengeSettings, "weightSteps"> {
  if (value !== undefined && value !== null && typeof value !== "boolean") throw new HttpError(400, "Mehr Schritte, mehr Punkte: an oder aus.");
  const on = value === undefined ? fresh : value === true;
  return on && unit !== "tasks" ? { weightSteps: true } : {};
}

/**
 * „Alle zusammen“ prüfen (beim Anlegen). mode "compete" oder fehlt = Standard (nichts gespeichert). Bei "together": Spielraum 0 oder 25,
 * Tage ganzzahlig 1 bis Zahl der Tage; Tagessiege, Wertung und geheime Phase gibt es dort nicht. Gibt die Werte für die Einstellungen zurück.
 */
function togetherSettings(input: Record<string, unknown>, days: number): Pick<ChallengeSettings, "mode" | "togetherSlack" | "togetherDays"> {
  const mode = input.mode;
  if (mode !== undefined && mode !== null && mode !== "compete" && mode !== "together") throw new HttpError(400, "Art: gegeneinander oder alle zusammen.");
  if (mode !== "together") {
    if (input.togetherSlack !== undefined || input.togetherDays !== undefined) throw new HttpError(400, "Spielraum und Gesamtziel gibt es nur bei „Alle zusammen“.");
    return {};
  }
  if (input.goalCounts === true || input.teamOfDay === true || (input.secretFromHour !== undefined && input.secretFromHour !== null)) {
    throw new HttpError(400, "Bei „Alle zusammen“ gibt es keine Tagessiege, keine Wertung, kein Team des Tages und keine geheime Phase.");
  }
  const slack = input.togetherSlack ?? DEFAULT_TOGETHER_SLACK;
  if (typeof slack !== "number" || !(TOGETHER_SLACKS as readonly number[]).includes(slack)) throw new HttpError(400, "Ausgleich: 0 Prozent („Kein Ausgleich“) oder 25 Prozent („Ausgleich erlaubt“).");
  const needed = input.togetherDays ?? defaultTogetherDays(days);
  if (!isInt(needed, 1, Math.max(1, days))) throw new HttpError(400, `Gesamtziel: Tagesziel an 1 bis ${days} Tagen.`);
  return { mode: "together", togetherSlack: slack, togetherDays: needed };
}

/** „Ziel zählt mit“ und „Team des Tages“: nur Wahrheitswerte (fehlt oder null = aus); gespeichert wird nur true */
function flagSettings(input: Record<string, unknown>): Pick<ChallengeSettings, "goalCounts" | "teamOfDay"> {
  const out: Pick<ChallengeSettings, "goalCounts" | "teamOfDay"> = {};
  for (const [key, label] of [["goalCounts", "Ziel zählt mit"], ["teamOfDay", "Team des Tages"]] as const) {
    const value = input[key];
    if (value === undefined || value === null) continue;
    if (typeof value !== "boolean") throw new HttpError(400, `${label}: an oder aus.`);
    if (value) out[key] = true;
  }
  return out;
}

/**
 * Geheime Phase prüfen: Beginn eine ganze Stunde zwischen fromHour + 1 und toHour, secretDays "every" oder "last", Auflösung 0 bis 12 Uhr.
 * Ohne secretFromHour (oder null) gibt es keine geheime Phase; secretDays und revealHour allein werden dann ignoriert.
 */
function secretSettings(input: Record<string, unknown>, fromHour: number, toHour: number): Pick<ChallengeSettings, "secretFromHour" | "secretDays" | "revealHour"> {
  if (input.secretFromHour === undefined || input.secretFromHour === null) return {};
  if (!isInt(input.secretFromHour, fromHour + 1, toHour)) throw new HttpError(400, `Geheime Phase: Beginn zwischen ${fromHour + 1} und ${toHour} Uhr (nach dem Beginn des Zeitfensters, höchstens bis zu dessen Ende).`);
  const out: Pick<ChallengeSettings, "secretFromHour" | "secretDays" | "revealHour"> = { secretFromHour: input.secretFromHour };
  if (input.secretDays !== undefined && input.secretDays !== null) {
    if (input.secretDays !== "every" && input.secretDays !== "last") throw new HttpError(400, "Geheime Phase: jeden Tag oder nur am letzten Tag.");
    out.secretDays = input.secretDays;
  }
  if (input.revealHour !== undefined && input.revealHour !== null) {
    if (!isInt(input.revealHour, 0, 12)) throw new HttpError(400, "Auflösung der geheimen Phase: zwischen 0 und 12 Uhr.");
    out.revealHour = input.revealHour;
  }
  return out;
}

function cleanName(value: unknown): string {
  const name = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (name.length < 2 || name.length > 60 || /[<>]/.test(name)) throw new HttpError(400, "Teamname: 2 bis 60 Zeichen.");
  return name;
}

function checkIcon(value: unknown): string {
  if (typeof value !== "string" || !/^[a-z0-9_-]{1,30}$/i.test(value)) throw new HttpError(400, "Das Bild des Teams ist ungültig.");
  // sobald es die feste Liste gibt, nur daraus
  if (Object.keys(TEAM_ANIMALS).length > 0 && !(value in TEAM_ANIMALS)) throw new HttpError(400, "Dieses Bild gibt es nicht.");
  return value;
}

// ---------------------------------------------------------------------------

interface ChallengeDeps { db: Db; catalog: BlockCatalog; demo?: boolean }

/**
 * Ansicht für ein Kind: Mitglieder und Namen nur beim eigenen Team (andere Teams: Name, Bild, Farbe, Größe, Punkte), Punkte als
 * ganze Zahlen, kein wonAt. So lässt sich aus der Antwort kein Einzelbeitrag und keine Zugehörigkeit zu anderen Teams ablesen.
 */
function studentViewOf(db: Db, catalog: BlockCatalog, row: ChallengeRow, userId: string | null, now = new Date(), persist = true): StudentChallengeView {
  const { secret, ...result } = standingOf(db, catalog, row, now, true, persist, true);
  // null (Kindersicht der Lehrkraft): kein eigenes Team, deshalb keine Kinddaten lesen
  const myTeam = userId ? result.challenge.teams.find((t) => t.members.includes(userId))?.id ?? null : null;
  const whole = (map: Record<string, number>) => Object.fromEntries(Object.entries(map).map(([id, n]) => [id, Math.round(n)]));
  // „Ziel zählt mit“: ein gerundeter Tageswert zeigt „Ziel erreicht“ nur, wenn das Ziel wirklich erreicht ist (die Kinderansicht rechnet damit)
  const dayPoints = (d: ChallengeStanding["today"]) => (!result.challenge.settings.goalCounts || !d.goals ? whole(d.points)
    : Object.fromEntries(Object.entries(d.points).map(([id, n]) => [id, n >= (d.goals![id] ?? Infinity) ? Math.round(n) : Math.min(Math.round(n), Math.max(0, Math.ceil(d.goals![id] ?? 1) - 1))])));
  const day = (d: ChallengeStanding["today"]) => ({ ...d, points: dayPoints(d), wonAt: null, ...(d.goals ? { goals: whole(d.goals) } : {}) });
  const own = userId ? result.challenge.teams.find((t) => t.id === myTeam)?.members ?? [] : [];
  const kids = userId ? classStudents(db, row.class_id).filter((k) => own.includes(k.id)) : [];
  const short = shortNames(kids);
  const standing: ChallengeStanding = {
    ...result,
    challenge: { ...result.challenge, teams: result.challenge.teams.map((t) => (t.id === myTeam ? t : { ...t, members: [] })) },
    today: day(result.today), days: result.days.map(day), total: whole(result.total), goals: whole(result.goals),
    ...(result.together ? { together: togetherForKids(result.together) } : {}),
  };
  return {
    standing, myTeam, names: Object.fromEntries(kids.map((k) => [k.id, short.get(k.id) ?? k.name])),
    ...(userId && row.state === "running" && myTeam ? { count: countStatusOf(db, catalog, row, result.challenge.settings, userId) } : {}),
    ...(secret ? { secret } : {}),
  };
}

/** „Alle zusammen“ für Kinder: ganze Zahlen (Beiträge und Summen gerundet, Maximum abgerundet, damit „noch X beitragen“ nie zu viel verspricht) */
function togetherForKids(t: TogetherStanding): TogetherStanding {
  const whole = (map: Record<string, number>) => Object.fromEntries(Object.entries(map).map(([id, n]) => [id, Math.round(n)]));
  return {
    ...t, total: Math.round(t.total), caps: Object.fromEntries(Object.entries(t.caps).map(([id, n]) => [id, Math.floor(n)])),
    days: t.days.map((d) => ({ ...d, contrib: whole(d.contrib), total: Math.round(d.total) })),
  };
}

/** Persönlicher Zählstand eines Kindes (Höchstmenge je Tag, Deckel je Übung, Themenregel) */
function countStatusOf(db: Db, catalog: BlockCatalog, row: ChallengeRow, settings: ChallengeSettings, userId: string, gradeWords = "deines Jahrgangs"): KidCountStatus {
  const { rounds, rule, keep } = countContextOf(db, catalog, row, settings, userId);
  const label = settings.topicsLabel ?? settings.topic?.label;
  const topicText = label ? `Es zählen nur Übungen aus ${label}.` : keep ? `Es zählen nur Übungen ${gradeWords} und eines Jahrgangs darunter.` : undefined;
  return kidCountStatus(rounds, rule, berlinDay(new Date()), topicText);
}

/** Runden des Kindes seit dem Beitritt und die Zählregel der Challenge (wie gainsOf) */
function countContextOf(db: Db, catalog: BlockCatalog, row: ChallengeRow, settings: ChallengeSettings, userId: string): { rounds: PointRound[]; rule: CountRule; keep: ((key: string) => boolean) | null } {
  const member = memberRows(db, row).find((m) => m.student_id === userId);
  const lower = `${addDays(row.starts_on, -1)}T00:00:00.000Z`;
  const upper = `${addDays(row.ends_on, 2)}T00:00:00.000Z`;
  const rounds = collectRounds(challengeSubject.pointSources, db, [userId], lower, upper).filter((r) => !member || r.at >= member.joined_at);
  const keep = unitFilter(db, catalog, row.class_id, topicsOf(settings));
  return { rounds, rule: { startsOn: row.starts_on, endsOn: row.ends_on, ...settings, ...(keep ? { keep } : {}) }, keep };
}

/**
 * Player (GET /my-count): laufende Challenges des Kindes (Klasse mit eingeschalteten Challenges, Kind in einem Team) und je
 * gefragter Übung, ob sie gerade zählt; dazu die laufenden „Wer übt mehr“ seiner Klassen (duels.ts).
 */
export function kidBlockCounts(db: Db, catalog: BlockCatalog, user: UserRow, blockIds: readonly string[], now = new Date()): KidBlockCount[] {
  settleChallengesForReading(db, now);
  const today = berlinDay(now);
  const rows = all<ChallengeRow>(
    db,
    `SELECT ch.* FROM challenges ch
     JOIN memberships m ON m.class_id = ch.class_id AND m.user_id = ? AND m.role = 'student'
     JOIN class_challenge_prefs p ON p.class_id = ch.class_id AND p.enabled = 1
     WHERE ch.state = 'running' ORDER BY ch.created_at DESC`,
    user.id,
  );
  const challenges = rows.flatMap((row): KidBlockCount[] => {
    const challenge = toChallenge(db, row);
    const team = challenge.teams.find((t) => t.members.includes(user.id));
    if (!team) return [];
    const { rounds, rule } = countContextOf(db, catalog, row, challenge.settings, user.id);
    const status = kidCountStatus(rounds, rule, today);
    const secret = hiddenOf(db, row, challenge.settings, now)?.secret;
    const entry: KidBlockCount = {
      kind: "challenge", id: row.id, title: challenge.title, unit: status.unit,
      rule: { fromHour: challenge.settings.fromHour, toHour: challenge.settings.toHour, startsOn: row.starts_on, endsOn: row.ends_on },
      dayCapReached: status.dayCapReached, blocks: blockCounts(rounds, rule, today, blockIds),
      gainedToday: gainedToday(rounds, rule, today), team: { name: team.name, icon: team.icon, color: team.color },
      ...(secret ? { secret } : {}),
    };
    // „Mehr Schritte, mehr Punkte“: Flag für den Punkteflug im Player (KidBlockCount kennt das Feld noch nicht, daher angehängt)
    return [challenge.settings.weightSteps && status.unit !== "tasks" ? Object.assign(entry, { weightSteps: true as const }) : entry];
  });
  const classIds = all<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ? AND role = 'student'", user.id).map((m) => m.class_id);
  return [...challenges, ...classIds.flatMap((classId) => kidDuelBlockCounts(db, catalog, classId, user.id, blockIds, now))];
}

/**
 * Challenges eines Kindes (GET /my-challenges und Startseite, GET /home-cards): laufende, sich bildende und bis 7 Tage nach dem
 * Ende. Aus dem Zwischenspeicher (cache.ts): hängt an den Runden der Klassen des Kindes und an seinen eigenen Wahlen.
 */
export function studentChallenges(db: Db, catalog: BlockCatalog, user: UserRow, demo = false, now = new Date()): StudentChallengeView[] {
  settleChallengesForReading(db, now);
  const today = berlinDay(now);
  const rows = all<ChallengeRow>(
    db,
    `SELECT ch.* FROM challenges ch
     JOIN memberships m ON m.class_id = ch.class_id AND m.user_id = ? AND m.role = 'student'
     LEFT JOIN class_challenge_prefs p ON p.class_id = ch.class_id
     WHERE COALESCE(p.enabled, 0) = 1
     ORDER BY CASE ch.state WHEN 'running' THEN 0 WHEN 'forming' THEN 1 ELSE 2 END, ch.created_at DESC`,
    user.id,
  ).filter((row) => row.state !== "ended" || today <= addDays(row.ends_on, RESULT_DAYS));
  // geheime Phase: Beginn und Auflösung stehen im Schlüssel (phaseToken), Aufdecken durch die Lehrkraft entwertet über den Klassen-Tag
  const views = cached(db, "challenges", `${user.id}|${today}|${phaseToken(db, rows, now)}`, [userTag(user.id), ...classTagsOfUser(db, user.id)], () => rows.map((row) => studentViewOf(db, catalog, row, user.id, now)), { max: KID_MAX });
  // „übt gerade“ ändert sich ohne neue Runde: außerhalb des Zwischenspeichers, nur das eigene Team, ohne das Kind selbst
  return views.map((view) => {
    const challenge = view.standing.challenge;
    const members = challenge.teams.find((team) => team.id === view.myTeam)?.members;
    if (challenge.state !== "running" || !members) return view;
    try {
      const active = practicingNow(db, challenge.classId, catalog, now, { demo, keep: unitFilter(db, catalog, challenge.classId, topicsOf(challenge.settings)) });
      return { ...view, practicingNow: members.filter((id) => id !== user.id && active.has(id)).length };
    } catch (error) { console.error("[challenges] übt gerade fehlgeschlagen:", error); return view; }
  });
}


/**
 * Kindersicht der Lehrkraft (Stufe 2, nur lesen): Challenges EINER Klasse ohne Daten eines echten Kindes. Kein settle, kein
 * Schreiben (persist = false). Ein neutrales Beispielkind gehört keinem Team an: myTeam null, alle Mitgliederlisten leer,
 * keine Namen, kein persönlicher Zählstand, kein „übt gerade“.
 */
export function classChallengeViews(db: Db, catalog: BlockCatalog, classId: string, now = new Date()): StudentChallengeView[] {
  const today = berlinDay(now);
  /** ohne settle endet eine Challenge nicht von selbst: vorbei nach dem letzten Tag gilt als beendet */
  const endedNow = (row: ChallengeRow) => row.state === "ended" || row.ends_on < today;
  const rows = all<ChallengeRow>(
    db,
    `SELECT ch.* FROM challenges ch
     LEFT JOIN class_challenge_prefs p ON p.class_id = ch.class_id
     WHERE ch.class_id = ? AND COALESCE(p.enabled, 0) = 1
     ORDER BY CASE WHEN ch.state != 'ended' AND ch.ends_on < ? THEN 2 WHEN ch.state = 'running' THEN 0 WHEN ch.state = 'forming' THEN 1 ELSE 2 END, ch.created_at DESC`,
    classId, today,
  ).filter((row) => !endedNow(row) || today <= addDays(row.ends_on, RESULT_DAYS));
  // Wirksame Zeile schon VOR der Berechnung: eine alte forming-Challenge zählt ihre Runden wie eine beendete.
  const effectiveRows = rows.map((row) => (endedNow(row) ? { ...row, state: "ended" as const } : row));
  return cached(db, "challenges", `class|${classId}|${today}|${phaseToken(db, effectiveRows, now)}`, [classTag(classId)], () =>
    effectiveRows.map((effective): StudentChallengeView => studentViewOf(db, catalog, effective, null, now, false)), { max: 200 });
}

export function challengeRoutes({ db, catalog, demo = false }: ChallengeDeps) {
  const app = new Hono<AppEnv>();
  registerCatalog(db, catalog);

  const requireUser = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return user;
  };
  const requireTeacher = (c: Context<AppEnv>): UserRow => {
    const user = requireUser(c);
    if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
    return user;
  };
  const requireStudent = (c: Context<AppEnv>): UserRow => {
    const user = requireUser(c);
    if (user.role !== "student") throw new HttpError(403, "Das ist für Schüler:innen.");
    return user;
  };
  const isMember = (userId: string, classId: string) =>
    !!get(db, "SELECT 1 FROM memberships WHERE class_id = ? AND user_id = ? AND role = 'student'", classId, userId);

  /**
   * Challenge laden und Rechte der Lehrkraft prüfen (view = Einsicht, edit = steuern). reading: reiner Lesezugriff (GET), dann
   * scheitert die Anzeige nicht, wenn das Aufräumen scheitert (settleChallengesForReading); Bearbeiten und Steuern bleiben streng.
   */
  const teacherChallenge = (c: Context<AppEnv>, need: "view" | "edit", reading = false) => {
    const user = requireTeacher(c);
    if (reading) settleChallengesForReading(db, new Date());
    else settleChallenges(db, new Date());
    const row = challengeRow(db, c.req.param("id")!);
    const access = requireClassAccess(db, row.class_id, user, need);
    return { user, row, access };
  };
  const standing = (id: string) => standingOf(db, catalog, challengeRow(db, id), new Date(), true);

  /** Challenge für ein Kind: Mitglied der Klasse, Challenges der Klasse an */
  const studentChallenge = (c: Context<AppEnv>) => {
    const user = requireStudent(c);
    settleChallenges(db, new Date());
    const row = challengeRow(db, c.req.param("id")!);
    if (!isMember(user.id, row.class_id)) throw new HttpError(404, NOT_FOUND);
    if (!prefsOf(db, row.class_id).enabled) throw new HttpError(403, DISABLED);
    return { user, row };
  };

  const studentView = (row: ChallengeRow, userId: string): StudentChallengeView => studentViewOf(db, catalog, row, userId);

  // --- Einstellungen je Klasse -------------------------------------------

  app.get("/classes/:id/challenge-prefs", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id")!;
    requireClassAccess(db, classId, user, "view");
    return c.json(prefsOf(db, classId));
  });

  app.put("/classes/:id/challenge-prefs", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id")!;
    requireClassAccess(db, classId, user, "edit");
    const body = await readJson(c);
    if (typeof body.enabled !== "boolean") throw new HttpError(400, "Challenges an oder aus fehlt.");
    if (body.teamMode !== "balanced" && body.teamMode !== "random" && body.teamMode !== "self") throw new HttpError(400, "Teams: ausgewogen, ganz zufällig oder selbst wählen.");
    run(
      db,
      "INSERT INTO class_challenge_prefs (class_id, enabled, team_mode, balanced) VALUES (?, ?, ?, ?) ON CONFLICT(class_id) DO UPDATE SET enabled = excluded.enabled, team_mode = excluded.team_mode, balanced = excluded.balanced",
      classId, body.enabled ? 1 : 0, body.teamMode === "self" ? "self" : "random", body.teamMode === "balanced" ? 1 : 0,
    );
    return c.json(prefsOf(db, classId));
  });

  // --- Lehrkraft ---------------------------------------------------------

  app.get("/challenges", (c) => {
    const user = requireTeacher(c);
    const now = new Date();
    // ?classId=: nur die Challenges dieser Klasse (Karte „Challenge läuft“ im Überblick der Klasse); Einsicht in die Klasse nötig
    const classId = c.req.query("classId") || null;
    if (classId) requireClassAccess(db, classId, user, "view");
    settleChallengesForReading(db, now);
    const rows = all<ChallengeRow>(
      db,
      `WITH acc AS (${ACCESSIBLE_CLASSES_SQL}) SELECT ch.* FROM challenges ch WHERE ch.class_id IN (SELECT class_id FROM acc)${classId ? " AND ch.class_id = ?" : ""}
       ORDER BY CASE ch.state WHEN 'running' THEN 0 WHEN 'forming' THEN 1 ELSE 2 END, ch.created_at DESC LIMIT 200`,
      user.id, user.id, ...(classId ? [classId] : []),
    );
    // Zwischenspeicher (cache.ts): Stand hängt an den Klassen der Challenges
    return cachedJson(c, db, [...new Set(rows.map((row) => classTag(row.class_id)))], () => rows.map((row) => standingOf(db, catalog, row, now, true)), user.id);
  });

  app.post("/challenges", async (c) => {
    const user = requireTeacher(c);
    const body = await readJson(c) as Partial<Record<keyof NewChallenge, unknown>>;
    if (typeof body.classId !== "string") throw new HttpError(400, "Die Klasse fehlt.");
    const classId = body.classId;
    if (!isInt(body.teamCount, 2, 6)) throw new HttpError(400, "Anzahl der Teams: 2 bis 6.");
    const teamCount = body.teamCount;
    const settings = parseSettings(body.settings, catalog);
    let title = typeof body.title === "string" ? body.title.replace(/\s+/g, " ").trim() : "";
    if (!title) title = "Team-Challenge";
    if (title.length > 80) throw new HttpError(400, "Titel: bitte höchstens 80 Zeichen.");
    const today = berlinDay(new Date());
    if (body.startsOn !== undefined && !isDay(body.startsOn)) throw new HttpError(400, "Beginn: Datum als JJJJ-MM-TT.");
    if (body.endsOn !== undefined && !isDay(body.endsOn)) throw new HttpError(400, "Ende: Datum als JJJJ-MM-TT.");
    const startsOn = (body.startsOn as string | undefined) ?? today;
    const endsOn = (body.endsOn as string | undefined) ?? addDays(startsOn, 6);
    if (endsOn < startsOn) throw new HttpError(400, "Das Ende liegt vor dem Beginn.");
    if (daysBetween(startsOn, endsOn) + 1 > MAX_DAYS) throw new HttpError(400, `Eine Challenge dauert höchstens ${MAX_DAYS} Tage.`);
    Object.assign(settings, togetherSettings((body.settings ?? {}) as Record<string, unknown>, daysBetween(startsOn, endsOn) + 1));
    if (body.teamMode !== undefined && body.teamMode !== "balanced" && body.teamMode !== "random" && body.teamMode !== "self") throw new HttpError(400, "Teams: ausgewogen, ganz zufällig oder selbst wählen.");

    const id = newId();
    transaction(db, () => {
      requireAssignAccess(db, classId, user);
      const prefs = prefsOf(db, classId);
      if (!prefs.enabled) throw new HttpError(403, DISABLED);
      const kidCount = classStudents(db, classId).length;
      if (teamCount * MIN_TEAM_SIZE > kidCount) {
        throw new HttpError(400, `Jedes Team braucht mindestens ${MIN_TEAM_SIZE} Kinder. Die Klasse hat ${kidCount}, das reicht für höchstens ${Math.floor(kidCount / MIN_TEAM_SIZE)} Teams.`);
      }
      const teamMode: TeamMode = (body.teamMode as TeamMode | undefined) ?? prefs.teamMode;
      const now = nowIso();
      run(
        db,
        "INSERT INTO challenges (id, class_id, teacher_id, title, team_mode, settings_json, state, starts_on, ends_on, created_at) VALUES (?, ?, ?, ?, ?, ?, 'forming', ?, ?, ?)",
        id, classId, user.id, title, teamMode === "self" ? "self" : "random", JSON.stringify(teamMode === "balanced" ? { ...settings, balanced: true } : settings), startsOn, endsOn, now,
      );
      const grade = gradeOf(db, classId);
      const names: string[] = [];
      const icons: string[] = [];
      const teamIds: string[] = [];
      for (let i = 0; i < teamCount; i++) {
        const pick = randomTeamName(grade, { names, icons });
        names.push(pick.name);
        icons.push(pick.icon);
        const teamId = newId();
        teamIds.push(teamId);
        run(db, "INSERT INTO challenge_teams (id, challenge_id, name, icon, color, sort) VALUES (?, ?, ?, ?, ?, ?)", teamId, id, pick.name, pick.icon, i % TEAM_COLORS, i);
      }
      if (teamMode !== "self") dealMembers(db, catalog, challengeRow(db, id), teamIds, now);
    });
    return c.json(standing(id));
  });

  app.get("/challenges/:id", (c) => {
    const { row } = teacherChallenge(c, "view", true);
    return cachedJson(c, db, [classTag(row.class_id)], () => standingOf(db, catalog, row, new Date(), true));
  });

  /** Geheime Phase vorzeitig auflösen: der gerade verdeckte Tag ist für die Kinder sofort sichtbar (ohne verdeckten Tag passiert nichts) */
  app.post("/challenges/:id/reveal", (c) => {
    const { row } = teacherChallenge(c, "edit");
    return c.json(revealChallenge(db, catalog, row.id));
  });

  /** Wie viele je Team gerade üben (nur Zahlen, ungepuffert, eigener Abruf: ändert sich ohne neue Runde) */
  app.get("/challenges/:id/practicing", (c) => {
    const { row } = teacherChallenge(c, "view", true);
    if (row.state !== "running") return c.json({});
    const active = practicingNow(db, row.class_id, catalog, new Date(), { demo, keep: unitFilter(db, catalog, row.class_id, topicsOf(toChallenge(db, row).settings)) });
    return c.json(Object.fromEntries(toChallenge(db, row).teams.map((team) => [team.id, team.members.filter((id) => active.has(id)).length])));
  });

  /** Seite der Schüler:in: Zählt Üben für dieses Kind gerade? Laufende Challenges und „Wer übt mehr“, nur der Zustand, keine Mengen */
  app.get("/classes/:id/students/:sid/challenge-status", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id")!;
    const studentId = c.req.param("sid")!;
    requireClassAccess(db, classId, user, "view");
    if (!isMember(studentId, classId)) throw new HttpError(404, "Diese Schüler:in gehört nicht zur Klasse.");
    const now = new Date();
    settleChallengesForReading(db, now);
    settleDuelsForReading(db, catalog, now);
    const rows = prefsOf(db, classId).enabled ? all<ChallengeRow>(db, "SELECT * FROM challenges WHERE class_id = ? AND state = 'running' ORDER BY created_at DESC", classId) : [];
    const challenges = rows.flatMap((row): KidChallengeState[] => {
      const challenge = toChallenge(db, row);
      if (!challenge.teams.some((team) => team.members.includes(studentId))) return [];
      const count = countStatusOf(db, catalog, row, challenge.settings, studentId, "des Klassenjahrgangs");
      return [{ kind: "challenge", id: row.id, title: challenge.title, rule: { fromHour: challenge.settings.fromHour, toHour: challenge.settings.toHour, startsOn: row.starts_on, endsOn: row.ends_on }, dayCapReached: count.dayCapReached, fullBlocks: count.fullBlocks, ...(count.topicText ? { topicText: count.topicText } : {}) }];
    });
    return c.json([...challenges, ...kidDuelStates(db, catalog, classId, studentId, now)]);
  });

  /** Namen für die Meldung, wenn eine feste Angabe geändert werden soll */
  const LOCKED_LABELS: Record<string, string> = {
    classId: "Klasse", startsOn: "Beginn", teamCount: "Zahl der Teams", teamMode: "Teambildung", unit: "Zählart", topic: "Thema", topics: "Thema",
    weightSteps: "Mehr Schritte, mehr Punkte",
    capPerBlock: "Deckel je Übung", capPerKidDay: "Höchstmenge je Kind und Tag", dailyGoal: "Tagesziel je Team",
    secretFromHour: "Beginn der geheimen Phase", secretDays: "Tage der geheimen Phase", revealHour: "Auflösung der geheimen Phase",
    goalCounts: "Ziel zählt mit", teamOfDay: "Team des Tages", mode: "Art der Challenge", togetherSlack: "Spielraum", togetherDays: "Gesamtziel",
  };
  const SECRET_KEYS = ["secretFromHour", "secretDays", "revealHour"];
  /** nur vor dem Start änderbar: geheime Phase und die beiden Wertungsoptionen */
  const FORMING_KEYS = [...SECRET_KEYS, "goalCounts", "teamOfDay"];
  /** „Alle zusammen“: Spielraum und Gesamtziel nur vor dem Start änderbar (die Art selbst nie) */
  const TOGETHER_KEYS = ["togetherSlack", "togetherDays"];

  /**
   * Bearbeiten (auch während die Challenge läuft): Titel, Enddatum (nicht vor heute), Zeitfenster, Tagesziel je Kind. Thema, Zählart
   * und Beginn sind fest. Die Änderung gilt ab heute: vorher werden die abgeschlossenen Tage mit der alten Regel festgeschrieben.
   */
  app.patch("/challenges/:id", async (c) => {
    const { row } = teacherChallenge(c, "edit");
    if (row.state === "ended") throw new HttpError(409, "Diese Challenge ist beendet und lässt sich nicht mehr ändern.");
    const body = await readJson(c);
    const raw = body.settings;
    if (raw !== undefined && (raw === null || typeof raw !== "object" || Array.isArray(raw))) throw new HttpError(400, "Die Einstellungen sind ungültig.");
    const input = (raw ?? {}) as Record<string, unknown>;
    // die geheime Phase, „Ziel zählt mit“ und „Team des Tages“ lassen sich nur vor dem Start ändern (wie Thema und Zählart danach gar nicht mehr)
    const isTogether = settingsOf(row).mode === "together";
    // bei „Alle zusammen“ gibt es keine Wertung, kein Team des Tages und keine geheime Phase (auch nicht vor dem Start)
    if (isTogether && FORMING_KEYS.some((key) => input[key] !== undefined && input[key] !== null && input[key] !== false)) throw new HttpError(400, "Bei „Alle zusammen“ gibt es keine Tagessiege, keine Wertung, kein Team des Tages und keine geheime Phase.");
    const editable = ["fromHour", "toHour", "goalPerKid", ...(row.state === "forming" ? ["capPerKidDay", ...(isTogether ? TOGETHER_KEYS : FORMING_KEYS), "weightSteps"] : [])];
    const locked = [...Object.keys(body).filter((k) => !["title", "endsOn", "settings"].includes(k)), ...Object.keys(input).filter((k) => !editable.includes(k))];
    if (locked.length) throw new HttpError(409, `Das lässt sich nicht ändern: ${[...new Set(locked.map((k) => LOCKED_LABELS[k] ?? k))].join(", ")}. Thema, Zählart und Beginn sind fest, Höchstmenge je Kind, die geheime Phase, „Ziel zählt mit“ und „Team des Tages“ nur vor dem Start änderbar.`);
    const now = new Date();
    const today = berlinDay(now);
    let title = row.title;
    if (body.title !== undefined) {
      title = typeof body.title === "string" ? body.title.replace(/\s+/g, " ").trim() : "";
      if (!title) throw new HttpError(400, "Der Titel fehlt.");
      if (title.length > 80) throw new HttpError(400, "Titel: bitte höchstens 80 Zeichen.");
    }
    let endsOn = row.ends_on;
    if (body.endsOn !== undefined) {
      if (!isDay(body.endsOn)) throw new HttpError(400, "Ende: Datum als JJJJ-MM-TT.");
      if (body.endsOn < today) throw new HttpError(400, "Das Ende darf nicht vor heute liegen.");
      if (body.endsOn < row.starts_on) throw new HttpError(400, "Das Ende liegt vor dem Beginn.");
      if (daysBetween(row.starts_on, body.endsOn) + 1 > MAX_DAYS) throw new HttpError(400, `Eine Challenge dauert höchstens ${MAX_DAYS} Tage.`);
      endsOn = body.endsOn;
    }
    const old = settingsOf(row);
    const next = JSON.parse(row.settings_json) as Record<string, unknown>;
    const fromHour = input.fromHour ?? old.fromHour;
    const toHour = input.toHour ?? old.toHour;
    if (!isInt(fromHour, 0, 23)) throw new HttpError(400, "Zeitfenster: Beginn zwischen 0 und 23 Uhr.");
    if (!isInt(toHour, 1, 24)) throw new HttpError(400, "Zeitfenster: Ende zwischen 1 und 24 Uhr.");
    if (fromHour >= toHour) throw new HttpError(400, "Das Zeitfenster muss mit dem Beginn vor dem Ende liegen.");
    next.fromHour = fromHour;
    next.toHour = toHour;
    // geheime Phase (vor dem Start änderbar, null schaltet sie aus); sie muss auch zum neuen Zeitfenster passen
    const secret = secretSettings({ secretFromHour: old.secretFromHour, secretDays: old.secretDays, revealHour: old.revealHour, ...input }, fromHour, toHour);
    for (const key of SECRET_KEYS) delete next[key];
    Object.assign(next, secret);
    // Wertungsoptionen (nur forming, sonst oben schon gesperrt): Wahrheitswert, false entfernt die Einstellung
    for (const key of ["goalCounts", "teamOfDay"] as const) {
      if (input[key] === undefined) continue;
      delete next[key];
      Object.assign(next, flagSettings({ [key]: input[key] }));
    }
    // „Mehr Schritte, mehr Punkte“ (nur forming, sonst oben schon gesperrt): false entfernt die Einstellung
    if (input.weightSteps !== undefined) {
      delete next.weightSteps;
      Object.assign(next, weightStepsSetting(input.weightSteps, old.unit, false));
    }
    if (input.goalPerKid !== undefined) {
      if (!isInt(input.goalPerKid, 1, 1000)) throw new HttpError(400, "Tagesziel je Kind: 1 bis 1000.");
      next.goalPerKid = input.goalPerKid;
      delete next.dailyGoal;
      // die Höchstmenge folgt dem Ziel, solange sie dem Standard (2 mal Ziel) entsprach
      if (old.dailyGoal === undefined && old.capPerKidDay === old.goalPerKid * 2) next.capPerKidDay = input.goalPerKid * 2;
    }
    // Höchstmenge je Kind und Tag: nur vor dem Start änderbar (sonst oben gesperrt); null = unbegrenzt
    if (input.capPerKidDay !== undefined) {
      if (input.capPerKidDay === null) delete next.capPerKidDay;
      else if (!isInt(input.capPerKidDay, 1, 10_000)) throw new HttpError(400, "Höchstmenge je Kind und Tag: 1 bis 10000.");
      else next.capPerKidDay = input.capPerKidDay;
    }
    if (isTogether) {
      // Spielraum und Gesamtziel (nur forming, sonst oben schon gesperrt); das Gesamtziel passt zum (neuen) Zeitraum
      const dayCount = daysBetween(row.starts_on, endsOn) + 1;
      if (input.togetherSlack !== undefined) {
        if (typeof input.togetherSlack !== "number" || !(TOGETHER_SLACKS as readonly number[]).includes(input.togetherSlack)) throw new HttpError(400, "Ausgleich: 0 Prozent („Kein Ausgleich“) oder 25 Prozent („Ausgleich erlaubt“).");
        next.togetherSlack = input.togetherSlack;
      }
      if (input.togetherDays !== undefined && !isInt(input.togetherDays, 1, dayCount)) throw new HttpError(400, `Gesamtziel: Tagesziel an 1 bis ${dayCount} Tagen.`);
      const needed = (input.togetherDays as number | undefined) ?? (next.togetherDays as number | undefined) ?? defaultTogetherDays(dayCount);
      next.togetherDays = Math.min(needed, dayCount);
    }
    transaction(db, () => {
      standingOf(db, catalog, row, now);   // abgeschlossene Tage mit der alten Regel festschreiben
      run(db, "UPDATE challenges SET title = ?, ends_on = ?, settings_json = ? WHERE id = ? AND state != 'ended'", title, endsOn, JSON.stringify(next), row.id);
    });
    return c.json(standing(row.id));
  });

  app.post("/challenges/:id/shuffle", (c) => {
    const { row } = teacherChallenge(c, "edit");
    if (row.state !== "forming") throw new HttpError(409, "Die Teams lassen sich nur ändern, solange die Challenge noch nicht läuft.");
    transaction(db, () => dealMembers(db, catalog, row, teamRows(db, row.id).map((t) => t.id), nowIso()));
    return c.json(standing(row.id));
  });

  app.put("/challenges/:id/teams", async (c) => {
    const { row } = teacherChallenge(c, "edit");
    if (row.state !== "forming") throw new HttpError(409, "Die Teams lassen sich nur ändern, solange die Challenge noch nicht läuft.");
    const body = await readJson(c);
    if (!Array.isArray(body.teams)) throw new HttpError(400, "Die Teams fehlen.");
    const existing = teamRows(db, row.id);
    if (body.teams.length !== existing.length) throw new HttpError(400, "Die Zahl der Teams lässt sich nicht ändern.");
    const kids = new Set(classStudents(db, row.class_id).map((s) => s.id));
    const seenTeams = new Set<string>();
    const seenKids = new Set<string>();
    const names = new Set<string>();
    const icons = new Set<string>();
    const parsed = (body.teams as unknown[]).map((entry) => {
      if (!entry || typeof entry !== "object") throw new HttpError(400, "Ein Team ist ungültig.");
      const team = entry as Record<string, unknown>;
      if (typeof team.id !== "string" || !existing.some((t) => t.id === team.id) || seenTeams.has(team.id)) throw new HttpError(400, "Ein Team gibt es nicht oder kommt doppelt vor.");
      seenTeams.add(team.id);
      const name = cleanName(team.name);
      const icon = checkIcon(team.icon);
      if (names.has(name.toLowerCase())) throw new HttpError(400, "Jeder Teamname darf nur einmal vorkommen.");
      if (icons.has(icon)) throw new HttpError(400, "Jedes Tier darf nur einmal vorkommen.");
      names.add(name.toLowerCase());
      icons.add(icon);
      if (!Array.isArray(team.members) || !team.members.every((m) => typeof m === "string")) throw new HttpError(400, "Die Mitglieder eines Teams sind ungültig.");
      for (const kid of team.members as string[]) {
        if (!kids.has(kid)) throw new HttpError(400, "Ein Kind gehört nicht zur Klasse.");
        if (seenKids.has(kid)) throw new HttpError(400, "Ein Kind kann nur in einem Team sein.");
        seenKids.add(kid);
      }
      return { id: team.id, name, icon, members: team.members as string[] };
    });
    transaction(db, () => {
      const before = new Map(all<MemberRow>(db, "SELECT * FROM challenge_members WHERE challenge_id = ?", row.id).map((m) => [m.student_id, m]));
      const now = nowIso();
      run(db, "DELETE FROM challenge_members WHERE challenge_id = ?", row.id);
      for (const team of parsed) {
        run(db, "UPDATE challenge_teams SET name = ?, icon = ? WHERE id = ?", team.name, team.icon, team.id);
        for (const kid of team.members) {
          const old = before.get(kid);
          run(db, "INSERT INTO challenge_members (challenge_id, team_id, student_id, joined_at) VALUES (?, ?, ?, ?)", row.id, team.id, kid, old && old.team_id === team.id ? old.joined_at : now);
        }
      }
    });
    return c.json(standing(row.id));
  });

  app.post("/challenges/:id/start", (c) => {
    const { row } = teacherChallenge(c, "edit");
    if (row.state === "running") throw new HttpError(409, "Die Challenge läuft schon.");
    if (row.state === "ended") throw new HttpError(409, "Diese Challenge ist schon beendet.");
    transaction(db, () => {
      const current = challengeRow(db, row.id);
      if (current.state !== "forming") throw new HttpError(409, "Die Challenge läuft schon.");
      const now = nowIso();
      const teams = teamRows(db, row.id);
      const sizes = new Map(teams.map((t) => [t.id, 0]));
      for (const m of memberRows(db, current)) sizes.set(m.team_id, (sizes.get(m.team_id) ?? 0) + 1);
      // Kinder ohne Team kommen der Reihe nach auf das jeweils kleinste Team (bei Gleichstand zufällig)
      const assigned = new Set(memberRows(db, current).map((m) => m.student_id));
      for (const kid of shuffled(classStudents(db, row.class_id).map((s) => s.id).filter((id) => !assigned.has(id)))) {
        const least = Math.min(...sizes.values());
        const pick = shuffled([...sizes].filter(([, n]) => n === least))[0]![0];
        run(db, "INSERT OR REPLACE INTO challenge_members (challenge_id, team_id, student_id, joined_at) VALUES (?, ?, ?, ?)", row.id, pick, kid, now);
        sizes.set(pick, least + 1);
      }
      // Jedes Team braucht mindestens MIN_TEAM_SIZE Kinder (Teams und Klasse stehen jetzt fest)
      if (sizes.size && Math.min(...sizes.values()) < MIN_TEAM_SIZE) {
        throw new HttpError(409, `Jedes Team braucht mindestens ${MIN_TEAM_SIZE} Kinder. Verteile die Kinder neu oder mische die Teams.`);
      }
      // Ab jetzt zählen die Punkte: Runden vor dem Start zählen nicht
      run(db, "UPDATE challenge_members SET joined_at = ? WHERE challenge_id = ?", now, row.id);
      run(db, "UPDATE challenges SET state = 'running' WHERE id = ? AND state = 'forming'", row.id);
    });
    return c.json(standing(row.id));
  });

  app.post("/challenges/:id/end", (c) => {
    const { row } = teacherChallenge(c, "edit");
    if (row.state !== "ended") {
      // vorzeitig beendet: der Zeitraum endet heute (mindestens am ersten Tag)
      const endsOn = [row.ends_on, [berlinDay(new Date()), row.starts_on].sort().pop()!].sort()[0]!;
      run(db, "UPDATE challenges SET state = 'ended', ended_at = ?, ends_on = ? WHERE id = ? AND state != 'ended'", nowIso(), endsOn, row.id);
    }
    return c.json(standing(row.id));
  });

  app.delete("/challenges/:id", (c) => {
    const { user, row, access } = teacherChallenge(c, "view");
    if (!mayChangeOwn(access.access, row.teacher_id, user.id)) throw new HttpError(403, "Diese Challenge hat eine andere Lehrkraft angelegt.");
    run(db, "DELETE FROM challenges WHERE id = ?", row.id);
    run(db, "DELETE FROM meta WHERE key LIKE ?", `challenge_reveal:${row.id}:%`);
    return c.json({ ok: true });
  });

  // --- Kind ----------------------------------------------------------------

  app.get("/my-challenges", (c) => c.json(studentChallenges(db, catalog, requireStudent(c), demo)));

  /** Player und Übungslisten: zählen diese Übungen gerade für eine Challenge oder „Wer übt mehr“? Lehrkräfte bekommen eine leere Liste */
  // ohne Anmeldung ebenfalls leer statt 401: Startbildschirm und Listen fragen auch auf öffentlichen Seiten, ein 401 würde dort abmelden
  app.get("/my-count", (c) => {
    const user = c.get("user");
    const blockIds = [...new Set((c.req.query("blocks") ?? "").split(",").map((id) => id.trim()).filter(Boolean))].slice(0, 60);
    if (!user || user.role !== "student" || !blockIds.length) return c.json([]);
    return c.json(kidBlockCounts(db, catalog, user, blockIds));
  });

  app.post("/challenges/:id/join", async (c) => {
    const { user, row } = studentChallenge(c);
    const body = await readJson(c);
    if (row.team_mode !== "self") throw new HttpError(409, "In dieser Challenge teilt die Lehrkraft die Teams ein.");
    if (row.state === "ended") throw new HttpError(409, "Diese Challenge ist schon beendet.");
    if (typeof body.teamId !== "string" || !get(db, "SELECT 1 FROM challenge_teams WHERE id = ? AND challenge_id = ?", body.teamId, row.id)) throw new HttpError(404, "Dieses Team gibt es nicht.");
    const teamId = body.teamId;
    transaction(db, () => {
      const old = get<MemberRow>(db, "SELECT * FROM challenge_members WHERE challenge_id = ? AND student_id = ?", row.id, user.id);
      if (old?.team_id === teamId) return;
      // Läuft die Challenge, wählt nur ein Kind, das neu dazugekommen ist und noch kein Team hat (Wechseln gibt es nur vor dem Start)
      if (row.state === "running" && memberRows(db, row).some((m) => m.student_id === user.id)) throw new HttpError(409, "Die Challenge läuft schon, das Team lässt sich nicht mehr wechseln.");
      // Teams bleiben ausgewogen: höchstens aufgerundet Kinder geteilt durch Teams
      const teamTotal = teamRows(db, row.id).length;
      const cap = Math.ceil(classStudents(db, row.class_id).length / Math.max(1, teamTotal));
      const inTeam = memberRows(db, row).filter((m) => m.team_id === teamId).length;
      if (inTeam >= cap) throw new HttpError(409, `Dieses Team ist voll (höchstens ${cap} Kinder). Wähle ein anderes.`);
      // Läuft die Challenge schon, zählen die Punkte ab dem Beginn dieses Tages
      run(db, "INSERT OR REPLACE INTO challenge_members (challenge_id, team_id, student_id, joined_at) VALUES (?, ?, ?, ?)", row.id, teamId, user.id, row.state === "running" ? berlinDayStart(berlinDay(new Date())) : nowIso());
    });
    return c.json(studentView(challengeRow(db, row.id), user.id));
  });

  app.post("/challenges/:id/teams/:teamId/reroll", (c) => {
    const { user, row } = studentChallenge(c);
    if (row.state !== "forming") throw new HttpError(409, "Den Namen kannst du nur würfeln, solange die Challenge noch nicht läuft.");
    const teamId = c.req.param("teamId")!;
    const own = get(db, "SELECT 1 FROM challenge_members WHERE challenge_id = ? AND team_id = ? AND student_id = ?", row.id, teamId, user.id);
    if (!own) throw new HttpError(403, "Du kannst nur den Namen deines eigenen Teams würfeln.");
    const pick = randomTeamName(gradeOf(db, row.class_id), takenOf(db, row.id, teamId));
    run(db, "UPDATE challenge_teams SET name = ?, icon = ? WHERE id = ? AND challenge_id = ?", pick.name, pick.icon, teamId, row.id);
    return c.json(studentView(challengeRow(db, row.id), user.id));
  });

  // --- Beide ---------------------------------------------------------------

  /** Vorschlag zum Würfeln (ohne etwas zu speichern) */
  app.get("/team-name", (c) => {
    requireUser(c);
    const raw = Number(c.req.query("grade"));
    const grade = Number.isInteger(raw) && raw >= 1 && raw <= 13 ? raw : DEFAULT_GRADE;
    return c.json(randomTeamName(grade, { names: [], icons: [] }));
  });

  return app;
}
