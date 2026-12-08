// Tests: Entwürfe in Merici Musik mit den echten Marken (src/content/catalog.ts: ENTWURF_KAPITEL, ENTWURF_ABSCHNITTE).
// Kind und Lehrkraft ohne Admin-Recht sehen Entwurfs-Kapitel und -Übungen nicht (Runde), Admins sehen und testen sie;
// Veröffentlichen (nur Admins) macht sie für alle sichtbar, Zurückziehen wieder nicht. Die Tests mit Entwurfs-Übungen werden
// übersprungen, solange in den Entwurfs-Kapiteln noch keine Übung mit Generator steht; als Live-Übung dient der Prüfkatalog.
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
import type { EntwurfListe, EntwurfResult } from "@schule/kern/src/shared/entwurf.ts";
import * as content from "../../src/content/index.ts";
import { TEST_BLOCKS } from "./support/test-catalog.ts";
import { ENTWURF_KAPITEL } from "../../src/content/catalog.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};

const chapterOf = (id: string) => content.books.flatMap((book) => book.chapters).find((chapter) => chapter.id === id);
const withDef = (chapterId: string, section?: string) => (chapterOf(chapterId)?.sections ?? []).filter((s) => !section || s.number === section).flatMap((s) => s.blocks).filter((b) => content.getBlockDef(b.id));
const DRAFT_CHAPTER = [...ENTWURF_KAPITEL].find((id) => chapterOf(id) && withDef(id).length > 0);
const DRAFT_CHAPTER_BLOCK = DRAFT_CHAPTER ? withDef(DRAFT_CHAPTER)[0] : undefined;
const LIVE_BLOCK = { id: TEST_BLOCKS[0] };
const SKIP = DRAFT_CHAPTER_BLOCK ? false : "noch keine Übung mit Generator in einem Entwurfs-Kapitel";

const makeTask = await loadTaskFactory();

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mu_session=${id}`;
}

type Who = "admin" | "lehrer" | "kind";
async function world() {
  const db = openDatabase(":memory:");
  const catalog = await loadBlockCatalog(readPublished(db));
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["chef.admin"] }, secret: "geheim", catalog, makeTask });
  const g = { "1": { id: 1, uuid: "grp-5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean) => provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g }, options).user;
  const users = { admin: mk("a", "Chef Admin", "chef.admin", true), lehrer: mk("l", "Lena Lehrerin", "lena.lehrer", true), kind: mk("s", "Lina Kranich", "lina.kranich", false) };
  const cookie = Object.fromEntries(Object.entries(users).map(([k, u]) => [k, sessionFor(db, u.id)])) as Record<Who, string>;
  const classId = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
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

test("Aufgaben: Entwurfs-Kapitel gesperrt, Live-Übung nicht; Kind darf keine Runde, Admin testet", { skip: SKIP }, async () => {
  const w = await world();
  const draft = DRAFT_CHAPTER_BLOCK!;
  assert.equal(w.catalog.get(draft.id)?.draft, true);
  assert.equal(w.catalog.get(LIVE_BLOCK.id)?.draft, undefined);
  assert.equal(readyBlock(w.catalog, LIVE_BLOCK.id)?.id, LIVE_BLOCK.id);
  assert.equal((await w.round("kind", draft.id)).status, 400, "Kind: Entwurf nicht übbar");
  assert.equal((await w.round("lehrer", draft.id)).status, 400, "Lehrkraft ohne Recht „Aufgaben prüfen“ nicht");
  assert.notEqual((await w.round("admin", draft.id)).status, 400, "Admin testet");
  assert.equal((await w.round("kind", LIVE_BLOCK.id)).status < 400, true, "Live-Übung geht");
});

test("Liste: nur Admins; Veröffentlichen öffnet für alle, Zurückziehen sperrt wieder", async () => {
  const w = await world();
  assert.equal((await w.req("lehrer", "GET", "/api/admin/content/drafts")).status, 403);
  const liste = await w.json<EntwurfListe>(await w.req("admin", "GET", "/api/admin/content/drafts"));
  assert.equal(liste.canPublish, true);
  const keys = new Set(liste.entries.map((e) => `${e.kind}:${e.id}`));
  for (const id of ENTWURF_KAPITEL) if (chapterOf(id)) assert.ok(keys.has(`chapter:${id}`), id);
  assert.ok(!keys.has("chapter:pruef-kapitel"), "der Prüfkatalog ist live");
  // Prüfstand (Prüfung der Aufgaben) bei Kapiteln und Übungen
  assert.ok(liste.entries.every((e) => e.pruefstand !== undefined), "Einträge mit Prüfstand");

  assert.equal((await w.publish("lehrer", "chapter", "jg5-1")).status, 403);
  assert.equal((await w.publish("admin", "chapter", "pruef-kapitel")).status, 400, "nicht markiert");
  if (!DRAFT_CHAPTER_BLOCK) return;
  const done = await w.json<EntwurfResult>(await w.publish("admin", "chapter", DRAFT_CHAPTER!));
  assert.deepEqual(done.published.chapters, [DRAFT_CHAPTER]);
  assert.equal(w.catalog.get(DRAFT_CHAPTER_BLOCK.id)?.ready, true, "Katalog neu gesperrt");
  assert.equal((await w.round("kind", DRAFT_CHAPTER_BLOCK.id)).status < 400, true, "Kind darf jetzt");
  await w.json(await w.publish("admin", "chapter", DRAFT_CHAPTER!, "unpublish"));
  assert.equal(w.catalog.get(DRAFT_CHAPTER_BLOCK.id)?.draft, true);
  assert.equal((await w.round("kind", DRAFT_CHAPTER_BLOCK.id)).status, 400);
});

test("Tabelle: alte Fassung (nur chapter/block) wird umgebaut, Zeilen bleiben", () => {
  const db = openDatabase(":memory:");
  db.exec(`CREATE TABLE content_published (kind TEXT NOT NULL CHECK (kind IN ('chapter', 'block')), id TEXT NOT NULL, published_at TEXT NOT NULL, published_by TEXT, PRIMARY KEY (kind, id));
    INSERT INTO content_published VALUES ('chapter', 'k1', '2026-11-01', NULL);`);
  const set = readPublished(db);
  assert.ok(set.chapters.has("k1"));
  assert.equal(get<{ n: number }>(db, "SELECT count(*) AS n FROM content_published")!.n, 1);
});
