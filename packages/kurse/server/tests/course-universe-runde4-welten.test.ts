import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { fromCode } from "../../src/course/code.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { lagerTasks } from "../../src/course/universes/lagerTasks.ts";
import { raketeTasks } from "../../src/course/universes/raketeTasks.ts";

const all = [...lagerTasks, ...raketeTasks] as Task[];

/** Kritikrunde 4 (Welten): Randfälle und Konstanten sind in allen Zufallswelten sicher bewertet. */

const byId = (id: string) => all.find((t) => t.id === id)!;
const seeds = (n: number) =>
  Array.from({ length: n }, (_, i) => (i * 2654435761 + 4242) >>> 0);
const passes = (id: string, source: string, n = 40) => {
  const t = byId(id);
  let pass = 0;
  for (const seed of seeds(n)) {
    const round = gradedRound(t, seed);
    if (
      evaluateProgram(round, fromCode(source, "python", round)).status ===
      "success"
    )
      pass++;
  }
  return pass;
};

const edgeTasks = [
  "lager-schwerste-kiste",
  "lager-lineare-suche",
  "lager-binaere-suche",
  "rek-binaere-suche",
  "baum-suchen",
  "baum-entartet",
  "stapel-klammern",
  "dynamische-reihung",
  "funk-gartenzaun",
  "funk-buchstaben-zaehlen",
  "funk-position-im-alphabet",
  "funk-caesar-entschluesseln",
  "funk-caesar-knacken",
  "stapel-zwei-tuerme",
];

test("runde 4 welten: Aufgaben mit Randfällen bewerten die benannten Sonderfälle immer", () => {
  for (const id of edgeTasks) {
    const t = byId(id);
    assert.equal(t.requirements?.authoredCases, true, id);
    for (const seed of seeds(5)) {
      const round = gradedRound(t, seed);
      assert.ok((round.cases?.length ?? 0) >= 4, `${id}: Sonderfälle fehlen`);
    }
  }
});

test("runde 4 welten: Referenzlösungen bestehen weiter in allen Seeds", () => {
  for (const id of edgeTasks) {
    const t = byId(id);
    for (const seed of seeds(40)) {
      const round = gradedRound(t, seed);
      const result = evaluateProgram(round, t.solution);
      assert.equal(
        result.status,
        "success",
        `${id} seed ${seed}: ${result.message}`,
      );
    }
  }
});

const mutants: [string, string, string][] = [
  [
    "lager-schwerste-kiste",
    "letzte Kiste ignoriert",
    "g = crate_value()\nfor _ in range(slot_count() - 2):\n    arm_right()\n    if crate_value() > g:\n        g = crate_value()\nwrite(g)\n",
  ],
  [
    "lager-schwerste-kiste",
    "erste Kiste ignoriert (Start 0)",
    "g = 0\nfor _ in range(slot_count() - 1):\n    arm_right()\n    if crate_value() > g:\n        g = crate_value()\nwrite(g)\n",
  ],
  [
    "lager-lineare-suche",
    "kein -1 bei fehlend",
    "g = read()\ni = 0\nwhile (i < slot_count()) and (crate_at(i) != g):\n    i = i + 1\nwrite(i)\n",
  ],
  [
    "lager-lineare-suche",
    "letzter Platz ignoriert",
    "g = read()\ni = 0\nwhile (i < slot_count() - 1) and (crate_at(i) != g):\n    i = i + 1\nif i == slot_count() - 1:\n    write(-1)\nelse:\n    write(i)\n",
  ],
  [
    "lager-binaere-suche",
    "Treffer nie -1 (fehlend)",
    "g = read()\nl = 0\nr = slot_count() - 1\npos = 0\nwhile (l <= r) and (crate_at(pos) != g):\n    pos = slot_middle(l, r)\n    if crate_at(pos) < g:\n        l = pos + 1\n    else:\n        r = pos - 1\nwrite(pos)\n",
  ],
  [
    "rek-binaere-suche",
    "Basisfall links>=rechts",
    "def suche(links, rechts, gesucht):\n    if links >= rechts:\n        return -1\n    mitte = slot_middle(links, rechts)\n    if crate_at(mitte) == gesucht:\n        return mitte\n    if crate_at(mitte) < gesucht:\n        return suche(mitte + 1, rechts, gesucht)\n    return suche(links, mitte - 1, gesucht)\nwrite(suche(0, slot_count() - 1, read()))\n",
  ],
  [
    "baum-suchen",
    "fehlend nie erkannt (immer 1 wenn Blatt)",
    "g = read()\nf = 0\ntower_enter()\nwhile has_left() or has_right():\n    if node_value() == g:\n        f = 1\n    if g < node_value() and has_left():\n        tower_left()\n    else:\n        if has_right():\n            tower_right()\n        else:\n            tower_left()\ntower_exit()\nwrite(f)\n",
  ],
  [
    "funk-gartenzaun",
    "Hälfte abgerundet",
    'g = read()\nn = length(g)\nh = (n - (n % 2)) / 2\nk = ""\nfor i in range(0, h):\n    k = k + text_part(g, i, i + 1)\n    if h + i < n:\n        k = k + text_part(g, h + i, h + i + 1)\nwrite(k)\n',
  ],
  [
    "stapel-klammern",
    "Typ der Klammer ignoriert",
    "p = 1\nwhile belt_length() > 0:\n    arm_left()\n    grab()\n    arm_right()\n    if held_value() <= 3:\n        drop()\n    else:\n        if stack_height() > 0:\n            arm_right()\n            drop()\n            arm_left()\n            grab()\n            arm_right()\n            drop()\n            arm_left()\n        else:\n            p = 0\nif (p == 1) and (stack_height() == 0):\n    write(1)\nelse:\n    write(0)\n",
  ],
  [
    "stapel-klammern",
    "Reststapel am Ende ignoriert",
    "p = 1\nwhile (belt_length() > 0) and (p == 1):\n    arm_left()\n    grab()\n    arm_right()\n    if held_value() <= 3:\n        drop()\n    else:\n        if stack_top() == held_value() - 3:\n            arm_right()\n            drop()\n            arm_left()\n            grab()\n            arm_right()\n            drop()\n            arm_left()\n        else:\n            p = 0\nwrite(p)\n",
  ],
  [
    "stapel-zwei-tuerme",
    "<= statt Rest (gerade = <5)",
    "while stack_height() > 0:\n    grab()\n    arm_right()\n    if held_value() > 4:\n        arm_right()\n    drop()\n    while arm_position() > 0:\n        arm_left()\n",
  ],
  [
    "baum-entartet",
    "Höhe = Anzahl Kisten",
    "n = 0\nwhile belt_length() > 0:\n    grab()\n    tower_enter()\n    while node_value() != 0:\n        if held_value() < node_value():\n            tower_left()\n        else:\n            tower_right()\n    place_node()\n    tower_exit()\n    n = n + 1\nwrite(n)\n",
  ],
  [
    "dynamische-reihung",
    "Verschiebezahl: immer count von rechts (falsch)",
    "def fahre_zu(ziel):\n    while arm_position() < ziel:\n        arm_right()\n    while arm_position() > ziel:\n        arm_left()\nneu = crate_at(0)\nv = 0\np = slot_count() - 2\nwhile (p >= 1) and (crate_at(p) > neu):\n    fahre_zu(p)\n    grab()\n    arm_right()\n    drop()\n    p = p - 1\n    v = v + 1\nfahre_zu(0)\ngrab()\nfahre_zu(p + 1)\ndrop()\nwrite(v + 1)\n",
  ],
];

test("runde 4 welten: typische Fehlprogramme scheitern in allen Seeds", () => {
  for (const [id, name, source] of mutants.filter(([id]) =>
    edgeTasks.includes(id),
  ))
    assert.equal(passes(id, source), 0, `${id}: ${name}`);
});

test("runde 4 welten: feste Antworten bestehen nie", () => {
  const fixed: [string, string][] = [
    ["baum-suchen", "x = read()\nwrite(1)\n"],
    ["baum-suchen", "x = read()\nwrite(0)\n"],
    ["stapel-klammern", "write(1)\n"],
    ["stapel-klammern", "write(0)\n"],
    ["lager-lineare-suche", "x = read()\nwrite(-1)\n"],
    ["lager-binaere-suche", "x = read()\nwrite(-1)\n"],
    ["rek-binaere-suche", "x = read()\nwrite(-1)\n"],
    ["baum-entartet", "write(4)\n"],
    ["lager-schwerste-kiste", "write(9)\n"],
    ["funk-buchstaben-zaehlen", "x = read()\nwrite(0)\n"],
  ];
  for (const [id, source] of fixed)
    assert.equal(passes(id, source, 60), 0, `${id}: ${source.trim()}`);
});

test("runde 4 welten: baum-entartet, Kisten zählen statt Höhe messen scheitert", () => {
  const count =
    "n = 0\nwhile belt_length() > 0:\n    grab()\n    tower_enter()\n    while node_value() != 0:\n        if held_value() < node_value():\n            tower_left()\n        else:\n            tower_right()\n    place_node()\n    tower_exit()\n    n = n + 1\nwrite(n)\n";
  assert.equal(passes("baum-entartet", count, 60), 0);
});

test("runde 4 welten: Weltaufgaben mit Sonderfällen haben benannte Fälle", () => {
  for (const id of edgeTasks) {
    const names = byId(id).cases!.map((c) => c.name);
    assert.ok(
      names.every((n) => n && !/^Runde \d+$/.test(n)),
      `${id}: ${names.join(", ")}`,
    );
  }
});

test("runde 6 welten: Caesar knacken ohne Modulo und Stapel mit falscher Grenze scheitern in jedem Seed", () => {
  // The task introduces counter lists (setItem); the decision is still the modulo.
  const cracker =
    'def stelle(buchstabe):\n    for i in range(0, 26):\n        if text_part(alphabet(), i, i + 1) == buchstabe:\n            return i\ngeheim = read()\nzaehler = []\nfor i in range(26):\n    zaehler.append(0)\nfor i in range(length(geheim)):\n    s = stelle(text_part(geheim, i, i + 1))\n    zaehler[s] = zaehler[s] + 1\nbester = 0\nfor i in range(26):\n    if zaehler[i] > zaehler[bester]:\n        bester = i\n';
  assert.equal(
    passes(
      "funk-caesar-knacken",
      cracker + 'write(bester - stelle("E"))\n',
      100,
    ),
    0,
  );
  assert.equal(
    passes(
      "funk-caesar-knacken",
      cracker + 'write((bester - stelle("E")) % 26)\n',
      100,
    ),
    100,
  );
  const limit =
    "while stack_height() > 0:\n    grab()\n    arm_right()\n    if held_value() > 4:\n        arm_right()\n    drop()\n    while arm_position() > 0:\n        arm_left()\n";
  assert.equal(passes("stapel-zwei-tuerme", limit, 100), 0);
});
