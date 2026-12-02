// Tests: Entwürfe in Merici Informatik mit den echten Marken (src/content/catalog.ts, src/content/kursEntwurf.ts).
// Kind und Lehrkraft ohne Admin-Recht sehen Entwurfs-Kapitel, -Übungen und -Kurse nicht (Runde, Kurskatalog, Kurszugang,
// Freigabe), Admins sehen und testen sie; Veröffentlichen (nur Admins) macht sie für alle sichtbar, Zurückziehen wieder nicht.
// npx tsx --test server/tests/entwurf.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { loadBlockCatalog, loadTaskFactory, readyBlock } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { readPublished } from "@schule/kern/server/entwurf.ts";
import type { EntwurfListe, EntwurfResult, PublishedList } from "@schule/kern/src/shared/entwurf.ts";
import * as content from "../../src/content/index.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};

const chapterOf = (id: string) => content.books.flatMap((book) => book.chapters).find((chapter) => chapter.id === id)!;
const withDef = (chapterId: string, section?: string) => chapterOf(chapterId).sections.filter((s) => !section || s.number === section).flatMap((s) => s.blocks).filter((b) => content.getBlockDef(b.id));
const DRAFT_CHAPTER_BLOCK = withDef("codier-2")[0];
const DRAFT_SECTION_BLOCK = withDef("codier-1", "1.11")[0];
const LIVE_BLOCK = withDef("codier-1", "1.1")[0];
assert.ok(DRAFT_CHAPTER_BLOCK && DRAFT_SECTION_BLOCK && LIVE_BLOCK, "Testübungen mit Generator");

const makeTask = await loadTaskFactory();

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `nutrotto_session=${id}`;
}

type Who = "admin" | "lehrer" | "kind";
async function world() {
  const db = openDatabase(":memory:");
  const catalog = await loadBlockCatalog(readPublished(db));
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, coursesOpenByDefault: true, adminAccounts: ["chef.admin"] }, secret: "geheim", catalog, makeTask });
  const g = { "1": { id: 1, uuid: "grp-10a", act: "klasse.10a", name: "Klasse 10a" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean) => provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g }, options).user;
  const users = { admin: mk("a", "Chef Admin", "chef.admin", true), lehrer: mk("l", "Lena Lehrerin", "lena.lehrer", true), kind: mk("s", "Lina Kranich", "lina.kranich", false) };
  const cookie = Object.fromEntries(Object.entries(users).map(([k, u]) => [k, sessionFor(db, u.id)])) as Record<Who, string>;
  const classId = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 10a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", users.lehrer.id, classId);
  const req = (who: Who | null, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(res: Response, status = 200): Promise<T> => { const text = await res.text(); assert.equal(res.status, status, text); return JSON.parse(text) as T; };
  const round = (who: Who, blockId: string) => {
    const lv = content.getBlockDef(blockId)!.levels[0];
    return req(who, "POST", "/api/results", { kind: "block", blockId, level: lv, items: [{ level: lv, outcome: "first" }, { level: lv, outcome: "first" }, { level: lv, outcome: "first" }] });
  };
  const publish = (who: Who, kind: string, id: string, route: "publish" | "unpublish" = "publish") => req(who, "POST", `/api/admin/content/${route}`, { kind, id });
  return { db, catalog, req, json, round, publish, classId };
}

interface Catalog { chapters: { id: string; universe?: string }[]; tasks: { id: string; course: string; chapterId?: string }[]; draftTaskIds?: string[] }
interface Access { access: { releasedTaskIds: string[]; draftTaskIds?: string[] } }

test("Aufgaben: Entwurfs-Kapitel und -Abschnitt gesperrt, Live-Übung nicht; Kind darf keine Runde, Admin testet", async () => {
  const w = await world();
  assert.equal(w.catalog.get(DRAFT_CHAPTER_BLOCK.id)?.draft, true);
  assert.equal(w.catalog.get(DRAFT_SECTION_BLOCK.id)?.draft, true);
  assert.equal(w.catalog.get(LIVE_BLOCK.id)?.draft, undefined);
  assert.equal(readyBlock(w.catalog, LIVE_BLOCK.id)?.id, LIVE_BLOCK.id);
  assert.equal((await w.round("kind", DRAFT_SECTION_BLOCK.id)).status, 400, "Kind: Entwurf nicht übbar");
  assert.equal((await w.round("lehrer", DRAFT_CHAPTER_BLOCK.id)).status, 400, "Lehrkraft ohne Recht „Aufgaben prüfen“ nicht");
  assert.notEqual((await w.round("admin", DRAFT_CHAPTER_BLOCK.id)).status, 400, "Admin testet");
  assert.equal((await w.round("kind", LIVE_BLOCK.id)).status < 400, true, "Live-Übung geht");
});

test("Liste: nur Admins; Bücher und Kurse; Veröffentlichen öffnet für alle, Zurückziehen sperrt wieder", async () => {
  const w = await world();
  assert.equal((await w.req("lehrer", "GET", "/api/admin/content/drafts")).status, 403);
  const liste = await w.json<EntwurfListe>(await w.req("admin", "GET", "/api/admin/content/drafts"));
  assert.equal(liste.canPublish, true);
  const keys = new Set(liste.entries.map((e) => `${e.kind}:${e.id}`));
  for (const key of ["chapter:codier-2", "chapter:jg9-1", "chapter:q2-3", `block:${DRAFT_SECTION_BLOCK.id}`, "course:haus", "course:netz", "course:ki", "courseChapter:welt-rakete-sicher"]) assert.ok(keys.has(key), key);
  assert.ok(!keys.has("chapter:codier-1"), "Kapitel 1 ist live");
  // Prüfstand (Prüfung der Aufgaben) bei Kapiteln und Übungen der Bücher, nicht bei Kursen
  assert.ok(liste.entries.filter((e) => e.kind === "chapter" || e.kind === "block").every((e) => e.pruefstand !== undefined), "Bücher mit Prüfstand");
  assert.ok(liste.entries.filter((e) => e.kind === "course" || e.kind === "courseChapter").every((e) => e.pruefstand === undefined), "Kurse ohne Prüfstand");

  assert.equal((await w.publish("lehrer", "chapter", "codier-2")).status, 403);
  assert.equal((await w.publish("admin", "chapter", "codier-1")).status, 400, "nicht markiert");
  assert.equal((await w.publish("admin", "course", "gibtsnicht")).status, 404);
  const done = await w.json<EntwurfResult>(await w.publish("admin", "chapter", "codier-2"));
  assert.deepEqual(done.published.chapters, ["codier-2"]);
  assert.equal(w.catalog.get(DRAFT_CHAPTER_BLOCK.id)?.ready, true, "Katalog neu gesperrt");
  assert.equal((await w.round("kind", DRAFT_CHAPTER_BLOCK.id)).status < 400, true, "Kind darf jetzt");
  await w.json(await w.publish("admin", "chapter", "codier-2", "unpublish"));
  assert.equal(w.catalog.get(DRAFT_CHAPTER_BLOCK.id)?.draft, true);
  assert.equal((await w.round("kind", DRAFT_CHAPTER_BLOCK.id)).status, 400);
});

test("Kurse: Entwürfe fehlen für Kind und Lehrkraft (Katalog, Zugang, Freigabe), Admin sieht sie markiert; nach Veröffentlichen für alle", async () => {
  const w = await world();
  const hausTasks = (cat: Catalog) => cat.tasks.filter((t) => t.course === "haus");
  const sicherTasks = (cat: Catalog) => cat.tasks.filter((t) => t.chapterId === "welt-rakete-sicher");
  for (const who of ["kind", "lehrer"] as const) {
    const cat = await w.json<Catalog>(await w.req(who, "GET", "/api/course?summary=1"));
    assert.equal(hausTasks(cat).length, 0, `${who}: kein Smarthaus`);
    assert.equal(sicherTasks(cat).length, 0, `${who}: kein Kapitel „sicher funken“`);
    assert.ok(cat.tasks.some((t) => t.course === "rakete"), `${who}: Raketenflug bleibt`);
    assert.equal(cat.draftTaskIds, undefined);
    const access = await w.json<Access>(await w.req(who, "GET", "/api/course/progress"));
    assert.ok(!access.access.releasedTaskIds.some((id) => id.startsWith("haus") || hausTasks(cat).some((t) => t.id === id)));
  }
  const adminCat = await w.json<Catalog>(await w.req("admin", "GET", "/api/course?summary=1"));
  assert.ok(hausTasks(adminCat).length > 0, "Admin sieht Smarthaus");
  assert.ok(sicherTasks(adminCat).length > 0);
  const drafts = new Set(adminCat.draftTaskIds ?? []);
  assert.ok(hausTasks(adminCat).every((t) => drafts.has(t.id)) && sicherTasks(adminCat).every((t) => drafts.has(t.id)), "markiert");
  const adminAccess = await w.json<Access>(await w.req("admin", "GET", "/api/course/progress"));
  assert.ok((adminAccess.access.draftTaskIds ?? []).length > 0);

  // Freigeben geht für Entwürfe nicht (auch nicht für Admins), für den Kurs mit Entwurfs-Kapitel schon
  assert.equal((await w.req("lehrer", "POST", `/api/classes/${w.classId}/course/releases`, { scope: "course", targetIds: ["haus"] })).status, 409);
  assert.equal((await w.req("lehrer", "POST", `/api/classes/${w.classId}/course/releases`, { scope: "chapter", targetIds: ["welt-rakete-sicher"] })).status, 409);
  assert.equal((await w.req("lehrer", "POST", `/api/classes/${w.classId}/course/releases`, { scope: "course", targetIds: ["rakete"] })).status, 201);

  await w.json<{ published: PublishedList }>(await w.publish("admin", "course", "haus"));
  const after = await w.json<Catalog>(await w.req("kind", "GET", "/api/course?summary=1"));
  assert.ok(hausTasks(after).length > 0, "nach Veröffentlichen sieht das Kind Smarthaus");
  assert.equal(sicherTasks(after).length, 0, "das andere bleibt Entwurf");
  assert.equal((await w.req("lehrer", "POST", `/api/classes/${w.classId}/course/releases`, { scope: "course", targetIds: ["haus"] })).status, 201);
});

test("Tabelle: alte Fassung (nur chapter/block) wird umgebaut, Zeilen bleiben", () => {
  const db = openDatabase(":memory:");
  db.exec(`CREATE TABLE content_published (kind TEXT NOT NULL CHECK (kind IN ('chapter', 'block')), id TEXT NOT NULL, published_at TEXT NOT NULL, published_by TEXT, PRIMARY KEY (kind, id));
    INSERT INTO content_published VALUES ('chapter', 'k1', '2026-11-01', NULL);`);
  const set = readPublished(db);
  assert.ok(set.chapters.has("k1"));
  run(db, "INSERT INTO content_published (kind, id, published_at, published_by) VALUES ('course', 'haus', '2026-11-18', NULL)");
  assert.equal(get<{ n: number }>(db, "SELECT count(*) AS n FROM content_published")!.n, 2);
});
