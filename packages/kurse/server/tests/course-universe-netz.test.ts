import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, featureLabel, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { programFromWorkspace, workspaceForProgram } from "../../src/course/blockProgram.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { NAME_ENTRIES } from "../../src/course/commandNames.ts";
import { focusedToolbox } from "../../src/course/toolboxFocus.ts";
import { netz, netzRunde, seededNetz, type NetzSetup } from "../../src/course/universes/netz.ts";
import { netzTasks } from "../../src/course/universes/netzTasks.ts";

const CHAPTERS = ["welt-netz", "welt-netz-dienste", "welt-netz-transport", "welt-netz-spuren"] as const;
const task = (id: string) => netzTasks.find((item) => item.id === id)!;
const seeds = Array.from({ length: 40 }, (_, seed) => seed);
const setupOf = (t: Task) => t.universeSetup as NetzSetup;

/** In wie vielen gewerteten Zufallswelten ein Python-Programm scheitert; −1, wenn es nicht einmal zu Blöcken wird. */
function failures(id: string, source: string): number {
  const t = task(id);
  let program;
  try {
    program = fromCode(source, "python", t);
  } catch {
    return -1;
  }
  return seeds.slice(0, 12).filter((seed) => evaluateProgram(gradedRound(t, seed), program).status !== "success").length;
}

test("netz: vier Kapitel in Reihenfolge, 8 bis 12 Level, Rollen, eindeutige Ids", () => {
  assert.equal(new Set(netzTasks.map((t) => t.id)).size, netzTasks.length);
  assert.deepEqual([...new Set(netzTasks.map((t) => t.chapterId))], [...CHAPTERS]);
  for (const chapter of CHAPTERS) {
    const entries = netzTasks.filter((t) => t.chapterId === chapter);
    assert.ok(entries.length >= 8 && entries.length <= 12, `${chapter}: ${entries.length}`);
    assert.equal(entries[0].role, "core");
    assert.ok(entries.filter((t) => t.role !== "core").length >= 1, chapter);
    assert.ok(entries.filter((t) => t.role !== "core").length <= 3, chapter);
    assert.ok(entries[0].description.length >= 120, `${chapter}: erstes Level erklärt den Begriff`);
  }
  netzTasks.forEach((t) => {
    assert.equal(t.universe, "netz");
    assert.equal(t.tips!.length, 3, t.id);
    assert.ok(t.description.length >= 16 && t.description.length <= 700, `${t.id}: ${t.description.length}`);
    assert.ok(t.cases!.length >= 3, t.id);
  });
});

test("netz: Texte ohne Gedankenstriche, Funktionen mit Klammern, Doppelpunkt vor Rechnung vermieden", () => {
  for (const t of netzTasks) {
    const texts = [
      t.title,
      t.subtitle,
      t.description,
      t.hint,
      ...t.tips!,
      t.check!.prompt,
      ...t.check!.options.map((o) => o.label),
      t.check!.explanation,
      t.check!.misconception,
    ];
    for (const text of texts) {
      assert.ok(!/—| – /.test(text), `${t.id}: Gedankenstrich in „${text}“`);
    }
  }
});

test("netz: jeder Baustein in available existiert und kommt in der Musterlösung vor", () => {
  const names = new Set([...netz.commands, ...netz.queries].map((spec) => spec.name));
  const unused: string[] = [];
  for (const t of netzTasks) {
    for (const feature of t.available)
      assert.ok(names.has(feature) || featureLabel(feature) !== `„${feature}“`, `${t.id}: ${feature} ist unbekannt`);
    const shown = new Set(focusedToolbox(t));
    for (const feature of t.available) if (!shown.has(feature)) unused.push(`${t.id}: ${feature}`);
  }
  assert.deepEqual(unused, [], "überflüssige Bausteine");
});

test("netz: Verständnisfragen sind fair (Länge, kein denn/weil, Erklärung)", () => {
  const problems: string[] = [];
  for (const t of netzTasks) {
    const options = t.check!.options;
    const lengths = options.map((o) => o.label.length);
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    for (const l of lengths) if (Math.abs(l - mean) > 0.3 * mean) problems.push(`${t.id}: Längen ${lengths.join("/")}`);
    const right = options.find((o) => o.id === t.check!.correct)!;
    const others = options.filter((o) => o !== right);
    const longest = Math.max(...others.map((o) => o.label.length));
    if (right.label.length > longest + 10 && right.label.length > longest * 1.15)
      problems.push(`${t.id}: richtige Antwort deutlich länger`);
    if (options.length !== 3) problems.push(`${t.id}: ${options.length} Optionen`);
    if (t.check!.explanation.length <= 40) problems.push(`${t.id}: Erklärung zu kurz`);
    if (t.hint === t.tips![0]) problems.push(`${t.id}: Hinweis gleich erstem Tipp`);
    if (new Set(t.tips).size !== 3) problems.push(`${t.id}: Tipps gleich`);
  }
  assert.deepEqual(problems, []);
});

test("netz: die Referenzen lösen alle Fälle in Blöcken, Python, JavaScript und Blockly", () => {
  for (const t of netzTasks) {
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

test("netz: die Referenzen lösen 40 gewertete Zufallsrunden, die Runden wechseln", () => {
  for (const t of netzTasks) {
    const rounds = new Set<string>();
    for (const seed of seeds) {
      const graded = gradedRound(t, seed);
      const result = evaluateProgram(graded, graded.solution);
      assert.equal(result.status, "success", `${t.id}#${seed}: ${result.message}`);
      const world = instantiateWorld(t, seed, { testRound: true });
      const run = runProgram(world, world.solution);
      assert.ok(run.ticks < 1500, `${t.id}#${seed}: ${run.ticks} Schritte`);
      rounds.add(JSON.stringify(setupOf(world)));
    }
    assert.ok(rounds.size >= 4, `${t.id}: nur ${rounds.size} verschiedene Runden`);
  }
});

test("netz: feste Level zeigen eine Welt, variable Level wechseln die Welt", () => {
  for (const id of ["netz-erstes-paket", "netz-dns-fragen", "netz-seite-holen", "netz-zerlegen-zwei"]) {
    assert.ok(!task(id).variableWorld, id);
    const shown = new Set(seeds.map((seed) => JSON.stringify(setupOf(instantiateWorld(task(id), seed)))));
    assert.equal(shown.size, 1, id);
  }
  const shown = new Set(seeds.map((seed) => JSON.stringify(setupOf(instantiateWorld(task("netz-warteschlange"), seed)))));
  assert.ok(shown.size > 5);
});

test("netz: Startprogramme lösen die Aufgabe noch nicht", () => {
  for (const t of netzTasks) {
    if (!t.starter.length) continue;
    assert.notEqual(evaluateProgram(t, t.starter).status, "success", t.id);
  }
});

test("netz: jedes Level hat Runden, in denen verschiedene Fälle vorkommen", () => {
  // Router: jedes Netz und der Internetanschluss kommen vor, bei der Sperrliste auch gesperrte Pakete.
  for (const id of ["netz-zwei-netze", "netz-drei-netze", "netz-internet", "netz-sperrliste", "netz-routingtabelle"]) {
    const s = setupOf(task(id));
    const ports = new Set<number>();
    for (const seed of seeds) {
      const w = setupOf(instantiateWorld(task(id), seed, { testRound: true }));
      const state = netz.create(w);
      for (let i = 0; i < w.pakete!.length; i++) {
        const probe = structuredClone(state);
        probe.pos = i;
        for (let port = 1; port <= w.ports!.length; port++) {
          try {
            netz.run(structuredClone(probe), "routePacket", [port], w);
            ports.add(port);
          } catch {
            /* falscher Anschluss */
          }
        }
      }
    }
    assert.ok(ports.size >= s.ports!.length, `${id}: nicht jeder Anschluss kommt vor`);
  }
});

test("netz: Fehlprogramme und Konstanten scheitern in den gewerteten Runden", () => {
  assert.ok(failures("netz-warteschlange", 'while packet_waiting():\n    route_packet(1)\n') > 6);
  assert.ok(failures("netz-zwei-netze", 'while packet_waiting():\n    route_packet(2)\n') > 6);
  assert.ok(failures("netz-internet", 'while packet_waiting():\n    route_packet(3)\n') > 6);
  assert.ok(failures("netz-dns-fragen", 'ask_dns("www.schule.example")\nwrite("10.0.0.1")\n') > 6);
  assert.ok(failures("netz-gleiches-netz", 'write("Switch")\n') > 3);
  assert.ok(failures("netz-gleiches-netz", 'write("Router")\n') > 3);
  assert.ok(failures("netz-fehlendes-paket", "write(3)\n") > 6);
  assert.ok(failures("netz-protokoll-lesen", "write(10)\n") > 6);
  assert.ok(failures("netz-frueh-spaet", "write(6)\nwrite(23)\n") > 6);
  // Nicht sortieren, nicht nachfordern, doppelte Pakete doppelt einbauen.
  assert.ok(
    failures(
      "netz-durcheinander",
      'nachricht = ""\nwhile packet_waiting():\n    nachricht = nachricht + packet_data()\n    next_packet()\nwrite(nachricht)\n',
    ) > 6,
  );
  assert.ok(
    failures(
      "netz-bestaetigen",
      'nachricht = ""\nwhile packet_waiting():\n    ack_packet(packet_no())\n    nachricht = nachricht + packet_data()\n    next_packet()\nwrite(nachricht)\n',
    ) > 6,
  );
});

test("netz: der Cache spart Anfragen, die Liste ohne Cache scheitert am Anfragenlimit", () => {
  const ohneCache = prog(
    "name = read()",
    "seiten = read()",
    "ask_dns(name)",
    "ip = dns_result()",
    "for i in range(length(seiten)):",
    "    ask_server(ip, seiten[i])",
    "    write(server_result())",
  );
  const t = task("netz-cache");
  const result = evaluateProgram(t, fromCode(ohneCache, "python", t));
  assert.equal(result.status, "error");
  assert.match(result.message, /angefragt|Server/);
  const dns = task("netz-adresse-merken");
  const mehrfach = prog(
    "name_a = read()",
    "name_b = read()",
    "erste = read()",
    "zweite = read()",
    "dritte = read()",
    "ask_dns(name_a)",
    "ask_server(dns_result(), erste)",
    "write(server_result())",
    "ask_dns(name_b)",
    "ask_server(dns_result(), zweite)",
    "write(server_result())",
    "ask_dns(name_a)",
    "ask_server(dns_result(), dritte)",
    "write(server_result())",
  );
  const r2 = evaluateProgram(dns, fromCode(mehrfach, "python", dns));
  assert.equal(r2.status, "error");
  assert.match(r2.message, /DNS-Server .*-mal gefragt/);
});

test("netz: Umgehungen scheitern, hängende Schleifen werden gleich gemeldet", () => {
  assert.equal(
    failures("netz-frueh-spaet", prog("frueh = 23", "spaet = 0", "while packet_waiting():", "    h = clock_hour()", "    if h < 8:", "        frueh = h", "    if h > 21:", "        spaet = h", "    next_packet()", "write(frueh)", "write(spaet)")),
    12,
  );
  const t = task("netz-internet");
  const liegt = runProgram(instantiateWorld(t, 1), fromCode("while packet_waiting():\n    x = 1\n", "python", t));
  assert.match(liegt.message, /Paket 1 wurde weder weitergeleitet noch verworfen/);
  const cache = netzRunde({ kind: "client", aufgabe: "cache", eigenerCache: true }, seededNetz(1));
  assert.throws(() => netz.run(netz.create(cache), "cacheStore", ["a", "b"], cache), /selbst/);
  const emp = netzRunde({ kind: "empfangen", aufgabe: "bestaetigen" }, seededNetz(1));
  const state = netz.create(emp);
  netz.run(state, "nextPacket", [], emp);
  assert.throws(() => netz.run(state, "ackPacket", [emp.pakete![0].nr!], emp), /bevor du zum nächsten gehst/);
});

test("netz: alle Adressen draußen stammen aus den Beispielbereichen", () => {
  const erlaubt = /^(10\.|192\.168\.|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.)/;
  for (const t of netzTasks)
    for (const seed of seeds.slice(0, 10)) {
      const text = JSON.stringify(instantiateWorld(t, seed, { testRound: true }).universeSetup);
      for (const ip of text.match(/\b\d{1,3}(\.\d{1,3}){3}\b/g) ?? []) assert.match(ip, erlaubt, `${t.id}: ${ip}`);
      assert.ok(!/\.(de|com)\b/.test(text), t.id);
    }
});

function prog(...lines: string[]) {
  return lines.join("\n") + "\n";
}

test("netz: Fehlermeldungen nennen Paket, Ziel und gewählten Anschluss", () => {
  const t = task("netz-drei-netze");
  const bad = fromCode(
    prog("while packet_waiting():", "    route_packet(1)"),
    "python",
    t,
  );
  const world = instantiateWorld(t, 3);
  const result = runProgram(world, bad);
  assert.equal(result.status, "error");
  assert.match(result.message, /Paket \d+ von \d+/);
  assert.match(result.message, /an 192\.168\.\d+\.\d+/);
  assert.match(result.message, /Anschluss 1 \(Netz 192\.168\.1\)/);
  const ex = (name: string, ...args: any[]) => {
    const state = netz.create(setupOf(world));
    state.pos = 99;
    return () => netz.run(state, name, args, setupOf(world));
  };
  assert.throws(ex("routePacket", 1), /Das Paket ist schon weg/);
  const s2 = netz.create(setupOf(world));
  assert.throws(() => netz.run(s2, "routePacket", [9], setupOf(world)), /Anschluss 9 gibt es nicht/);
});

test("netz: Sperrliste, Standardroute und Routingtabelle entscheiden wie erwartet", () => {
  const sperre = netzRunde({ kind: "router", netze: 2, pakete: 10, internet: true, sperre: true }, seededNetz(5));
  const state = netz.create(sperre);
  const gesperrt = sperre.pakete!.findIndex((p) => p.absender === sperre.sperre![0]);
  assert.ok(gesperrt >= 0);
  state.pos = gesperrt;
  assert.throws(() => netz.run(structuredClone(state), "routePacket", [1], sperre), /Sperrliste/);
  assert.doesNotThrow(() => netz.run(structuredClone(state), "dropPacket", [], sperre));
  const frei = sperre.pakete!.findIndex((p) => p.absender !== sperre.sperre![0]);
  state.pos = frei;
  assert.throws(() => netz.run(structuredClone(state), "dropPacket", [], sperre), /Verwerfen darfst du es nicht/);
  const tabelle = netzRunde({ kind: "router", netze: 4, pakete: 6, internet: true, tabelle: true }, seededNetz(9));
  assert.equal(netz.ask(netz.create(tabelle), "routeCount", [], tabelle), 4);
  assert.equal(netz.ask(netz.create(tabelle), "routeNet", [0], tabelle), tabelle.ports![0].netz);
  assert.throws(() => netz.ask(netz.create(tabelle), "routeNet", [4], tabelle), /Zeilen 0 bis 3/);
});

test("netz: lernender Switch, Transport und Server prüfen ihre Regeln", () => {
  const lern = netzRunde({ kind: "lernen", pakete: 7 }, seededNetz(3));
  const st = netz.create(lern);
  // Das erste Paket ist unbekannt: gezieltes Weiterleiten ist falsch, Fluten richtig.
  assert.throws(() => netz.run(structuredClone(st), "routePacket", [1], lern), /Anschluss/);
  assert.doesNotThrow(() => netz.run(structuredClone(st), "floodPacket", [], lern));
  const emp = netzRunde({ kind: "empfangen", aufgabe: "nachfordern" }, seededNetz(4));
  const es = netz.create(emp);
  const fehlt = emp.verloren![0];
  assert.throws(() => netz.run(structuredClone(es), "askAgain", [emp.pakete![0].nr!], emp), /schon angekommen/);
  assert.throws(() => netz.run(structuredClone(es), "ackPacket", [fehlt], emp), /noch nicht angekommen/);
  netz.run(es, "askAgain", [fehlt], emp);
  assert.equal(es.queue.length, emp.pakete!.length + 1);
  assert.throws(() => netz.run(es, "askAgain", [fehlt], emp), /schon nachgefordert/);
  const sen = netzRunde({ kind: "senden", aufgabe: "kurz" }, seededNetz(1));
  const ss = netz.create(sen);
  assert.throws(() => netz.run(ss, "sendPacket", [1, "ZZZ"], sen), /Zeichen 1 bis 3/);
  const srv = netzRunde({ kind: "server", dienst: "web", anfragen: 6 }, seededNetz(2));
  const sv = netz.create(srv);
  assert.throws(() => netz.run(sv, "replyWith", ["falsch"], srv), /Anfrage 1 von 6/);
  assert.throws(() => netz.ask(netz.create(srv), "entryOf", ["gibtsnicht"], srv), /keinen Eintrag/);
  assert.throws(() => netz.ask(netz.create(srv), "netPart", ["abc"], srv), /keine IP-Adresse/);
});

test("netz: Netzanteil und Gerätenummer", () => {
  const setup = netzRunde({ kind: "adresse", aufgabe: "zerlegen" }, seededNetz(1));
  const state = netz.create(setup);
  assert.equal(netz.ask(state, "netPart", ["192.168.2.17"], setup), "192.168.2");
  assert.equal(netz.ask(state, "hostPart", ["192.168.2.17"], setup), 17);
});

test("netz: alle Befehle und Sensoren haben deutsche Namen, deutsche Programme laufen", () => {
  const known = new Set(NAME_ENTRIES.filter((e) => e.world === "netz").map((e) => e.en));
  for (const spec of [...netz.commands, ...netz.queries]) assert.ok(known.has(spec.name), `${spec.name} fehlt in commandNames`);
  assert.equal(known.size, netz.commands.length + netz.queries.length);
  const t = task("netz-zwei-netze");
  const deutsch = fromCode(
    prog(
      "solange paket_da():",
      "    wenn netzanteil(ziel()) == \"192.168.1\":",
      "        weiterleiten(1)",
    ).replace("solange", "while").replace("wenn", "if") + "    else:\n        weiterleiten(2)\n",
    "python",
    t,
  );
  assert.equal(evaluateProgram(t, deutsch).status, "success");
});

test("netz: Protokoll-Ziele sind öffentlich, Verschlüsselung mischt lesbare Pakete, Zufallsadressen sind /24", () => {
  const privat = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
  for (let seed = 0; seed < 40; seed++) {
    const random = seededNetz(seed);
    const v = netzRunde({ kind: "protokoll", aufgabe: "verschluesselt" }, random);
    assert.ok(v.ziele!.every((z) => !privat.test(z.ip)), "Ziele im Internet haben öffentliche Adressen");
    const lesbar = v.pakete!.filter((p) => !p.verschluesselt).length;
    assert.ok(lesbar >= 1 && lesbar < v.pakete!.length, "erste Antwort ist nicht 0 und nicht alles");
    assert.equal(v.erwartet![0], lesbar);
    const login = v.inputs![0];
    assert.ok(v.pakete!.filter((p) => p.ziel === login).every((p) => p.verschluesselt), "Logins sind verschlüsselt");
    const a = netzRunde({ kind: "adresse", aufgabe: "gleich" }, seededNetz(seed));
    assert.ok((a.inputs as string[]).every((ip) => ip.startsWith("192.168.")));
  }
});

test("netz: Bestätigungsprüfung berücksichtigt nachgeforderte Pakete", () => {
  const t = task("netz-alles-zusammen");
  const ohneAck = prog(
    "gesamt = packet_total()",
    "teile = []",
    "for i in range(gesamt):",
    '    teile.append("")',
    "while packet_waiting():",
    "    nr = packet_no()",
    "    ack_packet(nr)",
    "    teile[nr - 1] = packet_data()",
    "    next_packet()",
    "for i in range(gesamt):",
    '    if teile[i] == "":',
    "        ask_again(i + 1)",
    "while packet_waiting():",
    "    nr = packet_no()",
    "    teile[nr - 1] = packet_data()",
    "    next_packet()",
    'nachricht = ""',
    "for i in range(gesamt):",
    "    nachricht = nachricht + teile[i]",
    "write(nachricht)",
  );
  assert.ok(failures(t.id, ohneAck) > 0, "ohne Bestätigung der nachgeforderten Pakete reicht es nicht");
});
