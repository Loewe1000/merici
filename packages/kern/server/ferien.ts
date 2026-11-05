// Schulferien Niedersachsens in der Datenbank (Schema 40, Tabelle school_holidays). Der Server lädt sie beim Start und nach
// jeder Änderung in den gemeinsamen Schulkalender (setFerien in src/shared/schoolcalendar.ts); der Browser holt sie über
// GET /api/calendar/ferien. Admins können sie in der Verwaltung („Ferien“) von openholidaysapi.org aktualisieren:
// zuerst eine Vorschau (neu / geändert / entfällt), erst „Übernehmen“ speichert. Kein automatischer Abruf.
//
// OpenHolidays-API: GET https://openholidaysapi.org/SchoolHolidays?countryIsoCode=DE&subdivisionCode=DE-NI&languageIsoCode=DE&validFrom=…&validTo=…
// Antwort: Liste von { id, startDate, endDate, type: "School", name: [{ language, text }], regionalScope, temporalScope,
// nationwide, subdivisions: [{ code, shortName }] }. Der Zeitraum darf höchstens etwa drei Jahre umfassen (sonst 400).

import { Hono, type Context } from "hono";
import crypto from "node:crypto";
import type { Config } from "@app/server/config.ts";
import { all, run, transaction, type Db } from "@app/server/db.ts";
import { HttpError } from "./errors.ts";
import { isAdmin } from "@app/server/sessions.ts";
import type { AppEnv } from "@app/server/api.ts";
import { setFerien } from "../src/shared/schoolcalendar.ts";
import type { FerienList, FerienPreview, FerienRow } from "@app/src/shared/api-types.ts";

const STATE = "NI";
const SUBDIVISION = "DE-NI";
const API = "https://openholidaysapi.org/SchoolHolidays";
const TIMEOUT_MS = 10_000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

interface DbRow { id: string; from_date: string; to_date: string; name: string; source: string; updated_at: string }
const toRow = (row: DbRow): FerienRow => ({ id: row.id, from: row.from_date, to: row.to_date, name: row.name, source: row.source === "openholidays" ? "openholidays" : "builtin", updatedAt: row.updated_at });

export function listFerien(db: Db): FerienRow[] {
  return all<DbRow>(db, "SELECT id, from_date, to_date, name, source, updated_at FROM school_holidays WHERE state = ? ORDER BY from_date, to_date", STATE).map(toRow);
}

/** Ferien aus der Datenbank in den Schulkalender übernehmen (beim Start und nach jeder Änderung) */
export function loadFerien(db: Db) {
  try {
    const rows = listFerien(db);
    if (rows.length) setFerien(rows.map((row) => [row.from, row.to, row.name] as const));
  } catch { /* Tabelle fehlt (sehr alte Datenbank): eingebaute Ferien bleiben */ }
}

function ferienList(db: Db): FerienList {
  const holidays = listFerien(db);
  return { holidays, knownUntil: holidays.reduce<string | null>((max, row) => (!max || row.to > max ? row.to : max), null) };
}

type Item = { from: string; to: string; name: string };

/** Zeitraum der Abfrage: 1. Januar des laufenden Jahres bis 31. Dezember in zwei Jahren (die API erlaubt höchstens rund drei Jahre) */
export function fetchRange(today = new Date()): { from: string; to: string } {
  const year = today.getFullYear();
  return { from: `${year}-01-01`, to: `${year + 2}-12-31` };
}

/** Landesweite Schulferien Niedersachsens von OpenHolidays holen; Fehler als HttpError 503 mit freundlicher Meldung */
export async function fetchOpenHolidays(range = fetchRange()): Promise<Item[]> {
  const url = `${API}?countryIsoCode=DE&subdivisionCode=${SUBDIVISION}&languageIsoCode=DE&validFrom=${range.from}&validTo=${range.to}`;
  let response: Response;
  try {
    response = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    const timeout = (error as Error)?.name === "TimeoutError" || (error as Error)?.name === "AbortError";
    throw new HttpError(503, timeout ? "OpenHolidays antwortet nicht (nach 10 Sekunden abgebrochen). Bitte später noch einmal versuchen." : "OpenHolidays ist nicht erreichbar. Bitte später noch einmal versuchen.");
  }
  if (!response.ok) throw new HttpError(503, `OpenHolidays hat die Anfrage abgelehnt (Status ${response.status}). Bitte später noch einmal versuchen.`);
  let data: unknown;
  try { data = await response.json(); } catch { throw new HttpError(503, "OpenHolidays hat eine unlesbare Antwort geschickt."); }
  if (!Array.isArray(data)) throw new HttpError(503, "OpenHolidays hat eine unerwartete Antwort geschickt.");
  const items: Item[] = [];
  for (const entry of data as Record<string, unknown>[]) {
    if (!entry || typeof entry !== "object") continue;
    const { startDate, endDate } = entry;
    if (typeof startDate !== "string" || typeof endDate !== "string" || !DAY.test(startDate) || !DAY.test(endDate) || endDate < startDate) continue;
    if (entry.type !== undefined && entry.type !== "School") continue;
    // nur Ferien für ganz Niedersachsen: Einträge, die nur für Teilgebiete gelten (Untergliederung ungleich DE-NI), bleiben draußen
    const subs = Array.isArray(entry.subdivisions) ? (entry.subdivisions as { code?: unknown }[]).map((s) => s?.code) : [];
    if (subs.length && !subs.includes(SUBDIVISION)) continue;
    const names = Array.isArray(entry.name) ? (entry.name as { language?: unknown; text?: unknown }[]) : [];
    const text = (names.find((n) => n?.language === "DE") ?? names[0])?.text;
    items.push({ from: startDate, to: endDate, name: typeof text === "string" && text.trim() ? text.trim() : "Ferien" });
  }
  return items;
}

/** Vergleich: Ferien in der Datenbank (im Zeitraum) gegen die abgerufenen */
export function diffFerien(current: FerienRow[], fetched: Item[], range: { from: string; to: string }): FerienPreview["changes"] & { unchanged: number } {
  const known = current.filter((row) => row.to >= range.from && row.from <= range.to);
  const remaining = [...known];
  const added: Item[] = [];
  const changed: { old: FerienRow; new: Item }[] = [];
  let unchanged = 0;
  const take = (match: (row: FerienRow) => boolean) => { const at = remaining.findIndex(match); return at < 0 ? null : remaining.splice(at, 1)[0]; };
  const rest: Item[] = [];
  for (const item of fetched) {
    const same = take((row) => row.from === item.from && row.to === item.to);
    if (!same) { rest.push(item); continue; }
    if (same.name === item.name) unchanged++;
    else changed.push({ old: same, new: item });
  }
  for (const item of rest) {
    // gleicher Name und überlappende Tage: Termin verschoben
    const moved = take((row) => row.name === item.name && row.from <= item.to && row.to >= item.from);
    if (moved) changed.push({ old: moved, new: item });
    else added.push(item);
  }
  return { added, changed, removed: remaining, unchanged };
}

/** „Heute“ für den Abrufzeitraum – in Tests fest einstellbar, damit sie nicht vom Kalenderjahr abhängen */
let clock: () => Date = () => new Date();
export function setFerienClock(next: (() => Date) | null) { clock = next ?? (() => new Date()); }

async function buildPreview(db: Db): Promise<{ preview: FerienPreview; fetched: Item[]; range: { from: string; to: string } }> {
  const range = fetchRange(clock());
  const fetched = await fetchOpenHolidays(range);
  if (!fetched.length) throw new HttpError(503, "OpenHolidays hat für diesen Zeitraum keine Ferien geliefert. Es wurde nichts geändert.");
  const { unchanged, ...changes } = diffFerien(listFerien(db), fetched, range);
  return { preview: { range, fetched: fetched.length, unchanged, changes }, fetched, range };
}

function requireFerienAdmin(c: Context<AppEnv>, config: Config) {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "teacher" || !isAdmin(user, config)) throw new HttpError(403, "Die Ferien können nur Admins ändern.");
  return user;
}

/** Öffentlich (auch ohne Anmeldung): GET /api/calendar/ferien → [[von, bis, Name], …] */
export function calendarRoutes({ db }: { db: Db }) {
  const app = new Hono<AppEnv>();
  app.get("/ferien", (c) => {
    c.header("Cache-Control", "no-cache");
    return c.json(listFerien(db).map((row) => [row.from, row.to, row.name]));
  });
  return app;
}

/** Nur Admins: /api/admin/ferien */
export function ferienAdminRoutes({ db, config }: { db: Db; config: Config }) {
  const app = new Hono<AppEnv>();
  app.get("/", (c) => {
    requireFerienAdmin(c, config);
    return c.json(ferienList(db));
  });
  app.post("/preview", async (c) => {
    requireFerienAdmin(c, config);
    return c.json((await buildPreview(db)).preview);
  });
  // Übernehmen holt die Ferien frisch und wendet genau den Vergleich an (der Browser schickt keine Daten mit)
  app.post("/apply", async (c) => {
    requireFerienAdmin(c, config);
    const { preview, fetched, range } = await buildPreview(db);
    const now = new Date().toISOString();
    transaction(db, () => {
      for (const row of preview.changes.removed) run(db, "DELETE FROM school_holidays WHERE id = ?", row.id);
      for (const { old } of preview.changes.changed) run(db, "DELETE FROM school_holidays WHERE id = ?", old.id);
      for (const item of [...preview.changes.added, ...preview.changes.changed.map((entry) => entry.new)]) {
        run(db, "INSERT INTO school_holidays (id, state, from_date, to_date, name, source, updated_at) VALUES (?, ?, ?, ?, ?, 'openholidays', ?)", crypto.randomUUID(), STATE, item.from, item.to, item.name, now);
      }
      // gleiche Ferien, die noch als „eingebaut“ stehen, gelten nun als von OpenHolidays bestätigt
      for (const item of fetched) run(db, "UPDATE school_holidays SET source = 'openholidays', updated_at = ? WHERE state = ? AND from_date = ? AND to_date = ? AND source <> 'openholidays'", now, STATE, item.from, item.to);
    });
    loadFerien(db);
    return c.json({ ...ferienList(db), applied: { range, added: preview.changes.added.length, changed: preview.changes.changed.length, removed: preview.changes.removed.length } });
  });
  return app;
}
