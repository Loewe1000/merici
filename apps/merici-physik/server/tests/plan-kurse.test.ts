// Tests: Kurse, Kapitel und Level als Eintrag im Trainingsplan (packages/kern/server/plan-kurse.ts): Prüfung beim Speichern,
// öffentliche Ansicht, Öffnen für die Klasse, Stand der Kinder, Lehrkraft-Übersicht, Hausaufgabe
// – npx tsx --test server/tests/plan-kurse.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { KURSE } from "../../src/sim/kurse.ts";
import { pflichtLevel } from "../../src/sim/kern/kurs.ts";
import type { Level } from "../../src/content/types.ts";
import { planEntryKey, type ClassSheet, type ItemOverview, type PracticeSheet, type SheetItem, type StudentGroup } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const book = { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } }] }] }] };
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));

const kurs = KURSE.find((k) => k.sim !== null && k.kapitel.length > 1 && k.kapitel[0]!.level.length > 1)!;
const kapitel = kurs.kapitel[0]!;
const pflicht = pflichtLevel(kapitel.level).map((l) => l.id);
const level = kurs.kapitel[1]!.level[0]!;

const kapitelEintrag = { text: "Erst der Versuch", blockIds: [], kurs: { art: "kapitel", id: kapitel.id } } as SheetItem;
const levelEintrag = { text: level.titel, blockIds: [], kurs: { art: "level", id: level.id } } as SheetItem;
const uebung = { text: "Übung a", blockIds: ["a"] } as SheetItem;
const plan = (items: unknown[], mehr: object = {}) => ({ slug: "kursplan", title: "Kursplan", published: true, sections: [{ title: "Start", items }], ...mehr });

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, coursesOpenByDefault: false }, secret: "geheim", catalog });
  const g = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true), s: mk("s", "Anna Beispiel", false), s2: mk("s2", "Ben Zweit", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  const json = async <T>(who: keyof typeof ids | null, method: string, p: string, body?: unknown, status = 200): Promise<T> => {
    const res = await app.request(p, { method, headers: { ...(who ? { Cookie: cookie[who] } : {}), ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    const text = await res.text();
    assert.equal(res.status, status, `${method} ${p}: ${text}`);
    return JSON.parse(text) as T;
  };
  const loese = (who: "s" | "s2", id: string, status = 200) => json(who, "PUT", `/api/simkurs/progress/${id}`, { geschafft: true, versuche: 1, tipps: 0 }, status);
  const offen = async (who: "s" | "s2") => (await json<{ access: { unlockedTaskIds: string[] } }>(who, "GET", "/api/simkurs/progress")).access.unlockedTaskIds.sort();
  return { db, ids, k5a, json, loese, offen };
}

test("Speichern: nur bekannte Ziele, entweder Übungen oder Kurs; gespeichert wird nur Art und ID", async () => {
  const { db, json } = world();
  for (const falsch of [
    { ...kapitelEintrag, kurs: { art: "kapitel", id: "gibt-es-nicht" } }, { ...kapitelEintrag, kurs: { art: "level", id: kapitel.id } },
    { ...kapitelEintrag, kurs: { art: "welt", id: kurs.id } }, { ...kapitelEintrag, blockIds: ["a"] },
  ]) await json("t", "POST", "/api/sheets", plan([falsch]), 400);
  const made = await json<PracticeSheet>("t", "POST", "/api/sheets", plan([{ ...kapitelEintrag, kursInfo: { titel: "gefälscht" } }]), 201);
  assert.equal(made.sections[0]!.items[0]!.kursInfo!.titel, kapitel.titel);
  assert.ok(!get<{ data_json: string }>(db, "SELECT data_json FROM practice_sheets WHERE id = ?", made.id)!.data_json.includes("kursInfo"));
});

test("Öffentlicher Plan: Kurs, Kapitel und Level mit Titel und Adresse, ohne Anmeldung", async () => {
  const { json } = world();
  await json("t", "POST", "/api/sheets", plan([{ text: "Alles", blockIds: [], kurs: { art: "kurs", id: kurs.id } }, kapitelEintrag, levelEintrag, uebung]), 201);
  const items = (await json<PracticeSheet>(null, "GET", "/api/sheets/public/kursplan")).sections[0]!.items;
  assert.deepEqual(items.map((item) => item.kursInfo?.adresse), [`#/kurs/${kurs.id}`, `#/kurs/${kurs.id}/${kapitel.id}`, `#/kurs/${kurs.id}/${level.id}`, undefined]);
  assert.deepEqual(items[1]!.kursInfo!.levelIds, pflicht);
  assert.equal(items[2]!.kursInfo!.kursTitel, kurs.titel);
});

test("Plan für die Klasse öffnet genau seine Level, zeigt den Stand und schließt sie mit der Freigabe wieder", async () => {
  const { ids, k5a, json, loese, offen } = world();
  const made = await json<PracticeSheet>("t", "POST", "/api/sheets", plan([kapitelEintrag, uebung]), 201);
  assert.deepEqual(await offen("s"), []);
  await loese("s", pflicht[0]!, 403);
  await json("t", "PUT", `/api/sheets/${made.id}/classes`, { classIds: [k5a] });
  assert.deepEqual(await offen("s"), kapitel.level.map((l) => l.id).sort());

  const key = planEntryKey(kapitelEintrag, null);
  await loese("s", pflicht[0]!);
  const teil = (await json<ClassSheet[]>("s", "GET", "/api/my-sheets")).find((s) => s.sheet.id === made.id)!.sheet.entryProgress![key]!;
  assert.deepEqual([teil.solved, teil.rounds], [1, pflicht.length === 1 ? 1 : 0]);
  for (const id of pflicht.slice(1)) await loese("s", id);
  assert.equal((await json<PracticeSheet>("s", "GET", `/api/my-sheets/${made.id}`)).entryProgress![key]!.rounds, 1);

  const ov = await json<ItemOverview>("t", "GET", `/api/classes/${k5a}/plans/${made.id}/overview`);
  assert.deepEqual(ov.columns.map((c) => c.kind), ["kurs", "block"]);
  assert.equal(ov.cells[ids.s]![key]!.done, true);
  assert.equal(ov.cells[ids.s2], undefined);

  await json("t", "PUT", `/api/sheets/${made.id}/classes`, { classIds: [] });
  assert.deepEqual(await offen("s"), []);
});

test("Hausaufgabe aus dem Plan: Kurs ist ein Link, zählt nicht als Teil und ist nur für die Empfänger offen", async () => {
  const { ids, k5a, json, offen } = world();
  const made = await json<PracticeSheet>("t", "POST", "/api/sheets", plan([levelEintrag, uebung]), 201);
  const target = { type: "plan", sheetId: made.id };
  await json("t", "POST", "/api/assign/distribute", { target, mode: "homework", classIds: [k5a], studentIds: [ids.s] }, 201);
  const groups = await json<StudentGroup[]>("s", "GET", "/api/groups");
  assert.equal(groups[0]!.parts.length, 1);
  assert.equal(groups[0]!.content.sections[0]!.items[0]!.kursInfo!.adresse, `#/kurs/${kurs.id}/${level.id}`);
  assert.deepEqual(await offen("s"), [level.id]);
  assert.deepEqual(await offen("s2"), []);

  const nurKurs = await json<PracticeSheet>("t", "POST", "/api/sheets", plan([levelEintrag], { slug: "nur-kurs" }), 201);
  await json("t", "POST", "/api/assign/distribute", { target: { ...target, sheetId: nurKurs.id }, mode: "homework", classIds: [k5a] }, 400);
});
