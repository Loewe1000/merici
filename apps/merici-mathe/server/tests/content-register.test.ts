// Erweiterungsschnittstelle des Katalogs (addBook, registerBuiltinDef, EMPTY_BOOK) – npx tsx --test server/tests/content-register.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { addBook, EMPTY_BOOK, getBlockDef, taskFromSeed, isReady, locateBlock, registerBuiltinDef } from "../../src/content/index.ts";
import { buildCatalog } from "../blocks.ts";
import { TEST_BLOCKS, TEST_BOOK_ID, TEST_CHAPTER_ID, TEST_SECTION_ID } from "./support/test-catalog.ts";

test("EMPTY_BOOK ist ein leeres Buch, ein leerer Katalog ergibt einen leeren Blockkatalog", () => {
  assert.deepEqual(EMPTY_BOOK.chapters, []);
  assert.equal(buildCatalog([], getBlockDef).size, 0);
  assert.equal(buildCatalog(EMPTY_BOOK, getBlockDef).size, 0);
});

test("Prüfbuch ist eingehängt: auffindbar, bereit, erzeugt Aufgaben", () => {
  for (const id of TEST_BLOCKS) {
    assert.ok(isReady(id));
    const where = locateBlock(id);
    assert.equal(where?.book.id, TEST_BOOK_ID);
    assert.equal(where?.chapter.id, TEST_CHAPTER_ID);
    assert.equal(where?.section.id, TEST_SECTION_ID);
    const a = taskFromSeed(getBlockDef(id)!, 2, 7);
    const b = taskFromSeed(getBlockDef(id)!, 2, 7);
    assert.ok(a);
    assert.equal(a?.key, b?.key);
  }
  assert.equal(buildCatalog(addedBooks(), getBlockDef).size, TEST_BLOCKS.length);
});

test("doppelte Übungs- und Block-IDs werden abgewiesen", () => {
  assert.throws(() => registerBuiltinDef({ id: TEST_BLOCKS[0], levels: [1], generate: () => ({ steps: [] }) }), /doppelt/);
  assert.throws(() => addBook({ id: "zweit", title: "Zweit", chapters: [{ id: "k", number: "1", title: "K", sections: [{ id: "s", number: "1.1", title: "S", blocks: [{ id: TEST_BLOCKS[0], title: "x", description: "", coverage: "extra", typeHint: "", digital: "", levels: { 1: "a" } }] }] }] }), /doppelt/);
});

function addedBooks() {
  const where = locateBlock(TEST_BLOCKS[0]);
  return where ? [where.book] : [];
}
