// Tests: „Frei üben“ je Klasse – Einstellung (Recht, Validierung), Sperre für Kinder (Runde, Pause, check), Zugewiesenes bleibt
// erreichbar, user.freiUeben in /api/me, Kind in zwei Klassen (Vereinigung)
// npx tsx --test server/tests/frei-ueben.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { FREI_GESPERRT } from "@schule/kern/server/class-free-practice.ts";
import type { FreiUebenInfo } from "@schule/kern/server/class-free-practice.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type { PracticeSheet, User } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y" } });
const buch = (grade: number, chapters: { number: string; blocks: string[] }[]) => ({
  grade,
  chapters: chapters.map((ch) => ({ number: ch.number, title: `Kapitel ${ch.number}`, sections: [{ number: `${ch.number}.1`, title: "Abschnitt", blocks: ch.blocks.map(block) }] })),
});
// Buch 5: a5 · Buch 6: Kapitel 1 (a6), Kapitel 2 (c6) · Buch 7: a7
const catalog = buildCatalog([buch(5, [{ number: "1", blocks: ["a5"] }]), buch(6, [{ number: "1", blocks: ["a6"] }, { number: "2", blocks: ["c6"] }]), buch(7, [{ number: "1", blocks: ["a7"] }])], () => ({ levels: [1, 2] as Level[] }));
const makeTask: TaskFactory = (blockId, level) => ({
  blockId, level, key: `${blockId}-${level}`,
  steps: [{ instruction: "Rechne.", hint: "", explanation: "", content: [{ t: "text", parts: ["1 + 1 = ", { gap: "number", answer: 2 }] }] }],
} as unknown as Task);

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

type Who = "t" | "other" | "s" | "sBoth";

function world(builtinSheets: readonly PracticeSheet[] = []) {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog, makeTask, builtinSheets });
  const g6 = { "1": { id: 1, uuid: "u6a", act: "klasse.6a", name: "Klasse 6a" } };
  const g7 = { "2": { id: 2, uuid: "u7a", act: "klasse.7a", name: "Klasse 7a" } };
  const g8 = { "3": { id: 3, uuid: "u8a", act: "klasse.8a", name: "Klasse 8a" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lehrer", true, { ...g6, ...g7 }),
    other: mk("o", "Andere", true, { ...g6, ...g8 }),
    s: mk("s", "Kind 6a", false, g6),
    sBoth: mk("sb", "Kind 6a und 7a", false, { ...g6, ...g7 }),
  } as Record<Who, string>;
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<Who, string>;
  const req = (who: Who, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: Who, method: string, p: string, body?: unknown) => (await (await req(who, method, p, body)).json()) as T;
  const cls = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", name)!.id;
  const k6 = cls("Klasse 6a");
  const k7 = cls("Klasse 7a");
  run(db, "UPDATE classes SET owner_id = ? WHERE id IN (?, ?)", ids.t, k6, k7);
  const set = (classId: string, einstellung: unknown, who: Who = "t") => req(who, "PUT", `/api/classes/${classId}/free-practice`, { einstellung });
  const result = (who: Who, blockId: string, extra: Record<string, unknown> = {}) =>
    req(who, "POST", "/api/results", { kind: "block", blockId, level: 1, items: [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "first" }], ...extra });
  const check = async (who: Who, blockId: string) => (await json<{ erlaubt: boolean }>(who, "GET", `/api/free-practice/check/${blockId}`)).erlaubt;
  const me = (who: Who) => json<User>(who, "GET", "/api/me");
  return { db, req, json, ids, k6, k7, set, result, check, me };
}

/** Sichern an Aufgabe 1 (wie im Player: Stelle und Zustand passen zusammen) */
function pause(source: string) {
  return {
    source, href: "#/ueben/a/2/6", title: "Übung", count: 6, pos: { index: 0, phase: 0, key: "k1", step: 0, tries: 0 }, done: 0,
    state: { v: 1, player: { current: { index: 0, twin: false, task: { key: "k1" } }, recorded: null, stepIdx: 0, runs: [{ errors: 0 }], record: { outcomes: [] } }, logs: [] },
  };
}

const FRUEHERE_KAP1 = { modus: "fruehere", kapitel: ["6-1"] };

test("Einstellung: Besitzerin darf, fremde Lehrkraft nicht; Antwort mit Satz und Kapiteln; null setzt zurück", async () => {
  const w = world();
  const start = await w.json<FreiUebenInfo>("t", "GET", `/api/classes/${w.k6}/free-practice`);
  assert.equal(start.einstellung, null);
  assert.equal(start.ownBook, 6);
  assert.deepEqual(start.kapitel.map((ch) => ch.key), ["6-1", "6-2"]);

  const res = await w.set(w.k6, FRUEHERE_KAP1);
  assert.equal(res.status, 200);
  const info = (await res.json()) as FreiUebenInfo;
  assert.deepEqual(info.einstellung, { modus: "fruehere", kapitel: ["6-1"] });
  assert.match(info.zusammenfassung, /Klasse 5/);

  assert.equal((await w.set(w.k6, { modus: "bis-eigener" }, "other")).status, 403, "Lehrkraft ohne Zugriff darf nicht ändern");
  assert.equal((await w.req("other", "GET", `/api/classes/${w.k6}/free-practice`)).status, 403, "und auch nicht lesen");
  assert.equal((await w.set(w.k6, { modus: "fruehere", kapitel: ["6-1"] }, "s")).status, 403, "Kinder nie");
  assert.deepEqual(((await w.json<FreiUebenInfo>("t", "GET", `/api/classes/${w.k6}/free-practice`))).einstellung, { modus: "fruehere", kapitel: ["6-1"] }, "unverändert");

  assert.equal((await w.set(w.k6, null)).status, 200);
  assert.equal((await w.json<FreiUebenInfo>("t", "GET", `/api/classes/${w.k6}/free-practice`)).einstellung, null);
});

test("Einstellung: Validierung (400) bei unbekanntem Modus, fremden Kapiteln und fehlendem Feld", async () => {
  const w = world();
  assert.equal((await w.set(w.k6, { modus: "nur-eigener" })).status, 400);
  assert.equal((await w.set(w.k6, "alle")).status, 400);
  assert.equal((await w.set(w.k6, { modus: "fruehere", kapitel: ["5-1"] })).status, 400, "Kapitel eines anderen Jahrgangs");
  assert.equal((await w.set(w.k6, { modus: "fruehere", kapitel: ["6-9"] })).status, 400, "Kapitel gibt es nicht");
  assert.equal((await w.set(w.k6, { modus: "fruehere", kapitel: [1] })).status, 400, "Kapitel keine Texte");
  assert.equal((await w.req("t", "PUT", `/api/classes/${w.k6}/free-practice`, {})).status, 400, "einstellung fehlt");
  assert.equal((await w.req("t", "PUT", `/api/classes/gibt-es-nicht/free-practice`, { einstellung: { modus: "alle" } })).status, 404);
});

test("Kind: freie Runde einer gesperrten Übung → 403, erlaubte → 200", async () => {
  const w = world();
  assert.equal((await w.result("s", "c6")).status, 200, "ohne Einstellung ist alles frei");
  assert.equal((await w.set(w.k6, FRUEHERE_KAP1)).status, 200);

  const locked = await w.result("s", "c6");
  assert.equal(locked.status, 403);
  assert.equal(((await locked.json()) as { error?: string }).error ?? "", FREI_GESPERRT);
  assert.equal((await w.result("s", "a7")).status, 403, "späterer Jahrgang");
  assert.equal((await w.result("s", "a6")).status, 200, "gewähltes Kapitel des eigenen Jahrgangs");
  assert.equal((await w.result("s", "a5")).status, 200, "früherer Jahrgang");
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results WHERE user_id = ? AND block_id = 'c6'", w.ids.s)!.n, 1, "nur die Runde von vorher, keine neue");

  assert.equal((await w.set(w.k6, { modus: "bis-eigener" })).status, 200);
  assert.equal((await w.result("s", "c6")).status, 200, "eigener Jahrgang ganz frei");
  assert.equal((await w.result("s", "a7")).status, 403);

  // Lehrkräfte (Ausprobieren) sehen immer alles
  assert.equal((await w.result("t", "a7")).status, 200);
});

test("Zugewiesenes bleibt erreichbar: Hausaufgabe und „Zum Üben“ aus gesperrten Jahrgängen", async () => {
  const w = world();
  assert.equal((await w.set(w.k6, { modus: "fruehere" })).status, 200);
  assert.equal((await w.result("s", "c6")).status, 403);
  assert.equal((await w.result("s", "a7")).status, 403);

  const hw = await w.json<{ id: string }>("t", "POST", "/api/assignments", { classId: w.k6, kind: "block", blockId: "c6", level: 1, count: 6, dueDate: null });
  assert.equal((await w.result("s", "c6", { assignmentId: hw.id })).status, 200, "Hausaufgabe");
  assert.equal(get<{ assignment_id: string | null }>(w.db, "SELECT assignment_id FROM results WHERE user_id = ? AND block_id = 'c6'", w.ids.s)!.assignment_id, hw.id, "mit Bezug zur Hausaufgabe");
  assert.equal((await w.result("s", "c6")).status, 200, "die Übung ist der Klasse zugewiesen, auch ohne assignmentId");
  assert.equal((await w.result("s", "a7")).status, 403, "andere Übungen bleiben gesperrt");

  const rel = await w.req("t", "POST", "/api/assign/distribute", { mode: "release", classIds: [w.k6], target: { type: "blocks", blockIds: ["a7"] } });
  assert.ok(rel.status === 200 || rel.status === 201);
  assert.equal((await w.result("s", "a7")).status, 200, "„Zum Üben“ freigegeben");
});

test("/api/me: user.freiUeben nur für Kinder mit Einschränkung", async () => {
  const w = world();
  assert.equal((await w.me("s")).freiUeben, undefined, "nicht eingestellt = alles frei");
  assert.equal((await w.set(w.k6, FRUEHERE_KAP1)).status, 200);
  assert.deepEqual((await w.me("s")).freiUeben, { buecher: [5], kapitel: ["6-1"] });
  assert.equal((await w.me("t")).freiUeben, undefined, "Lehrkräfte immer ohne");
  assert.equal((await w.set(w.k6, { modus: "alle" })).status, 200);
  assert.equal((await w.me("s")).freiUeben, undefined, "„alle“ = alles frei");
});

test("Kind in zwei Klassen: Vereinigung, die großzügigere Einstellung gewinnt", async () => {
  const w = world();
  assert.equal((await w.set(w.k6, FRUEHERE_KAP1)).status, 200);
  assert.equal((await w.set(w.k7, { modus: "bis-eigener" })).status, 200);
  assert.deepEqual((await w.me("sBoth")).freiUeben, { buecher: [5, 6, 7], kapitel: ["6-1"] });
  assert.equal((await w.result("sBoth", "c6")).status, 200, "über Klasse 7a frei");
  assert.equal((await w.result("sBoth", "a7")).status, 200);
  assert.equal((await w.result("s", "c6")).status, 403, "Kind nur in 6a bleibt eingeschränkt");

  assert.equal((await w.set(w.k7, { modus: "alle" })).status, 200);
  assert.equal((await w.me("sBoth")).freiUeben, undefined, "eine Klasse mit „alle“ macht alles frei");
});

test("check-Route: frei, gesperrt, zugewiesen, unbekannte Übung", async () => {
  const w = world();
  assert.equal(await w.check("s", "c6"), true, "ohne Einstellung");
  assert.equal((await w.set(w.k6, FRUEHERE_KAP1)).status, 200);
  assert.equal(await w.check("s", "c6"), false);
  assert.equal(await w.check("s", "a7"), false);
  assert.equal(await w.check("s", "a6"), true);
  assert.equal(await w.check("s", "a5"), true);
  assert.equal(await w.check("s", "gibt-es-nicht"), true, "unbekannte Übung: die Seite meldet selbst, dass es sie nicht gibt");
  assert.equal(await w.check("t", "c6"), true, "Lehrkräfte immer");
  const rel = await w.req("t", "POST", "/api/assign/distribute", { mode: "release", classIds: [w.k6], target: { type: "blocks", blockIds: ["c6"] } });
  assert.ok(rel.status === 200 || rel.status === 201);
  assert.equal(await w.check("s", "c6"), true, "zugewiesen/freigegeben");
  assert.equal((await w.req("s", "GET", "/api/free-practice/check/c6")).status, 200);
});

test("Pausieren: PUT /paused mit block:<gesperrt> → 403, erlaubte und zugewiesene gehen", async () => {
  const w = world();
  assert.equal((await w.req("s", "PUT", "/api/paused", pause("block:c6"))).status, 200, "ohne Einstellung");
  assert.equal((await w.req("s", "DELETE", "/api/paused?source=block:c6")).status, 200);
  assert.equal((await w.set(w.k6, FRUEHERE_KAP1)).status, 200);

  const locked = await w.req("s", "PUT", "/api/paused", pause("block:c6"));
  assert.equal(locked.status, 403);
  assert.equal(((await locked.json()) as { error?: string }).error ?? "", FREI_GESPERRT);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM paused_rounds WHERE user_id = ?", w.ids.s)!.n, 0, "nichts gesichert");
  assert.equal((await w.req("s", "PUT", "/api/paused", pause("block:a6"))).status, 200);

  const hw = await w.json<{ id: string }>("t", "POST", "/api/assignments", { classId: w.k6, kind: "block", blockId: "c6", level: 1, count: 6, dueDate: null });
  assert.ok(hw.id);
  assert.equal((await w.req("s", "PUT", "/api/paused", pause("block:c6"))).status, 200, "zugewiesene Übung lässt sich auch frei pausieren");
});

test("Gemischte Runde: gefälschte assignmentId/sheetId umgeht die Sperre der weiteren Übungen nicht", async () => {
  const w = world();
  assert.equal((await w.set(w.k6, { modus: "fruehere" })).status, 200);
  const items = [{ blockId: "a5", level: 1, outcome: "first" }, { blockId: "c6", level: 1, outcome: "first" }];
  const base = { mix: ["a5", "c6"], items };
  assert.equal((await w.result("s", "a5", base)).status, 403, "ohne Bezug");
  assert.equal((await w.result("s", "a5", { ...base, assignmentId: "gibt-es-nicht" })).status, 403, "gefälschte assignmentId");
  assert.equal((await w.result("s", "a5", { ...base, sheetId: "gibt-es-nicht" })).status, 403, "gefälschte sheetId");
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results WHERE user_id = ?", w.ids.s)!.n, 0, "nichts gespeichert");
});

test("Eingebauter Plan: seine Übungen bleiben trotz Einschränkung erreichbar, wenn er der Klasse freigegeben ist", async () => {
  const sheet: PracticeSheet = {
    id: "builtin-test", slug: "test", title: "Test", published: true, source: "builtin", updatedAt: "2026-01-01T00:00:00.000Z",
    sections: [{ title: "A", items: [{ text: "x", blockIds: ["c6", "a7"] }] }],
  };
  const w = world([sheet]);
  assert.equal((await w.set(w.k6, { modus: "fruehere" })).status, 200);
  assert.equal(await w.check("s", "c6"), false, "noch nicht freigegeben");
  run(w.db, "INSERT INTO sheet_classes (sheet_id, class_id, teacher_id, created_at) VALUES (?, ?, ?, ?)", sheet.id, w.k6, w.ids.t, "2026-01-01T00:00:00.000Z");
  assert.equal(await w.check("s", "c6"), true, "Übung des eingebauten Plans");
  assert.equal(await w.check("s", "a7"), true);
  assert.equal((await w.result("s", "c6")).status, 200);
  assert.equal((await w.req("s", "PUT", "/api/paused", pause("block:a7"))).status, 200);
  assert.equal((await w.result("s", "a6")).status, 403, "andere Übungen bleiben gesperrt");
});

test("„Stärken und Fehler“: gesperrte Übung bleibt sichtbar, aber ohne Üben-Knopf", async () => {
  const w = world();
  const add = (blockId: string, hoursAgo: number) => run(w.db, "INSERT INTO results (user_id, block_id, level, correct, total, score, created_at, items_json, mistakes_json) VALUES (?, ?, 1, 1, 3, 1, ?, ?, ?)",
    w.ids.s, blockId, new Date(Date.now() - hoursAgo * 3_600_000).toISOString(), JSON.stringify([{ level: 1, outcome: "first" }, { level: 1, outcome: "failed" }, { level: 1, outcome: "failed" }]), JSON.stringify([{ code: "x", tag: "Fehler", n: 2, fixed: 0 }]));
  for (const id of ["a6", "c6"]) { add(id, 50); add(id, 26); }
  assert.equal((await w.set(w.k6, FRUEHERE_KAP1)).status, 200);
  const { mistakes } = await w.json<{ mistakes: { blockId: string; practice: boolean }[] }>("s", "GET", "/api/me/rounds");
  assert.deepEqual(Object.fromEntries(mistakes.map((m) => [m.blockId, m.practice])), { a6: true, c6: false });
});

interface Fortschritt { practice: { blockId: string }[]; chapters: { sections: { blocks: { id: string; locked?: boolean }[] }[] }[] }
const geuebt = (w: ReturnType<typeof world>, blockId: string) => run(w.db, "INSERT INTO results (user_id, block_id, level, correct, total, score, created_at, items_json) VALUES (?, ?, 1, 0, 10, 1, ?, ?)",
  w.ids.s, blockId, new Date(Date.now() - 26 * 3_600_000).toISOString(), JSON.stringify(Array.from({ length: 10 }, () => ({ level: 1, outcome: "failed" }))));
/** „Überblick“ unter „Mein Fortschritt“: Übung → gesperrt (kein Üben-Link) */
const ueberblick = async (w: ReturnType<typeof world>) => {
  const data = await w.json<Fortschritt>("s", "GET", "/api/me/progress");
  const blocks = data.chapters.flatMap((ch) => ch.sections.flatMap((s) => s.blocks));
  return { gesperrt: Object.fromEntries(blocks.map((b) => [b.id, b.locked === true])), practice: data.practice.map((p) => p.blockId) };
};

test("„Überblick“: gesperrte Übung bleibt sichtbar, aber ohne Üben-Link; zugewiesen ist sie wieder offen", async () => {
  const w = world();
  for (const id of ["a6", "c6"]) geuebt(w, id);
  const vorher = await ueberblick(w);
  assert.equal(vorher.gesperrt.a6, false);
  assert.equal(vorher.gesperrt.c6, false, "ohne Einstellung ist alles frei");

  assert.equal((await w.set(w.k6, FRUEHERE_KAP1)).status, 200);
  const danach = await ueberblick(w);
  assert.equal(danach.gesperrt.a6, false, "gewähltes Kapitel");
  assert.equal(danach.gesperrt.c6, true, "nicht freigegebenes Kapitel: Stand sichtbar, kein Üben-Link");
  assert.ok(!danach.practice.includes("c6"), "auch keine Empfehlung");

  const rel = await w.req("t", "POST", "/api/assign/distribute", { mode: "release", classIds: [w.k6], target: { type: "blocks", blockIds: ["c6"] } });
  assert.ok(rel.status === 200 || rel.status === 201);
  const frei = await ueberblick(w);
  assert.equal(frei.gesperrt.c6, false, "„Zum Üben“ freigegeben");
  assert.ok(frei.practice.includes("c6"), "und als Empfehlung mit Üben-Knopf");
});

test("„Überblick“: Übung eines freigegebenen eingebauten Plans behält den Üben-Link", async () => {
  const sheet: PracticeSheet = {
    id: "builtin-test", slug: "test", title: "Test", published: true, source: "builtin", updatedAt: "2026-01-01T00:00:00.000Z",
    sections: [{ title: "A", items: [{ text: "x", blockIds: ["c6"] }] }],
  };
  const w = world([sheet]);
  geuebt(w, "c6");
  assert.equal((await w.set(w.k6, { modus: "fruehere" })).status, 200);
  assert.equal((await ueberblick(w)).gesperrt.c6, true, "Plan noch nicht freigegeben");
  run(w.db, "INSERT INTO sheet_classes (sheet_id, class_id, teacher_id, created_at) VALUES (?, ?, ?, ?)", sheet.id, w.k6, w.ids.t, "2026-01-01T00:00:00.000Z");
  assert.equal((await ueberblick(w)).gesperrt.c6, false);
});
