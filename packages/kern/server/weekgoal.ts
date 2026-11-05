// Wochenziel der Kinder: an N Tagen pro Woche üben (Kl. 5–7: 2, sonst 3; das Kind wählt 2–4 oder schaltet es aus).
// Übungstag = Kalendertag (deutsche Zeit) mit einer Runde aus mindestens 3 Aufgaben, davon mindestens eine selbst gelöst.
// Serie = Wochen in Folge mit erreichtem Ziel – ohne Verlustangst: Ferienwochen zählen nicht, eine verpasste Woche je
// 4 Wochen gilt als Pause, die laufende Woche bricht nie. „Wochen mit Ziel“ insgesamt sinkt nie. Aus results abgeleitet.

import { all, get, nowIso, run, type Db } from "@app/server/db.ts";
import { HttpError } from "./errors.ts";
import { isSchoolDay } from "../src/shared/schoolcalendar.ts";
import type { WeekGoal } from "@app/src/shared/api-types.ts";

const DAY = 86_400_000;
const berlin = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" });
export const berlinDay = (iso: string | Date) => berlin.format(typeof iso === "string" ? new Date(iso) : iso);
const addDays = (day: string, n: number) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const mondayOf = (day: string) => addDays(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7));

/** so viele Wochen zurück wird gerechnet (Serie und „Wochen mit Ziel“) */
const WEEKS_BACK = 52;
/** eine verpasste Woche als Pause je so vielen gezählten Wochen */
const PAUSE_EVERY = 4;

export const isGoal = (n: unknown): n is 0 | 2 | 3 | 4 => n === 0 || n === 2 || n === 3 || n === 4;

/** Vorgabe nach Jahrgang (jüngste Klasse des Kindes) */
function defaultGoal(db: Db, userId: string): 2 | 3 {
  const row = get<{ g: number | null }>(db, `SELECT MIN(COALESCE(c.grade_override, c.grade)) AS g FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id = ? AND m.role = 'student'`, userId);
  return row?.g && row.g <= 7 ? 2 : 3;
}

export function goalOf(db: Db, userId: string): { goal: 0 | 2 | 3 | 4; chosen: boolean } {
  const row = get<{ week_goal: number | null }>(db, "SELECT week_goal FROM user_prefs WHERE user_id = ?", userId);
  if (row && isGoal(row.week_goal)) return { goal: row.week_goal, chosen: true };
  return { goal: defaultGoal(db, userId), chosen: false };
}

export function setGoal(db: Db, userId: string, goal: unknown) {
  if (goal !== null && !isGoal(goal)) throw new HttpError(400, "Wochenziel: 2, 3, 4 Tage oder 0 (aus).");
  run(db, "INSERT INTO user_prefs (user_id, week_goal, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET week_goal = excluded.week_goal, updated_at = excluded.updated_at", userId, goal, nowIso());
}

/** Übungstage (JJJJ-MM-TT, deutsche Zeit) seit `fromDay` */
export function practiceDays(db: Db, userId: string, fromDay: string): Set<string> {
  const rows = all<{ created_at: string; items_json: string | null; total: number; correct: number }>(
    db, "SELECT created_at, items_json, total, correct FROM results WHERE user_id = ? AND created_at >= ?", userId, new Date(Date.parse(fromDay + "T00:00:00Z") - DAY).toISOString(),
  );
  const days = new Set<string>();
  for (const r of rows) {
    let tasks = Number(r.total), solved = Number(r.correct);
    try {
      const items = r.items_json ? JSON.parse(r.items_json) as { outcome?: string; twin?: boolean }[] : null;
      if (Array.isArray(items)) {
        const counted = items.filter((i) => !i.twin);
        tasks = counted.length;
        solved = counted.filter((i) => i.outcome === "first" || i.outcome === "second").length;
      }
    } catch { /* Zählung aus der Zeile */ }
    if (tasks >= 3 && solved >= 1) days.add(berlinDay(r.created_at));
  }
  return days;
}

export function weekGoal(db: Db, userId: string, now = new Date()): WeekGoal {
  const { goal, chosen } = goalOf(db, userId);
  const today = berlinDay(now);
  const monday = mondayOf(today);
  const days = practiceDays(db, userId, addDays(monday, -7 * WEEKS_BACK));
  const weekInfo = (start: string) => {
    const list = Array.from({ length: 7 }, (_, i) => addDays(start, i));
    const school = list.slice(0, 5).filter(isSchoolDay).length;
    const done = list.filter((d) => days.has(d)).length;
    const target = Math.min(goal, Math.max(school, 0));
    return { list, school, done, target, holiday: school === 0, reached: target > 0 && done >= target };
  };
  const now_ = weekInfo(monday);
  // Serie: von der letzten vollen Woche rückwärts; Ferienwochen zählen nicht. Eine verpasste Woche wird überbrückt
  // (Pause), wenn die Woche davor erreicht war und seit der letzten Pause mindestens PAUSE_EVERY Wochen liegen.
  const past = Array.from({ length: WEEKS_BACK }, (_, i) => weekInfo(addDays(monday, -7 * (i + 1)))).filter((w) => !w.holiday);
  const total0 = past.filter((w) => w.reached).length;
  let streak = 0, lastPause = -Infinity;
  for (let i = 0; i < past.length; i++) {
    if (past[i].reached) { streak++; continue; }
    if (past[i + 1]?.reached && i - lastPause >= PAUSE_EVERY) { lastPause = i; continue; }
    break;
  }
  let total = total0;
  if (now_.reached) { streak++; total++; }
  return {
    goal, chosen, target: now_.target, done: now_.done, reached: now_.reached, holiday: now_.holiday,
    week: now_.list.map((d) => ({ day: d, practiced: days.has(d), school: isSchoolDay(d), today: d === today, future: d > today })),
    streak: goal ? streak : 0, total: goal ? total : 0,
  };
}
