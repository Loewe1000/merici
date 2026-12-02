// Zeitraum für „Am meisten geübt“: Beginn als Mitternacht Ortszeit
import { test } from "node:test";
import assert from "node:assert/strict";
import { periodStart } from "../../dashboard.ts";

test("periodStart: heute, Woche ab Montag, Monat ab dem 1., 4 Wochen, Schuljahr, insgesamt ohne Grenze", () => {
  const now = new Date(2026, 8, 30, 15, 20); // Mittwoch, 30.9.2026
  const at = (iso: string | null) => (iso ? new Date(iso) : null);
  assert.deepEqual(at(periodStart(now, "today")), new Date(2026, 8, 30));
  assert.deepEqual(at(periodStart(now, "week")), new Date(2026, 8, 28));
  assert.deepEqual(at(periodStart(now, "month")), new Date(2026, 8, 1));
  assert.equal(periodStart(now, "all"), null);
  // gemeinsamer Zeitraum der Oberfläche: letzte 4 Wochen (heute und 27 Tage davor), seit Schuljahresbeginn (1. August)
  assert.deepEqual(at(periodStart(now, "4w")), new Date(2026, 8, 3));
  assert.deepEqual(at(periodStart(now, "jahr")), new Date(2026, 7, 1));
  assert.deepEqual(at(periodStart(new Date(2027, 2, 1, 9), "jahr")), new Date(2026, 7, 1), "im März: 1. August des Vorjahres");
  // Sonntag gehört zur Woche ab dem vorigen Montag
  assert.deepEqual(at(periodStart(new Date(2026, 9, 4, 9), "week")), new Date(2026, 8, 28));
});

test("Zwischenspeicher der Übersicht: 60 s je Datenbank und Schlüssel, danach neu berechnet", async () => {
  const { cachedSummary, OVERVIEW_TTL_MS } = await import("../../dashboard.ts");
  const db1 = {}, db2 = {};
  let calls = 0;
  const compute = () => ++calls;
  assert.equal(cachedSummary(db1, "t|2026-10-21", compute, 1_000), 1);
  assert.equal(cachedSummary(db1, "t|2026-10-21", compute, 1_000 + OVERVIEW_TTL_MS - 1), 1, "innerhalb der Frist aus dem Speicher");
  assert.equal(cachedSummary(db1, "andere", compute, 1_500), 2, "anderer Schlüssel (Lehrkraft/Tag) rechnet neu");
  assert.equal(cachedSummary(db2, "t|2026-10-21", compute, 1_500), 3, "andere Datenbank rechnet neu");
  assert.equal(cachedSummary(db1, "t|2026-10-21", compute, 1_000 + OVERVIEW_TTL_MS), 4, "nach der Frist neu");
  assert.equal(calls, 4);
});
