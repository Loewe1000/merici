// Trainingspläne (intern „Übungsseiten“): Zusammenstellungen von Übungen und Aufgabenserien, die Kinder auch OHNE Konto
// üben können (dann wird nichts gespeichert). Eingebaute Pläne stehen in src/content/sheets.ts, eigene legen Lehrkräfte
// an (Tabelle practice_sheets). Ein Eintrag verweist auf 1–6 Übungen ODER auf eine eigene Aufgabenserie ODER auf einen Kurs,
// ein Kapitel oder ein Level (plan-kurse.ts).

import { Hono, type Context } from "hono";
import { SHEET_MIX_BLOCKS, type ClassSheet, type EntryRules, type LevelBy, type NewPracticeSheet, type PracticeSheet, type SheetCountBy, type SheetItem, type SheetSection } from "@app/src/shared/api-types.ts";
import { isLevel } from "./domain.ts";
import type { AppEnv } from "@app/server/api.ts";
import { HttpError } from "./errors.ts";
import { readyBlock, seriesBlockIds, withdrawnBlock, type BlockCatalog } from "@app/server/blocks.ts";
import { all, get, newId, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { ACCESSIBLE_CLASSES_SQL, requireAssignAccess } from "@app/server/access.ts";
import { parseReleaseSheetId, releaseSheetsForClass, releaseSheetForStudent, releaseSheetsForStudent } from "@app/server/releases.ts";
import { studentEntryProgress } from "@app/server/overview.ts";
import { kursDa, mitKursen, pruefeKurs } from "./plan-kurse.ts";

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const MAX_SHEET_BYTES = 100_000;
/** Grenzen eines Trainingsplans (ganze Kapitel passen hinein: je Übung ein Eintrag) */
export const SHEET_LIMITS = { sections: 30, items: 40, blocks: 6, mixBlocks: SHEET_MIX_BLOCKS };
const NOT_FOUND = "Diesen Trainingsplan gibt es nicht (mehr).";
const DELETED_SERIES = "Gelöschte Aufgabenserie";

interface SheetRow {
  id: string;
  slug: string;
  owner_id: string;
  data_json: string;
  published: number;
  created_at: string;
  updated_at: string;
  /** Ordner (Schema 18) */
  folder_id?: string | null;
}

type SheetData = Pick<PracticeSheet, "title" | "subtitle" | "intro" | "sections" | "rules">;

function text(value: unknown, field: string, min: number, max: number): string {
  const s = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (s.length < min || s.length > max) {
    throw new HttpError(400, min > 0 ? `${field}: bitte ${min}–${max} Zeichen.` : `${field}: höchstens ${max} Zeichen.`);
  }
  return s;
}

function optionalText(value: unknown, field: string, max: number): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") throw new HttpError(400, `${field} muss Text sein.`);
  // Einleitung: Zeilenumbrüche erhalten, nur überflüssige Leerzeichen entfernen
  const s = value.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (s.length > max) throw new HttpError(400, `${field}: höchstens ${max} Zeichen.`);
  return s || undefined;
}

const COUNT_BY: readonly SheetCountBy[] = ["teacher", "child", "min"];
const LEVEL_BY: readonly LevelBy[] = ["child", "fixed"];

/** Anzahl 3–20 */
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 3 && value <= 20;

/** Vorgabe des Plans prüfen (fehlt = ältere Pläne) */
function validateRules(raw: unknown): EntryRules | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== "object" || Array.isArray(raw)) throw new HttpError(400, "rules muss ein Objekt sein.");
  const r = raw as Record<string, unknown>;
  if (!COUNT_BY.includes(r.countBy as SheetCountBy)) throw new HttpError(400, 'Vorgabe Anzahl: countBy muss "teacher", "child" oder "min" sein.');
  if (!isCount(r.count)) throw new HttpError(400, "Vorgabe Anzahl: 3–20.");
  if (!LEVEL_BY.includes(r.levelBy as LevelBy)) throw new HttpError(400, 'Vorgabe Stufe: levelBy muss "child" oder "fixed" sein.');
  if (!isLevel(r.startLevel)) throw new HttpError(400, "Vorgabe Startstufe: 1, 2 oder 3.");
  if (r.examples !== undefined && r.examples !== null && typeof r.examples !== "boolean") throw new HttpError(400, "Vorgabe Beispiele: examples muss true oder false sein.");
  return { countBy: r.countBy as SheetCountBy, count: r.count, levelBy: r.levelBy as LevelBy, startLevel: r.startLevel, ...(r.examples === false ? { examples: false } : {}) };
}

/**
 * Prüft und normalisiert einen Trainingsplan aus der Anfrage. Unbekannte Felder werden verworfen.
 * seriesOk: darf diese Aufgabenserie verwendet werden (eigene)? Ohne → Einträge mit Aufgabenserie sind nicht erlaubt.
 */
export function validateSheet(raw: unknown, catalog: BlockCatalog, seriesOk?: (worksheetId: string) => boolean): NewPracticeSheet {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new HttpError(400, "Der Trainingsplan fehlt.");
  if (Buffer.byteLength(JSON.stringify(raw)) > MAX_SHEET_BYTES) throw new HttpError(413, "Der Trainingsplan ist zu groß (höchstens 100 KB).");
  const input = raw as Record<string, unknown>;

  const slug = typeof input.slug === "string" ? input.slug.trim().toLowerCase() : "";
  if (slug.length < 3 || slug.length > 60 || !SLUG_PATTERN.test(slug)) {
    throw new HttpError(400, "Die Adresse darf nur a–z, 0–9 und einzelne Bindestriche enthalten (3–60 Zeichen).");
  }
  const title = text(input.title, "Titel", 1, 120);
  const subtitle = optionalText(input.subtitle, "Untertitel", 200);
  const intro = optionalText(input.intro, "Einleitung", 1000);
  if (input.published !== undefined && typeof input.published !== "boolean") throw new HttpError(400, "published muss true oder false sein.");
  const published = input.published === true;

  if (!Array.isArray(input.sections) || input.sections.length < 1 || input.sections.length > SHEET_LIMITS.sections) {
    throw new HttpError(400, `Ein Trainingsplan braucht 1–${SHEET_LIMITS.sections} Abschnitte.`);
  }
  const rules = validateRules(input.rules);
  const unknown = new Set<string>();
  let entries = 0;
  const sections: SheetSection[] = input.sections.map((rawSection, si) => {
    const section = (rawSection ?? {}) as Record<string, unknown>;
    const where = `Abschnitt ${si + 1}`;
    // ohne Überschrift erlaubt (Einträge vor der ersten Überschrift); leere Abschnitte = Überschrift ohne Einträge
    const sectionTitle = text(section.title ?? "", `${where}, Überschrift`, 0, 120);
    if (!Array.isArray(section.items) || section.items.length > SHEET_LIMITS.items) {
      throw new HttpError(400, `${where}: höchstens ${SHEET_LIMITS.items} Zeilen.`);
    }
    if (!sectionTitle && section.items.length === 0) throw new HttpError(400, `${where}: Überschrift oder Zeilen fehlen.`);
    const items: SheetItem[] = section.items.map((rawItem, ii) => {
      const item = (rawItem ?? {}) as Record<string, unknown>;
      const itemWhere = `${where}, Zeile ${ii + 1}`;
      if (item.kind === "note") {
        // Hinweis-Zeile: nur Text
        return { kind: "note", text: text(item.text, `${itemWhere}, Hinweis`, 1, 300), blockIds: [] };
      }
      if (item.kind !== undefined && item.kind !== null) throw new HttpError(400, `${itemWhere}: kind muss "note" sein oder fehlen.`);
      entries++;
      const itemText = text(item.text, `${itemWhere}, Text`, 1, 200);
      const note = optionalText(item.note, `${itemWhere}, Hinweis`, 200);
      let out: SheetItem;
      if (item.kurs !== undefined && item.kurs !== null) {
        if (item.worksheetId || (Array.isArray(item.blockIds) && item.blockIds.length > 0)) throw new HttpError(400, `${itemWhere}: entweder Übungen, eine Aufgabenserie oder ein Kurs.`);
        out = { text: itemText, blockIds: [], kurs: pruefeKurs(item.kurs, itemWhere) };
      } else if (item.worksheetId !== undefined && item.worksheetId !== null) {
        // Eintrag mit Aufgabenserie (kein Trainingsplan im Trainingsplan)
        if (typeof item.worksheetId !== "string" || !seriesOk?.(item.worksheetId)) {
          throw new HttpError(400, `${itemWhere}: Diese Aufgabenserie gibt es nicht (oder sie gehört dir nicht).`);
        }
        if (Array.isArray(item.blockIds) && item.blockIds.length > 0) throw new HttpError(400, `${itemWhere}: entweder Übungen oder eine Aufgabenserie.`);
        out = { text: itemText, blockIds: [], worksheetId: item.worksheetId };
      } else {
        const mix = item.mix === true;
        if (item.mix !== undefined && item.mix !== null && typeof item.mix !== "boolean") throw new HttpError(400, `${itemWhere}: mix muss true oder false sein.`);
        const max = mix ? SHEET_LIMITS.mixBlocks : SHEET_LIMITS.blocks;
        if (!Array.isArray(item.blockIds) || item.blockIds.length < 1 || item.blockIds.length > max) {
          throw new HttpError(400, `${itemWhere}: bitte 1–${max} Übungen${mix ? " (gemischt)" : ""}.`);
        }
        const blockIds = [...new Set(item.blockIds.map((id) => (typeof id === "string" ? id.trim() : String(id))))];
        // zurückgezogene Werkstatt-Übungen dürfen im Plan bleiben (sonst ließe er sich nicht mehr speichern)
        for (const id of blockIds) if (!readyBlock(catalog, id) && !withdrawnBlock(catalog, id)) unknown.add(id);
        out = { text: itemText, blockIds };
        if (mix) out.mix = true;
        if (item.count !== undefined && item.count !== null) {
          if (!isCount(item.count)) throw new HttpError(400, `${itemWhere}: Anzahl 3–20.`);
          out.count = item.count;
        }
        if (item.countBy !== undefined && item.countBy !== null) {
          if (!COUNT_BY.includes(item.countBy as SheetCountBy)) throw new HttpError(400, `${itemWhere}: countBy muss "teacher", "child" oder "min" sein.`);
          out.countBy = item.countBy as SheetCountBy;
        }
        if (item.levelBy !== undefined && item.levelBy !== null) {
          if (!LEVEL_BY.includes(item.levelBy as LevelBy)) throw new HttpError(400, `${itemWhere}: levelBy muss "child" oder "fixed" sein.`);
          out.levelBy = item.levelBy as LevelBy;
        }
        if (item.startLevel !== undefined && item.startLevel !== null) {
          if (!isLevel(item.startLevel)) throw new HttpError(400, `${itemWhere}: Startstufe 1, 2 oder 3.`);
          out.startLevel = item.startLevel;
        }
      }
      if (note) out.note = note;
      return out;
    });
    return { title: sectionTitle, items };
  });
  if (unknown.size) {
    throw new HttpError(400, `Diese Blöcke gibt es nicht oder sie haben noch keine Aufgaben: ${[...unknown].slice(0, 10).join(", ")}`);
  }
  if (entries === 0) throw new HttpError(400, "Ein Trainingsplan braucht mindestens einen Eintrag (Übungen, Aufgabenserie oder Kurs).");

  const sheet: NewPracticeSheet = { slug, title, sections, published };
  if (subtitle) sheet.subtitle = subtitle;
  if (intro) sheet.intro = intro;
  if (rules) sheet.rules = rules;
  return sheet;
}

/**
 * Nur Übbares: Blöcke ohne Generator entfernen. Standard: Einträge und Abschnitte behalten ihre Stelle (Adressen wie
 * #/tp/…/e/<Abschnitt>-<Zeile>/… und gedruckte QR-Codes zeigen nach einem Rückzug nie auf einen anderen Eintrag) –
 * ein Eintrag ohne verfügbare Übung bleibt als leere Stelle mit `unavailable` stehen; die Ansichten blenden ihn aus.
 * `compact`: Lücken schließen (Momentaufnahme einer Hausaufgabe, die nur sich selbst kennt). Einträge mit Aufgabenserie
 * nur mit keepSeries (angemeldete Kinder der Klasse) – öffentlich ohne Konto gibt es sie nicht.
 */
/** Platzhalter für einen nicht verfügbaren Eintrag: hält nur die Stelle (Adressen wandern nicht), ohne Text, Hinweis oder Serien-ID */
const placeholder = (): SheetItem => ({ text: "", blockIds: [], unavailable: true });

export function publicView(sheet: PracticeSheet, catalog: BlockCatalog, keepSeries = false, compact = false): PracticeSheet {
  const usable = (item: SheetItem) => (item.kind === "note" || item.kurs ? true : item.worksheetId ? keepSeries : item.blockIds.length > 0);
  let sections = sheet.sections.map((section) => {
    const items = section.items.map((item) => {
      const blockIds = item.blockIds.filter((id) => readyBlock(catalog, id));
      // gemischt und teilweise zurückgezogen: Zeilenschlüssel bleibt der der vollen Liste
      return { ...item, blockIds, ...(item.mix && blockIds.length && blockIds.length < item.blockIds.length ? { keyBlockIds: item.blockIds } : {}) };
    });
    return { ...section, items: compact ? items.filter(usable) : items.map((item): SheetItem => (usable(item) ? item : placeholder())) };
  });
  if (compact) sections = sections.filter((section) => section.items.length > 0);
  // Abschnitte nur mit Hinweisen bleiben, wenn danach noch etwas zu üben kommt (z. B. „Erst Buch S. 36“ vorneweg).
  // Platzhalter zählen als Eintrag: ein am Ende zurückgezogener Eintrag bleibt als „gerade nicht verfügbar“ stehen
  while (sections.length && !sections.at(-1)!.items.some((item) => item.kind !== "note")) sections.pop();
  const { editable: _editable, ...rest } = sheet;
  return { ...rest, sections };
}

function fromRow(row: SheetRow, viewerId: string | null): PracticeSheet {
  const data = JSON.parse(row.data_json) as SheetData;
  const sheet: PracticeSheet = {
    id: row.id,
    slug: row.slug,
    title: data.title,
    sections: data.sections,
    published: row.published === 1,
    source: "teacher",
    updatedAt: row.updated_at,
  };
  if (data.subtitle) sheet.subtitle = data.subtitle;
  if (data.intro) sheet.intro = data.intro;
  if (data.rules) sheet.rules = data.rules;
  if (viewerId !== null) sheet.editable = row.owner_id === viewerId;
  if (viewerId !== null && row.owner_id === viewerId && row.folder_id !== undefined) sheet.folderId = row.folder_id;
  return sheet;
}

/** Titel und Anzahl der Aufgabenserien und die Ziele der Kurs-Einträge ergänzen; student: gelöschte Serien weglassen, sonst als „gelöscht“ zeigen */
export function withSeries(db: Db, plan: PracticeSheet, forStudent: boolean, catalog?: BlockCatalog): PracticeSheet {
  const sheet = mitKursen(db, plan, forStudent ? "kind" : "lehrkraft");
  if (!sheet.sections.some((section) => section.items.some((item) => item.worksheetId))) return sheet;
  const sections = sheet.sections.map((section) => ({
    ...section,
    items: section.items.flatMap((item): SheetItem[] => {
      if (!item.worksheetId) return [item];
      const row = get<{ title: string; data_json: string }>(db, "SELECT title, data_json FROM worksheets WHERE id = ?", item.worksheetId);
      if (!row) return forStudent ? [placeholder()] : [{ ...item, worksheetTitle: DELETED_SERIES, worksheetCount: 0 }];
      let items: { blockId?: unknown }[] = [];
      try { items = (JSON.parse(row.data_json) as { items?: { blockId?: unknown }[] }).items ?? []; } catch { /* kaputt: 0 */ }
      // Kinder (mit Katalog): nur spielbare Aufgaben zählen; ist alles zurückgezogen, nur noch die Stelle halten
      const playable = forStudent && catalog ? items.filter((entry) => !(typeof entry.blockId === "string" && catalog.get(entry.blockId)?.withdrawn)) : items;
      const count = playable.length;
      if (forStudent && catalog && items.length > 0 && count === 0) return [placeholder()];
      // Kinder: Übung je Aufgabe, für das Zeichen „zählt für die Challenge“ (ChallengeMark)
      return [{ ...item, worksheetTitle: row.title, worksheetCount: count, ...(forStudent ? { worksheetBlocks: playable.map((entry) => String(entry.blockId ?? "")) } : {}) }];
    }),
  }));
  return { ...sheet, sections };
}

/** Nur gespeicherte Felder (keine Anzeige-Ergänzungen) */
const storedItem = ({ worksheetTitle: _t, worksheetCount: _c, worksheetBlocks: _b, kursInfo: _k, ...item }: SheetItem): SheetItem => item;

function toData(sheet: NewPracticeSheet): string {
  const data: SheetData = { title: sheet.title, sections: sheet.sections.map((section) => ({ ...section, items: section.items.map(storedItem) })) };
  if (sheet.subtitle) data.subtitle = sheet.subtitle;
  if (sheet.intro) data.intro = sheet.intro;
  if (sheet.rules) data.rules = sheet.rules;
  return JSON.stringify(data);
}

/** Legt eine Übungsseite an (auch für Demo-Daten). Wirft 409, wenn die Adresse vergeben ist. */
export function insertSheet(db: Db, ownerId: string, sheet: NewPracticeSheet, builtins: readonly PracticeSheet[], at = nowIso()): string {
  if (builtins.some((b) => b.slug === sheet.slug) || get(db, "SELECT 1 FROM practice_sheets WHERE slug = ?", sheet.slug)) {
    throw new HttpError(409, "Diese Adresse ist schon vergeben.");
  }
  const id = newId();
  try {
    run(
      db,
      "INSERT INTO practice_sheets (id, slug, owner_id, data_json, published, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      id, sheet.slug, ownerId, toData(sheet), sheet.published ? 1 : 0, at, at,
    );
  } catch (error) {
    // gleichzeitiges Anlegen derselben Adresse → UNIQUE-Verletzung
    if (/UNIQUE/i.test((error as Error).message)) throw new HttpError(409, "Diese Adresse ist schon vergeben.");
    throw error;
  }
  return id;
}

// ---------------------------------------------------------------------------
// Übungsseiten für Klassen (freiwilliges Üben, keine To-dos)

/** Klassen, für die die Seite freigegeben ist – nur solche mit eigenem Zugriff (owner/shared-*), egal wer freigab. */
export function sheetClassIds(db: Db, sheetId: string, teacherId: string): string[] {
  return all<{ class_id: string }>(
    db,
    `SELECT DISTINCT sc.class_id FROM sheet_classes sc
     JOIN (${ACCESSIBLE_CLASSES_SQL}) acc ON acc.class_id = sc.class_id
     WHERE sc.sheet_id = ? ORDER BY sc.class_id`,
    teacherId, teacherId, sheetId,
  ).map((r) => r.class_id);
}

/** Ist die Seite einer Klasse des Kindes freigegeben? (auch Kapitel-Seiten aus Freigaben, siehe releases.ts) */
export function sheetSharedWithStudent(db: Db, sheetId: string, studentId: string): boolean {
  const release = parseReleaseSheetId(sheetId);
  if (release) {
    return Boolean(get(
      db,
      "SELECT 1 FROM class_releases r JOIN memberships m ON m.class_id = r.class_id AND m.user_id = ? AND m.role = 'student' WHERE r.class_id = ? LIMIT 1",
      studentId, release.classId,
    ));
  }
  return Boolean(get(
    db,
    "SELECT 1 FROM sheet_classes sc JOIN memberships m ON m.class_id = sc.class_id AND m.user_id = ? AND m.role = 'student' WHERE sc.sheet_id = ? LIMIT 1",
    studentId, sheetId,
  ));
}

/** Seite nach ID: Lehrkraft-Seite (beliebige Eigentümerin) oder eingebaute. */
export function findSheet(db: Db, builtins: readonly PracticeSheet[], id: string): { sheet: PracticeSheet; ownerId: string | null } | undefined {
  const builtin = builtins.find((b) => b.id === id);
  if (builtin) return { sheet: { ...builtin, published: true, source: "builtin" }, ownerId: null };
  const row = get<SheetRow>(db, "SELECT * FROM practice_sheets WHERE id = ?", id);
  return row ? { sheet: fromRow(row, null), ownerId: row.owner_id } : undefined;
}

export interface SheetDeps {
  db: Db;
  catalog: BlockCatalog;
  builtinSheets: readonly PracticeSheet[];
}

function requireTeacher(c: Context<AppEnv>) {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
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

const VERSION_CONFLICT = "Das wurde inzwischen geändert (z. B. in der App). Bitte neu laden und die Änderung nochmal machen.";
const planRow = (db: Db, id: string) => get<SheetRow>(db, "SELECT * FROM practice_sheets WHERE id = ?", id);
const ownPlanRow = (db: Db, user: UserRow, id: string) => get<SheetRow>(db, "SELECT * FROM practice_sheets WHERE id = ? AND owner_id = ?", id, user.id);

/** Lehrkraft-Antwort: mit classIds (nur Klassen mit eigenem Zugriff) und Titeln der Aufgabenserien. */
export function planForTeacher(db: Db, sheet: PracticeSheet, user: UserRow): PracticeSheet {
  return { ...withSeries(db, sheet, false), classIds: sheetClassIds(db, sheet.id, user.id) };
}

/** eigene Aufgabenserien dürfen in eigenen Plänen stehen */
const ownSeries = (db: Db, user: UserRow) => (worksheetId: string) => Boolean(get(db, "SELECT 1 FROM worksheets WHERE id = ? AND owner_id = ?", worksheetId, user.id));

/** Alle Übungen eines Plans, auch die der Aufgabenserien in seinen Einträgen (für Jahrgang/Kapitel), ohne Doppelte */
export function planBlockIds(db: Db, sheet: PracticeSheet): string[] {
  const ids = new Set<string>();
  for (const section of sheet.sections) {
    for (const item of section.items) {
      for (const id of item.blockIds) ids.add(id);
      if (!item.worksheetId) continue;
      const row = get<{ data_json: string }>(db, "SELECT data_json FROM worksheets WHERE id = ?", item.worksheetId);
      try {
        for (const entry of (row ? (JSON.parse(row.data_json) as { items?: { blockId: string }[] }).items ?? [] : [])) ids.add(entry.blockId);
      } catch { /* kaputt: ohne */ }
    }
  }
  return [...ids];
}

/** eigene Pläne (zuletzt geänderte zuerst), dann die eingebauten; mit blockIds für die Filter der Liste */
export function listPlans(db: Db, builtinSheets: readonly PracticeSheet[], user: UserRow, catalog?: BlockCatalog): PracticeSheet[] {
  const own = all<SheetRow>(db, "SELECT * FROM practice_sheets WHERE owner_id = ? ORDER BY updated_at DESC", user.id).map((row) => fromRow(row, user.id));
  const builtins = builtinSheets.map((s): PracticeSheet => ({ ...s, published: true, source: "builtin", editable: false }));
  return [...own, ...builtins].map((s) => ({ ...planForTeacher(db, s, user), blockIds: planBlockIds(db, s), ...(catalog ? entryCounts(db, s, catalog) : {}) }));
}

/**
 * Einträge (ohne Hinweiszeilen), die die Kinder bekommen – wie die Übersicht –, und solche, deren Übungen alle zurückgezogen sind
 * (Werkstatt); auch Einträge mit Aufgabenserie zählen nach den Übungen der Serie.
 */
export function entryCounts(db: Db, sheet: PracticeSheet, catalog: BlockCatalog): { entries: number; withdrawnEntries?: number } {
  let total = 0;
  let gone = 0;
  for (const section of sheet.sections) {
    for (const item of section.items) {
      if (item.kind === "note") continue;
      total++;
      const series = item.worksheetId ? get<{ data_json: string }>(db, "SELECT data_json FROM worksheets WHERE id = ?", item.worksheetId) : undefined;
      if (item.kurs) { if (!kursDa(db, item.kurs)) gone++; continue; }
      // gelöschte Serie: Kinder sehen dort nur „gerade nicht verfügbar“ – zählt wie zurückgezogen
      if (item.worksheetId && !series) { gone++; continue; }
      const ids = item.worksheetId ? seriesBlockIds(series?.data_json) : item.blockIds;
      if (ids.length > 0 && ids.every((id) => catalog.get(id)?.withdrawn)) gone++;
    }
  }
  return { entries: total - gone, ...(gone ? { withdrawnEntries: gone } : {}) };
}

/** eigener ODER eingebauter Plan (ohne Lehrkraft-Ergänzungen); sonst 404 */
export function teacherPlan(db: Db, builtinSheets: readonly PracticeSheet[], user: UserRow, id: string): PracticeSheet {
  const row = ownPlanRow(db, user, id);
  if (row) return fromRow(row, user.id);
  const builtin = builtinSheets.find((b) => b.id === id);
  if (builtin) return { ...builtin, published: true, source: "builtin", editable: false };
  throw new HttpError(404, NOT_FOUND);
}

export function getPlan(db: Db, builtinSheets: readonly PracticeSheet[], user: UserRow, id: string): PracticeSheet {
  return planForTeacher(db, teacherPlan(db, builtinSheets, user, id), user);
}

export function createPlan(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], user: UserRow, raw: unknown): PracticeSheet {
  const sheet = validateSheet(raw, catalog, ownSeries(db, user));
  const id = insertSheet(db, user.id, sheet, builtinSheets);
  return planForTeacher(db, fromRow(planRow(db, id)!, user.id), user);
}

/** Plan ersetzen; `expectedVersion` (updatedAt beim Lesen) wie bei updateSeries → 409 bei gleichzeitiger Änderung */
export function updatePlan(
  db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], user: UserRow, id: string, raw: unknown, expectedVersion?: string,
): PracticeSheet {
  const row = ownPlanRow(db, user, id);
  if (!row) throw new HttpError(404, NOT_FOUND);
  if (expectedVersion !== undefined && expectedVersion !== row.updated_at) throw new HttpError(409, VERSION_CONFLICT);
  const sheet = validateSheet(raw, catalog, ownSeries(db, user));
  if (builtinSheets.some((b) => b.slug === sheet.slug) || get(db, "SELECT 1 FROM practice_sheets WHERE slug = ? AND id <> ?", sheet.slug, row.id)) {
    throw new HttpError(409, "Diese Adresse ist schon vergeben.");
  }
  let updatedAt = nowIso();
  if (updatedAt === row.updated_at) updatedAt = new Date(Date.parse(updatedAt) + 1).toISOString(); // Version muss sich ändern
  try {
    const result = run(
      db,
      "UPDATE practice_sheets SET slug = ?, data_json = ?, published = ?, updated_at = ? WHERE id = ? AND updated_at = ?",
      sheet.slug, toData(sheet), sheet.published ? 1 : 0, updatedAt, row.id, row.updated_at,
    );
    if (Number(result.changes) === 0) throw new HttpError(409, VERSION_CONFLICT);
  } catch (error) {
    if (!(error instanceof HttpError) && /UNIQUE/i.test((error as Error).message)) throw new HttpError(409, "Diese Adresse ist schon vergeben.");
    throw error;
  }
  return planForTeacher(db, fromRow(planRow(db, row.id)!, user.id), user);
}

/** Freigaben dieser Lehrkraft setzen (fremde Freigaben bleiben unberührt) */
export function setPlanClasses(db: Db, builtinSheets: readonly PracticeSheet[], user: UserRow, id: string, classIds: readonly string[]): PracticeSheet {
  const sheet = teacherPlan(db, builtinSheets, user, id);
  const wanted = [...new Set(classIds)];
  transaction(db, () => {
    // Recht wie beim Aufgabenstellen (owner/shared-edit; Klasse ohne Owner → wird übernommen).
    // Wirft bei fehlendem Recht → Transaktion wird zurückgerollt, nichts geschrieben (auch keine Übernahme).
    for (const classId of wanted) requireAssignAccess(db, classId, user);
    const mine = all<{ class_id: string }>(db, "SELECT class_id FROM sheet_classes WHERE sheet_id = ? AND teacher_id = ?", sheet.id, user.id);
    for (const { class_id } of mine) {
      if (!wanted.includes(class_id)) run(db, "DELETE FROM sheet_classes WHERE sheet_id = ? AND class_id = ? AND teacher_id = ?", sheet.id, class_id, user.id);
    }
    const now = nowIso();
    for (const classId of wanted) {
      // schon (auch von einer anderen Lehrkraft) freigegeben → bleibt so
      run(db, "INSERT INTO sheet_classes (sheet_id, class_id, teacher_id, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(sheet_id, class_id) DO NOTHING", sheet.id, classId, user.id, now);
    }
  });
  return planForTeacher(db, sheet, user);
}

/** eigenen Plan löschen; onlyUnreleased: nur, wenn er keiner Klasse freigegeben ist (sonst 409) */
export function deletePlan(db: Db, user: UserRow, id: string, options: { onlyUnreleased?: boolean } = {}) {
  const deleted = transaction(db, () => {
    if (!ownPlanRow(db, user, id)) return false;
    if (options.onlyUnreleased && get(db, "SELECT 1 FROM sheet_classes WHERE sheet_id = ? LIMIT 1", id)) {
      throw new HttpError(409, "Dieser Trainingsplan ist Klassen freigegeben. Nimm erst die Freigabe zurück.");
    }
    run(db, "DELETE FROM practice_sheets WHERE id = ? AND owner_id = ?", id, user.id);
    run(db, "DELETE FROM sheet_classes WHERE sheet_id = ?", id); // kein Fremdschlüssel möglich
    return true;
  });
  if (!deleted) throw new HttpError(404, NOT_FOUND);
}

export function sheetRoutes({ db, catalog, builtinSheets }: SheetDeps) {
  const app = new Hono<AppEnv>();

  // ÖFFENTLICH – ohne Anmeldung. Keine personenbezogenen Daten (kein Name der Lehrkraft).
  app.get("/public/:slug", (c) => {
    const slug = c.req.param("slug").toLowerCase();
    const builtin = builtinSheets.find((s) => s.slug === slug);
    let sheet: PracticeSheet | undefined = builtin ? { ...builtin, published: true, source: "builtin" } : undefined;
    if (!sheet) {
      const row = get<SheetRow>(db, "SELECT * FROM practice_sheets WHERE slug = ? AND published = 1", slug);
      if (row) sheet = fromRow(row, null);
    }
    if (!sheet) throw new HttpError(404, NOT_FOUND);
    c.header("Cache-Control", "public, max-age=60");
    return c.json(mitKursen(db, publicView(sheet, catalog), "gast"));
  });

  app.get("/", (c) => c.json(listPlans(db, builtinSheets, requireTeacher(c), catalog)));

  app.get("/:id", (c) => c.json(getPlan(db, builtinSheets, requireTeacher(c), c.req.param("id"))));

  // Kinder-Ansicht eines Plans für die Vorschau der Lehrkraft: Platzhalter statt weggefallener Einträge, Serien mit spielbarer Anzahl
  app.get("/:id/kids", (c) => {
    const sheet = teacherPlan(db, builtinSheets, requireTeacher(c), c.req.param("id"));
    return c.json(withSeries(db, publicView(sheet, catalog, true), true, catalog));
  });

  // Freigabe für Klassen: setzt nur die Freigaben DIESER Lehrkraft; fremde Freigaben bleiben unberührt.
  app.put("/:id/classes", async (c) => {
    const user = requireTeacher(c);
    teacherPlan(db, builtinSheets, user, c.req.param("id")); // 404 vor der Formprüfung
    const body = (await readBody(c)) as { classIds?: unknown };
    if (!Array.isArray(body?.classIds) || body.classIds.length > 100 || !body.classIds.every((id) => typeof id === "string")) {
      throw new HttpError(400, "classIds muss eine Liste von Klassen-IDs sein.");
    }
    return c.json(setPlanClasses(db, builtinSheets, user, c.req.param("id"), body.classIds as string[]));
  });

  app.post("/", async (c) => {
    const user = requireTeacher(c);
    return c.json(createPlan(db, catalog, builtinSheets, user, await readBody(c)), 201);
  });

  app.put("/:id", async (c) => {
    const user = requireTeacher(c);
    if (!ownPlanRow(db, user, c.req.param("id"))) throw new HttpError(404, NOT_FOUND);
    // ?version=<updatedAt beim Lesen>: inzwischen anderswo gespeichert → 409 (Editor mit automatischem Speichern)
    return c.json(updatePlan(db, catalog, builtinSheets, user, c.req.param("id"), await readBody(c), c.req.query("version") || undefined));
  });

  app.delete("/:id", (c) => {
    deletePlan(db, requireTeacher(c), c.req.param("id"));
    return c.json({ ok: true as const });
  });

  return app;
}

/**
 * Plan so, wie das Kind ihn sieht (freigegebener Plan einer seiner Klassen bzw. Kapitel-Seite aus Freigaben);
 * undefined = nicht (mehr) freigegeben. Ohne eigenen Stand.
 */
export function studentPlanView(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], studentId: string, sheetId: string): PracticeSheet | undefined {
  if (parseReleaseSheetId(sheetId)) return releaseSheetForStudent(db, catalog, studentId, sheetId);
  const found = sheetSharedWithStudent(db, sheetId, studentId) ? findSheet(db, builtinSheets, sheetId) : undefined;
  return found ? withSeries(db, publicView(found.sheet, catalog, true), true, catalog) : undefined;
}

/**
 * Übungspläne und Kapitel „Zum Üben“ EINER Klasse für die Kindersicht der Lehrkraft (class-preview.ts): wie GET /api/my-sheets,
 * aber ohne Stand (kein entryProgress) und ohne Kind. Freigaben und Umrechnung sind dieselben (publicView, withSeries).
 */
export function classSheets(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], classId: string): ClassSheet[] {
  const rows = all<{ sheet_id: string; class_id: string; class_name: string; created_at: string; teacher_name: string | null }>(
    db,
    `SELECT sc.sheet_id, sc.class_id, c.name AS class_name, sc.created_at, u.name AS teacher_name
     FROM sheet_classes sc
     JOIN classes c ON c.id = sc.class_id
     LEFT JOIN users u ON u.id = sc.teacher_id
     WHERE sc.class_id = ?
     ORDER BY sc.created_at DESC, sc.sheet_id`,
    classId,
  );
  const out: ClassSheet[] = [];
  for (const row of rows) {
    const found = findSheet(db, builtinSheets, row.sheet_id);
    if (!found) continue; // z. B. eingebaute Seite, die es nicht mehr gibt
    out.push({ sheet: withSeries(db, publicView(found.sheet, catalog, true), true, catalog), classId: row.class_id, className: row.class_name, sharedAt: row.created_at, ...(row.teacher_name ? { teacherName: row.teacher_name } : {}) });
  }
  out.push(...releaseSheetsForClass(db, catalog, classId));
  out.sort((a, b) => b.sharedAt.localeCompare(a.sharedAt));
  return out;
}

/**
 * Schüler:innen: Übungsseiten, die ihren Klassen freigegeben sind (auch unveröffentlichte), dazu die einzeln
 * freigegebenen Übungen als Seite je Kapitel (releases.ts). Neueste Freigabe zuerst. Lehrkräfte: [].
 */
export function mySheetRoutes({ db, catalog, builtinSheets }: SheetDeps) {
  const app = new Hono<AppEnv>();
  const requireUser = (c: Context<AppEnv>) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return user;
  };

  app.get("/", (c) => {
    const user = requireUser(c);
    if (user.role !== "student") return c.json([] as ClassSheet[]);
    const rows = all<{ sheet_id: string; class_id: string; class_name: string; created_at: string; teacher_name: string | null }>(
      db,
      `SELECT sc.sheet_id, sc.class_id, c.name AS class_name, sc.created_at, u.name AS teacher_name
       FROM sheet_classes sc
       JOIN memberships m ON m.class_id = sc.class_id AND m.user_id = ? AND m.role = 'student'
       JOIN classes c ON c.id = sc.class_id
       LEFT JOIN users u ON u.id = sc.teacher_id
       ORDER BY sc.created_at DESC, sc.sheet_id`,
      user.id,
    );
    const out: ClassSheet[] = [];
    for (const row of rows) {
      const found = findSheet(db, builtinSheets, row.sheet_id);
      if (!found) continue; // z. B. eingebaute Seite, die es nicht mehr gibt
      out.push({ sheet: withSeries(db, publicView(found.sheet, catalog, true), true, catalog), classId: row.class_id, className: row.class_name, sharedAt: row.created_at, ...(row.teacher_name ? { teacherName: row.teacher_name } : {}) });
    }
    out.push(...releaseSheetsForStudent(db, catalog, user.id));
    out.sort((a, b) => b.sharedAt.localeCompare(a.sharedAt));
    // eigener Stand je Zeile („geschafft“) – aus den gespeicherten Runden über diesen Plan
    for (const item of out) item.sheet = { ...item.sheet, entryProgress: studentEntryProgress(db, catalog, user.id, item.sheet) };
    return c.json(out);
  });

  app.get("/:sheetId", (c) => {
    const user = requireUser(c);
    const sheet = user.role === "student" ? studentPlanView(db, catalog, builtinSheets, user.id, c.req.param("sheetId")) : undefined;
    if (!sheet) throw new HttpError(404, NOT_FOUND);
    return c.json({ ...sheet, entryProgress: studentEntryProgress(db, catalog, user.id, sheet) });
  });

  return app;
}
