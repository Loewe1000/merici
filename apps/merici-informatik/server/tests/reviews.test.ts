// Tests: Prüfung der Aufgaben in Merici Informatik (wie in Mathe, @schule/kern/server/reviews.ts) mit dem Recht „Aufgaben prüfen“.
// Nur Admins und Lehrkräfte mit dem Recht prüfen (auch Entwürfe), nur Admins vergeben das Recht und veröffentlichen;
// die Entwurfsliste zeigt den Prüfstand (Bücher, nicht Kurse); Jahrgänge 12 (Q1) und 13 (Q2) bleiben getrennt.
// npx tsx --test server/tests/reviews.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { loadBlockCatalog, loadTaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { readPublished } from "@schule/kern/server/entwurf.ts";
import type { EntwurfListe } from "@schule/kern/src/shared/entwurf.ts";
import type { ReviewOverview, ReviewUnit } from "@schule/kern/src/shared/review.ts";
import type { RightEntry, RoleOverviewEntry, User } from "../../src/shared/api-types.ts";
import * as content from "../../src/content/index.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};

const chapterOf = (id: string) => content.books.flatMap((book) => book.chapters).find((chapter) => chapter.id === id)!;
const withDef = (chapterId: string, section?: string) => chapterOf(chapterId).sections.filter((s) => !section || s.number === section).flatMap((s) => s.blocks).filter((b) => content.getBlockDef(b.id));
const DRAFT_BLOCK = withDef("codier-1", "1.11")[0];
const LIVE_BLOCK = withDef("codier-1", "1.1")[0];
assert.ok(DRAFT_BLOCK && LIVE_BLOCK, "Testübungen mit Generator");

const makeTask = await loadTaskFactory();

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `nutrotto_session=${id}`;
}

type Who = "admin" | "pruefer" | "lehrer" | "kind";
async function world() {
  const db = openDatabase(":memory:");
  const catalog = await loadBlockCatalog(readPublished(db));
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["chef.admin"] }, secret: "geheim", catalog, makeTask });
  const g = { "1": { id: 1, uuid: "grp-10a", act: "klasse.10a", name: "Klasse 10a" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean) => provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g }, options).user;
  const users = {
    admin: mk("a", "Chef Admin", "chef.admin", true), pruefer: mk("p", "Paul Prüfer", "paul.pruefer", true),
    lehrer: mk("l", "Lena Lehrerin", "lena.lehrer", true), kind: mk("s", "Lina Kranich", "lina.kranich", false),
  };
  const cookie = Object.fromEntries(Object.entries(users).map(([k, u]) => [k, sessionFor(db, u.id)])) as Record<Who, string>;
  const req = (who: Who | null, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(res: Response, status = 200): Promise<T> => { const text = await res.text(); assert.equal(res.status, status, text); return JSON.parse(text) as T; };
  const round = (who: Who, blockId: string) => {
    const lv = content.getBlockDef(blockId)!.levels[0];
    return req(who, "POST", "/api/results", { kind: "block", blockId, level: lv, items: [{ level: lv, outcome: "first" }, { level: lv, outcome: "first" }, { level: lv, outcome: "first" }] });
  };
  return { db, catalog, users, req, json, round };
}

test("Recht „Aufgaben prüfen“: nur Admins vergeben; danach Reiter, Entwürfe testen, aber nicht veröffentlichen", async () => {
  const w = await world();
  // ohne Recht: alles zu
  assert.equal((await w.req("pruefer", "GET", "/api/admin/reviews")).status, 403);
  assert.equal((await w.req("kind", "GET", "/api/admin/reviews")).status, 403);
  assert.equal((await w.req("pruefer", "GET", "/api/admin/content/drafts")).status, 403);
  assert.equal((await w.round("pruefer", DRAFT_BLOCK.id)).status, 400, "Entwurf ohne Recht nicht übbar");
  // nur Admins vergeben
  assert.equal((await w.req("lehrer", "PUT", `/api/admin/roles/${w.users.pruefer.id}`, { role: "review", granted: true })).status, 403);
  const roles = await w.json<RoleOverviewEntry[]>(await w.req("admin", "PUT", `/api/admin/roles/${w.users.pruefer.id}`, { role: "review", granted: true }));
  assert.deepEqual(roles.find((r) => r.teacherId === w.users.pruefer.id)?.roles, ["review"]);
  const rights = await w.json<RightEntry[]>(await w.req("admin", "GET", "/api/admin/rights?right=review"));
  assert.ok(rights.some((r) => r.teacherId === w.users.pruefer.id && r.granted));
  const me = await w.json<{ user: User } | User>(await w.req("pruefer", "GET", "/api/me"));
  const meUser = "user" in me ? me.user : me;
  assert.deepEqual(meUser.rights, ["review"]);
  // mit Recht: prüfen, Entwürfe sehen und testen
  assert.equal((await w.req("pruefer", "GET", "/api/admin/reviews")).status, 200);
  assert.notEqual((await w.round("pruefer", DRAFT_BLOCK.id)).status, 400, "Prüfer testet den Entwurf");
  const liste = await w.json<EntwurfListe>(await w.req("pruefer", "GET", "/api/admin/content/drafts"));
  assert.equal(liste.canPublish, false, "Prüfer veröffentlicht nicht");
  assert.equal((await w.req("pruefer", "POST", "/api/admin/content/publish", { kind: "block", id: DRAFT_BLOCK.id })).status, 403);
  // andere Admin-Bereiche bleiben zu
  assert.equal((await w.req("pruefer", "GET", "/api/admin/roles")).status, 403);
  // Lehrkraft ohne Recht weiter ohne Entwurf
  assert.equal((await w.round("lehrer", DRAFT_BLOCK.id)).status, 400);
});

test("Prüfen: Häkchen setzen, Stand und Prüfstand in der Entwurfsliste; Problem legt eine Meldung an", async () => {
  const w = await world();
  const level = content.getBlockDef(DRAFT_BLOCK.id)!.levels[0];
  const unit = await w.json<ReviewUnit>(await w.req("admin", "GET", `/api/admin/reviews/${DRAFT_BLOCK.id}/${level}`));
  assert.equal(unit.state, "ungeprueft");
  assert.equal(unit.grade, 11, "Einführungsphase");
  for (const aspect of ["task", "solution", "hints"]) {
    await w.json<ReviewUnit>(await w.req("admin", "PUT", `/api/admin/reviews/${DRAFT_BLOCK.id}/${level}/${aspect}`, { status: "ok" }));
  }
  const done = await w.json<ReviewUnit>(await w.req("admin", "GET", `/api/admin/reviews/${DRAFT_BLOCK.id}/${level}`));
  assert.equal(done.state, "geprueft");
  // Entwurfsliste: Prüfstand bei Übungen und Kapiteln, nicht bei Kursen
  const liste = await w.json<EntwurfListe>(await w.req("admin", "GET", "/api/admin/content/drafts"));
  const row = liste.entries.find((e) => e.kind === "block" && e.id === DRAFT_BLOCK.id)!;
  assert.ok(row.pruefstand && row.pruefstand.geprueft >= 1, "Prüfstand zählt die geprüfte Stufe");
  assert.ok(liste.entries.find((e) => e.kind === "chapter")?.pruefstand, "Kapitel mit Prüfstand");
  for (const e of liste.entries.filter((x) => x.kind === "course" || x.kind === "courseChapter")) assert.equal(e.pruefstand, undefined, `${e.id} ohne Prüfstand`);
  // Problem mit Meldung
  const problem = await w.json<ReviewUnit>(await w.req("admin", "PUT", `/api/admin/reviews/${LIVE_BLOCK.id}/${content.getBlockDef(LIVE_BLOCK.id)!.levels[0]}/hints`, { status: "problem", note: "Tipp 2 verrät die Lösung", ticket: true }));
  assert.equal(problem.state, "problem");
  const reportId = problem.aspects.find((a) => a.aspect === "hints")?.reportId;
  assert.ok(reportId && get(w.db, "SELECT 1 FROM reports WHERE id = ? AND category = 'hint'", reportId), "Meldung angelegt");
});

test("Übersicht: Jahrgänge 9 bis 13 getrennt, Filter 13 zeigt nur Q2", async () => {
  const w = await world();
  const all = await w.json<ReviewOverview>(await w.req("admin", "GET", "/api/admin/reviews"));
  const grades = all.grades.map((g) => g.grade);
  assert.ok(grades.includes(11), "Einführungsphase");
  for (const grade of [12, 13]) {
    if (!grades.includes(grade)) continue;
    const only = await w.json<ReviewOverview>(await w.req("admin", "GET", `/api/admin/reviews?grade=${grade}`));
    assert.ok(only.units.length > 0 && only.units.every((u) => u.grade === grade), `nur Jahrgang ${grade}`);
  }
});
