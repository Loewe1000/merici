// Tests: Raster – frei geübte Übungen in Kapiteln MIT verteilten Übungen (freeBlocks je Abschnitt, Zellen nur für Kinder
// mit Aufgaben im Zeitraum, Stand unverändert) – npx tsx --test server/tests/grid-free.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCatalog } from "@app/server/blocks.ts";
import { buildGrid, type Ctx } from "@app/server/lernstand.ts";
import type { LsItem } from "@schule/kern/server/lernstand-rules.ts";
import type { Level } from "@app/src/content/types.ts";

const blk = (id: string, extra: object = {}) => ({ id, title: `Übung ${id}`, description: `Beschreibung ${id}`, coverage: "new", levels: { 1: "leicht", 2: "mittel" }, ...extra });
const book = {
  grade: 12,
  chapters: [
    { number: "1", title: "Eins", sections: [
      { number: "1.1", title: "Basis", blocks: [blk("a1"), blk("f1"), blk("a2"), blk("x1", { level: "eA" })] },
      { number: "1.2", title: "Nur frei", blocks: [blk("f2")] },
    ] },
    { number: "2", title: "Zwei", sections: [{ number: "2.1", title: "Anderes", blocks: [blk("f3")] }] },
  ],
};
const catalog = buildCatalog(book, () => ({ levels: [1, 2] as Level[] }));

const items = (n: number, at: string): LsItem[] => Array.from({ length: n }, () => ({ level: 2 as Level, ok: true, first: true, at, run: 0 }));

function ctxWith(data: Record<string, Record<string, LsItem[]>>): Ctx {
  const students = ["k1", "k2", "k3"].map((id) => ({ id, name: `Kind ${id}`, hasLoggedIn: true, createdAt: "2026-08-01T00:00:00.000Z" }));
  return {
    db: undefined as never, catalog, now: new Date("2026-10-20T12:00:00.000Z"), today: "2026-10-20", classId: "c", className: "12a", grade: 12, niveau: "gA",
    students,
    data: new Map(students.map((s) => [s.id, { items: new Map(Object.entries(data[s.id] ?? {})), rounds: [] }])),
    mastered: new Map(), masteredAt: new Map(), distributed: ["a1", "a2"], homeworkByBlock: {}, units: [],
  };
}

test("Raster: frei geübte Übungen im Kapitel mit verteilten Übungen – an ihrer Stelle, nur Kinder mit Einträgen, Stand unverändert", () => {
  const range = { from: "2026-09-01", to: "2026-10-20", preset: "frei" as const };
  const ctx = ctxWith({
    k1: { a1: items(10, "2026-10-01T10:00:00.000Z"), f1: items(10, "2026-10-02T10:00:00.000Z"), f2: items(3, "2026-10-03T10:00:00.000Z"), x1: items(5, "2026-10-03T10:00:00.000Z"), f3: items(4, "2026-10-04T10:00:00.000Z") },
    k2: { f1: items(4, "2026-08-01T10:00:00.000Z") },  // außerhalb des Zeitraums
  });
  const before = buildGrid({ ...ctx, data: new Map([...ctx.data].map(([id, d]) => [id, { ...d, items: new Map([...d.items].filter(([b]) => b === "a1" || b === "a2")) }])) }, range, "12-1");
  const grid = buildGrid(ctx, range, "12-1");
  assert.equal(grid.chapter?.key, "12-1");
  const [s1, s2] = grid.sections;
  assert.deepEqual(s1.blocks.map((b) => b.id), ["a1", "a2"], "verteilte bleiben in blocks");
  assert.deepEqual(s1.freeBlocks?.map((b) => [b.id, b.after]), [["f1", "a1"]], "f1 hinter a1; x1 (eA) im gA-Kurs ausgeblendet");
  assert.equal(s2.blocks.length, 0, "Abschnitt nur mit frei Geübtem");
  assert.deepEqual(s2.freeBlocks?.map((b) => [b.id, b.after]), [["f2", null]]);
  assert.equal(grid.sections.flatMap((s) => s.freeBlocks ?? []).some((b) => b.id === "f3"), false, "anderes Kapitel nicht");
  const k1 = grid.students.find((s) => s.id === "k1")!;
  const k2 = grid.students.find((s) => s.id === "k2")!;
  assert.equal(k1.cells.f1.tasks, 10);
  assert.equal(k2.cells.f1, undefined, "keine Zelle ohne Aufgaben im Zeitraum");
  assert.equal(grid.students.find((s) => s.id === "k3")!.cells.f2, undefined);
  assert.deepEqual(s1.freeBlocks?.[0].kids, { sicher: 1, weg: 0, hilfe: 0, offen: 0 }, "zählt nur Kinder mit Einträgen");
  // Stand der Kinder und Zähler der verteilten Übungen ändern sich durch frei Geübtes nicht
  assert.deepEqual(grid.students.map((s) => s.status), before.students.map((s) => s.status));
  assert.deepEqual(s1.blocks.map((b) => b.kids), before.sections[0].blocks.map((b) => b.kids));
  assert.equal(before.sections.length, 1, "ohne frei Geübtes keine leeren Abschnitte");
  assert.equal(before.sections[0].freeBlocks, undefined);
});
