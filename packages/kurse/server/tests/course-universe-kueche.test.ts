import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { programFromWorkspace, workspaceForProgram } from "../../src/course/blockProgram.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { snake, translateNames } from "../../src/course/commandNames.ts";
import { kuecheTasks } from "../../src/course/universes/kuecheTasks.ts";
import { fertigstellen, mittlereWartezeit, schlangeVon, type KuecheSetup } from "../../src/course/universes/kueche.ts";

const task = (id: string) => kuecheTasks.find((item) => item.id === id)!;
const py = (...zeilen: string[]) => zeilen.join("\n");
/** Bewertet ein Programm; Parser- und Prüffehler zählen als „nicht bestanden“. */
const pruefe = (t: Task, source: string): { status: string; message: string } => {
  try {
    return evaluateProgram(t, fromCode(source, "python", t));
  } catch (error) {
    return { status: "invalid", message: (error as Error).message };
  }
};
const lauf = (t: Task, source: string) => runProgram(t, fromCode(source, "python", t));

test("küche: drei Kapitel mit 8 bis 10 Leveln, davon 1 bis 3 Kür, Texte ohne Gedankenstrich", () => {
  const ids = ["welt-kueche", "welt-kueche-parallel", "welt-kueche-bestellungen"];
  assert.deepEqual([...new Set(kuecheTasks.map((t) => t.chapterId))], ids);
  for (const id of ids) {
    const level = kuecheTasks.filter((t) => t.chapterId === id);
    assert.ok(level.length >= 8 && level.length <= 10, `${id}: ${level.length}`);
    const kuer = level.filter((t) => t.role !== "core").length;
    assert.ok(kuer >= 1 && kuer <= 3, `${id}: ${kuer} Kür`);
  }
  assert.equal(new Set(kuecheTasks.map((t) => t.id)).size, kuecheTasks.length);
  for (const t of kuecheTasks) {
    assert.equal(t.universe, "kueche");
    assert.equal(t.tips!.length, 3);
    assert.equal(new Set(t.check!.options.map((o) => o.label)).size, 3, t.id);
    const texte = [t.title, t.subtitle, t.description, t.hint, ...t.tips!, t.check!.prompt, t.check!.explanation, ...t.check!.options.map((o) => o.label)];
    for (const text of texte) assert.ok(!/—| – /.test(text), `${t.id}: Gedankenstrich in „${text}“`);
    // Zufallslevel sagen, dass mehrfach geprüft wird.
    if (t.variableWorld) assert.match(t.description, /geprüft/, t.id);
  }
});

test("küche: Musterlösungen erfüllen alle Runden in allen Darstellungen", () => {
  for (const t of kuecheTasks) {
    const programs = [
      t.solution,
      fromCode(toCode(t.solution, "python"), "python", t),
      fromCode(toCode(t.solution, "javascript"), "javascript", t),
      programFromWorkspace(JSON.parse(JSON.stringify(workspaceForProgram(t.solution)))),
    ];
    for (const program of programs) {
      const result = evaluateProgram(t, program);
      assert.equal(result.status, "success", `${t.id}: ${result.message}`);
      assert.equal(result.passed, t.cases!.length, t.id);
    }
  }
});

test("küche: 30 Runden je Level, sichtbar und bewertet", () => {
  for (const t of kuecheTasks)
    for (let seed = 0; seed < 30; seed++) {
      const runde = instantiateWorld(t, seed);
      const ergebnis = evaluateProgram(runde, runde.solution);
      assert.equal(ergebnis.status, "success", `${t.id}#${seed}: ${ergebnis.message}`);
      const bewertet = evaluateProgram(gradedRound(t, seed), t.solution);
      assert.equal(bewertet.status, "success", `${t.id}#${seed} bewertet: ${bewertet.message}`);
    }
});

test("küche: Starter und leeres Programm erfüllen das Ziel nicht", () => {
  for (const t of kuecheTasks) {
    if (t.starter.length) assert.equal(evaluateProgram(t, t.starter).status, "error", `${t.id}: Starter besteht schon`);
    assert.equal(evaluateProgram(t, []).status, "error", `${t.id}: leeres Programm besteht`);
  }
});

// ------------------------------------------------------------------ Umgehungen

const toast = py("def toast(belag):", '    starte("rösten")', '    warte_auf("rösten")', "    mache(belag)", "    serviere(belag)");
const pfannkuchen = py('    starte("backen")', '    warte_auf("backen")', '    serviere("pfannkuchen")');
const blech = py('    starte("backen")', '    warte_auf("backen")', '    serviere("kekse")');
const sonntag = py('starte("braten")', 'starte("wasser")', 'warte_auf("wasser")', 'starte("knödel")', 'warte_auf("knödel")', 'warte_auf("braten")', 'serviere("sonntagsessen")');
const waffel = py('mache("teig")', 'starte("backen")', 'warte_auf("backen")', 'mache("verzieren")', 'serviere("waffel")');
const sortiert = py("for m in range(1, 9):", "    for i in range(laenge_von(zettel)):", "        if dauer(zettel[i]) == m:", "            mache(zettel[i])", "            serviere(zettel[i])");
const lesen = "zettel = naechste_eingabe()";

const UMGEHUNGEN: Record<string, string[]> = {
  "kueche-brot": [py('mache("belegen")', 'mache("schneiden")', 'mache("buttern")', 'serviere("brot")')],
  "kueche-obstsalat": [py('mache("schnippeln")', 'mache("mischen")', 'mache("anrühren")', 'mache("bestreuen")', 'serviere("obstsalat")')],
  "kueche-eier": [
    py('mache("kochen")', 'mache("anrichten")', 'serviere("eier")'),
    py('starte("kochen")', "warte(5)", 'mache("anrichten")', 'serviere("eier")'),
  ],
  "kueche-nudeln": [py('starte("wasser")', "warte(5)", 'starte("nudeln")', "warte(9)", 'mache("untermischen")', 'serviere("pasta")')],
  "kueche-fehler": [py('mache("soße")', 'mache("gemüse")', 'warte_auf("soße")', 'starte("reis")', 'mache("anrichten")', 'serviere("curry")')],
  "kueche-pfannkuchen": [py('mache("teig")', ...Array(3).fill(pfannkuchen.replace(/^ {4}/gm, "")))],
  "kueche-ansage": [
    py("sage_dauer(27)", 'mache("teig")', 'starte("backen")', 'warte_auf("backen")', 'mache("glasieren")', 'serviere("kuchen")'),
    py('mache("teig")', 'starte("backen")', 'warte_auf("backen")', 'mache("glasieren")', "sage_dauer(uhr())", 'serviere("kuchen")'),
  ],
  "kueche-kekse": [
    py("for _ in range(3):", '    mache("teig")', blech, blech),
    py("for _ in range(3):", '    mache("teig")', "for _ in range(6):", blech),
  ],
  "kueche-teig-leer": [py('mache("teig")', "for _ in range(3):", pfannkuchen)],
  "kueche-nebenbei": [
    py('mache("pesto")', 'starte("nudeln")', 'warte_auf("nudeln")', 'serviere("pasta")'),
    py('starte("nudeln")', 'warte_auf("nudeln")', 'mache("pesto")', 'serviere("pasta")'),
  ],
  "kueche-zwei-pausen": [
    py('starte("wasser")', 'warte_auf("wasser")', 'starte("nudeln")', 'mache("waschen")', 'mache("anmachen")', 'warte_auf("nudeln")', 'serviere("teller")'),
    py('mache("waschen")', 'starte("wasser")', 'mache("anmachen")', 'warte_auf("wasser")', 'starte("nudeln")', 'warte_auf("nudeln")', 'serviere("teller")'),
  ],
  "kueche-zwei-platten": [py('starte("reis")', 'mache("salat")', 'warte_auf("reis")', 'starte("curry")', 'warte_auf("curry")', 'serviere("teller")')],
  "kueche-drei-toepfe": [py('starte("pudding")', 'starte("reis")', 'warte_auf("pudding")', 'starte("suppe")', 'warte_auf("suppe")', 'serviere("menü")')],
  "kueche-frisch": [py('starte("braten")', 'starte("kartoffeln")', 'starte("gemüse")', 'warte_auf("braten")', 'serviere("teller")')],
  "kueche-startzeit": [
    py('starte("auflauf")', "pause = 17", "warte(pause)", 'starte("gemüse")', 'warte_auf("auflauf")', 'serviere("teller")'),
    py('starte("auflauf")', "pause = 0", 'warte(dauer("auflauf") - dauer("gemüse"))', 'starte("gemüse")', 'warte_auf("auflauf")', 'serviere("teller")'),
  ],
  "kueche-kette": [
    py('sage_dauer(dauer("braten"))', sonntag),
    py('sage_dauer(dauer("braten") + dauer("wasser") + dauer("knödel"))', sonntag),
  ],
  "kueche-wer-laenger": [py('starte("reis")', 'warte(dauer("reis") - dauer("linsen"))', 'starte("linsen")', 'warte_auf("linsen")', 'serviere("teller")')],
  "kueche-passt-noch": [py('starte("braten")', "for _ in range(4):", '    mache("schmieren")', '    serviere("brötchen")', 'warte_auf("braten")', 'serviere("teller")')],
  "kueche-bleche": [py("for _ in range(3):", '    mache("teig")', '    starte("backen")', '    warte_auf("backen")', '    serviere("blech")')],
  "kueche-funktion": [py(waffel, 'mache("pressen")', 'serviere("saft")', waffel)],
  "kueche-parameter": [py(...["käse", "ei", "tomate", "ei"].flatMap((b) => ['starte("rösten")', 'warte_auf("rösten")', `mache("${b}")`, `serviere("${b}")`]))],
  "kueche-liste": [py(toast, 'toast("käse")', 'toast("ei")', 'toast("tomate")')],
  "kueche-zettel": [
    py(toast, lesen, "toast(zettel[0])", "toast(zettel[1])", "toast(zettel[2])"),
    // Jeder mögliche Platz einzeln
    py(toast, lesen, "toast(zettel[0])", "toast(zettel[1])", "toast(zettel[2])", ...[3, 4, 5].flatMap((i) => [`if laenge_von(zettel) > ${i}:`, `    toast(zettel[${i}])`])),
  ],
  "kueche-freie-platte": [py(lesen, "for i in range(laenge_von(zettel)):", "    starte(zettel[i])", "    warte_auf(zettel[i])", "    serviere(zettel[i])")],
  "kueche-schlange": [
    // Saft sofort nach dem Ei
    py(toast, "schlange = naechste_eingabe()", "for i in range(laenge_von(schlange)):", "    toast(schlange[i])", '    if schlange[i] == "ei":', '        mache("saft")', '        serviere("saft")'),
    // Zwei Durchgänge ohne append
    py(toast, "schlange = naechste_eingabe()", "for i in range(laenge_von(schlange)):", "    toast(schlange[i])", "for i in range(laenge_von(schlange)):", '    if schlange[i] == "ei":', '        mache("saft")', '        serviere("saft")'),
    // Alibi-append auf eine andere Liste
    py(toast, "schlange = naechste_eingabe()", "andere = []", 'andere.append("saft")', "for i in range(laenge_von(schlange)):", "    toast(schlange[i])", "for i in range(laenge_von(schlange)):", '    if schlange[i] == "ei":', '        mache("saft")', '        serviere("saft")'),
  ],
  "kueche-kurz": [py(lesen, "for i in range(laenge_von(zettel)):", "    mache(zettel[i])", "    serviere(zettel[i])")],
  "kueche-mittel": [
    py(lesen, "summe = 0", "for i in range(laenge_von(zettel)):", "    summe = summe + dauer(zettel[i])", "ausgeben(summe / laenge_von(zettel))", "ausgeben(summe / laenge_von(zettel))", sortiert),
  ],
  "kueche-extra": [py(toast, lesen, "for i in range(laenge_von(zettel)):", "    toast(zettel[i])")],
  "kueche-schluss": [py(toast, "for _ in range(2):", "    toast(naechste_eingabe())")],
};

test("küche: je Level scheitert mindestens eine Umgehung", () => {
  for (const t of kuecheTasks) {
    const wege = UMGEHUNGEN[t.id];
    assert.ok(wege?.length, `${t.id}: keine Umgehung geprüft`);
    wege.forEach((source, i) => {
      // Die Umgehung muss auch in der bewerteten Runde scheitern.
      for (const runde of [t, gradedRound(t, 3)])
        assert.notEqual(pruefe(runde, source).status, "success", `${t.id}: Umgehung ${i + 1} besteht`);
    });
  }
});

test("küche: vernünftige andere Lösungen bestehen", () => {
  const andere: [string, string][] = [
    ["kueche-obstsalat", py('mache("anrühren")', 'mache("schnippeln")', 'mache("mischen")', 'mache("bestreuen")', 'serviere("obstsalat")')],
    ["kueche-fehler", py('mache("gemüse")', 'starte("soße")', 'warte_auf("soße")', 'starte("reis")', "warte(9)", 'mache("anrichten")', 'serviere("curry")')],
    ["kueche-drei-toepfe", py('starte("suppe")', 'starte("pudding")', 'warte_auf("pudding")', 'starte("reis")', 'warte_auf("reis")', 'serviere("menü")')],
    ["kueche-frisch", py('starte("braten")', "warte(7)", 'starte("kartoffeln")', "warte(5)", 'starte("gemüse")', 'warte_auf("braten")', 'serviere("teller")')],
    ["kueche-bleche", py('mache("teig")', "for _ in range(3):", '    starte("backen")', '    mache("teig")', '    warte_auf("backen")', '    serviere("blech")')],
    ["kueche-fehler", py('starte("reis")', 'mache("gemüse")', 'warte_auf("reis")', 'starte("soße")', 'warte_auf("soße")', 'mache("anrichten")', 'serviere("curry")')],
    ["kueche-fehler", py('mache("gemüse")', 'starte("reis")', 'warte_auf("reis")', 'starte("soße")', 'warte_auf("soße")', 'mache("anrichten")', 'serviere("curry")')],
    ["kueche-zettel", py(toast, lesen, "i = 0", "while i < laenge_von(zettel):", "    toast(zettel[i])", "    i = i + 1")],
  ];
  for (const [id, source] of andere) {
    const ergebnis = pruefe(task(id), source);
    assert.equal(ergebnis.status, "success", `${id}: ${ergebnis.message}`);
  }
});

// ------------------------------------------------------------------ Regeln und Meldungen

test("küche: innerhalb der Welt werden Blöcke nie weniger", () => {
  kuecheTasks.slice(1).forEach((t, i) => {
    for (const block of kuecheTasks[i].available) assert.ok(t.available.includes(block), `${t.id}: ${block} fehlt`);
  });
});

test("küche: warte_auf wartet auf das laufende Stück, auch wenn eines bereitliegt", () => {
  const state = lauf(task("kueche-zwei-platten"), py('starte("curry")', "warte(10)", 'starte("curry")', 'warte_auf("curry")'));
  assert.equal((state.universe as { uhr: number }).uhr, 20);
});

test("küche: Fehlermeldungen nennen Schritt, Gerät und Minute", () => {
  const meldung = (id: string, ...zeilen: string[]) => {
    const state = lauf(task(id), py(...zeilen));
    assert.equal(state.status, "error", zeilen.join(" / "));
    return state.message;
  };
  assert.match(meldung("kueche-brot", 'mache("braten")'), /Den Schritt „braten“ gibt es in diesem Rezept nicht/);
  assert.match(meldung("kueche-eier", 'mache("kochen")'), /läuft von allein, nimm starte\(\)/);
  assert.match(meldung("kueche-eier", 'starte("anrichten")'), /macht Nutrotto selbst, nimm mache\(\)/);
  assert.match(meldung("kueche-brot", 'mache("buttern")'), /Für „buttern“ brauchst du erst „schneiden“/);
  assert.match(meldung("kueche-eier", 'starte("kochen")', "warte(6)", 'mache("anrichten")'), /läuft noch 1 Minute,/);
  assert.match(meldung("kueche-zwei-platten", 'starte("reis")', 'starte("curry")', 'starte("reis")'), /Für „reis“ ist keine Platte frei/);
  assert.match(meldung("kueche-bleche", 'mache("teig")', 'starte("backen")', 'mache("teig")', 'starte("backen")', 'mache("teig")', 'starte("backen")', 'starte("backen")'), /brauchst du erst „teig“|Der Ofen ist belegt/);
  assert.match(meldung("kueche-bleche", 'mache("teig")', 'mache("teig")', 'starte("backen")', 'starte("backen")'), /Der Ofen ist belegt/);
  assert.match(meldung("kueche-nebenbei", 'warte_auf("nudeln")'), /läuft gar nicht, starte es zuerst/);
  assert.match(meldung("kueche-eier", "warte(121)"), /0 bis 120/);
  assert.match(meldung("kueche-frisch", 'starte("gemüse")', "warte(11)"), /Minute 11: „gemüse“ stand zu lange \(höchstens 3 Minuten\)/);
  assert.match(meldung("kueche-brot", 'serviere("torte")'), /Das Gericht „torte“ gibt es nicht/);
  assert.match(meldung("kueche-nebenbei", 'starte("nudeln")', 'mache("pesto")', 'warte_auf("nudeln")', 'serviere("pasta")', 'serviere("pasta")'), /hat niemand \(mehr\) bestellt/);
  assert.match(meldung("kueche-ansage", 'mache("teig")', "sage_dauer(5)"), /einmal, ganz am Anfang/);
});

test("küche: Voraussetzung wird nur verbraucht, wenn der Schritt wirklich beginnt", () => {
  const state = lauf(task("kueche-bleche"), py('mache("teig")', 'mache("teig")', 'starte("backen")', 'starte("backen")'));
  assert.equal((state.universe as { vorrat: Record<string, number[]> }).vorrat.teig.length, 1);
});

test("küche: Zielzeit, Ansage und Durchschnitt", () => {
  assert.equal(mittlereWartezeit([8, 2]), 9);
  assert.match(pruefe(task("kueche-nebenbei"), py('mache("pesto")', 'starte("nudeln")', 'warte_auf("nudeln")', 'serviere("pasta")')).message, /Zu spät: Minute 16, erlaubt ist Minute 10/);
  assert.match(pruefe(task("kueche-kette"), py("sage_dauer(1)", sonntag)).message, /Du hast Minute 1 angesagt, richtig ist Minute 22/);
  const kette = fertigstellen(structuredClone(task("kueche-kette").cases![1].universeSetup as KuecheSetup));
  assert.equal(kette.ziel, 18);
  const schlange = task("kueche-schlange").cases![1].universeSetup as KuecheSetup;
  assert.deepEqual(schlangeVon(schlange), ["käse", "ei", "ei", "tomate", "saft", "saft"]);
});

test("küche: Zufallszettel enthalten den Auslöser", () => {
  for (const [id, wort] of [["kueche-schlange", "ei"], ["kueche-extra", "salat"]] as const)
    for (let seed = 0; seed < 30; seed++)
      assert.ok((instantiateWorld(task(id), seed).universeSetup as KuecheSetup).bestellung.includes(wort), `${id}#${seed}`);
});

test("küche: deutsche und englische Namen, andere Welten behalten ihr „warte“", () => {
  const t = task("kueche-eier");
  const deutsch = toCode(t.solution, "python");
  assert.match(deutsch, /starte\("kochen"\)/);
  assert.match(deutsch, /warte\(7\)/);
  const englisch = translateNames(deutsch, "python", "en", "kueche");
  assert.match(englisch, /turn_on\("kochen"\)/);
  assert.match(englisch, /wait_minutes\(7\)/);
  assert.equal(snake("waitUntil"), "wait_until");
  assert.equal(pruefe(t, englisch).status, "success");
  assert.match(translateNames("warte()", "python", "en", "haus"), /next_tick\(\)/);
});
