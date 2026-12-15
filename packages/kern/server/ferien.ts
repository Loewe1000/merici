// Schulferien Niedersachsens in der Datenbank (Schema 40, Tabelle school_holidays). Der Server lädt sie beim Start und nach
// jeder Änderung in den gemeinsamen Schulkalender (setFerien in src/shared/schoolcalendar.ts); der Browser holt sie über
// GET /api/calendar/ferien. Admins können sie in der Verwaltung („Ferien“) von openholidaysapi.org aktualisieren:
// zuerst eine Vorschau (neu / geändert / entfällt), erst „Übernehmen“ speichert. Kein automatischer Abruf. Abruf und Vergleich: ferien-abruf.ts.
//
// Gemeinsamer Container mit Konto-Schicht und KONTO_VERWALTUNG (Paket 17.3): Die Ferien gelten für alle Fächer (Schuleinstellung der Konto-Schicht, Schlüssel
// „ferien“, konto/schul-einstellung.ts) und werden nur noch in der Verwaltung an der Wurzel abgerufen (einmal für alle Fächer). Jedes Fach liest dann
// die globale Liste; solange es keine gibt, seine eigene (Rückfall). school_holidays wird dann nicht mehr geschrieben, aber nie gelöscht. Die
// Fach-Routen zum Abrufen und Übernehmen antworten mit 409 (Code verwaltung). Ändert die Verwaltung die Liste, gleicht jedes Fach seinen
// Schulkalender beim nächsten Aufruf ab (ferienAbgleich, höchstens alle 10 Sekunden eine kleine Abfrage) und leert seinen Zwischenspeicher.

import { Hono, type Context, type MiddlewareHandler } from "hono";
import crypto from "node:crypto";
import type { Config } from "@app/server/config.ts";
import { all, run, transaction, type Db } from "@app/server/db.ts";
import { HttpError } from "./errors.ts";
import { isAdmin } from "./sessions.ts";
import type { AppEnv } from "@app/server/api.ts";
import { setFerien } from "../src/shared/schoolcalendar.ts";
import type { FerienList, FerienPreview, FerienRow } from "../src/shared/ferien-types.ts";
import { ferienBekanntBis } from "../src/shared/ferien-types.ts";
import { FERIEN_LAND, ferienVorschau } from "./ferien-abruf.ts";
import { liesSchulEinstellung, schulEinstellungGlobal, schulEinstellungStand } from "./konto/schul-einstellung.ts";
import { invalidateAll } from "./cache.ts";

export { diffFerien, fetchOpenHolidays, fetchRange, setFerienClock } from "./ferien-abruf.ts";

const STATE = FERIEN_LAND;

interface DbRow { id: string; from_date: string; to_date: string; name: string; source: string; updated_at: string }
const toRow = (row: DbRow): FerienRow => ({ id: row.id, from: row.from_date, to: row.to_date, name: row.name, source: row.source === "openholidays" ? "openholidays" : "builtin", updatedAt: row.updated_at });

/** Nur die Ferien dieses Fachs (school_holidays), ohne die Einstellung für alle Fächer */
export function listFachFerien(db: Db): FerienRow[] {
  return all<DbRow>(db, "SELECT id, from_date, to_date, name, source, updated_at FROM school_holidays WHERE state = ? ORDER BY from_date, to_date", STATE).map(toRow);
}

/** Die geltenden Ferien: mit Einstellung für alle Fächer deren Liste, sonst (und solange es keine gibt) die des Fachs */
export function listFerien(db: Db): FerienRow[] {
  return liesFerien(db).liste;
}

/** Wie listFerien, dazu woher die Liste kommt */
export function liesFerien(db: Db): { liste: FerienRow[]; global: boolean } {
  const r = liesSchulEinstellung(db, "ferien", () => null);
  if (r.wert) return { liste: r.wert.liste.map((z) => ({ ...z })), global: true };
  return { liste: listFachFerien(db), global: false };
}

/** Stand der globalen Ferien, mit dem der Schulkalender dieses Prozesses zuletzt geladen wurde (je Verbindung) */
const geladenMit = new WeakMap<object, string | null>();

/** Ferien aus der Datenbank in den Schulkalender übernehmen (beim Start und nach jeder Änderung) */
export function loadFerien(db: Db) {
  try {
    geladenMit.set(db, schulEinstellungStand(db, "ferien"));
  } catch { geladenMit.set(db, null); }
  try {
    const rows = listFerien(db);
    if (rows.length) setFerien(rows.map((row) => [row.from, row.to, row.name] as const));
  } catch { /* Tabelle fehlt (sehr alte Datenbank): eingebaute Ferien bleiben */ }
}

const ABGLEICH_MS = 10_000;
const letzterAbgleich = new WeakMap<object, number>();

/**
 * Abgleich mit den Ferien für alle Fächer (nur mit globaler Einstellung): höchstens alle 10 Sekunden ein Blick auf den Stand; hat ihn die Verwaltung
 * geändert, lädt das Fach seinen Schulkalender neu und leert seinen Zwischenspeicher (Auswertungen mit Schultagen). Liefert true bei einem Neuladen.
 */
export function ferienAbgleichen(db: Db, jetzt = Date.now()): boolean {
  const zuletzt = letzterAbgleich.get(db) ?? 0;
  if (jetzt - zuletzt < ABGLEICH_MS && jetzt >= zuletzt) return false;
  letzterAbgleich.set(db, jetzt);
  let stand: string | null;
  try { stand = schulEinstellungStand(db, "ferien"); } catch { return false; }
  if (stand === null && !geladenMit.has(db)) return false;
  if ((geladenMit.get(db) ?? null) === stand) return false;
  loadFerien(db);
  invalidateAll(db);
  return true;
}

/** Middleware je Fach (app.ts): Abgleich der Ferien für alle Fächer vor jeder Anfrage (billig, gedrosselt); ohne globale Einstellung nichts */
export function ferienAbgleich(db: Db): MiddlewareHandler {
  return async (_c, next) => {
    try { ferienAbgleichen(db); } catch (fehler) { console.error(`[ferien] Abgleich fehlgeschlagen: ${(fehler as Error).message}`); }
    await next();
  };
}

function ferienList(db: Db): FerienList & { global: boolean } {
  const { liste, global } = liesFerien(db);
  return { holidays: liste, knownUntil: ferienBekanntBis(liste), global };
}

async function buildPreview(db: Db): Promise<{ preview: FerienPreview; fetched: { from: string; to: string; name: string }[]; range: { from: string; to: string } }> {
  return ferienVorschau(listFachFerien(db));
}

/** Mit Einstellung für alle Fächer ändert kein Fach die Ferien selbst */
function verlangeFachFerien(db: Db) {
  if (schulEinstellungGlobal(db)) throw new HttpError(409, "Die Ferien gelten für alle Fächer und werden in der Verwaltung eingestellt.", { code: "verwaltung" });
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
    verlangeFachFerien(db);
    return c.json((await buildPreview(db)).preview);
  });
  // Übernehmen holt die Ferien frisch und wendet genau den Vergleich an (der Browser schickt keine Daten mit)
  app.post("/apply", async (c) => {
    requireFerienAdmin(c, config);
    verlangeFachFerien(db);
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
