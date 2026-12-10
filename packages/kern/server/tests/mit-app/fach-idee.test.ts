// „Idee für ein neues Fach“ (kern/src/ui/FachIdee.tsx, Startseite „Fach wählen“): ein Vorschlag (kind „suggestion“) mit newSubject.
// Nur Lehrkräfte, Fach Pflicht, Jahrgang frei und kurz, Admins sehen es in der Liste der Vorschläge.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/fach-idee.test.ts   (in einer App; läuft in allen)

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import type { ReportList } from "@app/src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = buildCatalog({ chapters: [] }, () => undefined);

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["chef"] }, secret: "geheim", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, teacher: boolean) => provisionUser(db, { sub, name: sub, preferred_username: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { admin: mk("chef", true), t: mk("t", true), kid: mk("kid", false) };
  const cookie = { admin: sessionFor(db, ids.admin), t: sessionFor(db, ids.t), kid: sessionFor(db, ids.kid) };
  const req = (who: keyof typeof cookie | null, method: string, path: string, body?: unknown) =>
    app.request(path, {
      method,
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  const idee = (who: keyof typeof cookie | null, context: Record<string, unknown>) =>
    req(who, "POST", "/api/reports/suggestions", { competence: "Reaktionsgleichungen ausgleichen, mit Rückmeldung zum Stoff.", context: { topic: { newTopic: "Chemie" }, route: "#/fach-idee", ...context } });
  return { req, idee };
}

test("Fach-Idee: Lehrkraft sendet, Admin sieht „Neues Fach“ mit Thema und Jahrgang", async () => {
  const w = world();
  const res = await w.idee("t", { topic: { newTopic: "Stoffe und ihre Eigenschaften" }, newSubject: "  Chemie ", grades: "7 bis 9" });
  assert.equal(res.status, 201);
  const list = await (await w.req("admin", "GET", "/api/reports?kind=suggestion")).json() as ReportList;
  assert.equal(list.reports.length, 1);
  const s = list.reports[0].suggestion;
  assert.equal(s?.newSubject, "Chemie");
  assert.equal(s?.grades, "7 bis 9");
  assert.deepEqual(s?.topic, { newTopic: "Stoffe und ihre Eigenschaften" });
  assert.equal(s?.route, "#/fach-idee");
});

test("Fach-Idee: nur Lehrkräfte, Fach Pflicht, Jahrgang kurz, nur mit eigenem Thema statt Katalog", async () => {
  const w = world();
  assert.equal((await w.idee(null, { newSubject: "Chemie" })).status, 401);
  assert.equal((await w.idee("kid", { newSubject: "Chemie" })).status, 403);
  assert.equal((await w.idee("t", { newSubject: "Ch" })).status, 400);
  assert.equal((await w.idee("t", { newSubject: "x".repeat(61) })).status, 400);
  assert.equal((await w.idee("t", { newSubject: "Chemie", grades: "x".repeat(41) })).status, 400);
  assert.equal((await w.idee("t", { newSubject: "Chemie", topic: { label: "Klasse 5", grade: 5, chapterId: "k1" } })).status, 400);
  // ohne newSubject bleibt es ein gewöhnlicher Vorschlag mit neuem Thema
  const normal = await w.idee("t", {});
  assert.equal(normal.status, 201);
  const list = await (await w.req("admin", "GET", "/api/reports?kind=suggestion")).json() as ReportList;
  assert.equal(list.reports.length, 1);
  assert.equal(list.reports[0].suggestion?.newSubject, undefined);
});
