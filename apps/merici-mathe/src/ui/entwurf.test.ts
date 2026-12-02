// Tests: Entwürfe im Browser – die Weichen isReady/isViewable (Kinder und Zuweisen: Entwürfe nie; Berechtigte dürfen ansehen und
// testen), Kapitel in Listen, Veröffentlichen ohne Neuladen. Die Marken stehen nur hier, im Speicher des Testlaufs.
// npx tsx --import ../../packages/luecken/src/logic/css-stub.mjs --test src/ui/entwurf.test.ts
import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { books, chapterForDrafts, chapterIsDraft, chapterShown, draftsVisible, getBlockDef, isDraftBlockId, isReady, isViewable, setDraftViewer, setPublishedList } from "../content/index.ts";
import { bookWithoutDrafts, entwurfVersion } from "@schule/kern/src/content/entwurf.ts";
import {
  canSeeDraftsOf, isDraftBlock, isDraftChapter, isReadyWith, isViewableWith, NO_PUBLISHED, pruefstandText, publishedSetOf, showsDrafts,
} from "@schule/kern/src/shared/entwurf.ts";

const chapter = books[0].chapters[0];
const other = books[0].chapters[1];
const inChapter = chapter.sections.flatMap((s) => s.blocks).find((b) => getBlockDef(b.id))!;
const single = other.sections.flatMap((s) => s.blocks).filter((b) => getBlockDef(b.id))[0]!;
const normal = other.sections.flatMap((s) => s.blocks).filter((b) => getBlockDef(b.id))[1]!;
chapter.entwurf = true;
single.entwurf = true;
after(() => { delete chapter.entwurf; delete single.entwurf; });

const teacher = { role: "teacher", rights: ["review"] };
const admin = { role: "teacher", isAdmin: true };
beforeEach(() => { setPublishedList(null); setDraftViewer(null); });

test("reine Weichen: übbar nie bei Entwurf, ansehen nur mit Recht, Listen nur für Berechtigte in der Lehrkraft-Ansicht", () => {
  assert.equal(isReadyWith(true, false), true);
  assert.equal(isReadyWith(true, true), false);
  assert.equal(isReadyWith(false, false), false);
  assert.equal(isViewableWith(true, true, false), false);
  assert.equal(isViewableWith(true, true, true), true);
  assert.equal(isViewableWith(false, true, true), false, "ohne Generator nie");
  assert.equal(showsDrafts(true, true), true);
  assert.equal(showsDrafts(true, false), false, "Kindersicht der Lehrkraft sieht aus wie bei einem Kind");
  assert.equal(showsDrafts(false, true), false);
});

test("wer Entwürfe sehen darf: Admin und Lehrkraft mit Recht review, sonst niemand", () => {
  assert.equal(canSeeDraftsOf(admin), true);
  assert.equal(canSeeDraftsOf(teacher), true);
  assert.equal(canSeeDraftsOf({ role: "teacher", rights: ["author"] }), false);
  assert.equal(canSeeDraftsOf({ role: "teacher" }), false);
  assert.equal(canSeeDraftsOf({ role: "student", rights: ["review"] }), false);
  assert.equal(canSeeDraftsOf(null), false);
});

test("Regel wirksam Entwurf: Kapitel zieht Übungen mit, Veröffentlichen hebt es auf, ohne Marke nichts", () => {
  const ch = { id: "k", entwurf: true };
  assert.equal(isDraftChapter(ch, NO_PUBLISHED), true);
  assert.equal(isDraftBlock(ch, { id: "b" }, NO_PUBLISHED), true, "Übung im Entwurfs-Kapitel");
  const pubCh = publishedSetOf({ chapters: ["k"] });
  assert.equal(isDraftChapter(ch, pubCh), false);
  assert.equal(isDraftBlock(ch, { id: "b" }, pubCh), false);
  assert.equal(isDraftBlock(ch, { id: "b", entwurf: true }, pubCh), true, "eigene Marke bleibt, bis die Übung veröffentlicht ist");
  assert.equal(isDraftBlock(ch, { id: "b", entwurf: true }, publishedSetOf({ chapters: ["k"], blocks: ["b"] })), false);
  assert.equal(isDraftBlock({ id: "x" }, { id: "b" }, NO_PUBLISHED), false, "ohne Marke unverändert");
});

test("Prüfstand-Text", () => {
  assert.equal(pruefstandText({ total: 9, geprueft: 7, problem: 1, geaendert: 0 }), "7 von 9 Stufen geprüft, 1 Problem");
  assert.equal(pruefstandText({ total: 1, geprueft: 0, problem: 0, geaendert: 0 }), "0 von 1 Stufe geprüft");
  assert.equal(pruefstandText({ total: 6, geprueft: 2, problem: 2, geaendert: 1 }), "2 von 6 Stufen geprüft, 2 Probleme, 1 geändert");
  assert.equal(pruefstandText({ total: 0, geprueft: 0, problem: 0, geaendert: 0 }), "noch keine Aufgaben");
});

test("isReady/isViewable der App: Entwurf ist ohne Liste zu (fail-closed), Berechtigte dürfen testen, nie zuweisen", () => {
  assert.equal(isDraftBlockId(inChapter.id), true);
  assert.equal(isReady(inChapter.id), false);
  assert.equal(isViewable(inChapter.id), false, "ohne Recht");
  assert.equal(isReady(normal.id), true);
  assert.equal(isViewable(normal.id), true);
  setDraftViewer(teacher);
  assert.equal(draftsVisible(), true);
  assert.equal(isViewable(inChapter.id), true, "Prüfende dürfen testen");
  assert.equal(isViewable(single.id), true);
  assert.equal(isReady(inChapter.id), false, "übbar/zuweisbar bleibt für Entwürfe zu");
  assert.equal(isReady(single.id), false);
  setDraftViewer({ role: "student" });
  assert.equal(isViewable(inChapter.id), false, "Kinder nie");
  setDraftViewer(admin);
  assert.equal(isViewable(single.id), true);
});

test("Veröffentlichen ohne Neuladen: Liste kommt, Kapitel und Übungen erscheinen; Zurückziehen macht sie wieder zu", () => {
  const v0 = entwurfVersion();
  setPublishedList({ chapters: [chapter.id], blocks: [] });
  assert.ok(entwurfVersion() > v0, "Seiten werden benachrichtigt");
  assert.equal(chapterIsDraft(chapter), false);
  assert.equal(isReady(inChapter.id), true);
  assert.equal(isReady(single.id), false, "die einzelne Entwurfs-Übung braucht ihre eigene Veröffentlichung");
  const v1 = entwurfVersion();
  setPublishedList({ chapters: [chapter.id], blocks: [] });
  assert.equal(entwurfVersion(), v1, "gleicher Stand: nichts neu zeichnen");
  setPublishedList({ chapters: [chapter.id], blocks: [single.id] });
  assert.equal(isReady(single.id), true);
  setPublishedList(null);
  assert.equal(isReady(inChapter.id), false, "ohne Liste wieder verborgen");
});

test("Kapitel in Listen: Entwurf für Kinder, Kindersicht und Lehrkräfte ohne Recht ganz weg, für Berechtigte da", () => {
  assert.equal(chapterShown(chapter, false), false, "Kind");
  assert.equal(chapterShown(chapter, true), false, "Lehrkraft ohne Recht");
  assert.equal(chapterShown(other, false), true, "Kapitel mit nur einer Entwurfs-Übung bleibt");
  assert.equal(chapterForDrafts(chapter, false), undefined);
  const kid = chapterForDrafts(other, false)!;
  assert.ok(!kid.sections.some((s) => s.blocks.some((b) => b.id === single.id)), "Entwurfs-Übung fehlt in der Kapitel-Kopie");
  assert.ok(kid.sections.some((s) => s.blocks.some((b) => b.id === normal.id)));
  assert.equal(chapterForDrafts(other, true)!.sections.some((s) => s.blocks.some((b) => b.id === single.id)), false, "Lehrkraft ohne Recht");
  setDraftViewer(teacher);
  assert.equal(chapterShown(chapter, true), true, "Berechtigte sehen das Kapitel");
  assert.equal(chapterShown(chapter, false), false, "aber nicht in der Kindersicht");
  assert.equal(chapterForDrafts(chapter, true), chapter);
  assert.ok(chapterForDrafts(other, true)!.sections.some((s) => s.blocks.some((b) => b.id === single.id)));
  assert.equal(chapterForDrafts(chapter, false), undefined);
});

test("Zuweisen-Ansichten: bookWithoutDrafts blendet Entwürfe auch für Berechtigte aus und folgt dem Stand", () => {
  setDraftViewer(teacher);
  const book = { chapters: [chapter, other] };
  const shown = bookWithoutDrafts(book);
  assert.ok(!shown.chapters.some((c) => c.id === chapter.id), "Entwurfs-Kapitel weg");
  assert.ok(!shown.chapters.some((c) => c.sections.some((s) => s.blocks.some((b) => b.id === single.id))), "Entwurfs-Übung weg");
  assert.equal(bookWithoutDrafts(book), shown, "gleicher Stand: gleicher Verweis");
  setPublishedList({ chapters: [chapter.id], blocks: [single.id] });
  const after = bookWithoutDrafts(book);
  assert.notEqual(after, shown, "neuer Stand: neu berechnet");
  // Vergleich über die ID: Das Kapitel kann weitere (echte) Entwurfs-Übungen enthalten und kommt dann als gefilterte Kopie zurück
  assert.ok(after.chapters.some((c) => c.id === chapter.id) && after.chapters.length === 2, "Veröffentlichtes erscheint sofort");
  setPublishedList(null);
});
