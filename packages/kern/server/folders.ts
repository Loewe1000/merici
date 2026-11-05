// Ordner je Lehrkraft: EIN Ordnerbaum (höchstens 3 Ebenen) für Aufgabenserien und Trainingspläne – jede Liste zeigt
// darin ihre eigenen Elemente; ein Ordner „Klasse 6 › Brüche“ fasst so Serien und Pläne einer Einheit zusammen. Nur
// eigene Ordner, nur eigene Serien/Pläne; eingebaute Pläne liegen in keinem Ordner. Ordner löschen → Unterordner und
// Inhalt wandern eine Ebene nach oben.

import { Hono, type Context } from "hono";
import { FOLDER_MAX_DEPTH, type Folder, type FolderMove } from "@app/src/shared/api-types.ts";
import type { AppEnv } from "@app/server/api.ts";
import { HttpError } from "./errors.ts";
import { all, get, newId, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";

export const MAX_FOLDERS = 200;
const MAX_MOVE = 200;
const NOT_FOUND = "Diesen Ordner gibt es nicht (mehr).";
const TABLE = { series: "worksheets", plan: "practice_sheets" } as const;
const TOO_DEEP = `Ordner gehen höchstens ${FOLDER_MAX_DEPTH} Ebenen tief.`;

/** eigene Ordner, nach Name sortiert (Baum über parentId) */
export function listFolders(db: Db, user: UserRow): Folder[] {
  return all<{ id: string; name: string; parent_id: string | null }>(
    db, "SELECT id, name, parent_id FROM folders WHERE owner_id = ? ORDER BY name COLLATE NOCASE, created_at", user.id,
  ).map((row) => ({ id: row.id, name: row.name, parentId: row.parent_id }));
}

/** Ordner der Lehrkraft (404 bei fremden oder gelöschten) */
export function requireOwnFolder(db: Db, user: UserRow, id: string): Folder {
  const row = get<{ id: string; name: string; parent_id: string | null }>(db, "SELECT id, name, parent_id FROM folders WHERE id = ? AND owner_id = ?", id, user.id);
  if (!row) throw new HttpError(404, NOT_FOUND);
  return { id: row.id, name: row.name, parentId: row.parent_id };
}

/** Baum-Hilfen über der Liste aller Ordner einer Lehrkraft */
export function folderTree(folders: readonly Folder[]) {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const children = (id: string | null) => folders.filter((folder) => folder.parentId === id);
  /** Ebene: oberste = 1 */
  const depth = (id: string): number => {
    let level = 0;
    for (let current = byId.get(id); current && level <= folders.length; current = current.parentId ? byId.get(current.parentId) : undefined) level++;
    return level;
  };
  /** Ordner selbst und alle darunter */
  const subtree = (id: string): string[] => [id, ...children(id).flatMap((child) => subtree(child.id))];
  /** Ebenen des Teilbaums (Blatt = 1) */
  const height = (id: string): number => 1 + Math.max(0, ...children(id).map((child) => height(child.id)));
  /** „Klasse 6 › Brüche“ */
  const path = (id: string): string => {
    const names: string[] = [];
    for (let current = byId.get(id); current && names.length <= folders.length; current = current.parentId ? byId.get(current.parentId) : undefined) names.unshift(current.name);
    return names.join(" › ");
  };
  return { byId, children, depth, subtree, height, path };
}

function folderName(raw: unknown): string {
  const name = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim() : "";
  if (name.length < 1 || name.length > 60) throw new HttpError(400, "Name des Ordners: bitte 1–60 Zeichen.");
  if (name.includes("›")) throw new HttpError(400, "Das Zeichen › ist im Namen nicht erlaubt.");
  return name;
}

function parentOf(raw: unknown): string | null {
  if (raw === undefined || raw === null || raw === "") return null;
  if (typeof raw !== "string") throw new HttpError(400, "parentId muss eine Ordner-ID oder null sein.");
  return raw;
}

/** gleicher Name im selben Ordner (Groß-/Kleinschreibung egal) → 409 */
function nameTaken(db: Db, user: UserRow, name: string, parentId: string | null, exceptId?: string) {
  const key = name.toLocaleLowerCase("de");
  if (listFolders(db, user).some((folder) => folder.id !== exceptId && folder.parentId === parentId && folder.name.toLocaleLowerCase("de") === key)) {
    throw new HttpError(409, `Einen Ordner „${name}“ gibt es hier schon.`);
  }
}

export function createFolder(db: Db, user: UserRow, rawName: unknown, rawParent?: unknown): Folder {
  const name = folderName(rawName);
  const parentId = parentOf(rawParent);
  return transaction(db, () => {
    const folders = listFolders(db, user);
    if (folders.length >= MAX_FOLDERS) throw new HttpError(400, `Höchstens ${MAX_FOLDERS} Ordner.`);
    if (parentId !== null) {
      requireOwnFolder(db, user, parentId);
      if (folderTree(folders).depth(parentId) >= FOLDER_MAX_DEPTH) throw new HttpError(400, TOO_DEEP);
    }
    nameTaken(db, user, name, parentId);
    const id = newId();
    run(db, "INSERT INTO folders (id, owner_id, name, parent_id, created_at) VALUES (?, ?, ?, ?, ?)", id, user.id, name, parentId, nowIso());
    return { id, name, parentId };
  });
}

export function renameFolder(db: Db, user: UserRow, id: string, rawName: unknown): Folder {
  const folder = requireOwnFolder(db, user, id);
  const name = folderName(rawName);
  nameTaken(db, user, name, folder.parentId, id);
  run(db, "UPDATE folders SET name = ? WHERE id = ? AND owner_id = ?", name, id, user.id);
  return { ...folder, name };
}

/** Ordner in einen anderen Ordner (bzw. null = oberste Ebene) hängen – ohne Zyklen, höchstens FOLDER_MAX_DEPTH Ebenen */
export function moveFolder(db: Db, user: UserRow, id: string, rawParent: unknown): Folder {
  const parentId = parentOf(rawParent);
  return transaction(db, () => {
    const folder = requireOwnFolder(db, user, id);
    const tree = folderTree(listFolders(db, user));
    if (parentId !== null) {
      requireOwnFolder(db, user, parentId);
      if (tree.subtree(id).includes(parentId)) throw new HttpError(400, "Ein Ordner kann nicht in sich selbst oder einen seiner Unterordner.");
      if (tree.depth(parentId) + tree.height(id) > FOLDER_MAX_DEPTH) throw new HttpError(400, `${TOO_DEEP} Mit „${folder.name}“ und seinen Unterordnern würden es mehr.`);
    }
    nameTaken(db, user, folder.name, parentId, id);
    run(db, "UPDATE folders SET parent_id = ? WHERE id = ? AND owner_id = ?", parentId, id, user.id);
    return { ...folder, parentId };
  });
}

/** Ordner löschen; Unterordner, Serien und Pläne darin wandern eine Ebene nach oben (nichts anderes wird gelöscht) */
export function deleteFolder(db: Db, user: UserRow, id: string): { series: number; plans: number; folders: number } {
  return transaction(db, () => {
    const folder = requireOwnFolder(db, user, id);
    const up = folder.parentId;
    // Unterordner eine Ebene hoch; gleichnamige oben bekommen einen Zusatz, damit Namen je Ordner eindeutig bleiben
    const siblings = new Set(listFolders(db, user).filter((f) => f.parentId === up && f.id !== id).map((f) => f.name.toLocaleLowerCase("de")));
    const children = listFolders(db, user).filter((f) => f.parentId === id);
    for (const child of children) {
      let name = child.name;
      for (let n = 2; siblings.has(name.toLocaleLowerCase("de")); n++) name = `${child.name} (${n})`.slice(0, 60);
      siblings.add(name.toLocaleLowerCase("de"));
      run(db, "UPDATE folders SET parent_id = ?, name = ? WHERE id = ? AND owner_id = ?", up, name, child.id, user.id);
    }
    const series = Number(run(db, "UPDATE worksheets SET folder_id = ? WHERE folder_id = ? AND owner_id = ?", up, id, user.id).changes);
    const plans = Number(run(db, "UPDATE practice_sheets SET folder_id = ? WHERE folder_id = ? AND owner_id = ?", up, id, user.id).changes);
    run(db, "DELETE FROM folders WHERE id = ? AND owner_id = ?", id, user.id);
    return { series, plans, folders: children.length };
  });
}

/**
 * Eigene Serien bzw. Pläne in einen Ordner (null = „Ohne Ordner“) verschieben. Ändert updated_at NICHT (Verschieben
 * ist keine Bearbeitung: die Sortierung „zuletzt bearbeitet“ und die Versionsprüfung der Editoren bleiben unberührt).
 * Fremde, eingebaute oder unbekannte IDs → 404, dann wird nichts verschoben.
 */
export function moveToFolder(db: Db, user: UserRow, raw: unknown): { moved: number } {
  const input = (raw ?? {}) as Record<string, unknown>;
  if (input.kind !== "series" && input.kind !== "plan") throw new HttpError(400, 'kind muss "series" oder "plan" sein.');
  if (!Array.isArray(input.ids) || input.ids.length < 1 || input.ids.length > MAX_MOVE || !input.ids.every((id) => typeof id === "string")) {
    throw new HttpError(400, `ids: Liste mit 1–${MAX_MOVE} IDs.`);
  }
  if (input.folderId !== null && typeof input.folderId !== "string") throw new HttpError(400, "folderId muss eine Ordner-ID oder null sein.");
  const move: FolderMove = { kind: input.kind, ids: [...new Set(input.ids as string[])], folderId: input.folderId };
  const table = TABLE[move.kind];
  return transaction(db, () => {
    if (move.folderId !== null) requireOwnFolder(db, user, move.folderId);
    for (const id of move.ids) {
      if (!get(db, `SELECT 1 FROM ${table} WHERE id = ? AND owner_id = ?`, id, user.id)) {
        throw new HttpError(404, move.kind === "series" ? "Diese Aufgabenserie gibt es nicht (mehr)." : "Diesen Trainingsplan gibt es nicht (mehr). Eingebaute Pläne lassen sich nicht in Ordner legen.");
      }
      run(db, `UPDATE ${table} SET folder_id = ? WHERE id = ? AND owner_id = ?`, move.folderId, id, user.id);
    }
    return { moved: move.ids.length };
  });
}

/** Ordner der Lehrkraft mit Pfad und Teilbaum (für MCP-Ausgaben und -Filter) */
export function folderPaths(db: Db, user: UserRow) {
  const folders = listFolders(db, user);
  const tree = folderTree(folders);
  return { folders, path: tree.path, subtree: tree.subtree };
}

function requireTeacher(c: Context<AppEnv>) {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
  return user;
}

async function readBody(c: Context): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await c.req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON.");
  }
}

export function folderRoutes({ db }: { db: Db }) {
  const app = new Hono<AppEnv>();
  app.get("/", (c) => c.json(listFolders(db, requireTeacher(c))));
  app.post("/", async (c) => {
    const user = requireTeacher(c);
    const body = await readBody(c);
    return c.json(createFolder(db, user, body.name, body.parentId), 201);
  });
  app.post("/move", async (c) => {
    const user = requireTeacher(c);
    return c.json(moveToFolder(db, user, await readBody(c)));
  });
  app.put("/:id", async (c) => {
    const user = requireTeacher(c);
    const body = await readBody(c);
    return c.json(renameFolder(db, user, c.req.param("id"), body.name));
  });
  // Ordner verschieben: { parentId: <Ordner> | null (oberste Ebene) }
  app.put("/:id/parent", async (c) => {
    const user = requireTeacher(c);
    const body = await readBody(c);
    if (!("parentId" in body)) throw new HttpError(400, "parentId fehlt (null = oberste Ebene).");
    return c.json(moveFolder(db, user, c.req.param("id"), body.parentId));
  });
  app.delete("/:id", (c) => c.json({ ok: true as const, ...deleteFolder(db, requireTeacher(c), c.req.param("id")) }));
  return app;
}
