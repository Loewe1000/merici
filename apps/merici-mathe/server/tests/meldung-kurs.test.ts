// Tests: „Fehler melden“ in Kursen und Spielen (packages/kern/server/reports-kurs.ts, packages/kurse/server/meldung.ts):
// gültige und ungültige Angaben, Bereiche, Gäste, Drosselung, Ansicht der Lehrkraft und MCP – npx tsx --test server/tests/meldung-kurs.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { catalog as kurse } from "../course-catalog.app.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { REPORTS_PER_HOUR, sanitizeContext } from "../reports.ts";
import { KURS_BEREICHE, KURS_STAND_MAX, type ReportKurs } from "@schule/kern/src/shared/reports.ts";
import type { McpTokenCreated, MyReportList, ReportList } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = buildCatalog({ chapters: [] }, () => undefined);

// das erste Level des ersten sichtbaren Kurses, wie es im Katalog der App steht
const kapitel = kurse.chapters.find((c) => !kurse.hiddenCourses.has(kurse.courseOfChapter(c)) && kurse.levels.some((l) => l.chapterId === c.id))!;
const level = kurse.levels.find((l) => l.chapterId === kapitel.id)!;
const kursId = kurse.worldOfChapter(kapitel);
const angaben = {
  id: kursId, titel: "Vom Gerät erfunden", art: "spiel", level: { id: level.id, titel: "Auch erfunden" }, adresse: "https://boese.example/",
  stand: "Anzeige: 2 von 5\nBedienfeld: 3/4", fenster: { w: 402, h: 714 }, geraet: "handy", version: "7e280f5",
};
const meldung = (kurs: Record<string, unknown> = {}, rest: Record<string, unknown> = {}) => ({
  blockId: null, level: null, taskKey: null, stepIndex: null, category: "task", comment: "Die Karte verdeckt das Spielfeld.",
  context: { state: "edit", source: "course", route: `#/kurs/${kursId}/${level.id}`, kurs: { ...angaben, ...kurs } }, ...rest,
});

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, mcpEnabled: true, adminAccounts: ["chef.admin"] }, secret: "geheim", catalog });
  const g5a = { "1": { id: 1, uuid: "grp-5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean) =>
    provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { admin: mk("a", "Chef Admin", "chef.admin", true), teacher: mk("t", "Herr Lehrer", "herr.lehrer", true), kind: mk("s", "Lina Kranich", "lina.kranich", false) };
  run(db, "UPDATE classes SET owner_id = ?", ids.teacher);
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids | null, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const mcp = async (who: "admin" | "teacher", name: string) => {
    await req("admin", "PUT", `/api/admin/mcp-roles/${ids[who]}`, { hasRole: true });
    const { token } = (await (await req(who, "POST", "/api/mcp/tokens", { label: "Test", scopes: ["lesen", "ergebnisse"] })).json()) as McpTokenCreated;
    const client = new Client({ name: "test", version: "1.0.0" });
    await client.connect(new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
      fetch: async (url, init) => app.request(String(url), init as RequestInit),
    }));
    const res = await client.callTool({ name, arguments: {} });
    await client.close();
    return (res.content as { text: string }[]).map((c) => c.text).join("\n");
  };
  const gespeichert = () => all<{ context_json: string; role: string; user_id: string | null; category: string }>(db, "SELECT * FROM reports ORDER BY created_at, id").map((r) => ({ ...r, kurs: (JSON.parse(r.context_json) as { kurs: ReportKurs }).kurs }));
  return { db, req, mcp, gespeichert };
}
const fehler = async (res: Response) => ((await res.json()) as { error?: string }).error ?? "";

test("Kurs-Meldung: Titel und Adresse kommen aus dem Katalog, der Rest wird streng geprüft", async () => {
  const { req, gespeichert } = world();
  assert.equal((await req("kind", "POST", "/api/reports", meldung())).status, 201);
  const [{ kurs, category }] = gespeichert();
  assert.equal(category, "task");
  assert.deepEqual(kurs, {
    id: kursId, titel: kurse.worldTitle(kursId), art: "spiel", level: { id: level.id, titel: level.title }, adresse: `#/kurs/${kursId}/${level.id}`,
    stand: angaben.stand, fenster: { w: 402, h: 714 }, geraet: "handy", version: "7e280f5",
  });
  // ohne Level: die Übersicht des Kurses; unpassende Beigaben fallen weg, langer Stand wird gekürzt
  const knapp = sanitizeContext({ ...meldung().context, kurs: { ...angaben, level: undefined, art: "quatsch", fenster: { w: -1, h: "x" }, geraet: "<b>", version: "<script>", stand: "ä".repeat(9000) } }).kurs!;
  assert.deepEqual({ ...knapp, stand: knapp.stand!.length }, { id: kursId, titel: kurse.worldTitle(kursId), art: "kurs", adresse: `#/kurs/${kursId}`, stand: KURS_STAND_MAX });
});

test("Kurs-Meldung: unbekannte Kurse und Level, falsche Bereiche und Angaben zu einer Aufgabe werden abgelehnt", async () => {
  const { db, req } = world();
  const faelle: [Record<string, unknown>, RegExp][] = [
    [meldung({ id: "gibt-es-nicht" }), /Kurs gibt es nicht|Level gibt es nicht/],
    [meldung({ id: "gibt-es-nicht", level: undefined }), /Diesen Kurs gibt es nicht/],
    [meldung({ level: { id: "gibt-es-nicht", titel: "x" } }), /Dieses Level gibt es nicht/],
    [meldung({ id: "../../etc" }), /ungültige Angaben/],
    [meldung({ id: 7 }), /ungültige Angaben/],
    [meldung({ level: { id: 7 } }), /ungültige Angaben/],
    [meldung({}, { category: "solution" }), /was nicht stimmt/],
    [meldung({}, { blockId: "plus", level: 1 }), /./],
    [meldung({}, { taskKey: "k1" }), /./],
    [{ ...meldung(), context: { state: "edit", source: "course", route: "#/kurs" } }, /ungültige Angaben/],
  ];
  for (const [body, text] of faelle) {
    const res = await req("teacher", "POST", "/api/reports", body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.match(await fehler(res), text);
  }
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM reports")!.n, 0);
});

test("Kurs-Meldung: jeder angebotene Bereich und jedes Urteil wird angenommen", async () => {
  const { req } = world();
  for (const art of ["spiel", "kurs"] as const) for (const [category, bereich] of Object.entries(KURS_BEREICHE[art])) {
    assert.equal((await req("teacher", "POST", "/api/reports", meldung({ art }, { category }))).status, 201, `${art}/${category}`);
    for (const u of bereich!.urteile) assert.equal((await req("teacher", "POST", "/api/reports", meldung({ art }, { category, verdict: u.id, comment: "" }))).status, 201, `${art}/${category}/${u.id}`);
  }
});

test("Kurs-Meldung als Gast: ohne Spielstand und Person, dieselbe Begrenzung je Stunde", async () => {
  const { req, gespeichert } = world();
  assert.equal((await req(null, "POST", "/api/reports", meldung())).status, 201);
  const [zeile] = gespeichert();
  assert.equal(zeile.user_id, null);
  assert.equal(zeile.role, "anonymous");
  assert.equal(zeile.kurs.stand, undefined);
  assert.equal(zeile.kurs.level!.id, level.id);
  for (let i = 1; i < REPORTS_PER_HOUR; i++) assert.equal((await req(null, "POST", "/api/reports", meldung())).status, 201);
  assert.equal((await req(null, "POST", "/api/reports", meldung())).status, 429);
  // Kind: eigene Grenze
  for (let i = 0; i < REPORTS_PER_HOUR; i++) assert.equal((await req("kind", "POST", "/api/reports", meldung())).status, 201);
  assert.equal((await req("kind", "POST", "/api/reports", meldung())).status, 429);
});

test("Kurs-Meldung: Team, Lehrkraft und Kind sehen Kurs und Level, das Team antwortet", async () => {
  const { req, mcp } = world();
  await req("kind", "POST", "/api/reports", meldung());
  const [r] = ((await (await req("admin", "GET", "/api/reports")).json()) as ReportList).reports;
  assert.equal(r.blockId, null);
  assert.equal(r.context!.source, "course");
  assert.equal(r.context!.kurs!.level!.titel, level.title);
  const erledigt = await req("admin", "PATCH", `/api/reports/${r.id}`, { status: "erledigt" });
  assert.equal(erledigt.status, 200);
  assert.ok(!((await erledigt.json()) as { retestPending?: boolean }).retestPending, "kein erneuter Test ohne Übung");
  const meine = (await (await req("kind", "GET", "/api/reports/mine")).json()) as MyReportList;
  assert.match(JSON.stringify(meine), new RegExp(level.id));
  for (const [wer, werkzeug] of [["admin", "rueckmeldungen_lesen"], ["teacher", "meldungen_lesen"]] as const) {
    const text = await mcp(wer, werkzeug);
    for (const teil of [level.id, `#/kurs/${kursId}/${level.id}`, "Spielfeld", "402×714", "2 von 5"]) assert.ok(text.includes(teil), `${werkzeug}: ${teil}\n${text}`);
    assert.ok(!text.includes("Kranich"));
  }
});
