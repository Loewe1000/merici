// Textkorrekturen für eingebaute Übungen (Regeln „ersetze X durch Y“, src/content/textfix.ts): anlegen, ändern, löschen
// dürfen Moderation und Admin. Die Regeln reisen mit dem öffentlichen Werkstatt-Paket (/api/workshop/published) zu allen
// Geräten und gelten auf dem Server sofort (setTextFixes) – ohne Neustart, ohne Neubau, Aufgaben-Schlüssel bleiben gleich.

import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import type { Config } from "@app/server/config.ts";
import { all, get, nowIso, run, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { hasRight } from "@schule/kern/server/rights.ts";
import type { TextFixInfo } from "@app/src/shared/api-types.ts";

const loadContent = () => import("@app/src/content/index.ts");

export const MAX_FIND = 500;
export const MAX_REPLACE = 1000;
export const MAX_FIXES_PER_BLOCK = 100;

interface FixRow { id: number; block_id: string; level: number | null; find: string; replace: string; created_by: string | null; created_at: string; updated_by: string | null; updated_at: string }

/** Darf die Person Texte eingebauter Übungen korrigieren? (Moderation; Admins haben alle Rechte) */
export const canFixTexts = (db: Db, config: Config, user: UserRow | null | undefined): boolean => hasRight(db, config, user, "moderator");

function requireFixer(db: Db, config: Config, user: UserRow | null | undefined): UserRow {
  if (!user) throw new HttpError(401, "Bitte melde dich an.");
  if (!canFixTexts(db, config, user)) throw new HttpError(403, "Texte eingebauter Übungen korrigieren darf nur die Aufgaben-Moderation (oder ein Admin).");
  return user;
}

const info = (r: FixRow & { created_name?: string | null; updated_name?: string | null }): TextFixInfo => ({
  id: r.id, blockId: r.block_id, level: (r.level ?? null) as TextFixInfo["level"], find: r.find, replace: r.replace,
  createdAt: r.created_at, updatedAt: r.updated_at, updatedBy: r.updated_name ?? r.created_name ?? null,
});

/** alle Regeln (für das Werkstatt-Paket und den Server) */
export function allTextFixes(db: Db): TextFixInfo[] {
  return all<FixRow>(db, "SELECT * FROM builtin_text_fixes ORDER BY block_id, id").map((r) => info(r));
}

/** Regeln im Inhalts-Modul des Servers setzen (beim Start und nach jeder Änderung) */
export async function applyTextFixesToContent(db: Db) {
  const c = await loadContent();
  c.setTextFixes(allTextFixes(db));
}

function cleanInput(raw: Record<string, unknown>, catalog: BlockCatalog, partial: boolean): Partial<{ blockId: string; level: number | null; find: string; replace: string }> {
  const out: Partial<{ blockId: string; level: number | null; find: string; replace: string }> = {};
  if (!partial || raw.blockId !== undefined) {
    if (typeof raw.blockId !== "string") throw new HttpError(400, "blockId fehlt.");
    const block = catalog.get(raw.blockId);
    if (!block || block.workshop) throw new HttpError(404, "Diese eingebaute Übung gibt es nicht (Werkstatt-Übungen bearbeitet man in der Werkstatt).");
    out.blockId = raw.blockId;
  }
  if (!partial || raw.level !== undefined) {
    if (raw.level === null || raw.level === undefined) out.level = null;
    else if (raw.level === 1 || raw.level === 2 || raw.level === 3) out.level = raw.level;
    else throw new HttpError(400, "level muss 1, 2, 3 oder leer (alle Stufen) sein.");
  }
  if (!partial || raw.find !== undefined) {
    if (typeof raw.find !== "string" || !raw.find.trim()) throw new HttpError(400, "Bitte das Textstück angeben, das ersetzt werden soll.");
    if (raw.find.length > MAX_FIND) throw new HttpError(400, `Das gesuchte Textstück ist zu lang (höchstens ${MAX_FIND} Zeichen).`);
    if (raw.find.includes("$")) throw new HttpError(400, "Formeln ($…$) lassen sich hier nicht ändern, nur Text außerhalb von Formeln.");
    out.find = raw.find;
  }
  if (!partial || raw.replace !== undefined) {
    if (typeof raw.replace !== "string") throw new HttpError(400, "Bitte den neuen Text angeben (leer = Textstück streichen).");
    if (raw.replace.length > MAX_REPLACE) throw new HttpError(400, `Der neue Text ist zu lang (höchstens ${MAX_REPLACE} Zeichen).`);
    if (raw.replace.includes("$")) throw new HttpError(400, "Formeln ($…$) lassen sich hier nicht einsetzen.");
    out.replace = raw.replace;
  }
  return out;
}

const withNames = (db: Db, where: string, ...params: (string | number)[]) => all<FixRow & { created_name: string | null; updated_name: string | null }>(
  db,
  `SELECT f.*, cu.name AS created_name, uu.name AS updated_name FROM builtin_text_fixes f
   LEFT JOIN users cu ON cu.id = f.created_by LEFT JOIN users uu ON uu.id = f.updated_by ${where} ORDER BY f.block_id, f.id`,
  ...params,
).map(info);

export function listTextFixes(db: Db, config: Config, user: UserRow | null | undefined, blockId?: string): TextFixInfo[] {
  requireFixer(db, config, user);
  return blockId ? withNames(db, "WHERE f.block_id = ?", blockId) : withNames(db, "");
}

export function createTextFix(db: Db, config: Config, catalog: BlockCatalog, user: UserRow | null | undefined, raw: Record<string, unknown>): TextFixInfo {
  const u = requireFixer(db, config, user);
  const input = cleanInput(raw, catalog, false) as { blockId: string; level: number | null; find: string; replace: string };
  if (input.find === input.replace) throw new HttpError(400, "Der neue Text ist derselbe wie der alte.");
  const count = get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM builtin_text_fixes WHERE block_id = ?", input.blockId)?.n ?? 0;
  if (count >= MAX_FIXES_PER_BLOCK) throw new HttpError(409, `Diese Übung hat schon ${MAX_FIXES_PER_BLOCK} Korrekturen.`);
  const now = nowIso();
  const id = Number(run(db, "INSERT INTO builtin_text_fixes (block_id, level, find, replace, created_by, created_at, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    input.blockId, input.level, input.find, input.replace, u.id, now, u.id, now).lastInsertRowid);
  return withNames(db, "WHERE f.id = ?", id)[0];
}

export function updateTextFix(db: Db, config: Config, catalog: BlockCatalog, user: UserRow | null | undefined, id: number, raw: Record<string, unknown>): TextFixInfo {
  const u = requireFixer(db, config, user);
  const row = get<FixRow>(db, "SELECT * FROM builtin_text_fixes WHERE id = ?", id);
  if (!row) throw new HttpError(404, "Diese Korrektur gibt es nicht (mehr).");
  const input = cleanInput({ ...raw, blockId: undefined }, catalog, true);
  const next = { level: input.level !== undefined ? input.level : row.level, find: input.find ?? row.find, replace: input.replace ?? row.replace };
  if (next.find === next.replace) throw new HttpError(400, "Der neue Text ist derselbe wie der alte.");
  run(db, "UPDATE builtin_text_fixes SET level = ?, find = ?, replace = ?, updated_by = ?, updated_at = ? WHERE id = ?", next.level, next.find, next.replace, u.id, nowIso(), id);
  return withNames(db, "WHERE f.id = ?", id)[0];
}

export function deleteTextFix(db: Db, config: Config, user: UserRow | null | undefined, id: number) {
  requireFixer(db, config, user);
  if (!get(db, "SELECT 1 FROM builtin_text_fixes WHERE id = ?", id)) throw new HttpError(404, "Diese Korrektur gibt es nicht (mehr).");
  run(db, "DELETE FROM builtin_text_fixes WHERE id = ?", id);
}

/** /api/workshop/textfixes – nach jeder Änderung: Werkstatt-Paket neu (Geräte laden die Regeln) und Server-Inhalt setzen */
export function textFixRoutes({ db, config, catalog, onChange }: { db: Db; config: Config; catalog: BlockCatalog; onChange: () => void }) {
  const app = new Hono<AppEnv>();
  const me = (c: Context<AppEnv>) => c.get("user");
  const idOf = (c: Context<AppEnv>) => {
    const n = Number(c.req.param("id"));
    if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "Ungültige Korrektur-ID.");
    return n;
  };
  const changed = async () => { onChange(); await applyTextFixesToContent(db); };
  app.get("/", (c) => c.json(listTextFixes(db, config, me(c), c.req.query("block") || undefined)));
  app.post("/", async (c) => { const fix = createTextFix(db, config, catalog, me(c), await readJson(c)); await changed(); return c.json(fix, 201); });
  app.put("/:id", async (c) => { const fix = updateTextFix(db, config, catalog, me(c), idOf(c), await readJson(c)); await changed(); return c.json(fix); });
  app.delete("/:id", async (c) => { deleteTextFix(db, config, me(c), idOf(c)); await changed(); return c.json({ ok: true as const }); });
  return app;
}
