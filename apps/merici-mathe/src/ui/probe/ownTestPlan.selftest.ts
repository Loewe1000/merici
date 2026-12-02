// Selbsttest Probearbeit: Aufgaben ziehen (ownTestPlan.ts) – Verteilung, keine Übung zweimal direkt hintereinander,
// Stufenverlauf „wie in der Arbeit“, feste Stufen, nur Stufen der Übung, keine doppelten Aufgaben.
// Aufruf: npx tsx --import ../../packages/luecken/src/logic/css-stub.mjs src/ui/probe/ownTestPlan.selftest.ts (aus apps/merici-mathe)
import { createRng } from "../../content/rng";
import { blockDefs } from "../../content/index";
import type { Level } from "../../content/types";
import { apportion, drawOwnTestItems, nearestLevel, ownTestPlan, type Exercise } from "./ownTestPlan";

let failed = 0;
const fail = (message: string) => { failed++; console.error("FEHLER: " + message); };
const check = (ok: boolean, message: string) => { if (!ok) fail(message); };

const full = blockDefs.filter((def) => def.levels.length === 3).slice(0, 8).map((def) => def.id);
if (full.length < 6) fail("zu wenige Übungen mit drei Stufen im Katalog");
const exercises = (n: number): Exercise[] => full.slice(0, n).map((blockId) => ({ blockId, weight: 1 }));
const countOf = (ids: string[]) => { const map = new Map<string, number>(); ids.forEach((id) => map.set(id, (map.get(id) ?? 0) + 1)); return map; };

// Verteilung gleichmäßig: je Übung höchstens eine Aufgabe Unterschied
for (const n of [1, 2, 3, 4, 6]) for (const count of [6, 10, 15] as const) for (let seed = 1; seed <= 20; seed++) {
  const plan = ownTestPlan(exercises(n), { count, difficulty: "arbeit" }, createRng(seed));
  check(plan.length === count, `${n} Übungen, ${count} Aufgaben: ${plan.length} geplant`);
  const counts = [...countOf(plan.map((p) => p.blockId)).values()];
  if (n <= count) check(counts.length === n, `${n} Übungen: nicht jede kommt vor (${counts.length})`);
  check(Math.max(...counts) - Math.min(...counts) <= 1, `${n} Übungen, ${count} Aufgaben: ungleich verteilt ${counts.join(",")}`);
  // keine Übung zweimal direkt hintereinander (ab zwei Übungen)
  if (n >= 2) plan.forEach((item, i) => { if (i > 0) check(item.blockId !== plan[i - 1].blockId, `${n} Übungen: Wiederholung an Position ${i + 1}`); });
}

// mehr Übungen als Aufgaben: keine doppelt, genau count
{
  const plan = ownTestPlan(exercises(8), { count: 6, difficulty: "arbeit" }, createRng(5));
  check(plan.length === 6 && new Set(plan.map((p) => p.blockId)).size === 6, "8 Übungen, 6 Aufgaben: Auswahl nicht eindeutig");
}

// Stufenverlauf „wie in der Arbeit“: nie leichter als davor, beginnt leicht, endet schwer, jede Stufe kommt vor
for (const count of [6, 10, 15] as const) {
  const plan = ownTestPlan(exercises(3), { count, difficulty: "arbeit" }, createRng(11));
  const levels = plan.map((p) => p.level);
  check(levels.every((level, i) => i === 0 || level >= levels[i - 1]), `Stufen steigen nicht: ${levels.join("")}`);
  check(levels[0] === 1 && levels[levels.length - 1] === 3 && new Set(levels).size === 3, `Stufenverlauf unvollständig: ${levels.join("")}`);
}

// feste Schwierigkeit
for (const level of [1, 2, 3] as const) {
  const plan = ownTestPlan(exercises(3), { count: 10, difficulty: level }, createRng(3));
  check(plan.every((p) => p.level === level), `feste Stufe ${level} nicht eingehalten`);
}

// feste Stufe der Planzeile gewinnt, Gewicht bestimmt die Anzahl (4 : 3 : 3 ohne direkte Wiederholung)
{
  const weighted: Exercise[] = [{ blockId: full[0], weight: 4, level: 3 }, { blockId: full[1], weight: 3, level: 1 }, { blockId: full[2], weight: 3, level: 2 }];
  for (let seed = 1; seed <= 20; seed++) {
    const plan = ownTestPlan(weighted, { count: 10, difficulty: "arbeit" }, createRng(seed));
    const counts = countOf(plan.map((p) => p.blockId));
    check(counts.get(full[0]) === 4 && counts.get(full[1]) === 3 && counts.get(full[2]) === 3, `Gewicht 4:3:3 ergibt ${[...counts.values()].join(",")}`);
    check(plan.every((p) => p.level === (p.blockId === full[0] ? 3 : p.blockId === full[1] ? 1 : 2)), "Stufe der Planzeile nicht übernommen");
    plan.forEach((item, i) => { if (i > 0) check(item.blockId !== plan[i - 1].blockId, `Gewicht 4:3:3: Wiederholung an Position ${i + 1}`); });
  }
  check(apportion([6, 3, 1], 10, createRng(1)).join(",") === "6,3,1", "apportion 6:3:1");
  check(apportion([1, 1, 1], 10, createRng(1)).reduce((a, b) => a + b, 0) === 10, "apportion Summe");
}

// nur Stufen, die die Übung hat
{
  check(nearestLevel([2, 3], 1) === 2 && nearestLevel([1], 3) === 1 && nearestLevel([1, 3], 2) === 1, "nearestLevel");
  const only = (id: string): readonly Level[] => (id === full[0] ? [2, 3] : [1, 2, 3]);
  const plan = ownTestPlan(exercises(3), { count: 15, difficulty: "arbeit" }, createRng(8), only);
  check(plan.filter((p) => p.blockId === full[0]).every((p) => p.level >= 2), "Übung ohne Stufe 1 bekam Stufe 1");
}

// Aufgaben ziehen: keine doppelten, nie dieselbe direkt hintereinander, Stufe entspricht dem Plan
{
  const plan = ownTestPlan(exercises(3), { count: 10, difficulty: "arbeit" }, createRng(21));
  const items = drawOwnTestItems(plan, createRng(22));
  check(items.length === plan.length, `gezogen: ${items.length} von ${plan.length}`);
  check(new Set(items.map((item) => item.task.key)).size === items.length, "doppelte Aufgaben gezogen");
  items.forEach((item, i) => {
    if (i > 0) check(item.task.key !== items[i - 1].task.key, `Aufgabe ${i + 1} wiederholt die davor`);
    check(item.blockId === plan[i].blockId && item.level === plan[i].level, `Aufgabe ${i + 1}: Übung oder Stufe weicht vom Plan ab`);
  });
  // neue Runde: Fingerabdrücke der ersten Runde werden gemieden
  const again = drawOwnTestItems(plan, createRng(23), items.map((item) => item.task.key));
  const old = new Set(items.map((item) => item.task.key));
  check(again.filter((item) => old.has(item.task.key)).length <= 1, "neue Runde wiederholt viele Aufgaben");
}

if (failed) { console.error(`${failed} Fehler`); process.exit(1); }
console.log("Probearbeit: Aufgaben ziehen ok");
