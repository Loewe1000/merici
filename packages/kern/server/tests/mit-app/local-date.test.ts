// Kalendertage rund um die Zeitumstellung („Diese Woche“: zweimal Sonntag am 25.10.2026) – npx tsx --test server/tests/local-date.test.ts
process.env.TZ = "Europe/Berlin";
import { test } from "node:test";
import assert from "node:assert/strict";
import { localDate } from "../../dashboard.ts";

const week = (now: Date) => Array.from({ length: 7 }, (_, i) => localDate(now, i - 6));

test("localDate: sieben verschiedene Kalendertage auch am Tag der Zeitumstellung", () => {
  // 25.10.2026, 23:03 MEZ (Herbst, 25-Stunden-Tag)
  assert.deepEqual(week(new Date("2026-10-25T22:03:00Z")), ["2026-10-19", "2026-10-20", "2026-10-21", "2026-10-22", "2026-10-23", "2026-10-24", "2026-10-25"]);
  // 28.03.2027, 23:30 MESZ (Frühjahr, 23-Stunden-Tag)
  assert.deepEqual(week(new Date("2027-03-28T21:30:00Z")), ["2027-03-22", "2027-03-23", "2027-03-24", "2027-03-25", "2027-03-26", "2027-03-27", "2027-03-28"]);
  // 0:30 MEZ: schon der neue Tag
  assert.equal(localDate(new Date("2026-10-25T23:30:00Z")), "2026-10-26");
  assert.equal(localDate(new Date("2026-10-25T23:30:00Z"), -1), "2026-10-25");
});
