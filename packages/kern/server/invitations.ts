// Einladungen (alle Apps, nur mit EINLADUNGEN=true in der .env): Der Admin erzeugt in der Verwaltung (Reiter „Einladungen“)
// persönliche Einladungscodes für Lehrkräfte oder Kinder. Damit kommt man z. B. in eine Demo-Instanz, die sonst keine
// Anmeldung hat. Client: kern/src/ui/AdminInvitations.tsx (Verwaltung), kern/src/ui/Login.tsx (Einlösen).
//
// - Code wie ein Dauercode (kern/server/login-codes.ts): 12 Zeichen aus demselben Alphabet, in der Datenbank nur
//   HMAC-SHA256(Server-Geheimnis, „invitation|Code“), gültig bis zu einem Ablaufdatum (höchstens MAX_VALID_DAYS Tage).
// - Ein Code gehört genau einer Person: Das erste Einlösen legt das Konto an (users.origin 'local') und bindet es an den
//   Code. Lehrkraft: fragt einmal nach dem Anzeigenamen. Kind: Name aus der Einladung oder abgefragt, Mitglied nur der
//   gewählten Klasse. Späteres Einlösen meldet wieder in dasselbe Konto an, solange der Code gilt.
// - Lehrkraft: beim ersten Einlösen legt die App (falls sie das kann, InvitedTeacherSeeder, z. B. Mathe:
//   createInvitedTeacherSeeder in apps/merici-mathe/server/demo.ts) eine eigene Beispielklasse mit Beispielkindern an.
//   Apps ohne Umsetzung legen nichts an.
// - Nie Admin-Rechte über einen Code: Konten bekommen keine Rolle; hat ein gebundenes Konto inzwischen Admin-Rechte,
//   gilt der Code dafür nicht mehr (Admins melden sich über ihren eigenen Zugang an). Rollen wie bisher im Reiter „Rollen“.
// - Einlösen nur per POST mit JSON-Körper, gedrosselt gemeinsam mit den Anmeldecodes (nur Fehlversuche zählen).
// - Sitzung fest ohne Verlängerung und nie länger, als der Code gilt: Kind wie beim Anmeldecode (12 Stunden), Lehrkraft
//   SESSION_DAYS. Zurückziehen beendet die Sitzungen des Kontos sofort.
// - Protokoll in auth_audit (ohne Codes): Erzeugen, Zurückziehen, Konto angelegt, Anmeldung.

import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { all, get, newId, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { createSession, destroySession, isAdmin, type AdminOptions, type SessionOptions } from "./sessions.ts";
import { HttpError, readJson } from "./errors.ts";
import { weigereBeiCookieDuplikat } from "./konto/cookie-waechter.ts";
import { geraetAus } from "./konto/leerlauf.ts";
import { entzieheKontoSitzungen, merkeFachAnmeldung, weigereGesperrte } from "./konto/sitzung.ts";
import { clientIp } from "./reports.ts";
import { CODE_SESSION_HOURS, LONG_CODE_LENGTH, MAX_VALID_DAYS, codeHash, formatCode, generateCode, longCodeExpiry, normalizeCode, noteFail, throttled } from "./login-codes.ts";
import { audit, cleanName, hasAdminRole } from "./local-admin.ts";
import { LOCAL_ORIGIN } from "./local-admin-schema.ts";
import type { InvitationCreated, InvitationEntry, InvitationList, InvitationRedeemed, InvitationRole, InvitationStatus } from "../src/shared/invitation-types.ts";

/** höchstens so viele Codes auf einmal */
export const MAX_INVITATIONS_PER_REQUEST = 60;
const PURPOSE = "invitation";

/**
 * Beispielklasse für eine neu eingeladene Lehrkraft (App-Weiche). Läuft in der Transaktion des ersten Einlösens,
 * darf also keine eigene Transaktion öffnen. Apps ohne Beispieldaten geben keinen Seeder an.
 */
export type InvitedTeacherSeeder = (db: Db, teacher: { id: string; name: string }) => { classId: string } | void;

interface InvitationRow {
  id: string;
  role: InvitationRole;
  label: string;
  class_id: string | null;
  name: string | null;
  user_id: string | null;
  created_at: string;
  expires_at: string;
  redeemed_at: string | null;
  last_used_at: string | null;
  revoked_at: string | null;
}

const hashOf = (secret: string, code: string) => codeHash(secret, code, PURPOSE);

// ---------------------------------------------------------------------------
// Erzeugen, Liste, Zurückziehen

function statusOf(row: InvitationRow, now: number): InvitationStatus {
  if (row.revoked_at) return "zurueckgezogen";
  if (Date.parse(row.expires_at) <= now) return "abgelaufen";
  return row.redeemed_at ? "eingeloest" : "offen";
}

export function listInvitations(db: Db, now = new Date()): InvitationList {
  const rows = all<InvitationRow & { class_name: string | null; user_name: string | null }>(
    db,
    `SELECT i.*, c.name AS class_name, u.name AS user_name FROM invitations i
     LEFT JOIN classes c ON c.id = i.class_id LEFT JOIN users u ON u.id = i.user_id
     ORDER BY i.created_at DESC, i.label, i.name`,
  );
  const invitations: InvitationEntry[] = rows.map((row) => ({
    id: row.id, role: row.role, label: row.label, classId: row.class_id, className: row.class_name, presetName: row.name,
    userName: row.user_name, status: statusOf(row, now.getTime()), redeemed: row.redeemed_at !== null,
    createdAt: row.created_at, expiresAt: row.expires_at, redeemedAt: row.redeemed_at, lastUsedAt: row.last_used_at,
  }));
  const classes = all<{ id: string; name: string }>(db, "SELECT id, name FROM classes").sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true }));
  return { invitations, classes, maxDays: MAX_VALID_DAYS };
}

export interface NewInvitations {
  role: unknown;
  label: unknown;
  /** Ablaufdatum „JJJJ-MM-TT“ */
  until: unknown;
  /** nur Kind */
  classId?: unknown;
  /** nur Kind: je Name ein Code (leer = ohne Namen, dann zählt count) */
  names?: unknown;
  count?: unknown;
}

export function createInvitations(db: Db, secret: string, adminId: string, input: NewInvitations, now = new Date()): InvitationCreated {
  const role = input.role;
  if (role !== "teacher" && role !== "student") throw new HttpError(400, "Bitte Lehrkraft oder Kind wählen.");
  const label = cleanName(input.label, "eine Bezeichnung", 120, true);
  const expiresAt = longCodeExpiry(input.until, now).toISOString();
  let classId: string | null = null;
  let className: string | null = null;
  let names: (string | null)[] = [];
  if (role === "student") {
    if (typeof input.classId !== "string") throw new HttpError(400, "Bitte eine Klasse wählen.");
    const cls = get<{ id: string; name: string }>(db, "SELECT id, name FROM classes WHERE id = ?", input.classId);
    if (!cls) throw new HttpError(400, "Diese Klasse gibt es nicht.");
    classId = cls.id;
    className = cls.name;
    if (input.names !== undefined) {
      if (!Array.isArray(input.names)) throw new HttpError(400, "names muss eine Liste sein.");
      names = input.names.map((name) => cleanName(name, "einen Namen", 80, false)).filter(Boolean);
    }
  }
  if (!names.length) {
    const count = input.count === undefined ? 1 : Number(input.count);
    if (!Number.isInteger(count) || count < 1) throw new HttpError(400, "Bitte eine Anzahl ab 1 angeben.");
    names = Array.from({ length: count }, () => null);
  }
  if (names.length > MAX_INVITATIONS_PER_REQUEST) throw new HttpError(400, `Höchstens ${MAX_INVITATIONS_PER_REQUEST} Codes auf einmal.`);
  const created = now.toISOString();
  const codes = transaction(db, () => names.map((name) => {
    for (;;) {
      const code = generateCode(LONG_CODE_LENGTH);
      const hash = hashOf(secret, code);
      if (get(db, "SELECT 1 FROM invitations WHERE code_hash = ?", hash)) continue; // äußerst selten
      const id = newId();
      run(
        db,
        "INSERT INTO invitations (id, code_hash, role, label, class_id, name, created_by, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        id, hash, role, label, classId, name, adminId, created, expiresAt,
      );
      return { id, code: formatCode(code), name };
    }
  }));
  audit(db, adminId, "invitation-created", `${codes.length} ${role === "teacher" ? "Lehrkraft" : "Kind"}, ${label}${className ? `, Klasse ${className}` : ""}`);
  return { role, label, className, expiresAt, codes };
}

/** Einladungen zurückziehen (offene und eingelöste); beendet die Sitzungen der gebundenen Konten. Zahl der zurückgezogenen */
export function revokeInvitations(db: Db, adminId: string | null, ids: readonly string[]): number {
  const now = nowIso();
  return transaction(db, () => {
    let count = 0;
    for (const id of new Set(ids)) {
      const row = get<{ user_id: string | null }>(db, "SELECT user_id FROM invitations WHERE id = ? AND revoked_at IS NULL", id);
      if (!row) continue;
      run(db, "UPDATE invitations SET revoked_at = ? WHERE id = ?", now, id);
      if (row.user_id) {
        run(db, "DELETE FROM sessions WHERE user_id = ?", row.user_id);
        entzieheKontoSitzungen(db, row.user_id); // Konto-Sitzungen der Person (ohne Konto-Schicht oder Zuordnung ohne Wirkung)
      }
      count++;
    }
    if (count) audit(db, adminId, "invitation-revoked", `${count} Einladung(en)`);
    return count;
  });
}

// ---------------------------------------------------------------------------
// Einlösen

export type RedeemResult =
  | { kind: "ok"; user: UserRow; created: boolean; expiresAt: string }
  | { kind: "needName"; role: InvitationRole };

/**
 * Code einlösen: Konto (beim ersten Mal neu angelegt), „Name fehlt“ oder null (unbekannt, abgelaufen, zurückgezogen,
 * Konto gelöscht, Kind nicht mehr in der Klasse, Konto inzwischen Admin). Ein ungültiger Name wirft HttpError 400.
 */
export function redeemInvitation(
  db: Db, secret: string, code: string, nameInput: unknown, admin: AdminOptions, seed?: InvitedTeacherSeeder, now = new Date(),
): RedeemResult | null {
  const hash = hashOf(secret, code);
  return transaction(db, () => {
    const row = get<InvitationRow>(db, "SELECT * FROM invitations WHERE code_hash = ?", hash);
    if (!row || row.revoked_at || Date.parse(row.expires_at) <= now.getTime()) return null;
    const at = now.toISOString();

    if (row.user_id) {
      const user = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", row.user_id);
      if (!user || user.role !== row.role) return null;
      if (row.role === "student" && !get(db, "SELECT 1 FROM memberships WHERE class_id = ? AND user_id = ? AND role = 'student'", row.class_id, user.id)) return null;
      if (isAdmin(user, admin) || hasAdminRole(db, user.id)) return null;
      run(db, "UPDATE invitations SET last_used_at = ? WHERE id = ?", at, row.id);
      return { kind: "ok", user, created: false, expiresAt: row.expires_at };
    }
    // eingelöst, aber das Konto gibt es nicht mehr
    if (row.redeemed_at) return null;

    const given = row.name ?? cleanName(nameInput, row.role === "teacher" ? "deinen Namen" : "deinen Vornamen", 80, false);
    if (!given) return { kind: "needName", role: row.role };
    const userId = newId();
    run(db, "INSERT INTO users (id, name, role, origin, has_logged_in, created_at) VALUES (?, ?, ?, ?, 0, ?)", userId, given, row.role, LOCAL_ORIGIN, at);
    if (row.role === "student") {
      run(db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', ?)", row.class_id, userId, at);
    }
    const claimed = db.prepare("UPDATE invitations SET user_id = ?, redeemed_at = ?, last_used_at = ? WHERE id = ? AND user_id IS NULL AND redeemed_at IS NULL").run(userId, at, at, row.id);
    if (Number(claimed.changes) !== 1) throw new HttpError(409, "Dieser Code wurde gerade schon eingelöst.");
    if (row.role === "teacher" && seed) seed(db, { id: userId, name: given });
    audit(db, userId, "invitation-account-created", `${row.role === "teacher" ? "Lehrkraft" : "Kind"}, ${row.label}`);
    const user = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", userId)!;
    return { kind: "ok", user, created: true, expiresAt: row.expires_at };
  });
}

// ---------------------------------------------------------------------------
// Routen

const WRONG = "Der Einladungscode passt nicht. Prüf ihn nochmal oder frag nach einem neuen.";
const SLOW = "Zu viele falsche Versuche. Bitte warte ein paar Minuten.";

export interface InvitationRouteConfig extends AdminOptions {
  sessionDays: number;
  trustProxyHops: number;
}

/**
 * /api/invitations (Admins) und POST /api/invitation (Einlösen, ohne Anmeldung). Nur einhängen, wenn EINLADUNGEN=true
 * (config.invitations), in apps/<app>/server/app.ts vor apiRoutes:
 *   if (config.invitations) app.route("/api", invitationRoutes({ db, secret, session, config, seedTeacher }));
 */
export function invitationRoutes({ db, secret, session, config, seedTeacher }: {
  db: Db; secret: string; session: SessionOptions; config: InvitationRouteConfig; seedTeacher?: InvitedTeacherSeeder;
}) {
  const app = new Hono<AppEnv>();

  const requireAdmin = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (!isAdmin(user, config)) throw new HttpError(403, "Das dürfen nur Admins.");
    return user;
  };

  app.get("/invitations", (c) => {
    requireAdmin(c);
    return c.json(listInvitations(db));
  });

  app.post("/invitations", async (c) => {
    const user = requireAdmin(c);
    const body = await readJson(c);
    const result = createInvitations(db, secret, user.id, { role: body.role, label: body.label, until: body.until, classId: body.classId, names: body.names, count: body.count });
    console.log(`[einladung] ${result.codes.length} Einladung(en) erzeugt von Admin ${user.id.slice(0, 8)}…`);
    return c.json(result, 201);
  });

  app.post("/invitations/revoke", async (c) => {
    const user = requireAdmin(c);
    const body = await readJson(c);
    const ids = body.ids;
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) throw new HttpError(400, "ids muss eine Liste sein.");
    return c.json({ revoked: revokeInvitations(db, user.id, ids as string[]) });
  });

  app.post("/invitation", async (c) => {
    weigereBeiCookieDuplikat(c); // vor dem Verbrauchen des Codes
    const ip = clientIp(c, config.trustProxyHops);
    const now = Date.now();
    if (throttled(db, ip, now)) throw new HttpError(429, SLOW);
    const body = await readJson(c);
    const code = normalizeCode(body.code);
    const result = code && code.length === LONG_CODE_LENGTH ? redeemInvitation(db, secret, code, body.name, config, seedTeacher) : null;
    if (!result) {
      noteFail(db, ip, now);
      throw new HttpError(400, WRONG);
    }
    if (result.kind === "needName") return c.json({ needName: true, role: result.role } satisfies InvitationRedeemed);
    const { user } = result;
    weigereGesperrte(db, user.id); // Einladungspersonen haben keine Konto-Zuordnung (dann ohne Wirkung); vor jeder Änderung der Sitzung
    destroySession(db, c, session);
    run(db, "UPDATE users SET has_logged_in = 1, last_login_at = ? WHERE id = ?", nowIso(), user.id);
    // fest, nie länger als der Code gilt
    const left = (Date.parse(result.expiresAt) - Date.now()) / 86_400_000;
    const days = Math.min(user.role === "teacher" ? config.sessionDays : CODE_SESSION_HOURS / 24, left);
    merkeFachAnmeldung(db, createSession(db, c, user.id, { days, secure: session.secure, fixed: true }), geraetAus(body.geraet));
    audit(db, user.id, "invitation-login");
    console.log(`[einladung] Anmeldung per Einladung: ${user.role === "teacher" ? "Lehrkraft" : "Schüler:in"} ${user.id.slice(0, 8)}…${result.created ? " (neues Konto)" : ""}`);
    return c.json({ ok: true, created: result.created } satisfies InvitationRedeemed);
  });

  return app;
}
