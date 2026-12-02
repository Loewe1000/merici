// Schul-Import für Admins (Verwaltung → „Benutzer importieren“, alle Apps): eine CSV für viele Klassen, z. B. der
// Benutzerexport aus IServ mit einer Spalte „Klasse“. Je Zeile wird das Kind wie beim Klassen-Import (roster.ts) angelegt
// bzw. wiedergefunden und in die genannte Klasse aufgenommen.
//
// - Vorschau und Übernehmen rechnen genau gleich: die Vorschau läuft in einer Transaktion, die am Ende zurückgerollt wird.
// - Klassen werden über den Namen gefunden („5a“, „Klasse 5a“, „5 A“ sind gleich). Fehlende Klassen legt der Import an
//   (Quelle „manual“, Jahrgang aus dem Namen, ohne betreuende Lehrkraft). Meldet sich später jemand per IServ in einer
//   gleichnamigen Gruppe an, übernimmt die Anmeldung diese Klasse (provisioning.ts), statt eine zweite anzulegen.
// - Lehrkräfte werden nie per CSV in Klassen aufgenommen (wie beim Klassen-Import).

import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { Config } from "@app/server/config.ts";
import { isAdmin } from "@app/server/sessions.ts";
import { all, run, newId, nowIso, transaction, type Db } from "@app/server/db.ts";
import { parseGrade } from "../src/shared/kurs-namen";
import { HttpError, readJson } from "./errors.ts";
import { addRosterEntries, parseRoster, type RosterEntry } from "./roster.ts";
import { classKey, type SchoolRosterResult } from "../src/shared/roster-types.ts";

export const MAX_SCHOOL_ROWS = 3000;
const MAX_CSV_CHARS = 900_000;


function requireRosterAdmin(c: Context<AppEnv>, config: Config) {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "teacher" || !isAdmin(user, config)) throw new HttpError(403, "Benutzer für die ganze Schule importieren können nur Admins.");
  return user;
}

async function readEntries(c: Context<AppEnv>): Promise<RosterEntry[]> {
  const body = await readJson(c);
  if (typeof body.csv !== "string" || !body.csv.trim()) throw new HttpError(400, "Bitte eine CSV-Datei (Feld csv) mitsenden.");
  if (body.csv.length > MAX_CSV_CHARS) throw new HttpError(413, "Die CSV-Datei ist zu groß (höchstens 900 KB).");
  const entries = parseRoster(body.csv);
  if (entries.length === 0) throw new HttpError(400, "In der CSV wurden keine Namen gefunden. Erwartet wird eine Kopfzeile wie „Vorname;Nachname;Account;Klasse“.");
  if (!entries.some((entry) => "className" in entry)) {
    throw new HttpError(400, "In der CSV fehlt die Spalte „Klasse“. Für eine einzelne Klasse gibt es den Import in der Klasse unter Einstellungen.");
  }
  if (entries.length > MAX_SCHOOL_ROWS) throw new HttpError(413, `Höchstens ${MAX_SCHOOL_ROWS} Zeilen pro Import.`);
  return entries;
}

class Rollback extends Error {
  constructor(readonly result: SchoolRosterResult) { super("Vorschau"); }
}

/** Führt den Import aus; ohne apply wird am Ende zurückgerollt (Vorschau). */
export function runSchoolRoster(db: Db, secret: string, entries: RosterEntry[], apply: boolean): SchoolRosterResult {
  const compute = (): SchoolRosterResult => {
    const now = nowIso();
    const known = new Map<string, { id: string; name: string }>();
    for (const row of all<{ id: string; name: string }>(db, "SELECT id, name FROM classes WHERE source <> 'demo' ORDER BY created_at")) {
      const key = classKey(row.name);
      if (key && !known.has(key)) known.set(key, row);
    }
    const groups = new Map<string, { name: string; entries: RosterEntry[] }>();
    let withoutClass = 0;
    for (const entry of entries) {
      const name = entry.className?.trim();
      const key = name ? classKey(name) : "";
      if (!key) { withoutClass++; continue; }
      const group = groups.get(key) ?? { name: name!, entries: [] };
      group.entries.push(entry);
      groups.set(key, group);
    }
    const classes: SchoolRosterResult["classes"] = [];
    const teachers = new Set<string>();
    for (const [key, group] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0], "de", { numeric: true }))) {
      let cls = known.get(key);
      const isNew = !cls;
      if (!cls) {
        cls = { id: newId(), name: group.name };
        run(db, "INSERT INTO classes (id, name, grade, source, created_at) VALUES (?, ?, ?, 'manual', ?)", cls.id, group.name, parseGrade(group.name), now);
        known.set(key, cls);
      }
      const result = addRosterEntries(db, cls.id, group.entries, secret);
      for (const name of result.skippedTeachers) teachers.add(name);
      classes.push({ name: cls.name, isNew, rows: group.entries.length, added: result.added, createdUsers: result.createdUsers, alreadyMembers: result.alreadyMembers, teachers: result.skippedTeachers.length });
    }
    const sum = (field: "added" | "createdUsers" | "alreadyMembers") => classes.reduce((total, item) => total + item[field], 0);
    return {
      rows: entries.length,
      withoutClass,
      classes,
      newClasses: classes.filter((item) => item.isNew).length,
      added: sum("added"),
      createdUsers: sum("createdUsers"),
      alreadyMembers: sum("alreadyMembers"),
      skippedTeachers: [...teachers].slice(0, 20),
      applied: apply,
    };
  };
  if (apply) return transaction(db, compute);
  try {
    transaction(db, () => { throw new Rollback(compute()); });
  } catch (error) {
    if (error instanceof Rollback) return error.result;
    throw error;
  }
  throw new Error("unerreichbar");
}

/** Nur Admins: /api/admin/roster/preview und /apply, Körper {csv} */
export function rosterAdminRoutes({ db, config, secret }: { db: Db; config: Config; secret: string }) {
  const app = new Hono<AppEnv>();
  app.post("/preview", async (c) => {
    requireRosterAdmin(c, config);
    return c.json(runSchoolRoster(db, secret, await readEntries(c), false));
  });
  app.post("/apply", async (c) => {
    requireRosterAdmin(c, config);
    return c.json(runSchoolRoster(db, secret, await readEntries(c), true));
  });
  return app;
}
