import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { hausTasks } from "../../src/course/universes/hausTasks.ts";
import {
  regelInfo,
  sollListe,
  type HausSetup,
} from "../../src/course/universes/haus.ts";
import { snake, translateNames } from "../../src/course/commandNames.ts";

const task = (id: string) => hausTasks.find((item) => item.id === id)!;
const kapitel = (id: string) => hausTasks.filter((item) => item.chapterId === id);
const python = (t: Task, source: string) =>
  evaluateProgram(t, fromCode(source, "python", t));

test("haus: die drei Kapitel haben je 8 bis 12 Level, Rollen und Ids stimmen", () => {
  const ids = ["welt-haus", "welt-haus-regeln", "welt-haus-merken"];
  for (const id of ids) {
    const level = kapitel(id);
    assert.ok(level.length >= 8 && level.length <= 12, `${id}: ${level.length}`);
    const besonders = level.filter((t) => t.role !== "core").length;
    assert.ok(besonders >= 1 && besonders <= 3, `${id}: ${besonders} Knobelaufgaben`);
  }
  assert.equal(new Set(hausTasks.map((t) => t.id)).size, hausTasks.length);
  // Reihenfolge der Kapitel in der Liste
  assert.deepEqual(
    [...new Set(hausTasks.map((t) => t.chapterId))],
    ids,
  );
  for (const t of hausTasks) {
    assert.equal(t.universe, "haus");
    assert.equal(t.tips!.length, 3);
    assert.ok(t.description.length > 40, t.id);
    // Keine Gedankenstriche in App-Texten
    const texte = [t.title, t.subtitle, t.description, t.hint, ...t.tips!, t.check!.prompt, t.check!.explanation];
    for (const text of texte) assert.ok(!/—| – /.test(text), `${t.id}: Gedankenstrich in „${text}“`);
  }
});

test("haus: Musterlösungen erfüllen alle Runden in allen Darstellungen", () => {
  for (const t of hausTasks) {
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

test("haus: Starter und leeres Programm erfüllen das Ziel nicht", () => {
  for (const t of hausTasks) {
    if (t.starter.length) {
      const result = evaluateProgram(t, t.starter);
      assert.equal(result.status, "error", `${t.id}: Starter besteht schon`);
    }
    const leer = evaluateProgram(t, []);
    assert.equal(leer.status, "error", `${t.id}: leeres Programm besteht`);
  }
});

test("haus: Zufallsrunden (Kapitel 2 und 3) lösen die Musterlösung, auch als bewertete Runde", () => {
  const variabel = hausTasks.filter((t) => t.variableWorld);
  assert.equal(variabel.length, kapitel("welt-haus-regeln").length + kapitel("welt-haus-merken").length);
  for (const t of variabel)
    for (let seed = 0; seed < 25; seed++) {
      const runde = instantiateWorld(t, seed);
      const ergebnis = evaluateProgram(runde, runde.solution);
      assert.equal(ergebnis.status, "success", `${t.id}#${seed}: ${ergebnis.message}`);
      const bewertet = gradedRound(t, seed);
      const gesamt = evaluateProgram(bewertet, t.solution);
      assert.equal(gesamt.status, "success", `${t.id}#${seed} bewertet: ${gesamt.message}`);
      assert.ok(gesamt.total >= 1 + t.cases!.length + 4, `${t.id}: zu wenige Runden`);
    }
});

test("haus: Zufallsrunden sind abwechslungsreich und tragen die Abkürzungsfallen", () => {
  for (const t of hausTasks.filter((item) => item.variableWorld)) {
    let verschiedene = new Set<string>();
    for (let seed = 0; seed < 30; seed++) {
      const setup = instantiateWorld(t, seed).universeSetup as HausSetup;
      verschiedene.add(JSON.stringify(setup.takte));
      const soll = sollListe(setup);
      const info = regelInfo(setup);
      for (const name of info.variiert)
        assert.ok(
          new Set(soll.map((s) => JSON.stringify(s[name]))).size >= 2,
          `${t.id}#${seed}: ${name} ändert sich nie`,
        );
      assert.ok(info.gut?.(setup.takte, soll, setup.regel) ?? true, `${t.id}#${seed}: Abkürzungsfalle fehlt`);
    }
    assert.ok(verschiedene.size >= 20, `${t.id}: nur ${verschiedene.size} verschiedene Verläufe`);
  }
});

test("haus: deutsche und englische Namen führen zum selben Programm", () => {
  const t = task("haus-licht-schleife");
  const deutsch = toCode(t.solution, "python");
  assert.match(deutsch, /tag_laeuft\(\)/);
  assert.match(deutsch, /lampe_an\(\)/);
  const englisch = translateNames(deutsch, "python", "en", "haus");
  assert.match(englisch, /day_running\(\)/);
  assert.match(englisch, /lamp_on\(\)/);
  assert.equal(snake("dayRunning"), "day_running");
  assert.equal(python(t, englisch).status, "success");
});

test("haus: die Welt meldet Fehler mit Takt, Aktor, Soll, Ist und Messwert", () => {
  const licht = task("haus-licht-schleife");
  // Immer an: scheitert im ersten hellen Takt.
  const falsch = python(
    licht,
    "while tag_laeuft():\n    lampe_an()\n    warte()",
  );
  assert.equal(falsch.status, "error");
  assert.match(falsch.message, /Takt \d+ von \d+/);
  assert.match(falsch.message, /die Lampe ist an, sie sollte aus sein/);
  assert.match(falsch.message, /Helligkeit \d+/);

  // Ohne warte() endet die Schleife nie.
  const endlos = python(licht, "while tag_laeuft():\n    lampe_an()");
  assert.equal(endlos.status, "error");

  // Programm endet zu früh.
  const kurz = python(licht, "lampe_an()");
  assert.equal(kurz.status, "error");
  assert.match(kurz.message, /endete schon in Takt 1/);

  // Nach dem Tag gibt es keine Messwerte mehr.
  const nachher = runProgram(
    licht,
    fromCode("while tag_laeuft():\n    warte()\nif helligkeit() < 30:\n    lampe_an()", "python", licht),
  );
  assert.equal(nachher.status, "error");
  assert.match(nachher.message, /Tag ist schon vorbei/);
  const spaet = runProgram(
    licht,
    fromCode("while tag_laeuft():\n    warte()\nlampe_an()", "python", licht),
  );
  assert.match(spaet.message, /Tag ist schon vorbei/);
});

test("haus: typische Fehlprogramme scheitern an den Randfällen", () => {
  // Kapitel 1: konstante Antwort, Schwelle mit <=, fehlendes sonst
  assert.equal(python(task("haus-anzeige-temperatur"), "zeige(20)").status, "error");
  assert.equal(
    python(task("haus-heizung-kalt"), "if temperatur() <= 19:\n    heizung_an()").status,
    "error",
  );
  assert.equal(
    python(task("haus-licht-wenn-sonst"), "if helligkeit() < 30:\n    lampe_an()").status,
    "error",
  );
  assert.equal(
    python(
      task("haus-wetter-ampel"),
      "if temperatur() < 15:\n    zeige_text(\"kalt\")\nelse:\n    if temperatur() < 24:\n        zeige_text(\"warm\")\n    else:\n        zeige_text(\"heiß\")",
    ).status,
    "error",
  );
  assert.throws(
    () => python(task("haus-anzeige-temperatur"), "zeige(\"warm\")"),
    /Zahl/,
  );

  // Kapitel 2: nur ein Grund für das Fenster, or statt and, fehlende Klammer
  for (let seed = 0; seed < 12; seed++) {
    const t = gradedRound(task("haus-fenster-regen-kalt"), seed);
    assert.equal(
      python(t, "while tag_laeuft():\n    if regen():\n        fenster_zu()\n    else:\n        fenster_auf()\n    warte()").status,
      "error",
    );
    const bewegung = gradedRound(task("haus-licht-bewegung"), seed);
    assert.equal(
      python(bewegung, "while tag_laeuft():\n    if bewegung() or helligkeit() < 40:\n        lampe_an()\n    else:\n        lampe_aus()\n    warte()").status,
      "error",
    );
    const nacht = gradedRound(task("haus-alarm-nacht"), seed);
    assert.equal(
      python(nacht, "while tag_laeuft():\n    if tuer_offen() and uhrzeit() < 6 or uhrzeit() >= 22:\n        alarm_an()\n    else:\n        alarm_aus()\n    warte()").status,
      "error",
    );
  }

  // Kapitel 3: Startwerte, falsche Reihenfolge, Takte statt Flanken, einfache Schwelle statt Hysterese
  for (let seed = 0; seed < 12; seed++) {
    const hoch = gradedRound(task("haus-hoechstwert"), seed);
    assert.equal(
      python(hoch, "hoechst = 0\nwhile tag_laeuft():\n    if temperatur() > hoechst:\n        hoechst = temperatur()\n    zeige(hoechst)\n    warte()").status,
      "error",
      "Startwert 0 muss am Frosttag scheitern",
    );
    const aenderung = gradedRound(task("haus-aenderung"), seed);
    assert.equal(
      python(aenderung, "letzte = temperatur()\nwhile tag_laeuft():\n    letzte = temperatur()\n    zeige(temperatur() - letzte)\n    warte()").status,
      "error",
    );
    const besucher = gradedRound(task("haus-besucher"), seed);
    assert.equal(
      python(besucher, "besucher = 0\nwhile tag_laeuft():\n    if bewegung():\n        besucher = besucher + 1\n    zeige(besucher)\n    warte()").status,
      "error",
    );
    const heizung = gradedRound(task("haus-hysterese"), seed);
    assert.equal(
      python(heizung, "while tag_laeuft():\n    if temperatur() < 19:\n        heizung_an()\n    else:\n        heizung_aus()\n    warte()").status,
      "error",
      "einfache Schwelle ist keine Hysterese",
    );
    assert.equal(
      python(heizung, "while tag_laeuft():\n    if temperatur() < 22:\n        heizung_an()\n    else:\n        heizung_aus()\n    warte()").status,
      "error",
    );
  }
});

test("haus: Soll-Berechnung der Regeln an einem kleinen Beispiel", () => {
  const takte = [20, 18, 20, 23, 22, 18].map((temp, i) => ({
    stunde: 6 + i,
    temp,
    hell: 50,
    bewegung: false,
    tuer: false,
    regen: false,
  }));
  const heizung = sollListe({ regel: { art: "hysterese", s1: 19, s2: 22 }, takte }).map((s) => s.heizung);
  assert.deepEqual(heizung, [false, true, true, false, false, true]);
  const zaehler = sollListe({ regel: { art: "hysterese-zaehler", s1: 19, s2: 22 }, takte }).map((s) => s.anzeige);
  assert.deepEqual(zaehler, [0, 1, 1, 1, 1, 2]);
  const mittel = sollListe({ regel: { art: "mittel" }, takte }).map((s) => Number(s.anzeige));
  assert.ok(Math.abs(mittel[2] - 58 / 3) < 1e-9);
});

test("haus: Verknüpfungen, warte() und die zurückwirkende Heizung", () => {
  const fenster = python(
    task("haus-fenster-regen-kalt"),
    "while tag_laeuft():\n    fenster_auf()\n    if regen():\n        fenster_zu()\n    if temperatur() < 10:\n        fenster_zu()\n    warte()",
  );
  assert.equal(fenster.status, "error");
  assert.match(fenster.message, /oder/);
  const endlos = python(task("haus-takt-warte"), "while tag_laeuft():\n    heizung_an()");
  assert.match(endlos.message, /Der Takt endet nie/);
  // Dauerheizen treibt die Temperatur über den Verlauf bei richtiger Steuerung.
  const heizen = runProgram(
    task("haus-hysterese"),
    fromCode("while tag_laeuft():\n    heizung_an()\n    warte()", "python", task("haus-hysterese")),
  );
  const setup = task("haus-hysterese").universeSetup as HausSetup;
  const temps = (heizen.universe as { temps: number[] }).temps;
  assert.ok(temps[temps.length - 1] > setup.takte[setup.takte.length - 1].temp);
});
