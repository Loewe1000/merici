import test from "node:test";
import assert from "node:assert/strict";
import {
  accessRuleForTask,
  type AccessContext,
  isTaskUnlocked,
  vertiefenFreigegeben,
  type AccessRule,
} from "../../src/course/access.ts";
import {
  VERTIEFEN_THEMEN,
  vertiefenThemaVon,
} from "../../src/course/areas.ts";
import { TASKS } from "../../src/course/tasks.ts";

const rule = (over: Partial<AccessRule>): AccessRule => ({
  scope: "welt",
  scopeId: "lager",
  mode: "open",
  target: "class",
  targetId: "k1",
  revision: 1,
  ...over,
});
const inClass = { studentId: "s1", classIds: ["k1"] };
const firstOf = (thema: string) =>
  TASKS.filter((task) => vertiefenThemaVon(task) === thema)[0];

test("Jede Vertiefen-Aufgabe gehört zu genau einem Thema, andere zu keinem", () => {
  const ids = new Set<string>(VERTIEFEN_THEMEN.map((thema) => thema.id));
  for (const thema of ids) assert.ok(firstOf(thema), thema);
  for (const task of TASKS) {
    const thema = vertiefenThemaVon(task);
    if (thema) assert.ok(ids.has(thema));
    if (!task.universe && task.chapterId !== "welt-garten-dunkel") assert.equal(thema, undefined);
  }
  // Im Dunkeln: Garten-Level (ohne Welt) mit eigenem Thema.
  assert.equal(vertiefenThemaVon({ chapterId: "welt-garten-dunkel" }), "dunkel");
  assert.equal(vertiefenThemaVon({ chapterId: "kapitel-6" }), undefined);
  assert.equal(vertiefenThemaVon({ universe: "rakete", chapterId: "welt-rakete-krypto" }), "funk");
  assert.equal(vertiefenThemaVon({ universe: "rakete", chapterId: "welt-rakete" }), undefined);
});

test("Vertiefen: ohne Klasse offen, in einer Klasse nur mit Freigabe", () => {
  assert.equal(vertiefenFreigegeben("lager", [], {}), true);
  assert.equal(vertiefenFreigegeben("lager", [], { studentId: "s1", classIds: [] }), true);
  assert.equal(vertiefenFreigegeben("lager", [], inClass), false);
  assert.equal(vertiefenFreigegeben("lager", [], { teacher: true, classIds: ["k1"] }), true);
  assert.equal(vertiefenFreigegeben("lager", [rule({})], inClass), true);
  // Freigabe der anderen Klasse, einer anderen Welt oder „auto“ gilt nicht.
  assert.equal(vertiefenFreigegeben("lager", [rule({ targetId: "k2" })], inClass), false);
  assert.equal(vertiefenFreigegeben("lager", [rule({ scopeId: "archiv" })], inClass), false);
  assert.equal(vertiefenFreigegeben("lager", [rule({ mode: "auto" })], inClass), false);
});

test("Vertiefen: Kind vor Klasse vor allen, bei Gleichstand die neuere Regel", () => {
  const all = rule({ target: "all", targetId: undefined, mode: "open" });
  assert.equal(vertiefenFreigegeben("lager", [all], inClass), true);
  assert.equal(vertiefenFreigegeben("lager", [all, rule({ mode: "locked" })], inClass), false);
  const kid = rule({ target: "student", targetId: "s1", mode: "open" });
  assert.equal(vertiefenFreigegeben("lager", [rule({ mode: "locked" }), kid], inClass), true);
  assert.equal(
    vertiefenFreigegeben("lager", [rule({ mode: "locked", revision: 2 }), rule({ mode: "open", revision: 3 })], inClass),
    true,
  );
});

test("Aufgaben einer Vertiefen-Welt: gesperrt ohne Freigabe, danach gilt die Pflichtfolge", () => {
  const lager = TASKS.filter((task) => vertiefenThemaVon(task) === "lager");
  const [one, two] = lager.filter((task) => (task.role ?? "core") === "core" && task.chapterId === lager[0].chapterId);
  const unlocked = (task: typeof one, rules: AccessRule[], progress: { taskId: string; completed: boolean; version?: number }[] = [], ctx: AccessContext = inClass) =>
    isTaskUnlocked(task.id, progress, rules, ctx, TASKS);
  assert.equal(unlocked(one, []), false);
  assert.equal(unlocked(one, [], [], { classIds: [] }), true);
  assert.equal(unlocked(one, [rule({})]), true);
  // Freigabe öffnet die Welt, nicht alles: die zweite Pflichtaufgabe wartet auf die erste.
  assert.equal(unlocked(two, [rule({})]), false);
  assert.equal(unlocked(two, [rule({})], [{ taskId: one.id, completed: true, version: one.version }]), true);
  // „Gesperrt“ für die Welt pausiert auch ohne Klassenbezug (Regel für alle) und erklärt die Pause.
  const lock = rule({ target: "all", targetId: undefined, mode: "locked" });
  assert.equal(unlocked(one, [lock], [], { classIds: [] }), false);
  assert.equal(accessRuleForTask(one, [lock], { classIds: [] })?.mode, "locked");
  // Eine Regel für die Aufgabe oder das Kapitel geht der Welt-Regel vor.
  const chapterOpen: AccessRule = { scope: "chapter", scopeId: one.chapterId!, mode: "open", target: "class", targetId: "k1" };
  assert.equal(unlocked(two, [chapterOpen]), true);
  // Garten und Anwenden kennen keine Welt-Regel.
  const garden = TASKS.find((task) => !task.universe)!;
  assert.equal(accessRuleForTask(garden, [rule({ mode: "locked" })], inClass), undefined);
});
