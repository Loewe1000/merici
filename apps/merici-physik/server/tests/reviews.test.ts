// Tests: Prüfung der Aufgaben durch den Admin (server/reviews.ts, Schema 32) – Rechte (nur Admins; Lehrkräfte nur das
// Abzeichen, Kinder nichts), Häkchen setzen/lesen/zurücksetzen, Meldung aus „Problem“, „geändert seit Prüfung“ über den
// Fingerabdruck und die MCP-Werkzeuge pruefstatus/pruefung_setzen – npx tsx --test server/tests/reviews.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { reviewSampleText } from "@schule/luecken/server/reviews.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type { McpTokenCreated, ReportList } from "../../src/shared/api-types.ts";
import type { ReviewBadges, ReviewOverview, ReviewUnit } from "@schule/luecken/src/shared/review.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string, title: string) => ({ id, title, levels: { 1: "leicht", 2: "mittel" } });
const catalog = buildCatalog([
  { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Plus", blocks: [block("plus", "Addieren"), block("minus", "Subtrahieren")] }] }] },
  { grade: 6, chapters: [{ number: "2", title: "Brüche", sections: [{ number: "2.1", title: "Mal", blocks: [block("mal", "Multiplizieren")] }] }] },
], () => ({ levels: [1, 2] as Level[] }));

/** Generator mit Stellschraube: `hint` ändert nur den Tipp (taskKey bliebe gleich, der Fingerabdruck nicht) */
function generator(state: { hint: string }): TaskFactory {
  return (blockId, level, seed = 1) => {
    const a = (seed % 7) + level, b = 3;
    return {
      blockId, level, key: `${blockId}-${level}-${seed}`,
      steps: [{
        instruction: `Rechne ${a} + ${b}.`, hint: state.hint, explanation: `${a} + ${b} = ${a + b}`,
        content: [{ t: "text", parts: [`${a} + ${b} = `, { gap: "number", answer: a + b, mistakes: [{ value: a + b + 1, message: "Eins zu viel." }] }] }],
      }],
    } as unknown as Task;
  };
}

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

const testConfig = { ...config, demoMode: false, logRequests: false, mcpEnabled: true, adminAccounts: ["chef.admin"] };

function world(db = openDatabase(":memory:"), gen = { hint: "Zähl weiter." }) {
  const app = createApp({ db, config: testConfig, secret: "geheim", catalog, makeTask: generator(gen) });
  const g5a = { "1": { id: 1, uuid: "grp-5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean) =>
    provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { admin: mk("a", "Chef Admin", "chef.admin", true), teacher: mk("t", "Herr Lehrer", "herr.lehrer", true), t2: mk("t2", "Frau Zweite", "frau.zweite", true), s1: mk("s1", "Lina Kranich", "lina.kranich", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids | null, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T,>(who: keyof typeof ids, method: string, p: string, body?: unknown, status = 200): Promise<T> => {
    const res = await req(who, method, p, body);
    assert.equal(res.status, status, `${method} ${p}: ${res.status} ${await res.clone().text()}`);
    return (await res.json()) as T;
  };
  return { db, app, ids, req, json, gen };
}

const okAll = async (w: ReturnType<typeof world>, blockId: string, level: Level) => {
  for (const aspect of ["task", "solution", "hints"]) await w.json<ReviewUnit>("admin", "PUT", `/api/admin/reviews/${blockId}/${level}/${aspect}`, { status: "ok" });
};

test("Prüfung: Schema 34, ohne Recht nur Admins (403 für Lehrkräfte ohne Recht und Kinder, 401 ohne Anmeldung)", async () => {
  const w = world();
  assert.equal(get<{ value: string }>(w.db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "48");
  for (const who of ["teacher", "t2", "s1"] as const) {
    assert.equal((await w.req(who, "GET", "/api/admin/reviews")).status, 403);
    assert.equal((await w.req(who, "GET", "/api/admin/reviews/plus/1")).status, 403);
    assert.equal((await w.req(who, "GET", "/api/admin/reviews/next")).status, 403);
    assert.equal((await w.req(who, "PUT", "/api/admin/reviews/plus/1/task", { status: "ok" })).status, 403);
    assert.equal((await w.req(who, "DELETE", "/api/admin/reviews/plus/1/task")).status, 403);
  }
  assert.equal((await w.req(null, "GET", "/api/admin/reviews")).status, 401);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM task_reviews")!.n, 0);
  // Abzeichen: Lehrkräfte ja, Kinder nein
  assert.equal((await w.req("teacher", "GET", "/api/reviews/badges")).status, 200);
  assert.equal((await w.req("s1", "GET", "/api/reviews/badges")).status, 403);
  assert.equal((await w.req(null, "GET", "/api/reviews/badges")).status, 401);
});

test("Prüfung: Häkchen setzen, Stand, Übersicht, Abzeichen ohne Notizen, zurücksetzen", async () => {
  const w = world();
  let unit = await w.json<ReviewUnit>("admin", "GET", "/api/admin/reviews/plus/1");
  assert.equal(unit.state, "ungeprueft");
  assert.deepEqual(unit.levels, [1, 2]);
  unit = await w.json<ReviewUnit>("admin", "PUT", "/api/admin/reviews/plus/1/task", { status: "ok", note: "  sieht gut aus " });
  assert.equal(unit.state, "teilweise");
  assert.equal(unit.aspects[0].note, "sieht gut aus");
  assert.equal(unit.aspects[0].reviewerName, "Chef Admin");
  await okAll(w, "plus", 1);
  unit = await w.json<ReviewUnit>("admin", "GET", "/api/admin/reviews/plus/1");
  assert.equal(unit.state, "geprueft");
  assert.deepEqual(unit.otherLevels, [{ level: 1, state: "geprueft" }, { level: 2, state: "ungeprueft" }]);
  assert.equal(unit.log.length, 4);

  // ungültige Eingaben
  await w.json("admin", "PUT", "/api/admin/reviews/plus/1/task", { status: "vielleicht" }, 400);
  await w.json("admin", "PUT", "/api/admin/reviews/plus/1/bild", { status: "ok" }, 400);
  await w.json("admin", "PUT", "/api/admin/reviews/plus/3/task", { status: "ok" }, 404);
  await w.json("admin", "PUT", "/api/admin/reviews/gibtsnicht/1/task", { status: "ok" }, 404);

  // Übersicht: 3 Übungen × 2 Stufen = 6 Einheiten
  const overview = await w.json<ReviewOverview>("admin", "GET", "/api/admin/reviews?grade=5");
  assert.deepEqual(overview.grades.map((g) => [g.grade, g.counts.total, g.counts.geprueft]), [[5, 4, 1], [6, 2, 0]]);
  assert.equal(overview.chapters[0].counts.total, 4);
  assert.equal(overview.total, 4);
  const done = await w.json<ReviewOverview>("admin", "GET", "/api/admin/reviews?state=geprueft");
  assert.deepEqual(done.units.map((u) => [u.blockId, u.level]), [["plus", 1]]);
  const next = await w.json<{ next: { blockId: string; level: Level } | null }>("admin", "GET", "/api/admin/reviews/next?blockId=plus&level=1");
  assert.deepEqual(next.next, { blockId: "plus", level: 2 });

  // Lehrkraft: nur „geprüft“ je Stufe – keine Notizen, keine Namen
  const badges = await w.json<ReviewBadges>("teacher", "GET", "/api/reviews/badges");
  assert.deepEqual(badges, { blocks: { plus: [1] } });

  // zurücksetzen
  unit = await w.json<ReviewUnit>("admin", "DELETE", "/api/admin/reviews/plus/1/hints");
  assert.equal(unit.state, "teilweise");
  assert.deepEqual((await w.json<ReviewBadges>("teacher", "GET", "/api/reviews/badges")).blocks, {});
  unit = await w.json<ReviewUnit>("admin", "DELETE", "/api/admin/reviews/plus/1");
  assert.equal(unit.state, "ungeprueft");
  assert.equal(unit.log[0].status, "cleared");
});

test("Prüfung: „Problem“ mit Meldung landet in Verwaltung → Meldungen (Quelle Prüfung) und wird aktualisiert", async () => {
  const w = world();
  let unit = await w.json<ReviewUnit>("admin", "PUT", "/api/admin/reviews/mal/2/solution", { status: "problem", note: "7 + 3 wird als falsch geprüft", ticket: true, sample: 2 });
  assert.equal(unit.state, "problem");
  const reportId = unit.aspects[0].reportId;
  assert.ok(reportId);
  const list = await w.json<ReportList>("admin", "GET", "/api/reports?kind=report");
  const report = list.reports.find((r) => r.id === reportId)!;
  assert.equal(report.category, "solution");
  assert.equal(report.blockId, "mal");
  assert.equal(report.level, 2);
  assert.equal(report.status, "neu");
  assert.equal(report.context?.source, "review");
  assert.match(report.comment, /^Prüfung \(Lösung & Prüfung\): 7 \+ 3/);
  assert.ok(report.context?.task?.steps.length);
  // Notiz ändern → dieselbe Meldung wird aktualisiert, keine zweite
  unit = await w.json<ReviewUnit>("admin", "PUT", "/api/admin/reviews/mal/2/solution", { status: "problem", note: "Prüfung lässt 10,0 nicht zu", ticket: true });
  assert.equal(unit.aspects[0].reportId, reportId);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM reports")!.n, 1);
  assert.match(get<{ comment: string }>(w.db, "SELECT comment FROM reports")!.comment, /10,0/);
  // ohne ticket: keine Meldung
  await w.json("admin", "PUT", "/api/admin/reviews/mal/2/task", { status: "problem", note: "Bild zu klein" });
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM reports")!.n, 1);
  // Lehrkräfte sehen die Meldung nicht (nur Meldungen von Kindern ihrer Klassen)
  const teacherList = await w.json<{ reports: unknown[] }>("teacher", "GET", "/api/reports/class");
  assert.equal(teacherList.reports.length, 0);
  // Problem → kein Abzeichen
  assert.deepEqual((await w.json<ReviewBadges>("teacher", "GET", "/api/reviews/badges")).blocks, {});
});

test("Prüfung: geändert seit Prüfung – neuer Fingerabdruck (z. B. nur ein Tipp) mit Vorher/Nachher", async () => {
  const db = openDatabase(":memory:");
  const w = world(db, { hint: "Zähl weiter." });
  await okAll(w, "plus", 2);
  assert.equal((await w.json<ReviewUnit>("admin", "GET", "/api/admin/reviews/plus/2")).state, "geprueft");
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM task_review_samples")!.n, 1);

  // gleicher Generator, neuer Prozess → weiterhin geprüft
  const same = createApp({ db, config: testConfig, secret: "geheim", catalog, makeTask: generator({ hint: "Zähl weiter." }) });
  const cookie = sessionFor(db, w.ids.admin);
  const getUnit = async (app: typeof same) => (await (await app.request("/api/admin/reviews/plus/2", { headers: { Cookie: cookie } })).json()) as ReviewUnit;
  assert.equal((await getUnit(same)).state, "geprueft");

  // nur der Tipp ändert sich (taskKey gleich) → geändert, mit Vorher/Nachher
  const changed = createApp({ db, config: testConfig, secret: "geheim", catalog, makeTask: generator({ hint: "Zähle von der größeren Zahl aus weiter." }) });
  const unit = await getUnit(changed);
  assert.equal(unit.state, "geaendert");
  assert.ok(unit.aspects.every((a) => a.stale));
  assert.ok(unit.change);
  assert.match(unit.change!.before, /Tipp: Zähl weiter\./);
  assert.match(unit.change!.after, /Tipp: Zähle von der größeren Zahl aus weiter\./);
  const teacherCookie = sessionFor(db, w.ids.teacher);
  const badges = (await (await changed.request("/api/reviews/badges", { headers: { Cookie: teacherCookie } })).json()) as ReviewBadges;
  assert.deepEqual(badges.blocks, {});
  const overview = (await (await changed.request("/api/admin/reviews?state=geaendert", { headers: { Cookie: cookie } })).json()) as ReviewOverview;
  assert.deepEqual(overview.units.map((u) => [u.blockId, u.level, u.marks.task?.stale]), [["plus", 2, true]]);

  // erneut prüfen → wieder geprüft
  for (const aspect of ["task", "solution", "hints"]) {
    const res = await changed.request(`/api/admin/reviews/plus/2/${aspect}`, { method: "PUT", headers: { Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify({ status: "ok" }) });
    assert.equal(res.status, 200);
  }
  assert.equal((await getUnit(changed)).state, "geprueft");

  // gespeicherter Fingerabdruck von Hand verändert (wie in der Demo-Datenbank) → geändert
  run(db, "UPDATE task_reviews SET fingerprint = 'alt' WHERE aspect = 'hints'");
  const stale = await getUnit(changed);
  assert.equal(stale.state, "geaendert");
  assert.deepEqual(stale.aspects.map((a) => a.stale), [false, false, true]);
  assert.ok(all(db, "SELECT * FROM task_review_log").length >= 6);
});

test("Prüfung: Textform enthält Aufgabe, Lösung, Tipp und Rückmeldungen", () => {
  const task = generator({ hint: "Zähl weiter." })("plus", 1, 5)!;
  const text = reviewSampleText(task);
  assert.match(text, /Rechne 6 \+ 3\./);
  assert.match(text, /\[1\] 9/);
  assert.match(text, /Tipp: Zähl weiter\./);
  assert.match(text, /Rückmeldung: Eins zu viel\./);
});

test("MCP pruefstatus/pruefung_setzen: nur für Admins", async () => {
  const w = world();
  const tokenFor = async (who: "admin" | "teacher") => {
    await w.req("admin", "PUT", `/api/admin/mcp-roles/${w.ids[who]}`, { hasRole: true });
    const res = await w.req(who, "POST", "/api/mcp/tokens", { label: "Claude", scopes: ["lesen", "bearbeiten", "verteilen", "ergebnisse"] });
    assert.equal(res.status, 201);
    return ((await res.json()) as McpTokenCreated).token;
  };
  const connect = async (token: string) => {
    const client = new Client({ name: "test", version: "1.0.0" });
    await client.connect(new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
      fetch: async (url, init) => w.app.request(String(url), init as RequestInit),
    }));
    return client;
  };
  const teacher = await connect(await tokenFor("teacher"));
  const teacherTools = (await teacher.listTools()).tools.map((t) => t.name);
  assert.ok(!teacherTools.includes("pruefstatus") && !teacherTools.includes("pruefung_setzen"));
  assert.ok(!teacherTools.includes("pruefrecht_setzen") && !teacherTools.includes("pruefrechte_auflisten"));
  await teacher.close();

  const admin = await connect(await tokenFor("admin"));
  const tools = (await admin.listTools()).tools.map((t) => t.name);
  assert.equal(tools.length, 88); // wie fehler.test.ts
  assert.ok(tools.includes("pruefstatus") && tools.includes("pruefung_setzen") && tools.includes("pruefrecht_setzen") && tools.includes("pruefrechte_auflisten"));
  const call = async (name: string, args: Record<string, unknown>) => {
    const result = await admin.callTool({ name, arguments: args }) as { isError?: boolean; content: { text: string }[] };
    assert.ok(!result.isError, result.content[0].text);
    const text = result.content[0].text;
    return JSON.parse(text.slice(text.indexOf("\n") + 1));
  };
  for (const aspekt of ["task", "solution"]) await call("pruefung_setzen", { uebung: "minus", stufe: 1, aspekt, status: "ok" });
  const set = await call("pruefung_setzen", { uebung: "minus", stufe: 1, aspekt: "hints", status: "problem", notiz: "Tipp verrät die Lösung", meldung: true });
  assert.equal(set.stand, "problem");
  assert.ok(set.meldung);
  const detail = await call("pruefstatus", { uebung: "minus", stufe: 1 });
  assert.equal(detail.haekchen.find((h: { aspekt: string }) => h.aspekt === "hints").notiz, "Tipp verrät die Lösung");
  const overview = await call("pruefstatus", { jahrgang: 5, stand: "problem" });
  assert.deepEqual(overview.einheiten.map((e: { uebung: string }) => e.uebung), ["minus"]);
  assert.equal(overview.jahrgaenge[0].problem, 1);
  const next = await call("pruefstatus", { naechste: true });
  assert.deepEqual(next.naechste, { uebung: "plus", stufe: 1 });
  const cleared = await call("pruefung_setzen", { uebung: "minus", stufe: 1, aspekt: "hints", status: "zuruecksetzen" });
  assert.equal(cleared.stand, "teilweise");
  await admin.close();
});

// ---------------------------------------------------------------------------
// Recht „Aufgaben prüfen“ (Schema 34, server/rights.ts)

import type { RightEntry, User } from "../../src/shared/api-types.ts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("Recht „Aufgaben prüfen“: nur Admins vergeben/entziehen, Lehrkraft mit Recht prüft (200), andere Admin-Routen bleiben 403/404", async () => {
  const w = world();
  const rights = (who: keyof typeof w.ids, id: string, granted: boolean, right = "review") => w.req(who, "PUT", `/api/admin/rights/${id}`, { right, granted });
  // vergeben darf nur ein Admin
  assert.equal((await rights("teacher", w.ids.teacher, true)).status, 403);
  assert.equal((await rights("s1", w.ids.teacher, true)).status, 403);
  assert.equal((await w.req("teacher", "GET", "/api/admin/rights")).status, 403);
  assert.equal((await w.req(null, "GET", "/api/admin/rights")).status, 401);
  assert.equal((await rights("admin", w.ids.teacher, true, "nichts")).status, 400);
  assert.equal((await rights("admin", w.ids.s1, true)).status, 404, "Kinder bekommen keine Rechte");
  assert.equal((await w.req("admin", "PUT", `/api/admin/rights/${w.ids.teacher}`, { right: "review", granted: "ja" })).status, 400);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM teacher_rights")!.n, 0);
  // ohne Recht: Prüfung gesperrt
  assert.equal((await w.req("teacher", "GET", "/api/admin/reviews")).status, 403);
  assert.deepEqual(((await w.json<User>("teacher", "GET", "/api/me")).rights ?? []), []);

  // vergeben
  let entries = await w.json<RightEntry[]>("admin", "PUT", `/api/admin/rights/${w.ids.teacher}`, { right: "review", granted: true });
  const entry = entries.find((e) => e.teacherId === w.ids.teacher)!;
  assert.equal(entry.granted, true);
  assert.equal(entry.grantedByName, "Chef Admin");
  assert.equal(entries.find((e) => e.teacherId === w.ids.t2)!.granted, false);
  assert.equal(entries.find((e) => e.teacherId === w.ids.admin)!.implicit, true);
  assert.equal(entries.some((e) => e.teacherId === w.ids.s1), false);
  await w.json("admin", "PUT", `/api/admin/rights/${w.ids.teacher}`, { right: "review", granted: true }); // doppelt: unverändert
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM teacher_rights")!.n, 1);
  assert.deepEqual((await w.json<User>("teacher", "GET", "/api/me")).rights, ["review"]);
  assert.equal((await w.json<User>("teacher", "GET", "/api/me")).isAdmin, undefined);

  // mit Recht: alle Prüf-Routen 200
  await w.json<ReviewOverview>("teacher", "GET", "/api/admin/reviews");
  await w.json("teacher", "GET", "/api/admin/reviews/next");
  let unit = await w.json<ReviewUnit>("teacher", "PUT", "/api/admin/reviews/plus/1/task", { status: "ok" });
  assert.equal(unit.aspects[0].reviewerName, "du");
  unit = await w.json<ReviewUnit>("teacher", "PUT", "/api/admin/reviews/plus/1/hints", { status: "problem", note: "Tipp verrät die Lösung", ticket: true });
  const reportId = unit.aspects.find((a) => a.aspect === "hints")!.reportId!;
  assert.ok(reportId);
  await w.json("teacher", "DELETE", "/api/admin/reviews/plus/1/task");
  await w.json("teacher", "PUT", "/api/admin/reviews/plus/1/task", { status: "ok" });
  // die Meldung (Kategorie Tipp, Quelle Prüfung) landet bei den Admins
  const list = await w.json<ReportList>("admin", "GET", "/api/reports?kind=report");
  const report = list.reports.find((r) => r.id === reportId)!;
  assert.equal(report.category, "hint");
  assert.equal(report.context?.source, "review");
  assert.equal(report.status, "neu");
  // andere Admin-Routen: weiter nur Admin
  assert.equal((await w.req("teacher", "GET", "/api/admin/errors")).status, 403);
  assert.equal((await w.req("teacher", "GET", "/api/admin/rights")).status, 403);
  assert.equal((await w.req("teacher", "GET", "/api/admin/mcp-roles")).status, 404);
  assert.equal((await w.req("teacher", "GET", "/api/reports?kind=report")).status, 404);
  // eine Lehrkraft ohne Recht bleibt draußen
  assert.equal((await w.req("t2", "GET", "/api/admin/reviews")).status, 403);

  // Verlauf: Admin sieht Namen, Prüfende nur „du“ / „andere Lehrkraft“
  const asAdmin = await w.json<ReviewUnit>("admin", "GET", "/api/admin/reviews/plus/1");
  assert.ok(asAdmin.log.every((l) => l.reviewerName === "Herr Lehrer"));
  assert.equal(asAdmin.aspects[0].reviewerName, "Herr Lehrer");
  await w.json("admin", "PUT", "/api/admin/rights/" + w.ids.t2, { right: "review", granted: true });
  const asOther = await w.json<ReviewUnit>("t2", "GET", "/api/admin/reviews/plus/1");
  assert.ok(asOther.log.every((l) => l.reviewerName === "andere Lehrkraft"));
  assert.ok(asOther.aspects.every((a) => a.reviewerName === "andere Lehrkraft"));
  const asSelf = await w.json<ReviewUnit>("teacher", "GET", "/api/admin/reviews/plus/1");
  assert.ok(asSelf.log.every((l) => l.reviewerName === "du"));

  // Entzug: Haken bleiben gültig, Zugriff weg
  entries = await w.json<RightEntry[]>("admin", "PUT", `/api/admin/rights/${w.ids.teacher}`, { right: "review", granted: false });
  assert.equal(entries.find((e) => e.teacherId === w.ids.teacher)!.granted, false);
  assert.equal((await w.req("teacher", "GET", "/api/admin/reviews")).status, 403);
  assert.equal((await w.req("teacher", "PUT", "/api/admin/reviews/plus/1/task", { status: "ok" })).status, 403);
  const kept = await w.json<ReviewUnit>("admin", "GET", "/api/admin/reviews/plus/1");
  assert.equal(kept.aspects.find((a) => a.aspect === "task")!.status, "ok");
  assert.equal(kept.aspects.find((a) => a.aspect === "hints")!.status, "problem");
  assert.equal((await w.json<ReviewBadges>("teacher", "GET", "/api/reviews/badges")).blocks.plus, undefined);
});

test("MCP: Lehrkraft mit Recht hat pruefstatus/pruefung_setzen, aber keine Rechte-Werkzeuge; Admin vergibt per pruefrecht_setzen", async () => {
  const w = world();
  const open = async (who: "admin" | "teacher") => {
    await w.req("admin", "PUT", `/api/admin/mcp-roles/${w.ids[who]}`, { hasRole: true });
    const res = await w.req(who, "POST", "/api/mcp/tokens", { label: "Claude", scopes: ["lesen", "bearbeiten"] });
    const token = ((await res.json()) as McpTokenCreated).token;
    const client = new Client({ name: "test", version: "1.0.0" });
    await client.connect(new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
      fetch: async (url, init) => w.app.request(String(url), init as RequestInit),
    }));
    const call = async (name: string, args: Record<string, unknown>) => {
      const result = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: { text: string }[] };
      const text = result.content[0].text;
      return { error: result.isError === true, text, data: result.isError ? null : JSON.parse(text.slice(text.indexOf("\n") + 1)) };
    };
    return { client, call };
  };
  const admin = await open("admin");
  const teacher = await open("teacher");
  assert.ok(!(await teacher.client.listTools()).tools.some((t) => t.name === "pruefstatus"));

  const found = await admin.call("pruefrechte_auflisten", { suche: "lehrer" });
  assert.deepEqual(found.data.lehrkraefte.map((e: { name: string; art: string }) => [e.name, e.art]), [["Chef Admin", "admin"], ["Herr Lehrer", "nein"]]);
  const set = await admin.call("pruefrecht_setzen", { lehrkraft: w.ids.teacher, vergeben: true });
  assert.equal(set.error, false, set.text);
  assert.ok(set.data.lehrkraefte.some((e: { name: string; art: string }) => e.name === "Herr Lehrer" && e.art === "vergeben"));
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM teacher_rights WHERE user_id = ? AND right_key = 'review'", w.ids.teacher)!.n, 1);
  assert.equal((await admin.call("pruefrecht_setzen", { lehrkraft: w.ids.s1, vergeben: true })).error, true);

  // Werkzeuge der Lehrkraft (neue Verbindung: Werkzeugliste wird je Anfrage gebaut)
  const names = (await teacher.client.listTools()).tools.map((t) => t.name);
  assert.ok(names.includes("pruefstatus") && names.includes("pruefung_setzen"));
  assert.ok(!names.includes("pruefrecht_setzen") && !names.includes("pruefrechte_auflisten") && !names.includes("fehler_auswerten"));
  const done = await teacher.call("pruefung_setzen", { uebung: "plus", stufe: 1, aspekt: "task", status: "ok" });
  assert.equal(done.error, false, done.text);
  const detail = await teacher.call("pruefstatus", { uebung: "plus", stufe: 1 });
  assert.equal(detail.data.haekchen[0].von, "du");
  assert.equal((await admin.call("pruefstatus", { uebung: "plus", stufe: 1 })).data.haekchen[0].von, "Herr Lehrer");

  await admin.call("pruefrecht_setzen", { lehrkraft: w.ids.teacher, vergeben: false });
  assert.ok(!(await teacher.client.listTools()).tools.some((t) => t.name === "pruefstatus"));
  await admin.client.close();
  await teacher.client.close();
});

test("Migration 33 → 34: teacher_rights kommt dazu, Prüfdaten und Konten bleiben", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-v33-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 33 });
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "33");
  assert.equal(get(db, "SELECT name FROM sqlite_master WHERE name = 'teacher_rights'"), undefined);
  run(db, "INSERT INTO users (id, name, role, origin, created_at) VALUES ('u1', 'Frau Prüf', 'teacher', 'csv', 'now')");
  run(db, "INSERT INTO task_reviews (block_id, level, aspect, status, note, report_id, reviewer_id, fingerprint, created_at, updated_at) VALUES ('plus', 1, 'task', 'ok', 'gut', NULL, 'u1', 'fp', 'now', 'now')");
  run(db, "INSERT INTO task_review_log (block_id, level, aspect, status, note, reviewer_id, fingerprint, at) VALUES ('plus', 1, 'task', 'ok', 'gut', 'u1', 'fp', 'now')");
  const before = all(db, "SELECT * FROM task_reviews");
  db.close();

  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "48");
  assert.deepEqual(all(db, "SELECT * FROM task_reviews"), before);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM task_review_log")!.n, 1);
  assert.equal(get<{ name: string }>(db, "SELECT name FROM users WHERE id = 'u1'")!.name, "Frau Prüf");
  run(db, "INSERT INTO teacher_rights (user_id, right_key, granted_by, granted_at) VALUES ('u1', 'review', NULL, 'now')");
  assert.throws(() => run(db, "INSERT INTO teacher_rights (user_id, right_key, granted_by, granted_at) VALUES ('u1', 'review', NULL, 'now')"), /UNIQUE|constraint/i);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  db.close();
  db = openDatabase(file); // zweiter Start: idempotent
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM teacher_rights")!.n, 1);
});
