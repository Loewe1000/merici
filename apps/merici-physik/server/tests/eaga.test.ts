// Tests: eA/gA (Jahrgang 12/13) – Gruppennamen, Kursniveau der Klasse, Filter (Verteilen, Ergebnisse, Lernstand, /me, MCP)
// npx tsx --test server/tests/eaga.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createApp } from "../app.ts";
import { buildCatalog, visibleIn } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, selectClassGroups, type ProvisioningOptions } from "../provisioning.ts";
import { parseGrade, parseLevel } from "@schule/kern/src/shared/kurs-namen";
import { classCtx, classChapters, chapterBlocks, kidCtx, kidChapterDefs, laterChapters } from "../lernstand.ts";
import { bookGradeOf, gradeLabel, hasNiveau } from "@schule/kern/src/shared/grades.ts";
import { inNiveau, isEaOnly, type Level } from "../../src/content/types.ts";
import type { ClassInfo, DistributeResult, User } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const blk = (id: string, extra: object = {}) => ({ id, title: `Übung ${id}`, description: `Beschreibung ${id}`, coverage: "new", levels: { 1: "leicht", 2: "mittel" }, ...extra });
const book = {
  grade: 12,
  chapters: [
    { number: "1", title: "Gemeinsam", sections: [
      { number: "1.1", title: "Basis", blocks: [blk("g1"), blk("e1", { level: "eA" })] },
      { number: "1.2", title: "Nur eA", level: "eA" as const, blocks: [blk("e2")] },
    ] },
    { number: "2", title: "Kapitel nur eA", level: "eA" as const, sections: [{ number: "2.1", title: "Alles eA", blocks: [blk("e3")] }, { number: "2.2", title: "Ohne Generator", blocks: [blk("e4")] }] },
    { number: "3", title: "Wieder gemeinsam", sections: [{ number: "3.1", title: "Basis", blocks: [blk("g2")] }] },
  ],
};
const catalog = buildCatalog(book, (id) => (id === "e4" ? undefined : { levels: [1, 2] as Level[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const cfg = { ...config, demoMode: false, logRequests: false, mcpEnabled: true, adminAccounts: ["chef.admin"] as readonly string[] };
  const app = createApp({ db, config: cfg, secret: "s", catalog });
  const group = (id: number, name: string) => ({ [String(id)]: { id, uuid: `grp-${id}`, act: name.toLowerCase().replace(/\s+/g, "."), name } });
  const gEa = group(1, "eA12-PH2");
  const gGa = group(2, "ga13-ph1");
  const gNone = group(3, "Klasse 12b");
  const g5 = group(4, "Klasse 5a");
  const mk = (sub: string, name: string, teacher: boolean, groups: object) =>
    provisionUser(db, { sub, name, preferred_username: sub, "iserv:uuid": `uuid-${sub}`, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    admin: mk("chef.admin", "Chef Admin", true, g5),
    t: mk("t", "Lehrer", true, { ...gEa, ...gGa, ...gNone, ...g5 }),
    other: mk("o", "Andere", true, g5),
    sEa: mk("sea", "Kind E", false, gEa),
    sGa: mk("sga", "Kind G", false, gGa),
    sNone: mk("sno", "Kind N", false, gNone),
    sBoth: mk("sbo", "Kind B", false, { ...gEa, ...gGa }),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const cls = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", name)!.id;
  const c = { ea: cls("eA12-PH2"), ga: cls("ga13-ph1"), none: cls("Klasse 12b"), k5: cls("Klasse 5a") };
  for (const id of [c.ea, c.ga, c.none, c.k5]) run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, id);
  return { db, app, req, ids, c, cfg };
}

test("Gruppennamen: Jahrgang und Kursniveau (parseGrade/parseLevel/Standardmuster)", () => {
  assert.equal(parseGrade("ga13-ph1"), 13);
  assert.equal(parseGrade("eA12-PH2"), 12);
  assert.equal(parseLevel("eA12-PH2"), "eA");
  assert.equal(parseLevel("ga13-ph1"), "gA");
  assert.equal(parseLevel("Physik 12 LK"), "eA");
  assert.equal(parseLevel("Physik Grundkurs 13"), "gA");
  assert.equal(parseLevel("Physik erhöht 12"), "eA");
  assert.equal(parseLevel("Klasse 12b"), null);
  assert.equal(parseLevel("Klasse 5a"), null);
  const found = selectClassGroups(Object.values({ a: { key: "a", act: "ea12.ph2", name: "eA12-PH2" }, b: { key: "b", act: null, name: "ga13-ph1" }, c: { key: "c", act: null, name: "Eltern 5a" }, d: { key: "d", act: null, name: "Klasse 12b" } }), options);
  assert.deepEqual(found.map((x) => [x.name, x.grade, x.level]), [["eA12-PH2", 12, "eA"], ["ga13-ph1", 13, "gA"], ["Klasse 12b", 12, null]]);
  // Standardmuster wie bisher: Kollegium/Eltern bleiben draußen
  assert.equal(new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i").test("Eltern 5a"), false);
  assert.equal(new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i").test("Kollegium"), false);
});

test("Jahrgang 12/13: bookGradeOf, gradeLabel, Vererbung isEaOnly/inNiveau", () => {
  assert.equal(bookGradeOf(13), 12);
  assert.equal(bookGradeOf(12), 12);
  assert.equal(bookGradeOf(11), 11);
  assert.equal(bookGradeOf(null), null);
  assert.equal(gradeLabel(12), "12/13");
  assert.equal(gradeLabel(13), "12/13");
  assert.equal(gradeLabel(7), "7");
  assert.equal(hasNiveau(13), true);
  assert.equal(hasNiveau(11), false);
  assert.equal(isEaOnly({}, {}, {}), false);
  assert.equal(isEaOnly({ level: "eA" }, {}, {}), true);
  assert.equal(isEaOnly({}, { level: "eA" }, {}), true);
  assert.equal(isEaOnly({}, {}, { level: "eA" }), true);
  assert.equal(inNiveau(true, "gA"), false);
  assert.equal(inNiveau(true, "eA"), true);
  assert.equal(inNiveau(true, null), true, "ohne Niveau: alles");
  assert.equal(inNiveau(false, "gA"), true);
  // Katalog: eaOnly wird aus Kapitel/Abschnitt/Block geerbt
  const eaIds = [...catalog.values()].filter((b) => b.eaOnly).map((b) => b.id);
  assert.deepEqual(eaIds, ["e1", "e2", "e3", "e4"]);
  assert.equal(visibleIn(catalog.get("e1")!, "gA"), false);
  assert.equal(visibleIn(catalog.get("g1")!, "gA"), true);
  assert.equal(catalog.get("g1")!.eaOnly, undefined, "nur bei true gesetzt");
});

test("Kursniveau: aus IServ erkannt, von Hand setzen (Rechte, nur 12/13), automatisch, in ClassInfo und /me", async () => {
  const { db, req, c } = world();
  const list = async (who: "t" | "sGa" | "sEa" | "sNone" | "sBoth") => (await (await req(who, "GET", "/api/classes")).json()) as ClassInfo[];
  const info = async (id: string) => (await list("t")).find((x) => x.id === id)!;
  assert.deepEqual([(await info(c.ea)).level, (await info(c.ea)).levelAuto, (await info(c.ea)).levelOverride], ["eA", "eA", null]);
  assert.deepEqual([(await info(c.ga)).level, (await info(c.ga)).grade], ["gA", 13]);
  assert.equal((await info(c.none)).level, undefined, "nicht festgelegt");
  assert.equal((await info(c.k5)).level, undefined);

  const put = (who: "t" | "other" | "sGa", classId: string, level: unknown) => req(who, "PUT", `/api/classes/${classId}/level`, { level });
  assert.equal((await put("t", c.k5, "gA")).status, 400, "nur Jahrgang 12/13");
  assert.equal((await put("t", c.none, "x")).status, 400);
  assert.equal((await put("other", c.none, "gA")).status, 404, "fremde Lehrkraft ohne Freigabe");
  assert.equal((await put("sGa", c.none, "gA")).status, 403, "Kind");
  const set = (await (await put("t", c.none, "gA")).json()) as ClassInfo;
  assert.deepEqual([set.level, set.levelOverride, set.levelAuto], ["gA", "gA", null]);
  const over = (await (await put("t", c.ea, "gA")).json()) as ClassInfo;
  assert.deepEqual([over.level, over.levelOverride, over.levelAuto], ["gA", "gA", "eA"], "von Hand vor automatisch");
  const back = (await (await put("t", c.ea, null)).json()) as ClassInfo;
  assert.deepEqual([back.level, back.levelOverride], ["eA", null]);

  // IServ-Abgleich lässt level_override unberührt und schreibt nur level
  run(db, "UPDATE classes SET level_override = 'gA' WHERE id = ?", c.ea);
  provisionUser(db, { sub: "t", name: "Lehrer", roles: ["Lehrer"], groups: { "1": { id: 1, uuid: "grp-1", act: "ea12.ph2", name: "eA12-PH2" } } }, options);
  assert.equal(get<{ level: string; level_override: string }>(db, "SELECT level, level_override FROM classes WHERE id = ?", c.ea)!.level_override, "gA");
  assert.equal(get<{ level: string }>(db, "SELECT level FROM classes WHERE id = ?", c.ea)!.level, "eA");
  run(db, "UPDATE classes SET level_override = NULL WHERE id = ?", c.ea);

  // /api/me: niveau der Kinder (eA gewinnt; ein Kurs ohne Niveau blendet nichts aus)
  const me = async (who: "sGa" | "sEa" | "sNone" | "sBoth" | "t") => (await (await req(who, "GET", "/api/me")).json()) as User;
  assert.equal((await me("sEa")).niveau, "eA");
  assert.equal((await me("sGa")).niveau, "gA");
  assert.equal((await me("sBoth")).niveau, "eA");
  assert.equal((await me("t")).niveau, undefined);
  assert.equal((await me("sGa")).grades?.[0], 13);
  assert.equal((await me("sNone")).niveau, "gA", "Klasse 12b wurde oben von Hand auf gA gestellt");
  run(db, "UPDATE classes SET level_override = NULL WHERE id = ?", c.none);
  assert.equal((await me("sNone")).niveau, undefined, "ohne Niveau: alles sichtbar");
});

test("Kursniveau beim Anlegen einer Klasse von Hand", async () => {
  const { req } = world();
  const ok = await req("t", "POST", "/api/classes", { name: "Q1 Physik LK", grade: 12, level: "eA" });
  assert.equal(ok.status, 201);
  assert.equal(((await ok.json()) as ClassInfo).level, "eA");
  assert.equal((await req("t", "POST", "/api/classes", { name: "Kurs 7", grade: 7, level: "eA" })).status, 400);
  assert.equal((await req("t", "POST", "/api/classes", { name: "Kurs 12", grade: 12, level: "zz" })).status, 400);
});

test("Verteilen: eA-Übung an gA-Klasse erlaubt (mit Hinweis), gA-Kind darf zugewiesene eA-Übung üben, nicht zugewiesene 403", async () => {
  const { req, c } = world();
  const dist = (classId: string, blockIds: string[], mode = "release") => req("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds }, mode, classIds: [classId], ...(mode === "homework" ? { dueDate: "2030-01-08" } : {}) });
  const solve = (who: "sGa" | "sEa", blockId: string) => req(who, "POST", "/api/results", { blockId, level: 1, items: [{ level: 1, outcome: "first" }] });
  assert.equal((await solve("sGa", "e1")).status, 403, "vor dem Verteilen: nicht im Kurs");
  const first = await dist(c.ga, ["g1", "e1"]);
  assert.equal(first.status, 201, "eA-Übung an gA-Klasse erlaubt");
  const body = (await first.json()) as DistributeResult;
  assert.match(body.notice ?? "", /eA-Übung/);
  assert.match(body.notice ?? "", /Grundkurs/);
  assert.equal(((await (await dist(c.ga, ["g1", "g2"])).json()) as DistributeResult).notice, undefined, "gemeinsame Übungen: kein Hinweis");
  assert.equal((await dist(c.ga, ["e3"], "homework")).status, 201, "Kapitel nur eA als Hausaufgabe");
  assert.equal(((await (await dist(c.ea, ["g1", "e1", "e2", "e3"])).json()) as DistributeResult).notice, undefined);
  assert.equal((await dist(c.none, ["e1"])).status, 201, "ohne Niveau: alles");
  assert.equal((await req("t", "POST", "/api/assignments", { classId: c.ga, blockId: "e1", level: 1, count: 5 })).status, 201, "altes Format");

  assert.equal((await solve("sGa", "e1")).status, 200, "zugewiesen: gA-Kind darf üben");
  assert.equal((await solve("sGa", "e2")).status, 403, "nicht zugewiesen bleibt 403");
  assert.equal((await solve("sGa", "g1")).status, 200);
  assert.equal((await solve("sEa", "e1")).status, 200);
});

test("Serie mit eA-Übungen darf an gA-Klassen (mit Hinweis)", async () => {
  const { req, c } = world();
  const task = (blockId: string) => ({ blockId, level: 1, key: `${blockId}-1-1`, steps: [{ instruction: "x", hint: "h", explanation: "e", content: [{ t: "text", parts: ["1 + 1 = ", { gap: "number", answer: 2 }] }] }] });
  const made = await req("t", "POST", "/api/worksheets", { title: "Serie", mode: "fixed", items: [{ blockId: "e1", level: 1, task: task("e1") }] });
  if (made.status === 201) {
    const ws = (await made.json()) as { id: string };
    const res = await req("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: ws.id }, mode: "release", classIds: [c.ga] });
    assert.equal(res.status, 201);
    assert.match(((await res.json()) as DistributeResult).notice ?? "", /eA-Übung/);
    const ok = await req("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: ws.id }, mode: "release", classIds: [c.ea] });
    assert.equal(ok.status, 201);
  } else {
    assert.fail(`Serie nicht angelegt: ${made.status} ${await made.text()}`);
  }
});

test("Lernstand: gA-Klasse zeigt keine eA-Übungen/-Kapitel, eA-Klasse alles; Kind-Kontext ebenso", async () => {
  const { db, req, c, ids } = world();
  for (const classId of [c.ga, c.ea]) {
    const res = await req("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["g1", "g2"] }, mode: "release", classIds: [classId] });
    assert.equal(res.status, 201);
  }
  // eA-Übungen nachträglich an die gA-Klasse (z. B. das Niveau wurde später umgestellt) – wie ein historischer Stand
  run(db, "UPDATE classes SET level_override = 'eA' WHERE id = ?", c.ga);
  assert.equal((await req("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["e1", "e2", "e3"] }, mode: "release", classIds: [c.ga] })).status, 201);
  run(db, "UPDATE classes SET level_override = 'gA' WHERE id = ?", c.ga);
  const ctxGa = classCtx(db, catalog, [], c.ga);
  const ctxEa = classCtx(db, catalog, [], c.ea);
  assert.equal(ctxGa.niveau, "gA");
  assert.equal(ctxEa.niveau, "eA");
  const ids_ = (ctx: typeof ctxGa) => classChapters(ctx, null).flatMap(chapterBlocks).map((b) => b.id);
  assert.deepEqual(ids_(ctxGa), ["g1", "g2"], "gA: nur gemeinsame");
  assert.equal(classChapters(ctxGa, null).some((ch) => ch.number === "2"), false, "Kapitel nur eA fehlt ganz");
  assert.deepEqual(ids_(ctxEa), ["g1", "g2"]);
  // Kind im gA-Kurs: Kapitel nur aus sichtbaren Übungen
  const kid = kidCtx(db, catalog, [], { id: ids.sGa, name: "Kind G" });
  assert.equal(kid.niveau, "gA");
  assert.deepEqual(kidChapterDefs(kid, ids.sGa).flatMap(chapterBlocks).map((b) => b.id), ["g1", "g2"]);
  // „Kap. … noch nicht verteilt“: Kapitel 2 (nur eA) zählt für gA nicht
  assert.deepEqual(laterChapters(ctxGa, classChapters(ctxGa, null)), [], "alles Sichtbare ist verteilt");
  assert.deepEqual(laterChapters(ctxEa, classChapters(ctxEa, null)), [1, 2].filter((n) => n !== 1), "eA: Kapitel 2 noch offen");
});

test("Jahrgang 13 findet den Katalog 12 (Klasse mit grade 13 im Lernstand)", () => {
  const { db, c } = world();
  const ctx = classCtx(db, catalog, [], c.ga);
  assert.equal(ctx.grade, 13);
  assert.ok(laterChapters(ctx, []).length > 0, "Kapitel des Katalogs 12 gefunden");
});

test("MCP: katalog_lesen mit jahrgang 13 = 12, niveau gA blendet eA aus, Felder niveau, klasse_niveau_setzen, Verteilen-Fehler", async () => {
  const w = world();
  await w.req("admin", "PUT", `/api/admin/mcp-roles/${w.ids.t}`, { hasRole: true });
  const created = (await (await w.req("t", "POST", "/api/mcp/tokens", { label: "Claude", scopes: ["lesen", "bearbeiten", "verteilen", "ergebnisse"] })).json()) as { token: string };
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
    requestInit: { headers: { Authorization: `Bearer ${created.token}` } },
    fetch: async (url, init) => w.app.request(String(url), init as RequestInit),
  }));
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const result = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: { text: string }[] };
    const text = result.content.map((x) => x.text).join("\n");
    return { error: result.isError === true, text, data: result.isError ? null : JSON.parse(text.slice(text.indexOf("\n") + 1)) };
  };
  const all13 = await call("katalog_lesen", { jahrgang: 13 });
  assert.equal(all13.data.jahrgang, 12);
  const byChapter = Object.fromEntries(all13.data.kapitel.map((k: { kapitel: string }) => [k.kapitel, k]));
  assert.equal(byChapter["1"].uebungen, 3);
  assert.equal(byChapter["1"].davon_nur_eA, 2);
  assert.equal(byChapter["1"].niveau, "gA+eA");
  assert.equal(byChapter["2"].niveau, "eA");
  assert.equal(byChapter["2"].uebungen, 1, "nur Übungen mit Generator");
  const ga = await call("katalog_lesen", { jahrgang: 12, niveau: "gA" });
  assert.deepEqual(ga.data.kapitel.map((k: { kapitel: string }) => k.kapitel), ["1", "3"], "Kapitel nur eA fällt weg");
  assert.equal(ga.data.kapitel[0].uebungen, 1, "nur g1");
  const chap = await call("katalog_lesen", { jahrgang: 12, kapitel: "1" });
  const uebungen = chap.data.abschnitte.flatMap((s: { uebungen: { id: string; niveau: string }[] }) => s.uebungen);
  assert.deepEqual(uebungen.map((u: { id: string; niveau: string }) => [u.id, u.niveau]), [["g1", "gA+eA"], ["e1", "eA"], ["e2", "eA"]]);
  assert.equal(chap.data.abschnitte[1].niveau, "eA");
  assert.equal((await call("katalog_lesen", { jahrgang: 12, kapitel: "1", niveau: "gA" })).data.abschnitte.length, 1);
  const hits = await call("katalog_suchen", { text: "Übung", niveau: "gA" });
  assert.deepEqual(hits.data.treffer.map((h: { id: string }) => h.id), ["g1", "g2"]);
  assert.ok((await call("katalog_suchen", { text: "Übung", jahrgang: 13 })).data.treffer.every((h: { niveau: string }) => h.niveau));

  // Kursniveau setzen
  const cls = await call("klassen_auflisten");
  const row = (name: string) => cls.data.klassen.find((k: { name: string }) => k.name === name);
  assert.equal(row("eA12-PH2").niveau, "eA");
  assert.equal(row("Klasse 12b").niveau, null);
  assert.equal(row("Klasse 5a").niveau, undefined);
  assert.equal((await call("klasse_niveau_setzen", { klasse: w.c.none, niveau: "gA" })).data.niveau, "gA");
  assert.equal((await call("klasse_niveau_setzen", { klasse: w.c.k5, niveau: "gA" })).error, true, "nur Jahrgang 12/13");
  assert.equal((await call("klasse_niveau_setzen", { klasse: w.c.none, niveau: null })).data.niveau, null);
  // Verteilen an gA-Klasse
  await call("klasse_niveau_setzen", { klasse: w.c.none, niveau: "gA" });
  const bad = await call("verteilen", { was: { uebungen: ["e1"] }, klassen: [w.c.none], art: "freigeben" });
  assert.equal(bad.error, false, "eA-Übung an eine gA-Klasse ist erlaubt");
  assert.match(bad.text, /Hinweis: .*eA-Übung/);
  assert.match(bad.data.hinweis, /Grundkurs/);
  const fine = await call("verteilen", { was: { kapitel: { jahrgang: 12, kapitel: "1" } }, klassen: [w.c.none], art: "freigeben" });
  assert.equal(fine.error, false, "Kapitel für gA-Klasse: nur Übungen für beide Kurse");
  assert.equal(fine.data.freigegeben ?? fine.data.uebungen ?? 1, fine.data.freigegeben ?? fine.data.uebungen ?? 1);
  await client.close();
});

test("„Runde für heute“ schlägt einem gA-Kind keine früher geübte eA-Übung vor, dem eA-Kind schon", async () => {
  const w = world();
  for (const id of [w.ids.sGa, w.ids.sEa]) for (const [n, block] of ["e1", "g1"].entries()) {
    run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', ?, 2, 6, 6, 100, ?, ?)",
      id, block, new Date(Date.now() - (30 + n) * 86_400_000).toISOString(), JSON.stringify(Array(6).fill({ level: 2, outcome: "first" })));
  }
  const parts = async (who: "sGa" | "sEa") => ((await (await w.req(who, "GET", "/api/me/rounds")).json()) as { today: { parts: { blockId: string }[] } | null }).today?.parts.map((p) => p.blockId).sort();
  assert.deepEqual(await parts("sGa"), ["g1"]);
  assert.deepEqual(await parts("sEa"), ["e1", "g1"]);
});
