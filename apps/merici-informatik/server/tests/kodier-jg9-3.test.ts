// Jahrgang 9, Kapitel 3 Sensoren und Aktoren: jede Übung erzeugbar, Lösung richtig, falsche Antwort falsch, Vielfalt, Fachlogik.
// npx tsx --test server/tests/kodier-jg9-3.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { contentKey, getBlockDef, taskFromSeed } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { ortVon } from "../../src/content/kodier/gliederung.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ } from "../../src/content/kodier/aufgaben.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { JG9_3_EINTRAEGE } from "../../src/content/kodier/kapitel/jg9-3-sensoren-aktoren.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7 + 1);
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;
const code = (a: Anzeige) => (a as Extract<Anzeige, { art: "code" }>).text;

const ID = {
  sensoren: "jg9-sensoren-benennen",
  funktion: "jg9-bauteil-funktion",
  geraet: "jg9-geraet-zerlegen",
  kette: "jg9-eva-kette-ordnen",
  rolle: "jg9-zeile-rolle",
  sensorAufgabe: "jg9-sensor-fuer-aufgabe",
  bauteilliste: "jg9-bauteilliste-system",
  werteLicht: "jg9-werte-lichtsensor",
  bedingung: "jg9-bedingung-auswerten",
  zwei: "jg9-zwei-bedingungen",
  schwelle: "jg9-schwellenwert-waehlen",
  tempAmpel: "jg9-temperatur-ampel",
  tempRt: "jg9-temperatur-rt-tabelle",
  ereignis: "jg9-ereignis-programm",
  ampel: "jg9-ampel-reihenfolge",
  zaehler: "jg9-zaehler-tabelle",
  dauer: "jg9-ampel-dauer",
  passt: "jg9-programm-passt",
  fehler: "jg9-fehler-finden",
};

test("Katalog: 18 Übungen in drei Unterkapiteln, je 5 bis 7, Erarbeitung zuerst", () => {
  const je = (ort: string) => JG9_3_EINTRAEGE.filter((e) => e.ort === ort);
  for (const ort of ["jg9-3-1", "jg9-3-2", "jg9-3-3"]) {
    const n = je(ort).length;
    assert.ok(n >= 5 && n <= 7, `${ort}: ${n} Übungen`);
    assert.ok(ortVon(ort));
    assert.ok(hol(je(ort)[0].id, 1).info, `${ort}: erste Übung mit Info-Kasten`);
  }
  assert.equal(JG9_3_EINTRAEGE.length, Object.keys(ID).length);
  for (const e of JG9_3_EINTRAEGE) assert.ok(KATALOG.includes(e), e.id);
});

test("Jede Übung: erzeugbar, richtige Antwort richtig, falsche Antworten falsch mit Hinweis und Fehlerart", () => {
  const codes = new Set<string>();
  for (const e of JG9_3_EINTRAEGE) {
    for (const seed of SEEDS) {
      const a = hol(e.id, seed);
      assert.equal(a.id, e.id);
      assert.equal(a.format, e.format);
      assert.equal(a.kompetenz, e.ort);
      assert.equal(pruefeEingaben(a, richtigeAntwort(a)).richtig, true, `${e.id} seed ${seed}: richtige Antwort`);
      for (const v of [0, 1, 2, 3]) {
        const p = pruefeEingaben(a, falscheAntwort(a, v));
        assert.equal(p.richtig, false, `${e.id} seed ${seed}: falsche Antwort ${v} gilt als richtig`);
        assert.ok(p.hinweis && !/—| – |Falsch/.test(p.hinweis), `${e.id}: ${p.hinweis}`);
        const art = fehlerArt(a, p);
        assert.ok(art && art.tag !== "Antwort falsch", `${e.id}: Fehlerart ${p.fehlercode}`);
        codes.add(art!.code);
      }
      // Texte
      const texte = [a.titel, a.auftrag, a.erklaerung, ...a.tipps, a.info?.titel ?? "", ...(a.info?.absaetze ?? [])];
      for (const t of texte) {
        assert.ok(!/—| – /.test(t), `${e.id}: Gedankenstrich in „${t}“`);
        assert.ok(!/undefined|NaN|\[object/.test(t), `${e.id}: ${t}`);
      }
      assert.equal(new Set(a.tipps).size, 3, `${e.id}: drei verschiedene Tipps`);
      assert.ok(a.auftrag.length <= 160, `${e.id}: Auftrag ${a.auftrag.length} Zeichen`);
      assert.ok(a.erklaerung.length > 20);
    }
  }
  assert.ok(codes.size >= 20, `nur ${codes.size} Fehlerarten`);
});

test("Vielfalt: mindestens 40 von 60 Seeds ergeben verschiedene Aufgaben", () => {
  for (const e of JG9_3_EINTRAEGE) {
    const def = getBlockDef(e.id)!;
    const keys = new Set(SEEDS.map((s) => contentKey(taskFromSeed(def, 1, s), def)));
    assert.ok(keys.size >= 40, `${e.id}: nur ${keys.size} verschiedene Aufgaben in ${SEEDS.length} Seeds`);
  }
});

test("Mehrfachauswahl: Anzahl der richtigen, jede falsche Option kennt ihren Denkfehler", () => {
  for (const id of [ID.sensoren, ID.bauteilliste, ID.zwei]) {
    for (const seed of SEEDS) {
      const a = hol<AufgabeS>(id, seed);
      assert.ok(a.richtigMehrere && a.richtigMehrere.length >= 2, `${id}: mindestens zwei richtige`);
      assert.equal(a.optionen.length, 5);
      assert.equal(a.richtig, a.richtigMehrere![0]);
      assert.equal(new Set(a.optionen.map((o) => o.text)).size, 5, `${id} seed ${seed}: Optionen verschieden`);
      for (const o of a.optionen.filter((x) => !a.richtigMehrere!.includes(x.id))) assert.ok(o.hinweis && o.fehlercode, `${id}: ${o.text}`);
    }
  }
});

test("Z: Bauteile und Geräte, Lösung 1 zu 1, Karten verschieden", () => {
  for (const seed of SEEDS) {
    const f = hol<AufgabeZ>(ID.funktion, seed);
    assert.equal(f.links.length, 4);
    assert.equal(new Set(f.rechts.map((k) => (k.anzeige as { text: string }).text)).size, 4);
    const g = hol<AufgabeZ>(ID.geraet, seed);
    assert.equal(g.links.length, 3);
    assert.equal(g.rechts.length, 3);
    assert.deepEqual(Object.values(g.loesung).sort(), ["r0", "r1", "r2"]);
    assert.equal(new Set(g.links.map((k) => (k.anzeige as { text: string }).text)).size, 3);
  }
});

test("O: Karten jede einmal, nie schon sortiert; Ampel folgt der echten Reihenfolge", () => {
  for (const seed of SEEDS) {
    for (const id of [ID.kette, ID.ampel]) {
      const a = hol<AufgabeO>(id, seed);
      assert.deepEqual([...a.loesung].sort(), a.karten.map((k) => k.id).sort());
      assert.notDeepEqual(a.karten.map((k) => k.id), [...a.loesung], `${id} seed ${seed}: schon sortiert`);
    }
    const ampel = hol<AufgabeO>(ID.ampel, seed);
    const text = (id: string) => (ampel.karten.find((k) => k.id === id)!.anzeige as { text: string }).text;
    const reihe = ampel.loesung.map(text);
    if (reihe[0].startsWith("Rot leuchtet")) {
      assert.match(reihe[1], /^Rot und Gelb/);
      assert.match(reihe[2], /^Grün/);
      assert.match(reihe[3], /^Gelb leuchtet/);
    } else {
      assert.match(reihe[0], /Taste/);
      assert.match(reihe[2], /Fußgänger: Grün/);
    }
    const kette = hol<AufgabeO>(ID.kette, seed);
    const k = kette.loesung.map((id) => (kette.karten.find((x) => x.id === id)!.anzeige as { text: string }).text);
    assert.match(k[1], /misst|erkennt|meldet/, "Schritt 2 ist die Messung");
    assert.match(k[2], /^Das Programm/, "Schritt 3 ist die Verarbeitung");
  }
});

test("Lichtsensor: der gesuchte Raum hat wirklich den kleinsten oder größten Wert", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>(ID.werteLicht, seed);
    const t = a.reiz as Extract<Anzeige, { art: "tabelle" }>;
    const werte = t.zeilen.map((z) => Number(z[1]));
    assert.ok(werte.every((w) => w >= 0 && w <= 255));
    const dunkel = /dunkelsten/.test(a.auftrag);
    const ziel = dunkel ? Math.min(...werte) : Math.max(...werte);
    const raum = t.zeilen.find((z) => Number(z[1]) === ziel)![0];
    assert.equal(a.optionen.find((o) => o.id === a.richtig)!.text, raum);
  }
});

const gilt = (op: string, w: number, s: number) => (op === "<" ? w < s : op === ">" ? w > s : op === "<=" ? w <= s : w >= s);

test("Bedingung prüfen: erwartete Zellen stimmen mit eigener Auswertung überein, Grenzwert kommt vor", () => {
  let grenzen = 0;
  for (const seed of SEEDS) {
    const a = hol<AufgabeK>(ID.bedingung, seed);
    const text = code(a.reiz!);
    const m = /(?:Lichtstärke|Temperatur|Lautstärke|light_level\(\)|temperature\(\)|sound_level\(\)) ([<>≤≥=]+) (\d+)/.exec(text)!;
    const op = m[1] === "≤" ? "<=" : m[1] === "≥" ? ">=" : m[1];
    const s = Number(m[2]);
    assert.ok(a.zeilen.some((z) => z[0] === String(s)), `seed ${seed}: Schwelle kommt als Messwert vor`);
    for (const z of a.zeilen) {
      const w = Number(z[0]);
      const erwartet = (z[1] as { erwartet: string[] }).erwartet.map((x) => x.toLowerCase());
      const an = gilt(op, w, s);
      assert.equal(erwartet.includes("an") || erwartet.includes("herz"), an, `seed ${seed}: ${w} ${op} ${s}`);
      if (w === s) grenzen++;
    }
  }
  assert.equal(grenzen, SEEDS.length);
});

test("Zwei Bedingungen: richtige Optionen erfüllen „und“ beziehungsweise „oder“", () => {
  const unds = new Set<boolean>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>(ID.zwei, seed);
    const zeile = code(a.reiz as Anzeige).split("\n")[1];
    const m = /wenn (\S+) ([<>]) (\d+) (und|oder) (\S+) ([<>]) (\d+) dann/.exec(zeile)!;
    unds.add(m[4] === "und");
    for (const o of a.optionen) {
      const w = [...o.text.matchAll(/(Lichtstärke|Temperatur|Lautstärke) (\d+)/g)];
      const wert = (name: string) => Number((w.find((x) => x[1] === name) ?? assert.fail(`seed ${seed}: ${name} in ${o.text}`))[2]);
      assert.ok(wert(m[1]) >= 0 && wert(m[1]) <= 255 && wert(m[5]) >= 0 && wert(m[5]) <= 255, `seed ${seed}: Wert außerhalb 0 bis 255 in ${o.text}`);
      const erfuellt = [gilt(m[2], wert(m[1]), Number(m[3])), gilt(m[6], wert(m[5]), Number(m[7]))];
      const soll = m[4] === "und" ? erfuellt[0] && erfuellt[1] : erfuellt[0] || erfuellt[1];
      assert.equal(a.richtigMehrere!.includes(o.id), soll, `seed ${seed}: ${o.text}`);
    }
  }
  assert.equal(unds.size, 2, "„und“ und „oder“ kommen vor");
});

test("Schwellenwert: nur die richtige Option trennt die Messwerte", () => {
  const modi = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>(ID.schwelle, seed);
    const t = a.reiz as Extract<Anzeige, { art: "tabelle" }>;
    const dunkel = /„?wenn Lichtstärke < /.test(a.auftrag) || a.auftrag.includes("Lichtstärke < Schwellenwert");
    modi.add(dunkel ? "dunkel" : "hell");
    const [an, aus] = (dunkel ? t.zeilen : [t.zeilen[1], t.zeilen[0]]).map((z) => z[1].split(", ").map(Number));
    // dunkel: Lampe an bei Nachtwerten (< x), aus bei Tageswerten. hell: Alarm bei offenen Werten (> x), nicht bei geschlossenen.
    const trennt = (x: number) =>
      dunkel ? an.every((w) => w < x) && aus.every((w) => !(w < x)) : an.every((w) => w > x) && aus.every((w) => !(w > x));
    for (const o of a.optionen) assert.equal(trennt(Number(o.text)), o.id === a.richtig, `seed ${seed}: ${o.text}`);
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4);
  }
  assert.equal(modi.size, 2);
});

test("Temperaturampel und Raumtemperatur: Farben stimmen mit eigener Auswertung überein", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeK>(ID.tempAmpel, seed);
    const zl = code(a.reiz!).split("\n");
    const b1 = /Temperatur ([<≤]) (\d+) dann/.exec(zl[1])!;
    const b2 = /Temperatur ([<≤]) (\d+) dann/.exec(zl[3])!;
    const f = (i: number) => zl[i].split(" ").pop()!;
    for (const z of a.zeilen) {
      const t = Number(z[0]);
      const op1 = b1[1] === "≤" ? "<=" : "<";
      const op2 = b2[1] === "≤" ? "<=" : "<";
      const soll = gilt(op1, t, Number(b1[2])) ? f(2) : gilt(op2, t, Number(b2[2])) ? f(4) : f(6);
      assert.ok((z[1] as { erwartet: string[] }).erwartet.includes(soll), `seed ${seed}: ${t} ergibt ${soll}`);
    }
    const r = hol<AufgabeK>(ID.tempRt, seed);
    const rt = Number(/RT = (\d+)/.exec(r.auftrag)![1]);
    for (const z of r.zeilen) {
      const d = Number(z[0]) - rt;
      const farbe = d > 3 ? "rot" : d > 2 ? "orange" : d > 1 ? "gelb" : d > -1 ? "grün" : "blau";
      assert.ok((z[1] as { erwartet: string[] }).erwartet.includes(farbe), `seed ${seed}: RT ${rt}, ${z[0]} ergibt ${farbe}`);
    }
    assert.ok(r.zeilen.filter((z) => [-1, 1, 2, 3].includes(Number(z[0]) - rt)).length >= 2, "Grenzfälle");
  }
});

test("Zähler: die Tabelle stimmt mit einer eigenen Auswertung des Programms überein", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeK>(ID.zaehler, seed);
    const zl = code(a.reiz!).split("\n");
    const start = Number(zl[0].split(" ").pop());
    const schritt = Number(zl[4].split(" ").pop());
    const plus = Number(zl[8].split(" ").pop());
    assert.equal(a.zeilen[0][1], String(start));
    let z = start;
    for (const zeile of a.zeilen.slice(1)) {
      const ereignis = zeile[0] as string;
      z = ereignis.includes("schüttelst") ? z + schritt : ereignis.includes("Taste B") ? z + plus : 0;
      assert.deepEqual((zeile[1] as { erwartet: string[] }).erwartet, [String(z)], `seed ${seed}`);
    }
  }
});

test("Ampeldauer: die Sekunden stimmen mit einer eigenen Auswertung überein", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeT>(ID.dauer, seed);
    const zl = code(a.reiz[0]).split("\n");
    let ms = 0;
    let i = 0;
    if (zl[0].startsWith("pausiere")) ms += Number(zl[i++].split(" ")[1]);
    const n = Number(zl[i++].split(" ")[1]);
    let durchlauf = 0;
    for (; i < zl.length; i++) if (zl[i].startsWith("  pausiere")) durchlauf += Number(zl[i].trim().split(" ")[1]);
    ms += n * durchlauf;
    assert.deepEqual(a.erwartet, [String(ms / 1000)], `seed ${seed}`);
    assert.equal(pruefeEingaben(a, { text: String(ms / 1000) }).richtig, true);
  }
});

test("Ereignisse: das letzte Ereignis bestimmt das Symbol", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>(ID.ereignis, seed);
    const zl = code(a.reiz as Anzeige).split("\n");
    const symbolZu = (block: string) => zl[zl.findIndex((x) => x === block) + 1].replace("  zeige Symbol ", "");
    const letzte = a.auftrag.replace(/, in dieser Reihenfolge.*/, "").split(/,| und /).pop()!.trim();
    const block = letzte.includes("Taste A") ? "wenn Taste A gedrückt" : letzte.includes("Taste B") ? "wenn Taste B gedrückt" : "wenn geschüttelt";
    assert.equal(a.optionen.find((o) => o.id === a.richtig)!.text.toLowerCase(), symbolZu(block).toLowerCase(), `seed ${seed}`);
  }
});

/** Programm aus dem gezeigten Text lesen und für einen Wert auswerten (Pseudocode oder Python) */
function lies(text: string): { sensor: string; op: string; s: number; ja: string; nein: string } {
  const zl = text.split("\n");
  if (zl[0].startsWith("def")) {
    const m = /if (\S+) ([<>]) (\d+):/.exec(zl[1])!;
    return { sensor: m[1], op: m[2], s: Number(m[3]), ja: zl[2].trim(), nein: zl[4].trim() };
  }
  const m = /wenn (\S+) ([<>]) (\d+) dann/.exec(zl[1])!;
  return { sensor: m[1], op: m[2], s: Number(m[3]), ja: zl[2].trim(), nein: zl[4].trim() };
}

test("Programm passt: genau ein Programm erfüllt die Beschreibung", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>(ID.passt, seed);
    const beschr = (a.reiz as Extract<Anzeige, { art: "text" }>).text;
    const m = /die (Lichtstärke|Temperatur|Lautstärke) (größer|kleiner) als (\d+)/.exec(beschr)!;
    const richtige = a.optionen.filter((o) => {
      const p = lies(code(o.anzeige));
      const sensorOk = { Lichtstärke: /Lichtstärke|light_level/, Temperatur: /Temperatur|temperature/, Lautstärke: /Lautstärke|sound_level/ }[m[1] as "Lichtstärke"].test(p.sensor);
      return sensorOk && p.op === (m[2] === "größer" ? ">" : "<") && p.s === Number(m[3]);
    });
    // Sensor, Zahl und Vergleich stimmen bei der richtigen und bei der Variante mit vertauschten Ausgaben; nur eins davon hat die richtigen Ausgaben
    assert.ok(richtige.length >= 1 && richtige.length <= 2, `seed ${seed}`);
    assert.ok(richtige.some((o) => o.id === a.richtig));
    assert.equal(a.optionen.filter((o) => o.hinweis).length, 3);
  }
});

test("Fehler finden: die markierte Fehlerzeile weicht von der Beschreibung ab, die anderen nicht", () => {
  const zeilen = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>(ID.fehler, seed);
    zeilen.add(a.richtig);
    const p = lies(code(a.reiz as Anzeige));
    const m = /Soll: Wenn die (Lichtstärke|Temperatur|Lautstärke) (größer|kleiner) als (\d+)/.exec(a.auftrag)!;
    const sensorOk = { Lichtstärke: /Lichtstärke|light_level/, Temperatur: /Temperatur|temperature/, Lautstärke: /Lautstärke|sound_level/ }[m[1] as "Lichtstärke"].test(p.sensor);
    const bedingungOk = sensorOk && p.op === (m[2] === "größer" ? ">" : "<") && p.s === Number(m[3]);
    assert.equal(bedingungOk, a.richtig !== "z3" && a.richtig !== "z5" ? false : true, `seed ${seed}: Zeile 2 ${bedingungOk ? "stimmt" : "falsch"}, richtig ${a.richtig}`);
    assert.equal(a.optionen.length, 4);
  }
  assert.ok(zeilen.size >= 3, "Fehler in verschiedenen Zeilen");
});

test("Python und Pseudocode kommen vor, Python nur mit der LED-Matrix", () => {
  const sprachen = new Set<string>();
  for (const seed of SEEDS) {
    for (const id of [ID.fehler, ID.bedingung]) {
      const a = hol(id, seed);
      const an = (a.format === "K" ? a.reiz : (a as AufgabeS).reiz) as Extract<Anzeige, { art: "code" }>;
      sprachen.add(an.sprache);
      if (an.sprache === "python") assert.match(an.text, /show_icon|clear_screen/, `${id}: Python nur mit der Matrix`);
    }
  }
  assert.deepEqual([...sprachen].sort(), ["pseudocode", "python"]);
});
