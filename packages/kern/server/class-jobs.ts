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
import { classTag } from "./cache.ts";
import { kennzahlenRechner } from "./kennzahlen/rechner.ts";

/** Teilauftrag der Schulzahlen: eine Fach-Klasse (Invalidierung und Stempel über `classId` wie bei den übrigen Aufträgen) */
export interface KennzahlenKlassenJob { kind: "kennzahlen-klasse"; classId: string; range: LsRange }
/**
 * Kennzahlen für eine beliebige Personenliste (Klassen- und Kind-Ansicht, Paket 10): hängt an keiner classId, der Kontext kommt
 * aus listCtx. Die Liste reist als Parameter mit (der Rechen-Thread hat nur eine Datenbankverbindung, keine Sitzung).
 */
export interface KennzahlenListenJob {
  kind: "kennzahlen-liste";
  userIds: string[];
  /** Gruppenschlüssel G der Anfrage (nur zur Zuordnung im Rechner, keine Rechtegrundlage) */
  gruppe: string | null;
  range: LsRange;
  /** weitere einfache Parameter des Koordinators (z. B. Ferienzeiträume als Text), strukturiert kopierbar */
  optionen?: Record<string, string | number | boolean | null>;
}
export type KennzahlenJob = KennzahlenKlassenJob | KennzahlenListenJob;

export type NormalerJob =
  | { kind: "lernstand"; classId: string; range: LsRange }
  | { kind: "kinder"; classId: string; range: LsRange; kapitel: string | null }
  | { kind: "raster"; classId: string; range: LsRange; kapitel: string | null }
  /** Zeile der Klasse in der Übersicht ohne classId/name/lessonDays (die setzt der Haupt-Thread je Lehrkraft davor) */
  | { kind: "overview"; classId: string; range: LsRange }
  | { kind: "praiseQueue"; classId: string; user: UserRow };

export type ClassJob = NormalerJob | KennzahlenJob;

export const isKennzahlenJob = (job: ClassJob): job is KennzahlenJob => job.kind === "kennzahlen-klasse" || job.kind === "kennzahlen-liste";

/** Klasse, an der der Stempel und die Invalidierung eines Auftrags hängen (Personenlisten: keine) */
export const jobClassId = (job: ClassJob): string | null => (job.kind === "kennzahlen-liste" ? null : job.classId);

/** Tags, an denen das Ergebnis im Rechen-Thread hängt (Stempel im Haupt-Thread, Invalidierung im Worker) */
export const jobTags = (job: ClassJob): string[] => { const id = jobClassId(job); return id ? [classTag(id)] : []; };

export interface JobEnv {
  db: Db;
  catalog: BlockCatalog;
  builtinSheets: readonly PracticeSheet[];
  /** Kontext der Klasse (Haupt-Thread: Zwischenspeicher aus lernstand.ts, Worker: eigener) */
  ctxOf(classId: string): Ctx;
  /** Kontexte einer Personenliste, je Kind wie kidCtx, gebündelt geladen (lernstand.ts listCtx) */
  listCtx(userIds: readonly string[]): Map<string, Ctx>;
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
    case "kennzahlen-klasse": return kennzahlenRechner().klasse(env, job);
    case "kennzahlen-liste": return kennzahlenRechner().liste(env, env.listCtx(job.userIds), job);
  }
}

