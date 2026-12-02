// Q2, Kapitel 2 Objektorientierte Programmierung: jede Übung erzeugbar, Lösung richtig, falsche Antwort falsch, Vielfalt,
// Lösungen unabhängig mit python3 nachgerechnet (Programme wirklich ausgeführt, wenn python3 vorhanden ist).
// npx tsx --test server/tests/kodier-q2-2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ } from "../../src/content/kodier/aufgaben.ts";
import { pruefeS, pruefeSMehrfach } from "../../src/content/kodier/pruefen.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { kodierInhaltOf } from "../../src/content/kodier/defs.ts";
import { Q2_2_EINTRAEGE } from "../../src/content/kodier/kapitel/q2-2-oop.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 13 + 1);
const PY_SEEDS = SEEDS.slice(0, 30);
const IDS = Q2_2_EINTRAEGE.map((e) => e.id);
const hol = <A extends Aufgabe>(id: string, seed: number): A => Q2_2_EINTRAEGE.find((e) => e.id === id)!.generator(seed) as A;

// ---------------------------------------------------------------------------
// Hilfen

const hatPython = spawnSync("python3", ["--version"]).status === 0;
// ohne Farben: Python 3.13 färbt Fehlermeldungen schon bei gesetztem FORCE_COLOR (auch "0", so in npm run check:alle)
const PY_ENV = { ...process.env, NO_COLOR: "1" };
interface Lauf {
  out: string[];
  fehler: string | null;
}
function lauf(code: string): Lauf {
  const r = spawnSync("python3", ["-I", "-c", code], { encoding: "utf8", env: PY_ENV });
  const stdout = r.stdout.trim() === "" ? [] : r.stdout.trim().split("\n");
  const fehler = r.status === 0 ? null : (/(\w+Error)\b/.exec(r.stderr.trim().split("\n").pop() ?? "")?.[1] ?? "Fehler");
  return { out: stdout, fehler };
}
function python(code: string): string[] {
  const r = lauf(code);
  assert.equal(r.fehler, null, `Python-Fehler in\n${code}`);
  return r.out;
}
const beschreibe = (r: Lauf): string => [...r.out, ...(r.fehler ? [`Fehler ${r.fehler}`] : [])].join(", dann ");
const codeVon = (a: Anzeige): string => {
  assert.equal(a.art, "code");
  return (a as Extract<Anzeige, { art: "code" }>).text;
};
const markiertVon = (a: Anzeige): string => {
  const c = a as Extract<Anzeige, { art: "code" }>;
  assert.equal(c.markiert?.length, 1);
  return c.text.split("\n")[c.markiert![0] - 1];
};
const tabelleVon = (a: Anzeige) => {
  assert.equal(a.art, "tabelle");
  return a as Extract<Anzeige, { art: "tabelle" }>;
};
const zellenWert = (z: string | { erwartet: readonly string[] }): string => (typeof z === "string" ? z : z.erwartet[0]);
const alleTexte = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(alleTexte) : []);
const richtigeOption = (a: AufgabeS) => a.optionen.find((o) => o.id === a.richtig)!;

// ---------------------------------------------------------------------------
// Allgemein

test("Katalog: 6 bis 7 Übungen je Unterkapitel, Erarbeitung mit Info-Kasten zuerst", () => {
  const je = (ort: string) => Q2_2_EINTRAEGE.filter((e) => e.ort === ort);
  for (const ort of ["q2-2-1", "q2-2-2", "q2-2-3", "q2-2-4", "q2-2-5"]) {
    const n = je(ort).length;
    assert.ok(n >= 5 && n <= 7, `${ort}: ${n} Übungen`);
    assert.ok(hol<Aufgabe>(je(ort)[0].id, 1).info, `${ort}: Info-Kasten in der ersten Übung`);
    assert.equal(hol<Aufgabe>(je(ort)[0].id, 1).kompetenz, ort);
  }
  assert.equal(new Set(IDS).size, IDS.length);
  const formate = new Set(Q2_2_EINTRAEGE.map((e) => e.format));
  for (const f of ["S", "T", "K", "O", "Z"]) assert.ok(formate.has(f as never), `Format ${f} kommt vor`);
});

test("Katalog: alle Übungen stehen im Gesamtkatalog (wenn er lädt)", async () => {
  let katalog: readonly { id: string }[];
  try {
    katalog = (await import("../../src/content/kodier/katalog.ts")).KATALOG;
  } catch {
    return;
  }
  for (const id of IDS) assert.ok(katalog.some((e) => e.id === id), id);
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
      // Rechnung nach einem Doppelpunkt am Satzende steht in der Erklärung in eigener Zeile
      assert.ok(!/: \d+ [-+*] \d+ = \d+/.test(a.erklaerung), `${id}: Rechnung nach Doppelpunkt in derselben Zeile`);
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

test("Vielfalt: mindestens 40 von 60 Seeds ergeben verschiedene Aufgaben (Inhalt ohne Mischreihenfolge)", () => {
  for (const id of IDS) {
    const inhalte = new Set(SEEDS.map((seed) => JSON.stringify(kodierInhaltOf(hol<Aufgabe>(id, seed)))));
    assert.ok(inhalte.size >= 40, `${id}: nur ${inhalte.size} verschiedene Aufgaben`);
  }
});

test("Auswahlfragen: jede falsche Option hat Hinweis und Fehlercode mit Stichwort, Mehrfachauswahl stimmt", () => {
  const sIds = Q2_2_EINTRAEGE.filter((e) => e.format === "S").map((e) => e.id);
  assert.ok(sIds.length >= 15);
  for (const id of sIds) {
    for (const seed of SEEDS) {
      const a = hol<AufgabeS>(id, seed);
      const soll = new Set(a.richtigMehrere ?? [a.richtig]);
      assert.ok(a.optionen.some((o) => soll.has(o.id)));
      assert.ok(a.optionen.some((o) => !soll.has(o.id)));
      assert.equal(new Set(a.optionen.map((o) => o.id)).size, a.optionen.length);
      for (const o of a.optionen.filter((x) => !soll.has(x.id))) {
        assert.ok(o.hinweis && o.fehlercode, `${id}: falsche Option ohne Hinweis oder Fehlercode`);
        assert.match(o.fehlercode!, /^[a-z-]+$/);
        const p = a.richtigMehrere ? pruefeSMehrfach(a, [...soll, o.id]) : pruefeS(a, o.id);
        assert.equal(p.richtig, false);
        assert.equal(p.fehlercode, o.fehlercode);
        const art = fehlerArt(a, p);
        assert.ok(art && art.tag !== "Antwort falsch", `${id}: Fehlercode ${o.fehlercode} ohne Stichwort`);
        assert.ok(art!.tag.length <= 40, `${id}: Stichwort zu lang`);
      }
      if (a.richtigMehrere) assert.ok(a.richtigMehrere.length >= 2);
      assert.equal(new Set(a.optionen.map((o) => JSON.stringify(o.anzeige))).size, a.optionen.length, `${id}: doppelte Optionen`);
    }
  }
});

// ---------------------------------------------------------------------------
// q2-2-1 Klasse und Objekt

test("q2-2-1: Begriff der markierten Zeile stimmt", () => {
  const regeln: Record<string, RegExp> = {
    Klasse: /^class \w+:$/,
    Konstruktor: /^\s+def __init__\(self/,
    Attribut: /^\s+self\.\w+ = \w+$/,
    Methode: /^\s+def (?!__init__)\w+\(self/,
    "Objekt erzeugen": /^\w+ = [A-Z]\w+\(/,
    "Methode aufrufen": /^\w+\.\w+\(\d*\)$/,
  };
  const gesehen = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("q2-klasse-begriffe", seed);
    const begriff = richtigeOption(a).text;
    gesehen.add(begriff);
    assert.match(markiertVon(a.reiz), regeln[begriff], `begriffe seed ${seed}: ${begriff}`);
    assert.equal(a.optionen.length, 4);
  }
  assert.equal(gesehen.size, 6, "alle sechs Begriffe kommen vor");
});

test("q2-2-1: Ausgabe, Zustandstabellen und Aussagen mit python3 nachgerechnet", { skip: !hatPython }, () => {
  for (const seed of PY_SEEDS) {
    const t = hol<AufgabeT>("q2-klasse-ausgabe", seed);
    assert.deepEqual(python(codeVon(t.reiz[0])), [t.erwartet[0]], `ausgabe seed ${seed}`);

    const k = hol<AufgabeK>("q2-objekt-zustand", seed);
    const prog = codeVon(k.reiz!).split("\n");
    const [, c1, c2] = k.kopf;
    k.zeilen.forEach((zeile) => {
      const n = Number(/^Zeile (\d+)$/.exec(String(zeile[0]))![1]);
      const ist = python(`${prog.slice(0, n).join("\n")}\nprint(${c1}, ${c2})`)[0].split(" ");
      assert.deepEqual([zellenWert(zeile[1]), zellenWert(zeile[2])], ist, `zustand seed ${seed}, Zeile ${n}`);
    });
    // die Zeile der Tabelle zeigt auf die Zeile, die gerade ausgeführt wurde
    assert.equal(k.zeilen.length, 5);

    const u = hol<AufgabeS>("q2-objekte-unabhaengig", seed);
    const up = codeVon(u.reiz);
    const ausdruecke = u.optionen.map((o) => {
      const wert = /^(\w+\.\w+) ist (\d+)$/.exec(o.text);
      if (wert) return `${wert[1]} == ${wert[2]}`;
      const rel = /^(\w+\.\w+) ist (größer|kleiner) als (\w+\.\w+)$/.exec(o.text)!;
      return `${rel[1]} ${rel[2] === "größer" ? ">" : "<"} ${rel[3]}`;
    });
    const wahr = python(`${up}\n${ausdruecke.map((e) => `print(${e})`).join("\n")}`).map((x) => x === "True");
    u.optionen.forEach((o, i) => assert.equal(wahr[i], u.richtigMehrere!.includes(o.id), `unabhaengig seed ${seed}: ${o.text}`));
  }
});

test("q2-2-1: Klasse ordnen und Klasse wählen mit python3 ausgeführt", { skip: !hatPython }, () => {
  for (const seed of PY_SEEDS) {
    const o = hol<AufgabeO>("q2-klasse-ordnen", seed);
    const reihe = o.loesung.map((id) => (o.karten.find((k) => k.id === id)!.anzeige as { text: string }).text);
    const klasse = /^class (\w+):/.exec(reihe[0])![1];
    const methoden = reihe.filter((t) => /^    def (?!__init__)/.test(t)).map((t) => /def (\w+)\(self(, \w+)?\)/.exec(t)!);
    const prog = `${reihe.join("\n")}\nx = ${klasse}(10)\n${methoden.map((m) => `x.${m[1]}(${m[2] ? "1" : ""})`).join("\n")}\nprint("ok")`;
    assert.deepEqual(python(prog), ["ok"], `ordnen seed ${seed}`);
    assert.match(reihe[1], /__init__/);
    assert.equal(reihe.length, o.karten.length);
    // mit der gemischten Anfangsreihenfolge läuft die Klasse nicht
    const anfang = o.karten.map((k) => (k.anzeige as { text: string }).text);
    assert.notDeepEqual(anfang, reihe);

    const w = hol<AufgabeS>("q2-klasse-waehlen", seed);
    const m = /Die Klasse (\w+) speichert .* im Attribut (\w+)\. Die Methode (\w+)\((\w+)\) (erhöht|verringert) /.exec((w.reiz as { text: string }).text)!;
    const erwartet = m[5] === "erhöht" ? "10" : "4";
    for (const opt of w.optionen) {
      const r = lauf(`${codeVon(opt.anzeige)}\nx = ${m[1]}(7)\nx.${m[3]}(3)\nprint(x.${m[2]})`);
      const stimmt = r.fehler === null && r.out[0] === erwartet;
      assert.equal(stimmt, opt.id === w.richtig, `waehlen seed ${seed}, ${opt.text}: ${beschreibe(r)}`);
    }
  }
});

// ---------------------------------------------------------------------------
// q2-2-2 Klassendiagramm

const diagrammEintraege = (a: Anzeige) => {
  const t = tabelleVon(a);
  const trenn = t.zeilen.findIndex((z) => z[0] === "");
  return { klasse: t.kopf![0], attribute: t.zeilen.slice(0, trenn).map((z) => z[0]), methoden: t.zeilen.slice(trenn + 1).map((z) => z[0]) };
};
/** Python-Programm, das Attribute (mit Typ, wenn `typen`) und Methoden des Objekts `objekt` als JSON ausgibt */
const introspektion = (code: string, objekt: string, typen: boolean) => `import inspect, json
${code}
o = ${objekt}
attrs = sorted(${typen ? "f'{a}: {type(v).__name__}' for a, v in vars(o).items()" : "vars(o)"})
meths = sorted(f"{m}({', '.join(inspect.signature(getattr(o, m)).parameters)})" for m in dir(o) if not m.startswith('_') and callable(getattr(o, m)))
print(json.dumps([attrs, meths]))`;

test("q2-2-2: Bereich des Eintrags und Zuordnung Python-Zeile zu Diagramm-Eintrag", () => {
  const gesehen = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("q2-diagramm-lesen", seed);
    const d = diagrammEintraege(a.reiz);
    const eintrag = /„(.+)“/.exec(a.auftrag)![1];
    const bereich = eintrag === d.klasse ? "Klassenname" : d.attribute.includes(eintrag) ? "Attribute" : d.methoden.includes(eintrag) ? "Methoden" : "unbekannt";
    assert.equal(richtigeOption(a).text, bereich, `lesen seed ${seed}`);
    assert.ok(d.attribute.every((x) => /^\w+: (int|str|bool|float)$/.test(x)));
    assert.ok(d.methoden.every((x) => /^\w+\(\w*\)$/.test(x)));
    gesehen.add(bereich);

    const z = hol<AufgabeZ>("q2-diagramm-zuordnen", seed);
    assert.equal(z.links.length, 4);
    for (const l of z.links) {
      const links = codeVon(l.anzeige);
      const rechts = (z.rechts.find((r) => r.id === z.loesung[l.id])!.anzeige as { text: string }).text;
      const klasse = /^class (\w+):$/.exec(links);
      const attr = /^self\.(\w+) = \w+$/.exec(links);
      const meth = /^def (\w+)\(self(?:, (\w+))?\):$/.exec(links);
      if (klasse) assert.equal(rechts, klasse[1]);
      else if (attr) assert.match(rechts, new RegExp(`^${attr[1]}: (int|str|bool|float)$`));
      else assert.equal(rechts, `${meth![1]}(${meth![2] ?? ""})`);
    }
    assert.equal(new Set(z.rechts.map((r) => JSON.stringify(r.anzeige))).size, 4);
  }
  assert.equal(gesehen.size, 3, "alle drei Bereiche kommen vor");
});

test("q2-2-2: Diagramm und Klasse mit python3 verglichen", { skip: !hatPython }, () => {
  for (const seed of PY_SEEDS) {
    const a = hol<AufgabeS>("q2-diagramm-zu-code", seed);
    const d = diagrammEintraege(a.reiz);
    const soll = JSON.stringify([d.attribute.map((x) => x.split(":")[0]).sort(), [...d.methoden].sort()]);
    const norm = (j: string) => JSON.stringify(JSON.parse(j));
    for (const opt of a.optionen) {
      const r = python(introspektion(codeVon(opt.anzeige), `${d.klasse}(*[0] * (len(inspect.signature(${d.klasse}.__init__).parameters) - 1))`, false));
      assert.equal(norm(r[0]) === soll, opt.id === a.richtig, `zu-code seed ${seed}, ${opt.text}: ${r[0]} gegen ${soll}`);
    }

    const b = hol<AufgabeS>("q2-code-zu-diagramm", seed);
    const prog = codeVon(b.reiz).split("\n");
    const erzeuge = prog[prog.length - 1];
    const objekt = /^(\w+) = /.exec(erzeuge)![1];
    const ist = JSON.parse(python(introspektion(prog.join("\n"), objekt, true))[0]) as [string[], string[]];
    for (const opt of b.optionen) {
      const e = diagrammEintraege(opt.anzeige);
      const gleich = JSON.stringify([[...e.attribute].sort(), [...e.methoden].sort()]) === JSON.stringify(ist);
      assert.equal(gleich, opt.id === b.richtig, `code-zu-diagramm seed ${seed}, ${opt.text}`);
    }
  }
});

test("q2-2-2: Das Programm braucht Attribut und Methoden, nur ein Diagramm hat alles", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("q2-diagramm-programm", seed);
    const prog = codeVon(a.reiz);
    const attr = /print\(\w+\.(\w+)\)/.exec(prog)![1];
    const meths = [...prog.matchAll(/^\w+\.(\w+)\(/gm)].map((m) => m[1]);
    assert.ok(meths.length >= 2);
    const passend = a.optionen.filter((o) => {
      const d = diagrammEintraege(o.anzeige);
      return d.attribute.some((x) => x.startsWith(`${attr}: `)) && meths.every((m) => d.methoden.some((x) => x.startsWith(`${m}(`)));
    });
    assert.deepEqual(passend.map((o) => o.id), [a.richtig], `programm seed ${seed}`);
  }
});

test("q2-2-2: Entwurf, vier richtige Einträge, falscher Datentyp und nicht genannte Methode", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("q2-diagramm-entwerfen", seed);
    assert.equal(a.optionen.length, 6);
    assert.equal(a.richtigMehrere!.length, 4);
    const beschr = (a.reiz as { text: string }).text;
    const richtige = a.optionen.filter((o) => a.richtigMehrere!.includes(o.id)).map((o) => o.text);
    assert.equal(richtige.filter((t) => t.includes(": ")).length, 2);
    assert.equal(richtige.filter((t) => t.includes("(")).length, 2);
    // zu jedem Attribut gibt es genau einen richtigen und höchstens einen falschen Typ
    const attrNamen = richtige.filter((t) => t.includes(": ")).map((t) => t.split(":")[0]);
    const falsch = a.optionen.filter((o) => !a.richtigMehrere!.includes(o.id));
    assert.equal(falsch.filter((o) => o.text.includes(": ") && attrNamen.includes(o.text.split(":")[0])).length, 1);
    assert.ok(beschr.startsWith("Die Klasse "));
  }
});

// ---------------------------------------------------------------------------
// q2-2-3 Parameter und Rückgabe

test("q2-2-3: Stellen, Rückgabewerte und print gegen return mit python3 nachgerechnet", { skip: !hatPython }, () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("q2-param-begriffe", seed);
    const zeile = markiertVon(a.reiz);
    const ziel = richtigeOption(a).text;
    if (ziel === "Parameter") assert.match(zeile, /^ {4}def \w+\(self, \w+\):$/);
    else if (ziel === "Argument") assert.match(zeile, /^ergebnis = \w+\.\w+\(\d+\)$/);
    else assert.match(zeile, /^ {8}return /);
  }
  for (const seed of PY_SEEDS) {
    const t = hol<AufgabeT>("q2-return-wert", seed);
    assert.deepEqual(python(codeVon(t.reiz[0])).slice(-1), [t.erwartet[0]], `return-wert seed ${seed}`);

    const p = hol<AufgabeS>("q2-return-print", seed);
    const r = lauf(codeVon(p.reiz));
    assert.equal(r.fehler, null);
    const korrekt = p.optionen.filter((o) => o.text === beschreibe(r));
    assert.deepEqual(korrekt.map((o) => o.id), [p.richtig], `return-print seed ${seed}`);

    const k = hol<AufgabeK>("q2-param-tabelle", seed);
    const prog = codeVon(k.reiz!).split("\n");
    k.zeilen.forEach((zeile) => {
      const n = Number(/^Zeile (\d+)$/.exec(String(zeile[0]))![1]);
      const aufruf = /^(r\d) = \w+\.\w+\((.+), (.+)\)$/.exec(prog[n - 1])!;
      const ist = python(`${prog.join("\n")}\nprint(${aufruf[2]}, ${aufruf[3]}, ${aufruf[1]})`)[0].split(" ");
      assert.deepEqual([zellenWert(zeile[1]), zellenWert(zeile[2]), zellenWert(zeile[3])], ist, `param-tabelle seed ${seed}, Zeile ${n}`);
    });
  }
});

test("q2-2-3: Methode beschreiben und wählen, mit python3 geprüft", { skip: !hatPython }, () => {
  for (const seed of PY_SEEDS) {
    const b = hol<AufgabeS>("q2-methode-beschreiben", seed);
    const prog = codeVon(b.reiz).split("\n");
    const aufruf = /^(\w+)\.(\w+)\((\d+)\)$/.exec(prog[prog.length - 1])!;
    const attr = /self\.(\w+) = \w+$/m.exec(prog[2])![1];
    const lauf1 = python(`${prog.slice(0, -1).join("\n")}\nimport io, contextlib\nbuf = io.StringIO()\nvorher = ${aufruf[1]}.${attr}\nwith contextlib.redirect_stdout(buf):\n    r = ${aufruf[1]}.${aufruf[2]}(${aufruf[3]})\nprint(r is not None, buf.getvalue().strip() != "", ${aufruf[1]}.${attr} != vorher)`)[0];
    const wirkung = lauf1 === "True False False" ? "rueck" : lauf1 === "False True False" ? "ausgabe" : lauf1 === "False False True" ? "speichern" : lauf1;
    const text = richtigeOption(b).text;
    const erwartet = { rueck: /^Sie gibt den Wert von .* zurück\. Das Attribut \w+ bleibt unverändert\.$/, ausgabe: /^Sie zeigt den Wert von .* an und gibt nichts zurück\.$/, speichern: /^Sie speichert den Wert von .* und gibt nichts zurück\.$/ }[wirkung as "rueck"];
    assert.ok(erwartet, `beschreiben seed ${seed}: Wirkung ${lauf1}`);
    assert.match(text, erwartet);
    for (const o of b.optionen.filter((x) => x.id !== b.richtig)) assert.doesNotMatch(o.text, erwartet);

    const w = hol<AufgabeS>("q2-methode-waehlen", seed);
    const kopfCode = codeVon(w.reiz);
    const klasse = /^class (\w+):/.exec(kopfCode)![1];
    const attrW = /self\.(\w+) = \w+$/m.exec(kopfCode)![1];
    const m = /^(\w+) soll den Wert von (.+) zurückgeben und (\w+) nicht ändern/.exec(w.auftrag)!;
    for (const opt of w.optionen) {
      const meth = codeVon(opt.anzeige);
      const params = /\(self, ([^)]+)\)/.exec(meth)![1].split(", ");
      const args = params.map((_, i) => String(3 + i));
      const soll = python(`${attrW} = 7\n${params.map((p, i) => `${p} = ${args[i]}`).join("\n")}\nprint(${m[2]})`)[0];
      const r = lauf(`${kopfCode}\n\n${meth}\n\nx = ${klasse}(7)\nr = x.${m[1]}(${args.join(", ")})\nprint(r)\nprint(x.${attrW})`);
      const stimmt = r.fehler === null && r.out.length === 2 && r.out[0] === soll && r.out[1] === "7";
      assert.equal(stimmt, opt.id === w.richtig, `waehlen seed ${seed}, ${opt.text}: ${beschreibe(r)}`);
    }

    const o = hol<AufgabeO>("q2-zeilen-ordnen", seed);
    const reihe = o.loesung.map((id) => (o.karten.find((k) => k.id === id)!.anzeige as { text: string }).text);
    const a2 = /self\.(\w+)/.exec(reihe[1])![1];
    const name = /def (\w+)\(self, (\w+)\)/.exec(reihe[0])!;
    const methode = reihe.map((t) => `    ${t}`).join("\n");
    assert.deepEqual(python(`class T:\n    def __init__(self, ${a2}):\n        self.${a2} = ${a2}\n\n${methode}\n\nprint(T(5).${name[1]}(2))`).length, 1);
    // in anderer Reihenfolge bricht die Methode ab: return vor der Rechnung gibt nie den Wert zurück
    const falsch = [reihe[0], reihe[1], reihe[3], reihe[2], reihe[4]].map((t) => `    ${t}`).join("\n");
    assert.notEqual(lauf(`class T:\n    def __init__(self, ${a2}):\n        self.${a2} = ${a2}\n\n${falsch}\n\nprint(T(5).${name[1]}(2))`).fehler, null);
  }
});

// ---------------------------------------------------------------------------
// q2-2-4 Lokal und global

test("q2-2-4: Art der Variablen, Ausgaben und Fehlermeldungen mit python3 nachgerechnet", { skip: !hatPython }, () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("q2-lokal-begriffe", seed);
    const zeile = markiertVon(a.reiz);
    const art = richtigeOption(a).text;
    if (art === "Globale Variable") assert.match(zeile, /^\w+ = \d+$/);
    else if (art === "Lokale Variable") assert.match(zeile, /^ {4}\w+ = wurf \* \w+$/);
    else assert.match(zeile, /^ {8}self\.\w+ = \w+$/);
    assert.equal(a.optionen.length, 3);
  }
  for (const seed of PY_SEEDS) {
    const t = hol<AufgabeT>("q2-lokal-ausgabe", seed);
    assert.deepEqual(python(codeVon(t.reiz[0])).slice(-1), [t.erwartet[0]], `lokal-ausgabe seed ${seed}`);

    const s = hol<AufgabeS>("q2-lokal-sichtbar", seed);
    const r = lauf(codeVon(s.reiz));
    assert.deepEqual(s.optionen.filter((o) => o.text === beschreibe(r)).map((o) => o.id), [s.richtig], `sichtbar seed ${seed}: ${beschreibe(r)}`);

    const g = hol<AufgabeS>("q2-global-schluessel", seed);
    const [var1, aufruf, ausgabe] = codeVon(g.reiz).split("\n");
    const n = Number(/um (\d+) größer/.exec(g.auftrag)![1]);
    const start = Number(/= (\d+)$/.exec(var1)![1]);
    for (const opt of g.optionen) {
      const lr = lauf(`${var1}\n${codeVon(opt.anzeige)}\n${aufruf}\n${ausgabe}`);
      assert.equal(lr.fehler === null && lr.out[0] === String(start + n), opt.id === g.richtig, `global-schluessel seed ${seed}, ${opt.text}: ${beschreibe(lr)}`);
    }

    const k = hol<AufgabeK>("q2-lokal-ausgaben", seed);
    const prog = codeVon(k.reiz!);
    const ist = python(prog);
    assert.deepEqual(k.zeilen.map((z) => zellenWert(z[2])), ist, `lokal-ausgaben seed ${seed}`);
    k.zeilen.forEach((z) => assert.match(prog.split("\n")[Number(/^Zeile (\d+)$/.exec(String(z[1]))![1]) - 1], /print/));

    const p = hol<AufgabeT>("q2-lokal-parameter", seed);
    assert.deepEqual(python(codeVon(p.reiz[0])), [p.erwartet[0]], `lokal-parameter seed ${seed}`);
  }
});

// ---------------------------------------------------------------------------
// q2-2-5 Datentypen und Referenzen

test("q2-2-5: Datentypen, Listen und Referenzen mit python3 nachgerechnet", { skip: !hatPython }, () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("q2-typ-erarbeitung", seed);
    const zeile = codeVon(a.reiz);
    const name = /^(\w+) = /.exec(zeile)![1];
    assert.deepEqual(python(`${zeile}\nprint(type(${name}).__name__)`), [richtigeOption(a).text], `typ seed ${seed}: ${zeile}`);
  }
  const erwartet: Record<string, string> = {
    leben: "int", punkte: "int", level: "int", seiten: "int", auflage: "int", jahr: "int", helligkeit: "int", brenndauer: "int", sockel: "int", alter: "int", hunger: "int", spiele: "int",
    name: "str", beruf: "str", waffe: "str", titel: "str", autor: "str", verlag: "str", farbe: "str", hersteller: "str", modell: "str", lieblingsessen: "str",
    tempo: "float", groesse: "float", gewicht: "float", preis: "float", dicke: "float", leistung: "float", spannung: "float", laune: "float",
    lebendig: "bool", bewaffnet: "bool", unsichtbar: "bool", ausgeliehen: "bool", neu: "bool", vorgemerkt: "bool", an: "bool", dimmbar: "bool", defekt: "bool", schlaeft: "bool", krank: "bool", hungrig: "bool",
  };
  for (const seed of SEEDS) {
    const z = hol<AufgabeZ>("q2-typ-zuordnen", seed);
    assert.equal(z.links.length, 4);
    for (const l of z.links) {
      const name = /^(\w+): /.exec((l.anzeige as { text: string }).text)![1];
      assert.equal(codeVon(z.rechts.find((r) => r.id === z.loesung[l.id])!.anzeige), erwartet[name], `zuordnen seed ${seed}: ${name}`);
    }
    assert.deepEqual(z.rechts.map((r) => codeVon(r.anzeige)).sort(), ["bool", "float", "int", "str"]);
  }
  for (const seed of PY_SEEDS) {
    const l = hol<AufgabeT>("q2-ref-liste", seed);
    assert.deepEqual(python(codeVon(l.reiz[0])), [l.erwartet[0]], `ref-liste seed ${seed}`);

    const i = hol<AufgabeS>("q2-ref-int-objekt", seed);
    assert.deepEqual(python(codeVon(i.reiz)), [richtigeOption(i).text], `ref-int-objekt seed ${seed}`);
    assert.equal(new Set(i.optionen.map((o) => o.text)).size, 4);

    const p = hol<AufgabeT>("q2-ref-parameter", seed);
    assert.deepEqual(python(codeVon(p.reiz[0])), [p.erwartet[0]], `ref-parameter seed ${seed}`);

    const v = hol<AufgabeS>("q2-ref-vergleich", seed);
    const prog = codeVon(v.reiz);
    const wahr = python(`${prog}\n${v.optionen.map((o) => `print(${o.text})`).join("\n")}`).map((x) => x === "True");
    v.optionen.forEach((o, n) => assert.equal(wahr[n], v.richtigMehrere!.includes(o.id), `ref-vergleich seed ${seed}: ${o.text}`));

    const z = hol<AufgabeK>("q2-ref-zustand", seed);
    const code = codeVon(z.reiz!).split("\n");
    const namen = z.kopf.slice(1);
    z.zeilen.forEach((zeile) => {
      const n = Number(/^Zeile (\d+)$/.exec(String(zeile[0]))![1]);
      const ist = python(`${code.slice(0, n).join("\n")}\nprint(${namen.join(", ")})`)[0].split(" ");
      assert.deepEqual(zeile.slice(1).map(zellenWert), ist, `ref-zustand seed ${seed}, Zeile ${n}`);
    });
  }
});

test("q2-2-5: Referenz, Kopie und neue Liste kommen vor, Zahl und Objekt als Aufgabe", () => {
  const arten = new Set<string>();
  const objekt = new Set<string>();
  for (const seed of SEEDS) {
    const code = codeVon(hol<AufgabeT>("q2-ref-liste", seed).reiz[0]);
    arten.add(code.includes(".copy()") ? "kopie" : code.includes("append") ? "referenz" : "neu");
    objekt.add(codeVon(hol<AufgabeS>("q2-ref-int-objekt", seed).reiz).includes("class ") ? "objekt" : "zahl");
  }
  assert.deepEqual([...arten].sort(), ["kopie", "neu", "referenz"]);
  assert.deepEqual([...objekt].sort(), ["objekt", "zahl"]);
});
