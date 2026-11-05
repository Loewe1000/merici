// Verdichtete Lösungsprotokolle (server/log-pack.ts): ältere Protokolle werden gzip-verdichtet, alle Ansichten zeigen danach
// dasselbe wie vorher, nichts Neues und nichts noch nicht Eingelesenes wird angefasst –
//   npx tsx --test ../../packages/luecken/server/tests/mit-app/log-pack.test.ts   (in einer App)
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, run, setMeta, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { compactLogs, isPackedLog, packLog, unpackLog } from "../../log-pack.ts";

test("packLog/unpackLog: verlustfrei, Klartext und leere Werte bleiben, kaputt → null", () => {
  const json = JSON.stringify([{ task: { key: "k", intro: [], steps: [] }, outcome: "first", text: "ä€ ".repeat(500) }]);
  const packed = packLog(json);
  assert.ok(isPackedLog(packed) && packed.length < json.length / 3);
  assert.equal(unpackLog(packed), json);
  assert.equal(unpackLog(json), json);
  assert.equal(unpackLog(null), null);
  assert.equal(unpackLog("gz:kaputt!!"), null);
});

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

function world() {
  const db: Db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const g = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, teacher: boolean) => provisionUser(db, { sub, name: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g }, options).user.id;
  const ids = { t: mk("t", true), s: mk("anna", false) };
  const session = (userId: string) => {
    const id = crypto.randomBytes(32).toString("base64url");
    const now = new Date().toISOString();
    run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
    return `${SESSION_COOKIE}=${id}`;
  };
  const cookie = { t: session(ids.t), s: session(ids.s) };
  const classId = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, classId);
  const req = (who: "t" | "s", p: string, method = "GET", body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = async (p: string) => { const res = await req("t", p); assert.equal(res.status, 200, p); return res.text(); };
  const task = { blockId: "a", level: 1, key: "k1", intro: [], steps: [{ instruction: "Rechne.", content: [{ t: "text", parts: ["1 + 1 = ", { gap: "number", answer: 2 }] }], hint: "", explanation: "" }] };
  const log = [{ task, outcome: "second", steps: [{ hintOpened: false, solutionShown: false, checks: [
    { inputs: [{ kind: "number", text: "3" }], status: ["error"], at: new Date().toISOString() },
    { inputs: [{ kind: "number", text: "2" }], status: ["ok"], at: new Date().toISOString() }] }] }];
  const post = async () => { const r = await req("s", "/api/results", "POST", { kind: "block", level: 1, blockId: "a", items: [{ level: 1, outcome: "second" }], log, roundId: `r${Math.random().toString(36).slice(2)}` }); assert.ok(r.status < 300, await r.clone().text()); };
  return { db, ids, classId, text, post };
}

test("Verdichten: alte, schon eingelesene Protokolle werden verdichtet; Ansichten bleiben byteweise gleich; Neues und Nichteingelesenes bleiben", async () => {
  const w = world();
  for (let i = 0; i < 4; i++) await w.post();
  const rows = () => (w.db.prepare("SELECT id, log_json FROM results ORDER BY id").all() as { id: number; log_json: string | null }[]);
  const [old1, old2, notYet, fresh] = rows().map((r) => r.id);
  const longAgo = new Date(Date.now() - 200 * 86_400_000).toISOString();
  run(w.db, "UPDATE results SET created_at = ? WHERE id IN (?, ?, ?)", longAgo, old1, old2, notYet);
  setMeta(w.db, "input_errors_upto", String(old2)); // Fehlerauswertung hat bis old2 eingelesen, notYet noch nicht
  const views = [`/api/classes/${w.classId}/students/${w.ids.s}/runs`, `/api/classes/${w.classId}/students/${w.ids.s}/mistakes`, `/api/classes/${w.classId}/students/${w.ids.s}/profile?zeitraum=jahr`];
  const before = await Promise.all(views.map((v) => w.text(v)));
  assert.ok(before[0].includes('"Rechne.'), "Voraussetzung: Protokoll ist in der Rundenansicht sichtbar");
  const originals = new Map(rows().map((r) => [r.id, r.log_json]));

  assert.equal(compactLogs(w.db, { budgetMs: 1000 }), false);
  const now = new Map(rows().map((r) => [r.id, r.log_json]));
  assert.ok(isPackedLog(now.get(old1)) && isPackedLog(now.get(old2)), "alte, eingelesene verdichtet");
  assert.equal(now.get(notYet), originals.get(notYet), "noch nicht eingelesene bleibt im Klartext");
  assert.equal(now.get(fresh), originals.get(fresh), "neue bleibt im Klartext");
  assert.equal(unpackLog(now.get(old1)), originals.get(old1), "verlustfrei");
  assert.deepEqual(await Promise.all(views.map((v) => w.text(v))), before, "Rundenansicht, Fehler und Profil unverändert");

  // zweiter Lauf: nichts mehr zu tun; wird die Auswertung weiter eingelesen, kommt die nächste Runde dran
  assert.equal(compactLogs(w.db, { budgetMs: 1000 }), false);
  setMeta(w.db, "input_errors_upto", String(notYet));
  assert.equal(compactLogs(w.db, { budgetMs: 1000 }), false);
  assert.ok(isPackedLog(rows().find((r) => r.id === notYet)!.log_json));
  assert.deepEqual(await Promise.all(views.map((v) => w.text(v))), before);
});

test("Verdichten in Portionen: nach der Zeitgrenze hört eine Portion auf und meldet, dass noch Arbeit da ist", async () => {
  const w = world();
  for (let i = 0; i < 6; i++) await w.post();
  run(w.db, "UPDATE results SET created_at = ?", new Date(Date.now() - 300 * 86_400_000).toISOString());
  setMeta(w.db, "input_errors_upto", "999999");
  assert.equal(compactLogs(w.db, { budgetMs: -1, batch: 2 }), true, "zwei von sechs, Rest folgt");
  const packed = () => (w.db.prepare("SELECT log_json FROM results").all() as { log_json: string }[]).filter((r) => isPackedLog(r.log_json)).length;
  assert.equal(packed(), 2);
  while (compactLogs(w.db, { budgetMs: -1, batch: 2 })) { /* weiter */ }
  assert.equal(packed(), 6);
});
