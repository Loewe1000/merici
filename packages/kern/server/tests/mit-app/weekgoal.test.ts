// Test: Wochenziel – Übungstage, Ziel nach Schultagen, Serie mit Ferien und Pause, Wahl des Kindes
//   npx tsx --test server/tests/weekgoal.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { openDatabase, run } from "@app/server/db.ts";
import { DEFAULT_CLASS_GROUP_PATTERN } from "@app/server/config.ts";
import { provisionUser } from "@app/server/provisioning.ts";
import { setGoal, weekGoal } from "../../weekgoal.ts";

function kid() {
  const db = openDatabase(":memory:");
  const id = provisionUser(db, { sub: "k", name: "Kind", groups: {} }, { teacherRoles: [], teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" }).user.id;
  const round = (day: string, outcomes = "111", hour = 10) => {
    const items = [...outcomes].map((ch) => ({ level: 1, outcome: ch === "1" ? "first" : ch === "2" ? "second" : "failed" }));
    run(db, "INSERT INTO results (user_id, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'a', 1, ?, ?, 0, ?, ?)",
      id, items.filter((i) => i.outcome !== "failed").length, items.length, `${day}T${String(hour).padStart(2, "0")}:00:00.000Z`, JSON.stringify(items));
  };
  return { db, round, id };
}

test("Übungstag: mindestens 3 Aufgaben und eine selbst gelöst; Tagesgrenze deutsche Zeit", () => {
  const { db, round, id } = kid();
  setGoal(db, id, 3);
  const now = new Date("2026-09-30T12:00:00Z"); // Mi
  round("2026-09-28");            // Mo: zählt
  round("2026-09-29", "11");      // Di: nur 2 Aufgaben
  round("2026-09-29", "000");     // Di: nichts gelöst
  round("2026-09-29", "112", 22); // Di 22 Uhr UTC = Mi 0 Uhr Berlin → Mittwoch
  const g = weekGoal(db, id, now);
  assert.equal(g.done, 2);
  assert.deepEqual(g.week.filter((d) => d.practiced).map((d) => d.day), ["2026-09-28", "2026-09-30"]);
  assert.equal(g.target, 3);
  assert.equal(g.reached, false);
});

test("Serie: Ferienwochen zählen nicht, eine verpasste Woche ist eine Pause, „insgesamt“ sinkt nie", () => {
  const { db, round, id } = kid();
  setGoal(db, id, 2);
  const week = (monday: string) => { round(monday); round(new Date(Date.parse(monday) + 86_400_000).toISOString().slice(0, 10)); };
  // KW 37, 38, 39 erreicht; KW 40 (28.9.) verpasst; Herbstferien 12.–24.10.: zwei Ferienwochen
  week("2026-09-07"); week("2026-09-14"); week("2026-09-21");
  week("2026-10-05");
  const now = new Date("2026-10-28T12:00:00Z"); // Mi nach den Ferien
  const g = weekGoal(db, id, now);
  assert.equal(g.total, 4);
  assert.equal(g.streak, 4, "KW 40 als Pause überbrückt, Ferien übersprungen");
  // zwei Lücken kurz hintereinander: nur die erste wird überbrückt
  const { db: db2, round: r2, id: id2 } = kid();
  setGoal(db2, id2, 2);
  const w2 = (monday: string) => { r2(monday); r2(new Date(Date.parse(monday) + 86_400_000).toISOString().slice(0, 10)); };
  w2("2026-09-07"); w2("2026-09-21");
  const g2 = weekGoal(db2, id2, new Date("2026-10-07T12:00:00Z"));
  assert.equal(g2.streak, 1, "KW 40 als Pause, KW 39 zählt, KW 38 ist die zweite Lücke innerhalb von 4 Wochen → Serie endet");
  assert.equal(g2.total, 2);
});

test("Ferienwoche hat kein Ziel; Ziel aus (0) zeigt keine Serie", () => {
  const { db, round, id } = kid();
  setGoal(db, id, 3);
  const g = weekGoal(db, id, new Date("2026-10-14T12:00:00Z"));
  assert.equal(g.holiday, true);
  assert.equal(g.target, 0);
  round("2026-10-12");
  setGoal(db, id, 0);
  const off = weekGoal(db, id, new Date("2026-10-14T12:00:00Z"));
  assert.equal(off.goal, 0);
  assert.equal(off.streak, 0);
  assert.throws(() => setGoal(db, id, 7));
});
