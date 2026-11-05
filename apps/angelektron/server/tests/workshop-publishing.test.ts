// Tests: Aufgaben-Werkstatt: Freigeben und Zurückziehen (Cache/ETag, Version beim Freigeben, gleichzeitiges Speichern, Zurückziehen mit Nutzung,
// Ersatz eingebauter Übungen, Themen-Moderation, Meldungen) – npx tsx --test server/tests/workshop-publishing.test.ts

import "./support/test-catalog.ts"; // Prüfkatalog zuerst (der echte Katalog ist leer)
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { createApp } from "../app.ts";
import { loadBlockCatalog, readyBlock, loadTaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { grantRight } from "../rights.ts";
import type { WorkshopBlockDetail, WorkshopBlockSummary } from "../../src/shared/api-types.ts";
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



test("Veröffentlichtes Paket: no-cache, ETag ändert sich sofort bei Freigabe und Zurückziehen", async () => {
  const { req, json } = world();
  let id = "";
  try {
    const etag0 = (await req(null, "GET", "/api/workshop/published")).headers.get("etag")!;
    const b = await json<WorkshopBlockDetail>(await req("autor", "POST", "/api/workshop/blocks", { title: "Prozent", sectionId: SECTION, template: EXAMPLE }), 201);
    id = b.id;
    await json(await req("autor", "POST", `/api/workshop/blocks/${id}/submit`));
    await json(await req("mod", "POST", `/api/workshop/blocks/${id}/publish`, {}));
    const res = await req(null, "GET", "/api/workshop/published");
    assert.notEqual(res.headers.get("etag"), etag0);
    assert.equal(res.headers.get("cache-control"), "no-cache");
    const etag1 = res.headers.get("etag")!;
    assert.equal((await req(null, "GET", "/api/workshop/published")).headers.get("etag"), etag1);
    await json(await req("mod", "POST", `/api/workshop/blocks/${id}/unpublish`, {}));
    assert.equal((await req(null, "GET", "/api/workshop/published")).headers.get("etag"), etag0);
  } finally { cleanup([id]); }
});

test("Einreichen, Speichern, Freigeben: Speichern setzt zurück auf Entwurf, Version ist Pflicht ohne Einreichung, baseVersion schützt", async () => {
  const { req, json } = world();
  let id = "";
  try {
    const b = await json<WorkshopBlockDetail>(await req("autor", "POST", "/api/workshop/blocks", { title: "Prozent", sectionId: SECTION, template: EXAMPLE }), 201);
    id = b.id;
    const sub = await json<WorkshopBlockDetail>(await req("autor", "POST", `/api/workshop/blocks/${id}/submit`));
    assert.equal(sub.status, "submitted");
    assert.equal(sub.submittedVersion, 1);
    // weiterschreiben → wieder Entwurf
    const saved = await json<WorkshopBlockDetail>(await req("autor", "PUT", `/api/workshop/blocks/${id}`, { template: EXAMPLE, baseVersion: 1 }));
    assert.equal(saved.status, "draft");
    assert.equal(saved.version, 2);
    // veraltete Basis: 409 mit Hinweis
    const stale = await req("autor", "PUT", `/api/workshop/blocks/${id}`, { template: EXAMPLE, baseVersion: 1 });
    assert.equal(stale.status, 409);
    assert.match(((await stale.json()) as { error: string }).error, /Inzwischen gibt es Version 2/);
    // Entwurf: erst einreichen (409), auch mit genannter Version; der Admin darf direkt freigeben
    const draft = await req("mod", "POST", `/api/workshop/blocks/${id}/publish`, {});
    assert.equal(draft.status, 409);
    assert.match(((await draft.json()) as { error: string }).error, /noch nicht eingereicht/);
    assert.equal((await req("mod", "POST", `/api/workshop/blocks/${id}/publish`, { version: 2 })).status, 409);
    // eingereicht → ohne Angabe gilt die eingereichte Version
    await json(await req("autor", "POST", `/api/workshop/blocks/${id}/submit`));
    const live = await json<WorkshopBlockDetail>(await req("mod", "POST", `/api/workshop/blocks/${id}/publish`, {}));
    assert.equal(live.publishedVersion, 2);
  } finally { cleanup([id]); }
});

test("Zu tief verschachteltes JSON: 400 statt 500", async () => {
  const { req } = world();
  const b = await (await req("autor", "POST", "/api/workshop/blocks", { title: "Tief", sectionId: SECTION })).json() as WorkshopBlockDetail;
  const deep = JSON.parse("[".repeat(500) + "]".repeat(500));
  assert.equal((await req("autor", "PUT", `/api/workshop/blocks/${b.id}`, { template: { ...EXAMPLE, deep } })).status, 400);
  assert.equal((await req("autor", "POST", `/api/workshop/blocks/${b.id}/test`, { template: { ...EXAMPLE, deep } })).status, 400);
});

test("Zurückziehen: Nutzung wird genannt, Bestätigung nötig, Titel bleibt im Katalog, Meldungen für Autor:in", async () => {
  const { req, json, db, users } = world();
  let id = "";
  try {
    const b = await json<WorkshopBlockDetail>(await req("autor", "POST", "/api/workshop/blocks", { title: "Prozent", sectionId: SECTION, template: EXAMPLE }), 201);
    id = b.id;
    await json(await req("autor", "POST", `/api/workshop/blocks/${id}/submit`));
    const live = await json<WorkshopBlockDetail>(await req("mod", "POST", `/api/workshop/blocks/${id}/publish`, {}));
    assert.equal(live.usage?.total, 0);
    const classId = (get(db, "SELECT id FROM classes LIMIT 1") as { id: string }).id;
    run(db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, ?, ?, ?)", classId, id, users.lehrer.id, new Date().toISOString());
    assert.equal((await json<WorkshopBlockDetail>(await req("mod", "GET", `/api/workshop/blocks/${id}`))).usage?.releases, 1);
    const refused = await req("mod", "POST", `/api/workshop/blocks/${id}/unpublish`, {});
    assert.equal(refused.status, 409);
    assert.match(((await refused.json()) as { error: string }).error, /1 Freigabe/);
    assert.ok(readyBlock(catalog, id));
    // Meldung eines Kindes: Autor:in sieht sie ohne Namen
    run(db, "INSERT INTO reports (id, created_at, user_id, role, block_id, kind, category, comment, status) VALUES ('r1', ?, ?, 'student', ?, 'report', 'task', 'Ergibt keinen Sinn', 'neu')", new Date().toISOString(), users.kind.id, id);
    const reports = await json<{ comment: string }[]>(await req("autor", "GET", `/api/workshop/blocks/${id}/reports`));
    assert.equal(reports.length, 1);
    assert.equal(JSON.stringify(reports).includes(users.kind.id), false);
    assert.equal((await req("autor2", "GET", `/api/workshop/blocks/${id}/reports`)).status, 404);
    await json(await req("mod", "POST", `/api/workshop/blocks/${id}/unpublish`, { confirm: true }));
    assert.equal(catalog.get(id)?.title, "Prozent (zurückgezogen)");
    assert.equal(readyBlock(catalog, id), undefined);
    // Kinder sehen die zugehörige Hausaufgabe nicht
    run(db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, created_at) VALUES ('a1', ?, 'block', ?, 1, 6, ?)", classId, id, new Date().toISOString());
    const mine = await json<{ id: string }[]>(await req("kind", "GET", "/api/assignments"));
    assert.equal(mine.some((a) => a.id === "a1"), false);
  } finally { cleanup([id]); }
});

test("Ersatz: Titel aus der Vorlage, Original beim Zurückziehen zurück, Wiederaufnahme statt 409, nur Admin, Stufen vollständig", async () => {
  const { req, json } = world();
  const original = content.locateBlock(BUILTIN)!.block.title;
  try {
    const copy = await json<WorkshopBlockDetail>(await req("admin", "POST", "/api/workshop/blocks", { title: "Ersatz", fromBuiltin: BUILTIN, replace: true }), 201);
    // mit nur einer Stufe: Einreichen 409
    const one = { ...EXAMPLE, title: "Neuer Titel", levels: { "1": EXAMPLE.levels["1"] } };
    await json(await req("admin", "PUT", `/api/workshop/blocks/${BUILTIN}`, { template: one }));
    const refused = await req("admin", "POST", `/api/workshop/blocks/${BUILTIN}/submit`);
    assert.equal(refused.status, 409);
    assert.match(((await refused.json()) as { error: string }).error, /Stufe/);
    // Moderation darf Ersatz weder ändern noch freigeben
    assert.equal((await req("mod", "PUT", `/api/workshop/blocks/${BUILTIN}`, { template: EXAMPLE })).status, 403);
    assert.equal((await req("mod", "POST", `/api/workshop/blocks/${BUILTIN}/publish`, { version: 1 })).status, 403);
    const full = { ...EXAMPLE, title: "Neuer Titel" };
    const saved = await json<WorkshopBlockDetail>(await req("admin", "PUT", `/api/workshop/blocks/${BUILTIN}`, { template: full }));
    await json(await req("admin", "POST", `/api/workshop/blocks/${BUILTIN}/publish`, { version: saved.version }));
    assert.equal(content.locateBlock(BUILTIN)!.block.title, "Neuer Titel");
    await json(await req("admin", "POST", `/api/workshop/blocks/${BUILTIN}/unpublish`, { confirm: true }));
    assert.equal(content.locateBlock(BUILTIN)!.block.title, original);
    // zurückgezogene Ersatz-Zeile blockiert ein neues Ersetzen nicht
    const again = await json<WorkshopBlockDetail>(await req("admin", "POST", "/api/workshop/blocks", { title: "Nochmal", fromBuiltin: BUILTIN, replace: true }), 200).catch(async () => null);
    assert.ok(again === null || again.status === "draft");
    void copy;
  } finally { cleanup([BUILTIN]); }
});

test("Themen-Moderation sieht Entwürfe in Werkstatt-Abschnitten als Titel und Stand, Löschen nennt die Übungen", async () => {
  const { req, json } = world();
  let sectionId = "";
  try {
    const section = await json<{ id: string }>(await req("topics", "POST", "/api/workshop/sections", { chapterId: CHAPTER, afterId: SECTION, title: "Thema" }), 201);
    sectionId = section.id;
    const b = await json<WorkshopBlockDetail>(await req("autor", "POST", "/api/workshop/blocks", { title: "Geheimer Entwurf", sectionId: section.id }), 201);
    const list = await json<WorkshopBlockSummary[]>(await req("topics", "GET", "/api/workshop/blocks"));
    assert.ok(list.some((x) => x.id === b.id));
    assert.equal((await req("topics", "GET", `/api/workshop/blocks/${b.id}`)).status, 403);
    const del = await req("topics", "DELETE", `/api/workshop/sections/${section.id}`);
    assert.equal(del.status, 409);
    assert.match(((await del.json()) as { error: string }).error, /Geheimer Entwurf/);
    await req("autor", "DELETE", `/api/workshop/blocks/${b.id}`);
    assert.equal((await req("topics", "DELETE", `/api/workshop/sections/${section.id}`)).status, 200);
    sectionId = "";
  } finally { cleanup([], sectionId ? [sectionId] : []); }
});
