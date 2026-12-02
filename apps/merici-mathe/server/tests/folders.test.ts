// Tests: Ordner für Aufgabenserien und Trainingspläne (anlegen, umbenennen, löschen, verschieben), Rechte, Liste mit
// Ordner und Übungen, Migration 17 → 18 – npx tsx --test server/tests/folders.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type { Folder, PracticeSheet, Worksheet } from "../../src/shared/api-types.ts";
import type { UserRow } from "../db.ts";
import { listSeries } from "../worksheets.ts";
import { listPlans } from "@schule/kern/server/sheets.ts";
import { registerFolderMcpTools } from "@schule/kern/server/mcp/folder-tools.ts";
import type { ChallengeToolRegistrar } from "@schule/kern/server/challenge/challenge-mcp.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y" } });
const books = [
  { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a"), block("b")] }] }] },
  { grade: 6, chapters: [{ number: "1", title: "Brüche", sections: [{ number: "1.1", title: "Anteile", blocks: [block("f")] }] }] },
];
const catalog = buildCatalog(books, () => ({ levels: [1, 2] as Level[] }));
const makeTask: TaskFactory = (blockId, level) => ({
  blockId, level, key: `${blockId}-${level}`,
  steps: [{ instruction: "Rechne.", hint: "", explanation: "", content: [{ t: "text", parts: ["1 + 1 = ", { gap: "number", answer: 2 }] }] }],
} as unknown as Task);
const builtin: PracticeSheet = { id: "eingebaut", slug: "eingebaut", title: "Eingebaut", sections: [{ title: "", items: [{ text: "A", blockIds: ["a"] }] }], published: true, source: "builtin", updatedAt: "2020-01-01" };

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog, makeTask, builtinSheets: [builtin] });
  const g = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true), other: mk("o", "Andere", true), s: mk("s", "Kind", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown) => (await (await req(who, method, p, body)).json()) as T;
  const series = async (who: keyof typeof ids, title: string, blockIds: string[]) => json<Worksheet>(who, "POST", "/api/worksheets", {
    title, mode: "fixed", slug: null, published: false,
    items: blockIds.map((blockId) => ({ blockId, level: 1, task: makeTask(blockId, 1) })),
  });
  const plan = async (who: keyof typeof ids, title: string, slug: string, items: object[]) => json<PracticeSheet>(who, "POST", "/api/sheets", { slug, title, published: false, sections: [{ title: "", items }] });
  return { db, ids, req, json, series, plan };
}

test("Ordner: anlegen, umbenennen, Namen eindeutig, nur eigene, nur Lehrkräfte", async () => {
  const { req, json } = world();
  const res = await req("t", "POST", "/api/folders", { name: "  Brüche   6b " });
  assert.equal(res.status, 201);
  const folder = (await res.json()) as Folder;
  assert.equal(folder.name, "Brüche 6b");
  await req("t", "POST", "/api/folders", { name: "Anfang" });
  assert.deepEqual((await json<Folder[]>("t", "GET", "/api/folders")).map((f) => f.name), ["Anfang", "Brüche 6b"], "nach Name sortiert");
  assert.equal((await req("t", "POST", "/api/folders", { name: "brüche 6B" })).status, 409, "gleicher Name");
  assert.equal((await req("t", "POST", "/api/folders", { name: "" })).status, 400);
  assert.equal((await req("t", "POST", "/api/folders", { name: "x".repeat(61) })).status, 400);
  assert.equal((await req("other", "POST", "/api/folders", { name: "Brüche 6b" })).status, 201, "andere Lehrkraft: eigener Name");

  assert.equal((await req("t", "PUT", `/api/folders/${folder.id}`, { name: "Brüche" })).status, 200);
  assert.equal((await req("t", "PUT", `/api/folders/${folder.id}`, { name: "anfang" })).status, 409);
  assert.equal((await req("other", "PUT", `/api/folders/${folder.id}`, { name: "Weg" })).status, 404, "fremder Ordner");
  assert.equal((await req("other", "DELETE", `/api/folders/${folder.id}`)).status, 404);
  assert.deepEqual((await json<Folder[]>("other", "GET", "/api/folders")).map((f) => f.name), ["Brüche 6b"], "sieht nur eigene");
  assert.equal((await req("s", "GET", "/api/folders")).status, 403);
  assert.equal((await req("s", "POST", "/api/folders", { name: "Kind" })).status, 403);
});

test("Ordner: Serien und Pläne verschieben, bleibt beim Bearbeiten, Ordner löschen → Ohne Ordner", async () => {
  const { db, req, json, series, plan } = world();
  const folder = await json<Folder>("t", "POST", "/api/folders", { name: "Einheit 1" });
  const s1 = await series("t", "Serie 5", ["a", "b"]);
  const s2 = await series("t", "Serie gemischt", ["a", "f"]);
  const p1 = await plan("t", "Plan", "plan-eins", [{ text: "Serie", blockIds: [], worksheetId: s2.id }, { text: "B", blockIds: ["b"] }]);
  const foreign = await series("other", "Fremd", ["a"]);
  assert.equal(s1.folderId, null, "neu: ohne Ordner");

  const before = get<{ updated_at: string }>(db, "SELECT updated_at FROM worksheets WHERE id = ?", s1.id)!.updated_at;
  assert.deepEqual(await json("t", "POST", "/api/folders/move", { kind: "series", ids: [s1.id, s2.id], folderId: folder.id }), { moved: 2 });
  assert.equal(get<{ updated_at: string }>(db, "SELECT updated_at FROM worksheets WHERE id = ?", s1.id)!.updated_at, before, "Verschieben ist keine Bearbeitung");
  assert.equal((await req("t", "POST", "/api/folders/move", { kind: "plan", ids: [p1.id], folderId: folder.id })).status, 200);

  const list = await json<Worksheet[]>("t", "GET", "/api/worksheets");
  assert.deepEqual(list.map((s) => [s.title, s.folderId]).sort(), [["Serie 5", folder.id], ["Serie gemischt", folder.id]]);
  const plans = await json<PracticeSheet[]>("t", "GET", "/api/sheets");
  const own = plans.find((p) => p.id === p1.id)!;
  assert.equal(own.folderId, folder.id);
  assert.deepEqual(own.blockIds!.sort(), ["a", "b", "f"], "Übungen auch aus der Serie im Plan");
  assert.equal(plans.find((p) => p.id === "eingebaut")!.folderId, undefined);

  // Bearbeiten im Editor (ganzes Objekt zurück) lässt den Ordner stehen
  const read = await json<Worksheet>("t", "GET", `/api/worksheets/${s1.id}`);
  assert.equal(read.folderId, folder.id);
  assert.equal((await req("t", "PUT", `/api/worksheets/${s1.id}`, { ...read, title: "Serie 5 neu", folderId: null })).status, 200);
  assert.equal((await json<Worksheet>("t", "GET", `/api/worksheets/${s1.id}`)).folderId, folder.id);

  // Rechte und Prüfungen: nichts wird verschoben
  assert.equal((await req("t", "POST", "/api/folders/move", { kind: "series", ids: [s1.id, foreign.id], folderId: null })).status, 404, "fremde Serie");
  assert.equal((await json<Worksheet>("t", "GET", `/api/worksheets/${s1.id}`)).folderId, folder.id, "alles oder nichts");
  assert.equal((await req("other", "POST", "/api/folders/move", { kind: "series", ids: [foreign.id], folderId: folder.id })).status, 404, "fremder Ordner");
  assert.equal((await req("t", "POST", "/api/folders/move", { kind: "plan", ids: ["eingebaut"], folderId: folder.id })).status, 404, "eingebauter Plan");
  assert.equal((await req("t", "POST", "/api/folders/move", { kind: "series", ids: [p1.id], folderId: folder.id })).status, 404, "Plan ist keine Serie");
  assert.equal((await req("t", "POST", "/api/folders/move", { kind: "egal", ids: [s1.id], folderId: null })).status, 400);
  assert.equal((await req("t", "POST", "/api/folders/move", { kind: "series", ids: [], folderId: null })).status, 400);
  assert.equal((await req("s", "POST", "/api/folders/move", { kind: "series", ids: [s1.id], folderId: null })).status, 403);

  // zurück nach „Ohne Ordner“
  assert.equal((await req("t", "POST", "/api/folders/move", { kind: "series", ids: [s2.id], folderId: null })).status, 200);
  assert.equal((await json<Worksheet>("t", "GET", `/api/worksheets/${s2.id}`)).folderId, null);

  // Ordner löschen: Inhalt bleibt, ohne Ordner
  const deleted = await json<{ ok: true; series: number; plans: number }>("t", "DELETE", `/api/folders/${folder.id}`);
  assert.deepEqual(deleted, { ok: true, series: 1, plans: 1, folders: 0 });
  assert.equal((await json<Worksheet>("t", "GET", `/api/worksheets/${s1.id}`)).folderId, null);
  assert.equal((await json<PracticeSheet>("t", "GET", `/api/sheets/${p1.id}`)).folderId, null);
  assert.deepEqual(await json<Folder[]>("t", "GET", "/api/folders"), []);
});

test("Ordner in Ordnern: höchstens 3 Ebenen, keine Zyklen, Verschieben, Löschen hebt eine Ebene an", async () => {
  const { req, json, series } = world();
  const mk = async (name: string, parentId: string | null = null) => {
    const res = await req("t", "POST", "/api/folders", { name, parentId });
    return { status: res.status, folder: (await res.json()) as Folder };
  };
  const k6 = (await mk("Klasse 6")).folder;
  const bruch = (await mk("Brüche", k6.id)).folder;
  const ka = (await mk("Klassenarbeit", bruch.id)).folder;
  assert.equal(ka.parentId, bruch.id);
  assert.equal((await mk("Zu tief", ka.id)).status, 400, "4. Ebene");
  assert.equal((await mk("brüche", k6.id)).status, 409, "gleicher Name im selben Ordner");
  assert.equal((await mk("Brüche")).status, 201, "gleicher Name auf anderer Ebene ist erlaubt");
  const foreign = await json<Folder>("other", "POST", "/api/folders", { name: "Fremd" });
  assert.equal((await mk("Unter fremdem", foreign.id)).status, 404);

  // Zyklen und Tiefe beim Verschieben
  assert.equal((await req("t", "PUT", `/api/folders/${k6.id}/parent`, { parentId: ka.id })).status, 400, "in eigenen Unterordner");
  assert.equal((await req("t", "PUT", `/api/folders/${k6.id}/parent`, { parentId: k6.id })).status, 400, "in sich selbst");
  const other = (await mk("Wiederholung")).folder;
  assert.equal((await req("t", "PUT", `/api/folders/${bruch.id}/parent`, { parentId: other.id })).status, 200, "2 Ebenen unter 1 = 3");
  const deep = (await mk("Tief", other.id)).folder;
  assert.equal((await req("t", "PUT", `/api/folders/${bruch.id}/parent`, { parentId: deep.id })).status, 400, "würde 4 Ebenen");
  assert.equal((await req("t", "PUT", `/api/folders/${bruch.id}/parent`, { parentId: k6.id })).status, 200);
  assert.equal((await req("t", "PUT", `/api/folders/${ka.id}/parent`, { parentId: null })).status, 200, "auf oberste Ebene");
  assert.equal((await req("t", "PUT", `/api/folders/${ka.id}/parent`, { parentId: bruch.id })).status, 200);
  assert.equal((await req("t", "PUT", `/api/folders/${ka.id}/parent`, {})).status, 400, "parentId fehlt");
  assert.equal((await req("other", "PUT", `/api/folders/${ka.id}/parent`, { parentId: null })).status, 404, "fremder Ordner");

  // Löschen: Unterordner und Inhalt eine Ebene hoch (Namenskonflikt oben → Zusatz)
  const s1 = await series("t", "In Brüche", ["a"]);
  const s2 = await series("t", "In Klassenarbeit", ["a"]);
  await req("t", "POST", "/api/folders/move", { kind: "series", ids: [s1.id], folderId: bruch.id });
  await req("t", "POST", "/api/folders/move", { kind: "series", ids: [s2.id], folderId: ka.id });
  await mk("Klassenarbeit", k6.id); // gleichnamig eine Ebene höher
  assert.deepEqual(await json("t", "DELETE", `/api/folders/${bruch.id}`), { ok: true, series: 1, plans: 0, folders: 1 });
  const after = await json<Folder[]>("t", "GET", "/api/folders");
  const moved = after.find((f) => f.id === ka.id)!;
  assert.equal(moved.parentId, k6.id, "Unterordner eine Ebene hoch");
  assert.equal(moved.name, "Klassenarbeit (2)");
  assert.equal((await json<Worksheet>("t", "GET", `/api/worksheets/${s1.id}`)).folderId, k6.id, "Inhalt eine Ebene hoch");
  assert.equal((await json<Worksheet>("t", "GET", `/api/worksheets/${s2.id}`)).folderId, ka.id, "Inhalt der Unterordner bleibt");
  // oberste Ebene löschen → Inhalt ohne Ordner, Unterordner nach oben
  await json("t", "DELETE", `/api/folders/${k6.id}`);
  assert.equal((await json<Worksheet>("t", "GET", `/api/worksheets/${s1.id}`)).folderId, null);
  assert.equal((await json<Folder[]>("t", "GET", "/api/folders")).find((f) => f.id === ka.id)!.parentId, null);
});

test("Migration 17 → 20: Ordner (mit Unterordnern) kommen dazu, Serien und Pläne bleiben (ohne Ordner)", () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "mm-folders-")), "db.sqlite");
  let db = openDatabase(file, { targetVersion: 17 });
  run(db, "INSERT INTO users (id, name, role, origin, created_at) VALUES ('t', 'L', 'teacher', 'csv', 'x')");
  run(db, "INSERT INTO worksheets (id, owner_id, title, slug, published, data_json, created_at, updated_at) VALUES ('w', 't', 'Alt', NULL, 0, '{}', 'x', 'x')");
  run(db, "INSERT INTO practice_sheets (id, slug, owner_id, data_json, published, created_at, updated_at) VALUES ('p', 'alt', 't', '{}', 0, 'x', 'x')");
  db.close();
  db = openDatabase(file);
  assert.ok(Number(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value) >= 20);
  assert.equal(get<{ folder_id: string | null }>(db, "SELECT folder_id FROM worksheets WHERE id = 'w'")!.folder_id, null);
  assert.equal(get<{ folder_id: string | null }>(db, "SELECT folder_id FROM practice_sheets WHERE id = 'p'")!.folder_id, null);
  run(db, "INSERT INTO folders (id, owner_id, name, parent_id, created_at) VALUES ('f', 't', 'O', NULL, 'x')");
  run(db, "UPDATE worksheets SET folder_id = 'f'");
  run(db, "DELETE FROM folders WHERE id = 'f'");
  assert.equal(get<{ folder_id: string | null }>(db, "SELECT folder_id FROM worksheets WHERE id = 'w'")!.folder_id, null, "ON DELETE SET NULL");
  db.close();
});

// MCP: Ordner anlegen (ganze Pfade), verschieben, umbenennen, löschen und Serien, Tests, Pläne einsortieren (folder-tools.ts)
test("MCP-Ordnerwerkzeuge: Pfade anlegen, einsortieren (gemischt), verschieben, umbenennen, löschen", async () => {
  const w = world();
  const user = get<UserRow>(w.db, "SELECT * FROM users WHERE id = ?", w.ids.t)!;
  type Out = { text: string; data: Record<string, unknown> };
  const tools = new Map<string, (args: Record<string, unknown>) => Out | Promise<Out>>();
  const tool: ChallengeToolRegistrar = (name, _scope, _options, _shape, handler) => { tools.set(name, handler as never); };
  registerFolderMcpTools({
    tool, db: w.db, user, tests: true,
    entries: () => [
      ...listSeries(w.db, user, catalog).map((sheet) => ({ id: sheet.id, titel: sheet.title, art: (sheet.kind === "test" ? "test" : "serie") as "test" | "serie", folderId: sheet.folderId ?? null })),
      ...listPlans(w.db, [builtin], user, catalog).filter((plan) => plan.source === "teacher" && plan.folderId !== undefined).map((plan) => ({ id: plan.id, titel: plan.title, art: "plan" as const, folderId: plan.folderId ?? null })),
    ],
  });
  const use = async (name: string, args: Record<string, unknown> = {}) => tools.get(name)!(args);
  const s1 = await w.series("t", "Serie A", ["a"]);
  const t1 = await w.json<Worksheet>("t", "POST", "/api/worksheets", {
    title: "Test A", mode: "fixed", slug: null, published: false, kind: "test",
    items: [{ blockId: "a", level: 1, task: makeTask("a", 1) }], exam: { settings: { variants: false, navigation: true, startCode: false, minutes: 20 }, points: [1] },
  });
  assert.equal(t1.kind, "test", JSON.stringify(t1));
  const p1 = await w.plan("t", "Plan A", "plan-a", [{ text: "A", blockIds: ["a"] }]);
  const fremd = await w.series("other", "Fremd", ["a"]);

  const made = await use("ordner_anlegen", { pfad: "Klasse 6 › Brüche" });
  assert.deepEqual(made.data.neu, ["Klasse 6", "Brüche"]);
  assert.match((await use("ordner_anlegen", { pfad: "klasse 6 / brüche" })).text, /gibt es schon/);
  await assert.rejects(Promise.resolve().then(() => use("ordner_anlegen", { pfad: "A › B › C › D" })), /3 Ebenen/);

  await assert.rejects(Promise.resolve().then(() => use("in_ordner_legen", { ids: [s1.id, fremd.id], ordner: "Brüche" })), /nichts verschoben/);
  assert.equal((await w.json<Worksheet>("t", "GET", `/api/worksheets/${s1.id}`)).folderId, null, "alles oder nichts");
  await assert.rejects(Promise.resolve().then(() => use("in_ordner_legen", { ids: ["eingebaut"], ordner: "Brüche" })), /keinem eigenen Plan/);
  const moved = await use("in_ordner_legen", { ids: [s1.id, t1.id, p1.id], ordner: "Brüche" });
  assert.match(moved.text, /^3 .* nach „Klasse 6 › Brüche“/);
  const list = await use("ordner_auflisten");
  const brueche = (list.data.ordner as { pfad: string; serien: unknown[]; tests: unknown[]; plaene: unknown[] }[]).find((f) => f.pfad === "Klasse 6 › Brüche")!;
  assert.deepEqual([brueche.serien.length, brueche.tests.length, brueche.plaene.length], [1, 1, 1]);
  assert.equal((await use("ordner_auflisten", { mit_inhalt: false })).data.ordner instanceof Array, true);

  await use("ordner_anlegen", { pfad: "Archiv" });
  assert.equal((await use("ordner_verschieben", { ordner: "Klasse 6", nach: "Archiv" })).data.pfad, "Archiv › Klasse 6");
  assert.equal((await use("ordner_umbenennen", { ordner: "Archiv › Klasse 6 › Brüche", neuer_name: "Bruchrechnung" })).data.pfad, "Archiv › Klasse 6 › Bruchrechnung");
  await assert.rejects(Promise.resolve().then(() => use("ordner_umbenennen", { ordner: "Gibtsnicht", neuer_name: "x" })), /gibt es nicht/);

  const gone = await use("ordner_loeschen", { ordner: "Bruchrechnung" });
  assert.deepEqual([gone.data.series, gone.data.plans], [2, 1]);
  const klasse6 = (list.data.ordner as { id: string; pfad: string }[]).find((f) => f.pfad === "Klasse 6")!.id;
  assert.equal((await w.json<PracticeSheet>("t", "GET", `/api/sheets/${p1.id}`)).folderId, klasse6, "Inhalt eine Ebene hoch");
  await use("in_ordner_legen", { ids: [s1.id], ordner: "" });
  assert.equal((await w.json<Worksheet>("t", "GET", `/api/worksheets/${s1.id}`)).folderId, null, "ohne Ordner");
});
