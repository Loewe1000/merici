// Q2, Kapitel 3 Sortieren und Datenstrukturen: jede Übung erzeugbar, Lösung richtig, falsche Antwort falsch, Vielfalt,
// Lösungen unabhängig mit python3 nachgerechnet (Listen, Suchen, Sortieren, Stapel und Schlange, Zeichenketten, Aufwand).
// npx tsx --test server/tests/kodier-q2-3.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { contentKey, getBlockDef, taskFromSeed } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS, AufgabeT, KZelle } from "../../src/content/kodier/aufgaben.ts";
import { pruefeS, pruefeSMehrfach, pruefeT } from "../../src/content/kodier/pruefen.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { Q2_3_EINTRAEGE } from "../../src/content/kodier/kapitel/q2-3-sortieren-datenstrukturen.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 13 + 1);
const PY_SEEDS = SEEDS.slice(0, 24);
const IDS = Q2_3_EINTRAEGE.map((e) => e.id);
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;

// ---------------------------------------------------------------------------
// Hilfen

const hatPython = spawnSync("python3", ["--version"]).status === 0;
// ohne Farben: Python 3.13 färbt Fehlermeldungen schon bei gesetztem FORCE_COLOR (auch "0", so in npm run check:alle)
const PY_ENV = { ...process.env, NO_COLOR: "1" };
function python(code: string): string[] {
  const r = spawnSync("python3", ["-I", "-c", code], { encoding: "utf8", env: PY_ENV });
  assert.equal(r.status, 0, `Python-Fehler: ${r.stderr}\n${code}`);
  return r.stdout.trim().split("\n");
}
const codeVon = (a: Anzeige): string => {
  assert.equal(a.art, "code");
  return (a as Extract<Anzeige, { art: "code" }>).text;
};
type Tabelle = Extract<Anzeige, { art: "tabelle" }>;
const tabelleVon = (a: Anzeige): Tabelle => {
  assert.equal(a.art, "tabelle");
  return a as Tabelle;
};
/** Werte der unteren Zeile einer Listen-Tabelle (Index oben, Werte unten) */
const listeAusTabelle = (a: Anzeige): string[] => tabelleVon(a).zeilen[0].slice(1);
const richtigText = (a: AufgabeS): string => a.optionen.find((o) => o.id === a.richtig)!.text;
const zelleSoll = (z: KZelle): string => (typeof z === "string" ? z : z.erwartet[0]);
const alleTexte = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(alleTexte) : []);
const normal = (t: string): string => t.replace(/\s+/g, "").toUpperCase();

// ---------------------------------------------------------------------------
// Alle Übungen

test("Katalog: 5 bis 7 Übungen je Unterkapitel, Erarbeitung (Info-Kasten) zuerst", () => {
  const je = (ort: string) => Q2_3_EINTRAEGE.filter((e) => e.ort === ort);
  for (const ort of ["q2-3-1", "q2-3-2", "q2-3-3", "q2-3-4", "q2-3-5", "q2-3-6"]) {
    const n = je(ort).length;
    assert.ok(n >= 5 && n <= 7, `${ort}: ${n} Übungen`);
    assert.ok(hol<Aufgabe>(je(ort)[0].id, 1).info, `${ort}: Info-Kasten in der ersten Übung`);
    for (const e of je(ort)) {
      assert.equal(e.kompetenz, ort);
      assert.equal(hol<Aufgabe>(e.id, 3).kompetenz, ort);
    }
  }
  assert.equal(new Set(IDS).size, IDS.length);
  for (const id of IDS) assert.ok(KATALOG.some((e) => e.id === id), id);
  assert.ok(Q2_3_EINTRAEGE.some((e) => e.format === "K") && Q2_3_EINTRAEGE.some((e) => e.format === "O") && Q2_3_EINTRAEGE.some((e) => e.format === "S"));
});

test("Jede Übung: erzeugbar, Auftrag höchstens 160 Zeichen, drei verschiedene Tipps, Erklärung, keine Gedankenstriche", () => {
  for (const id of IDS) {
    for (const seed of SEEDS) {
      const a = hol<Aufgabe>(id, seed);
      assert.equal(a.id, id);
      assert.ok(a.auftrag.length <= 160, `${id} seed ${seed}: Auftrag ${a.auftrag.length} Zeichen`);
      assert.equal(new Set(a.tipps).size, 3, `${id}: Tipps verschieden`);
      assert.ok(a.tipps.every((t) => t.length > 20), id);
      assert.ok(a.erklaerung.length > 20, id);
      for (const t of alleTexte(a)) assert.ok(!/—|\s–\s/.test(t), `${id}: Gedankenstrich in „${t}“`);
      // Rechnung nach einem Doppelpunkt steht in einer eigenen Zeile
      for (const zeile of a.erklaerung.split("\n")) assert.ok(!/:\s.*\d+ [*+] \d+ = \d+/.test(zeile), `${id}: Rechnung nach Doppelpunkt in derselben Zeile: ${zeile}`);
    }
  }
});

test("Tipps verraten die Lösung nicht", () => {
  for (const id of IDS) {
    for (const seed of SEEDS) {
      const a = hol<Aufgabe>(id, seed);
      if (a.format === "T" && a.erwartet[0].length >= 3) for (const t of a.tipps) assert.ok(!t.toUpperCase().includes(a.erwartet[0]), `${id} seed ${seed}: Tipp enthält die Lösung ${a.erwartet[0]}`);
    }
  }
});

test("Jede Übung: Lösung richtig, falsche Antworten falsch", () => {
  for (const id of IDS) {
    for (const seed of SEEDS) {
      const a = hol<Aufgabe>(id, seed);
      assert.equal(pruefeEingaben(a, richtigeAntwort(a)).richtig, true, `${id} seed ${seed}: Lösung`);
      for (const v of [0, 1, 2]) {
        const p = pruefeEingaben(a, falscheAntwort(a, v));
        assert.equal(p.richtig, false, `${id} seed ${seed}: falsche Antwort ${v}`);
        assert.ok(p.hinweis && !/Falsch/.test(p.hinweis), id);
      }
    }
  }
});

test("Vielfalt: mindestens 40 von 60 Seeds ergeben verschiedene Aufgaben (contentKey)", () => {
  for (const id of IDS) {
    const def = getBlockDef(id)!;
    const inhalte = new Set(SEEDS.map((seed) => contentKey(taskFromSeed(def, 1, seed), def)));
    assert.ok(inhalte.size >= 40, `${id}: nur ${inhalte.size} verschiedene Aufgaben`);
  }
});

test("Auswahlfragen: jede falsche Option hat Hinweis und Fehlercode mit Stichwort, Optionen verschieden", () => {
  const sIds = Q2_3_EINTRAEGE.filter((e) => e.format === "S").map((e) => e.id);
  assert.ok(sIds.length >= 12);
  for (const id of sIds) {
    for (const seed of SEEDS) {
      const a = hol<AufgabeS>(id, seed);
      const soll = new Set(a.richtigMehrere ?? [a.richtig]);
      assert.ok(a.optionen.some((o) => soll.has(o.id)));
      assert.equal(new Set(a.optionen.map((o) => o.id)).size, a.optionen.length);
      assert.ok(a.optionen.length >= 3 && a.optionen.length <= 5, `${id}: ${a.optionen.length} Optionen`);
      for (const o of a.optionen.filter((x) => !soll.has(x.id))) {
        assert.ok(o.hinweis && o.fehlercode, `${id}: falsche Option ohne Hinweis oder Fehlercode`);
        assert.match(o.fehlercode!, /^[a-z-]+$/);
        const p = a.richtigMehrere ? pruefeSMehrfach(a, [...soll, o.id]) : pruefeS(a, o.id);
        assert.equal(p.richtig, false);
        assert.equal(p.fehlercode, o.fehlercode);
        const art = fehlerArt(a, p);
        assert.ok(art && art.tag !== "Antwort falsch" && art.tag.length <= 40, `${id}: Fehlercode ${o.fehlercode} ohne Stichwort`);
      }
      if (a.richtigMehrere) assert.ok(a.richtigMehrere.length >= 2);
      assert.equal(new Set(a.optionen.map((o) => JSON.stringify(o.anzeige))).size, a.optionen.length, `${id}: doppelte Optionen`);
    }
  }
});

// ---------------------------------------------------------------------------
// Unterkapitel 1: Reihungen

test("q2-3-1: Index, Operationen, zweidimensionale Listen (Python wirklich ausgeführt)", { skip: !hatPython }, () => {
  for (const seed of PY_SEEDS) {
    const a = hol<AufgabeS>("q2-reihung-index", seed);
    const l = listeAusTabelle(a.reiz);
    const k = Number(/\[(\d+)\]/.exec(a.auftrag)![1]);
    assert.deepEqual(python(`l = [${l.join(",")}]\nprint(l[${k}])`), [richtigText(a)], `index seed ${seed}`);

    const n = hol<AufgabeT>("q2-reihung-negativ", seed);
    assert.deepEqual(python(codeVon(n.reiz[0])), [n.erwartet[0]], `negativ seed ${seed}`);
    const nl = codeVon(n.reiz[0]).split("\n")[0].replace(/^\w+ = /, "");
    assert.deepEqual(python(`print(${nl})`), [`[${listeAusTabelle(n.reiz[1]).join(", ")}]`]);

    const v = hol<AufgabeS>("q2-reihung-index-von", seed);
    const w = /Wert (\d+) in/.exec(v.auftrag)![1];
    assert.deepEqual(python(`l = [${listeAusTabelle(v.reiz).join(",")}]\nprint(l.index(${w}))`), [richtigText(v)], `index-von seed ${seed}`);

    const o = hol<AufgabeS>("q2-reihung-operationen", seed);
    const ausgabe = python(codeVon(o.reiz))[0];
    assert.equal(ausgabe, richtigText(o), `operationen seed ${seed}`);
    assert.equal(o.optionen.filter((x) => x.text === ausgabe).length, 1);

    const z = hol<AufgabeT>("q2-reihung-zweid", seed);
    assert.deepEqual(python(codeVon(z.reiz[0])), [z.erwartet[0]], `zweid seed ${seed}`);
    const matrix = python(`${codeVon(z.reiz[0]).split("\nprint")[0]}\nprint(m)`)[0];
    const tab = tabelleVon(z.reiz[1]);
    assert.equal(matrix, `[${tab.zeilen.map((r) => `[${r.slice(1).join(", ")}]`).join(", ")}]`, "Tabelle und Code zeigen dieselbe Liste");

    const s = hol<AufgabeT>("q2-reihung-summe", seed);
    assert.deepEqual(python(codeVon(s.reiz[0])), [s.erwartet[0]], `summe seed ${seed}`);
  }
});

test("q2-3-1: Schleifenprotokoll stimmt mit dem ausgeführten Programm überein", { skip: !hatPython }, () => {
  for (const seed of PY_SEEDS) {
    const k = hol<AufgabeK>("q2-reihung-schleife", seed);
    const code = codeVon(k.reiz!);
    const liste = /^zahlen = (.+)$/m.exec(code)![1];
    const bedingung = /^ {4}if (.+):$/m.exec(code)![1];
    const zeilen = python(`zahlen = ${liste}\nsumme = 0\nfor i in range(len(zahlen)):\n    b = ${bedingung}\n    if b:\n        summe = summe + zahlen[i]\n    print(i, zahlen[i], 'ja' if b else 'nein', summe)`);
    assert.equal(zeilen.length, k.zeilen.length - 1);
    zeilen.forEach((zeile, i) => {
      const [idx, wert, ja, summe] = zeile.split(" ");
      const soll = k.zeilen[i + 1];
      assert.equal(soll[0], idx);
      assert.equal(zelleSoll(soll[1]), wert);
      assert.equal(zelleSoll(soll[2]), ja);
      assert.equal(zelleSoll(soll[3]), summe);
    });
    assert.deepEqual(python(code), [zelleSoll(k.zeilen[k.zeilen.length - 1][3])]);
  }
});

// ---------------------------------------------------------------------------
// Unterkapitel 2: Suchen

test("q2-3-2: lineare Suche (Vergleiche, Rückgabe) stimmt mit Python überein", { skip: !hatPython }, () => {
  for (const seed of PY_SEEDS) {
    const s = hol<AufgabeT>("q2-suche-linear-schritte", seed);
    const x = /Du suchst (\d+) mit/.exec(s.auftrag)![1];
    const l = listeAusTabelle(s.reiz[0]);
    assert.deepEqual(python(`l = [${l.join(",")}]\nz = 0\nfor w in l:\n    z += 1\n    if w == ${x}:\n        break\nprint(z)`), [s.erwartet[0]], `linear-schritte seed ${seed}`);

    const c = hol<AufgabeT>("q2-suche-linear-code", seed);
    const ergebnis = python(codeVon(c.reiz[0]));
    assert.deepEqual(ergebnis, [c.erwartet[0]], `linear-code seed ${seed}`);
  }
  const arten = new Set(SEEDS.map((seed) => (hol<AufgabeT>("q2-suche-linear-code", seed).erwartet[0] === "-1" ? "fehlt" : "gefunden")));
  assert.equal(arten.size, 2, "Treffer und kein Treffer kommen vor");
});

test("q2-3-2: binäre Suche (erste Mitte, Schritte, Protokoll) stimmt mit Python überein", { skip: !hatPython }, () => {
  const spur = (liste: string[], x: string) =>
    python(
      `liste = [${liste.join(",")}]\nx = ${x}\nlinks = 0\nrechts = len(liste) - 1\nwhile links <= rechts:\n    mitte = (links + rechts) // 2\n    print(links, rechts, mitte, liste[mitte])\n    if liste[mitte] == x:\n        break\n    elif liste[mitte] < x:\n        links = mitte + 1\n    else:\n        rechts = mitte - 1`,
    ).map((z) => z.split(" "));
  for (const seed of PY_SEEDS) {
    const e = hol<AufgabeS>("q2-suche-binaer-erste", seed);
    const l = listeAusTabelle(e.reiz);
    assert.deepEqual(python(`l = [${l.join(",")}]\nprint(l[(0 + len(l) - 1) // 2])`), [richtigText(e)], `erste seed ${seed}`);
    assert.deepEqual(l.map(Number), [...l.map(Number)].sort((a, b) => a - b), "Liste sortiert");

    const g = hol<AufgabeS>("q2-suche-binaer-geordnet", seed);
    for (const o of g.optionen) {
      const sortiert = python(`l = ${o.text}\nprint(l == sorted(l))`)[0] === "True";
      assert.equal(sortiert, g.richtigMehrere!.includes(o.id), `geordnet seed ${seed}: ${o.text}`);
    }

    const s = hol<AufgabeT>("q2-suche-binaer-schritte", seed);
    const code = codeVon(s.reiz[0]);
    const l2 = listeAusTabelle(s.reiz[1]);
    const x = /binaer\(zahlen, (\d+)\)/.exec(s.auftrag)![1];
    assert.equal(code.split("\n\nzahlen = ")[1], `[${l2.join(", ")}]`);
    // Der gezeigte Code findet den Wert wirklich; die Zahl der Prüfungen kommt aus der Spur
    assert.deepEqual(python(`${code}\nprint(binaer(zahlen, ${x}) == zahlen.index(${x}))`), ["True"]);
    assert.deepEqual([String(spur(l2, x).length)], [s.erwartet[0]], `binaer-schritte seed ${seed}`);

    const k = hol<AufgabeK>("q2-suche-binaer-folge", seed);
    const kl = listeAusTabelle(k.reiz!);
    const kx = /nach (\d+)\./.exec(k.auftrag)![1];
    const lauf = spur(kl, kx);
    assert.equal(lauf.length, k.zeilen.length, `folge seed ${seed}: eine Zeile je Schritt`);
    lauf.forEach(([links, rechts, mitte, wert], i) => {
      const z = k.zeilen[i];
      assert.equal(z[0], String(i + 1));
      assert.deepEqual([zelleSoll(z[1]), zelleSoll(z[2]), zelleSoll(z[3]), zelleSoll(z[4])], [links, rechts, mitte, wert], `folge seed ${seed}, Schritt ${i + 1}`);
    });
    assert.ok(lauf.length >= 3);
  }
});

// ---------------------------------------------------------------------------
// Unterkapitel 3: Sortierverfahren

const PY_SORT = `
def bubble(a, k):
    a = list(a)
    for p in range(k):
        for j in range(len(a) - 1 - p):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
    return a

def selection(a, k):
    a = list(a)
    for i in range(k):
        m = min(range(i, len(a)), key=lambda j: a[j])
        a[i], a[m] = a[m], a[i]
    return a

def insertion(a, k):
    a = list(a)
    for i in range(1, k + 1):
        x = a[i]
        j = i - 1
        while j >= 0 and a[j] > x:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = x
    return a
`;

test("q2-3-3: Bubble-, Selection- und Insertionsort (Zwischenstände mit Python nachgerechnet)", { skip: !hatPython }, () => {
  const gesehen = new Set<string>();
  for (const seed of PY_SEEDS) {
    const b = hol<AufgabeS>("q2-sort-bubble-durchlauf", seed);
    const bl = listeAusTabelle(b.reiz);
    assert.deepEqual(python(`${PY_SORT}\nprint(bubble([${bl.join(",")}], 1))`), [richtigText(b)], `bubble seed ${seed}`);

    const s = hol<AufgabeS>("q2-sort-selection-schritt", seed);
    const sl = listeAusTabelle(s.reiz);
    const sk = /nach (\d+) Schritt/.exec(s.auftrag)![1];
    assert.deepEqual(python(`${PY_SORT}\nprint(selection([${sl.join(",")}], ${sk}))`), [richtigText(s)], `selection seed ${seed}`);

    const i = hol<AufgabeS>("q2-sort-insertion-schritt", seed);
    const il = listeAusTabelle(i.reiz);
    const ij = /Index (\d+) ein/.exec(i.auftrag)![1];
    assert.deepEqual(python(`${PY_SORT}\nl = [${il.join(",")}]\nprint(l[:${ij}] == sorted(l[:${ij}]))\nprint(insertion(l, ${ij}))`), ["True", richtigText(i)], `insertion seed ${seed}`);
    // die hervorgehobenen Felder sind genau die sortierten Plätze
    assert.deepEqual(tabelleVon(i.reiz).hervor!.map((h) => h[1]), Array.from({ length: Number(ij) }, (_, k) => k + 1));

    const t = hol<AufgabeK>("q2-sort-bubble-trace", seed);
    const start = t.zeilen[0].slice(1).map(String);
    const staende = python(`${PY_SORT}\nfor k in (1, 2, 3):\n    print(*bubble([${start.join(",")}], k))`).map((z) => z.split(" "));
    staende.forEach((st, k) => assert.deepEqual(t.zeilen[k + 1].slice(1).map(zelleSoll), st, `bubble-trace seed ${seed}, Durchlauf ${k + 1}`));

    const e = hol<AufgabeS>("q2-sort-verfahren-erkennen", seed);
    const tab = tabelleVon(e.reiz).zeilen;
    const es = tab[0].slice(1);
    const [z1, z2] = [tab[1].slice(1).join(","), tab[2].slice(1).join(",")];
    const passt = python(
      `${PY_SORT}\nl = [${es.join(",")}]\ndef schritte(name, k):\n    return bubble(l, k) if name == 'Bubblesort' else selection(l, k) if name == 'Selectionsort' else insertion(l, k)\nfor name in ('Bubblesort', 'Selectionsort', 'Insertionsort'):\n    print(name, ','.join(map(str, schritte(name, 1))) == '${z1}' and ','.join(map(str, schritte(name, 2))) == '${z2}')`,
    )
      .map((z) => z.split(" "))
      .filter(([, ok]) => ok === "True")
      .map(([name]) => name);
    assert.deepEqual(passt, [richtigText(e)], `verfahren-erkennen seed ${seed}: genau ein Verfahren passt`);
    gesehen.add(richtigText(e));

    const v = hol<AufgabeT>("q2-sort-vertauschungen", seed);
    assert.deepEqual(python(codeVon(v.reiz[0])), [v.erwartet[0]], `vertauschungen seed ${seed}`);
    const g = hol<AufgabeT>("q2-sort-vergleiche", seed);
    assert.deepEqual(python(codeVon(g.reiz[0])), [g.erwartet[0]], `vergleiche seed ${seed}`);
  }
  assert.equal(gesehen.size, 3, "alle drei Verfahren kommen als Lösung vor");
});

// ---------------------------------------------------------------------------
// Unterkapitel 4: Stapel und Schlange

test("q2-3-4: Stapel und Schlange stimmen mit Python überein", { skip: !hatPython }, () => {
  for (const seed of PY_SEEDS) {
    const s = hol<AufgabeS>("q2-stapel-erarbeitung", seed);
    assert.deepEqual(python(`${codeVon(s.reiz)}\nprint(x)`), [richtigText(s)], `stapel seed ${seed}`);
    const q = hol<AufgabeS>("q2-schlange-erarbeitung", seed);
    assert.deepEqual(python(`${codeVon(q.reiz)}\nprint(x)`), [richtigText(q)], `schlange seed ${seed}`);

    for (const [id, name] of [["q2-stapel-inhalt", "stapel"], ["q2-schlange-inhalt", "schlange"]] as const) {
      const k = hol<AufgabeK>(id, seed);
      const ops = k.zeilen.slice(1).map((z) => z[0] as string);
      const lauf = python(
        `from collections import deque\n${name} = ${name === "stapel" ? "[]" : "deque()"}\nfor op in ${JSON.stringify(ops)}:\n    if op.endswith("pop()") or op.endswith("popleft()"):\n        r = eval(op)\n    else:\n        exec(op)\n        r = "-"\n    print(r + "|" + "".join(${name}))`,
      ).map((z) => z.split("|"));
      assert.equal(lauf.length, ops.length);
      lauf.forEach(([rueck, inhalt], i) => {
        const zeile = k.zeilen[i + 1];
        assert.equal(zelleSoll(zeile[1]), rueck, `${id} seed ${seed}, Zeile ${i + 1}: Rückgabe`);
        assert.equal(zelleSoll(zeile[2]), inhalt === "" ? "leer" : inhalt, `${id} seed ${seed}, Zeile ${i + 1}: Inhalt`);
        // append hat keine Eingabe in der Rückgabe, pop schon
        assert.equal(typeof zeile[1] === "string", rueck === "-");
      });
      assert.ok(lauf.filter(([r]) => r !== "-").length >= 2, "mindestens zwei Entnahmen");
    }

    const klammern = hol<AufgabeS>("q2-klammern-pruefen", seed);
    const gueltig = (t: string) => python(`s = ${JSON.stringify(t)}\nst = []\nok = True\nfor c in s:\n    if c in '([{':\n        st.append(c)\n    elif not st or st.pop() != {')': '(', ']': '[', '}': '{'}[c]:\n        ok = False\n        break\nprint(ok and not st)`)[0] === "True";
    assert.deepEqual(klammern.optionen.filter((o) => gueltig(o.text)).map((o) => o.id), [klammern.richtig], `klammern seed ${seed}: genau ein Text ist richtig geklammert`);

    const h = hol<AufgabeT>("q2-klammern-hoehe", seed);
    const text = /text = "(.+)"/.exec(codeVon(h.reiz[0]))![1];
    const hoehen = python(`s = ${JSON.stringify(text)}\nst = []\nh = []\nfor c in s:\n    if c in '([{':\n        st.append(c)\n    else:\n        assert {')': '(', ']': '[', '}': '{'}[c] == st.pop()\n    h.append(len(st))\nprint(h[-1], max(h))`)[0].split(" ");
    assert.equal(h.erwartet[0], /höchstens/.test(h.auftrag) ? hoehen[1] : hoehen[0], `klammern-hoehe seed ${seed}`);
  }
});

test("q2-3-4: Stapel oder Schlange, Beispiele und Hinweise passen zur Frage", () => {
  const arten = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("q2-stapel-schlange-anwendung", seed);
    const stapel = /Stapel-Prinzip/.test(a.auftrag);
    arten.add(stapel ? "stapel" : "schlange");
    assert.equal(a.optionen.length, 5);
    assert.ok(a.richtigMehrere!.length >= 2 && a.richtigMehrere!.length <= 3);
    for (const o of a.optionen.filter((x) => !a.richtigMehrere!.includes(x.id))) assert.match(o.hinweis!, stapel ? /Schlange \(FIFO\)/ : /Stapel \(LIFO\)/);
    // Beispiele eines Prinzips beschreiben, wer zuerst dran ist
    for (const o of a.optionen.filter((x) => a.richtigMehrere!.includes(x.id))) assert.ok(o.text.includes(": "), o.text);
  }
  assert.equal(arten.size, 2);
});

// ---------------------------------------------------------------------------
// Unterkapitel 5: Zeichenketten

test("q2-3-5: Zeichenketten stimmen mit Python überein", { skip: !hatPython }, () => {
  const arten = new Set<string>();
  for (const seed of PY_SEEDS) {
    const l = hol<AufgabeT>("q2-zk-laenge-index", seed);
    assert.deepEqual([normal(python(codeVon(l.reiz[0]))[0])], [l.erwartet[0]], `laenge-index seed ${seed}`);

    const s = hol<AufgabeS>("q2-zk-slicing", seed);
    assert.deepEqual(python(codeVon(s.reiz)), [richtigText(s)], `slicing seed ${seed}`);

    const m = hol<AufgabeT>("q2-zk-methoden", seed);
    assert.deepEqual([normal(python(codeVon(m.reiz[0]))[0])], [m.erwartet[0]], `methoden seed ${seed}`);
    arten.add(/\.(\w+)\(/.exec(codeVon(m.reiz[0]))![1]);

    const p = hol<AufgabeS>("q2-zk-palindrom", seed);
    for (const o of p.optionen) assert.equal(python(`w = "${o.text}"\nprint(w == w[::-1])`)[0] === "True", p.richtigMehrere!.includes(o.id), `palindrom seed ${seed}: ${o.text}`);

    const b = hol<AufgabeS>("q2-zk-palindrom-bedingung", seed);
    const v = /wenn (\w+) ein Palindrom/.exec(b.auftrag)![1];
    const proben = ["anna", "otto", "radar", "hallo", "nase", "ebene", "reittier", "kanne", "ottos"];
    const prueft = (bed: string): string =>
      python(`proben = ${JSON.stringify(proben)}\nout = []\nfor ${v} in proben:\n    try:\n        out.append(bool(${bed}) == (${v} == ${v}[::-1]))\n    except Exception:\n        out.append(False)\nprint(all(out))`)[0];
    assert.equal(prueft(richtigText(b)), "True", `bedingung seed ${seed}: richtige Bedingung`);
    for (const o of b.optionen.filter((x) => x.id !== b.richtig)) assert.equal(prueft(o.text), "False", `bedingung seed ${seed}: „${o.text}“ ist nicht gleichwertig`);

    const z = hol<AufgabeK>("q2-zk-zaehlen", seed);
    const code = codeVon(z.reiz!);
    const bedingung = /^ {4}if (.+):$/m.exec(code)![1];
    const wortText = /wort = "(\w+)"/.exec(code)![1];
    const zeilen = python(`wort = "${wortText}"\nanzahl = 0\nfor zeichen in wort:\n    b = ${bedingung}\n    if b:\n        anzahl += 1\n    print('ja' if b else 'nein', anzahl)`).map((r) => r.split(" "));
    assert.equal(zeilen.length, z.zeilen.length - 1);
    zeilen.forEach(([ja, n], i) => {
      assert.deepEqual([zelleSoll(z.zeilen[i + 1][1]), zelleSoll(z.zeilen[i + 1][2])], [ja, n], `zaehlen seed ${seed}, Zeichen ${i + 1}`);
      assert.equal(z.zeilen[i + 1][0], `"${wortText[i]}"`);
    });

    const t = hol<AufgabeT>("q2-zk-schleife", seed);
    const ausgabe = python(codeVon(t.reiz[0]))[0];
    assert.deepEqual([ausgabe], [t.erwartet[0]], `schleife seed ${seed}`);
    for (const eingabe of [ausgabe, ausgabe.toUpperCase(), ausgabe.toLowerCase()]) assert.equal(pruefeT(t, eingabe).richtig, true, `schleife ${eingabe}`);
    assert.equal(pruefeT(t, ausgabe.slice(1) + "x").richtig, false);
  }
  assert.ok(arten.size >= 4, `Methoden: ${[...arten].join(", ")}`);
});

// ---------------------------------------------------------------------------
// Unterkapitel 6: Effizienz

test("q2-3-6: Operationen, Halbieren und Speicher stimmen mit Python überein", { skip: !hatPython }, () => {
  for (const seed of PY_SEEDS) {
    for (const id of ["q2-aufwand-einfach", "q2-aufwand-geschachtelt", "q2-aufwand-halbieren"]) {
      const a = hol<AufgabeT>(id, seed);
      assert.deepEqual(python(codeVon(a.reiz[0])), [a.erwartet[0]], `${id} seed ${seed}`);
    }
    const sp = hol<AufgabeT>("q2-aufwand-speicher", seed);
    const b = /braucht (\d+) Byte/.exec(sp.auftrag)![1];
    assert.deepEqual(python(`${codeVon(sp.reiz[0])}\nprint(sum(len(r) for r in m) * ${b})`), [sp.erwartet[0]], `speicher seed ${seed}`);
  }
});

test("q2-3-6: Verdoppeln, Wachstum und Ordnen stimmen mit eigener Rechnung überein", () => {
  const klassen = new Set<string>();
  for (const seed of SEEDS) {
    const v = hol<AufgabeT>("q2-aufwand-verdoppeln", seed);
    const m = /Aufwand (O\(.+?\)) braucht bei n = (\d+) genau (\d+) Schritte\. (?:Die Schritte wachsen genau wie [^.]+\. )?Wie viele Schritte sind es bei n = (\d+)\?/.exec(v.auftrag)!;
    const [, klasse, n1, b, n2] = m;
    klassen.add(klasse);
    const f = Number(n2) / Number(n1);
    assert.equal(f, 2);
    const soll = klasse === "O(n)" ? Number(b) * 2 : klasse === "O(n²)" ? Number(b) * 4 : klasse === "O(log n)" ? Number(b) + 1 : Number(b);
    if (klasse === "O(log n)") assert.equal(2 ** Number(b), Number(n1), "n ist eine Zweierpotenz mit Exponent b");
    assert.equal(v.erwartet[0], String(soll), `verdoppeln seed ${seed}`);

    const w = hol<AufgabeS>("q2-aufwand-wachstum", seed);
    const gesucht = /Aufwand (O\(.+?\))\?/.exec(w.auftrag)![1];
    const tab = tabelleVon(w.reiz);
    const n = tab.zeilen.map((z) => Number(z[0]));
    assert.deepEqual([n[1] / n[0], n[2] / n[1]], [2, 2]);
    const spalte = (name: string) => tab.zeilen.map((z) => Number(z[tab.kopf!.indexOf(name)]));
    const klasseVon = (name: string) => {
      const c = spalte(name);
      if (c[1] === 2 * c[0] && c[2] === 2 * c[1]) return "O(n)";
      if (c[1] === 4 * c[0] && c[2] === 4 * c[1]) return "O(n²)";
      if (c[1] - c[0] === c[2] - c[1] && c[1] > c[0]) return "O(log n)";
      return "?";
    };
    assert.equal(klasseVon(richtigText(w)), gesucht, `wachstum seed ${seed}`);
    assert.equal(new Set(["Verfahren A", "Verfahren B", "Verfahren C"].map(klasseVon)).size, 3, "drei verschiedene Klassen");

    const o = hol<AufgabeO>("q2-aufwand-ordnen", seed);
    const klasseText = (t: string): number => {
      if (/liste\[i\]|len\(liste\)|stapel\[-1\]|append\(x\)|liste\[-1\]/.test(t)) return 0;
      if (/Binäre Suche|halbieren|durch 2 teilen/.test(t)) return 1;
      if (/Lineare Suche|größten Wert|addieren|einmal ausgeben|kopieren/.test(t)) return 2;
      if (/sort|Paare|Tabelle/.test(t)) return 3;
      return -1;
    };
    const reihe = o.loesung.map((id) => (o.karten.find((k) => k.id === id)!.anzeige as { text: string }).text);
    assert.deepEqual(reihe.map(klasseText), [0, 1, 2, 3], `ordnen seed ${seed}: ${reihe.join(" | ")}`);
  }
  assert.equal(klassen.size, 4, "alle vier Aufwandsklassen kommen vor");
});
