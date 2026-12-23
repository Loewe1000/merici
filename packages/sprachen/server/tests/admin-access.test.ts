// Tests: Admin sieht und bearbeitet alle Klassen wie eine Lehrkraft (ohne Zugriffsprotokoll), Aufgaben-Meldungen der Kinder
// für die Lehrkräfte ihrer Klassen, beides auch über MCP – npx tsx --test server/tests/admin-access.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import type { ClassInfo, McpTokenCreated, Report, TeacherReportList } from "../../src/shared/api-types.ts";
import { SESSION_COOKIE } from "../sessions.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const book = { chapters: [{ number: "1", sections: [{ number: "1.1", blocks: [{ id: "daten-a", coverage: "taught", levels: { 1: "x" } }] }] }] };
const catalog = buildCatalog(book, (id) => (id === "daten-a" ? { levels: [1] as Level[] } : undefined));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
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

test("Admin: liest und bearbeitet jede Klasse, andere Lehrkräfte weiterhin nicht (404/403)", async () => {
  const w = world();
  // lesen
  for (const p of [`/api/classes/${w.k5a}/progress`, `/api/classes/${w.k6b}/students`, `/api/classes/${w.k5a}/highlights`]) {
    assert.equal((await w.req("admin", "GET", p)).status, 200, p);
  }
  const progress = await w.json<{ classInfo: ClassInfo; students: unknown[] }>("admin", "GET", `/api/classes/${w.k5a}/progress`);
  assert.equal(progress.classInfo.adminAccess, true);
  assert.equal(progress.classInfo.access, "none");
  assert.equal(progress.classInfo.canAssign, true);
  assert.equal(progress.students.length, 2);
  // fremde Lehrkräfte: 404 (kein Mitglied)
  assert.equal((await w.req("t", "GET", `/api/classes/${w.k6b}/progress`)).status, 404);
  assert.equal((await w.req("other", "GET", `/api/classes/${w.k5a}/students`)).status, 404);
  // schreiben: Unterrichtstage, Zuweisung anlegen und löschen
  assert.equal((await w.req("admin", "PUT", `/api/classes/${w.k6b}/lesson-days`, { days: [2, 4] })).status, 200);
  assert.equal((await w.req("t", "PUT", `/api/classes/${w.k6b}/lesson-days`, { days: [1] })).status, 404);
  const created = await w.req("admin", "POST", "/api/assignments", { classId: w.k6b, blockId: "daten-a", level: 1, count: 5, dueDate: null });
  assert.equal(created.status, 201);
  const assignmentId = ((await created.json()) as { id: string }).id;
  assert.equal((await w.req("t", "POST", "/api/assignments", { classId: w.k6b, blockId: "daten-a", level: 1, count: 5, dueDate: null })).status, 404);
  assert.equal((await w.req("admin", "DELETE", `/api/assignments/${assignmentId}`)).status, 200);
  // Mitglied ohne Zugriff bekommt weiter 403 (Admin-Recht gilt nur für den Admin)
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'teacher', 'manual', ?)", w.k6b, w.ids.viewer, new Date().toISOString());
  assert.equal((await w.req("viewer", "GET", `/api/classes/${w.k6b}/progress`)).status, 403);
  assert.equal((await w.req("viewer", "POST", "/api/assignments", { classId: w.k6b, blockId: "daten-a", level: 1, count: 5, dueDate: null })).status, 403);
  // Teilen und Übergeben darf auch der Admin (kern: class-sharing.test.ts), Betreuung beenden und selbst übernehmen nicht
  assert.equal((await w.req("admin", "GET", `/api/classes/${w.k6b}/sharing`)).status, 200);
  assert.equal((await w.req("admin", "POST", `/api/classes/${w.k6b}/release`)).status, 403);
  assert.equal((await w.req("admin", "POST", `/api/classes/${w.k6b}/claim`)).status, 404, "Admin übernimmt keine fremde Klasse");
  // Schüler:innen bleiben draußen
  assert.equal((await w.req("s1", "GET", `/api/classes/${w.k5a}/progress`)).status, 403);
});

test("Admin: eigene Klassenliste bleibt wie bisher, „Alle Klassen“ nur für Admins mit Lehrkraft", async () => {
  const w = world();
  const own = await w.json<ClassInfo[]>("admin", "GET", "/api/classes");
  assert.equal(own.length, 0, "Admin ohne eigene Klassen: Liste bleibt leer");
  const all = await w.json<ClassInfo[]>("admin", "GET", "/api/admin/classes");
  assert.deepEqual(all.map((c) => c.name).sort(), ["Klasse 5a", "Klasse 6b"]);
  const c5 = all.find((c) => c.id === w.k5a)!;
  assert.equal(c5.ownerName, "Herr Lehrer");
  assert.equal(c5.studentCount, 2);
  assert.equal(c5.adminAccess, true);
  assert.equal((await w.req("t", "GET", "/api/admin/classes")).status, 404);
  assert.equal((await w.req("s1", "GET", "/api/admin/classes")).status, 403);
  assert.equal((await w.req(null, "GET", "/api/admin/classes")).status, 401);
  // Lehrkraft sieht fremde Klasse ohne Mitgliedschaft nicht in der Liste, eigene mit Daten
  const mine = await w.json<ClassInfo[]>("t", "GET", "/api/classes");
  assert.deepEqual(mine.map((c) => c.name), ["Klasse 5a"]);
  assert.equal(mine[0].adminAccess, undefined);
  // Admin, der selbst Mitglied ist: Klasse bleibt in seiner Liste, wo sie war („none“), Zugriff trotzdem
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'teacher', 'manual', ?)", w.k6b, w.ids.admin, new Date().toISOString());
  const list = await w.json<ClassInfo[]>("admin", "GET", "/api/classes");
  assert.equal(list.length, 1);
  assert.equal(list[0].access, "none");
  assert.equal(list[0].adminAccess, true);
  assert.equal((await w.req("admin", "GET", `/api/classes/${w.k6b}/progress`)).status, 200);
});

test("Kein Zugriffsprotokoll: Tabelle entfällt (Schema 29), Protokoll-Routen gibt es nicht mehr", async () => {
  const w = world();
  await w.req("admin", "GET", `/api/classes/${w.k5a}/progress`);
  assert.equal((await w.req("admin", "PUT", `/api/classes/${w.k5a}/lesson-days`, { days: [3] })).status < 300, true);
  assert.equal(get(w.db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'admin_access_log'"), undefined);
  assert.equal((await w.req("admin", "GET", "/api/admin/access-log")).status, 404);
  assert.equal((await w.req("t", "GET", `/api/classes/${w.k5a}/admin-access`)).status, 404);
});

test("Meldungen: Lehrkräfte sehen Aufgaben-Meldungen der Kinder aus ihren Klassen (aktuelle Mitgliedschaften), sonst nichts", async () => {
  const w = world();
  assert.equal((await w.req("s1", "POST", "/api/reports", report({ comment: "Lina fragt" }))).status, 201);
  assert.equal((await w.req("s2", "POST", "/api/reports", report({ comment: "Mats fragt" }))).status, 201);
  assert.equal((await w.req("s3", "POST", "/api/reports", report({ comment: "Ida fragt", category: "hint" }))).status, 201);
  assert.equal((await w.req(null, "POST", "/api/reports", report({ comment: "anonym" }))).status, 201);
  assert.equal((await w.req("s3", "POST", "/api/reports/feedback", { category: "bug", comment: "Allgemeines Feedback", context: { route: "#/" } })).status, 201);
  const suggestion = await w.req("t", "POST", "/api/reports/suggestions", { competence: "Bitte Brüche kürzen üben.", context: { topic: { newTopic: "Brüche" } } });
  assert.equal(suggestion.status, 201);

  const t = await w.json<TeacherReportList>("t", "GET", "/api/reports/class");
  assert.deepEqual(t.reports.map((r) => r.comment).sort(), ["Ida fragt", "Lina fragt"], "5a: Lina (auch in 6b) und Ida – nicht Mats, nicht anonym, kein Feedback/Vorschlag");
  assert.equal(t.newCount, 2);
  assert.deepEqual(t.statusCounts, { alle: 2, neu: 2, gesehen: 0, erledigt: 0 });
  assert.deepEqual(t.byClass.map((c) => [c.className, c.newCount]), [["Klasse 5a", 2]]);
  assert.ok(t.reports.every((r) => r.kind === "report" && r.adminNote === null && r.context?.state === "edit"));
  const lina = t.reports.find((r) => r.comment === "Lina fragt")!;
  assert.deepEqual(lina.classes?.map((c) => c.name), ["Klasse 5a"], "nur Klassen, die die Lehrkraft sehen darf");
  assert.equal(lina.userName, "Lina Kranich");

  // Lina ist in zwei Klassen: auch die Lehrkraft der 6b sieht sie – über die Mitgliedschaft, nicht über class_id beim Melden
  const other = await w.json<TeacherReportList>("other", "GET", "/api/reports/class");
  assert.deepEqual(other.reports.map((r) => r.comment).sort(), ["Lina fragt", "Mats fragt"]);
  assert.deepEqual(other.byClass.map((c) => c.className), ["Klasse 6b"]);
  // Klassenfilter und Stand
  assert.equal((await w.json<TeacherReportList>("t", "GET", `/api/reports/class?class=${w.k6b}`)).reports.length, 0);
  assert.equal((await w.json<TeacherReportList>("t", "GET", "/api/reports/class?status=erledigt")).reports.length, 0);
  // Mitgliedschaft endet → Meldung verschwindet für die Lehrkraft dieser Klasse
  run(w.db, "DELETE FROM memberships WHERE class_id = ? AND user_id = ?", w.k5a, w.ids.s1);
  assert.deepEqual((await w.json<TeacherReportList>("t", "GET", "/api/reports/class")).reports.map((r) => r.comment), ["Ida fragt"]);
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', ?)", w.k5a, w.ids.s1, new Date().toISOString());
  // Lehrkraft ohne Klasse und Schüler:innen: nichts bzw. 404
  assert.equal((await w.json<TeacherReportList>("viewer", "GET", "/api/reports/class")).reports.length, 0);
  assert.equal((await w.req("s1", "GET", "/api/reports/class")).status, 404);
  assert.equal((await w.req(null, "GET", "/api/reports/class")).status, 401);
  assert.equal((await w.json<{ newCount: number }>("t", "GET", "/api/reports/class/count")).newCount, 2);
  // Die Gesamtliste bleibt dem Admin vorbehalten (Teilmenge für Lehrkräfte nur über /class)
  assert.equal((await w.req("t", "GET", "/api/reports")).status, 404);
  assert.equal((await w.json<{ reports: Report[] }>("admin", "GET", "/api/reports?kind=report")).reports.length, 4);
  // Admin sieht in /class alle Klassen
  assert.equal((await w.json<TeacherReportList>("admin", "GET", "/api/reports/class")).reports.length, 3);
  // … und bietet im Klassenfilter alle Klassen an
  const adminList = await w.json<TeacherReportList>("admin", "GET", "/api/reports/class");
  assert.ok(adminList.byClass.length >= 2);
});

test("Meldungen: Lehrkräfte setzen Stand und Notiz (getrennt vom Admin), Admin-Notiz bleibt intern, Einsicht-Freigabe darf nur lesen", async () => {
  const w = world();
  const posted = await w.json<{ id: string }>("s3", "POST", "/api/reports", report({ comment: "Ida fragt" }));
  const other = await w.json<{ id: string }>("s2", "POST", "/api/reports", report({ comment: "Mats fragt" }));
  // Admin schreibt eine interne Notiz
  assert.equal((await w.req("admin", "PATCH", `/api/reports/${posted.id}`, { adminNote: "intern: Generator prüfen" })).status, 200);
  const seen = await w.json<Report>("t", "PATCH", `/api/reports/class/${posted.id}`, { status: "gesehen", note: "Schau ich mir im Unterricht an." });
  assert.equal(seen.teacherStatus, "gesehen");
  assert.equal(seen.teacherNote, "Schau ich mir im Unterricht an.");
  assert.equal(seen.teacherNoteBy, "Herr Lehrer");
  assert.equal(seen.adminNote, null, "interne Admin-Notiz nie an Lehrkräfte");
  const list = await w.json<TeacherReportList>("t", "GET", "/api/reports/class");
  assert.equal(list.newCount, 0);
  assert.equal(list.reports[0].adminNote, null);
  assert.equal((await w.json<TeacherReportList>("t", "GET", "/api/reports/class?status=gesehen")).reports.length, 1);
  // Zahl je Stand für die Filter-Chips, unabhängig vom gewählten Stand
  assert.deepEqual((await w.json<TeacherReportList>("t", "GET", "/api/reports/class?status=gesehen")).statusCounts, { alle: 1, neu: 0, gesehen: 1, erledigt: 0 });
  assert.deepEqual(list.statusCounts, { alle: 1, neu: 0, gesehen: 1, erledigt: 0 });
  // Admin sieht alles: eigener Status unverändert „neu“, dazu Lehrkraft-Stand und Notiz
  const adminList = await w.json<{ reports: Report[]; newCount: number }>("admin", "GET", "/api/reports?kind=report");
  const adminView = adminList.reports.find((r) => r.id === posted.id)!;
  assert.equal(adminView.status, "neu");
  assert.equal(adminView.adminNote, "intern: Generator prüfen");
  assert.equal(adminView.teacherStatus, "gesehen");
  assert.equal(adminView.teacherNote, "Schau ich mir im Unterricht an.");
  assert.equal(adminList.newCount, 2);
  // Prüfungen
  assert.equal((await w.req("t", "PATCH", `/api/reports/class/${posted.id}`, { status: "fertig" })).status, 400);
  assert.equal((await w.req("t", "PATCH", `/api/reports/class/${posted.id}`, { note: "x".repeat(1001) })).status, 400);
  assert.equal((await w.req("t", "PATCH", `/api/reports/class/${other.id}`, { status: "erledigt" })).status, 404, "Kind einer fremden Klasse");
  assert.equal((await w.req("other", "PATCH", `/api/reports/class/${posted.id}`, { status: "erledigt" })).status, 404);
  assert.equal((await w.req("s3", "PATCH", `/api/reports/class/${posted.id}`, { status: "erledigt" })).status, 404);
  assert.equal(((await w.json<Report>("t", "PATCH", `/api/reports/class/${posted.id}`, { note: null })).teacherNote), null);
  // Einsicht-Freigabe: lesen ja, ändern nein; Bearbeiten-Freigabe: ändern ja
  run(w.db, "INSERT INTO class_shares (class_id, teacher_id, access, granted_by, created_at) VALUES (?, ?, 'view', ?, ?)", w.k5a, w.ids.viewer, w.ids.t, new Date().toISOString());
  assert.equal((await w.json<TeacherReportList>("viewer", "GET", "/api/reports/class")).reports.length, 1);
  assert.equal((await w.req("viewer", "PATCH", `/api/reports/class/${posted.id}`, { status: "erledigt" })).status, 403);
  run(w.db, "UPDATE class_shares SET access = 'edit' WHERE teacher_id = ?", w.ids.viewer);
  assert.equal((await w.json<Report>("viewer", "PATCH", `/api/reports/class/${posted.id}`, { status: "erledigt" })).teacherStatus, "erledigt");
  // Admin darf als Lehrkraft in allen Klassen ändern
  assert.equal((await w.json<Report>("admin", "PATCH", `/api/reports/class/${other.id}`, { status: "gesehen" })).teacherStatus, "gesehen");
});

test("MCP: Admin hat dieselben Rechte (alle Klassen), Lehrkräfte lesen Meldungen pseudonymisiert", async () => {
  const w = world();
  const adminToken = await w.tokenFor("admin");
  const teacherToken = await w.tokenFor("t");
  const admin = await w.connect(adminToken);
  const teacher = await w.connect(teacherToken);

  const own = await admin.call("klassen_auflisten");
  assert.equal(own.data.klassen.length, 0);
  const allClasses = await admin.call("klassen_auflisten", { alle: true });
  assert.deepEqual(allClasses.data.klassen.map((k: { name: string }) => k.name).sort(), ["Klasse 5a", "Klasse 6b"]);
  assert.ok(allClasses.data.klassen.every((k: { zugriff: string }) => k.zugriff === "admin-fremde-klasse"));
  assert.ok(!JSON.stringify(allClasses.data).includes("Herr Lehrer"), "keine Lehrkraftnamen");
  assert.equal((await teacher.call("klassen_auflisten", { alle: true })).error, true, "Nicht-Admin: kein alle");
  assert.equal((await teacher.call("klassenstand", { klasse: w.k6b })).error, true, "Nicht-Admin: fremde Klasse gesperrt");
  const status = await admin.call("klassenstand", { klasse: w.k6b });
  assert.equal(status.error, false);
  assert.equal((await admin.call("unterrichtstage_setzen", { klasse: w.k6b, tage: ["Di"] })).error, false);
  assert.equal((await teacher.call("zugriffsprotokoll", { klasse: w.k5a })).error, true, "Werkzeug gibt es nicht mehr");

  // Meldungen
  await w.req("s3", "POST", "/api/reports", report({ comment: "Ida fragt" }));
  await w.req("s2", "POST", "/api/reports", report({ comment: "Mats fragt" }));
  const read = await teacher.call("meldungen_lesen");
  assert.equal(read.error, false);
  assert.equal(read.data.meldungen.length, 1);
  assert.equal(read.data.neu, 1);
  assert.match(read.data.meldungen[0].kind, /^K-[0-9A-Z]{4,6}$/);
  assert.ok(!read.text.includes("Ida Rosenfeld") && !read.text.includes("ida.rosenfeld") && !read.text.includes("Mats"), "keine Namen");
  assert.equal((await teacher.call("meldungen_lesen", { klasse: w.k6b })).error, true, "fremde Klasse");
  const id = read.data.meldungen[0].id as string;
  const edited = await teacher.call("meldung_bearbeiten", { id, stand: "erledigt", notiz: "Besprochen." });
  assert.equal(edited.data.stand, "erledigt");
  assert.equal((await teacher.call("meldungen_lesen", { stand: "neu" })).data.meldungen.length, 0);
  assert.equal((await admin.call("meldungen_lesen")).data.meldungen.length, 2, "Admin: alle Klassen");
  assert.equal((await teacher.call("meldung_bearbeiten", { id: "gibt-es-nicht", stand: "gesehen" })).error, true);
  await admin.client.close();
  await teacher.client.close();
});
