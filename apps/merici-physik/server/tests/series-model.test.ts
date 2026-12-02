// Test: Serien-Editor – Zwischenkarte (Überschrift + Text) ↔ marks head/note, Rundreise – npx tsx --test server/tests/series-model.test.ts

import "./support/test-catalog.ts"; // Prüfkatalog zuerst (der echte Katalog ist leer)
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Typen bewusst lose: ein Typimport würde die UI-Dateien in die Server-Typprüfung ziehen.
type MarkRow = { key: string; kind: "mark"; head: string; text: string };
type SeriesDraft = any; // eslint-disable-line @typescript-eslint/no-explicit-any

// seriesModel zieht über ui.tsx CSS-Dateien mit – im Test als leere Module laden
registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".css")) return { format: "module", source: "export default {};", shortCircuit: true };
    // Bilder (Vite liefert eine URL): im Test die Datei-URL als Text
    if (/\.(webp|png|jpe?g|gif|svg|avif)$/.test(url)) return { format: "module", source: `export default ${JSON.stringify(url)};`, shortCircuit: true };
    return nextLoad(url, context);
  },
});
const modelPath = "@schule/kern/src/ui/editor/seriesModel.ts"; // Variable: hält die UI-Dateien aus der Server-Typprüfung heraus
const { addTasks, emptySeries, fromWorksheet, toWorksheet } = await import(modelPath);
const { blockDefs } = await import("../../src/content/index.ts");

const firstIds = () => [...blockDefs].slice(0, 3).map((def) => def.id);

function draftWith(): SeriesDraft {
  const ids = firstIds();
  let draft = addTasks(emptySeries(), ids).draft;
  draft = { ...draft, title: "Test", intro: "  Lies genau.  " };
  return draft;
}
const mark = (head: string, text: string): MarkRow => ({ key: "m" + head + text, kind: "mark", head, text });
const asSheet = (draft: SeriesDraft) => ({ ...toWorksheet(draft), slug: null, published: false });

test("Zwischenkarte mit Überschrift und Text wird zu head + note mit gleichem at", () => {
  const draft = draftWith();
  draft.rows.splice(1, 0, mark("Teil 2", "Lies zweimal."));
  const sheet = toWorksheet(draft);
  assert.deepEqual(sheet.marks, [{ at: 1, kind: "head", text: "Teil 2" }, { at: 1, kind: "note", text: "Lies zweimal." }]);
  assert.equal(sheet.intro, "Lies genau.");
});

test("nur Überschrift, nur Text, leer und am Ende", () => {
  const draft = draftWith();
  draft.rows.splice(1, 0, mark("Nur Kopf", ""), mark("", "Nur Text"), mark("", "  "));
  draft.rows.push(mark("Ende", "sieht keiner"));
  const sheet = toWorksheet(draft);
  assert.deepEqual(sheet.marks, [{ at: 1, kind: "head", text: "Nur Kopf" }, { at: 1, kind: "note", text: "Nur Text" }]);
});

test("Rundreise: head + note werden eine Zeile; überzählige bleiben eigene Karten", () => {
  const draft = draftWith();
  const sheet = asSheet({ ...draft, rows: [draft.rows[0], mark("A", "x"), draft.rows[1], mark("B", ""), mark("", "n1"), mark("", "n2"), draft.rows[2]] });
  const back = fromWorksheet({ ...sheet, startLevel: 2 });
  const marks = back.rows.filter((row: MarkRow): row is MarkRow => row.kind === "mark");
  assert.deepEqual(marks.map((row: MarkRow) => [row.head, row.text]), [["A", "x"], ["B", "n1"], ["", "n2"]]);
  assert.deepEqual(toWorksheet(back).marks, [
    { at: 1, kind: "head", text: "A" }, { at: 1, kind: "note", text: "x" },
    { at: 2, kind: "head", text: "B" }, { at: 2, kind: "note", text: "n1" }, { at: 2, kind: "note", text: "n2" },
  ]);
});

test("alte Serie: note vor head an derselben Stelle wird trotzdem zusammengeführt", () => {
  const draft = draftWith();
  const sheet = { ...asSheet(draft), marks: [{ at: 0, kind: "note" as const, text: "Text" }, { at: 0, kind: "head" as const, text: "Kopf" }], startLevel: 2 as const };
  const back = fromWorksheet(sheet);
  assert.deepEqual(back.rows.filter((row: MarkRow): row is MarkRow => row.kind === "mark").map((row: MarkRow) => [row.head, row.text]), [["Kopf", "Text"]]);
});
