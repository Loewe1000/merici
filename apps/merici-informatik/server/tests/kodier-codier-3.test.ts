// Einführungsphase, Kapitel 3 Textbasierte Programmierung: jede Übung erzeugbar, Lösung richtig, falsche Antworten falsch,
// Vielfalt über die Seeds, Texte, Fehlerarten. Alle Programme werden mit python3 ausgeführt (wenn vorhanden) und mit dem
// Auswerter der Übungen (codier-3-python.ts) verglichen; Lösungen und falsche Antworten werden mit python3 nachgerechnet.
// npx tsx --test server/tests/kodier-codier-3.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { getBlockDef, locateBlock, taskFromSeed } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, StruktoKnoten } from "../../src/content/kodier/aufgaben.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { CODIER_3_EINTRAEGE, CODIER_TRACE_ID } from "../../src/content/kodier/kapitel/codier-3-textprogrammierung.ts";
import { laufe, wertVon } from "../../src/content/kodier/kapitel/codier-3-python.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7 + 1);
const PY_SEEDS = SEEDS.filter((_, i) => i % 2 === 0);
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;
const schluessel = (id: string, seed: number): string => taskFromSeed(getBlockDef(id)!, 1, seed).key;

const IDS = CODIER_3_EINTRAEGE.map((e) => e.id);
const ORTE: Record<string, string[]> = {
  "codier-3-1": ["codier-py-bausteine", "codier-py-einrueckung", "codier-py-ausgabe-for", "codier-py-ausgabe-if", "codier-py-ausgabe-while", "codier-py-struktogramm", "codier-py-zeilen-ordnen"],
  "codier-3-2": ["codier-py-variable-wert", "codier-py-zuweisung", "codier-py-datentyp", CODIER_TRACE_ID, "codier-py-trace-zeilen", "codier-py-trace-schleife", "codier-py-zeichenketten"],
  "codier-3-3": ["codier-py-funktion-aufruf", "codier-py-parameter", "codier-py-funktion-wert", "codier-py-funktion-tabelle", "codier-py-rueckgabe", "codier-py-funktion-schreiben", "codier-py-funktion-ordnen"],
  "codier-3-4": ["codier-py-luecke-zeile", "codier-py-luecke-zahl", "codier-py-luecke-bedingung", "codier-py-fehlermeldung", "codier-py-fehler-beheben", "codier-py-verzweigung-ordnen"],
};

const formatVon = (id: string) => CODIER_3_EINTRAEGE.find((e) => e.id === id)!.format;
const richtigeIds = (a: AufgabeS): string[] => (a.richtigMehrere ? [...a.richtigMehrere] : [a.richtig]);
const richtigeOption = (a: AufgabeS) => a.optionen.find((o) => o.id === a.richtig)!;
const codeText = (an: Anzeige): string => {
  assert.equal(an.art, "code");
  return (an as Extract<Anzeige, { art: "code" }>).text;
};
const reizCode = (a: AufgabeS | AufgabeK | AufgabeT | AufgabeO): string => codeText(Array.isArray((a as AufgabeT).reiz) ? (a as AufgabeT).reiz[0] : ((a as AufgabeS | AufgabeK).reiz as Anzeige));
const ausgabeText = (zeilen: readonly string[]): string => (zeilen.length ? zeilen.join(", ") : "keine Ausgabe");
const alleTexte = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(alleTexte) : []);

// ---------------------------------------------------------------------------
// python3: ein Aufruf für viele Programme

const hatPython = spawnSync("python3", ["--version"]).status === 0;
// ohne Farben: Python 3.13 färbt Fehlermeldungen schon bei gesetztem FORCE_COLOR (auch "0", so in npm run check:alle)
const PY_ENV = { ...process.env, NO_COLOR: "1" };
const PY_RAHMEN = `
import sys, json, io, contextlib, traceback, signal
def zeit(*_):
    raise TimeoutError("zu lange")
signal.signal(signal.SIGALRM, zeit)
res = []
for code in json.load(sys.stdin):
    out = io.StringIO()
    err = None
    g = {}
    signal.alarm(3)
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(code, "main.py", "exec"), g)
    except BaseException as e:
        if isinstance(e, SyntaxError):
            zeile = e.lineno
        else:
            teile = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "main.py"]
            zeile = teile[-1].lineno if teile else None
        err = {"art": type(e).__name__, "text": str(e), "zeile": zeile}
    signal.alarm(0)
    werte = {k: str(v) for k, v in g.items() if not k.startswith("__") and (v is None or isinstance(v, (int, float, str, bool, list)))}
    res.append({"out": out.getvalue().splitlines(), "err": err, "vars": werte})
print(json.dumps(res))
`;
interface PyErgebnis {
  out: string[];
  err: { art: string; text: string; zeile: number | null } | null;
  vars: Record<string, string>;
}
function python(programme: readonly string[]): PyErgebnis[] {
  const r = spawnSync("python3", ["-I", "-c", PY_RAHMEN], { input: JSON.stringify(programme), encoding: "utf8", env: PY_ENV, timeout: 120000 });
  assert.equal(r.status, 0, `python3 fehlgeschlagen: ${r.stderr}`);
  return JSON.parse(r.stdout) as PyErgebnis[];
}
const py1 = (programm: string): PyErgebnis => python([programm])[0];

/** Zeilen, die ein Programm ausgeben soll, aus dem Auftrag („soll 15 ausgeben“, „soll nacheinander 1, 2 ausgeben (2 Zeilen)“) */
function sollAusAuftrag(auftrag: string): string[] {
  const m = /soll (?:nacheinander )?(.+?) ausgeben/.exec(auftrag);
  assert.ok(m, `Ausgabe nicht im Auftrag: ${auftrag}`);
  return m![1].split(", ");
}

// ---------------------------------------------------------------------------
// Auswerter

const KORPUS = [
  'a = 7\nb = 2\nprint(a // b, a % b, a / b, -a // b, -a % b, a ** b)',
  'x = 4 / 2\nprint(x, 3 * 1.5, 2.5 + 2.5, 10 / 4)',
  'wort = "Haus"\nwort = wort + "tuer"\nprint(wort, len(wort), wort[0], wort[-1], wort * 2)',
  'summe = 0\nfor i in range(1, 6):\n    summe = summe + i\n    print(summe)\nprint("fertig")',
  'n = 100\nwhile n > 3:\n    n = n // 2\n    print(n)',
  'for i in range(10, 0, -3):\n    print(i)\nfor k in range(2, 11, 4):\n    print(k)',
  'punkte = 70\nif punkte >= 90:\n    print("a")\nelif punkte >= 70:\n    print("b")\nelse:\n    print("c")\nif punkte > 0:\n    print("d")',
  'def f(a, b):\n    if a > b:\n        return a\n    return b\nprint(f(3, 8), f(9, 2))\nergebnis = f(1, 1)\nprint(ergebnis)',
  'def g(x):\n    print(x * 2)\nr = g(4)\nprint(r)\ng(1)',
  'zahlen = [4, 9, 2]\ngroesste = zahlen[0]\nfor z in zahlen:\n    if z > groesste:\n        groesste = z\nprint(groesste, zahlen, [1, "a"], max(zahlen), min(zahlen), sum(zahlen))',
  'print(7 > 2, 3 == 4, "a" in "Haus", not False, 1 < 2 < 3, True and False, 0 or 5)',
  'print(abs(-9), int("8") + 1, str(8) + "x", float(3), int(3.9), round(2.6))',
  'a = 5\na += 3\na -= 1\na *= 2\nprint(a)',
];

test("Auswerter: Ausgaben und Fehler stimmen mit python3 überein", { skip: !hatPython }, () => {
  const fehler = [
    'print("a" + 3)',
    'print(3 + "a")',
    "print(x)",
    "print(1 / 0)",
    "print(5 // 0)",
    "print(5 % 0)",
    'for i in range(3):\nprint(i)',
    "if 3 > 2\n    print(1)",
    "zahl = 3\n    zahl = 4",
    "def f(a, b):\n    return a\nprint(f(1))",
    'print(len(5))',
    'w = "abc"\nprint(w[5])',
    'print(int("abc"))',
  ];
  const programme = [...KORPUS, ...fehler];
  const echt = python(programme);
  programme.forEach((p, i) => {
    const l = laufe(p);
    if (echt[i].err) {
      assert.ok(l.fehler, `Fehler erwartet: ${p}`);
      assert.equal(l.fehler!.art, echt[i].err!.art, p);
      if (["NameError", "TypeError", "ZeroDivisionError", "IndexError", "ValueError"].includes(l.fehler!.art)) assert.equal(l.fehler!.beschreibung, echt[i].err!.text, p);
      assert.equal(l.fehler!.zeile, echt[i].err!.zeile, `Zeile: ${p}`);
    } else {
      assert.equal(l.fehler, undefined, `${p}: ${l.fehler?.meldung}`);
      assert.deepEqual(l.out, echt[i].out, p);
      assert.deepEqual(l.vars, Object.fromEntries(Object.entries(echt[i].vars).filter(([k]) => k in l.vars)), `Variablen: ${p}`);
    }
  });
});

// ---------------------------------------------------------------------------
// Katalog und Gliederung

test("Katalog: 5 bis 7 Übungen je Unterkapitel, richtige Orte, Beispielübung bleibt", () => {
  assert.equal(new Set(IDS).size, IDS.length, "ids doppelt");
  for (const [ort, ids] of Object.entries(ORTE)) {
    const imKatalog = CODIER_3_EINTRAEGE.filter((e) => e.ort === ort).map((e) => e.id);
    assert.deepEqual(imKatalog, ids, `${ort}: Reihenfolge und Auswahl`);
    assert.ok(ids.length >= 5 && ids.length <= 7, ort);
    for (const id of ids) {
      assert.ok(KATALOG.some((e) => e.id === id), id);
      assert.equal(locateBlock(id)?.section.id, ort, id);
    }
  }
  assert.equal(IDS.length, Object.values(ORTE).flat().length);
  assert.ok(IDS.includes(CODIER_TRACE_ID));
});

test("Erarbeitung zuerst: Die erste Übung jedes Unterkapitels hat einen Info-Kasten", () => {
  for (const ids of Object.values(ORTE)) {
    for (const seed of [1, 8]) {
      const a = hol(ids[0], seed);
      assert.ok(a.info && a.info.absaetze.length >= 2, ids[0]);
    }
  }
});

// ---------------------------------------------------------------------------
// Alle Übungen

test("Alle Übungen: Auftrag, Tipps, Erklärung, Texte, Lösung richtig, falsche Antworten falsch", () => {
  for (const id of IDS) {
    for (const seed of SEEDS) {
      const a = hol(id, seed);
      assert.equal(a.id, id);
      assert.deepEqual(hol(id, seed), a, `${id} ${seed}: deterministisch`);
      assert.ok(a.auftrag.length <= 160, `${id} ${seed}: Auftrag zu lang (${a.auftrag.length}): ${a.auftrag}`);
      assert.equal(new Set(a.tipps).size, 3, `${id} ${seed}: drei verschiedene Tipps`);
      assert.ok(a.tipps.every((t) => t.length > 20), `${id}: Tipps`);
      assert.ok(a.erklaerung.length > 30, `${id}: Erklärung`);
      for (const t of alleTexte(a)) assert.ok(!t.includes("—") && !t.includes(" – "), `${id} ${seed}: Gedankenstrich in „${t}“`);
      assert.equal(pruefeEingaben(a, richtigeAntwort(a)).richtig, true, `${id} ${seed}: Lösung richtig`);
      for (const v of [0, 1, 2]) {
        const p = pruefeEingaben(a, falscheAntwort(a, v));
        assert.equal(p.richtig, false, `${id} ${seed}: falsche Antwort ${v}`);
        assert.ok(p.hinweis && !/Falsch/.test(p.hinweis), `${id}: Hinweis ohne „Falsch“`);
      }
    }
  }
});

test("Auswahlübungen: falsche Optionen mit Hinweis und Fehlercode (Stichwort in TAGS), Optionen verschieden, Tipps ohne die Antwort", () => {
  for (const id of IDS) {
    if (formatVon(id) !== "S") continue;
    for (const seed of SEEDS) {
      const a = hol<AufgabeS>(id, seed);
      const richtige = richtigeIds(a);
      assert.equal(new Set(a.optionen.map((o) => o.text)).size, a.optionen.length, `${id} ${seed}: Optionen verschieden`);
      // bei der Einrückung sind alle Zeilen des Programms Optionen, sonst je drei falsche
      if (id === "codier-py-einrueckung") assert.ok(a.optionen.length >= 4 && a.optionen.length <= 7, `${id} ${seed}: ${a.optionen.length} Optionen`);
      else assert.equal(a.optionen.length, richtige.length + 3, `${id} ${seed}: je drei falsche Optionen`);
      for (const o of a.optionen) {
        if (richtige.includes(o.id)) {
          assert.ok(!o.hinweis, `${id}: richtige Option ohne Hinweis`);
          continue;
        }
        assert.ok(o.hinweis && o.fehlercode, `${id} ${seed}: falsche Option ${o.id} ohne Hinweis oder Fehlercode`);
        assert.doesNotMatch(o.fehlercode!, /\d/);
        assert.ok(!o.hinweis!.includes("—") && !o.hinweis!.includes(" – "));
        const art = fehlerArt(a, { richtig: false, fehlercode: o.fehlercode });
        assert.ok(art && art.tag !== "Antwort falsch", `${id}: Fehlercode ${o.fehlercode} braucht einen Eintrag in TAGS`);
        assert.ok(art!.tag.length <= 40, `${id}: Stichwort zu lang: ${art!.tag}`);
      }
      for (const r of richtige) {
        const t = a.optionen.find((o) => o.id === r)!.text;
        if (t.length < 14) continue;
        for (const tipp of a.tipps) assert.ok(!tipp.includes(t), `${id} ${seed}: Tipp enthält die Antwort „${t}“`);
      }
    }
  }
});

test("Vielfalt: mindestens 40 von 60 Seeds ergeben eine andere Aufgabe (Fingerabdruck)", () => {
  for (const id of IDS) {
    const keys = new Set(SEEDS.map((s) => schluessel(id, s)));
    assert.ok(keys.size >= 40, `${id}: nur ${keys.size} verschiedene Aufgaben in 60 Seeds`);
  }
});

test("Texte: keine Personennamen, Python-Namen ohne Umlaute, Rechnung nicht nach Doppelpunkt in der Zeile", () => {
  for (const id of IDS) {
    for (const seed of SEEDS.slice(0, 20)) {
      const a = hol(id, seed);
      const code = alleTexte(a).filter((t) => /(^|\n)\s*(def|for|while|if|print|[a-z_]+ = )/.test(t));
      for (const c of code) for (const m of c.matchAll(/\b([A-Za-z_]\w*)\s*=(?!=)/g)) assert.doesNotMatch(m[1], /[äöüßÄÖÜ]/, `${id}: Name mit Umlaut ${m[1]}`);
      // „x = 3: 4 + 4“ liest sich als geteilt: Rechnungen stehen in eigener Zeile
      for (const t of [a.auftrag, ...a.tipps, a.erklaerung]) assert.doesNotMatch(t, /\d\s*:\s*\d+\s*[-+*/]\s*\d/, `${id}: Rechnung nach Doppelpunkt`);
    }
  }
});

test("Alle gezeigten Programme laufen in python3 und im Auswerter gleich", { skip: !hatPython }, () => {
  const programme: { id: string; code: string }[] = [];
  const sammle = (id: string, x: unknown) => {
    if (Array.isArray(x)) return x.forEach((y) => sammle(id, y));
    if (x && typeof x === "object") {
      const o = x as Record<string, unknown>;
      if (o.art === "code" && o.sprache === "python" && typeof o.text === "string" && !/___|# fehlende Zeile/.test(o.text) && /\n|\(/.test(o.text)) {
        // einzelne Karten sind keine Programme; nur Texte, die für sich laufen können
        programme.push({ id, code: o.text });
      }
      Object.values(o).forEach((y) => sammle(id, y));
    }
  };
  for (const id of IDS) for (const seed of PY_SEEDS) sammle(id, hol(id, seed));
  const echt = python(programme.map((p) => p.code));
  let verglichen = 0;
  programme.forEach((p, i) => {
    const l = laufe(p.code);
    if (l.fehler && /^(IndentationError|SyntaxError)$/.test(l.fehler.art) === false && echt[i].err === null) assert.fail(`${p.id}: Auswerter meldet ${l.fehler.meldung}, python3 läuft:\n${p.code}`);
    if (echt[i].err) {
      // Karten und Ausschnitte (einzelne Zeilen mit Klammer) sind keine ganzen Programme
      if (l.fehler) {
        assert.equal(l.fehler.art, echt[i].err!.art, `${p.id}:\n${p.code}`);
        verglichen++;
      }
      return;
    }
    assert.deepEqual(l.out, echt[i].out, `${p.id}:\n${p.code}`);
    verglichen++;
  });
  assert.ok(verglichen > 100, `nur ${verglichen} Programme verglichen`);
});

// ---------------------------------------------------------------------------
// codier-3-1

test("Bausteine: Markierung passt zum gesuchten Baustein", () => {
  const gesehen = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("codier-py-bausteine", seed);
    const reiz = a.reiz as Extract<Anzeige, { art: "code" }>;
    const zeilen = reiz.text.split("\n");
    const m = (reiz.markiert ?? []).map((n) => zeilen[n - 1]);
    const art = richtigeOption(a).text;
    gesehen.add(art);
    const keyword = (x: string) => /^(for|while|if|elif|else)\b/.test(x.trim());
    if (art === "Anweisung") assert.ok(m.length === 1 && !keyword(m[0]));
    if (art === "Sequenz") assert.ok(m.length >= 2 && m.every((x) => !keyword(x) && !x.startsWith(" ")));
    if (art === "Schleife") assert.ok(/^(for|while)\b/.test(m[0]) && m.slice(1).every((x) => x.startsWith("    ")));
    if (art === "Verzweigung") assert.ok(m[0].startsWith("if ") && m.some((x) => x.startsWith("else") || x.startsWith("    ")));
  }
  assert.deepEqual([...gesehen].sort(), ["Anweisung", "Schleife", "Sequenz", "Verzweigung"]);
});

test("Einrückung: Richtig sind genau die eingerückten Zeilen unter dem Kopf", () => {
  const arten = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("codier-py-einrueckung", seed);
    assert.ok(a.richtigMehrere && a.richtigMehrere.length >= 2);
    const zeilen = codeText(a.reiz).split("\n");
    const nummer = (t: string) => Number(/^Zeile (\d+):/.exec(t)![1]);
    const richtig = richtigeIds(a).map((id) => nummer(a.optionen.find((o) => o.id === id)!.text)).sort((x, y) => x - y);
    // zusammenhängend, alle eingerückt, direkt unter einem Kopf mit Doppelpunkt
    richtig.forEach((n, i) => {
      assert.ok(zeilen[n - 1].startsWith("    "), `Zeile ${n} eingerückt`);
      if (i > 0) assert.equal(n, richtig[i - 1] + 1);
    });
    const kopfZeile = zeilen[richtig[0] - 2];
    assert.match(kopfZeile, /^(for|while|if) .*:$/);
    arten.add(kopfZeile.split(" ")[0]);
    // keine falsche Option ist unmittelbar unter diesem Kopf eingerückt (außer else-Block)
    for (const o of a.optionen) if (!richtigeIds(a).includes(o.id)) assert.ok(!richtig.includes(nummer(o.text)));
  }
  assert.deepEqual([...arten].sort(), ["for", "if", "while"]);
});

test("Ausgabe bestimmen (for, if, while, Zeichenketten, return/print): richtige Option = Ausgabe von python3, falsche weichen ab", { skip: !hatPython }, () => {
  const ids = ["codier-py-ausgabe-for", "codier-py-ausgabe-if", "codier-py-ausgabe-while", "codier-py-zeichenketten", "codier-py-rueckgabe", "codier-py-funktion-aufruf"];
  for (const id of ids) {
    const aufgaben = SEEDS.map((s) => hol<AufgabeS>(id, s));
    const echt = python(aufgaben.map((a) => reizCode(a)));
    aufgaben.forEach((a, i) => {
      assert.equal(echt[i].err, null, `${id}: Programm bricht ab`);
      assert.equal(richtigeOption(a).text, ausgabeText(echt[i].out), `${id} ${SEEDS[i]}`);
      for (const o of a.optionen) if (o.id !== a.richtig) assert.notEqual(o.text, ausgabeText(echt[i].out), `${id}: falsche Option gleich der Ausgabe`);
    });
  }
});

test("for: die Fehlerarten der falschen Optionen sind wirklich so entstanden", () => {
  const codes = new Set<string>();
  for (const seed of SEEDS) for (const o of hol<AufgabeS>("codier-py-ausgabe-for", seed).optionen) if (o.fehlercode) codes.add(o.fehlercode);
  for (const c of ["py-range-ende", "py-range-start"]) assert.ok(codes.has(c), c);
});

test("Struktogramm: richtige Option tut dasselbe wie das Programm (Struktogramm zurück in Python übersetzt), falsche haben anderen Aufbau", { skip: !hatPython }, () => {
  const nachPython = (k: StruktoKnoten, ein = 0): string[] => {
    const pad = "    ".repeat(ein);
    switch (k.typ) {
      case "anweisung": {
        const m = /^gib (.*) aus$/.exec(k.text);
        const text = (m ? `print(${m[1]})` : k.text.replace(" ← ", " = ")).replace(/„([^“]*)“/g, '"$1"');
        return [pad + text];
      }
      case "sequenz":
        return k.schritte.flatMap((s) => nachPython(s, ein));
      case "verzweigung": {
        const bed = k.bedingung.replace(/≥/g, ">=").replace(/≤/g, "<=").replace(/≠/g, "!=").replace(/(?<![<>!=])=(?!=)/g, "==");
        return [`${pad}if ${bed}:`, ...nachPython(k.ja, ein + 1), ...(k.nein ? [`${pad}else:`, ...nachPython(k.nein, ein + 1)] : [])];
      }
      case "zaehlschleife": {
        const m = /^für (\w+) von (.+) bis (.+)$/.exec(k.kopf)!;
        const bis = /^\d+$/.test(m[3]) ? String(Number(m[3]) + 1) : m[3].replace(/ - 1$/, "");
        return [`${pad}for ${m[1]} in range(${m[2]}, ${bis}):`, ...nachPython(k.rumpf, ein + 1)];
      }
      case "schleife": {
        const bed = k.bedingung.replace(/≥/g, ">=").replace(/≤/g, "<=").replace(/(?<![<>!=])=(?!=)/g, "==");
        return [`${pad}while ${bed}:`, ...nachPython(k.rumpf, ein + 1)];
      }
    }
  };
  // Pseudocode (zwei Leerzeichen je Stufe) zurück in Python
  const pseudoNachPython = (text: string): string =>
    text
      .split("\n")
      .map((zeile) => {
        const ein = (zeile.length - zeile.trimStart().length) / 2;
        const z = zeile.trim();
        const bed = (c: string) => c.replace(/≥/g, ">=").replace(/≤/g, "<=").replace(/≠/g, "!=").replace(/(?<![<>!=])=(?!=)/g, "==");
        let m: RegExpExecArray | null;
        let py: string;
        if ((m = /^für (\w+) von (.+) bis (.+)$/.exec(z))) py = `for ${m[1]} in range(${m[2]}, ${/^\d+$/.test(m[3]) ? Number(m[3]) + 1 : m[3].replace(/ - 1$/, "")}):`;
        else if ((m = /^solange (.+)$/.exec(z))) py = `while ${bed(m[1])}:`;
        else if ((m = /^wenn (.+)$/.exec(z))) py = `if ${bed(m[1])}:`;
        else if (z === "sonst") py = "else:";
        else if ((m = /^gib (.*) aus$/.exec(z))) py = `print(${m[1]})`.replace(/„([^“]*)“/g, '"$1"');
        else py = z.replace(" ← ", " = ");
        return "    ".repeat(ein) + py;
      })
      .join("\n");
  const aufgaben = SEEDS.map((s) => hol<AufgabeS>("codier-py-struktogramm", s));
  const darstellungen = new Set<string>();
  const alsPython = (a: AufgabeS, id: string): string => {
    const an = a.optionen.find((o) => o.id === id)!.anzeige;
    darstellungen.add(an.art);
    return an.art === "struktogramm" ? nachPython(an.baum).join("\n") : pseudoNachPython(codeText(an));
  };
  const originale = python(aufgaben.map((a) => codeText(a.reiz)));
  const uebersetzt = python(aufgaben.map((a) => alsPython(a, a.richtig)));
  aufgaben.forEach((a, i) => {
    assert.equal(uebersetzt[i].err, null, `Seed ${SEEDS[i]}: ${alsPython(a, a.richtig)}`);
    assert.deepEqual(uebersetzt[i].out, originale[i].out, `Seed ${SEEDS[i]}`);
    const richtigText = JSON.stringify(a.optionen.find((o) => o.id === a.richtig)!.anzeige);
    for (const o of a.optionen) if (o.id !== a.richtig) assert.notEqual(JSON.stringify(o.anzeige), richtigText);
  });
  assert.deepEqual([...darstellungen].sort(), ["code", "struktogramm"], "Struktogramm und Pseudocode kommen vor");
});

test("Zeilen ordnen: die Lösung liefert die gesagte Ausgabe in python3, die Karten stehen nicht schon richtig", { skip: !hatPython }, () => {
  for (const id of ["codier-py-zeilen-ordnen", "codier-py-funktion-ordnen", "codier-py-verzweigung-ordnen"]) {
    const aufgaben = SEEDS.map((s) => hol<AufgabeO>(id, s));
    const programme = aufgaben.map((a) => a.loesung.map((k) => codeText(a.karten.find((x) => x.id === k)!.anzeige)).join("\n"));
    const echt = python(programme);
    aufgaben.forEach((a, i) => {
      assert.equal(echt[i].err, null, `${id}: ${programme[i]}`);
      assert.deepEqual(echt[i].out, sollAusAuftrag(a.auftrag), `${id} ${SEEDS[i]}`);
      assert.notDeepEqual(a.karten.map((k) => k.id), a.loesung);
      assert.equal(new Set(a.karten.map((k) => codeText(k.anzeige))).size, a.karten.length, "Karten verschieden");
    });
  }
});

test("Zeilen ordnen: Mit Einrückung, jede andere Reihenfolge liefert eine andere Ausgabe oder einen Fehler", () => {
  for (const id of ["codier-py-zeilen-ordnen", "codier-py-funktion-ordnen", "codier-py-verzweigung-ordnen"]) {
    for (const seed of SEEDS.slice(0, 20)) {
      const a = hol<AufgabeO>(id, seed);
      const zeilen = a.loesung.map((k) => codeText(a.karten.find((x) => x.id === k)!.anzeige));
      const soll = laufe(zeilen.join("\n")).out;
      // alle Vertauschungen zweier Karten
      for (let i = 0; i < zeilen.length; i++) {
        for (let j = i + 1; j < zeilen.length; j++) {
          const kopie = [...zeilen];
          [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
          const l = laufe(kopie.join("\n"));
          assert.ok(l.fehler || JSON.stringify(l.out) !== JSON.stringify(soll), `${id} ${seed}: Vertauschung ${i}/${j} liefert dasselbe`);
        }
      }
    }
  }
});

// ---------------------------------------------------------------------------
// codier-3-2

test("Variablen: richtige Option = Wert der Variablen in python3", { skip: !hatPython }, () => {
  const aufgaben = SEEDS.map((s) => hol<AufgabeS>("codier-py-variable-wert", s));
  const echt = python(aufgaben.map((a) => reizCode(a)));
  aufgaben.forEach((a, i) => {
    const ziel = /Wert hat (\w+) nach/.exec(a.auftrag)![1];
    assert.equal(richtigeOption(a).text, echt[i].vars[ziel], `Seed ${SEEDS[i]}`);
  });
});

test("Zuweisung: genau die richtige Option ist keine gültige Python-Zeile, die anderen sind gültig", { skip: !hatPython }, () => {
  const aufgaben = SEEDS.map((s) => hol<AufgabeS>("codier-py-zuweisung", s));
  const zeilen = aufgaben.flatMap((a) => a.optionen.map((o) => o.text));
  const echt = python(zeilen);
  let k = 0;
  aufgaben.forEach((a) => {
    for (const o of a.optionen) {
      const e = echt[k++];
      const gueltig = !e.err || e.err.art !== "SyntaxError";
      assert.equal(gueltig, o.id !== a.richtig, `${o.text}: ${JSON.stringify(e.err)}`);
    }
  });
});

test("Datentypen: jede Karte hat den Datentyp, den python3 meldet", { skip: !hatPython }, () => {
  const aufgaben = SEEDS.map((s) => hol<AufgabeZ>("codier-py-datentyp", s));
  const ausdruecke = aufgaben.flatMap((a) => a.links.map((k) => codeText(k.anzeige)));
  const echt = python(ausdruecke.map((x) => `ergebnis = ${x}\ntyp = type(ergebnis).__name__`));
  let k = 0;
  aufgaben.forEach((a) => {
    assert.equal(new Set(Object.values(a.loesung)).size, 4);
    for (const karte of a.links) {
      const rechts = a.rechts.find((r) => r.id === a.loesung[karte.id])!.anzeige as { text: string };
      assert.ok(rechts.text.startsWith(echt[k].vars.typ), `${codeText(karte.anzeige)}: ${echt[k].vars.typ} gegen ${rechts.text}`);
      k++;
    }
  });
  // der Auswerter kennt dieselben Typen
  assert.equal(wertVon("4 / 2").t, "float");
  assert.equal(wertVon("7 // 2").t, "int");
});

test("Tracetabellen: letzte Zeile = Endwerte in python3, Zellen sind vollständig", { skip: !hatPython }, () => {
  for (const id of ["codier-py-trace-zeilen", "codier-py-trace-schleife", CODIER_TRACE_ID]) {
    const aufgaben = SEEDS.map((s) => hol<AufgabeK>(id, s));
    const echt = python(aufgaben.map((a) => reizCode(a)));
    aufgaben.forEach((a, i) => {
      assert.equal(echt[i].err, null);
      const letzte = a.zeilen[a.zeilen.length - 1];
      a.kopf.slice(1).forEach((name, spalte) => {
        const zelle = letzte[spalte + 1];
        if (typeof zelle === "string") return;
        assert.equal(zelle.erwartet[0], echt[i].vars[name], `${id} ${SEEDS[i]}: ${name}`);
      });
      for (const zeile of a.zeilen) assert.equal(zeile.length, a.kopf.length);
    });
  }
});

test("Tracetabelle einer Schleife: Zeilen der Tabelle = Durchläufe, Startzeile ist fest", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeK>("codier-py-trace-schleife", seed);
    const l = laufe(reizCode(a));
    assert.equal(a.zeilen.length, 1 + l.spur.filter((s) => s.art === "durchlauf").length);
    assert.ok(a.zeilen[0].every((c) => typeof c === "string"), "Startzeile fest");
    assert.ok(a.zeilen.length >= 4 && a.zeilen.length <= 6);
  }
});

// ---------------------------------------------------------------------------
// codier-3-3

test("Funktionen: T und K stimmen mit python3 überein", { skip: !hatPython }, () => {
  const t = SEEDS.map((s) => hol<AufgabeT>("codier-py-funktion-wert", s));
  const echtT = python(t.map((a) => reizCode(a)));
  t.forEach((a, i) => assert.deepEqual(a.erwartet, echtT[i].out, `Seed ${SEEDS[i]}`));
  const k = SEEDS.map((s) => hol<AufgabeK>("codier-py-funktion-tabelle", s));
  const aufrufe = k.flatMap((a) => a.zeilen.map((z) => [reizCode(a), z[0] as string] as const));
  const echtK = python(aufrufe.map(([def, aufruf]) => `${def}\nprint(${aufruf})`));
  let n = 0;
  for (const a of k) {
    const werte = new Set<string>();
    for (const z of a.zeilen) {
      const zelle = z[1];
      assert.ok(typeof zelle !== "string");
      assert.equal((zelle as { erwartet: string[] }).erwartet[0], echtK[n].out[0], aufrufe[n][1]);
      werte.add(echtK[n].out[0]);
      n++;
    }
    assert.ok(werte.size >= 2, "mindestens zwei verschiedene Rückgabewerte");
  }
});

test("Funktion erstellen: die richtige Definition liefert den Wert aus dem Auftrag, die falschen nicht", { skip: !hatPython }, () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("codier-py-funktion-schreiben", seed);
    const m = /, (.+?) soll (\S+) ergeben/.exec(a.auftrag)!;
    const programme = a.optionen.map((o) => `${o.text}\nprint(${m[1]})`);
    const echt = python(programme);
    a.optionen.forEach((o, i) => {
      const gleich = !echt[i].err && echt[i].out.length === 1 && echt[i].out[0] === m[2];
      assert.equal(gleich, o.id === a.richtig, `${seed}: ${o.text}`);
    });
  }
});

test("Funktionszeilen: Die markierte Zeile passt zur gewählten Rolle oder zum Wort", () => {
  const arten = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("codier-py-parameter", seed);
    const reiz = a.reiz as Extract<Anzeige, { art: "code" }>;
    const zeile = reiz.text.split("\n")[(reiz.markiert ?? [0])[0] - 1];
    const t = richtigeOption(a).text;
    arten.add(t);
    if (t.startsWith("Sie legt")) assert.ok(zeile.startsWith("def "));
    if (t.startsWith("Sie gibt")) assert.ok(zeile.trim().startsWith("return "));
    if (t.startsWith("Sie ruft")) assert.ok(zeile.startsWith("ergebnis = "));
    if (t.startsWith("Sie zeigt")) assert.ok(zeile.startsWith("print("));
    if (t === "Parameter") assert.ok(zeile.startsWith("def ") && zeile.includes(/„(\w+)“/.exec(a.auftrag)![1]));
    if (t === "Funktionsname") assert.ok(zeile.startsWith(`def ${/„(\w+)“/.exec(a.auftrag)![1]}(`));
    if (t === "Argument") assert.ok(/^ergebnis = \w+\(/.test(zeile) && zeile.includes(/„(\w+)“/.exec(a.auftrag)![1]));
  }
  assert.ok(arten.size >= 5, [...arten].join("|"));
});

// ---------------------------------------------------------------------------
// codier-3-4

test("Fehlende Zeile: die richtige Zeile liefert die gesagte Ausgabe in python3, die falschen nicht", { skip: !hatPython }, () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("codier-py-luecke-zeile", seed);
    const programm = reizCode(a);
    const soll = sollAusAuftrag(a.auftrag);
    const echt = python(a.optionen.map((o) => programm.replace(/^ *# fehlende Zeile$/m, o.text)));
    a.optionen.forEach((o, i) => {
      const gleich = !echt[i].err && JSON.stringify(echt[i].out) === JSON.stringify(soll);
      assert.equal(gleich, o.id === a.richtig, `${seed}: ${o.text}\n${programm}`);
    });
  }
});

test("Fehlende Bedingung: nur die richtige Bedingung liefert die gesagte Ausgabe in python3", { skip: !hatPython }, () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("codier-py-luecke-bedingung", seed);
    const programm = reizCode(a);
    const soll = sollAusAuftrag(a.auftrag);
    const echt = python(a.optionen.map((o) => programm.replace("___", o.text)));
    a.optionen.forEach((o, i) => {
      const gleich = !echt[i].err && JSON.stringify(echt[i].out) === JSON.stringify(soll);
      assert.equal(gleich, o.id === a.richtig, `${seed}: ${o.text}\n${programm}`);
    });
  }
});

test("Fehlende Zahl: alle erwarteten Zahlen liefern die Ausgabe in python3, keine andere Zahl bis 40", { skip: !hatPython }, () => {
  for (const seed of SEEDS.filter((_, i) => i % 3 === 0)) {
    const a = hol<AufgabeT>("codier-py-luecke-zahl", seed);
    const programm = reizCode(a);
    const soll = sollAusAuftrag(a.auftrag);
    const zahlen = Array.from({ length: 41 }, (_, i) => i);
    const echt = python(zahlen.map((n) => programm.replace("___", String(n))));
    zahlen.forEach((n, i) => {
      const gleich = !echt[i].err && JSON.stringify(echt[i].out) === JSON.stringify(soll);
      assert.equal(gleich, a.erwartet.includes(String(n)), `${seed}: ${n}\n${programm}`);
    });
    assert.ok(a.erwartet.length >= 1);
  }
});

test("Fehlermeldungen: Art, Text und Zeile stimmen mit python3 überein", { skip: !hatPython }, () => {
  const arten = new Set<string>();
  const aufgaben = SEEDS.map((s) => hol<AufgabeS>("codier-py-fehlermeldung", s));
  const echt = python(aufgaben.map((a) => reizCode(a)));
  aufgaben.forEach((a, i) => {
    const e = echt[i].err;
    assert.ok(e, `Seed ${SEEDS[i]}: python3 meldet keinen Fehler`);
    arten.add(e!.art);
    const m = /Python meldet in Zeile (\d+): (\w+): (.*)\. Was bedeutet die Meldung\?$/.exec(a.auftrag)!;
    assert.equal(m[2], e!.art);
    assert.equal(Number(m[1]), e!.zeile);
    if (["NameError", "TypeError", "ZeroDivisionError"].includes(e!.art)) assert.equal(m[3], e!.text);
  });
  assert.deepEqual([...arten].sort(), ["IndentationError", "NameError", "SyntaxError", "TypeError", "ZeroDivisionError"]);
});

test("Fehler beheben: nur die richtige Änderung führt zur gesagten Ausgabe in python3", { skip: !hatPython }, () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("codier-py-fehler-beheben", seed);
    const programm = reizCode(a);
    const soll = sollAusAuftrag(a.auftrag);
    const zeilen = programm.split("\n");
    const programme = a.optionen.map((o) => {
      const anzeige = o.anzeige as Extract<Anzeige, { art: "code" }>;
      const nr = (anzeige.ersteZeile ?? 1) - 1;
      return zeilen.map((z, i) => (i === nr ? anzeige.text : z)).join("\n");
    });
    const echt = python(programme);
    a.optionen.forEach((o, i) => {
      const gleich = !echt[i].err && JSON.stringify(echt[i].out) === JSON.stringify(soll);
      assert.equal(gleich, o.id === a.richtig, `${seed}: ${o.text}\n${programm}`);
    });
    // das fehlerhafte Programm selbst liefert nicht die gesagte Ausgabe
    const vorher = py1(programm);
    assert.ok(vorher.err || JSON.stringify(vorher.out) !== JSON.stringify(soll));
  }
});

test("Lücken: Jeder Platzhalter ist in der Anzeige markiert", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("codier-py-luecke-zeile", seed);
    const reiz = a.reiz as Extract<Anzeige, { art: "code" }>;
    assert.equal(reiz.markiert?.length, 1);
    assert.match(reiz.text.split("\n")[reiz.markiert![0] - 1], /# fehlende Zeile/);
    const b = hol<AufgabeS>("codier-py-luecke-bedingung", seed);
    assert.ok(codeText(b.reiz).includes("___"));
    const c = hol<AufgabeT>("codier-py-luecke-zahl", seed);
    assert.ok(codeText(c.reiz[0]).includes("___"));
  }
});
