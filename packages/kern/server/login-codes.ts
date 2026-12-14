// Anmeldecodes (alle Apps): Hat ein Kind seine IServ-Zugangsdaten verloren, erzeugt die Lehrkraft in der Klasse einen
// Code. Damit meldet sich das Kind in seinem bestehenden Konto an, ohne IServ.
// Zwei Arten:
// - Tagescode: gilt einmal und bis heute 23:59 Uhr (Berlin), mindestens zwei Stunden.
// - Dauercode (z. B. für jüngere Klassen): gilt beliebig oft bis zu einem Ablaufdatum, das die Lehrkraft wählt (Woche,
//   Monat, Schuljahr; höchstens MAX_VALID_DAYS Tage). Bei Verlust erzeugt die Lehrkraft einen neuen, der alte gilt dann nicht mehr.
//
// Sicherheit:
// - Zeichen aus 21 Zeichen, die sich auch abgeschrieben nicht verwechseln lassen (ohne 0/O/Q, 1/I/L, 2/Z, 5/S, 8/B,
//   6/G, U/V). Tagescode 8 Zeichen (etwa 3,8 · 10¹⁰ Möglichkeiten, „ACDE-FH34“), Dauercode 12 Zeichen (etwa 7,4 · 10¹⁵,
//   „ACDE-FH34-KMNP“), weil er lange gilt und viele davon gleichzeitig offen sein können.
// - Zum Prüfen steht HMAC-SHA256(Server-Geheimnis, Code) in der Datenbank. Damit die Lehrkraft offene Codes erneut anzeigen
//   und drucken kann, liegt der Code zusätzlich verschlüsselt dort (AES-256-GCM über secret-box.ts, Schlüssel per HKDF aus dem
//   Server-Geheimnis, nie im Klartext). Ohne das Geheimnis ist auch eine kopierte Datenbank wertlos. Anzeigen nur für offene Codes
//   (nicht benutzt, nicht zurückgezogen, nicht abgelaufen) und nur mit Bearbeiten-Recht für die Klasse (Admins wie überall).
// - Ein neuer Dauercode zieht alle offenen Codes des Kindes zurück, ein neuer Tagescode nur dessen offenen Tagescode
//   (vergessene Karte: der Dauercode bleibt gültig).
// - Nur für Kinder (Mitgliedschaft „student“) in Klassen, die die Lehrkraft bearbeiten darf (Owner, geteilt mit Bearbeiten,
//   Admin wie überall). Beim Einlösen wird nochmal geprüft: Konto ist ein Kinderkonto und noch in der Klasse.
// - Einlösen nur per POST mit JSON-Körper (nie in der URL), gedrosselt je Adresse und insgesamt (nur Fehlversuche zählen).
// - Ergebnis: eine feste Sitzung von 12 Stunden ohne Verlängerung (sessions.sliding = 0), nie Lehrkraft- oder Admin-Rechte.

import crypto from "node:crypto";
import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { all, get, run, newId, nowIso, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { requireClassAccess } from "@app/server/access.ts";
import { createSession, destroySession, type SessionOptions } from "@app/server/sessions.ts";
import { HttpError, readJson } from "./errors.ts";
import { clientIp } from "./reports.ts";
import { parseCardSheet, readLogo, renderCodeCards } from "./code-cards.ts";
import { secretBox } from "./secret-box.ts";
import { profil } from "../src/shared/profil.ts";
import type { LoginCodeClass, LoginCodeCreated, LoginCodeShown } from "../src/shared/login-code-types.ts";

export const CODE_ALPHABET = "34679ACDEFHJKMNPRTWXY";
export const CODE_LENGTH = 8;
export const LONG_CODE_LENGTH = 12;
/** Dauercode: höchstens so viele Tage ab heute */
export const MAX_VALID_DAYS = 400;
/** Sitzung nach Anmeldung per Code (Stunden, fest) */
export const CODE_SESSION_HOURS = 12;
const MIN_VALID_MS = 2 * 60 * 60 * 1000;
const MAX_PER_REQUEST = 40;
/** Drosselung: Fehlversuche je Adresse bzw. insgesamt im Zeitfenster (eine Klasse teilt sich oft eine Schul-Adresse) */
export const FAILS_PER_IP = 20;
export const FAILS_TOTAL = 300;
const WINDOW_MS = 15 * 60 * 1000;

// ---------------------------------------------------------------------------
// Code, Hash, Ablauf

export function generateCode(length = CODE_LENGTH): string {
  let out = "";
  // gleichverteilt: crypto.randomInt verwirft intern, was nicht passt
  for (let i = 0; i < length; i++) out += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  return out;
}

/** „abcd efgh“, „ABCD-EFGH“ → „ABCDEFGH“ (auch 12 Zeichen); null, wenn es so keinen Code geben kann */
export function normalizeCode(input: unknown): string | null {
  if (typeof input !== "string" || input.length > 40) return null;
  const code = input.toUpperCase().replace(/[\s-]+/g, "");
  if (code.length !== CODE_LENGTH && code.length !== LONG_CODE_LENGTH) return null;
  for (const ch of code) if (!CODE_ALPHABET.includes(ch)) return null;
  return code;
}

/** in Vierergruppen: „ACDE-FH34“, „ACDE-FH34-KMNP“ */
export const formatCode = (code: string) => code.match(/.{1,4}/g)!.join("-");

/** HMAC-SHA256 eines Codes; purpose trennt die Arten (Einladungscodes: „invitation“, kern/server/invitations.ts) */
export const codeHash = (secret: string, code: string, purpose = "login-code") => crypto.createHmac("sha256", secret).update(`${purpose}|${code}`).digest("hex");
const hashCode = (secret: string, code: string) => codeHash(secret, code);

/** Verschlüsselte Ablage der Codes (secret-box.ts, eigener Zweck); nach dem Öffnen muss der Hash zur Zeile passen */
export const encryptCode = (secret: string, code: string) => secretBox(secret, "login-code").seal(code);

export function decryptCode(secret: string, enc: string | null, hash: string): string | null {
  if (!enc) return null;
  const code = secretBox(secret, "login-code").open(enc);
  return code && normalizeCode(code) && hashCode(secret, code) === hash ? code : null;
}

const berlinParts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });

function berlinDate(at: Date): { year: number; month: number; day: number; offset: number } {
  const p = Object.fromEntries(berlinParts.formatToParts(at).map((part) => [part.type, part.value]));
  // Abstand Berlin zu UTC zu diesem Zeitpunkt; reicht für das Tagesende (Umstellung ist nachts um 2 bzw. 3 Uhr)
  const asUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second));
  return { year: Number(p.year), month: Number(p.month), day: Number(p.day), offset: asUtc - Math.floor(at.getTime() / 1000) * 1000 };
}

/** 23:59:59 Uhr Berlin an diesem Kalendertag (Monat 1 bis 12) */
function berlinEndOfDay(year: number, month: number, day: number): Date {
  const { offset } = berlinDate(new Date(Date.UTC(year, month - 1, day, 12)));
  return new Date(Date.UTC(year, month - 1, day, 23, 59, 59) - offset);
}

/** Heute 23:59:59 Uhr in Berlin (als Zeitpunkt), mindestens zwei Stunden ab jetzt */
export function codeExpiry(now: Date): Date {
  const today = berlinDate(now);
  const endOfDay = Date.UTC(today.year, today.month - 1, today.day, 23, 59, 59) - today.offset;
  return new Date(Math.max(endOfDay, now.getTime() + MIN_VALID_MS));
}

/** Dauercode: „2027-07-31“ → an diesem Tag 23:59:59 Uhr Berlin; frühestens morgen, höchstens MAX_VALID_DAYS Tage ab heute */
export function longCodeExpiry(until: unknown, now: Date): Date {
  const m = typeof until === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(until) : null;
  const [year, month, day] = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
  const check = new Date(Date.UTC(year, month - 1, day));
  if (!m || check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    throw new HttpError(400, "Das Ablaufdatum ist ungültig.");
  }
  const today = berlinDate(now);
  const days = Math.round((check.getTime() - Date.UTC(today.year, today.month - 1, today.day)) / 86_400_000);
  if (days < 1) throw new HttpError(400, "Das Ablaufdatum muss nach heute liegen.");
  if (days > MAX_VALID_DAYS) throw new HttpError(400, `Ein Code gilt höchstens ${MAX_VALID_DAYS} Tage.`);
  return berlinEndOfDay(year, month, day);
}

// ---------------------------------------------------------------------------
// Drosselung (nur im Speicher; Adressen werden nie gespeichert). Gilt auch für Einladungscodes (kern/server/invitations.ts):
// Fehlversuche beider Arten zählen zusammen.

const fails = new Map<string, number[]>();

function recent(key: string, now: number): number[] {
  const list = (fails.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (list.length) fails.set(key, list); else fails.delete(key);
  return list;
}

export function throttled(ip: string, now: number): boolean {
  return recent("ip:" + ip, now).length >= FAILS_PER_IP || recent("alle", now).length >= FAILS_TOTAL;
}

export function noteFail(ip: string, now: number) {
  for (const key of ["ip:" + ip, "alle"]) fails.set(key, [...recent(key, now), now]);
  if (fails.size > 5000) for (const key of [...fails.keys()]) recent(key, now);
}

/** Für Tests */
export function resetLoginCodeThrottle() {
  fails.clear();
}

// ---------------------------------------------------------------------------
// Datenbank

interface CodeRow {
  id: string;
  student_id: string;
  class_id: string;
  expires_at: string;
  used_at: string | null;
  revoked_at: string | null;
  reusable: number;
}

function cleanup(db: Db) {
  // erledigte Codes nach einer Woche weg
  run(db, "DELETE FROM login_codes WHERE expires_at <= ?", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());
}

function classStudents(db: Db, classId: string): { id: string; name: string }[] {
  return all<{ id: string; name: string }>(
    db,
    `SELECT u.id, u.name FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.class_id = ? AND m.role = 'student' AND u.role = 'student'`,
    classId,
  ).sort((a, b) => a.name.localeCompare(b.name, "de"));
}

export function listLoginCodes(db: Db, classId: string): LoginCodeClass {
  const now = nowIso();
  const open = all<{ id: string; student_id: string; expires_at: string; created_at: string; reusable: number; last_used_at: string | null; viewable: number }>(
    db,
    "SELECT id, student_id, expires_at, created_at, reusable, last_used_at, code_enc IS NOT NULL AS viewable FROM login_codes WHERE class_id = ? AND used_at IS NULL AND revoked_at IS NULL AND expires_at > ? ORDER BY created_at",
    classId, now,
  );
  return {
    students: classStudents(db, classId),
    open: open.map((row) => ({
      id: row.id, studentId: row.student_id, expiresAt: row.expires_at, createdAt: row.created_at,
      reusable: row.reusable === 1, lastUsedAt: row.last_used_at, viewable: row.viewable === 1,
    })),
  };
}

/** until: Ablaufdatum „JJJJ-MM-TT“ für Dauercodes; ohne: Tagescode */
export function createLoginCodes(
  db: Db, secret: string, classId: string, teacherId: string, studentIds: readonly string[], now = new Date(), until?: string,
): LoginCodeCreated {
  const reusable = until !== undefined;
  const wanted = [...new Set(studentIds)];
  if (!wanted.length) throw new HttpError(400, "Bitte mindestens ein Kind auswählen.");
  if (wanted.length > MAX_PER_REQUEST) throw new HttpError(400, `Höchstens ${MAX_PER_REQUEST} Codes auf einmal.`);
  const students = new Map(classStudents(db, classId).map((s) => [s.id, s.name]));
  if (wanted.some((id) => !students.has(id))) throw new HttpError(400, "Codes gibt es nur für Kinder dieser Klasse.");
  const expiresAt = (reusable ? longCodeExpiry(until, now) : codeExpiry(now)).toISOString();
  cleanup(db);
  const created = now.toISOString();
  const codes = transaction(db, () => wanted.map((studentId) => {
    // offener alter Code des Kindes gilt nicht mehr (ein Tagescode lässt den Dauercode stehen)
    run(
      db,
      `UPDATE login_codes SET revoked_at = ? WHERE student_id = ? AND used_at IS NULL AND revoked_at IS NULL${reusable ? "" : " AND reusable = 0"}`,
      created, studentId,
    );
    for (;;) {
      const code = generateCode(reusable ? LONG_CODE_LENGTH : CODE_LENGTH);
      const hash = hashCode(secret, code);
      if (get(db, "SELECT 1 FROM login_codes WHERE code_hash = ?", hash)) continue; // äußerst selten
      run(
        db,
        "INSERT INTO login_codes (id, code_hash, code_enc, student_id, class_id, created_by, created_at, expires_at, reusable) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        newId(), hash, encryptCode(secret, code), studentId, classId, teacherId, created, expiresAt, reusable ? 1 : 0,
      );
      return { studentId, name: students.get(studentId)!, code: formatCode(code) };
    }
  }));
  return { expiresAt, reusable, codes };
}

/**
 * Code neu ausstellen (verloren): für das Kind dieses offenen Codes einen neuen mit derselben Art erzeugen. Ein Dauercode gilt
 * bis zum selben Tag wie der alte (endet der heute, wird es ein Tagescode), ein Tagescode wieder bis heute Abend.
 * Der alte Code gilt danach nicht mehr (createLoginCodes zieht ihn zurück).
 */
export function reissueLoginCode(db: Db, secret: string, classId: string, teacherId: string, codeId: string, now = new Date()): LoginCodeCreated {
  const row = get<{ student_id: string; reusable: number; expires_at: string }>(
    db,
    "SELECT student_id, reusable, expires_at FROM login_codes WHERE id = ? AND class_id = ? AND used_at IS NULL AND revoked_at IS NULL AND expires_at > ?",
    codeId, classId, now.toISOString(),
  );
  if (!row) throw new HttpError(404, "Diesen Code gibt es nicht mehr. Wähle das Kind aus und erzeuge einen neuen.");
  let until: string | undefined;
  if (row.reusable === 1) {
    const end = berlinDate(new Date(row.expires_at));
    const today = berlinDate(now);
    const day = `${end.year}-${String(end.month).padStart(2, "0")}-${String(end.day).padStart(2, "0")}`;
    if (Date.UTC(end.year, end.month - 1, end.day) > Date.UTC(today.year, today.month - 1, today.day)) until = day;
  }
  return createLoginCodes(db, secret, classId, teacherId, [row.student_id], now, until);
}

/** Offene Codes der Klasse erneut anzeigen (ohne ids: alle); Codes, von denen nur der Hash da ist, fehlen in der Antwort */
export function showLoginCodes(db: Db, secret: string, classId: string, ids?: readonly string[], now = new Date()): LoginCodeShown {
  const names = new Map(classStudents(db, classId).map((s) => [s.id, s.name]));
  const rows = all<{ id: string; student_id: string; code_hash: string; code_enc: string | null; expires_at: string; reusable: number }>(
    db,
    "SELECT id, student_id, code_hash, code_enc, expires_at, reusable FROM login_codes WHERE class_id = ? AND used_at IS NULL AND revoked_at IS NULL AND expires_at > ? ORDER BY created_at",
    classId, now.toISOString(),
  );
  const wanted = ids ? new Set(ids) : null;
  const codes: LoginCodeShown["codes"] = [];
  let missing = 0;
  for (const row of rows) {
    if (wanted && !wanted.has(row.id)) continue;
    const name = names.get(row.student_id);
    if (!name) continue;
    const code = decryptCode(secret, row.code_enc, row.code_hash);
    if (!code) { missing++; continue; }
    codes.push({ id: row.id, studentId: row.student_id, name, code: formatCode(code), expiresAt: row.expires_at, reusable: row.reusable === 1 });
  }
  codes.sort((a, b) => a.name.localeCompare(b.name, "de"));
  return { codes, missing };
}

/** Offene Codes der Klasse zurückziehen (ohne ids: alle); Zahl der zurückgezogenen */
export function revokeLoginCodes(db: Db, classId: string, ids?: readonly string[]): number {
  const now = nowIso();
  if (!ids) return Number(db.prepare("UPDATE login_codes SET revoked_at = ? WHERE class_id = ? AND used_at IS NULL AND revoked_at IS NULL").run(now, classId).changes);
  let count = 0;
  for (const id of ids) {
    count += Number(db.prepare("UPDATE login_codes SET revoked_at = ? WHERE id = ? AND class_id = ? AND used_at IS NULL AND revoked_at IS NULL").run(now, id, classId).changes);
  }
  return count;
}

/** Code einlösen: Kinderkonto oder null (unbekannt, benutzt, abgelaufen, zurückgezogen, Kind nicht mehr in der Klasse).
 *  Ein Dauercode bleibt offen, nur last_used_at wird gesetzt. */
export function redeemLoginCode(db: Db, secret: string, code: string, now = new Date()): UserRow | null {
  const hash = hashCode(secret, code);
  return transaction(db, () => {
    const row = get<CodeRow>(db, "SELECT id, student_id, class_id, expires_at, used_at, revoked_at, reusable FROM login_codes WHERE code_hash = ?", hash);
    if (!row || row.used_at || row.revoked_at || Date.parse(row.expires_at) <= now.getTime()) return null;
    const user = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", row.student_id);
    if (!user || user.role !== "student") return null;
    if (!get(db, "SELECT 1 FROM memberships WHERE class_id = ? AND user_id = ? AND role = 'student'", row.class_id, user.id)) return null;
    const claimed = row.reusable === 1
      ? db.prepare("UPDATE login_codes SET last_used_at = ? WHERE id = ? AND revoked_at IS NULL").run(now.toISOString(), row.id)
      : db.prepare("UPDATE login_codes SET used_at = ? WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL").run(now.toISOString(), row.id);
    if (Number(claimed.changes) !== 1) return null;
    return user;
  });
}

// ---------------------------------------------------------------------------
// Routen

function requireTeacher(c: Context<AppEnv>): UserRow {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
  return user;
}

const WRONG = "Der Code passt nicht. Prüf ihn nochmal oder frag deine Lehrkraft nach einem neuen.";
const SLOW = "Zu viele falsche Versuche. Bitte warte ein paar Minuten.";

/** /api/login-codes (Lehrkräfte) und POST /api/login-code (Einlösen, ohne Anmeldung) */
export function loginCodeRoutes({ db, secret, session, trustProxyHops, logoFile }: {
  db: Db; secret: string; session: SessionOptions; trustProxyHops: number;
  /** App-Logo (SVG) für die gedruckten Karten, erste vorhandene Datei */
  logoFile?: string | string[];
}) {
  const app = new Hono<AppEnv>();

  app.get("/login-codes/classes/:id", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "edit");
    return c.json(listLoginCodes(db, classId));
  });

  app.post("/login-codes/classes/:id", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "edit");
    const body = await readJson(c);
    const ids = body.studentIds;
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) throw new HttpError(400, "studentIds fehlt.");
    if (body.until !== undefined && typeof body.until !== "string") throw new HttpError(400, "until muss ein Datum sein.");
    const result = createLoginCodes(db, secret, classId, user.id, ids as string[], new Date(), body.until as string | undefined);
    console.log(`[code] ${result.codes.length} ${result.reusable ? "Dauercode(s)" : "Anmeldecode(s)"} erzeugt von Lehrkraft ${user.id.slice(0, 8)}…`);
    return c.json(result, 201);
  });

  app.post("/login-codes/classes/:id/revoke", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "edit");
    const body = await readJson(c);
    const ids = body.ids;
    if (ids !== undefined && (!Array.isArray(ids) || ids.some((id) => typeof id !== "string"))) throw new HttpError(400, "ids muss eine Liste sein.");
    return c.json({ revoked: revokeLoginCodes(db, classId, ids as string[] | undefined) });
  });

  // offene Codes erneut anzeigen (zum Nachdrucken)
  app.post("/login-codes/classes/:id/show", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "edit");
    const body = await readJson(c);
    const ids = body.ids;
    if (ids !== undefined && (!Array.isArray(ids) || ids.some((id) => typeof id !== "string"))) throw new HttpError(400, "ids muss eine Liste sein.");
    const result = showLoginCodes(db, secret, classId, ids as string[] | undefined);
    console.log(`[code] ${result.codes.length} Code(s) erneut angezeigt von ${user.id.slice(0, 8)}…`);
    return c.json(result);
  });

  // Code neu ausstellen (z. B. weil ihn ein anderes Kind kennt): der alte gilt nicht mehr
  app.post("/login-codes/classes/:id/reissue", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "edit");
    const body = await readJson(c);
    if (typeof body.id !== "string") throw new HttpError(400, "id fehlt.");
    const result = reissueLoginCode(db, secret, classId, user.id, body.id);
    console.log(`[code] Code neu ausgestellt von Lehrkraft ${user.id.slice(0, 8)}…`);
    return c.json(result, 201);
  });

  // Codes zum Ausdrucken (Anmelde- und Einladungscodes, kern/server/code-cards.ts): der Browser schickt die fertigen Texte
  // und das Layout (Kärtchen, A6, A5 zum Einheften, Übersicht für die Lehrkraft)
  app.post("/login-codes/cards.pdf", async (c) => {
    requireTeacher(c);
    const pdf = await renderCodeCards(parseCardSheet(await readJson(c)), { app: profil.name, logo: readLogo(logoFile) });
    return c.body(new Uint8Array(pdf), 200, { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="karten.pdf"' });
  });

  app.post("/login-code", async (c) => {
    const ip = clientIp(c, trustProxyHops);
    const now = Date.now();
    if (throttled(ip, now)) throw new HttpError(429, SLOW);
    const body = await readJson(c);
    const code = normalizeCode(body.code);
    const user = code ? redeemLoginCode(db, secret, code) : null;
    if (!user) {
      noteFail(ip, now);
      throw new HttpError(400, WRONG);
    }
    destroySession(db, c, session);
    run(db, "UPDATE users SET has_logged_in = 1, last_login_at = ? WHERE id = ?", nowIso(), user.id);
    createSession(db, c, user.id, { days: CODE_SESSION_HOURS / 24, secure: session.secure, fixed: true });
    console.log(`[code] Anmeldung per Code: Schüler:in ${user.id.slice(0, 8)}…`);
    return c.json({ ok: true as const });
  });

  return app;
}
