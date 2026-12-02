// Tests: Schul-Import der Admins (kern/server/roster-admin.ts) – Rechte, Vorschau ohne Speichern, Übernehmen, Klassen per
// Name finden oder anlegen, Lehrkräfte nie aufnehmen, IServ-Anmeldung übernimmt die angelegte Klasse
// – npx tsx --test server/tests/roster-admin.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { classKey, type SchoolRosterResult } from "@schule/kern/src/shared/roster-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "geheim",
};

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["chef.admin"] }, secret: "geheim", catalog: buildCatalog([], () => ({ levels: [] })) });
  const g5a = { "1": { id: 1, uuid: "g5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean) =>
    provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { admin: mk("a", "Chef Admin", "chef.admin", true), teacher: mk("t", "Herr Lehrer", "herr.lehrer", true), kid: mk("k", "Lina Kranich", "lina.kranich", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const post = (who: keyof typeof ids, path: string, body: object) =>
    app.request(path, { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie[who] }, body: JSON.stringify(body) });
  return { db, post, ids };
}

const CSV = [
  "Vorname;Nachname;Account;Klasse",
  "Lina;Kranich;lina.kranich;5a",        // gibt es schon, ist schon in 5a
  "Mo;Berg;mo.berg;Klasse 5a",           // neu, Klasse über den Namen gefunden
  "Pia;Stein;pia.stein;6 b",             // neue Klasse
  "Ole;Wind;;6b",                        // ohne Account, gleiche neue Klasse
  "Herr;Lehrer;herr.lehrer;6b",          // Lehrkraft: nie aufnehmen
  "Kai;Ohne;kai.ohne;",                  // ohne Klasse: übersprungen
].join("\n");

test("classKey: Schreibweisen derselben Klasse sind gleich", () => {
  assert.equal(classKey("Klasse 5a"), "5a");
  assert.equal(classKey("5 A"), "5a");
  assert.equal(classKey("5a"), classKey("klasse 5-a"));
  assert.notEqual(classKey("5a"), classKey("5b"));
});

test("nur Admins dürfen importieren; ohne Spalte Klasse kommt ein Hinweis", async () => {
  const { post } = world();
  assert.equal((await post("teacher", "/api/admin/roster/preview", { csv: CSV })).status, 403);
  assert.equal((await post("kid", "/api/admin/roster/apply", { csv: CSV })).status, 403);
  const res = await post("admin", "/api/admin/roster/preview", { csv: "Vorname;Nachname\nA;B" });
  assert.equal(res.status, 400);
  assert.match(((await res.json()) as { error: string }).error, /Spalte „Klasse“/);
});

test("Vorschau speichert nichts, Übernehmen legt genau das an", async () => {
  const { db, post } = world();
  const users = () => Number(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users")!.n);
  const classes = () => Number(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM classes")!.n);
  const before = { users: users(), classes: classes() };

  const preview = (await (await post("admin", "/api/admin/roster/preview", { csv: CSV })).json()) as SchoolRosterResult;
  assert.equal(preview.applied, false);
  assert.deepEqual({ users: users(), classes: classes() }, before, "Vorschau legt nichts an");
  assert.equal(preview.rows, 6);
  assert.equal(preview.withoutClass, 1);
  assert.equal(preview.newClasses, 1);
  assert.equal(preview.added, 3);
  assert.equal(preview.createdUsers, 3);
  assert.equal(preview.alreadyMembers, 1);
  assert.deepEqual(preview.skippedTeachers, ["Herr Lehrer"]);
  assert.deepEqual(preview.classes.map((c) => [c.name, c.isNew, c.added, c.alreadyMembers]), [["Klasse 5a", false, 1, 1], ["6 b", true, 2, 0]]);

  const applied = (await (await post("admin", "/api/admin/roster/apply", { csv: CSV })).json()) as SchoolRosterResult;
  assert.equal(applied.applied, true);
  assert.deepEqual({ ...applied, applied: false }, preview, "Übernehmen tut genau, was die Vorschau zeigt");
  assert.equal(users(), before.users + 3);
  const neu = get<{ id: string; grade: number; owner_id: string | null }>(db, "SELECT id, grade, owner_id FROM classes WHERE name = '6 b'")!;
  assert.equal(neu.grade, 6);
  assert.equal(neu.owner_id, null);
  const members = all<{ name: string; role: string }>(db, "SELECT u.name, m.role FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.class_id = ? ORDER BY u.name", neu.id);
  assert.deepEqual(members.map((m) => ({ ...m })), [{ name: "Ole Wind", role: "student" }, { name: "Pia Stein", role: "student" }]);

  const again = (await (await post("admin", "/api/admin/roster/apply", { csv: CSV })).json()) as SchoolRosterResult;
  assert.equal(again.added, 0, "zweiter Import legt nichts doppelt an");
  assert.equal(again.newClasses, 0);
});

test("IServ-Anmeldung übernimmt die per Import angelegte Klasse und verknüpft das Kind", async () => {
  const { db, post } = world();
  await post("admin", "/api/admin/roster/apply", { csv: "Vorname;Nachname;Account;Klasse\nPia;Stein;pia.stein;6b" });
  const imported = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = '6b'")!.id;
  const result = provisionUser(db, { sub: "p", name: "Pia Stein", preferred_username: "pia.stein", groups: { "7": { id: 7, uuid: "g6b", act: "klasse.6b", name: "Klasse 6b" } } }, options);
  assert.equal(result.linkedImport, true);
  assert.deepEqual(result.classIds, [imported], "keine zweite Klasse 6b");
  const cls = get<{ name: string; iserv_key: string; source: string }>(db, "SELECT name, iserv_key, source FROM classes WHERE id = ?", imported)!;
  assert.deepEqual({ ...cls }, { name: "Klasse 6b", iserv_key: "uuid:g6b", source: "iserv" });
  assert.equal(Number(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM classes WHERE name LIKE '%6b%'")!.n), 1);
});
