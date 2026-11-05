// Worker-Thread der Klassen-Auswertungen (server/class-compute.ts): gleiche Antworten wie im Haupt-Thread, geteilte Berechnung,
// nie veraltet nach einer Änderung, Vorberechnung nach einer Runde – npx tsx --test ../../packages/kern/server/tests/mit-app/class-compute.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { resolveRange } from "@app/server/lernstand.ts";
import { classComputeOf } from "../../class-compute.ts";
import type { ClassJob } from "../../class-jobs.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b", "c"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

function world() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "class-compute-"));
  const db: Db = openDatabase(path.join(dir, "test.sqlite"));
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, responseCache: true, classWorker: true }, secret: "s", catalog });
  const compute = classComputeOf(db)!;
  const g = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, teacher: boolean) => provisionUser(db, { sub, name: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g }, options).user.id;
  const ids = { t: mk("t", true), s1: mk("anna", false), s2: mk("ben", false) };
  const session = (userId: string) => {
    const id = crypto.randomBytes(32).toString("base64url");
    const now = new Date().toISOString();
    run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
    return `${SESSION_COOKIE}=${id}`;
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, session(id)])) as Record<keyof typeof ids, string>;
  const classId = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, classId);
  const text = async (who: keyof typeof ids, p: string) => { const res = await app.request(p, { headers: { Cookie: cookie[who] } }); assert.equal(res.status, 200, p); return res.text(); };
  const round = (who: keyof typeof ids, n = 6) => app.request("/api/results", {
    method: "POST", headers: { Cookie: cookie[who], "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "block", level: 2, blockId: "a", items: Array.from({ length: n }, () => ({ level: 2, outcome: "first" })), roundId: `r${Math.random().toString(36).slice(2)}${Date.now()}` }),
  });
  const r = resolveRange({ zeitraum: "jahr" }, new Date().toLocaleDateString("sv-SE"));
  const inline = (job: ClassJob) => compute.runInline(job);
  const close = () => { compute.close(); db.close(); fs.rmSync(dir, { recursive: true, force: true }); };
  return { db, ids, classId, compute, text, round, r, inline, close };
}

test("Worker: Antworten byteweise wie im Haupt-Thread, alle im Worker gerechnet", async () => {
  const w = world();
  try {
    for (let i = 0; i < 3; i++) { assert.equal((await w.round("s1")).status, 200); assert.equal((await w.round("s2", 5)).status, 200); }
    const base = `/api/classes/${w.classId}/lernstand`;
    assert.equal(await w.text("t", `${base}?zeitraum=jahr`), w.inline({ kind: "lernstand", classId: w.classId, range: w.r }));
    assert.equal(await w.text("t", `${base}/kinder?zeitraum=jahr`), w.inline({ kind: "kinder", classId: w.classId, range: w.r, kapitel: null }));
    assert.equal(await w.text("t", `${base}/raster?zeitraum=jahr`), w.inline({ kind: "raster", classId: w.classId, range: w.r, kapitel: null }));
    const queue = await w.text("t", `/api/classes/${w.classId}/praise/queue`);
    assert.equal(queue, w.inline({ kind: "praiseQueue", classId: w.classId, user: get(w.db, "SELECT * FROM users WHERE id = ?", w.ids.t)! as never }));
    await w.text("t", "/api/lernstand/uebersicht?zeitraum=jahr");
    assert.ok(w.compute.stats.worker >= 5, `im Worker gerechnet: ${w.compute.stats.worker}`);
    assert.equal(w.compute.stats.inline, 0, "nichts im Haupt-Thread (außer dem Vergleich)");
  } finally { w.close(); }
});

test("gleichzeitige Anfragen derselben Klasse teilen sich eine Berechnung", async () => {
  const w = world();
  try {
    await w.round("s1");
    const before = w.compute.stats.worker;
    const path_ = `/api/classes/${w.classId}/lernstand?zeitraum=jahr`;
    const all = await Promise.all(Array.from({ length: 6 }, () => w.text("t", path_)));
    assert.equal(new Set(all).size, 1);
    assert.equal(w.compute.stats.worker - before, 1, "eine Berechnung für sechs Anfragen");
  } finally { w.close(); }
});

test("nach einer Änderung nie das Ergebnis einer älteren Berechnung (auch bei laufender Berechnung)", async () => {
  const w = world();
  try {
    const path_ = `/api/classes/${w.classId}/lernstand?zeitraum=jahr`;
    const first = w.text("t", path_);            // läuft schon im Worker …
    assert.equal((await w.round("s1")).status, 200); // … während eine Runde gespeichert wird
    const second = await w.text("t", path_);
    await first;
    assert.equal(second, w.inline({ kind: "lernstand", classId: w.classId, range: w.r }), "die Anfrage nach der Runde sieht die Runde");
    assert.ok(JSON.parse(second).kennzahlen.practicedLast7 >= 1);
    // und danach aus dem Speicher: kein weiterer Auftrag
    const count = w.compute.stats.worker;
    assert.equal(await w.text("t", path_), second);
    assert.equal(w.compute.stats.worker, count);
  } finally { w.close(); }
});

test("Vorberechnung: nach einer Runde rechnet der Worker die Klasse entprellt neu, die Lehrkraftseite ist sofort warm", async () => {
  const w = world();
  try {
    w.compute.warmDelayMs = 50;
    w.compute.warmGapMs = 0;
    const base = `/api/classes/${w.classId}/lernstand`;
    // Interesse einer Lehrkraft: Lernstand und Übersicht gelesen, die Kinderliste nicht
    await w.text("t", `${base}?zeitraum=jahr`);
    await w.text("t", "/api/lernstand/uebersicht?zeitraum=jahr");
    assert.equal((await w.round("s1")).status, 200);
    assert.equal((await w.round("s2")).status, 200); // zweite Runde im Fenster: eine gemeinsame Vorberechnung
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const warmed = w.compute.stats.worker;
    const a = await w.text("t", `${base}?zeitraum=jahr`);
    const c = await w.text("t", "/api/lernstand/uebersicht?zeitraum=jahr");
    assert.equal(w.compute.stats.worker, warmed, "Lernstand und Übersicht kamen aus dem Speicher");
    assert.equal(a, w.inline({ kind: "lernstand", classId: w.classId, range: w.r }));
    assert.ok(JSON.parse(c).classes.length === 1);
    // die Kinderliste hat keine Lehrkraft gelesen: nicht vorgerechnet (erst bei Bedarf)
    const b = await w.text("t", `${base}/kinder?zeitraum=jahr`);
    assert.equal(w.compute.stats.worker, warmed + 1, "Kinderliste wurde erst jetzt gerechnet");
    assert.equal(b, w.inline({ kind: "kinder", classId: w.classId, range: w.r, kapitel: null }));
  } finally { w.close(); }
});
