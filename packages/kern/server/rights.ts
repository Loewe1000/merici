// Rechte je Lehrkraft (Tabelle teacher_rights): der Admin gibt einzelnen Lehrkräften ein Recht, ohne sie zum
// Admin zu machen. Erstes Recht: „review“ = Aufgaben prüfen (Reiter „Prüfung“ in der Verwaltung, server/reviews.ts).
// Welche Rechte es in der App gibt, steht im Profil der App (server/profil.app.ts, teacherRights).
// Admins (ADMIN_ACCOUNTS, Rolle „admin“ in user_roles) haben jedes Recht implizit und stehen nicht in der Tabelle. Entzug löscht nur die Zeile.

import { Hono, type Context } from "hono";
import type { RightEntry, RoleKey, RoleOverviewEntry, TeacherRight } from "@app/src/shared/api-types.ts";
import type { AppEnv } from "@app/server/api.ts";
import type { Config } from "@app/server/config.ts";
import { all, get, nowIso, run, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError } from "./errors.ts";
import { grantMcpRole, MCP_ROLE, revokeMcpRole } from "./mcp/access.ts";
import { ADMIN_ROLE_SQL, isAdmin } from "./sessions.ts";
import { SSO_ADMIN_SQL } from "./sso-admins.ts";
import { serverProfil } from "./profil.ts";
import { registerRollen, type RollenQuelle, type RollenZeile } from "./rollen-register.ts";
import { ADMIN_ROLE } from "./local-admin-schema.ts";

export const TEACHER_RIGHTS: readonly TeacherRight[] = serverProfil.teacherRights;
export const isTeacherRight = (value: unknown): value is TeacherRight => TEACHER_RIGHTS.includes(value as TeacherRight);

/** hat die Lehrkraft das Recht ausdrücklich bekommen? (Admins: siehe hasRight) */
export function hasGrantedRight(db: Db, userId: string, right: TeacherRight): boolean {
  return Boolean(get(db, "SELECT 1 FROM teacher_rights WHERE user_id = ? AND right_key = ?", userId, right));
}

/** Lehrkraft mit Recht – Admins haben es immer */
export function hasRight(db: Db, config: Config, user: UserRow | null | undefined, right: TeacherRight): boolean {
  if (!user || user.role !== "teacher") return false;
  return isAdmin(user, config) || hasGrantedRight(db, user.id, right);
}

/** grantedBy null: vergeben ohne Fach-Person (Plattform-Admin über die Verwaltung, Paket 17.2) */
export function grantRight(db: Db, target: UserRow, right: TeacherRight, grantedBy: Pick<UserRow, "id"> | null) {
  if (target.role !== "teacher") throw new HttpError(400, "Rechte gibt es nur für Lehrkräfte.");
  run(db, "INSERT INTO teacher_rights (user_id, right_key, granted_by, granted_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, right_key) DO NOTHING", target.id, right, grantedBy?.id ?? null, nowIso());
}

export function revokeRight(db: Db, userId: string, right: TeacherRight) {
  run(db, "DELETE FROM teacher_rights WHERE user_id = ? AND right_key = ?", userId, right);
}

/** alle Lehrkräfte mit Stand eines Rechts (Admins als implizit), ausdrücklich Berechtigte zuerst */
export function listRightEntries(db: Db, config: Config, right: TeacherRight): RightEntry[] {
  return all<{ id: string; name: string; account: string | null; origin: UserRow["origin"]; admin_role: number; sso_admin: number; granted_at: string | null; by_name: string | null }>(
    db,
    `SELECT u.id, u.name, u.account, u.origin, ${ADMIN_ROLE_SQL} AS admin_role, ${SSO_ADMIN_SQL} AS sso_admin, r.granted_at, g.name AS by_name
     FROM users u LEFT JOIN teacher_rights r ON r.user_id = u.id AND r.right_key = ?
     LEFT JOIN users g ON g.id = r.granted_by
     WHERE u.role = 'teacher'
     ORDER BY r.granted_at IS NULL, u.name COLLATE NOCASE`,
    right,
  ).map((row) => ({
    teacherId: row.id,
    name: row.name,
    right,
    granted: row.granted_at !== null,
    grantedAt: row.granted_at,
    grantedByName: row.by_name,
    implicit: isAdmin({ id: row.id, role: "teacher", account: row.account, origin: row.origin, admin_role: row.admin_role, sso_admin: row.sso_admin } as UserRow, config),
  }));
}

/** Rollenübersicht: alle Lehrkräfte mit ihren Rechten (teacher_rights) und der Rolle „MCP“ (user_roles) */
export function listRoleOverview(db: Db, config: Config): RoleOverviewEntry[] {
  const rights = new Map<string, TeacherRight[]>();
  for (const row of all<{ user_id: string; right_key: string }>(db, "SELECT user_id, right_key FROM teacher_rights")) {
    if (!isTeacherRight(row.right_key)) continue;
    rights.set(row.user_id, [...(rights.get(row.user_id) ?? []), row.right_key]);
  }
  const mcp = new Set(all<{ user_id: string }>(db, "SELECT user_id FROM user_roles WHERE role = ?", MCP_ROLE).map((row) => row.user_id));
  return all<{ id: string; name: string; account: string | null; origin: UserRow["origin"]; admin_role: number; sso_admin: number }>(
    db, `SELECT u.id, u.name, u.account, u.origin, ${ADMIN_ROLE_SQL} AS admin_role, ${SSO_ADMIN_SQL} AS sso_admin FROM users u WHERE u.role = 'teacher' ORDER BY u.name COLLATE NOCASE`,
  ).map((row) => ({
    teacherId: row.id,
    name: row.name,
    account: row.account,
    admin: isAdmin({ id: row.id, role: "teacher", account: row.account, origin: row.origin, admin_role: row.admin_role, sso_admin: row.sso_admin } as UserRow, config),
    roles: TEACHER_RIGHTS.filter((right) => rights.get(row.id)?.includes(right)),
    mcp: mcp.has(row.id),
  }));
}

export const isRoleKey = (value: unknown): value is Exclude<RoleKey, "admin"> => value === "mcp" || isTeacherRight(value);

/** Eine Rolle vergeben oder entziehen – gleiche Nebenwirkungen wie die einzelnen Stellen (MCP-Entzug widerruft alle Schlüssel) */
export function setRole(db: Db, target: UserRow, role: Exclude<RoleKey, "admin">, granted: boolean, by: Pick<UserRow, "id"> | null) {
  if (role === "mcp") { if (granted) grantMcpRole(db, target, by); else revokeMcpRole(db, target.id); return; }
  if (granted) grantRight(db, target, role, by); else revokeRight(db, target.id, role);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Interner Weg der fachunabhängigen Verwaltung (Paket 17.2): nur hier ist auch „admin“ setzbar (user_roles 'admin', wie das lokale Admin-Konto).
// Die Fach-Route /api/admin/roles und das MCP-Werkzeug rolle_setzen bleiben ohne „admin“ (isRoleKey, setRole unverändert).

export type InterneRolle = RoleKey;
export const isRoleKeyIntern = (value: unknown): value is InterneRolle => value === ADMIN_ROLE || isRoleKey(value);

/** Fach-Admin über user_roles 'admin' vergeben oder entziehen; wirkt beim nächsten Laden der Sitzung (ADMIN_ROLE_SQL), ohne Neustart */
export function setRoleIntern(db: Db, target: UserRow, role: InterneRolle, granted: boolean, byId: string | null) {
  if (target.role !== "teacher") throw new HttpError(400, "Rollen gibt es nur für Lehrkräfte.");
  if (role !== ADMIN_ROLE) { setRole(db, target, role, granted, byId ? { id: byId } : null); return; }
  if (granted) run(db, "INSERT INTO user_roles (user_id, role, granted_by, granted_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, role) DO NOTHING", target.id, ADMIN_ROLE, byId, nowIso());
  else run(db, "DELETE FROM user_roles WHERE user_id = ? AND role = ?", target.id, ADMIN_ROLE);
}

/**
 * Rollen aller Lehrkräfte ohne Namen (Grundlage der Verwaltung): aus listRoleOverview, dazu die Quelle des Admin-Rechts. „betrieb“ heißt
 * Admin auch ohne die Zeile in user_roles (ADMIN_ACCOUNTS, Admin-Gruppe eines Anmeldeanbieters, Demo-Lehrkraft) und ist nicht entziehbar.
 */
export function rollenZeilen(db: Db, config: Config): RollenZeile[] {
  const zeilen = listRoleOverview(db, config);
  const ohneZeile = new Map(all<{ id: string; account: string | null; origin: UserRow["origin"]; admin_role: number; sso_admin: number }>(
    db, `SELECT u.id, u.account, u.origin, ${ADMIN_ROLE_SQL} AS admin_role, ${SSO_ADMIN_SQL} AS sso_admin FROM users u WHERE u.role = 'teacher'`,
  ).map((row) => [row.id, row]));
  return zeilen.map((e) => {
    const row = ohneZeile.get(e.teacherId);
    const betrieb = !!row && isAdmin({ id: row.id, role: "teacher", account: row.account, origin: row.origin, admin_role: 0, sso_admin: row.sso_admin } as UserRow, config);
    return { userId: e.teacherId, admin: e.admin, adminQuelle: !e.admin ? null : betrieb ? "betrieb" : "datenbank", rechte: [...e.roles], mcp: e.mcp };
  });
}

/** Die Rollen dieses Fachs als Quelle für den Einhängepunkt (Katalog aus serverProfil.teacherRights, Übersicht aus listRoleOverview, Setzen über setRole) */
export function rollenQuelle(db: Db, config: Config): RollenQuelle {
  return {
    katalog: () => TEACHER_RIGHTS,
    uebersicht: () => rollenZeilen(db, config),
    setzen: (userId, rolle, vergeben, durch) => {
      if (!isRoleKeyIntern(rolle)) throw new HttpError(400, "Diese Rolle gibt es nicht.");
      const target = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", userId);
      if (!target || target.role !== "teacher") throw new HttpError(404, "Diese Lehrkraft gibt es nicht.");
      setRoleIntern(db, target, rolle, vergeben, durch);
    },
  };
}

/** Trägt die Rollen dieses Fachs in den Einhängepunkt ein (kern/server/rollen-register.ts); jedes Fach ruft das beim Start auf */
export function registriereRollen(db: Db, config: Config): void {
  registerRollen(rollenQuelle(db, config));
}

/** /api/admin/roles – nur Admins (403 für alle anderen): Rollenübersicht und Schalter */
export function rolesAdminRoutes({ db, config }: { db: Db; config: Config }) {
  const app = new Hono<AppEnv>();
  const requireAdmin = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (!isAdmin(user, config)) throw new HttpError(403, "Rollen vergeben dürfen nur Admins.");
    return user;
  };
  app.get("/", (c) => { requireAdmin(c); return c.json(listRoleOverview(db, config)); });
  app.put("/:teacherId", async (c) => {
    const admin = requireAdmin(c);
    let body: unknown;
    try { body = await c.req.json(); } catch { throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON."); }
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON-Objekt.");
    const { role, granted } = body as Record<string, unknown>;
    if (role === "admin") throw new HttpError(400, "Admins stehen in ADMIN_ACCOUNTS oder sind lokale Admin-Konten und lassen sich hier nicht ändern.");
    if (!isRoleKey(role)) throw new HttpError(400, `Diese Rolle gibt es nicht (möglich: ${[...TEACHER_RIGHTS, "mcp"].join(", ")}).`);
    if (typeof granted !== "boolean") throw new HttpError(400, "granted muss true oder false sein.");
    const target = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", c.req.param("teacherId"));
    if (!target || target.role !== "teacher") throw new HttpError(404, "Diese Lehrkraft gibt es nicht.");
    setRole(db, target, role, granted, admin);
    return c.json(listRoleOverview(db, config));
  });
  return app;
}

/** /api/admin/rights – nur Admins (403 für alle anderen) */
export function rightsAdminRoutes({ db, config }: { db: Db; config: Config }) {
  const app = new Hono<AppEnv>();
  const requireAdmin = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (!isAdmin(user, config)) throw new HttpError(403, "Rechte vergeben dürfen nur Admins.");
    return user;
  };
  const rightOf = (raw: unknown): TeacherRight => {
    if (!isTeacherRight(raw)) throw new HttpError(400, `Dieses Recht gibt es nicht (möglich: ${TEACHER_RIGHTS.join(", ")}).`);
    return raw;
  };

  app.get("/", (c) => { requireAdmin(c); return c.json(listRightEntries(db, config, rightOf(c.req.query("right") ?? "review"))); });

  app.put("/:teacherId", async (c) => {
    const admin = requireAdmin(c);
    let body: unknown;
    try { body = await c.req.json(); } catch { throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON."); }
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON-Objekt.");
    const { right: rawRight, granted } = body as Record<string, unknown>;
    const right = rightOf(rawRight);
    if (typeof granted !== "boolean") throw new HttpError(400, "granted muss true oder false sein.");
    const target = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", c.req.param("teacherId"));
    if (!target || target.role !== "teacher") throw new HttpError(404, "Diese Lehrkraft gibt es nicht.");
    if (granted) grantRight(db, target, right, admin); else revokeRight(db, target.id, right);
    return c.json(listRightEntries(db, config, right));
  });

  return app;
}
