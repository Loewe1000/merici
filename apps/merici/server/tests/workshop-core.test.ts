// Kern der Aufgaben-Werkstatt (src/content/workshop): Ausdrücke, Platzhalter, $if/$each, Prüflauf, Einhängen in den Katalog.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluate, syntaxError } from "@schule/luecken/src/content/workshop/expr.ts";
import { fill, instantiate, shapeErrors, type WorkshopTemplate } from "@schule/luecken/src/content/workshop/template.ts";
import { testTemplate } from "../../src/content/workshop/validate.ts";
import { renderLimitsProblem } from "../../src/content/workshop/limits.ts";
import { createRng } from "../../src/content/rng.ts";
import { getBlockDef, getBuiltinBlockDef, isReady, locateBlock, registerWorkshopBlock, toolFor, unregisterWorkshopBlock } from "../../src/content/index.ts";

const example = (): WorkshopTemplate => JSON.parse(readFileSync(new URL("../../../../packages/luecken/src/content/workshop/examples/prozentwert.json", import.meta.url), "utf8"));
const env = (entries: Record<string, unknown>) => new Map(Object.entries(entries)) as Map<string, never>;

test("Ausdrücke: Rechnen, Vorrang, Vergleiche, Texte, Listen", () => {
  const rng = createRng(1);
  assert.equal(evaluate("2 + 3 * 4 ^ 2", env({}), rng), 50);
  assert.equal(evaluate("-2^2", env({}), rng), -4);
  assert.equal(evaluate("0.1 + 0.2", env({}), rng), 0.3);
  assert.equal(evaluate("a · b − 1", env({ a: 3, b: 4 }), rng), 11);
  assert.equal(evaluate("a != b && b > 2 ? \"ja\" : \"nein\"", env({ a: 3, b: 4 }), rng), "ja");
  assert.equal(evaluate("a ≠ b und nicht (b ≤ 2)", env({ a: 3, b: 4 }), rng), true);
  assert.equal(evaluate("[1, 2, 3][2] + len([4, 5])", env({}), rng), 5);
  assert.equal(evaluate("\"Preis: \" + 3.5", env({}), rng), "Preis: 3,5");
  assert.equal(evaluate("ggT(12, 18) + kgV(4, 6)", env({}), rng), 18);
  assert.equal(evaluate("round(2.345, 2)", env({}), rng), 2.35);
  assert.equal(evaluate("fix(3.5, 2)", env({}), rng), "3,50");
  assert.equal(evaluate("signed(-3)", env({}), rng), "−3");
  assert.equal(evaluate("frac(1, 2.5)", env({}), rng), "\\frac{1}{2{,}5}");
  assert.equal(evaluate("sin(30)", env({}), rng), 0.5);
});

test("Ausdrücke: Zufall bleibt im Bereich und ist reproduzierbar", () => {
  const a = createRng(42), b = createRng(42);
  for (let i = 0; i < 200; i++) {
    const x = evaluate("randint(0.5, 5, 0.5)", env({}), a) as number;
    assert.ok(x >= 0.5 && x <= 5 && Number.isInteger(x * 2));
    assert.equal(evaluate("randint(0.5, 5, 0.5)", env({}), b), x);
  }
  assert.deepEqual(evaluate("sort(sample(range(1, 5), 5))", env({}), createRng(3)), [1, 2, 3, 4, 5]);
});

test("Ausdrücke: verständliche Fehler, kein Zugriff auf JavaScript", () => {
  const rng = createRng(1);
  assert.throws(() => evaluate("x + 1", env({}), rng), /Unbekannte Variable „x“/);
  assert.throws(() => evaluate("a = 1", env({ a: 1 }), rng), /==/);
  assert.throws(() => evaluate("1 / 0", env({}), rng), /Division durch 0/);
  assert.throws(() => evaluate("constructor(1)", env({}), rng), /Unbekannte Funktion/);
  assert.throws(() => evaluate("toString(1)", env({}), rng), /Unbekannte Funktion/);
  assert.throws(() => evaluate("process", env({}), rng), /Unbekannte Variable/);
  assert.equal(syntaxError("(1 + 2"), "„)“ erwartet in „(1 + 2“");
  assert.equal(syntaxError("pick(1, 2)"), null);
});

test("Platzhalter: ganzer Wert wird Zahl, im Text deutsch, in TeX mit {,}; $if und $each", () => {
  const values = env({ a: 3, b: 0.5 });
  const out = fill({
    answer: "{{a / 2}}",
    text: "Preis {{b}} €, {{a * -1}}",
    tex: "\\frac{{{a}}}{{{b}}}",
    list: [{ $each: "range(1, a)", as: "k", do: "Zeile {{k}} ({{i}})" }, { $if: "a > 5", x: 1 }, { $if: "a < 5", y: "{{a}}" }],
  }, values, createRng(1)) as Record<string, unknown>;
  assert.equal(out.answer, 1.5);
  assert.equal(out.text, "Preis 0,5 €, −3");
  assert.equal(out.tex, "\\frac{3}{0{,}5}");
  assert.deepEqual(out.list, ["Zeile 1 (0)", "Zeile 2 (1)", "Zeile 3 (2)", { y: 3 }]);
});

test("Vorlage: Formprüfung meldet fehlende Teile", () => {
  assert.deepEqual(shapeErrors(example()), []);
  assert.ok(shapeErrors({ format: 1, title: "x", levels: { 1: {}, 3: {} } }).some((e) => e.includes("lückenlos")));
  assert.ok(shapeErrors({ format: 1, title: "x", levels: { 1: {} } }).some((e) => e.includes("keine Aufgabe")));
  assert.ok(shapeErrors([]).length > 0);
});

test("Vorlage: Beispiel besteht den Prüflauf mit genug Varianz", () => {
  const report = testTemplate(example());
  assert.equal(report.ok, true, JSON.stringify(report.issues));
  assert.equal(report.samples.length, 3);
  for (const v of report.variety) assert.ok(v.distinct >= 60, `Stufe ${v.level}: ${v.distinct}`);
});

test("Vorlage: Prüflauf findet falsche Lösung, Fehlerwert = Lösung und Platzhalter-Fehler", () => {
  const broken = example();
  const step = (broken.task!.steps[0] as { content: { parts: Record<string, unknown>[] }[] });
  const gap = step.content[0].parts[1];
  delete (gap.mistakes as Record<string, unknown>[])[0].$if;
  const report = testTemplate(broken);
  assert.equal(report.ok, false);
  assert.ok(report.issues.some((i) => /gilt als richtig|richtige Antwort/.test(i.message)));
  const typo = example();
  typo.vars!.W = "G * q / 100";
  assert.ok(testTemplate(typo).issues.some((i) => /^Unbekannte Variable „q“ in „G \* q \/ 100“/.test(i.message)));
  const impossible = example();
  impossible.where = ["G < 0"];
  assert.ok(testTemplate(impossible).issues.some((i) => /keine passenden Zufallszahlen\. Am häufigsten scheitert Bedingung 1 \(„G < 0“\)/.test(i.message)));
});

test("Vorlage: instantiate liefert eine Aufgabe mit echten Zahlen", () => {
  const task = instantiate(example(), 2, createRng(5));
  const json = JSON.stringify(task);
  assert.ok(!json.includes("{{"));
  assert.equal(typeof (task.steps[0].content[0] as { parts: { answer?: unknown }[] }).parts[1].answer, "number");
});

test("Einhängen: neue Übung erscheint im Katalog, Ersatz überschreibt nur den Generator", () => {
  const anySection = locateBlock("daten-urliste-strichliste")!.section.id;
  assert.equal(registerWorkshopBlock({ id: "w-test1", sectionId: anySection, template: example() }), null);
  assert.ok(isReady("w-test1"));
  assert.equal(locateBlock("w-test1")!.block.title, "Prozentwerte im Alltag berechnen");
  assert.equal(locateBlock("w-test1")!.section.blocks.at(-1)!.id, "w-test1");
  unregisterWorkshopBlock("w-test1");
  assert.equal(locateBlock("w-test1"), undefined);
  assert.equal(isReady("w-test1"), false);
  assert.ok(registerWorkshopBlock({ id: "w-test2", sectionId: "gibt-es-nicht", template: example() })?.includes("gibt es nicht"));
  // Ersatz: Titel und Platz bleiben, Generator wechselt, beim Herausnehmen kommt der eingebaute zurück
  const builtin = getBuiltinBlockDef("daten-urliste-strichliste")!;
  registerWorkshopBlock({ id: "daten-urliste-strichliste", sectionId: null, template: example() });
  assert.notEqual(getBlockDef("daten-urliste-strichliste"), builtin);
  const original = getBuiltinBlockDef("daten-urliste-strichliste") && "Strichliste";
  assert.ok(original);
  unregisterWorkshopBlock("daten-urliste-strichliste");
  assert.equal(getBlockDef("daten-urliste-strichliste"), builtin);
  assert.notEqual(locateBlock("daten-urliste-strichliste")!.block.title, "Prozentwerte im Alltag berechnen");
});

test("Schreibweise: Typst-Vorlage wird erzeugt wie TeX, Umschalten in beide Richtungen verlustfrei", async () => {
  const { convertTemplate, convertFormula } = await import("@schule/luecken/src/content/workshop/notation.ts");
  const typst: WorkshopTemplate = {
    format: 1, title: "Brüche addieren", notation: "typst",
    vars: { a: "randint(1, 8)", b: "randint(2, 9)", c: "randint(1, 8)" }, where: ["a < b", "c < b"], levels: { 1: {} },
    task: { steps: [{ instruction: "Addiere $frac({{a}}, {{b}}) + frac({{c}}, {{b}})$.", content: [{ t: "math", tex: "frac({{a}}, {{b}}) + frac({{c}}, {{b}}) = frac(slot(0), {{b}})", slots: [{ gap: "number", answer: "{{a + c}}" }] }], hint: "Gleiche Nenner: Zähler addieren.", explanation: "$frac({{a + c}}, {{b}})$" }] },
  };
  assert.equal(testTemplate(typst).ok, true);
  const task = instantiate(typst, 1, createRng(3));
  assert.match((task.steps[0].content[0] as { tex: string }).tex, /^\\frac\{\d\}\{\d\} \+ \\frac\{\d\}\{\d\} = \\frac\{\\slot\{0\}\}\{\d\}$/);
  assert.match(task.steps[0].instruction, /^Addiere \$\\frac/);
  const tex = convertTemplate(typst, "tex");
  assert.equal(tex.notation, undefined);
  assert.equal(testTemplate(tex).ok, true);
  assert.equal((convertTemplate(tex, "typst").task!.steps[0] as { content: { tex: string }[] }).content[0].tex, "{{a}}/{{b}} + {{c}}/{{b}} = slot(0)/{{b}}");
  assert.equal(convertFormula("\\frac{3}{4}+1{,}5 = \\slot{0}", "typst"), "3/4 + 1,5 = slot(0)");
  assert.equal(convertFormula("3/4 + 1,5 = slot(0)", "tex"), "\\frac{3}{4} + 1{,}5 = \\slot{0}");
});

const base = (task: unknown, extra: Partial<WorkshopTemplate> = {}): WorkshopTemplate => ({ format: 1, title: "Test", levels: { 1: {} }, vars: { a: "randint(2, 99)" }, task: task as WorkshopTemplate["task"], ...extra });
const step = (content: unknown[], more: Record<string, unknown> = {}) => ({ steps: [{ instruction: "Rechne.", content, hint: "Denk nach.", explanation: "So.", ...more }] });
const numGap = (answer: unknown, more: Record<string, unknown> = {}) => ({ t: "text", parts: ["x = ", { gap: "number", answer, ...more }] });

test("Budget: aufwendige Vorlagen brechen schnell mit verständlicher Meldung ab (kein Hängen des Servers)", () => {
  const nested = base(step([{ $each: "r", as: "x", do: { t: "text", parts: [{ $each: "r", as: "y", do: "{{x*y}} " }] } }, numGap("{{a}}")]), { vars: { a: "1", r: "range(1, 1000)" } });
  const doubling: Record<string, string> = { a: "1", l0: "[1,2,3,4,5,6,7,8]" };
  for (let i = 1; i <= 22; i++) doubling[`l${i}`] = `l${i - 1} + l${i - 1}`;
  for (const t of [nested, base(step([numGap("{{a}}")]), { vars: doubling }), base(step([numGap("{{a}}")]), { vars: { a: "1", p: "isprime(999999999989)" } })]) {
    // Rechenzeit des Prozesses statt Wandzeit: der Abbruch hängt am Schrittbudget, nicht an der Last anderer Programme
    const cpu = process.cpuUsage();
    assert.throws(() => instantiate(t, 1, createRng(1)), /zu aufwendig|zu groß|höchstens/);
    const report = testTemplate(t);
    assert.equal(report.ok, false);
    const used = process.cpuUsage(cpu);
    const ms = (used.user + used.system) / 1000;
    assert.ok(ms < 5000, `${Math.round(ms)} ms Rechenzeit`);
  }
});

test("Zufall: $shuffle mischt Auswahl, Ankreuzen, Sortieren, Zuordnen samt Antworten und Fehlerhinweisen", () => {
  const t = base({ steps: [{ instruction: "Wähle.", hint: "h", explanation: "e", content: [
    { t: "text", parts: ["{{a}} ist ", { gap: "select", $shuffle: true, options: ["gerade", "ungerade", "null"], answer: "{{a % 2}}", mistakes: [{ option: "{{1 - a % 2}}", message: "Schau auf die letzte Ziffer." }] }] },
    { t: "choice", $shuffle: true, options: ["A", "B", "C", "D"], answer: [1, 3], multiple: true },
    { t: "sort", $shuffle: true, items: ["1", "2", "3", "4"], answer: [0, 1, 2, 3], direction: "aufsteigend" },
    { t: "match", $shuffle: true, left: ["½", "¼"], right: ["50 %", "25 %"], answer: [0, 1] },
  ] }] });
  assert.equal(testTemplate(t).ok, true, JSON.stringify(testTemplate(t).issues));
  const firsts = new Set<string>();
  for (let seed = 1; seed < 40; seed++) {
    const task = instantiate(t, 1, createRng(seed));
    const [text, choice, sort, match] = task.steps[0].content as never as [{ parts: [string, { options: string[]; answer: number; mistakes: { option: number }[] }] }, { options: string[]; answer: number[] }, { items: string[]; answer: number[] }, { right: string[]; answer: number[] }];
    const sel = text.parts[1];
    const a = Number(text.parts[0].split(" ")[0]);
    assert.equal(sel.options[sel.answer], a % 2 ? "ungerade" : "gerade");
    assert.notEqual(sel.mistakes[0].option, sel.answer);
    assert.deepEqual(choice.answer.map((i) => choice.options[i]).sort(), ["B", "D"]);
    assert.deepEqual(sort.answer.map((i) => sort.items[i]), ["1", "2", "3", "4"]);
    assert.deepEqual(match.answer.map((i) => match.right[i]), ["50 %", "25 %"]);
    firsts.add(sel.options[0]);
  }
  assert.ok(firsts.size > 1, "Optionen werden gemischt");
});

test("Stufen-Variablen ersetzen an Ort und Stelle (abhängige Werte neu), Hilfsmittel, Kommentare, Textfeld-Platzhalter bleiben Text", () => {
  const t = base(step([numGap("{{c}}")], { instruction: "Rechne {{a}} · 10.", explanation: "{{c}}" }), { vars: { "// Hinweis": "egal", a: "randint(1, 9)", c: "a * 10" }, levels: { 1: {}, 2: { vars: { a: "randint(11, 19)" } } }, tools: { 2: "wtr" } });
  assert.equal(testTemplate(t).ok, true, JSON.stringify(testTemplate(t).issues));
  for (const level of [1, 2] as const) {
    const task = instantiate(t, level, createRng(level));
    const a = Number(/Rechne (\d+)/.exec(task.steps[0].instruction)![1]);
    assert.ok(level === 1 ? a < 10 : a > 10);
    assert.equal((task.steps[0].content[0] as { parts: { answer: number }[] }).parts[1].answer, a * 10);
    assert.equal(task.steps[0].explanation, String(a * 10));
  }
  registerWorkshopBlock({ id: "w-tools", sectionId: locateBlock("daten-urliste-strichliste")!.section.id, template: t });
  try {
    assert.equal(toolFor("w-tools", 1), "none");
    assert.equal(toolFor("w-tools", 2), "wtr");
  } finally { unregisterWorkshopBlock("w-tools"); }
});

test("Prüflauf: Tippfehler in Feldnamen, unbekannte Darstellung, Feld in der Situation, Minus ohne signed, fremdes Bild, \\class, Lösung im Tipp", () => {
  const issues = (t: WorkshopTemplate) => testTemplate(t).issues.map((i) => `${i.level}: ${i.message}`).join("\n");
  assert.match(issues(base(step([numGap("{{a}}", { untt: "€" })]))), /error: Zahlenfeld: unbekanntes Feld „untt“ – meintest du „unit“\?/);
  assert.match(issues(base(step([{ t: "zzz" }, numGap("{{a}}")]))), /error: Unbekannte Darstellung „zzz“/);
  assert.match(issues(base({ intro: [numGap(1)], ...step([numGap("{{a}}")]) })), /error: Die Situation \(intro\) darf kein Feld enthalten/);
  assert.match(issues(base(step([numGap("{{-a}}")]))), /error: Die Antwort .* ist negativ, das Zahlenfeld erlaubt aber kein Minus .* \(in \d+ von \d+ Probeaufgaben\)/);
  assert.match(issues(base(step([{ t: "image", src: "https://example.org/x.png", alt: "Bild" }, numGap("{{a}}")]))), /error: Bild: src muss ein Werkstatt-Bild sein/);
  assert.match(issues(base(step([{ t: "math", tex: "\\class{tryout-layer}{x} = \\slot{0}", slots: [{ gap: "number", answer: "{{a}}" }] }]))), /error: \\class und \\data/);
  assert.match(issues(base(step([numGap("{{a * 100}}")], { hint: "Das Ergebnis ist {{a * 100}}." }))), /warning: Tipp nennt vielleicht die Lösung/);
  assert.match(issues(base(step([numGap("{{a}}", { mistakes: [{ val: 3, message: "x" }] })]))), /Typischer Fehler 1: unbekanntes Feld „val“ – meintest du „value“\?[\s\S]*Fehlerwert \(value\) fehlt/);
  assert.match(issues(base(step([{ t: "text", parts: ["x = ", { gap: "select", options: ["a", "b"], answer: 0, mistakes: [{ option: 0, message: "falsch" }] }] }]))), /error: Typischer Fehler 1 zeigt auf die richtige Option „a“/);
  // nur eine Aufgabe → Fehler (nicht freigabefähig)
  assert.match(issues(base(step([numGap(5)]), { vars: {} })), /error: Nur 1 verschiedene Aufgabe – /);
});

test("Ausdrücke: große Zahlen bleiben ganz, kaufmännisches Runden, Polynome, verständliche Schreibfehler", () => {
  const rng = createRng(2);
  for (let i = 0; i < 300; i++) assert.ok(Number.isInteger(evaluate("randint(1000000000, 99999999999)", env({}), rng)));
  assert.equal(evaluate("63734 * 1000003", env({}), rng), 63734191202);
  assert.equal(evaluate("round(-2.5)", env({}), rng), -3);
  assert.equal(evaluate("round(1.005, 2)", env({}), rng), 1.01);
  assert.equal(evaluate("fix(2.675, 2)", env({}), rng), "2,68");
  assert.equal(evaluate("poly([2, -3, 1])", env({}), rng), "2x² − 3x + 1");
  assert.equal(evaluate("poly([-1, 0, 1], \"t\")", env({}), rng), "−t² + 1");
  assert.throws(() => evaluate("2a", env({ a: 1 }), rng), /fehlt das Malzeichen/);
  assert.throws(() => evaluate("1,5 + a", env({ a: 1 }), rng), /mit Punkt schreiben: 1\.5/);
  assert.throws(() => evaluate("sqrt(-1)", env({}), rng), /nicht definiert/);
});

test("Runde 2: große Zahlen, Rauschen, Winkel, Typst-Umbrüche/Exponenten/Einheiten, Tippfehler oben, Pflichtfelder, Namen", async () => {
  const { convertFormula } = await import("@schule/luecken/src/content/workshop/notation.ts");
  const rng = createRng(1);
  assert.throws(() => evaluate("len(range(10000000000000000, 10000000000000002))", env({}), rng), /zu groß|zu viele Stellen/);
  assert.throws(() => evaluate("len(range(2^53, 2^53 + 2))", env({}), rng), /zu groß/);
  assert.throws(() => evaluate("tan(90)", env({}), rng), /nicht definiert/);
  assert.throws(() => evaluate("root(-4, 2)", env({}), rng), /nicht definiert/);
  assert.equal(evaluate("cos(90)", env({}), rng), 0);
  assert.equal(evaluate("1 und 0", env({}), rng), false);
  const filled = fill({ text: "{{sin(45)^2}} und {{sqrt(2)^2}}", answer: "{{sin(45)^2}}", tex: "{{a}}" }, env({ a: 2.5 }), rng) as Record<string, unknown>;
  assert.deepEqual(filled, { text: "0,5 und 2", answer: 0.5, tex: "2{,}5" });
  const aligned = String.raw`\begin{aligned}a&=b \\ c&=d\end{aligned}`;
  assert.match(convertFormula(convertFormula(aligned, "typst"), "tex"), /\\begin\{aligned\}[\s\S]*a &= b \\\\[\s\S]*c &= d[\s\S]*\\end\{aligned\}/);
  assert.equal(convertFormula("x^({{n}})", "tex"), "x^{{{n}}}");
  assert.equal(convertFormula(String.raw`3\,\text{cm}`, "typst"), '3 thin "cm"');
  assert.equal(convertFormula('3 "cm"', "tex"), String.raw`3\,\text{cm}`);
  assert.throws(() => convertFormula("x^{2}", "tex"), /runden Klammern/);
  assert.throws(() => convertFormula(String.raw`\frac{1}{2}`, "tex"), /steht TeX/);
  const issues = (t: unknown) => testTemplate(t).issues.map((i) => `${i.level}: ${i.message}`).join("\n");
  assert.match(issues({ ...base(step([numGap("{{a}}")])), wher: ["a > 1"] }), /Unbekanntes Feld „wher“ in der Vorlage – meintest du „where“\?/);
  assert.match(issues(base({ steps: [{ content: [numGap("{{a}}")], hint: "h" }] })), /Arbeitsauftrag \(instruction\) fehlt[\s\S]*Kurze Lösung \(explanation\) fehlt/);
  assert.doesNotMatch(issues(base({ steps: [{ content: [numGap("{{a}}")], hint: "h" }] })), /Cannot read|is not a function/);
  assert.match(issues(base(step([{ t: "text", parts: ["x ", { gap: "select", options: ["a", "b"], answer: 0, mistakes: [{ value: 1, message: "m" }] }] }]))), /unbekanntes Feld „value“/);
  assert.match(issues(base(step([numGap("{{a}}")], { hintShow: [numGap(1)] }))), /Tipp-Bild \(hintShow\) darf kein Feld enthalten/);
  assert.match(issues(base(step([numGap("{{a}}")], { instruction: "Tim rechnet." }))), /warning: Der Name „Tim“ steht fest im Text/);
  // Fehler in zwei Schritten erscheinen beide
  const two = base({ steps: [0, 1].map(() => ({ instruction: "i", hint: "h", explanation: "e", content: [numGap("{{a}}", { untt: "€" })] })) });
  assert.equal(testTemplate(two).issues.filter((i) => /untt/.test(i.message)).length, 2);
});

test("Prüflauf: Stellenwerttafel (rows ohne Tabellenzellen) ist gültig", () => {
  const t = base(step([{ t: "placevalue", columns: ["H", "Z", "E"], rows: [["{{a // 100 }}", null, { gap: "number", answer: "{{a % 10}}" }]] }]));
  (t.vars as Record<string, string>).a = "randint(100, 999)";
  (t.task!.steps[0] as { content: { rows: unknown[][] }[] }).content[0].rows = [["{{floor(a / 100)}}", "{{floor(a / 10) % 10}}", { gap: "number", answer: "{{a % 10}}" }]];
  const report = testTemplate(t);
  assert.ok(!report.issues.some((i) => /Zelle 1 muss eine Liste sein/.test(i.message)), JSON.stringify(report.issues));
});

test("Runde 3: Umschalten nach Typst nur verlustfrei, Antwort-Indizes, Bedingungen, reservierte Namen, $each-Tippfehler", async () => {
  const { toTypstVerified, convertFormula } = await import("@schule/luecken/src/content/workshop/notation.ts");
  for (const f of [String.raw`O \sim r^2`]) assert.throws(() => toTypstVerified(f), /nicht verlustfrei/);
  // T_{\max} / x_max: Typst kennt max und min als Operatoren – kein Fehler
  assert.equal(toTypstVerified(String.raw`T_{\max}`), "T_max");
  // Ableitungsstriche, ≠ und Abstände gehen inzwischen verlustfrei
  for (const f of [String.raw`f''(x) = 0`, String.raw`x \neq y`, String.raw`324\,687`, String.raw`x\;\Rightarrow\;y`]) assert.doesNotThrow(() => toTypstVerified(f), f);
  assert.equal(toTypstVerified(String.raw`\frac{\slot{0}}{{{b}}} = 1{,}5`), "slot(0)/{{b}} = 1,5");
  assert.match(convertFormula("vec(1,2,3)", "tex"), /1 \\\\ 2 \\\\ 3/);
  assert.equal(convertFormula("T_max + x_(min)", "tex"), String.raw`T_{\max} + x_{\min}`);
  assert.throws(() => convertFormula("T_abc", "tex"), /Anführungszeichen/);
  const issues = (t: unknown) => testTemplate(t).issues.map((i) => `${i.level}: ${i.message}`).join("\n");
  assert.match(issues(base(step([{ t: "text", parts: ["x ", { gap: "select", options: ["<", ">"], answer: ">" }] }]))), /Auswahl: Die richtige Antwort muss die Nummer/);
  assert.match(issues(base(step([{ t: "choice", $shuffle: true, options: ["a", "b", "c"], answer: [7] }, numGap("{{a}}")]))), /Ankreuzen: Die Nummer 7 gibt es nicht – es gibt nur die Optionen 0–2/);
  assert.match(issues(base(step([{ t: "match", $shuffle: true, left: ["a", "b"], right: ["1", "2"], answer: [1, 5] }, numGap("{{a}}")]))), /Zuordnen: Die Nummer 5 gibt es nicht – es gibt nur/);
  assert.match(issues(base(step([{ t: "choice", options: ["a", "b"], answer: [0] }, numGap("{{a}}")]))), /warning: Ankreuzen: Der Haken „bei jeder Aufgabe mischen“ ist aus/);
  assert.match(issues(base(step([numGap("{{a}}")]), { where: ["a"] })), /Bedingung muss wahr oder falsch ergeben/);
  assert.match(issues(base(step([numGap("{{a}}")]), { vars: { a: "randint(2, 99)", pi: "3" } })), /„pi“ ist schon vergeben/);
  assert.match(issues(base(step([{ t: "table", head: [["x"]], rows: [{ $each: "range(1, 3)", as: "k", dot: [["{{k}}"]] }] }, numGap("{{a}}")]))), /Unbekanntes Feld „dot“ bei der Wiederholung \(\$each\) – meintest du „do“\?/);
  assert.match(issues(base({ steps: [{ instruction: "i", hint: "h", explanation: "e" }] })), /Schritt 1: Der Inhalt \(content, eine Liste von Darstellungen\) fehlt/);
  assert.equal(evaluate("isint(sqrt(2)^2)", env({}), createRng(1)), true);
  assert.throws(() => evaluate("(2)(3)", env({}), createRng(1)), /Malzeichen/);
});

test("Runde 3 Sicherheit: Textfunktionen und Gesamtgröße sind begrenzt (auch versteckt hinter $if)", () => {
  const s19 = "x".repeat(19000);
  const t = base(step([{ $if: "randint(1, 400) == 1", t: "text", parts: ["{{join(range(1, 1001), s)}}"] }, numGap("{{a}}")]), { vars: { a: "randint(2, 99)", s: JSON.stringify(s19) } });
  const started = Date.now();
  let failures = 0;
  for (let seed = 1; seed <= 400; seed++) { try { instantiate(t, 1, createRng(seed)); } catch (error) { failures++; assert.match((error as Error).message, /zu lang|zu aufwendig/); } }
  assert.ok(failures >= 1);
  assert.ok(Date.now() - started < 3000, `${Date.now() - started} ms`);
  assert.throws(() => instantiate(base(step([{ $each: "range(1, 300)", as: "k", do: { t: "text", parts: ["{{len(join(range(1, 1001), s))}}"] } }, numGap("{{a}}")]), { vars: { a: "1", s: JSON.stringify(s19) } }), 1, createRng(1)), /zu lang|zu aufwendig/);
});

test("Werkstatt-Aufgaben tragen ihren Zufallsstart; taskFromSeed erzeugt genau dieselbe Aufgabe (für Meldungen)", async () => {
  const { generateTask: gen, taskFromSeed } = await import("../../src/content/index.ts");
  const { templateBlockDef } = await import("@schule/luecken/src/content/workshop/template.ts");
  const def = templateBlockDef("w-seed", example());
  const rng = createRng(77);
  for (let i = 0; i < 20; i++) {
    const task = gen(def, 2, rng);
    assert.equal(typeof task.seed, "number");
    const again = taskFromSeed(def, 2, task.seed!);
    assert.equal(again.key, task.key);
    assert.deepEqual(again.steps, task.steps);
  }
  // eingebaute Übungen bekommen keinen Zufallsstart (Schlüssel bleiben gleich)
  assert.equal(gen(getBuiltinBlockDef("daten-urliste-strichliste")!, 1, createRng(1)).seed, undefined);
});

test("Runde 4: Typst-Kommas in Funktionen, Text-Sonderzeichen, $if neben $each, Kettenvergleich, Kommazahl-Antworten, nested-Mischen", async () => {
  const { convertFormula } = await import("@schule/luecken/src/content/workshop/notation.ts");
  assert.equal(convertFormula("frac(1,2) + 3", "tex"), String.raw`\frac{1}{2} + 3`);
  assert.equal(convertFormula('20 "%"', "tex"), String.raw`20\,\text{\%}`);
  assert.throws(() => evaluate("0 < a < 10", env({ a: 5 }), createRng(1)), /nicht verketten/);
  assert.equal(evaluate("mod(0.3, 0.1)", env({}), createRng(1)), 0);
  const rows = fill([{ $each: "range(1, 3)", as: "x", $if: "x != 2", do: "{{x}}" }], env({}), createRng(1));
  assert.deepEqual(rows, [1, 3]);
  const issues = (t: unknown) => testTemplate(t).issues.map((i) => `${i.level}: ${i.message}`).join("\n");
  assert.match(issues(base(step([numGap("{{a / 3}}", { decimal: true })]), { vars: { a: "pick(1, 2, 4, 5, 7, 8, 10, 11)" } })), /gültige Nachkommastellen .*so tippt das kein Kind/);
  assert.match(issues(base(step([{ t: "match", $shuffle: true, layout: "nested", left: ["2"], right: ["ℕ", "ℤ"], answer: [0] }, numGap("{{a}}")]))), /Mischen \(\\"\$shuffle\\"\) geht nicht beim Mengendiagramm|"\$shuffle"\) geht nicht beim Mengendiagramm/);
  assert.match(issues(base(step([{ t: "text", parts: ["x ", { gap: "term" }] }]))), /Termfeld: Die richtige Antwort \(answer\) fehlt/);
  assert.doesNotMatch(issues(base(step([{ t: "text", parts: ["x ", { gap: "term" }] }]))), /Cannot read|is not a function|is not iterable/);
  assert.match(issues(base(step([{ t: "text", parts: ["x ", { gap: "select", options: ["a", "a"], answer: 0 }] }]))), /zwei Optionen sind gleich/);
  assert.match(issues(base(step([numGap("{{a}}")]), { where: "a > 1" } as never)), /Bedingungen \(where\) müssen eine Liste/);
});

test("Runde 7: Vorzeichen-Fallen, große/kleine Zahlen, Cent-Lecks, klare Meldungen statt Rohtexte", async () => {
  const { textNum, mathNum } = await import("@schule/luecken/src/content/workshop/expr.ts");
  const { friendly } = await import("../../src/content/workshop/validate.ts");
  const all = (t: unknown) => testTemplate(t).issues.map((i) => `${i.level}: ${i.message}`).join("\n");
  const neg = { vars: { a: "randint(-5, -2)", b: "randint(2, 9)" } };
  // 1. Doppelvorzeichen und negative Basis: ASCII-Minus, Formeln, Texte, Hinweis/Erklärung/Lösungsweg
  assert.match(all(base(step([{ t: "math", tex: "3 - {{a}} = \\slot{0}", slots: [{ gap: "number", answer: "{{b}}" }] }]), neg)), /Doppeltes Vorzeichen/);
  assert.match(all(base(step([{ t: "math", tex: "2 \\cdot {{a}} = \\slot{0}", slots: [{ gap: "number", answer: "{{b}}" }] }]), neg)), /Doppeltes Vorzeichen/);
  assert.match(all(base(step([{ t: "math", tex: "{{a}}^2 = \\slot{0}", slots: [{ gap: "number", answer: "{{b}}" }] }]), neg)), /Negative Zahl direkt vor einer Hochzahl.*Klammer/);
  for (const field of ["hint", "explanation", "instruction"]) assert.match(all(base(step([numGap("{{b}}")], { [field]: "Rechne 7 + {{a}} aus." }), neg)), /Doppeltes Vorzeichen/, field);
  assert.match(all(base(step([numGap("{{b}}")], { worked: [{ title: "x", text: "7 − {{a}} ist {{7 - a}}" }] }), neg)), /Doppeltes Vorzeichen/);
  assert.doesNotMatch(all(base(step([{ t: "math", tex: "x - {{b}}^2 + (-3)^2 = \\slot{0}", slots: [{ gap: "number", answer: "{{b}}" }] }]), neg)), /Doppeltes Vorzeichen|Hochzahl/);
  // 2. Zahlen ab 13 Stellen exakt, Winziges als Dezimalzahl
  assert.equal(mathNum(10 ** 14), "100\\,000\\,000\\,000\\,000");
  assert.equal(textNum(10 ** 14), "100\u202f000\u202f000\u202f000\u202f000");
  assert.equal(mathNum(123456789012345), "123\\,456\\,789\\,012\\,345");
  assert.equal(mathNum(1e-7), "0{,}0000001");
  assert.equal(textNum(-2.5e-8), "−0,000000025");
  assert.doesNotMatch(all(base(step([numGap("{{a * 10^13}}")]), { vars: { a: "randint(2, 9)" } })), /error/);
  assert.match(all(base(step([numGap("{{a / 10000000}}", { decimal: true })]), { vars: { a: "randint(1, 9)" } })), /kleiner als 0,000001/);
  // 3. Lecks mit Cent-Schreibweise
  assert.match(all(base(step([numGap("{{a * 20}}", { decimal: true })], { hint: "Richtig wäre {{fix(a * 20, 2)}} €" }), { vars: { a: "randint(2, 9)" } })), /nennt vielleicht die Lösung/);
  // 4. klare Meldungen
  const msg = (t: unknown) => testTemplate(t).issues.filter((i) => i.level === "error").map((i) => i.message).join("\n");
  assert.match(msg(base(step([numGap("{{a}}")], { hint: { $each: "[1, 2]", do: "x" } }))), /Wiederholung \(\$each\) darf nur als Listenelement stehen/);
  assert.match(msg(base(step([numGap("{{a}}"), null]))), /leer \(null\)/);
  const choice = (extra: Record<string, unknown>) => ({ t: "choice", options: ["a", "b", "c"], answer: [1], ...extra });
  assert.match(msg(base(step([choice({ answer: 1 })]))), /muss eine Liste von Nummern sein/);
  assert.doesNotMatch(msg(base(step([choice({ answer: 1 })]))), /is not a function/);
  assert.match(msg(base(step([choice({ answer: [7], $shuffle: true })]))), /Die Nummer 7 gibt es nicht – es gibt nur die Optionen 0–2/);
  assert.match(msg(base(step([choice({ answer: [1.5], $shuffle: true })]))), /Die Nummer 1\.5 gibt es nicht – es gibt nur die Optionen 0–2/);
  assert.match(msg(base(step([choice({ mistakes: [{ option: 7, message: "m" }] })]))), /Typischer Fehler 1: es gibt keine Option 7/);
  assert.match(msg(base(step([choice({ mistakes: [{ option: 7, message: "m" }], $shuffle: true })]))), /es gibt keine Option 7/);
  assert.match(msg(base(step([numGap("{{a}}", { mistakes: [{ value: "{{a}}", message: "falsch" }] })]))), /Typischer Fehler 1 hat den Fehlerwert \d+ – das ist die richtige Antwort/);
  assert.match(msg(base(step([{ t: "math", tex: "\\ggT(a,b) = \\slot{0}", slots: [{ gap: "number", answer: "{{a}}" }] }]))), /\\ggT kennt der Formelsatz nicht – schreibe \\operatorname\{ggT\}/);
  assert.match(friendly('Musterlösung wird nicht als richtig erkannt: [{"status":"empty"},{"status":"ok"}]')!, /Feld 1 von 2 bleibt leer/);
  assert.equal(friendly("Fehlerhinweis für die richtige Antwort"), null);
  assert.match(msg(base(step([numGap("{{a}}")]), { levels: { 1: { label: "x", tools: "wtr" } } } as never)), /tools gehört auf die oberste Ebene/);
  assert.doesNotMatch(msg(base(step([numGap("{{a}}")]), { foo: 1 } as never)), /meintest du/);
  // 5. Zuordnen, Sortieren, Ankreuzen
  const match = (extra: Record<string, unknown>) => ({ t: "match", left: ["a", "b"], right: ["x", "y"], answer: [0, 1], $shuffle: true, ...extra });
  assert.match(msg(base(step([match({ mistakes: [{ left: 0, right: 0, message: "m" }] })]))), /nennt die richtige Paarung/);
  assert.match(msg(base(step([match({ mistakes: [{ left: 0, right: 9, message: "m" }] })]))), /es gibt kein rechtes Element 9/);
  assert.match(msg(base(step([match({ left: ["a", "a"] })]))), /zwei linke Karten sind gleich/);
  assert.match(msg(base(step([choice({ options: ["a", "", "c"] })]))), /Option 2 ist leer/);
  const sort = (extra: Record<string, unknown>) => ({ t: "sort", items: ["1", "5", "3"], direction: "aufsteigend", answer: [0, 2, 1], $shuffle: true, ...extra });
  assert.doesNotMatch(all(base(step([sort({})]))), /passt (?:vermutlich )?nicht/);
  assert.match(all(base(step([sort({ answer: [1, 2, 0] })]))), /Richtung „aufsteigend“ passt vermutlich nicht zur Reihenfolge/);
  assert.match(all(base(step([sort({ direction: "vom größten zum kleinsten Wert" })]))), /passt vermutlich nicht zur Reihenfolge/);
  // nur eine Warnung (Heuristik aus dem Text), nie ein harter Fehler
  assert.doesNotMatch(msg(base(step([sort({ answer: [1, 2, 0] })]))), /Richtung/);
  assert.match(msg(base(step([sort({ mistakes: [{ order: [0, 2, 1], message: "m" }] })]))), /nennt die richtige Reihenfolge/);
  assert.match(msg(base(step([numGap("{{a}}", { decimal: true, round: 1.5 })]))), /Runden auf .* ganze Zahl von 0 bis 10/);
  assert.match(all(base(step([numGap("{{a}}")], { worked: [{ text: "x" }] }))), /Lösungsweg-Zeile 1 hat keinen Titel/);
  assert.match(msg(base(step([numGap("{{a}}")], { fullWay: "x" }))), /fullWay .* muss ein Objekt sein/);
  assert.match(msg(base(step([numGap("{{a}}")], { fullWay: { math: "x", steps: 5 } }))), /Zahl der Schritte \(steps\) muss eine ganze Zahl von 1 bis 1/);
  // 8. Kleinigkeiten
  assert.match(all(base(step([numGap("{{a}}")]), { title: 5 } as never)), /Titel \(title\) muss Text sein/);
  assert.match(all(base(step([numGap("{{a}}")]), { levels: { 1: { label: 3 } } } as never)), /Beschreibung der Stufe \(label\) muss Text sein/);
  assert.match(all(base(step([numGap("{{a}}")]), { vars: { a: "randint(2, 9)", b: "e + 1" } })), /„e“ in „e \+ 1“ ist die Eulersche Zahl/);
  assert.match(all(base(step([numGap("{{a}}")]), { vars: { a: true } } as never)), /Ausdruck als Text \(oder feste Zahl\)/);
  assert.equal(evaluate("signed(0)", env({}), createRng(1)), "0");
});

test("Runde 7: Typst ⇄ TeX – Zahlenlisten, f(1,5), Betrags-/Normstriche, Leerzeichen, Minus in Text", async () => {
  const { convertFormula, toTypstVerified } = await import("@schule/luecken/src/content/workshop/notation.ts");
  for (const [typst, tex] of [["1,2,3", "1, 2, 3"], ["(1,2,3)", "(1, 2, 3)"], ["A(1,2,3)", "A(1, 2, 3)"], ["1,234,567", "1, 234, 567"], ["1,5", "1{,}5"], ["f(1,5)", "f(1{,}5)"]]) {
    assert.equal(convertFormula(typst, "tex"), tex, typst);
    assert.doesNotMatch(convertFormula(typst, "tex"), /\d\.\s?\d/);
  }
  assert.equal(convertFormula("f(1,5)", "tex").length > 0 && convertFormula(convertFormula("f(1,5)", "tex"), "typst"), "f(1,5)");
  assert.equal(convertFormula("frac(1.5, 2)", "tex"), String.raw`\frac{1{,}5}{2}`);
  // Rundreise TeX → Typst → TeX
  for (const tex of [String.raw`3\ 4`, String.raw`a\,b`, String.raw`\left| x - 3 \right|`, String.raw`\|v\|`, "|x| + |y|", String.raw`x\,\text{cm}`]) {
    const back = convertFormula(toTypstVerified(tex), "tex");
    assert.equal(back.replace(/\\left\\\| v \\right\\\|/, String.raw`\|v\|`), tex, tex);
  }
  assert.equal(toTypstVerified("|x-3|"), "|x - 3|");
  assert.equal(convertFormula("abs(x - 3)", "tex"), String.raw`\left| x - 3 \right|`);
  assert.equal(convertFormula("lr(| x |)", "tex"), String.raw`\left| x \right|`);
  assert.match(convertFormula('"-5 m"', "tex"), /\\text\{−5 m\}/);
  assert.throws(() => convertFormula("ggT(12, 18)", "tex"), /op\("ggT"\)/);
  // Minus in \text{…} beim Einsetzen
  const out = fill({ tex: "x = \\text{{{a}} m}" }, env({ a: -3 }), createRng(1)) as { tex: string };
  assert.equal(out.tex, "x = \\text{−3 m}");
});

// ---------------------------------------------------------------------------------------------------------------------
// Reparaturrunde 8
const r8 = (steps: unknown[], extra: Record<string, unknown> = {}) => ({ format: 1, title: "T", vars: { a: "randint(2, 9)" }, levels: { 1: { label: "eins" } }, task: { intro: [{ t: "text", parts: ["Situation {{a}}."] }], steps }, ...extra });
const r8step = (content: unknown[], extra: Record<string, unknown> = {}) => ({ instruction: "Löse.", content, hint: "Denke nach.", explanation: "So geht es.", ...extra });
const r8issues = (template: unknown) => testTemplate(template, { seeds: 6, varietyTries: 10 }).issues;
const r8text = (template: unknown) => r8issues(template).map((i) => `${i.level}: ${i.message}`).join("\n");

test("Runde 8: Funktionen prüfen die Anzahl der Werte", () => {
  const rng = createRng(1);
  for (const src of ["sqrt(2,5)", "sin(1,5)", "floor(2,5)", "abs(1,2)", "ln(2,5)", "exp(1,5)", "round(2,567)", "sign(1,2)"]) assert.throws(() => evaluate(src, env({}), rng), /erwartet|Kommazahl|Punkt/, src);
  assert.throws(() => evaluate("sqrt(2,5)", env({}), rng), /sqrt erwartet 1 Wert.*Kommazahlen mit Punkt schreiben \(2\.5\)/);
  assert.equal(evaluate("sqrt(6.25)", env({}), rng), 2.5);
  assert.equal(evaluate("round(a / 3, 2)", env({ a: 10 }), rng), 3.33);
  assert.equal(evaluate("ggT(12, 18, 6)", env({}), rng), 6);
  assert.equal(evaluate("pick(1, 5) > 0", env({}), rng), true);
});

test("Runde 8: Sortieren – Richtung nur bei reiner Richtungsangabe, Mistakes, Karten", () => {
  const sort = (extra: Record<string, unknown>) => r8step([{ t: "sort", items: ["-5", "3", "-1"], answer: [0, 2, 1], direction: "aufsteigend", ...extra }]);
  // „nach dem Betrag“: Reihenfolge nach Betrag, kein Fehlalarm
  assert.doesNotMatch(r8text(r8([sort({ items: ["-5", "3", "-1"], answer: [2, 1, 0], direction: "aufsteigend nach dem Betrag" })])), /Richtung/);
  assert.doesNotMatch(r8text(r8([sort({ items: ["-5", "3", "-1"], answer: [2, 1, 0], direction: "aufsteigend nach dem Quadrat" })])), /Richtung/);
  // echte Richtung mit ASCII-Minus
  assert.doesNotMatch(r8text(r8([sort({})])), /Richtung/);
  assert.match(r8text(r8([sort({ answer: [1, 2, 0] })])), /Richtung „aufsteigend“ passt vermutlich nicht/);
  assert.match(r8text(r8([sort({ answer: [1, 2, 0], direction: "vom kleinsten zum größten" })])), /Richtung/);
  assert.match(r8text(r8([sort({ answer: [0, 2, 1], direction: "größte zuerst" })])), /Richtung/);
  assert.match(r8text(r8([sort({ items: ["1/2", "1/4", "3/4"], answer: [2, 0, 1], direction: "aufsteigend" })])), /Richtung/);
  // zwei verschiedene Fehlerhinweise: keine Warnung „denselben Fehlerwert“
  assert.doesNotMatch(r8text(r8([sort({ mistakes: [{ order: [1, 0, 2], message: "a" }, { order: [2, 1, 0], message: "b" }] })])), /denselben Fehlerwert/);
  assert.match(r8text(r8([sort({ mistakes: [{ order: [1, 0, 2], message: "a" }, { order: [1, 0, 2], message: "b" }] })])), /denselben Fehlerwert/);
  // order muss eine Permutation sein
  assert.match(r8text(r8([sort({ mistakes: [{ order: [1, 0], message: "a" }] })])), /Reihenfolge \(order\) muss jede Nummer von 0 bis 2 genau einmal enthalten/);
  assert.match(r8text(r8([sort({ mistakes: [{ order: [1, 1, 0], message: "a" }] })])), /Reihenfolge \(order\) muss jede Nummer/);
  // leere / doppelte Karten
  assert.match(r8text(r8([sort({ items: ["1", " ", "3"] })])), /Karte 2 ist leer/);
  assert.match(r8text(r8([sort({ items: ["1", "1 ", "3"] })])), /zwei Karten sind gleich/);
  const match = (extra: Record<string, unknown>) => r8step([{ t: "match", $shuffle: true, left: ["½", "¼"], right: ["50 %", "25 %"], answer: [0, 1], ...extra }]);
  assert.match(r8text(r8([match({ right: ["50 %", "50 %"] })])), /zwei rechte Karten sind gleich \(„50 %“\)/);
  assert.match(r8text(r8([match({ left: ["½", ""] })])), /Linke Karte 2 ist leer/);
  assert.match(r8text(r8([match({ mistakes: [{ left: 0, right: 1, message: "a" }, { left: 1, right: 0, message: "b" }] })])), /^(?![\s\S]*denselben Fehlerwert)/);
  assert.doesNotMatch(r8text(r8([r8step([{ t: "match", layout: "nested", left: ["1", "-2"], right: ["ℕ", "ℤ"], answer: [0, 1] }])])), /\$shuffle/);
  const choice = r8step([{ t: "choice", $shuffle: true, options: ["a", 5], answer: [0] }]);
  assert.match(r8text(r8([choice])), /Option 2 muss Text sein/);
});

test("Runde 8: Preise, Vorzeichen, negative Fehlerwerte", () => {
  assert.match(r8text(r8([r8step([{ t: "text", parts: ["Das Heft kostet 2,5 € und ", { gap: "number", answer: 3 }] }])])), /Geldbetrag „2,5 €“ hat 1 Nachkommastelle/);
  assert.doesNotMatch(r8text(r8([r8step([{ t: "text", parts: ["Das Heft kostet 2,50 € und 3 € ", { gap: "number", answer: 3 }] }])])), /Geldbetrag/);
  assert.match(r8text(r8([r8step([{ t: "math", tex: "3{,}5\\,\\text{€} = \\slot{0}", slots: [{ gap: "number", answer: 3 }] }])])), /Geldbetrag/);
  assert.match(r8text(r8([r8step([{ t: "text", parts: ["Rechne 5 : -3 und ", { gap: "number", answer: 3 }] }])])), /Doppeltes Vorzeichen/);
  assert.match(r8text(r8([r8step([{ t: "text", parts: ["Rechne 5 ± -3 und ", { gap: "number", answer: 3 }] }])])), /Doppeltes Vorzeichen/);
  assert.doesNotMatch(r8text(r8([r8step([{ t: "text", parts: ["Ergebnis: -3 ist ", { gap: "number", answer: 3 }] }])])), /Doppeltes Vorzeichen/);
  assert.match(r8text(r8([r8step([{ t: "text", parts: [{ gap: "number", answer: 3, mistakes: [{ value: -3, message: "Vorzeichen" }] }] }])])), /Fehlerwert −3 ist negativ/);
});

test("Runde 8: Formeln – Meldungen, eigene Befehle, Wörter, Typst-Besonderheiten", async () => {
  const f = (tex: string) => r8text(r8([r8step([{ t: "math", tex: `${tex} \\slot{0}`, slots: [{ gap: "number", answer: 3 }] }])]));
  assert.match(f("\\begin{pmatrix} 1 \\\\ 2"), /\\begin\{…\} wird nicht mit \\end\{…\} geschlossen/);
  assert.match(f("\\begin{pmatrix} 1 \\end{bmatrix}"), /\\begin\{pmatrix\} wird mit \\end\{bmatrix\} geschlossen/);
  assert.match(f("\\left( x"), /\\left\( hat kein passendes \\right\)/);
  assert.match(f("$x$"), /Dollarzeichen/);
  assert.match(f("\\includegraphics{x}"), /nicht erlaubt/);
  assert.doesNotMatch(f("\\includegraphics{x}"), /not trusted/);
  assert.match(f("\\newcommand{\\x}{y} \\x"), /Eigene Befehle/);
  assert.match(f("\\def\\x{y} \\x"), /Eigene Befehle/);
  assert.match(f("waagerechte Strecke = 3"), /Wörter in Formeln gehören in \\text/);
  assert.doesNotMatch(f("\\text{waagerechte Strecke} = 3"), /Wörter in Formeln/);
  assert.doesNotMatch(f("a b c = \\frac{1}{2}"), /Wörter in Formeln/);
  assert.match(f("\\begin{cases}\\end{cases}"), /Fallunterscheidung/);
  const t = (tex: string) => r8text(r8([r8step([{ t: "math", tex: `${tex} slot(0)`, slots: [{ gap: "number", answer: 3 }] }])], { notation: "typst" }));
  assert.match(t("#let x = 1"), /Typst-Befehle mit # \(#let/);
  assert.match(t("#sym.alpha"), /Typst-Befehle mit #/);
  // x^2^3 und a_b_c sind in Typst gültig (rechtsverschachtelt) und werden so gesetzt
  assert.doesNotMatch(t("x^2^3"), /error/);
  assert.doesNotMatch(t("a_b_c"), /error/);
  assert.match(t("slot(a)"), /braucht die Lücke eine Nummer/);
  assert.match(t("P_A(B)"), /P_A \(B\)/);
  assert.match(t("frac(1, 2"), /Klammer/);
});

test("Runde 8: Typst → TeX setzt Klammern um Brüche größer; Rundreise bleibt stabil", async () => {
  const { convertFormula, toTypstVerified, convertTemplate } = await import("@schule/luecken/src/content/workshop/notation.ts");
  assert.equal(convertFormula("f(1/2)", "tex"), String.raw`f\left(\frac{1}{2}\right)`);
  assert.equal(convertFormula("sin(1/2)", "tex"), String.raw`\sin\left(\frac{1}{2}\right)`);
  assert.equal(convertFormula("[a/b]", "tex"), String.raw`\left[\frac{a}{b}\right]`);
  assert.equal(convertFormula("{a/b}", "tex"), String.raw`\left\{\frac{a}{b}\right\}`);
  assert.equal(convertFormula("(sqrt(2))", "tex"), String.raw`\left(\sqrt{2}\right)`);
  assert.match(convertFormula("(sum_(k=1)^n k)", "tex"), /^\\left\(/);
  assert.equal(convertFormula("(a + b)", "tex"), "(a + b)");
  assert.equal(convertFormula("[1; 2)", "tex"), "[1; 2)");
  assert.equal(convertFormula("P(A divides B)", "tex"), String.raw`P\left(A \mid B\right)`);
  for (const tex of [String.raw`f\left(\frac{1}{2}\right)`, String.raw`\left(a \mid b\right)`, "(a + b)", String.raw`\sin\left(\frac{1}{2}\right)`]) assert.equal(convertFormula(toTypstVerified(tex), "tex"), tex, tex);
  // x^23 bleibt x²·3
  assert.equal(convertFormula(toTypstVerified("x^23"), "tex"), "x^2 3");
  // \dfrac/\tfrac gibt es in Typst nicht: Vorlage bleibt TeX
  assert.throws(() => toTypstVerified(String.raw`\dfrac{1}{2}`), /nur in TeX/);
  // Leerzeichen in „$ … $“ bleiben
  const tpl = { format: 1, title: "t", levels: { 1: {} }, task: { steps: [{ instruction: "A $ \\frac{1}{2} $ b", content: [] }] } } as unknown as WorkshopTemplate;
  assert.equal((convertTemplate(tpl, "typst").task!.steps[0] as { instruction: string }).instruction, "A $ 1/2 $ b");
});

test("Runde 8: Meldungen je Stufe und Beispiel-Vorlage ohne Hinweis", () => {
  const two = r8([r8step([{ t: "text", parts: ["Wert ", { gap: "number", answer: 3 }] }])], { levels: { 1: { label: "a" }, 2: { label: "b" } }, vars: { a: "pick(1, 2)" } });
  const report = testTemplate(two, { seeds: 3, varietyTries: 10 });
  assert.equal(report.issues.filter((i) => /verschiedene Aufgabe/.test(i.message)).length, 2, "je Stufe eine Vielfalt-Meldung");
  assert.deepEqual(testTemplate(example()).issues, []);
});

// ---------------------------------------------------------------------------------------------------------------------
// Reparaturrunde 9
const errorsOf = (template: unknown) => r8issues(template).filter((i) => i.level === "error").map((i) => i.message).join("\n");

test("Runde 9: Heuristiken warnen nur – Sortierrichtung „der Größe nach“, Typst-Wörter in TeX, Maschinenfelder", () => {
  const sort = (direction: string, answer: number[]) => r8([r8step([{ t: "sort", $shuffle: true, items: ["3", "1", "2"], answer, direction }])]);
  assert.doesNotMatch(r8text(sort("der Größe nach", [1, 2, 0])), /Richtung/);
  assert.doesNotMatch(r8text(sort("nach Größe", [1, 2, 0])), /Richtung/);
  assert.match(r8text(sort("der Größe nach", [0, 2, 1])), /warning: Sortieren: Die Richtung/);
  assert.doesNotMatch(errorsOf(sort("der Größe nach", [0, 2, 1])), /Richtung/);
  const tex = (f: string) => r8([r8step([{ t: "math", tex: `${f} = \\slot{0}`, slots: [{ gap: "number", answer: 3 }] }])]);
  assert.match(errorsOf(tex("frac(1, 2)")), /Typst-Schreibweise/);
  assert.doesNotMatch(errorsOf(tex("a dot b + pi")), /Typst/);
  assert.match(r8text(tex("a dot b")), /warning: .*Typst-Schreibweise/);
  // Funktionsterm in coord ist ein Maschinenfeld: kein Alarm für Doppelvorzeichen
  const coord = r8([r8step([{ t: "coord", graphs: [{ fn: "-1 * x + -2" }] }, { t: "text", parts: ["x ", { gap: "number", answer: 3 }] }])]);
  assert.doesNotMatch(r8text(coord), /Doppeltes Vorzeichen/);
  // Preise: Cent mit einer Stelle ist in Ordnung
  assert.doesNotMatch(r8text(r8([r8step([{ t: "text", parts: ["Das kostet 28,5 ct oder 1,2 Cent und 2,5 €/kg ", { gap: "number", answer: 3 }] }])])), /Geldbetrag/);
});

test("Runde 9: Typst – halboffene Intervalle, x_max, lcm, Akzente, Klammern, Meldungen", async () => {
  const { convertFormula, toTypstVerified } = await import("@schule/luecken/src/content/workshop/notation.ts");
  assert.equal(convertFormula("(0, 1]", "tex"), "(0, 1]");
  assert.equal(convertFormula("x in (a, b]", "tex"), String.raw`x \in (a, b]`);
  assert.equal(convertFormula("x in (-oo, 1/2]", "tex"), String.raw`x \in \left(-\infty, \frac{1}{2} \right]`);
  assert.equal(toTypstVerified(String.raw`x \in (a, b]`), "x in (a, b]");
  assert.equal(convertFormula("x_max + T_(min)", "tex"), String.raw`x_{\max} + T_{\min}`);
  assert.equal(convertFormula("lcm(4, 6)", "tex"), String.raw`\operatorname{lcm}(4, 6)`);
  assert.equal(convertFormula("arrow(A B) + arrow(v)", "tex"), String.raw`\overrightarrow{A B} + \vec{v}`);
  assert.equal(convertFormula("hat(A B C)", "tex"), String.raw`\widehat{A B C}`);
  assert.throws(() => toTypstVerified(String.raw`\vec{AB}`), /andere Breite/);
  assert.equal(toTypstVerified(String.raw`\overrightarrow{AB}`), "arrow(A B)");
  assert.equal(convertFormula("(a", "tex"), "( a");
  assert.equal(convertFormula("a.5 + 3.5.2", "tex"), "a.5 + 3.5.2");
  assert.throws(() => convertFormula("1/", "tex"), /Nenner/);
  assert.throws(() => convertFormula("1 // 2", "tex"), /Kommentar/);
  assert.throws(() => convertFormula("x^", "tex"), /Hochzahl/);
  assert.throws(() => convertFormula("root(3)", "tex"), /stehen 1/);
  assert.throws(() => convertFormula("root()", "tex"), /stehen 0/);
  assert.throws(() => convertFormula("frac(1,2,3)", "tex"), /stehen 3\.$/);
  const t = (f: string) => r8text(r8([r8step([{ t: "math", tex: `slot(0) = ${f}`, slots: [{ gap: "number", answer: 3 }] }])], { notation: "typst" }));
  assert.doesNotMatch(t("x in (a, b] + x_max"), /error/);
  assert.match(t("x leq 3 + a cdot b"), /warning: .*TeX-Schreibweisen.*<=/);
  assert.match(t("abs(1, 2)"), /warning: .*mehrere Angaben/);
  assert.match(t("(a + 1"), /warning: .*Klammer/);
  assert.match(t("1 + * 2"), /warning: .*Rechenzeichen/);
  for (const bad of ["x^", "(", "sum_", "x^^2"]) assert.doesNotMatch(t(bad), /Cannot read|Unmatched|Got function|undefined/, bad);
});

test("Runde 9: Ausdrücke – Randfälle, Hinweise, Budget-Meldungen", async () => {
  const rng = createRng(1);
  assert.throws(() => evaluate("random(1)", env({}), rng), /nur eine Grenze/);
  assert.throws(() => evaluate("chance(2)", env({}), rng), /zwischen 0 und 1/);
  assert.throws(() => evaluate("sample([1, 2], 0)", env({}), rng), /mindestens 1/);
  assert.throws(() => evaluate("range(5, 1)", env({}), rng), /range\(5, 1\) ist leer.*range\(1, 5\)/);
  assert.throws(() => evaluate("slice([1], 1)", env({}), rng), /ist leer/);
  assert.equal(evaluate("round(1000, 2)", env({}), rng), 1000);
  assert.equal(evaluate("fmt(5, 2)", env({}), rng), "5");
  assert.throws(() => evaluate("isint(3, 4)", env({}), rng), /erwartet 1 Wert, hier stehen 2$/);
  assert.equal(evaluate("0.000000000000001 * 10^15", env({}), rng), 1);
  assert.throws(() => evaluate("a b", env({ a: 1, b: 2 }), rng), /Malzeichen/);
  assert.throws(() => evaluate("3.5.2", env({}), rng), /Zwei Zahlen hintereinander/);
  assert.throws(() => evaluate("a.5", env({ a: 1 }), rng), /Rechenzeichen/);
  assert.throws(() => evaluate("distinct(1, 2, 3)", env({}), rng), /distinct\(\[…\]\)/);
  assert.throws(() => evaluate("shuffle(5)", env({}), rng), /eckigen Klammern/);
  // unerfüllbare Bedingung: immer dieselbe Meldung, auch wenn jeder Versuch viel rechnet
  const never = { format: 1, title: "t", vars: { l: "range(1, 400)", a: "sum(l)" }, where: ["a < 0"], levels: { 1: { label: "x" } }, task: { steps: [] } } as unknown as WorkshopTemplate;
  assert.throws(() => instantiate(never, 1, createRng(1)), /keine passenden Zufallszahlen/);
  // Zeit-Notbremse und Schrittbudget haben getrennte Meldungen
  const { TIMED_OUT } = await import("@schule/luecken/src/content/workshop/expr.ts");
  assert.match(TIMED_OUT, /Zeitüberschreitung abgebrochen – bitte nochmal testen/);
});

test("Runde 9: Meldungen zusammenfassen, Texte in allen Feldern prüfen, Rohtext vermeiden", async () => {
  const { friendly, plainRaw } = await import("../../src/content/workshop/validate.ts");
  const neg = { vars: { a: "randint(-5, -2)", b: "randint(2, 9)" } };
  const issues = testTemplate(base(step([numGap("{{b}}")], { hint: "Rechne 7 + {{a}} aus.", explanation: "Rechne 8 + {{a}} aus." }), neg), { seeds: 6, varietyTries: 10 }).issues.filter((i) => /Doppeltes Vorzeichen/.test(i.message));
  assert.equal(issues.length, 1, "gleichartige Meldungen in einem Schritt werden zusammengefasst");
  assert.match(issues[0].message, /\(in \d+ von \d+ Probeaufgaben\)/);
  assert.match(friendly("Beispiel 1: Cannot read properties of undefined (reading 'eq')")!, /unvollständig/);
  assert.match(plainRaw("Unmatched '('"), /Klammer/);
  const fw = testTemplate(base(step([numGap("{{b}}")], { fullWay: { math: "Preis = {{b}}", steps: 1, title: "Preis 2,5 €" } }), neg), { seeds: 2, varietyTries: 5 }).issues.map((i) => i.message).join("\n");
  assert.match(fw, /Wörter in Formeln/);
  assert.match(fw, /Geldbetrag/);
});

test("spoken(): Formeln für Vorlesehilfen (Brüche, Wurzeln, Betrag, Mengen, Summen)", async () => {
  const { spoken } = await import("@schule/luecken/src/ui/content/spoken.ts");
  const table: [string, string][] = [
    ["$x \\le 3$", "x kleiner gleich 3"], ["$x^{23}$", "x hoch 23"], ["$30^\\circ$", "30 Grad"], ["$50\\%$", "50 Prozent"],
    ["$\\pi r^2$", "Pi r hoch 2"], ["$\\frac{\\frac{1}{2}}{3}$", "der Bruch 1 durch 2, durch 3"], ["$3-5$", "3 minus 5"],
    ["**fett** $a \\ge b$", "fett a größer gleich b"], ["$x \\neq 0$", "x ungleich 0"], ["$a \\cdot b \\times c$", "a mal b mal c"],
    ["$100\\,000 \\approx 10^{5}$", "100 000 ungefähr 10 hoch 5"], ["$3{,}5$", "3,5"], ["Text", "Text"],
    ["$\\frac{x+1}{2}$", "(x plus 1) durch 2"], ["$\\frac{a}{b+c}$", "a durch (b plus c)"], ["$\\sqrt[3]{8}$", "dritte Wurzel aus 8"],
    ["$|x|<3$", "Betrag von (x) kleiner 3"], ["$\\mathbb{R}\\setminus\\{0\\}$", "die reellen Zahlen ohne die Menge 0"],
    ["$\\sum_{i=1}^{n} i$", "Summe von i gleich 1 bis n, i"],
    ["$0{,}\\overline{3}$", "0, Periode 3"],
  ];
  for (const [input, out] of table) assert.equal(spoken(input), out, input);
});

test("Runde 10: Hochzahl, $if-Zweige, unbenutzte und unbekannte Variablen, Einheiten, Meldungen nur einmal", async () => {
  const { convertFormula, toTypstVerified } = await import("@schule/luecken/src/content/workshop/notation.ts");
  const run = (t: WorkshopTemplate) => testTemplate(t).issues.map((i) => `${i.level}: ${i.message}`).join("\n");
  const withVars = (task: unknown, vars: Record<string, string> = { a: "randint(2, 9)", n: "randint(10, 19)" }) => ({ ...base(task as never), vars }) as WorkshopTemplate;
  assert.match(run(withVars(step([{ t: "math", tex: "x^{{n}} = \\slot{0}", slots: [{ gap: "number", answer: "{{a}}" }] }]))), /warning: Hochzahl braucht Klammern/);
  assert.doesNotMatch(run(withVars(step([{ t: "math", tex: "x^{{{n}}} = \\slot{0}", slots: [{ gap: "number", answer: "{{a}}" }] }]))), /Hochzahl/);
  assert.match(run(withVars(step([{ t: "math", tex: "\\textcolor{red}{x} + \\textsf{y} = \\slot{0}", slots: [{ gap: "number", answer: "{{a}}" }] }]))) || "", /^(?!.*Wörter in Formeln)/);
  assert.match(run(withVars({ steps: [step([numGap("{{a}}")]).steps[0], { ...step([numGap("{{a}}")]).steps[0], $if: "a > 100" }] })), /nie vor/);
  assert.match(run(withVars(step([numGap("{{a}}")]), { a: "randint(2, 9)", qq: "a + 1" })), /Variable „qq“ wird nirgends verwendet/);
  assert.match(run(withVars(step([numGap("{{a + zz}}")]))), /error: Unbekannte Variable „zz“/);
  assert.match(run(withVars(step([numGap("{{a}}", { answer: "0" })]))), /ohne Anführungszeichen/);
  assert.match(run(withVars(step([{ t: "math", tex: "" }]))), /Formel ist leer/);
  assert.match(shapeErrors({ ...base(step([numGap(1)])), title: "​" }).join(), /Titel/);
  assert.match(shapeErrors({ ...base(step([numGap(1)])), title: "x".repeat(130) }).join(), /zu lang/);
  assert.match(shapeErrors({ ...base(step([numGap(1)])), levels: { "1": "text" } } as never).join(), /Stufe 1 \(levels\.1\) muss ein Objekt/);
  assert.throws(() => convertFormula("f compose g", "tex"), /gültig in Typst, die App kann es nicht setzen/);
  for (const f of ["\\textrm{Preis}", "\\bm{x}", "\\phantom{x}", "\\boxed{x}", "\\Large x", "\\enspace x"]) assert.throws(() => toTypstVerified(f), /nur in TeX/, f);
  assert.equal(convertFormula('9 " cm"', "tex"), "9\\,\\text{cm}");
  assert.doesNotMatch(run(withVars(step([numGap("{{a}}")]), { a: "randint(2, 9)" })), /mapsto/);
});

test("Runde 10b: statische Prüfung vor dem Probelauf, eine Ursache = eine Karte, Zusammenfassung nach Stelle", () => {
  const vars = { a: "randint(2, 9)" };
  const choice = (more: Record<string, unknown>) => ({ t: "choice", "$shuffle": true, options: ["a", "b", "c"], ...more });
  // Ankreuzen ohne richtige Antwort: genau eine Fehler-Karte
  const none = testTemplate(base(step([choice({ answer: [] }), numGap("{{a}}")]), { vars }));
  const errs = none.issues.filter((i) => i.level === "error" && !/verschiedene Aufgabe/.test(i.message));
  assert.equal(errs.length, 1, JSON.stringify(errs));
  assert.match(errs[0].message, /Markiere mindestens eine Option als richtig/);
  // alle fest erkennbaren Fehler stehen gleichzeitig in der Liste (ohne Probelauf)
  const many = testTemplate(base({ steps: [
    { ...step([choice({ answer: [5] }), { t: "zzz" }, { t: "math", tex: "\\frac{1" }]).steps[0] },
    { ...step([{ t: "text", parts: [{ gap: "number" }] }]).steps[0] },
  ] }, { vars }));
  const text = many.issues.filter((i) => i.level === "error").map((i) => i.message).join("\n");
  assert.match(text, /Die Nummer 5 gibt es nicht/);
  assert.match(text, /Unbekannte Darstellung „zzz“/);
  assert.match(text, /Formel lässt sich nicht setzen/);
  assert.match(text, /Zahlenfeld: Die richtige Antwort \(answer\) fehlt/);
  // dieselbe Stelle in vielen Proben = eine Karte; verschiedene Typische Fehler = eigene Karten
  const two = testTemplate(base(step([numGap("{{a}}", { mistakes: [{ value: "{{a}}", message: "x" }, { value: "{{a}}", message: "y" }] })]), { vars }));
  const cards = two.issues.filter((i) => i.level === "error" && /richtige Antwort/.test(i.message));
  assert.equal(cards.length, 2, JSON.stringify(cards));
  assert.match(cards[0].message, /in \d+ von 40 Probeaufgaben/);
});

test("Runde 11: Typst-Namen mit Endung, Einheiten, Platzhalter als Text, Folgefehler, Probelauf je Schritt", async () => {
  const { convertFormula } = await import("@schule/luecken/src/content/workshop/notation.ts");
  const run = (t: WorkshopTemplate) => testTemplate(t).issues.map((i) => `${i.level}: ${i.message}`).join("\n");
  const vars = { a: "randint(2, 9)", n: "randint(10, 19)" };
  const withVars = (task: unknown, v: Record<string, string> = vars) => ({ ...base(task as never), vars: v }) as WorkshopTemplate;
  const gap = { gap: "number", answer: "{{a}}" };
  // B2/B3: feste Gegenstücke statt „×.o“, ▷ oder rohem %
  assert.equal(convertFormula("a times.o b", "tex"), "a \\otimes b");
  assert.equal(convertFormula("a plus.o b", "tex"), "a \\oplus b");
  assert.equal(convertFormula("triangle A B C", "tex"), "\\triangle A B C");
  assert.equal(convertFormula("5 percent", "tex"), "5 \\%");
  assert.equal(convertFormula("a tilde b", "tex"), "a \\sim b");
  assert.equal(convertFormula("tilde(x)", "tex"), "\\tilde{x}");
  for (const name of ["parallelogram", "rect", "ellipse", "hash", "bracket", "paren", "die", "power", "star.stroked", "arrow.stroked", "bowtie.l", "gt"]) assert.throws(() => convertFormula(`a ${name} b`, "tex"), /gültig in Typst, die App kann es nicht setzen/, name);
  assert.throws(() => convertFormula("a gt b", "tex"), /Zeichen >/);
  // B4: Abstand nur vor kurzen Einheiten
  assert.equal(convertFormula('5 "cm"', "tex"), "5\\,\\text{cm}");
  assert.equal(convertFormula('5 "km/h"', "tex"), "5\\,\\text{km/h}");
  assert.equal(convertFormula('5 " Äpfel und Birnen"', "tex"), "5 \\text{ Äpfel und Birnen}");
  assert.equal(convertFormula('3 ", dann"', "tex"), "3 \\text{, dann}");
  assert.equal(convertFormula('3 "und" 4', "tex"), "3 \\text{ und } 4");
  // B1: ein einzelner Platzhalter bleibt in Text-Feldern Text
  const four = { t: "fourfold", colHeads: ["{{a}}", "B"], rowHeads: ["{{n}}", "x"], cells: [[["{{a}}"], ["{{n}}"], ["{{a}}"]], [["1"], ["2"], ["3"]], [["4"], ["5"], ["6"]]] };
  const tree = { t: "tree", children: [{ label: ["{{a}}"], p: ["{{n}}"], end: ["{{a}}"] }] };
  const sample = instantiate(withVars(step([four, tree, { t: "text", parts: ["x ", gap] }])), 1, createRng(5)) as { steps: { content: Record<string, unknown>[] }[] };
  const [f, tr] = sample.steps[0].content as [{ colHeads: unknown[]; cells: unknown[][][] }, { children: { p: unknown[]; end: unknown[] }[] }];
  assert.equal(typeof f.colHeads[0], "string");
  assert.equal(typeof f.cells[0][0][0], "string");
  assert.equal(typeof tr.children[0].p[0], "string");
  assert.equal(typeof tr.children[0].end[0], "string");
  // B1: falscher Aufbau in Vierfeldertafel: Pfad und erwarteter Typ
  assert.match(run(withVars(step([{ t: "fourfold", colHeads: ["A", "B"], rowHeads: ["C", "D"], cells: [["1", "2", "3"], [["1"], ["2"], ["3"]], [["1"], ["2"], ["3"]]] }, { t: "text", parts: ["x ", gap] }]))), /Zelle 1 in Zeile 1 \(cells\) muss eine Liste von Textteilen sein/);
  // C1: A^\text{T} ist keine Hochzahl-Warnung
  assert.doesNotMatch(run(withVars(step([{ t: "math", tex: "A^\\text{T}-B = \\slot{0}", slots: [gap] }]))), /Hochzahl/);
  // C2: Pflichtfeld mit Editor-Begriff
  assert.match(run(withVars(step([{ t: "sort", items: ["1", "2"], answer: [0, 1] }, { t: "text", parts: ["x ", gap] }]))), /Die Richtung \(direction\) fehlt/);
  // C3: frac(1,2) in TeX: nur der Fehler, keine Wörter-Warnung
  const typstInTex = run(withVars(step([{ t: "math", tex: "frac(1,2) = \\slot{0}", slots: [gap] }])));
  assert.match(typstInTex, /error: .*Typst-Schreibweise/);
  assert.doesNotMatch(typstInTex, /Wörter in Formeln/);
  // C5: Stufen lückenlos
  assert.match(run({ ...withVars(step([{ t: "text", parts: ["x ", gap] }])), levels: { 2: { label: "zwei" } } } as never), /Stufen müssen lückenlos ab 1 sein/);
  // C6: leere Textformel
  assert.match(run(withVars(step([{ t: "text", parts: ["Rechne $ $ aus: ", gap] }]))), /warning: Zwischen zwei \$/);
  // C7: Zahlenliste als Karten wird zu Text
  const cards = instantiate(withVars(step([{ t: "sort", direction: "aufsteigend", items: "{{[3, 1, 2]}}", answer: [1, 2, 0] }, { t: "text", parts: ["x ", gap] }])), 1, createRng(1)) as { steps: { content: { items: unknown[] }[] }[] };
  assert.deepEqual(cards.steps[0].content[0].items, ["3", "1", "2"]);
  // N3: Folgefehler-Unterdrückung verschluckt keine anderen Fehler
  const names = run(withVars(step([{ t: "text", parts: ["{{foo}} und {{bar}} ", gap] }])));
  assert.match(names, /Unbekannte Variable „foo“/);
  assert.match(names, /Unbekannte Variable „bar“/);
  const twoSteps = run(withVars({ steps: [
    { instruction: "Rechne.", hint: "Denk nach.", explanation: "So.", content: [{ t: "text", parts: ["x = ", { gap: "term" }] }] },
    { instruction: "Rechne.", hint: "Denk nach.", explanation: "So.", content: [{ t: "text", parts: ["x = ", { gap: "term", answer: "26x +* 2" }] }] },
  ] }));
  assert.match(twoSteps, /Term „26x \+\* 2“ nicht lesbar/);
  assert.match(twoSteps, /Die richtige Antwort \(answer\) fehlt/);
  const lvl = run({ ...base({ steps: [{ instruction: "Rechne.", hint: "Denk nach.", explanation: "So.", content: [{ t: "text", parts: ["{{nur2}} {{tipp}} ", gap] }] }] }), levels: { 1: { label: "eins" }, 2: { label: "zwei", vars: { nur2: "1" } } }, vars } as never);
  assert.match(lvl, /Unbekannte Variable „tipp“/);
  assert.match(lvl, /Unbekannte Variable „nur2“|nur2/);
  // L1: ein kaputter Schritt verdeckt die übrigen nicht; deterministisch
  const bad = withVars({ steps: [
    { instruction: "A", hint: "Tipp", explanation: "x", content: [{ t: "text", parts: ["Wert: ", { gap: "number", answer: "{{1/3}}", decimal: true }] }] },
    { instruction: "B", hint: "Tipp", explanation: "x", content: [{ t: "text", parts: ["Wert: ", { gap: "number", answer: "{{a*2}}", mistakes: [{ value: "{{a+a}}", message: "Falsch." }] }] }] },
    { instruction: "C", hint: "Tipp", explanation: "x", content: [{ t: "choice", options: ["{{a}}", "{{a}}", "drei"], answer: [0] }] },
  ] });
  const first = run(bad), second = run(bad);
  assert.equal(first, second);
  assert.match(first, /Nachkommastellen/);
  assert.match(first, /Fehlerwert .* richtige Antwort/);
  assert.match(first, /zwei Karten sind gleich/);
  assert.match(testTemplate(bad).issues.find((i) => /Fehlerwert/.test(i.message))!.where, /Schritt 2/);
});

test("Runde 11: spoken() – weitere Zeichen", async () => {
  const { spoken } = await import("@schule/luecken/src/ui/content/spoken.ts");
  const table: [string, string][] = [
    ["$P(A \\mid B)$", "P(A unter der Bedingung B)"], ["$x \\mid y$", "x mit y"], ["$\\int_0^1 x$", "Integral von 0 bis 1, x"], ["$\\|v\\|$", "Norm von (v)"],
    ["$\\neg A$", "nicht A"], ["$A \\land B \\lor C$", "A und B oder C"], ["$A \\Rightarrow B$", "A daraus folgt B"], ["$A \\Leftrightarrow B$", "A genau dann, wenn B"],
    ["$\\ell$", "ell"], ["$\\varnothing$", "leere Menge"], ["$\\lfloor x \\rfloor$", "abgerundet x"], ["$\\begin{pmatrix} 1 \\\\ 2 \\end{pmatrix}$", "Vektor 1, 2"],
    ["$\\frac{1}{2}x$", "ein halb mal x"], ["$\\frac{3}{4}x$", "(3 durch 4) mal x"],
  ];
  for (const [input, out] of table) assert.equal(spoken(input), out, input);
});

test("Runde 12: Schrittnummern folgen dem Editor, Aufbaufehler verdecken keine anderen Schritte", () => {
  const step = (parts: unknown[], extra: Record<string, unknown> = {}) => ({ instruction: "Rechne", content: [{ t: "text", parts }], hint: "h", explanation: "e", ...extra });
  const mk = (steps: unknown[], vars: Record<string, string> = { a: "randint(2,9)" }) => ({ format: 1, title: "T", description: "d", vars, levels: { "1": { label: "x" } }, task: { intro: [{ t: "text", parts: ["Test"] }], steps } });
  // Schritt 1 fällt bei a <= 5 weg: der Fehler in Schritt 3 (Editor) steht nie als „Schritt 2“
  const t = mk([step(["A ", { gap: "number", answer: "{{a}}" }], { $if: "a > 5" }), step(["B ", { gap: "number", answer: "{{a}}" }]), step(["C ", { gap: "number", answer: "{{a * 1.5}}" }])]);
  const wheres = testTemplate(t, { seeds: 30, varietyTries: 30 }).issues.filter((i) => i.level === "error" && /Kommazahl/.test(i.message)).map((i) => i.where);
  assert.equal(wheres.length, 1);
  assert.match(wheres[0], /Schritt 3/);
  // kaputte Auswahl in Schritt 1 verdeckt den Termfehler in Schritt 2 nicht
  const both = testTemplate(mk([step(["x: ", { gap: "select", options: ["a", "b"], answer: 5 }]), step(["y: ", { gap: "term", answer: "{{a}}x +* 2" }])]));
  assert.ok(both.issues.some((i) => /Schritt 1/.test(i.where) && /Antwort 5/.test(i.message)));
  assert.ok(both.issues.some((i) => /Schritt 2/.test(i.where) && /Term/.test(i.message)));
});

test("Runde 12: Warnungen zu Variablen, Beispielwerte, Probenzähler", () => {
  const step = (parts: unknown[], extra: Record<string, unknown> = {}) => ({ instruction: "Rechne", content: [{ t: "text", parts }], hint: "h", explanation: "e", ...extra });
  const mk = (steps: unknown[], vars: Record<string, string>) => ({ format: 1, title: "T", description: "d", vars, levels: { "1": { label: "x" } }, task: { intro: [{ t: "text", parts: ["Test {{a}}"] }], steps } });
  const div = testTemplate(mk([step(["W ", { gap: "number", answer: "{{60 / a}}", decimal: true, round: 1 }])], { a: "randint(0, 30)" }));
  assert.ok(div.issues.some((i) => i.level === "warning" && /Durch „a“ wird geteilt/.test(i.message)));
  const self = testTemplate(mk([step(["W ", { gap: "number", answer: "{{a}}" }])], { a: "randint(2, 9)", z: "z + 1" }));
  assert.ok(self.issues.some((i) => /bezieht sich auf sich selbst/.test(i.message)));
  assert.ok(self.issues.filter((i) => /nirgends verwendet/.test(i.message)).every((i) => i.where === "Variablen"));
  // häufiger Ausfall beim Ziehen wird gemeldet
  const often = testTemplate(mk([step(["W ", { gap: "number", answer: "{{6 / z}}", decimal: true, round: 1 }])], { a: "randint(2, 9)", z: "randint(0, 3)" }), { seeds: 40, varietyTries: 60 });
  assert.ok(often.issues.some((i) => /% der Ziehungen scheitert/.test(i.message)));
  // Beispielwerte stammen aus der Probe, in der der Fehler auftrat (ohne „level“)
  const rare = testTemplate(mk([step(["W ", { gap: "number", answer: "{{a * 2}}", mistakes: [{ value: "{{a + 10}}", message: "Falsch." }] }])], { a: "randint(0, 30)" }));
  const msg = rare.issues.find((i) => /Fehlerwert/.test(i.message))!.message;
  assert.match(msg, /z\. B\. a = 10\)/);
  assert.doesNotMatch(msg, /level =/);
});

test("Runde 12: Typst – mid, Punkte mit |, bar, a^b^c, Dezimalpunkt", async () => {
  const { convertFormula } = await import("@schule/luecken/src/content/workshop/notation.ts");
  const tex = (f: string) => convertFormula(f, "tex");
  assert.equal(tex("{ x mid(|) x > 0 }"), "\\{ x \\mid x > 0 \\}");
  assert.equal(tex("P(A mid(|) B)"), "P(A \\mid B)");
  assert.equal(tex("A(3 | -2)"), "A(3 \\mid -2)");
  assert.equal(tex("B(-1 | 4)"), "B(-1 \\mid 4)");
  assert.equal(tex("bar(x)"), "\\left| x \\right|");
  assert.equal(tex("a^b^c"), "a^{b^c}");
  assert.equal(tex("a_b_c"), "a_{b_c}");
  assert.equal(tex("36.9"), "36{,}9");
  assert.throws(() => tex("circle.stroked.tiny"), /circle\.stroked\.tiny/);
});

test("Runde 12: spoken() – Quantor, Mengen, Strecke, Tausenderzahl", async () => {
  const { spoken } = await import("@schule/luecken/src/ui/content/spoken.ts");
  const table: [string, string][] = [
    ["$\\forall x$", "für alle x"], ["$\\{1;2;3\\}$", "die Menge 1; 2; 3"], ["$\\lbrace 1;2 \\rbrace$", "die Menge 1; 2"], ["$x \\in \\mathbb{R}$", "x Element der reellen Zahlen"],
    ["$\\overline{AB}$", "Strecke AB"], ["$100\\,000$", "100 000"],
  ];
  for (const [input, out] of table) assert.equal(spoken(input), out, input);
});

test("Runde 13: statische Formmeldungen, Divisionsschutz, Ziehungswarnung, signed", () => {
  const step = (content: unknown[]) => ({ instruction: "Rechne", content: [...content, { t: "text", parts: [{ gap: "number", answer: "{{a}}" }] }], hint: "h", explanation: "e" });
  const mk = (content: unknown[], vars: Record<string, string> = { a: "randint(1, 5)" }, levels?: Record<string, unknown>) => ({ format: 1, title: "T", description: "d", vars, levels: levels ?? { "1": { label: "x", task: { steps: [step(content)] } } } });
  const msgs = (t: unknown, opts = { seeds: 6, varietyTries: 6 }) => testTemplate(t, opts).issues.map((i) => i.message);
  // unbekanntes Figur-Element, Punkt als Zahl, negativer Radius, Tabellenzeilen als Text: klare Meldung, kein Absturz
  const fig = (items: unknown[]) => msgs(mk([{ t: "figure", width: 5, height: 5, items }]));
  assert.ok(fig([{ k: "segmnt", from: [0, 0], to: [1, 1] }]).some((m) => /unbekanntes Figur-Element „segmnt“ \(meintest du „segment“\?\)/.test(m)));
  assert.ok(fig([{ k: "segmnt", from: [0, 0], to: [1, 1] }]).every((m) => !/abgebrochen/.test(m)));
  assert.ok(fig([{ k: "circle", center: [1, 1], r: -2 }]).some((m) => /Radius \(r\) muss größer als 0/.test(m)));
  assert.ok(msgs(mk([{ t: "coord", xMax: 5, yMax: 5, points: [{ at: 3, label: "A" }] }])).some((m) => /„at“ muss ein Punkt \[x, y\] sein/.test(m)));
  const table = msgs(mk([{ t: "table", rows: ["x", "y"] }]));
  assert.ok(table.some((m) => /Tabelle: Zeile 1/.test(m)) && table.every((m) => !/forEach|abgebrochen/.test(m)));
  // Schutz im Ausdruck und Stufen-Überschreibung: kein Alarm
  const guard = (expr: string) => msgs(mk([{ t: "math", tex: `{{${expr}}}` }], { a: "randint(0, 3)" })).filter((m) => /Durch „a“/.test(m));
  assert.equal(guard("a == 0 ? 0 : 12 / a").length, 0);
  assert.equal(guard("a != 0 ? 12 / a : 0").length, 0);
  assert.equal(guard("12 / a").length, 1);
  assert.match(guard("12 / a")[0], /Ändere den Bereich/);
  const lv = (vars: Record<string, string>) => ({ label: "x", vars, task: { steps: [step([{ t: "math", tex: "{{12 / a}}" }])] } });
  assert.equal(msgs(mk([], { a: "randint(0, 3)" }, { "1": lv({ a: "randint(1, 5)" }), "2": lv({ a: "randint(1, 5)" }) })).filter((m) => /Durch „a“/.test(m)).length, 0);
  assert.equal(msgs(mk([], { a: "randint(0, 3)" }, { "1": lv({ a: "randint(1, 5)" }), "2": lv({}) })).filter((m) => /Durch „a“/.test(m)).length, 1);
  // Selbstbezug: Fehler, aber keine zusätzliche Ziehungswarnung
  const self = msgs(mk([], { a: "randint(1, 5)" }, { "1": lv({ a: "a * 2" }) }));
  assert.ok(self.some((m) => /bezieht sich auf sich selbst/.test(m)) && self.every((m) => !/Ziehungen scheitert/.test(m)));
  // wenige Proben: Quote sichtbar, ohne Satzzeichen-Rest
  const few = msgs(mk([{ t: "math", tex: "{{10 / b}}" }], { a: "randint(1, 5)", b: "randint(0, 5)" })).filter((m) => /Ziehungen scheitert/.test(m));
  assert.equal(few.length, 1);
  assert.doesNotMatch(few[0], /\. –/);
  // signed(-c) ergibt bei c = 0 nur „0“ hinter einem Buchstaben
  assert.ok(msgs(mk([{ t: "math", tex: "x {{signed(-c)}}" }], { a: "randint(1, 5)", c: "randint(0, 2)" }), { seeds: 20, varietyTries: 6 }).some((m) => /nur „0“/.test(m)));
});

test("Reparaturrunde 14: Maße, Schutz mit && / ||, signed nur in Formeln, $ im Platzhalter, Zusatzprüfungen", () => {
  const mk = (content: unknown[], vars: Record<string, string> = { a: "randint(2, 9)" }, notation?: "typst") => ({ format: 1, title: "T", description: "d", ...(notation ? { notation } : {}), vars, levels: { "1": { label: "x" } }, task: { intro: [{ t: "text", parts: ["S"] }], steps: [{ instruction: "Rechne", content: [...content, { t: "text", parts: ["x ", { gap: "number", answer: "{{a}}" }] }], hint: "h", explanation: "e" }] } });
  const issues = (t: unknown, opts = { seeds: 6, varietyTries: 6 }) => testTemplate(t, opts).issues;
  const msgs = (t: unknown, opts?: { seeds: number; varietyTries: number }) => issues(t, opts).map((i) => i.message);
  // harte Maßgrenzen (ohne Hängen)
  const started = Date.now();
  assert.ok(msgs(mk([{ t: "numberline", line: { start: 0, end: 100000000, step: 1, labelEvery: 10 } }])).some((m) => /Markierungen sind zu viele/.test(m)));
  assert.ok(msgs(mk([{ t: "numberline", line: { start: 0, end: 10, step: 0, labelEvery: 1 } }])).some((m) => /Schrittweite \(line\.step\) muss größer als 0/.test(m)));
  assert.ok(msgs(mk([{ t: "grid", cols: 100000, rows: 100000 }])).some((m) => /höchstens 40 Kästchen/.test(m)));
  assert.ok(msgs(mk([{ t: "coord", xMax: 5000000, yMax: 5 }])).some((m) => /mehr als 40 Kästchen je Achse/.test(m)));
  assert.ok(msgs(mk([{ t: "coord", xMax: 5, yMax: 5, xStep: 0 }])).some((m) => /xStep\) muss größer als 0/.test(m)));
  assert.ok(msgs(mk([{ t: "bars", orientation: "vertical", labels: ["a"], values: [1], axisStep: 0, max: 10 }])).some((m) => /axisStep\) muss größer als 0/.test(m)));
  assert.ok(msgs(mk([{ t: "numberline", line: { start: 0, end: "{{N}}", step: 1, labelEvery: 10 } }], { a: "randint(2, 9)", N: "randint(1, 3) * 1000" })).some((m) => /Markierungen sind zu viele/.test(m)));
  assert.ok(Date.now() - started < 10_000);
  assert.equal(renderLimitsProblem({ t: "numberline", line: { start: 0, end: 20, step: 1, labelEvery: 5 } }), null);
  assert.match(renderLimitsProblem({ t: "grid", cols: 41, rows: 5 }) ?? "", /Spaltenzahl/);
  // Schutz im Ausdruck mit && und ||
  const guard = (expr: string) => msgs(mk([{ t: "math", tex: `{{${expr}}}` }], { a: "randint(0, 3)" })).filter((m) => /Durch „a“/.test(m)).length;
  assert.equal(guard("a != 0 && 12 / a > 2"), 0);
  assert.equal(guard("a == 0 || 12 / a > 2"), 0);
  // signed(0) nur in Formeln (TeX und Typst), nicht im Fließtext
  const sg = (text: string, notation?: "typst") => msgs({ ...mk([], { a: "randint(2, 9)", c: "randint(0, 3)" }, notation), task: { intro: [{ t: "text", parts: [text] }], steps: [{ instruction: "R", content: [{ t: "text", parts: [{ gap: "number", answer: "{{a + c}}" }] }], hint: "h", explanation: "e" }] } }, { seeds: 20, varietyTries: 6 }).filter((m) => /nur „0“/.test(m)).length;
  assert.equal(sg("Die Temperatur {{signed(c)}} Grad"), 0);
  assert.equal(sg("Die Gleichung $x{{signed(c)}}=3$ gilt"), 1);
  assert.equal(sg("Die Gleichung $x{{signed(c)}}=3$ gilt", "typst"), 1);
  // Typst: Meldung zeigt den Originaltext, nicht die Rückwandlung
  const doubled = msgs(mk([{ t: "text", parts: ["Rechne $2 dot {{a}} - {{b}} = x$."] }], { a: "randint(2, 9)", b: "randint(-5, -1)" }, "typst")).find((m) => /Doppeltes Vorzeichen/.test(m)) ?? "";
  assert.match(doubled, /2 dot \{\{a\}\} - \{\{b\}\}/);
  assert.doesNotMatch(doubled, /dot\.op/);
  // $ im Platzhalter: eine klare Meldung, keine Folgefehler
  for (const notation of [undefined, "typst" as const]) {
    const d = msgs(mk([{ t: "text", parts: ["Strecke{{a == 2 ? ' sowie $\\overline{AB}$' : ''}} ist da."] }], { a: "randint(2, 9)" }, notation));
    assert.equal(d.filter((m) => /Im Platzhalter steht ein \$/.test(m)).length, 1);
    assert.ok(d.every((m) => !/Platzhalter nicht ersetzt|steht TeX|ungerade/.test(m)));
  }
  // signed am falschen Ort: Rat statt „meintest du kind?“
  const wrong = mk([{ t: "text", parts: ["x ", { gap: "number", answer: "{{a}}", mistakes: [{ value: -3, signed: true, message: "m" }] }] }]);
  assert.ok(msgs(wrong).some((m) => /„signed“ \(Haken „Minus erlaubt“\) gehört an das Zahlenfeld selbst/.test(m)));
  // Fehler in Tabellenzeilen nennen Zeile und Spalte
  const tb = mk([{ t: "table", head: [["x"], ["y"]], rows: [[["1"], [{ gap: "number", answer: "{{a}}", mistakes: [{ value: "{{a}}", message: "m" }] }]]] }]);
  assert.ok(msgs(tb).some((m) => /richtige Antwort \(Tabelle, Zeile 1, Spalte 2\)/.test(m)));
  // Zusatzprüfungen
  assert.ok(msgs(mk([{ t: "fourfold", colHeads: ["A", "B"], rowHeads: ["C", "D"], cells: [[["3"], ["4"], ["8"]], [["5"], ["6"], ["11"]], [["8"], ["10"], ["18"]]] }])).some((m) => /Summe in Zeile 1 stimmt nicht/.test(m)));
  assert.ok(msgs(mk([{ t: "bars", orientation: "vertical", labels: ["a"], values: [50], axisStep: 5, max: 20 }])).some((m) => /größer als der Größtwert/.test(m)));
  assert.ok(msgs(mk([{ t: "coord", xMax: 5, yMax: 5, points: [{ at: [7, 1], label: "A" }] }])).some((m) => /außerhalb des Bereichs/.test(m)));
  assert.ok(msgs(mk([{ t: "figure", width: 10, height: 10, items: [{ k: "circle", center: [3, 3], r: "{{a - 11}}" }] }])).some((m) => /Radius \(r\) muss größer als 0/.test(m)));
  assert.ok(msgs(mk([{ t: "tree", children: [{ label: ["a"], p: ["0,3"] }, { label: ["b"], p: ["0,6"] }] }])).some((m) => /ergeben zusammen 0,9, nicht 1/.test(m)));
  assert.ok(msgs(mk(["Hallo"] as unknown[])).some((m) => /Eintrag 1 ist der Text/.test(m)));
  assert.ok(msgs(mk([{ t: "table", rows: [[["1"], ["2"]], [[""], [" "]]] }])).some((m) => /Zeile 2 ist leer/.test(m)));
  assert.equal(msgs(mk([{ t: "table", rows: [[["1"], ["2"]]] }])).filter((m) => /Tabelle/.test(m)).length, 0); // Tabelle ohne Kopf ist erlaubt
  // Leck-Heuristik: „Wort: Zahl“ zählt, „Zahl : Zahl“ (Verhältnis) nicht
  const leak = (hint: string) => { const t = mk([], { a: "randint(2, 9)" }); (t.task.steps[0] as { hint: string; content: unknown[] }).hint = hint; (t.task.steps[0] as { content: unknown[] }).content = [{ t: "text", parts: ["x ", { gap: "number", answer: "{{a * 7}}" }] }]; return msgs(t).filter((m) => /nennt vielleicht die Lösung/.test(m)).length; };
  assert.equal(leak("Jungen mit dem Verkehrsmittel: {{a * 7}}"), 1);
  assert.equal(leak("Verhältnis 3 : {{a * 7}}"), 0);
});

test("Runde 15: Typst-Text mit Abständen, Tiefenschranke für Klammern", async () => {
  const { convertFormula } = await import("@schule/luecken/src/content/workshop/notation.ts");
  assert.equal(convertFormula('x "für" y', "tex"), "x \\text{ für } y");
  assert.equal(convertFormula('cases(1 "für" x > 0, 0 "sonst")', "tex"), "\\begin{cases} 1 \\text{ für } x > 0 \\\\ 0 \\text{ sonst} \\end{cases}");
  assert.equal(convertFormula('5 "cm"', "tex"), "5\\,\\text{cm}");
  const started = process.cpuUsage();
  assert.throws(() => convertFormula("frac(1, ".repeat(40) + "1" + ")".repeat(40), "tex"), /zu tief verschachtelt/);
  assert.ok(process.cpuUsage(started).user < 2_000_000);
});

test("Runde 16: Einheiten hin und zurück, offene Funktionsklammer und Anführungszeichen, Formellänge, Tabellenkopf", async () => {
  const { convertFormula } = await import("@schule/luecken/src/content/workshop/notation.ts");
  const { renderLimitsProblem } = await import("../../src/content/workshop/limits.ts");
  for (const f of ['5 "cm" + 3 "cm" = 8 "cm"', 'A = 5 "cm" dot 3 "cm"', '3 thin "cm" = 5']) assert.doesNotThrow(() => convertFormula(convertFormula(f, "tex"), "typst"), f);
  assert.equal(convertFormula('3 thin "cm" = 5', "tex"), "3\\,\\text{cm} = 5");
  assert.equal(convertFormula('"Fläche:" 5 "cm"', "tex"), "\\text{Fläche: } 5\\,\\text{cm}");
  assert.throws(() => convertFormula("frac(1, 2", "tex"), /schließende Klammer von frac/);
  assert.throws(() => convertFormula('x "a" "b', "tex"), /Anführungszeichen/);
  assert.doesNotThrow(() => convertFormula("(a", "tex"));
  assert.doesNotThrow(() => convertFormula("x in ]0; 1[", "tex"));
  assert.throws(() => convertFormula("x + ".repeat(600) + "1", "tex"), /zu lang/);
  assert.match(renderLimitsProblem({ t: "table", head: Array.from({ length: 3000 }, () => "x"), rows: [] }) ?? "", /Zellen/);
});

test("Runde 17: cases mit & schaltet zwischen TeX und Typst hin und her, Längengrenze auch für TeX", async () => {
  const { convertFormula, toTypstVerified } = await import("@schule/luecken/src/content/workshop/notation.ts");
  assert.equal(toTypstVerified(String.raw`\begin{cases} 1 & \text{wenn } x>0 \\ 0 & \text{sonst} \end{cases}`), 'cases(1 & "wenn " x > 0, 0 & "sonst")');
  assert.throws(() => convertFormula("x + ".repeat(700) + "1", "typst"), /zu lang/);
});

test("Runde 18: cases mit verschachtelten Kommas, kurze Zitate in Meldungen", async () => {
  const { convertFormula } = await import("@schule/luecken/src/content/workshop/notation.ts");
  assert.equal(convertFormula("cases(frac(1, 2) & x > 0, 0)", "tex"), "\\begin{cases} {\\frac{1}{2}} & x > 0 \\\\ 0 \\end{cases}");
  assert.doesNotThrow(() => convertFormula("cases(max(1, x), 0)", "tex"));
  assert.throws(() => convertFormula("frac(1, " + "x + ".repeat(100), "tex"), (e: Error) => e.message.length < 300);
});
