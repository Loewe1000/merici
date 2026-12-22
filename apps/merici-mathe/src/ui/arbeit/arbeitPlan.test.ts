import { test } from "node:test";
import assert from "node:assert/strict";
import type { MyMistake, MyTopics } from "@schule/kern/src/shared/my-rounds";
import { agoWords, prepNotes, prepTopics, sameSource, type TopicInput } from "./arbeitPlan";

const now = new Date("2026-12-22T12:00:00");
const ago = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
const topic = (key: string, ...ids: string[]): TopicInput => ({ key, title: key, blocks: ids.map((id) => ({ id, title: "Übung " + id, levels: [1, 2, 3] })) });
const mistake = (blockId: string, hits: number, extra: Partial<MyMistake> = {}): MyMistake => ({
  blockId, code: "x", tag: "Fehler", rule: "Regel " + blockId, title: blockId, level: 2, state: "dran",
  recent: Array.from({ length: hits }, () => ({ at: ago(3), hit: true })), clean: 0, last: ago(3), practice: true, ...extra,
});

test("Themen: Lücken zuerst, dann Angefangenes, noch nicht Geübtes, zuletzt was sitzt", () => {
  const own: MyTopics = {
    blocks: {
      a: { status: "sicher", last: ago(20), level: 3 }, b: { status: "sicher", last: ago(1), level: 2 },
      c: { status: "weg", last: ago(2), level: 2 }, e: { status: "hilfe", last: ago(2), level: 1 }, f: { status: "sicher", last: ago(1), level: 1 },
    },
    mistakes: [mistake("b", 2), mistake("c", 1)],
  };
  const topics = prepTopics([topic("A", "a"), topic("B", "b"), topic("C", "c"), topic("D", "d"), topic("E", "e"), topic("F", "f", "g", "h")], own, now);
  assert.deepEqual(topics.map((t) => [t.key, t.state]), [["B", "luecke"], ["E", "luecke"], ["C", "angefangen"], ["F", "angefangen"], ["D", "offen"], ["A", "sitzt"]]);
  assert.deepEqual(topics[0].next, { blockId: "b", title: "Übung b", level: 2 }, "Stufe des Fehlers");
  assert.equal(topics.find((t) => t.key === "C")!.mistake?.tag, "Fehler", "einmaliger Fehler wird genannt, macht aber keine Lücke");
  assert.equal(topics.find((t) => t.key === "F")!.next.blockId, "g", "nächste noch nicht geübte Übung");
  assert.equal(topics.find((t) => t.key === "A")!.refresh, true);
  assert.equal(topics.find((t) => t.key === "D")!.next.level, 1);
});

test("Merkzettel: nur Regeln der gewählten Themen, jede einmal", () => {
  const own: MyTopics = { blocks: {}, mistakes: [mistake("a", 2), mistake("a", 1, { code: "y" }), mistake("b", 2), mistake("c", 2, { rule: null })] };
  assert.deepEqual(prepNotes([topic("A", "a"), topic("C", "c")], own).map((n) => n.rule), ["Regel a"]);
});

test("Zeitangaben und gleiche Themen", () => {
  assert.deepEqual([0, 1, 5, 14, 24].map((d) => agoWords(ago(d), now)), ["heute", "gestern", "vor 5 Tagen", "vor 2 Wochen", "vor 3 Wochen"]);
  assert.ok(sameSource({ kind: "sections", sectionIds: ["1", "2"] }, { kind: "sections", sectionIds: ["2", "1"] }));
  assert.ok(!sameSource({ kind: "sections", sectionIds: ["1"] }, { kind: "plan", sheetId: "1" }));
});
