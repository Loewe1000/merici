// Tests: Schulferien in der Datenbank (server/ferien.ts, Schema 40) – Startbestand, Rechte, Vorschau/Übernehmen mit
// gemocktem OpenHolidays, Wirkung auf den Schulkalender – npx tsx --test server/tests/ferien.test.ts

import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, SCHEMA_VERSION, type Db } from "../db.ts";
import { diffFerien, fetchRange, setFerienClock } from "@schule/kern/server/ferien.ts";

// fester Tag, damit der Abrufzeitraum (aktuelles Jahr + 2) nicht vom echten Kalenderjahr abhängt
setFerienClock(() => new Date("2026-10-21T12:00:00"));
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { FERIEN_NDS, getFerien, isSchoolDay, setFerien } from "@schule/kern/src/shared/schoolcalendar.ts";
import { freeDayName } from "@schule/kern/src/shared/lessons.ts";
import type { FerienApplied, FerienList, FerienPreview } from "../../src/shared/api-types.ts";
import { SESSION_COOKIE } from "../sessions.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; setFerien(FERIEN_NDS.map(([a, b]) => [a, b] as const)); });

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["chef.admin"] }, secret: "geheim", catalog: buildCatalog([], () => ({ levels: [] })) });
  const mk = (sub: string, name: string, account: string, teacher: boolean) =>
    provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: { "1": { id: 1, uuid: "g", act: "klasse.5a", name: "Klasse 5a" } } }, options).user.id;
  const ids = { admin: mk("a", "Chef Admin", "chef.admin", true), teacher: mk("t", "Herr Lehrer", "herr.lehrer", true), kid: mk("k", "Lina Kranich", "lina.kranich", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids | null, method: string, p: string) =>
    app.request(p, { method, headers: { ...(method === "POST" ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) }, body: method === "POST" ? "{}" : undefined });
  return { db, req };
}

const item = (startDate: string, endDate: string, name: string, extra: object = {}) =>
  ({ id: crypto.randomUUID(), startDate, endDate, type: "School", name: [{ language: "DE", text: name }], regionalScope: "Regional", temporalScope: "FullDay", nationwide: false, subdivisions: [{ code: "DE-NI", shortName: "NI" }], ...extra });
const mockApi = (body: unknown, status = 200) => {
  const urls: string[] = [];
  globalThis.fetch = (async (input: unknown) => { urls.push(String(input)); return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }); }) as typeof fetch;
  return urls;
};

test("Migration: Startbestand aus den eingebauten Ferien, Schema 40", () => {
  const { db } = world();
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, String(SCHEMA_VERSION));
  const rows = all<{ from_date: string; source: string; name: string }>(db, "SELECT from_date, source, name FROM school_holidays ORDER BY from_date");
  assert.equal(rows.length, FERIEN_NDS.length);
  assert.ok(rows.every((row) => row.source === "builtin"));
  assert.equal(rows.find((row) => row.from_date === "2026-10-12")!.name, "Herbstferien");
});

test("öffentliche Route liefert [von, bis, Name]", async () => {
  const { req } = world();
  const res = await req(null, "GET", "/api/calendar/ferien");
  assert.equal(res.status, 200);
  const list = (await res.json()) as string[][];
  assert.ok(list.some(([from, to, name]) => from === "2026-10-12" && to === "2026-10-24" && name === "Herbstferien"));
});

test("Rechte: nur Admins; Lehrkraft 403, Kind 403, ohne Anmeldung 401", async () => {
  const { req } = world();
  mockApi([item("2026-10-12", "2026-10-24", "Herbstferien")]);
  for (const [method, p] of [["GET", "/api/admin/ferien"], ["POST", "/api/admin/ferien/preview"], ["POST", "/api/admin/ferien/apply"]] as const) {
    assert.equal((await req("teacher", method, p)).status, 403, p);
    assert.equal((await req("kid", method, p)).status, 403, p);
    assert.equal((await req(null, method, p)).status, 401, p);
  }
  const ok = await req("admin", "GET", "/api/admin/ferien");
  assert.equal(ok.status, 200);
  const list = (await ok.json()) as FerienList;
  assert.equal(list.knownUntil, "2030-08-21");
});

test("Vorschau und Übernehmen mit gemocktem OpenHolidays", async () => {
  const { req, db } = world();
  const urls = mockApi([
    item("2026-10-12", "2026-10-24", "Herbstferien"), // unverändert (nur Name gleich)
    item("2026-05-15", "2026-05-15", "Tag nach Himmelfahrt"), // gleicher Tag, anderer Name
    item("2026-12-21", "2027-01-09", "Weihnachtsferien"), // verschoben
    item("2027-06-01", "2027-06-01", "Neuer Tag"), // neu
    item("2027-09-01", "2027-09-05", "Lokal", { subdivisions: [{ code: "DE-NI-XX" }] }), // nicht landesweit: ignoriert
    item("2027-09-06", "2027-09-07", "Anders", { type: "Public" }), // kein Schulferientyp
  ]);
  const before = (await (await req("admin", "GET", "/api/admin/ferien")).json()) as FerienList;
  const res = await req("admin", "POST", "/api/admin/ferien/preview");
  assert.equal(res.status, 200);
  const preview = (await res.json()) as FerienPreview;
  assert.match(urls[0], /subdivisionCode=DE-NI/);
  assert.equal(preview.range.from, fetchRange(new Date("2026-10-21T12:00:00")).from);
  assert.equal(preview.fetched, 4);
  assert.equal(preview.unchanged, 1);
  assert.deepEqual(preview.changes.added.map((i) => i.name), ["Neuer Tag"]);
  assert.deepEqual(preview.changes.changed.map((e) => [e.old.from, e.new.from]).sort(), [["2026-05-15", "2026-05-15"], ["2026-12-23", "2026-12-21"]]);
  assert.ok(preview.changes.removed.some((r) => r.from === "2026-07-02")); // nicht mehr geliefert → entfällt
  // Vorschau speichert nichts
  assert.equal(((await (await req("admin", "GET", "/api/admin/ferien")).json()) as FerienList).holidays.length, before.holidays.length);

  const applied = (await (await req("admin", "POST", "/api/admin/ferien/apply")).json()) as FerienApplied;
  assert.equal(applied.applied.added, 1);
  assert.ok(applied.holidays.some((h) => h.from === "2027-06-01" && h.source === "openholidays"));
  assert.ok(applied.holidays.some((h) => h.from === "2026-12-21" && h.to === "2027-01-09"));
  assert.ok(!applied.holidays.some((h) => h.from === "2026-12-23"));
  assert.ok(!applied.holidays.some((h) => h.from === "2026-07-02"));
  assert.ok(applied.holidays.some((h) => h.from === "2030-07-11")); // außerhalb des Zeitraums unberührt
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM school_holidays WHERE from_date = '2026-10-12'")!.n, 1);
  // wirkt auf den Schulkalender (Server)
  assert.equal(isSchoolDay("2027-06-01"), false);
  assert.equal(isSchoolDay("2026-07-06"), true, "Sommerferien 2026 entfallen in diesem Mock");
  assert.equal(freeDayName("2026-05-15"), "Tag nach Himmelfahrt");
});

test("API-Fehler: freundliche Meldung, nichts geändert; leere Antwort wird nicht übernommen", async () => {
  const { req, db } = world();
  mockApi({ title: "Bad Request" }, 400);
  const bad = await req("admin", "POST", "/api/admin/ferien/preview");
  assert.equal(bad.status, 503);
  assert.match(((await bad.json()) as { error: string }).error, /OpenHolidays/);
  globalThis.fetch = (async () => { throw new TypeError("fetch failed"); }) as typeof fetch;
  assert.equal((await req("admin", "POST", "/api/admin/ferien/apply")).status, 503);
  mockApi([]);
  assert.equal((await req("admin", "POST", "/api/admin/ferien/apply")).status, 503);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM school_holidays")!.n, FERIEN_NDS.length);
});

test("setFerien ersetzt die Liste; getFerien und isSchoolDay folgen", () => {
  assert.equal(isSchoolDay("2026-10-14"), false);
  setFerien([["2026-10-13", "2026-10-13", "Testtag"]]);
  assert.equal(isSchoolDay("2026-10-14"), true);
  assert.equal(isSchoolDay("2026-10-13"), false);
  assert.equal(freeDayName("2026-10-13"), "Testtag");
  assert.deepEqual(getFerien(), [["2026-10-13", "2026-10-13", "Testtag"]]);
  setFerien([["2026-10-13", "2026-10-13"]]);
  assert.equal(getFerien()[0][2], "schulfreier Tag");
});

test("diffFerien: gleiche Daten, anderer Name = geändert", () => {
  const row = { id: "x", from: "2026-05-26", to: "2026-05-26", name: "schulfreier Tag", source: "builtin" as const, updatedAt: "" };
  const d = diffFerien([row], [{ from: "2026-05-26", to: "2026-05-26", name: "Pfingstferien" }], { from: "2026-01-01", to: "2028-12-31" });
  assert.equal(d.changed.length, 1);
  assert.equal(d.unchanged, 0);
});
