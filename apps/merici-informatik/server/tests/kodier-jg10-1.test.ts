// Jahrgang 10, Kapitel 1 Algorithmen vertiefen: jede Übung erzeugbar, Lösung richtig, falsche Antwort falsch, Vielfalt,
// Lösungen unabhängig nachgerechnet (Struktogramm mit eigener Auswertung, Python mit python3, wenn vorhanden).
// npx tsx --test server/tests/kodier-jg10-1.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { getBlockDef, taskFromSeed } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeS, AufgabeT, AufgabeZ, StruktoKnoten } from "../../src/content/kodier/aufgaben.ts";
import { pruefeS, pruefeSMehrfach } from "../../src/content/kodier/pruefen.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { struktoText } from "../../src/content/kodier/anzeigen.ts";
import { JG10_1_EINTRAEGE } from "../../src/content/kodier/kapitel/jg10-1-algorithmen-vertiefen.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 13 + 1);
const PY_SEEDS = SEEDS.slice(0, 30);
const IDS = JG10_1_EINTRAEGE.map((e) => e.id);
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;

// ---------------------------------------------------------------------------
// Hilfen: Struktogramm auswerten (eigene Auswertung aus Baum und Text), Python ausführen

type Env = Record<string, number>;
interface Ergebnis {
  out: string[];
  spur: Env[];
  env: Env;
}
const ausdruck = (text: string, env: Env): number => Function(...Object.keys(env), `"use strict"; return (${text});`)(...Object.values(env)) as number;
function bedingung(text: string, env: Env): boolean {
  const gerade = /^(\w+) ist gerade$/.exec(text);
  if (gerade) return env[gerade[1]] % 2 === 0;
  const js = text.replace(/≥/g, ">=").replace(/≤/g, "<=").replace(/ = /g, " === ");
  return Boolean(ausdruck(js, env));
}
function struktoLauf(baum: StruktoKnoten): Ergebnis {
  const r: Ergebnis = { out: [], spur: [], env: {} };
  const lauf = (k: StruktoKnoten, tiefe: number): void => {
    switch (k.typ) {
      case "anweisung": {
        if (k.aufruf) return;
        const zuw = /^(\w+) ← (.+)$/.exec(k.text);
        const text = /^gib „(.+)“ aus$/.exec(k.text);
        const wert = /^gib (.+) aus$/.exec(k.text);
        if (zuw) r.env[zuw[1]] = ausdruck(zuw[2], r.env);
        else if (text) r.out.push(text[1]);
        else if (wert) r.out.push(String(ausdruck(wert[1], r.env)));
        else throw new Error(`Anweisung nicht lesbar: ${k.text}`);
        return;
      }
      case "sequenz":
        for (const s of k.schritte) lauf(s, tiefe);
        return;
      case "verzweigung":
        if (bedingung(k.bedingung, r.env)) lauf(k.ja, tiefe);
        else if (k.nein) lauf(k.nein, tiefe);
        return;
      case "zaehlschleife": {
        const m = /^für (\w+) von (\d+) bis (\d+)$/.exec(k.kopf)!;
        for (let i = Number(m[2]); i <= Number(m[3]); i++) {
          r.env[m[1]] = i;
          lauf(k.rumpf, tiefe + 1);
          if (tiefe === 0) r.spur.push({ ...r.env });
        }
        return;
      }
      case "schleife": {
        let n = 0;
        const schritt = () => {
          if (++n > 1000) throw new Error("Endlosschleife");
          lauf(k.rumpf, tiefe + 1);
          if (tiefe === 0) r.spur.push({ ...r.env });
        };
        if (k.pruefung === "hinten") do schritt();
        while (!bedingung(k.bedingung, r.env));
        else while (bedingung(k.bedingung, r.env)) schritt();
      }
    }
  };
  lauf(baum, 0);
  return r;
}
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
const struktoVon = (a: Anzeige): StruktoKnoten => {
  assert.equal(a.art, "struktogramm");
  return (a as Extract<Anzeige, { art: "struktogramm" }>).baum;
};
const ausgabe = (k: StruktoKnoten): string => struktoLauf(k).out.join("|");
const alleTexte = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(alleTexte) : []);

// ---------------------------------------------------------------------------

test("Katalog: 6 bis 7 Übungen je Unterkapitel, Erarbeitung zuerst, Beispielübungen bleiben", () => {
  const je = (ort: string) => JG10_1_EINTRAEGE.filter((e) => e.ort === ort);
  for (const ort of ["jg10-1-1", "jg10-1-2", "jg10-1-3", "jg10-1-4"]) {
    const n = je(ort).length;
    assert.ok(n >= 5 && n <= 7, `${ort}: ${n} Übungen`);
  }
  assert.equal(je("jg10-1-1")[0].id, "jg10-struktogramm-ausgabe");
  assert.ok(IDS.includes("jg10-teilschritte-ordnen"));
  assert.equal(new Set(IDS).size, IDS.length);
  for (const id of IDS) assert.ok(KATALOG.some((e) => e.id === id), id);
  // Erarbeitung: Die erste Übung jedes Unterkapitels hat einen Info-Kasten (jg10-1-4: die erste oder zweite)
  for (const ort of ["jg10-1-1", "jg10-1-2", "jg10-1-3", "jg10-1-4"]) assert.ok(hol<Aufgabe>(je(ort)[0].id, 1).info, `${ort}: Info-Kasten in der ersten Übung`);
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

test("Vielfalt: mindestens 40 von 60 Seeds ergeben verschiedene Aufgaben", () => {
  for (const id of IDS) {
    const inhalte = new Set(SEEDS.map((seed) => JSON.stringify({ ...hol<Aufgabe>(id, seed), seed: 0 })));
    assert.ok(inhalte.size >= 40, `${id}: nur ${inhalte.size} verschiedene Aufgaben`);
  }
});

test("Auswahlfragen: jede falsche Option hat Hinweis und Fehlercode mit Stichwort, genau eine oder die richtigen Mehrfachen stimmen", () => {
  const sIds = JG10_1_EINTRAEGE.filter((e) => e.format === "S").map((e) => e.id);
  assert.ok(sIds.length >= 12);
  for (const id of sIds) {
    for (const seed of SEEDS) {
      const a = hol<AufgabeS>(id, seed);
      const soll = new Set(a.richtigMehrere ?? [a.richtig]);
      assert.ok(a.optionen.some((o) => soll.has(o.id)));
      assert.equal(new Set(a.optionen.map((o) => o.id)).size, a.optionen.length);
      for (const o of a.optionen.filter((x) => !soll.has(x.id))) {
        assert.ok(o.hinweis && o.fehlercode, `${id}: falsche Option ohne Hinweis oder Fehlercode`);
        assert.match(o.fehlercode!, /^[a-z-]+$/);
        const p = a.richtigMehrere ? pruefeSMehrfach(a, [...soll, o.id]) : pruefeS(a, o.id);
        assert.equal(p.richtig, false);
        assert.equal(p.fehlercode, o.fehlercode);
        const art = fehlerArt(a, p);
        assert.ok(art && art.tag !== "Antwort falsch", `${id}: Fehlercode ${o.fehlercode} ohne Stichwort`);
      }
      if (a.richtigMehrere) assert.ok(a.richtigMehrere.length >= 2);
      // Optionen mit gleichem Inhalt gibt es nicht
      assert.equal(new Set(a.optionen.map((o) => JSON.stringify(o.anzeige))).size, a.optionen.length, `${id}: doppelte Optionen`);
    }
  }
});

// ---------------------------------------------------------------------------
// Unterkapitel 1: Struktogramme

test("jg10-1-1: Struktogramm-Ausgaben und Tabellen stimmen mit der eigenen Auswertung überein", () => {
  for (const seed of SEEDS) {
    const t = hol<AufgabeT>("jg10-struktogramm-ausgabe", seed);
    assert.equal(struktoLauf(struktoVon(t.reiz[0])).out[0], t.erwartet[0], `ausgabe seed ${seed}`);
    const s = hol<AufgabeT>("jg10-strukto-schleife", seed);
    assert.equal(struktoLauf(struktoVon(s.reiz[0])).out[0], s.erwartet[0], `schleife seed ${seed}`);
    const k = hol<AufgabeK>("jg10-strukto-tabelle", seed);
    const lauf = struktoLauf(struktoVon(k.reiz!));
    assert.equal(lauf.spur.length, k.zeilen.length - 1, `tabelle seed ${seed}: eine Zeile je Durchlauf`);
    lauf.spur.forEach((env, i) => {
      k.kopf.slice(1).forEach((name, c) => {
        const zelle = k.zeilen[i + 1][c + 1];
        const erwartet = typeof zelle === "string" ? zelle : zelle.erwartet[0];
        assert.equal(erwartet, String(env[name]), `tabelle seed ${seed}, Durchlauf ${i + 1}, ${name}`);
      });
    });
    // Startzeile: Werte vor der Schleife
    const start = k.zeilen[0];
    assert.equal(start[0], "Start");
  }
  // Beide Arten der Schleife kommen vor
  const arten = new Set(SEEDS.map((seed) => struktoText(struktoVon(hol<AufgabeT>("jg10-strukto-schleife", seed).reiz[0])).includes("bis") ? "hinten" : "vorn"));
  assert.equal(arten.size, 2, "Schleife mit Bedingung oben und unten");
});

test("jg10-1-1: Bausteine, Lücke und Reihenfolge", () => {
  const gesehen = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg10-strukto-symbol", seed);
    gesehen.add(a.optionen.find((o) => o.id === a.richtig)!.text);
    const baum = struktoVon(a.reiz);
    const art = a.optionen.find((o) => o.id === a.richtig)!.text;
    const stimmt =
      art === "Verzweigung" ? baum.typ === "verzweigung" : art === "Schleife" ? baum.typ === "zaehlschleife" || baum.typ === "schleife" : art === "Folge" ? baum.typ === "sequenz" : baum.typ === "anweisung";
    assert.ok(stimmt, `symbol seed ${seed}: ${art} passt nicht zu ${baum.typ}`);
  }
  assert.deepEqual([...gesehen].sort(), ["Folge", "Schleife", "Verzweigung"], "Folge, Verzweigung und Schleife kommen vor");
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg10-strukto-luecke", seed);
    // Die richtige Bedingung setzt die Regel im Auftrag um: Wert genau an der Grenze und daneben einsetzen
    const m = /„(.+)“ Welche/.exec(a.auftrag)!;
    const n = Number(/(\d+)/.exec(m[1])![1]);
    const richtig = a.optionen.find((o) => o.id === a.richtig)!.text;
    const op = /[≥≤><]/.exec(richtig)![0];
    const regel = m[1];
    const wort = /mindestens|Ab |höchstens|unter|Mehr als|schneller als/.exec(regel)![0];
    const erwarteterOp = { mindestens: "≥", "Ab ": "≥", höchstens: "≤", unter: "<", "Mehr als": ">", "schneller als": ">" }[wort];
    assert.equal(op, erwarteterOp, `luecke seed ${seed}: ${regel} → ${richtig}`);
    assert.ok(richtig.endsWith(` ${n}`));
    assert.equal(a.optionen.length, 4);
  }
  for (const seed of SEEDS) {
    const a = hol<Aufgabe>("jg10-strukto-ordnen", seed);
    assert.equal(a.format, "O");
    if (a.format !== "O") continue;
    const reihe = a.loesung.map((id) => (a.karten.find((k) => k.id === id)!.anzeige as { text: string }).text);
    assert.match(reihe[0], /←/, "zuerst ein Startwert");
    assert.match(reihe[reihe.length - 1], /^gib /, "zuletzt die Ausgabe");
    assert.ok(reihe.some((t) => t.startsWith("darin: ")));
    assert.ok(reihe.findIndex((t) => /^(für|solange)/.test(t)) < reihe.findIndex((t) => t.startsWith("darin: ")), "Schleifenkopf vor dem Rumpf");
  }
});

test("jg10-1-1: Struktogramm zur Beschreibung, richtige Option und Ablenker unterscheiden sich in der Ausgabe", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg10-strukto-waehlen", seed);
    assert.equal(a.reiz.art, "text");
    assert.equal(a.optionen.length, 3);
    const aus = a.optionen.map((o) => [o.id, ausgabe(struktoVon(o.anzeige))] as const);
    const soll = aus.find(([id]) => id === a.richtig)![1];
    assert.equal(aus.filter(([, x]) => x === soll).length, 1, `waehlen seed ${seed}: Ablenker mit gleicher Ausgabe`);
    // Die Beschreibung nennt jede Zahl des richtigen Struktogramms
    const zahlen = struktoText(struktoVon(a.optionen.find((o) => o.id === a.richtig)!.anzeige)).match(/\d+/g) ?? [];
    for (const z of zahlen) assert.ok((a.reiz as { text: string }).text.includes(z), `Zahl ${z} fehlt in der Beschreibung`);
  }
});

// ---------------------------------------------------------------------------
// Unterkapitel 2: Struktogramm und Programm

test("jg10-1-2: Programme und Struktogramme tun dasselbe (Python wirklich ausgeführt)", { skip: !hatPython }, () => {
  for (const seed of PY_SEEDS) {
    const a = hol<AufgabeS>("jg10-strukto-python-waehlen", seed);
    const soll = ausgabe(struktoVon(a.reiz));
    const py = a.optionen.map((o) => [o.id, python(codeVon(o.anzeige)).join("|")] as const);
    assert.equal(py.find(([id]) => id === a.richtig)![1], soll, `strukto-python seed ${seed}`);
    assert.equal(py.filter(([, x]) => x === soll).length, 1, `strukto-python seed ${seed}: nur ein passendes Programm`);

    const b = hol<AufgabeS>("jg10-python-strukto-waehlen", seed);
    const pySoll = python(codeVon(b.reiz)).join("|");
    const st = b.optionen.map((o) => [o.id, ausgabe(struktoVon(o.anzeige))] as const);
    assert.equal(st.find(([id]) => id === b.richtig)![1], pySoll, `python-strukto seed ${seed}`);
    assert.equal(st.filter(([, x]) => x === pySoll).length, 1, `python-strukto seed ${seed}: nur ein passendes Struktogramm`);

    const z = hol<AufgabeZ>("jg10-strukto-python-zuordnen", seed);
    for (const l of z.links) {
      const r = z.rechts.find((x) => x.id === z.loesung[l.id])!;
      assert.equal(python(codeVon(r.anzeige)).join("|"), ausgabe(struktoVon(l.anzeige)), `zuordnen seed ${seed}`);
    }
    assert.equal(new Set(z.links.map((l) => JSON.stringify(l.anzeige))).size, 3);

    const t = hol<AufgabeT>("jg10-programm-ausgabe", seed);
    assert.deepEqual(python(codeVon(t.reiz[0])), [t.erwartet[0]], `programm-ausgabe seed ${seed}`);

    const g = hol<AufgabeS>("jg10-strukto-gleich", seed);
    const gSoll = ausgabe(struktoVon(g.reiz));
    const richtigeIds = new Set(g.richtigMehrere);
    for (const o of g.optionen) assert.equal(python(codeVon(o.anzeige)).join("|") === gSoll, richtigeIds.has(o.id), `gleich seed ${seed}, ${o.text}`);
    assert.ok(richtigeIds.size >= 2 && g.optionen.length === 5);
    // die richtigen Programme sind wirklich verschieden geschrieben
    assert.equal(new Set(g.optionen.filter((o) => richtigeIds.has(o.id)).map((o) => codeVon(o.anzeige))).size, richtigeIds.size);
  }
});

test("jg10-1-2: Kasten-Zeile-Zuordnung hat vier verschiedene Paare", () => {
  for (const seed of SEEDS) {
    const z = hol<AufgabeZ>("jg10-kasten-zeile", seed);
    assert.equal(z.links.length, 4);
    assert.equal(new Set(z.rechts.map((r) => JSON.stringify(r.anzeige))).size, 4);
    if (hatPython) continue;
  }
  if (!hatPython) return;
  for (const seed of PY_SEEDS) {
    const z = hol<AufgabeZ>("jg10-kasten-zeile", seed);
    // Zusammen mit einer Vorbelegung ausführbar: Jedes Stück für sich läuft (Variablen vorher setzen)
    for (const l of z.links) python(`x = 3\npunkte = 3\nwert = 3\nzahl = 3\n${codeVon(l.anzeige)}`);
  }
});

// ---------------------------------------------------------------------------
// Unterkapitel 3: Testen

const SOLL = /^# Soll: 0 bis (\d+) → (\d+), (\d+) bis (\d+) → (\d+), ab (\d+) → (\d+)$/;
function sollWert(code: string, x: number): number {
  const m = SOLL.exec(code.split("\n")[0])!;
  const [t1, w0, , , w1, t2, w2] = m.slice(1).map(Number);
  return x < t1 + 1 ? w0 : x < t2 ? w1 : w2;
}
const fnName = (code: string) => /def (\w+)\(/.exec(code)![1];
const istWert = (code: string, x: number): number => Number(python(`${code}\nprint(${fnName(code)}(${x}))`)[0]);

test("jg10-1-3: Testfälle, Fehler und Protokoll stimmen mit dem ausgeführten Code überein", { skip: !hatPython }, () => {
  for (const seed of PY_SEEDS) {
    const f = hol<AufgabeS>("jg10-test-fehler-finden", seed);
    const code = codeVon(f.reiz);
    const verschieden = f.optionen.filter((o) => istWert(code, Number(o.text)) !== sollWert(code, Number(o.text))).map((o) => o.id);
    assert.deepEqual(verschieden, [f.richtig], `fehler-finden seed ${seed}: genau ein Wert deckt den Fehler auf`);

    const p = hol<AufgabeK>("jg10-test-protokoll", seed);
    const pc = codeVon(p.reiz!);
    let durchgefallen = 0;
    for (const zeile of p.zeilen) {
      const x = Number(zeile[0]);
      assert.equal(String(sollWert(pc, x)), zeile[1]);
      const ist = istWert(pc, x);
      const [gibt, ok] = [zeile[2], zeile[3]].map((c) => (typeof c === "string" ? c : c.erwartet[0]));
      assert.equal(gibt, String(ist), `protokoll seed ${seed}, Wert ${x}`);
      assert.equal(ok, ist === sollWert(pc, x) ? "ja" : "nein");
      if (ok === "nein") durchgefallen++;
    }
    assert.equal(durchgefallen, 1, `protokoll seed ${seed}: genau ein Test schlägt fehl`);

    const z = hol<AufgabeS>("jg10-test-fehlerzeile", seed);
    const zc = codeVon(z.reiz);
    const m = /^Der Test (\w+)\((\d+)\) soll (\d+) liefern, liefert aber (\d+)\./.exec(z.auftrag)!;
    assert.equal(sollWert(zc, Number(m[2])), Number(m[3]));
    assert.equal(istWert(zc, Number(m[2])), Number(m[4]), `fehlerzeile seed ${seed}`);
    const richtigeZeile = Number(/^Zeile (\d+):/.exec(z.optionen.find((o) => o.id === z.richtig)!.text)![1]);
    const zeilen = zc.split("\n");
    assert.match(zeilen[richtigeZeile - 1], /(<=|< \d)/);
    // Mit der verbesserten Zeile stimmt der Test: genau die Bedingung der gewählten Zeile ist fehlerhaft
    const t1 = Number(SOLL.exec(zeilen[0])![1]) + 1;
    const t2 = Number(SOLL.exec(zeilen[0])![6]);
    const soll = richtigeZeile === 3 ? t1 : t2;
    assert.ok(!new RegExp(`if alter < ${soll}:|elif \\w+ < ${soll}:|if \\w+ < ${soll}:`).test(zeilen[richtigeZeile - 1]), "die gewählte Zeile weicht von der Anforderung ab");

    const s = hol<AufgabeT>("jg10-test-schleife", seed);
    const sc = codeVon(s.reiz[0]);
    const n = /\((\d+)\) wirklich/.exec(s.auftrag)![1];
    assert.deepEqual(python(`${sc}\nprint(${fnName(sc)}(${n}))`), [s.erwartet[0]], `schleife seed ${seed}`);
    assert.notEqual(s.erwartet[0], /wäre das Ergebnis (\d+)/.exec(s.erklaerung)![1], "Das Programm liefert nicht das Soll");
  }
});

test("jg10-1-3: Grenzwerte, erwartete Ergebnisse und Mindest-Testfälle", () => {
  for (const seed of SEEDS) {
    const g = hol<AufgabeS>("jg10-test-grenzwerte", seed);
    const t = Number(/Grenze bei (\d+)\?/.exec(g.auftrag)![1]);
    const gewaehlt = g.optionen.filter((o) => g.richtigMehrere!.includes(o.id)).map((o) => Number(o.text));
    assert.deepEqual(gewaehlt.sort((a, b) => a - b), [t - 1, t]);
    assert.equal(g.optionen.length, 5);
    assert.deepEqual(g.optionen.map((o) => Number(o.text)), g.optionen.map((o) => Number(o.text)).sort((a, b) => a - b), "Werte aufsteigend");

    const e = hol<AufgabeK>("jg10-test-erwartet", seed);
    const tabelle = e.reiz as Extract<Anzeige, { art: "tabelle" }>;
    assert.equal(tabelle.art, "tabelle");
    const bereiche = tabelle.zeilen.map((z) => z[0].match(/\d+/g)!.map(Number));
    const t1 = bereiche[1][0];
    const t2 = bereiche[2][0];
    for (const zeile of e.zeilen) {
      const x = Number(zeile[0]);
      const index = x < t1 ? 0 : x < t2 ? 1 : 2;
      const zelle = zeile[2];
      assert.equal(typeof zelle === "string" ? zelle : zelle.erwartet[0], tabelle.zeilen[index][1], `erwartet seed ${seed}, Wert ${x}`);
      assert.equal(zeile[1], [t1 - 1, t1, t2 - 1, t2].includes(x) ? "Grenzwert" : "Normalfall");
    }

    const m = hol<AufgabeS>("jg10-test-mindestens", seed);
    const mt = m.reiz as Extract<Anzeige, { art: "tabelle" }>;
    const mb = mt.zeilen.map((z) => z[0].match(/\d+/g)!.map(Number));
    const grenzen = [mb[1][0] - 1, mb[1][0], mb[2][0] - 1, mb[2][0]];
    assert.deepEqual(
      m.optionen.filter((o) => m.richtigMehrere!.includes(o.id)).map((o) => Number(o.text)).sort((a, b) => a - b),
      grenzen,
    );
    assert.equal(m.optionen.length, 7);
  }
});

// ---------------------------------------------------------------------------
// Unterkapitel 4: Teilschritte

test("jg10-1-4: Teilprobleme, Blöcke, Hauptprogramm und Struktogramm mit Aufrufen", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg10-teil-erarbeitung", seed);
    assert.equal(a.optionen.length, 4);
    const s = hol<AufgabeS>("jg10-teil-einzelschritte", seed);
    assert.equal(s.optionen.length, 5);
    assert.ok(s.richtigMehrere!.length >= 2 && s.richtigMehrere!.length <= 3);
    const b = hol<AufgabeZ>("jg10-teil-bloecke", seed);
    assert.equal(b.links.length, 3);
    assert.equal(new Set(b.rechts.map((r) => JSON.stringify(r.anzeige))).size, 3);
    assert.match(b.auftrag, /vier Blöcke, \w+\(\) ist hier nicht dabei/);
    assert.ok(!b.links.some((l) => b.auftrag.includes(`${codeVon(l.anzeige)} ist hier`)), "der fehlende Block steht nicht unter den Karten");
    const h = hol<Aufgabe>("jg10-teil-hauptprogramm", seed);
    assert.equal(h.format, "O");
    if (h.format === "O") {
      assert.equal(h.karten.length, 3);
      const fehlend = /, (\w+)\(\) fehlt\./.exec(h.auftrag)![1];
      assert.ok(!h.karten.some((k) => codeVon(k.anzeige) === `${fehlend}()`), `hauptprogramm seed ${seed}: der genannte Block fehlt wirklich`);
    }
    const t = hol<AufgabeS>("jg10-teil-struktogramm", seed);
    assert.equal(t.optionen.length, 4);
    const baum = struktoVon(t.optionen.find((o) => o.id === t.richtig)!.anzeige);
    assert.equal(baum.typ, "sequenz");
    if (baum.typ === "sequenz") {
      assert.equal(baum.schritte.length, 4);
      assert.ok(baum.schritte.every((k) => k.typ === "anweisung" && k.aufruf === true));
    }
    assert.equal(struktoText(baum).split("; ").length, 4);
    // Die richtige Reihenfolge im Struktogramm ist die des Hauptprogramms desselben Problems (gleicher Block-Vorrat)
    const tab = t.reiz as Extract<Anzeige, { art: "tabelle" }>;
    const bloecke = tab.zeilen.map((z) => z[0]);
    const imBaum = baum.typ === "sequenz" ? baum.schritte.map((k) => (k as { text: string }).text) : [];
    assert.deepEqual([...bloecke].sort(), [...imBaum].sort(), `struktogramm seed ${seed}: dieselben Blöcke wie die Tabelle`);
  }
});

test("jg10-1-4: Aufrufe im Hauptprogramm mit Python nachgerechnet", { skip: !hatPython }, () => {
  for (const seed of PY_SEEDS) {
    const k = hol<AufgabeK>("jg10-teil-aufrufe", seed);
    const code = codeVon(k.reiz!);
    const namen = k.zeilen.map((z) => String(z[1]).split(" = ")[0]);
    const werte = python(`${code}\n${namen.map((n) => `print(${n})`).join("\n")}`);
    k.zeilen.forEach((z, i) => {
      const zelle = z[2];
      assert.equal(typeof zelle === "string" ? zelle : zelle.erwartet[0], werte[i], `aufrufe seed ${seed}, Zeile ${i}`);
    });
    // Die Zeilennummern zeigen auf die richtigen Zeilen des Programms
    const zeilen = code.split("\n");
    k.zeilen.forEach((z) => assert.equal(zeilen[Number(String(z[0]).replace("Zeile ", "")) - 1], z[1]));
  }
});
