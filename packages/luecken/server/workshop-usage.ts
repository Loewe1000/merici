// Wo steckt eine Werkstatt-Übung im Schulalltag? – Zählung vor dem Zurückziehen und beim Freigeben (workshopUsage in
// server/workshop.ts ruft workshopUsageRunning auf). Gezählt wird:
//  · Hausaufgaben: nur LAUFENDE (Termin heute oder später bzw. ohne Termin, und nicht schon von allen Empfängern
//    erledigt) – abgelaufene und fertige zählen nicht mit,
//  · jede Hausaufgabe einmal: Teile einer Hausaufgabe aus mehreren Übungen bzw. eines Plans als Hausaufgabe zählen
//    als EINE Hausaufgabe (nicht noch einmal als Zuweisung UND als Plan),
//  · Freigaben zum Üben (Klassen), Aufgabenserien und Trainingspläne: nur echte Pläne (practice_sheets), nicht ihre
//    Hausaufgaben-Momentaufnahmen.

import { all, get, type Db } from "@app/server/db.ts";
import { loadRecipients } from "@schule/kern/server/audience.ts";
import { localDate } from "@schule/kern/server/dashboard.ts";
import type { WorkshopUsage } from "@app/src/shared/api-types.ts";

interface AssignmentLite { id: string; class_id: string; group_id: string | null; due_date: string | null }

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Kinder, die laut Empfängerliste (oder die ganze Klasse) die Hausaufgabe bekommen */
function recipientsOf(db: Db, classId: string, own: ReadonlySet<string> | undefined): string[] {
  const kids = all<{ user_id: string }>(db, "SELECT user_id FROM memberships WHERE class_id = ? AND role = 'student'", classId).map((row) => row.user_id);
  return own ? kids.filter((id) => own.has(id)) : kids;
}

/**
 * viewerId: die Person, die die Nutzung sieht. Namen von Trainingsplänen nennt der Text nur für ihre EIGENEN Pläne;
 * Pläne anderer Lehrkräfte (auch unveröffentlichte) werden nur gezählt. Ohne viewerId gar keine Namen.
 */
export function workshopUsageRunning(db: Db, id: string, today = localDate(new Date()), viewerId?: string): WorkshopUsage {
  const like = `%"${id}"%`;
  const count = (sql: string, ...params: string[]) => get<{ n: number }>(db, sql, ...params)?.n ?? 0;

  // alle Zuweisungen, die die Übung enthalten (auch als Teil einer Gruppe, auch gemischt)
  const parts = all<AssignmentLite>(db, "SELECT id, class_id, group_id, due_date FROM assignments WHERE block_id = ? OR options_json LIKE ?", id, like);
  // Gruppen, deren Momentaufnahme (Plan) die Übung nennt, auch wenn kein Teil ihre ID trägt
  const groupIds = new Set([...parts.map((p) => p.group_id).filter((g): g is string => !!g), ...all<{ id: string }>(db, "SELECT id FROM assignment_groups WHERE data_json LIKE ?", like).map((g) => g.id)]);
  const groups = [...groupIds].map((gid) => get<{ id: string; class_id: string; due_date: string | null }>(db, "SELECT id, class_id, due_date FROM assignment_groups WHERE id = ?", gid)).filter((g): g is NonNullable<typeof g> => !!g);
  const singles = parts.filter((p) => !p.group_id);
  const recipients = loadRecipients(db, { assignmentIds: singles.map((s) => s.id), groupIds: groups.map((g) => g.id) });

  /** erledigt: jedes Kind hat zu jedem der Teile mindestens eine Runde */
  const finished = (classId: string, assignmentIds: readonly string[], own: ReadonlySet<string> | undefined) => {
    const kids = recipientsOf(db, classId, own);
    if (!kids.length || !assignmentIds.length) return false;
    return kids.every((kid) => assignmentIds.every((aid) => count("SELECT COUNT(*) AS n FROM results WHERE user_id = ? AND assignment_id = ?", kid, aid) > 0));
  };
  const open = (due: string | null) => due === null || due >= today;

  let homework = 0;
  let planHomework = 0;
  for (const s of singles) if (open(s.due_date) && !finished(s.class_id, [s.id], recipients.assignments.get(s.id))) homework++;
  for (const g of groups) {
    const all_ = all<{ id: string }>(db, "SELECT id FROM assignments WHERE group_id = ?", g.id).map((row) => row.id);
    if (open(g.due_date) && !finished(g.class_id, all_, recipients.groups.get(g.id))) {
      homework++;
      if (get<{ kind: string }>(db, "SELECT kind FROM assignment_groups WHERE id = ?", g.id)?.kind === "plan") planHomework++;
    }
  }

  const releases = count("SELECT COUNT(*) AS n FROM class_releases WHERE block_id = ?", id);
  const seriesIds = all<{ id: string }>(db, "SELECT id FROM worksheets WHERE data_json LIKE ?", like).map((row) => row.id);
  const series = seriesIds.length;
  // davon als Hausaufgabe verteilte Serien (laufend, nicht von allen erledigt): zählen nicht doppelt in total, stehen nur im Text
  const seriesRows = seriesIds.length
    ? all<AssignmentLite & { worksheet_id: string }>(db, `SELECT id, class_id, group_id, due_date, worksheet_id FROM assignments WHERE group_id IS NULL AND worksheet_id IN (${seriesIds.map(() => "?").join(", ")})`, ...seriesIds)
    : [];
  const seriesRecipients = loadRecipients(db, { assignmentIds: seriesRows.map((row) => row.id) });
  const seriesHomework = new Set(seriesRows.filter((row) => open(row.due_date) && !finished(row.class_id, [row.id], seriesRecipients.assignments.get(row.id))).map((row) => row.worksheet_id)).size;
  const plans = count("SELECT COUNT(*) AS n FROM practice_sheets WHERE data_json LIKE ?", like);
  const total = homework + releases + series + plans;
  // Namen der EIGENEN Trainingspläne (höchstens 3), damit die Lehrkraft weiß, welche betroffen sind; fremde nur gezählt
  const ownPlans = viewerId ? count("SELECT COUNT(*) AS n FROM practice_sheets WHERE data_json LIKE ? AND owner_id = ?", like, viewerId) : 0;
  const planNames = (viewerId ? all<{ data_json: string }>(db, "SELECT data_json FROM practice_sheets WHERE data_json LIKE ? AND owner_id = ? LIMIT 3", like, viewerId) : [])
    .map((row) => { try { return String((JSON.parse(row.data_json) as { title?: unknown }).title ?? "").trim(); } catch { return ""; } })
    .filter(Boolean);
  const planText = plans
    ? plural(plans, "Trainingsplan", "Trainingspläne") + (planNames.length ? ` (${plans > ownPlans ? `${plans - ownPlans} von anderen Lehrkräften; eigene: ` : "eigene: "}${planNames.map((name) => `„${name}“`).join(", ")}${ownPlans > planNames.length ? " u. a." : ""})` : "")
      + (planHomework ? `, davon ${plural(planHomework, "laufende Hausaufgabe", "laufende Hausaufgaben")} aus einem Plan` : "")
    : "";
  const text = [
    homework ? `${plural(homework, "laufende Hausaufgabe", "laufende Hausaufgaben")}` : "",
    releases ? plural(releases, "Freigabe zum Üben", "Freigaben zum Üben") : "",
    series ? plural(series, "Aufgabenserie", "Aufgabenserien") + (seriesHomework ? ` (davon ${seriesHomework} als Hausaufgabe verteilt)` : "") : "",
    planText,
  ].filter(Boolean);
  return { assignments: homework, releases, series, ...(seriesHomework ? { seriesHomework } : {}), plans, ...(planNames.length ? { planNames } : {}), ...(planHomework ? { planHomework } : {}), total, summary: text.length ? text.join(", ") : "wird nirgends verwendet" };
}
