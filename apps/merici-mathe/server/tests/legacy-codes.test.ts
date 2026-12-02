// Tests: alte Fehlereinträge (nur Stichwort, bis Commit d417fca) mit den neuen (Kennung) zusammenführen – Zuordnung je Übung,
// Rückfall beim Lesen, Migration beim Start (idempotent), mehrdeutige Stichwörter bleiben unverändert
// – npx tsx --test server/tests/legacy-codes.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCatalog } from "../blocks.ts";
import { DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { buildMistakes, classCtx, kidMistakes, resolveRange } from "../lernstand.ts";
import { eventsOf } from "@schule/luecken/server/fehler.ts";
import { canonicalMistakes, legacyCode, migrateLegacyMistakeCodes } from "@schule/luecken/server/legacy-codes.ts";
import { LEGACY_BY_BLOCK, LEGACY_GLOBAL } from "../legacy-mistake-codes.ts";
import type { Level } from "../../src/content/types.ts";
import type { RoundMistake } from "../../src/content/progress.ts";

const SUB = "schriftl-sub-einfach";
/** Subtraktion mit mehreren Subtrahenden: „Übertrag vergessen“ passt dort zu ss.* und sw.* → mehrdeutig */
const SUB_MIXED = "schriftl-sub-mehrere";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "2", title: "Rechnen", sections: [{ number: "2.5", title: "Schriftlich", blocks: [block(SUB), block(SUB_MIXED)] }] }] }, () => ({ levels: [1, 2, 3] as Level[] }));

const OLD = { code: "übertrag vergessen", tag: "Übertrag vergessen", n: 2, fixed: 1 };
const OLD_AE = { code: "nachbarziffer nicht verringert", tag: "Nachbarziffer nicht verringert", n: 1, fixed: 0 };
const NEW = { code: "ss.uebertrag-vergessen", tag: "Übertrag vergessen", n: 3, fixed: 1 };

test("Zuordnung: Stichwort → Kennung je Übung, nur eindeutige", () => {
  assert.equal(legacyCode([SUB], "übertrag vergessen"), "ss.uebertrag-vergessen", "Ergänzen");
  assert.equal(legacyCode([SUB], "nachbarziffer nicht verringert"), "ss.uebertrag-vergessen", "Entbündeln");
  assert.equal(legacyCode([SUB], "ss.uebertrag-vergessen"), "ss.uebertrag-vergessen", "Kennung bleibt");
  assert.equal(legacyCode([SUB], "gibt es nicht"), "gibt es nicht", "unbekanntes Stichwort bleibt");
  assert.equal(legacyCode([], "übertrag vergessen"), "übertrag vergessen", "ohne Übung keine Zuordnung");
  // mehrdeutig: in dieser Übung passt das Stichwort zu mehreren Kennungen → nicht raten
  assert.equal(LEGACY_BY_BLOCK[SUB_MIXED]?.["übertrag vergessen"], undefined);
  assert.equal(legacyCode([SUB_MIXED], "übertrag vergessen"), "übertrag vergessen");
  // übungsübergreifend mehrdeutig (Addition, Subtraktion, Multiplikation) → in Runden mit mehreren Übungen unverändert
  assert.equal(LEGACY_GLOBAL["übertrag vergessen"], undefined);
  assert.equal(legacyCode([SUB, SUB_MIXED], "übertrag vergessen"), "übertrag vergessen");
  // in jeder Übung derselben Kennung zugeordnet und nirgends ohne Kennung → auch über mehrere Übungen
  const [tag, code] = Object.entries(LEGACY_GLOBAL).find(([t]) => Object.keys(LEGACY_BY_BLOCK).some((id) => LEGACY_BY_BLOCK[id][t]))!;
  const owner = Object.keys(LEGACY_BY_BLOCK).find((id) => LEGACY_BY_BLOCK[id][tag])!;
  assert.equal(legacyCode([owner, SUB_MIXED], tag), code);
  // alle Zuordnungen zeigen auf Kennungen, nie auf ein anderes Stichwort
  for (const map of Object.values(LEGACY_BY_BLOCK)) for (const [key, value] of Object.entries(map)) assert.ok(value !== key && !key.includes("."), `${key} → ${value}`);
});

test("Fehlerarten einer Runde: alt und neu zusammengezählt, Stichwort bleibt", () => {
  const merged = canonicalMistakes([SUB], [OLD, OLD_AE, NEW]);
  assert.deepEqual(merged, [{ code: "ss.uebertrag-vergessen", tag: "Übertrag vergessen", n: 6, fixed: 2 }]);
  const same = [NEW];
  assert.equal(canonicalMistakes([SUB], same), same, "nichts zu tun: dieselbe Liste");
  assert.deepEqual(canonicalMistakes([SUB_MIXED], [OLD]), [OLD], "mehrdeutig: unverändert");
});

function world() {
  const db = openDatabase(":memory:");
  const groups = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const kid = provisionUser(db, { sub: "s", name: "Anna Beispiel", groups }, options).user.id;
  const classId = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  return { db, kid, classId };
}

/** Runde direkt speichern (wie vor dem Fix: Fehlerart = normalisiertes Stichwort) */
function addRound(db: Db, userId: string, blockId: string, daysAgo: number, mistakes: unknown): number {
  const list = [...Array(5)].map(() => ({ level: 2, outcome: "failed" }));
  const at = new Date(Date.now() - daysAgo * 86_400_000).toISOString();
  return Number(run(db, `INSERT INTO results (user_id, block_id, level, correct, total, score, created_at, items_json, mistakes_json) VALUES (?, ?, 2, 0, 5, 0, ?, ?, ?)`,
    userId, blockId, at, JSON.stringify(list), JSON.stringify(mistakes)).lastInsertRowid);
}
const addInputError = (db: Db, resultId: number, blockId: string, code: string) =>
  run(db, "INSERT INTO input_errors (result_id, task_idx, step_idx, check_idx, gap_idx, block_id, level, at, input_key, code, caught) VALUES (?, 0, 0, 0, 0, ?, 2, ?, 'n:1', ?, 1)", resultId, blockId, new Date().toISOString(), code);

function groupsOf(w: ReturnType<typeof world>) {
  const ctx = classCtx(w.db, catalog, [], w.classId);
  const range = resolveRange({ zeitraum: "jahr" }, ctx.today);
  return { kid: kidMistakes(ctx, w.kid, range, 1), tab: buildMistakes(w.db, ctx, w.kid, range).byCode };
}

test("Lernstand: alte Einträge (Ergänzen, Entbündeln) und neue landen in EINER Gruppe mit neutralem Stichwort – vor und nach der Migration", () => {
  const w = world();
  const r1 = addRound(w.db, w.kid, SUB, 5, [OLD]);
  const r2 = addRound(w.db, w.kid, SUB, 4, [OLD_AE]);
  const r3 = addRound(w.db, w.kid, SUB, 3, [NEW]);
  const r4 = addRound(w.db, w.kid, SUB_MIXED, 2, [OLD]);
  for (const [id, code] of [[r1, OLD.code], [r2, OLD_AE.code], [r3, NEW.code]] as const) addInputError(w.db, id, SUB, code);
  addInputError(w.db, r4, SUB_MIXED, OLD.code);

  const check = (when: string) => {
    const { kid, tab } = groupsOf(w);
    const sub = kid.filter((m) => m.blockId === SUB);
    assert.equal(sub.length, 1, `${when}: eine Gruppe`);
    assert.deepEqual({ code: sub[0].code, tag: sub[0].tag, rounds: sub[0].rounds, n: sub[0].n }, { code: "ss.uebertrag-vergessen", tag: "Stellenübergang vergessen", rounds: 3, n: 6 }, when);
    const chips = tab.filter((m) => m.blockId === SUB);
    assert.deepEqual(chips.map((m) => [m.code, m.tag, m.rounds, m.count]), [["ss.uebertrag-vergessen", "Stellenübergang vergessen", 3, 6]], `${when}: Runden & Fehler`);
    // mehrdeutig: bleibt unter seinem Stichwort
    assert.deepEqual(kid.filter((m) => m.blockId === SUB_MIXED).map((m) => [m.code, m.tag]), [["übertrag vergessen", "Übertrag vergessen"]], when);
  };
  // Rückfall beim Lesen (Daten, die die Migration nicht gesehen hat – openDatabase lief vor dem Einfügen)
  check("vor der Migration");

  // Migration: erzwingen (anderer Stand der Zuordnung), dann idempotent
  const first = migrateLegacyMistakeCodes(w.db, "test-1");
  assert.deepEqual(first, { results: 2, inputErrors: 2 });
  assert.equal(migrateLegacyMistakeCodes(w.db, "test-1"), null, "einmal je Stand");
  assert.deepEqual(migrateLegacyMistakeCodes(w.db, "test-2"), { results: 0, inputErrors: 0 }, "erneuter Lauf ändert nichts");

  const stored = new Map(all<{ id: number; mistakes_json: string }>(w.db, "SELECT id, mistakes_json FROM results").map((r) => [r.id, JSON.parse(r.mistakes_json) as RoundMistake[]]));
  assert.deepEqual(stored.get(r1), [{ ...OLD, code: "ss.uebertrag-vergessen" }], "Stichwort-Text bleibt erhalten");
  assert.deepEqual(stored.get(r2), [{ ...OLD_AE, code: "ss.uebertrag-vergessen" }]);
  assert.deepEqual(stored.get(r3), [NEW]);
  assert.deepEqual(stored.get(r4), [OLD], "mehrdeutig: unverändert");
  const codes = all<{ result_id: number; code: string }>(w.db, "SELECT result_id, code FROM input_errors ORDER BY result_id");
  assert.deepEqual(codes.map((c) => c.code), ["ss.uebertrag-vergessen", "ss.uebertrag-vergessen", "ss.uebertrag-vergessen", "übertrag vergessen"]);
  assert.equal(all(w.db, "SELECT 1 FROM results").length, 4, "nichts gelöscht");
  check("nach der Migration");
});

test("Migration beim Öffnen: markiert den Stand, leere Datenbank ohne Fehler", () => {
  const db = openDatabase(":memory:");
  assert.ok(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'legacy_codes'")?.value);
  assert.equal(migrateLegacyMistakeCodes(db), null);
});

test("Fehler-Auswertung: alte Protokolle (codes = Stichwort) bekommen beim Nachziehen die Kennung", () => {
  const task = { blockId: SUB, level: 2, key: "k", steps: [{ instruction: "x", hint: "", explanation: "", content: [{ t: "text", parts: [{ gap: "number", answer: 10 }] }] }] };
  const log = (code: string) => [{ task, outcome: "failed", steps: [{ checks: [{ inputs: [{ kind: "number", text: "12" }], status: ["error"], at: "2026-09-01T10:00:00.000Z", codes: [code], targeted: [true] }] }] }];
  assert.equal(eventsOf(log("übertrag vergessen"), "2026-09-01T10:00:00.000Z")[0].code, "ss.uebertrag-vergessen");
  assert.equal(eventsOf(log("nachbarziffer nicht verringert"), "2026-09-01T10:00:00.000Z")[0].code, "ss.uebertrag-vergessen");
  assert.equal(eventsOf(log("ss.uebertrag-vergessen"), "2026-09-01T10:00:00.000Z")[0].code, "ss.uebertrag-vergessen");
});
