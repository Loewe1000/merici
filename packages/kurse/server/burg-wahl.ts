// Crypto-Castle: Welche Themen spielt ein Konto? Die Lehrkraft wählt sie je Klasse (Tabelle burg_auswahl), ohne Wahl gilt die Vorgabe.
//
// - Kind: die Themen der Klassen, die ihm den Bereich freigegeben haben. Bei mehreren Klassen alles, was in einer davon gewählt ist.
// - Ist der Bereich ohne Freigabe offen (alle Kurse offen, Demo), zählen nur Klassen, in denen jemand gewählt hat.
// - Lehrkraft: alle Themen ihrer Klassen, die gewählt oder den Bereich freigegeben haben. Mit einer Klasse ist das genau deren Burg.
import { all, get, nowIso, run, type Db, type UserRow } from "@app/server/db.ts";
import { COURSE_TASKS, courseIdOf } from "./course-access.ts";
import { leseBurgWahl, STANDARD_WAHL, vereinige, wahlCode, type BurgBereichId, type BurgWahl } from "../src/burg/stand.ts";

interface Zeile { themen: string | null; hoehle: string | null }
const ausZeile = (row: Zeile | undefined): BurgWahl | null => (row?.themen && row.hoehle ? leseBurgWahl(row.themen, row.hoehle) : null);

/** null: Die Lehrkraft hat noch nichts gewählt */
export const klassenWahl = (db: Db, classId: string): BurgWahl | null => ausZeile(get<Zeile>(db, "SELECT themen, hoehle FROM burg_auswahl WHERE class_id = ?", classId));

export function setzeKlassenWahl(db: Db, classId: string, userId: string, wahl: BurgWahl): void {
  run(db,
    `INSERT INTO burg_auswahl (class_id, themen, hoehle, updated_by, updated_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(class_id) DO UPDATE SET themen = excluded.themen, hoehle = excluded.hoehle, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
    classId, wahlCode(wahl), wahl.hoehle.join(""), userId, nowIso());
}

/** Freigegeben in der Klasse m.class_id, für alle oder für m.user_id? Platzhalter: Level, Kapitel, Kurs */
const FREI = `EXISTS (SELECT 1 FROM course_releases r WHERE r.class_id = m.class_id AND (m.role = 'teacher' OR r.student_id IS NULL OR r.student_id = m.user_id)
  AND ((r.scope = 'task' AND r.target_id = ?) OR (r.scope = 'chapter' AND r.target_id = ?) OR (r.scope = 'course' AND r.target_id = ?)))`;

export function wahlFuer(db: Db, user: Pick<UserRow, "id" | "role">, bereich: BurgBereichId): BurgWahl {
  const level = COURSE_TASKS.find((task) => task.id === bereich), ziele = [bereich, level?.chapterId ?? "", level ? courseIdOf(level) : ""];
  const klassen = user.role === "teacher"
    ? all<Zeile & { frei: number }>(db,
      `WITH m AS (
         SELECT class_id, ?1 AS user_id, 'teacher' AS role FROM (
           SELECT class_id FROM memberships WHERE user_id = ?1 UNION SELECT id FROM classes WHERE owner_id = ?1 UNION SELECT class_id FROM class_shares WHERE teacher_id = ?1))
       SELECT a.themen, a.hoehle, ${FREI} AS frei FROM m LEFT JOIN burg_auswahl a ON a.class_id = m.class_id`,
      user.id, ...ziele)
    : all<Zeile & { frei: number }>(db,
      `SELECT a.themen, a.hoehle, ${FREI} AS frei FROM memberships m LEFT JOIN burg_auswahl a ON a.class_id = m.class_id WHERE m.user_id = ? AND m.role = 'student'`,
      ...ziele, user.id);
  const gewaehlt = klassen.map(ausZeile).filter((w) => w !== null), frei = klassen.filter((k) => k.frei).map((k) => ausZeile(k) ?? STANDARD_WAHL);
  const wahlen = user.role === "teacher" ? [...frei, ...gewaehlt] : frei.length ? frei : gewaehlt;
  return wahlen.length ? vereinige(wahlen) : STANDARD_WAHL;
}
