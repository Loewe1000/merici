// Einheitentests der reinen Player-Logik (packages/luecken/src/logic), an echten Aufgaben der jeweiligen App.
// Aufruf: npm run test:logic (in der App; die App bestimmt über @app, welcher Katalog geprüft wird).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@schule/kern/src/content/rng";
import { generateTask } from "@app/src/content/blocks/registry";
import { blockDefs } from "@app/src/content/blocks/index";
import { collectGaps, checkStep, emptyInput, solutionInput } from "../content/check";
import { type GapInput, type GapVerdict, type Step, type Task } from "../content/types";
import { collectMistakes } from "./collectMistakes";
import { inputEmpty } from "./inputEmpty";
import { firstFieldOf, padPlan } from "./padPlan";
import { evaluateStep } from "./evaluateStep";
import { newRun, taskOutcome, withoutWrongInputs, type StepRun } from "./stepRun";
import { withInput, withText } from "./stepReducer";
import { digitHole, leadingEmpty, reorderGuard } from "./tafel";
import { codeOf, pickCardGap, cardGroup, cardDetail } from "./cardDetail";
import { hintChoice } from "./hintChoice";
import { isOpenVerdict, okResult, settleResolve } from "./resolve";
import { lueckenResolve, registerLuecken, type ResolveJob, type ResolveOutcome } from "../registry";

/** eine Stichprobe über den Katalog: höchstens ~120 Übungen, alle Stufen, zwei Starts */
function sample(): Task[] {
  const stride = Math.max(1, Math.floor(blockDefs.length / 120));
  const tasks: Task[] = [];
  blockDefs.forEach((def, index) => {
    if (index % stride) return;
    for (const level of def.levels) for (const start of [1, 2]) tasks.push(generateTask(def, level, createRng(level * 1000 + start)));
  });
  return tasks;
}
const tasks = sample();

test("Stichprobe ist nicht leer", () => assert.ok(tasks.length > 0));

test("newRun: ein Eingang und eine Marke je Lücke, leer, bearbeitbar", () => {
  for (const task of tasks) for (const step of task.steps) {
    const gaps = collectGaps(step);
    const run = newRun(step);
    assert.equal(run.inputs.length, gaps.length);
    assert.equal(run.marks.length, gaps.length);
    assert.equal(run.mode, "edit");
    assert.equal(run.errors, 0);
    assert.ok(run.marks.every((mark) => mark === null));
  }
});

test("inputEmpty: leere Text-Eingabe ist leer; Musterlösung eines Terms ist nie 'leer'", () => {
  assert.equal(inputEmpty(undefined), true);
  for (const task of tasks) for (const step of task.steps) for (const gap of collectGaps(step)) {
    const blank = emptyInput(gap);
    if (["number", "term", "equation", "interval"].includes(blank.kind)) assert.equal(inputEmpty(blank), true);
    const solved = inputEmpty(solutionInput(gap));
    if ("gap" in gap && (gap.gap === "term" || gap.gap === "equation")) assert.notEqual(solved, true, JSON.stringify(gap).slice(0, 80));
  }
});

test("padPlan: Reihenfolge ohne Doppelte, nur gültige Felder, Ziffernkästchen und Notizen liegen darin", () => {
  for (const task of tasks) for (const step of task.steps) {
    const gaps = collectGaps(step);
    const plan = padPlan(step, gaps);
    assert.equal(new Set(plan.order).size, plan.order.length);
    for (const index of plan.order) assert.ok(index >= 0 && index < gaps.length);
    for (const index of plan.digitCells) assert.ok(index >= 0 && index < gaps.length);
    const first = firstFieldOf(step);
    assert.ok(first === null ? plan.order.length === 0 : plan.order.includes(first));
  }
});

test("Tafeln: bei der Musterlösung kein Loch, nichts vertauscht, keine führenden Felder verwechselt", () => {
  for (const task of tasks) for (const step of task.steps) {
    const gaps = collectGaps(step);
    const inputs = gaps.map(solutionInput);
    assert.equal(digitHole(step, gaps, inputs), false);
    const verdicts = checkStep(step, inputs);
    assert.deepEqual(reorderGuard(step, gaps, inputs, verdicts), verdicts);
    for (const index of leadingEmpty(step, gaps, inputs)) assert.ok(index >= 0 && index < gaps.length);
  }
});

test("evaluateStep: Musterlösung ist richtig; ganz leer fragt nach (oder zählt als falsch), 'trotzdem' prüft immer", () => {
  for (const task of tasks) for (const step of task.steps) {
    const gaps = collectGaps(step);
    const solved = evaluateStep(step, gaps, gaps.map(solutionInput), gaps.map((_, i) => i), false, true);
    assert.equal(solved.kind, "verdicts");
    const blank = gaps.map(emptyInput);
    const forced = evaluateStep(step, gaps, blank, gaps.map((_, i) => i), false, true);
    assert.equal(forced.kind, "verdicts");
    if (forced.kind === "verdicts") assert.ok(forced.verdicts.every((verdict) => verdict.status !== "empty"));
  }
});

test("stepReducer: withInput löscht die Marke und zählt abgelehnte Kettenzeilen, withText ändert nur Textfelder", () => {
  const step = tasks[0].steps[0];
  const run = newRun(step);
  const marked: StepRun = { ...run, marks: run.marks.map(() => "error") };
  const input: GapInput = { kind: "number", text: "7" };
  const next = withInput(marked, 0, input);
  assert.equal(next.marks[0], null);
  assert.deepEqual(next.inputs[0], input);
  assert.equal(next.errors, 0);
  assert.equal(marked.marks[0], "error"); // nichts verändert
  const gaps = collectGaps(step);
  const textual = gaps.findIndex((gap, i) => ["number", "term", "equation", "interval"].includes(run.inputs[i].kind));
  if (textual >= 0) {
    const written = withText(marked, textual, { text: "42", sel: { anchor: 2, focus: 2 } });
    assert.equal((written.inputs[textual] as { text: string }).text, "42");
    assert.equal(written.marks[textual], null);
  }
  assert.equal(withText(run, 999, { text: "x", sel: { anchor: 1, focus: 1 } }), run);
});

test("withoutWrongInputs: falsch markierte Felder starten leer, Fehlversuche bleiben", () => {
  const task = tasks.find((t) => collectGaps(t.steps[0]).some((g) => "gap" in g && g.gap === "number"))!;
  const step = task.steps[0];
  const run = newRun(step);
  const index = collectGaps(step).findIndex((g) => "gap" in g && g.gap === "number");
  const wrong: StepRun = { ...run, errors: 1, marks: run.marks.map((_, i) => (i === index ? "error" : null)), inputs: run.inputs.map((input, i) => (i === index ? { kind: "number", text: "99" } : input)), cardGap: index };
  const [out] = withoutWrongInputs([wrong], 0, step);
  assert.deepEqual(out.inputs[index], emptyInput(collectGaps(step)[index]));
  assert.equal(out.errors, 1);
  assert.equal(out.marks[index], null);
  assert.equal(out.cardGap, null);
  assert.equal(withoutWrongInputs([run], 0, step)[0], run);
});

test("taskOutcome: schlechtester Schritt zählt", () => {
  const step = tasks[0].steps[0];
  const r = (result: StepRun["result"]): StepRun => ({ ...newRun(step), result });
  assert.equal(taskOutcome([r("first"), r("first")]), "first");
  assert.equal(taskOutcome([r("first"), r("second")]), "second");
  assert.equal(taskOutcome([r("second"), r("failed")]), "failed");
});

test("Fehlerkarte: falsche Antwort liefert Karte, Gruppe enthält die Kartenlücke, Fehlerart nur bei Fehlern", () => {
  let cards = 0;
  for (const task of tasks) for (const step of task.steps) {
    const gaps = collectGaps(step);
    const inputs = gaps.map(emptyInput);
    const verdicts = checkStep(step, inputs).map((verdict): GapVerdict => (verdict.status === "empty" ? { ...verdict, status: "error" } : verdict));
    const order = padPlan(step, gaps).order;
    const gap = pickCardGap(verdicts, order);
    if (gap === undefined) continue;
    assert.equal(verdicts[gap].status, "error");
    const marks = verdicts.map((verdict) => (verdict.status === "error" ? "error" as const : null));
    assert.ok(cardGroup(verdicts, marks, gap).includes(gap));
    assert.notEqual(cardDetail(step, gaps, inputs, verdicts, gap), null);
    cards++;
  }
  assert.ok(cards > 0);
  assert.equal(codeOf(undefined), null);
  assert.equal(codeOf({ status: "ok" } as GapVerdict), null);
});

test("Fehlerkarte: der Tipp wird nie als 'So kommst du weiter' wiederholt", () => {
  const step = {
    instruction: "Rechne 4 + 6.",
    content: [{ t: "text", parts: ["4 + 6 = ", { gap: "number", answer: 10, mistakes: [{ value: 8, message: "Zähle noch einmal." }] }] }],
    hint: "Zähle zuerst 4 und 6 zusammen.",
    explanation: "4 + 6 = 10.",
  } as unknown as Step;
  const inputs: GapInput[] = [{ kind: "number", text: "8" }];
  const gaps = collectGaps(step);
  const card = cardDetail(step, gaps, inputs, checkStep(step, inputs), 0);
  assert.equal(card?.message, "Zähle noch einmal.");
  assert.equal(card?.next, undefined);
  const withNext = {
    ...step,
    content: [{ t: "text", parts: ["4 + 6 = ", { gap: "number", answer: 10, mistakes: [{ value: 8, message: "Zähle noch einmal.", next: "Schreibe die Einer untereinander." }] }] }],
  } as unknown as Step;
  assert.equal(cardDetail(withNext, collectGaps(withNext), inputs, checkStep(withNext, inputs), 0)?.next, "Schreibe die Einer untereinander.");
});

test("Tipp Stufe 1: nach dem 1. Fehler hintRetry, gleiche Eingabe zeigt S2", () => {
  const step = { instruction: "Rechne 4 + 6.", content: [], hint: "Zähle zuerst die Einer.", hintRetry: "4 + 6 sind 4 Einer und 6 Einer. Wie viele sind das zusammen?", explanation: "10." } as unknown as Step;
  assert.equal(hintChoice(step, { errors: 0, sameAgain: false, level: 0, hasPicture: false }).text, step.hint);
  const afterError = hintChoice(step, { errors: 1, sameAgain: false, level: 1, hasPicture: false });
  assert.equal(afterError.text, step.hintRetry);
  assert.equal(afterError.retry, true);
  assert.equal(hintChoice(step, { errors: 1, sameAgain: true, level: 1, hasPicture: true }).level, 2);
  assert.equal(hintChoice(step, { errors: 1, sameAgain: true, level: 1, hasPicture: false }).text, step.hintRetry);
  const without = { ...step, hintRetry: undefined } as unknown as Step;
  assert.equal(hintChoice(without, { errors: 1, sameAgain: true, level: 1, hasPicture: false }).text, step.hint);
});

test("collectMistakes: je Schritt jede Fehlerart einmal, 'selbst verbessert' nur bei 2. Versuch", () => {
  const step = tasks[0].steps[0];
  const bad = (code: string): GapVerdict => ({ status: "error", code, tag: "Etikett " + code } as GapVerdict);
  const run: StepRun = { ...newRun(step), result: "second", tries: [{ inputs: [], verdicts: [bad("a"), bad("a"), bad("b")] }] };
  const failed: StepRun = { ...newRun(step), result: "failed", tries: [{ inputs: [], verdicts: [bad("a")] }, { inputs: [], verdicts: [bad("a")] }] };
  const target = new Map();
  collectMistakes(target, [run, failed]);
  assert.equal(target.get("a").n, 2); // je Lauf einmal, auch bei mehreren Feldern und Versuchen
  assert.equal(target.get("a").fixed, 1);
  assert.equal(target.get("b").n, 1);
});

// ---------------------------------------------------------------------------
// Urteil „open“ (nur Physik-Freitext) und der Haken `resolve` – der Player wertet beides nur optional aus

test("open: zählt nicht als Fehler, bringt keinen Erstversuch und steht in keiner Fehler-Auswertung", () => {
  assert.equal(isOpenVerdict({ status: "open" }), true);
  for (const status of ["ok", "error", "remark", "empty"]) assert.equal(isOpenVerdict({ status }), false);
  assert.equal(okResult(0, false), "first");
  assert.equal(okResult(0, true), "second"); // wie „im zweiten Versuch gelöst“
  assert.equal(okResult(1, false), "second");
  assert.equal(okResult(1, true), "second");
  // ein Versuch mit offenem Befund erzeugt keinen Eintrag in der Fehler-Auswertung
  const step = tasks[0].steps[0];
  const open = { status: "open", message: "Das kenne ich noch nicht." } as unknown as GapVerdict;
  assert.equal(codeOf(open), null);
  const run: StepRun = { ...newRun(step), result: "second", tries: [{ inputs: [], verdicts: [open] }] };
  const target = new Map();
  collectMistakes(target, [run]);
  assert.equal(target.size, 0);
  assert.equal(taskOutcome([{ ...newRun(step), result: okResult(0, true) }]), "second");
});

test("resolve: ohne angemeldeten Haken wird sofort geprüft (Mathe, Informatik), mit Haken gilt er", () => {
  const before = lueckenResolve();
  const fake = (): ResolveOutcome => ({ inputs: [] });
  registerLuecken({ resolve: fake });
  assert.equal(lueckenResolve(), fake);
  registerLuecken({ resolve: before });
  assert.equal(lueckenResolve(), before);
});

const job = (outcome: ResolveOutcome | Error): Pick<ResolveJob, "run"> => ({ run: async () => { if (outcome instanceof Error) throw outcome; return outcome; } });
const snapshotOf = (inputs: unknown) => JSON.stringify(inputs);

test("settleResolve: Antwort gilt, wenn Eingabe und Schritt gleich geblieben sind", async () => {
  const inputs = [{ kind: "number", text: "5" }];
  const settled = await settleResolve(job({ inputs: [{ kind: "number", text: "5" }] as GapInput[] }), snapshotOf(inputs), () => true, () => ({ mode: "edit", inputs }));
  assert.equal(settled.kind, "done");
  const hint = await settleResolve(job({ inputs: [] as GapInput[], hint: "Schreib nur den Namen." }), snapshotOf(inputs), () => true, () => ({ mode: "edit", inputs }));
  assert.equal(hint.kind, "hint");
});

test("settleResolve: veraltete Antworten werden verworfen (geänderte Eingabe, anderer Schritt, Fehler, schon beantwortet)", async () => {
  const inputs = [{ kind: "number", text: "5" }];
  const ok = { inputs: [] as GapInput[] };
  // das Kind hat inzwischen etwas anderes eingetippt
  assert.equal((await settleResolve(job(ok), snapshotOf(inputs), () => true, () => ({ mode: "edit", inputs: [{ kind: "number", text: "6" }] }))).kind, "stale");
  // der Schritt ist nicht mehr offen
  assert.equal((await settleResolve(job(ok), snapshotOf(inputs), () => true, () => ({ mode: "done", inputs }))).kind, "stale");
  // der Auftrag scheitert
  assert.equal((await settleResolve(job(new Error("kaputt")), snapshotOf(inputs), () => true, () => ({ mode: "edit", inputs }))).kind, "stale");
  // Schritt gewechselt oder Ansicht geschlossen: nichts mehr anfassen
  assert.equal((await settleResolve(job(ok), snapshotOf(inputs), () => false, () => ({ mode: "edit", inputs }))).kind, "gone");
});

test("settleResolve: ruft den Auftrag genau einmal auf und meldet eine Antwort", async () => {
  let runs = 0;
  const slow: Pick<ResolveJob, "run"> = { run: async () => { runs += 1; await new Promise((resolve) => setTimeout(resolve, 5)); return { inputs: [] as GapInput[] }; } };
  const inputs: unknown[] = [];
  const first = settleResolve(slow, snapshotOf(inputs), () => true, () => ({ mode: "edit", inputs }));
  assert.equal((await first).kind, "done");
  assert.equal(runs, 1);
});
