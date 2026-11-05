// Werkstatt: Formfehler beim Speichern, Umwandlung von vec/mat/cases ohne Zeilenumbruch, Lösung im Aufgabentext, Grenzen
// – npx tsx --test server/tests/workshop-form.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { formErrors, testTemplate } from "@app/src/content/workshop/validate.ts";
import { convertFormula } from "../../../src/content/workshop/notation.ts";
import { renderLimitsProblem } from "@app/src/content/workshop/limits.ts";

const mk = (step: Record<string, unknown> = {}, intro: unknown[] = [{ t: "text", parts: ["S"] }], extra: Record<string, unknown> = {}) => ({
  format: 1, title: "T", description: "d", vars: { a: "randint(20, 90)", b: "randint(3, 9)" }, levels: { "1": { label: "x" } }, ...extra,
  task: { intro, steps: [{ instruction: "R", content: [{ t: "text", parts: ["x ", { gap: "number", answer: "{{a * b}}" }] }], hint: "h", explanation: "e", ...step }] },
});

test("Formfehler: falsche Grundformen werden gemeldet, inhaltliche Mängel nicht", () => {
  assert.deepEqual(formErrors(mk()), []);
  for (const bad of [
    mk({ instruction: 5 }), mk({ instruction: { x: 1 } }), mk({ instruction: [null] }), mk({ worked: [null] }),
    mk({ content: [{ t: "math", tex: "x", slots: "a" }] }), mk({ content: [{ t: "math", tex: "x", slots: [null, 5] }] }),
    { ...mk(), task: { intro: [], steps: [null] } }, mk({ hintShow: 5 }),
  ]) assert.ok(formErrors(bad).length > 0, JSON.stringify(bad).slice(0, 80));
  // leere Zellen in Tabellen sind erlaubt, fehlende Antworten sind kein Formfehler
  assert.deepEqual(formErrors(mk({ content: [{ t: "table", rows: [["a", null]] }] })), []);
  assert.deepEqual(formErrors(mk({ content: [{ t: "text", parts: ["x ", { gap: "number" }] }] })), []);
});

test("Typst vec/mat/cases in $…$ werden ohne Zeilenumbruch umgewandelt", () => {
  for (const f of ["vec(1, 2)", "mat(1, 2; 3, 4)", "cases(x \"wenn\" a, y \"sonst\")"]) assert.ok(!convertFormula(f, "tex").includes("\n"), f);
});

test("Lösung im Aufgabentext, Situation und Formel wird gewarnt", () => {
  const warn = (t: unknown) => testTemplate(t, { seeds: 10, varietyTries: 3 }).issues.some((i) => i.level === "warning" && /nennt vielleicht die Lösung/.test(i.message));
  assert.ok(warn(mk({ content: [{ t: "text", parts: ["Ergebnis: {{a * b}}"] }, { t: "text", parts: ["x ", { gap: "number", answer: "{{a * b}}" }] }] })));
  assert.ok(warn(mk({}, [{ t: "text", parts: ["Am Ende kommt {{a * b}} heraus."] }])));
  assert.ok(warn(mk({ content: [{ t: "math", tex: "{{a}} \\cdot {{b}} = {{a * b}}" }, { t: "text", parts: ["x ", { gap: "number", answer: "{{a * b}}" }] }] })));
  assert.ok(!warn(mk({ content: [{ t: "text", parts: ["Rechne {{a}} mal {{b}}. ", { gap: "number", answer: "{{a * b}}" }] }] })));
});

test("Typst: circ und Formeltext in Variablen, Klammern im Platzhalter", () => {
  const typst = (parts: unknown[], vars: Record<string, string> = { a: "randint(2, 9)" }) => ({ ...mk({ content: [{ t: "text", parts }, { t: "text", parts: ["x ", { gap: "number", answer: "{{a}}" }] }] }), notation: "typst", vars });
  const msgs = (t: unknown) => testTemplate(t, { seeds: 6, varietyTries: 6 }).issues.map((i) => i.message);
  assert.ok(msgs(typst(["Winkel $30^circ$."])).some((m) => /degree/.test(m)));
  assert.ok(msgs(typst(["Term $y = {{f}}$."], { a: "randint(2, 9)", f: "\"x^2 + 1\"" })).some((m) => /Formeltext in Variablen wird nicht umgewandelt/.test(m)));
  assert.ok(msgs(typst(["Text {{\"a{b\"}}"])).some((m) => /geschweifte Klammern/.test(m)));
});

test("Grenzen: Tabellenzeilen und Figur-Elemente", () => {
  assert.match(renderLimitsProblem({ t: "table", rows: new Array(3000).fill([["x"]]) }) ?? "", /Zeilen sind zu viele/);
  assert.match(renderLimitsProblem({ t: "figure", width: 5, height: 5, items: new Array(5000).fill({ k: "point", at: [1, 1] }) }) ?? "", /Elemente sind zu viele/);
  assert.equal(renderLimitsProblem({ t: "table", rows: [[["x"]]] }), null);
});
