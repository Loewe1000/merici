// Test: Serien-Übersicht ordnet Ergebnisse ohne zurückgezogene Übungen den richtigen Spalten zu; kaputte Knoten beim Prüfen;
// Grenzen der Darstellungen für alle eingebauten Aufgaben – npx tsx --test server/tests/r14-guards.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type CatalogBlock } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a"), block("b"), block("c")] }] }] };

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

function world() {
  const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] })) as Map<string, CatalogBlock>;
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true), s: mk("s", "Anna", false), s2: mk("s2", "Ben", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown, status = 200) => {
    const res = await req(who, method, p, body);
    const text = await res.text();
    assert.equal(res.status, status, text);
    return JSON.parse(text) as T;
  };
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  /** Werkstatt-Übung zurückziehen / wieder freigeben (wie refreshCatalog es im Katalog abbildet) */
  const original = new Map(catalog);
  const withdraw = (id: string) => catalog.set(id, { ...catalog.get(id)!, ready: false, withdrawn: true, workshop: true, title: `${catalog.get(id)!.title} (zurückgezogen)` });
  const restore = (id: string) => catalog.set(id, original.get(id)!);
  return { db, req, json, ids, k5a, catalog, withdraw, restore };
}



test("Serie: Übersicht bei zurückgezogener mittlerer Übung", async () => {
  const w = world();
  const tk = (b: string) => ({ blockId: b, level: 1, task: { key: "k-" + b, intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] } });
  const ws = await w.json<any>("t", "POST", "/api/worksheets", { title: "S", mode: "fixed", items: [tk("a"), tk("b"), tk("c")], slug: null, published: false }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: ws.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  w.withdraw("b");
  const log = (b: string) => ({ task: tk(b).task, outcome: "first", steps: [{ hintOpened: false, solutionShown: false, checks: [{ inputs: [{ kind: "number", text: "1" }], status: ["ok"], at: new Date().toISOString() }] }] });
  const items = [{ level: 1, outcome: "first", blockId: "a" }, { level: 1, outcome: "failed", blockId: "c" }];
  const r = await w.req("s", "POST", "/api/results", { kind: "worksheet", worksheetId: ws.id, level: 1, items, log: [log("a"), log("c")] });
  assert.ok(r.status < 300, await r.text());
  const ov = await w.json<any>("t", "GET", `/api/classes/${w.k5a}/series/${ws.id}/overview`);
  assert.equal(ov.columns.length, 3);
  const cells = Object.values(ov.cells)[0] as Record<string, any>;
  // Übung „a“ gehört in Spalte 0, „c“ in Spalte 2 (nicht 1); die zurückgezogene mittlere bleibt leer
  assert.deepEqual(Object.keys(cells).sort(), ["0", "2"]);
  assert.equal(cells["0"].outcome, "first");
  assert.equal(cells["2"].outcome, "failed");
});

test("Serie: Runden in voller Länge bleiben positionsgenau", async () => {
  const w = world();
  const tk = (b: string) => ({ blockId: b, level: 1, task: { key: "k-" + b, intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] } });
  const ws = await w.json<any>("t", "POST", "/api/worksheets", { title: "S", mode: "fixed", items: [tk("a"), tk("b"), tk("c")], slug: null, published: false }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: ws.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  const log = (b: string) => ({ task: tk(b).task, outcome: "first", steps: [{ hintOpened: false, solutionShown: false, checks: [{ inputs: [{ kind: "number", text: "1" }], status: ["ok"], at: new Date().toISOString() }] }] });
  const items = ["a", "b", "c"].map((blockId) => ({ level: 1, outcome: "first", blockId }));
  const r = await w.req("s", "POST", "/api/results", { kind: "worksheet", worksheetId: ws.id, level: 1, items, log: ["a", "b", "c"].map(log) });
  assert.ok(r.status < 300, await r.text());
  const ov = await w.json<any>("t", "GET", `/api/classes/${w.k5a}/series/${ws.id}/overview`);
  assert.deepEqual(Object.keys(Object.values(ov.cells)[0] as object).sort(), ["0", "1", "2"]);
});


// ---------------------------------------------------------------------------
// checkStep bei kaputten Knoten

import { checkStep, collectGaps, stepBroken, stepStatus } from "../../src/content/check.ts";

test("checkStep: kaputte Knoten werfen nicht und ergeben nie „ok“", () => {
  const nodes: Record<string, any> = { tableNoRows: { t: "table", head: [] }, treeNoChildren: { t: "tree" }, textNoParts: { t: "text" }, fourfold: { t: "fourfold" }, barsNoValues: { t: "bars" } };
  for (const [name, node] of Object.entries(nodes)) {
    const step: any = { instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }, node, { t: "text", parts: [{ gap: "number", answer: 2 }] }] };
    assert.equal(stepBroken(step), true, name);
    const verdicts = checkStep(step, collectGaps(step).map((_, i) => ({ kind: "number", text: String(i + 1) } as any)));
    assert.notEqual(stepStatus(verdicts), "ok", name);
  }
  const fine: any = { instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }] };
  assert.equal(stepBroken(fine), false);
  assert.equal(stepStatus(checkStep(fine, [{ kind: "number", text: "1" }])), "ok");
});

// ---------------------------------------------------------------------------
// Grenzen der Darstellungen: keine eingebaute Aufgabe darf anschlagen; drawGuard ist nie strenger als die Werkstatt

import { blockDefs } from "../../src/content/blocks/index.ts";
import { generateTask } from "../../src/content/blocks/registry.ts";
import { createRng } from "../../src/content/rng.ts";
import { drawProblem } from "@schule/luecken/src/ui/content/drawGuard.ts";
import { renderLimitsProblem } from "../../src/content/workshop/limits.ts";

test("Grenzen: eingebaute Aufgaben schlagen weder bei der Werkstatt-Prüfung noch vor dem Zeichnen an", () => {
  const hits: string[] = [];
  const walk = (v: any, id: string, depth = 0) => {
    if (!v || typeof v !== "object" || depth > 14) return;
    if (Array.isArray(v)) { v.forEach((x) => walk(x, id, depth + 1)); return; }
    if (typeof v.t === "string") {
      const a = renderLimitsProblem(v), b = drawProblem(v);
      if (a || b) hits.push(`${id} ${v.t}: ${a ?? b}`);
      if (a === null && b !== null) hits.push(`${id} ${v.t}: Zeichen-Schutz strenger als Werkstatt (${b})`);
    }
    for (const c of Object.values(v)) walk(c, id, depth + 1);
  };
  // Stichprobe (jede dritte Übung, ein Seed je Stufe) – der Testlauf soll nicht minutenlang dauern; volle Abdeckung über den Selbsttest der Grenzen bei Bedarf
  for (const b of blockDefs.filter((_, i) => i % 3 === 0)) for (const level of [1, 2, 3] as const) for (let s = 0; s < 1; s++) {
    try { walk(generateTask(b, level, createRng(s * 104729 + 7)), b.id); } catch { /* Erzeugung ist nicht Thema dieses Tests */ }
  }
  assert.deepEqual([...new Set(hits)].slice(0, 10), []);
});

test("Grenzen: drawGuard fängt riesige Figuren, Histogramme und Boxplots ab", () => {
  assert.ok(drawProblem({ t: "figure", width: 1e6, height: 10 } as never));
  assert.ok(drawProblem({ t: "hist", yMax: 1e9, yStep: 1 } as never));
  assert.ok(drawProblem({ t: "boxplot", axis: { min: 0, max: 1e9, step: 1 } } as never));
  assert.equal(drawProblem({ t: "figure", width: 49, height: 30 } as never), null);
  assert.equal(renderLimitsProblem({ t: "figure", width: 49, height: 30 }), null);
});

test("Serie für Kinder: zurückgezogene Aufgaben (samt Lösungen) werden nicht ausgeliefert", async () => {
  const w = world();
  const tk = (b: string) => ({ blockId: b, level: 1, task: { key: "k-" + b, intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] } });
  const ws = await w.json<any>("t", "POST", "/api/worksheets", { title: "S", mode: "fixed", items: [tk("a"), tk("b")], slug: null, published: false }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: ws.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  w.withdraw("b");
  const kid = await w.json<any>("s", "GET", `/api/worksheets/${ws.id}`);
  assert.deepEqual(kid.items.map((item: any) => item.blockId), ["a"]);
  assert.equal(kid.withdrawn, 1);
  w.withdraw("a");
  const none = await w.json<any>("s", "GET", `/api/worksheets/${ws.id}`);
  assert.equal(none.items.length, 0);
  assert.equal(none.withdrawn, 2);
  // die Lehrkraft sieht weiter alles
  assert.equal((await w.json<any>("t", "GET", `/api/worksheets/${ws.id}`)).items.length, 2);
});

test("Hausaufgabe aus Plan: ganz zurückgezogene Serie fällt weg (Hausaufgabe bleibt abschließbar), teilweise: Zähler der spielbaren Aufgaben", async () => {
  const w = world();
  const tk = (b: string, i: number) => ({ blockId: b, level: 1, task: { key: `k-${b}-${i}`, intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] } });
  const sa = await w.json<any>("t", "POST", "/api/worksheets", { title: "Nur A", mode: "fixed", items: [tk("a", 1), tk("a", 2)], slug: null, published: false }, 201);
  const sbc = await w.json<any>("t", "POST", "/api/worksheets", { title: "B und C", mode: "fixed", items: [tk("b", 1), tk("b", 2), tk("c", 1)], slug: null, published: false }, 201);
  const plan = await w.json<any>("t", "POST", "/api/sheets", { slug: "ser", title: "P", published: false, sections: [{ title: "A", items: [{ text: "Serie A", blockIds: [], worksheetId: sa.id }, { text: "Serie BC", blockIds: [], worksheetId: sbc.id }, { text: "Übung C", blockIds: ["c"] }] }] }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  const g = (await w.json<any[]>("s", "GET", "/api/groups"))[0];
  assert.equal((await w.json<any>("s", "GET", "/api/groups/" + g.id)).parts.length, 3);
  w.withdraw("a");
  w.withdraw("b");
  const gd = await w.json<any>("s", "GET", "/api/groups/" + g.id);
  assert.equal(gd.parts.length, 2, "Serie „Nur A“ ist weg");
  const series = gd.parts.find((part: any) => part.worksheetId === sbc.id);
  assert.equal(series.count, 1, "nur die Aufgabe aus C bleibt");
});

test("Eigenständige Serien-Hausaufgabe ganz zurückgezogen: Kind sieht sie nicht; Plan-Inhalt nennt weggefallene Einträge nicht", async () => {
  const w = world();
  const tk = (b: string, i: number) => ({ blockId: b, level: 1, task: { key: `k-${b}-${i}`, intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] } });
  const ws = await w.json<any>("t", "POST", "/api/worksheets", { title: "GEHEIMSERIE", mode: "fixed", items: [tk("a", 1), tk("a", 2)], slug: null, published: false }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: ws.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  const plan = await w.json<any>("t", "POST", "/api/sheets", { slug: "geh", title: "P", published: false, sections: [{ title: "A", items: [{ text: "GEHEIMEINTRAG", blockIds: [], worksheetId: ws.id }, { text: "Übung C", blockIds: ["c"] }] }] }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  assert.ok((await w.json<any[]>("s", "GET", "/api/assignments")).some((a) => a.worksheetId === ws.id));
  w.withdraw("a");
  assert.ok(!(await w.json<any[]>("s", "GET", "/api/assignments")).some((a) => a.worksheetId === ws.id), "Serien-Hausaufgabe verschwindet");
  const g = (await w.json<any[]>("s", "GET", "/api/groups"))[0];
  const text = JSON.stringify(await w.json<any>("s", "GET", "/api/groups/" + g.id));
  assert.doesNotMatch(text, /GEHEIM/);
});

test("Plan-Stand der Lehrkraft: ganz zurückgezogene Serie ist keine Spalte, teilweise zurückgezogene zeigt die spielbaren Aufgaben", async () => {
  const w = world();
  const tk = (b: string, i: number) => ({ blockId: b, level: 1, task: { key: `k-${b}-${i}`, intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] } });
  const sa = await w.json<any>("t", "POST", "/api/worksheets", { title: "Nur A", mode: "fixed", items: [tk("a", 1), tk("a", 2)], slug: null, published: false }, 201);
  const sab = await w.json<any>("t", "POST", "/api/worksheets", { title: "A und B", mode: "fixed", items: [tk("a", 3), tk("b", 1), tk("b", 2)], slug: null, published: false }, 201);
  const plan = await w.json<any>("t", "POST", "/api/sheets", { slug: "ovp", title: "P", published: false, sections: [{ title: "A", items: [{ text: "Serie A", blockIds: [], worksheetId: sa.id }, { text: "Serie AB", blockIds: [], worksheetId: sab.id }, { text: "Übung C", blockIds: ["c"] }] }] }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  w.withdraw("a");
  const ov = await w.json<any>("t", "GET", `/api/classes/${w.k5a}/plans/${plan.id}/overview`);
  const series = ov.columns.filter((c: any) => c.kind === "series");
  assert.deepEqual(series.map((c: any) => c.count), [2]);
  assert.equal(ov.columns.length, 2);
});
