// Tests: Spiele am Server von Merici Musik: Ergebnisse (game_results, Route aus dem Kern), Katalog (knobeln), Entwürfe (hasTasks)
// und die Filter im Lernstand. Das Test-Spiel wird hier angemeldet und in ein Prüfbuch gehängt; die echte Spielliste bleibt unberührt.
// npx tsx --test server/tests/spiele-anbindung.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { registriereSpiele } from "@schule/kern/src/spiele";
import { createApp } from "../app.ts";
import { buildCatalog, loadBlockCatalog, loadTaskFactory, readyBlock, type CatalogBlock } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { classChapters, kidChapterDefs, recentOf, type Ctx, type KidData } from "../lernstand.ts";
import { readPublished } from "@schule/kern/server/entwurf.ts";
import type { EntwurfListe } from "@schule/kern/src/shared/entwurf.ts";
import * as content from "../../src/content/index.ts";
import { spielAbschnittFuer } from "../../src/content/musik/spielkatalog.ts";

const BLOCK = "spiel-testserver";
const SPIEL = "testserver";
const BLOCK_ENTWURF = "spiel-testserver-entwurf";
registriereSpiele([
  { block: BLOCK, solo: { id: SPIEL, titel: "Testspiel", kurz: "Nur für den Test.", stufen: { 1: "a", 2: "b", 3: "c" }, ziel: "z" } },
  { block: BLOCK_ENTWURF, solo: { id: SPIEL + "-entwurf", titel: "Entwurfsspiel", kurz: "Nur für den Test.", stufen: { 1: "a", 2: "b", 3: "c" }, ziel: "z" } },
]);
content.addBook({
  id: "ts", title: "Testbuch Spiele", grade: 5,
  chapters: [
    { id: "ts-1", number: "91", title: "Nur Spiele", sections: [spielAbschnittFuer("ts-1", [{ kapitel: "ts-1", bloecke: [BLOCK] }])!] },
    { id: "ts-2", number: "92", title: "Nur Spiele, Entwurf", entwurf: true, sections: [spielAbschnittFuer("ts-2", [{ kapitel: "ts-2", bloecke: [BLOCK_ENTWURF] }])!] },
  ],
});

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const makeTask = await loadTaskFactory();

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mu_session=${id}`;
}

type Who = "admin" | "kind" | "kind2";
async function world() {
  const db = openDatabase(":memory:");
  const catalog = await loadBlockCatalog(readPublished(db));
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["chef.admin"] }, secret: "geheim", catalog, makeTask });
  const g = { "1": { id: 1, uuid: "grp-5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean) => provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g }, options).user;
  const users = { admin: mk("a", "Chef Admin", "chef.admin", true), kind: mk("s", "Lina Kranich", "lina.kranich", false), kind2: mk("t", "Tom Kranich", "tom.kranich", false) };
  const cookie = Object.fromEntries(Object.entries(users).map(([k, u]) => [k, sessionFor(db, u.id)])) as Record<Who, string>;
  const req = (who: Who | null, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(res: Response, status = 200): Promise<T> => { const text = await res.text(); assert.equal(res.status, status, text); return JSON.parse(text) as T; };
  return { db, catalog, req, json, users };
}

test("Katalog: Spiel-Blöcke tragen knobeln und sind auf dem Server nicht übbar (nicht zuweisbar)", async () => {
  const w = await world();
  const entry = w.catalog.get(BLOCK)!;
  assert.equal(entry.knobeln, true);
  assert.equal(entry.ready, false, "kein Generator: wie in Mathe nicht ready");
  assert.equal(readyBlock(w.catalog, BLOCK), undefined);
  assert.equal(entry.chapter, "91");
  assert.equal(entry.section, "");
  assert.equal(entry.sectionTitle, "Knobeln und Spielen");
  assert.equal(entry.title, "Spiel: Testspiel");
  assert.deepEqual(entry.levels, [1, 2, 3]);
  // normale Übungen tragen das Feld nicht
  const normal = [...w.catalog.values()].find((b) => b.id !== BLOCK && b.id !== BLOCK_ENTWURF && b.ready);
  if (normal) assert.equal(normal.knobeln, undefined);
});

test("Sichtbarkeit (b)/(c): ein Buch nur mit Spielabschnitt steht im Katalog und in den Büchern der Kinder", async () => {
  const w = await world();
  assert.ok(content.books.some((b) => b.id === "ts"));
  const sammel = buildCatalog(content.books, content.getBlockDef);
  assert.equal(sammel.get(BLOCK)?.knobeln, true);
  assert.equal(sammel.get(BLOCK)?.bookId, "ts");
  // Kinder: die Übung des veröffentlichten Kapitels ist spielbar, die des Entwurfs-Kapitels nicht (Browser: isReady)
  assert.equal(content.isReady(BLOCK), true);
  assert.equal(content.isReady(BLOCK_ENTWURF), false);
  assert.equal(w.catalog.get(BLOCK_ENTWURF)?.knobeln, true);
});

test("Spiele-Route aus dem Kern: Ergebnis speichern, Sterne lesen, nur für Angemeldete, unbekanntes Spiel abgelehnt", async () => {
  const w = await world();
  assert.equal((await w.req(null, "POST", "/api/spiele/ergebnis", { spiel: SPIEL, variante: "stufen", stufe: 1, gewonnen: true })).status, 401);
  const leer = await w.json<{ sterne: Record<string, number> }>(await w.req("kind", "GET", `/api/spiele/bestwerte?spiel=${SPIEL}`));
  assert.deepEqual(leer.sterne, {});
  await w.json(await w.req("kind", "POST", "/api/spiele/ergebnis", { spiel: SPIEL, variante: "stufen", stufe: 2, gewonnen: false }));
  const nach = await w.json<{ sterne: Record<string, number> }>(await w.req("kind", "POST", "/api/spiele/ergebnis", { spiel: SPIEL, variante: "stufen", stufe: 2, gewonnen: true }));
  assert.deepEqual(nach.sterne, { stufen: 2 });
  const andere = await w.json<{ sterne: Record<string, number> }>(await w.req("kind2", "GET", `/api/spiele/bestwerte?spiel=${SPIEL}`));
  assert.deepEqual(andere.sterne, {}, "ein anderes Kind sieht die Sterne nicht");
  assert.equal((await w.req("kind", "POST", "/api/spiele/ergebnis", { spiel: "gibt-es-nicht", variante: "stufen", stufe: 1, gewonnen: true })).status, 400);
  assert.equal((await w.req("kind", "POST", "/api/spiele/ergebnis", { spiel: SPIEL, variante: "falsch", stufe: 1, gewonnen: true })).status, 400);
  const zeilen = all<{ game: string; level: number; won: number }>(w.db, "SELECT game, level, won FROM game_results WHERE user_id = ? ORDER BY created_at", w.users.kind.id);
  assert.deepEqual(zeilen.map((z) => [z.game, z.level, z.won]), [[SPIEL, 2, 0], [SPIEL, 2, 1]]);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results")?.n, 0, "Spiele schreiben keine Übungsrunden");
});

test("Entwürfe: hasTasks zählt das Spiel als Übung des Entwurfs-Kapitels", async () => {
  const w = await world();
  const liste = await w.json<EntwurfListe>(await w.req("admin", "GET", "/api/admin/content/drafts"));
  const kapitel = liste.entries.find((e) => e.kind === "chapter" && e.id === "ts-2");
  assert.ok(kapitel, "Entwurfs-Kapitel mit nur einem Spiel steht in der Liste");
  assert.equal(kapitel!.blocks, 1);
});

// --- Lernstand-Filter (d): ein Spiel zählt weder für Kapitel noch für Berichte, auch wenn es als „ready“ im Katalog stünde ---

function fakeCtx(catalog: ReadonlyMap<string, CatalogBlock>, kidId: string, distributed: string[] = []): Ctx {
  const items: KidData["items"] = new Map([[BLOCK, [{ at: new Date().toISOString(), level: 1, outcome: "first" } as never]]]);
  return {
    catalog, now: new Date(), today: "2026-12-09", classId: "k", className: "5a", students: [{ id: kidId, name: "K", hasLoggedIn: true, createdAt: "2026-01-01" }],
    data: new Map([[kidId, { items, rounds: [] }]]), mastered: new Map(), masteredAt: new Map(), distributed, homeworkByBlock: {}, units: [], focusChapter: "91",
  } as unknown as Ctx;
}

test("Lernstand (d): Spiele erscheinen nicht in Kapiteln, auch nicht als frei Geübtes oder bei „Kapitel im Blick“", async () => {
  const w = await world();
  const bereit = new Map([...w.catalog].map(([id, b]) => [id, id === BLOCK ? { ...b, ready: true } : b]));
  assert.equal(bereit.get(BLOCK)!.ready && bereit.get(BLOCK)!.knobeln, true);
  const ctx = fakeCtx(bereit, "kid1");
  assert.ok(!classChapters(ctx, null).some((c) => c.sections.some((s) => s.blocks.some((b) => b.id === BLOCK))), "Klasse");
  assert.ok(!kidChapterDefs(ctx, "kid1").some((c) => c.sections.some((s) => s.blocks.some((b) => b.id === BLOCK))), "Kind");
  assert.equal(recentOf(ctx.data.get("kid1"), bereit, BLOCK), undefined);
});
