// Tests: Editor für Aufgabenserien und Trainingspläne – Zwischenkarten, Startstufe und Pool einer Serie, Vorgabe für
// Anzahl/Stufe, Hinweis-Zeilen und gemischte Einträge im Plan, Teile als Hausaufgabe mit „Kind wählt“/„Mindestens“
// und die Regeln für „erledigt“; ältere Serien/Pläne bleiben unverändert – npx tsx --test server/tests/editor.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { publicView } from "@schule/kern/server/sheets.ts";
import { partDone } from "@schule/kern/server/domain.ts";
import type { Level, Task } from "../../src/content/types.ts";
import {
  entryRules, LEGACY_PLAN_RULES, PLAN_DEFAULTS,
  type ClassProgress, type DistributeResult, type PracticeSheet, type StudentAssignment, type StudentGroup, type Worksheet,
} from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = {
  grade: 5,
  chapters: [
    { number: "1", title: "Natürliche Zahlen", sections: [
      { number: "1.1", title: "Daten", blocks: [block("a"), block("b")] },
      { number: "1.2", title: "Runden", blocks: [block("c"), block("d")] },
    ] },
  ],
};
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));
const makeTask: TaskFactory = (blockId, level) => ({
  blockId, level, key: `${blockId}-${level}`,
  steps: [{ instruction: "Rechne.", hint: "", explanation: "", content: [{ t: "text", parts: ["1 + 1 = ", { gap: "number", answer: 2 }] }] }],
} as unknown as Task);
const task = (blockId: string, level: Level) => makeTask(blockId, level)!;

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const cfg = { ...config, demoMode: false, logRequests: false };
  const app = createApp({ db, config: cfg, secret: "s", catalog, makeTask });
  const g = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true), s: mk("s", "Kind", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown) => (await (await req(who, method, p, body)).json()) as T;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  return { db, req, json, ids, k5a };
}

const seriesBody = (extra: Record<string, unknown> = {}) => ({
  title: "Runden und Daten",
  mode: "variant-same-level",
  items: [
    { blockId: "a", level: 2, task: task("a", 2) },
    { blockId: "a", level: 2, task: task("a", 2) },
    { blockId: "c", level: 3, task: task("c", 3) },
  ],
  slug: null,
  published: false,
  ...extra,
});

test("Serie: Zwischenkarten, Startstufe und Pool werden geprüft und gespeichert; Kinder sehen den Pool nicht", async () => {
  const w = world();
  const res = await w.req("t", "POST", "/api/worksheets", seriesBody({
    startLevel: 2,
    pool: ["a", "c", "b", "gibt-es-nicht"],
    marks: [
      { at: 2, kind: "head", text: "Teil 2:  Runden " },
      { at: 0, kind: "note", text: "Erst lesen, dann rechnen." },
      { at: 0, kind: "head", text: "Teil 1: Daten" },
    ],
  }));
  assert.equal(res.status, 201);
  const sheet = (await res.json()) as Worksheet;
  assert.equal(sheet.startLevel, 2);
  assert.deepEqual(sheet.pool, ["a", "c", "b"], "unbekannte Übungen fallen heraus");
  assert.deepEqual(sheet.marks, [
    { at: 0, kind: "note", text: "Erst lesen, dann rechnen." },
    { at: 0, kind: "head", text: "Teil 1: Daten" },
    { at: 2, kind: "head", text: "Teil 2: Runden" },
  ], "sortiert nach Stelle, gleiche Stelle in Listenreihenfolge");

  // Kind (Hausaufgabe): Zwischenkarten und Startstufe ja, Pool nein
  await w.req("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: sheet.id }, mode: "homework", classIds: [w.k5a], dueDate: null });
  const forKid = await w.json<Worksheet>("s", "GET", `/api/worksheets/${sheet.id}`);
  assert.equal(forKid.marks?.length, 3);
  assert.equal(forKid.startLevel, 2);
  assert.equal(forKid.pool, undefined);

  const bad: [Record<string, unknown>, RegExp][] = [
    [seriesBody({ marks: [{ at: 3, kind: "head", text: "x" }] }), /at muss/],
    [seriesBody({ marks: [{ at: 0, kind: "bild", text: "x" }] }), /kind muss/],
    [seriesBody({ marks: [{ at: 0, kind: "head", text: "" }] }), /1–120 Zeichen/],
    [seriesBody({ marks: Array.from({ length: 31 }, () => ({ at: 0, kind: "note", text: "x" })) }), /Höchstens 30/],
    [seriesBody({ startLevel: 4 }), /Startstufe/],
    [seriesBody({ pool: "a" }), /pool/],
  ];
  for (const [body, message] of bad) {
    const r = await w.req("t", "POST", "/api/worksheets", body);
    assert.equal(r.status, 400);
    assert.match(((await r.json()) as { error: string }).error, message);
  }

  // ältere Serie ohne neue Felder: unverändert
  const old = await w.json<Worksheet>("t", "POST", "/api/worksheets", seriesBody());
  assert.equal(old.marks, undefined);
  assert.equal(old.startLevel, undefined);
  assert.equal(old.pool, undefined);
});

const planBody = (extra: Record<string, unknown> = {}) => ({
  slug: "ka-runden",
  title: "Fit für die Klassenarbeit",
  published: false,
  rules: { countBy: "child", count: 6, levelBy: "child", startLevel: 2 },
  sections: [
    { title: "", items: [{ kind: "note", text: "Erst Buch S. 36 Nr. 1–3" }] },
    { title: "Daten", items: [
      { text: "1.1 Daten", blockIds: ["a", "b"], mix: true },
      { kind: "note", text: "Dann hier weiter." },
      { text: "Übung c", blockIds: ["c"], countBy: "min", count: 6, levelBy: "fixed", startLevel: 3 },
    ] },
    { title: "Leer", items: [] },
    { title: "Runden", items: [{ text: "Übung d", blockIds: ["d"], countBy: "teacher", count: 4 }] },
  ],
  ...extra,
});

test("Plan: Vorgabe, Hinweis-Zeilen, gemischter Eintrag, Abschnitt ohne Überschrift – prüfen, speichern, Kinder-Ansicht", async () => {
  const w = world();
  const res = await w.req("t", "POST", "/api/sheets", planBody());
  assert.equal(res.status, 201, await res.clone().text());
  const plan = (await res.json()) as PracticeSheet;
  assert.deepEqual(plan.rules, PLAN_DEFAULTS);
  assert.equal(plan.sections[0].title, "");
  assert.deepEqual(plan.sections[0].items[0], { kind: "note", text: "Erst Buch S. 36 Nr. 1–3", blockIds: [] });
  assert.equal(plan.sections[1].items[0].mix, true);
  assert.deepEqual(entryRules(plan, plan.sections[1].items[2]), { countBy: "min", count: 6, levelBy: "fixed", startLevel: 3 });
  assert.deepEqual(entryRules(plan, plan.sections[1].items[0]), { countBy: "child", count: 6, levelBy: "child", startLevel: 2 });
  assert.deepEqual(entryRules({}, {}), LEGACY_PLAN_RULES, "ältere Pläne: vorgegeben, Kind wählt die Stufe");

  // Kinder-Ansicht (öffentlich): leere Abschnitte fallen weg, Hinweise (auch vorneweg) bleiben
  const view = publicView(plan, catalog);
  // Stellen bleiben erhalten (Adressen e/<Abschnitt>-<Zeile> wandern nicht): der leere Abschnitt bleibt als leere Stelle
  assert.deepEqual(view.sections.map((s) => s.title), ["", "Daten", "Leer", "Runden"]);
  assert.equal(view.sections[1].items[1].kind, "note");
  const trailing = publicView({ ...plan, sections: [...plan.sections, { title: "Zum Schluss", items: [{ kind: "note", text: "Fertig!", blockIds: [] }] }] }, catalog);
  assert.equal(trailing.sections.length, 4, "nur Hinweise am Ende: weg");
  assert.deepEqual(view.rules, PLAN_DEFAULTS);

  const bad: [Record<string, unknown>, RegExp][] = [
    [planBody({ rules: { countBy: "viele", count: 6, levelBy: "child", startLevel: 2 } }), /countBy/],
    [planBody({ rules: { countBy: "min", count: 2, levelBy: "child", startLevel: 2 } }), /3–20/],
    [planBody({ rules: { countBy: "min", count: 6, levelBy: "egal", startLevel: 2 } }), /levelBy/],
    [planBody({ sections: [{ title: "A", items: [{ kind: "note", text: "nur Hinweis" }] }] }), /mindestens einen Eintrag/],
    [planBody({ sections: [{ title: "A", items: [{ text: "x", blockIds: ["a", "b", "c", "d", "a", "b", "c"] }] }] }), /1–6 Übungen/],
    [planBody({ sections: [{ title: "A", items: [{ text: "x", blockIds: ["a"], countBy: "min", count: 30 }] }] }), /Anzahl 3–20/],
    [planBody({ sections: [{ title: "A", items: [{ text: "x", blockIds: ["a"], levelBy: "kind" }] }] }), /levelBy/],
    [planBody({ sections: [{ title: "A", items: [{ kind: "bild", text: "x", blockIds: ["a"] }] }] }), /kind muss/],
  ];
  for (const [body, message] of bad) {
    const r = await w.req("t", "POST", "/api/sheets", { ...body, slug: "p-" + Math.random().toString(36).slice(2, 8) });
    assert.equal(r.status, 400, String(message));
    assert.match(((await r.json()) as { error: string }).error, message);
  }
  // gemischt: mehr als 6 Übungen erlaubt
  const many = await w.req("t", "POST", "/api/sheets", planBody({ slug: "gemischt-viele", sections: [{ title: "A", items: [{ text: "Kapitel 1", blockIds: ["a", "b", "c", "d", "a"], mix: true }] }] }));
  assert.equal(many.status, 201);
});

test("Plan als Hausaufgabe: Teile mit Kind wählt / Mindestens / fest, gemischter Teil, erledigt nach den Regeln", async () => {
  const w = world();
  const plan = await w.json<PracticeSheet>("t", "POST", "/api/sheets", planBody());
  const result = await w.json<DistributeResult>("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "homework", classIds: [w.k5a], dueDate: "2030-01-10" });
  assert.equal(result.groupIds.length, 1);

  const [group] = await w.json<StudentGroup[]>("s", "GET", "/api/groups");
  assert.equal(group.parts.length, 3, "gemischter Eintrag = EIN Teil, dazu c und d");
  const [mixed, minC, fixedD] = group.parts;
  assert.deepEqual({ blockId: mixed.blockId, mix: mixed.mix, countBy: mixed.countBy, levelBy: mixed.levelBy, level: mixed.level, entry: mixed.entry }, { blockId: "a", mix: ["a", "b"], countBy: "child", levelBy: undefined, level: 2, entry: [1, 0] });
  assert.deepEqual({ countBy: minC.countBy, count: minC.count, levelBy: minC.levelBy, level: minC.level, entry: minC.entry }, { countBy: "min", count: 6, levelBy: "fixed", level: 3, entry: [1, 2] });
  assert.deepEqual({ countBy: fixedD.countBy, count: fixedD.count }, { countBy: undefined, count: 4 });
  // Momentaufnahme wie die Kinder-Ansicht; entry zeigt in diese Gliederung
  assert.equal(group.content.sections[1].items[1].kind, "note", "Hinweise stehen in der Momentaufnahme");

  const items = (blockId: string, n: number, level: Level = 1) => Array.from({ length: n }, () => ({ level, outcome: "first", blockId }));
  // gemischte Runde mit 3 Aufgaben (Kind hat 3 gewählt) → erledigt
  const mixRes = await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a", mix: ["a", "b"], title: "1.1 Daten", level: 2, assignmentId: mixed.assignmentId, items: [...items("a", 2, 2), ...items("b", 1, 2)] });
  assert.equal(mixRes.status, 200, await mixRes.clone().text());
  // Mindestens 6: erst 3, dann nochmal 3
  await w.req("s", "POST", "/api/results", { kind: "block", blockId: "c", level: 3, assignmentId: minC.assignmentId, items: items("c", 3, 3) });
  let now = (await w.json<StudentGroup[]>("s", "GET", "/api/groups"))[0];
  assert.deepEqual(now.parts.map((p) => p.done), [true, false, false]);
  assert.equal(now.parts[1].solved, 3, "3 von mind. 6");
  await w.req("s", "POST", "/api/results", { kind: "block", blockId: "c", level: 3, assignmentId: minC.assignmentId, items: items("c", 3, 3) });
  await w.req("s", "POST", "/api/results", { kind: "block", blockId: "d", level: 1, assignmentId: fixedD.assignmentId, items: items("d", 4) });
  now = (await w.json<StudentGroup[]>("s", "GET", "/api/groups"))[0];
  assert.deepEqual(now.parts.map((p) => p.done), [true, true, true]);
  assert.equal(now.done, true);

  // Stand je Block: gemischte Runde schreibt a und b fort
  const progress = await w.json<{ blockId: string }[]>("s", "GET", "/api/progress");
  assert.deepEqual(progress.map((p) => p.blockId).sort(), ["a", "b", "c", "d"]);
  // Einzelzuweisungen tragen die Einstellungen (für die Wiedergabe)
  const mine = await w.json<StudentAssignment[]>("s", "GET", "/api/assignments");
  assert.deepEqual(mine.find((a) => a.id === mixed.assignmentId)!.mix, ["a", "b"]);
  assert.equal(mine.find((a) => a.id === minC.assignmentId)!.done, true);
  // Klassenseite der Lehrkraft: alle Teile erledigt
  const cls = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k5a}/progress`);
  assert.deepEqual(cls.groups?.[0].doneBy, [w.ids.s]);

  // gemischte Runde mit fremder Übung → 400
  const wrong = await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a", mix: ["a", "b"], level: 1, items: items("c", 1) });
  assert.equal(wrong.status, 400);
});

test("Älterer Plan ohne Vorgabe als Hausaufgabe: Teile wie bisher (Anzahl aus der Verteilung, ohne Einstellungen)", async () => {
  const w = world();
  const plan = await w.json<PracticeSheet>("t", "POST", "/api/sheets", {
    slug: "alt", title: "Alt", published: false,
    sections: [{ title: "A", items: [{ text: "a und b", blockIds: ["a", "b"] }] }],
  });
  assert.equal(plan.rules, undefined);
  await w.req("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "homework", classIds: [w.k5a], dueDate: null, count: 5 });
  const [group] = await w.json<StudentGroup[]>("s", "GET", "/api/groups");
  assert.deepEqual(group.parts.map((p) => [p.blockId, p.count, p.countBy, p.levelBy, p.mix]), [["a", 5, undefined, undefined, undefined], ["b", 5, undefined, undefined, undefined]]);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM assignments WHERE options_json IS NULL AND group_id IS NOT NULL")!.n, 0, "entry wird mitgeschrieben");
});

test("partDone: vorgegeben/Kind wählt = eine Runde, mindestens = Summe der Aufgaben", () => {
  assert.equal(partDone({ count: 6 }, 0, 0), false);
  assert.equal(partDone({ count: 6 }, 1, 3), true);
  assert.equal(partDone({ countBy: "child", count: 6 }, 1, 3), true);
  assert.equal(partDone({ countBy: "min", count: 6 }, 1, 5), false);
  assert.equal(partDone({ countBy: "min", count: 6 }, 2, 6), true);
});

test("Automatisches Speichern: PUT mit ?version= – passende Version speichert, veraltete gibt 409 statt Überschreiben", async () => {
  const w = world();
  const series = await w.json<Worksheet>("t", "POST", "/api/worksheets", seriesBody());
  const first = await w.req("t", "PUT", `/api/worksheets/${series.id}?version=${encodeURIComponent(series.updatedAt)}`, seriesBody({ title: "Neu" }));
  assert.equal(first.status, 200);
  const saved = (await first.json()) as Worksheet;
  assert.notEqual(saved.updatedAt, series.updatedAt, "neue Version");
  const stale = await w.req("t", "PUT", `/api/worksheets/${series.id}?version=${encodeURIComponent(series.updatedAt)}`, seriesBody({ title: "Alt" }));
  assert.equal(stale.status, 409);
  assert.equal((await w.json<Worksheet>("t", "GET", `/api/worksheets/${series.id}`)).title, "Neu", "nicht überschrieben");
  assert.equal((await w.req("t", "PUT", `/api/worksheets/${series.id}`, seriesBody({ title: "Ohne Version" }))).status, 200, "ohne Version wie bisher");

  const plan = await w.json<PracticeSheet>("t", "POST", "/api/sheets", planBody());
  const ok = await w.req("t", "PUT", `/api/sheets/${plan.id}?version=${encodeURIComponent(plan.updatedAt)}`, planBody({ title: "Plan neu" }));
  assert.equal(ok.status, 200, await ok.clone().text());
  assert.equal((await w.req("t", "PUT", `/api/sheets/${plan.id}?version=${encodeURIComponent(plan.updatedAt)}`, planBody({ title: "Plan alt" }))).status, 409);
});
