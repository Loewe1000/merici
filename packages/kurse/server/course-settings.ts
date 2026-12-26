// Einstellungen eines Kurses je Klasse (Tabelle course_settings). Welche es gibt, meldet der Katalog der App (CourseCatalog.settings);
// ohne Anmeldung entsteht keine Tabelle und keine Antwort ändert sich. Keine Zeile = das Kind wählt selbst.
import { all, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { requireAssignAccess } from "@app/server/access.ts";
import { catalog } from "@app/server/course-catalog.app.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import type { SettingResult } from "../src/shared/course-teacher.ts";
import type { KursEinstellung, KursWerte } from "../src/shared/kurs-einstellung.ts";
import type { CourseCatalog } from "./course-catalog.ts";
import { ensureCourseSettingsTable } from "./course-schema.ts";

const SETTINGS: ReadonlyMap<string, readonly KursEinstellung[]> = (catalog as Partial<Pick<CourseCatalog, "settings">>).settings ?? new Map();
export const hasCourseSettings = (): boolean => SETTINGS.size > 0;
const settingOf = (courseId: unknown, settingId: unknown): KursEinstellung | undefined =>
  typeof courseId === "string" ? SETTINGS.get(courseId)?.find((setting) => setting.id === settingId) : undefined;

interface Row { course_id: string; setting_id: string; value: string }
/** Zeilen als Werte; die spätere Zeile gewinnt. Was der Katalog nicht (mehr) kennt, fällt weg. */
function collect(rows: readonly Row[]): KursWerte {
  const out: KursWerte = {};
  for (const row of rows) {
    if (settingOf(row.course_id, row.setting_id)?.werte.some((wert) => wert.id === row.value)) (out[row.course_id] ??= {})[row.setting_id] = row.value;
  }
  return out;
}

/** Festgelegtes einer Klasse */
export function settingsOfClass(db: Db, classId: string): KursWerte {
  if (!hasCourseSettings()) return {};
  ensureCourseSettingsTable(db);
  return collect(all<Row>(db, "SELECT course_id, setting_id, value FROM course_settings WHERE class_id = ?", classId));
}

/** Was für ein Kind gilt. Legen mehrere seiner Klassen etwas fest, gilt das zuletzt Geänderte. */
export function settingsOfStudent(db: Db, userId: string): KursWerte {
  if (!hasCourseSettings()) return {};
  ensureCourseSettingsTable(db);
  return collect(all<Row>(
    db,
    `SELECT s.course_id, s.setting_id, s.value FROM course_settings s
       JOIN memberships m ON m.class_id = s.class_id AND m.user_id = ? AND m.role = 'student'
      ORDER BY s.updated_at, s.rowid`,
    userId,
  ));
}

/** Festlegen oder (value null) wieder dem Kind überlassen, mit dem Recht zum Freigeben. Gibt den neuen Stand der Klasse zurück. */
export function setCourseSetting(db: Db, user: UserRow, classId: string, raw: Record<string, unknown>): SettingResult {
  const { courseId, settingId, value } = raw;
  const setting = settingOf(courseId, settingId);
  if (!setting) throw new HttpError(400, "Diese Einstellung gibt es in diesem Kurs nicht.");
  if (value !== null && !setting.werte.some((wert) => wert.id === value)) throw new HttpError(400, "Diesen Wert gibt es für die Einstellung nicht.");
  ensureCourseSettingsTable(db);
  transaction(db, () => {
    requireAssignAccess(db, classId, user);
    if (value === null) run(db, "DELETE FROM course_settings WHERE class_id = ? AND course_id = ? AND setting_id = ?", classId, courseId as string, setting.id);
    else {
      run(db,
        `INSERT INTO course_settings (class_id, course_id, setting_id, value, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(class_id, course_id, setting_id) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
        classId, courseId as string, setting.id, value as string, user.id, nowIso());
    }
  });
  return { settings: settingsOfClass(db, classId) };
}
