// togetherOf (packages/kern/src/shared/together.ts): Rechenregel „alle zusammen“ ohne Datenbank – npx tsx --test server/tests/together.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { togetherOf, type TogetherInput } from "@schule/kern/src/shared/together.ts";

const dates = ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-07", "2026-11-08"];
const base: TogetherInput = {
  units: [{ id: "a", kids: 4 }, { id: "b", kids: 5 }], goalPerKid: 10, slack: 25, daysNeeded: 4, dates, raw: {}, today: "2026-11-04",
};

test("Anteil, Tagesziel, Maximum je Einheit und Gesamtziel", () => {
  const t = togetherOf(base);
  assert.deepEqual(t.shares, { a: 40, b: 50 });
  assert.equal(t.dailyGoal, 90);
  assert.deepEqual(t.caps, { a: 50, b: 62.5 });
  assert.equal(t.totalGoal, 360);
  assert.equal(t.daysTotal, 7);
  assert.equal(t.minFullDays, 2);
  assert.deepEqual(t.days.map((d) => d.date), dates.slice(0, 3), "nur Tage bis heute");
  assert.equal(togetherOf({ ...base, slack: 0 }).caps.b, 50);
});

test("Beitrag je Einheit gedeckelt, Tageswert höchstens das Tagesziel, geschafft nur mit minFullDays je Einheit", () => {
  const raw = { "2026-11-02": { a: 400, b: 400 }, "2026-11-03": { a: 40, b: 36 }, "2026-11-04": { a: 45, b: 50 } };
  const t = togetherOf({ ...base, raw, daysNeeded: 2 });
  assert.deepEqual(t.days[0], { date: "2026-11-02", contrib: { a: 50, b: 62.5 }, total: 90, reached: true });
  assert.deepEqual([t.days[1]!.total, t.days[1]!.reached], [76, false]);
  assert.equal(t.days[2]!.total, 90);
  assert.equal(t.total, 256);
  assert.deepEqual(t.fullDays, { a: 3, b: 2 });
  assert.equal(t.reached, true, "256 >= 180 und beide mindestens 2 Tage voll");
  // b nur an einem Tag voll: nicht geschafft, obwohl das Gesamtziel erreicht ist
  const one = togetherOf({ ...base, raw: { ...raw, "2026-11-04": { a: 45, b: 49 } }, daysNeeded: 2 });
  assert.equal(one.fullDays.b, 1);
  assert.equal(one.total >= one.totalGoal, true);
  assert.equal(one.reached, false);
  // Gesamtziel nicht erreicht
  assert.equal(togetherOf({ ...base, raw, daysNeeded: 4 }).reached, false);
});

test("Spielraum 0: nur der Anteil zählt; Tage x von y werden auf 1 bis Zahl der Tage begrenzt; Kinderzahl mindestens 1", () => {
  const t = togetherOf({ ...base, slack: 0, raw: { "2026-11-02": { a: 100, b: 100 } }, daysNeeded: 99 });
  assert.deepEqual(t.days[0]!.contrib, { a: 40, b: 50 });
  assert.equal(t.daysNeeded, 7);
  assert.equal(t.totalGoal, 630);
  assert.equal(togetherOf({ ...base, daysNeeded: 0 }).daysNeeded, 1);
  assert.equal(togetherOf({ ...base, units: [{ id: "x", kids: 0 }] }).shares.x, 10);
});
