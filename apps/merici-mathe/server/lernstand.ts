// Lernstand aus den gespeicherten Runden: Klasse kapitelweise (Kennzahlen, Klassen-Trio, häufige Fehler), Liste der
// Schüler:innen, Seite eines Kindes, Detailblatt zu „Häufige Fehler“ und „Mein Fortschritt“ für Kinder.
// Die Regeln stehen in lernstand-rules.ts; hier werden nur Daten geladen, gefiltert und zusammengestellt. Bildschirm,
// CSV und Gesprächsbogen benutzen dieselben Funktionen (keine zweite Rechenlogik).

import { weekGoal } from "@schule/kern/server/weekgoal.ts";
import { isDraftEntry } from "@schule/kern/server/entwurf.ts";
import type { Level, Niveau } from "../src/content/types.ts";
import { bookGradeOf } from "@schule/kern/src/shared/grades.ts";
import { ferienAt } from "@schule/kern/src/shared/schoolcalendar.ts";
import { blockAssignedToStudent, effectiveGrade, effectiveLevel, personNiveau } from "./access.ts";
import { freiDarf } from "@schule/kern/server/class-free-practice.ts";
import type { ItemResult, RoundMistake } from "../src/content/progress.ts";
import { clampLevel, practiceNote } from "../src/content/progress.ts";
import {
  ALL_CHAPTERS, LEVEL_NAME, homeworkTally, type ClassLernstand, type ClassStudents, type Homework, type HomeworkCounts, type HomeworkEntry,
  type KidChapterRow, type LsChapterRow, type LsClassTasks, type LsKennzahlen, type LsRange, type LsSectionRow, type LsStatus, type LsStudentRow,
  type MyProgress, type Notice, type NoticeAction, type TalkRef, type ProblemDetail, type ProblemRef, type RangePreset, type StudentProfile, type WeekBar,
  type BlockHistoryDetail, type StudentMistakes, type ClassGrid, type GridCell, type GridFreeBlock, type KidCount, type BlockStand,
  leichtCount,
} from "../src/shared/lernstand.ts";
import type { ItemOverview, PracticeSheet, RecentItem } from "../src/shared/api-types.ts";
import { leichtIn as leichtInBlocks, lastIn as lastInBlocks, noticesInBlocks as noticesIn, nextRunningHomework as nextRunningHw, recentItemsOf } from "@schule/kern/server/lernstand-teile.ts";
import { shortQuestion, type TalkExample } from "./export.ts";
import { all, get, type AssignmentRow, type ClassRow, type Db } from "./db.ts";
import { visibleIn, type BlockCatalog, type CatalogBlock, type TaskFactory } from "./blocks.ts";
import { classCatalogStatus } from "./assign.ts";
import { classDistributedBlocks } from "./overview.ts";
import { assignmentTitle, parseOptions, partDone } from "@schule/kern/server/domain.ts";
import { localDate } from "@schule/kern/server/dashboard.ts";
import { cached, classTag } from "@schule/kern/server/cache.ts";
import type { ChapterBrief, ChapterFocus } from "@schule/kern/src/shared/chapter-focus.ts";
import { loadClassRecipients, recipientsOf } from "@schule/kern/server/audience.ts";
import { neutralTag } from "../src/shared/method-codes.ts";
import { canonicalMistakes } from "@schule/luecken/server/legacy-codes.ts";
import {
  blockStatus, blockTrio, classTrio, coverageOf, levelStatusIn, needsRefresh, groupStatus, groupStatusDetail, groupTrio, levelStatus, median, problemOf, progressOf, recurringError, RULES,
  schoolDaysBetween, type LsItem, type RoundSummary,
} from "@schule/kern/server/lernstand-rules.ts";
import { parseLog } from "@schule/luecken/server/log-compat.ts";

const DAY = 86_400_000;
/** Protokolle und Kurzstatistik werden nach 365 Tagen gelöscht – weiter zurück zeigt die Oberfläche nichts */
export const RETENTION_DAYS = 365;

// ---------------------------------------------------------------------------
// Tage, Wochen, Zeitraum

/** Kalendertag (Serverzeit) eines ISO-Zeitpunkts */
export const dayOf = (iso: string) => new Date(iso).toLocaleDateString("sv-SE");
export const addDays = (day: string, n: number) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** Montag der Woche eines Tages */
export const mondayOf = (day: string) => { const d = new Date(day + "T12:00:00Z"); return addDays(day, -((d.getUTCDay() + 6) % 7)); };
/** ISO-Kalenderwoche */
export function isoWeek(day: string): number {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7));
  const jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d.getTime() - jan4.getTime()) / DAY - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
}
/** „20.9.“ */
export const dm = (day: string | null) => { if (!day) return "–"; const [, m, d] = day.split("-"); return `${Number(d)}.${Number(m)}.`; };
const WEEKDAY = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
/** „Do 1.10.“ */
export const wdm = (day: string) => `${WEEKDAY[new Date(day + "T12:00:00Z").getUTCDay()]} ${dm(day)}`;
/** Beginn eines Tages (Serverzeit) als ISO-Zeitpunkt */
export const startIso = (day: string) => new Date(day + "T00:00:00").toISOString();

const isDay = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value + "T12:00:00Z").getTime());

/** Schuljahresbeginn: 1. August (ab August dieses, sonst des Vorjahres) */
export const schoolYearStart = (today: string) => { const [y, m] = today.split("-").map(Number); return `${m >= 8 ? y : y - 1}-08-01`; };

/** Zeitraum aus ?zeitraum=woche|jahr|4w bzw. ?von=&bis=; nie weiter zurück als die Aufbewahrungsfrist */
export function resolveRange(query: { zeitraum?: string; von?: string; bis?: string }, today: string): LsRange {
  const earliest = addDays(today, -(RETENTION_DAYS - 1));
  const clamp = (day: string) => (day < earliest ? earliest : day > today ? today : day);
  let preset: RangePreset = query.zeitraum === "4w" ? "4w" : query.zeitraum === "woche" ? "woche" : query.zeitraum === "frei" ? "frei" : "jahr";
  if (preset === "frei" && isDay(query.von)) {
    const from = clamp(query.von);
    const to = isDay(query.bis) ? clamp(query.bis) : today;
    return { from: from <= to ? from : to, to, preset };
  }
  if (preset === "frei") preset = "jahr";
  if (preset === "4w") return { from: clamp(addDays(today, -27)), to: today, preset };
  // diese Woche: ab Montag (Sonntag gehört zur Woche davor)
  if (preset === "woche") return { from: clamp(addDays(today, -((new Date(today + "T12:00:00Z").getUTCDay() + 6) % 7))), to: today, preset };
  return { from: clamp(schoolYearStart(today)), to: today, preset };
}

export const inRange = (at: string, range: LsRange) => at >= startIso(range.from) && at < startIso(addDays(range.to, 1));

// ---------------------------------------------------------------------------
// Daten laden

export interface Round {
  id: number;
  at: string;
  day: string;
  /** Übung, wenn alle Aufgaben der Runde zu einer Übung gehören (sonst null: gemischt, Serie über mehrere) */
  blockId: string | null;
  tasks: number;
  assignmentId: string | null;
  mistakes: RoundMistake[];
  /** je Übung und Stufe: Aufgaben und ohne Lösungsweg */
  per: Map<string, Map<Level, { tasks: number; ok: number; first: number }>>;
}

export interface KidData {
  items: Map<string, LsItem[]>;
  rounds: Round[];
}

export interface Student { id: string; name: string; hasLoggedIn: boolean; createdAt: string }

export interface HwUnit {
  id: string;
  title: string;
  due: string | null;
  createdAt: string;
  parts: { assignmentId: string; count: number; countBy?: "child" | "min"; blockIds: string[]; level: Level }[];
  /** einzelne Zuweisung (Link für Kinder); bei Gruppen null */
  single: boolean;
  /** Hausaufgabe an einzelne Kinder: die Empfänger; null = ganze Klasse */
  recipients: Set<string> | null;
}

const visibleId = (catalog: BlockCatalog, id: string, niveau: Niveau | null) => { const b = catalog.get(id); return !b || visibleIn(b, niveau); };

export interface Ctx {
  db: Db;
  catalog: BlockCatalog;
  now: Date;
  today: string;
  classId: string | null;
  className: string;
  grade: number | null;
  /** Kursniveau (Jahrgang 12/13): "gA" blendet eA-only-Übungen aus (visibleIn); null = alles */
  niveau: Niveau | null;
  students: Student[];
  data: Map<string, KidData>;
  /** gemeisterte Stufe je Kind und Übung (block_states) */
  mastered: Map<string, Map<string, number>>;
  /** Zeitpunkt der zuletzt neu gemeisterten Stufe je Kind und Übung (block_states.mastered_at) */
  masteredAt: Map<string, Map<string, string>>;
  distributed: string[];
  homeworkByBlock: Record<string, Homework>;
  units: HwUnit[];
  /** „Kapitel im Blick“ fest gewählt (classes.focus_chapter); null/fehlt = automatisch */
  focusChapter?: string | null;
}

const parseJson = <T>(text: string | null | undefined): T | null => {
  if (!text) return null;
  try { return JSON.parse(text) as T; } catch { return null; }
};

/** Runden der Kinder (höchstens RETENTION_DAYS zurück) als Aufgaben je Übung und Runden-Zusammenfassungen */
export function loadKidData(db: Db, catalog: BlockCatalog, userIds: readonly string[], now: Date): Map<string, KidData> {
  const out = new Map<string, KidData>();
  for (const id of userIds) out.set(id, { items: new Map(), rounds: [] });
  if (!userIds.length) return out;
  const since = new Date(now.getTime() - RETENTION_DAYS * DAY).toISOString();
  const rows = all<{ id: number; user_id: string; block_id: string | null; level: number; assignment_id: string | null; correct: number; total: number; created_at: string; items_json: string | null; mistakes_json: string | null }>(
    db,
    `SELECT id, user_id, block_id, level, assignment_id, correct, total, created_at, items_json, mistakes_json FROM results
     WHERE user_id IN (${userIds.map(() => "?").join(",")}) AND created_at >= ? ORDER BY created_at, id`,
    ...userIds, since,
  );
  for (const row of rows) {
    const kid = out.get(row.user_id)!;
    const raw = parseJson<(ItemResult & { blockId?: string })[]>(row.items_json);
    const items: { blockId: string; level: Level; ok: boolean; first: boolean }[] = [];
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (!item || typeof item !== "object" || item.twin) continue;
        const block = catalog.get(item.blockId ?? row.block_id ?? "");
        if (!block || typeof item.level !== "number") continue;
        items.push({ blockId: block.id, level: clampLevel(item.level, block.levels), ok: item.outcome === "first" || item.outcome === "second", first: item.outcome === "first" });
      }
    } else if (row.block_id && catalog.get(row.block_id)) {
      const block = catalog.get(row.block_id)!;
      const level = clampLevel(row.level, block.levels);
      for (let i = 0; i < row.total; i++) items.push({ blockId: block.id, level, ok: i < row.correct, first: i < row.correct });
    }
    const per = new Map<string, Map<Level, { tasks: number; ok: number; first: number }>>();
    for (const item of items) {
      const list = kid.items.get(item.blockId) ?? [];
      list.push({ level: item.level, ok: item.ok, first: item.first, at: row.created_at, run: row.id });
      kid.items.set(item.blockId, list);
      const byLevel = per.get(item.blockId) ?? new Map();
      const tally = byLevel.get(item.level) ?? { tasks: 0, ok: 0, first: 0 };
      tally.tasks++;
      if (item.ok) tally.ok++;
      if (item.first) tally.first++;
      byLevel.set(item.level, tally);
      per.set(item.blockId, byLevel);
    }
    kid.rounds.push({
      id: row.id,
      at: row.created_at,
      day: dayOf(row.created_at),
      blockId: per.size === 1 ? [...per.keys()][0] : null,
      tasks: Number(row.total),
      assignmentId: row.assignment_id,
      // alte Einträge ohne Kennung (nur Stichwort) zur Kennung der Übung zusammenführen (Rückfall zur Migration)
      mistakes: canonicalMistakes(per.size ? [...per.keys()] : row.block_id ? [row.block_id] : [], parseJson<RoundMistake[]>(row.mistakes_json) ?? []),
      per,
    });
  }
  return out;
}

export function loadUnits(db: Db, catalog: BlockCatalog, classIds: readonly string[]): HwUnit[] {
  if (!classIds.length) return [];
  const marks = classIds.map(() => "?").join(",");
  const rows = all<AssignmentRow & { ws_title: string | null; data_json: string | null }>(
    db,
    `SELECT a.*, w.title AS ws_title, w.data_json FROM assignments a LEFT JOIN worksheets w ON w.id = a.worksheet_id WHERE a.class_id IN (${marks}) ORDER BY a.created_at`,
    ...classIds,
  );
  const blocksOf = (row: (typeof rows)[number]): string[] => {
    const options = parseOptions(row.options_json);
    if (row.kind === "block") return (options.mix ?? [row.block_id ?? ""]).filter((id) => catalog.has(id));
    const items = parseJson<{ items?: { blockId?: unknown }[] }>(row.data_json)?.items ?? [];
    return [...new Set(items.map((item) => item.blockId).filter((id): id is string => typeof id === "string" && catalog.has(id)))];
  };
  const part = (row: (typeof rows)[number]): HwUnit["parts"][number] => {
    const options = parseOptions(row.options_json);
    return { assignmentId: row.id, count: row.count, ...(options.countBy ? { countBy: options.countBy } : {}), blockIds: blocksOf(row), level: (row.level >= 1 && row.level <= 3 ? row.level : 1) as Level };
  };
  // Teile nur aus zurückgezogenen (oder gelöschten) Übungen sehen die Kinder nicht: nicht mitzählen – sonst bliebe die
  // Hausaufgabe für immer „läuft“ bzw. „versäumt“ (wie Übersicht und MCP: server/dashboard.ts withdrawnOpenByClass)
  const visible = (row: (typeof rows)[number]) => blocksOf(row).some((id) => catalog.get(id)?.withdrawn !== true);
  // Empfänger der Teil-Hausaufgaben in einer Abfrage
  const recipients = loadClassRecipients(db, classIds);
  const units: HwUnit[] = rows.filter((row) => !row.group_id && visible(row)).map((row) => ({
    id: row.id, title: parseOptions(row.options_json).title ?? assignmentTitle(row, (id) => catalog.get(id)?.title), due: row.due_date, createdAt: row.created_at, parts: [part(row)], single: true,
    recipients: recipientsOf(recipients, row),
  }));
  const groups = all<{ id: string; title: string; due_date: string | null; created_at: string }>(
    db, `SELECT id, title, due_date, created_at FROM assignment_groups WHERE class_id IN (${marks}) ORDER BY created_at`, ...classIds,
  );
  for (const group of groups) {
    const parts = rows.filter((row) => row.group_id === group.id && visible(row)).map(part);
    if (parts.length) units.push({ id: group.id, title: group.title, due: group.due_date, createdAt: group.created_at, parts, single: false, recipients: recipients.groups.get(group.id) ?? null });
  }
  return units.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Hausaufgaben, die ein Kind wirklich hat (Klassen-HA oder als Empfänger) – Grundlage aller Zählungen je Kind */
export const unitsFor = (ctx: Ctx, kidId: string): HwUnit[] => ctx.units.filter((unit) => !unit.recipients || unit.recipients.has(kidId));

/** läuft für das Kind eine offene Hausaufgabe mit dieser Übung? (Vorschläge nicht doppeln) */
const homeworkOpenFor = (ctx: Ctx, kidId: string, blockId: string) =>
  unitsFor(ctx, kidId).some((unit) => (unit.due === null || unit.due >= ctx.today) && unit.parts.some((part) => part.blockIds.includes(blockId)));

function loadMastered(db: Db, userIds: readonly string[]): { mastered: Map<string, Map<string, number>>; masteredAt: Map<string, Map<string, string>> } {
  const mastered = new Map<string, Map<string, number>>();
  const masteredAt = new Map<string, Map<string, string>>();
  if (!userIds.length) return { mastered, masteredAt };
  for (const row of all<{ user_id: string; block_id: string; mastered: number; mastered_at: string | null }>(
    db, `SELECT user_id, block_id, mastered, mastered_at FROM block_states WHERE user_id IN (${userIds.map(() => "?").join(",")})`, ...userIds,
  )) {
    const map = mastered.get(row.user_id) ?? new Map();
    map.set(row.block_id, Number(row.mastered));
    mastered.set(row.user_id, map);
    if (row.mastered_at) {
      const at = masteredAt.get(row.user_id) ?? new Map();
      at.set(row.block_id, row.mastered_at);
      masteredAt.set(row.user_id, at);
    }
  }
  return { mastered, masteredAt };
}

/** Kontext einer Klasse: Kinder (alphabetisch), Runden, Verteiltes, Hausaufgaben */
export function classCtx(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], classId: string, now = new Date()): Ctx {
  const today = localDate(now);
  const info = get<ClassRow>(db, "SELECT * FROM classes WHERE id = ?", classId);
  const niveau = info ? effectiveLevel(info) : null;
  const students = all<{ id: string; name: string; has_logged_in: number; created_at: string }>(
    db,
    `SELECT u.id, u.name, u.has_logged_in, u.created_at FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.class_id = ? AND m.role = 'student' ORDER BY u.name COLLATE NOCASE`,
    classId,
  ).map((s) => ({ id: s.id, name: s.name, hasLoggedIn: s.has_logged_in === 1, createdAt: s.created_at }))
    .sort((a, b) => a.name.localeCompare(b.name, "de"));
  const ids = students.map((s) => s.id);
  const status = classCatalogStatus(db, catalog, classId, today);
  const homeworkByBlock: Record<string, Homework> = {};
  for (const [id, entry] of Object.entries(status.blocks)) if (entry.homework) homeworkByBlock[id] = entry.homework;
  const data = loadKidData(db, catalog, ids, now);
  // zurückgezogene Werkstatt-Übung (ready = false): bleibt „verteilt“, solange ein Kind sie geübt hat (sonst wirkt eine
  // Hausaufgabe, die lief, wie „nur frei geübt“)
  const practiced = (id: string) => [...data.values()].some((kid) => kid.items.has(id));
  const kept = (id: string) => { const b = catalog.get(id); return b?.ready !== false || (b.withdrawn === true && practiced(id)); };
  return {
    db, catalog, now, today, classId,
    className: info?.name ?? "",
    grade: info ? info.grade_override ?? info.grade : null,
    niveau,
    students,
    data,
    ...loadMastered(db, ids),
    distributed: classDistributedBlocks(db, catalog, builtinSheets, classId, today).filter((id) => kept(id) && visibleId(catalog, id, niveau)),
    homeworkByBlock,
    units: loadUnits(db, catalog, [classId]),
    focusChapter: info?.focus_chapter ?? null,
  };
}

/**
 * Kontext einer Klasse aus dem Zwischenspeicher (kern/server/cache.ts): höchstens 60 s alt, ungültig bei neuer Runde der
 * Klasse und bei jeder anderen Änderung. Geteilt, also nur lesen. Teilergebnisse (memo) bleiben damit auch zwischen den
 * Anfragen (Lernstand, Übersicht, Lob, Kinderliste) erhalten.
 */
export function cachedClassCtx(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], classId: string): Ctx {
  return cached(db, "ctx", `${classId}|${localDate(new Date())}`, [classTag(classId)], () => classCtx(db, catalog, builtinSheets, classId), { max: 6 });
}

/** Kontext für ein Kind über alle seine Klassen („Mein Fortschritt“) */
export function kidCtx(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], student: { id: string; name: string }, now = new Date()): Ctx {
  const today = localDate(now);
  const niveau = personNiveau(db, student.id);
  const classes = all<{ id: string; grade: number | null; grade_override: number | null }>(
    db, "SELECT c.id, c.grade, c.grade_override FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id = ? AND m.role = 'student' ORDER BY c.name", student.id,
  );
  const distributed = new Set<string>();
  const homeworkByBlock: Record<string, Homework> = {};
  for (const item of classes) {
    for (const id of classDistributedBlocks(db, catalog, builtinSheets, item.id, today)) distributed.add(id);
    for (const [id, entry] of Object.entries(classCatalogStatus(db, catalog, item.id, today, student.id).blocks)) {
      if (!entry.homework) continue;
      const current = homeworkByBlock[id];
      // ohne kids (Kinder sehen keine Empfängerzahl)
      if (!current || (entry.homework.open && (!current.open || (entry.homework.due ?? "9") < (current.due ?? "9")))) homeworkByBlock[id] = { open: entry.homework.open, due: entry.homework.due };
    }
  }
  const grade = classes.map((c) => c.grade_override ?? c.grade).find((g): g is number => typeof g === "number") ?? null;
  const data = loadKidData(db, catalog, [student.id], now);
  const kept = (id: string) => { const b = catalog.get(id); return b?.ready !== false || (b.withdrawn === true && data.get(student.id)?.items.has(id) === true); };
  return {
    db, catalog, now, today, classId: null, className: "", grade, niveau,
    students: [{ id: student.id, name: student.name, hasLoggedIn: true, createdAt: "" }],
    data,
    ...loadMastered(db, [student.id]),
    distributed: [...distributed].filter((id) => kept(id) && visibleId(catalog, id, niveau)),
    homeworkByBlock,
    units: loadUnits(db, catalog, classes.map((c) => c.id)),
  };
}

/**
 * Kontexte für eine Personenliste (Kennzahlen, Plan 8.2): je Kind derselbe Kontext wie kidCtx(…), aber gebündelt geladen. Runden
 * und Meisterungen aller Kinder in je einer Abfrage; „verteilt“, Zuweisungen und Hausaufgaben je beteiligter Klasse nur einmal
 * (kidCtx lädt sie je Kind neu, Faktor Klassengröße). Hausaufgaben an einzelne Kinder (Teilverteilung) werden nur für Klassen, die
 * solche haben, je Kind gelesen. Personen, die es nicht gibt, fehlen im Ergebnis. Die Kontexte teilen sich die Daten der Klassen:
 * nur lesen.
 */
export function listCtx(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], userIds: readonly string[], now = new Date()): Map<string, Ctx> {
  const out = new Map<string, Ctx>();
  const ids = [...new Set(userIds)];
  if (!ids.length) return out;
  const today = localDate(now);
  const marks = ids.map(() => "?").join(",");
  const names = new Map(all<{ id: string; name: string }>(db, `SELECT id, name FROM users WHERE id IN (${marks})`, ...ids).map((row) => [row.id, row.name]));
  const known = ids.filter((id) => names.has(id));
  if (!known.length) return out;
  const classesOf = new Map<string, { id: string; grade: number | null; grade_override: number | null }[]>();
  for (const row of all<{ user_id: string; id: string; grade: number | null; grade_override: number | null }>(
    db, `SELECT m.user_id, c.id, c.grade, c.grade_override FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id IN (${marks}) AND m.role = 'student' ORDER BY c.name`, ...ids,
  )) classesOf.set(row.user_id, [...(classesOf.get(row.user_id) ?? []), row]);
  // je Klasse einmal: verteilte Übungen, Stand der Hausaufgaben, Einheiten, Teilverteilungen
  const perClass = new Map<string, { distributed: string[]; status: ReturnType<typeof classCatalogStatus>; partial: boolean; units: HwUnit[] }>();
  const classInfo = (classId: string) => {
    let info = perClass.get(classId);
    if (!info) {
      const recipients = loadClassRecipients(db, [classId]);
      perClass.set(classId, info = {
        distributed: classDistributedBlocks(db, catalog, builtinSheets, classId, today),
        status: classCatalogStatus(db, catalog, classId, today),
        partial: recipients.assignments.size + recipients.groups.size > 0,
        units: loadUnits(db, catalog, [classId]),
      });
    }
    return info;
  };
  const dataAll = loadKidData(db, catalog, known, now);
  const masteredAll = loadMastered(db, known);
  for (const id of known) {
    const classes = classesOf.get(id) ?? [];
    const distributed = new Set<string>();
    const homeworkByBlock: Record<string, Homework> = {};
    for (const item of classes) {
      const info = classInfo(item.id);
      for (const blockId of info.distributed) distributed.add(blockId);
      for (const [blockId, entry] of Object.entries((info.partial ? classCatalogStatus(db, catalog, item.id, today, id) : info.status).blocks)) {
        if (!entry.homework) continue;
        const current = homeworkByBlock[blockId];
        if (!current || (entry.homework.open && (!current.open || (entry.homework.due ?? "9") < (current.due ?? "9")))) homeworkByBlock[blockId] = { open: entry.homework.open, due: entry.homework.due };
      }
    }
    const grade = classes.map((c) => c.grade_override ?? c.grade).find((g): g is number => typeof g === "number") ?? null;
    const niveau = personNiveau(db, id);
    const data = new Map([[id, dataAll.get(id)!]]);
    const kept = (blockId: string) => { const b = catalog.get(blockId); return b?.ready !== false || (b.withdrawn === true && data.get(id)?.items.has(blockId) === true); };
    out.set(id, {
      db, catalog, now, today, classId: null, className: "", grade, niveau,
      students: [{ id, name: names.get(id)!, hasLoggedIn: true, createdAt: "" }],
      data,
      mastered: new Map(masteredAll.mastered.has(id) ? [[id, masteredAll.mastered.get(id)!]] : []),
      masteredAt: new Map(masteredAll.masteredAt.has(id) ? [[id, masteredAll.masteredAt.get(id)!]] : []),
      distributed: [...distributed].filter((blockId) => kept(blockId) && visibleId(catalog, blockId, niveau)),
      homeworkByBlock,
      units: classes.flatMap((c) => classInfo(c.id).units).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Bausteine

export const itemsOf = (ctx: Ctx, kidId: string, blockId: string, range: LsRange | null, until?: string): LsItem[] =>
  (ctx.data.get(kidId)?.items.get(blockId) ?? []).filter((item) => (!range || inRange(item.at, range)) && (!until || item.at < until));
export const roundsOf = (ctx: Ctx, kidId: string, range: LsRange | null) => (ctx.data.get(kidId)?.rounds ?? []).filter((round) => !range || inRange(round.at, range));
/** Zeitpunkt der letzten gespeicherten Aufgabe eines Kindes an einer Übung (alle Stufen) */
export const lastItemAt = (ctx: Ctx, kidId: string, blockId: string): string | null => ctx.data.get(kidId)?.items.get(blockId)?.at(-1)?.at ?? null;
export const masteredOf = (ctx: Ctx, kidId: string, blockId: string) => ctx.mastered.get(kidId)?.get(blockId) ?? 0;
const block = (ctx: Ctx, id: string) => ctx.catalog.get(id)!;

/**
 * Teilergebnisse je Kontext genau einmal berechnen (Lastmessung: levelRounds/betterList/praiseOf/kidBlockStatus liefen je
 * Kind, Übung und Stufe mehrfach über alle Runden). Ein Kontext ändert sich nach dem Aufbau nicht; die Ergebnisse sind
 * dieselben wie ohne Zwischenspeicher und werden geteilt (nicht verändern).
 */
const memos = new WeakMap<Ctx, Map<string, unknown>>();
function memo<T>(ctx: Ctx, key: string, compute: () => T): T {
  let map = memos.get(ctx);
  if (!map) memos.set(ctx, (map = new Map()));
  if (map.has(key)) return map.get(key) as T;
  const value = compute();
  map.set(key, value);
  return value;
}
const rangeKey = (range: LsRange | null) => (range ? `${range.from}|${range.to}` : "-");

export const blockTrioFor = (ctx: Ctx, kidId: string, blockId: string, range: LsRange | null) =>
  blockTrio(itemsOf(ctx, kidId, blockId, range), block(ctx, blockId).levels, masteredOf(ctx, kidId, blockId), itemsOf(ctx, kidId, blockId, null));

/** Zahl „davon auf leicht geschafft“ für eine Liste von Übungen eines Kindes; das Trio wird nur für „auf dem Weg“ gebraucht (nur dort gibt es „leicht“) */
export const leichtIn = (ctx: Ctx, kidId: string, blocks: readonly { id: string }[], statuses: readonly string[], range: LsRange | null): number =>
  leichtInBlocks(blocks, statuses, (blockId) => blockTrioFor(ctx, kidId, blockId, range));

/** Stand einer Übung; mit `until` (Rückblick) nur nach der Regel, ohne die heutige Meisterung */
/**
 * DIE eine Definition „Übung sicher“ (und der übrigen Stände) für alle Ansichten: Zustand über alle gespeicherten Runden
 * (nicht vom gewählten Zeitraum abhängig), mit der App-Meisterung. Der Zeitraum wirkt nur auf Balkenlängen und Zählungen.
 */
export function kidBlockStatus(ctx: Ctx, kidId: string, blockId: string, _range: LsRange | null, until?: string): LsStatus {
  return memo(ctx, `status|${kidId}|${blockId}|${until ?? ""}`, () => blockStatus(itemsOf(ctx, kidId, blockId, null, until), block(ctx, blockId).levels, until ? 0 : masteredOf(ctx, kidId, blockId)));
}

export interface SectionDef { key: string; number: string; title: string; blocks: CatalogBlock[] }
export interface ChapterDef { key: string; grade: number; number: string; title: string; freeOnly: boolean; sections: SectionDef[] }

/** „Größen umrechnen – Umrechnen“ → „Größen umrechnen“ (Zusatz, der nur ein Wort wiederholt) */
export const sectionName = (title: string) => {
  const m = /^(.*\S)\s+[–-]\s+(\S+)$/.exec(title);
  return m && m[1].toLowerCase().includes(m[2].toLowerCase()) ? m[1] : title;
};

/** Kapitel/Abschnitte zu einer Menge von Übungen (Buchreihenfolge) */
export function chapterDefs(catalog: BlockCatalog, blockIds: Iterable<string>, freeOnly = false): ChapterDef[] {
  const blocks = [...new Set(blockIds)].map((id) => catalog.get(id)).filter((b): b is CatalogBlock => !!b).sort((a, b) => a.order - b.order);
  const chapters: ChapterDef[] = [];
  for (const b of blocks) {
    const key = `${b.grade}-${b.chapter}`;
    let chapter = chapters.find((c) => c.key === key);
    if (!chapter) chapters.push(chapter = { key, grade: b.grade, number: b.chapter, title: b.chapterTitle, freeOnly, sections: [] });
    const sectionKey = `${b.grade}-${b.section || b.chapter + "-" + b.sectionTitle}`;
    let section = chapter.sections.find((s) => s.key === sectionKey);
    if (!section) chapter.sections.push(section = { key: sectionKey, number: b.section, title: sectionName(b.sectionTitle), blocks: [] });
    section.blocks.push(b);
  }
  return chapters;
}

/** Kapitelschlüssel einer Übung (wie in chapterDefs) */
const chapterKeyOf = (b: CatalogBlock) => `${b.grade}-${b.chapter}`;

/** Übungen aus dem Katalog, die die Klasse üben kann */
const catalogBlockIds = (ctx: Ctx, pick: (b: CatalogBlock) => boolean): string[] =>
  [...ctx.catalog.values()].filter((b) => b.ready && !b.knobeln && visibleIn(b, ctx.niveau) && pick(b)).map((b) => b.id);

/**
 * Wahl für „Kapitel im Blick“ (Dialog „Ändern …“): alle Kapitel des Jahrgangs aus dem Katalog, auch ohne verteilte Übung,
 * dazu Kapitel mit verteilten Übungen aus anderen Jahrgängen; Reihenfolge wie im Buch. Nur frei Geübtes zählt nicht.
 */
export function focusChoices(ctx: Ctx, defs: readonly ChapterDef[]): ChapterBrief[] {
  const grades = ctx.grade != null ? [ctx.grade] : [...new Set(defs.map((c) => c.grade))];
  const ids = catalogBlockIds(ctx, (b) => !grades.length || grades.includes(b.grade));
  const own = defs.filter((c) => !c.freeOnly).flatMap((c) => chapterBlocks(c).map((b) => b.id));
  return chapterDefs(ctx.catalog, [...own, ...ids]).map((c) => ({ key: c.key, number: c.number, title: c.title, grade: c.grade }));
}

/** Kapitel der Klasse: mit verteilten Übungen; dazu Kapitel, in denen nur frei geübt wurde */
export function classChapters(ctx: Ctx, range: LsRange | null): ChapterDef[] {
  const main = chapterDefs(ctx.catalog, ctx.distributed);
  // fest gewähltes Kapitel ohne verteilte Übung (die Klasse fängt gerade damit an): mit seinen Übungen aus dem Katalog
  const fixed = ctx.focusChapter;
  if (fixed && !main.some((c) => c.key === fixed)) main.push(...chapterDefs(ctx.catalog, catalogBlockIds(ctx, (b) => chapterKeyOf(b) === fixed)));
  const keys = new Set(main.map((c) => c.key));
  const free = new Set<string>();
  for (const kid of ctx.students) {
    for (const [blockId, items] of ctx.data.get(kid.id)?.items ?? []) {
      const b = ctx.catalog.get(blockId);
      if (!b || b.knobeln || keys.has(`${b.grade}-${b.chapter}`) || !visibleIn(b, ctx.niveau)) continue;
      if (items.some((item) => !range || inRange(item.at, range))) free.add(blockId);
    }
  }
  const extra = chapterDefs(ctx.catalog, free, true);
  const order = (c: ChapterDef) => Math.min(...c.sections.flatMap((s) => s.blocks.map((b) => b.order)));
  return [...main, ...extra].sort((a, b) => order(a) - order(b));
}

export const chapterBlocks = (chapter: ChapterDef) => chapter.sections.flatMap((s) => s.blocks);

/**
 * Kapitel für EIN Kind: verteilte Übungen plus alle, die das Kind selbst geübt oder geschafft hat (frei geübt), jeweils
 * an ihrer Stelle im Buch. Damit ist die Summe der Kapitel gleich der Kopfzahl „Übungen sicher“ und der Startseite
 * (Abnahme M1). freeOnly = Kapitel ohne verteilte Übung.
 */
export function kidChapterDefs(ctx: Ctx, kidId: string): ChapterDef[] {
  const own = [...(ctx.data.get(kidId)?.items.keys() ?? []), ...[...(ctx.mastered.get(kidId) ?? new Map<string, number>()).entries()].filter(([, m]) => m > 0).map(([id]) => id)];
  // Zurückgezogene Werkstatt-Übungen (ready = false, withdrawn): bereits Geübtes bleibt sichtbar (Titel mit „zurückgezogen“)
  const shown = (id: string) => { const b = ctx.catalog.get(id); return !!b && (b.ready || b.withdrawn === true) && visibleId(ctx.catalog, id, ctx.niveau); };
  // frei Geknobeltes zählt nicht zum Kapitel (verteilt die Lehrkraft eine Knobelaufgabe, zählt sie wie jede verteilte Übung)
  const ids = new Set([...ctx.distributed.filter(shown), ...own.filter((id) => shown(id) && !ctx.catalog.get(id)?.knobeln)]);
  const distributed = new Set(ctx.distributed);
  return chapterDefs(ctx.catalog, ids).map((c) => ({ ...c, freeOnly: !chapterBlocks(c).some((b) => distributed.has(b.id)) }));
}

/** Kapitel der Klasse, für ein Kind um sein frei Geübtes in denselben Kapiteln ergänzt */
export const forKid = (ctx: Ctx, kidId: string, defs: readonly ChapterDef[]): ChapterDef[] => {
  const own = new Map(kidChapterDefs(ctx, kidId).map((c) => [c.key, c] as const));
  return defs.map((c) => (own.has(c.key) ? { ...own.get(c.key)!, freeOnly: c.freeOnly } : c));
};

/** Übungen eines Kapitels für ein Kind (Kapitel der Klasse + frei Geübtes im selben Kapitel) */
export const kidChapterBlocks = (ctx: Ctx, kidId: string, chapterKey: string | null) =>
  chapterKey ? chapterBlocks(kidChapterDefs(ctx, kidId).find((c) => c.key === chapterKey) ?? { key: "", grade: 0, number: "", title: "", freeOnly: false, sections: [] }) : [];

/** nächste offene Hausaufgabe unter den Übungen */
function openHomework(ctx: Ctx, blockIds: readonly string[]): Homework | null {
  let best: Homework | null = null;
  for (const id of blockIds) {
    const hw = ctx.homeworkByBlock[id];
    if (!hw?.open) continue;
    if (!best || (hw.due !== null && (best.due === null || hw.due < best.due))) best = hw;
  }
  return best;
}

/**
 * „Kapitel im Blick“ mit Grund (packages/kern/src/shared/chapter-focus.ts): 0. fest gewählt (nur für die Klasse, nicht je
 * Kind), 1. Kapitel mit laufender Hausaufgabe (nächster Termin), 2. das zuletzt geübte (frei Geübtes zählt nicht), 3. das erste
 */
export function chapterFocus(ctx: Ctx, chapters: readonly ChapterDef[], kidIds?: readonly string[]): ChapterFocus | null {
  if (!kidIds && ctx.focusChapter) {
    const fixed = chapters.find((c) => c.key === ctx.focusChapter);
    if (fixed) return { key: fixed.key, reason: "fixed" };
  }
  let best: { key: string; due: string; real: string | null } | null = null;
  for (const chapter of chapters) {
    const hw = openHomework(ctx, chapterBlocks(chapter).map((b) => b.id));
    if (hw) { const due = hw.due ?? "9999"; if (!best || due < best.due) best = { key: chapter.key, due, real: hw.due }; }
  }
  if (best) return { key: best.key, reason: "homework", due: best.real };
  let latest: { key: string; at: string } | null = null;
  for (const chapter of chapters) {
    if (chapter.freeOnly) continue;
    for (const b of chapterBlocks(chapter)) {
      for (const kid of kidIds ?? ctx.students.map((s) => s.id)) {
        const last = ctx.data.get(kid)?.items.get(b.id)?.at(-1)?.at;
        if (last && (!latest || last > latest.at)) latest = { key: chapter.key, at: last };
      }
    }
  }
  if (latest) return { key: latest.key, reason: "recent" };
  const first = chapters.find((c) => !c.freeOnly)?.key ?? chapters[0]?.key ?? null;
  return first ? { key: first, reason: "first" } : null;
}

/** Schlüssel des Kapitels im Blick (siehe chapterFocus) */
export const currentChapter = (ctx: Ctx, chapters: readonly ChapterDef[], kidIds?: readonly string[]): string | null =>
  chapterFocus(ctx, chapters, kidIds)?.key ?? null;

/** „Auch aktiv“: weitere Kapitel mit offener Hausaufgabe oder Runden in den letzten 7 Tagen (ohne nur frei Geübtes), Reihenfolge wie im Buch */
export function alsoActiveChapters(ctx: Ctx, chapters: readonly ChapterDef[], focusKey: string | null): ChapterBrief[] {
  const since = startIso(addDays(ctx.today, -7));
  return chapters.filter((chapter) => {
    if (chapter.key === focusKey || chapter.freeOnly) return false;
    const blocks = chapterBlocks(chapter);
    if (openHomework(ctx, blocks.map((b) => b.id))) return true;
    return ctx.students.some((kid) => blocks.some((b) => (ctx.data.get(kid.id)?.items.get(b.id)?.at(-1)?.at ?? "") >= since));
  }).map((c) => ({ key: c.key, number: c.number, title: c.title, grade: c.grade }));
}

// ---------------------------------------------------------------------------
// Hausaufgaben

export interface UnitState { state: HomeworkEntry["state"]; doneOn: string | null; progress: { done: number; need: number } | null }

/** Stand einer Hausaufgabe für ein Kind: erledigt nach denselben Regeln wie bei den Kindern (partDone), mit Tag */
export function unitState(ctx: Ctx, kidId: string, unit: HwUnit): UnitState {
  const rounds = ctx.data.get(kidId)?.rounds ?? [];
  let doneAt: string | null = null;
  let allDone = true;
  let done = 0, need = 0;
  for (const part of unit.parts) {
    let n = 0, tasks = 0, partAt: string | null = null;
    for (const round of rounds) {
      if (round.assignmentId !== part.assignmentId) continue;
      n++;
      tasks += round.tasks;
      if (!partAt && partDone({ countBy: part.countBy, count: part.count }, n, tasks)) partAt = round.at;
    }
    need += part.count;
    done += Math.min(part.count, part.countBy === "min" ? tasks : n > 0 ? part.count : 0);
    if (!partAt) allDone = false;
    else if (!doneAt || partAt > doneAt) doneAt = partAt;
  }
  const doneOn = allDone && doneAt ? dayOf(doneAt) : null;
  const progress = { done, need };
  if (doneOn) {
    if (!unit.due) return { state: "erledigt", doneOn, progress: null };
    return { state: doneOn <= unit.due ? "puenktlich" : "spaeter", doneOn, progress: null };
  }
  if (unit.due && unit.due < ctx.today) return { state: "versaeumt", doneOn: null, progress };
  return { state: "laeuft", doneOn: null, progress };
}

const unitInRange = (unit: HwUnit, range: LsRange) => {
  const day = unit.due ?? dayOf(unit.createdAt);
  return day >= range.from && dayOf(unit.createdAt) <= range.to;
};

/**
 * EINE Zählung der Hausaufgaben für Liste, Seite des Kindes, CSV und Gesprächsbogen: fällig = Termin ≤ heute; davon
 * pünktlich/später/versäumt; vorzeitig erledigte zählen erst ab ihrem Termin (heute eingeschlossen) als fällig. Regel: homeworkTally.
 */
export function homeworkSummary(entries: readonly Pick<HomeworkEntry, "due" | "state">[], today: string): HomeworkCounts {
  return homeworkTally(entries, today);
}

export function homeworkCounts(ctx: Ctx, kidId: string, range: LsRange): HomeworkCounts {
  return homeworkSummary(homeworkEntries(ctx, kidId, range), ctx.today);
}

/** only: nur Hausaufgaben, die mindestens eine dieser Übungen enthalten (z. B. die Übungen eines Kapitels) */
export function homeworkEntries(ctx: Ctx, kidId: string, range: LsRange, only?: ReadonlySet<string>): HomeworkEntry[] {
  return unitsFor(ctx, kidId).filter((u) => unitInRange(u, range) && (!only || u.parts.some((part) => part.blockIds.some((id) => only.has(id))))).map((unit) => {
    const state = unitState(ctx, kidId, unit);
    return { id: unit.id, title: unit.title, due: unit.due, createdAt: unit.createdAt, ...state };
  }).sort((a, b) => (b.due ?? "9999").localeCompare(a.due ?? "9999") || b.createdAt.localeCompare(a.createdAt));
}

// ---------------------------------------------------------------------------
// Wochen

export function weekBars(ctx: Ctx, kidId: string, range: LsRange, max: number): WeekBar[] {
  const first = mondayOf(range.from);
  const lastMonday = mondayOf(range.to);
  const weeks: WeekBar[] = [];
  for (let start = lastMonday; start >= first && weeks.length < max; start = addDays(start, -7)) weeks.unshift({ start, kw: isoWeek(start), homework: 0, free: 0 });
  for (const round of roundsOf(ctx, kidId, range)) {
    const week = weeks.find((w) => w.start === mondayOf(round.day));
    if (!week) continue;
    if (round.assignmentId) week.homework += round.tasks; else week.free += round.tasks;
  }
  return weeks;
}

// ---------------------------------------------------------------------------
// „Das fällt auf“

const firstWords = (text: string, n: number) => { const words = text.split(/\s+/); return words.length <= n ? text : words.slice(0, n).join(" ") + " …"; };
/** Reihenfolge: Pause, Fortschritt (Anlass zum Loben), Fehler, Vorschlag */
const PRIORITY: Notice["kind"][] = ["pause", "up", "err", "tip"];

/** Stichwort ohne Platzhalter und Fragezeichen („Zeile verrutscht?“ → „Zeile verrutscht“) */
export const cleanTag = (tag: string) => tag.replace(/\[\d+\]/g, "").replace(/\?+\s*$/, "").replace(/\s+/g, " ").trim();
/**
 * Stichwort für Lehrkräfte: bei Fehlerarten, die je Rechenverfahren anders heißen, das neutrale Stichwort
 * (src/shared/method-codes.ts, z. B. „Stellenübergang vergessen“ statt „Übertrag vergessen“/„Nachbarziffer nicht verringert“)
 */
export const teacherTag = (code: string | null | undefined, tag: string) => neutralTag(code) ?? cleanTag(tag);

/** Runden einer Übung und Stufe (für „Fortschritt“): je Kind und Zeitraum einmal nach (Übung, Stufe) gruppiert */
function levelRounds(ctx: Ctx, kidId: string, blockId: string, level: Level, range: LsRange): readonly RoundSummary[] {
  const index = memo(ctx, `rounds|${kidId}|${rangeKey(range)}`, () => {
    const byBlock = new Map<string, Map<Level, RoundSummary[]>>();
    for (const round of roundsOf(ctx, kidId, range)) {
      for (const [id, byLevel] of round.per) {
        for (const [lvl, tally] of byLevel) {
          const levels = byBlock.get(id) ?? new Map<Level, RoundSummary[]>();
          const list = levels.get(lvl) ?? [];
          list.push({ run: round.id, at: round.at, level: lvl, tasks: tally.tasks, ok: tally.ok, first: tally.first });
          levels.set(lvl, list);
          byBlock.set(id, levels);
        }
      }
    }
    return byBlock;
  });
  return index.get(blockId)?.get(level) ?? [];
}

function progressCandidates(ctx: Ctx, kidId: string, range: LsRange) {
  const out: { blockId: string; up: NonNullable<ReturnType<typeof progressOf>> }[] = [];
  for (const blockId of ctx.data.get(kidId)?.items.keys() ?? []) {
    const b = ctx.catalog.get(blockId);
    if (!b) continue;
    for (const level of b.levels) {
      const up = progressOf(levelRounds(ctx, kidId, blockId, level, range));
      if (up) out.push({ blockId, up });
    }
  }
  return out.sort((a, b) => b.up.delta - a.up.delta);
}

/**
 * Besser geworden (Teil von betterList): gleiche Übung und Stufe, erste gegen letzte Runde, ohne Lösungsweg gelöst –
 * mindestens 2 Runden, je mindestens 4 Aufgaben, mindestens 20 Prozentpunkte besser. Größter Zuwachs zuerst.
 */
export function improvements(ctx: Ctx, kidId: string, range: LsRange) {
  const out: { blockId: string; level: Level; first: RoundSummary; last: RoundSummary; delta: number }[] = [];
  for (const blockId of ctx.data.get(kidId)?.items.keys() ?? []) {
    const b = ctx.catalog.get(blockId);
    if (!b) continue;
    let best: (typeof out)[number] | null = null;
    for (const level of b.levels) {
      const rounds = levelRounds(ctx, kidId, blockId, level, range).filter((r) => r.tasks >= 4);
      if (rounds.length < 2) continue;
      const a = rounds[0], z = rounds[rounds.length - 1];
      const delta = z.ok / z.tasks - a.ok / a.tasks;
      if (delta >= 0.2 - 1e-9 && z.ok > a.ok && (!best || delta > best.delta)) best = { blockId, level, first: a, last: z, delta };
    }
    if (best) out.push(best);
  }
  return out.sort((x, y) => y.delta - x.delta);
}

/** k = verglichene Runden je Seite (1 = erste gegen letzte Runde); sure = Übung heute sicher (kidBlockStatus) */
export interface Better { blockId: string; level: Level; before: { ok: number; tasks: number }; now: { ok: number; tasks: number }; firstAt: string; lastAt: string; sure: boolean; k: number }

/**
 * Besser geworden – EINE Liste mit EINEM Zahlenformat („ohne Hilfe: 9 von 14 → 15 von 15“) für „Loben“, „Das fällt auf“,
 * „Hier bist du besser geworden“ und den Gesprächsbogen: zuerst die strenge Fortschritts-Regel (erste gegen letzte 2–3
 * Runden, 25 Prozentpunkte), dann erste gegen letzte Runde (20 Prozentpunkte). Eine Übung höchstens einmal. „sicher“ ist
 * der Stand heute (wie überall), nicht der Stand im Zeitraum.
 */
export function betterList(ctx: Ctx, kidId: string, range: LsRange): readonly Better[] {
  return memo(ctx, `better|${kidId}|${rangeKey(range)}`, () => computeBetterList(ctx, kidId, range));
}

function computeBetterList(ctx: Ctx, kidId: string, range: LsRange): Better[] {
  const out: Better[] = [];
  const sureNow = (blockId: string) => kidBlockStatus(ctx, kidId, blockId, null) === "sicher";
  for (const { blockId, up } of progressCandidates(ctx, kidId, range)) {
    if (out.some((o) => o.blockId === blockId)) continue;
    out.push({ blockId, level: up.level, before: up.before, now: up.now, firstAt: up.first[0].at, lastAt: up.last[up.last.length - 1].at, sure: sureNow(blockId), k: up.k });
  }
  for (const u of improvements(ctx, kidId, range)) {
    if (out.some((o) => o.blockId === u.blockId)) continue;
    out.push({ blockId: u.blockId, level: u.level, before: { ok: u.first.ok, tasks: u.first.tasks }, now: { ok: u.last.ok, tasks: u.last.tasks }, firstAt: u.first.at, lastAt: u.last.at, sure: sureNow(u.blockId), k: 1 });
  }
  return out;
}

/** Erklärung zu einem Eintrag aus betterList (welche Regel gegriffen hat) */
export const betterWhy = (u: Pick<Better, "k">) => u.k > 1
  ? `Gleiche Übung und Stufe: die letzten ${u.k} Runden mindestens ${RULES.upPoints} Prozentpunkte öfter ohne Lösungsweg gelöst als die ersten ${u.k}.`
  : "Gleiche Übung und Stufe: die letzte Runde mindestens 20 Prozentpunkte öfter ohne Lösungsweg gelöst als die erste (je mindestens 4 Aufgaben).";

export function errorCandidates(ctx: Ctx, kidId: string, range: LsRange) {
  const byBlock = new Map<string, Round[]>();
  for (const round of roundsOf(ctx, kidId, range)) if (round.blockId) (byBlock.get(round.blockId) ?? byBlock.set(round.blockId, []).get(round.blockId)!).push(round);
  const out: { blockId: string; err: NonNullable<ReturnType<typeof recurringError>> }[] = [];
  for (const [blockId, rounds] of byBlock) {
    const err = recurringError(rounds.map((round) => ({ at: round.at, level: ([...(round.per.get(blockId)?.keys() ?? [])].pop() ?? 1) as Level, mistakes: round.mistakes })));
    if (err) out.push({ blockId, err });
  }
  return out.sort((a, b) => b.err.rounds - a.err.rounds || b.err.last.localeCompare(a.err.last));
}

/** Ein wiederholter Fehler eines Kindes in einer Übung (Fehlerart) im Zeitraum */
export interface KidMistake { blockId: string; code: string; tag: string; rule: string | null; rounds: number; n: number; fixed: number; /** Runden, in denen der Fehler selbst verbessert wurde */ fixedRounds: number; last: string; level: Level }

/**
 * EINE Quelle für die häufigen Fehler eines Kindes („Das fällt auf“, „Fürs Gespräch“, Gesprächsbogen, „Runden & Fehler“):
 * dieselbe Fehlerart in mindestens `minRounds` Runden derselben Übung, nur Übungen, die noch nicht sicher sind.
 * Reihenfolge: meiste Runden, dann meiste Fehler, dann jüngste.
 */
/** Ab so vielen Runden mit derselben Fehlerart gilt ein Fehler als häufig (überall gleich) */
export const MIN_MISTAKE_ROUNDS = 2;

export function kidMistakes(ctx: Ctx, kidId: string, range: LsRange, minRounds = MIN_MISTAKE_ROUNDS): KidMistake[] {
  const byKey = new Map<string, KidMistake>();
  for (const round of roundsOf(ctx, kidId, range)) {
    if (!round.blockId) continue;
    const level = ([...(round.per.get(round.blockId)?.keys() ?? [])].pop() ?? 2) as Level;
    for (const m of round.mistakes) {
      const key = round.blockId + "|" + m.code;
      const e = byKey.get(key) ?? { blockId: round.blockId, code: m.code, tag: teacherTag(m.code, m.tag), rule: m.rule ?? null, rounds: 0, n: 0, fixed: 0, fixedRounds: 0, last: round.at, level };
      e.rounds++; e.n += m.n; e.fixed += m.fixed ?? 0; e.fixedRounds += (m.fixed ?? 0) > 0 ? 1 : 0; e.last = round.at; e.level = level;
      if (!e.rule && m.rule) e.rule = m.rule;
      byKey.set(key, e);
    }
  }
  return [...byKey.values()]
    .filter((e) => e.rounds >= minRounds && ctx.catalog.has(e.blockId) && kidBlockStatus(ctx, kidId, e.blockId, range) !== "sicher")
    .sort((a, b) => b.rounds - a.rounds || b.n - a.n || b.last.localeCompare(a.last));
}

export interface NextStep { blockId: string; title: string; level: Level; reason: string; short: string; tip: string | null; assignmentId: string | null; homework: boolean }

/**
 * Als Nächstes üben – EINE Liste für „Das könntest du noch üben“ (Kind), „Das übst du als Nächstes“ (Gesprächsbogen) und
 * den Vorschlag der Lehrkraft. Nur verteilte bzw. laufende Übungen, nie schon sichere. Reihenfolge:
 * 1) laufende Hausaufgabe, noch nicht sicher · 2) noch schwierig → leicht · 3) fast sicher auf mittel ·
 * 4) leicht geschafft, mittel noch offen. Unabhängig vom gewählten Zeitraum (Stand).
 */
export function nextSteps(ctx: Ctx, kidId: string, max: number): NextStep[] {
  const out: NextStep[] = [];
  const all: LsRange = { from: "0000-01-01", to: "9999-12-31", preset: "frei" };
  const errors = new Map(errorCandidates(ctx, kidId, all).map((e) => [e.blockId, e.err]));
  const tipFor = (id: string) => { const rule = errors.get(id)?.rule; return rule ? `Achte darauf: ${rule}` : null; };
  const add = (step: Omit<NextStep, "title" | "tip">) => {
    if (out.length >= max || out.some((o) => o.blockId === step.blockId) || !ctx.catalog.get(step.blockId)?.ready) return;
    // offene Hausaufgabe bleibt drin, auch wenn die Übung schon sicher ist (wie „Dein nächster Schritt“ auf der Startseite)
    if (!step.homework && kidBlockStatus(ctx, kidId, step.blockId, null) === "sicher") return;
    out.push({ ...step, title: block(ctx, step.blockId).title, tip: tipFor(step.blockId) });
  };
  // offene Hausaufgaben nach Termin (früheste zuerst, ohne Termin zuletzt) – dieselbe Reihenfolge wie die Startseite des Kindes
  const openUnits = unitsFor(ctx, kidId)
    .filter((u) => (u.due === null || u.due >= ctx.today) && unitState(ctx, kidId, u).state === "laeuft")
    .sort((a, b) => (a.due ?? "9999-12-31").localeCompare(b.due ?? "9999-12-31"));
  for (const unit of openUnits) {
    for (const part of unit.parts) for (const id of part.blockIds) {
      add({ blockId: id, level: part.level, homework: true, assignmentId: unit.single ? unit.id : null,
        reason: unit.due ? `Gehört zur Hausaufgabe bis ${wdm(unit.due)}` : "Gehört zu einer Hausaufgabe.", short: unit.due ? `Hausaufgabe bis ${dm(unit.due)}` : "Hausaufgabe" });
    }
  }
  const distributed = ctx.distributed.filter((id) => ctx.catalog.get(id));
  const lastAt = (id: string) => itemsOf(ctx, kidId, id, null).at(-1)?.at ?? "";
  const practiced = distributed.filter((id) => itemsOf(ctx, kidId, id, null).length > 0).sort((a, b) => lastAt(b).localeCompare(lastAt(a)));
  for (const id of practiced) {
    if (kidBlockStatus(ctx, kidId, id, null) !== "hilfe") continue;
    const level = block(ctx, id).levels[0];
    const multi = block(ctx, id).levels.length > 1; // nur eine Stufe: keine „leicht“-Wörter
    add({ blockId: id, level, homework: false, assignmentId: null, reason: multi ? `Hier üben wir noch. Fang mit ${LEVEL_NAME[level]} an.` : "Hier üben wir noch. Übe mit dem Tipp weiter.", short: multi ? `erst ${LEVEL_NAME[level]}, mit dem Tipp` : "mit dem Tipp weiterüben" });
  }
  for (const id of practiced) {
    const b = block(ctx, id);
    if (!b.levels.includes(2)) continue;
    const mid = itemsOf(ctx, kidId, id, null).filter((i) => i.level === 2).slice(-RULES.window);
    if (mid.length >= 5 && mid.filter((i) => i.ok).length / mid.length >= 0.6) add({ blockId: id, level: 2, homework: false, assignmentId: null, reason: "Du warst schon nah dran. Noch ein paar Runden, dann sitzt es.", short: "fast sicher, noch ein paar Runden mittel" });
  }
  for (const id of practiced) {
    const b = block(ctx, id);
    if (!b.levels.includes(2)) continue;
    const all = itemsOf(ctx, kidId, id, null);
    // leicht sicher nach der Lernstand-Regel (nicht mehr „einmal gemeistert“), mittel noch nie versucht
    if (levelStatusIn(all, 1, b.levels, masteredOf(ctx, kidId, id)) !== "sicher" || all.some((i) => i.level === 2)) continue;
    add({ blockId: id, level: 2, homework: false, assignmentId: null, reason: "leicht klappt schon, jetzt mittel.", short: "leicht klappt schon, jetzt mittel" });
  }
  return out;
}

function suggestion(ctx: Ctx, kidId: string, range: LsRange): Notice | null {
  // Vorschlag = erster Eintrag aus nextSteps, der nicht schon als Hausaufgabe läuft (gleiche Liste wie Kind und Bogen)
  const step = nextSteps(ctx, kidId, 4).find((n) => !n.homework && !homeworkOpenFor(ctx, kidId, n.blockId));
  if (step) {
    const items = itemsOf(ctx, kidId, step.blockId, range);
    const level = items.filter((i) => i.level === step.level);
    const multi = block(ctx, step.blockId).levels.length > 1; // Übungen mit einer Stufe nennen keine Stufe
    const lw = multi ? `${LEVEL_NAME[step.level]}` : "";
    const lwPre = multi ? `${LEVEL_NAME[step.level]}: ` : "";
    return {
      kind: "tip", words: level.length ? (multi ? `${lw} noch einmal` : "noch einmal") : (multi ? `jetzt ${lw}` : "jetzt verteilen"),
      text: level.length ? `${step.title}${multi ? `, ${lw}` : ""}, noch einmal verteilen` : `${step.title}:${multi ? ` jetzt ${lw}` : " jetzt"} verteilen`,
      block: step.title, facts: [step.short, level.length ? `${lwPre}${level.filter((i) => i.ok).length} von ${level.length} ohne Lösungsweg` : `${multi ? `${lw} ` : ""}noch nicht geübt`],
      detail: step.reason,
      why: "Gleiche Liste wie „Das könntest du noch üben“ beim Kind: nur verteilte Übungen, die noch nicht sicher sind.",
      action: { type: "assign", blockId: step.blockId, level: step.level, label: "Verteilen …", note: practiceNote(block(ctx, step.blockId), step.level) },
    };
  }
  return oldSuggestion(ctx, kidId, range);
}

function oldSuggestion(ctx: Ctx, kidId: string, range: LsRange): Notice | null {
  // nur verteilte Übungen (Kritik: nie Vorschläge zu Übungen, die die Klasse gar nicht bekommen hat)
  const blocks = [...(ctx.data.get(kidId)?.items.keys() ?? [])].filter((id) => ctx.distributed.includes(id)).map((id) => ctx.catalog.get(id)).filter((b): b is CatalogBlock => !!b?.ready);
  const lastAt = (id: string) => itemsOf(ctx, kidId, id, range).at(-1)?.at ?? "";
  blocks.sort((a, b) => lastAt(b.id).localeCompare(lastAt(a.id)));
  // a) noch schwierig, keine laufende Hausaufgabe → leicht noch einmal
  for (const b of blocks) {
    const items = itemsOf(ctx, kidId, b.id, range);
    if (blockStatus(items, b.levels, masteredOf(ctx, kidId, b.id)) !== "hilfe" || homeworkOpenFor(ctx, kidId, b.id)) continue;
    const easy = items.filter((i) => i.level <= 2).slice(-RULES.window);
    const level = b.levels[0];
    const multi = b.levels.length > 1;
    return {
      kind: "tip", words: multi ? `${LEVEL_NAME[level]} wiederholen` : "wiederholen", text: `${b.title}${multi ? `, ${LEVEL_NAME[level]}` : ""}, noch einmal verteilen`,
      block: b.title, facts: [`${multi ? `${LEVEL_NAME[level]} ` : ""}noch einmal verteilen`, `zuletzt ${easy.filter((i) => i.ok).length} von ${easy.length} ohne Lösungsweg`],
      detail: `In den letzten ${easy.length} Aufgaben (leicht/mittel) ${easy.filter((i) => i.ok).length} ohne Lösungsweg gelöst.`,
      why: "Die Übung steht auf „noch schwierig“, und gerade läuft keine Hausaufgabe dazu.",
      action: { type: "assign", blockId: b.id, level, label: "Verteilen …", note: practiceNote(b, level) },
    };
  }
  // b) leicht gemeistert, mittel geübt, aber nicht sicher, seit 14 Tagen nicht geübt → mittel noch einmal
  for (const b of blocks) {
    if (!b.levels.includes(2)) continue;
    const items = itemsOf(ctx, kidId, b.id, range);
    const easy = items.filter((i) => i.level === 1), mid = items.filter((i) => i.level === 2);
    const easyDone = levelStatus(easy) === "sicher";
    const last = items.at(-1)?.at;
    if (!easyDone || !mid.length || levelStatus(mid) === "sicher" || !last || ctx.now.getTime() - new Date(last).getTime() < RULES.staleDays * DAY) continue;
    return {
      kind: "tip", words: "mittel wiederholen", text: `${b.title}, mittel, noch einmal verteilen`,
      block: b.title, facts: ["mittel noch einmal verteilen", `mittel ${mid.filter((i) => i.ok).length} von ${mid.length} · zuletzt ${dm(dayOf(last))}`],
      detail: `Mittel: ${mid.filter((i) => i.ok).length} von ${mid.length} Aufgaben ohne Lösungsweg, zuletzt geübt am ${dm(dayOf(last))}`,
      why: "Leicht gemeistert, mittel geübt, aber noch nicht sicher und seit mindestens 14 Tagen nicht geübt.",
      action: { type: "assign", blockId: b.id, level: 2, label: "Verteilen …", note: practiceNote(b, 2) },
    };
  }
  // c) mittel sicher, schwer nie versucht – und bei mehreren Übungen schon mittel sicher
  const midSure = blocks.filter((b) => b.levels.includes(2) && levelStatus(itemsOf(ctx, kidId, b.id, range).filter((i) => i.level === 2)) === "sicher");
  if (midSure.length >= 2) {
    for (const b of midSure) {
      if (!b.levels.includes(3) || itemsOf(ctx, kidId, b.id, range).some((i) => i.level === 3)) continue;
      return {
        kind: "tip", words: "schwer freigeben", text: `${b.title}: schwer freigeben`,
        block: b.title, facts: ["schwer freigeben", "mittel sicher · schwer nie versucht"],
        detail: `Mittel sicher, schwer noch nie versucht. Mittel sicher bei ${midSure.length} Übungen.`,
        why: "Mittel sicher, schwer nie versucht, und bei mehreren Übungen schon mittel sicher.",
        action: { type: "assign", blockId: b.id, level: 3, label: "Verteilen …", note: "Probier die Stufe schwer." },
      };
    }
  }
  return null;
}

/** Häufigster aktueller Fehler eines Kindes (letzte Runde höchstens 21 Tage her): EINE Quelle für „Fürs Gespräch“ und „Das fällt auf“ */
export function topMistake(ctx: Ctx, kidId: string, range: LsRange): KidMistake | undefined {
  return kidMistakes(ctx, kidId, range).find((e) => ctx.now.getTime() - new Date(e.last).getTime() <= 21 * DAY);
}

export function kidNotices(ctx: Ctx, kid: Student, range: LsRange): Notice[] {
  const out: Notice[] = [];
  const rounds = ctx.data.get(kid.id)?.rounds ?? [];
  const lastDay = rounds.at(-1)?.day ?? null;
  const pauseWhy = "Nie angemeldet oder länger als 7 Schultage nicht geübt.";
  if (!kid.hasLoggedIn) {
    out.push({ kind: "pause", words: "Noch nie angemeldet", text: "Noch nie angemeldet.", facts: ["noch nie angemeldet"], detail: "Das Konto ist angelegt, aber noch nie benutzt worden.", why: pauseWhy, action: { type: "none" } });
  } else if (!lastDay) {
    out.push({ kind: "pause", words: "noch nie geübt", text: "Angemeldet, aber noch nichts geübt.", facts: ["angemeldet, noch keine Runde"], detail: "Es gibt noch keine Runde.", why: pauseWhy, action: { type: "none" } });
  } else {
    const days = schoolDaysBetween(lastDay, ctx.today);
    if (days > RULES.pauseSchoolDays) out.push({ kind: "pause", words: `zuletzt ${dm(lastDay)}`, text: `Seit ${dm(lastDay)} nicht geübt.`, facts: [`zuletzt ${dm(lastDay)} · ${days} Schultage`], detail: `${days} Schultage ohne Runde.`, why: pauseWhy, action: { type: "none" } });
  }
  // häufigster Fehler (dieselbe Quelle wie „Fürs Gespräch“ und der Gesprächsbogen), nur solange er aktuell ist (letzte Runde höchstens 21 Tage her)
  const top = topMistake(ctx, kid.id, range);
  if (top) {
    const b = block(ctx, top.blockId);
    const tag = top.tag;
    out.push({
      kind: "err", words: firstWords(tag, 4), text: `${b.title}: „${tag}“`,
      block: b.title, facts: [`„${tag}“ · in ${top.rounds} Runden${b.levels.length > 1 ? ` · ${LEVEL_NAME[top.level]}` : ""}`, `zuletzt ${dm(dayOf(top.last))} · ${top.fixed}× selbst verbessert`],
      detail: `„${tag}“ in ${top.rounds} Runden${b.levels.length > 1 ? ` (Stufe ${LEVEL_NAME[top.level]})` : ""} · zuletzt ${dm(dayOf(top.last))} · ${top.fixed} von ${top.n} Mal selbst verbessert${top.rule ? ` · Regel: ${top.rule}` : ""}`,
      why: "Derselbe Fehler in mindestens 2 Runden einer Übung, die noch nicht sicher ist; angezeigt wird der häufigste. Einzelne Fehler stehen hier nicht.",
      action: { type: "runs", blockId: top.blockId, label: "Runden ansehen" },
    });
  }
  // wer nicht übt, braucht eine Erinnerung – keine weitere Übung
  const pausing = out.some((n) => n.kind === "pause");
  const tip = pausing
    ? (kid.hasLoggedIn ? { kind: "tip" as const, words: "ans Üben erinnern", text: "Ans Üben erinnern", block: undefined, facts: [lastDay ? `zuletzt geübt ${dm(lastDay)}` : "noch keine Runde"], detail: "Solange nicht geübt wird, hilft eine weitere Übung nicht.", why: "Pause: erst erinnern, dann verteilen.", action: { type: "none" as const } } : null)
    : suggestion(ctx, kid.id, range);
  if (tip) out.push(tip);
  const up = betterList(ctx, kid.id, range)[0];
  if (up) {
    const b = block(ctx, up.blockId);
    const { k, before, now, level } = up;
    const span = `${dm(dayOf(up.firstAt))} → ${dm(dayOf(up.lastAt))}`;
    const sides = k > 1 ? [`erste ${k} Runden`, `letzte ${k} Runden`] : ["erste Runde", "letzte Runde"];
    out.push({
      kind: "up", words: b.levels.length > 1 ? (up.sure ? `sicher auf ${LEVEL_NAME[level]} ✓` : `${LEVEL_NAME[level]} besser`) : (up.sure ? "sicher ✓" : "besser"),
      block: b.title, facts: [`${b.levels.length > 1 ? `${LEVEL_NAME[level]}: ` : ""}${before.ok} von ${before.tasks} → ${now.ok} von ${now.tasks}`, `${span}${up.sure ? " · jetzt sicher" : ""}`],
      text: `${b.title}${b.levels.length > 1 ? `, ${LEVEL_NAME[level]}` : ""}: ${up.sure ? "jetzt sicher" : "deutlich besser"}`,
      detail: `Ohne Lösungsweg: ${sides[0]} ${before.ok} von ${before.tasks} Aufgaben → ${sides[1]} ${now.ok} von ${now.tasks} (${span}).`,
      why: betterWhy(up),
      action: { type: "runs", blockId: up.blockId, label: "Runden ansehen" },
    });
  }
  // neu sicher geworden (Grundlage von „Loben“, dort erst ab mehreren Übungen) – ohne eigene Zeile, damit Fehler/Vorschlag sichtbar bleiben
  const since = praiseSince(ctx);
  const fresh = praiseOf(ctx, kid.id).filter((p) => p.kind === "sicher" && p.blockId !== up?.blockId);
  if (fresh.length) {
    const titles = fresh.map((p) => p.title);
    const list = titles.length <= 3 ? titles.join(", ") : `${titles.slice(0, 3).join(", ")} und ${titles.length - 3} weitere`;
    const freshWhy = `Seit ${wdm(since)} sicher geworden (nach der Regel oder durch Meistern von mittel/schwer).`;
    const existing = out.find((n) => n.kind === "up");
    if (existing) {
      existing.facts = [...existing.facts.slice(0, 1), `außerdem neu sicher: ${list}`];
      existing.detail += ` Außerdem seit ${wdm(since)} neu sicher: ${titles.join(", ")}.`;
      existing.why += ` ${freshWhy}`;
    } else {
      out.push({
        kind: "up", words: titles.length === 1 ? "neu sicher" : `${titles.length} Übungen neu sicher`,
        block: titles.length === 1 ? titles[0] : undefined,
        text: `Seit ${wdm(since)} neu sicher: ${list}`,
        facts: [titles.length === 1 ? `seit ${wdm(since)} sicher geworden` : list, `seit ${wdm(since)}`].slice(0, titles.length === 1 ? 1 : 2),
        detail: `Seit ${wdm(since)} sicher geworden: ${titles.join(", ")}.`,
        why: freshWhy,
        action: { type: "runs", blockId: fresh[0].blockId, label: "Runden ansehen" },
      });
    }
  }
  return out.sort((a, b) => PRIORITY.indexOf(a.kind) - PRIORITY.indexOf(b.kind));
}

// ---------------------------------------------------------------------------
// Klasse: Kennzahlen, Kapitel, häufige Fehler

/** Zeitfenster zum Loben: seit Montag der letzten Woche (letzte volle Woche und die laufende) */
export const praiseSince = (ctx: Ctx) => addDays(mondayOf(ctx.today), -7);

/** Pseudo-Übung des Fleiß-Anlasses „viel geübt“ (keine echte Übung im Katalog) */
export const FLEISS_ID = "@fleiss";

/**
 * Fleiß: in den letzten 7 Tagen an mindestens RULES.praiseDays verschiedenen Tagen oder mit mindestens RULES.praiseTasks
 * Aufgaben geübt (Ferien egal). Liefert den Titel des Anlasses („diese Woche an 4 Tagen geübt“) oder null.
 */
export function diligenceOf(ctx: Ctx, kidId: string): string | null {
  const { days, tasks } = diligenceDetail(ctx, kidId);
  if (days >= RULES.praiseDays) return `an ${days} der letzten 7 Tage geübt`;
  if (tasks >= RULES.praiseTasks) return `${tasks} Aufgaben in den letzten 7 Tagen geübt`;
  return null;
}

/** Übungstage und Aufgaben in den letzten 7 Tagen (Grundlage von diligenceOf und der Lob-Gründe „Tage“ / „Aufgaben“) */
export function diligenceDetail(ctx: Ctx, kidId: string): { days: number; tasks: number } {
  const from = addDays(ctx.today, -6);
  const rounds = (ctx.data.get(kidId)?.rounds ?? []).filter((r) => r.day >= from && r.day <= ctx.today);
  return { days: new Set(rounds.map((r) => r.day)).size, tasks: rounds.reduce((n, r) => n + r.tasks, 0) };
}

/**
 * Anlässe zum Loben – EINE Funktion für Kennzahl, Filter der Kinderliste und Seite des Kindes: eine Übung wurde im
 * Zeitfenster nach der Lernstand-Regel sicher oder zeigt einen „Fortschritt“ mit Runden im
 * Zeitfenster.
 */
export function praiseOf(ctx: Ctx, kidId: string): readonly PraiseReason[] {
  return memo(ctx, `praise|${kidId}`, () => computePraiseOf(ctx, kidId));
}

type PraiseReason = { blockId: string; title: string; kind: "sicher" | "besser" | "fleiss" };

function computePraiseOf(ctx: Ctx, kidId: string): PraiseReason[] {
  const since = praiseSince(ctx);
  const sinceIso = startIso(since);
  const out: PraiseReason[] = [];
  for (const blockId of ctx.data.get(kidId)?.items.keys() ?? []) {
    const b = ctx.catalog.get(blockId);
    if (!b || kidBlockStatus(ctx, kidId, blockId, null) !== "sicher") continue;
    const ruleNew = kidBlockStatus(ctx, kidId, blockId, null, startIso(addDays(ctx.today, 1))) === "sicher" && kidBlockStatus(ctx, kidId, blockId, null, sinceIso) !== "sicher";
    // nur die Lernstand-Regel: „neu sicher“ = heute sicher, vor dem Zeitfenster noch nicht (nicht mehr „einmal gemeistert“)
    if (ruleNew) out.push({ blockId, title: b.title, kind: "sicher" });
  }
  const all: LsRange = { from: "0000-01-01", to: "9999-12-31", preset: "frei" };
  for (const up of betterList(ctx, kidId, all)) {
    if (out.some((p) => p.blockId === up.blockId)) continue;
    if (up.lastAt >= sinceIso) out.push({ blockId: up.blockId, title: block(ctx, up.blockId).title, kind: "besser" });
  }
  const fleiss = diligenceOf(ctx, kidId);
  if (fleiss) out.push({ blockId: FLEISS_ID, title: fleiss, kind: "fleiss" });
  return out;
}

export function kennzahlen(ctx: Ctx): LsKennzahlen {
  const thisMonday = mondayOf(ctx.today);
  const lastMonday = addDays(thisMonday, -7);
  const practiced = ctx.students.filter((kid) => (ctx.data.get(kid.id)?.rounds ?? []).some((r) => r.day >= lastMonday && r.day < thisMonday)).length;

  const open = ctx.units.filter((u) => u.due === null || u.due >= ctx.today);
  const next = open.filter((u) => u.due !== null).sort((a, b) => a.due!.localeCompare(b.due!))[0];
  // Teil-Hausaufgabe: nur die Empfänger zählen
  const nextKids = next ? ctx.students.filter((kid) => !next.recipients || next.recipients.has(kid.id)) : [];
  const nextInfo = next ? {
    title: next.title, due: next.due!, total: nextKids.length,
    done: nextKids.filter((kid) => { const s = unitState(ctx, kid.id, next).state; return s === "puenktlich" || s === "spaeter" || s === "erledigt"; }).length,
  } : null;

  let blocks = 0, sure = 0, fleiss = 0;
  const kids = new Map<string, string[]>();
  for (const kid of ctx.students) {
    const praise = praiseOf(ctx, kid.id);
    if (!praise.length) continue;
    blocks += praise.length;
    sure += praise.filter((p) => p.kind === "sicher").length;
    fleiss += praise.filter((p) => p.kind === "fleiss").length;
    kids.set(kid.id, praise.map((p) => `${p.title} (${p.kind === "sicher" ? "jetzt sicher" : p.kind === "fleiss" ? "viel geübt" : "besser"})`));
  }

  const followUp: LsKennzahlen["followUp"] = [];
  for (const kid of ctx.students) {
    const last = ctx.data.get(kid.id)?.rounds.at(-1)?.day ?? null;
    if (!kid.hasLoggedIn) followUp.push({ studentId: kid.id, name: kid.name, since: null, never: true });
    else if (!last) followUp.push({ studentId: kid.id, name: kid.name, since: null, never: false });
    else if (schoolDaysBetween(last, ctx.today) > RULES.pauseSchoolDays) followUp.push({ studentId: kid.id, name: kid.name, since: last, never: false });
  }
  return { kw: isoWeek(lastMonday), practiced, students: ctx.students.length, homework: { open: open.length, next: nextInfo }, newSure: { since: praiseSince(ctx), blocks, sure, better: blocks - sure - fleiss, fleiss, kids: kids.size, names: ctx.students.filter((s) => kids.has(s.id)).map((s) => ({ studentId: s.id, name: s.name, blocks: kids.get(s.id)! })) }, followUp };
}

const kidItemMaps = (ctx: Ctx, blocks: readonly CatalogBlock[], range: LsRange) =>
  ctx.students.map((kid) => ({
    items: new Map(blocks.map((b) => [b.id, itemsOf(ctx, kid.id, b.id, range)] as const)),
    state: new Map(blocks.map((b) => [b.id, itemsOf(ctx, kid.id, b.id, null)] as const)),
    mastered: ctx.mastered.get(kid.id),
  }));

/** letzte Runden eines Kindes an einer Übung (für Fehlerarten) */
const recentRounds = (ctx: Ctx, kidId: string, blockId: string, range: LsRange) =>
  roundsOf(ctx, kidId, range).filter((r) => r.blockId === blockId).slice(-RULES.errRounds);

function blockProblem(ctx: Ctx, b: CatalogBlock, range: LsRange) {
  return problemOf({
    levels: b.levels,
    kids: ctx.students.filter((kid) => kidBlockStatus(ctx, kid.id, b.id, range) !== "sicher").map((kid) => ({
      id: kid.id,
      items: itemsOf(ctx, kid.id, b.id, range),
      mistakes: recentRounds(ctx, kid.id, b.id, range).map((r) => r.mistakes),
    })),
  });
}

/** betroffene Kinder einer Problemstelle (IDs, alphabetisch; leer = keine Problemstelle) – für MCP „betroffene“ */
export function problemKids(ctx: Ctx, blockId: string, range: LsRange): string[] {
  const b = ctx.catalog.get(blockId);
  const problem = b ? blockProblem(ctx, b, range) : null;
  return problem ? ctx.students.filter((s) => problem.kids.has(s.id)).map((s) => s.id) : [];
}

function topProblems(ctx: Ctx, blocks: readonly CatalogBlock[], range: LsRange, cache: Map<string, ProblemRef | null>): ProblemRef[] {
  const refs: ProblemRef[] = [];
  for (const b of blocks) {
    if (!cache.has(b.id)) {
      const p = blockProblem(ctx, b, range);
      cache.set(b.id, p ? { blockId: b.id, title: b.title, kids: p.kids.size, why: p.low >= RULES.problemKids ? "quote" : "fehler", level: p.level } : null);
    }
    const ref = cache.get(b.id);
    if (ref) refs.push(ref);
  }
  // alle, nach betroffenen Kindern – die Oberfläche zeigt zwei und „+n“ für den Rest
  return refs.sort((a, b) => b.kids - a.kids || a.title.localeCompare(b.title, "de"));
}

/** Kinder je Stand über verteilte Übungen (Abschnitt: all = jede geübte sicher, wie auf der Seite des Kindes) */
function kidCount(ctx: Ctx, blocks: readonly CatalogBlock[], range: LsRange, all: boolean): KidCount {
  const count: KidCount = { sicher: 0, weg: 0, hilfe: 0, offen: 0 };
  for (const kid of ctx.students) count[groupStatus(blocks.map((b) => kidBlockStatus(ctx, kid.id, b.id, range)), { all })]++;
  return count;
}

/** Kinder mit mindestens einer Übung „noch schwierig“ in diesen Übungen */
function hardKids(ctx: Ctx, blocks: readonly { id: string }[], range: LsRange): number {
  return ctx.students.filter((kid) => blocks.some((b) => kidBlockStatus(ctx, kid.id, b.id, range) === "hilfe")).length;
}

export function buildClassLernstand(ctx: Ctx, range: LsRange): ClassLernstand {
  const defs = classChapters(ctx, range);
  const cache = new Map<string, ProblemRef | null>();
  const chapters: LsChapterRow[] = defs.map((chapter) => {
    const blocks = chapterBlocks(chapter);
    const sections: LsSectionRow[] = chapter.sections.map((section) => ({
      key: section.key, number: section.number, title: section.title, blockIds: section.blocks.map((b) => b.id),
      homework: openHomework(ctx, section.blocks.map((b) => b.id)),
      trio: classTrio(kidItemMaps(ctx, section.blocks, range), section.blocks),
      kids: kidCount(ctx, section.blocks, range, true),
      hardInBlocks: hardKids(ctx, section.blocks, range),
      // alle Problemstellen des Abschnitts – die Oberfläche zeigt eine und „+n“ (Kritik: sonst wirkt die Tabelle wie ein Alarm)
      problems: topProblems(ctx, section.blocks, range, cache),
    }));
    return {
      key: chapter.key, grade: chapter.grade, number: chapter.number, title: chapter.title, blockIds: blocks.map((b) => b.id), freeOnly: chapter.freeOnly,
      homework: openHomework(ctx, blocks.map((b) => b.id)),
      trio: classTrio(kidItemMaps(ctx, blocks, range), blocks),
      kids: kidCount(ctx, blocks, range, false),
      hardInBlocks: hardKids(ctx, blocks, range),
      problems: topProblems(ctx, blocks, range, cache),
      sections,
    };
  });
  const focus = chapterFocus(ctx, defs);
  return { range, kennzahlen: kennzahlen(ctx), chapters, currentChapter: focus?.key ?? null, focus, alsoActive: alsoActiveChapters(ctx, defs, focus?.key ?? null), focusChoices: focusChoices(ctx, defs), students: ctx.students.length };
}

/** Beispielaufgabe mit typischer falscher Antwort zu einem Fehlercode – aus dem Generator, nie die Eingabe eines Kindes */
export function mistakeExample(makeTask: TaskFactory | undefined, blockId: string, level: Level, code: string, taskShort: (task: unknown) => string, codeOf: (m: { code?: string; tag?: string }) => string | null): ProblemMistake["example"] {
  if (!makeTask) return null;
  let plain: string | null = null;
  for (let seed = 1; seed <= 40; seed++) {
    const task = makeTask(blockId, level, seed);
    if (!task) continue;
    plain ??= taskShort(task);
    let found: { wrong: string; right: string } | null = null;
    const walk = (node: unknown) => {
      if (found || !node || typeof node !== "object") return;
      if (Array.isArray(node)) { node.forEach(walk); return; }
      const obj = node as Record<string, unknown>;
      if (Array.isArray(obj.mistakes) && "answer" in obj) {
        for (const m of obj.mistakes as Record<string, unknown>[]) {
          if (!m || codeOf(m as { code?: string; tag?: string }) !== code) continue;
          const wrong = m.value ?? m.term ?? m.equation ?? m.interval;
          const options = Array.isArray(obj.options) ? obj.options : null;
          const pick = (v: unknown) => (options && typeof v === "number" && typeof options[v] === "string" ? options[v] as string : typeof v === "number" ? v.toLocaleString("de-DE") : typeof v === "string" ? v : null);
          const w = m.option !== undefined ? pick(m.option) : pick(wrong);
          const r = pick(obj.answer);
          if (w && r) { found = { wrong: w, right: r }; return; }
        }
      }
      for (const value of Object.values(obj)) walk(value);
    };
    walk(task);
    if (found) return { task: taskShort(task).replace(/\s*\[\d+\]\s*/g, " … "), ...(found as { wrong: string; right: string }) };
  }
  return plain ? { task: plain.replace(/\s*\[\d+\]\s*/g, " … "), wrong: null, right: null } : null;
}

type ProblemMistake = ProblemDetail["mistakes"][number];

export function buildProblem(ctx: Ctx, blockId: string, range: LsRange, example: (level: Level, code: string) => ProblemMistake["example"]): ProblemDetail | null {
  const b = ctx.catalog.get(blockId);
  if (!b) return null;
  const problem = blockProblem(ctx, b, range);
  let level: Level = problem?.level ?? (b.levels.includes(2) ? 2 : b.levels[0]);
  const trio = classTrio(kidItemMaps(ctx, [b], range), [b]);
  const low = problem?.low ?? 0;
  const byCode = new Map<string, { tag: string; rule: string | null; kids: Set<string>; count: number; level: Level }>();
  // nur die letzten 4 Runden je Kind und nur Kinder, die die Übung noch nicht sicher können (sonst Widerspruch zu „sicher“)
  // gibt es eine Problemstelle, zählen nur deren Kinder (dieselbe Zahl wie am Knopf)
  const levelCount = new Map<Level, number>();
  for (const kid of ctx.students) {
    if (kidBlockStatus(ctx, kid.id, blockId, range) === "sicher") continue;
    if (problem && !problem.kids.has(kid.id)) continue;
    for (const round of recentRounds(ctx, kid.id, blockId, range)) {
      for (const lv of round.per.get(blockId)?.keys() ?? []) levelCount.set(lv, (levelCount.get(lv) ?? 0) + 1);
      for (const m of round.mistakes) {
        const entry = byCode.get(m.code) ?? { tag: teacherTag(m.code, m.tag), rule: m.rule ?? null, kids: new Set<string>(), count: 0, level: ([...(round.per.get(blockId)?.keys() ?? [])].pop() ?? level) as Level };
        entry.kids.add(kid.id);
        entry.count += m.n;
        if (!entry.rule && m.rule) entry.rule = m.rule;
        byCode.set(m.code, entry);
      }
    }
  }
  // Stufe für „Wiederholen“: die, auf der es hakt (unter 50 %), sonst die, auf der die betroffenen Runden liefen
  if (!problem?.low && levelCount.size) level = [...levelCount.entries()].sort((x, y) => y[1] - x[1])[0][0];
  const names = new Map(ctx.students.map((s) => [s.id, s.name]));
  const mistakes = [...byCode.entries()].sort((a, b) => b[1].kids.size - a[1].kids.size || b[1].count - a[1].count).slice(0, 3).map(([code, entry]): ProblemMistake => ({
    code, tag: entry.tag, rule: entry.rule, kids: entry.kids.size, count: entry.count,
    example: example(entry.level, code),
    names: [...entry.kids].map((id) => names.get(id) ?? "?").sort((x, y) => x.localeCompare(y, "de")),
    studentIds: [...entry.kids],
  }));
  // betroffene Kinder (für „Als Hausaufgabe für diese Kinder …“): die der Problemstelle, sonst die mit den Fehlern
  const affected = new Set<string>(problem ? problem.kids : []);
  if (!problem) for (const entry of mistakes) for (const id of entry.studentIds ?? []) affected.add(id);
  const studentIds = ctx.students.filter((s) => affected.has(s.id)).map((s) => s.id);
  return {
    blockId, title: b.title, place: (b.section ? `${b.section} ${b.sectionTitle}` : `Kapitel ${b.chapter} ${b.sectionTitle}`).trim(),
    homework: ctx.homeworkByBlock[blockId] ?? null,
    studentIds,
    kids: ctx.students.filter((s) => affected.has(s.id)).map((s) => ({ id: s.id, name: s.name })).sort((x, y) => x.name.localeCompare(y.name, "de")),
    trio,
    sentence: low > 0 ? `${b.levels.length > 1 ? `Stufe ${LEVEL_NAME[level]}: ` : ""}${low} ${low === 1 ? "Kind" : "Kinder"} unter 50 % ohne Lösungsweg` : problem ? `Hier wiederholt sich vor allem derselbe Fehler. Auf keiner Stufe liegen viele Kinder unter der Hälfte.` : "Keine häufigen Fehler nach den Regeln.",
    mistakes, level, hot: low > 0,
    // Kinder außerhalb der Problemstelle, bei denen an dieser Übung ein eigener Fehler wiederkehrt (Abnahme S6)
    others: ctx.students
      .filter((kid) => !(problem?.kids.has(kid.id)) && kidBlockStatus(ctx, kid.id, blockId, range) !== "sicher")
      .flatMap((kid) => {
        const err = errorCandidates(ctx, kid.id, range).find((e) => e.blockId === blockId);
        return err ? [{ name: kid.name, tag: teacherTag(err.err.code, err.err.tag) }] : [];
      }),
  };
}

// ---------------------------------------------------------------------------
// Kinder: Kapitel je Kind

/** „Mal wieder dran?“ zeigen wir in den Ferien nicht (heute liegt in Ferien Niedersachsens) */
const inFerien = (day: string) => ferienAt(day) !== null;

export function kidChapters(ctx: Ctx, kidId: string, defs: readonly ChapterDef[], range: LsRange): KidChapterRow[] {
  // Übungen, die zu einer erledigten Hausaufgabe gehören (eigene Marke, getrennt vom Stand)
  const hwDone = new Set<string>();
  for (const unit of unitsFor(ctx, kidId)) {
    if (unitState(ctx, kidId, unit).doneOn) for (const part of unit.parts) for (const id of part.blockIds) hwDone.add(id);
  }
  return defs.map((chapter) => {
    const sections = chapter.sections.map((section) => {
      const blocks = section.blocks.map((b) => {
        const status = kidBlockStatus(ctx, kidId, b.id, range);
        return { id: b.id, title: b.title, hwDone: hwDone.has(b.id) || undefined, trio: blockTrioFor(ctx, kidId, b.id, range), status, refresh: !inFerien(ctx.today) && needsRefresh(status, lastItemAt(ctx, kidId, b.id), ctx.now), about: ctx.catalog.get(b.id)?.description ?? null };
      });
      const detail = groupStatusDetail(blocks.map((b) => b.status), { all: true });
      return {
        key: section.key, number: section.number, title: section.title,
        status: detail.status, partial: detail.partial, coverage: { ...coverageOf(blocks.map((b) => b.status)), leicht: leichtCount(blocks) }, sure: blocks.filter((b) => b.status === "sicher").length, total: blocks.length,
        practiced: blocks.filter((b) => b.status !== "offen").length,
        homework: openHomework(ctx, section.blocks.map((b) => b.id)), blocks,
      };
    });
    const all = sections.flatMap((s) => s.blocks);
    const detail = groupStatusDetail(all.map((b) => b.status));
    return {
      key: chapter.key, grade: chapter.grade, number: chapter.number, title: chapter.title, freeOnly: chapter.freeOnly,
      free: all.filter((b) => !ctx.distributed.includes(b.id)).length,
      assignedSure: all.filter((b) => ctx.distributed.includes(b.id) && b.status === "sicher").length,
      status: detail.status, partial: detail.partial, coverage: { ...coverageOf(all.map((b) => b.status)), leicht: leichtCount(all) }, tasks: tasksIn(ctx, kidId, all, range), sure: all.filter((b) => b.status === "sicher").length, total: all.length,
      practiced: all.filter((b) => b.status !== "offen").length,
      trio: groupTrio(chapterBlocks(chapter).map((b) => ({ items: itemsOf(ctx, kidId, b.id, range), levels: b.levels, mastered: masteredOf(ctx, kidId, b.id), state: itemsOf(ctx, kidId, b.id, null) }))),
      homework: openHomework(ctx, all.map((b) => b.id)),
      sections,
    };
  });
}

/** bearbeitete Aufgaben eines Kindes in den Übungen (Zeitraum) */
export const tasksIn = (ctx: Ctx, kidId: string, blocks: readonly { id: string }[], range: LsRange) => blocks.reduce((n, b) => n + itemsOf(ctx, kidId, b.id, range).length, 0);

/** Median und Höchstwert über die Kinder mit mindestens einer Aufgabe */
export const classTaskStats = (values: readonly number[]): LsClassTasks => {
  const some = values.filter((v) => v > 0);
  return { median: median(some), max: some.length ? Math.max(...some) : 0 };
};

/** „Kapitel 3–7“: Kapitel des Jahrgangs ohne Verteilung */
export function laterChapters(ctx: Ctx, defs: readonly ChapterDef[]): number[] {
  if (ctx.grade === null) return [];
  const used = new Set(defs.map((c) => c.key));
  const numbers = new Set<number>();
  // Entwurfs-Kapitel gibt es für die Klasse noch nicht (kein „Kapitel 12 ohne Verteilung“)
  for (const b of ctx.catalog.values()) if (b.grade === bookGradeOf(ctx.grade) && !isDraftEntry(b) && visibleIn(b, ctx.niveau) && !used.has(`${b.grade}-${b.chapter}`) && /^\d+$/.test(b.chapter)) numbers.add(Number(b.chapter));
  return [...numbers].sort((a, b) => a - b);
}

export function rangeText(numbers: readonly number[], word = "Kapitel"): string | null {
  if (!numbers.length) return null;
  const parts: string[] = [];
  for (let i = 0; i < numbers.length; i++) {
    let j = i;
    while (j + 1 < numbers.length && numbers[j + 1] === numbers[j] + 1) j++;
    parts.push(j > i ? `${numbers[i]}–${numbers[j]}` : String(numbers[i]));
    i = j;
  }
  return `${word} ${parts.join(", ")}`;
}

// ---------------------------------------------------------------------------
// Schüler:innen-Liste

/** Hinweise, die zu Übungen aus `blockIds` gehören (Ansicht „Ein Kapitel“): die Logik steht im Kern (lernstand-teile.ts) */
export const noticesInBlocks = (notices: readonly Notice[], blockIds: ReadonlySet<string>): Notice[] => noticesIn(notices, blockIds);

/** Zeitpunkt der letzten Aufgabe in einer der Übungen (nur Aufgaben im Zeitraum, dieselben wie bei tasksIn); null = keine */
export const lastIn = (ctx: Ctx, kidId: string, blocks: readonly { id: string }[], range: LsRange): string | null =>
  lastInBlocks(blocks, (blockId) => itemsOf(ctx, kidId, blockId, range));

/**
 * Nächste laufende Hausaufgabe (frühester Termin, ohne Termin zuletzt) unter den Hausaufgaben eines Kapitels mit
 * Fortschritt: wie viele ihrer Übungen im Kapitel schon fertig sind (dieselbe Regel partDone wie unitState)
 */
export const nextRunningHomework = (ctx: Ctx, kidId: string, entries: readonly Pick<HomeworkEntry, "id" | "due" | "state">[], only: ReadonlySet<string>) =>
  nextRunningHw(entries, only, (id) => unitsFor(ctx, kidId).find((u) => u.id === id), ctx.data.get(kidId)?.rounds ?? []);

export function buildStudents(ctx: Ctx, range: LsRange, chapterKey: string | null): ClassStudents {
  const defs = classChapters(ctx, range);
  const all = chapterKey === ALL_CHAPTERS;
  const key = all ? null : chapterKey && defs.some((c) => c.key === chapterKey) ? chapterKey : currentChapter(ctx, defs);
  const chapter = all ? null : defs.find((c) => c.key === key) ?? null;
  // nur verteilte Übungen des Kapitels – dieselbe Bezugsmenge wie „n Übungen verteilt“ im Überblick (sonst „13/13“ bei 12);
  // „Alle Kapitel“: die verteilten Übungen aller Kapitel (ohne die Kapitel, in denen nur frei geübt wurde)
  const chapterOwn = all ? [...new Map(defs.filter((c) => !c.freeOnly).flatMap(chapterBlocks).map((b) => [b.id, b] as const)).values()] : chapter ? chapterBlocks(chapter) : [];
  const ownIds = new Set(chapterOwn.map((b) => b.id));
  const students: LsStudentRow[] = ctx.students.map((kid) => {
    const blocks = chapterOwn;
    // Ein Kapitel: Übungen wie bei den Aufgaben (verteilt plus frei geübt), dazu Hausaufgaben, die eine davon enthalten
    const kidBlocks = all ? [] : kidChapterBlocks(ctx, kid.id, key);
    const kidOwnIds = new Set(kidBlocks.map((b) => b.id));
    const hwEntries = all ? [] : homeworkEntries(ctx, kid.id, range, ownIds);
    const notices = kidNotices(ctx, kid, range);
    const statuses = blocks.map((b) => kidBlockStatus(ctx, kid.id, b.id, range));
    const detail = groupStatusDetail(statuses);
    return {
      id: kid.id, name: kid.name, hasLoggedIn: kid.hasLoggedIn,
      last: ctx.data.get(kid.id)?.rounds.at(-1)?.at ?? null,
      trio: groupTrio(blocks.map((b) => ({ items: itemsOf(ctx, kid.id, b.id, range), levels: b.levels, mastered: masteredOf(ctx, kid.id, b.id), state: itemsOf(ctx, kid.id, b.id, null) }))),
      status: detail.status,
      partial: detail.partial,
      coverage: { ...coverageOf(statuses), leicht: leichtIn(ctx, kid.id, blocks, statuses, range) },
      // Aufgaben wie auf der Kindseite: auch frei geübte Übungen des Kapitels (sonst 251 statt 263)
      tasks: tasksIn(ctx, kid.id, all ? kidChapterDefs(ctx, kid.id).flatMap(chapterBlocks) : kidBlocks, range),
      sure: statuses.filter((s) => s === "sicher").length,
      total: blocks.length,
      practiced: statuses.filter((s) => s !== "offen").length,
      homework: homeworkCounts(ctx, kid.id, range),
      // gewähltes Kapitel: nur die Hausaufgaben mit Übungen dieses Kapitels (die Spalte der Liste); „Alle Kapitel“ zählt alle
      ...(all ? {} : {
        chapterHomework: homeworkSummary(hwEntries, ctx.today),
        chapterHw: { n: hwEntries.length, next: nextRunningHomework(ctx, kid.id, hwEntries, ownIds) },
        chapterLast: lastIn(ctx, kid.id, kidBlocks, range),
        chapterNotices: noticesInBlocks(notices, kidOwnIds),
      }),
      weeks: weekBars(ctx, kid.id, range, 8),
      notice: notices[0] ?? null, moreNotices: Math.max(0, notices.length - 1), notices,
      // „Lob fällig“ und letzte Karte setzt lernstand-routes.ts (praiseDue braucht die geschickten Karten)
      up: false,
    };
  });
  const brief = (c: ChapterDef) => ({ key: c.key, number: c.number, title: c.title, grade: c.grade });
  return { range, scope: all ? "alle" : "kapitel", chapter: chapter ? brief(chapter) : null, chapters: defs.map(brief), classTasks: classTaskStats(students.map((st) => st.tasks)), students };
}

// ---------------------------------------------------------------------------
// Raster: Kinder × Übungen eines Kapitels

export function buildGrid(ctx: Ctx, range: LsRange, chapterKey: string | null): ClassGrid {
  const defs = classChapters(ctx, range);
  const key = chapterKey && defs.some((c) => c.key === chapterKey) ? chapterKey : currentChapter(ctx, defs);
  const chapter = defs.find((c) => c.key === key) ?? null;
  const blocks = chapter ? chapterBlocks(chapter) : [];
  const cells = new Map<string, Record<string, GridCell>>();
  for (const kid of ctx.students) {
    const row: Record<string, GridCell> = {};
    for (const b of blocks) {
      const status = kidBlockStatus(ctx, kid.id, b.id, range);
      const trio = blockTrioFor(ctx, kid.id, b.id, range);
      row[b.id] = {
        status, sure: b.levels.filter((level) => trio[level]?.sure), tasks: itemsOf(ctx, kid.id, b.id, range).length,
      };
    }
    cells.set(kid.id, row);
  }
  const countFor = (blockId: string): KidCount => {
    const count: KidCount = { sicher: 0, weg: 0, hilfe: 0, offen: 0 };
    for (const row of cells.values()) count[row[blockId].status]++;
    return count;
  };
  // frei geübte Übungen im selben Kapitel (nicht verteilt): Zellen nur für Kinder mit Aufgaben im Zeitraum; zählen nicht zum Stand
  const free = chapter && !chapter.freeOnly ? chapterFreeBlocks(ctx, chapter, range) : [];
  const freeCount = new Map<string, KidCount>();
  for (const b of free) {
    const count: KidCount = { sicher: 0, weg: 0, hilfe: 0, offen: 0 };
    for (const kid of ctx.students) {
      const tasks = itemsOf(ctx, kid.id, b.id, range).length;
      if (!tasks) continue;
      const status = kidBlockStatus(ctx, kid.id, b.id, range);
      const trio = blockTrioFor(ctx, kid.id, b.id, range);
      cells.get(kid.id)![b.id] = { status, sure: b.levels.filter((level) => trio[level]?.sure), tasks };
      count[status]++;
    }
    freeCount.set(b.id, count);
  }
  const brief = (c: ChapterDef) => ({ key: c.key, number: c.number, title: c.title, grade: c.grade });
  const gridBlock = (b: CatalogBlock, kids: KidCount) => ({ id: b.id, title: b.title, levels: [...b.levels], homework: ctx.homeworkByBlock[b.id]?.open ? ctx.homeworkByBlock[b.id] : null, kids });
  // Abschnitte in Buchreihenfolge aus verteilten und frei geübten Übungen; frei geübte merken sich ihre Stelle (`after`)
  const own = new Set(blocks.map((b) => b.id));
  const sections = free.length && chapter ? chapterDefs(ctx.catalog, [...blocks.map((b) => b.id), ...free.map((b) => b.id)])[0]?.sections ?? chapter.sections : chapter?.sections ?? [];
  return {
    range, chapter: chapter ? brief(chapter) : null, chapters: defs.map(brief),
    sections: sections.map((section) => {
      const freeBlocks: GridFreeBlock[] = [];
      let after: string | null = null;
      for (const b of section.blocks) {
        if (own.has(b.id)) after = b.id;
        else freeBlocks.push({ ...gridBlock(b, freeCount.get(b.id)!), after });
      }
      return {
        key: section.key, number: section.number, title: section.title,
        blocks: section.blocks.filter((b) => own.has(b.id)).map((b) => gridBlock(b, countFor(b.id))),
        ...(freeBlocks.length ? { freeBlocks } : {}),
      };
    }),
    students: ctx.students.map((kid) => ({
      id: kid.id, name: kid.name, hasLoggedIn: kid.hasLoggedIn,
      status: groupStatus(blocks.map((b) => cells.get(kid.id)![b.id].status)),
      cells: cells.get(kid.id)!,
    })),
  };
}

/** frei geübte Übungen eines Kapitels mit verteilten Übungen: nicht verteilt, im Niveau sichtbar, von mindestens einem Kind im Zeitraum geübt */
export function chapterFreeBlocks(ctx: Ctx, chapter: ChapterDef, range: LsRange | null): CatalogBlock[] {
  const own = new Set(chapterBlocks(chapter).map((b) => b.id));
  const ids = new Set<string>();
  for (const kid of ctx.students) {
    for (const [blockId, items] of ctx.data.get(kid.id)?.items ?? []) {
      const b = ctx.catalog.get(blockId);
      if (!b || own.has(blockId) || `${b.grade}-${b.chapter}` !== chapter.key || !visibleIn(b, ctx.niveau)) continue;
      if (items.some((item) => !range || inRange(item.at, range))) ids.add(blockId);
    }
  }
  return [...ids].map((id) => ctx.catalog.get(id)!).sort((a, b) => a.order - b.order);
}

/** Stand aller Kinder (oder nur der Empfänger `only`) in einer Übung (für die Seite einer Hausaufgabe): Stand heute, sichere Stufen, Aufgaben im Zeitraum */
export function buildBlockStand(ctx: Ctx, blockId: string, range: LsRange, only?: readonly string[]): BlockStand | null {
  const b = ctx.catalog.get(blockId);
  if (!b) return null;
  const kids: KidCount = { sicher: 0, weg: 0, hilfe: 0, offen: 0 };
  const students: BlockStand["students"] = {};
  for (const kid of ctx.students) {
    if (only && !only.includes(kid.id)) continue;  // Hausaufgabe an einzelne Kinder: nur die Empfänger zählen
    const status = kidBlockStatus(ctx, kid.id, blockId, range);
    const trio = blockTrioFor(ctx, kid.id, blockId, range);
    kids[status]++;
    students[kid.id] = { status, sure: b.levels.filter((level) => trio[level]?.sure), tasks: itemsOf(ctx, kid.id, blockId, range).length, last: lastItemAt(ctx, kid.id, blockId) };
  }
  return { blockId, levels: [...b.levels], kids, students };
}

/**
 * Lernstand je Kind und Zeile eines Trainingsplans (Regel wie im Raster der Klasse): Eintrag mit einer Übung = deren Stand
 * samt sicheren Stufen; Eintrag mit mehreren Übungen (gemischt) = zusammengefasster Stand ohne Stufenpunkte; Serien-Zeilen
 * haben keinen Stand. Schlüssel: studentId → Spalte.
 */
export function buildPlanStand(ctx: Ctx, columns: readonly { key: string; kind: string; blockIds: readonly string[] }[]): NonNullable<ItemOverview["stand"]> {
  const range = resolveRange({}, ctx.today);
  const one = new Map<string, BlockStand>();
  const standOf = (id: string) => {
    if (!one.has(id)) { const stand = buildBlockStand(ctx, id, range); if (stand) one.set(id, stand); }
    return one.get(id);
  };
  const out: NonNullable<ItemOverview["stand"]> = {};
  for (const kid of ctx.students) {
    const row: NonNullable<ItemOverview["stand"]>[string] = {};
    for (const column of columns) {
      if (column.kind === "series" || !column.blockIds.length) continue;
      if (column.blockIds.length === 1) {
        const stand = standOf(column.blockIds[0]);
        const mine = stand?.students[kid.id];
        if (stand && mine) row[column.key] = { status: mine.status, sure: mine.sure, levels: stand.levels };
        continue;
      }
      const stands = column.blockIds.map((id) => standOf(id)?.students[kid.id]?.status).filter((st): st is LsStatus => !!st);
      if (!stands.length) continue;
      // Stufenpunkte zusammengefasst nach derselben Regel wie das Symbol (groupStatus): je Stufe zählen die Übungen mit dieser
      // Stufe – noch nicht geübte zählen nicht dagegen; count = [sicher, geübt] für den Tooltip
      const levels = ([1, 2, 3] as Level[]).filter((level) => column.blockIds.some((id) => standOf(id)?.levels.includes(level)));
      const count: Partial<Record<Level, [number, number]>> = {};
      const sure: Level[] = [];
      for (const level of levels) {
        const perBlock = column.blockIds.filter((id) => standOf(id)?.levels.includes(level)).map((id): LsStatus => {
          const mine = standOf(id)?.students[kid.id];
          if (!mine || mine.status === "offen") return "offen";
          return mine.sure.includes(level) ? "sicher" : mine.status === "hilfe" ? "hilfe" : "weg";
        });
        count[level] = [perBlock.filter((st) => st === "sicher").length, perBlock.filter((st) => st !== "offen").length];
        if (groupStatus(perBlock) === "sicher") sure.push(level);
      }
      row[column.key] = { status: groupStatus(stands), sure, levels, count };
    }
    out[kid.id] = row;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Seite eines Kindes

export function kidSummary(ctx: Ctx, kidId: string, range: LsRange) {
  const rounds = roundsOf(ctx, kidId, range);
  const days = new Set(rounds.map((r) => r.day)).size;
  const tasks = rounds.reduce((n, r) => n + r.tasks, 0);
  const free = rounds.filter((r) => !r.assignmentId).reduce((n, r) => n + r.tasks, 0);
  return { days, tasks, free };
}

/** Kapitel und Stand einer Übung für eine Zeile in „Fürs Gespräch“ (Daten stehen in p.chapters; sonst Stand direkt aus den Runden) */
function talkRef(ctx: Ctx, kidId: string, range: LsRange, p: StudentProfile, blockId: string, action: NoticeAction, note?: string | null): TalkRef {
  const chapter = p.chapters.find((c) => c.sections.some((sec) => sec.blocks.some((b) => b.id === blockId)));
  const row = chapter?.sections.flatMap((sec) => sec.blocks).find((b) => b.id === blockId);
  return {
    blockId, title: row?.title ?? ctx.catalog.get(blockId)?.title ?? blockId,
    chapter: chapter ? { key: chapter.key, number: chapter.number, title: chapter.title, ...(chapter.grade !== undefined ? { grade: chapter.grade } : {}) } : null,
    status: row?.status ?? kidBlockStatus(ctx, kidId, blockId, range),
    action, ...(note ? { note } : {}),
  };
}

/** „Fürs Gespräch“: Stärke, Lücke, Pause, häufige Fehler und Hausaufgaben, je mit Übung, Kapitel und Stand – nur aus vorhandenen Daten */
function forTalk(ctx: Ctx, kidId: string, range: LsRange, p: StudentProfile, notices: readonly Notice[], example?: TalkExample): NonNullable<StudentProfile["forTalk"]> {
  const blocks = p.chapters.filter((c) => !c.freeOnly).flatMap((c) => c.sections.flatMap((sec) => sec.blocks));
  const ref = (blockId: string, action: NoticeAction, note?: string | null) => talkRef(ctx, kidId, range, p, blockId, action, note);
  const noticeBlock = (n: Notice | undefined) => (n && n.action.type !== "none" ? n.action.blockId : null);
  const up = notices.find((n) => n.kind === "up");
  const upId = noticeBlock(up);
  const sureBlock = blocks.find((b) => b.status === "sicher");
  const strength = up && upId ? ref(upId, up.action, up.words.replace(/\s*✓$/, "")) : sureBlock ? ref(sureBlock.id, { type: "runs", blockId: sureBlock.id, label: "Verlauf" }) : null;
  const hard = blocks.find((b) => b.status === "hilfe");
  const tip = notices.find((n) => n.kind === "tip" && n.action.type === "assign");
  const tipId = noticeBlock(tip);
  const way = blocks.find((b) => b.status === "weg");
  const gap = hard ? ref(hard.id, { type: "runs", blockId: hard.id, label: "Verlauf" })
    : tip && tipId ? ref(tipId, tip.action, tip.words)
      : way ? ref(way.id, { type: "runs", blockId: way.id, label: "Verlauf" }) : null;
  // häufigster Fehler: dieselbe Quelle wie „Das fällt auf“ und der Gesprächsbogen (kidMistakes), mit Zähler und einem Beispiel
  const m = topMistake(ctx, kidId, range);
  const ex = m ? example?.(m.blockId, m.level, m.code) ?? null : null;
  const question = ex ? shortQuestion(ex.task) : null;
  const mistake = m ? {
    ...ref(m.blockId, { type: "runs", blockId: m.blockId, label: "Verlauf" }),
    tag: m.tag, rule: m.rule, rounds: m.rounds, fixedRounds: m.fixedRounds,
    ...(question ? { example: { task: question, wrong: ex?.wrong ?? null, right: ex?.right ?? null } } : {}),
  } : null;
  // Pause: eine Zeile statt Hinweis; wer nie angemeldet war, bekommt dieses Wort als Beschriftung
  const pauseNotice = notices.find((n) => n.kind === "pause");
  const pause = pauseNotice ? (() => {
    const never = !ctx.students.find((s) => s.id === kidId)?.hasLoggedIn;
    const noRound = pauseNotice.words === "noch nie geübt";
    return { label: never ? "Noch nie angemeldet" : noRound ? "Noch nie geübt" : "Lange nicht geübt", text: never || noRound ? pauseNotice.detail : pauseNotice.words, remind: !never };
  })() : null;
  const hw = homeworkSummary(p.homework, ctx.today);
  const bits: string[] = [];
  if (hw.due) bits.push(`${hw.done} von ${hw.due} fälligen erledigt`);
  if (hw.missed) bits.push(`${hw.missed} versäumt`);
  if (hw.early) bits.push(`${hw.early} vorzeitig erledigt`);
  if (hw.running) bits.push(`${hw.running} noch offen`);
  const homework = bits.length ? bits.join(", ") : p.homework.length ? "Noch keine Hausaufgabe fällig." : "Noch keine Hausaufgaben.";
  return { strength, gap, pause, mistake, homework };
}

/** Hinweise, die „Fürs Gespräch“ schon zeigt (gleiche Übung bzw. Pause), stehen nicht noch einmal in der Liste der Hinweise */
function coveredNotice(t: NonNullable<StudentProfile["forTalk"]>, n: Notice): boolean {
  const id = n.action.type === "none" ? null : n.action.blockId;
  if (n.kind === "pause") return !!t.pause;
  if (n.kind === "tip" && n.action.type === "none") return !!t.pause;
  if (n.kind === "err") return !!t.mistake && (id === null || id === t.mistake.blockId);
  if (n.kind === "up") return !!t.strength && (id === null || id === t.strength.blockId);
  if (n.kind === "tip") return !!t.gap && id === t.gap.blockId;
  return false;
}

export function buildProfile(ctx: Ctx, kidId: string, range: LsRange, example?: TalkExample): StudentProfile | null {
  const index = ctx.students.findIndex((s) => s.id === kidId);
  if (index < 0) return null;
  const kid = ctx.students[index];
  const defs = kidChapterDefs(ctx, kidId);
  const focusDefs = defs.filter((c) => !c.freeOnly).length ? defs.filter((c) => !c.freeOnly) : defs;
  const focus = chapterFocus(ctx, focusDefs, [kidId]);
  const current = focus?.key ?? null;
  const chapter = defs.find((c) => c.key === current) ?? null;
  const summary = kidSummary(ctx, kidId, range);
  const homework = homeworkEntries(ctx, kidId, range);
  const hw = homeworkSummary(homework, ctx.today);
  const running = homework.filter((h) => h.state === "laeuft").sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"))[0];
  const allNotices = kidNotices(ctx, kid, range);
  const profile: StudentProfile = {
    student: { id: kid.id, name: kid.name, hasLoggedIn: kid.hasLoggedIn, last: ctx.data.get(kid.id)?.rounds.at(-1)?.at ?? null, since: kid.createdAt },
    classInfo: { id: ctx.classId ?? "", name: ctx.className },
    prev: index > 0 ? { id: ctx.students[index - 1].id, name: ctx.students[index - 1].name } : null,
    next: index < ctx.students.length - 1 ? { id: ctx.students[index + 1].id, name: ctx.students[index + 1].name } : null,
    position: { index: index + 1, total: ctx.students.length },
    range,
    tiles: {
      days: summary.days, tasks: summary.tasks, free: summary.free,
      weekGoal: (() => { const g = weekGoal(ctx.db, kidId, ctx.now); return { goal: g.goal, done: g.done, target: g.target, streak: g.streak, total: g.total }; })(),
      focus: chapter && focus ? { key: chapter.key, number: chapter.number, title: chapter.title, ...(chapter.grade ? { grade: chapter.grade } : {}), reason: focus.reason, ...(focus.reason === "homework" ? { due: focus.due ?? null } : {}) } : null,
      homework: {
        done: hw.done, due: hw.due, onTime: hw.onTime, late: hw.late, missed: hw.missed, early: hw.early,
        running: running ? { title: running.title, due: running.due } : null,
        runningCount: hw.running,
      },
    },
    notices: [],
    homework,
    // Aufgaben je Woche: immer die letzten 12 Wochen, unabhängig vom Zeitraum
    weeks: weekBars(ctx, kidId, { from: addDays(mondayOf(ctx.today), -11 * 7), to: ctx.today, preset: "frei" }, 12),
    chapters: kidChapters(ctx, kidId, defs, range),
    currentChapter: current,
    later: rangeText(laterChapters(ctx, defs))?.replace(/(\d)–(\d)/g, "$1 bis $2") ?? null,
  };
  profile.forTalk = forTalk(ctx, kidId, range, profile, allNotices, example);
  // was „Fürs Gespräch“ schon zeigt (gleiche Übung), kommt nicht noch einmal; erst danach auf drei kürzen
  profile.notices = allNotices.filter((n) => !coveredNotice(profile.forTalk!, n)).slice(0, 3).sort((a, b) => ["pause", "up", "err", "tip"].indexOf(a.kind) - ["pause", "up", "err", "tip"].indexOf(b.kind));
  // Aufgaben-Summe wie in der Kinderliste (dort je Kapitel aus den Aufgaben): Summe der Kapitel, nicht der Runden
  profile.tiles.tasks = profile.chapters.reduce((n, c) => n + c.tasks, 0);
  // Menge der Klasse je Kapitel (nur Lehrkraft-Seite): Bezug der Balkenlänge und Vergleich im Tooltip
  for (const row of profile.chapters) row.classTasks = classTaskStats(ctx.students.map((st) => tasksIn(ctx, st.id, kidChapterBlocks(ctx, st.id, row.key), range)));
  return profile;
}

export function buildHistory(db: Db, catalog: BlockCatalog, kidId: string, blockId: string, now = new Date()): BlockHistoryDetail | null {
  const b = catalog.get(blockId);
  if (!b) return null;
  const since = new Date(now.getTime() - RETENTION_DAYS * DAY).toISOString();
  const rows = all<{ created_at: string; block_id: string | null; items_json: string | null }>(
    db, "SELECT created_at, block_id, items_json FROM results WHERE user_id = ? AND created_at >= ? AND items_json IS NOT NULL ORDER BY created_at, id", kidId, since,
  );
  // Haken = nach dieser Runde ist die Stufe „sicher“ geworden (dieselbe Regel wie im Lernstand, levelStatus)
  const byLevel = new Map<Level, LsItem[]>();
  const runs: BlockHistoryDetail["runs"] = [];
  let runNo = 0;
  for (const row of rows) {
    const raw = parseJson<(ItemResult & { blockId?: string })[]>(row.items_json);
    if (!Array.isArray(raw)) continue;
    const items: ItemResult[] = raw
      .filter((item) => item && typeof item === "object" && !item.twin && (item.blockId ?? row.block_id) === blockId)
      .map((item) => ({ level: clampLevel(item.level, b.levels), outcome: item.outcome }));
    if (!items.length) continue;
    runNo++;
    let sure = false;
    for (const level of new Set(items.map((i) => i.level))) {
      const list = byLevel.get(level) ?? [];
      const was = levelStatus(list) === "sicher";
      for (const i of items) if (i.level === level) list.push({ level, ok: i.outcome !== "failed", at: row.created_at, run: runNo });
      byLevel.set(level, list);
      if (!was && levelStatus(list) === "sicher") sure = true;
    }
    runs.push({
      at: row.created_at, level: items[items.length - 1].level,
      first: items.filter((i) => i.outcome === "first").length, second: items.filter((i) => i.outcome === "second").length, failed: items.filter((i) => i.outcome === "failed").length,
      sure,
    });
  }
  return { blockId, title: b.title, runs: runs.slice(-20) };
}

/** Fehlerarten über die Runden und Nutzung von Tipp und Lösungsweg (Reiter „Runden & Fehler“) */
export function buildMistakes(db: Db, ctx: Ctx, kidId: string, range: LsRange): StudentMistakes {
  const byCode = new Map<string, StudentMistakes["byCode"][number]>();
  for (const round of roundsOf(ctx, kidId, range)) {
    if (!round.blockId) continue;
    for (const m of round.mistakes) {
      const key = round.blockId + "|" + m.code;
      const entry = byCode.get(key) ?? { code: m.code, tag: teacherTag(m.code, m.tag), blockId: round.blockId, title: block(ctx, round.blockId).title, rounds: 0, count: 0, fixed: 0, fixedRounds: 0, last: round.at };
      entry.rounds++;
      entry.count += m.n;
      entry.fixed += m.fixed ?? 0;
      entry.fixedRounds += (m.fixed ?? 0) > 0 ? 1 : 0;
      entry.last = round.at;
      byCode.set(key, entry);
    }
  }
  const logs = all<{ log_json: string }>(db, "SELECT log_json FROM results WHERE user_id = ? AND log_json IS NOT NULL AND created_at >= ? AND created_at < ?", kidId, startIso(range.from), startIso(addDays(range.to, 1)));
  let tasks = 0, hint = 0, solution = 0;
  for (const row of logs) {
    for (const task of parseLog(row.log_json) ?? []) {
      tasks++;
      if (task.steps?.some((s) => s.hintOpened)) hint++;
      if (task.steps?.some((s) => s.solutionShown)) solution++;
    }
  }
  return {
    byCode: [...byCode.values()].filter((e) => e.rounds >= MIN_MISTAKE_ROUNDS).sort((a, b) => b.rounds - a.rounds || b.count - a.count || b.last.localeCompare(a.last)).slice(0, 30),
    top: (() => { const m = kidMistakes(ctx, kidId, range)[0]; return m ? { blockId: m.blockId, code: m.code } : null; })(),
    hints: tasks ? { tasks, hint, solution } : null,
  };
}

// ---------------------------------------------------------------------------
// „Mein Fortschritt“ (Kinder)

/** Kennung des neutralen Beispielkindes: gehört keinem Kind, keinem Team, keiner Klasse. */
const PREVIEW_KID = "class-preview";
const PREVIEW_NAME = "Beispielkind";

/**
 * Neutrales Beispielkind EINER Klasse für die Kindersicht der Lehrkraft („Mein Fortschritt“): keine Kennung eines echten
 * Kindes, keine Runden, keine eigenen Daten. Jahrgang, Niveau, verteilte Übungen und offene Hausaufgaben kommen aus der Klasse,
 * damit Kapitel und „Dein nächster Schritt“ aussehen wie bei einem Kind, das noch nichts gemacht hat.
 */
export function classKidCtx(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], classId: string, options: { now?: Date; niveau?: Niveau | null; demoStudentId?: string } = {}): Ctx {
  const row = get<ClassRow & { level: Niveau | null; level_override: Niveau | null }>(db, "SELECT * FROM classes WHERE id = ?", classId);
  if (!row) throw new Error("Diese Klasse gibt es nicht.");
  const now = options.now ?? new Date();
  const today = localDate(now);
  // Vorschau: der gA/eA-Umschalter der Leiste gilt auch hier; ohne Angabe das Niveau der Klasse
  const niveau = options.niveau !== undefined ? options.niveau : effectiveLevel(row);
  // Demo-Modus: erfundene Demo-Runden des Beispielkindes zeigen (nur für die Vorschau, nie echte Kinder)
  const dataId = options.demoStudentId ?? PREVIEW_KID;
  const distributed = new Set<string>();
  for (const id of classDistributedBlocks(db, catalog, builtinSheets, classId, today)) distributed.add(id);
  const homeworkByBlock: Record<string, Homework> = {};
  for (const [id, entry] of Object.entries(classCatalogStatus(db, catalog, classId, today, dataId).blocks)) {
    if (!entry.homework) continue;
    homeworkByBlock[id] = { open: entry.homework.open, due: entry.homework.due };
  }
  const data = loadKidData(db, catalog, [dataId], now);
  const kept = (id: string) => { const b = catalog.get(id); return b?.ready !== false || (b.withdrawn === true && data.get(dataId)?.items.has(id) === true); };
  return {
    db, catalog, now, today, classId, className: row.name,
    grade: effectiveGrade(row), niveau,
    students: [{ id: dataId, name: PREVIEW_NAME, hasLoggedIn: true, createdAt: "" }],
    data,
    ...loadMastered(db, [dataId]),
    distributed: [...distributed].filter((id) => kept(id) && visibleId(catalog, id, niveau)),
    homeworkByBlock,
    units: loadUnits(db, catalog, [classId]),
  };
}

/** „Mein Fortschritt“ eines neutralen Beispielkindes der Klasse (Kindersicht der Lehrkraft, nur lesen) */
export function classProgressPreview(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], classId: string, zeitraum: "jahr" | "4w", niveau?: Niveau | null, demoStudentId?: string): MyProgress {
  const ctx = classKidCtx(db, catalog, builtinSheets, classId, { ...(niveau === undefined ? {} : { niveau }), ...(demoStudentId ? { demoStudentId } : {}) });
  return buildMyProgress(ctx, resolveRange({ zeitraum }, ctx.today));
}

export function buildMyProgress(ctx: Ctx, range: LsRange, builtinSheets: readonly PracticeSheet[] = []): MyProgress {
  const kid = ctx.students[0];
  const rounds = roundsOf(ctx, kid.id, range);
  const practiced = [...(ctx.data.get(kid.id)?.items.keys() ?? [])].filter((id) => ctx.catalog.get(id));
  void practiced;
  const defs = kidChapterDefs(ctx, kid.id);
  const thisMonday = mondayOf(ctx.today);
  const newSure: MyProgress["newSure"] = [];
  // dieselbe Regel wie „Loben“ bei der Lehrkraft; unabhängig vom gewählten Zeitraum
  for (const p of praiseOf(ctx, kid.id).filter((x) => x.kind === "sicher")) {
    // nur die Lernstand-Regel: vor diesem Montag noch nicht sicher → „diese Woche“
    const thisWeek = kidBlockStatus(ctx, kid.id, p.blockId, null, startIso(thisMonday)) !== "sicher";
    newSure.push({ blockId: p.blockId, title: p.title, when: thisWeek ? "diese Woche" : "letzte Woche" });
  }
  const better = betterList(ctx, kid.id, range).slice(0, 3).map((u) => {
    const before = Math.round((u.before.ok / u.before.tasks) * 100), now = Math.round((u.now.ok / u.now.tasks) * 100);
    return {
      blockId: u.blockId, title: block(ctx, u.blockId).title, level: u.level, before, now,
      beforeOk: u.before.ok, beforeTasks: u.before.tasks, nowOk: u.now.ok, nowTasks: u.now.tasks,
      sentence: `Am Anfang ${u.before.ok} von ${u.before.tasks} ohne Hilfe, jetzt ${u.now.ok} von ${u.now.tasks}.`,
    };
  });
  // Das könntest du noch üben – dieselbe Funktion wie Gesprächsbogen und Vorschlag der Lehrkraft
  // „Frei üben“ je Klasse: Übungen, die das Kind nicht (mehr) frei üben darf und die ihm nicht zugewiesen sind, bekommen
  // keinen Üben-Link (Lernstand bleibt sichtbar); Empfehlungen enthalten sie nicht.
  // Nur bei echten Kindern (kidCtx, classId null): das Beispielkind der Vorschau ist in keiner Klasse, ihm wäre nichts zugewiesen
  const gesperrt = new Map<string, boolean>();
  const isLocked = (id: string): boolean => {
    if (ctx.classId !== null) return false;
    let locked = gesperrt.get(id);
    if (locked === undefined) {
      const entry = ctx.catalog.get(id);
      locked = !!entry && !freiDarf(ctx.db, { id: kid.id, role: "student" }, entry, ctx.catalog, (d, u, b) => blockAssignedToStudent(d, u, b, builtinSheets));
      gesperrt.set(id, locked);
    }
    return locked;
  };
  const practice: MyProgress["practice"] = nextSteps(ctx, kid.id, 6).filter((n) => !isLocked(n.blockId)).slice(0, 3).map((n) => ({ blockId: n.blockId, title: n.title, level: n.level, reason: n.reason, tip: n.tip, assignmentId: n.assignmentId, primary: n.homework, about: ctx.catalog.get(n.blockId)?.description ?? null }));
  const weeks = weekBars(ctx, kid.id, range, 8).map((w) => ({ start: w.start, tasks: w.homework + w.free }));
  const later = laterChapters(ctx, defs);
  const chapters = kidChapters(ctx, kid.id, defs, range);
  for (const chapter of chapters) for (const section of chapter.sections) for (const b of section.blocks) if (isLocked(b.id)) b.locked = true;
  const hwCount = homeworkSummary(homeworkEntries(ctx, kid.id, range), ctx.today);
  return {
    name: kid.name, range,
    done: {
      days: new Set(rounds.map((r) => r.day)).size,
      tasks: rounds.reduce((n, r) => n + r.tasks, 0),
      // Summe der Kapitel – dieselbe Zahl wie auf der Startseite (Abnahme M1)
      sure: chapters.reduce((n, c) => n + c.sure, 0),
      // erledigt = fällige erledigte + vorzeitig erledigte (Lehrkraft sieht „x von y fälligen · n vorzeitig“)
      homework: hwCount.done + hwCount.early,
    },
    newSure: newSure.slice(0, 4), better, practice,
    chapters,
    currentChapter: currentChapter(ctx, defs, [kid.id]),
    // nicht „gesperrt“ klingen: jedes Kapitel lässt sich frei üben und erscheint dann hier
    later: later.length ? "Andere Kapitel erscheinen hier, sobald du sie übst." : null,
    weeks,
  };
}


/**
 * „Übung sicher“ je Kind für die übrigen Ansichten (Startseite der Kinder, Tabelle, Übersicht): dieselbe Regel wie im
 * Lernstand (blockStatus über alle gespeicherten Runden, mit der App-Meisterung). userId → sichere Übungen.
 */
export function sureBlocks(db: Db, catalog: BlockCatalog, userIds: readonly string[], now = new Date()): Map<string, Set<string>> {
  return new Map([...sureState(db, catalog, userIds, now)].map(([id, s]) => [id, s.blocks]));
}

/**
 * „sicher“ je Übung UND je Stufe (Stufen-Punkte der Klassen-Übersicht: dieselbe Regel wie die Trios im Lernstand,
 * levelStatusIn – Stand heute über alle gespeicherten Runden, gemeisterte oder höhere sichere Stufe zählt mit).
 */
export function sureState(db: Db, catalog: BlockCatalog, userIds: readonly string[], now = new Date()): Map<string, { blocks: Set<string>; levels: Map<string, Set<Level>>; /** „noch schwierig“ (Lücken) */ gaps: Set<string> }> {
  return sureStateOf(loadKidData(db, catalog, userIds, now), loadMastered(db, userIds).mastered, catalog, userIds);
}

/** sureState aus schon geladenen Runden (damit GET /api/progress und die Antwort auf POST /api/results die Runden nur einmal laden) */
export function sureStateOf(data: Map<string, KidData>, mastered: Map<string, Map<string, number>>, catalog: BlockCatalog, userIds: readonly string[]): Map<string, { blocks: Set<string>; levels: Map<string, Set<Level>>; /** „noch schwierig“ (Lücken) */ gaps: Set<string> }> {
  const out = new Map<string, { blocks: Set<string>; levels: Map<string, Set<Level>>; gaps: Set<string> }>();
  for (const id of userIds) {
    const set = new Set<string>();
    const gaps = new Set<string>();
    const levels = new Map<string, Set<Level>>();
    const blocks = new Set([...(data.get(id)?.items.keys() ?? []), ...(mastered.get(id)?.keys() ?? [])]);
    for (const blockId of blocks) {
      const b = catalog.get(blockId);
      // „Knobeln und Spielen“ ist freiwillig: dort gibt es kein „sicher“
      if (!b || b.knobeln) continue;
      const items = data.get(id)?.items.get(blockId) ?? [];
      const m = mastered.get(id)?.get(blockId) ?? 0;
      const status = blockStatus(items, b.levels, m);
      if (status === "sicher") set.add(blockId);
      else if (status === "hilfe") gaps.add(blockId);
      const sureLv = new Set(b.levels.filter((level) => levelStatusIn(items, level, b.levels, m) === "sicher"));
      if (sureLv.size) levels.set(blockId, sureLv);
    }
    out.set(id, { blocks: set, levels, gaps });
  }
  return out;
}

/**
 * Die letzten Aufgaben je Stufe einer Übung (älteste zuerst, höchstens RECENT_PER_LEVEL) mit dem, was levelStatus braucht: ok und
 * Runde (Kennung der gespeicherten Runde). Aus denselben Aufgaben wie der Lernstand (loadKidData: ohne ähnliche Aufgaben,
 * nur Übungen des Katalogs, letzte 365 Tage), also keine zweite Zählung. Übungen ohne „sicher“ (Knobeln und Spielen) und ohne Aufgaben: leer.
 */
export function recentOf(data: KidData | undefined, catalog: BlockCatalog, blockId: string): Partial<Record<Level, RecentItem[]>> | undefined {
  const b = catalog.get(blockId);
  if (!b || b.knobeln) return undefined;
  return recentItemsOf(data?.items.get(blockId));
}

/** Stand eines Kindes für GET /api/progress und die Antwort auf POST /api/results: sureState und die letzten Aufgaben aus EINER Ladung der Runden */
export function kidStand(db: Db, catalog: BlockCatalog, userId: string, now = new Date()) {
  const data = loadKidData(db, catalog, [userId], now);
  const state = sureStateOf(data, loadMastered(db, [userId]).mastered, catalog, [userId]).get(userId);
  return { state, recent: (blockId: string) => recentOf(data.get(userId), catalog, blockId) };
}
