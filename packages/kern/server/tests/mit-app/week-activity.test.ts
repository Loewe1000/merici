// „Diese Woche“ auf der Startseite: Kinder je Tag, 3+-Tage, nur eigene Klassen – npx tsx --test server/tests/week-activity.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { get, openDatabase, run } from "@app/server/db.ts";
import { DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { classScope, teacherScope, weekActivity } from "../../dashboard.ts";

test("weekActivity: Kinder und Aufgaben je Tag, regelmäßig = 3+ Tage, nur Kinder der eigenen Klassen", () => {
  const db = openDatabase(":memory:");
  const options: ProvisioningOptions = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
  const g = (n: string) => ({ "1": { id: 1, uuid: `u${n}`, act: `klasse.${n}`, name: `Klasse ${n}` } });
  const mk = (sub: string, teacher: boolean, cls: string) => provisionUser(db, { sub, name: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g(cls) }, options).user.id;
  const t = mk("t", true, "5a"), other = mk("other", true, "5b");
  const [a, b, c] = ["a", "b", "c"].map((k) => mk(k, false, "5a")), x = mk("x", false, "5b");
  const k1 = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id, k2 = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", t, k1); run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", other, k2);
  const now = new Date(2026, 9, 21, 12); // Mittwoch 21.10.2026 (Ortszeit)
  const at = (offset: number, hour = 10) => new Date(2026, 9, 21 + offset, hour).toISOString();
  const round = (user: string, when: string, total: number) =>
    run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json) VALUES (?, 'block', 'a', 1, ?, ?, 100, ?, '[]', '[]')", user, total, total, when);
  // a: heute, gestern, vorgestern (3 Tage, zwei Runden heute); b: heute; c: vor 7 Tagen (außerhalb); x: fremde Klasse
  round(a, at(0), 5); round(a, at(0, 14), 5); round(a, at(-1), 4); round(a, at(-2), 6);
  round(b, at(0), 3); round(c, at(-7), 9); round(x, at(0), 50);

  const w = weekActivity(db, teacherScope(t), now);
  assert.equal(w.days.length, 7);
  assert.equal(w.days[6].date, "2026-10-21");
  assert.equal(w.days[0].date, "2026-10-15");
  assert.deepEqual(w.days.map((d) => d.kids), [0, 0, 0, 0, 1, 1, 2]);
  assert.deepEqual(w.days.map((d) => d.tasks), [0, 0, 0, 0, 6, 4, 13]);
  assert.deepEqual(w.days.map((d) => d.regularKids), [0, 0, 0, 0, 1, 1, 1], "a übt an 3 Tagen, b nur an einem");
  assert.equal(w.practiced, 2, "c (vor 7 Tagen) und x (fremde Klasse) zählen nicht");
  assert.equal(w.total, 3);
  assert.equal(w.regular, 1);
  assert.equal(w.days[3].schoolDay, false, "Samstag 17.10. ist kein Schultag");
  // einzelne Klasse: gleiche Zählung nur für diese Klasse
  assert.equal(weekActivity(db, classScope(k2), now).practiced, 1);
});
