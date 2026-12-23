// Tests: pausierte Runden – speichern/laden, nur vorwärts, Verfall (14 Tage, Hausaufgabe gelöscht), zählt
// nicht für Ergebnisse/Stand, Lehrer-Ansicht „angefangen“, „geschafft“ öffentlicher Pläne auf dem Server –
// npx tsx --test server/tests/paused.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { comparePos, ensurePausedColumns, purgePausedRounds } from "../paused.ts";
import type { Level } from "../../src/content/types.ts";
import type { BlockProgress, ClassProgress } from "../../src/shared/api-types.ts";
import { SESSION_COOKIE } from "../sessions.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, levels: { 1: "x", 2: "y", 3: "z" } });
const book = { id: "jg5", chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a"), block("b")] }] }] };
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true), s: mk("s", "Anna", false), s2: mk("s2", "Ben", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown) => (await (await req(who, method, p, body)).json()) as T;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  return { db, req, json, ids, k5a };
}

/** Sichern an einer Stelle; der Zustand enthält (wie der Player, Snapshot v:2) Stelle, Ergebnis-Marke und gezählte Ergebnisse */
function snap(index: number, phase: number, key: string, extra: { source?: string; count?: number; done?: number; outcomes?: string[]; firstKey?: string; pad?: number } = {}) {
  const done = index + (phase >= 1 ? 1 : 0);
  const outcomes = extra.outcomes ?? Array.from({ length: done }, () => "first");
  return {
    source: extra.source ?? "block:a", href: "#/ueben/a/2/6", title: "Übung a", count: extra.count ?? 6,
    pos: { index, phase, key, step: 0, tries: 0 }, done: extra.done ?? done,
    state: {
      v: 1, marker: `${index}-${phase}-${key}`,
      player: { v: 2, current: { index, task: { key } }, result: phase % 2 === 1 ? { outcome: "first" } : null, record: { outcomes } },
      logs: extra.firstKey ? [{ task: { key: extra.firstKey } }] : [],
      ...(extra.pad ? { pad: "x".repeat(extra.pad) } : {}),
    },
  };
}

test("Speichern und Laden: gleiche Stelle, Zustand und Eingaben; Liste mit „Aufgabe 3 von 6“", async () => {
  const w = world();
  assert.equal((await w.req("s", "GET", "/api/paused/one?source=block:a")).status, 404);
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(2, 0, "k3"))).status, 200);
  const one = await w.json<{ at: number; count: number; pos: { key: string; tries: number }; state: { marker: string }; draft: unknown }>("s", "GET", "/api/paused/one?source=block:a");
  assert.equal(one.at, 3);
  assert.equal(one.count, 6);
  assert.equal(one.pos.key, "k3");
  assert.equal(one.pos.tries, 0);
  assert.equal(one.state.marker, "2-0-k3");
  assert.equal(one.draft, null);
  // Eingaben an genau dieser Stelle
  assert.equal((await w.req("s", "PUT", "/api/paused/draft", { source: "block:a", pos: { index: 2, phase: 0, key: "k3", step: 0, tries: 0 }, inputs: { gewaehlt: [1] } })).status, 200);
  assert.deepEqual((await w.json<{ draft: unknown }>("s", "GET", "/api/paused/one?source=block:a")).draft, { gewaehlt: [1] });
  // an einer anderen Stelle: abgelehnt
  assert.equal((await w.req("s", "PUT", "/api/paused/draft", { source: "block:a", pos: { index: 3, phase: 0, key: "k4", step: 0, tries: 0 }, inputs: {} })).status, 409);
  const list = await w.json<{ source: string; at: number; count: number; href: string }[]>("s", "GET", "/api/paused");
  assert.deepEqual(list.map((item) => [item.source, item.at, item.count, item.href]), [["block:a", 3, 6, "#/ueben/a/2/6"]]);
  // andere Kinder sehen nichts; Lehrkräfte pausieren nie auf dem Server
  assert.deepEqual(await w.json("s2", "GET", "/api/paused"), []);
  assert.equal((await w.req("t", "PUT", "/api/paused", snap(0, 0, "x"))).status, 403);
  assert.deepEqual(await w.json("t", "GET", "/api/paused"), []);
  // verwerfen
  assert.equal((await w.req("s", "DELETE", "/api/paused?source=block:a")).status, 200);
  assert.equal((await w.req("s", "GET", "/api/paused/one?source=block:a")).status, 404);
});

test("Nur vorwärts: keine neu gewürfelte Aufgabe, kein zurückgenommenes Ergebnis, keine frühere Aufgabe", async () => {
  const w = world();
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(2, 0, "k3"))).status, 200);
  // gleiche Stelle, andere Aufgabe (neu gewürfelt)
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(2, 0, "anders"))).status, 409);
  // Ergebnis zurück (Phase 1 → 0)
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(2, 1, "k3"))).status, 200);
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(2, 0, "k3"))).status, 409);
  // frühere Aufgabe
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(1, 1, "k2"))).status, 409);
  // andere Rundenlänge = andere Runde
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(3, 0, "k4", { count: 10 }))).status, 409);
  // gleich bleibt erlaubt (z. B. Tipp geöffnet), vorwärts auch
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(2, 1, "k3"))).status, 200);
  // danach die nächste Aufgabe
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(3, 0, "k4"))).status, 200);
  const one = await w.json<{ at: number; state: { marker: string } }>("s", "GET", "/api/paused/one?source=block:a");
  assert.equal(one.at, 4);
  assert.equal(one.state.marker, "3-0-k4");
  // „done“ muss zur Stelle passen
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(4, 0, "k5", { done: 2 }))).status, 400);
  assert.equal(comparePos({ index: 1, phase: 0, key: "a", step: 0, tries: 0 }, { index: 1, phase: 0, key: "b", step: 0, tries: 0 }), null);
});

test("Verfall: nach 14 Tagen weg (Zugriff und Haushalt), Hausaufgabe gelöscht → pausierte Runde weg", async () => {
  const w = world();
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(1, 0, "k2"))).status, 200);
  const old = new Date(Date.now() - 15 * 86_400_000).toISOString();
  run(w.db, "UPDATE paused_rounds SET updated_at = ?", old);
  assert.equal((await w.req("s", "GET", "/api/paused/one?source=block:a")).status, 404);
  assert.deepEqual(await w.json("s", "GET", "/api/paused"), []);
  // nach dem Verfall darf eine neue Runde von vorn beginnen
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(0, 0, "neu"))).status, 200);
  run(w.db, "UPDATE paused_rounds SET updated_at = ?", old);
  assert.equal(purgePausedRounds(w.db), 1);

  // Hausaufgabe
  const hw = await w.json<{ id: string }>("t", "POST", "/api/assignments", { classId: w.k5a, kind: "block", blockId: "a", level: 2, count: 6, dueDate: null });
  const source = "hw:" + hw.id;
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(3, 1, "k4", { source }))).status, 200);
  // fremde/unbekannte Hausaufgabe: nicht anlegbar
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(0, 0, "x", { source: "hw:gibtsnicht" }))).status, 404);
  // Lehrkraft sieht „angefangen, 4 von 6“ (fertige Aufgaben) mit Datum
  const progress = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k5a}/progress`);
  const item = progress.assignments.find((entry) => entry.id === hw.id)!;
  assert.deepEqual(Object.keys(item.pausedBy ?? {}), [w.ids.s]);
  assert.equal(item.pausedBy![w.ids.s].done, 4);
  assert.equal(item.pausedBy![w.ids.s].count, 6);
  assert.match(item.pausedBy![w.ids.s].since, /^\d{4}-\d{2}-\d{2}T/);
  // Hausaufgaben verfallen nicht nach 14 Tagen (nur mit der Hausaufgabe)
  run(w.db, "UPDATE paused_rounds SET updated_at = ? WHERE source = ?", old, source);
  assert.equal(purgePausedRounds(w.db), 0);
  const kept = await w.json<{ source: string; expiresAt: string | null }[]>("s", "GET", "/api/paused");
  assert.deepEqual(kept.map((entry) => [entry.source, entry.expiresAt]), [[source, null]]);
  assert.equal((await w.req("s", "GET", `/api/paused/one?source=${source}`)).status, 200);
  assert.deepEqual(item.doneBy, []);
  assert.equal(item.tasksBy?.[w.ids.s], undefined);
  // Hausaufgabe gelöscht (zurückgenommen) → pausierte Runde weg
  assert.equal((await w.req("t", "DELETE", `/api/assignments/${hw.id}`)).status, 200);
  assert.equal((await w.req("s", "GET", `/api/paused/one?source=${source}`)).status, 404);
});

test("Pausierte Runden zählen nicht: kein Ergebnis, kein Stand, Hausaufgabe offen; erst die fertige Runde zählt", async () => {
  const w = world();
  const hw = await w.json<{ id: string }>("t", "POST", "/api/assignments", { classId: w.k5a, kind: "block", blockId: "a", level: 2, count: 3, dueDate: null });
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(2, 1, "k3", { count: 3, source: "hw:" + hw.id }))).status, 200);
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(4, 0, "k5"))).status, 200);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results")!.n, 0);
  assert.deepEqual(await w.json<BlockProgress[]>("s", "GET", "/api/progress"), []);
  const assignments = await w.json<{ id: string; done: boolean; rounds: number }[]>("s", "GET", "/api/assignments");
  assert.equal(assignments.find((item) => item.id === hw.id)!.done, false);
  assert.equal(assignments.find((item) => item.id === hw.id)!.rounds, 0);
  const summary = await w.json<{ week: { rounds: number } }>("s", "GET", "/api/progress/summary");
  assert.equal(summary.week.rounds, 0);
  const board = await w.json<{ assignments: { id: string; averageScore: number | null }[] }>("t", "GET", "/api/dashboard");
  assert.equal(board.assignments.find((item) => item.id === hw.id)?.averageScore ?? null, null);
  // Lernstand der Klasse und Verlauf des Kindes: nichts (ohne Runde gibt es nichts zu zählen)
  const history = await w.json<{ runs: unknown[] }>("t", "GET", `/api/classes/${w.k5a}/students/${w.ids.s}/history/a`);
  assert.equal(history.runs?.length ?? 0, 0);
  const lernstand = JSON.stringify(await w.json("t", "GET", `/api/classes/${w.k5a}/lernstand`));
  assert.ok(!lernstand.includes('"attempts":1'), "Lernstand zählt keine pausierte Runde");
  // Runde fertig → zählt wie gewohnt
  const items = [{ level: 2, outcome: "first" }, { level: 2, outcome: "second" }, { level: 2, outcome: "failed" }];
  assert.equal((await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a", level: 2, assignmentId: hw.id, items })).status, 200);
  const after = await w.json<{ id: string; done: boolean }[]>("s", "GET", "/api/assignments");
  assert.equal(after.find((item) => item.id === hw.id)!.done, true);
});

test("„Geschafft“ öffentlicher Pläne auf dem Server: Stand vom Gerät übernehmen, Runden addieren, je Kind", async () => {
  const w = world();
  assert.deepEqual(await w.json("s", "GET", "/api/plan-done/oeffentlich-fit"), {});
  assert.deepEqual(await w.json("s", "POST", "/api/plan-done/oeffentlich-fit/import", { entries: { a: 6, "a,b": 3, kaputt: "x" } }), { a: 6, "a,b": 3 });
  // zweimal übernehmen verdoppelt nicht
  assert.deepEqual(await w.json("s", "POST", "/api/plan-done/oeffentlich-fit/import", { entries: { a: 4 } }), { a: 6, "a,b": 3 });
  assert.deepEqual(await w.json("s", "POST", "/api/plan-done/oeffentlich-fit", { entryKey: "a,b", tasks: 6 }), { a: 6, "a,b": 9 });
  assert.deepEqual(await w.json("s2", "GET", "/api/plan-done/oeffentlich-fit"), {});
  assert.equal((await w.req("s", "POST", "/api/plan-done/oeffentlich-fit", { entryKey: "a", tasks: 0 })).status, 400);
  assert.equal((await w.req("s", "GET", "/api/plan-done/böse key")).status, 400);
});

test("Zweites Fenster: gesicherte Ergebnisse gelten, zurückliegendes Fenster wird abgelehnt, spätes Sichern legt nichts neu an", async () => {
  const w = world();
  const hw = await w.json<{ id: string }>("t", "POST", "/api/assignments", { classId: w.k5a, kind: "block", blockId: "a", level: 2, count: 3, dueDate: null });
  const source = "hw:" + hw.id;
  // Fenster A: Aufgabe 2 zweimal falsch, Lösungsweg gesehen
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(1, 1, "k2", { count: 3, source, outcomes: ["first", "failed"], firstKey: "k1" }))).status, 200);
  // Fenster B liegt zurück (nur 1 Aufgabe fertig): abgelehnt, die pausierte Runde bleibt
  const behind = [{ level: 2, outcome: "first" }];
  assert.equal((await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a", level: 2, assignmentId: hw.id, items: behind })).status, 409);
  assert.equal((await w.req("s", "GET", `/api/paused/one?source=${source}`)).status, 200);
  // Fenster B spielt zu Ende und behauptet „sofort richtig“ für Aufgabe 2 → es zählt der Stand der pausierten Runde
  const items = [{ level: 2, outcome: "first" }, { level: 2, outcome: "first" }, { level: 2, outcome: "first" }];
  assert.equal((await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a", level: 2, assignmentId: hw.id, items })).status, 200);
  const stored = get<{ items_json: string; correct: number }>(w.db, "SELECT items_json, correct FROM results WHERE assignment_id = ?", hw.id)!;
  assert.deepEqual((JSON.parse(stored.items_json) as { outcome: string }[]).map((item) => item.outcome), ["first", "failed", "first"]);
  assert.equal(stored.correct, 2);
  // abgeschlossen: weg für das Kind und die Lehrkraft; ein verspätetes Sichern derselben Runde legt sie nicht neu an
  assert.equal((await w.req("s", "GET", `/api/paused/one?source=${source}`)).status, 404);
  assert.deepEqual(await w.json("s", "GET", "/api/paused"), []);
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(2, 1, "k3", { count: 3, source, outcomes: ["first", "failed", "first"] }))).status, 409);
  // eine neue Runde derselben Hausaufgabe geht
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(0, 1, "n1", { count: 3, source, firstKey: "n1" }))).status, 200);
  // eine andere Runde derselben Quelle (anderer erster Fingerabdruck im Protokoll) lässt die pausierte stehen
  const log = [{ task: { key: "fremd" }, outcome: "first", steps: [] }];
  assert.equal((await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a", level: 2, assignmentId: hw.id, items: [{ level: 2, outcome: "first" }], log })).status, 200);
  assert.equal((await w.req("s", "GET", `/api/paused/one?source=${source}`)).status, 200);
});

test("Quellen und Grenzen: nur echte, sichtbare Quellen; Zustand passt zur Stelle; Ergebnisse bleiben; höchstens 30", async () => {
  const w = world();
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(0, 1, "k1", { source: "block:gibtsnicht" }))).status, 404);
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(0, 1, "k1", { source: "plan:fremder-plan:a" }))).status, 404);
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(0, 1, "k1", { source: "series:gibtsnicht" }))).status, 404);
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(0, 1, "k1", { pad: 130 * 1024 }))).status, 413);
  // Zustand sagt 0 gezählte Ergebnisse, die Stelle 1 → abgelehnt; ebenso eine andere Aufgabe im Zustand als in der Stelle
  const lying = snap(1, 0, "k2");
  lying.state.player.record.outcomes = [];
  assert.equal((await w.req("s", "PUT", "/api/paused", lying)).status, 400);
  const otherTask = snap(1, 0, "k2");
  otherTask.state.player.current.task.key = "ganz-anders";
  assert.equal((await w.req("s", "PUT", "/api/paused", otherTask)).status, 400);
  // schon gezählte Ergebnisse ändern sich nicht
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(0, 1, "k1", { outcomes: ["failed"] }))).status, 200);
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(1, 0, "k2", { outcomes: ["first"] }))).status, 409);
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(1, 0, "k2", { outcomes: ["failed"] }))).status, 200);
  // höchstens 30 je Kind: die älteste freie fällt weg
  const now = Date.now();
  for (let i = 0; i < 29; i++) {
    run(w.db, `INSERT INTO paused_rounds (user_id, source, href, title, task_index, phase, task_key, step, tries, done, count, state_json, created_at, updated_at)
      VALUES (?, ?, '#/', 't', 0, 1, 'k', 0, 0, 1, 6, '{}', ?, ?)`, w.ids.s, "block:alt" + i, new Date(now - (60 - i) * 60_000).toISOString(), new Date(now - (60 - i) * 60_000).toISOString());
  }
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM paused_rounds WHERE user_id = ?", w.ids.s)!.n, 30);
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(0, 1, "k1", { source: "block:b" }))).status, 200);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM paused_rounds WHERE user_id = ?", w.ids.s)!.n, 30);
  assert.equal(get(w.db, "SELECT 1 FROM paused_rounds WHERE source = 'block:alt0'"), undefined);
});

test("Schema v1 hat finished_at und die Indizes von Anfang an; ensurePausedColumns ergänzt eine fehlende Spalte", () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "merici-sprachen-paused-")), "db.sqlite");
  const first = openDatabase(file);
  const columns = (db: Db) => (db.prepare("PRAGMA table_info(paused_rounds)").all() as { name: string }[]).map((c) => c.name);
  assert.ok(columns(first).includes("finished_at"));
  assert.ok(get(first, "SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = 'paused_rounds_updated'"));
  first.exec("DROP INDEX IF EXISTS paused_rounds_updated; ALTER TABLE paused_rounds DROP COLUMN finished_at");
  first.close();
  const db = openDatabase(file);
  ensurePausedColumns(db);
  assert.ok(columns(db).includes("finished_at"));
  assert.equal(purgePausedRounds(db), 0);
  db.close();
});

test("Falsche Antwort, nächster Schritt und ähnliche Aufgabe werden gesichert (Stelle aus der Lücken-Ansicht)", async () => {
  const w = world();
  const stand = (index: number, phase: number, key: string, step: number, tries: number) => {
    const body = snap(index, phase, key);
    const player = { ...body.state.player, current: { index, task: { key }, ...(phase >= 2 ? { twin: true } : {}) }, view: { state: {}, pos: { step, tries } } };
    return { ...body, pos: { index, phase, key, step, tries }, state: { ...body.state, player } };
  };
  for (const [phase, key, step, tries] of [[0, "k1", 0, 0], [0, "k1", 0, 1], [0, "k1", 1, 1], [1, "k1", 1, 2], [2, "z1", 0, 0], [2, "z1", 0, 1], [3, "z1", 0, 1]] as const) {
    assert.equal((await w.req("s", "PUT", "/api/paused", stand(0, phase, key, step, tries))).status, 200, `Phase ${phase}, Schritt ${step}, Versuche ${tries}`);
  }
  const one = await w.json<{ pos: unknown }>("s", "GET", "/api/paused/one?source=block:a");
  assert.deepEqual(one.pos, { index: 0, phase: 3, key: "z1", step: 0, tries: 1 });
  // zurück geht es nicht, und eine falsch angegebene Stelle fällt weiter auf
  assert.equal((await w.req("s", "PUT", "/api/paused", stand(0, 2, "z1", 0, 1))).status, 409);
  assert.equal((await w.req("s", "PUT", "/api/paused", { ...stand(1, 0, "k2", 0, 1), pos: { index: 1, phase: 0, key: "k2", step: 0, tries: 0 } })).status, 400);
});
