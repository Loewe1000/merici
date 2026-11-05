// Rollen je Lehrkraft: Admins stehen in ADMIN_ACCOUNTS; die Rolle „MCP“ (Tabelle user_roles, server/mcp/access.ts) vergibt der Admin
// einzelnen Lehrkräften, damit sie MCP-Schlüssel anlegen dürfen.

import { Hono, type Context } from "hono";
import type { RoleKey, RoleOverviewEntry } from "../src/shared/api-types.ts";
import type { AppEnv } from "./api.ts";
import type { Config } from "./config.ts";
import { all, get, type Db, type UserRow } from "./db.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { grantMcpRole, MCP_ROLE, revokeMcpRole } from "@schule/kern/server/mcp/access.ts";
import { isAdmin } from "./sessions.ts";

/** Rollenübersicht: alle Lehrkräfte mit der Rolle „MCP“ (user_roles) */
export function listRoleOverview(db: Db, config: Config): RoleOverviewEntry[] {
  const mcp = new Set(all<{ user_id: string }>(db, "SELECT user_id FROM user_roles WHERE role = ?", MCP_ROLE).map((row) => row.user_id));
  return all<{ id: string; name: string; account: string | null; origin: UserRow["origin"] }>(
    db, "SELECT id, name, account, origin FROM users WHERE role = 'teacher' ORDER BY name COLLATE NOCASE",
  ).map((row) => ({
    teacherId: row.id,
    name: row.name,
    account: row.account,
    admin: isAdmin({ id: row.id, role: "teacher", account: row.account, origin: row.origin } as UserRow, config),
    mcp: mcp.has(row.id),
  }));
}

export const isRoleKey = (value: unknown): value is Exclude<RoleKey, "admin"> => value === "mcp";

/** Eine Rolle vergeben oder entziehen (MCP-Entzug widerruft alle Schlüssel) */
export function setRole(db: Db, target: UserRow, _role: Exclude<RoleKey, "admin">, granted: boolean, by: UserRow) {
  if (granted) grantMcpRole(db, target, by); else revokeMcpRole(db, target.id);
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
    if (role === "admin") throw new HttpError(400, "Admins stehen in ADMIN_ACCOUNTS und lassen sich hier nicht ändern.");
    if (!isRoleKey(role)) throw new HttpError(400, `Diese Rolle gibt es nicht (möglich: mcp).`);
    if (typeof granted !== "boolean") throw new HttpError(400, "granted muss true oder false sein.");
    const target = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", c.req.param("teacherId"));
    if (!target || target.role !== "teacher") throw new HttpError(404, "Diese Lehrkraft gibt es nicht.");
    setRole(db, target, role, granted, admin);
    return c.json(listRoleOverview(db, config));
  });
  return app;
}
