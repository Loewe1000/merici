// Aufgaben verteilen (Lehrkraft-Seite „Aufgaben“). Neues Modell (POST /distribute): WAS – Übungen aus dem Katalog,
// eine Aufgabenserie oder ein Trainingsplan – und WIE – freigeben (freiwillig, „Zum Üben“) oder als Hausaufgabe (mit
// Termin, To-do). Das ältere POST / (homework/release/worksheet) bleibt für bestehende Aufrufer erhalten.
// Dazu „Rückgängig“ für alles, Freigaben zurücknehmen und der Stand je Klasse.
// Rechte wie bei den Einzel-Endpunkten: Aufgaben stellen = requireAssignAccess (owner/shared-edit, Klasse ohne
// Betreuung wird übernommen), Stand ansehen = requireClassAccess(view).

import { Hono, type Context } from "hono";
import { istRaetsel } from "@schule/kern/src/shared/raetsel.ts";
import { entryRules, LEGACY_PLAN_RULES, type SheetCountBy } from "../src/shared/api-types.ts";
import { normalizeLessonDays } from "@schule/kern/src/shared/schedule.ts";
import type {
  AssignKind, AssignRequest, AssignResult, AssignUndo, BlockClassStatus, ClassCatalogStatus, ClassUse, DistributeRequest, OverlapResult, RecipientChange,
  DistributeResult, DistributeTarget, HomeworkRequest, NewWorksheet, OwnUsage, PracticeSheet, ReleasedItem, SheetSection,
  WorksheetItem, WorksheetMode, WorksheetRequest,
} from "../src/shared/api-types.ts";
import type { Level, Niveau } from "../src/content/types.ts";
import { hasNiveau } from "@schule/kern/src/shared/grades.ts";
import { clampLevel } from "../src/content/progress.ts";
import type { AppEnv } from "./api.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { ACCESSIBLE_CLASSES_SQL, classAccess, effectiveGrade, effectiveLevel, mayChangeOwn, requireAssignAccess, requireClassAccess } from "./access.ts";
import { readyBlock, seriesBlockIds, visibleIn, withdrawnShare, type BlockCatalog, type CatalogBlock, type TaskFactory } from "./blocks.ts";
import { all, get, newId, nowIso, run, transaction, type AssignmentRow, type ClassRow, type Db, type UserRow } from "./db.ts";
import { isLevel, optionsJson, partWithdrawn } from "@schule/kern/server/domain.ts";
import { insertWorksheet, MAX_WORKSHEET_ITEMS, validateWorksheet, worksheetFromRow, worksheetOrigin, type WorksheetRow } from "./worksheets.ts";
import { deleteGroupChecked, insertGroup, type NewGroup, type NewGroupPart } from "@schule/kern/server/groups.ts";
import { homeworkOverlap, insertRecipients, loadClassRecipients, partialTargetChecked, recipientsOf, removeRecipients, validateRecipients } from "@schule/kern/server/audience.ts";
import { findSheet, publicView, withSeries } from "@schule/kern/server/sheets.ts";

/** Grenzen je Anfrage: Hausaufgabe „je Übung“ legt eine Zuweisung je Übung und Klasse an. */
export const MAX_EACH_BLOCKS = 30;
const MAX_BLOCKS = 600;
const MAX_CLASSES = 20;
const KINDS: readonly AssignKind[] = ["homework", "release", "worksheet"];
const COUNT_BY: readonly SheetCountBy[] = ["teacher", "child", "min"];
/** Aufgaben je Übung, wenn nichts angegeben ist (wie beim freien Üben) */
export const DEFAULT_PART_COUNT = 6;
/** höchstens so viele Teile (Übungen/Serien) in EINER Hausaufgabe */
export const MAX_GROUP_PARTS = 150;

function requireTeacher(c: Context<AppEnv>): UserRow {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
  return user;
}

async function readBody(c: Context): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON-Objekt.");
  return body as Record<string, unknown>;
}

const isInt = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function stringList(value: unknown, field: string, max: number): string[] {
  if (!Array.isArray(value) || value.length > max || !value.every((item) => typeof item === "string" && item.length <= 200)) {
    throw new HttpError(400, `${field} muss eine Liste mit höchstens ${max} Einträgen sein.`);
  }
  return [...new Set(value as string[])];
}

function dueDateOf(value: unknown): string | null {
  const due = value ?? null;
  if (due !== null && !isIsoDate(due)) throw new HttpError(400, "Das Fälligkeitsdatum muss im Format JJJJ-MM-TT sein.");
  return due;
}

function noteOf(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string" || value.length > 500) throw new HttpError(400, "Der Hinweis darf höchstens 500 Zeichen haben.");
  return value.trim() || undefined;
}

function titleOf(value: unknown, fallback?: string): string {
  const title = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (!title && fallback) return fallback;
  if (title.length < 1 || title.length > 120) throw new HttpError(400, "Titel: bitte 1–120 Zeichen.");
  return title;
}

/** Prüft die Anfrage und gibt sie normalisiert zurück (Übungen in Buchreihenfolge, nur fertige). */
export function validateAssignRequest(raw: Record<string, unknown>, catalog: BlockCatalog): { request: AssignRequest; blocks: CatalogBlock[] } {
  const kind = raw.kind as AssignKind;
  if (!KINDS.includes(kind)) throw new HttpError(400, "Unbekannte Art (kind): homework, release oder worksheet.");
  const classIds = stringList(raw.classIds, "classIds", MAX_CLASSES);
  if (kind !== "worksheet" && classIds.length === 0) throw new HttpError(400, "Bitte mindestens eine Klasse wählen.");
  const ids = stringList(raw.blockIds, "blockIds", MAX_BLOCKS);
  if (ids.length === 0) throw new HttpError(400, "Bitte mindestens eine Übung wählen.");
  const unknown = ids.filter((id) => !readyBlock(catalog, id));
  if (unknown.length) throw new HttpError(400, `Diese Übungen gibt es nicht oder sie haben noch keine Aufgaben: ${unknown.slice(0, 10).join(", ")}`);
  const blocks = ids.map((id) => catalog.get(id)!).sort((a, b) => a.order - b.order);
  const blockIds = blocks.map((block) => block.id);

  if (kind === "release") return { request: { kind, classIds, blockIds }, blocks };

  if (!isLevel(raw.level)) throw new HttpError(400, "Die Stufe muss 1, 2 oder 3 sein.");
  const level = raw.level;
  const dueDate = dueDateOf(raw.dueDate);
  const note = noteOf(raw.note);

  if (kind === "homework") {
    if (raw.split !== "each" && raw.split !== "mixed") throw new HttpError(400, "split muss \"each\" oder \"mixed\" sein.");
    const request: HomeworkRequest = { kind, classIds, blockIds, level, split: raw.split, count: 0, dueDate };
    if (raw.split === "each") {
      if (blocks.length > MAX_EACH_BLOCKS) throw new HttpError(400, `Höchstens ${MAX_EACH_BLOCKS} Übungen je Übung einzeln. Für mehr bitte „gemischt“ wählen.`);
      if (!isInt(raw.count, 3, 20)) throw new HttpError(400, "Die Anzahl der Aufgaben muss zwischen 3 und 20 liegen.");
    } else {
      if (!isInt(raw.count, 2, MAX_WORKSHEET_ITEMS)) throw new HttpError(400, `Gemischt: insgesamt 2 bis ${MAX_WORKSHEET_ITEMS} Aufgaben.`);
      request.title = titleOf(raw.title, "Gemischte Übung");
    }
    request.count = raw.count;
    if (note) request.note = note;
    return { request, blocks };
  }

  if (!isInt(raw.perBlock, 1, 3)) throw new HttpError(400, "Aufgaben je Übung: 1, 2 oder 3.");
  if (raw.mode !== "fixed" && raw.mode !== "variant-same-level") throw new HttpError(400, "mode muss \"fixed\" oder \"variant-same-level\" sein.");
  const request: WorksheetRequest = { kind, classIds, blockIds, title: titleOf(raw.title), perBlock: raw.perBlock, mode: raw.mode, level, dueDate };
  if (note) request.note = note;
  return { request, blocks };
}

// ---------------------------------------------------------------------------
// Aufgaben für Blätter erzeugen

function shuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Zufällige Auswahl von n Elementen; Reihenfolge wie im Original */
function sample<T>(items: readonly T[], n: number): T[] {
  const picked = new Set(shuffle(items.map((_, i) => i)).slice(0, n));
  return items.filter((_, i) => picked.has(i));
}

/** Je Block `per` Aufgaben auf der (auf den Block begrenzten) Stufe erzeugen */
function makeItems(blocks: readonly { block: CatalogBlock; per: number }[], level: Level, makeTask: TaskFactory): WorksheetItem[] {
  const items: WorksheetItem[] = [];
  for (const { block, per } of blocks) {
    const used = clampLevel(level, block.levels);
    for (let i = 0; i < per; i++) {
      const task = makeTask(block.id, used);
      if (!task) throw new HttpError(500, `Zur Übung „${block.title}“ konnte gerade keine Aufgabe erzeugt werden. Bitte versuch es nochmal.`);
      items.push({ blockId: block.id, level: used, task });
    }
  }
  return items;
}

/** Gemischt: insgesamt `total` Aufgaben, möglichst gleichmäßig über die Übungen verteilt, in zufälliger Reihenfolge */
export function mixPlan(blocks: readonly CatalogBlock[], total: number): { block: CatalogBlock; per: number }[] {
  if (total <= blocks.length) return sample(blocks, total).map((block) => ({ block, per: 1 }));
  const base = Math.floor(total / blocks.length);
  const extra = new Set(sample(blocks, total - base * blocks.length).map((block) => block.id));
  return blocks.map((block) => ({ block, per: base + (extra.has(block.id) ? 1 : 0) }));
}

/** Blatt: je Übung `per` Aufgaben; mehr als 30 → so viele Übungen zufällig ziehen, dass es passt (Buchreihenfolge bleibt) */
export function sheetPlan(blocks: readonly CatalogBlock[], per: number): { block: CatalogBlock; per: number }[] {
  const fit = Math.floor(MAX_WORKSHEET_ITEMS / per);
  return (blocks.length > fit ? sample(blocks, fit) : [...blocks]).map((block) => ({ block, per }));
}

// ---------------------------------------------------------------------------
// Stand je Klasse

/** forStudent: nur Hausaufgaben, die für dieses Kind gelten (Sicht eines Kindes, z. B. „Mein Fortschritt“) */
export function classCatalogStatus(db: Db, catalog: BlockCatalog, classId: string, today: string, forStudent?: string): ClassCatalogStatus {
  const blocks: Record<string, BlockClassStatus> = {};
  const entry = (id: string) => (blocks[id] ??= {});
  const noteHomework = (id: string, due: string | null, kids: number | null) => {
    // zurückgezogene Werkstatt-Übung: die Kinder sehen die Hausaufgabe nicht – nicht „offen“, sondern als zurückgezogen gekennzeichnet
    const gone = catalog.get(id)?.withdrawn === true;
    const open = !gone && (due === null || due >= today);
    const next = { open, due, ...(kids === null ? {} : { kids }), ...(gone ? { withdrawn: true } : {}) };
    const current = entry(id).homework;
    if (!current) { entry(id).homework = next; return; }
    if (open && !current.open) { entry(id).homework = next; return; }
    if (open === current.open) {
      // offen: nächster Termin (mit Termin vor ohne); vorbei: letzter Termin; gleicher Termin: Klassen-HA vor Teil-HA
      const better = open ? (due !== null && (current.due === null || due < current.due)) : (due !== null && (current.due === null || due > current.due));
      if (better || (due === current.due && kids === null && current.kids !== undefined)) entry(id).homework = next;
    }
  };
  // Teil-Hausaufgaben: Anzahl der Kinder (nur noch Mitglieder)
  const recipients = loadClassRecipients(db, [classId]);
  const members = new Set(all<{ user_id: string }>(db, "SELECT user_id FROM memberships WHERE class_id = ? AND role = 'student'", classId).map((row) => row.user_id));
  const kidsOf = (row: AssignmentRow) => {
    const set = recipientsOf(recipients, row);
    return set ? [...set].filter((id) => members.has(id)).length : null;
  };

  const rows = all<AssignmentRow & { data_json: string | null }>(
    db,
    "SELECT a.*, w.data_json FROM assignments a LEFT JOIN worksheets w ON w.id = a.worksheet_id WHERE a.class_id = ?",
    classId,
  );
  let openAssignments = 0;
  let withdrawnAssignments = 0;
  for (const row of rows) {
    if (forStudent && recipientsOf(recipients, row) && !recipientsOf(recipients, row)!.has(forStudent)) continue;
    // Zuweisung nur aus zurückgezogenen Werkstatt-Übungen: die Kinder sehen sie nicht, sie ist nicht „offen“
    const goneAll = row.kind === "block"
      ? !!row.block_id && catalog.get(row.block_id)?.withdrawn === true
      : (() => { const share = withdrawnShare(seriesBlockIds(row.data_json), catalog); return share.total > 0 && share.withdrawn === share.total; })();
    // Teile einer Hausaufgabe zählen nicht einzeln (die Gruppe zählt unten einmal)
    if (!row.group_id && (row.due_date === null || row.due_date >= today)) {
      if (goneAll) withdrawnAssignments++;
      else openAssignments++;
    }
    if (row.kind === "block") {
      if (row.block_id && catalog.has(row.block_id)) noteHomework(row.block_id, row.due_date, kidsOf(row));
      continue;
    }
    if (!row.data_json) continue;
    const mix = worksheetOrigin(row.data_json) === "homework-mix";
    let items: { blockId?: unknown }[] = [];
    try { items = (JSON.parse(row.data_json) as { items?: { blockId?: unknown }[] }).items ?? []; } catch { /* kaputtes Blatt: ohne Marken */ }
    for (const id of new Set(items.map((item) => item.blockId).filter((id): id is string => typeof id === "string" && catalog.has(id)))) {
      if (mix) noteHomework(id, row.due_date, kidsOf(row));
      else entry(id).worksheet = true;
    }
  }
  const released = all<{ block_id: string }>(db, "SELECT block_id FROM class_releases WHERE class_id = ?", classId).filter((r) => readyBlock(catalog, r.block_id));
  for (const { block_id } of released) entry(block_id).released = true;
  // Hausaufgaben aus mehreren Übungen: sind alle Teile zurückgezogen, sehen die Kinder sie nicht
  const groupParts = new Map<string, boolean[]>();
  const isGone = (id: string) => catalog.get(id)?.withdrawn === true;
  for (const part of all<{ group_id: string; block_id: string | null; options_json: string | null; worksheet_id: string | null; ws_data: string | null; ws_exists: number | null }>(
    db,
    "SELECT a.group_id, a.block_id, a.options_json, a.worksheet_id, w.data_json AS ws_data, w.id IS NOT NULL AS ws_exists FROM assignments a LEFT JOIN worksheets w ON w.id = a.worksheet_id WHERE a.class_id = ? AND a.group_id IS NOT NULL",
    classId,
  )) {
    // Serien-Teil weg: Serie gelöscht oder alle Aufgaben aus zurückgezogenen Übungen (wie partGone in groups.ts)
    const ids = part.worksheet_id ? seriesBlockIds(part.ws_data) : [];
    const gone = part.worksheet_id ? !part.ws_exists || (ids.length > 0 && ids.every(isGone)) : partWithdrawn(isGone, part.block_id, part.options_json);
    groupParts.set(part.group_id, [...(groupParts.get(part.group_id) ?? []), gone]);
  }
  for (const g of all<{ id: string }>(db, "SELECT id FROM assignment_groups WHERE class_id = ? AND (due_date IS NULL OR due_date >= ?)", classId, today)
    .filter((g) => !forStudent || !recipients.groups.has(g.id) || recipients.groups.get(g.id)!.has(forStudent))) {
    const parts = groupParts.get(g.id) ?? [];
    if (parts.length > 0 && parts.every(Boolean)) withdrawnAssignments++;
    else openAssignments++;
  }
  return { classId, studentCount: members.size, openAssignments, ...(withdrawnAssignments ? { withdrawnAssignments } : {}), released: released.length, blocks };
}

/**
 * Unterrichtstage einer Klasse setzen (REST PUT /classes/:id/lesson-days und MCP unterrichtstage_setzen). Nur mit
 * Bearbeitungsrecht (owner/shared-edit); gilt für alle Lehrkräfte der Klasse. [] = nicht eingestellt.
 */
export function setLessonDays(db: Db, user: UserRow, classId: string, raw: unknown): number[] {
  requireClassAccess(db, classId, user, "edit");
  const days = normalizeLessonDays(raw);
  if (!days) throw new HttpError(400, "Unterrichtstage: eine Liste von Wochentagen 1 (Mo) bis 5 (Fr), höchstens 5.");
  run(db, "UPDATE classes SET lesson_days = ? WHERE id = ?", days.length ? JSON.stringify(days) : null, classId);
  return days;
}

/**
 * Jahrgang einer Klasse von Hand einstellen (REST PUT /classes/:id/grade). Rechte wie bei den Unterrichtstagen
 * (owner/shared-edit). null = automatisch (aus dem Klassennamen); der IServ-Abgleich ändert nur grade, nie den Override.
 */
export function setClassGrade(db: Db, user: UserRow, classId: string, raw: unknown): number | null {
  requireClassAccess(db, classId, user, "edit");
  if (raw !== null && !(typeof raw === "number" && Number.isInteger(raw) && raw >= 5 && raw <= 13)) {
    throw new HttpError(400, "Jahrgang: eine Zahl von 5 bis 13 oder null (automatisch).");
  }
  run(db, "UPDATE classes SET grade_override = ? WHERE id = ?", raw, classId);
  return raw;
}

/** Kursniveau einer Klasse gültig? ("gA" | "eA") */
export const isNiveau = (raw: unknown): raw is Niveau => raw === "gA" || raw === "eA";

/**
 * Kursniveau einer Klasse von Hand einstellen (REST PUT /classes/:id/level). Rechte wie beim Jahrgang. Nur im
 * Jahrgang 12/13 (sonst 400). null = automatisch (aus dem IServ-Gruppennamen); der Abgleich ändert nie den Override.
 */
export function setClassLevel(db: Db, user: UserRow, classId: string, raw: unknown): Niveau | null {
  requireClassAccess(db, classId, user, "edit");
  if (raw !== null && !isNiveau(raw)) throw new HttpError(400, "Kursniveau: \"gA\", \"eA\" oder null (automatisch).");
  const row = get<ClassRow>(db, "SELECT * FROM classes WHERE id = ?", classId);
  if (!row || !hasNiveau(effectiveGrade(row))) throw new HttpError(400, "Das Kursniveau gibt es nur im Jahrgang 12/13.");
  run(db, "UPDATE classes SET level_override = ? WHERE id = ?", raw, classId);
  return raw;
}

/**
 * eA-only-Übungen an eine Klasse mit wirksamem Kursniveau gA (Grundkurs): erlaubt (Lehrkraft entscheidet), die Kinder
 * sehen sie als „eA“ gekennzeichnet. Liefert den kurzen Hinweis für die Lehrkraft (null = nichts zu melden).
 * Gilt für Übungen, Serien und Pläne (jeweils über ihre Übungen).
 */
export function niveauNotice(db: Db, catalog: BlockCatalog, classIds: readonly string[], blockIds: Iterable<string>): string | null {
  const eaBlocks = [...new Set(blockIds)].map((id) => catalog.get(id)).filter((b): b is CatalogBlock => !!b && !visibleIn(b, "gA"));
  if (!eaBlocks.length) return null;
  const gaNames: string[] = [];
  for (const classId of classIds) {
    const row = get<ClassRow>(db, "SELECT * FROM classes WHERE id = ?", classId);
    if (row && effectiveLevel(row) === "gA") gaNames.push(row.name);
  }
  if (!gaNames.length) return null;
  const what = eaBlocks.length === 1 ? `„${eaBlocks[0].title}“ ist eine eA-Übung` : `${eaBlocks.length} der Übungen sind eA-Übungen`;
  return `Hinweis: ${what}, die Klasse ${gaNames.join(", ")} ist als Grundkurs (gA) eingestellt. Die Schüler:innen sehen sie mit dem Zeichen „eA“.`;
}

// ---------------------------------------------------------------------------
// Neues Modell: WAS × WIE

const sectionOf = (block: CatalogBlock) => (block.section ? `${block.section} ${block.sectionTitle}`.trim() : block.sectionTitle || "Streifzug");

/** Übungen als Einträge: je Katalog-Abschnitt eine Überschrift, je Übung ein Eintrag (Titel = Übung) */
export function blockSections(blocks: readonly CatalogBlock[]): SheetSection[] {
  const sections: SheetSection[] = [];
  for (const block of blocks) {
    const title = sectionOf(block);
    let section = sections.at(-1);
    if (!section || section.title !== title) { section = { title, items: [] }; sections.push(section); }
    section.items.push({ text: block.title, blockIds: [block.id] });
  }
  return sections;
}

export interface ValidDistribute {
  request: DistributeRequest;
  /** nur bei target "blocks": fertige Übungen in Buchreihenfolge */
  blocks: CatalogBlock[];
}

/** Prüft die Anfrage (ohne Rechte und ohne Serie/Plan nachzuschlagen) */
export function validateDistribute(raw: Record<string, unknown>, catalog: BlockCatalog): ValidDistribute {
  const mode = raw.mode;
  if (mode !== "release" && mode !== "homework") throw new HttpError(400, "mode muss \"release\" oder \"homework\" sein.");
  const classIds = stringList(raw.classIds, "classIds", MAX_CLASSES);
  if (classIds.length === 0) throw new HttpError(400, "Bitte mindestens eine Klasse wählen.");
  const rawTarget = (raw.target ?? {}) as Record<string, unknown>;
  let target: DistributeTarget;
  let blocks: CatalogBlock[] = [];
  if (rawTarget.type === "blocks") {
    const ids = stringList(rawTarget.blockIds, "blockIds", MAX_BLOCKS);
    if (ids.length === 0) throw new HttpError(400, "Bitte mindestens eine Übung wählen.");
    const unknown = ids.filter((id) => !readyBlock(catalog, id));
    if (unknown.length) throw new HttpError(400, `Diese Übungen gibt es nicht oder sie haben noch keine Aufgaben: ${unknown.slice(0, 10).join(", ")}`);
    blocks = ids.map((id) => catalog.get(id)!).sort((a, b) => a.order - b.order);
    if (mode === "homework" && blocks.length > MAX_GROUP_PARTS) throw new HttpError(400, `Als Hausaufgabe höchstens ${MAX_GROUP_PARTS} Übungen auf einmal.`);
    target = { type: "blocks", blockIds: blocks.map((block) => block.id) };
  } else if (rawTarget.type === "series" && typeof rawTarget.worksheetId === "string" && rawTarget.worksheetId) {
    target = { type: "series", worksheetId: rawTarget.worksheetId };
  } else if (rawTarget.type === "plan" && typeof rawTarget.sheetId === "string" && rawTarget.sheetId) {
    target = { type: "plan", sheetId: rawTarget.sheetId };
  } else {
    throw new HttpError(400, "target: blocks (blockIds), series (worksheetId) oder plan (sheetId).");
  }
  const request: DistributeRequest = { target, mode, classIds };
  if (mode === "homework") {
    request.dueDate = dueDateOf(raw.dueDate);
    if (raw.count !== undefined && raw.count !== null && !isInt(raw.count, 3, 20)) throw new HttpError(400, "Die Anzahl der Aufgaben muss zwischen 3 und 20 liegen.");
    request.count = (raw.count as number | undefined) ?? DEFAULT_PART_COUNT;
    if (raw.countBy !== undefined && raw.countBy !== null) {
      if (!COUNT_BY.includes(raw.countBy as SheetCountBy)) throw new HttpError(400, 'countBy muss "teacher", "child" oder "min" sein.');
      if (target.type === "blocks" && raw.countBy !== "teacher") request.countBy = raw.countBy as SheetCountBy;
    }
    if (raw.examples !== undefined && raw.examples !== null) {
      if (typeof raw.examples !== "boolean") throw new HttpError(400, "examples muss true oder false sein.");
      // Aufgabenserien haben keine Beispiele („So geht’s“ erzeugt ähnliche Aufgaben aus der Übung)
      if (raw.examples === false && target.type !== "series") request.examples = false;
    }
    if (raw.dueDates !== undefined && raw.dueDates !== null) {
      if (typeof raw.dueDates !== "object" || Array.isArray(raw.dueDates)) throw new HttpError(400, "dueDates: je Klasse ein Datum (JJJJ-MM-TT).");
      const dueDates: Record<string, string> = {};
      for (const [classId, due] of Object.entries(raw.dueDates as Record<string, unknown>)) {
        if (!classIds.includes(classId)) throw new HttpError(400, "dueDates: nur für gewählte Klassen.");
        if (!isIsoDate(due)) throw new HttpError(400, "Das Fälligkeitsdatum muss im Format JJJJ-MM-TT sein.");
        dueDates[classId] = due;
      }
      if (Object.keys(dueDates).length) request.dueDates = dueDates;
    }
    const note = noteOf(raw.note);
    if (note) request.note = note;
    if (raw.title !== undefined && raw.title !== null && raw.title !== "") request.title = titleOf(raw.title);
  }
  // Teil-Hausaufgabe: nur als Hausaufgabe und für genau eine Klasse (Prüfung der Kinder in distribute)
  if (raw.studentIds !== undefined && raw.studentIds !== null) {
    if (mode !== "homework") throw new HttpError(400, "Einzelne Schüler:innen gehen nur bei einer Hausaufgabe.");
    if (classIds.length !== 1) throw new HttpError(400, "Einzelne Schüler:innen gehen nur für genau eine Klasse.");
    if (!Array.isArray(raw.studentIds) || !raw.studentIds.every((id) => typeof id === "string")) throw new HttpError(400, "studentIds muss eine Liste von Schüler:innen sein.");
    request.studentIds = [...new Set(raw.studentIds as string[])];
    if (raw.onOverlap !== undefined && raw.onOverlap !== null) {
      if (raw.onOverlap !== "skip" && raw.onOverlap !== "add") throw new HttpError(400, 'onOverlap muss "skip" oder "add" sein.');
      request.onOverlap = raw.onOverlap;
    }
  }
  return { request, blocks };
}

// ---------------------------------------------------------------------------
// Service (REST-Routen und MCP rufen dieselben Funktionen; Rolle „Lehrkraft“ prüft der Aufrufer)

export interface AssignDeps {
  db: Db;
  catalog: BlockCatalog;
  makeTask?: TaskFactory;
  builtinSheets?: readonly PracticeSheet[];
}

/** 404 für Klassen, die die Lehrkraft gar nicht sieht (vor dem eigentlichen Recht, das requireAssignAccess prüft) */
export function requireVisibleClass(db: Db, classId: string, user: UserRow) {
  const pre = classAccess(db, classId, user);
  if (!pre.exists || (pre.access === "none" && !pre.member)) throw new HttpError(404, "Diese Klasse gibt es nicht.");
}

function insertAssignment(db: Db, user: UserRow, classId: string, fields: Pick<AssignmentRow, "kind" | "block_id" | "worksheet_id" | "level" | "count" | "due_date" | "note" | "options_json" | "audience">, at: string) {
  const id = newId();
  run(
    db,
    "INSERT INTO assignments (id, class_id, kind, block_id, worksheet_id, level, count, due_date, note, created_by, created_at, options_json, audience) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id, classId, fields.kind, fields.block_id, fields.worksheet_id, fields.level, fields.count, fields.due_date, fields.note, user.id, at, fields.options_json ?? null, fields.audience ?? "class",
  );
  return id;
}

/** heutiges Datum (Server-Zeitzone) bzw. das mitgeschickte (Tests, Client-Tag) */
const localToday = (value: unknown) => (isIsoDate(value) ? value : new Date().toLocaleDateString("sv-SE"));

/**
 * Offene Teil-Hausaufgabe derselben Lehrkraft mit gleichem Inhalt (Übung bzw. Serie bzw. Plan, Stufe, Anzahl-Regel,
 * Termin, Notiz) – dorthin werden Kinder ergänzt statt eine zweite Zeile anzulegen.
 */
function mergeTarget(
  db: Db, user: UserRow, classId: string, today: string,
  wanted: { group: NewGroup } | { single: Pick<AssignmentRow, "kind" | "block_id" | "worksheet_id" | "level" | "count" | "due_date" | "note" | "options_json"> },
): { assignmentId: string } | { groupId: string } | null {
  if ("single" in wanted) {
    const f = wanted.single;
    const row = get<{ id: string }>(
      db,
      `SELECT id FROM assignments WHERE class_id = ? AND audience = 'students' AND group_id IS NULL AND created_by = ? AND kind = ?
         AND block_id IS ? AND worksheet_id IS ? AND level = ? AND count = ? AND COALESCE(options_json, '') = ? AND due_date IS ?
         AND COALESCE(note, '') = ? AND (due_date IS NULL OR due_date >= ?)
       ORDER BY created_at DESC LIMIT 1`,
      classId, user.id, f.kind, f.block_id, f.worksheet_id, f.level, f.count, f.options_json ?? "", f.due_date, f.note ?? "", today,
    );
    return row ? { assignmentId: row.id } : null;
  }
  const g = wanted.group;
  const candidates = all<{ id: string }>(
    db,
    `SELECT id FROM assignment_groups WHERE class_id = ? AND audience = 'students' AND created_by = ? AND kind = ? AND sheet_id IS ?
       AND due_date IS ? AND COALESCE(note, '') = ? AND (due_date IS NULL OR due_date >= ?) ORDER BY created_at DESC`,
    classId, user.id, g.kind, g.sheetId, g.dueDate, g.note ?? "", today,
  );
  const want = g.parts.map((part) => [part.kind, part.kind === "block" ? part.blockId : part.worksheetId, part.level, part.count, optionsJson(part) ?? ""].join("|"));
  for (const candidate of candidates) {
    const have = all<AssignmentRow>(db, "SELECT * FROM assignments WHERE group_id = ? ORDER BY rowid", candidate.id)
      .map((part) => [part.kind, part.kind === "block" ? part.block_id : part.worksheet_id, part.level, part.count, part.options_json ?? ""].join("|"));
    if (have.length === want.length && have.every((key, index) => key === want[index])) return { groupId: candidate.id };
  }
  return null;
}

/** neue Freigaben (bestehende bleiben unverändert); gibt die NEU freigegebenen Block-IDs zurück */
function releaseBlocks(db: Db, user: UserRow, classId: string, blockIds: readonly string[], at: string) {
  const added: string[] = [];
  for (const blockId of blockIds) {
    const result = run(db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(class_id, block_id) DO NOTHING", classId, blockId, user.id, at);
    if (Number(result.changes) > 0) added.push(blockId);
  }
  return added;
}

/** Freigaben entfernen: Owner jede, shared-edit nur eigene (wie beim Löschen von Zuweisungen) */
function revokeBlocks(db: Db, user: UserRow, classId: string, blockIds: readonly string[]) {
  const info = requireClassAccess(db, classId, user, "edit");
  const removed: string[] = [];
  for (const blockId of blockIds) {
    const result = info.access === "owner"
      ? run(db, "DELETE FROM class_releases WHERE class_id = ? AND block_id = ?", classId, blockId)
      : run(db, "DELETE FROM class_releases WHERE class_id = ? AND block_id = ? AND teacher_id = ?", classId, blockId, user.id);
    if (Number(result.changes) > 0) removed.push(blockId);
  }
  return removed;
}

// --- Aufgabenserien und Trainingspläne freigeben / zurücknehmen -------------------------------------------------

const itemTable = (type: ReleasedItem["type"]) => (type === "series"
  ? { table: "worksheet_releases", column: "worksheet_id" }
  : { table: "sheet_classes", column: "sheet_id" });

/** neue Freigabe; true = neu (schon Freigegebenes bleibt, wie es ist) */
function releaseItem(db: Db, user: UserRow, item: ReleasedItem, at: string) {
  const { table, column } = itemTable(item.type);
  const result = run(db, `INSERT INTO ${table} (${column}, class_id, teacher_id, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(${column}, class_id) DO NOTHING`, item.id, item.classId, user.id, at);
  return Number(result.changes) > 0;
}

/** Freigabe entfernen: Owner jede, shared-edit nur eigene */
function revokeItem(db: Db, user: UserRow, item: ReleasedItem) {
  const info = requireClassAccess(db, item.classId, user, "edit");
  const { table, column } = itemTable(item.type);
  const result = info.access === "owner"
    ? run(db, `DELETE FROM ${table} WHERE ${column} = ? AND class_id = ?`, item.id, item.classId)
    : run(db, `DELETE FROM ${table} WHERE ${column} = ? AND class_id = ? AND teacher_id = ?`, item.id, item.classId, user.id);
  return Number(result.changes) > 0;
}

function ownSeries(db: Db, user: UserRow, id: string) {
  const row = get<WorksheetRow>(db, "SELECT * FROM worksheets WHERE id = ? AND owner_id = ?", id, user.id);
  if (!row) throw new HttpError(404, "Diese Aufgabenserie gibt es nicht (mehr).");
  const sheet = worksheetFromRow(row, user.id);
  if (sheet.kind === "test") throw new HttpError(400, "Ein Test wird mit „Test anlegen“ für eine Klasse angelegt, nicht als Hausaufgabe oder Freigabe verteilt.");
  return sheet;
}

/** eigener oder eingebauter Trainingsplan */
function usablePlan(db: Db, builtinSheets: readonly PracticeSheet[], user: UserRow, id: string): PracticeSheet {
  const found = findSheet(db, builtinSheets, id);
  if (!found || (found.ownerId !== null && found.ownerId !== user.id)) throw new HttpError(404, "Diesen Trainingsplan gibt es nicht (mehr).");
  return found.sheet;
}

// --- Verteilen: WAS × WIE ---------------------------------------------------------------------------------------

/** POST /distribute: Anfrage wie DistributeRequest (ungeprüft) */
export function distribute({ db, catalog, builtinSheets = [] }: AssignDeps, user: UserRow, raw: Record<string, unknown>): DistributeResult {
  const { request, blocks } = validateDistribute(raw, catalog);
  for (const classId of request.classIds) requireVisibleClass(db, classId, user);
  const now = nowIso();
  const target = request.target;
  const dueDate = request.dueDate ?? null;
  const note = request.note ?? null;
  const count = request.count ?? DEFAULT_PART_COUNT;
  /** Termin je Klasse (abweichend je Unterrichtstagen) */
  const dueFor = (classId: string) => request.dueDates?.[classId] ?? dueDate;
  /** Anzahl-Regel für Übungen (wie im Plan); „Kind wählt“: count = Vorschlag 6 */
  const countBy = request.countBy;
  const partCount = countBy === "child" ? DEFAULT_PART_COUNT : count;
  /** „Beispiele („So geht’s“) erlauben“ aus: gilt für alle Teile (Standard: erlaubt, dann steht nichts in den Einstellungen) */
  const noExamples = request.examples === false;
  const partOptions = { ...(countBy && countBy !== "teacher" ? { countBy } : {}), ...(noExamples ? { examples: false as const } : {}) };

  /** Rätsel: ein Rätsel ist eine Runde und genügt, gleich welche Anzahl für die übrigen Übungen gilt */
  const countOf = (blockId: string) => (istRaetsel(blockId) ? 1 : partCount);
  const optionsOf = (blockId: string) => (istRaetsel(blockId) ? (noExamples ? { examples: false as const } : {}) : partOptions);

  // Serie/Plan vorab nachschlagen (404, wenn fremd oder weg); die Hausaufgabe braucht die Einträge als Momentaufnahme
  let series: ReturnType<typeof ownSeries> | null = null;
  let group: NewGroup | null = null;
  if (target.type === "series") series = ownSeries(db, user, target.worksheetId);
  const noticeBlocks: string[] = [];
  if (target.type === "blocks") noticeBlocks.push(...target.blockIds);
  if (series) noticeBlocks.push(...series.items.map((item) => item.blockId));
  if (target.type === "plan") {
    const plan = usablePlan(db, builtinSheets, user, target.sheetId);
    noticeBlocks.push(...plan.sections.flatMap((section) => section.items.flatMap((item) => item.blockIds ?? [])));
    if (request.mode === "homework") {
      const view = withSeries(db, publicView(plan, catalog, true, true), true, catalog);
      const parts = new Map<string, NewGroupPart>();
      // ältere Pläne ohne Vorgabe: Anzahl aus der Verteilung (wie bisher)
      const planRules = plan.rules ?? { ...LEGACY_PLAN_RULES, count };
      view.sections.forEach((section, si) => {
        section.items.forEach((item, ii) => {
          // gelöschte Serie bzw. Eintrag ohne verfügbare Übung (bleibt im Plan an seiner Stelle): kein Teil
          // Kurs-Eintrag: steht als Link im Plan, zählt aber nicht zum Erledigen (Kurs-Hausaufgaben gibt es auf der Kursseite)
          if (item.kind === "note" || item.unavailable || item.kurs) return;
          if (item.worksheetId) {
            if (!parts.has("ws:" + item.worksheetId)) parts.set("ws:" + item.worksheetId, { kind: "worksheet", worksheetId: item.worksheetId, level: 1, count: item.worksheetCount ?? 0, entry: [si, ii] });
            return;
          }
          const rules = entryRules({ rules: planRules }, item);
          const options = {
            ...(rules.countBy !== "teacher" ? { countBy: rules.countBy } : {}),
            ...(rules.levelBy === "fixed" ? { levelBy: "fixed" as const } : {}),
            ...(rules.examples === false || noExamples ? { examples: false as const } : {}),
          };
          // „Kind wählt“: count = Vorschlag (6); erledigt ist der Teil nach einer Runde mit der gewählten Anzahl
          const want = rules.countBy === "child" ? DEFAULT_PART_COUNT : rules.count;
          if (item.mix && item.blockIds.length > 1) {
            // gemischter Eintrag: EIN Teil (block_id = erste Übung, alle Übungen in mix)
            const first = catalog.get(item.blockIds[0])!;
            parts.set(`mix:${si}:${ii}`, { kind: "block", blockId: first.id, mix: item.blockIds, title: item.text, level: rules.startLevel, count: want, entry: [si, ii], ...options });
            return;
          }
          for (const blockId of item.blockIds) {
            const block = catalog.get(blockId)!;
            const existing = parts.get(blockId);
            if (existing) existing.count = Math.max(existing.count, want);
            else parts.set(blockId, { kind: "block", blockId, level: clampLevel(rules.startLevel, block.levels), count: want, entry: [si, ii], ...options });
          }
        });
      });
      if (parts.size === 0) {
        throw new HttpError(400, view.sections.some((section) => section.items.some((item) => item.kurs))
          ? "In diesem Trainingsplan stehen nur Kurse. Als Hausaufgabe gibst du sie unter Aufgaben, Kurse."
          : "In diesem Trainingsplan steht nichts, was die Schüler:innen üben können.");
      }
      if (parts.size > MAX_GROUP_PARTS) throw new HttpError(400, `Ein Trainingsplan als Hausaufgabe hat höchstens ${MAX_GROUP_PARTS} Übungen und Aufgabenserien.`);
      const content: NewGroup["content"] = { sections: view.sections };
      if (view.subtitle) content.subtitle = view.subtitle;
      if (view.intro) content.intro = view.intro;
      if (plan.rules) content.rules = plan.rules;
      group = { kind: "plan", sheetId: plan.id, title: view.title, content, dueDate, note, parts: [...parts.values()] };
    }
  }
  if (target.type === "blocks" && request.mode === "homework" && blocks.length > 1) {
    group = {
      kind: "blocks", sheetId: null, title: request.title ?? `${blocks.length} Übungen`, content: { sections: blockSections(blocks) }, dueDate, note,
      parts: blocks.map((block) => ({ kind: "block", blockId: block.id, level: clampLevel(1, block.levels), count: countOf(block.id), ...optionsOf(block.id) })),
    };
  }

  // Teil-Hausaufgabe (genau eine Klasse): Kinder prüfen
  const kidsClass = request.studentIds ? request.classIds[0] : null;
  const pickedKids = kidsClass ? validateRecipients(db, kidsClass, request.studentIds) : null;
  const today = localToday(raw.today);

  return transaction(db, (): DistributeResult => {
    for (const classId of request.classIds) requireAssignAccess(db, classId, user);
    const out: DistributeResult = { mode: request.mode, assignmentIds: [], groupIds: [], released: 0, taskCount: 0, undo: {} };
    const notice = niveauNotice(db, catalog, request.classIds, noticeBlocks);
    if (notice) out.notice = notice;

    if (request.mode === "homework" && kidsClass && pickedKids) {
      // Kinder, die dasselbe schon offen haben, fallen weg (Standard) – oder bekommen es trotzdem („add“)
      const skipped = request.onOverlap === "add" ? [] : homeworkOverlap(db, kidsClass, target, pickedKids, today).map((hit) => hit.studentId);
      const kids = pickedKids.filter((id) => !skipped.includes(id));
      if (!kids.length) throw new HttpError(409, "Alle haben das schon offen.");
      if (skipped.length) out.skipped = skipped;
      const due = dueFor(kidsClass);
      let single: Pick<AssignmentRow, "kind" | "block_id" | "worksheet_id" | "level" | "count" | "due_date" | "note" | "options_json"> | null = null;
      if (!group) {
        single = series
          ? { kind: "worksheet", block_id: null, worksheet_id: series.id, level: 1, count: series.items.length, due_date: due, note, options_json: null }
          : { kind: "block", block_id: blocks[0].id, worksheet_id: null, level: clampLevel(1, blocks[0].levels), count: countOf(blocks[0].id), due_date: due, note, options_json: optionsJson(optionsOf(blocks[0].id)) };
      }
      const merge = mergeTarget(db, user, kidsClass, today, group ? { group: { ...group, dueDate: due } } : { single: single! });
      if (merge) {
        const added = insertRecipients(db, merge, kids, user.id, now);
        out.merged = true;
        out.recipients = added.length;
        out.undo = { addedRecipients: added.length ? [{ ...merge, userIds: added }] : [] };
      } else if (group) {
        const created = insertGroup(db, user, kidsClass, { ...group, dueDate: due, audience: "students" }, now);
        insertRecipients(db, { groupId: created.groupId }, kids, user.id, now);
        out.groupIds.push(created.groupId);
        out.recipients = kids.length;
        out.undo = { groupIds: out.groupIds };
      } else {
        const id = insertAssignment(db, user, kidsClass, { ...single!, audience: "students" }, now);
        insertRecipients(db, { assignmentId: id }, kids, user.id, now);
        out.assignmentIds.push(id);
        out.recipients = kids.length;
        out.undo = { assignmentIds: out.assignmentIds };
      }
      out.taskCount = group ? group.parts.reduce((sum, part) => sum + part.count, 0) : single!.count;
      return out;
    }

    if (request.mode === "release") {
      if (target.type === "blocks") {
        const released: { classId: string; blockIds: string[] }[] = [];
        for (const classId of request.classIds) {
          const added = releaseBlocks(db, user, classId, target.blockIds, now);
          if (added.length) released.push({ classId, blockIds: added });
          out.released += added.length;
        }
        out.undo = { released };
        return out;
      }
      const type = target.type === "series" ? "series" : "plan";
      const id = target.type === "series" ? target.worksheetId : target.sheetId;
      const releasedItems: ReleasedItem[] = [];
      for (const classId of request.classIds) {
        const item: ReleasedItem = { classId, type, id };
        if (releaseItem(db, user, item, now)) releasedItems.push(item);
      }
      out.released = releasedItems.length;
      out.undo = { releasedItems };
      return out;
    }

    // Hausaufgabe
    if (group) {
      for (const classId of request.classIds) {
        const created = insertGroup(db, user, classId, { ...group, dueDate: dueFor(classId) }, now);
        out.groupIds.push(created.groupId);
      }
      out.taskCount = group.parts.reduce((sum, part) => sum + part.count, 0);
      out.undo = { groupIds: out.groupIds };
      return out;
    }
    for (const classId of request.classIds) {
      if (series) {
        out.assignmentIds.push(insertAssignment(db, user, classId, {
          kind: "worksheet", block_id: null, worksheet_id: series.id, level: 1, count: series.items.length, due_date: dueFor(classId), note,
        }, now));
        out.taskCount = series.items.length;
      } else {
        const block = blocks[0];
        out.assignmentIds.push(insertAssignment(db, user, classId, {
          kind: "block", block_id: block.id, worksheet_id: null, level: clampLevel(1, block.levels), count: countOf(block.id), due_date: dueFor(classId), note,
          options_json: optionsJson(optionsOf(block.id)),
        }, now));
        out.taskCount = countOf(block.id);
      }
    }
    out.undo = { assignmentIds: out.assignmentIds };
    return out;
  });
}

// --- Stand eigener Serien und Pläne je Klasse ---------------------------------------------------------------------

export function ownUsage(db: Db, user: UserRow, today: string): OwnUsage {
  const acc = `SELECT class_id FROM (${ACCESSIBLE_CLASSES_SQL})`;
  const usage: OwnUsage = { series: {}, plans: {} };
  const entry = (map: Record<string, ClassUse[]>, id: string, classId: string, at: string) => {
    const list = (map[id] ??= []);
    let use = list.find((item) => item.classId === classId);
    if (!use) { use = { classId, released: false, homework: null }; list.push(use); }
    if (!use.at || at > use.at) use.at = at;
    return use;
  };
  const noteHomework = (use: ClassUse, due: string | null) => {
    const open = due === null || due >= today;
    const current = use.homework;
    if (!current || (open && !current.open)) { use.homework = { due, open }; return; }
    if (open === current.open) {
      const better = open ? (due !== null && (current.due === null || due < current.due)) : (due !== null && (current.due === null || due > current.due));
      if (better) use.homework = { due, open };
    }
  };
  type UseRow = { id: string; class_id: string; created_at: string };
  for (const row of all<UseRow>(db, `SELECT r.worksheet_id AS id, r.class_id, r.created_at FROM worksheet_releases r JOIN worksheets w ON w.id = r.worksheet_id AND w.owner_id = ? WHERE r.class_id IN (${acc})`, user.id, user.id, user.id)) {
    entry(usage.series, row.id, row.class_id, row.created_at).released = true;
  }
  for (const row of all<UseRow & { due_date: string | null }>(db, `SELECT a.worksheet_id AS id, a.class_id, a.due_date, a.created_at FROM assignments a JOIN worksheets w ON w.id = a.worksheet_id AND w.owner_id = ? WHERE a.group_id IS NULL AND a.class_id IN (${acc})`, user.id, user.id, user.id)) {
    noteHomework(entry(usage.series, row.id, row.class_id, row.created_at), row.due_date);
  }
  for (const row of all<UseRow>(db, `SELECT sc.sheet_id AS id, sc.class_id, sc.created_at FROM sheet_classes sc WHERE sc.class_id IN (${acc})`, user.id, user.id)) {
    entry(usage.plans, row.id, row.class_id, row.created_at).released = true;
  }
  for (const row of all<UseRow & { due_date: string | null }>(db, `SELECT g.sheet_id AS id, g.class_id, g.due_date, g.created_at FROM assignment_groups g WHERE g.kind = 'plan' AND g.sheet_id IS NOT NULL AND g.class_id IN (${acc})`, user.id, user.id)) {
    noteHomework(entry(usage.plans, row.id, row.class_id, row.created_at), row.due_date);
  }
  return usage;
}

// --- älteres Format (homework/release/worksheet) ------------------------------------------------------------------

export function assignLegacy({ db, catalog, makeTask }: AssignDeps, user: UserRow, raw: Record<string, unknown>): AssignResult {
  const { request, blocks } = validateAssignRequest(raw, catalog);
  for (const classId of request.classIds) requireVisibleClass(db, classId, user);
  const now = nowIso();

  // Blatt (Übungsblatt bzw. gemischte Hausaufgabe) VOR der Transaktion erzeugen – die Generatoren brauchen etwas Zeit.
  let sheet: NewWorksheet | null = null;
  let usedBlocks = blocks.length;
  if (request.kind === "worksheet" || (request.kind === "homework" && request.split === "mixed")) {
    if (!makeTask) throw new HttpError(500, "Aufgaben erzeugen geht auf diesem Server gerade nicht.");
    const plan = request.kind === "worksheet" ? sheetPlan(blocks, request.perBlock) : mixPlan(blocks, request.count);
    usedBlocks = plan.length;
    const items = makeItems(plan, request.level, makeTask);
    const mode: WorksheetMode = request.kind === "worksheet" ? request.mode : "variant-free-level";
    const rawSheet = {
      title: request.title,
      mode,
      items: request.kind === "worksheet" ? items : shuffle(items),
      slug: null,
      published: false,
    };
    sheet = validateWorksheet(rawSheet, catalog);
  }

  return transaction(db, (): AssignResult => {
    // owner/shared-edit – oder Klasse ohne Owner: dann wird die Lehrkraft Owner (gleiche Transaktion)
    for (const classId of request.classIds) requireAssignAccess(db, classId, user);
    const base: AssignResult = { kind: request.kind, assignmentIds: [], worksheetId: null, blockCount: usedBlocks, taskCount: 0, released: 0, undo: {} };

    if (request.kind === "release") {
      const released: { classId: string; blockIds: string[] }[] = [];
      for (const classId of request.classIds) {
        const added = releaseBlocks(db, user, classId, request.blockIds, now);
        if (added.length) released.push({ classId, blockIds: added });
        base.released += added.length;
      }
      return { ...base, undo: { released } };
    }

    if (request.kind === "homework" && request.split === "each") {
      for (const classId of request.classIds) {
        for (const block of blocks) {
          base.assignmentIds.push(insertAssignment(db, user, classId, {
            kind: "block", block_id: block.id, worksheet_id: null, level: clampLevel(request.level, block.levels),
            count: request.count, due_date: request.dueDate, note: request.note ?? null,
          }, now));
        }
      }
      return { ...base, taskCount: blocks.length * request.count, undo: { assignmentIds: base.assignmentIds } };
    }

    // gemischte Hausaufgabe oder Übungsblatt: ein Blatt, je Klasse eine Zuweisung darauf
    const worksheetId = insertWorksheet(db, user.id, sheet!, now, request.kind === "homework" ? "homework-mix" : undefined);
    for (const classId of request.classIds) {
      base.assignmentIds.push(insertAssignment(db, user, classId, {
        kind: "worksheet", block_id: null, worksheet_id: worksheetId, level: request.level,
        count: sheet!.items.length, due_date: request.dueDate, note: request.note ?? null,
      }, now));
    }
    return { ...base, worksheetId, taskCount: sheet!.items.length, undo: { worksheetIds: [worksheetId] } };
  });
}

// --- Freigaben zurücknehmen und Rückgängig ------------------------------------------------------------------------

/**
 * Freigaben zurücknehmen (Knopf „Frei“ im Katalog); das Ergebnis enthält das Rückgängig zum Wiederherstellen.
 * Mit worksheetId bzw. sheetId statt blockIds: Freigabe einer Aufgabenserie bzw. eines Trainingsplans.
 */
export function revokeReleases({ db }: AssignDeps, user: UserRow, body: Record<string, unknown>): { removed: number; undo: AssignUndo } {
  if (typeof body.classId !== "string") throw new HttpError(400, "classId fehlt.");
  const classId = body.classId;
  if (typeof body.worksheetId === "string" || typeof body.sheetId === "string") {
    requireVisibleClass(db, classId, user);
    const item: ReleasedItem = typeof body.worksheetId === "string" ? { classId, type: "series", id: body.worksheetId } : { classId, type: "plan", id: body.sheetId as string };
    const removed = transaction(db, () => revokeItem(db, user, item));
    return { removed: removed ? 1 : 0, undo: { revokedItems: removed ? [item] : [] } };
  }
  const blockIds = stringList(body.blockIds, "blockIds", MAX_BLOCKS);
  requireVisibleClass(db, classId, user);
  const removed = transaction(db, () => revokeBlocks(db, user, classId, blockIds));
  return { removed: removed.length, undo: { revoked: removed.length ? [{ classId, blockIds: removed }] : [] } };
}

function recipientChanges(value: unknown, field: string): RecipientChange[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_CLASSES) throw new HttpError(400, `${field} muss eine Liste sein.`);
  return value.map((raw) => {
    const item = (raw ?? {}) as Record<string, unknown>;
    const userIds = stringList(item.userIds, `${field}.userIds`, 200);
    if (typeof item.assignmentId === "string" && item.groupId === undefined) return { assignmentId: item.assignmentId, userIds };
    if (typeof item.groupId === "string" && item.assignmentId === undefined) return { groupId: item.groupId, userIds };
    throw new HttpError(400, `${field}: assignmentId oder groupId nötig.`);
  });
}

/** Rückgängig (AssignUndo, ungeprüft): jede Aktion wird wie einzeln geprüft; schon Gelöschtes wird übergangen. Alles oder nichts. */
export function undoAssign({ db, catalog, builtinSheets = [] }: AssignDeps, user: UserRow, body: Record<string, unknown>) {
  const assignmentIds = body.assignmentIds === undefined ? [] : stringList(body.assignmentIds, "assignmentIds", MAX_BLOCKS * MAX_CLASSES);
  const worksheetIds = body.worksheetIds === undefined ? [] : stringList(body.worksheetIds, "worksheetIds", 10);
  const groups = (value: unknown, field: string) => {
    if (value === undefined) return [];
    if (!Array.isArray(value) || value.length > MAX_CLASSES) throw new HttpError(400, `${field} muss eine Liste sein.`);
    return value.map((item) => {
      const group = (item ?? {}) as Record<string, unknown>;
      if (typeof group.classId !== "string") throw new HttpError(400, `${field}: classId fehlt.`);
      return { classId: group.classId, blockIds: stringList(group.blockIds, `${field}.blockIds`, MAX_BLOCKS) };
    });
  };
  const released = groups(body.released, "released");
  const revoked = groups(body.revoked, "revoked");
  const groupIds = body.groupIds === undefined ? [] : stringList(body.groupIds, "groupIds", MAX_CLASSES);
  const items = (value: unknown, field: string): ReleasedItem[] => {
    if (value === undefined) return [];
    if (!Array.isArray(value) || value.length > MAX_CLASSES) throw new HttpError(400, `${field} muss eine Liste sein.`);
    return value.map((raw) => {
      const item = (raw ?? {}) as Record<string, unknown>;
      if (typeof item.classId !== "string" || typeof item.id !== "string" || (item.type !== "series" && item.type !== "plan")) {
        throw new HttpError(400, `${field}: classId, type (series/plan) und id nötig.`);
      }
      return { classId: item.classId, type: item.type, id: item.id };
    });
  };
  const releasedItems = items(body.releasedItems, "releasedItems");
  const revokedItems = items(body.revokedItems, "revokedItems");
  const addedRecipients = recipientChanges(body.addedRecipients, "addedRecipients");
  const removedRecipients = recipientChanges(body.removedRecipients, "removedRecipients");
  for (const group of [...released, ...revoked, ...releasedItems, ...revokedItems]) requireVisibleClass(db, group.classId, user);

  transaction(db, () => {
    for (const id of assignmentIds) {
      const assignment = get<AssignmentRow>(db, "SELECT * FROM assignments WHERE id = ?", id);
      if (!assignment) continue;
      const info = classAccess(db, assignment.class_id, user);
      const mayDelete = mayChangeOwn(info.access, assignment.created_by, user.id);
      if (!mayDelete) throw new HttpError(403, "Diese Zuweisung darf nur die betreuende Lehrkraft (oder wer sie gestellt hat) löschen.");
      run(db, "DELETE FROM assignments WHERE id = ?", id);
    }
    for (const id of worksheetIds) {
      const owner = get<{ owner_id: string }>(db, "SELECT owner_id FROM worksheets WHERE id = ?", id);
      if (!owner) continue;
      if (owner.owner_id !== user.id) throw new HttpError(404, "Diese Aufgabenserie gibt es nicht (mehr).");
      run(db, "DELETE FROM worksheets WHERE id = ?", id); // Zuweisungen darauf per Fremdschlüssel mit
    }
    for (const id of groupIds) deleteGroupChecked(db, user, id);
    for (const change of addedRecipients) {
      const target = partialTargetChecked(db, user, change);
      if (target) removeRecipients(db, target.key, change.userIds);
    }
    for (const change of removedRecipients) {
      const target = partialTargetChecked(db, user, change);
      // nur Kinder, die noch in der Klasse sind
      if (target) insertRecipients(db, target.key, change.userIds.filter((id) => get(db, "SELECT 1 FROM memberships WHERE class_id = ? AND user_id = ? AND role = 'student'", target.classId, id)), user.id, nowIso());
    }
    for (const group of released) revokeBlocks(db, user, group.classId, group.blockIds);
    for (const item of releasedItems) revokeItem(db, user, item);
    const now = nowIso();
    for (const group of revoked) {
      requireAssignAccess(db, group.classId, user);
      releaseBlocks(db, user, group.classId, group.blockIds.filter((id) => readyBlock(catalog, id)), now);
    }
    for (const item of revokedItems) {
      requireAssignAccess(db, item.classId, user);
      const exists = item.type === "series"
        ? get(db, "SELECT 1 FROM worksheets WHERE id = ? AND owner_id = ?", item.id, user.id)
        : findSheet(db, builtinSheets, item.id);
      if (exists) releaseItem(db, user, item, now);
    }
  });
}

/** POST /overlap: welche Kinder haben dasselbe schon als offene, nicht erledigte Hausaufgabe? (Recht: ansehen) */
export function overlap({ db, catalog }: AssignDeps, user: UserRow, raw: Record<string, unknown>): OverlapResult {
  if (typeof raw.classId !== "string") throw new HttpError(400, "classId fehlt.");
  const classId = raw.classId;
  requireVisibleClass(db, classId, user);
  requireClassAccess(db, classId, user, "view");
  const { request } = validateDistribute({ mode: "homework", classIds: [classId], target: raw.target }, catalog);
  const kids = raw.studentIds === undefined || raw.studentIds === null
    ? all<{ user_id: string }>(db, "SELECT user_id FROM memberships WHERE class_id = ? AND role = 'student'", classId).map((row) => row.user_id)
    : validateRecipients(db, classId, raw.studentIds);
  const hits = homeworkOverlap(db, classId, request.target, kids, localToday(raw.today));
  return { overlaps: hits.map((hit) => ({ studentId: hit.studentId, dueDate: hit.dueDate })) };
}

/** Stand je Übung in einer Klasse (Recht: ansehen) */
export function classStatus(db: Db, catalog: BlockCatalog, user: UserRow, classId: string, today: string): ClassCatalogStatus {
  requireClassAccess(db, classId, user, "view");
  return classCatalogStatus(db, catalog, classId, today);
}

export const todayOr = (value: unknown) => (isIsoDate(value) ? value : nowIso().slice(0, 10));

// ---------------------------------------------------------------------------
// Routen

export function assignRoutes(deps: AssignDeps) {
  const { db, catalog } = deps;
  const app = new Hono<AppEnv>();

  app.post("/distribute", async (c) => c.json(distribute(deps, requireTeacher(c), await readBody(c)), 201));

  app.post("/overlap", async (c) => c.json(overlap(deps, requireTeacher(c), await readBody(c))));

  app.get("/usage", (c) => c.json(ownUsage(db, requireTeacher(c), todayOr(c.req.query("today")))));

  app.post("/", async (c) => c.json(assignLegacy(deps, requireTeacher(c), await readBody(c)), 201));

  app.post("/revoke", async (c) => c.json(revokeReleases(deps, requireTeacher(c), await readBody(c))));

  app.post("/undo", async (c) => {
    undoAssign(deps, requireTeacher(c), await readBody(c));
    return c.json({ ok: true as const });
  });

  app.get("/status/:classId", (c) => c.json(classStatus(db, catalog, requireTeacher(c), c.req.param("classId"), todayOr(c.req.query("today")))));

  return app;
}
