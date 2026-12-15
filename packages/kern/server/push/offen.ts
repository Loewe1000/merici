// Offene Hausaufgaben eines Kindes in diesem Fach, als Zahl für den Zähler am Symbol der Merici-App (Paket 16, Badging API am Wurzel-Service-
// Worker). Gleiche Regel wie die Erinnerung (mail/jobs.ts): Einheit = Einzel-Hausaufgabe oder Gruppe, offen, solange ein Teil nicht erledigt
// ist; nur Hausaufgaben mit Termin heute oder später; zurückgezogene Übungen zählen nicht (Katalog aus startMail, setzeOffenKatalog). Dazu
// die offenen Hausaufgaben weiterer Arten zu üben (Aktivitäten-Registry, z. B. Kurs-Hausaufgaben in Physik und Informatik).
// Wirft nie: Bei einem Fehler gibt es keine Zahl (null), und die Mitteilung geht ohne Zähler.

import { all, type Db } from "@app/server/db.ts";
import { visibleSql } from "../audience.ts";
import { activities } from "../activity-registry.ts";
import { partDone, partWithdrawn, parseOptions } from "../domain.ts";
import { berlinDay } from "../weekgoal.ts";

/** Katalog der App (nur „zurückgezogen“ wird gelesen); ohne ihn zählen zurückgezogene Übungen mit */
let katalog: { get(id: string): { withdrawn?: boolean } | undefined } | null = null;
export function setzeOffenKatalog(neu: { get(id: string): { withdrawn?: boolean } | undefined } | null | undefined): void {
  katalog = neu ?? null;
}

export function offeneHausaufgaben(db: Db, userId: string, now = new Date()): number | null {
  try {
    const heute = berlinDay(now);
    const withdrawn = (id: string) => katalog?.get(id)?.withdrawn === true;
    const rows = all<{ id: string; kind: string; block_id: string | null; count: number; options_json: string | null; group_id: string | null }>(
      db,
      `SELECT a.id, a.kind, a.block_id, a.count, a.options_json, a.group_id
       FROM assignments a JOIN memberships m ON m.class_id = a.class_id AND m.user_id = ? AND m.role = 'student'
       WHERE a.due_date IS NOT NULL AND a.due_date >= ? AND ${visibleSql("a", "?")}`,
      userId, heute, userId,
    ).filter((row) => row.kind !== "block" || !partWithdrawn(withdrawn, row.block_id, row.options_json));
    let zusatz = 0;
    for (const a of activities()) if (a.offeneHausaufgaben) zusatz += Math.max(0, Math.floor(a.offeneHausaufgaben(db, userId, heute) || 0));
    if (!rows.length) return zusatz;
    const stats = new Map<string, { rounds: number; tasks: number }>();
    for (const s of all<{ assignment_id: string; rounds: number; tasks: number }>(
      db,
      `SELECT assignment_id, COUNT(*) AS rounds, SUM(total) AS tasks FROM results WHERE user_id = ? AND assignment_id IN (${rows.map(() => "?").join(",")}) GROUP BY assignment_id`,
      userId, ...rows.map((r) => r.id),
    )) stats.set(s.assignment_id, { rounds: Number(s.rounds), tasks: Number(s.tasks ?? 0) });
    const offen = new Set<string>();
    for (const row of rows) {
      const s = stats.get(row.id);
      if (!partDone({ ...parseOptions(row.options_json), count: row.count }, s?.rounds ?? 0, s?.tasks ?? 0)) offen.add(row.group_id ? "g:" + row.group_id : "a:" + row.id);
    }
    return offen.size + zusatz;
  } catch (error) {
    console.error("[push] Offene Hausaufgaben nicht lesbar:", (error as Error).message);
    return null;
  }
}
