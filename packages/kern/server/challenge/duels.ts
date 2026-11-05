// Klasse gegen Klasse (intern „duel“): Eine Lehrkraft lädt 1 bis 3 andere Klassen zu einem Wettbewerb ein; Klassen anderer
// Lehrkräfte müssen zustimmen. „practice“ = wer übt mehr (Punkte der Team-Challenges je Kind), „mastery“ = wer ist zuerst sicher
// (Anteil sicherer Übungen eines Themas, Mittel über die Kinder). Sichtbar sind nur Klassenwerte, nie Kinder.
// Ablauf und Regeln: packages/kern/docs/CHALLENGES.md, Typen und Endpunkte: src/shared/duel-types.ts. Punkte und „sicher“ bestimmt das Fach
// der App (subject.ts, Weiche @app/server/challenge.app.ts).

import { Hono, type Context } from "hono";
import { DEFAULT_CHALLENGE_SETTINGS, type ScoreUnit } from "../../src/shared/challenge-types.ts";
import type {
  Duel, DuelClass, DuelClassOption, DuelKind, DuelSettings, DuelStanding, DuelState, StudentDuelView,
} from "../../src/shared/duel-types.ts";
import { shortNames } from "../../src/shared/names.ts";
import { HttpError, readJson } from "../errors.ts";
import { berlinDay } from "../weekgoal.ts";
import { cached, cachedJson, classTag, KID_MAX, userTag } from "../cache.ts";
import { all, get, newId, nowIso, run, transaction, type ClassRow, type Db, type UserRow } from "@app/server/db.ts";
import { ACCESSIBLE_CLASSES_SQL, canEditAccess, classAccess, effectiveGrade, requireAssignAccess, requireClassAccess } from "@app/server/access.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import type { AppEnv } from "@app/server/api.ts";
import { challengeSubject } from "@app/server/challenge.app.ts";
import { collectRounds, countPoints, noMastery } from "./subject.ts";
import { itemsOfTopics, resolveTopics, sureOfTopics, topicsLabel, topicsOf, withTopicFields } from "./topics.ts";

const NOT_FOUND = "Dieses Duell gibt es nicht (mehr).";
const MAX_DAYS = 60;
const DAY = 24 * 60 * 60 * 1000;
/** So viele Tage nach dem Ende sehen die Kinder das Ergebnis noch */
const RESULT_DAYS = 7;
const DEFAULT_GOAL_PERCENT = 80;

interface DuelRow {
  id: string;
  kind: DuelKind;
  title: string;
  settings_json: string;
  state: DuelState;
  starts_on: string;
  ends_on: string;
  created_by: string | null;
  created_at: string;
  ended_at: string | null;
  winner_json: string | null;
}
interface DuelClassRow {
  duel_id: string; class_id: string; invited_at: string; accepted_at: string | null; accepted_by: string | null; declined_at: string | null;
  /** beim Start festgehaltene Kinder der Klasse (JSON-Liste); fehlt bei Duellen aus der Zeit davor */
  kids_json?: string | null;
  /** nur „zuerst sicher“: beim Start je Kind die schon sicheren Übungen des Themas (JSON {Kind: [Übungen]}) */
  baseline_json?: string | null;
}

const addDays = (day: string, n: number) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && addDays(v, 0) === v;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to + "T12:00:00Z") - Date.parse(from + "T12:00:00Z")) / DAY);
const isInt = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
const oneDecimal = (n: number) => Math.round(n * 10) / 10;
/** „Klasse 7c“ → „7c“ */
const displayName = (name: string) => name.replace(/^Klasse\s+/i, "").trim() || name;

const settingsOf = (row: DuelRow): DuelSettings => {
  const s = JSON.parse(row.settings_json) as DuelSettings;
  return { ...s, ...(s.practice ? { practice: withTopicFields(s.practice) } : {}), ...(s.mastery ? { mastery: withTopicFields(s.mastery) } : {}) };
};
const classRows = (db: Db, duelId: string) => all<DuelClassRow>(db, "SELECT * FROM duel_classes WHERE duel_id = ? ORDER BY invited_at, rowid", duelId);
const kidIds = (db: Db, classId: string) => all<{ user_id: string }>(db, "SELECT user_id FROM memberships WHERE class_id = ? AND role = 'student'", classId).map((r) => r.user_id);

/**
 * Kinder, die für eine Klasse zählen: die beim Start festgehaltene Liste (der Nenner bleibt fest, Neuzugänge zählen nicht, wer
 * die Klasse verlässt, behält seine Punkte). Duelle aus der Zeit vor dem Einfrieren nehmen die aktuelle Klasse.
 */
const frozenKids = (db: Db, dc: DuelClassRow): string[] => {
  if (dc.kids_json) { try { const list = JSON.parse(dc.kids_json); if (Array.isArray(list)) return list as string[]; } catch { /* fällt zurück */ } }
  return kidIds(db, dc.class_id);
};
const baselineOf = (dc: DuelClassRow): Record<string, string[]> => {
  if (!dc.baseline_json) return {};
  try { return JSON.parse(dc.baseline_json) as Record<string, string[]>; } catch { return {}; }
};

const duelRow = (db: Db, id: string): DuelRow => {
  const row = get<DuelRow>(db, "SELECT * FROM duels WHERE id = ?", id);
  if (!row) throw new HttpError(404, NOT_FOUND);
  return row;
};

/** Klassen, die im Duell mitzählen (abgelehnte nicht; bei einem abgelehnten Duell alle) */
const activeClasses = (db: Db, row: DuelRow) => classRows(db, row.id).filter((c) => row.state === "declined" || c.declined_at === null);

/** Startzeitpunkt = Zeitpunkt der letzten Zustimmung, sobald alle zugestimmt haben (sonst null) */
function startedAt(db: Db, row: DuelRow): string | null {
  if (row.state !== "running" && row.state !== "ended") return null;
  const accepted = activeClasses(db, row).map((c) => c.accepted_at);
  if (!accepted.length || accepted.some((a) => a === null)) return null;
  return (accepted as string[]).sort().pop()!;
}

function toDuel(db: Db, row: DuelRow): Duel {
  const classes: DuelClass[] = activeClasses(db, row).map((dc) => {
    const cls = get<ClassRow & { owner_name: string | null }>(db, "SELECT c.*, u.name AS owner_name FROM classes c LEFT JOIN users u ON u.id = c.owner_id WHERE c.id = ?", dc.class_id);
    const ownerId = cls?.owner_id ?? "";
    const teacher = cls?.owner_name ? (shortNames([{ id: ownerId, name: cls.owner_name }]).get(ownerId) ?? cls.owner_name) : "";
    return {
      classId: dc.class_id, name: displayName(cls?.name ?? "?"), teacher, acceptedAt: dc.accepted_at,
      kids: frozenKids(db, dc).length,
    };
  });
  return {
    id: row.id, kind: row.kind, title: row.title, settings: settingsOf(row), state: row.state, startsOn: row.starts_on, endsOn: row.ends_on,
    createdBy: row.created_by ?? "", classes, createdAt: row.created_at,
  };
}

// ---------------------------------------------------------------------------
// Stand

function practiceStanding(db: Db, catalog: BlockCatalog, row: DuelRow, now: Date): Pick<DuelStanding, "values" | "days" | "winner"> {
  const classes = activeClasses(db, row);
  const values: Record<string, number> = Object.fromEntries(classes.map((c) => [c.class_id, 0]));
  const start = startedAt(db, row);
  const practice = settingsOf(row).practice;
  const rule = { ...DEFAULT_CHALLENGE_SETTINGS, ...(practice ?? {}), startsOn: row.starts_on, endsOn: row.ends_on };
  const keys = practice && topicsOf(practice).length ? new Set(itemsOfTopics(catalog, topicsOf(practice))) : null;
  const keep = keys ? (key: string) => keys.has(key) : undefined;
  const today = berlinDay(now);
  const dayList: string[] = [];
  for (let d = row.starts_on; d <= row.ends_on && d <= today && dayList.length <= MAX_DAYS; d = addDays(d, 1)) dayList.push(d);
  const days = dayList.map((date) => ({ date, values: Object.fromEntries(classes.map((c) => [c.class_id, 0])) as Record<string, number> }));
  if (start) {
    const lower = [start, `${addDays(row.starts_on, -1)}T00:00:00.000Z`].sort().pop()!;
    const upper = `${addDays(row.ends_on, 2)}T00:00:00.000Z`;
    for (const dc of classes) {
      const kidList = frozenKids(db, dc);
      const kids = kidList.length;
      const rounds = collectRounds(challengeSubject.pointSources, db, kidList, lower, upper);
      const counted = countPoints(rounds, { ...rule, ...(keep ? { keep } : {}) });
      const per = (limit: string | null) => (kids ? oneDecimal(counted.filter((p) => limit === null || p.day <= limit).reduce((sum, p) => sum + p.points, 0) / kids) : 0);
      values[dc.class_id] = per(null);
      // Verlauf: Wert der Klasse bis einschließlich dieses Tages
      for (const day of days) day.values[dc.class_id] = per(day.date);
    }
  }
  // Sieger nach dem Ende: der festgehaltene (siehe finishDuel), sonst der höchste Wert (bei Gleichstand keiner)
  let winner: DuelStanding["winner"] = null;
  if (row.state === "ended") winner = row.winner_json !== null ? (JSON.parse(row.winner_json) as DuelStanding["winner"]) : practiceWinner(values);
  return { values, days, winner };
}

/** Sieger bei „Wer übt mehr“: höchster Wert über 0, bei Gleichstand keiner */
function practiceWinner(values: Record<string, number>): DuelStanding["winner"] {
  const ranked = Object.entries(values).sort((a, b) => b[1] - a[1]);
  return ranked.length && ranked[0]![1] > 0 && ranked[0]![1] > (ranked[1]?.[1] ?? -1) ? { classId: ranked[0]![0], at: null } : null;
}

/**
 * Prozent sicher je Klasse, nur Zuwachs seit dem Start: Je Kind zählen die Übungen des Themas, die beim Start noch nicht sicher
 * waren (Stand beim Start festgehalten, baseline_json). Der Wert eines Kindes ist der Anteil dieser Übungen, die inzwischen
 * sicher sind („sicher“ nach der Regel des Fachs, Lernstand). Kinder, bei denen beim Start schon alles sicher war, haben nichts
 * mehr zu gewinnen und zählen nicht mit. Der Wert der Klasse ist der Mittelwert über die übrigen Kinder (Liste fest seit dem Start).
 * Ältere Duelle ohne festgehaltenen Stand werten wie bisher alle Übungen.
 */
function masteryValues(db: Db, catalog: BlockCatalog, row: DuelRow, now: Date): Record<string, number> {
  const classes = activeClasses(db, row);
  const mastery = settingsOf(row).mastery;
  const subject = challengeSubject.mastery;
  const values: Record<string, number> = {};
  for (const dc of classes) {
    const kids = frozenKids(db, dc);
    if (!mastery || !subject || !kids.length || row.state === "invited" || row.state === "declined") { values[dc.class_id] = 0; continue; }
    const topics = topicsOf(mastery);
    const items = itemsOfTopics(catalog, topics);
    if (!items.length) { values[dc.class_id] = 0; continue; }
    const sure = sureOfTopics(db, catalog, topics, kids, now);
    const base = baselineOf(dc);
    const shares: number[] = [];
    for (const id of kids) {
      const had = new Set(base[id] ?? []);
      const open = items.filter((item) => !had.has(item));
      if (!open.length) continue;
      shares.push(open.filter((item) => sure.get(id)?.has(item)).length / open.length);
    }
    values[dc.class_id] = shares.length ? Math.round((100 * shares.reduce((a, b) => a + b, 0)) / shares.length) : 0;
  }
  return values;
}

/** Zeitpunkt der letzten Runde (Punktequellen) der Kinder einer Klasse seit dem Start in den Übungen des Themas; null = keine */
function lastTopicRound(db: Db, catalog: BlockCatalog, row: DuelRow, dc: DuelClassRow): string | null {
  const mastery = settingsOf(row).mastery;
  const start = startedAt(db, row);
  if (!mastery || !start) return null;
  const keys = new Set(itemsOfTopics(catalog, topicsOf(mastery)));
  const rounds = collectRounds(challengeSubject.pointSources, db, frozenKids(db, dc), start, "9999-12-31T00:00:00.000Z").filter((r) => r.units.some((u) => keys.has(u.key)));
  return rounds.length ? rounds[rounds.length - 1]!.at : null;
}

/**
 * mastery: Sieger = erste Klasse, die das Ziel erreicht. Der Zeitpunkt ist der Zeitpunkt der Runde, mit der die Klasse es erreicht
 * hat, wenn `at` bekannt ist (die Route zum Speichern einer Runde ruft `duelsAfterRound` mit deren Zeitpunkt auf). Wird der
 * Gewinn erst beim Abruf bemerkt (z. B. durch gelöste Kurs-Level), gilt ersatzweise die letzte Runde der Klasse im Thema.
 * Bei mehreren Klassen entscheidet der frühere Zeitpunkt, nicht der höhere Wert. Der Sieger wird gespeichert (duels.winner_json).
 */
function crown(db: Db, catalog: BlockCatalog, row: DuelRow, values: Record<string, number>, now: Date, at?: string): DuelStanding["winner"] {
  if (row.winner_json) return JSON.parse(row.winner_json) as NonNullable<DuelStanding["winner"]>;
  const goal = settingsOf(row).mastery?.goalPercent ?? DEFAULT_GOAL_PERCENT;
  if (row.state !== "running") return null;
  const dcs = activeClasses(db, row);
  const reached = Object.entries(values)
    .filter(([, v]) => v >= goal)
    .map(([classId, v]) => ({ classId, v, at: at ?? lastTopicRound(db, catalog, row, dcs.find((c) => c.class_id === classId)!) ?? now.toISOString() }))
    .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : b.v - a.v));
  if (!reached.length) return null;
  const winner = { classId: reached[0]!.classId, at: reached[0]!.at };
  run(db, "UPDATE duels SET winner_json = ? WHERE id = ? AND winner_json IS NULL", JSON.stringify(winner), row.id);
  const stored = get<{ winner_json: string }>(db, "SELECT winner_json FROM duels WHERE id = ?", row.id)!.winner_json;
  return JSON.parse(stored);
}

function standingOf(db: Db, catalog: BlockCatalog, row: DuelRow, now: Date): DuelStanding {
  const duel = toDuel(db, row);
  if (row.kind === "practice") return { duel, ...practiceStanding(db, catalog, row, now) };
  const values = masteryValues(db, catalog, row, now);
  const stored = row.winner_json ? (JSON.parse(row.winner_json) as NonNullable<DuelStanding["winner"]>) : null;
  return { duel, values, winner: stored ?? crown(db, catalog, row, values, now) };
}

/**
 * Duell beenden und den Sieger festschreiben (beide Arten): danach ändert keine Neuberechnung den Sieger mehr.
 * practice: höchster Wert (bei Gleichstand keiner, dann steht "null" in winner_json); mastery: der gespeicherte bzw. jetzt erreichte.
 */
function finishDuel(db: Db, catalog: BlockCatalog, row: DuelRow, now: Date): void {
  if (row.state === "running" || row.state === "invited") {
    if (row.kind === "mastery" && row.state === "running") crown(db, catalog, row, masteryValues(db, catalog, row, now), now);
    else if (row.kind === "practice" && row.state === "running" && row.winner_json === null) {
      // Werte so rechnen, als wäre das Duell schon beendet, und den Sieger festhalten
      const values = practiceStanding(db, catalog, { ...row, state: "running" }, now).values;
      run(db, "UPDATE duels SET winner_json = ? WHERE id = ? AND winner_json IS NULL", JSON.stringify(practiceWinner(values)), row.id);
    }
  }
  run(db, "UPDATE duels SET state = 'ended', ended_at = ? WHERE id = ? AND state IN ('invited', 'running')", now.toISOString(), row.id);
}

/** Duelle nach dem letzten Tag beenden (lazy); der Sieger wird dabei festgeschrieben */
export function settleDuels(db: Db, catalog: BlockCatalog, now: Date): void {
  const today = berlinDay(now);
  const due = all<DuelRow>(db, "SELECT * FROM duels WHERE state IN ('invited', 'running') AND ends_on < ?", today);
  for (const row of due) finishDuel(db, catalog, row, now);
}

/**
 * Nach dem Speichern einer Runde (POST /api/results): laufende „zuerst sicher“-Duelle der Klassen des Kindes prüfen. Hat eine
 * Klasse das Ziel erreicht, steht der Sieger mit dem Zeitpunkt dieser Runde fest.
 */
export function duelsAfterRound(db: Db, catalog: BlockCatalog, userId: string, at: string): void {
  const rows = all<DuelRow>(
    db,
    `SELECT DISTINCT d.* FROM duels d JOIN duel_classes dc ON dc.duel_id = d.id JOIN memberships m ON m.class_id = dc.class_id AND m.user_id = ?
      WHERE d.kind = 'mastery' AND d.state = 'running' AND d.winner_json IS NULL AND dc.declined_at IS NULL`,
    userId,
  );
  for (const row of rows) {
    const now = new Date();
    crown(db, catalog, row, masteryValues(db, catalog, row, now), now, at);
  }
}

// Kinder einfrieren und Stand festhalten, wenn das Duell läuft (alle Klassen haben zugestimmt)
function freezeDuel(db: Db, catalog: BlockCatalog, row: DuelRow, now: Date): void {
  const subject = challengeSubject.mastery;
  const mastery = settingsOf(row).mastery;
  for (const dc of classRows(db, row.id).filter((c) => c.declined_at === null)) {
    const kids = kidIds(db, dc.class_id);
    let baseline: string | null = null;
    if (mastery && subject) {
      const sure = sureOfTopics(db, catalog, topicsOf(mastery), kids, now);
      baseline = JSON.stringify(Object.fromEntries(kids.map((id) => [id, [...(sure.get(id) ?? [])]])));
    }
    run(db, "UPDATE duel_classes SET kids_json = ?, baseline_json = ? WHERE duel_id = ? AND class_id = ?", JSON.stringify(kids), baseline, row.id, dc.class_id);
  }
}

// ---------------------------------------------------------------------------
// Eingaben

function parseSettings(catalog: BlockCatalog, kind: DuelKind, raw: unknown): DuelSettings {
  if (raw !== undefined && raw !== null && (typeof raw !== "object" || Array.isArray(raw))) throw new HttpError(400, "Die Einstellungen sind ungültig.");
  const input = (raw ?? {}) as DuelSettings;
  if (kind === "practice") {
    const p = (input.practice ?? {}) as Partial<NonNullable<DuelSettings["practice"]>>;
    const practice: NonNullable<DuelSettings["practice"]> = { fromHour: DEFAULT_CHALLENGE_SETTINGS.fromHour, toHour: DEFAULT_CHALLENGE_SETTINGS.toHour, capPerBlock: DEFAULT_CHALLENGE_SETTINGS.capPerBlock };
    if (p.unit !== undefined) { if (p.unit !== "points" && p.unit !== "tasks") throw new HttpError(400, "Zählart: Punkte oder Aufgaben."); practice.unit = p.unit as ScoreUnit; }
    const topics = resolveTopics(catalog, p);
    if (topics.length) practice.topics = topics;
    if (p.fromHour !== undefined) { if (!isInt(p.fromHour, 0, 23)) throw new HttpError(400, "Zeitfenster: Beginn zwischen 0 und 23 Uhr."); practice.fromHour = p.fromHour; }
    if (p.toHour !== undefined) { if (!isInt(p.toHour, 1, 24)) throw new HttpError(400, "Zeitfenster: Ende zwischen 1 und 24 Uhr."); practice.toHour = p.toHour; }
    if (p.capPerBlock !== undefined) { if (!isInt(p.capPerBlock, 1, 100)) throw new HttpError(400, "Deckel je Übung: 1 bis 100 Aufgaben."); practice.capPerBlock = p.capPerBlock; }
    if (practice.fromHour >= practice.toHour) throw new HttpError(400, "Das Zeitfenster muss mit dem Beginn vor dem Ende liegen.");
    return { practice };
  }
  const subject = challengeSubject.mastery;
  if (!subject) noMastery();
  const m = input.mastery as Partial<NonNullable<DuelSettings["mastery"]>> | undefined;
  const topics = resolveTopics(catalog, m ?? {});
  if (!topics.length) subject!.resolveTopic(catalog, {}); // wirft „Das Thema fehlt“
  const goalPercent = m?.goalPercent ?? DEFAULT_GOAL_PERCENT;
  if (!isInt(goalPercent, 1, 100)) throw new HttpError(400, "Ziel: 1 bis 100 Prozent.");
  return { mastery: { topic: topics[0]!, topics, goalPercent } };
}

// ---------------------------------------------------------------------------

/** demo: Demo-Klassen einladbar (nur im Demo-Modus; sonst bleiben Demo-Klassen außen vor) */
interface DuelDeps { db: Db; catalog: BlockCatalog; demo?: boolean }

/**
 * Duelle eines Kindes (GET /my-duels und Startseite, GET /home-cards): laufende und bis 7 Tage nach Ende. Aus dem Zwischenspeicher
 * (cache.ts); der Stand hängt an den Runden aller beteiligten Klassen.
 */
export function studentDuels(db: Db, catalog: BlockCatalog, user: UserRow): StudentDuelView[] {
  const now = new Date();
  settleDuels(db, catalog, now);
  const today = berlinDay(now);
  const mine = all<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ? AND role = 'student'", user.id).map((r) => r.class_id);
  if (!mine.length) return [];
  const marks = mine.map(() => "?").join(", ");
  const rows = all<DuelRow & { class_id: string }>(
    db,
    `SELECT d.*, dc.class_id FROM duels d JOIN duel_classes dc ON dc.duel_id = d.id
      WHERE dc.class_id IN (${marks}) AND dc.declined_at IS NULL AND d.state IN ('running', 'ended')
      ORDER BY CASE d.state WHEN 'running' THEN 0 ELSE 1 END, d.created_at DESC`,
    ...mine,
  ).filter((row) => (row.state === "running" || today <= addDays(row.ends_on, RESULT_DAYS)) && (row.state === "running" || startedAt(db, row) !== null));
  const seen = new Set<string>();
  const unique = rows.filter((row) => (seen.has(row.id) ? false : (seen.add(row.id), true)));
  const duelClasses = unique.length ? all<{ class_id: string }>(db, `SELECT DISTINCT class_id FROM duel_classes WHERE duel_id IN (${unique.map(() => "?").join(",")})`, ...unique.map((row) => row.id)).map((r) => classTag(r.class_id)) : [];
  return cached(db, "duels", `${user.id}|${today}`, [userTag(user.id), ...mine.map(classTag), ...duelClasses], () => unique.map((row): StudentDuelView => ({ standing: standingOf(db, catalog, row, now), myClassId: row.class_id })), { max: KID_MAX });
}

export function duelRoutes({ db, catalog, demo = false }: DuelDeps) {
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

  /** darf die Lehrkraft das Duell sehen? Ersteller:in oder Zugriff auf eine beteiligte Klasse; Abgelehntes nur die Ersteller:in */
  const mayView = (user: UserRow, row: DuelRow) => {
    if (row.created_by === user.id) return true;
    if (row.state === "declined") return false;
    return classRows(db, row.id).some((dc) => dc.declined_at === null && classAccess(db, dc.class_id, user).access !== "none");
  };
  const teacherDuel = (c: Context<AppEnv>) => {
    const user = requireTeacher(c);
    settleDuels(db, catalog, new Date());
    const row = duelRow(db, c.req.param("id")!);
    if (!mayView(user, row)) throw new HttpError(404, NOT_FOUND);
    return { user, row };
  };
  const standing = (id: string) => standingOf(db, catalog, duelRow(db, id), new Date());
  const creatorOnly = (user: UserRow, row: DuelRow) => {
    if (row.created_by !== user.id) throw new HttpError(403, "Das darf nur die Lehrkraft, die das Duell angelegt hat.");
  };

  /** Alle zugestimmt (nicht abgelehnte) → läuft; weniger als zwei Klassen übrig → abgelehnt */
  const advance = (id: string) => {
    const row = duelRow(db, id);
    if (row.state !== "invited") return;
    const rest = classRows(db, id).filter((c) => c.declined_at === null);
    if (rest.length < 2) run(db, "UPDATE duels SET state = 'declined' WHERE id = ? AND state = 'invited'", id);
    else if (rest.every((c) => c.accepted_at !== null)) {
      run(db, "UPDATE duels SET state = 'running' WHERE id = ? AND state = 'invited'", id);
      // Start: Kinderliste je Klasse und (bei „zuerst sicher“) den Stand der Themen-Übungen je Kind festhalten
      freezeDuel(db, catalog, duelRow(db, id), new Date());
    }
  };

  /** Tags für den Zwischenspeicher: alle Klassen, die an den Duellen beteiligt sind (der Stand hängt an den Runden beider Seiten) */
  const duelTags = (duelIds: readonly string[]) => {
    if (!duelIds.length) return [];
    return all<{ class_id: string }>(db, `SELECT DISTINCT class_id FROM duel_classes WHERE duel_id IN (${duelIds.map(() => "?").join(",")})`, ...duelIds).map((r) => classTag(r.class_id));
  };

  // --- Lehrkraft ---------------------------------------------------------

  app.get("/duels/classes", (c) => {
    const user = requireTeacher(c);
    const rows = all<ClassRow & { owner_name: string }>(
      db,
      "SELECT c.*, u.name AS owner_name FROM classes c JOIN users u ON u.id = c.owner_id WHERE c.owner_id IS NOT NULL AND (c.source != 'demo' OR ?)",
      demo ? 1 : 0,
    );
    const options: DuelClassOption[] = rows.map((row) => ({
      classId: row.id, name: displayName(row.name), grade: effectiveGrade(row),
      teacher: shortNames([{ id: row.owner_id!, name: row.owner_name }]).get(row.owner_id!) ?? row.owner_name,
      own: canEditAccess(classAccess(db, row.id, user).access),
    }));
    options.sort((a, b) => (a.grade ?? 99) - (b.grade ?? 99) || a.name.localeCompare(b.name, "de", { numeric: true }));
    return c.json(options);
  });

  app.get("/duels", (c) => {
    const user = requireTeacher(c);
    const now = new Date();
    settleDuels(db, catalog, now);
    const rows = all<DuelRow>(
      db,
      `WITH acc AS (${ACCESSIBLE_CLASSES_SQL})
       SELECT d.* FROM duels d WHERE d.created_by = ?
          OR (d.state != 'declined' AND EXISTS (SELECT 1 FROM duel_classes dc WHERE dc.duel_id = d.id AND dc.declined_at IS NULL AND dc.class_id IN (SELECT class_id FROM acc)))
       ORDER BY d.created_at DESC LIMIT 200`,
      user.id, user.id, user.id,
    );
    // offene Einladungen an eine Klasse, die die Lehrkraft entscheiden darf, zuerst; dann laufende, wartende, beendete
    const pending = (row: DuelRow) => row.state === "invited" && classRows(db, row.id).some((dc) => dc.accepted_at === null && dc.declined_at === null && canEditAccess(classAccess(db, dc.class_id, user).access));
    const rank = (row: DuelRow) => (pending(row) ? 0 : row.state === "running" ? 1 : row.state === "invited" ? 2 : row.state === "ended" ? 3 : 4);
    rows.sort((a, b) => rank(a) - rank(b));
    return cachedJson(c, db, [userTag(user.id), ...duelTags(rows.map((row) => row.id))], () => rows.map((row) => standingOf(db, catalog, row, now)), user.id);
  });

  app.post("/duels", async (c) => {
    const user = requireTeacher(c);
    const body = await readJson(c);
    if (body.kind !== "practice" && body.kind !== "mastery") throw new HttpError(400, "Die Art fehlt (practice oder mastery).");
    const kind: DuelKind = body.kind;
    if (typeof body.classId !== "string") throw new HttpError(400, "Die eigene Klasse fehlt.");
    const classId = body.classId;
    if (!Array.isArray(body.opponentIds) || body.opponentIds.length < 1 || body.opponentIds.length > 3 || !body.opponentIds.every((id) => typeof id === "string")) {
      throw new HttpError(400, "Lade 1 bis 3 andere Klassen ein.");
    }
    const opponents = body.opponentIds as string[];
    if (new Set(opponents).size !== opponents.length || opponents.includes(classId)) throw new HttpError(400, "Jede Klasse kann nur einmal dabei sein.");
    const settings = parseSettings(catalog, kind, body.settings);
    let title = typeof body.title === "string" ? body.title.replace(/\s+/g, " ").trim() : "";
    if (!title) title = kind === "practice" ? "Wer übt mehr?" : `Wer ist zuerst sicher? ${topicsLabel(settings.mastery!.topics!)}`.slice(0, 120);
    if (title.length > 120) throw new HttpError(400, "Titel: bitte höchstens 120 Zeichen.");
    const today = berlinDay(new Date());
    if (body.startsOn !== undefined && !isDay(body.startsOn)) throw new HttpError(400, "Beginn: Datum als JJJJ-MM-TT.");
    if (body.endsOn !== undefined && !isDay(body.endsOn)) throw new HttpError(400, "Ende: Datum als JJJJ-MM-TT.");
    const startsOn = (body.startsOn as string | undefined) ?? today;
    const endsOn = (body.endsOn as string | undefined) ?? addDays(startsOn, 6);
    if (endsOn < startsOn) throw new HttpError(400, "Das Ende liegt vor dem Beginn.");
    if (daysBetween(startsOn, endsOn) + 1 > MAX_DAYS) throw new HttpError(400, `Ein Duell dauert höchstens ${MAX_DAYS} Tage.`);

    const id = newId();
    transaction(db, () => {
      requireAssignAccess(db, classId, user);
      // „Wer ist zuerst sicher“: das Thema muss zum Jahrgang jeder beteiligten Klasse passen (Klassen ohne bekannten Jahrgang zählen nicht mit)
      const fits = challengeSubject.mastery?.fitsGrade;
      if (kind === "mastery" && fits) {
        for (const id of [classId, ...opponents]) {
          const cls = get<ClassRow>(db, "SELECT * FROM classes WHERE id = ?", id);
          const grade = cls ? effectiveGrade(cls) : null;
          if (grade !== null && !settings.mastery!.topics!.every((t) => fits(t, grade))) {
            throw new HttpError(400, "Dieses Thema passt nicht zum Jahrgang aller Klassen. Bei verschiedenen Jahrgängen geht nur „Wer übt mehr“.");
          }
        }
      }
      const now = nowIso();
      run(
        db,
        "INSERT INTO duels (id, kind, title, settings_json, state, starts_on, ends_on, created_by, created_at) VALUES (?, ?, ?, ?, 'invited', ?, ?, ?, ?)",
        id, kind, title, JSON.stringify(settings), startsOn, endsOn, user.id, now,
      );
      run(db, "INSERT INTO duel_classes (duel_id, class_id, invited_at, accepted_at, accepted_by) VALUES (?, ?, ?, ?, ?)", id, classId, now, now, user.id);
      for (const opponent of opponents) {
        const info = classAccess(db, opponent, user);
        if (!info.exists) throw new HttpError(404, "Eine der Klassen gibt es nicht.");
        const mine = canEditAccess(info.access);
        if (!mine && info.ownerId === null) throw new HttpError(400, "Diese Klasse hat noch keine Lehrkraft, die zustimmen könnte.");
        run(db, "INSERT INTO duel_classes (duel_id, class_id, invited_at, accepted_at, accepted_by) VALUES (?, ?, ?, ?, ?)", id, opponent, now, mine ? now : null, mine ? user.id : null);
      }
      advance(id);
    });
    return c.json(standing(id));
  });

  app.get("/duels/:id", (c) => {
    const { user, row } = teacherDuel(c);
    return cachedJson(c, db, duelTags([row.id]), () => standingOf(db, catalog, row, new Date()), user.id);
  });

  /** Entscheidung einer Klasse: Lehrkraft mit edit-Recht an dieser Klasse, Einladung noch offen */
  const decide = async (c: Context<AppEnv>, accept: boolean) => {
    const { user, row } = teacherDuel(c);
    const body = await readJson(c);
    if (typeof body.classId !== "string") throw new HttpError(400, "Die Klasse fehlt.");
    const dc = classRows(db, row.id).find((x) => x.class_id === body.classId);
    if (!dc || dc.declined_at !== null) throw new HttpError(404, "Diese Klasse ist bei dem Duell nicht eingeladen.");
    requireClassAccess(db, dc.class_id, user, "edit");
    if (row.state !== "invited" || dc.accepted_at !== null) throw new HttpError(409, "Darüber ist schon entschieden.");
    transaction(db, () => {
      if (accept) run(db, "UPDATE duel_classes SET accepted_at = ?, accepted_by = ? WHERE duel_id = ? AND class_id = ? AND accepted_at IS NULL", nowIso(), user.id, row.id, dc.class_id);
      else run(db, "UPDATE duel_classes SET declined_at = ? WHERE duel_id = ? AND class_id = ? AND declined_at IS NULL", nowIso(), row.id, dc.class_id);
      advance(row.id);
    });
    return c.json(standing(row.id));
  };
  app.post("/duels/:id/accept", (c) => decide(c, true));
  app.post("/duels/:id/decline", (c) => decide(c, false));

  app.post("/duels/:id/end", (c) => {
    const { user, row } = teacherDuel(c);
    creatorOnly(user, row);
    if (row.state === "declined") throw new HttpError(409, "Dieses Duell wurde abgelehnt.");
    if (row.state !== "ended") {
      finishDuel(db, catalog, row, new Date());
    }
    return c.json(standing(row.id));
  });

  app.delete("/duels/:id", (c) => {
    const { user, row } = teacherDuel(c);
    creatorOnly(user, row);
    run(db, "DELETE FROM duels WHERE id = ?", row.id);
    return c.json({ ok: true });
  });

  // --- Kind ----------------------------------------------------------------

  app.get("/my-duels", (c) => c.json(studentDuels(db, catalog, requireStudent(c))));

  return app;
}
