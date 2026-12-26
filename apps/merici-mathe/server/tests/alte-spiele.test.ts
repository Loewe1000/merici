// Tests: frühere Spiel-Übungen „spiel-…“ (heute Kurse oder gestrichen): im Katalog zurückgezogen mit Titel, alte Hausaufgaben und
// Ergebnisse bleiben lesbar, Siege gegen die App werden Level der Kurse – npx tsx --test server/tests/alte-spiele.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, withdrawnBlock, type CatalogBlock } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { uebernehmeSpielstaende } from "../spielstand-uebernahme.ts";
import { ALTE_SPIELE, KURS_STATT_UEBUNG } from "../../src/content/alte-spiele.ts";
import { books, getBlockDef } from "../../src/content/index.ts";
import { KURSE } from "../../src/kurse/kurse.ts";
import { alleStufenLevel } from "../../src/kurse/stufenspiele/stufenspiele.ts";
import { refreshCatalog } from "@schule/luecken/server/workshop.ts";
import type { ClassProgress } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const NIM = "spiel-rat-nim";

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

function world(db = openDatabase(":memory:")) {
  const catalog = buildCatalog(books, getBlockDef) as Map<string, CatalogBlock>;
  const start = () => createApp({ db, config: { ...config, demoMode: false, logRequests: false, coursesOpenByDefault: false }, secret: "s", catalog });
  const app = start();
  const groups = { "1": { id: 1, uuid: "u7a", act: "klasse.7a", name: "Klasse 7a" } };
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true), s: mk("s", "Anna Beispiel", false) };
  const cookie = { t: sessionFor(db, ids.t), s: sessionFor(db, ids.s) };
  const klasse = get<{ id: string }>(db, "SELECT id FROM classes")!.id;
  run(db, "UPDATE classes SET owner_id = ?", ids.t);
  const req = async (who: keyof typeof ids, method: string, p: string, body?: unknown) => {
    const res = await app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    return { status: res.status, text: await res.text() };
  };
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown, status = 200): Promise<T> => {
    const res = await req(who, method, p, body);
    assert.equal(res.status, status, `${method} ${p}: ${res.text}`);
    return JSON.parse(res.text) as T;
  };
  return { db, ids, klasse, req, json, start, catalog };
}

test("Katalog: 69 frühere Spiele stehen in keinem Kapitel mehr, haben auf dem Server aber Titel und Marke „zurückgezogen“", async () => {
  assert.equal(new Set(ALTE_SPIELE.map((s) => s.id)).size, 69);
  const imBuch = new Set(books.flatMap((b) => b.chapters.flatMap((c) => c.sections.flatMap((s) => s.blocks.map((x) => x.id)))));
  assert.deepEqual([...imBuch].filter((id) => id.startsWith("spiel-")), []);
  const db = openDatabase(":memory:");
  const catalog = buildCatalog(books, getBlockDef) as Map<string, CatalogBlock>;
  for (const runde of ["Start", "nach refreshCatalog"]) {
    for (const s of ALTE_SPIELE) {
      const b = catalog.get(s.id)!;
      assert.ok(b, `${runde}: ${s.id}`);
      assert.deepEqual([b.title, b.ready, b.withdrawn], [s.titel, false, true]);
      assert.match(b.title, /^\S.* \(zurückgezogen\)$/);
      assert.ok(b.chapter && b.chapterTitle, s.id);
      assert.ok(withdrawnBlock(catalog, s.id));
    }
    await refreshCatalog(catalog, db);
  }
});

test("Elf frühere Übungen führen auf einen Kurs", () => {
  assert.equal(Object.keys(KURS_STATT_UEBUNG).length, 11);
  for (const [alt, kurs] of Object.entries(KURS_STATT_UEBUNG)) {
    assert.ok(ALTE_SPIELE.some((s) => s.id === alt), alt);
    assert.ok(KURSE.some((k) => k.id === kurs), kurs);
  }
});

test("Neu verteilen geht nicht, eine alte Hausaufgabe und alte Ergebnisse bleiben ohne Fehler lesbar", async () => {
  const w = world();
  const ziel = { target: { type: "blocks", blockIds: [NIM] }, mode: "homework", classIds: [w.klasse], dueDate: "2999-01-01", count: 5 };
  assert.ok((await w.req("t", "POST", "/api/assign/distribute", ziel)).status >= 400);
  const jetzt = new Date().toISOString();
  run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, note, created_by, created_at) VALUES ('alt', ?, 'block', ?, 1, 5, '2999-01-01', NULL, ?, ?)", w.klasse, NIM, w.ids.t, jetzt);
  run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, note, created_by, created_at) VALUES ('frei', ?, 'block', 'spiel-rat-schiffe', 1, 5, NULL, NULL, ?, ?)", w.klasse, w.ids.t, jetzt);
  for (const p of ["/api/me", "/api/my-series", "/api/paused"]) await w.json("s", "GET", p);
  const progress = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.klasse}/progress`);
  assert.equal(progress.assignments.find((a) => a.id === "alt")?.withdrawn, true);
  await w.json("t", "GET", "/api/dashboard");
  const titel = await w.json<{ id: string; title: string }[]>("t", "GET", "/api/withdrawn-blocks");
  assert.equal(titel.find((x) => x.id === NIM)?.title, "Nim auf dem Zahlenstrahl (zurückgezogen)");
});

test("Siege gegen die App werden beim Start Level der Kurse, genau die gewonnenen Stufen, nur einmal", async () => {
  const w = world();
  const ergebnis = (spiel: string, variante: string, stufe: number, gewonnen: boolean) => w.json("s", "POST", "/api/spiele/ergebnis", { spiel, variante, stufe, gewonnen });
  await ergebnis("nim-zahlenstrahl", "minus15", 1, false);
  await ergebnis("nim-zahlenstrahl", "minus15", 1, true);
  await ergebnis("nim-zahlenstrahl", "ziel5", 3, true);
  await ergebnis("nim-zahlenstrahl", "ziel5", 2, false);
  await ergebnis("schiffe-koordinaten", "gross", 2, true);
  const level = () => all<{ task_id: string; completed_at: string | null; attempts: number }>(w.db, "SELECT task_id, completed_at, attempts FROM course_progress ORDER BY task_id");
  assert.deepEqual(level(), []);
  w.start();
  assert.deepEqual(level().map((l) => [l.task_id, l.completed_at !== null, l.attempts]), [["nim-minus15-1", true, 2], ["nim-ziel5-3", true, 1], ["schiffe-versenken-gross-2", true, 1]]);
  assert.equal(uebernehmeSpielstaende(w.db), 0);
  // sichtbar für das Kind, sobald der Kurs freigegeben ist; die Lehrkraft sieht den Stand
  await w.json("t", "POST", `/api/classes/${w.klasse}/course/releases`, { scope: "course", targetIds: ["nim"] }, 201);
  const stand = await w.json<{ progress: { taskId: string; completed: boolean }[]; access: { visibleCourseIds: string[] } }>("s", "GET", "/api/simkurs/progress");
  assert.deepEqual(stand.access.visibleCourseIds, ["nim"]);
  assert.ok(stand.progress.some((p) => p.taskId === "nim-ziel5-3" && p.completed));
});

test("Jede Stufe eines Spiels gehört zu genau einem Level", () => {
  const schluessel = [...alleStufenLevel().values()].map((l) => `${l.spiel}/${l.variante}/${l.stufe}`);
  assert.equal(new Set(schluessel).size, schluessel.length);
});
