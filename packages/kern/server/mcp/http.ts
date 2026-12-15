// /mcp: MCP über Streamable HTTP (zustandslos, JSON-Antworten) für Claude Code u. a. Je Anfrage: Schlüssel prüfen,
// Ratenbegrenzung je Schlüssel, frischen MCP-Server mit den Rechten der Lehrkraft bauen und die Anfrage beantworten.
// Dazu die JSON-Routen der Oberfläche: eigene Schlüssel (Lehrkräfte mit Rolle „MCP“) und die Rollenvergabe (Admin).

import { Hono, type Context } from "hono";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { McpRoleEntry, McpTokenCreated, McpTokenList } from "@app/src/shared/api-types.ts";
import type { AppEnv } from "@app/server/api.ts";
import { all, get, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError, readJson } from "../errors.ts";
import { getCookie } from "hono/cookie";
import { isAdmin, SESSION_COOKIE } from "../sessions.ts";
import { FRISCH_HINWEIS, fachSitzungAngelegt, frischAngemeldet, mcpAblaufAktiv } from "../konto/mcp-ablauf.ts";
import type { Config } from "@app/server/config.ts";
import { authenticate, authenticateIntern, createToken, grantMcpRole, hasMcpRole, listTokens, MCP_ROLE, RateLimiter, revokeMcpRole, revokeToken } from "./access.ts";
import { buildMcpServer, type McpDeps } from "@app/server/mcp/tools.ts";
import { herkunftsPruefer } from "../sicherheit.ts";
import { BELEG_KOPF, INTERN_KOPF, TEST_AUSFALL_ANTWORT, testAusfall } from "../kennzahlen/intern.ts";
import { kontoFach } from "../konto/db.ts";
import { profil } from "../../src/shared/profil.ts";

const jsonRpcError = (message: string) => ({ jsonrpc: "2.0", error: { code: -32001, message }, id: null });

export function mcpHandler(deps: McpDeps) {
  const app = new Hono();
  const limiter = new RateLimiter();
  const herkunftOk = herkunftsPruefer(deps.config.publicUrl, { streng: true });

  app.all("/", async (c) => {
    if (!deps.config.mcpEnabled) return c.json(jsonRpcError("MCP ist auf diesem Server ausgeschaltet (MCP_ENABLED)."), 404);
    // zustandslos: kein SSE-Kanal (GET) und keine Sitzungen (DELETE) – nur POST
    if (c.req.method !== "POST") {
      c.header("Allow", "POST");
      return c.json(jsonRpcError("Nur POST (zustandsloser MCP-Server ohne SSE-Kanal)."), 405);
    }
    // Aus dem Browser nur von der eigenen Seite (Schutz gegen DNS-Rebinding); Claude Code schickt keinen Origin
    // (Origin, bei fehlendem Origin Sec-Fetch-Site und Referer; Claude Code und andere Nicht-Browser schicken nichts davon)
    if (!herkunftOk((name) => c.req.header(name))) return c.json(jsonRpcError("Anfrage von einer fremden Seite abgelehnt."), 403);
    let auth: ReturnType<typeof authenticate>;
    try {
      // Aufruf des gemeinsamen MCP-Servers (mcp/gesamt.ts, Paket 17.6): nur mit x-konto-intern und Beleg, sonst gilt der Schlüssel des Fachs
      const intern = authenticateIntern(deps.db, { intern: c.req.header(INTERN_KOPF), beleg: c.req.header(BELEG_KOPF) });
      if (intern.art === "ungueltig") return c.json(jsonRpcError("Nicht gefunden."), 404);
      if (intern.art === "verboten") return c.json(jsonRpcError("In diesem Fach fehlt die Rolle „MCP“."), 403);
      if (intern.art === "ok" && await testAusfall(kontoFach(deps.db) ?? "")) return c.json(jsonRpcError(TEST_AUSFALL_ANTWORT.error), 503);
      auth = intern.art === "ok" ? intern.auth : authenticate(deps.db, c.req.header("authorization"));
    } catch (error) {
      // Prüfung der Sperre gescheitert (fail-closed, 503): als JSON-RPC-Fehler antworten, nie ungeprüft durchlassen
      if (error instanceof HttpError) return c.json(jsonRpcError(error.message), error.status);
      throw error;
    }
    if (!auth) {
      c.header("WWW-Authenticate", `Bearer realm="${profil.slug}"`);
      return c.json(jsonRpcError("Schlüssel fehlt, ist ungültig oder widerrufen (oder die Rolle „MCP“ wurde entzogen)."), 401);
    }
    if (!limiter.take(auth.tokenId)) {
      c.header("Retry-After", "60");
      return c.json(jsonRpcError("Zu viele Anfragen mit diesem Schlüssel. Bitte eine Minute warten."), 429);
    }
    const server = buildMcpServer(deps, auth);
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await server.connect(transport);
    try {
      return await transport.handleRequest(c.req.raw);
    } finally {
      void server.close();
    }
  });
  return app;
}

// ---------------------------------------------------------------------------
// Oberfläche: Schlüssel und Rollen

function requireTeacher(c: Context<AppEnv>): UserRow {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
  return user;
}

/** Befehl für Claude Code (Schlüssel im Header, Name „<slug aus profil.app.ts>“) */
export const claudeCommand = (url: string, token: string) => `claude mcp add --transport http ${profil.slug} ${url} --header "Authorization: Bearer ${token}"`;

export function mcpAccessRoutes({ db, config }: { db: Db; config: Config }) {
  const app = new Hono<AppEnv>();
  const url = `${config.publicUrl}/mcp`;
  /** Schlüssel nur mit Rolle; ohne Rolle gibt es den Bereich nicht (404) */
  const requireRole = (c: Context<AppEnv>) => {
    const user = requireTeacher(c);
    if (!hasMcpRole(db, user.id)) throw new HttpError(404, "Den MCP-Zugang gibt es für dich nicht. Der Admin kann dir die Rolle „MCP“ geben.");
    return user;
  };

  app.get("/tokens", (c) => {
    const user = requireRole(c);
    const body: McpTokenList = { tokens: listTokens(db, user.id), url, enabled: config.mcpEnabled };
    return c.json(body);
  });

  app.post("/tokens", async (c) => {
    const user = requireRole(c);
    // Neuer Schlüssel nur nach frischer Anmeldung (KONTO_MCP_ABLAUF=an, Plan 2.3): eine ältere Sitzung genügt nicht
    if (mcpAblaufAktiv() && !frischAngemeldet(fachSitzungAngelegt(db, getCookie(c, SESSION_COOKIE)))) throw new HttpError(403, FRISCH_HINWEIS);
    const body = await readJson(c);
    const { token, info } = createToken(db, user, body.label, body.scopes);
    const created: McpTokenCreated = { token, info, command: claudeCommand(url, token) };
    return c.json(created, 201);
  });

  app.delete("/tokens/:id", (c) => {
    const user = requireRole(c);
    revokeToken(db, user.id, c.req.param("id"));
    return c.json({ ok: true as const });
  });

  return app;
}

export function mcpAdminRoutes({ db, config }: { db: Db; config: Config }) {
  const app = new Hono<AppEnv>();
  /** Nur Admins; für alle anderen gibt es die Liste nicht (404) */
  const requireAdmin = (c: Context<AppEnv>) => {
    const user = requireTeacher(c);
    if (!isAdmin(user, config)) throw new HttpError(404, "Nicht gefunden.");
    return user;
  };

  const entries = (): McpRoleEntry[] => all<{ id: string; name: string; granted_at: string | null; tokens: number; last_used: string | null }>(
    db,
    `SELECT u.id, u.name, r.granted_at,
       (SELECT COUNT(*) FROM mcp_tokens t WHERE t.user_id = u.id AND t.revoked_at IS NULL) AS tokens,
       (SELECT MAX(t.last_used_at) FROM mcp_tokens t WHERE t.user_id = u.id AND t.revoked_at IS NULL) AS last_used
     FROM users u LEFT JOIN user_roles r ON r.user_id = u.id AND r.role = ?
     WHERE u.role = 'teacher'
     ORDER BY r.granted_at IS NULL, u.name COLLATE NOCASE`,
    MCP_ROLE,
  ).map((row) => ({
    teacherId: row.id, name: row.name, hasRole: row.granted_at !== null, grantedAt: row.granted_at, tokenCount: row.granted_at ? Number(row.tokens) : 0, lastUsedAt: row.granted_at ? row.last_used : null,
  }));

  app.get("/mcp-roles", (c) => {
    requireAdmin(c);
    return c.json(entries());
  });

  app.put("/mcp-roles/:teacherId", async (c) => {
    const admin = requireAdmin(c);
    const body = await readJson(c);
    if (typeof body.hasRole !== "boolean") throw new HttpError(400, "hasRole muss true oder false sein.");
    const target = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", c.req.param("teacherId"));
    if (!target || target.role !== "teacher") throw new HttpError(404, "Diese Lehrkraft gibt es nicht.");
    if (body.hasRole) grantMcpRole(db, target, admin);
    else revokeMcpRole(db, target.id);
    return c.json(entries());
  });

  return app;
}
