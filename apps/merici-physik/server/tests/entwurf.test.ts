// Tests: Entwürfe (Kapitel und Übungen mit `entwurf` im Katalog, erst nach „Veröffentlichen“ für alle da).
// Kind und Lehrkraft ohne Recht sehen sie nicht (Runde, Zuweisen), Prüfende (Recht review) und Admins schon, nur Admins veröffentlichen,
// danach sehen alle sie, Zurückziehen, Kapitel-Entwurf wirkt auf seine Übungen, Fehlerfälle – npx tsx --test server/tests/entwurf.test.ts
// Die Entwurfsmarken stehen NUR hier (im Speicher dieses Testlaufs), nicht an echten Inhalten.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createApp } from "../app.ts";
import { loadBlockCatalog, loadTaskFactory, readyBlock, viewableBlock } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { grantRight } from "../rights.ts";
import { refreshCatalog } from "@schule/luecken/server/workshop.ts";
import { readPublished } from "@schule/kern/server/entwurf.ts";
import type { EntwurfListe, EntwurfResult, PublishedList } from "@schule/kern/src/shared/entwurf.ts";
import type { McpTokenCreated } from "../../src/shared/api-types.ts";
import * as content from "../../src/content/index.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};

// Kapitel 1 (alle Übungen) und eine einzelne Übung aus Kapitel 2 des ersten Buchs werden im Speicher zum Entwurf
const book = content.books[0];
const draftChapter = book.chapters[0];
const otherChapter = book.chapters[1];
const withDef = (chapter: typeof draftChapter) => chapter.sections.flatMap((s) => s.blocks).filter((b) => content.getBlockDef(b.id));
const CH_BLOCK = withDef(draftChapter)[0];
const OWN_BLOCK = withDef(otherChapter)[0];
const FREE_BLOCK = withDef(otherChapter)[1];
assert.ok(CH_BLOCK && OWN_BLOCK && FREE_BLOCK, "Testübungen mit Generator");
draftChapter.entwurf = true;
OWN_BLOCK.entwurf = true;
after(() => { delete draftChapter.entwurf; delete OWN_BLOCK.entwurf; });

const catalog = await loadBlockCatalog();
const makeTask = await loadTaskFactory();

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

type Who = "admin" | "pruefer" | "lehrer" | "kind";
async function world() {
  const db = openDatabase(":memory:");
  // Katalog aus dem Stand dieser (leeren) Datenbank: nichts veröffentlicht
  await refreshCatalog(catalog, db);
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, mcpEnabled: true, adminAccounts: ["chef.admin"] }, secret: "geheim", catalog, makeTask });
  const g5a = { "1": { id: 1, uuid: "grp-5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean) => provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user;
  const users = { admin: mk("a", "Chef Admin", "chef.admin", true), pruefer: mk("p", "Paula Prüfer", "paula.pruefer", true), lehrer: mk("l", "Lena Lehrerin", "lena.lehrer", true), kind: mk("s", "Lina Kranich", "lina.kranich", false) };
  grantRight(db, users.pruefer, "review", users.admin);
  const cookie = Object.fromEntries(Object.entries(users).map(([k, u]) => [k, sessionFor(db, u.id)])) as Record<Who, string>;
  const classId = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", users.lehrer.id, classId);
  const req = (who: Who | null, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(res: Response, status = 200): Promise<T> => { const text = await res.text(); assert.equal(res.status, status, text); return JSON.parse(text) as T; };
  const level = content.getBlockDef(CH_BLOCK.id)!.levels[0];
  const round = (who: Who, blockId: string) => {
    const lv = content.getBlockDef(blockId)!.levels[0] ?? level;
    return req(who, "POST", "/api/results", { kind: "block", blockId, level: lv, items: [{ level: lv, outcome: "first" }, { level: lv, outcome: "first" }, { level: lv, outcome: "first" }] });
  };
  const assign = (who: Who, blockId: string) => req(who, "POST", "/api/assign", { kind: "homework", classIds: [classId], blockIds: [blockId], level: 1, split: "each", count: 6, dueDate: null });
  const publish = (who: Who | null, kind: string, id: string, route: "publish" | "unpublish" = "publish") => req(who, "POST", `/api/admin/content/${route}`, { kind, id });
  const connect = async (who: Who) => {
    await req("admin", "PUT", `/api/admin/mcp-roles/${users[who].id}`, { hasRole: true });
    const token = (await json<McpTokenCreated>(await req(who, "POST", "/api/mcp/tokens", { label: "Claude", scopes: ["lesen", "bearbeiten", "verteilen", "ergebnisse"] }), 201)).token;
    const client = new Client({ name: "test", version: "1.0.0" });
    await client.connect(new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), { requestInit: { headers: { Authorization: `Bearer ${token}` } }, fetch: async (url, init) => app.request(String(url), init as RequestInit) }));
    const call = async (name: string, args: Record<string, unknown> = {}) => {
      const result = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: { text: string }[] };
      const text = result.content[0].text;
      return { error: result.isError === true, text, data: result.isError ? null : JSON.parse(text.slice(text.indexOf("\n") + 1)) };
    };
    return { call, client };
  };
  return { db, req, json, round, assign, publish, users, connect };
}

test("Katalog: Entwurfs-Kapitel zieht alle Übungen mit, einzelne Entwurfs-Übung nur sich selbst; ohne Marke unverändert", () => {
  assert.equal(catalog.get(CH_BLOCK.id)?.draft, true);
  assert.equal(catalog.get(CH_BLOCK.id)?.ready, false, "Entwurf ist nicht übbar");
  assert.equal(catalog.get(OWN_BLOCK.id)?.draft, true);
  assert.equal(catalog.get(FREE_BLOCK.id)?.draft, undefined, "andere Übung desselben Kapitels bleibt");
  assert.equal(catalog.get(FREE_BLOCK.id)?.ready, true);
  assert.equal(readyBlock(catalog, CH_BLOCK.id), undefined);
  assert.equal(readyBlock(catalog, OWN_BLOCK.id), undefined);
  assert.equal(viewableBlock(catalog, CH_BLOCK.id, false), undefined, "ohne Recht nicht");
  assert.equal(viewableBlock(catalog, CH_BLOCK.id, true)?.id, CH_BLOCK.id, "mit Recht schon");
  assert.equal(viewableBlock(catalog, FREE_BLOCK.id, false)?.id, FREE_BLOCK.id);
  const kapitel3 = book.chapters[2];
  assert.equal(catalog.get(withDef(kapitel3)[0].id)?.draft, undefined, "Kapitel ohne Marke unverändert");
});

test("Kind: Entwurf nicht übbar (Runde 400), die Liste der Veröffentlichten ist öffentlich und leer", async () => {
  const { req, json, round } = await world();
  assert.equal((await round("kind", CH_BLOCK.id)).status, 400, "Übung im Entwurfs-Kapitel");
  assert.equal((await round("kind", OWN_BLOCK.id)).status, 400, "Entwurfs-Übung");
  assert.equal((await round("kind", FREE_BLOCK.id)).status, 200, "normale Übung geht");
  const list = await json<PublishedList>(await req(null, "GET", "/api/content/published"));
  assert.deepEqual(list, { chapters: [], blocks: [] });
  assert.equal((await req("kind", "GET", "/api/admin/content/drafts")).status, 403);
});

test("Lehrkraft ohne Recht: Entwurf nicht üben, nicht zuweisen, keine Liste, keine Prüfung", async () => {
  const { req, round, assign } = await world();
  assert.equal((await round("lehrer", CH_BLOCK.id)).status, 400, "üben als Lehrkraft geht nur mit Recht");
  assert.equal((await assign("lehrer", CH_BLOCK.id)).status, 400, "zuweisen gesperrt");
  assert.equal((await assign("lehrer", OWN_BLOCK.id)).status, 400);
  assert.equal((await req("lehrer", "GET", "/api/admin/content/drafts")).status, 403);
  assert.equal((await req("lehrer", "GET", "/api/admin/reviews")).status, 403);
  assert.equal((await req("lehrer", "GET", `/api/admin/reviews/${CH_BLOCK.id}/1`)).status, 403);
});

test("Prüfende (Recht review) und Admin: Entwurf testen und prüfen, Liste mit Prüfstand, Zuweisen bleibt gesperrt", async () => {
  const { req, json, round, assign } = await world();
  for (const who of ["pruefer", "admin"] as const) {
    assert.equal((await round(who, CH_BLOCK.id)).status, 200, `${who}: Runde als Lehrkraft (wird nicht gespeichert)`);
    assert.equal((await round(who, OWN_BLOCK.id)).status, 200);
    assert.equal((await assign(who, CH_BLOCK.id)).status, 400, `${who}: zuweisen bleibt gesperrt`);
    const liste = await json<EntwurfListe>(await req(who, "GET", "/api/admin/content/drafts"));
    assert.equal(liste.canPublish, who === "admin");
    const kap = liste.entries.find((e) => e.kind === "chapter" && e.id === draftChapter.id);
    const uebung = liste.entries.find((e) => e.kind === "block" && e.id === OWN_BLOCK.id);
    assert.ok(kap && uebung);
    assert.equal(kap.published, false);
    assert.equal(kap.blocks, withDef(draftChapter).length);
    assert.ok(kap.pruefstand!.total >= kap.blocks, "Stufen gezählt");
    assert.equal(kap.pruefstand!.geprueft, 0);
    assert.equal(uebung.inDraftChapter, false);
    // Prüfung listet Entwürfe
    const review = await json<{ units: { blockId: string }[]; total: number }>(await req(who, "GET", `/api/admin/reviews?q=${encodeURIComponent(CH_BLOCK.id)}`));
    assert.ok(review.units.some((u) => u.blockId === CH_BLOCK.id), `${who}: Prüfung zeigt den Entwurf`);
    assert.equal((await req(who, "GET", `/api/admin/reviews/${OWN_BLOCK.id}/1`)).status, 200);
  }
  // nichts gespeichert (Lehrkraft-Runden)
  assert.equal(get<{ n: number }>((await world()).db, "SELECT COUNT(*) AS n FROM results")!.n, 0);
});

test("Veröffentlichen: nur Admins; danach sehen es alle, Zurückziehen macht es wieder zum Entwurf", async () => {
  const w = await world();
  const { req, json, round, assign, publish, db } = w;
  const body = { kind: "chapter", id: draftChapter.id };
  assert.equal((await publish(null, "chapter", draftChapter.id)).status, 401, "ohne Anmeldung");
  for (const who of ["kind", "lehrer", "pruefer"] as const) assert.equal((await publish(who, "chapter", draftChapter.id)).status, 403, `${who} darf nicht veröffentlichen`);
  assert.equal(readPublished(db).chapters.size, 0);

  const res = await json<EntwurfResult>(await publish("admin", body.kind, body.id));
  assert.deepEqual(res.published, { chapters: [draftChapter.id], blocks: [] });
  assert.deepEqual(await json<PublishedList>(await req(null, "GET", "/api/content/published")), { chapters: [draftChapter.id], blocks: [] }, "öffentlich");
  assert.equal(catalog.get(CH_BLOCK.id)?.ready, true, "Katalog des Servers neu gebaut");
  assert.equal(catalog.get(CH_BLOCK.id)?.draft, undefined);
  assert.equal((await round("kind", CH_BLOCK.id)).status, 200, "Kind kann üben");
  assert.equal((await assign("lehrer", CH_BLOCK.id)).status, 201, "Lehrkraft kann zuweisen");
  assert.equal(catalog.get(OWN_BLOCK.id)?.draft, true, "die Entwurfs-Übung in einem anderen Kapitel bleibt Entwurf");

  // Zurückziehen
  assert.equal((await publish("pruefer", "chapter", draftChapter.id, "unpublish")).status, 403);
  const back = await json<EntwurfResult>(await publish("admin", "chapter", draftChapter.id, "unpublish"));
  assert.deepEqual(back.published, { chapters: [], blocks: [] });
  assert.equal(catalog.get(CH_BLOCK.id)?.draft, true);
  assert.equal((await round("kind", CH_BLOCK.id)).status, 400, "wieder Entwurf");
  assert.equal((await req("kind", "GET", "/api/content/published")).status, 200);
});

test("Veröffentlichen einer einzelnen Übung; bei Entwurfs-Kapitel zieht das Kapitel weiter", async () => {
  const { json, round, publish, users, req } = await world();
  await json(await publish("admin", "block", OWN_BLOCK.id));
  assert.equal(catalog.get(OWN_BLOCK.id)?.ready, true);
  assert.equal((await round("kind", OWN_BLOCK.id)).status, 200);
  assert.equal(catalog.get(CH_BLOCK.id)?.draft, true, "das Entwurfs-Kapitel bleibt zu");
  const liste = await json<EntwurfListe>(await req("admin", "GET", "/api/admin/content/drafts"));
  assert.equal(liste.entries.find((e) => e.id === OWN_BLOCK.id)?.published, true);
  assert.ok(users.admin);
  await json(await publish("admin", "block", OWN_BLOCK.id, "unpublish"));
  assert.equal(catalog.get(OWN_BLOCK.id)?.draft, true);
  assert.equal((await round("kind", OWN_BLOCK.id)).status, 400);
});

test("Fehlerfälle: unbekannte id 404, ohne Marke im Code 400, falsche Art oder fehlende id 400", async () => {
  const { publish, req, db } = await world();
  void db;
  assert.equal((await publish("admin", "chapter", "gibt-es-nicht")).status, 404);
  assert.equal((await publish("admin", "block", "gibt-es-nicht")).status, 404);
  assert.equal((await publish("admin", "chapter", book.chapters[2].id)).status, 400, "Kapitel ohne Entwurfsmarke");
  assert.equal((await publish("admin", "block", FREE_BLOCK.id)).status, 400, "Übung ohne Entwurfsmarke");
  assert.equal((await publish("admin", "block", CH_BLOCK.id)).status, 400, "Übung im Entwurfs-Kapitel trägt selbst keine Marke");
  assert.equal((await publish("admin", "abschnitt", "x")).status, 400);
  assert.equal((await req("admin", "POST", "/api/admin/content/publish", { kind: "chapter" })).status, 400);
});

test("Katalog neu bauen (refreshCatalog) behält Entwürfe zu und die Veröffentlichten offen", async () => {
  const w = await world();
  await w.json(await w.publish("admin", "chapter", draftChapter.id));
  await refreshCatalog(catalog, w.db);
  assert.equal(catalog.get(CH_BLOCK.id)?.ready, true);
  assert.equal(catalog.get(OWN_BLOCK.id)?.draft, true);
  await w.json(await w.publish("admin", "chapter", draftChapter.id, "unpublish"));
  assert.equal(catalog.get(CH_BLOCK.id)?.draft, true);
});

test("MCP: Katalog und Vorschau zeigen Entwürfe nur Berechtigten (mit Marke), Admins listen und veröffentlichen, Verteilen bleibt gesperrt", async () => {
  const w = await world();
  const admin = await w.connect("admin");
  const pruefer = await w.connect("pruefer");
  const lehrer = await w.connect("lehrer");
  const grade = book.grade ?? 5;
  // Lehrkraft ohne Recht: Kapitel 1 gibt es nicht, die Entwurfs-Übung fehlt im Kapitel 2 und in der Suche
  assert.equal((await lehrer.call("katalog_lesen", { jahrgang: grade, kapitel: draftChapter.number })).error, true);
  const k2 = await lehrer.call("katalog_lesen", { jahrgang: grade, kapitel: otherChapter.number });
  const ids2 = (k2.data as { abschnitte: { uebungen: { id: string }[] }[] }).abschnitte.flatMap((a) => a.uebungen.map((u) => u.id));
  assert.ok(ids2.includes(FREE_BLOCK.id));
  assert.ok(!ids2.includes(OWN_BLOCK.id), "Entwurfs-Übung nicht im Katalog der Lehrkraft");
  assert.equal((await lehrer.call("aufgaben_vorschau", { uebung: OWN_BLOCK.id, stufe: 1, anzahl: 1 })).error, true);
  assert.equal((await lehrer.call("entwuerfe_auflisten")).error, true, "Werkzeug nur für Admins");
  assert.equal((await lehrer.call("veroeffentlichen", { art: "kapitel", id: draftChapter.id, veroeffentlicht: true })).error, true);

  // Prüfende: sehen und prüfen, mit Marke „entwurf“
  const k1 = await pruefer.call("katalog_lesen", { jahrgang: grade, kapitel: draftChapter.number });
  const ids1 = (k1.data as { abschnitte: { uebungen: { id: string; entwurf?: boolean }[] }[] }).abschnitte.flatMap((a) => a.uebungen);
  assert.ok(ids1.some((u) => u.id === CH_BLOCK.id && u.entwurf === true));
  assert.equal((await pruefer.call("aufgaben_vorschau", { uebung: OWN_BLOCK.id, stufe: 1, anzahl: 1 })).error, false);
  assert.equal((await pruefer.call("pruefstatus", { uebung: OWN_BLOCK.id, stufe: 1 })).error, false);
  assert.equal((await pruefer.call("veroeffentlichen", { art: "kapitel", id: draftChapter.id, veroeffentlicht: true })).error, true, "Prüfende dürfen nicht veröffentlichen");

  // Admin: Liste mit Prüfstand, veröffentlichen, zurückziehen
  const list = await admin.call("entwuerfe_auflisten");
  const entries = (list.data as { entwuerfe: { art: string; id: string; veroeffentlicht: boolean; pruefstand: string }[] }).entwuerfe;
  assert.ok(entries.some((e) => e.art === "kapitel" && e.id === draftChapter.id && !e.veroeffentlicht && /von \d+ Stufen geprüft/.test(e.pruefstand)));
  assert.equal((await admin.call("veroeffentlichen", { art: "kapitel", id: draftChapter.id, veroeffentlicht: true })).error, false);
  assert.equal((await lehrer.call("katalog_lesen", { jahrgang: grade, kapitel: draftChapter.number })).error, false, "jetzt auch für Lehrkräfte ohne Recht");
  assert.equal((await admin.call("veroeffentlichen", { art: "kapitel", id: draftChapter.id, veroeffentlicht: false })).error, false);
  assert.equal((await lehrer.call("katalog_lesen", { jahrgang: grade, kapitel: draftChapter.number })).error, true);
  assert.equal((await admin.call("veroeffentlichen", { art: "uebung", id: FREE_BLOCK.id, veroeffentlicht: true })).error, true, "ohne Marke im Code");
  // Entwurf bleibt beim Verteilen gesperrt (auch für Admins)
  const classId = get<{ id: string }>(w.db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const blocked = await admin.call("verteilen", { was: { uebungen: [OWN_BLOCK.id] }, klassen: [classId], art: "freigeben" });
  assert.equal(blocked.error, true);
  assert.match(blocked.text, /gibt es nicht|keine Aufgaben/, blocked.text);
  assert.equal((await admin.call("verteilen", { was: { uebungen: [FREE_BLOCK.id] }, klassen: [classId], art: "freigeben" })).error, false, "normale Übung lässt sich verteilen");
});
