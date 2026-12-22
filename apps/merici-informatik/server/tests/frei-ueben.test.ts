// Tests: „Frei üben“ je Klasse (Recht, Validierung, gesperrte freie Runde, Zugewiesenes bleibt, Vereinigung, check, Pause)
// npx tsx --test server/tests/frei-ueben.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { SESSION_COOKIE } from "@schule/kern/server/sessions.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { FREI_GESPERRT, freiBuecher } from "@schule/kern/server/class-free-practice.ts";
import { freiErlaubt, freiRegelDerKlasse } from "@schule/kern/src/shared/frei-ueben.ts";
import type { Level } from "../../src/content/types.ts";
import type { User } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const blk = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x" } });
const catalog = buildCatalog([
  { grade: 6, chapters: [{ number: "1", title: "Sechs", sections: [{ number: "1.1", blocks: [blk("a6")] }] }] },
  { grade: 7, chapters: [
    { number: "1", title: "Sieben eins", sections: [{ number: "1.1", blocks: [blk("a7")] }] },
    { number: "2", title: "Sieben zwei", sections: [{ number: "2.1", blocks: [blk("b7")] }] },
  ] },
], () => ({ levels: [1] as Level[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const cfg = { ...config, demoMode: false, logRequests: false };
  const app = createApp({ db, config: cfg, secret: "s", catalog });
  const g6 = { "1": { id: 1, uuid: "u6a", act: "klasse.6a", name: "Klasse 6a" } };
  const g7 = { "2": { id: 2, uuid: "u7a", act: "klasse.7a", name: "Klasse 7a" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lehrer", true, { ...g6, ...g7 }),
    other: mk("o", "Andere", true, { ...g6 }),
    s6: mk("s6", "Kind Sechs", false, g6),
    s7: mk("s7", "Kind Sieben", false, g7),
    both: mk("both", "Kind Beide", false, { ...g6, ...g7 }),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const k6 = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6a'")!.id;
  const k7 = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 7a'")!.id;
  for (const id of [k6, k7]) run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, id);
  const set = (classId: string, einstellung: unknown, who: keyof typeof ids = "t") => req(who, "PUT", `/api/classes/${classId}/free-practice`, { einstellung });
  const round = (who: keyof typeof ids, blockId: string, extra: object = {}) => req(who, "POST", "/api/results", { kind: "block", blockId, level: 1, items: [{ level: 1, outcome: "first" }], ...extra });
  return { db, req, ids, k6, k7, set, round };
}

test("Frei üben: Recht und Validierung", async () => {
  const w = world();
  assert.equal((await w.set(w.k6, { modus: "bis-eigener" })).status, 200, "Owner darf");
  assert.equal((await w.set(w.k6, { modus: "bis-eigener" }, "other")).status, 403, "Lehrkraft ohne Bearbeitungsrecht nicht");
  assert.equal((await w.set(w.k6, { modus: "bis-eigener" }, "s6")).status, 403, "Kinder nicht");
  assert.equal((await w.req("t", "PUT", `/api/classes/${w.k6}/free-practice`, {})).status, 400, "einstellung fehlt");
  assert.equal((await w.set(w.k6, { modus: "alles" })).status, 400, "unbekannter Modus");
  assert.equal((await w.set(w.k7, { modus: "fruehere", kapitel: ["6-1"] })).status, 400, "Kapitel gehören nicht zum Jahrgang");
  assert.equal((await w.set(w.k7, { modus: "fruehere", kapitel: ["7-9"] })).status, 400, "Kapitel gibt es nicht");
  assert.equal((await w.set(w.k7, { modus: "fruehere", kapitel: ["7-1"] })).status, 200);
  const info = (await (await w.req("t", "GET", `/api/classes/${w.k7}/free-practice`)).json()) as { einstellung: { modus: string; kapitel: string[] }; zusammenfassung: string };
  assert.deepEqual(info.einstellung, { modus: "fruehere", kapitel: ["7-1"] });
  assert.ok(info.zusammenfassung.length > 0);
  assert.equal((await w.set(w.k7, null)).status, 200, "null = zurück auf alle");
  assert.equal(((await (await w.req("t", "GET", `/api/classes/${w.k7}/free-practice`)).json()) as { einstellung: unknown }).einstellung, null);
});

test("Frei üben: freie Runde gesperrt, erlaubt, zugewiesen; /me; check", async () => {
  const w = world();
  // ohne Einstellung ist alles frei, auch /me ohne freiUeben
  assert.equal((await w.round("s6", "b7")).status, 200, "Standard: alle Jahrgänge");
  assert.equal(((await (await w.req("s6", "GET", "/api/me")).json()) as User).freiUeben, undefined);

  await w.set(w.k6, { modus: "bis-eigener" });
  const me = (await (await w.req("s6", "GET", "/api/me")).json()) as User;
  assert.deepEqual(me.freiUeben, { buecher: [6], kapitel: [] });
  const locked = await w.round("s6", "a7");
  assert.equal(locked.status, 403);
  assert.equal(((await locked.json()) as { error?: string; message?: string }).error ?? "", FREI_GESPERRT);
  assert.equal((await w.round("s6", "a6")).status, 200, "eigener Jahrgang frei");

  // check-Route
  assert.deepEqual(await (await w.req("s6", "GET", "/api/free-practice/check/a7")).json(), { erlaubt: false });
  assert.deepEqual(await (await w.req("s6", "GET", "/api/free-practice/check/a6")).json(), { erlaubt: true });
  assert.deepEqual(await (await w.req("t", "GET", "/api/free-practice/check/a7")).json(), { erlaubt: true }, "Lehrkräfte sehen alles");

  // Hausaufgabe aus gesperrtem Jahrgang: bleibt erreichbar, danach auch die Übung selbst
  const hw = (await (await w.req("t", "POST", "/api/assignments", { classId: w.k6, blockId: "a7", level: 1, count: 5, dueDate: null })).json()) as { id: string };
  assert.equal((await w.round("s6", "a7", { assignmentId: hw.id })).status, 200, "Hausaufgabe immer erreichbar");
  assert.deepEqual(await (await w.req("s6", "GET", "/api/free-practice/check/a7")).json(), { erlaubt: true }, "zugewiesen");
  assert.equal((await w.round("s6", "b7")).status, 403, "andere Übung bleibt gesperrt");
});

test("Frei üben: Kind in zwei Klassen (Vereinigung) und Kapitelauswahl", async () => {
  const w = world();
  await w.set(w.k6, { modus: "bis-eigener" });
  await w.set(w.k7, { modus: "fruehere", kapitel: ["7-1"] });
  assert.equal((await w.round("s7", "a7")).status, 200, "ausgewähltes Kapitel");
  assert.equal((await w.round("s7", "b7")).status, 403, "anderes Kapitel des eigenen Jahrgangs");
  assert.equal((await w.round("s7", "a6")).status, 200, "früherer Jahrgang");
  assert.equal((await w.round("s6", "a7")).status, 403);
  // beide Klassen: Vereinigung
  const me = (await (await w.req("both", "GET", "/api/me")).json()) as User;
  assert.deepEqual(me.freiUeben, { buecher: [6], kapitel: ["7-1"] });
  assert.equal((await w.round("both", "a7")).status, 200);
  assert.equal((await w.round("both", "b7")).status, 403);
  // nicht eingestellte Klasse zählt nicht: das Kind bleibt eingeschränkt
  await w.set(w.k6, null);
  assert.equal((await w.round("both", "b7")).status, 403, "Klasse ohne Einstellung zählt nicht");
  // eine Klasse mit bewusst „alle“ macht alles frei
  await w.set(w.k6, { modus: "alle" });
  assert.equal((await w.round("both", "b7")).status, 200);
  assert.equal(((await (await w.req("both", "GET", "/api/me")).json()) as User).freiUeben, undefined);
});

test("Frei üben: PUT /paused für gesperrte Übung 403, erlaubte ok", async () => {
  const w = world();
  await w.set(w.k6, { modus: "bis-eigener" });
  const pause = (source: string) => ({
    source, href: "#/x", title: "x", count: 6, done: 0, pos: { index: 0, phase: 0, key: "k", step: 0, tries: 0 },
    state: { v: 1, player: { v: 2, current: { index: 0, task: { key: "k" } }, result: null, record: { outcomes: [] } }, logs: [] },
  });
  assert.equal((await w.req("s6", "PUT", "/api/paused", pause("block:a7"))).status, 403);
  assert.equal((await w.req("s6", "PUT", "/api/paused", pause("block:a6"))).status, 200);
  // zugewiesen: erlaubt
  await w.req("t", "POST", "/api/assignments", { classId: w.k6, blockId: "a7", level: 1, count: 5, dueDate: null });
  assert.equal((await w.req("s6", "PUT", "/api/paused", pause("block:a7"))).status, 200);
});

test("Frei üben: Plan-Ausnahme nur für Übungen, die im Plan stehen (fremde sheetId umgeht die Sperre nicht)", async () => {
  const w = world();
  await w.set(w.k6, { modus: "bis-eigener" });
  const sheet = await w.req("t", "POST", "/api/sheets", { slug: "frei-plan", title: "Plan", published: false, sections: [{ title: "A", items: [{ text: "Sechs", blockIds: ["a6"] }] }] });
  assert.equal(sheet.status, 201);
  const plan = (await sheet.json()) as { id: string };
  const shared = await w.req("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "release", classIds: [w.k6] });
  assert.equal(shared.status, 201);
  assert.equal((await w.round("s6", "a6", { sheetId: plan.id })).status, 200, "Übung im Plan");
  const locked = await w.round("s6", "b7", { sheetId: plan.id });
  assert.equal(locked.status, 403, "gesperrte Übung mit fremder sheetId");
  assert.equal(((await locked.json()) as { error?: string }).error ?? "", FREI_GESPERRT);
  assert.equal((await w.round("s6", "a6", { sheetId: plan.id, mix: ["a6", "b7"] })).status, 403, "gesperrte Übung in mix");
});

test("Q1 (12) und Q2 (13) sind zwei Bücher: Klasse 12 sieht Q2 nicht, Klasse 13 schon", () => {
  const q = buildCatalog([12, 13].map((grade) => ({ grade, chapters: [{ number: "1", title: `Kapitel ${grade}`, sections: [{ number: "1.1", blocks: [blk(`q${grade}`)] }] }] })), () => ({ levels: [1] as Level[] }));
  const buecher = freiBuecher(q);
  assert.deepEqual(buecher, [12, 13]);
  const regel = freiRegelDerKlasse({ modus: "bis-eigener" }, 12, buecher);
  assert.equal(freiErlaubt(regel, 12, "1"), true);
  assert.equal(freiErlaubt(regel, 13, "1"), false);
  assert.deepEqual(freiRegelDerKlasse({ modus: "bis-eigener" }, 13, buecher)!.buecher, [12, 13]);
  assert.deepEqual(freiRegelDerKlasse({ modus: "fruehere", kapitel: ["13-1"] }, 13, buecher), { buecher: [12], kapitel: ["13-1"] });
});
