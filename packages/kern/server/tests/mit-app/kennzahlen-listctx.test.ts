// listCtx (apps/<app>/server/lernstand.ts, Paket 10a): je Kind derselbe Kontext wie kidCtx, aber gebündelt geladen - Gleichheit
// (auch bei Teilverteilung, mehreren Klassen, Kind ohne Klasse) und Messung der Abfragen gegenüber einer Schleife mit kidCtx.
// npx tsx --test ../../packages/kern/server/tests/mit-app/kennzahlen-listctx.test.ts   (in einer App)
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildCatalog } from "@app/server/blocks.ts";
import { DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { kidCtx, listCtx } from "@app/server/lernstand.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b", "c"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));
const G5A = { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" };
const G5B = { id: 2, uuid: "u5b", act: "klasse.5b", name: "Klasse 5b" };

function welt() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "listctx-"));
  const db: Db = openDatabase(path.join(dir, "test.sqlite"));
  const kind = (sub: string, groups: Record<string, typeof G5A>) => provisionUser(db, { sub, name: sub, groups }, options).user.id;
  const teacher = provisionUser(db, { sub: "t", name: "t", roles: ["Lehrer"], groups: { "1": G5A, "2": G5B } }, options).user.id;
  const ids = {
    anna: kind("anna", { "1": G5A }), ben: kind("ben", { "1": G5A, "2": G5B }), cleo: kind("cleo", {}), dora: kind("dora", { "2": G5B }),
  };
  const klasse = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", name)!.id;
  const k = { a: klasse("Klasse 5a"), b: klasse("Klasse 5b") };
  return { dir, db, ids, k, teacher, close: () => { db.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
}

const runde = (db: Db, user: string, block_: string, at: string, korrekt = 5, gesamt = 6, extra = "") =>
  run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', ?, 2, ?, ?, 80, ?, ?)",
    user, block_, korrekt, gesamt, at, JSON.stringify(Array.from({ length: gesamt }, (_, i) => ({ blockId: block_, level: 2, outcome: i < korrekt ? "first" : "wrong" })) as unknown[]) + extra);

test("listCtx: je Kind derselbe Kontext wie kidCtx (Teilverteilung, zwei Klassen, Kind ohne Klasse, unbekannte Person)", () => {
  const w = welt();
  try {
    const now = new Date();
    const heute = now.toLocaleDateString("sv-SE");
    const spaeter = new Date(now.getTime() + 7 * 86_400_000).toLocaleDateString("sv-SE");
    const frueher = new Date(now.getTime() - 3 * 86_400_000).toISOString();
    const t = w.teacher;
    // Klassen-Hausaufgabe in 5a, Teil-Hausaufgabe in 5a nur für Anna, Freigabe in 5b
    run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_by, created_at) VALUES ('h1', ?, 'block', 'a', 1, 6, ?, ?, ?)", w.k.a, spaeter, t, "2026-11-02T09:00:00.000Z");
    run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_by, created_at, audience) VALUES ('h2', ?, 'block', 'b', 1, 6, ?, ?, ?, 'students')", w.k.a, spaeter, t, "2026-11-03T09:00:00.000Z");
    run(w.db, "INSERT INTO homework_recipients (assignment_id, group_id, user_id, created_at) VALUES ('h2', NULL, ?, ?)", w.ids.anna, "2026-11-03T09:00:00.000Z");
    run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'c', ?, ?)", w.k.b, t, "2026-11-04T09:00:00.000Z");
    for (const [user, b] of [[w.ids.anna, "a"], [w.ids.anna, "b"], [w.ids.ben, "a"], [w.ids.ben, "c"], [w.ids.dora, "c"], [w.ids.cleo, "b"]] as const) runde(w.db, user, b, frueher);
    run(w.db, "INSERT INTO block_states (user_id, block_id, level, mastered, mastered_at) VALUES (?, 'a', 2, 1, ?)", w.ids.anna, frueher);
    assert.ok(heute <= spaeter);

    const namen = new Map(Object.values(w.ids).map((id) => [id, get<{ name: string }>(w.db, "SELECT name FROM users WHERE id = ?", id)!.name]));
    const liste = listCtx(w.db, catalog, [], [...Object.values(w.ids), w.ids.anna, "gibt-es-nicht"], now);
    assert.deepEqual([...liste.keys()].sort(), Object.values(w.ids).sort(), "unbekannte Person fehlt, Doppelte einmal");
    for (const id of Object.values(w.ids)) {
      assert.deepStrictEqual(liste.get(id), kidCtx(w.db, catalog, [], { id, name: namen.get(id)! }, now), `Kontext von ${namen.get(id)}`);
    }
    // die Teilverteilung wirkt je Kind: Anna hat die Hausaufgabe zu b, Ben nicht
    assert.deepEqual(liste.get(w.ids.anna)!.homeworkByBlock.b, { open: true, due: spaeter });
    assert.equal(liste.get(w.ids.ben)!.homeworkByBlock.b, undefined);
    const eigene = (id: string) => liste.get(id)!.units.filter((unit) => !unit.recipients || unit.recipients.has(id)).map((unit) => unit.id);
    assert.deepEqual(eigene(w.ids.ben), ["h1"]);
    assert.deepEqual(eigene(w.ids.anna).sort(), ["h1", "h2"]);
    // Ben ist in zwei Klassen: Hausaufgabe aus 5a und Freigabe aus 5b stehen in „verteilt“, Cleo ohne Klasse hat nichts
    assert.ok(liste.get(w.ids.ben)!.distributed.includes("a") && liste.get(w.ids.ben)!.distributed.includes("c"));
    assert.deepEqual(liste.get(w.ids.cleo)!.distributed, []);
    assert.equal(listCtx(w.db, catalog, [], [], now).size, 0);
  } finally { w.close(); }
});

test("listCtx: Messung - Zahl der Abfragen wächst kaum mit der Kinderzahl, die Schleife mit kidCtx je Kind schon", (t) => {
  const w = welt();
  try {
    const now = new Date();
    const frueher = new Date(now.getTime() - 2 * 86_400_000).toISOString();
    const spaeter = new Date(now.getTime() + 5 * 86_400_000).toLocaleDateString("sv-SE");
    const kinder: string[] = [];
    for (let i = 0; i < 40; i++) kinder.push(provisionUser(w.db, { sub: `k${i}`, name: `Kind ${i}`, groups: { "1": G5A } }, options).user.id);
    for (let i = 0; i < 3; i++) run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_by, created_at) VALUES (?, ?, 'block', ?, 1, 6, ?, ?, ?)", `m${i}`, w.k.a, ["a", "b", "c"][i]!, spaeter, w.teacher, `2026-11-0${i + 1}T09:00:00.000Z`);
    w.db.exec("BEGIN");
    for (const id of kinder) for (let r = 0; r < 20; r++) runde(w.db, id, ["a", "b", "c"][r % 3]!, frueher);
    w.db.exec("COMMIT");

    const zaehlen = (fn: () => void) => {
      let n = 0;
      const orig = w.db.prepare.bind(w.db);
      (w.db as unknown as { prepare: unknown }).prepare = (sql: string) => { n++; return orig(sql); };
      const start = performance.now();
      try { fn(); } finally { delete (w.db as unknown as { prepare?: unknown }).prepare; }
      return { n, ms: performance.now() - start };
    };
    const namen = new Map(kinder.map((id, i) => [id, `Kind ${i}`]));
    const mit = (ids: string[]) => zaehlen(() => { listCtx(w.db, catalog, [], ids, now); });
    const schleife = (ids: string[]) => zaehlen(() => { for (const id of ids) kidCtx(w.db, catalog, [], { id, name: namen.get(id)! }, now); });
    const l20 = mit(kinder.slice(0, 20));
    const l40 = mit(kinder);
    const s20 = schleife(kinder.slice(0, 20));
    const s40 = schleife(kinder);
    t.diagnostic(`Abfragen: listCtx 20 Kinder ${l20.n}, 40 Kinder ${l40.n}; Schleife kidCtx 20 Kinder ${s20.n}, 40 Kinder ${s40.n}`);
    t.diagnostic(`Zeit (ms): listCtx ${l20.ms.toFixed(0)} / ${l40.ms.toFixed(0)}; Schleife ${s20.ms.toFixed(0)} / ${s40.ms.toFixed(0)}`);
    assert.ok(l40.n < s40.n / 2, `listCtx braucht weniger als die Hälfte der Abfragen (${l40.n} gegen ${s40.n})`);
    assert.ok(s40.n > s20.n * 1.8, "die Schleife wächst mit der Kinderzahl");
    assert.ok(l40.n - l20.n < s40.n - s20.n, "listCtx wächst langsamer");
  } finally { w.close(); }
});

test("listCtx: gleiche Kontexte bei Wiederholung (nichts bleibt zwischen den Aufrufen hängen)", () => {
  const w = welt();
  try {
    const now = new Date();
    runde(w.db, w.ids.anna, "a", new Date(now.getTime() - 86_400_000).toISOString());
    const eins = listCtx(w.db, catalog, [], [w.ids.anna, w.ids.ben], now);
    runde(w.db, w.ids.anna, "b", new Date(now.getTime() - 3_600_000).toISOString());
    const zwei = listCtx(w.db, catalog, [], [w.ids.anna], now);
    assert.equal([...eins.get(w.ids.anna)!.data.get(w.ids.anna)!.items.keys()].length, 1);
    assert.equal([...zwei.get(w.ids.anna)!.data.get(w.ids.anna)!.items.keys()].length, 2, "frisch geladen, kein Zwischenspeicher");
    assert.ok(crypto.randomUUID());
  } finally { w.close(); }
});
