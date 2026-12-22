// Einführungsphase, Kapitel 2 Kryptologie, die neuen Übungen der Unterrichtsreihe: Nachbarn tauschen, Caesar-Programm,
// allgemein monoalphabetisch analysieren, Zwei Ziffern, Kasiski, Schlüsseltausch. Für viele Seeds wird die Lösung aus den
// Daten der Aufgabe unabhängig nachgerechnet und geprüft, dass genau eine Antwort (oder genau die markierten) passt.
// Die Caesar-Programme laufen zusätzlich in python3 (wenn vorhanden).
// npx tsx --test server/tests/kodier-codier-2-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { getBlockDef, taskFromSeed } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { eingabeZellen } from "../../src/content/kodier/pruefen.ts";
import { pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { COMMON_LOWERCASE_WORDS } from "../../../../packages/luecken/server/common-words.ts";
import { unmoeglich, WOERTER } from "../../src/content/kodier/kapitel/codier-2-kryptologie.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7 + 3);
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;

// --- unabhängige Rechnung ---
const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const wert = (c: string) => A.indexOf(c);
const schieb = (c: string, k: number) => A[(((wert(c) + k) % 26) + 26) % 26];
const tauschen = (t: string) => t.replace(/(.)(.)/g, "$2$1");
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);

type Tabelle = Extract<Anzeige, { art: "tabelle" }>;
type Text = Extract<Anzeige, { art: "text" }>;
type Code = Extract<Anzeige, { art: "code" }>;
const reizListe = (a: Aufgabe): Anzeige[] => {
  const r = (a as { reiz?: Anzeige | readonly Anzeige[] }).reiz;
  const z = (a as { zusatz?: readonly Anzeige[] }).zusatz ?? [];
  return [...(Array.isArray(r) ? r : r ? [r] : []), ...z] as Anzeige[];
};
const tabellen = (a: Aufgabe) => reizListe(a).filter((x): x is Tabelle => x.art === "tabelle");
const texte = (a: Aufgabe) => reizListe(a).filter((x): x is Text => x.art === "text").map((x) => x.text);
const nachPunkt = (t: string) => t.slice(t.indexOf(":") + 1).replace(/ /g, "");
const richtigeIds = (a: AufgabeS) => new Set(a.richtigMehrere ?? [a.richtig]);
const richtigeTexte = (a: AufgabeS) => a.optionen.filter((o) => richtigeIds(a).has(o.id)).map((o) => o.text);
const zelle = (a: AufgabeK, zeile: number, spalte: number) => eingabeZellen(a).find((x) => x.zeile === zeile && x.spalte === spalte)!.erwartet[0];

// --- python3 ---
const hatPython = spawnSync("python3", ["--version"]).status === 0;
const PY = `
import sys, json, io, contextlib
res = []
for code in json.load(sys.stdin):
    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(code, "main.py", "exec"), {})
        res.append({"out": out.getvalue().strip(), "err": None})
    except Exception as e:
        res.append({"out": out.getvalue().strip(), "err": type(e).__name__})
print(json.dumps(res))
`;
function python(programme: readonly string[]): { out: string; err: string | null }[] {
  const r = spawnSync("python3", ["-I", "-c", PY], { input: JSON.stringify(programme), encoding: "utf8", env: { ...process.env, NO_COLOR: "1" }, timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}
/** Zeile `nr` (ab 1) eines Programmtexts ersetzen, Einrückung bleibt */
const ersetze = (code: string, nr: number, neu: string) =>
  code
    .split("\n")
    .map((z, i) => (i === nr - 1 ? z.match(/^ */)![0] + neu : z))
    .join("\n");
const ohneKommentar = (code: string) => code.replace(/\s+#.*$/gm, "");

test("Neue Übungen stehen im Katalog am richtigen Ort, Unterkapitel codier-2-7 beginnt mit einer Erarbeitung", () => {
  const ort = (id: string) => KATALOG.find((e) => e.id === id)?.ort;
  for (const id of ["kr-trans-nachbarn-ver", "kr-trans-nachbarn-ent"]) assert.equal(ort(id), "codier-2-1");
  for (const id of ["kr-subst-programm-trace", "kr-subst-programm-luecke", "kr-subst-programm-fehler"]) assert.equal(ort(id), "codier-2-2");
  for (const id of ["kr-analyse-mono-e", "kr-analyse-muster", "kr-analyse-luecke", "kr-analyse-ergaenzen"]) assert.equal(ort(id), "codier-2-5");
  for (const id of ["kr-vig-ziffern-ver", "kr-vig-ziffern-ent", "kr-vig-kasiski", "kr-vig-kasiski-teiler"]) assert.equal(ort(id), "codier-2-6");
  const tausch = KATALOG.filter((e) => e.ort === "codier-2-7");
  assert.deepEqual(tausch.map((e) => e.id), ["kr-tausch-farben", "kr-tausch-sehen", "kr-tausch-art", "kr-tausch-otp", "kr-tausch-otp-wort", "kr-tausch-otp-raum"]);
  // Zwei Ziffern kommt vor Vigenère
  const vig = KATALOG.filter((e) => e.ort === "codier-2-6").map((e) => e.id);
  assert.ok(vig.indexOf("kr-vig-ziffern-ver") === 0 && vig.indexOf("kr-vig-ziffern-ent") < vig.indexOf("kr-vig-schluesselbuchstabe"));
  assert.ok(hol("kr-tausch-farben", 1).info && hol("kr-vig-ziffern-ver", 1).info);
});

test("Nachbarn tauschen und Zwei Ziffern werden nachgerechnet", () => {
  for (const seed of SEEDS) {
    const v = hol<AufgabeT>("kr-trans-nachbarn-ver", seed);
    const paare = (tabellen(v)[0].zeilen[1] as string[]).slice(1);
    const w = paare.join("");
    assert.ok(paare.every((p, i) => p.length === 2 || (i === paare.length - 1 && p.length === 1)));
    assert.equal(v.erwartet[0], tauschen(w), `seed ${seed}`);
    assert.notEqual(v.erwartet[0], w);

    const e = hol<AufgabeT>("kr-trans-nachbarn-ent", seed);
    const g = nachPunkt(texte(e)[0]);
    assert.equal(e.erwartet[0], tauschen(g), `seed ${seed}`);
    assert.equal(tauschen(e.erwartet[0]), g);

    const zv = hol<AufgabeT>("kr-vig-ziffern-ver", seed);
    const [klar, versch] = tabellen(zv)[0].zeilen.map((z) => (z as string[]).slice(1));
    const code = /Ziffernschlüssel (\d\d)/.exec(zv.auftrag)![1];
    assert.notEqual(code[0], code[1]);
    assert.ok(versch.every((d, i) => d === code[i % 2]));
    assert.equal(zv.erwartet[0], klar.map((c, i) => schieb(c, Number(versch[i]))).join(""), `seed ${seed}`);

    const ze = hol<AufgabeT>("kr-vig-ziffern-ent", seed);
    const gz = nachPunkt(texte(ze)[0]);
    const cz = nachPunkt(texte(ze)[1]);
    assert.equal(ze.erwartet[0], [...gz].map((c, i) => schieb(c, -Number(cz[i % 2]))).join(""), `seed ${seed}`);
  }
});

test("Caesar-Programm: Tracetabelle Zelle für Zelle, Programm in python3 gleich", { skip: !hatPython }, () => {
  const programme: string[] = [];
  const soll: string[] = [];
  for (const seed of SEEDS) {
    const a = hol<AufgabeK>("kr-subst-programm-trace", seed);
    const [, w, k] = /caesar\("([A-Z]+)", (\d+)\)/.exec(a.auftrag)!;
    let neu = "";
    let umlauf = false;
    a.zeilen.forEach((z, i) => {
      const c = z[0] as string;
      assert.equal(c, w[i]);
      const p = wert(c);
      neu += schieb(c, Number(k));
      if (p + Number(k) >= 26) umlauf = true;
      assert.equal(zelle(a, i, 1), String(p));
      assert.equal(zelle(a, i, 2), String(p + Number(k)));
      assert.equal(zelle(a, i, 3), String((p + Number(k)) % 26));
      assert.equal(zelle(a, i, 4), neu);
    });
    assert.ok(umlauf, `seed ${seed}: mindestens ein Buchstabe geht über Z hinaus`);
    programme.push(`${ohneKommentar((a.reiz as Code).text)}\nprint(caesar("${w}", ${k}))`);
    soll.push(neu);
  }
  python(programme).forEach((r, i) => assert.deepEqual(r, { out: soll[i], err: null }, programme[i]));
});

test("Caesar-Programm: In der Lücke passt genau eine Antwort (python3)", { skip: !hatPython }, () => {
  const faelle: { seed: number; richtig: boolean }[] = [];
  const programme: string[] = [];
  const soll: string[] = [];
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("kr-subst-programm-luecke", seed);
    const code = (a.reiz as Code).text;
    const [, w, k] = /caesar\("([A-Z]+)", (\d+)\)/.exec(a.auftrag)!;
    const ziel = [...w].map((c) => schieb(c, Number(k))).join("");
    assert.ok(a.auftrag.includes(`den Text ${ziel} liefern`));
    for (const o of a.optionen) {
      const eingesetzt = code.replace("___", o.text);
      programme.push(`${ohneKommentar(eingesetzt)}\nprint(caesar("${w}", ${k}))`);
      soll.push(ziel);
      faelle.push({ seed, richtig: o.id === a.richtig });
    }
    assert.equal(a.optionen.length, 4);
    for (const o of a.optionen) assert.ok(!o.hinweis || o.hinweis.length <= 160, `seed ${seed}: Hinweis zu lang: ${o.hinweis}`);
    for (const o of a.optionen) assert.ok(!/die Fehlermeldung|out of range|can only/.test(o.hinweis ?? ""), o.hinweis ?? "");
    const verhalten = a.optionen.filter((o) => o.id !== a.richtig).map((o) => /liefert dann (.+)\.$/.exec(o.hinweis!)![1]);
    for (const v of verhalten) assert.ok(verhalten.filter((x) => x === v).length <= 2, `seed ${seed}: ${verhalten}`);
  }
  const r = python(programme);
  r.forEach((x, i) => assert.equal(x.err === null && x.out === soll[i], faelle[i].richtig, `seed ${faelle[i].seed}:\n${programme[i]}\n${JSON.stringify(x)}`));
});

test("Caesar-Programm ohne % 26: genau ein Aufruf bricht ab, genau eine Änderung behebt den Fehler (python3)", { skip: !hatPython }, () => {
  const programme: string[] = [];
  const erwartung: { seed: number; ok: (r: { out: string; err: string | null }) => boolean; richtig: boolean }[] = [];
  let aufrufe = 0;
  let aenderungen = 0;
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("kr-subst-programm-fehler", seed);
    const code = ohneKommentar((a.reiz as Code).text);
    assert.ok(/ABC\[p \+ k\]/.test(code), "das Programm hat den Fehler");
    if (a.optionen[0].text.startsWith("caesar(")) {
      aufrufe++;
      for (const o of a.optionen) {
        programme.push(`${code}\nprint(${o.text})`);
        erwartung.push({ seed, ok: (r) => r.err === "IndexError", richtig: o.id === a.richtig });
      }
    } else {
      aenderungen++;
      const k = /caesar\("[A-Z]+", (\d+)\)/.exec(a.auftrag)![1];
      for (const o of a.optionen) {
        const [, nr, neu] = /^Zeile (\d+): (.+)$/.exec(o.text)!;
        programme.push(`${ersetze(code, Number(nr), neu)}\nprint(caesar("${A}", ${k}))`);
        const ziel = [...A].map((c) => schieb(c, Number(k))).join("");
        erwartung.push({ seed, ok: (r) => r.err === null && r.out === ziel, richtig: o.id === a.richtig });
      }
    }
  }
  assert.ok(aufrufe > 50 && aenderungen > 50, "beide Varianten kommen vor");
  python(programme).forEach((r, i) => assert.equal(erwartung[i].ok(r), erwartung[i].richtig, `seed ${erwartung[i].seed}:\n${programme[i]}\n${JSON.stringify(r)}`));
});

test("Allgemein monoalphabetisch: E, Muster, Lücke und Ergänzen haben genau eine passende Antwort", () => {
  const muster = (w: string) => [...w].map((c) => w.indexOf(c)).join(".");
  for (const seed of SEEDS) {
    // E: der häufigste Geheimbuchstabe, eindeutig
    const e = hol<AufgabeS>("kr-analyse-mono-e", seed);
    const t = tabellen(e)[0];
    const anzahl = new Map<string, number>();
    for (const [b, n] of [0, 2].flatMap((r) => (t.zeilen[r] as string[]).map((c, i) => [c, Number(t.zeilen[r + 1][i])] as const))) anzahl.set(b, n);
    const max = Math.max(...anzahl.values());
    assert.equal([...anzahl.values()].filter((n) => n === max).length, 1);
    assert.equal(anzahl.get(richtigeTexte(e)[0]), max, `seed ${seed}`);
    assert.ok(e.optionen.length >= 3);

    // Muster: genau eine Option hat das Muster des Geheimworts
    const m = hol<AufgabeS>("kr-analyse-muster", seed);
    const gw = (tabellen(m)[0].zeilen[0] as string[]).join("");
    assert.ok(new Set(gw).size < gw.length, "das Geheimwort hat eine Wiederholung");
    const passend = m.optionen.filter((o) => muster(o.text) === muster(gw));
    assert.equal(passend.length, 1, `seed ${seed}`);
    assert.equal(passend[0].id, m.richtig);
    assert.ok(m.optionen.every((o) => o.text.length === gw.length));
    const mitWdh = m.optionen.filter((o) => o.id !== m.richtig && new Set(o.text).size < o.text.length);
    assert.ok(mitWdh.length >= 2, `seed ${seed}: nur ${mitWdh.length} Ablenker mit Wiederholung`);

    // Lücke: Der richtige Buchstabe ist frei und ergibt das Wort; höchstens ein Ablenker ist schon vergeben
    const l = hol<AufgabeS>("kr-analyse-luecke", seed);
    const wortTab = tabellen(l)[0];
    const geheim = wortTab.kopf as string[];
    const klar = wortTab.zeilen[0] as string[];
    const gefunden = texte(l).find((x) => x.startsWith("Schon gefunden:"))!;
    const zuordnung = new Map(gefunden.slice(gefunden.indexOf(":") + 1).split(",").map((p) => p.trim().split(" → ") as [string, string]));
    const q = /Geheimbuchstabe ([A-Z])\?/.exec(l.auftrag)![1];
    geheim.forEach((g, i) => (g === q ? assert.equal(klar[i], "?") : assert.equal(zuordnung.get(g), klar[i])));
    const vergeben = new Set(zuordnung.values());
    const vergebeneAblenker = l.optionen.filter((o) => vergeben.has(o.text));
    assert.ok(vergebeneAblenker.length <= 1 && !vergebeneAblenker.some((o) => o.id === l.richtig), `seed ${seed}`);
    for (const o of l.optionen) if (o.id !== l.richtig && !vergeben.has(o.text)) assert.equal(o.fehlercode, "kr-luecke-kein-wort");
    assert.ok(!klar.includes(richtigeTexte(l)[0]), "der gesuchte Buchstabe steht nicht schon offen im Wort");
    assert.ok(!zuordnung.has(q));

    // Ergänzen: Die Antworten machen aus jedem Wort ein vollständiges, widerspruchsfreies Wort
    const k = hol<AufgabeK>("kr-analyse-ergaenzen", seed);
    const fehlt = new Map(k.zeilen.map((z, i) => [z[0] as string, zelle(k, i, 1)]));
    assert.equal(fehlt.size, 3);
    const abbild = new Map<string, string>();
    for (const [g, bisher] of tabellen(k)[0].zeilen as string[][]) {
      assert.equal(g.length, bisher.length);
      [...g].forEach((c, i) => {
        const klarC = bisher[i] === "?" ? fehlt.get(c) : bisher[i];
        assert.ok(klarC, `seed ${seed}: ${c} ohne Zuordnung`);
        if (bisher[i] === "?") assert.ok(fehlt.has(c));
        else assert.ok(!fehlt.has(c));
        assert.equal(abbild.get(c) ?? klarC, klarC, "gleicher Geheimbuchstabe, gleicher Klartextbuchstabe");
        abbild.set(c, klarC!);
      });
    }
    assert.equal(new Set(abbild.values()).size, abbild.size, "verschiedene Geheimbuchstaben, verschiedene Klartextbuchstaben");
    // jeder fehlende Buchstabe steht in einem Wort, in dem nur er fehlt
    const saetzeMitUmlaut = /FUER|UEBER|SCHLUESSEL|TUER|FAEHRT|MUESS|KOENN|WUERD|GROESS|STRASSE|HEISS/;
    for (const [, bisher] of tabellen(k)[0].zeilen as string[][]) assert.ok(!saetzeMitUmlaut.test(bisher.replace(/\?/g, "")), `seed ${seed}: Umschreibung in ${bisher}`);
    for (const g of fehlt.keys()) assert.ok((tabellen(k)[0].zeilen as string[][]).some(([w, b]) => w.length >= 3 && w.includes(g) && [...w].every((c, i) => c === g || b[i] !== "?")), `seed ${seed}: ${g}`);
  }
});

test("Wort mit Lücke: Freie Ablenker ergeben kein echtes Wort (harte Regel, Regression, große Wortliste)", () => {
  // Fälle aus der Nachprüfung: Diese echten Wörter entstanden früher mit freien Ablenkern
  const frueher = ["KALTE", "MORSEN", "SAHNE", "FAUCHT", "KASSEN", "HAKEN", "HASEN", "SACHE", "SCHULD", "STIRN", "TELLER", "RAMPE", "MAHLEN", "MORDEN", "FLOSS"];
  const umschreiben = (w: string) => w.toUpperCase().replace(/Ä/g, "AE").replace(/Ö/g, "OE").replace(/Ü/g, "UE").replace(/ß/g, "SS");
  const gross = new Set<string>([...frueher, ...WOERTER, ...[...COMMON_LOWERCASE_WORDS].map(umschreiben)]);
  // Die Regel hält echte Wörter nie für unmöglich, auch keine Zusammensetzungen (Wortliste enthält auch Code-Bezeichner, daher eine Auswahl)
  const echte = [...frueher, "OBJEKT", "MASSSTAB", "LICHTJAHR", "RHOMBUS", "EISSCHNELLLAUF", "FERIENJOB", "KONJUGIEREN", "SCHRANK", "PFLAUME", "PSYCHE", "QUELLE", "ZWERG", "GNOM", "TYP", "BOXER", "TAXI"];
  for (const w of echte) for (const b of new Set(w)) assert.ok(!unmoeglich(w, b), `Regel hält ${w} (mit ${b}) für unmöglich`);
  let freie = 0;
  for (let seed = 1; seed <= 1500; seed++) {
    const l = hol<AufgabeS>("kr-analyse-luecke", seed);
    const klar = tabellen(l)[0].zeilen[0] as string[];
    for (const o of l.optionen) {
      if (o.fehlercode !== "kr-luecke-kein-wort") continue;
      freie++;
      const eingesetzt = klar.map((c) => (c === "?" ? o.text : c)).join("");
      assert.ok(!gross.has(eingesetzt), `seed ${seed}: ${eingesetzt} ist ein Wort`);
      assert.ok(unmoeglich(eingesetzt, o.text), `seed ${seed}: ${eingesetzt}`);
      assert.ok(o.hinweis!.endsWith("So entsteht kein passendes Wort."));
    }
  }
  assert.ok(freie > 2500, `nur ${freie} freie Ablenker`);
});

test("Kasiski: Stellen und Abstände stimmen, die Schlüssellänge ist der eindeutige häufigste Teiler", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeK>("kr-vig-kasiski", seed);
    const g = nachPunkt(texte(a)[0]);
    const abstaende: number[] = [];
    a.zeilen.slice(0, -1).forEach((z, i) => {
      const [f, s1, s2] = z as string[];
      const stellen: number[] = [];
      for (let p = g.indexOf(f); p >= 0; p = g.indexOf(f, p + 1)) stellen.push(p + 1);
      assert.deepEqual(stellen, [Number(s1), Number(s2)], `seed ${seed}: ${f}`);
      assert.equal(zelle(a, i, 3), String(Number(s2) - Number(s1)));
      abstaende.push(Number(s2) - Number(s1));
    });
    const L = Number(zelle(a, a.zeilen.length - 1, 3));
    assert.equal(abstaende.reduce(ggt, 0), L);
    assert.ok([3, 5].includes(L));
    assert.ok(abstaende.length >= 2 && new Set(abstaende).size === abstaende.length);

    const s = hol<AufgabeS>("kr-vig-kasiski-teiler", seed);
    const d = (tabellen(s)[0].zeilen[0] as string[]).slice(1).map(Number);
    const teilt = (t: number) => d.filter((x) => x % t === 0).length;
    const besten = Math.max(...s.optionen.map((o) => teilt(Number(o.text))));
    const beste = s.optionen.filter((o) => teilt(Number(o.text)) === besten);
    assert.deepEqual(beste.map((o) => o.id), [s.richtig], `seed ${seed}: ${d} ${s.optionen.map((o) => o.text)}`);
    for (let t = 2; t <= 12; t++) if (String(t) !== richtigeTexte(s)[0]) assert.ok(teilt(t) < besten, `seed ${seed}: ${t}`);
  }
});

test("Schlüsseltausch: Reihenfolge, Mithören, symmetrisch, One-Time-Pad", () => {
  for (const seed of SEEDS) {
    const o = hol<AufgabeO>("kr-tausch-farben", seed);
    assert.equal(o.loesung.length, 5);
    assert.notDeepEqual(o.karten.map((k) => k.id), o.loesung);
    const erste = (o.karten.find((k) => k.id === o.loesung[0])!.anzeige as Text).text;
    const letzte = (o.karten.find((k) => k.id === o.loesung[4])!.anzeige as Text).text;
    assert.ok(/offen (vereinbaren|auf)/.test(erste) && /dieselbe Farbe/.test(letzte), `seed ${seed}`);
    for (const kk of o.karten) assert.ok((kk.anzeige as Text).text.length <= 60, (kk.anzeige as Text).text);

    const s = hol<AufgabeS>("kr-tausch-sehen", seed);
    for (const op of s.optionen) assert.equal(richtigeIds(s).has(op.id), /^Die (Startfarbe|Mischung)/.test(op.text), op.text);
    assert.ok((s.richtigMehrere?.length ?? 0) >= 2);

    const art = hol<AufgabeS>("kr-tausch-art", seed);
    const asym = (t: string) => /Vorhängeschloss|Briefkasten|öffentlich/.test(t);
    const sucheAsym = art.auftrag.includes("asymmetrisch");
    for (const op of art.optionen) assert.equal(richtigeIds(art).has(op.id), asym(op.text) === sucheAsym, op.text);

    const otp = hol<AufgabeS>("kr-tausch-otp", seed);
    const bedingungen = new Set(["Der Schlüssel ist echt zufällig.", "Der Schlüssel ist mindestens so lang wie der Text.", "Der Schlüssel wird nur ein einziges Mal benutzt.", "Der Schlüssel bleibt geheim."]);
    for (const op of otp.optionen) assert.equal(richtigeIds(otp).has(op.id), bedingungen.has(op.text), op.text);

    const w = hol<AufgabeS>("kr-tausch-otp-wort", seed);
    const g = nachPunkt(texte(w)[0]);
    for (const op of w.optionen) assert.equal(richtigeIds(w).has(op.id), op.text.length === g.length, op.text);

    const r = hol<AufgabeT>("kr-tausch-otp-raum", seed);
    const [n, vorrat] = (tabellen(r)[0].zeilen[0] as string[]).map(Number);
    assert.equal(r.erwartet[0], String(vorrat ** n));
    assert.ok(Number.isSafeInteger(vorrat ** n));
    const mitPunkten = (vorrat ** n).toLocaleString("de-DE");
    assert.ok(pruefeEingaben(r, { text: mitPunkten }).richtig, mitPunkten);
    assert.ok(pruefeEingaben(r, { text: mitPunkten.replace(/\./g, " ") }).richtig, mitPunkten);
  }
});

test("Jede neue Übung nimmt ihre richtige Antwort an", () => {
  const neu = KATALOG.filter((e) => /^kr-(trans-nachbarn|subst-programm|analyse-(mono-e|muster|luecke|ergaenzen)|vig-(ziffern|kasiski)|tausch)/.test(e.id));
  assert.equal(neu.length, 19);
  for (const e of neu) for (const seed of SEEDS.slice(0, 100)) assert.ok(pruefeEingaben(hol(e.id, seed), richtigeAntwort(hol(e.id, seed))).richtig, `${e.id} seed ${seed}`);
});
