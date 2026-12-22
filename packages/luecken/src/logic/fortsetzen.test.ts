// Pausierte Runden im Rahmen fortsetzen, Stand der Version 1 (vor dem gemeinsamen Format) und heutiger Stand: gezeichnet wird dieselbe Aufgabe
// mit den gespeicherten Eingaben und Ergebnissen. (Die Umwandlung selbst prüft snapshotCompat.test.ts.) Aufruf: npm run test:logic (in der App).
import "../testkit/reactZeichnen";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createRng } from "@schule/kern/src/content/rng";
import { generateTask } from "@app/src/content/blocks/registry";
import { blockDefs } from "@app/src/content/blocks/index";
import { FixedTaskSource, PracticeRound } from "@app/src/ui/player.app";
import { newRun } from "./stepRun";
import type { PlayerSnapshot, PlayerSnapshotV1 } from "../ui/round";
import { toV2 } from "../ui/snapshotCompat";

// tsx übersetzt JSX außerhalb der App in React.createElement
(globalThis as { React?: unknown }).React = React;
const nichts = () => {};

function zeichne(resume: PlayerSnapshot): string {
  const pause = { resume, save: nichts, draftInputs: nichts, onPause: nichts, onDiscard: nichts, begin: nichts, watchStale: () => nichts };
  const quelle = new FixedTaskSource([]);
  Object.defineProperty(quelle, "count", { value: 5 });
  return renderToStaticMarkup(React.createElement(PracticeRound as unknown as React.ComponentType<Record<string, unknown>>, { source: quelle, pause, title: "Testübung", onQuit: nichts, onFinish: nichts }));
}

test("Stand der Version 1 und Stand im gemeinsamen Format gehen an der gespeicherten Stelle weiter, mit Eingabe, und sehen gleich aus", () => {
  const stride = Math.max(1, Math.floor(blockDefs.length / 40));
  let mitEingabe = 0;
  blockDefs.forEach((def, i) => {
    if (i % stride) return;
    const task = generateTask(def, def.levels[0], createRng(def.levels[0] * 1000 + 5));
    const run = newRun(task.steps[0]);
    const feld = run.inputs.findIndex((input) => input.kind === "number");
    if (feld >= 0) run.inputs[feld] = { kind: "number", text: "7654" };
    const stand: PlayerSnapshotV1 = {
      v: 1, current: { task, adjustment: null, index: 2 }, cardsSeen: 2, stepIdx: 0, runs: [run], hintLevel: 0,
      marks: { outcomes: ["first", "failed"], twins: {} },
      record: { outcomes: ["first", "failed"], levels: [task.level, task.level], twins: [], mistakes: [], fixedSteps: 0 },
      suggested: { harder: false, easier: false }, suggestion: null, pendingEasier: null, pendingLevel: null, recorded: null, log: { key: "", steps: [] },
    };
    const html = zeichne(JSON.parse(JSON.stringify(stand)));
    assert.ok(!html.includes("lässt sich gerade nicht anzeigen"), `${def.id}: Fehlerseite`);
    assert.match(html, /Aufgabe 3\b/, `${def.id}: falsche Stelle`);
    assert.equal(zeichne(JSON.parse(JSON.stringify(toV2(stand)))), html, `${def.id}: sieht im gemeinsamen Format anders aus`);
    if (html.replace(/<[^>]*>/g, "").includes("7654")) mitEingabe++;
  });
  assert.ok(mitEingabe > 0, `gespeicherte Eingaben sichtbar in ${mitEingabe} Aufgaben`);
});
