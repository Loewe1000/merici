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
// - Einlösen nur per POST mit JSON-Körper (nie in der URL), gedrosselt je Adresse und insgesamt (nur Fehlversuche zählen,
//   code-throttle.ts; Admins können die Schul-Adresse für mehr Fehlversuche freischalten).
// - Ergebnis: eine feste Sitzung von 12 Stunden ohne Verlängerung (sessions.sliding = 0), nie Lehrkraft- oder Admin-Rechte.
//
// Im gemeinsamen Container mit Konto-Schicht und KONTO_SITZUNG=an (Paket 15, konto/codes.ts) kommen Codes für alle Fächer dazu: Sie gehören
// zur Konto-Person, gelten bis zum Ende des Schuljahres und öffnen jedes Fach, in dem das Kind zugeordnet ist (Karte „Merici“, QR-Code auf
// /anmelden#code=…). POST /api/login-code nimmt beide Arten an; ein alter Code je Fach eines zugeordneten Kindes gibt zusätzlich eine
// Konto-Sitzung (mit Verweis auf den Code: zieht die Lehrkraft ihn zurück, enden sie und die Fach-Sitzungen daraus). Nachdruck („anzeigen“)
// und „neu ausstellen“ eines alten Codes eines zugeordneten Kindes ersetzen ihn durch einen Code für alle Fächer (Plan Nr. 6). „Alt“ heißt:
// ausgestellt, bevor es in diesem Fach Codes für alle Fächer gab (kontoCodesSeit). Codes nur für dieses Fach (Tag, Woche, Monat, Schuljahr,
// Datum) gibt es weiter, vor allem für Kinder ohne Zuordnung; später so ausgestellte hat die Lehrkraft bewusst gewählt, sie bleiben Fach-Codes.
// Verlässt ein Kind die Klasse, sieht die Lehrkraft ihren Code für alle Fächer dort nicht mehr und kann ihn nicht mehr zurückziehen: Das kann
// dann nur ein Plattform-Admin (Verwaltung der Konten, „Codes zurückziehen“); Sperre und Löschkette ziehen ihn ohnehin zurück.
// Plattform-Admins stellen Codes nur über die Klassenseite eines Fachs aus (requireClassAccess), nicht in der Verwaltung der Konten.
// Ohne Konto-Schicht oder ohne KONTO_CODE_GEHEIMNIS bleibt alles wie oben.

import { fileURLToPath } from "node:url";
import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { all, get, run, newId, nowIso, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { requireClassAccess } from "@app/server/access.ts";
import { createSession, destroySession, type SessionOptions } from "./sessions.ts";
import { HttpError, readJson } from "./errors.ts";
import { weigereBeiCookieDuplikat } from "./konto/cookie-waechter.ts";
import { geraetAus } from "./konto/leerlauf.ts";
import { codeBleibt, GESPERRT_HINWEIS, kontoKontext, kontoPruefung, legeKontoSitzungAn, merkeFachAnmeldung, weigereGesperrte, type KontoKontext } from "./konto/sitzung.ts";
import {
  beendeFachCodeSitzungen, codeFachPerson, fachCodeVerweis, kindDesEigenenKontoCodes, kindPerson, kontoCodeAblauf, kontoCodesDerKinder, kontoCodesSeit,
  loeseKontoCodeEin, merkeCodeFachSitzung, stelleKontoCodeAus, vermerkeKontoCodeNutzung, zeigeEigeneKontoCodes, zieheEigeneKontoCodesZurueck,
} from "./konto/codes.ts";
import { faecherDerPerson } from "./konto/routen.ts";
import { clientIp } from "./reports.ts";
import { parseCardSheet, readLogo, renderCodeCards } from "./code-cards.ts";
import { berlinDate, berlinEndOfDay, codeHash, CODE_LENGTH, decryptCodeFor, encryptCodeFor, formatCode, generateCode, LONG_CODE_LENGTH, normalizeCode } from "./code-format.ts";
import { noteFail, throttled } from "./code-throttle.ts";
import { profil } from "../src/shared/profil.ts";
import type { KontoCodesKlasse, LoginCodeClass, LoginCodeCreated, LoginCodeShown } from "../src/shared/login-code-types.ts";

export { CODE_ALPHABET, CODE_LENGTH, LONG_CODE_LENGTH, codeHash, formatCode, generateCode, normalizeCode } from "./code-format.ts";
/** Dauercode: höchstens so viele Tage ab heute */
export const MAX_VALID_DAYS = 400;
/** Sitzung nach Anmeldung per Code (Stunden, fest) */
export const CODE_SESSION_HOURS = 12;
const MIN_VALID_MS = 2 * 60 * 60 * 1000;
const MAX_PER_REQUEST = 40;

// ---------------------------------------------------------------------------
// Code, Hash, Ablauf

const hashCode = (secret: string, code: string) => codeHash(secret, code);

/** Verschlüsselte Ablage der Codes (secret-box.ts, eigener Zweck); nach dem Öffnen muss der Hash zur Zeile passen */
export const encryptCode = (secret: string, code: string) => encryptCodeFor(secret, "login-code", code);

export function decryptCode(secret: string, enc: string | null, hash: string): string | null {
  return decryptCodeFor(secret, "login-code", enc, hash);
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
// Drosselung: code-throttle.ts (gilt auch für Einladungscodes, Fehlversuche beider Arten zählen zusammen)

export { FAILS_PER_IP, FAILS_TOTAL, noteFail, throttled, resetCodeThrottle as resetLoginCodeThrottle } from "./code-throttle.ts";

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
  return revokeLoginCodeIds(db, classId, ids).length;
}

/** wie revokeLoginCodes, liefert die ids der zurückgezogenen Codes */
export function revokeLoginCodeIds(db: Db, classId: string, ids?: readonly string[]): string[] {
  const now = nowIso();
  const open = all<{ id: string }>(db, "SELECT id FROM login_codes WHERE class_id = ? AND used_at IS NULL AND revoked_at IS NULL", classId).map((r) => r.id);
  const wanted = ids ? new Set(ids) : null;
  return transaction(db, () => open.filter((id) => (!wanted || wanted.has(id))
    && Number(db.prepare("UPDATE login_codes SET revoked_at = ? WHERE id = ? AND class_id = ? AND used_at IS NULL AND revoked_at IS NULL").run(now, id, classId).changes) === 1));
}

/** Offene Codes dieser Kinder (alle Klassen): für das Beenden der Sitzungen, wenn ein neuer Code sie ersetzt */
function openCodeIdsOf(db: Db, studentIds: readonly string[]): string[] {
  return studentIds.flatMap((id) => all<{ id: string }>(db, "SELECT id FROM login_codes WHERE student_id = ? AND used_at IS NULL AND revoked_at IS NULL", id).map((r) => r.id));
}

/** Von diesen ids die inzwischen zurückgezogenen */
function revokedAmong(db: Db, ids: readonly string[]): string[] {
  return ids.filter((id) => get(db, "SELECT 1 FROM login_codes WHERE id = ? AND revoked_at IS NOT NULL", id));
}

/** Code einlösen: Kinderkonto oder null (unbekannt, benutzt, abgelaufen, zurückgezogen, Kind nicht mehr in der Klasse).
 *  Ein Dauercode bleibt offen, nur last_used_at wird gesetzt. */
export function redeemLoginCode(db: Db, secret: string, code: string, now = new Date()): UserRow | null {
  return redeemLoginCodeRow(db, secret, code, now)?.user ?? null;
}

/** wie redeemLoginCode, dazu id und Art des Codes (für den Verweis der Konto-Sitzung) */
function redeemLoginCodeRow(db: Db, secret: string, code: string, now = new Date()): { user: UserRow; codeId: string; reusable: boolean; expiresAt: string } | null {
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
    return { user, codeId: row.id, reusable: row.reusable === 1, expiresAt: row.expires_at };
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

/**
 * Codes für alle Fächer (Paket 15): nur im gemeinsamen Container mit laufender Konto-Schicht und Konto-Sitzung in diesem Fach, sonst null
 * (dann gibt es nur die Codes je Fach wie bisher).
 */
function kontoCodesHier(db: Db, secure: boolean): (KontoKontext & { seit: string }) | null {
  const k = kontoSitzungHier(db, secure);
  if (!k?.codeGeheimnis) return null;
  return Object.assign(k, { seit: kontoPruefung(() => kontoCodesSeit(k)) });
}

/**
 * Rückfall der Codes für alle Fächer (Konto-Schicht läuft, Geheimnis da, aber KONTO_SITZUNG ist hier aus): Eine Karte „Merici“ meldet dann nur
 * in diesem Fach an, als feste Fach-Sitzung ohne Konto-Sitzung. Ohne Schicht (Einzel-Container, Schalter aus) null: Verhalten wie vorher.
 */
function kontoRueckfallHier(db: Db, secure: boolean): KontoKontext | null {
  const k = kontoPruefung(() => kontoKontext(db, secure));
  return k && !k.sitzungAn && k.codeGeheimnis ? k : null;
}

/** Karte „Merici“ im Rückfall, aber in diesem Fach hat das Kind keinen Zugang (409: kein Fehlversuch für die Drossel) */
export const NUR_EINZELNE_FAECHER = "Mit diesem Code geht die Anmeldung gerade nur in den Fächern, in denen du schon angemeldet warst. Tippe unten auf dein Fach und gib den Code dort ein.";

/** Alter Code je Fach (Plan Nr. 6): ausgestellt, bevor es hier Codes für alle Fächer gab; nur solche werden ersetzt */
const istAlterCode = (seit: string, createdAt: string) => createdAt < seit;

/** Konto-Sitzungen in diesem Fach (ohne Bedingung an das Geheimnis): für die Konto-Sitzung aus einem alten Code je Fach (Nr. 6) */
function kontoSitzungHier(db: Db, secure: boolean): KontoKontext | null {
  const k = kontoPruefung(() => kontoKontext(db, secure));
  return k?.sitzungAn ? k : null;
}

/** Alte Codes je Fach wurden zurückgezogen oder ersetzt: Konto- und Fach-Sitzungen daraus enden (Paket 15). Ohne Konto-Schicht nichts. */
function endeSitzungenAlterCodes(db: Db, secure: boolean, ids: readonly string[]) {
  if (!ids.length) return;
  const k = kontoPruefung(() => kontoKontext(db, secure));
  if (k) kontoPruefung(() => beendeFachCodeSitzungen(k, ids));
}

/**
 * Plan Nr. 6: Alte Codes je Fach (vor kontoCodesSeit ausgestellt) von Kindern mit Zuordnung (ids; ohne: alle offenen der Klasse) durch den
 * eigenen Code für alle Fächer ersetzen. Gibt es schon einen eigenen gültigen, bleibt er, sonst wird einer ausgestellt; erst dann gilt der alte
 * Code nicht mehr (samt Sitzungen). Klappt der Ersatz für ein Kind nicht, bleibt sein alter Code. Später bewusst „nur in diesem Fach“
 * ausgestellte Codes bleiben immer. Liefert die ids der eigenen Codes für alle Fächer dieser Kinder und die Zahl der ersetzten alten Codes.
 */
function ersetzeAlteCodes(k: KontoKontext & { seit: string }, db: Db, secure: boolean, classId: string, teacherId: string, ids: readonly string[] | undefined): { kontoIds: string[]; ersetzt: number } {
  const wanted = ids ? new Set(ids) : null;
  const rows = listLoginCodes(db, classId).open.filter((o) => (!wanted || wanted.has(o.id)) && istAlterCode(k.seit, o.createdAt));
  const kinder = new Map<string, string[]>();
  for (const o of rows) {
    if (!kontoPruefung(() => kindPerson(k, o.studentId))) continue;
    kinder.set(o.studentId, [...(kinder.get(o.studentId) ?? []), o.id]);
  }
  if (!kinder.size) return { kontoIds: [], ersetzt: 0 };
  const sicht = kontoPruefung(() => kontoCodesDerKinder(k, teacherId, [...kinder.keys()]));
  const kontoIds: string[] = [];
  const ersetzbar: string[] = [];
  for (const [kind, alte] of kinder) {
    const eigen = sicht.get(kind)?.eigener;
    const id = eigen?.anzeigbar ? eigen.id : kontoPruefung(() => stelleKontoCodeAus(k, kind, teacherId))?.id;
    if (!id) continue; // kein Ersatz: der alte Code bleibt gültig
    kontoIds.push(id);
    ersetzbar.push(...alte);
  }
  const revoked = revokeLoginCodeIds(db, classId, ersetzbar);
  endeSitzungenAlterCodes(db, secure, revoked);
  return { kontoIds, ersetzt: revoked.length };
}

/** Sicht der Lehrkraft auf die Codes für alle Fächer der Kinder dieser Klasse */
function kontoSicht(k: KontoKontext, teacherId: string, studentIds: readonly string[], now = new Date()): KontoCodesKlasse {
  const kinder = kontoPruefung(() => kontoCodesDerKinder(k, teacherId, studentIds, now));
  return { ablauf: kontoCodeAblauf(now).toISOString(), kinder: Object.fromEntries(kinder) };
}

/** Codes für alle Fächer ausstellen; Kinder ohne Zuordnung (noch nie über den Anbieter angemeldet) bekommen keinen */
function createKontoCodes(k: KontoKontext, db: Db, classId: string, teacherId: string, studentIds: readonly string[], now = new Date()): LoginCodeCreated {
  const wanted = [...new Set(studentIds)];
  if (!wanted.length) throw new HttpError(400, "Bitte mindestens ein Kind auswählen.");
  if (wanted.length > MAX_PER_REQUEST) throw new HttpError(400, `Höchstens ${MAX_PER_REQUEST} Codes auf einmal.`);
  const students = new Map(classStudents(db, classId).map((s) => [s.id, s.name]));
  if (wanted.some((id) => !students.has(id))) throw new HttpError(400, "Codes gibt es nur für Kinder dieser Klasse.");
  const codes: LoginCodeCreated["codes"] = [];
  const ohneKonto: { studentId: string; name: string }[] = [];
  let expiresAt = kontoCodeAblauf(now).toISOString();
  for (const studentId of wanted) {
    const result = kontoPruefung(() => stelleKontoCodeAus(k, studentId, teacherId, now));
    if (!result) { ohneKonto.push({ studentId, name: students.get(studentId)! }); continue; }
    expiresAt = result.laeuftAb;
    codes.push({ studentId, name: students.get(studentId)!, code: result.code });
  }
  return { expiresAt, reusable: true, alleFaecher: true, codes, ohneKonto };
}

/** /api/login-codes (Lehrkräfte) und POST /api/login-code (Einlösen, ohne Anmeldung) */
export function loginCodeRoutes({ db, secret, session, trustProxyHops, logoFile }: {
  db: Db; secret: string; session: SessionOptions; trustProxyHops: number;
  /** App-Logo (SVG) für die gedruckten Karten, erste vorhandene Datei */
  logoFile?: string | string[];
}) {
  const app = new Hono<AppEnv>();
  const studentIdsOf = (classId: string) => classStudents(db, classId).map((s) => s.id);

  app.get("/login-codes/classes/:id", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "edit");
    const result: LoginCodeClass = listLoginCodes(db, classId);
    const k = kontoCodesHier(db, session.secure);
    if (k) {
      result.konto = kontoSicht(k, user.id, result.students.map((s) => s.id));
      for (const o of result.open) o.wirdKontoCode = result.konto.kinder[o.studentId]?.moeglich === true && istAlterCode(k.seit, o.createdAt);
    }
    return c.json(result);
  });

  app.post("/login-codes/classes/:id", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "edit");
    const body = await readJson(c);
    const ids = body.studentIds;
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) throw new HttpError(400, "studentIds fehlt.");
    // auch vor einem Code nur für dieses Fach: hält fest, seit wann es Codes für alle Fächer gibt (danach so gewählte bleiben Fach-Codes)
    const k = kontoCodesHier(db, session.secure);
    if (body.alleFaecher === true) {
      // Code für alle Fächer (Paket 15): gilt bis zum Ende des Schuljahres, ohne Wahl der Dauer
      if (!k) throw new HttpError(400, "Codes für alle Fächer gibt es hier nicht.");
      const result = createKontoCodes(k, db, classId, user.id, ids as string[]);
      console.log(`[code] ${result.codes.length} Code(s) für alle Fächer erzeugt von Lehrkraft ${user.id.slice(0, 8)}…`);
      return c.json(result, 201);
    }
    if (body.until !== undefined && typeof body.until !== "string") throw new HttpError(400, "until muss ein Datum sein.");
    // ein neuer Code je Fach ersetzt offene alte des Kindes: deren Sitzungen enden mit (nur mit Konto-Schicht)
    const before = openCodeIdsOf(db, ids as string[]);
    const result = createLoginCodes(db, secret, classId, user.id, ids as string[], new Date(), body.until as string | undefined);
    endeSitzungenAlterCodes(db, session.secure, revokedAmong(db, before));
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
    const revokedIds = revokeLoginCodeIds(db, classId, ids as string[] | undefined);
    endeSitzungenAlterCodes(db, session.secure, revokedIds);
    let revoked = revokedIds.length;
    // Codes für alle Fächer: nur die eigenen (fremde zieht nur ein Plattform-Admin zurück)
    const k = kontoCodesHier(db, session.secure);
    if (k) revoked += kontoPruefung(() => zieheEigeneKontoCodesZurueck(k, user.id, studentIdsOf(classId), ids as string[] | undefined));
    return c.json({ revoked });
  });

  // offene Codes erneut anzeigen (zum Nachdrucken)
  app.post("/login-codes/classes/:id/show", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "edit");
    const body = await readJson(c);
    const ids = body.ids;
    if (ids !== undefined && (!Array.isArray(ids) || ids.some((id) => typeof id !== "string"))) throw new HttpError(400, "ids muss eine Liste sein.");
    const k = kontoCodesHier(db, session.secure);
    // Nachdruck nach dem neuen Modell (Plan Nr. 6): alte Codes zugeordneter Kinder werden vorher durch Codes für alle Fächer ersetzt
    const ersetzung = k ? ersetzeAlteCodes(k, db, session.secure, classId, user.id, ids as string[] | undefined) : { kontoIds: [], ersetzt: 0 };
    const result = showLoginCodes(db, secret, classId, ids as string[] | undefined);
    if (k) {
      // eigene Codes für alle Fächer (nur die eigenen: den Code einer anderen Lehrkraft sieht niemand)
      const names = new Map(classStudents(db, classId).map((s) => [s.id, s.name]));
      const kontoIds = ids ? [...(ids as string[]), ...ersetzung.kontoIds] : undefined;
      const konto = kontoPruefung(() => zeigeEigeneKontoCodes(k, user.id, [...names.keys()], kontoIds));
      for (const code of konto.codes) {
        result.codes.push({ id: code.id, studentId: code.kindUserId, name: names.get(code.kindUserId)!, code: code.code, expiresAt: code.laeuftAb, reusable: true, alleFaecher: true });
      }
      result.missing += konto.fehlen;
      if (ersetzung.ersetzt) result.ersetzt = ersetzung.ersetzt;
      result.codes.sort((a, b) => a.name.localeCompare(b.name, "de"));
    }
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
    const k = kontoCodesHier(db, session.secure);
    const kind = k ? kontoPruefung(() => kindDesEigenenKontoCodes(k, user.id, studentIdsOf(classId), body.id as string)) : null;
    // alter Code je Fach (vor den Codes für alle Fächer ausgestellt) eines zugeordneten Kindes: wird durch einen Code für alle Fächer ersetzt
    // (Plan Nr. 6). Ein später bewusst „nur in diesem Fach“ ausgestellter bleibt ein Fach-Code mit derselben Dauer.
    const alt = kind ? undefined : listLoginCodes(db, classId).open.find((o) => o.id === body.id);
    const altKind = k && alt && istAlterCode(k.seit, alt.createdAt) && kontoPruefung(() => kindPerson(k, alt.studentId)) ? alt.studentId : null;
    const ersatz = k && altKind ? createKontoCodes(k, db, classId, user.id, [altKind]) : null;
    let result: LoginCodeCreated;
    if (k && kind) {
      // Code für alle Fächer: nur der eigene, ein neuer zieht nur ihn zurück
      result = createKontoCodes(k, db, classId, user.id, [kind]);
    } else if (ersatz?.codes.length) {
      result = ersatz;
      endeSitzungenAlterCodes(db, session.secure, revokeLoginCodeIds(db, classId, [body.id]));
    } else {
      // Code nur für dieses Fach (auch, wenn der Ersatz eben nicht geklappt hat): reissueLoginCode ersetzt alle offenen Fach-Codes des Kindes
      const before = openCodeIdsOf(db, alt ? [alt.studentId] : []);
      result = reissueLoginCode(db, secret, classId, user.id, body.id);
      endeSitzungenAlterCodes(db, session.secure, revokedAmong(db, before.length ? before : [body.id]));
    }
    console.log(`[code] Code neu ausgestellt von Lehrkraft ${user.id.slice(0, 8)}…`);
    return c.json(result, 201);
  });

  // Codes zum Ausdrucken (Anmelde- und Einladungscodes, kern/server/code-cards.ts): der Browser schickt die fertigen Texte
  // und das Layout (Kärtchen, A6, A5 zum Einheften, Übersicht für die Lehrkraft). marke „merici“: Karte für alle Fächer (Paket 15)
  app.post("/login-codes/cards.pdf", async (c) => {
    requireTeacher(c);
    const body = await readJson(c);
    const merici = body.marke === "merici" && kontoCodesHier(db, session.secure) !== null;
    const pdf = await renderCodeCards(parseCardSheet(body), merici ? { app: "Merici", logo: readLogo(MERICI_LOGO) } : { app: profil.name, logo: readLogo(logoFile) });
    return c.body(new Uint8Array(pdf), 200, { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="karten.pdf"' });
  });

  app.post("/login-code", async (c) => {
    weigereBeiCookieDuplikat(c); // vor dem Verbrauchen des Codes
    const ip = clientIp(c, trustProxyHops);
    const now = Date.now();
    if (throttled(db, ip, now)) throw new HttpError(429, SLOW);
    const body = await readJson(c);
    const code = normalizeCode(body.code);
    // Haken „Auf diesem Gerät angemeldet bleiben“ oder installierte App (Paket 19)
    const geraet = geraetAus(body.geraet);
    const k = kontoCodesHier(db, session.secure);
    const ks = kontoSitzungHier(db, session.secure);
    // zuerst der Code der Konto-Person (Paket 15): Konto-Sitzung, die Fach-Sitzungen entstehen in jedem Fach mit Zuordnung beim Laden
    const konto = code && k ? kontoPruefung(() => loeseKontoCodeEin(k, code, new Date(now))) : null;
    if (konto && k) {
      destroySession(db, c, session);
      if (!kontoPruefung(() => legeKontoSitzungAn(db, c, konto.personId, { secure: session.secure, geraet, code: { codeId: konto.codeId, bis: konto.laeuftAb } }))) {
        throw new HttpError(403, GESPERRT_HINWEIS);
      }
      const faecher = kontoPruefung(() => faecherDerPerson(k, konto.personId, true)).map((f) => f.fach);
      const hier = kontoPruefung(() => codeFachPerson(k, konto.personId)) !== null;
      console.log(`[code] Anmeldung per Code für alle Fächer: Person ${konto.personId.slice(0, 8)}…`);
      return c.json({ ok: true as const, faecher, hier });
    }
    // Rückfall (Konto-Schicht an, KONTO_SITZUNG hier aus, z. B. nach dem schnellen Rückweg): Eine Karte „Merici“ gibt eine Fach-Sitzung in
    // diesem Fach, wenn das Kind hier eine Zuordnung hat. Sonst wären die Kinder nach dem Ersetzen ihrer alten Fach-Codes ausgesperrt.
    const rk = code && !k ? kontoRueckfallHier(db, session.secure) : null;
    // zuletzt_genutzt erst nach der gelungenen Anmeldung (ohne Zuordnung hier gäbe es sonst eine „Nutzung“ ohne Anmeldung in der Statistik)
    const rueckfall = rk && code ? kontoPruefung(() => loeseKontoCodeEin(rk, code, new Date(now), { vermerken: false })) : null;
    if (rk && rueckfall) {
      const kind = kontoPruefung(() => codeFachPerson(rk, rueckfall.personId));
      // Bewusst kein Fehlversuch: Die 409 verrät zwar, dass der Code gültig ist, aber nur jemandem, der ihn ohnehin hat (er gilt in den
      // eigenen Fächern). Raten bleibt gedrosselt, denn ein ungültiger Code läuft weiter über noteFail.
      if (!kind) throw new HttpError(409, NUR_EINZELNE_FAECHER);
      weigereGesperrte(db, kind);
      destroySession(db, c, session);
      run(db, "UPDATE users SET has_logged_in = 1, last_login_at = ? WHERE id = ?", nowIso(), kind);
      const bis = Math.min(now + CODE_SESSION_HOURS * 60 * 60 * 1000, Date.parse(rueckfall.laeuftAb));
      const fachHash = createSession(db, c, kind, { days: (bis - now) / (24 * 60 * 60 * 1000), bis: Date.parse(rueckfall.laeuftAb), secure: session.secure, fixed: true });
      // zum Code vermerkt: Zieht die Lehrkraft ihn zurück, endet auch diese Fach-Sitzung (codeFachSitzungVerworfen)
      kontoPruefung(() => merkeCodeFachSitzung(rk, fachHash, rueckfall.codeId, new Date(bis).toISOString()));
      kontoPruefung(() => vermerkeKontoCodeNutzung(rk, rueckfall.codeId, new Date(now)));
      console.log(`[code] Anmeldung per Code für alle Fächer im Rückfall (nur dieses Fach): Schüler:in ${kind.slice(0, 8)}…`);
      return c.json({ ok: true as const });
    }
    const redeemed = code ? redeemLoginCodeRow(db, secret, code) : null;
    const user = redeemed?.user ?? null;
    if (!redeemed || !user) {
      noteFail(db, ip, now);
      throw new HttpError(400, WRONG);
    }
    weigereGesperrte(db, user.id); // Sperre der Konto-Person (nur mit Konto-Schicht und Zuordnung), vor jeder Änderung der Sitzung
    destroySession(db, c, session);
    run(db, "UPDATE users SET has_logged_in = 1, last_login_at = ? WHERE id = ?", nowIso(), user.id);
    // 12 Stunden; mit Leerlauf-Frist, Haken oder App und einem Dauercode so lange wie eine Konto-Sitzung, nie länger als der Code (Paket 19)
    const codeEnde = ks && redeemed.reusable && codeBleibt(ks, geraet, redeemed.expiresAt) ? Date.parse(redeemed.expiresAt) : undefined;
    const bis = ks && codeEnde !== undefined
      ? Math.min(now + ks.tage * 24 * 60 * 60 * 1000, codeEnde)
      : now + CODE_SESSION_HOURS * 60 * 60 * 1000;
    const fachHash = createSession(db, c, user.id, { days: (bis - now) / (24 * 60 * 60 * 1000), bis: codeEnde, secure: session.secure, fixed: true });
    merkeFachAnmeldung(db, fachHash, geraet);
    // Alter Code je Fach einer Person mit Zuordnung (Paket 15, Nr. 6): zusätzlich eine Konto-Sitzung, damit die Karte gleich in allen Fächern gilt.
    // Beide tragen den Verweis auf den Code: Zieht die Lehrkraft ihn zurück, enden sie (beendeFachCodeSitzungen).
    const person = ks ? kontoPruefung(() => kindPerson(ks, user.id)) : null;
    const verweis = ks ? fachCodeVerweis(ks.fach, redeemed.codeId) : null;
    if (ks) {
      kontoPruefung(() => merkeCodeFachSitzung(ks, fachHash, null, new Date(bis).toISOString(), verweis));
    }
    const kontoCode = { codeId: null, fachCode: verweis, ...(redeemed.reusable ? { bis: redeemed.expiresAt } : {}) };
    const faecher = ks && person && kontoPruefung(() => legeKontoSitzungAn(db, c, person, { secure: session.secure, geraet, fachSitzung: fachHash, code: kontoCode }))
      ? kontoPruefung(() => faecherDerPerson(ks, person, true)).map((f) => f.fach)
      : undefined;
    console.log(`[code] Anmeldung per Code: Schüler:in ${user.id.slice(0, 8)}…`);
    return c.json({ ok: true as const, ...(faecher ? { faecher, hier: true } : {}) });
  });

  return app;
}

/** Logo der Karten für alle Fächer (Startseite des gemeinsamen Containers) */
const MERICI_LOGO = [fileURLToPath(new URL("../../../apps/merici-alle/start/merici-icon.svg", import.meta.url))];
