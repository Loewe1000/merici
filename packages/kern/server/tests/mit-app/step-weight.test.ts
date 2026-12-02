// Test: „Mehr Schritte, mehr Punkte“ in der Zählregel (stepFactor, unitValue, countPoints) und in der Punktequelle der Blöcke (resultsSource)
//   npx tsx --test ../../packages/kern/server/tests/mit-app/step-weight.test.ts   (in apps/merici-mathe)

import { test } from "node:test";
import assert from "node:assert/strict";
import { openDatabase, run } from "@app/server/db.ts";
import { DEFAULT_CLASS_GROUP_PATTERN } from "@app/server/config.ts";
import { provisionUser } from "@app/server/provisioning.ts";
import { stepFactor } from "../../../src/shared/step-weight.ts";
import { countPoints, unitValue, type CountRule, type PointUnit } from "../../challenge/subject.ts";
import { resultsSource } from "../../challenge/block-subject.ts";

const RULE: CountRule = { startsOn: "2026-11-01", endsOn: "2026-11-30", fromHour: 0, toHour: 24, capPerBlock: 100 };
const at = "2026-11-10T10:00:00.000Z";
const one = (units: PointUnit[], rule: Partial<CountRule> = {}) => countPoints([{ userId: "k", at, units }], { ...RULE, ...rule })[0]?.points ?? 0;

test("Faktor: 1 Schritt 1x, 2 Schritte 1,5x, 3 und mehr 2x (höchstens doppelt), ohne Angabe 1x", () => {
  assert.deepEqual([undefined, 0, 1, 2, 3, 4, 10].map(stepFactor), [1, 1, 1, 1.5, 2, 2, 2]);
  assert.equal(stepFactor(2.7), 1.5, "nur ganze Schritte");
  assert.equal(stepFactor(NaN), 1);
});

test("unitValue: Faktor nur in der Zählart Punkte und nur mit weightSteps; zweiter Versuch halb", () => {
  const u = (extra: Partial<PointUnit> = {}): PointUnit => ({ key: "a", points: 2, ...extra });
  assert.equal(unitValue(u({ steps: 2 })), 2, "ohne weightSteps unverändert");
  assert.equal(unitValue(u({ steps: 2 }), "points", true), 3);
  assert.equal(unitValue(u({ steps: 3 }), "points", true), 4);
  assert.equal(unitValue(u({ steps: 7 }), "points", true), 4, "höchstens doppelt");
  assert.equal(unitValue(u(), "points", true), 2, "ohne Schrittzahl 1x");
  assert.equal(unitValue(u({ steps: 3, half: true }), "points", true), 2, "zweiter Versuch halb: 2 x 2 / 2");
  assert.equal(unitValue(u({ steps: 2, half: true }), "points", true), 1.5);
  assert.equal(unitValue(u({ steps: 3 }), "tasks", true), 1, "Zählart Aufgaben bleibt 1 je Aufgabe");
  assert.equal(unitValue(u({ steps: 3, tasks: 1, half: true }), "tasks", true), 0.5);
});

test("countPoints: Regel mit weightSteps wendet den Faktor an, ohne bleibt alles wie vorher", () => {
  const units: PointUnit[] = [{ key: "a", points: 1 }, { key: "b", points: 2, steps: 2 }, { key: "c", points: 3, steps: 3 }, { key: "d", points: 3, steps: 3, half: true }];
  assert.equal(one(units), 1 + 2 + 3 + 1.5, "aus: Schrittzahl wirkt nicht");
  assert.equal(one(units, { weightSteps: false }), 7.5);
  assert.equal(one(units, { weightSteps: true }), 1 + 3 + 6 + 3);
  assert.equal(one(units, { weightSteps: true, unit: "tasks" }), 3.5, "Zählart Aufgaben: unverändert");
});

test("countPoints: Deckel je Übung zählt Aufgaben, Höchstmenge je Kind und Tag Punkte (gewichtet)", () => {
  const units: PointUnit[] = [{ key: "a", points: 3, steps: 3 }, { key: "a", points: 3, steps: 3 }, { key: "a", points: 3, steps: 3 }];
  assert.equal(one(units, { weightSteps: true, capPerBlock: 2 }), 12, "Deckel 2 Aufgaben je Übung, nicht 2 Punkte");
  // Höchstmenge je Tag: 10 Punkte; die dritte Einheit (6) wird auf den Rest gekürzt, ab dann zählt nichts mehr
  assert.equal(one(units, { weightSteps: true, capPerKidDay: 10 }), 10);
  assert.equal(one(units, { weightSteps: true, capPerKidDay: 9 }), 9, "6 + Rest 3");
  assert.equal(one([{ key: "a", points: 1, steps: 2 }, { key: "b", points: 1, steps: 2 }], { weightSteps: true, capPerKidDay: 2 }), 2, "1,5 + Rest 0,5");
});

test("resultsSource: Schrittzahl aus dem gespeicherten Ergebnis, sonst aus dem Protokoll, sonst 1; Zwillinge und falsche zählen nicht", () => {
  const db = openDatabase(":memory:");
  const id = provisionUser(db, { sub: "k", name: "Kind", groups: {} }, { teacherRoles: [], teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" }).user.id;
  const save = (created: string, items: object[], log: object[] | null = null) => run(
    db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json) VALUES (?, 'block', 'a', 1, 1, ?, 0, ?, ?, ?)",
    id, items.length, created, JSON.stringify(items), log ? JSON.stringify(log) : null,
  );
  // neue Runde: steps im Ergebnis (2 Schritte, 3 Schritte, 1 Schritt = fehlt, Unsinn und 1 werden ignoriert)
  save("2026-11-10T10:00:00.000Z", [
    { level: 1, outcome: "first", steps: 2 }, { level: 2, outcome: "second", steps: 3 }, { level: 3, outcome: "first" },
    { level: 1, outcome: "first", steps: 1 }, { level: 1, outcome: "first", steps: "viele" }, { level: 3, outcome: "failed", steps: 3 }, { level: 3, outcome: "first", twin: true, steps: 3 },
  ]);
  // ältere Runde ohne steps, aber mit Protokoll (task.steps): die Schrittzahl kommt aus dem Protokoll
  const task = (n: number) => ({ task: { steps: Array.from({ length: n }, () => ({})) }, steps: [] });
  save("2026-11-11T10:00:00.000Z", [{ level: 2, outcome: "first" }, { level: 2, outcome: "first" }], [task(3), task(1)]);
  // ältere Runde ohne Angabe und ohne Protokoll: 1 Schritt
  save("2026-11-12T10:00:00.000Z", [{ level: 2, outcome: "first" }]);
  const rounds = resultsSource.rounds(db, [id], "2026-11-01T00:00:00.000Z", "2026-12-01T00:00:00.000Z");
  assert.deepEqual(rounds.map((r) => r.units.map((u) => u.steps ?? 1)), [[2, 3, 1, 1, 1], [3, 1], [1]]);
  assert.deepEqual(rounds[0]!.units.map((u) => [u.points, u.half === true]), [[1, false], [2, true], [3, false], [1, false], [1, false]]);
  // Summe mit und ohne Gewichtung (jeder Tag eigene Runde, Deckel weit)
  const sum = (rule: Partial<CountRule>) => countPoints(rounds, { ...RULE, ...rule }).reduce((s, p) => s + p.points, 0);
  assert.equal(sum({}), 1 + 1 + 3 + 1 + 1 + 2 + 2 + 2);
  // gewichtet: Runde 1 = 1,5 + 2 (Stufe 2, 3 Schritte, halb) + 3 + 1 + 1 = 8,5; Runde 2 = 4 + 2 = 6; Runde 3 = 2
  assert.equal(sum({ weightSteps: true }), 16.5);
});
