// Challenges (Teams in der Klasse): Lehrkraft legt eine Challenge an, die Klasse wird in Teams geteilt (zufällig oder die Kinder
// wählen), richtig gelöste Aufgaben zählen für das Team, jeden Tag gewinnt das Team, das das Tagesziel zuerst erreicht.
// Gespeichert wird nur, wer in welchem Team ist; Punkte und Tagessiege werden beim Abruf aus results berechnet.
// Nie Einzelpunkte je Kind – auch nicht für Lehrkräfte. Ablauf und Regeln: packages/kern/docs/CHALLENGES.md, Typen und Endpunkte:
// src/shared/challenge-types.ts. Was zählt, bestimmt das Fach der App (subject.ts, Weiche @app/server/challenge.app.ts).

import crypto from "node:crypto";
import { Hono, type Context } from "hono";
import {
  DEFAULT_CHALLENGE_SETTINGS, DEFAULT_CLASS_CHALLENGE_PREFS, DEFAULT_GOAL_PER_KID, MIN_TEAM_SIZE, teamGoal,
  type Challenge, type ChallengeDay, type ChallengeSettings, type ChallengeStanding, type ChallengeState, type ChallengeTeam,
  type ClassChallengePrefs, type NewChallenge, type ScoreTopic, type ScoreUnit, type StudentChallengeView, type TeamMode,
} from "../../src/shared/challenge-types.ts";
import { randomTeamName, TEAM_ANIMALS } from "../../src/shared/teamNames.ts";
import { shortNames } from "../../src/shared/names.ts";
import { HttpError, readJson } from "../errors.ts";
import { berlinDay } from "../weekgoal.ts";
import { cached, cachedJson, classTag, classTagsOfUser, KID_MAX, userTag } from "../cache.ts";
import { all, get, newId, nowIso, run, transaction, type ClassRow, type Db, type UserRow } from "@app/server/db.ts";
import { ACCESSIBLE_CLASSES_SQL, effectiveGrade, mayChangeOwn, requireAssignAccess, requireClassAccess } from "@app/server/access.ts";
import type { AppEnv } from "@app/server/api.ts";
import { challengeSubject } from "@app/server/challenge.app.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { collectRounds, countPoints, round1 } from "./subject.ts";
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
}
interface TeamRow { id: string; challenge_id: string; name: string; icon: string; color: number; sort: number }
interface MemberRow { challenge_id: string; team_id: string; student_id: string; joined_at: string }
interface PrefsRow { class_id: string; enabled: number; team_mode: "random" | "self"; balanced?: number | null }

const addDays = (day: string, n: number) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && addDays(v, 0) === v;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to + "T12:00:00Z") - Date.parse(from + "T12:00:00Z")) / DAY);
const isInt = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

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

/** Mitglieder nur, solange das Kind noch in der Klasse ist */
const memberRows = (db: Db, row: ChallengeRow) =>
  all<MemberRow>(
    db,
    `SELECT cm.* FROM challenge_members cm JOIN memberships m ON m.class_id = ? AND m.user_id = cm.student_id AND m.role = 'student'
     WHERE cm.challenge_id = ? ORDER BY cm.joined_at, cm.student_id`,
    row.class_id, row.id,
  );

/** Alle Mitglieder, auch Kinder, die die Klasse inzwischen verlassen haben: ihre Punkte bleiben dem Team, sie zählen für die Teamgröße */
const allMemberRows = (db: Db, row: ChallengeRow) =>
  all<MemberRow>(db, "SELECT * FROM challenge_members WHERE challenge_id = ? ORDER BY joined_at, student_id", row.id);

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

/** Challenges, deren letzter Tag vorbei ist, gelten als beendet. Idempotent; wird beim Lesen und Schreiben aufgerufen. */
export function settleChallenges(db: Db, now: Date): void {
  run(db, "UPDATE challenges SET state = 'ended', ended_at = ? WHERE state != 'ended' AND ends_on < ?", now.toISOString(), berlinDay(now));
  // Neu in die Klasse gekommene Kinder einer laufenden Challenge kommen ins kleinste Team (ab jetzt zählen ihre Punkte)
  const late = all<{ challenge_id: string; student_id: string }>(
    db,
    `SELECT ch.id AS challenge_id, m.user_id AS student_id FROM challenges ch
       JOIN memberships m ON m.class_id = ch.class_id AND m.role = 'student'
       LEFT JOIN challenge_members cm ON cm.challenge_id = ch.id AND cm.student_id = m.user_id
      WHERE ch.state = 'running' AND cm.student_id IS NULL`,
  );
  if (!late.length) return;
  transaction(db, () => {
    for (const { challenge_id, student_id } of late) {
      const smallest = get<{ id: string }>(
        db,
        `SELECT t.id FROM challenge_teams t LEFT JOIN challenge_members cm ON cm.team_id = t.id
          WHERE t.challenge_id = ? GROUP BY t.id ORDER BY COUNT(cm.student_id), t.sort LIMIT 1`,
        challenge_id,
      );
      if (smallest) run(db, "INSERT OR IGNORE INTO challenge_members (challenge_id, team_id, student_id, joined_at) VALUES (?, ?, ?, ?)", challenge_id, smallest.id, student_id, now.toISOString());
    }
  });
}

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
 * und nur für Kinder, die beim Speichern der Runde schon im Team waren (joined_at).
 */
function gainsOf(db: Db, catalog: BlockCatalog, row: ChallengeRow, settings: ChallengeSettings): Gain[] {
  const lower = `${addDays(row.starts_on, -1)}T00:00:00.000Z`;
  const upper = `${addDays(row.ends_on, 2)}T00:00:00.000Z`;
  const members = new Map(allMemberRows(db, row).map((m) => [m.student_id, m]));
  const rounds = collectRounds(challengeSubject.pointSources, db, [...members.keys()], lower, upper)
    .filter((r) => { const m = members.get(r.userId); return !!m && r.at >= m.joined_at; })
    .map((r) => ({ ...r, team: members.get(r.userId)!.team_id }));
  const keep = unitFilter(db, catalog, row.class_id, topicsOf(settings));
  return countPoints(rounds, { startsOn: row.starts_on, endsOn: row.ends_on, ...settings, ...(keep ? { keep } : {}) }).map((p) => ({ team: p.round.team, day: p.day, at: p.round.at, points: p.points }));
}

function standingOf(db: Db, catalog: BlockCatalog, row: ChallengeRow, now: Date): ChallengeStanding {
  const challenge = toChallenge(db, row);
  const settings = challenge.settings;
  const todayDate = berlinDay(now);
  const teamIds = challenge.teams.map((t) => t.id);
  const sizes = new Map<string, number>(teamIds.map((id) => [id, 0]));
  for (const m of allMemberRows(db, row)) sizes.set(m.team_id, (sizes.get(m.team_id) ?? 0) + 1);
  const goals: Record<string, number> = Object.fromEntries(teamIds.map((id) => [id, teamGoal(settings, sizes.get(id) ?? 0)]));
  const gains = row.state === "forming" ? [] : gainsOf(db, catalog, row, settings);
  const rangeDays: string[] = [];
  for (let d = row.starts_on; d <= row.ends_on && rangeDays.length <= MAX_DAYS; d = addDays(d, 1)) rangeDays.push(d);

  const dayOf = (date: string): ChallengeDay => {
    const points: Record<string, number> = Object.fromEntries(teamIds.map((id) => [id, 0]));
    let winner: string | null = null;
    let wonAt: string | null = null;
    // nach Zeitstempel: das Team, das sein Tagesziel zuerst erreicht, gewinnt (gleicher Zeitstempel: Reihenfolge der Teams)
    const events = gains.filter((g) => g.day === date).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : teamIds.indexOf(a.team) - teamIds.indexOf(b.team)));
    for (const event of events) {
      points[event.team] = (points[event.team] ?? 0) + event.points;
      if (winner === null && points[event.team]! >= goals[event.team]!) { winner = event.team; wonAt = event.at; }
    }
    for (const id of teamIds) points[id] = round1(points[id]!);
    return { date, points, winner, wonAt };
  };

  const past = rangeDays.filter((d) => d < todayDate).map(dayOf);
  const today = dayOf(todayDate);
  const wins: Record<string, number> = Object.fromEntries(teamIds.map((id) => [id, 0]));
  const total: Record<string, number> = Object.fromEntries(teamIds.map((id) => [id, 0]));
  for (const day of [...past, ...(rangeDays.includes(todayDate) ? [today] : [])]) {
    if (day.winner) wins[day.winner] = (wins[day.winner] ?? 0) + 1;
    for (const id of teamIds) total[id] = round1((total[id] ?? 0) + (day.points[id] ?? 0));
  }
  return { challenge, today, days: past, wins, total, goals };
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
  for (const p of countPoints(rounds, { startsOn: from, endsOn: today, fromHour: 0, toHour: 24, capPerBlock: settings.capPerBlock, unit: settings.unit, ...(settings.capPerKidDay !== undefined ? { capPerKidDay: settings.capPerKidDay } : {}), ...(keep ? { keep } : {}) })) {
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
  if (input.capPerKidDay !== undefined) { if (!isInt(input.capPerKidDay, 1, 10_000)) throw new HttpError(400, "Höchstmenge je Kind und Tag: 1 bis 10000."); settings.capPerKidDay = input.capPerKidDay; }
  else if (settings.dailyGoal === undefined) settings.capPerKidDay = settings.goalPerKid * 2;
  if (input.fromHour !== undefined) { if (!isInt(input.fromHour, 0, 23)) throw new HttpError(400, "Zeitfenster: Beginn zwischen 0 und 23 Uhr."); settings.fromHour = input.fromHour; }
  if (input.toHour !== undefined) { if (!isInt(input.toHour, 1, 24)) throw new HttpError(400, "Zeitfenster: Ende zwischen 1 und 24 Uhr."); settings.toHour = input.toHour; }
  if (input.capPerBlock !== undefined) { if (!isInt(input.capPerBlock, 1, 100)) throw new HttpError(400, "Deckel je Übung: 1 bis 100 Aufgaben."); settings.capPerBlock = input.capPerBlock; }
  if (settings.fromHour >= settings.toHour) throw new HttpError(400, "Das Zeitfenster muss mit dem Beginn vor dem Ende liegen.");
  const topics = resolveTopics(catalog, input as { topic?: unknown; topics?: unknown });
  if (topics.length) settings.topics = topics;
  return settings;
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

interface ChallengeDeps { db: Db; catalog: BlockCatalog }

/**
 * Ansicht für ein Kind: Mitglieder und Namen nur beim eigenen Team (andere Teams: Name, Bild, Farbe, Größe, Punkte), Punkte als
 * ganze Zahlen, kein wonAt. So lässt sich aus der Antwort kein Einzelbeitrag und keine Zugehörigkeit zu anderen Teams ablesen.
 */
function studentViewOf(db: Db, catalog: BlockCatalog, row: ChallengeRow, userId: string): StudentChallengeView {
  const result = standingOf(db, catalog, row, new Date());
  const myTeam = result.challenge.teams.find((t) => t.members.includes(userId))?.id ?? null;
  const whole = (map: Record<string, number>) => Object.fromEntries(Object.entries(map).map(([id, n]) => [id, Math.round(n)]));
  const day = (d: ChallengeStanding["today"]) => ({ ...d, points: whole(d.points), wonAt: null });
  const own = result.challenge.teams.find((t) => t.id === myTeam)?.members ?? [];
  const kids = classStudents(db, row.class_id).filter((k) => own.includes(k.id));
  const short = shortNames(kids);
  const standing: ChallengeStanding = {
    ...result,
    challenge: { ...result.challenge, teams: result.challenge.teams.map((t) => (t.id === myTeam ? t : { ...t, members: [] })) },
    today: day(result.today), days: result.days.map(day), total: whole(result.total), goals: whole(result.goals),
  };
  return { standing, myTeam, names: Object.fromEntries(kids.map((k) => [k.id, short.get(k.id) ?? k.name])) };
}

/**
 * Challenges eines Kindes (GET /my-challenges und Startseite, GET /home-cards): laufende, sich bildende und bis 7 Tage nach dem
 * Ende. Aus dem Zwischenspeicher (cache.ts): hängt an den Runden der Klassen des Kindes und an seinen eigenen Wahlen.
 */
export function studentChallenges(db: Db, catalog: BlockCatalog, user: UserRow): StudentChallengeView[] {
  const now = new Date();
  settleChallenges(db, now);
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
  return cached(db, "challenges", `${user.id}|${today}`, [userTag(user.id), ...classTagsOfUser(db, user.id)], () => rows.map((row) => studentViewOf(db, catalog, row, user.id)), { max: KID_MAX });
}

export function challengeRoutes({ db, catalog }: ChallengeDeps) {
  const app = new Hono<AppEnv>();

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

  /** Challenge laden und Rechte der Lehrkraft prüfen (view = Einsicht, edit = steuern) */
  const teacherChallenge = (c: Context<AppEnv>, need: "view" | "edit") => {
    const user = requireTeacher(c);
    settleChallenges(db, new Date());
    const row = challengeRow(db, c.req.param("id")!);
    const access = requireClassAccess(db, row.class_id, user, need);
    return { user, row, access };
  };
  const standing = (id: string) => standingOf(db, catalog, challengeRow(db, id), new Date());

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
    settleChallenges(db, now);
    const rows = all<ChallengeRow>(
      db,
      `WITH acc AS (${ACCESSIBLE_CLASSES_SQL}) SELECT ch.* FROM challenges ch WHERE ch.class_id IN (SELECT class_id FROM acc)
       ORDER BY CASE ch.state WHEN 'running' THEN 0 WHEN 'forming' THEN 1 ELSE 2 END, ch.created_at DESC LIMIT 200`,
      user.id, user.id,
    );
    // Zwischenspeicher (cache.ts): Stand hängt an den Klassen der Challenges
    return cachedJson(c, db, [...new Set(rows.map((row) => classTag(row.class_id)))], () => rows.map((row) => standingOf(db, catalog, row, now)), user.id);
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
    const { row } = teacherChallenge(c, "view");
    return cachedJson(c, db, [classTag(row.class_id)], () => standingOf(db, catalog, row, new Date()));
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
    return c.json({ ok: true });
  });

  // --- Kind ----------------------------------------------------------------

  app.get("/my-challenges", (c) => c.json(studentChallenges(db, catalog, requireStudent(c))));

  app.post("/challenges/:id/join", async (c) => {
    const { user, row } = studentChallenge(c);
    const body = await readJson(c);
    if (row.team_mode !== "self") throw new HttpError(409, "In dieser Challenge teilt die Lehrkraft die Teams ein.");
    if (row.state !== "forming") throw new HttpError(409, "Die Teams lassen sich nur wählen, solange die Challenge noch nicht läuft.");
    if (typeof body.teamId !== "string" || !get(db, "SELECT 1 FROM challenge_teams WHERE id = ? AND challenge_id = ?", body.teamId, row.id)) throw new HttpError(404, "Dieses Team gibt es nicht.");
    const teamId = body.teamId;
    transaction(db, () => {
      const old = get<MemberRow>(db, "SELECT * FROM challenge_members WHERE challenge_id = ? AND student_id = ?", row.id, user.id);
      if (old?.team_id === teamId) return;
      // Teams bleiben ausgewogen: höchstens aufgerundet Kinder geteilt durch Teams
      const teamTotal = teamRows(db, row.id).length;
      const cap = Math.ceil(classStudents(db, row.class_id).length / Math.max(1, teamTotal));
      const inTeam = memberRows(db, row).filter((m) => m.team_id === teamId).length;
      if (inTeam >= cap) throw new HttpError(409, `Dieses Team ist voll (höchstens ${cap} Kinder). Wähle ein anderes.`);
      run(db, "INSERT OR REPLACE INTO challenge_members (challenge_id, team_id, student_id, joined_at) VALUES (?, ?, ?, ?)", row.id, teamId, user.id, nowIso());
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
