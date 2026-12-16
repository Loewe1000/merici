// Zeichen „zählt für die Challenge“ an Serien und gemischten Einträgen: wie viele Aufgaben zählen?
import assert from "node:assert/strict";
import { test } from "node:test";
import type { BlockCount, KidBlockCount } from "../../src/shared/challenge-types.ts";
import { markCounts, partText } from "../../src/ui/challenge/markCount.ts";

const duel = (blocks: Record<string, BlockCount>, more: Partial<KidBlockCount> = {}): KidBlockCount => ({
  kind: "duel", id: "d", title: "Wer übt mehr?", unit: "points", rule: { fromHour: 7, toHour: 20, startsOn: "2026-12-10", endsOn: "2026-12-16" },
  dayCapReached: false, blocks, gainedToday: 0, team: { name: "5a", color: 0 }, ...more,
});
const noon = { day: "2026-12-15", hour: 12 };
const a = [duel({ a: "zaehlt" })], b = [duel({ b: "thema" })];

test("alles zählt: kein Hinweis, auch bei derselben Übung mehrfach", () => {
  const [m] = markCounts(noon, [a, a, a], ["a", "a", "a"]);
  assert.deepEqual([m!.counting, m!.total, partText(m!)], [3, 3, null]);
});

test("ein Teil zählt: Aufgaben, nicht Übungen", () => {
  assert.equal(partText(markCounts(noon, [a, a, b], ["a", "a", "b"])[0]!), "2 von 3 zählen");
  assert.equal(partText(markCounts(noon, [a, b], ["a", "b"])[0]!), "1 von 2 zählt");
  assert.equal(partText({ counting: 1, total: 3 }, "Übungen"), "1 von 3 Übungen zählt");
});

test("nichts zählt, Fenster zu oder Tagesmaximum erreicht: kein Zeichen", () => {
  assert.deepEqual(markCounts(noon, [b], ["b"]), []);
  assert.deepEqual(markCounts({ ...noon, hour: 20 }, [a], ["a"]), []);
  assert.deepEqual(markCounts({ ...noon, day: "2026-12-17" }, [a], ["a"]), []);
  assert.deepEqual(markCounts(noon, [[duel({ a: "zaehlt" }, { dayCapReached: true })]], ["a"]), []);
});

test("Challenge und Duell werden getrennt gezählt", () => {
  const team = (id: string, state: BlockCount) => duel({ [id]: state }, { kind: "challenge", id: "c" });
  const marks = markCounts(noon, [[...a, team("a", "zaehlt")], [...b, team("b", "zaehlt")]], ["a", "b"]);
  assert.deepEqual(marks.map((m) => [m.entry.kind, m.counting]), [["duel", 1], ["challenge", 2]]);
});
