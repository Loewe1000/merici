// Schulüberblick für Admins (GET /api/admin/schule): Zahlen der ganzen Schule, nie Namen von Kindern. Lehrkraftnamen
// stehen nur in der Klassentabelle. Alles aus den gespeicherten Runden (server/lernstand.ts, höchstens ein Jahr zurück) –
// dieselben Regeln wie in den Klassenansichten: „neu sicher“ = Lernstand-Regel (kidBlockStatus, wie praiseOf), Hausaufgaben
// pünktlich = unitState/homeworkSummary. Tage sind Kalendertage der Serverzeitzone (dayOf, addDays), keine 24-Stunden-Schritte.
// Ansicht (welche Abschnitte ausgeblendet sind): je Admin in app_settings, Schlüssel „admin-school-hidden:<Nutzer>“.

import { Hono, type Context } from "hono";
import { SCHOOL_SECTIONS, type ClassYearStats, type SchoolClassRow, type SchoolOverview, type SchoolPractice, type SchoolSection, type SchoolTricky, type SchoolView, type SchoolWeekBar } from "../src/shared/admin-school.ts";
import type { PracticeSheet } from "@app/src/shared/api-types.ts";
import { homeworkTally } from "@app/src/shared/lernstand.ts";
import { ferienAt, isSchoolDay } from "@schule/kern/src/shared/schoolcalendar.ts";
import type { AppEnv } from "@app/server/api.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import type { Config } from "@app/server/config.ts";
import { cachedSummary, localDate } from "./dashboard.ts";
import { all, get, run, type Db } from "@app/server/db.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { addDays, classCtx, homeworkEntries, kidBlockStatus, mondayOf, schoolYearStart, startIso, type Ctx } from "@app/server/lernstand.ts";
import { isAdmin } from "@app/server/sessions.ts";
import { activitySolvedSince } from "@schule/kern/server/activities.ts";

/** „Vielleicht hakelig“: so viele Aufgaben und so viele Kinder mindestens im Schuljahr */
const TRICKY_MIN_TASKS = 50;
const TRICKY_MIN_KIDS = 5;
/** Klasse „ruhig“ ab so vielen Kalendertagen ohne Runde */
const QUIET_DAYS = 14;

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86_400_000);

function requireSchoolAdmin(c: Context<AppEnv>, config: Config) {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "teacher" || !isAdmin(user, config)) throw new HttpError(403, "Den Schulüberblick gibt es nur für Admins.");
  return user;
}

const viewKey = (userId: string) => `admin-school-hidden:${userId}`;

export function schoolView(db: Db, userId: string): SchoolView {
  const raw = get<{ value: string }>(db, "SELECT value FROM app_settings WHERE key = ?", viewKey(userId))?.value;
  let list: unknown = [];
  try { list = raw ? JSON.parse(raw) : []; } catch { /* alles sichtbar */ }
  const hidden = Array.isArray(list) ? SCHOOL_SECTIONS.filter((s) => (list as unknown[]).includes(s)) : [];
  return { hidden };
}

/**
 * Klassenübersicht „Seit Schuljahresbeginn“: Aufgaben gerechnet, Übungen sicher geworden (Kind × Übung heute sicher,
 * am 1.8. noch nicht – Lernstand-Regel), Hausaufgaben pünktlich (unitState) – dieselben Regeln wie im Schulüberblick
 */
export function classYearStats(ctx: Ctx, now = new Date()): ClassYearStats {
  const today = localDate(now);
  const yearFrom = schoolYearStart(today);
  const range = { from: yearFrom, to: today, preset: "jahr" as const };
  let tasks = 0, sure = 0, due = 0, onTime = 0;
  for (const kid of ctx.students) {
    const data = ctx.data.get(kid.id);
    for (const round of data?.rounds ?? []) if (round.day >= yearFrom) tasks += round.tasks;
    for (const blockId of data?.items.keys() ?? []) {
      if (kidBlockStatus(ctx, kid.id, blockId, null) === "sicher" && kidBlockStatus(ctx, kid.id, blockId, null, startIso(yearFrom)) !== "sicher") sure++;
    }
    const tally = homeworkTally(homeworkEntries(ctx, kid.id, range), today);
    due += tally.due;
    onTime += tally.onTime;
  }
  return { from: yearFrom, tasks, sure, homework: { due, onTime } };
}

const pair = () => ({ now: 0, before: 0 });

export function buildSchoolOverview(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], now = new Date()): SchoolOverview {
  const today = localDate(now);
  const weekFrom = mondayOf(today);
  const lastWeekFrom = addDays(weekFrom, -7);
  const yearFrom = schoolYearStart(today);
  const range = { from: yearFrom, to: today, preset: "jahr" as const };

  const classes = all<{ id: string; name: string; teacher: string | null }>(
    db, "SELECT c.id, c.name, u.name AS teacher FROM classes c LEFT JOIN users u ON u.id = c.owner_id",
  ).sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true, sensitivity: "base" }));

  const tasks = pair(), rounds = pair(), activeKids = pair(), newSure = pair();
  const kidsWeek = { now: new Set<string>(), before: new Set<string>() };
  const yearKids = new Set<string>();
  let yearTasks = 0, yearRounds = 0;
  const times = { morning: 0, afternoon: 0, evening: 0, free: 0 };
  const byWeek = new Map<string, { tasks: number; kids: Set<string> }>();
  const byBlock = new Map<string, { tasks: number; first: number; kids: Set<string> }>();
  const loggedIn = new Set<string>();
  const seen = new Set<string>();
  let homeworkDue = 0, homeworkOnTime = 0;
  const rows: SchoolClassRow[] = [];

  for (const cls of classes) {
    const ctx: Ctx = classCtx(db, catalog, builtinSheets, cls.id, now);
    if (!ctx.students.length) continue;

    // Klassenzeile
    let active = 0, weekTasks = 0, last: string | null = null;
    for (const kid of ctx.students) {
      const list = ctx.data.get(kid.id)?.rounds ?? [];
      const mine = list.filter((r) => r.day >= weekFrom && r.day <= today);
      if (mine.length) active++;
      weekTasks += mine.reduce((n, r) => n + r.tasks, 0);
      const day = list.at(-1)?.day ?? null;
      if (day && (!last || day > last)) last = day;
    }
    const gap = last ? daysBetween(last, today) : null;
    rows.push({
      classId: cls.id, name: cls.name, teacher: cls.teacher, students: ctx.students.length, active,
      tasksPerKid: Math.round((weekTasks / ctx.students.length) * 10) / 10,
      openHomework: ctx.units.filter((u) => u.due !== null && u.due >= today).length,
      lastActive: last, quietDays: gap !== null && gap >= QUIET_DAYS ? gap : null,
    });

    // Hausaufgaben (Kind × Klasse; Hausaufgaben gehören zur Klasse): pünktlich nach unitState
    for (const kid of ctx.students) {
      const tally = homeworkTally(homeworkEntries(ctx, kid.id, range), today);
      homeworkDue += tally.due;
      homeworkOnTime += tally.onTime;
    }

    // Schule: jedes Kind nur einmal, auch wenn es in mehreren Klassen ist
    for (const kid of ctx.students) {
      if (seen.has(kid.id)) continue;
      seen.add(kid.id);
      if (kid.hasLoggedIn) loggedIn.add(kid.id);
      const kidData = ctx.data.get(kid.id);
      for (const round of kidData?.rounds ?? []) {
        if (round.day < yearFrom) continue;
        yearKids.add(kid.id);
        yearTasks += round.tasks;
        yearRounds++;
        const monday = mondayOf(round.day);
        const week = byWeek.get(monday) ?? { tasks: 0, kids: new Set<string>() };
        week.tasks += round.tasks;
        week.kids.add(kid.id);
        byWeek.set(monday, week);
        if (monday === weekFrom) { tasks.now += round.tasks; rounds.now++; kidsWeek.now.add(kid.id); }
        else if (monday === lastWeekFrom) { tasks.before += round.tasks; rounds.before++; kidsWeek.before.add(kid.id); }
        // Tageszeit: Schultage nach Uhrzeit, alles andere (Wochenende, Ferien, Feiertage) für sich
        const hour = new Date(round.at).getHours();
        if (!isSchoolDay(round.day)) times.free += round.tasks;
        else if (hour >= 7 && hour < 14) times.morning += round.tasks;
        else if (hour >= 14 && hour < 18) times.afternoon += round.tasks;
        else times.evening += round.tasks;
        for (const [blockId, levels] of round.per) {
          const entry = byBlock.get(blockId) ?? { tasks: 0, first: 0, kids: new Set<string>() };
          for (const t of levels.values()) { entry.tasks += t.tasks; entry.first += t.first; }
          entry.kids.add(kid.id);
          byBlock.set(blockId, entry);
        }
      }
      // neu sicher: wie praiseOf („sicher“ heute bzw. am Ende der Woche, am Anfang noch nicht)
      for (const blockId of kidData?.items.keys() ?? []) {
        if (!catalog.get(blockId)) continue;
        const thisStart = startIso(weekFrom), lastStart = startIso(lastWeekFrom);
        const sureBeforeThis = kidBlockStatus(ctx, kid.id, blockId, null, thisStart) === "sicher";
        if (kidBlockStatus(ctx, kid.id, blockId, null) === "sicher" && !sureBeforeThis) newSure.now++;
        if (sureBeforeThis && kidBlockStatus(ctx, kid.id, blockId, null, lastStart) !== "sicher") newSure.before++;
      }
    }
  }
  activeKids.now = kidsWeek.now.size;
  activeKids.before = kidsWeek.before.size;

  // Lehrkräfte: Hausaufgabe gestellt, Lob geschickt oder angemeldet
  const teachers = all<{ id: string; has_logged_in: number; last_login_at: string | null }>(db, "SELECT id, has_logged_in, last_login_at FROM users WHERE role = 'teacher'");
  const teacherIds = new Set(teachers.map((t) => t.id));
  const windowOf = (from: string, to: string) => {
    const a = startIso(from), b = startIso(to);
    const ids = new Set<string>();
    for (const r of all<{ id: string | null }>(db, "SELECT DISTINCT created_by AS id FROM assignments WHERE created_at >= ? AND created_at < ?", a, b)) if (r.id) ids.add(r.id);
    for (const r of all<{ id: string | null }>(db, "SELECT DISTINCT teacher_id AS id FROM praise_cards WHERE created_at >= ? AND created_at < ?", a, b)) if (r.id) ids.add(r.id);
    for (const t of teachers) if (t.last_login_at && t.last_login_at >= a && t.last_login_at < b) ids.add(t.id);
    return [...ids].filter((id) => teacherIds.has(id)).length;
  };
  const activeTeachers = { now: windowOf(weekFrom, addDays(today, 1)), before: windowOf(lastWeekFrom, weekFrom) };

  // Gelöste Einheiten weiterer Aktivitäten (Kurs-Level): je Woche, ohne Namen (null = keine solche Aktivität, dann keine Felder)
  const solvedAt = activitySolvedSince(db, startIso(yearFrom));
  const levelsByWeek = new Map<string, number>();
  const levels = pair();
  for (const at of solvedAt ?? []) {
    const monday = mondayOf(localDate(new Date(at)));
    levelsByWeek.set(monday, (levelsByWeek.get(monday) ?? 0) + 1);
    if (monday === weekFrom) levels.now++;
    else if (monday === lastWeekFrom) levels.before++;
  }
  const yearLevels = solvedAt?.length ?? 0;

  // Verlauf je Woche
  const weeks: SchoolWeekBar[] = [];
  for (let monday = mondayOf(yearFrom); monday <= weekFrom; monday = addDays(monday, 7)) {
    const days = [0, 1, 2, 3, 4].map((i) => addDays(monday, i));
    const free = days.every((d) => !isSchoolDay(d));
    const week = byWeek.get(monday);
    weeks.push({
      from: monday, tasks: week?.tasks ?? 0, kids: week?.kids.size ?? 0, ...(solvedAt ? { levels: levelsByWeek.get(monday) ?? 0 } : {}),
      ferien: free ? days.map((d) => ferienAt(d)?.[2]).find(Boolean) ?? "frei" : null,
      current: monday === weekFrom,
    });
  }

  // Übungen: ohne Werkstatt
  const known = [...byBlock].flatMap(([blockId, e]) => {
    const b = catalog.get(blockId);
    return b && !b.workshop && !b.withdrawn ? [{ blockId, title: b.title, tasks: e.tasks, first: e.first, kids: e.kids.size }] : [];
  });
  const popular: SchoolPractice[] = known.slice().sort((a, b) => b.tasks - a.tasks || a.title.localeCompare(b.title, "de")).slice(0, 10).map(({ blockId, title, tasks: n, kids }) => ({ blockId, title, tasks: n, kids }));
  const tricky: SchoolTricky[] = known
    .filter((e) => e.tasks >= TRICKY_MIN_TASKS && e.kids >= TRICKY_MIN_KIDS)
    .map((e) => ({ blockId: e.blockId, title: e.title, tasks: e.tasks, kids: e.kids, share: Math.round(((e.tasks - e.first) / e.tasks) * 100) }))
    .sort((a, b) => b.share - a.share || b.tasks - a.tasks).slice(0, 5);

  const yearStartIso = startIso(yearFrom);
  const praise = get<{ sent: number; opened: number }>(db, "SELECT COUNT(*) AS sent, COALESCE(SUM(opened_at IS NOT NULL), 0) AS opened FROM praise_cards WHERE created_at >= ?", yearStartIso);

  return {
    today, weekFrom, lastWeekFrom, yearFrom,
    zahlen: { tasks, rounds, activeKids, kidsTotal: Math.max(loggedIn.size, yearKids.size), activeTeachers, teachersTotal: teachers.filter((t) => t.has_logged_in === 1).length, newSure, ...(solvedAt ? { levels } : {}) },
    verlauf: { weeks, times },
    klassen: rows,
    inhalte: { popular, tricky },
    rekorde: {
      tasks: yearTasks, rounds: yearRounds, kids: yearKids.size, ...(solvedAt ? { levels: yearLevels } : {}),
      praiseSent: Number(praise?.sent ?? 0), praiseOpened: Number(praise?.opened ?? 0),
      homeworkDue, homeworkOnTime,
    },
  };
}

/** Nur Admins: /api/admin/schule */
export function adminSchoolRoutes({ db, config, catalog, builtinSheets }: { db: Db; config: Config; catalog: BlockCatalog; builtinSheets: readonly PracticeSheet[] }) {
  const app = new Hono<AppEnv>();
  app.get("/", (c) => {
    requireSchoolAdmin(c, config);
    // 60 s zwischengespeichert: die Zusammenfassung rechnet alle Klassen durch
    return c.json(cachedSummary<SchoolOverview>(db, `schule|${localDate(new Date())}`, () => buildSchoolOverview(db, catalog, builtinSheets)));
  });
  app.get("/ansicht", (c) => c.json(schoolView(db, requireSchoolAdmin(c, config).id)));
  app.put("/ansicht", async (c) => {
    const user = requireSchoolAdmin(c, config);
    const body = await readJson(c);
    const list = body.hidden;
    if (!Array.isArray(list) || !list.every((s) => typeof s === "string" && (SCHOOL_SECTIONS as readonly string[]).includes(s))) throw new HttpError(400, "Ungültiger Wert.");
    const hidden = SCHOOL_SECTIONS.filter((s): s is SchoolSection => list.includes(s));
    run(db, "INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at", viewKey(user.id), JSON.stringify(hidden), user.id, new Date().toISOString());
    return c.json({ hidden } satisfies SchoolView);
  });
  return app;
}
