import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Diese Prüfung ändert Programmtext mit Mustern; sie arbeitet mit den englischen Namen (der Parser versteht beide).
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import { getTask } from "../../src/course/tasks.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { evaluateProgram } from "../../src/course/engine.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";

const IDS = [
  "leerer-name",
  "zwei-angebote-vergleichen",
  "lieferbudget-eingabe",
  "lieferkosten-vergleichen",
  "pakete-gerade-pruefen",
  "bestes-beet",
  "liste-kleinster-wert",
  "auftraege-ordnen",
  "alle-werte",
  "zwei-bedingungen",
  "mehrere-auftraege",
  "restbedarf",
  "erntebericht",
  "textauftrag",
];
const seeds = Array.from({ length: 40 }, (_, i) => i * 7919 + 3);
const statusOf = (id: string, source: string, seed: number) => {
  const task = getTask(id)!;
  return evaluateProgram(gradedRound(task, seed), fromCode(source, "python", task))
    .status;
};
/** The reference solution with one textual change; every graded round must reject it. */
const mutant = (id: string, from: string | RegExp, to: string) => {
  const task = getTask(id)!;
  const code = toCode(task.solution, "python");
  const changed = code.replace(from, to);
  assert.notEqual(changed, code, `${id}: Mutation trifft nichts`);
  return changed;
};
const rejects = (id: string, source: string) => {
  for (const seed of seeds)
    assert.notEqual(statusOf(id, source, seed), "success", `${id}#${seed}`);
};

test("Garten: Fehlprogramme mit Sonderfall-Fehlern scheitern in jeder Runde", () => {
  rejects("leerer-name", mutant("leerer-name", '== ""', "== 0"));
  rejects(
    "zwei-angebote-vergleichen",
    mutant(
      "zwei-angebote-vergleichen",
      /if \(a < b\):\n {4}write\("A"\)\nelse:[\s\S]*/,
      'if (a < b):\n    write("A")\nelse:\n    write("B")\n',
    ),
  );
  rejects("lieferbudget-eingabe", mutant("lieferbudget-eingabe", ">=", ">"));
  rejects(
    "lieferkosten-vergleichen",
    mutant("lieferkosten-vergleichen", "pakete <= 4", "pakete < 4"),
  );
  rejects(
    "lieferkosten-vergleichen",
    mutant("lieferkosten-vergleichen", "strecke <= 6", "strecke < 6"),
  );
  rejects(
    "pakete-gerade-pruefen",
    mutant("pakete-gerade-pruefen", "((n % 2) == 0)", "((n % 2) == 0 and n > 0)"),
  );
  rejects("bestes-beet", mutant("bestes-beet", "> bestwert", ">= bestwert"));
  rejects(
    "bestes-beet",
    mutant("bestes-beet", "write((bestindex + 1))", "write(bestindex)"),
  );
  rejects(
    "liste-kleinster-wert",
    mutant("liste-kleinster-wert", "minimum = item(werte, 0)", "minimum = 0"),
  );
  rejects(
    "auftraege-ordnen",
    "auftraege = read()\nfor j in range(1, length(auftraege)):\n    if (item(auftraege, j) < item(auftraege, j - 1)):\n        hilfe = item(auftraege, j)\n        auftraege[j] = item(auftraege, j - 1)\n        auftraege[j - 1] = hilfe\nwrite(auftraege)\n",
  );
  rejects(
    "alle-werte",
    mutant("alle-werte", "range(0, length(werte))", "range(1, length(werte))"),
  );
  rejects(
    "zwei-bedingungen",
    mutant("zwei-bedingungen", "anzahl < bedarf", "anzahl <= bedarf"),
  );
  rejects(
    "mehrere-auftraege",
    mutant("mehrere-auftraege", "(carrot_ahead() and (anzahl < bedarf))", "carrot_ahead()"),
  );
});

test("Garten: eine feste Ausgabe der eigenen Runde besteht nie", () => {
  for (const id of IDS) {
    const task = getTask(id)!;
    const output = instantiateWorld(task, 11).expected?.output ?? [];
    const source = output.map((item) => `write(${JSON.stringify(item)})`).join("\n");
    rejects(id, source || "write(0)");
  }
});

test("Garten: die Referenzlösungen bestehen in 40 Welten, alle Sonderfälle tragen sprechende Namen", () => {
  for (const id of IDS) {
    const task = getTask(id)!;
    assert.equal(task.requirements?.authoredCases, true, id);
    for (const seed of seeds) {
      const result = evaluateProgram(gradedRound(task, seed), task.solution);
      assert.equal(result.status, "success", `${id}#${seed}: ${result.message}`);
    }
    const names = (task.cases ?? []).map((item) => item.name);
    assert.equal(new Set(names).size, names.length, `${id}: doppelte Namen`);
    for (const name of names)
      assert.doesNotMatch(name, /^(Nutrottos Werkstatt|Fall \d+)$/, `${id}: ${name}`);
  }
});

test("Garten: Gleichstand, Grenze, leere Eingabe und Minimum sind als Sonderfälle vorhanden", () => {
  const names = (id: string) => getTask(id)!.cases!.map((item) => item.name);
  assert.ok(names("leerer-name").includes("Leerer Name"));
  assert.ok(names("zwei-angebote-vergleichen").includes("Gleicher Preis"));
  assert.ok(names("lieferbudget-eingabe").includes("Budget genau passend"));
  assert.ok(names("bestes-beet").some((n) => n.startsWith("Gleichstand")));
  assert.ok(names("auftraege-ordnen").some((n) => n.startsWith("Keine Beete")));
  assert.ok(names("alle-werte").some((n) => n.startsWith("Keine Beete")));
});
