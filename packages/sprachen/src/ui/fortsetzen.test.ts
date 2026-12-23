// Runden, die vor dem gemeinsamen Format pausiert wurden (Aufgabenart „sprache“, Entwurf { antwort, versuche, tipps }), im gemeinsamen Rahmen
// fortsetzen: gezeichnet wird dasselbe wie für dieselbe Aufgabe im neuen Format. Aufruf: npm run test:ui
import "@schule/luecken/src/testkit/reactZeichnen";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { blockDefs, type Task } from "../content";
import { taskFromSeed } from "../content/registry";
import { spracheAufgabeVon } from "../content/sprache/defs";
import { SPRACHE_KIND } from "../content/sprache/luecken";
import { FixedTaskSource, PracticeRound } from "./player.app";
import "./exercise";

// tsx übersetzt JSX außerhalb der App in React.createElement
(globalThis as { React?: unknown }).React = React;
const nichts = () => {};

function zeichne(task: Task, draft?: unknown): string {
  const stand = JSON.parse(JSON.stringify({
    v: 2, current: { task, adjustment: null, index: 2 }, cardsSeen: 2, result: null, marks: { outcomes: ["first", "failed"], twins: {} },
    record: { outcomes: ["first", "failed"], levels: [task.level, task.level], twins: [], mistakes: [], fixedSteps: 0 },
    suggested: { harder: false, easier: false }, suggestion: null, pendingEasier: null, pendingLevel: null, recorded: null, log: { key: "" },
  }));
  const pause = { resume: stand, draft, save: nichts, draftInputs: nichts, onPause: nichts, onDiscard: nichts, begin: nichts, watchStale: () => nichts };
  const quelle = new FixedTaskSource([]);
  Object.defineProperty(quelle, "count", { value: 5 });
  return renderToStaticMarkup(React.createElement(PracticeRound as unknown as React.ComponentType<Record<string, unknown>>, { source: quelle, pause, title: "Testübung", onQuit: nichts, onFinish: nichts }));
}

/** Aufgabe ohne den Bereich unten (den füllt die Ansicht erst im Browser) */
const aufgabeIn = (html: string) => html.slice(0, html.indexOf('<aside class="player-dock"'));

test("frühere Aufgaben gehen im gemeinsamen Rahmen weiter wie neue", () => {
  let geprueft = 0;
  let mitVersuch = 0;
  for (const def of blockDefs) {
    const neu = taskFromSeed(def, def.levels[0], 4711) as Task;
    const a = spracheAufgabeVon(neu);
    if (!a) continue;
    const alt = { ...neu, kind: SPRACHE_KIND, data: a } as Task;
    const html = zeichne(alt);
    assert.ok(!html.includes("lässt sich gerade nicht anzeigen"), `${def.id}: Fehlerseite`);
    assert.match(html, /Aufgabe 3\b/, `${def.id}: falsche Stelle`);
    assert.equal(aufgabeIn(html), aufgabeIn(zeichne(neu)), `${def.id}: sieht anders aus als im neuen Format`);
    // Entwurf mit einem Fehlversuch: der Stand geht nicht verloren
    const weiter = zeichne(alt, { antwort: {}, versuche: 1, tipps: 1 });
    assert.ok(!weiter.includes("lässt sich gerade nicht anzeigen"), `${def.id}: Fehlerseite mit Entwurf`);
    if (weiter !== html) mitVersuch++;
    geprueft++;
  }
  assert.ok(geprueft > 10, `${geprueft} Übungen geprüft`);
  assert.equal(mitVersuch, geprueft, "Fehlversuch und Tipp aus dem Entwurf sind zu sehen");
});
