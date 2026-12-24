// Kurse als Zusatz der Kennzahlen (Paket 10b, packages/kern/server/kennzahlen/quelle.ts): gelöste Level, hängt, offene Kurs-Hausaufgaben.
// Physik und Informatik tragen diese Quelle in ihrer `kennzahlen.app.ts` ein. Kurs-Level gehen nie in die Aufgabensumme
// (`lerneinheiten.kursLevel` getrennt). Nur lesend.
import { all, type Db } from "@app/server/db.ts";
import type { KennzahlenQuelle, KennzahlenZusatz } from "@schule/kern/server/kennzahlen/quelle.ts";
import { TASK_BY_ID } from "./course-teacher-catalog.ts";
import { courseStuck } from "./course-teacher-stand.ts";
import { hausaufgabenLevel, kidTaskStands } from "./course-teacher-homework.ts";

const versionOf = (taskId: string): number => TASK_BY_ID.get(taskId)?.version ?? 1;
const marks = (list: readonly unknown[]) => list.map(() => "?").join(", ");

export const kursKennzahlenQuelle: KennzahlenQuelle = {
  id: "kurse",
  zusatz(dbRoh, kidIds, range, now) {
    const db = dbRoh as Db;
    const out = new Map<string, KennzahlenZusatz>();
    if (!kidIds.length) return out;
    const ids = [...kidIds];
    const von = new Date(range.from + "T00:00:00").toISOString();
    const bis = new Date(range.to + "T23:59:59.999").toISOString();
    const geloest = new Map<string, number>();
    for (const row of all<{ user_id: string; task_id: string; version: number }>(
      db, `SELECT user_id, task_id, version FROM course_progress WHERE user_id IN (${marks(ids)}) AND completed_at IS NOT NULL AND completed_at >= ? AND completed_at <= ?`, ...ids, von, bis,
    )) if (TASK_BY_ID.has(row.task_id) && row.version === versionOf(row.task_id)) geloest.set(row.user_id, (geloest.get(row.user_id) ?? 0) + 1);

    // hängende Kinder wie auf der Startseite der Lehrkraft (dieselbe Regel, im Rahmen der Personenliste)
    const haengend = new Set(courseStuck(db, {
      sql: `WITH st AS (SELECT m.class_id, m.user_id FROM memberships m WHERE m.role = 'student' AND m.user_id IN (${marks(ids)}))`, params: ids,
    }, now, 1000).items.map((item) => item.studentId));

    // offene Kurs-Hausaufgaben: Klassen-Hausaufgaben der Klassen des Kindes und an das Kind gerichtete, noch nicht ganz gelöst
    const offen = new Map<string, number>();
    const aufgaben = all<{ user_id: string; id: string; class_id: string; task_ids_json: string }>(
      db,
      `SELECT m.user_id, h.id, h.class_id, h.task_ids_json FROM course_homework h JOIN memberships m ON m.class_id = h.class_id AND m.role = 'student'
       WHERE m.user_id IN (${marks(ids)}) AND (h.audience = 'class' OR EXISTS (SELECT 1 FROM course_homework_recipients r WHERE r.homework_id = h.id AND r.user_id = m.user_id))`,
      ...ids,
    );
    for (const kind of ids) {
      const taskIds = aufgaben.filter((a) => a.user_id === kind).map((a) => ({ id: a.id, tasks: hausaufgabenLevel(db, a) }));
      if (!taskIds.length) continue;
      const stand = kidTaskStands(db, [kind], taskIds.flatMap((a) => a.tasks)).get(kind);
      offen.set(kind, taskIds.filter((a) => !a.tasks.every((t) => stand?.get(t)?.solved)).length);
    }
    for (const id of ids) {
      const levelGeloest = geloest.get(id) ?? 0;
      const kursHA = offen.get(id) ?? 0;
      if (levelGeloest || haengend.has(id) || kursHA) out.set(id, { kursLevel: levelGeloest, kurse: { levelGeloest, levelGesamt: null, haengt: haengend.has(id), offeneKursHA: kursHA } });
    }
    return out;
  },
};
