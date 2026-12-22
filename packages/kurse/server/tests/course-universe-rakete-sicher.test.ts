import { setCommandLanguage } from "../../src/course/commandNames.ts";
// Die Prüfung bearbeitet Programmtext; sie arbeitet mit den englischen Namen (der Parser versteht beide).
setCommandLanguage("en");
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { chapters } from "../../src/course/course.ts";
import { getTask, tasks } from "../../src/course/tasks.ts";
import { raketeTasks } from "../../src/course/universes/raketeTasks.ts";
import { raketeSicherTasks } from "../../src/course/universes/raketeTasksSicher.ts";
import {
  eanComplete,
  eanValid,
  flipBit,
  FUNK_POOL,
  funkExpected,
  funkInputs,
  funkSetup,
  HUFFMAN_CODES,
  hammingCorrect,
  hammingData,
  hammingDecodeBlocks,
  hammingEncode,
  hammingLetterBits,
  hammingSyndrome,
  huffmanCost,
  huffmanLengths,
  huffmanEncode,
  parityBit,
  rakete,
  rleEncode,
  type FunkKind,
  type RaketeSetup,
} from "../../src/course/universes/rakete.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";

const byId = (id: string): Task => raketeSicherTasks.find((t) => t.id === id)!;
const funkOf = (t: Task) => (t.universeSetup as RaketeSetup).funk!;
/** Nur nach dem Ergebnis bewerten (ohne Pflichtbausteine). */
const verdict = (t: Task, source: string) =>
  evaluateProgram({ ...t, requirements: undefined }, fromCode(source, "python", t));

test("Sparsam und sicher funken: dreizehn Level in der Kapitelreihenfolge, eingehängt hinter den Krypto-Leveln", () => {
  assert.equal(raketeSicherTasks.length, 14);
  assert.deepEqual(
    raketeSicherTasks.map((t) => t.id),
    [
      "sicher-lauf-codieren",
      "sicher-lauf-decodieren",
      "sicher-huffman-codieren",
      "sicher-huffman-decodieren",
      "sicher-huffman-sparen",
      "sicher-huffman-baum",
      "sicher-huffman-codelaengen",
      "sicher-paritaet-anhaengen",
      "sicher-paritaet-pruefen",
      "sicher-hamming-codieren",
      "sicher-hamming-fehlerstelle",
      "sicher-hamming-korrigieren",
      "sicher-pruefziffer",
      "sicher-hamming-nachricht",
    ],
  );
  const chapter = chapters.find((c) => c.id === "welt-rakete-sicher")!;
  assert.equal(chapter.title, "Sparsam und sicher funken");
  for (const t of raketeSicherTasks) {
    assert.equal(t.chapterId, "welt-rakete-sicher");
    assert.equal(t.universe, "rakete");
    assert.equal(getTask(t.id), tasks.find((x) => x.id === t.id));
  }
  const all = raketeTasks.map((t) => t.id);
  assert.deepEqual(all.slice(-14), raketeSicherTasks.map((t) => t.id));
  assert.equal(new Set(all).size, all.length);
  const roles = raketeSicherTasks.map((t) => t.role);
  assert.equal(roles.filter((r) => r === "core").length, 12);
  assert.equal(roles.filter((r) => r === "transfer").length, 1);
  assert.equal(roles.filter((r) => r === "challenge").length, 1);
});

test("Musterlösungen erfüllen alle Runden, die Starter nicht, auch als Code-Rundreise", () => {
  for (const t of raketeSicherTasks) {
    const result = evaluateProgram(t, t.solution);
    assert.equal(result.status, "success", `${t.id}: ${result.message}`);
    assert.equal(result.passed, t.cases!.length, t.id);
    const again = fromCode(toCode(t.solution, "python"), "python", t);
    assert.equal(evaluateProgram(t, again).status, "success", t.id);
    if (t.starter.length) {
      const starter = evaluateProgram(t, t.starter);
      assert.notEqual(starter.status, "success", `${t.id}: Starter löst schon`);
    }
    // Ohne Programm ist das Ziel nicht erfüllt.
    assert.notEqual(evaluateProgram(t, []).status, "success", t.id);
  }
});

test("jedes Level hat Zufallsrunden: Musterlösung besteht 40 neue Runden, die Runden unterscheiden sich", () => {
  for (const t of raketeSicherTasks) {
    assert.ok(funkOf(t).random, `${t.id}: erste Runde ist keine Zufallsrunde`);
    assert.ok(t.variableWorld, t.id);
    const seen = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const round = instantiateWorld(t, seed);
      seen.add(String((round.universeSetup as RaketeSetup).inputs));
      const result = evaluateProgram(round, round.solution);
      assert.equal(result.status, "success", `${t.id}#${seed}: ${result.message}`);
    }
    assert.ok(seen.size >= 4, `${t.id}: nur ${seen.size} verschiedene Runden`);
  }
});

test("Schrittbudget: die Musterlösungen brauchen höchstens 90 % des Limits", () => {
  for (const t of raketeSicherTasks) {
    let worst = 0;
    for (let seed = 0; seed < 60; seed++) {
      const round = instantiateWorld(t, seed);
      worst = Math.max(worst, runProgram({ ...round, cases: undefined }, t.solution).ticks);
    }
    const limit = t.stepLimit ?? 3000;
    assert.ok(worst <= limit * 0.9, `${t.id}: ${worst} von ${limit}`);
  }
});

test("Texte: Kodierung statt Verschlüsselung, keine Gedankenstriche, Funktionen mit Klammern", () => {
  for (const t of raketeSicherTasks) {
    const texts = [
      t.title,
      t.subtitle,
      t.description,
      t.hint,
      ...t.tips!,
      t.check!.prompt,
      t.check!.explanation,
      ...t.check!.options.map((o) => o.label),
      ...t.cases!.map((c) => c.name),
    ].join("\n");
    assert.doesNotMatch(texts, /geheim|verschlüssel|entschlüssel|Verschlüssel/i, t.id);
    assert.doesNotMatch(texts, /—| – /, t.id);
    assert.doesNotMatch(texts, /\balphabet\b(?!\()|\btext_part\b(?!\()/, t.id);
    assert.equal(t.tips!.length, 3, t.id);
    assert.equal(t.cases!.length, t.cases!.length);
    assert.ok(t.description.length > 60 && t.description.length < 900, t.id);
  }
});

test("jede Antwortfrage hat genau eine richtige und zwei falsche Antworten", () => {
  for (const t of raketeSicherTasks) {
    assert.equal(t.check!.options.length, 3, t.id);
    assert.equal(new Set(t.check!.options.map((o) => o.label)).size, 3, t.id);
  }
});

test("Hilfsfunktionen: Lauflänge, Parität, Hamming, Huffman, Prüfziffer", () => {
  assert.equal(rleEncode("WWWWBBW"), "4W2B1W");
  assert.equal(rleEncode("WBWBWB"), "1W1B1W1B1W1B");
  assert.equal(parityBit("1011001"), "0");
  assert.equal(parityBit("1111111"), "1");
  // Positionen 1 bis 7: p1 p2 d1 p4 d2 d3 d4
  assert.equal(hammingEncode("1011"), "0110011");
  assert.equal(hammingEncode("1000"), "1110000");
  assert.equal(hammingEncode("1111"), "1111111");
  for (let n = 0; n < 16; n++) {
    const data = n.toString(2).padStart(4, "0");
    const word = hammingEncode(data);
    assert.equal(hammingSyndrome(word), 0);
    assert.equal(hammingData(word), data);
    for (let pos = 1; pos <= 7; pos++) {
      const bad = flipBit(word, pos - 1);
      assert.equal(hammingSyndrome(bad), pos, `${data} Position ${pos}`);
      assert.equal(hammingCorrect(bad), word);
    }
  }
  assert.equal(hammingDecodeBlocks(hammingEncode(hammingLetterBits("B")) + hammingEncode(hammingLetterBits("P"))), "BP");
  // Präfixfrei: kein Code ist Anfang eines anderen
  const codes = Object.values(HUFFMAN_CODES);
  for (const a of codes) for (const b of codes) if (a !== b) assert.ok(!b.startsWith(a));
  // Gesamtlänge aus den Zusammenfassungen gleicht der Länge mit den Codelängen des Baums.
  assert.equal(huffmanCost([5, 3, 1, 1]), 17);
  assert.equal(huffmanCost([2, 2, 2, 2]), 16);
  assert.equal(huffmanCost([9, 1, 1, 1]), 17);
  assert.equal(huffmanCost([1, 9, 5, 2]), 28);
  assert.deepEqual(huffmanLengths([5, 3, 1, 1]), [1, 2, 3, 3]);
  assert.deepEqual(huffmanLengths([9, 1, 1, 1]), [1, 3, 3, 2]);
  assert.deepEqual(huffmanLengths([1, 2, 4, 8]), [3, 3, 2, 1]);
  assert.deepEqual(huffmanLengths([2, 2, 2, 2]), [2, 2, 2, 2]);
  assert.equal(huffmanEncode("TANNE"), "1111101010" + "0");
  assert.equal(eanComplete("590123412345"), "5901234123457");
  assert.ok(eanValid("5901234123457"));
  assert.ok(!eanValid("5901234123458"));
  assert.ok(eanValid(eanComplete("550000000000")) && eanComplete("550000000000").endsWith("0"));
});

test("Paritätsprüfung: zwei gekippte Bits bleiben unentdeckt, ein gekipptes fällt auf", () => {
  const word = "10110010";
  const ok = (w: string) => funkExpected(funkSetup("parityCheck", w).funk!)[0];
  assert.equal(ok(word), "OK");
  for (let i = 0; i < 8; i++) assert.equal(ok(flipBit(word, i)), "FEHLER");
  for (let i = 0; i < 8; i++)
    for (let j = i + 1; j < 8; j++) assert.equal(ok(flipBit(flipBit(word, i), j)), "OK");
});

test("Funkraum: die Arten des Kapitels haben keinen Textpool, ihre Runden werden gewürfelt", () => {
  const kinds: FunkKind[] = [
    "rleEncode", "rleDecode", "huffEncode", "huffDecode", "huffSaved",
    "parityAppend", "parityCheck", "hammingEncode", "hammingSyndrome", "hammingFix", "hammingMessage", "eanCheck", "huffTree", "huffLengths",
  ];
  for (const kind of kinds) assert.equal(FUNK_POOL[kind], undefined, kind);
  for (const id of ["sicher-lauf-codieren", "sicher-lauf-decodieren", "sicher-huffman-codieren", "sicher-huffman-decodieren", "sicher-huffman-sparen"])
    for (let seed = 0; seed < 100; seed++) {
      const message = funkOf(instantiateWorld(byId(id), seed)).message;
      if (id.includes("lauf"))
        assert.match(message, /^(?!.*(.)\1{9})[WB]{3,14}$/, `${id}#${seed}`);
      else assert.match(message, /^[ENAT]{4,8}$/, `${id}#${seed}`);
    }
});

test("Eingaben und erwartete Antworten der neuen Arten stimmen für viele Zufallsrunden", () => {
  const kinds: FunkKind[] = [
    "rleEncode", "rleDecode", "parityAppend", "parityCheck", "hammingEncode", "hammingSyndrome",
    "hammingFix", "hammingMessage", "huffEncode", "huffDecode", "huffSaved", "huffTree", "huffLengths", "eanCheck",
  ];
  const seen = new Map<FunkKind, Set<string>>();
  for (const kind of kinds) seen.set(kind, new Set());
  for (let seed = 1; seed <= 200; seed++) {
    for (const kind of kinds) {
      const setup = rakete.vary!(
        { field: [], lane: 0, funk: { kind, message: "", random: true } },
        (() => {
          let state = seed * 2654435761;
          return () => ((state = (state * 1664525 + 1013904223) % 4294967296) / 4294967296);
        })(),
      ) as RaketeSetup;
      const funk = setup.funk!;
      assert.deepEqual(setup.inputs, funkInputs(funk));
      assert.equal(funkExpected(funk).length >= 1, true);
      seen.get(kind)!.add(funk.message);
      if (kind === "hammingMessage") {
        assert.equal(funk.message.length, 21);
        assert.match(String(funkExpected(funk)[0]), /^[A-P]{3}$/);
      }
      if (kind === "huffTree") assert.match(funk.message, /^[1-9]{4}$/);
      if (kind === "huffLengths") {
        assert.match(funk.message, /^[1-9]{4}$/);
        assert.equal(new Set(funk.message).size, 4);
      }
      if (kind === "eanCheck") assert.match(funk.message, /^\d{13}$/);
    }
  }
  for (const kind of kinds) assert.ok(seen.get(kind)!.size >= 6, `${kind}: zu wenig Abwechslung`);
});

test("Rückmeldungen der neuen Arten sagen, was nicht stimmt", () => {
  const msg = (id: string, source: string) => verdict(byId(id), source).message;
  assert.match(msg("sicher-lauf-codieren", 'zeile = read()\nwrite(zeile)'), /unverändert/);
  assert.match(msg("sicher-lauf-codieren", 'zeile = read()\nwrite("W4")'), /./);
  assert.match(msg("sicher-paritaet-pruefen", 'wort = read()\nwrite("JA")'), /OK oder FEHLER/);
  assert.match(msg("sicher-paritaet-pruefen", 'wort = read()\nwrite("OK")'), /Einsen/);
  assert.match(msg("sicher-paritaet-anhaengen", 'wort = read()\nwrite(wort)'), /Paritätsbit/);
  assert.match(msg("sicher-hamming-fehlerstelle", "wort = read()\nwrite(0)"), /Fehlerstelle/);
  assert.match(msg("sicher-huffman-sparen", "spruch = read()\nwrite(8 * length(spruch))"), /Bits/);
  assert.match(msg("sicher-huffman-codieren", "spruch = read()\nwrite(spruch)"), /unverändert/);
  assert.match(msg("sicher-huffman-baum", "a = read()\nwrite(a)"), /Gesamtlänge/);
  assert.match(msg("sicher-pruefziffer", 'nummer = read()\nwrite("JA")'), /Urteil/);
});

test("typische Fehlversuche bestehen nicht", () => {
  // Hamming: Position ab 0 statt ab 1 gekippt
  const fix = byId("sicher-hamming-korrigieren");
  const prefix = fix.solution ? toCode(fix.solution, "python").split("wort = read()")[0] : "";
  const wrong =
    prefix +
    'wort = read()\nstelle = fehlerstelle(wort)\nif stelle == 0:\n    write(wort)\nelse:\n    if text_part(wort, stelle, stelle + 1) == "1":\n        neu = "0"\n    else:\n        neu = "1"\n    write(text_part(wort, 0, stelle) + neu + text_part(wort, stelle + 1, 7))\n';
  assert.notEqual(verdict(fix, wrong).status, "success");
  // Parität: immer eine 0 anhängen
  assert.notEqual(
    verdict(byId("sicher-paritaet-anhaengen"), 'wort = read()\nwrite(wort + "0")').status,
    "success",
  );
  // Prüfziffer: alle Ziffern einfach addiert
  assert.notEqual(
    verdict(
      byId("sicher-pruefziffer"),
      'nummer = read()\nsumme = 0\nfor i in range(13):\n    summe = summe + number(text_part(nummer, i, i + 1))\nif summe % 10 == 0:\n    write("JA")\nelse:\n    write("NEIN")',
    ).status,
    "success",
  );
  // Lauflänge: letzter Lauf vergessen
  assert.notEqual(
    verdict(
      byId("sicher-lauf-codieren"),
      'zeile = read()\nziffern = "0123456789"\ncode = ""\nlauf = 1\nfor i in range(1, length(zeile)):\n    if text_part(zeile, i, i + 1) == text_part(zeile, i - 1, i):\n        lauf = lauf + 1\n    else:\n        code = code + text_part(ziffern, lauf, lauf + 1) + text_part(zeile, i - 1, i)\n        lauf = 1\nwrite(code)',
    ).status,
    "success",
  );
});

test("Texte nach den Regeln der übrigen Raketenkapitel: Längen, Tipps ohne Code, Antwortlängen", () => {
  for (const t of raketeSicherTasks) {
    assert.equal(new Set(t.tips).size, 3, t.id);
    assert.ok(!t.tips!.includes(t.hint), t.id);
    assert.ok(t.title.length <= 40 && t.subtitle.length <= 60, t.id);
    assert.ok(t.description.length >= 100 && t.description.length <= 720, `${t.id}: ${t.description.length}`);
    assert.doesNotMatch(t.description, /\(\)|_|[a-z]+[A-Z]/, `${t.id}: Beschreibung ohne Code`);
    assert.doesNotMatch(t.hint, /\(\)|_/, t.id);
    for (const tip of t.tips!) assert.doesNotMatch(tip, /text_part|\bread\(|\bwrite\(/, t.id);
    const check = t.check!;
    assert.match(check.prompt, /\?$/, t.id);
    assert.ok(check.explanation.length >= 40 && check.misconception.length >= 8, t.id);
    const correct = check.options.find((o) => o.id === check.correct)!;
    const others = check.options.filter((o) => o !== correct);
    const longest = Math.max(...others.map((o) => o.label.length));
    assert.ok(
      correct.label.length <= longest + 10 || correct.label.length <= longest * 1.15,
      `${t.id}: richtige Antwort zu lang (${correct.label.length} gegen ${longest})`,
    );
    const lengths = check.options.map((o) => o.label.length);
    const mean = lengths.reduce((a, b) => a + b, 0) / 3;
    for (const length of lengths)
      assert.ok(length >= mean * 0.75 && length <= mean * 1.25, `${t.id}: Längen ${lengths}`);
    const reasoned = (label: string) => /\b(denn|weil)\b/i.test(label);
    if (others.some((o) => reasoned(o.label))) assert.ok(reasoned(correct.label), `${t.id}: denn/weil nur bei falschen`);
    if (reasoned(correct.label) && !others.some((o) => reasoned(o.label)))
      assert.fail(`${t.id}: denn/weil nur bei der richtigen Antwort`);
  }
  // Die richtige Antwort steht nicht immer an derselben Stelle.
  assert.ok(new Set(raketeSicherTasks.map((t) => t.check!.correct)).size >= 2);
});
