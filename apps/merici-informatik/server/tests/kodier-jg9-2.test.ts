// Jahrgang 9, Kapitel 2 Algorithmen: jede Übung erzeugbar, Lösung nachgerechnet (Kurs-Engine), falsche Antworten fallen durch,
// Vielfalt über die Seeds, Texte (Auftrag, Tipps, Gedankenstriche) und Fehlerarten.
// npx tsx --test server/tests/kodier-jg9-2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { getBlockDef, locateBlock, taskFromSeed } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ } from "../../src/content/kodier/aufgaben.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { eingabeZellen } from "../../src/content/kodier/pruefen.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { feldText, laufe, laufeMitVariablen } from "../../src/content/kodier/programmWelt.ts";
import { JG9_2_EINTRAEGE } from "../../src/content/kodier/kapitel/jg9-2-algorithmen.ts";
import { workspaceForProgram } from "@schule/kurse/src/course/blockProgram.ts";
import type { Program } from "@schule/kurse/src/course/engine.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7 + 1);
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;
const schluessel = (id: string, seed: number): string => taskFromSeed(getBlockDef(id)!, 1, seed).key;

const IDS = JG9_2_EINTRAEGE.map((e) => e.id);
const ORTE: Record<string, string[]> = {
  "jg9-2-1": ["jg9-baustein-benennen", "jg9-baustein-zuordnen", "jg9-baustein-reihenfolge", "jg9-baustein-alltag", "jg9-baustein-im-programm", "jg9-baustein-struktogramm"],
  "jg9-2-2": ["jg9-programm-blick", "jg9-programm-endfeld", "jg9-programm-karotten", "jg9-programm-schleife", "jg9-programm-schritte", "jg9-programm-tabelle", "jg9-programm-ausweichen"],
  "jg9-2-3": ["jg9-pruefen-ziel", "jg9-programm-fahne", "jg9-pruefen-beschreibung", "jg9-pruefen-fehler", "jg9-pruefen-luecke", "jg9-pruefen-aufgabe", "jg9-pruefen-welten"],
  "jg9-2-4": ["jg9-variable-wert", "jg9-variable-tabelle", "jg9-variable-zaehler", "jg9-variable-tausch", "jg9-variable-luecke", "jg9-variable-fehler"],
};

type ProgrammAnzeige = Extract<Anzeige, { art: "programm" }>;

/** Alle Programm-Anzeigen einer Aufgabe, auch verschachtelt */
function programmAnzeigen(a: unknown): ProgrammAnzeige[] {
  const liste: ProgrammAnzeige[] = [];
  const walk = (x: unknown) => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (x && typeof x === "object") {
      const o = x as Record<string, unknown>;
      if (o.art === "programm") liste.push(o as unknown as ProgrammAnzeige);
      Object.values(o).forEach(walk);
    }
  };
  walk(a);
  return liste;
}
const ersteMit = (a: unknown, feld: "programm" | "welt"): ProgrammAnzeige => programmAnzeigen(a).find((x) => x[feld])!;
const optionsProgramm = (o: AufgabeS["optionen"][number]): Program => (o.anzeige as ProgrammAnzeige).programm!;
const optionsWelt = (o: AufgabeS["optionen"][number]): readonly string[] => (o.anzeige as ProgrammAnzeige).welt!.karte;
const richtigeIds = (a: AufgabeS): string[] => (a.richtigMehrere ? [...a.richtigMehrere] : [a.richtig]);
const richtigeOption = (a: AufgabeS) => a.optionen.find((o) => o.id === a.richtig)!;

// ---------------------------------------------------------------------------
// Katalog und Gliederung

test("Katalog: 5 bis 7 Übungen je Unterkapitel, richtige Orte, die fünf alten Übungen bleiben", () => {
  assert.deepEqual(new Set(IDS).size, IDS.length, "ids doppelt");
  for (const [ort, ids] of Object.entries(ORTE)) {
    const imKatalog = JG9_2_EINTRAEGE.filter((e) => e.ort === ort).map((e) => e.id);
    assert.deepEqual(imKatalog, ids, `${ort}: Reihenfolge und Auswahl`);
    assert.ok(ids.length >= 5 && ids.length <= 7, ort);
    for (const id of ids) {
      assert.ok(KATALOG.some((e) => e.id === id), id);
      assert.equal(locateBlock(id)?.section.id, ort, id);
    }
  }
  assert.equal(IDS.length, Object.values(ORTE).flat().length);
  for (const alt of ["jg9-baustein-benennen", "jg9-programm-endfeld", "jg9-programm-karotten", "jg9-programm-schleife", "jg9-programm-fahne"]) assert.ok(IDS.includes(alt), alt);
});

test("Erarbeitung zuerst: Das erste Beispiel jedes Unterkapitels hat einen Info-Kasten", () => {
  for (const ids of Object.values(ORTE)) {
    const a = hol(ids[0], 1);
    assert.ok(a.info && a.info.absaetze.length >= 2, ids[0]);
  }
});

// ---------------------------------------------------------------------------
// Alle Übungen: erzeugbar, Lösung richtig, falsche Antwort falsch, Texte

test("Alle Übungen: Lösung richtig, falsche Antworten falsch, Texte in Ordnung", () => {
  for (const id of IDS) {
    for (const seed of SEEDS) {
      const a = hol(id, seed);
      assert.equal(a.id, id);
      assert.deepEqual(hol(id, seed), a, `${id} ${seed}: deterministisch`);
      assert.ok(a.auftrag.length <= 160, `${id} ${seed}: Auftrag zu lang (${a.auftrag.length})`);
      assert.equal(new Set(a.tipps).size, 3, `${id} ${seed}: drei verschiedene Tipps`);
      assert.ok(a.erklaerung.length > 30, `${id}: Erklärung`);
      const text = JSON.stringify(a);
      assert.ok(!text.includes("—") && !text.includes(" – "), `${id} ${seed}: Gedankenstrich`);
      assert.equal(pruefeEingaben(a, richtigeAntwort(a)).richtig, true, `${id} ${seed}: Lösung richtig`);
      for (const v of [0, 1, 2]) {
        const p = pruefeEingaben(a, falscheAntwort(a, v));
        assert.equal(p.richtig, false, `${id} ${seed}: falsche Antwort ${v}`);
        assert.ok(p.hinweis && !/Falsch/.test(p.hinweis), `${id}: Hinweis ohne „Falsch“`);
      }
    }
  }
});

test("Falsche Optionen tragen Hinweis und Fehlercode, jeder Fehlercode hat ein Stichwort für die Lehrkraft", () => {
  for (const id of IDS) {
    const format = JG9_2_EINTRAEGE.find((e) => e.id === id)!.format;
    if (format !== "S") continue;
    for (const seed of SEEDS) {
      const a = hol<AufgabeS>(id, seed);
      const richtige = richtigeIds(a);
      assert.equal(new Set(a.optionen.map((o) => o.text)).size, a.optionen.length, `${id} ${seed}: Optionen verschieden`);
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
      }
    }
  }
});

test("Tipps verraten die Lösung nicht (Auswahlübungen: nie der volle Text der richtigen Option)", () => {
  for (const id of IDS) {
    if (JG9_2_EINTRAEGE.find((e) => e.id === id)!.format !== "S") continue;
    for (const seed of SEEDS) {
      const a = hol<AufgabeS>(id, seed);
      for (const r of richtigeIds(a)) {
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

test("Darstellung: Programme erscheinen als Blöcke und als Python", () => {
  const dars = new Set<string>();
  for (const id of IDS) for (const seed of SEEDS) for (const an of programmAnzeigen(hol(id, seed))) if (an.programm) dars.add(an.darstellung ?? "bloecke");
  assert.deepEqual([...dars].sort(), ["bloecke", "python"]);
});

// ---------------------------------------------------------------------------
// Grundbausteine

test("jg9-2-1: Programm im Block: richtige Auswahl stimmt mit dem Programm überein", () => {
  const groessen = new Set<number>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-baustein-im-programm", seed);
    const programm = ersteMit(a, "programm").programm!;
    const beschreibung = JSON.stringify(programm);
    const hatSchleife = /"type":"(repeat|while|for)"/.test(beschreibung);
    const hatVerzweigung = /"type":"if"/.test(beschreibung);
    const soll = ["Anweisung", "Sequenz", ...(hatSchleife ? ["Schleife"] : []), ...(hatVerzweigung ? ["Verzweigung"] : [])].sort();
    const ist = (a.richtigMehrere ?? []).map((id) => a.optionen.find((o) => o.id === id)!.text).sort();
    assert.deepEqual(ist, soll, `seed ${seed}`);
    assert.ok(!/"type":"(set|change)"/.test(beschreibung), "keine Variable im Programm");
    groessen.add(ist.length);
  }
  assert.deepEqual([...groessen].sort(), [3, 4]);
});

test("jg9-2-1: Zuordnen: jede Karte gehört zu genau einem Baustein", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeZ>("jg9-baustein-zuordnen", seed);
    assert.equal(a.links.length, 4);
    assert.equal(a.rechts.length, 4);
    assert.equal(new Set(Object.values(a.loesung)).size, 4);
    for (const k of a.links) {
      const name = (a.rechts.find((r) => r.id === a.loesung[k.id])!.anzeige as { text: string }).text;
      const zeilen = (k.anzeige as { text: string }).text.split("\n");
      const erstes = zeilen[0].split(" ")[0];
      if (name === "Anweisung") assert.equal(zeilen.length, 1);
      if (name === "Sequenz") assert.ok(zeilen.length === 3 && zeilen.every((z) => !z.startsWith(" ") && !/^(wenn|wiederhole|solange|sonst)/.test(z)));
      if (name === "Schleife") assert.ok(["wiederhole", "solange"].includes(erstes) && zeilen[1].startsWith("  "));
      if (name === "Verzweigung") assert.ok(erstes === "wenn" && zeilen.includes("sonst"));
    }
  }
});

test("jg9-2-1: Alltag: die markierten Zeilen passen zum gesuchten Baustein", () => {
  const ziele = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-baustein-alltag", seed);
    const code = a.reiz as Extract<Anzeige, { art: "code" }>;
    const zeilen = code.text.split("\n");
    const markiert = (code.markiert ?? []).map((n) => zeilen[n - 1]);
    const ziel = richtigeOption(a).text;
    ziele.add(ziel);
    if (ziel === "Anweisung") assert.ok(markiert.length === 1 && !markiert[0].startsWith(" ") && !/^(wenn|sonst|wiederhole|solange)/.test(markiert[0]));
    if (ziel === "Sequenz") assert.ok(markiert.length === 3 && markiert.every((z) => !z.startsWith(" ") && !/^(wenn|sonst|wiederhole|solange)/.test(z)));
    if (ziel === "Schleife") assert.ok(/^(wiederhole|solange)/.test(markiert[0]) && markiert.length === 2 && markiert[1].startsWith("  "));
    if (ziel === "Verzweigung") assert.ok(markiert[0].startsWith("wenn ") && markiert.includes("sonst") && markiert.length === 4);
  }
  assert.equal(ziele.size, 4, "alle vier Bausteine kommen vor");
});

test("jg9-2-1: Struktogramm: genau ein Pseudocode passt, die anderen weichen in genau einer Sache ab", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-baustein-struktogramm", seed);
    const baum = a.reiz as Extract<Anzeige, { art: "struktogramm" }>;
    assert.equal(baum.baum.typ, "sequenz");
    const [anw, schleife, verz] = (baum.baum as unknown as { schritte: any[] }).schritte;
    const soll = [anw.text, schleife.kopf, `  ${schleife.rumpf.text}`, `wenn ${verz.bedingung}`, `  ${verz.ja.text}`, "sonst", `  ${verz.nein.text}`];
    const texte = a.optionen.map((o) => (o.anzeige as { text: string }).text.split("\n"));
    const passend = texte.filter((t) => JSON.stringify(t) === JSON.stringify(soll));
    assert.equal(passend.length, 1, `seed ${seed}`);
    assert.equal(texte.length, 3);
    assert.deepEqual(texte[a.optionen.findIndex((o) => o.id === a.richtig)], soll);
  }
});

test("jg9-2-1: Reihenfolge: fünf Karten, nie schon sortiert, Lösung ist die Reihenfolge der Anleitung", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeO>("jg9-baustein-reihenfolge", seed);
    assert.equal(a.karten.length, 5);
    assert.equal(a.loesung.length, 5);
    assert.notDeepEqual(a.karten.map((k) => k.id), [...a.loesung]);
    assert.deepEqual([...a.karten.map((k) => k.id)].sort(), [...a.loesung].sort());
    assert.equal(new Set(a.karten.map((k) => (k.anzeige as { text: string }).text)).size, 5);
  }
});

// ---------------------------------------------------------------------------
// Programme ausführen

test("jg9-2-2: Blickrichtung kommt aus dem Lauf der Engine", () => {
  const antworten = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-programm-blick", seed);
    const an = ersteMit(a, "programm");
    const lauf = laufe(an.welt!.karte, an.programm!);
    assert.equal(lauf.fehler, undefined);
    assert.equal(richtigeOption(a).text, lauf.blickText);
    assert.equal(a.optionen.length, 4);
    antworten.add(lauf.blickText);
  }
  assert.equal(antworten.size, 4, "alle vier Richtungen kommen vor");
});

test("jg9-2-2: Felder insgesamt: Schleifen verschachtelt, Antwort aus dem Weg der Engine", () => {
  const antworten = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeT>("jg9-programm-schritte", seed);
    const an = programmAnzeigen(a)[0];
    const lauf = laufe(an.welt!.karte, an.programm!);
    assert.equal(lauf.fehler, undefined);
    assert.deepEqual(a.erwartet, [String(lauf.weg.length - 1)]);
    // innere Wiederholung in der äußeren, die Zahl der Schritte ist mehr als die Summe der beiden Zahlen
    assert.equal(lauf.schleifen.length, 2);
    assert.equal(lauf.schleifen[1] % lauf.schleifen[0], 0);
    const summe = lauf.schleifen[0] + lauf.schleifen[1] / lauf.schleifen[0];
    if (String(summe) !== a.erwartet[0]) assert.equal(pruefeEingaben(a, { text: String(summe) }).richtig, false, "Summe statt Produkt ist falsch");
    antworten.add(a.erwartet[0]);
  }
  assert.ok(antworten.size >= 4);
});

test("jg9-2-2: Tracetabelle: jede Eingabezelle ist das Feld nach k Durchläufen", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeK>("jg9-programm-tabelle", seed);
    const an = programmAnzeigen(a)[0];
    const programm = an.programm!;
    const schleife = programm[programm.length - 1] as { type: "repeat"; count: number; body: Program };
    assert.equal(schleife.type, "repeat");
    assert.equal(a.zeilen.length, schleife.count + 1);
    const vorlauf = programm.slice(0, -1);
    a.zeilen.forEach((zeile, k) => {
      const lauf = laufe(an.welt!.karte, [...vorlauf, ...(k ? [{ ...schleife, count: k }] : [])]);
      const wert = (z: (typeof zeile)[number]) => (typeof z === "string" ? z : z.erwartet[0]);
      assert.deepEqual([wert(zeile[1]), wert(zeile[2])], [String(lauf.ende.spalte), String(lauf.ende.zeile)], `seed ${seed}, Zeile ${k}`);
    });
    assert.equal(eingabeZellen(a).length, schleife.count * 2);
  }
});

test("jg9-2-2: Ausweichen: Verzweigung in der Wiederholung, Endfeld aus der Engine, falsche Felder sind echte Denkfehler", () => {
  const codes = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-programm-ausweichen", seed);
    const an = programmAnzeigen(a)[0];
    assert.match(JSON.stringify(an.programm), /"type":"if"/);
    const lauf = laufe(an.welt!.karte, an.programm!);
    assert.equal(lauf.fehler, undefined);
    assert.equal(richtigeOption(a).text, feldText(lauf.ende));
    assert.ok(lauf.weg.length - 1 >= 3, "Nutrotto geht mehrmals");
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4);
    for (const o of a.optionen) if (o.fehlercode) codes.add(o.fehlercode);
  }
  assert.ok(codes.has("verzweigung-ignoriert"));
});

// ---------------------------------------------------------------------------
// Programme überprüfen

test("jg9-2-3: Ziel prüfen: die richtige Antwort ist der Ausgang des Laufs, alle vier Ausgänge kommen vor", () => {
  const ausgaenge = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-pruefen-ziel", seed);
    const an = ersteMit(a, "programm");
    const lauf = laufe(an.welt!.karte, an.programm!);
    const fahne = (() => {
      const karte = an.welt!.karte;
      const zeile = karte.findIndex((r) => r.includes("F"));
      return { spalte: karte[zeile].indexOf("F") + 1, zeile: zeile + 1 };
    })();
    const text = richtigeOption(a).text;
    if (lauf.fehler) assert.match(text, /stürzt ab/);
    else if (lauf.fahneErreicht) assert.match(text, /steht am Ende auf der Fahne/);
    else if (lauf.weg.some((f) => f.spalte === fahne.spalte && f.zeile === fahne.zeile)) assert.match(text, /läuft über die Fahne hinaus/);
    else assert.match(text, /betritt die Fahne nie/);
    ausgaenge.add(text);
  }
  assert.equal(ausgaenge.size, 4, "Erreicht, vorbei, verfehlt und Absturz kommen vor");
});

test("jg9-2-3: Fehler finden: genau ein Block ist falsch, nur dort lässt sich das Programm reparieren", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-pruefen-fehler", seed);
    const an = ersteMit(a, "programm");
    const programm = an.programm!;
    assert.equal(programm.length, 5);
    assert.equal(a.optionen.length, 5);
    const lauf = laufe(an.welt!.karte, programm);
    assert.equal(lauf.fehler, undefined);
    assert.equal(lauf.fahneErreicht, false, "das Programm ist falsch");
    const loest = (p: Program) => {
      const l = laufe(an.welt!.karte, p);
      return !l.fehler && l.fahneErreicht;
    };
    const mit = (i: number, b: Program[number] | undefined): Program => (b ? programm.map((x, j) => (j === i ? b : x)) : programm.filter((_, j) => j !== i));
    const reparierbar = programm.map((k, i) => {
      const varianten = k.type === "repeat" ? [1, 2, 3, 4, 5, 6].map((n) => ({ ...k, count: n })) : [{ type: "left" } as const, { type: "right" } as const];
      return varianten.some((b) => loest(mit(i, b as Program[number])));
    });
    assert.equal(reparierbar.filter(Boolean).length, 1, `seed ${seed}: genau ein Block ist reparierbar`);
    assert.equal(a.optionen.findIndex((o) => o.id === a.richtig), reparierbar.indexOf(true));
  }
});

test("jg9-2-3: Block fehlt: nur der richtige Block an der richtigen Stelle bringt Nutrotto zur Fahne", () => {
  const stellen = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-pruefen-luecke", seed);
    const an = ersteMit(a, "programm");
    const zeigen = an.programm!;
    assert.equal(zeigen.length, 4);
    assert.equal(a.optionen.length, 4);
    const erste = laufe(an.welt!.karte, zeigen);
    assert.equal(!erste.fehler && erste.fahneErreicht, false, "ohne den Block erreicht Nutrotto die Fahne nicht");
    // Die Option nennt „Ganz oben“ oder „Nach dem k. Block“; das passende Programm daraus bauen und ausführen
    const passt = a.optionen.filter((o) => {
      const stelle = o.text.startsWith("Ganz oben") ? 0 : Number(/^Nach dem (\d)\. Block/.exec(o.text)![1]);
      const baustein = o.text.split(": ")[1];
      return candidates(baustein).some((b) => {
        const p = [...zeigen.slice(0, stelle), b, ...zeigen.slice(stelle)] as Program;
        const l = laufe(an.welt!.karte, p);
        return !l.fehler && l.fahneErreicht;
      });
    });
    assert.equal(passt.length, 1, `seed ${seed}`);
    assert.equal(passt[0].id, a.richtig);
    stellen.add(richtigeOption(a).text.split(":")[0]);
  }
  assert.ok(stellen.size >= 3, "der fehlende Block steht an verschiedenen Stellen");
});

/** Der Block zu einem Text wie „wiederhole 3 mal (vorwärts)“ oder „rechts drehen“ */
function candidates(text: string): Program {
  const m = /^wiederhole (\d+) mal \(vorwärts\)$/.exec(text);
  if (m) return [{ type: "repeat", count: Number(m[1]), body: [{ type: "move" }] }];
  if (text === "links drehen") return [{ type: "left" }];
  if (text === "rechts drehen") return [{ type: "right" }];
  throw new Error(`unbekannter Block: ${text}`);
}

test("jg9-2-3: Aufgabe in Worten: nur ein Programm sammelt alle Karotten und endet auf der Fahne", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-pruefen-aufgabe", seed);
    const welt = programmAnzeigen(a).find((x) => x.welt && !x.programm)!.welt!;
    assert.equal(a.optionen.length, 3);
    let erfolge = 0;
    for (const o of a.optionen) {
      const l = laufe(welt.karte, optionsProgramm(o));
      if (l.erfolg) {
        erfolge++;
        assert.equal(o.id, a.richtig);
        assert.equal(l.karotten, l.karottenInWelt);
        assert.equal(l.fahneErreicht, true);
      } else assert.ok(o.hinweis && o.fehlercode);
    }
    assert.equal(erfolge, 1, `seed ${seed}`);
  }
});

test("jg9-2-3: Beschreibung zu Programm: jede Beschreibung passt genau zu ihrem Programm", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeZ>("jg9-pruefen-beschreibung", seed);
    assert.equal(a.links.length, 3);
    for (const k of a.links) {
      const p = (k.anzeige as ProgrammAnzeige).programm!;
      const beschreibung = (a.rechts.find((r) => r.id === a.loesung[k.id])!.anzeige as { text: string }).text;
      // Schritte und Drehungen aus der Beschreibung lesen und mit dem Lauf in einer freien Welt vergleichen
      const felder = [...beschreibung.matchAll(/geht (\d+) Fel/g)].map((m) => Number(m[1]));
      const drehungen = [...beschreibung.matchAll(/nach (rechts|links)/g)].map((m) => m[1]);
      const lauf = laufe(Array.from({ length: 12 }, (_, i) => (i === 6 ? ">".padEnd(12, ".") : ".".repeat(12))), p);
      assert.equal(lauf.weg.length - 1, felder.reduce((s, n) => s + n, 0), `seed ${seed}: Schritte`);
      assert.equal(JSON.stringify(p).match(/"type":"(left|right)"/g)?.length ?? 0, drehungen.length);
      assert.equal(/"type":"right"/.test(JSON.stringify(p)), drehungen[0] === "rechts");
    }
  }
});

test("jg9-2-3: Welten: richtig sind genau die Welten, in denen das Programm zur Fahne führt", () => {
  const anzahlen = new Set<number>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-pruefen-welten", seed);
    const programm = ersteMit(a, "programm").programm!;
    assert.equal(a.optionen.length, 5);
    const soll = a.optionen
      .filter((o) => {
        const l = laufe(optionsWelt(o), programm);
        return !l.fehler && l.fahneErreicht;
      })
      .map((o) => o.id)
      .sort();
    assert.deepEqual([...(a.richtigMehrere ?? [])].sort(), soll, `seed ${seed}`);
    assert.equal(new Set(a.optionen.map((o) => optionsWelt(o).join("/"))).size, 5, "fünf verschiedene Welten");
    anzahlen.add(soll.length);
  }
  assert.deepEqual([...anzahlen].sort(), [2, 3]);
});

// ---------------------------------------------------------------------------
// Variablen und Wertzuweisung

test("jg9-2-4: Wert der Variablen: die Antwort ist der Wert der Engine nach dem Lauf", () => {
  const antworten = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeT>("jg9-variable-wert", seed);
    const programm = programmAnzeigen(a)[0].programm!;
    const lauf = laufeMitVariablen(programm);
    assert.equal(lauf.fehler, undefined);
    const gefragt = /Wert von (\w+)/.exec(a.eingabe.label)![1];
    assert.deepEqual(a.erwartet, [String(lauf.variablen[gefragt])]);
    assert.ok(programm.length >= 4);
    antworten.add(a.erwartet[0]);
  }
  assert.ok(antworten.size >= 6);
});

test("jg9-2-4: Tracetabelle der Variablen: jede Zelle ist der Wert nach k Durchläufen", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeK>("jg9-variable-tabelle", seed);
    const programm = programmAnzeigen(a)[0].programm!;
    const schleife = programm[programm.length - 1] as { type: "repeat"; count: number };
    assert.equal(schleife.type, "repeat");
    assert.equal(a.zeilen.length, schleife.count + 1);
    const [na, nb] = [a.kopf[1], a.kopf[2]];
    a.zeilen.forEach((zeile, k) => {
      const lauf = laufeMitVariablen([...programm.slice(0, -1), ...(k ? [{ ...schleife, count: k } as Program[number]] : [])]);
      const wert = (z: (typeof zeile)[number]) => (typeof z === "string" ? z : z.erwartet[0]);
      assert.deepEqual([wert(zeile[1]), wert(zeile[2])], [String(lauf.variablen[na]), String(lauf.variablen[nb])], `seed ${seed}, Zeile ${k}`);
    });
  }
});

test("jg9-2-4: Zähler mit Karotten: der Wert hängt an den gesammelten Karotten", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeT>("jg9-variable-zaehler", seed);
    const an = programmAnzeigen(a)[0];
    const lauf = laufeMitVariablen(an.programm!, an.welt!.karte);
    assert.equal(lauf.fehler, undefined);
    const gefragt = /Wert von (\w+)/.exec(a.eingabe.label)![1];
    assert.deepEqual(a.erwartet, [String(lauf.variablen[gefragt])]);
    assert.ok(lauf.karotten >= 1 && lauf.karotten < lauf.karottenInWelt);
    if (gefragt !== "punkte") assert.notEqual(a.erwartet[0], String(lauf.karottenInWelt), "die Zahl aller Karotten ist nicht die Antwort");
  }
});

test("jg9-2-4: Tauschen: nur das richtige Programm vertauscht die Werte, die falschen enden mit den genannten Werten", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-variable-tausch", seed);
    const m = /gilt (\w+) = (\d+) und (\w+) = (\d+)\. Am Ende soll/.exec(a.auftrag)!;
    const [na, wa, nb, wb] = [m[1], m[2], m[3], m[4]];
    assert.equal(a.optionen.length, 3);
    for (const o of a.optionen) {
      const programm = [{ type: "set", name: na, value: Number(wa) }, { type: "set", name: nb, value: Number(wb) }, ...optionsProgramm(o)] as Program;
      const lauf = laufeMitVariablen(programm);
      assert.equal(lauf.fehler, undefined);
      const getauscht = lauf.variablen[na] === Number(wb) && lauf.variablen[nb] === Number(wa);
      assert.equal(getauscht, o.id === a.richtig, `seed ${seed}: ${o.text}`);
      if (!getauscht) assert.ok(o.hinweis!.includes(`${na} = ${lauf.variablen[na]} und ${nb} = ${lauf.variablen[nb]}`), "Hinweis nennt das tatsächliche Ergebnis");
    }
  }
});

test("jg9-2-4: Lücke: nur die richtige Zahl führt zum Zielwert, die Hinweise nennen die wirklichen Werte", () => {
  const arten = new Set<number>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-variable-luecke", seed);
    const code = a.reiz as Extract<Anzeige, { art: "code" }>;
    const zeilen = code.text.split("\n");
    const ziel = Number(/den Wert (\d+) haben/.exec(a.auftrag)![1]);
    arten.add(code.markiert![0]);
    const name = zeilen[0].split(" = ")[0];
    for (const o of a.optionen) {
      const text = code.text.replace("???", o.text);
      const start = Number(/^\w+ = (\d+)/.exec(text.split("\n")[0])![1]);
      const n = Number(/wiederhole (\d+) mal/.exec(text)![1]);
      const c = Number(/ = \w+ \+ (\d+)/.exec(text)![1]);
      const programm = [{ type: "set", name, value: start }, { type: "repeat", count: n, body: [{ type: "change", name, value: c }] }] as Program;
      const wert = laufeMitVariablen(programm).variablen[name];
      assert.equal(wert === ziel, o.id === a.richtig, `seed ${seed}: ${o.text}`);
      if (o.id !== a.richtig) assert.ok(o.hinweis!.includes(`Wert ${wert},`), "Hinweis nennt den wirklichen Wert");
    }
  }
  assert.deepEqual([...arten].sort(), [1, 2, 3], "die fehlende Zahl steht an allen drei Stellen vor");
});

test("jg9-2-4: Zähler zählt falsch: der gezeigte Fehler ergibt genau den genannten Wert, alle vier Fehlerarten kommen vor", () => {
  const arten = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-variable-fehler", seed);
    const an = programmAnzeigen(a)[0];
    const lauf = laufeMitVariablen(an.programm!, an.welt!.karte);
    assert.equal(lauf.fehler, undefined);
    const m = /Am Ende steht dort (\d+), richtig wäre (\d+)\./.exec(a.auftrag)!;
    const name = /^(\w+) soll/.exec(a.auftrag)![1];
    assert.equal(lauf.variablen[name], Number(m[1]));
    assert.equal(lauf.karotten, Number(m[2]), "richtig wäre: die gesammelten Karotten");
    assert.notEqual(m[1], m[2]);
    arten.add(richtigeOption(a).text);
  }
  assert.equal(arten.size, 4);
});

test("Blöcke: Programme mit Variablen lassen sich als Blockfläche aufbauen", () => {
  for (const id of ["jg9-variable-wert", "jg9-variable-tabelle", "jg9-variable-zaehler", "jg9-variable-tausch", "jg9-variable-fehler"]) {
    for (const seed of SEEDS.slice(0, 10)) {
      for (const an of programmAnzeigen(hol(id, seed))) if (an.programm) assert.doesNotThrow(() => workspaceForProgram(an.programm!), `${id} ${seed}`);
    }
  }
});
