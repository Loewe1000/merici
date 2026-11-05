// Tests: „Meine Lücken“ der Oberstufen-Startseite (src/ui/gaps.ts) – npx tsx --test server/tests/kid-gaps.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { isUpperGrade, myGaps } from "@schule/kern/src/ui/gaps.ts";
import type { BlockProgress } from "@app/src/shared/api-types.ts";

const p = (blockId: string, extra: Partial<BlockProgress>): BlockProgress => ({ blockId, level: 1, streak: 0, attempts: 3, mastered: 0, bestScore: 50, sessions: 1, lastPracticed: "2026-10-01T10:00:00Z", ...extra } as BlockProgress);
const ready = () => true;

test("Lücken: erst „noch schwierig“, dann „auf dem Weg“, höchstens 3, jeweils zuletzt geübt zuerst", () => {
  const progress = [
    p("weg-alt", { lastPracticed: "2026-09-01T10:00:00Z" }),
    p("schwer-alt", { gap: true, lastPracticed: "2026-09-05T10:00:00Z" }),
    p("weg-neu", { lastPracticed: "2026-10-10T10:00:00Z" }),
    p("schwer-neu", { gap: true, lastPracticed: "2026-10-09T10:00:00Z" }),
    p("sicher", { sure: true }),
  ];
  assert.deepEqual(myGaps(progress, { ready }).map((g) => g.blockId), ["schwer-neu", "schwer-alt", "weg-neu"]);
  assert.deepEqual(myGaps(progress, { ready, max: 4 }).map((g) => g.status), ["difficult", "difficult", "onTheWay", "onTheWay"]);
});

test("Lücken: nichts Ungeübtes, nichts Sicheres, keine Hausaufgaben-Übung, keine zurückgezogene Übung", () => {
  const progress = [p("ungeuebt", { attempts: 0 }), p("sicher", { sure: true }), p("ha", { gap: true }), p("weg", { gap: true }), p("ok", {})];
  assert.deepEqual(myGaps(progress, { ready: (id) => id !== "weg", exclude: new Set(["ha"]) }).map((g) => g.blockId), ["ok"]);
  assert.deepEqual(myGaps(null, { ready }), []);
});

test("Oberstufe ab Klasse 11 (jüngste Klasse zählt)", () => {
  assert.equal(isUpperGrade([11]), true);
  assert.equal(isUpperGrade([12, 13]), true);
  assert.equal(isUpperGrade([5]), false);
  assert.equal(isUpperGrade([10, 11]), false);
  assert.equal(isUpperGrade([]), false);
});
