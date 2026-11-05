// Namenssperre für Aufgaben (src/content/names.ts): Welche fiktiven Namen dürfen in den Aufgaben eines Kindes bzw. einer
// Klasse nicht vorkommen? Grundlage sind die Namen (und Accountnamen) aller Mitglieder der Klassen sowie der Lehrkräfte
// mit Zugriff (Owner, geteilt). Ans Gerät geht nur die Menge der gesperrten FIKTIVEN Namen – nie die Klassenliste.

import { blockedFictionalNames } from "../src/content/names.ts";
import { all, type Db } from "@app/server/db.ts";

/** echte Namen (Name + Accountname) aller Personen der Klassen: Mitglieder, Owner, Lehrkräfte mit Freigabe */
export function personNamesOfClasses(db: Db, classIds: readonly string[]): string[] {
  if (classIds.length === 0) return [];
  const marks = classIds.map(() => "?").join(", ");
  const rows = all<{ name: string; account: string | null }>(
    db,
    `SELECT u.name, u.account FROM users u WHERE u.id IN (
       SELECT user_id FROM memberships WHERE class_id IN (${marks})
       UNION SELECT owner_id FROM classes WHERE id IN (${marks}) AND owner_id IS NOT NULL
       UNION SELECT teacher_id FROM class_shares WHERE class_id IN (${marks})
     )`,
    ...classIds, ...classIds, ...classIds,
  );
  return rows.flatMap((row) => (row.account ? [row.name, row.account] : [row.name]));
}

/** gesperrte fiktive Namen für die Aufgaben dieser Klassen */
export function nameGuardForClasses(db: Db, classIds: readonly string[]): string[] {
  return blockedFictionalNames(personNamesOfClasses(db, classIds));
}

/** gesperrte fiktive Namen für ein Kind: alle seine Klassen */
export function nameGuardForStudent(db: Db, userId: string): string[] {
  const classIds = all<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ?", userId).map((row) => row.class_id);
  return nameGuardForClasses(db, classIds);
}
