// „Runde für heute“: gemischte Runde mit eigener Stufe und Anzahl je Übung (MixSession mit parts)
import { test } from "node:test";
import assert from "node:assert/strict";
import { MixSession } from "@schule/kern/src/ui/player/MixSession";

const parts = [{ blockId: "runden-stelle", level: 2, count: 3 }, { blockId: "zstrahl-ablesen", level: 1, count: 3 }, { blockId: "einheit-in-kleinere", level: 3, count: 2 }] as const;
const play = (session: MixSession) => { const out: [string, number][] = []; for (let next = session.next(); next; next = session.next()) { out.push([next.task.blockId, next.task.level]); session.record("first"); } return out; };
const blockIds = parts.map((p) => p.blockId);

test("jede Übung kommt so oft wie vorgesehen auf ihrer Stufe, nie zweimal nacheinander", () => {
  for (let seed = 1; seed < 12; seed++) {
    const tasks = play(new MixSession({ blockIds, parts, count: 8, level: 1, fixed: true, seed }));
    for (const part of parts) assert.deepEqual(tasks.filter(([id]) => id === part.blockId), Array(part.count).fill([part.blockId, part.level]));
    assert.ok(tasks.every(([id], i) => i === 0 || id !== tasks[i - 1][0]));
  }
});

test("kurze Tipp-Runde: andere Anzahl, gleiche Stufen", () => {
  const tasks = play(new MixSession({ blockIds, parts, count: 3, level: 1, fixed: true, seed: 3 }));
  assert.equal(tasks.length, 3);
  for (const [id, level] of tasks) assert.equal(level, parts.find((p) => p.blockId === id)!.level);
});
