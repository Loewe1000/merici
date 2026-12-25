// Challenges und Klasse gegen Klasse (Kern: packages/kern/server/challenge/subject.ts) für Kurse: Punktequelle „Level gelöst“
// und das Thema „Kapitel eines Kurses“ für „Wer ist zuerst sicher“.
//
// Regel (Vorschlag für Informatik, siehe packages/kern/docs/CHALLENGES.md, „Punkte je Fach“):
// - Ein Kurs-Level zählt einmal je Kind, nämlich beim ersten Lösen der aktuellen Fassung (course_progress.completed_at). Es gibt
//   COURSE_LEVEL_POINTS Punkte (src/shared/course-points.ts), so viel wie eine Übungsrunde aus 3 Aufgaben der Stufe 2. Versuche, Hilfen und
//   Verständnisfragen ändern nichts: gezählt wird nur das Ergebnis, nie die Mühe.
// - Ausnahme: Lese-Level (kind === "erklaeren") bringen keine Level-Punkte; Punkte gibt es nur fürs Lösen, nicht fürs Lesen.
// - Der Deckel je Kind, Übung und Tag wirkt hier nicht (jedes Level zählt nur einmal); Zeitfenster und Tagesziel gelten wie sonst.
// - „Sicher“ im Kurs: Anteil der Pflicht-Level eines Kapitels, die das Kind gelöst hat (aktuelle Fassung); hat ein Kapitel keine
//   Pflicht-Level, zählen alle Level.
import { all, type Db } from "@app/server/db.ts";
import { catalog } from "@app/server/course-catalog.app.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import type { DuelTopic } from "@schule/kern/src/shared/duel-types.ts";
import type { MasterySubject, PointRound, PointSource } from "@schule/kern/server/challenge/subject.ts";
import { COURSE_LEVEL_POINTS, COURSE_LEVEL_TASKS, COURSE_TOPIC_BOOK } from "../src/shared/course-points.ts";
import { abgewaehltInKlasse } from "./course-access.ts";
import { CHAPTER_BY_ID, TASKS_OF_CHAPTER, TASK_BY_ID } from "./course-teacher-catalog.ts";


const versionOf = (taskId: string): number => TASK_BY_ID.get(taskId)?.version ?? 1;

export const courseLevelSource: PointSource = {
  id: "kurse",
  rounds(db: Db, userIds: readonly string[], lowerIso: string, upperIso: string): PointRound[] {
    if (!userIds.length) return [];
    return all<{ user_id: string; task_id: string; version: number; completed_at: string }>(
      db,
      `SELECT user_id, task_id, version, completed_at FROM course_progress
        WHERE user_id IN (${userIds.map(() => "?").join(", ")}) AND completed_at IS NOT NULL AND completed_at >= ? AND completed_at < ? ORDER BY completed_at, task_id`,
      ...userIds, lowerIso, upperIso,
    )
      // nur Level der Kurse (nicht die Codierwerkstatt) in ihrer aktuellen Fassung
      .filter((row) => TASK_BY_ID.has(row.task_id) && (TASK_BY_ID.get(row.task_id) as { kind?: string }).kind !== "erklaeren" && row.version === versionOf(row.task_id))
      .map((row) => ({ userId: row.user_id, at: row.completed_at, units: [{ key: `kurs:${row.task_id}`, points: COURSE_LEVEL_POINTS, tasks: COURSE_LEVEL_TASKS }] }));
  },
};

/** Level eines Kapitels, die für „sicher“ zählen: die Pflicht-Level, sonst alle */
function countedLevels(chapterId: string): string[] {
  const tasks = TASKS_OF_CHAPTER.get(chapterId) ?? [];
  const pflicht = tasks.filter((id) => catalog.isPflicht(TASK_BY_ID.get(id)!));
  return pflicht.length ? pflicht : tasks;
}

const KEY = "kurs:";

export const courseMastery: MasterySubject = {
  resolveTopic(_catalog, raw: Partial<DuelTopic>): DuelTopic {
    const chapter = typeof raw.chapter === "string" ? CHAPTER_BY_ID.get(raw.chapter) : undefined;
    if (raw.book !== COURSE_TOPIC_BOOK || !chapter) throw new HttpError(400, "Das Thema fehlt (Kurs-Kapitel).");
    if (raw.section !== undefined) throw new HttpError(400, "Der Abschnitt ist ungültig.");
    if (!countedLevels(chapter.id).length) throw new HttpError(400, "Zu diesem Thema gibt es keine Übungen.");
    const given = typeof raw.label === "string" ? raw.label.replace(/\s+/g, " ").trim() : "";
    return { book: COURSE_TOPIC_BOOK, chapter: chapter.id, label: (given || chapter.title).slice(0, 100) };
  },
  /** Pflicht-Level des Kapitels (hat es keine, alle); sie bestimmen „sicher“ und, bei einem Thema, auch was für Punkte zählt */
  items: (_catalog, topic) => countedLevels(topic.chapter).map((id) => KEY + id),
  fehlen: (db, classId) => new Set([...abgewaehltInKlasse(db, classId)].map((id) => KEY + id)),
  sure(db, _catalog, topic, kidIds) {
    const levels = countedLevels(topic.chapter).map((id) => KEY + id);
    const out = new Map<string, Set<string>>();
    for (const id of kidIds) out.set(id, new Set());
    if (!levels.length || !kidIds.length) return out;
    const marks = kidIds.map(() => "?").join(", ");
    const counted = new Set(levels);
    for (const row of all<{ user_id: string; task_id: string; version: number }>(
      db, `SELECT user_id, task_id, version FROM course_progress WHERE completed_at IS NOT NULL AND user_id IN (${marks})`, ...kidIds,
    )) {
      if (row.version !== versionOf(row.task_id) || !counted.has(KEY + row.task_id)) continue;
      out.get(row.user_id)!.add(KEY + row.task_id);
    }
    return out;
  },
};
