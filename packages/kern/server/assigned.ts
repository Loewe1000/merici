// Ist eine Übung dem Kind zugewiesen oder freigegeben (Hausaufgabe, Teil-Hausaufgabe, Serie, Plan, „Zum Üben“)? Gebraucht von „Frei üben“
// (class-free-practice.ts): Zugewiesenes bleibt erreichbar. Mathe hat wegen seiner Zusatzfälle eine eigene Fassung (access.ts).
import type { Db } from "@app/server/db.ts";
import { get } from "@app/server/db.ts";

export function blockAssignedToStudent(db: Db, studentId: string, blockId: string): boolean {
  const quoted = `%"${blockId.replace(/[%_\\"]/g, "")}"%`;
  return !!get(
    db,
    `SELECT 1 FROM memberships m WHERE m.user_id = ? AND m.role = 'student' AND (
       EXISTS (SELECT 1 FROM assignments a WHERE a.class_id = m.class_id AND a.block_id = ?)
       OR EXISTS (SELECT 1 FROM assignments a WHERE a.class_id = m.class_id AND a.options_json LIKE ?)
       OR EXISTS (SELECT 1 FROM class_releases r WHERE r.class_id = m.class_id AND r.block_id = ?)
       OR EXISTS (SELECT 1 FROM assignment_groups g WHERE g.class_id = m.class_id AND g.data_json LIKE ?)
       OR EXISTS (SELECT 1 FROM assignments a JOIN worksheets w ON w.id = a.worksheet_id WHERE a.class_id = m.class_id AND w.data_json LIKE ?)
       OR EXISTS (SELECT 1 FROM worksheet_releases wr JOIN worksheets w ON w.id = wr.worksheet_id WHERE wr.class_id = m.class_id AND w.data_json LIKE ?)
       OR EXISTS (SELECT 1 FROM sheet_classes sc JOIN practice_sheets p ON p.id = sc.sheet_id WHERE sc.class_id = m.class_id AND p.data_json LIKE ?)
     ) LIMIT 1`,
    studentId, blockId, quoted, blockId, quoted, quoted, quoted, quoted,
  );
}
