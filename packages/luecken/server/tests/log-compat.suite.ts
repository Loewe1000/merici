// Golden-Fixtures: dieselben gespeicherten Aufgaben, Protokolle und Zustände in Altform und neuer Form (Kern-Modell)
// müssen an allen Leseorten des Servers dasselbe Ergebnis liefern (Schritt 2A, packages/luecken/server/log-compat.ts).
// Läuft in jeder Lücken-App über server/tests/log-compat.test.ts: npx tsx --test server/tests/log-compat.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildCatalog, validateLog } from "@app/server/blocks.ts";
import { DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { all, get, openDatabase, run, type Db } from "@app/server/db.ts";
import { loadExample, syncInputErrors } from "../fehler.ts";
import { trustedTask } from "@app/server/mcp/anon.ts";
import { pausePosOf } from "@app/server/paused.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { sanitizeContext } from "@app/server/reports.ts";
import { validateWorksheet, worksheetFromRow, type WorksheetRow } from "@app/server/worksheets.ts";
import { taskKey } from "@app/src/content/blocks/registry";
import type { Level } from "@app/src/content/types";
import { parseLog, readLog, readLogEntry, readTask } from "../log-compat.ts";

const fixture = <T>(name: string): T => JSON.parse(readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url)), "utf8")) as T;
const logOld = fixture<unknown[]>("log.old.json");
const logNew = fixture<unknown[]>("log.new.json");
const tasks = fixture<{ A: Record<string, unknown>; B: Record<string, unknown>; coreA: Record<string, unknown>; coreB: Record<string, unknown> }>("tasks.json");
const snapshots = fixture<Record<string, { v1: never; v2: never; pos: unknown }>>("snapshots.json");
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));

test("log-compat: Aufgabe in beiden Formen gelesen, Altform kommt heraus, idempotent", () => {
  for (const [old, neu] of [[tasks.A, tasks.coreA], [tasks.B, tasks.coreB]] as const) {
    assert.deepEqual(readTask(neu), old);
    assert.equal(readTask(old), old, "Altform: dieselbe Instanz");
    assert.deepEqual(readTask(readTask(neu)), old);
  }
  // seed 0 ⇄ fehlt; Fassungen, Verfahren und Vorlagen-Version wandern in data und zurück
  assert.equal("seed" in (readTask(tasks.coreA) as object), false);
  assert.equal((readTask(tasks.coreB) as { seed?: number }).seed, 4021);
  // alles andere: null (Aufrufer lehnen wie bisher ab)
  for (const junk of [null, undefined, 5, "x", [], {}, { steps: "x" }, { kind: "kodier", data: {} }, { kind: "luecken", data: {} }]) assert.equal(readTask(junk), null, JSON.stringify(junk));
});

test("log-compat: Protokoll der neuen Form liest sich wie das der Altform", () => {
  assert.deepEqual(readLog(logNew), logOld);
  assert.deepEqual(readLog(logOld), logOld);
  assert.deepEqual(parseLog(JSON.stringify(logNew)), logOld);
  assert.deepEqual(parseLog(JSON.stringify(logOld)), logOld);
  assert.equal(readLog(logOld)![0], logOld[0], "Altform: Einträge bleiben dieselben Instanzen");
  assert.deepEqual(readLog(readLog(logNew)), logOld, "idempotent");
  assert.equal(parseLog(null), null);
  assert.equal(parseLog("kein json"), null);
  assert.equal(parseLog('{"a":1}'), null);
  // unbekannte Einträge unverändert (die Prüfungen der Aufrufer lehnen sie wie bisher ab)
  assert.equal(readLogEntry(null), null);
  const other = { task: { blockId: "x", kind: "kodier", data: {} }, outcome: "first", log: { score: 3 } };
  assert.deepEqual(readLogEntry(other), other);
});

test("validateLog: beide Formen werden angenommen und in der Altform gespeichert", () => {
  const old = validateLog(clone(logOld), 2);
  const neu = validateLog(clone(logNew), 2);
  assert.ok(old.log && neu.log, "beide gültig");
  assert.deepEqual(neu.log, old.log);
  assert.deepEqual(old.log, logOld);
  // dieselben Mängel werden in beiden Formen abgelehnt
  const broken = (log: unknown[]) => { const c = clone(log) as { steps?: unknown; log?: unknown }[]; delete c[0].steps; delete c[0].log; return validateLog(c, 2); };
  assert.deepEqual(broken(logNew), broken(logOld));
  assert.equal(broken(logOld).log, null);
  assert.equal(validateLog(clone(logNew), 3).log, null);
});

test("Meldung: context.task in beiden Formen, gespeichert wird die Altform; trustedTask prüft den Schlüssel", () => {
  const old = sanitizeContext({ state: "edit", source: "player", task: clone(tasks.A) });
  const neu = sanitizeContext({ state: "edit", source: "player", task: clone(tasks.coreA) });
  assert.deepEqual(neu, old);
  assert.deepEqual(old.task, tasks.A);
  // taskKey rechnet über Einstieg und Schritte; der gespeicherte Schlüssel gehört zur Altform
  const key = taskKey(tasks.A as never);
  assert.deepEqual(trustedTask(tasks.A, key), tasks.A);
  assert.deepEqual(trustedTask(tasks.coreA, key), tasks.A);
  assert.equal(trustedTask(tasks.coreA, "falsch"), undefined);
  assert.equal(trustedTask({ kind: "kodier", data: {} }, key), undefined);
  assert.equal(trustedTask(undefined, key), undefined);
  // anonym: keine Aufgabe, in keiner Form
  assert.equal(sanitizeContext({ task: tasks.coreA }, true).task, undefined);
});

const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Plus", blocks: [{ id: "plus", title: "Addieren", levels: { 1: "leicht", 2: "mittel" } }] }] }] }, () => ({ levels: [1, 2] as Level[] }));

test("Aufgabenserie: beide Formen speichern dasselbe und lesen sich gleich", () => {
  const sheet = (A: unknown, B: unknown) => ({ title: "Serie", mode: "fixed", items: [{ blockId: "plus", level: 1, task: A }, { blockId: "plus", level: 2, task: B }] });
  const old = validateWorksheet(sheet(clone(tasks.A), clone(tasks.B)), catalog);
  const neu = validateWorksheet(sheet(clone(tasks.coreA), clone(tasks.coreB)), catalog);
  assert.deepEqual(neu, old);
  // gespeichert wird die Altform; Fassungen und Verfahren bleiben erhalten
  assert.deepEqual(old.items[1].task.alt, (tasks.B as { alt: unknown }).alt);
  assert.equal(old.items[1].task.verfahren, "sub=ae");
  // gespeicherte Zeile in neuer Form (später) liest sich wie die der Altform
  const row = (items: unknown): WorksheetRow => ({ id: "w1", owner_id: "u1", title: "Serie", slug: null, published: 0, data_json: JSON.stringify({ mode: "fixed", items }), created_at: "2026-03-01T10:00:00.000Z", updated_at: "2026-03-01T10:00:00.000Z" });
  const fromOld = worksheetFromRow(row(old.items), "u1");
  const fromNew = worksheetFromRow(row(old.items.map((item, i) => ({ ...item, task: i === 0 ? tasks.coreA : tasks.coreB }))), "u1");
  assert.deepEqual(fromNew, fromOld);
  assert.deepEqual(fromOld.items, old.items);
});

test("pausierte Runde: Stelle und Ergebnisse aus Zustand v1 und v2 gleich", () => {
  for (const [name, snap] of Object.entries(snapshots)) {
    const v1 = pausePosOf(snap.v1);
    const v2 = pausePosOf(snap.v2);
    assert.ok(v1 && v2, name);
    assert.deepEqual(v1.pos, snap.pos, `${name}: v1`);
    assert.deepEqual(v2.pos, snap.pos, `${name}: v2`);
    assert.deepEqual(v2.outcomes, v1.outcomes);
  }
  // passt nicht zum Format
  assert.equal(pausePosOf({} as never), null);
  assert.equal(pausePosOf({ player: { v: 2, current: { index: 1, task: {} }, record: { outcomes: [] } } } as never), null);
  assert.equal(pausePosOf({ player: { current: { index: 1, task: { key: "k" } }, record: { outcomes: ["first"] } } } as never), null, "v1 ohne stepIdx/runs");
  assert.equal(pausePosOf({ player: { v: 2, current: { index: 1, task: { key: "k" } }, record: { outcomes: ["vielleicht"] } } } as never), null);
  // v2 ohne view: Schritt 0, keine Versuche
  assert.deepEqual(pausePosOf({ player: { v: 2, current: { index: 1, task: { key: "k" } }, record: { outcomes: [] } } } as never)?.pos, { index: 1, phase: 0, key: "k", step: 0, tries: 0 });
});

const options: ProvisioningOptions = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };

function insertRound(db: Db, userId: string, log: unknown[]) {
  run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json) VALUES (?, 'block', 'plus', 1, 0, ?, 0, ?, ?, ?)",
    userId, log.length, "2026-03-01T10:05:00.000Z", JSON.stringify(log.map(() => ({ level: 1, outcome: "failed" }))), JSON.stringify(log));
}

test("Fehler-Auswertung: Protokolle in beiden Formen ergeben dieselben Ereignisse und Beispiele", () => {
  const db = openDatabase(":memory:");
  const user = provisionUser(db, { sub: "s1", name: "Lina Kranich", preferred_username: "lina.kranich", groups: { "1": { id: 1, uuid: "g", act: "klasse.5a", name: "Klasse 5a" } } }, options).user.id;
  insertRound(db, user, logOld);
  insertRound(db, user, logNew);
  const ids = all<{ id: number }>(db, "SELECT id FROM results ORDER BY id").map((row) => row.id);
  assert.equal(syncInputErrors(db, 60_000), false);
  const rows = (resultId: number) => all<Record<string, unknown>>(db, "SELECT task_idx, step_idx, check_idx, gap_idx, block_id, level, input_key, code, caught, variant FROM input_errors WHERE result_id = ? ORDER BY task_idx, step_idx, check_idx, gap_idx", resultId);
  const fromOld = rows(ids[0]);
  assert.ok(fromOld.length >= 3, "Fehler gefunden");
  assert.deepEqual(rows(ids[1]), fromOld);
  assert.ok(fromOld.some((row) => row.variant === "sub=ae"), "Fassung der Verfahrenswahl bleibt erhalten");
  // Beispiel (Aufgabe, Eingaben, Rückmeldung) aus dem Protokoll
  const example = (resultId: number) => {
    const ref = get<{ rowid: number }>(db, "SELECT rowid FROM input_errors WHERE result_id = ? ORDER BY rowid LIMIT 1", resultId)!;
    return loadExample(db, ref.rowid, new Map());
  };
  const exOld = example(ids[0]);
  assert.ok(exOld);
  assert.deepEqual(example(ids[1]), exOld);
});
