import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { fromCode } from "../../src/course/code.ts";
import { UNIVERSES } from "../../src/course/universes/index.ts";
import { pixel } from "../../src/course/universes/pixel.ts";
import { worldTasks } from "../../src/course/universes/worldTasks.ts";
import { turtleTasks } from "../../src/course/universes/turtleTasks.ts";
import { musikTasks } from "../../src/course/universes/musikTasks.ts";
import { tasks } from "../../src/course/tasks.ts";
import { pruefeLevelText, taskZuLevel } from "../../src/course/levelFormat/index.ts";

// Die Sensoren „rechts geht es weiter“ und „unten geht es weiter“ (Entwurf Malroboter, N1) gibt es in der Welt
// noch nicht; einige Fälle brauchen sie. Nur dieser Testprozess kennt sie.
const pixelPlus: any = {
  ...pixel,
  queries: [
    ...pixel.queries,
    { name: "rightMore", block: "rechts geht es weiter", returns: "boolean", tooltip: "" },
    { name: "downMore", block: "unten geht es weiter", returns: "boolean", tooltip: "" },
  ],
  ask(state: any, name: string, args: any, setup: any) {
    if (name === "rightMore") return state.x < state.cols - 1;
    if (name === "downMore") return state.y < state.rows - 1;
    return (pixel as any).ask(state, name, args, setup);
  },
};
UNIVERSES[UNIVERSES.indexOf(pixel as any)] = pixelPlus;

type Fall = { tragend: string[]; engine: Record<string, unknown>; rounds: any[]; sol: string; two?: string; ablehnen: { label: string; src: string }[]; zulaessig: { label: string; src: string }[] };
const DATA: Record<string, Fall> = JSON.parse(readFileSync(new URL("./course-fixtures/tragend-pixel.json", import.meta.url), "utf8"));
const tr = (src: string) => src.replace(/\brechts_weiter\b/g, "right_more").replace(/\bunten_weiter\b/g, "down_more");
const ALL = ["goUp","goDown","goLeft","goRight","nextField","paint","erase","fieldNumber","isMarked","fieldColour","column","row","canvasWidth","canvasHeight","rightMore","downMore","repeat","for","while","if","set","change","math","logic","define","call","return","lists","read","write","length","item","textPart"];

function pixelTask(id: string, requirements?: Record<string, unknown>): Task {
  const d = DATA[id];
  const setups = d.rounds.map((r: any) => {
    const tgt: string[] = r.target;
    const s: any = { width: tgt[0].length, height: tgt.length, start: { col: r.start[0], row: r.start[1] }, rule: "picture", picture: tgt };
    if (r.image) s.image = r.image;
    if (r.marks) s.marked = r.marks.map((m: string) => m.replace(/x/g, "#"));
    if (r.numbers) s.numbers = r.numbers;
    if (r.inputs) s.inputs = r.inputs;
    if (r.output) s.output = r.output;
    return s;
  });
  return worldTasks("pixel", "welt-pixel", [{
    id, title: id, subtitle: "", description: "x".repeat(20), concept: "x", difficulty: 1, setups, available: ALL,
    starter: "", solution: tr(d.sol), hint: "h", tips: ["a", "b", "c"],
    check: { prompt: "p", answer: "a", distractors: ["b", "c"], explanation: "e", misconception: "m" },
    requirements: requirements as any,
  }])[0];
}
const run = (task: Task, src: string) => evaluateProgram(task, fromCode(tr(src), "python", task));
const nurTragend = (id: string) => pixelTask(id, { tragend: DATA[id].tragend });
const voll = (id: string) => pixelTask(id, { ...DATA[id].engine, tragend: DATA[id].tragend });

const ablehnen = Object.entries(DATA).flatMap(([id, d]) => d.ablehnen.map((f) => ({ id, ...f })));
test("Malroboter: alle 31 Fälle, die allein tragend entscheidet, werden abgelehnt", () => {
  assert.equal(ablehnen.length, 31);
  for (const f of ablehnen) {
    const ohne = run(pixelTask(f.id), f.src);
    assert.equal(ohne.status, "success", `${f.id} / ${f.label}: ohne Flag müsste das Programm die Welt lösen: ${ohne.message}`);
    const mit = run(nurTragend(f.id), f.src);
    assert.equal(mit.status, "error", `${f.id} / ${f.label}: tragend muss ablehnen`);
    assert.equal(mit.passed, mit.total, `${f.id} / ${f.label}: die Welten sind gelöst, nur das Flag lehnt ab`);
    assert.ok(mit.requirements.length >= 1, `${f.id} / ${f.label}`);
    assert.match(mit.requirements.join(" "), /Die Aufgabe verlangt|läuft nur einmal/);
  }
});

test("Malroboter: Musterlösungen werden mit und ohne weitere Auflagen angenommen", () => {
  for (const [id, d] of Object.entries(DATA)) {
    for (const task of [nurTragend(id), voll(id)]) {
      const ev = run(task, d.sol);
      assert.equal(ev.status, "success", `${id}: ${ev.requirements.join(" ")} ${ev.message}`);
    }
  }
});

test("Malroboter: natürliche Varianten (Weg B, zulässige Umgehungen) werden angenommen", () => {
  let n = 0;
  for (const [id, d] of Object.entries(DATA)) {
    const programme = [...(d.two ? [{ label: "Weg B", src: d.two }] : []), ...d.zulaessig];
    for (const p of programme) {
      n++;
      const ev = run(nurTragend(id), p.src);
      assert.equal(ev.status, "success", `${id} / ${p.label}: ${ev.requirements.join(" ")} ${ev.message}`);
    }
  }
  assert.ok(n >= 2);
});

test("ohne Feld ändert sich nichts: Schein-Programme bestehen weiterhin", () => {
  for (const f of ablehnen.filter((x) => x.id === "pixel-markierter-streifen"))
    assert.equal(run(pixelTask(f.id, {}), f.src).status, "success", f.label);
});

test("tragend verlangt das Merkmal auch ohne gleichlautenden types-Eintrag", () => {
  const d = DATA["pixel-markierter-streifen"];
  const ev = run(pixelTask("pixel-markierter-streifen", { tragend: ["while"] }), d.ablehnen[0].src);
  assert.equal(ev.status, "error");
  assert.equal(run(pixelTask("pixel-markierter-streifen", { tragend: ["while"] }), d.sol).status, "success");
});

test("Meldungen sind kindgerecht und je Merkmal verschieden", () => {
  const einmal = run(nurTragend("pixel-wachsende-abstaende"), DATA["pixel-wachsende-abstaende"].ablehnen[2].src);
  assert.deepEqual(einmal.requirements, ["Dein „für“-Block läuft nur einmal. Lass ihn wirklich mehrmals arbeiten."]);
  const nie = run(nurTragend("pixel-markierter-streifen"), DATA["pixel-markierter-streifen"].ablehnen[1].src);
  assert.match(nie.requirements[0], /„solange“-Schleife, die die Arbeit trägt/);
  const ohneWenn = run(nurTragend("pixel-markierte-felder"), DATA["pixel-markierte-felder"].ablehnen[0].src);
  assert.match(ohneWenn.requirements[0], /„wenn“/);
});

test("mehrere Merkmale werden einzeln gemeldet", () => {
  const task = pixelTask("pixel-treppe", { tragend: ["change", "while"] });
  const ev = run(task, DATA["pixel-treppe"].sol);
  assert.equal(ev.status, "error");
  assert.equal(ev.requirements.length, 1);
  assert.match(ev.requirements[0], /„solange“/);
});

test("ungelöste Welt: keine zusätzlichen Meldungen, Welt-Rückmeldung bleibt", () => {
  const ev = run(nurTragend("pixel-markierter-streifen"), "nach_rechts()");
  assert.equal(ev.status, "error");
  assert.deepEqual(ev.requirements, []);
});

// ---- Weitere Welten -------------------------------------------------------------------------------------------
const turtle = (id: string) => (turtleTasks as Task[]).find((t) => t.id === id)!;
const musik = (id: string) => (musikTasks as Task[]).find((t) => t.id === id)!;
const garten = (id: string) => (tasks as Task[]).find((t) => t.id === id)!;
const mit = (task: Task, tragend: string[]): Task => ({ ...task, requirements: { tragend: tragend as any }, maxBlocks: undefined });

test("Turtle: for und change", () => {
  const stufe = mit(turtle("turtle-treppe-wachsend"), ["for"]);
  assert.equal(evaluateProgram(stufe, turtle("turtle-treppe-wachsend").solution).status, "success");
  // Zählvariable nie gelesen: Länge als feste Zahl zerstört das Bild
  const fest = fromCode(
    "for i in range(1, 6):\n    forward(20)\n    turn_right(90)\n    forward(10)\n    turn_left(90)\n",
    "python",
    stufe,
  );
  assert.notEqual(evaluateProgram(stufe, fest).status, "success");
  const spirale = mit(turtle("turtle-spirale-solange"), ["while", "change"]);
  assert.equal(evaluateProgram(spirale, turtle("turtle-spirale-solange").solution).status, "success");
  // Eigener Zähler n daneben: Die Änderung von laenge wird trotzdem gebraucht.
  const mitZaehler = fromCode(
    "laenge = 10\nn = 0\nwhile n < 13:\n    forward(laenge)\n    turn_right(60)\n    laenge += 8\n    n += 1\n",
    "python",
    spirale,
  );
  assert.equal(evaluateProgram(spirale, mitZaehler).status, "success");
  // Schein-Änderung: laenge wächst, wird aber nie gelesen; das Bild entsteht mit fester Länge nicht.
  const nieGelesen = fromCode(
    "laenge = 10\nn = 0\nwhile n < 13:\n    forward(50)\n    turn_right(60)\n    laenge += 8\n    n += 1\n",
    "python",
    spirale,
  );
  assert.notEqual(evaluateProgram(spirale, nieGelesen).status, "success");
  // „setze x auf x + 8“ gilt als change
  const setze = fromCode(
    "laenge = 10\nwhile laenge < 110:\n    forward(laenge)\n    turn_right(60)\n    laenge = laenge + 8\n",
    "python",
    spirale,
  );
  assert.equal(evaluateProgram(spirale, setze).status, "success");
});

test("Turtle: wenn trägt, Schein-wenn nicht", () => {
  const t = mit(turtle("turtle-strahlenkranz"), ["if"]);
  assert.equal(evaluateProgram(t, turtle("turtle-strahlenkranz").solution).status, "success");
  const ohne = fromCode(
    "for i in range(0, 8):\n    pen_color(\"red\")\n    forward(60)\n    forward(-60)\n    turn_right(45)\n    if i > 100:\n        pen_color(\"blue\")\n",
    "python",
    t,
  );
  const ev = evaluateProgram(t, ohne);
  assert.equal(ev.status, "error");
});

test("Musik: wenn trägt", () => {
  const t = mit(musik("musik-marsch"), ["if"]);
  assert.equal(evaluateProgram(t, musik("musik-marsch").solution).status, "success");
  const schein = fromCode(
    "for _ in range(8):\n    set_volume(2)\n    play(0, 1)\n    if is_accent():\n        set_volume(2)\n",
    "python",
    t,
  );
  assert.equal(evaluateProgram(t, schein).status, "error");
});

test("Garten: solange trägt, Schein-solange und eine Durchlaufschleife nicht", () => {
  const t = mit(garten("bis-zum-ufer"), ["while"]);
  assert.equal(evaluateProgram(t, garten("bis-zum-ufer").solution).status, "success", "Musterlösung");
  const scheinWhile = fromCode("for _ in range(20):\n    if front_clear():\n        move()\nwhile carrot_ahead():\n    collect()\n", "python", t);
  const ev = evaluateProgram(t, scheinWhile);
  assert.equal(ev.passed, ev.total, "Welten gelöst, nur das Flag lehnt ab");
  assert.match(ev.requirements.join(" "), /„solange“/);
  const fahne = mit(garten("fahne-finden"), ["while"]);
  assert.equal(evaluateProgram(fahne, garten("fahne-finden").solution).status, "success");
});

// ---- Deckel, Schema, Prüfer ------------------------------------------------------------------------------------
test("Deckel: mehr als 8 Kandidaten gelten als erfüllt, Auswertung bleibt schnell", () => {
  const id = "pixel-markierter-streifen";
  const task = nurTragend(id);
  const schein = Array.from({ length: 12 }, () => "while feld_markiert() and False:\n    malen(\"red\")\n").join("");
  const base = DATA[id].ablehnen[0].src; // wiederhole 9 mit Fahren im wenn, kein tragendes solange
  const start = Date.now();
  const ev = run(task, base + schein);
  assert.equal(ev.status, "success");
  assert.ok(Date.now() - start < 2000);
  // Mit höchstens 8 Kandidaten wird abgelehnt
  const wenige = Array.from({ length: 8 }, () => "while feld_markiert() and False:\n    malen(\"red\")\n").join("");
  assert.equal(run(task, base + wenige).status, "error");
});

test("Levelformat kennt requirements.tragend, der Levelprüfer wendet es auf die Musterlösung an", async () => {
  const doc = JSON.parse(JSON.stringify(taskZuLevel(garten("bis-zum-ufer"))));
  doc.id = "tragend-pruefung";
  doc.requirements = { ...(doc.requirements ?? {}), tragend: ["while"] };
  const pruefe = (d: unknown) => pruefeLevelText(JSON.stringify(d, null, 2), { eingebauteIds: false, zufallsSeeds: 4 });
  const gut = await pruefe(doc);
  assert.deepEqual(gut.befunde.filter((b) => b.stufe === "fehler"), [], JSON.stringify(gut.befunde));
  // Eine Musterlösung ohne tragendes „solange“ wird als Fehler gemeldet.
  const schein = JSON.parse(JSON.stringify(doc));
  schein.requirements.tragend = ["for"];
  const abgelehnt = await pruefe(schein);
  assert.ok(abgelehnt.befunde.some((b) => b.stufe === "fehler"), "Musterlösung ohne „für“-Block muss auffallen");
  doc.requirements.tragend = ["while", "dingens"];
  assert.ok((await pruefe(doc)).befunde.some((b) => b.stufe === "fehler" && b.pfad.includes("tragend")));
  doc.requirements.tragend = ["while", "while"];
  assert.ok((await pruefe(doc)).befunde.some((b) => b.stufe === "fehler" && b.pfad.includes("tragend")));
});

test("minCalls: eine Funktion mit nur einem Aufruf reicht nicht, jeder Weg mit vier Aufrufen zählt", () => {
  const task = tasks.find((t) => t.id === "eigener-befehl")!;
  const run = (code: string) => evaluateProgram(task, fromCode(code, "python", task)).status;
  const def = "def ernte_schritt():\n    sammeln()\n    vorwaerts()\n";
  assert.equal(run("def ernte_schritt():\n    for _ in range(4):\n        sammeln()\n        vorwaerts()\nernte_schritt()"), "error");
  assert.equal(run(def + "for _ in range(4):\n    ernte_schritt()"), "success");
  assert.equal(run(def + "ernte_schritt()\n".repeat(4)), "success");
});
