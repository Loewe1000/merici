// Aufgabenserien (intern „Übungsblätter“): von der Lehrkraft zusammengestellte KONKRETE Aufgaben (Momentaufnahmen aus
// den Generatoren), EIN Durchgang mit festem Ende. Können Klassen als Hausaufgabe zugewiesen (kind "worksheet"), zum
// freiwilligen Üben freigegeben (worksheet_releases), in Trainingspläne aufgenommen und öffentlich geteilt werden.

import { Hono, type Context } from "hono";
import type { ClassSeries, NewWorksheet, Worksheet, WorksheetExam, WorksheetItem, WorksheetMark, WorksheetMode } from "../src/shared/api-types.ts";
import { DEFAULT_EXAM_SETTINGS, type ExamSettings } from "../src/shared/exam-types.ts";
import type { Level, Step, Task } from "../src/content/types.ts";
import { collectGaps } from "../src/content/check.ts";
import { comboKey, MAX_COMBOS, parseComboKey } from "@schule/luecken/src/content/methods.ts";
import type { AppEnv } from "./api.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { readyBlock, withdrawnBlock, type BlockCatalog } from "./blocks.ts";
import { isLevel } from "@schule/kern/server/domain.ts";
import { all, get, newId, nowIso, run, type Db, type UserRow } from "./db.ts";
import { SLUG_PATTERN } from "@schule/kern/server/sheets.ts";
import { visibleSql } from "@schule/kern/server/audience.ts";
import { readTask } from "@schule/luecken/server/log-compat.ts";

export const MAX_WORKSHEET_BYTES = 400_000;
/**
 * Fassungen je Rechenverfahren (Task.alt) zählen nicht zu MAX_WORKSHEET_BYTES, haben aber ein eigenes Budget für die ganze
 * Serie (Anfrage höchstens 1 MB, server/app.ts). Reicht es nicht, verlieren die letzten Aufgaben ihre Fassungen und
 * bleiben in der gespeicherten Fassung (wie Serien von vor der Verfahrenswahl).
 */
export const MAX_WORKSHEET_ALT_BYTES = 500_000;
export const MAX_WORKSHEET_ITEMS = 30;
const MODES: readonly WorksheetMode[] = ["fixed", "variant-same-level", "variant-free-level"];
/** Zwischenkarten (Überschriften, Hinweise) je Serie */
export const MAX_WORKSHEET_MARKS = 30;
/** Übungen im Pool (Editor „Anzahl frei“) */
const MAX_POOL = 200;
const NOT_FOUND = "Diese Aufgabenserie gibt es nicht (mehr).";

export interface WorksheetRow {
  id: string;
  owner_id: string;
  title: string;
  slug: string | null;
  published: number;
  data_json: string;
  created_at: string;
  updated_at: string;
  /** Ordner (Schema 18); fehlt bei älteren Abfragen mit Spaltenliste */
  folder_id?: string | null;
}

/**
 * origin "homework-mix": vom Server als gemischte Hausaufgabe angelegt (POST /api/assign) – zählt im Katalog als
 * Hausaufgabe statt als Übungsblatt. Bleibt beim Bearbeiten im Blatt-Editor erhalten.
 */
export type WorksheetOrigin = "homework-mix";
type WorksheetData = Pick<Worksheet, "intro" | "mode" | "items" | "marks" | "startLevel" | "pool" | "kind" | "exam"> & { origin?: WorksheetOrigin };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Jeder Schritt braucht mindestens eine Lücke (sonst ist die Aufgabe unvollständig). */
function requireGaps(steps: unknown[], where: string): void {
  steps.forEach((step, si) => {
    let gaps = 0;
    try {
      gaps = isObject(step) && Array.isArray(step.content) ? collectGaps(step as unknown as Step).length : 0;
    } catch {
      gaps = 0;
    }
    if (gaps < 1) throw new HttpError(400, `${where}, Schritt ${si + 1}: Die Aufgabe ist unvollständig (keine Lücke).`);
  });
}

/** Einstellungen eines Tests (wie POST /api/exams); fehlende Werte = Standard */
function parseExamSettings(raw: unknown): ExamSettings {
  if (!isObject(raw)) throw new HttpError(400, "Die Einstellungen des Tests fehlen.");
  const bool = (key: "variants" | "navigation" | "startCode") => {
    const value = raw[key];
    if (value === undefined) return DEFAULT_EXAM_SETTINGS[key];
    if (typeof value !== "boolean") throw new HttpError(400, "Die Einstellungen des Tests sind ungültig.");
    return value;
  };
  let minutes: number | null = DEFAULT_EXAM_SETTINGS.minutes;
  if (raw.minutes !== undefined && raw.minutes !== null) {
    if (typeof raw.minutes !== "number" || !Number.isInteger(raw.minutes) || raw.minutes < 1 || raw.minutes > 600) throw new HttpError(400, "Bearbeitungszeit: 1 bis 600 Minuten.");
    minutes = raw.minutes;
  } else if (raw.minutes === null) {
    minutes = null;
  }
  return { variants: bool("variants"), navigation: bool("navigation"), startCode: bool("startCode"), minutes };
}

/** Punkte je Aufgabe eines Tests: so viele Werte wie Aufgaben, 0,25 bis 100 in Vierteln */
function parseExamPoints(raw: unknown, count: number): number[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw) || raw.length !== count) throw new HttpError(400, "Die Punkte passen nicht zur Aufgabenzahl.");
  return raw.map((p) => {
    if (typeof p !== "number" || !Number.isFinite(p) || p < 0.25 || p > 100) throw new HttpError(400, "Punkte: 0,25 bis 100.");
    return Math.round(p * 4) / 4;
  });
}

/** Prüft und normalisiert ein Übungsblatt aus der Anfrage. */
export function validateWorksheet(raw: unknown, catalog: BlockCatalog): NewWorksheet {
  if (!isObject(raw)) throw new HttpError(400, "Die Aufgabenserie fehlt.");
  if (Buffer.byteLength(JSON.stringify(raw, (key, value) => (key === "alt" ? undefined : value))) > MAX_WORKSHEET_BYTES) throw new HttpError(413, "Die Aufgabenserie ist zu groß (höchstens 400 KB).");
  let altBudget = MAX_WORKSHEET_ALT_BYTES;

  const title = typeof raw.title === "string" ? raw.title.replace(/\s+/g, " ").trim() : "";
  if (title.length < 1 || title.length > 120) throw new HttpError(400, "Titel: bitte 1–120 Zeichen.");
  let intro: string | undefined;
  if (raw.intro !== undefined && raw.intro !== null && raw.intro !== "") {
    if (typeof raw.intro !== "string") throw new HttpError(400, "Der Hinweis muss Text sein.");
    intro = raw.intro.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim() || undefined;
    if (intro && intro.length > 500) throw new HttpError(400, "Hinweis: höchstens 500 Zeichen.");
  }
  if (!MODES.includes(raw.mode as WorksheetMode)) throw new HttpError(400, "Unbekannte Art der Aufgabenserie (mode).");
  const mode = raw.mode as WorksheetMode;

  let slug: string | null = null;
  if (raw.slug !== undefined && raw.slug !== null && raw.slug !== "") {
    slug = typeof raw.slug === "string" ? raw.slug.trim().toLowerCase() : "";
    if (slug.length < 3 || slug.length > 60 || !SLUG_PATTERN.test(slug)) {
      throw new HttpError(400, "Die Adresse darf nur a–z, 0–9 und einzelne Bindestriche enthalten (3–60 Zeichen).");
    }
  }
  if (raw.published !== undefined && typeof raw.published !== "boolean") throw new HttpError(400, "published muss true oder false sein.");
  const published = raw.published === true;

  if (!Array.isArray(raw.items) || raw.items.length < 1 || raw.items.length > MAX_WORKSHEET_ITEMS) {
    throw new HttpError(400, `Eine Aufgabenserie braucht 1–${MAX_WORKSHEET_ITEMS} Aufgaben.`);
  }
  const items: WorksheetItem[] = raw.items.map((entry, index) => {
    const where = `Aufgabe ${index + 1}`;
    if (!isObject(entry)) throw new HttpError(400, `${where} fehlt.`);
    // zurückgezogene Werkstatt-Übungen dürfen in der Serie bleiben (sonst ließe sie sich nicht mehr speichern)
    const block = readyBlock(catalog, entry.blockId) ?? withdrawnBlock(catalog, entry.blockId);
    if (!block) throw new HttpError(400, `${where}: Diesen Block gibt es nicht oder er hat noch keine Aufgaben (${String(entry.blockId)}).`);
    if (!isLevel(entry.level) || !block.levels.includes(entry.level)) {
      throw new HttpError(400, `${where}: Stufe ${String(entry.level)} gibt es bei diesem Block nicht (${block.levels.join(", ")}).`);
    }
    // beide Formen (Altform und Kern-Modell, log-compat.ts); gespeichert wird die Altform
    const task: unknown = readTask(entry.task) ?? entry.task;
    if (!isObject(task) || !Array.isArray(task.steps) || task.steps.length === 0) throw new HttpError(400, `${where}: Die Aufgabe fehlt.`);
    requireGaps(task.steps, where);
    const { alt: rawAlt, verfahren: rawVerfahren, ...rest } = task;
    // Fassungen je Rechenverfahren (src/content/methods.ts): gültige Kennungen, jede Fassung mit Lücken in jedem Schritt
    let alt: Task["alt"];
    if (rawAlt !== undefined && rawAlt !== null) {
      if (!isObject(rawAlt) || Object.keys(rawAlt).length > MAX_COMBOS) throw new HttpError(400, `${where}: Die Fassungen der Aufgabe sind ungültig.`);
      alt = {};
      for (const [key, variant] of Object.entries(rawAlt)) {
        if (!key || comboKey(parseComboKey(key)) !== key) throw new HttpError(400, `${where}: Unbekannte Fassung „${key.slice(0, 40)}“.`);
        if (!isObject(variant) || !Array.isArray(variant.steps) || variant.steps.length === 0 || (variant.intro !== undefined && !Array.isArray(variant.intro))) {
          throw new HttpError(400, `${where}: Die Fassung ${key} fehlt.`);
        }
        requireGaps(variant.steps, `${where} (${key})`);
        alt[key] = { ...(variant.intro ? { intro: variant.intro as Task["intro"] } : {}), steps: variant.steps as Step[] };
      }
      const bytes = Buffer.byteLength(JSON.stringify(alt));
      if (!Object.keys(alt).length || bytes > altBudget) alt = undefined;
      else altBudget -= bytes;
    }
    const verfahren = typeof rawVerfahren === "string" && rawVerfahren && comboKey(parseComboKey(rawVerfahren)) === rawVerfahren && (!alt || rawVerfahren in alt) ? rawVerfahren : undefined;
    return {
      blockId: block.id, level: entry.level,
      task: { ...(rest as unknown as Task), blockId: block.id, level: entry.level, ...(alt ? { alt } : {}), ...(verfahren ? { verfahren } : {}) },
    };
  });

  let startLevel: Level | undefined;
  if (raw.startLevel !== undefined && raw.startLevel !== null) {
    if (!isLevel(raw.startLevel)) throw new HttpError(400, "Startstufe: 1, 2 oder 3.");
    startLevel = raw.startLevel;
  }

  let marks: WorksheetMark[] | undefined;
  if (raw.marks !== undefined && raw.marks !== null) {
    if (!Array.isArray(raw.marks) || raw.marks.length > MAX_WORKSHEET_MARKS) throw new HttpError(400, `Höchstens ${MAX_WORKSHEET_MARKS} Überschriften und Hinweise.`);
    marks = raw.marks.map((entry, index) => {
      const where = `Überschrift/Hinweis ${index + 1}`;
      if (!isObject(entry)) throw new HttpError(400, `${where} fehlt.`);
      if (entry.kind !== "head" && entry.kind !== "note") throw new HttpError(400, `${where}: kind muss "head" oder "note" sein.`);
      if (typeof entry.at !== "number" || !Number.isInteger(entry.at) || entry.at < 0 || entry.at >= items.length) {
        throw new HttpError(400, `${where}: at muss die Nummer einer Aufgabe sein (0–${items.length - 1}).`);
      }
      const text = typeof entry.text === "string" ? entry.text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim() : "";
      const max = entry.kind === "head" ? 120 : 300;
      if (text.length < 1 || text.length > max) throw new HttpError(400, `${where}: bitte 1–${max} Zeichen.`);
      return { at: entry.at, kind: entry.kind, text };
    });
    // Reihenfolge wie im Durchgang (stabil: gleiche Stelle in Listenreihenfolge)
    marks = marks.map((mark, i) => ({ mark, i })).sort((a, b) => a.mark.at - b.mark.at || a.i - b.i).map(({ mark }) => mark);
    if (!marks.length) marks = undefined;
  }

  let pool: string[] | undefined;
  if (raw.pool !== undefined && raw.pool !== null) {
    if (!Array.isArray(raw.pool) || raw.pool.length > MAX_POOL || !raw.pool.every((id) => typeof id === "string")) {
      throw new HttpError(400, `pool: Liste mit höchstens ${MAX_POOL} Übungs-IDs.`);
    }
    // unbekannte Übungen fallen still heraus (z. B. inzwischen umbenannt); die der Aufgaben sind immer dabei
    const ids = new Set([...(raw.pool as string[]).filter((id) => readyBlock(catalog, id) || withdrawnBlock(catalog, id)), ...items.map((item) => item.blockId)]);
    pool = [...ids];
  }

  if (raw.kind !== undefined && raw.kind !== "series" && raw.kind !== "test") throw new HttpError(400, "Unbekannte Art (kind): series oder test.");
  const isTest = raw.kind === "test";
  let exam: WorksheetExam | undefined;
  if (isTest) {
    if (!isObject(raw.exam)) throw new HttpError(400, "Dem Test fehlen die Einstellungen (exam).");
    exam = { settings: parseExamSettings(raw.exam.settings), points: parseExamPoints(raw.exam.points, items.length) };
  }
  // Ein Test hat keinen öffentlichen Link; „eigene Werte je Kind“ steuert die Art der Zahlen
  const sheet: NewWorksheet = isTest
    ? { title, mode: exam!.settings.variants ? "variant-same-level" : "fixed", items, slug: null, published: false, kind: "test", exam }
    : { title, mode, items, slug, published };
  if (intro) sheet.intro = intro;
  if (marks) sheet.marks = marks;
  if (startLevel) sheet.startLevel = startLevel;
  if (pool) sheet.pool = pool;
  return sheet;
}

export function worksheetFromRow(row: WorksheetRow, viewerId: string | null): Worksheet {
  const data = JSON.parse(row.data_json) as WorksheetData;
  const sheet: Worksheet = {
    id: row.id,
    title: row.title,
    mode: data.mode,
    // gespeicherte Aufgaben in beiden Formen lesen (log-compat.ts), ausgegeben wird die Altform
    items: data.items.map((item) => { const task = readTask(item.task); return task && task !== item.task ? { ...item, task } : item; }),
    slug: row.slug,
    published: row.published === 1,
    updatedAt: row.updated_at,
  };
  if (data.intro) sheet.intro = data.intro;
  if (data.kind === "test") { sheet.kind = "test"; if (data.exam) sheet.exam = data.exam; }
  if (data.marks?.length) sheet.marks = data.marks;
  if (data.startLevel) sheet.startLevel = data.startLevel;
  // der Pool ist nur für den Editor der Eigentümerin interessant
  if (data.pool?.length && viewerId !== null && row.owner_id === viewerId) sheet.pool = data.pool;
  if (viewerId !== null) sheet.editable = row.owner_id === viewerId;
  if (viewerId !== null && row.owner_id === viewerId && row.folder_id !== undefined) sheet.folderId = row.folder_id;
  return sheet;
}

function toData(sheet: NewWorksheet, origin?: WorksheetOrigin): string {
  const data: WorksheetData = { mode: sheet.mode, items: sheet.items };
  if (sheet.intro) data.intro = sheet.intro;
  if (sheet.kind === "test") { data.kind = "test"; if (sheet.exam) data.exam = sheet.exam; }
  if (sheet.marks?.length) data.marks = sheet.marks;
  if (sheet.startLevel) data.startLevel = sheet.startLevel;
  if (sheet.pool?.length) data.pool = sheet.pool;
  if (origin) data.origin = origin;
  return JSON.stringify(data);
}

/** Herkunft eines gespeicherten Blatts (siehe WorksheetOrigin) */
export function worksheetOrigin(dataJson: string): WorksheetOrigin | undefined {
  try { return (JSON.parse(dataJson) as WorksheetData).origin; } catch { return undefined; }
}

const SLUG_TAKEN = "Diese Adresse ist schon vergeben.";

function uniqueViolation(error: unknown): never {
  if (/UNIQUE/i.test((error as Error).message)) throw new HttpError(409, SLUG_TAKEN);
  throw error;
}

export function insertWorksheet(db: Db, ownerId: string, sheet: NewWorksheet, at = nowIso(), origin?: WorksheetOrigin): string {
  if (sheet.slug && get(db, "SELECT 1 FROM worksheets WHERE slug = ?", sheet.slug)) throw new HttpError(409, SLUG_TAKEN);
  const id = newId();
  try {
    run(
      db,
      "INSERT INTO worksheets (id, owner_id, title, slug, published, data_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      id, ownerId, sheet.title, sheet.slug, sheet.published ? 1 : 0, toData(sheet, origin), at, at,
    );
  } catch (error) {
    uniqueViolation(error);
  }
  return id;
}

/**
 * Darf das Kind diese Serie öffnen? Zugewiesen (auch als Teil einer Hausaufgabe), der Klasse freigegeben oder Eintrag
 * in einem Trainingsplan, der der Klasse freigegeben ist.
 */
export function studentCanOpenWorksheet(db: Db, worksheetId: string, studentId: string): boolean {
  const member = "JOIN memberships m ON m.class_id = x.class_id AND m.user_id = ? AND m.role = 'student'";
  if (get(db, `SELECT 1 FROM assignments x ${member} WHERE x.worksheet_id = ? AND ${visibleSql("x", "m.user_id")} LIMIT 1`, studentId, worksheetId)) return true;
  if (get(db, `SELECT 1 FROM worksheet_releases x ${member} WHERE x.worksheet_id = ? LIMIT 1`, studentId, worksheetId)) return true;
  // Verweis im gespeicherten Plan: "worksheetId":"<uuid>" (IDs sind UUIDs, also eindeutig im Text)
  return Boolean(get(
    db,
    `SELECT 1 FROM sheet_classes x ${member} JOIN practice_sheets p ON p.id = x.sheet_id WHERE p.data_json LIKE ? LIMIT 1`,
    studentId, `%"worksheetId":"${worksheetId.replace(/[%_"\\]/g, "")}"%`,
  ));
}

/**
 * Kindersicht der Lehrkraft (class-preview.ts): Bekommt ein Kind dieser Klasse die Serie? Wie studentCanOpenWorksheet, nur für
 * die ganze Klasse; Teil-Hausaufgaben zählen mit (die Vorschau zeigt sie mit Vermerk).
 */
export function classCanOpenWorksheet(db: Db, worksheetId: string, classId: string): boolean {
  if (get(db, "SELECT 1 FROM assignments WHERE class_id = ? AND worksheet_id = ? LIMIT 1", classId, worksheetId)) return true;
  if (get(db, "SELECT 1 FROM worksheet_releases WHERE class_id = ? AND worksheet_id = ? LIMIT 1", classId, worksheetId)) return true;
  return Boolean(get(
    db,
    "SELECT 1 FROM sheet_classes x JOIN practice_sheets p ON p.id = x.sheet_id WHERE x.class_id = ? AND p.data_json LIKE ? LIMIT 1",
    classId, `%"worksheetId":"${worksheetId.replace(/[%_"\\]/g, "")}"%`,
  ));
}

/** Kindersicht: die Serie so, wie ein Kind der Klasse sie bekommt (ohne zurückgezogene Aufgaben); null, wenn die Klasse sie nicht hat */
export function classPreviewWorksheet(db: Db, catalog: BlockCatalog, classId: string, worksheetId: string): Worksheet | null {
  const row = get<WorksheetRow>(db, "SELECT * FROM worksheets WHERE id = ?", worksheetId);
  if (!row || !classCanOpenWorksheet(db, row.id, classId)) return null;
  const sheet = worksheetFromRow(row, null);
  const playable = withoutWithdrawn(sheet, catalog);
  const gone = sheet.items.length - playable.items.length;
  return gone ? { ...playable, withdrawn: gone } : playable;
}

function requireUser(c: Context<AppEnv>) {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  return user;
}

function requireTeacher(c: Context<AppEnv>) {
  const user = requireUser(c);
  if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
  return user;
}

async function readBody(c: Context): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON.");
  }
}

// ---------------------------------------------------------------------------
// Service für Lehrkräfte (REST-Routen und MCP rufen dieselben Funktionen; Rolle „Lehrkraft“ prüft der Aufrufer)

const ownRow = (db: Db, user: UserRow, id: string) => get<WorksheetRow>(db, "SELECT * FROM worksheets WHERE id = ? AND owner_id = ?", id, user.id);

export const VERSION_CONFLICT = "Das wurde inzwischen geändert (z. B. in der App). Bitte neu laden und die Änderung nochmal machen.";

/** eigene Aufgabenserien, zuletzt geänderte zuerst */
export function listSeries(db: Db, user: UserRow, catalog?: BlockCatalog): Worksheet[] {
  return all<WorksheetRow>(db, "SELECT * FROM worksheets WHERE owner_id = ? ORDER BY updated_at DESC", user.id).map((row) => {
    const sheet = worksheetFromRow(row, user.id);
    // Aufgaben aus zurückgezogenen Werkstatt-Übungen (die Kinder bekommen sie nicht) für die Liste kennzeichnen
    const gone = catalog ? sheet.items.filter((item) => catalog.get(item.blockId)?.withdrawn).length : 0;
    return gone ? { ...sheet, withdrawn: gone } : sheet;
  });
}

/** eigene Aufgabenserie; fremde oder gelöschte → 404 */
export function getOwnSeries(db: Db, user: UserRow, id: string): Worksheet {
  const row = ownRow(db, user, id);
  if (!row) throw new HttpError(404, NOT_FOUND);
  return worksheetFromRow(row, user.id);
}

export function createSeries(db: Db, catalog: BlockCatalog, user: UserRow, raw: unknown): Worksheet {
  const sheet = validateWorksheet(raw, catalog);
  const id = insertWorksheet(db, user.id, sheet);
  return getOwnSeries(db, user, id);
}

/**
 * Serie ersetzen. `expectedVersion` (updatedAt beim Lesen): stimmt sie nicht mehr, hat jemand anderes (z. B. die App)
 * inzwischen gespeichert → 409, nichts wird überschrieben.
 */
export function updateSeries(db: Db, catalog: BlockCatalog, user: UserRow, id: string, raw: unknown, expectedVersion?: string): Worksheet {
  const row = ownRow(db, user, id);
  if (!row) throw new HttpError(404, NOT_FOUND);
  if (expectedVersion !== undefined && expectedVersion !== row.updated_at) throw new HttpError(409, VERSION_CONFLICT);
  // Aufrufer ohne Wissen über Tests (z. B. MCP) lassen Art und Einstellungen eines Tests unverändert
  const stored = JSON.parse(row.data_json) as WorksheetData;
  const sameCount = isObject(raw) && Array.isArray(raw.items) && raw.items.length === stored.items.length;
  const full = stored.kind === "test" && isObject(raw) && !("kind" in raw)
    ? { ...raw, kind: "test", exam: { settings: stored.exam?.settings, points: sameCount ? stored.exam?.points : undefined } }
    : raw;
  const sheet = validateWorksheet(full, catalog);
  if (sheet.slug && get(db, "SELECT 1 FROM worksheets WHERE slug = ? AND id <> ?", sheet.slug, row.id)) throw new HttpError(409, SLUG_TAKEN);
  let updatedAt = nowIso();
  if (updatedAt === row.updated_at) updatedAt = new Date(Date.parse(updatedAt) + 1).toISOString(); // Version muss sich ändern
  try {
    const result = run(
      db,
      "UPDATE worksheets SET title = ?, slug = ?, published = ?, data_json = ?, updated_at = ? WHERE id = ? AND updated_at = ?",
      sheet.title, sheet.slug, sheet.published ? 1 : 0, toData(sheet, worksheetOrigin(row.data_json)), updatedAt, row.id, row.updated_at,
    );
    if (Number(result.changes) === 0) throw new HttpError(409, VERSION_CONFLICT); // gleichzeitig gespeichert
  } catch (error) {
    if (error instanceof HttpError) throw error;
    uniqueViolation(error);
  }
  // Zuweisungen zählen die Aufgaben des Blatts
  run(db, "UPDATE assignments SET count = ? WHERE worksheet_id = ?", sheet.items.length, row.id);
  return getOwnSeries(db, user, row.id);
}

/** Wo wird die Serie verwendet? (Hausaufgaben – auch als Teil –, Freigaben, eigene Trainingspläne) */
export function seriesUsage(db: Db, id: string): { assignments: number; releases: number; plans: number } {
  const count = (sql: string, ...params: string[]) => Number(get<{ n: number }>(db, sql, ...params)!.n);
  return {
    assignments: count("SELECT COUNT(*) AS n FROM assignments WHERE worksheet_id = ?", id),
    releases: count("SELECT COUNT(*) AS n FROM worksheet_releases WHERE worksheet_id = ?", id),
    plans: count("SELECT COUNT(*) AS n FROM practice_sheets WHERE data_json LIKE ?", `%"worksheetId":"${id.replace(/[%_"\\]/g, "")}"%`),
  };
}

/**
 * Serie löschen. Zuweisungen und Freigaben verschwinden per Fremdschlüssel (ON DELETE CASCADE); Ergebnisse bleiben mit
 * gespeichertem Titel. onlyUnused: nur, wenn sie nirgends verteilt ist und in keinem Trainingsplan steht (sonst 409).
 */
export function deleteSeries(db: Db, user: UserRow, id: string, options: { onlyUnused?: boolean } = {}) {
  const row = ownRow(db, user, id);
  if (!row) throw new HttpError(404, NOT_FOUND);
  if (options.onlyUnused) {
    const usage = seriesUsage(db, id);
    if (usage.assignments || usage.releases || usage.plans) {
      throw new HttpError(409, "Diese Aufgabenserie ist verteilt oder steht in einem Trainingsplan. Nimm sie erst dort zurück oder entferne sie.");
    }
  }
  run(db, "DELETE FROM worksheets WHERE id = ? AND owner_id = ?", id, user.id);
}

/**
 * Öffentliche Ansicht: Aufgaben (samt Lösungen) zurückgezogener Werkstatt-Übungen entfallen – ohne Anmeldung darf nichts
 * davon sichtbar bleiben. Zwischenkarten rücken mit (at = Anzahl der davor verbleibenden Aufgaben).
 */
export function withoutWithdrawn(sheet: Worksheet, catalog: BlockCatalog): Worksheet {
  if (!sheet.items.some((item) => catalog.get(item.blockId)?.withdrawn)) return sheet;
  const keep = sheet.items.map((item) => !catalog.get(item.blockId)?.withdrawn);
  const before = (at: number) => keep.slice(0, at).filter(Boolean).length;
  return { ...sheet, items: sheet.items.filter((_, i) => keep[i]), ...(sheet.marks ? { marks: sheet.marks.map((mark) => ({ ...mark, at: before(mark.at) })) } : {}) };
}

export function worksheetRoutes({ db, catalog }: { db: Db; catalog: BlockCatalog }) {
  const app = new Hono<AppEnv>();
  const byId = (id: string) => get<WorksheetRow>(db, "SELECT * FROM worksheets WHERE id = ?", id);

  // ÖFFENTLICH – ohne Anmeldung, nur veröffentlichte Blätter mit Adresse; kein Name der Lehrkraft.
  app.get("/public/:slug", (c) => {
    const row = get<WorksheetRow>(db, "SELECT * FROM worksheets WHERE slug = ? AND published = 1", c.req.param("slug").toLowerCase());
    if (!row) throw new HttpError(404, NOT_FOUND);
    c.header("Cache-Control", "public, max-age=60");
    return c.json(withoutWithdrawn(worksheetFromRow(row, null), catalog));
  });

  app.get("/", (c) => c.json(listSeries(db, requireTeacher(c), catalog)));

  app.get("/:id", (c) => {
    const user = requireUser(c);
    if (user.role === "teacher") return c.json(getOwnSeries(db, user, c.req.param("id")));
    // Schüler:in: nur wenn die Serie einer ihrer Klassen zugewiesen oder freigegeben ist (auch über einen Trainingsplan)
    const row = byId(c.req.param("id"));
    if (!row || !studentCanOpenWorksheet(db, row.id, user.id)) throw new HttpError(404, NOT_FOUND);
    // zurückgezogene Werkstatt-Übungen: deren Aufgaben samt Lösungen gehen nicht an Kinder (der Spieler ließ sie ohnehin weg)
    const sheet = worksheetFromRow(row, null);
    const playable = withoutWithdrawn(sheet, catalog);
    const gone = sheet.items.length - playable.items.length;
    return c.json(gone ? { ...playable, withdrawn: gone } : playable);
  });

  app.post("/", async (c) => {
    const user = requireTeacher(c);
    return c.json(createSeries(db, catalog, user, await readBody(c)), 201);
  });

  app.put("/:id", async (c) => {
    const user = requireTeacher(c);
    // ?version=<updatedAt beim Lesen>: inzwischen anderswo gespeichert → 409 (Editor mit automatischem Speichern)
    return c.json(updateSeries(db, catalog, user, c.req.param("id"), await readBody(c), c.req.query("version") || undefined));
  });

  app.delete("/:id", (c) => {
    deleteSeries(db, requireTeacher(c), c.req.param("id"));
    return c.json({ ok: true as const });
  });

  return app;
}

/** Zeile einer Freigabe: Aufgabenserie samt Klasse */
type SeriesRow = WorksheetRow & { class_id: string; class_name: string; shared_at: string };

/**
 * Freigaben als DTO (Kind und Kindersicht der Lehrkraft teilen die Umrechnung): Aufgaben zurückgezogener Übungen zählen nicht;
 * bleibt nichts übrig, erscheint die Serie nicht („Los geht’s“ führte in eine Sackgasse).
 */
function seriesViews(rows: readonly SeriesRow[], catalog?: BlockCatalog): ClassSeries[] {
  return rows.flatMap((row) => {
    const sheet = worksheetFromRow(row, null);
    const playable = sheet.items.filter((item) => !catalog?.get(item.blockId)?.withdrawn).length;
    if (sheet.items.length > 0 && playable === 0) return [];
    return [{
      worksheet: { id: sheet.id, title: sheet.title, intro: sheet.intro, mode: sheet.mode, count: playable },
      classId: row.class_id,
      className: row.class_name,
      sharedAt: row.shared_at,
    }];
  });
}

export function mySeriesRoutes({ db, catalog }: { db: Db; catalog?: BlockCatalog }) {
  const app = new Hono<AppEnv>();
  app.get("/", (c) => {
    const user = requireUser(c);
    if (user.role !== "student") return c.json([] as ClassSeries[]);
    const rows = all<SeriesRow>(
      db,
      `SELECT w.*, r.class_id, c.name AS class_name, r.created_at AS shared_at
       FROM worksheet_releases r
       JOIN memberships m ON m.class_id = r.class_id AND m.user_id = ? AND m.role = 'student'
       JOIN classes c ON c.id = r.class_id
       JOIN worksheets w ON w.id = r.worksheet_id
       ORDER BY r.created_at DESC`,
      user.id,
    );
    return c.json(seriesViews(rows, catalog));
  });
  return app;
}

/** Lehrkraft (Kindersicht): freigegebene Aufgabenserien EINER Klasse, ohne Kind */
export function classSeriesFor(db: Db, catalog: BlockCatalog, classId: string): ClassSeries[] {
  const rows = all<SeriesRow>(
    db,
    `SELECT w.*, r.class_id, c.name AS class_name, r.created_at AS shared_at
     FROM worksheet_releases r
     JOIN classes c ON c.id = r.class_id
     JOIN worksheets w ON w.id = r.worksheet_id
     WHERE r.class_id = ?
     ORDER BY r.created_at DESC`,
    classId,
  );
  return seriesViews(rows, catalog);
}
