// Kinder aus einer Klasse nehmen bzw. ganz löschen (Wunsch Lehrkraft 25.10.2026).
// „Aus der Klasse nehmen“ (Lehrkraft mit Bearbeiten-Recht): nur die Mitgliedschaft geht, die Daten bleiben am Konto des Kindes –
// wechselt es die Klasse, ist alles noch da. Die Herausnahme wird gemerkt (class_removals), damit die nächste IServ-Anmeldung das
// Kind nicht zurückholt; „Wieder aufnehmen“ hebt sie auf. „Ganz löschen“ (nur Admins): Konto mit allen Daten (Fremdschlüssel
// ON DELETE CASCADE; Meldungen des Kindes bleiben ohne Person).
import { all, get, nowIso, run, transaction, type Db } from "@app/server/db.ts";
import { HttpError } from "./errors.ts";
import { beforeLeavingClass } from "./challenge/leave.ts";

export interface RemovedStudent { id: string; name: string; removedAt: string }

const NOT_IN_CLASS = "Dieses Kind ist nicht in der Klasse.";

export function removeFromClass(db: Db, classId: string, studentId: string, byUserId: string): void {
  transaction(db, () => {
    const member = get<{ role: string }>(db, "SELECT role FROM memberships WHERE class_id = ? AND user_id = ?", classId, studentId);
    if (!member || member.role !== "student") throw new HttpError(404, NOT_IN_CLASS);
    beforeLeavingClass(db, classId, studentId);   // Challenges: abgeschlossene Tage festschreiben, Kind fällt heraus
    run(db, "DELETE FROM memberships WHERE class_id = ? AND user_id = ?", classId, studentId);
    run(db, "INSERT OR REPLACE INTO class_removals (class_id, user_id, removed_by, removed_at) VALUES (?, ?, ?, ?)", classId, studentId, byUserId, nowIso());
  });
}

export function listRemoved(db: Db, classId: string): RemovedStudent[] {
  return all<{ id: string; name: string; removed_at: string }>(
    db,
    "SELECT u.id, u.name, r.removed_at FROM class_removals r JOIN users u ON u.id = r.user_id WHERE r.class_id = ? ORDER BY r.removed_at DESC",
    classId,
  ).map((row) => ({ id: row.id, name: row.name, removedAt: row.removed_at }));
}

export function restoreToClass(db: Db, classId: string, studentId: string): void {
  transaction(db, () => {
    const removed = get<{ x: number }>(db, "SELECT 1 AS x FROM class_removals WHERE class_id = ? AND user_id = ?", classId, studentId);
    if (!removed) throw new HttpError(404, "Dieses Kind wurde nicht aus der Klasse genommen.");
    run(db, "DELETE FROM class_removals WHERE class_id = ? AND user_id = ?", classId, studentId);
    run(db, "INSERT OR IGNORE INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', ?)", classId, studentId, nowIso());
  });
}

/** Kind mit allen Daten löschen (nur Schüler:innen-Konten; Admin-Prüfung im Aufrufer) */
export function deleteStudent(db: Db, studentId: string): { name: string } {
  const user = get<{ name: string; role: string }>(db, "SELECT name, role FROM users WHERE id = ?", studentId);
  if (!user || user.role !== "student") throw new HttpError(404, "Dieses Kind gibt es nicht (mehr).");
  run(db, "DELETE FROM users WHERE id = ? AND role = 'student'", studentId);
  return { name: user.name };
}
