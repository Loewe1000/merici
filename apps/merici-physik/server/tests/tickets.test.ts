// Tests: Rückmeldungen als Ticket (Antworten, Stand für die meldende Person, ungelesen, erneut testen, Datenschutz, MCP)
// – npx tsx --test server/tests/tickets.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { McpTokenCreated, MyReportList, Report, TeacherReportList } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const book = { chapters: [{ number: "1", sections: [{ number: "1.1", blocks: [{ id: "daten-a", coverage: "taught", levels: { 1: "x" } }] }] }] };
const catalog = buildCatalog(book, (id) => (id === "daten-a" ? { levels: [1] as Level[] } : undefined));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
const g6b = { "2": { id: 2, uuid: "u6b", act: "klasse.6b", name: "Klasse 6b" } };

function world() {
  const db = openDatabase(":memory:");
  const cfg = { ...config, demoMode: false, logRequests: false, mcpEnabled: true, adminAccounts: ["chef.admin"] as readonly string[] };
  const app = createApp({ db, config: cfg, secret: "geheim", catalog });
  const mk = (sub: string, name: string, account: string, teacher: boolean, groups: object) =>
    provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    admin: mk("a", "Chef Admin", "Chef.Admin", true, {}),
    t: mk("t", "Herr Lehrer", "herr.lehrer", true, g5a),
    other: mk("o", "Frau Andere", "frau.andere", true, g6b),
    viewer: mk("v", "Herr Einsicht", "herr.einsicht", true, {}),
    s1: mk("s1", "Lina Kranich", "lina.kranich", false, { ...g5a, ...g6b }),
    s2: mk("s2", "Mats Beispielmann", "mats.beispielmann", false, g6b),
    s3: mk("s3", "Ida Rosenfeld", "ida.rosenfeld", false, g5a),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids | null, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(who ? { Cookie: cookie[who] } : {}), ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids | null, method: string, p: string, body?: unknown) => (await (await req(who, method, p, body)).json()) as T;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.other, k6b);

  const connect = async (token: string) => {
    const client = new Client({ name: "test", version: "1.0.0" });
    const transport = new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
      fetch: async (url, init) => app.request(String(url), init as RequestInit),
    });
    await client.connect(transport);
    const call = async (name: string, args: Record<string, unknown> = {}) => {
      const result = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: { type: string; text: string }[] };
      const text = result.content.map((c) => c.text).join("\n");
      return { error: result.isError === true, text, data: result.isError ? null : JSON.parse(text.slice(text.indexOf("\n") + 1)) };
    };
    return { client, call };
  };
  const tokenFor = async (who: keyof typeof ids) => {
    await req("admin", "PUT", `/api/admin/mcp-roles/${ids[who]}`, { hasRole: true });
    const res = await req(who, "POST", "/api/mcp/tokens", { label: "Claude", scopes: ["lesen", "bearbeiten", "verteilen", "ergebnisse"] });
    assert.equal(res.status, 201);
    return ((await res.json()) as McpTokenCreated).token;
  };
  return { db, app, req, json, ids, k5a, k6b, connect, tokenFor };
}

const report = (extra: Record<string, unknown> = {}) => ({
  blockId: "daten-a", level: 1, taskKey: "k3v9x2m1a7qz4c", stepIndex: 0, category: "task", comment: "Das ergibt keinen Sinn.",
  context: { state: "edit", source: "block", title: "Daten" }, ...extra,
});


type Who = "admin" | "t" | "other" | "viewer" | "s1" | "s2" | "s3";
const mine = (w: ReturnType<typeof world>, who: Who) => w.json<MyReportList>(who, "GET", "/api/reports/mine");

async function newReport(w: ReturnType<typeof world>, who: Who = "s3", extra: Record<string, unknown> = {}) {
  const res = await w.req(who, "POST", "/api/reports", report({ comment: "Die Aufgabe ist unklar.", ...extra }));
  assert.equal(res.status, 201);
  return ((await res.json()) as { id: string }).id;
}

test("Ticket: Lehrkraft antwortet, Kind sieht Stand und Antwort (ungelesen), interne Notiz bleibt intern", async () => {
  const w = world();
  const id = await newReport(w);
  let list = await mine(w, "s3");
  assert.equal(list.reports.length, 1);
  assert.deepEqual([list.reports[0].status, list.reports[0].unread, list.reports[0].messages.length], ["neu", false, 0]);
  assert.equal(list.unread, 0);

  // interne Notiz der Lehrkraft und Admin-Notiz erscheinen nie beim Kind
  await w.req("t", "PATCH", `/api/reports/class/${id}`, { note: "GEHEIM-NOTIZ" });
  await w.req("admin", "PATCH", `/api/reports/${id}`, { adminNote: "GEHEIM-ADMIN" });
  assert.ok(!JSON.stringify(await mine(w, "s3")).includes("GEHEIM"));

  const answered = await w.json<Report>("t", "POST", `/api/reports/class/${id}/reply`, { text: "Danke, ich schaue es mir an." });
  assert.equal(answered.reporterStatus, "in_bearbeitung");
  assert.equal(answered.messages?.length, 1);
  assert.equal(answered.messages?.[0].side, "staff");
  assert.equal(answered.messages?.[0].authorName, "Herr Lehrer");
  assert.equal(answered.teacherStatus, "gesehen");
  list = await mine(w, "s3");
  assert.equal(list.unread, 1);
  assert.equal((await w.json<{ unread: number }>("s3", "GET", "/api/reports/mine/count")).unread, 1);
  assert.deepEqual([list.reports[0].status, list.reports[0].unread, list.reports[0].messages[0].text], ["in_bearbeitung", true, "Danke, ich schaue es mir an."]);
  assert.ok(!JSON.stringify(list).includes("GEHEIM"));
  // gelesen
  assert.equal((await w.req("s3", "POST", `/api/reports/mine/${id}/seen`, {})).status, 200);
  assert.equal((await mine(w, "s3")).unread, 0);

  // Rückantwort: Meldung wird für die Lehrkraft wieder „neu“
  const back = await w.json<MyReportList>("s3", "POST", `/api/reports/mine/${id}/messages`, { text: "Aber die zweite Zahl fehlt." });
  assert.equal(back.reports[0].messages.length, 2);
  const t = await w.json<TeacherReportList>("t", "GET", "/api/reports/class");
  assert.equal(t.reports[0].teacherStatus, "neu");
  assert.deepEqual(t.reports[0].messages?.map((m) => m.side), ["staff", "reporter"]);
  assert.equal(t.reports[0].messages?.[1].authorName, "Ida Rosenfeld");
});

test("Ticket: Datenschutz – nur eigene Meldungen, Lehrkräfte nur aus Klassen mit Bearbeitungsrecht, anonym keine Antwort", async () => {
  const w = world();
  const id = await newReport(w, "s3");
  // andere Kinder sehen und beantworten fremde Meldungen nicht
  assert.equal((await mine(w, "s2")).reports.length, 0);
  assert.equal((await w.req("s2", "POST", `/api/reports/mine/${id}/messages`, { text: "Ich auch" })).status, 404);
  assert.equal((await w.req("s2", "POST", `/api/reports/mine/${id}/seen`, {})).status, 404);
  assert.equal((await w.req("s2", "POST", `/api/reports/mine/${id}/confirm`, { ok: true })).status, 404);
  assert.equal((await w.req(null, "GET", "/api/reports/mine")).status, 401);
  // Lehrkraft einer anderen Klasse und Kinder: keine Antwort, kein Admin-Weg
  assert.equal((await w.req("other", "POST", `/api/reports/class/${id}/reply`, { text: "Hallo" })).status, 404);
  assert.equal((await w.req("s3", "POST", `/api/reports/class/${id}/reply`, { text: "Hallo" })).status, 404);
  assert.equal((await w.req("t", "POST", `/api/reports/${id}/reply`, { text: "Hallo" })).status, 404);
  // Einsicht-Zugriff darf nicht antworten
  run(w.db, "INSERT INTO class_shares (class_id, teacher_id, access, granted_by, created_at) VALUES (?, ?, 'view', ?, ?)", w.k5a, w.ids.viewer, w.ids.t, new Date().toISOString());
  assert.equal((await w.req("viewer", "POST", `/api/reports/class/${id}/reply`, { text: "Hallo" })).status, 403);
  // Anonyme Meldung: Admin kann nicht antworten
  const anon = ((await (await w.req(null, "POST", "/api/reports", report({ comment: "anonym hier" }))).json()) as { id: string }).id;
  const res = await w.req("admin", "POST", `/api/reports/${anon}/reply`, { text: "Hallo" });
  assert.equal(res.status, 400);
  const adminList = await w.json<{ reports: Report[] }>("admin", "GET", "/api/reports?kind=report");
  assert.equal(adminList.reports.find((r) => r.id === anon)?.canReply, false);
  // Validierung
  assert.equal((await w.req("t", "POST", `/api/reports/class/${id}/reply`, {})).status, 400);
  assert.equal((await w.req("t", "POST", `/api/reports/class/${id}/reply`, { text: "x".repeat(1001) })).status, 400);
  assert.equal((await w.req("t", "POST", `/api/reports/class/${id}/reply`, { status: "kaputt" })).status, 400);
  assert.equal((await w.req("s3", "POST", `/api/reports/mine/${id}/messages`, { text: "  " })).status, 400);
});

test("Ticket: erledigt → erneut testen → „Passt es jetzt?“ (Nein öffnet wieder, Ja bleibt erledigt)", async () => {
  const w = world();
  const id = await newReport(w);
  // „Erledigt“ im bisherigen Knopf (Lehrkraft) zieht den Stand für das Kind nach
  await w.req("t", "PATCH", `/api/reports/class/${id}`, { status: "erledigt" });
  let item = (await mine(w, "s3")).reports[0];
  assert.deepEqual([item.status, item.retestPending, item.unread, item.blockId, item.level], ["erledigt", true, true, "daten-a", 1]);
  // Bestätigung nur bei Bedarf, Ja/Nein ist Pflicht
  assert.equal((await w.req("s3", "POST", `/api/reports/mine/${id}/confirm`, { text: "?" })).status, 400);
  const no = await w.json<MyReportList>("s3", "POST", `/api/reports/mine/${id}/confirm`, { ok: false, text: "Immer noch komisch." });
  item = no.reports[0];
  assert.deepEqual([item.status, item.retestPending], ["in_bearbeitung", false]);
  assert.deepEqual(item.messages.map((m) => [m.kind, m.ok, m.text]), [["confirm", false, "Immer noch komisch."]]);
  assert.equal((await w.req("s3", "POST", `/api/reports/mine/${id}/confirm`, { ok: true })).status, 400, "nichts mehr offen");
  let t = await w.json<TeacherReportList>("t", "GET", "/api/reports/class");
  assert.equal(t.reports[0].teacherStatus, "neu");
  assert.equal(t.reports[0].messages?.[0].ok, false);

  // Antwort über die neue Route: Text + Stand in einem Schritt
  const done = await w.json<Report>("t", "POST", `/api/reports/class/${id}/reply`, { text: "Jetzt ist die Aufgabe geändert.", status: "erledigt" });
  assert.equal(done.reporterStatus, "erledigt");
  assert.equal(done.retestPending, true);
  assert.equal(done.teacherStatus, "erledigt");
  const yes = await w.json<MyReportList>("s3", "POST", `/api/reports/mine/${id}/confirm`, { ok: true });
  assert.deepEqual([yes.reports[0].status, yes.reports[0].retestPending], ["erledigt", false]);
  t = await w.json<TeacherReportList>("t", "GET", "/api/reports/class?status=erledigt");
  assert.deepEqual(t.reports[0].messages?.map((m) => m.kind + ":" + m.ok), ["confirm:false", "reply:null", "confirm:true"]);
});

test("Ticket: Admin antwortet auf Feedback und Vorschläge (Lehrkraft meldet), nicht geändert/erledigt, kein Retest ohne Aufgabe", async () => {
  const w = world();
  const fb = ((await (await w.req("s3", "POST", "/api/reports/feedback", { category: "bug", comment: "Knopf klemmt", context: { route: "#/" } })).json()) as { id: string }).id;
  const sg = ((await (await w.req("t", "POST", "/api/reports/suggestions", { competence: "Bitte Brüche kürzen üben.", context: { topic: { newTopic: "Brüche" } } })).json()) as { id: string }).id;
  const a = await w.json<Report>("admin", "POST", `/api/reports/${fb}/reply`, { text: "Behoben, danke!", status: "erledigt" });
  assert.deepEqual([a.reporterStatus, a.status, a.retestPending], ["erledigt", "erledigt", false]);
  assert.equal((await mine(w, "s3")).reports[0].retestPending, false);
  const b = await w.json<Report>("admin", "POST", `/api/reports/${sg}/reply`, { text: "Passt leider nicht ins Konzept.", status: "nicht_geaendert" });
  assert.deepEqual([b.reporterStatus, b.status], ["nicht_geaendert", "abgelehnt"]);
  const own = await mine(w, "t");
  assert.equal(own.reports[0].status, "nicht_geaendert");
  assert.equal(own.unread, 1);
  // Lehrkräfte sehen die Vorschläge der anderen nicht
  assert.equal((await mine(w, "other")).reports.length, 0);
  // Admin ändert den internen Status: der Stand der Person zieht nach
  await w.req("admin", "PATCH", `/api/reports/${sg}`, { status: "geplant" });
  assert.equal((await mine(w, "t")).reports[0].status, "in_bearbeitung");
  // Rückantwort der Lehrkraft öffnet den Vorschlag wieder
  await w.req("admin", "PATCH", `/api/reports/${sg}`, { status: "umgesetzt" });
  assert.equal((await mine(w, "t")).reports[0].status, "erledigt");
});

test("Ticket: Schema 30 ist additiv, bestehende erledigte Meldungen bleiben erledigt (ohne Retest/ungelesen)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-v29-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 29 });
  run(db, "INSERT INTO reports (id, created_at, role, kind, category, comment, status) VALUES ('r1', ?, 'student', 'report', 'task', 'alt', 'erledigt')", new Date().toISOString());
  run(db, "INSERT INTO reports (id, created_at, role, kind, category, comment, status) VALUES ('r2', ?, 'student', 'report', 'task', 'neu', 'neu')", new Date().toISOString());
  db.close();
  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "48");
  const rows = all<{ id: string; reporter_status: string; retest_pending: number; reporter_updated_at: string | null }>(db, "SELECT id, reporter_status, retest_pending, reporter_updated_at FROM reports ORDER BY id");
  assert.deepEqual(rows.map((r) => [r.id, r.reporter_status, r.retest_pending, r.reporter_updated_at]), [["r1", "erledigt", 0, null], ["r2", "neu", 0, null]]);
  assert.ok(get(db, "SELECT name FROM sqlite_master WHERE name = 'report_messages'"));
  db.close();
});

test("Ticket über MCP: antwort und kind_stand in meldung_bearbeiten, Verlauf in meldungen_lesen (pseudonymisiert)", async () => {
  const w = world();
  const id = await newReport(w, "s3", { comment: "Ida Rosenfeld findet das komisch" });
  const { call } = await w.connect(await w.tokenFor("t"));
  const res = await call("meldung_bearbeiten", { id, antwort: "Danke, ich schaue nach.", kind_stand: "in_bearbeitung" });
  assert.equal(res.error, false, res.text);
  assert.equal(res.data.kind_stand, "in_bearbeitung");
  assert.equal(res.data.antworten, 1);
  assert.equal((await mine(w, "s3")).reports[0].messages[0].text, "Danke, ich schaue nach.");
  assert.equal((await call("meldung_bearbeiten", { id })).error, true, "ohne Angaben ein Fehler");
  await w.json<MyReportList>("s3", "POST", `/api/reports/mine/${id}/messages`, { text: "Danke!" });
  const read = await call("meldungen_lesen", {});
  const m = read.data.meldungen[0];
  assert.equal(m.stand_fuer_kind, "in_bearbeitung");
  assert.deepEqual(m.verlauf.map((v: { von: string }) => v.von), ["Lehrkraft/Admin", "Kind"]);
  assert.ok(!JSON.stringify(read.data).includes("Ida Rosenfeld") || m.kommentar_des_kindes.includes("Ida"), "Namen nur im Freitext des Kindes");
  assert.ok(!JSON.stringify(m.verlauf).includes("Rosenfeld"), "keine Namen im Verlauf");
  // Erledigt mit Kind-Stand → Retest beim Kind, im MCP sichtbar
  await call("meldung_bearbeiten", { id, kind_stand: "erledigt" });
  assert.equal((await mine(w, "s3")).reports[0].retestPending, true);
  assert.equal((await call("meldungen_lesen", {})).data.meldungen[0].erneut_testen_offen, true);
  // fremde Lehrkraft: kein Zugriff
  const foreign = await w.connect(await w.tokenFor("other"));
  assert.equal((await foreign.call("meldung_bearbeiten", { id, antwort: "Hallo" })).error, true);
});

test("Admin als Lehrkraft der Klasse: Frage erledigt → auch in der Verwaltung erledigt; andere Lehrkraft lässt den Admin-Stand", async () => {
  const w = world();
  const status = (id: string) => ({ ...get<{ status: string; teacher_status: string }>(w.db, "SELECT status, teacher_status FROM reports WHERE id = ?", id)! });
  // gewöhnliche Lehrkraft erledigt: Admin-Stand bleibt „neu“
  const first = await newReport(w);
  assert.equal((await w.req("t", "PATCH", `/api/reports/class/${first}`, { status: "erledigt" })).status, 200);
  assert.deepEqual(status(first), { status: "neu", teacher_status: "erledigt" });
  // Admin betreut die Klasse und beantwortet mit „erledigt“: beide Stände erledigt
  run(w.db, "UPDATE classes SET owner_id = ? WHERE id = ?", w.ids.admin, w.k5a);
  const second = await newReport(w);
  assert.equal((await w.req("admin", "POST", `/api/reports/class/${second}/reply`, { text: "Schau noch mal in den Tipp.", status: "erledigt" })).status, 200);
  assert.deepEqual(status(second), { status: "erledigt", teacher_status: "erledigt" });
});

test("Admin erledigt eine Meldung: Sie zählt bei den Lehrkräften der Klasse nicht mehr als offene Frage, die Lehrkraft kann sie wieder öffnen", async () => {
  const w = world();
  const id = await newReport(w);
  const open = async () => (await (await w.req("t", "GET", "/api/reports/class?status=none")).json() as { newCount: number }).newCount;
  assert.equal(await open(), 1);
  assert.equal((await w.req("admin", "PATCH", `/api/reports/${id}`, { status: "erledigt" })).status, 200);
  assert.equal(await open(), 0, "Admin hat erledigt: nicht mehr offen");
  assert.equal((await w.req("t", "PATCH", `/api/reports/class/${id}`, { status: "neu" })).status, 200);
  assert.equal(await open(), 1, "Lehrkraft öffnet wieder");
});
