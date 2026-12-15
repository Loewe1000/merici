// Kind aus der Klasse nehmen (Daten bleiben, IServ holt es nicht zurück), wieder aufnehmen, ganz löschen –
// npx tsx --test server/tests/class-members.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { get, openDatabase, run } from "@app/server/db.ts";
import { DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { deleteStudent, listRemoved, removeFromClass, restoreToClass } from "../../class-members.ts";

test("Aus der Klasse nehmen: Daten bleiben, IServ-Anmeldung holt nicht zurück, wieder aufnehmen, ganz löschen", () => {
  const db = openDatabase(":memory:");
  const options: ProvisioningOptions = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
  const groups = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const login = (sub: string, teacher = false) => provisionUser(db, { sub, name: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const t = login("t", true);
  const kid = login("kid");
  const cls = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json) VALUES (?, 'block', 'a', 1, 3, 3, 100, ?, '[]', '[]')", kid, new Date().toISOString());
  const member = () => !!get(db, "SELECT 1 AS x FROM memberships WHERE class_id = ? AND user_id = ?", cls, kid);
  const results = () => Number(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE user_id = ?", kid)!.n);

  // Lehrkraft lässt sich nicht als Kind herausnehmen
  assert.throws(() => removeFromClass(db, cls, t, t), /nicht in der Klasse/);

  removeFromClass(db, cls, kid, t);
  assert.equal(member(), false);
  assert.equal(results(), 1, "Ergebnisse bleiben am Konto");
  assert.deepEqual(listRemoved(db, cls).map((r) => r.id), [kid]);

  // nächste IServ-Anmeldung mit derselben Gruppe: bleibt draußen
  login("kid");
  assert.equal(member(), false, "IServ holt das Kind nicht zurück");

  restoreToClass(db, cls, kid);
  assert.equal(member(), true);
  assert.deepEqual(listRemoved(db, cls), []);
  login("kid");
  assert.equal(member(), true, "nach dem Wiederaufnehmen bleibt es auch nach der Anmeldung drin");

  // ganz löschen: Konto, Mitgliedschaft und Ergebnisse weg; Lehrkräfte lassen sich so nicht löschen
  assert.throws(() => deleteStudent(db, t, null), /gibt es nicht/);
  assert.equal(deleteStudent(db, kid, null).name, "kid");
  assert.equal(get(db, "SELECT 1 AS x FROM users WHERE id = ?", kid), undefined);
  assert.equal(member(), false);
  assert.equal(results(), 0);
});
