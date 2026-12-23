// Tests: „Euer Kapitel gerade“ (GET /api/me/klassenkapitel, Vorschau: GET /api/classes/:id/klassenkapitel) – npx tsx --test server/tests/klassenkapitel.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import type { Klassenkapitel } from "@schule/kern/src/shared/klassenkapitel.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({
  grade: 5,
  chapters: [
    { number: "1", title: "Natürliche Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a")] }] },
    { number: "2", title: "Größen", sections: [{ number: "2.1", title: "Längen", blocks: [block("b")] }] },
  ],
}, () => ({ levels: [1, 2, 3] as Level[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

test("klassenkapitel: ohne Aktivität leer, feste Wahl erscheint, nur für Kinder", async () => {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const groups = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const teacher = provisionUser(db, { sub: "t", name: "Lehrer", roles: ["Lehrer"], groups }, options).user.id;
  const kid = provisionUser(db, { sub: "s", name: "Anna", groups }, options).user.id;
  const classId = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", teacher, classId);
  const cookie = { t: sessionFor(db, teacher), s: sessionFor(db, kid) };
  const get_ = (who?: "t" | "s") => app.request("/api/me/klassenkapitel", { headers: who ? { Cookie: cookie[who] } : {} });
  const liste = async () => ((await (await get_("s")).json()) as { kapitel: Klassenkapitel[] }).kapitel;
  const waehle = (chapter: string | null) => app.request(`/api/classes/${classId}/focus-chapter`, { method: "PUT", headers: { Cookie: cookie.t, "Content-Type": "application/json" }, body: JSON.stringify({ chapter }) });

  assert.equal((await get_()).status, 401);
  assert.equal((await get_("t")).status, 403);
  assert.deepEqual(await liste(), [], "ohne Aktivität kein „Euer Kapitel“");

  assert.equal((await waehle("5-2")).status, 200);
  assert.deepEqual(await liste(), [{ classId, grade: 5, number: "2", title: "Größen", reason: "fixed" }], "die Wahl kommt sofort an");

  // Kindersicht der Lehrkraft: dieselbe Wahl über die Klasse; Kinder dürfen diese Route nicht
  const vorschau = (who: "t" | "s") => app.request(`/api/classes/${classId}/klassenkapitel`, { headers: { Cookie: cookie[who] } });
  assert.deepEqual(((await (await vorschau("t")).json()) as { kapitel: Klassenkapitel[] }).kapitel, [{ classId, grade: 5, number: "2", title: "Größen", reason: "fixed" }]);
  assert.equal((await vorschau("s")).status, 403);

  assert.equal((await waehle(null)).status, 200);
  assert.deepEqual(await liste(), []);
});
