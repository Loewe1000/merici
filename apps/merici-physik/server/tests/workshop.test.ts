// Tests: Aufgaben-Werkstatt (server/workshop.ts): Migration 35, Rechte, Versionen, Freigabe im Katalog, Ersatz einer
// eingebauten Übung, MCP-Werkzeuge – npx tsx --test server/tests/workshop.test.ts

import "./support/test-catalog.ts"; // Prüfkatalog zuerst (der echte Katalog ist leer)
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createApp } from "../app.ts";
import { loadBlockCatalog, readyBlock, loadTaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { grantRight } from "../rights.ts";
import type { McpTokenCreated, WorkshopBlockDetail, WorkshopBlockSummary, WorkshopPublishedBundle, WorkshopTestReport } from "../../src/shared/api-types.ts";
import * as content from "../../src/content/index.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = await loadBlockCatalog();
const makeTask = await loadTaskFactory();
const EXAMPLE = JSON.parse(fs.readFileSync(new URL("../../../../packages/luecken/src/content/workshop/examples/prozentwert.json", import.meta.url), "utf8"));
/** ein Abschnitt, der im Katalog existiert */
const SECTION = content.books[0].chapters[0].sections[0].id;
const CHAPTER = content.books[0].chapters[0].id;
const BUILTIN = "test-a";

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

type Who = "admin" | "autor" | "autor2" | "mod" | "topics" | "lehrer" | "kind";
function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, mcpEnabled: true, adminAccounts: ["chef.admin"] }, secret: "geheim", catalog, makeTask });
  const g5a = { "1": { id: 1, uuid: "grp-5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean) =>
    provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user;
  const users = {
    admin: mk("a", "Chef Admin", "chef.admin", true), autor: mk("t1", "Anna Autorin", "anna.autor", true), autor2: mk("t2", "Bernd Autor", "bernd.autor", true),
    mod: mk("t3", "Mona Moderation", "mona.mod", true), topics: mk("t4", "Tom Themen", "tom.themen", true), lehrer: mk("t5", "Lena Lehrerin", "lena.lehrer", true), kind: mk("s1", "Lina Kranich", "lina.kranich", false),
  };
  grantRight(db, users.autor, "author", users.admin);
  grantRight(db, users.autor2, "author", users.admin);
  grantRight(db, users.mod, "moderator", users.admin);
  grantRight(db, users.topics, "topics", users.admin);
  const cookie = Object.fromEntries(Object.entries(users).map(([k, u]) => [k, sessionFor(db, u.id)])) as Record<Who, string>;
  const req = (who: Who | null, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(res: Response, status = 200): Promise<T> => { const text = await res.text(); assert.equal(res.status, status, text); return JSON.parse(text) as T; };
  return { db, app, users, req, json };
}

/** Katalog und Inhalt nach dem Test wieder in den Ausgangszustand */
function cleanup(ids: string[], sections: string[] = []) {
  for (const id of ids) content.unregisterWorkshopBlock(id);
  for (const id of sections) content.unregisterWorkshopSection(id);
}

test("Migration 35: frische Datenbank und Upgrade von Schema 34 haben alle Werkstatt-Tabellen", () => {
  const tables = ["workshop_blocks", "workshop_versions", "workshop_comments", "workshop_sections", "workshop_images", "app_settings", "ai_usage", "ai_user_limits"];
  const has = (db: Db) => all<{ name: string }>(db, "SELECT name FROM sqlite_master WHERE type = 'table'").map((r) => r.name);
  const fresh = openDatabase(":memory:");
  for (const t of tables) assert.ok(has(fresh).includes(t), t);
  assert.equal(get<{ value: string }>(fresh, "SELECT value FROM meta WHERE key = 'schema_version'")?.value, "48");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-v34-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 34 });
  for (const t of tables) assert.ok(!has(db).includes(t), t + " darf in 34 noch fehlen");
  run(db, "INSERT INTO users (id, name, role, origin, created_at) VALUES ('u1', 'Frau', 'teacher', 'csv', 'now')");
  db.close();
  db = openDatabase(file);
  for (const t of tables) assert.ok(has(db).includes(t), t);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users")?.n, 1);
  db.close();
});

test("Rechte: Autor sieht nur eigene, Moderation alle, Kinder und Lehrkräfte ohne Recht bekommen 403, /published ist öffentlich", async () => {
  const w = world();
  const { req, json } = w;
  assert.equal((await req(null, "GET", "/api/workshop/blocks")).status, 401);
  assert.equal((await req("kind", "GET", "/api/workshop/blocks")).status, 403);
  assert.equal((await req("lehrer", "GET", "/api/workshop/blocks")).status, 403);
  assert.equal((await req("lehrer", "POST", "/api/workshop/blocks", { title: "x", sectionId: SECTION })).status, 403);
  const mine = await json<WorkshopBlockDetail>(await req("autor", "POST", "/api/workshop/blocks", { title: "Meine Übung", sectionId: SECTION }), 201);
  assert.match(mine.id, /^w-/);
  assert.equal(mine.status, "draft");
  assert.equal(mine.version, 1);
  await json<WorkshopBlockDetail>(await req("autor2", "POST", "/api/workshop/blocks", { title: "Andere Übung", sectionId: SECTION }), 201);
  assert.deepEqual((await json<WorkshopBlockSummary[]>(await req("autor", "GET", "/api/workshop/blocks"))).map((b) => b.id), [mine.id]);
  assert.equal((await json<WorkshopBlockSummary[]>(await req("mod", "GET", "/api/workshop/blocks"))).length, 2);
  assert.equal((await json<WorkshopBlockSummary[]>(await req("admin", "GET", "/api/workshop/blocks?status=draft"))).length, 2);
  assert.equal((await json<WorkshopBlockSummary[]>(await req("admin", "GET", "/api/workshop/blocks?status=published"))).length, 0);
  // fremder Entwurf: 404
  assert.equal((await req("autor2", "GET", `/api/workshop/blocks/${mine.id}`)).status, 404);
  assert.equal((await req("autor2", "PUT", `/api/workshop/blocks/${mine.id}`, { template: EXAMPLE })).status, 404);
  // öffentlich, ohne Anmeldung, mit Cache-Header und ETag
  const pub = await req(null, "GET", "/api/workshop/published");
  assert.equal(pub.status, 200);
  assert.match(pub.headers.get("cache-control") ?? "", /no-cache/);
  const etag = pub.headers.get("etag");
  assert.ok(etag);
  assert.deepEqual(await pub.json(), { blocks: [], sections: [] });
  assert.equal((await req(null, "GET", "/api/workshop/published")).headers.get("etag"), etag);
  const notModified = await w.app.request("/api/workshop/published", { headers: { "If-None-Match": etag! } });
  assert.equal(notModified.status, 304);
  // Schüler:innen dürfen /published lesen
  assert.equal((await req("kind", "GET", "/api/workshop/published")).status, 200);
});

test("Versionen: jede Speicherung ist eine neue Version, Formfehler 400, Größe begrenzt, Titel folgt der Vorlage", async () => {
  const { req, json } = world();
  const b = await json<WorkshopBlockDetail>(await req("autor", "POST", "/api/workshop/blocks", { title: EXAMPLE.title, sectionId: SECTION, template: EXAMPLE }), 201);
  const v2 = await json<WorkshopBlockDetail>(await req("autor", "PUT", `/api/workshop/blocks/${b.id}`, { template: { ...EXAMPLE, title: "Prozentwerte neu" }, note: "Titel geändert" }));
  assert.equal(v2.version, 2);
  assert.equal(v2.title, "Prozentwerte neu");
  assert.equal(v2.versions.length, 2);
  assert.equal(v2.versions[0].note, "Titel geändert");
  const old = await json<WorkshopBlockDetail>(await req("autor", "GET", `/api/workshop/blocks/${b.id}?version=1`));
  assert.equal((old.template as { title: string }).title, "Prozentwerte im Alltag berechnen");
  assert.equal(old.shownVersion, 1);
  const bad = await req("autor", "PUT", `/api/workshop/blocks/${b.id}`, { template: { format: 1 } });
  assert.equal(bad.status, 400);
  assert.match(((await bad.json()) as { error: string }).error, /Formfehler/);
  const huge = { ...EXAMPLE, big: "x".repeat(210 * 1024) };
  assert.equal((await req("autor", "PUT", `/api/workshop/blocks/${b.id}`, { template: huge })).status, 413);
  assert.equal((await json<WorkshopBlockDetail>(await req("autor", "GET", `/api/workshop/blocks/${b.id}`))).version, 2);
  // Kommentar
  const c = await json<WorkshopBlockDetail>(await req("mod", "POST", `/api/workshop/blocks/${b.id}/comments`, { text: "Bitte Stufe 3 ergänzen." }), 201);
  assert.equal(c.comments.length, 1);
  assert.equal(c.comments[0].authorName, "Mona Moderation");
});

test("Prüflauf, Einreichen und Freigeben: Fehler geben 409, Freigabe nimmt die Übung in den Katalog auf, Zurückziehen heraus", async () => {
  const { req, json, db } = world();
  const ids: string[] = [];
  try {
    const bad = await json<WorkshopBlockDetail>(await req("autor", "POST", "/api/workshop/blocks", {
      title: "Kaputt", sectionId: SECTION,
      template: { format: 1, title: "Kaputt", levels: { "1": {} }, task: { steps: [{ instruction: "Rechne.", content: [{ t: "text", parts: ["{{unbekannt}} = ", { gap: "number", answer: 1 }] }] }] } },
    }), 201);
    const badReport = await json<WorkshopTestReport>(await req("autor", "POST", `/api/workshop/blocks/${bad.id}/test`, {}));
    assert.equal(badReport.ok, false);
    assert.equal((await req("autor", "POST", `/api/workshop/blocks/${bad.id}/submit`)).status, 409);
    assert.equal((await req("admin", "POST", `/api/workshop/blocks/${bad.id}/publish`, { version: 1 })).status, 409);
    assert.equal(readyBlock(catalog, bad.id), undefined);

    const b = await json<WorkshopBlockDetail>(await req("autor", "POST", "/api/workshop/blocks", { title: "Prozent", sectionId: SECTION, template: EXAMPLE }), 201);
    ids.push(b.id);
    // ungespeicherte Vorlage prüfen ändert nichts am Stand der Version
    const trial = await json<WorkshopTestReport>(await req("autor", "POST", `/api/workshop/blocks/${b.id}/test`, { template: EXAMPLE }));
    assert.equal(trial.ok, true, JSON.stringify(trial.issues));
    assert.equal((await json<WorkshopBlockDetail>(await req("autor", "GET", `/api/workshop/blocks/${b.id}`))).testOk, null);
    const report = await json<WorkshopTestReport>(await req("autor", "POST", `/api/workshop/blocks/${b.id}/test`, {}));
    assert.equal(report.ok, true);
    assert.ok(report.samples.length >= 1);
    assert.equal((await json<WorkshopBlockDetail>(await req("autor", "GET", `/api/workshop/blocks/${b.id}`))).testOk, true);
    // einreichen: Autor ja, Freigeben: Autor nein
    assert.equal((await json<WorkshopBlockDetail>(await req("autor", "POST", `/api/workshop/blocks/${b.id}/submit`))).status, "submitted");
    assert.equal((await req("autor", "POST", `/api/workshop/blocks/${b.id}/publish`, {})).status, 403);
    assert.equal(readyBlock(catalog, b.id), undefined);
    const live = await json<WorkshopBlockDetail>(await req("mod", "POST", `/api/workshop/blocks/${b.id}/publish`, {}));
    assert.equal(live.status, "published");
    assert.equal(live.publishedVersion, 1);
    // im Katalog, übbar, Aufgabe erzeugbar (readyBlock, Fabrik wie /api/assign)
    const entry = readyBlock(catalog, b.id);
    assert.ok(entry);
    assert.equal(entry.title, "Prozent");
    assert.deepEqual(entry.levels, [1, 2, 3]);
    assert.ok(makeTask(b.id, 1));
    assert.ok(content.isWorkshopBlock(b.id));
    // öffentlich sichtbar
    const bundle = await json<WorkshopPublishedBundle>(await req(null, "GET", "/api/workshop/published"));
    assert.deepEqual(bundle.blocks.map((x) => x.id), [b.id]);
    // Ergebnis einer Übungsrunde mit der Werkstatt-Übung wird gespeichert
    const saved = await req("kind", "POST", "/api/results", { kind: "block", blockId: b.id, level: 1, items: [{ level: 1, outcome: "first" }, { level: 1, outcome: "second" }] });
    assert.equal(saved.status, 200, await saved.clone().text());
    // freigegeben gewesene Übung darf nicht mehr gelöscht werden
    assert.equal((await req("autor", "DELETE", `/api/workshop/blocks/${b.id}`)).status, 409);
    // Zurückziehen
    const down = await json<WorkshopBlockDetail>(await req("mod", "POST", `/api/workshop/blocks/${b.id}/unpublish`, {}));
    assert.equal(down.status, "archived");
    assert.equal(down.publishedVersion, null);
    assert.equal(readyBlock(catalog, b.id), undefined);
    // im Katalog nur noch als zurückgezogene Übung: Titel bleibt sichtbar, üben und zuweisen geht nicht
    assert.equal(catalog.get(b.id)?.withdrawn, true);
    assert.equal(catalog.get(b.id)?.ready, false);
    assert.match(catalog.get(b.id)?.title ?? "", /Prozent \(zurückgezogen\)/);
    assert.equal(content.isWorkshopBlock(b.id), false);
    assert.deepEqual((await json<WorkshopPublishedBundle>(await req(null, "GET", "/api/workshop/published"))).blocks, []);
    // Entwurf löschen
    assert.equal((await req("autor", "DELETE", `/api/workshop/blocks/${bad.id}`)).status, 200);
    assert.equal(get(db, "SELECT 1 FROM workshop_blocks WHERE id = ?", bad.id), undefined);
  } finally { cleanup(ids); }
});

test("Ersatz einer eingebauten ID: nur Admin, Freigabe ersetzt den Generator, Zurückziehen stellt ihn wieder her", async () => {
  const { req, json } = world();
  const builtin = content.getBuiltinBlockDef(BUILTIN);
  assert.ok(builtin, "Testblock fehlt: " + BUILTIN);
  const before = JSON.stringify(makeTask(BUILTIN, 1, 5));
  try {
    assert.equal((await req("autor", "POST", "/api/workshop/blocks", { title: "x", fromBuiltin: BUILTIN, replace: true })).status, 403);
    assert.equal((await req("mod", "POST", "/api/workshop/blocks", { title: "x", fromBuiltin: BUILTIN })).status, 403);
    const copy = await json<WorkshopBlockDetail>(await req("admin", "POST", "/api/workshop/blocks", { title: "Ersatz", fromBuiltin: BUILTIN, replace: true }), 201);
    assert.equal(copy.id, BUILTIN);
    assert.equal(copy.replaces, true);
    assert.ok(copy.sectionId);
    assert.equal((await req("admin", "POST", "/api/workshop/blocks", { title: "Nochmal", fromBuiltin: BUILTIN, replace: true })).status, 409);
    assert.equal((await req("topics", "PUT", `/api/workshop/blocks/${BUILTIN}/section`, { sectionId: SECTION })).status, 404); // Themen-Moderation sieht fremde Entwürfe nicht
    // Vorlage aus der eingebauten Übung: je Stufe eine feste Aufgabe, ohne Variablen
    const tpl = copy.template as { vars: object; levels: Record<string, { task: { steps: unknown[] } }> };
    assert.deepEqual(tpl.vars, {});
    assert.ok(Object.values(tpl.levels).every((l) => l.task.steps.length >= 1));
    // abweichender Text zum Erkennen des Ersatzes
    // feste Werte reichen dem strengeren Prüflauf nicht (mind. 5 verschiedene Aufgaben je Stufe): Beispiel-Vorlage mit allen Stufen
    const edited = JSON.parse(JSON.stringify(EXAMPLE).replace(/"instruction":"/g, '"instruction":"ERSATZ-'));
    await json<WorkshopBlockDetail>(await req("admin", "PUT", `/api/workshop/blocks/${BUILTIN}`, { template: edited }));
    await json<WorkshopBlockDetail>(await req("admin", "POST", `/api/workshop/blocks/${BUILTIN}/publish`, { version: 2 }));
    assert.match(JSON.stringify(makeTask(BUILTIN, 1, 5)), /ERSATZ-/);
    assert.ok(readyBlock(catalog, BUILTIN));
    assert.equal(content.isWorkshopBlock(BUILTIN), false); // Ersatz ist keine neue Übung
    await json<WorkshopBlockDetail>(await req("admin", "POST", `/api/workshop/blocks/${BUILTIN}/unpublish`, {}));
    assert.equal(JSON.stringify(makeTask(BUILTIN, 1, 5)), before);
    assert.ok(readyBlock(catalog, BUILTIN), "eingebaute Übung bleibt im Katalog");
  } finally { cleanup([BUILTIN]); }
});

test("Abschnitte: Themen-Moderation legt an, sie erscheinen im Katalog, Übung verschieben, Löschen nur ohne Übungen", async () => {
  const { req, json } = world();
  const ids: string[] = [];
  const sections: string[] = [];
  try {
    assert.equal((await req("autor", "POST", "/api/workshop/sections", { chapterId: CHAPTER, afterId: SECTION, title: "Neu" })).status, 403);
    assert.equal((await req("topics", "POST", "/api/workshop/sections", { chapterId: "gibt-es-nicht", afterId: null, title: "Neu" })).status, 400);
    const section = await json<{ id: string; title: string }>(await req("topics", "POST", "/api/workshop/sections", { chapterId: CHAPTER, afterId: SECTION, title: "Mein Thema" }), 201);
    sections.push(section.id);
    const chapter = content.books[0].chapters[0];
    assert.equal(chapter.sections[1].id, section.id);
    assert.deepEqual((await json<{ id: string }[]>(await req("autor", "GET", "/api/workshop/sections"))).map((s) => s.id), [section.id]);
    const b = await json<WorkshopBlockDetail>(await req("autor", "POST", "/api/workshop/blocks", { title: "Prozent", sectionId: SECTION, template: EXAMPLE }), 201);
    ids.push(b.id);
    await json(await req("autor", "POST", `/api/workshop/blocks/${b.id}/submit`));
    await json<WorkshopBlockDetail>(await req("mod", "POST", `/api/workshop/blocks/${b.id}/publish`, { version: 1 }));
    assert.equal(content.locateBlock(b.id)?.section.id, SECTION);
    assert.equal((await req("autor", "PUT", `/api/workshop/blocks/${b.id}/section`, { sectionId: section.id })).status, 403);
    const moved = await json<WorkshopBlockDetail>(await req("topics", "PUT", `/api/workshop/blocks/${b.id}/section`, { sectionId: section.id }));
    assert.equal(moved.sectionId, section.id);
    assert.equal(content.locateBlock(b.id)?.section.id, section.id);
    assert.equal(catalog.get(b.id)?.sectionTitle, "Mein Thema");
    assert.equal((await req("topics", "DELETE", `/api/workshop/sections/${section.id}`)).status, 409);
    const renamed = await json<{ title: string }>(await req("topics", "PATCH", `/api/workshop/sections/${section.id}`, { title: "Anderes Thema" }));
    assert.equal(renamed.title, "Anderes Thema");
    const bundle = await json<WorkshopPublishedBundle>(await req(null, "GET", "/api/workshop/published"));
    assert.deepEqual(bundle.sections.map((s) => s.id), [section.id]);
    await json(await req("topics", "PUT", `/api/workshop/blocks/${b.id}/section`, { sectionId: SECTION }));
    await json(await req("mod", "POST", `/api/workshop/blocks/${b.id}/unpublish`, {}));
    await req("autor", "DELETE", `/api/workshop/blocks/${b.id}`); // freigegeben gewesen → bleibt
    assert.equal((await req("topics", "DELETE", `/api/workshop/sections/${section.id}`)).status, 200);
    sections.length = 0;
    assert.ok(!chapter.sections.some((s) => s.id === section.id));
  } finally { cleanup(ids, sections); }
});

test("MCP: Werkzeuge werkstatt_* mit denselben Rechten, Prüflauf, Freigabe", async () => {
  const { app, req, json, users } = world();
  const ids: string[] = [];
  const connect = async (who: "autor" | "mod" | "lehrer") => {
    await req("admin", "PUT", `/api/admin/mcp-roles/${users[who].id}`, { hasRole: true });
    const res = await req(who, "POST", "/api/mcp/tokens", { label: "Claude", scopes: ["lesen", "bearbeiten"] });
    const token = (await json<McpTokenCreated>(res, 201)).token;
    const client = new Client({ name: "test", version: "1.0.0" });
    await client.connect(new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
      fetch: async (url, init) => app.request(String(url), init as RequestInit),
    }));
    return client;
  };
  const call = async (client: Client, name: string, args: Record<string, unknown> = {}) => {
    const result = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: { text: string }[] };
    const text = result.content[0].text;
    return { error: result.isError === true, text, data: result.isError ? null : JSON.parse(text.slice(text.indexOf("\n") + 1)) };
  };
  try {
    const lehrer = await connect("lehrer");
    assert.ok(!(await lehrer.listTools()).tools.some((t) => t.name.startsWith("werkstatt_")), "ohne Recht keine Werkstatt-Werkzeuge");
    const autor = await connect("autor");
    const names = (await autor.listTools()).tools.map((t) => t.name);
    for (const n of ["werkstatt_format", "werkstatt_auflisten", "werkstatt_lesen", "werkstatt_anlegen", "werkstatt_speichern", "werkstatt_testen", "werkstatt_einreichen", "werkstatt_freigeben", "werkstatt_zurueckziehen", "werkstatt_kommentieren", "werkstatt_abschnitte"]) assert.ok(names.includes(n), n);
    const format = await call(autor, "werkstatt_format");
    assert.match(format.data.format, /Aufgaben-Werkstatt/);
    const sections = await call(autor, "werkstatt_abschnitte", { jahrgang: 5 });
    assert.ok(sections.data.kapitel.length > 0);
    const created = await call(autor, "werkstatt_anlegen", { titel: "Prozent MCP", abschnitt: SECTION, vorlage: EXAMPLE });
    assert.equal(created.error, false, created.text);
    const id = created.data.id as string;
    ids.push(id);
    const tested = await call(autor, "werkstatt_testen", { id });
    assert.equal(tested.data.ok, true, tested.text);
    assert.equal((await call(autor, "werkstatt_testen", { id, vorlage: { format: 1, title: "x", levels: { "1": {} } } })).data.ok, false);
    assert.equal((await call(autor, "werkstatt_freigeben", { id })).error, true);
    assert.equal((await call(autor, "werkstatt_einreichen", { id })).data.stand, "submitted");
    assert.equal((await call(autor, "werkstatt_lesen", { id })).data.kommentare, 0);
    assert.equal((await call(autor, "werkstatt_kommentieren", { id, text: "Fertig." })).error, false);
    const mod = await connect("mod");
    assert.equal((await call(mod, "werkstatt_auflisten", { stand: "submitted" })).data.uebungen.length, 1);
    const published = await call(mod, "werkstatt_freigeben", { id });
    assert.equal(published.data.stand, "published");
    assert.ok(readyBlock(catalog, id));
    assert.equal((await call(mod, "werkstatt_zurueckziehen", { id })).data.stand, "archived");
    assert.equal(readyBlock(catalog, id), undefined);
  } finally { cleanup(ids); }
});
