// Die teuren Klassen-Auswertungen als Aufträge: (Art, Klasse, Zeitraum …) → fertiger JSON-Text. Laufen im Worker-Thread
// (class-compute.ts, class-worker.ts) oder, ohne Worker (Tests, Datenbank im Speicher), gleich im Haupt-Thread – mit demselben
// Code, also denselben Ergebnissen. Reine Lesezugriffe auf die Datenbank.

import type { BlockCatalog } from "@app/server/blocks.ts";
import type { Db, UserRow } from "@app/server/db.ts";
import { get } from "@app/server/db.ts";
import type { PracticeSheet } from "@app/src/shared/api-types.ts";
import {
  buildClassLernstand, buildGrid, buildStudents, problemKids, type Ctx,
} from "@app/server/lernstand.ts";
import type { LsRange } from "@app/src/shared/lernstand.ts";
import { overviewExtras } from "./dashboard-overview.ts";
import { praiseCandidates, praiseDue, praiseQueue, lastPraised } from "./praise.ts";
import { addDay, lastLessonDay } from "../src/shared/lessons.ts";
import { parseLessonDays } from "../src/shared/schedule.ts";

export type ClassJob =
  | { kind: "lernstand"; classId: string; range: LsRange }
  | { kind: "kinder"; classId: string; range: LsRange; kapitel: string | null }
  | { kind: "raster"; classId: string; range: LsRange; kapitel: string | null }
  /** Zeile der Klasse in der Übersicht ohne classId/name/lessonDays (die setzt der Haupt-Thread je Lehrkraft davor) */
  | { kind: "overview"; classId: string; range: LsRange }
  | { kind: "praiseQueue"; classId: string; user: UserRow };

export interface JobEnv {
  db: Db;
  catalog: BlockCatalog;
  builtinSheets: readonly PracticeSheet[];
  /** Kontext der Klasse (Haupt-Thread: Zwischenspeicher aus lernstand.ts, Worker: eigener) */
  ctxOf(classId: string): Ctx;
}

/** Reihenfolge der Felder wie in der früheren Antwort der Übersicht: classId, name, lessonDays, dann dieser Rest */
export function overviewRest(env: JobEnv, classId: string, r: LsRange) {
  const { db } = env;
  const ctx = env.ctxOf(classId);
  const lessonDays = parseLessonDays(get<{ lesson_days: string | null }>(db, "SELECT lesson_days FROM classes WHERE id = ?", classId)?.lesson_days);
  const ls = buildClassLernstand(ctx, r);
  const current = ls.chapters.find((ch) => ch.key === ls.currentChapter) ?? null;
  const seen = new Set<string>();
  const problems = ls.chapters.flatMap((ch) => ch.problems).filter((p) => (seen.has(p.blockId) ? false : (seen.add(p.blockId), true))).sort((a, b) => b.kids - a.kids);
  return {
    students: ctx.students.length,
    practicedLastWeek: ls.kennzahlen.practiced,
    chapter: current && ls.focus ? { key: current.key, ...("grade" in current && typeof current.grade === "number" ? { grade: current.grade } : {}), number: current.number, title: current.title, kids: current.kids, reason: ls.focus.reason, ...(ls.focus.reason === "homework" ? { due: ls.focus.due ?? null } : {}) } : null,
    alsoActive: ls.alsoActive,
    // Namen der betroffenen Kinder („Ben A., Jonas F. +2“ auf der Startseite)
    problems: problems.map((p) => ({ ...p, names: problemKids(ctx, p.blockId, r).map((id) => ctx.students.find((kid) => kid.id === id)?.name ?? "").filter(Boolean) })),
    followUp: ls.kennzahlen.followUp, praise: praiseCandidates(db, ctx),
    openHomework: ls.kennzahlen.homework.open,
    ...overviewExtras(ctx, lessonDays),
  };
}

function classLernstand(env: JobEnv, classId: string, r: LsRange) {
  const { db } = env;
  const ctx = env.ctxOf(classId);
  const ls = buildClassLernstand(ctx, r);
  // „Loben“: dieselbe Regel wie „mit neuem Anlass“ im Dialog „Lob schicken“ (wie auf der Startseite)
  const names = praiseCandidates(db, ctx);
  // „Seit der letzten Stunde“ statt „Letzte Woche“, wenn Stunden eingetragen sind (wie auf der Startseite)
  const row = get<{ lesson_days: string | null }>(db, "SELECT lesson_days FROM classes WHERE id = ?", ctx.classId!);
  const lastLesson = lastLessonDay(parseLessonDays(row?.lesson_days), ctx.today);
  const sinceLesson = lastLesson ? { day: lastLesson, practiced: ctx.students.filter((kid) => (ctx.data.get(kid.id)?.rounds ?? []).some((round) => round.day > lastLesson)).length } : null;
  return { ...ls, kennzahlen: { ...ls.kennzahlen, sinceLesson, practicedLast7: ctx.students.filter((kid) => (ctx.data.get(kid.id)?.rounds ?? []).some((round) => round.day > addDay(ctx.today, -7))).length, newSure: { ...ls.kennzahlen.newSure, names, kids: names.length } } };
}

/** Auftrag ausführen → JSON-Text der Antwort */
export function runClassJob(env: JobEnv, job: ClassJob): string {
  const { db } = env;
  switch (job.kind) {
    case "lernstand": return JSON.stringify(classLernstand(env, job.classId, job.range));
    case "kinder": {
      const ctx = env.ctxOf(job.classId);
      const out = buildStudents(ctx, job.range, job.kapitel);
      const due = new Set(praiseDue(db, ctx).map((k) => k.studentId));
      const last = lastPraised(db, ctx.classId!);
      return JSON.stringify({ ...out, students: out.students.map((st) => ({ ...st, up: due.has(st.id), praisedAt: last.get(st.id) ?? null })) });
    }
    case "raster": return JSON.stringify(buildGrid(env.ctxOf(job.classId), job.range, job.kapitel));
    case "overview": return JSON.stringify(overviewRest(env, job.classId, job.range));
    case "praiseQueue": return JSON.stringify(praiseQueue(db, env.catalog, env.builtinSheets, job.user, job.classId));
  }
}

