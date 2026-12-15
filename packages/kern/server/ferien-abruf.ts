// Abruf der Schulferien bei OpenHolidays und Vergleich mit dem gespeicherten Stand, ohne Datenbank und ohne @app: von ferien.ts (Fach-Verwaltung)
// und von der Verwaltung an der Wurzel (konto/schul-einstellung-routen.ts, Paket 17.3: ein Abruf für alle Fächer statt vier) gemeinsam genutzt.
//
// OpenHolidays-API: GET https://openholidaysapi.org/SchoolHolidays?countryIsoCode=DE&subdivisionCode=DE-NI&languageIsoCode=DE&validFrom=…&validTo=…
// Antwort: Liste von { id, startDate, endDate, type: "School", name: [{ language, text }], regionalScope, temporalScope,
// nationwide, subdivisions: [{ code, shortName }] }. Der Zeitraum darf höchstens etwa drei Jahre umfassen (sonst 400).

import crypto from "node:crypto";
import { HttpError } from "./errors.ts";
import type { FerienItem, FerienPreview, FerienRow } from "../src/shared/ferien-types.ts";

export const FERIEN_LAND = "NI";
const SUBDIVISION = "DE-NI";
const API = "https://openholidaysapi.org/SchoolHolidays";
const TIMEOUT_MS = 10_000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Zeitraum der Abfrage: 1. Januar des laufenden Jahres bis 31. Dezember in zwei Jahren (die API erlaubt höchstens rund drei Jahre) */
export function fetchRange(today = new Date()): { from: string; to: string } {
  const year = today.getFullYear();
  return { from: `${year}-01-01`, to: `${year + 2}-12-31` };
}

/** Landesweite Schulferien Niedersachsens von OpenHolidays holen; Fehler als HttpError 503 mit freundlicher Meldung */
export async function fetchOpenHolidays(range = fetchRange()): Promise<FerienItem[]> {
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
  const items: FerienItem[] = [];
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
export function diffFerien(current: FerienRow[], fetched: FerienItem[], range: { from: string; to: string }): FerienPreview["changes"] & { unchanged: number } {
  const known = current.filter((row) => row.to >= range.from && row.from <= range.to);
  const remaining = [...known];
  const added: FerienItem[] = [];
  const changed: { old: FerienRow; new: FerienItem }[] = [];
  let unchanged = 0;
  const take = (match: (row: FerienRow) => boolean) => { const at = remaining.findIndex(match); return at < 0 ? null : remaining.splice(at, 1)[0]; };
  const rest: FerienItem[] = [];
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

/** „Heute“ für den Abrufzeitraum, in Tests fest einstellbar, damit sie nicht vom Kalenderjahr abhängen */
let clock: () => Date = () => new Date();
export function setFerienClock(next: (() => Date) | null) { clock = next ?? (() => new Date()); }

/** Abruf für die Zeit „jetzt“ mit Vergleich gegen `current`; leere Antwort ist ein Fehler (nichts ändern) */
export async function ferienVorschau(current: FerienRow[], abruf: (range: { from: string; to: string }) => Promise<FerienItem[]> = fetchOpenHolidays): Promise<{ preview: FerienPreview; fetched: FerienItem[]; range: { from: string; to: string } }> {
  const range = fetchRange(clock());
  const fetched = await abruf(range);
  if (!fetched.length) throw new HttpError(503, "OpenHolidays hat für diesen Zeitraum keine Ferien geliefert. Es wurde nichts geändert.");
  const { unchanged, ...changes } = diffFerien(current, fetched, range);
  return { preview: { range, fetched: fetched.length, unchanged, changes }, fetched, range };
}

/**
 * Wendet eine Vorschau auf eine Liste an (ohne Datenbank): Entfallene und Geänderte weg, Neue und Geänderte mit neuer id dazu, gleiche Ferien mit Quelle
 * „eingebaut“ gelten nun als von OpenHolidays bestätigt. Liefert die neue Liste, sortiert. Dasselbe wie das Übernehmen im Fach (ferien.ts), nur auf Zeilen.
 */
export function wendeFerienAn(current: readonly FerienRow[], preview: FerienPreview, fetched: readonly FerienItem[], jetzt: string): FerienRow[] {
  const weg = new Set([...preview.changes.removed.map((r) => r.id), ...preview.changes.changed.map((e) => e.old.id)]);
  const liste: FerienRow[] = current.filter((r) => !weg.has(r.id)).map((r) => ({ ...r }));
  for (const item of [...preview.changes.added, ...preview.changes.changed.map((e) => e.new)]) {
    liste.push({ id: crypto.randomUUID(), from: item.from, to: item.to, name: item.name, source: "openholidays", updatedAt: jetzt });
  }
  for (const item of fetched) {
    for (const r of liste) if (r.from === item.from && r.to === item.to && r.source !== "openholidays") { r.source = "openholidays"; r.updatedAt = jetzt; }
  }
  return liste.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : a.to < b.to ? -1 : a.to > b.to ? 1 : 0));
}
