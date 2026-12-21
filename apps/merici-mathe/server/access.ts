// Wer darf welche Klassendaten sehen? – EINE zentrale Stelle.
//
// IServ-Klassengruppen enthalten alle Lehrkräfte der Klasse (auch anderer Fächer). Die Mitgliedschaft allein gibt
// deshalb KEINEN Datenzugriff. Zugriff haben nur:
//   owner        – betreut die Klasse (übernommen per „Ich unterrichte hier …“, mit der ersten Zuweisung oder
//                  als Ersteller einer manuellen Klasse)
//   shared-edit  – vom Owner freigegeben: Einsicht + Aufgaben stellen
//   shared-view  – vom Owner freigegeben: nur Einsicht
// Alle anderen: "none" (sehen die Klasse höchstens in ihrer Liste, aber keine Namen, Ergebnisse oder Zuweisungen).
//
// Admins (ADMIN_ACCOUNTS, siehe sessions.ts/isAdmin; user.admin wird beim Laden der Sitzung bzw. des MCP-Schlüssels
// gesetzt) haben in JEDER Klasse „admin“: lesen und bearbeiten wie eine Lehrkraft mit Bearbeitungsrecht, aber nicht die
// Owner-Dinge (Freigaben verwalten, Betreuung abgeben/übertragen, Klasse löschen). Es gibt kein Zugriffsprotokoll.

import type { Niveau } from "../src/content/types.ts";
import { hasNiveau } from "@schule/kern/src/shared/grades.ts";
import type { ClassAccess, ClassInfo, PracticeSheet } from "../src/shared/api-types.ts";
import { all, get, type ClassRow, type Db, type UserRow } from "./db.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { parseLessonDays } from "@schule/kern/src/shared/schedule.ts";
import { profil } from "@schule/kern/src/shared/profil.ts";

export const OTHER_TEACHER = "Diese Klasse wird von einer anderen Lehrkraft betreut.";
const NOT_FOUND = "Diese Klasse gibt es nicht.";

/**
 * SQL-Baustein: Klassen, auf die die Lehrkraft Datenzugriff hat (Parameter: userId, userId).
 * Liefert Zeilen (class_id, access).
 */
export const ACCESSIBLE_CLASSES_SQL = `
  SELECT id AS class_id, 'owner' AS access FROM classes WHERE owner_id = ?
  UNION ALL
  SELECT class_id, 'shared-' || access AS access FROM class_shares WHERE teacher_id = ?`;

interface AccessRow {
  exists_: number;
  owner_id: string | null;
  share: "view" | "edit" | null;
  member: number;
}

export interface ClassAccessInfo {
  exists: boolean;
  access: ClassAccess;
  ownerId: string | null;
  /** IServ-/manuelle Mitgliedschaft als Lehrkraft (ohne Datenzugriff) */
  member: boolean;
}

/** Wer fragt? Die Lehrkraft (mit Admin-Kennzeichen) oder nur ihre ID (dann kein Admin-Zugriff). */
export type Who = UserRow | string;

export function classAccess(db: Db, classId: string, who: Who): ClassAccessInfo {
  const userId = typeof who === "string" ? who : who.id;
  const admin = typeof who !== "string" && who.admin === true && who.role === "teacher";
  const row = get<AccessRow>(
    db,
    `SELECT 1 AS exists_, c.owner_id,
       (SELECT access FROM class_shares s WHERE s.class_id = c.id AND s.teacher_id = ?) AS share,
       EXISTS (SELECT 1 FROM memberships m WHERE m.class_id = c.id AND m.user_id = ? AND m.role = 'teacher') AS member
     FROM classes c WHERE c.id = ?`,
    userId, userId, classId,
  );
  if (!row) return { exists: false, access: "none", ownerId: null, member: false };
  const access: ClassAccess = row.owner_id === userId ? "owner" : row.share === "edit" ? "shared-edit" : row.share === "view" ? "shared-view" : admin ? "admin" : "none";
  return { exists: true, access, ownerId: row.owner_id, member: row.member === 1 };
}

/** Darf diese Zugriffsart Aufgaben stellen und Klassendaten ändern? (Owner, geteilt mit Bearbeiten, Admin) */
export const canEditAccess = (access: ClassAccess): boolean => access === "owner" || access === "shared-edit" || access === "admin";

/**
 * Darf die Lehrkraft diese Zuweisung/Gruppe/Freigabe löschen bzw. ändern? Owner und Admin immer, geteilt mit Bearbeiten
 * nur, was sie selbst gestellt hat.
 */
export const mayChangeOwn = (access: ClassAccess, createdBy: string | null, userId: string): boolean =>
  access === "owner" || access === "admin" || (access === "shared-edit" && createdBy === userId);

export type AccessNeed = "view" | "edit" | "owner";

/**
 * Zentrale Zugriffsprüfung für alle Klassen-Endpunkte (Lehrkräfte).
 * - Klasse unbekannt oder für die Lehrkraft gar nicht sichtbar (weder Mitglied noch Zugriff) → 404
 * - sichtbar, aber zu wenig Rechte → 403
 */
export function requireClassAccess(db: Db, classId: string, user: UserRow, need: AccessNeed): ClassAccessInfo {
  const info = classAccess(db, classId, user);
  if (info.access === "admin" && need !== "owner") return info;
  if (!info.exists || (info.access === "none" && !info.member)) throw new HttpError(404, NOT_FOUND);
  const ok =
    need === "owner" ? info.access === "owner"
    : need === "edit" ? info.access === "owner" || info.access === "shared-edit"
    : info.access !== "none";
  if (ok) return info;
  if (need === "owner") throw new HttpError(403, "Das darf nur die Lehrkraft, die die Klasse betreut.");
  if (info.ownerId) throw new HttpError(403, OTHER_TEACHER);
  throw new HttpError(403, `Du hast noch keinen Zugriff auf diese Klasse. Übernimm sie zuerst mit „${profil.claim}“.`);
}

/**
 * Prüft das Recht, Aufgaben zu stellen. Hat die Klasse noch keinen Owner und ist die Lehrkraft Mitglied, wird sie
 * Owner – im selben Schritt und nur, wenn owner_id noch NULL ist (gleichzeitige Zuweisungen: die erste gewinnt).
 * Muss innerhalb einer Transaktion aufgerufen werden, damit Übernahme und Zuweisung zusammen gelingen.
 */
export function requireAssignAccess(db: Db, classId: string, user: UserRow): ClassAccessInfo {
  const info = classAccess(db, classId, user);
  if (info.access === "owner" || info.access === "shared-edit") return info;
  if (info.access === "admin" && !(info.ownerId === null && info.member)) return info;
  if (info.exists && (info.access === "none" || info.access === "admin") && info.ownerId === null && info.member) {
    const claimed = db.prepare("UPDATE classes SET owner_id = ? WHERE id = ? AND owner_id IS NULL").run(user.id, classId);
    if (Number(claimed.changes) === 1) return { ...info, access: "owner", ownerId: user.id };
    throw new HttpError(403, OTHER_TEACHER); // jemand war schneller
  }
  return requireClassAccess(db, classId, user, "edit");
}

// ---------------------------------------------------------------------------
// ClassInfo mit Zugriffsangaben

type ClassListRow = ClassRow & {
  owner_id: string | null;
  owner_name: string | null;
  student_count: number;
  share: "view" | "edit" | null;
  member: number;
  hidden: number;
};

/** Wirksamer Jahrgang: von Hand eingestellt (grade_override) vor automatisch (grade, aus dem IServ-Gruppennamen) */
export const effectiveGrade = (row: Pick<ClassRow, "grade" | "grade_override">): number | null => row.grade_override ?? row.grade ?? null;

/**
 * Wirksames Kursniveau (Jahrgang 12/13): von Hand (level_override) vor automatisch (level, aus dem Gruppennamen).
 * null = nicht festgelegt – dann sieht die Klasse alle Inhalte (Regel in src/content/types.ts `inNiveau`).
 */
export const effectiveLevel = (row: Pick<ClassRow, "grade" | "grade_override" | "level" | "level_override">): Niveau | null =>
  hasNiveau(effectiveGrade(row)) ? (row.level_override ?? row.level ?? null) : null;

/**
 * Kursniveau einer Person (Schüler:in) über ihre Klassen im Jahrgang 12/13: nur "gA", wenn ALLE ihre 12/13-Kurse
 * Grundkurs sind; sonst (ein eA-Kurs oder ein Kurs ohne Niveau) wird nichts ausgeblendet. Die Rückgabe "eA" gilt für
 * mindestens einen eA-Kurs (höchstes Niveau gewinnt), null = nicht festgelegt/keine Kurse → alles sichtbar.
 */
export function personNiveau(db: Db, userId: string): Niveau | null {
  const rows = all<ClassRow>(db, "SELECT c.* FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id = ? AND m.role = 'student'", userId)
    .filter((row) => hasNiveau(effectiveGrade(row)));
  if (!rows.length) return null;
  const levels = rows.map(effectiveLevel);
  if (levels.includes("eA")) return "eA";
  return levels.every((l) => l === "gA") ? "gA" : null;
}

/**
 * Ist diese Übung dem Kind zugewiesen oder freigegeben (Hausaufgabe, Zum Üben, Hausaufgaben-Gruppe/Plan, Aufgabenserie
 * mit dieser Übung, Teil einer gemischten Hausaufgabe, eingebaute Übungsseite)? Dann darf sie auch ein gA-Kind üben, obwohl sie
 * nur eA ist (eA-Übung an gA-Kurs verteilt), und ein Kind darf sie trotz „Frei üben“-Einschränkung üben.
 * `builtinSheets`: eingebaute Übungsseiten (nicht in practice_sheets; ihre Freigabe steht nur in sheet_classes).
 */
export function blockAssignedToStudent(db: Db, studentId: string, blockId: string, builtinSheets: readonly PracticeSheet[] = []): boolean {
  const quoted = `%"${blockId.replace(/[%_\\"]/g, "")}"%`;
  const row = get(
    db,
    `SELECT 1 FROM memberships m WHERE m.user_id = ? AND m.role = 'student' AND (
       EXISTS (SELECT 1 FROM assignments a WHERE a.class_id = m.class_id AND a.block_id = ?)
       OR EXISTS (SELECT 1 FROM class_releases r WHERE r.class_id = m.class_id AND r.block_id = ?)
       OR EXISTS (SELECT 1 FROM assignment_groups g WHERE g.class_id = m.class_id AND g.data_json LIKE ?)
       OR EXISTS (SELECT 1 FROM assignments a JOIN worksheets w ON w.id = a.worksheet_id WHERE a.class_id = m.class_id AND w.data_json LIKE ?)
       OR EXISTS (SELECT 1 FROM worksheet_releases wr JOIN worksheets w ON w.id = wr.worksheet_id WHERE wr.class_id = m.class_id AND w.data_json LIKE ?)
       OR EXISTS (SELECT 1 FROM sheet_classes sc JOIN practice_sheets p ON p.id = sc.sheet_id WHERE sc.class_id = m.class_id AND p.data_json LIKE ?)
       OR EXISTS (SELECT 1 FROM assignments a WHERE a.class_id = m.class_id AND a.options_json LIKE ?)
     ) LIMIT 1`,
    studentId, blockId, blockId, quoted, quoted, quoted, quoted, quoted,
  );
  if (row) return true;
  // eingebaute Übungsseiten mit dieser Übung, einer Klasse des Kindes freigegeben
  const ids = builtinSheets.filter((sheet) => sheet.sections.some((section) => section.items.some((item) => item.blockIds.includes(blockId)))).map((sheet) => sheet.id);
  if (!ids.length) return false;
  return !!get(
    db,
    `SELECT 1 FROM sheet_classes sc JOIN memberships m ON m.class_id = sc.class_id AND m.user_id = ? AND m.role = 'student' WHERE sc.sheet_id IN (${ids.map(() => "?").join(", ")}) LIMIT 1`,
    studentId, ...ids,
  );
}

/** SQL-Ausdruck für das wirksame Kursniveau (Tabellen-Alias c) */
export const EFFECTIVE_LEVEL_SQL = "COALESCE(c.level_override, c.level)";

/** SQL-Ausdruck für den wirksamen Jahrgang (Tabellen-Alias c) – zum Sortieren/Filtern */
export const EFFECTIVE_GRADE_SQL = "COALESCE(c.grade_override, c.grade)";

function toInfo(row: ClassListRow, user: UserRow): ClassInfo {
  if (user.role !== "teacher") {
    return {
      id: row.id, name: row.name, grade: effectiveGrade(row), source: row.source, studentCount: Number(row.student_count),
      access: "none", ownerName: null, canAssign: false, ...(effectiveLevel(row) ? { level: effectiveLevel(row)! } : {}),
    };
  }
  const access: ClassAccess = row.owner_id === user.id ? "owner" : row.share === "edit" ? "shared-edit" : row.share === "view" ? "shared-view" : "none";
  // Admin: in Klassen ohne eigenen Zugriff „adminAccess“ – die Klasse bleibt in der eigenen Liste, wo sie war (access „none“)
  const adminAccess = access === "none" && user.admin === true;
  const canAssign = access === "owner" || access === "shared-edit" || adminAccess || (access === "none" && row.owner_id === null && row.member === 1);
  return {
    id: row.id,
    name: row.name,
    grade: effectiveGrade(row),
    ...(effectiveLevel(row) ? { level: effectiveLevel(row)! } : {}),
    source: row.source,
    studentCount: access === "none" && !adminAccess ? 0 : Number(row.student_count),
    access,
    ownerName: row.owner_name,
    canAssign,
    hidden: row.hidden === 1,
    canDelete: access === "owner" && row.source === "manual",
    ...(adminAccess ? { adminAccess: true } : {}),
    // Admin darf jede Klasse teilen und übergeben, auch eine nur zur Einsicht geteilte (kern/server/class-sharing.ts)
    ...(user.admin === true && access !== "owner" ? { manageAsAdmin: true } : {}),
    // Unterrichtstage nur mit Zugriff bzw. Recht zum Aufgabenstellen (die IServ-Gruppe allein zeigt nichts)
    ...(access !== "none" || canAssign ? { lessonDays: parseLessonDays(row.lesson_days) } : {}),
    // Jahrgang automatisch (aus dem Namen) bzw. von Hand – wie die Unterrichtstage nur für Lehrkräfte mit Zugriff
    ...(access !== "none" || canAssign ? { gradeAuto: row.grade ?? null, gradeOverride: row.grade_override ?? null, levelAuto: row.level ?? null, levelOverride: row.level_override ?? null } : {}),
  };
}

const CLASS_LIST_SELECT = `
  SELECT c.*, o.name AS owner_name,
    (SELECT COUNT(*) FROM memberships s WHERE s.class_id = c.id AND s.role = 'student') AS student_count,
    (SELECT access FROM class_shares sh WHERE sh.class_id = c.id AND sh.teacher_id = ?) AS share,
    EXISTS (SELECT 1 FROM memberships m WHERE m.class_id = c.id AND m.user_id = ? AND m.role = 'teacher') AS member,
    EXISTS (SELECT 1 FROM class_hidden h WHERE h.class_id = c.id AND h.teacher_id = ?) AS hidden
  FROM classes c LEFT JOIN users o ON o.id = c.owner_id`;

export function classInfoFor(db: Db, classId: string, user: UserRow): ClassInfo {
  const row = get<ClassListRow>(db, `${CLASS_LIST_SELECT} WHERE c.id = ?`, user.id, user.id, user.id, classId);
  if (!row) throw new HttpError(404, NOT_FOUND);
  return toInfo(row, user);
}

/** Lehrkraft: alle Klassen mit Mitgliedschaft, Owner-Rolle oder Freigabe. Schüler:in: eigene Klassen. */
export function listClassesFor(db: Db, user: UserRow): ClassInfo[] {
  const rows = all<ClassListRow>(
    db,
    `${CLASS_LIST_SELECT}
     WHERE c.id IN (
       SELECT class_id FROM memberships WHERE user_id = ?
       UNION SELECT id FROM classes WHERE owner_id = ?
       UNION SELECT class_id FROM class_shares WHERE teacher_id = ?
     )
     ORDER BY ${EFFECTIVE_GRADE_SQL} IS NULL, ${EFFECTIVE_GRADE_SQL}, c.name COLLATE NOCASE`,
    user.id, user.id, user.id, user.id, user.id, user.id,
  );
  return rows.map((row) => toInfo(row, user));
}

/** Admin: ALLE Klassen der Schule (Jahrgang, Name), mit Lehrkraft (ownerName). Andere: 404. Das Auflisten wird nicht protokolliert. */
export function listAllClassesForAdmin(db: Db, user: UserRow): ClassInfo[] {
  if (!user.admin || user.role !== "teacher") throw new HttpError(404, "Nicht gefunden.");
  const rows = all<ClassListRow>(
    db,
    `${CLASS_LIST_SELECT}
     ORDER BY ${EFFECTIVE_GRADE_SQL} IS NULL, ${EFFECTIVE_GRADE_SQL}, c.name COLLATE NOCASE`,
    user.id, user.id, user.id,
  );
  return rows.map((row) => toInfo(row, user));
}
